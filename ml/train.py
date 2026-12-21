"""Train the two Exposed models on the synthetic users and export them for the app.

1. Prediction: a decision tree (CART, Gini impurity) that predicts whether a person clicks a
   targeted phishing email. The predicted click chance is the share of class 1 in the leaf
   the person lands in.
2. Recommendation: a k-nearest-neighbors recommender. For a new user it finds the K synthetic
   users with the closest exposure profile and predicts how useful each fix would be, as the
   match-weighted average of their star ratings.

Usage:
    python ml/train.py

Outputs:
    src/model/tree.json      the trained tree, read by the app
    src/model/knn.json       neighbor profiles and ratings, read by the app
    src/model/metrics.json   evaluation results, shown in the app
    ml/output/tree.txt       the tree as readable rules
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, brier_score_loss, confusion_matrix, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text, plot_tree

from generate_data import BASE_LOGIT, EFFECTS, FEATURES, FIXES, FIX_FEATURE, PRETEXT_BONUS

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "synthetic_users.csv"
APP_MODEL = ROOT.parent / "src" / "model"
OUTPUT = ROOT / "output"
SEED = 42

# Largest possible gap per feature, used to put every feature on a 0 to 1 scale for k-NN.
FEATURE_RANGE = {f: 1 for f in FEATURES}
FEATURE_RANGE["unresolved_breaches"] = 5
FEATURE_RANGE["awareness"] = 4


# ---------- decision tree ----------

# Every exposure can only raise the predicted click chance and a better quiz result can only lower it.
# Without this, a tree can learn small accidental patterns where fixing something raises the risk.
MONOTONIC = [-1 if f == "awareness" else 1 for f in FEATURES]


def make_tree(depth):
    return DecisionTreeClassifier(
        criterion="gini", max_depth=depth, min_samples_leaf=40, monotonic_cst=MONOTONIC, random_state=SEED
    )

def choose_depth(X, y):
    """Pick the tree depth with 5-fold cross validation on the training set (ROC AUC)."""
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    results = {}
    for depth in range(2, 9):
        tree = make_tree(depth)
        results[depth] = cross_val_score(tree, X, y, cv=folds, scoring="roc_auc").mean()
    best = max(results.values())
    # the smallest depth within 0.005 AUC of the best: simpler trees are easier to explain
    depth = min(d for d, auc in results.items() if auc >= best - 0.005)
    return depth, results


READABLE = {
    "unresolved_breaches": "breaches",
    "employer_public": "employer public",
    "work_email_exposed": "work email guessable",
    "phone_public": "phone public",
    "routine_visible": "routine visible",
    "manager_named": "manager named",
    "personal_answers_public": "security answers public",
    "email_in_commits": "email in commits",
    "awareness": "quiz result",
}


def save_tree_picture(tree, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    fig, ax = plt.subplots(figsize=(22, 9), dpi=110)
    plot_tree(
        tree, ax=ax, feature_names=[READABLE[f] for f in FEATURES], class_names=["no click", "click"],
        filled=True, rounded=True, impurity=True, proportion=False, fontsize=9,
    )
    ax.set_title("Decision tree for the click prediction (left branch: the condition is true)", fontsize=14)
    fig.tight_layout()
    fig.savefig(path)
    plt.close(fig)


def true_probability(X):
    """The click probability used to generate the data, without the random noise.
    Only possible with synthetic data: it shows the best AUC any model could reach on these features."""
    logit = BASE_LOGIT + sum(effect * X[f].to_numpy() for f, effect in EFFECTS.items())
    logit = logit + PRETEXT_BONUS * X["employer_public"].to_numpy() * X["manager_named"].to_numpy()
    return 1 / (1 + np.exp(-logit))


def export_tree(tree: DecisionTreeClassifier) -> dict:
    t = tree.tree_
    nodes = []
    for i in range(t.node_count):
        n = int(t.n_node_samples[i])
        share_1 = float(t.value[i][0][1] / t.value[i][0].sum())
        n1 = int(round(share_1 * n))
        node = {"n0": n - n1, "n1": n1}
        if t.children_left[i] != -1:
            node.update({
                "feature": FEATURES[t.feature[i]],
                "threshold": round(float(t.threshold[i]), 3),
                "left": int(t.children_left[i]),    # feature <= threshold
                "right": int(t.children_right[i]),  # feature > threshold
            })
        nodes.append(node)
    return {"features": FEATURES, "nodes": nodes}


# ---------- k-NN recommender ----------

def scaled(df: pd.DataFrame) -> np.ndarray:
    return np.column_stack([df[f].to_numpy() / FEATURE_RANGE[f] for f in FEATURES])


def knn_predict(train_X, train_R, query_X, k):
    """Match-weighted average rating of the k closest neighbors, per fix (NaN if no neighbor rated it).

    distance = average gap over the features (0 to 1), match = 1 - distance,
    the same score used in the course k-NN tutorial.
    """
    preds = np.full((len(query_X), train_R.shape[1]), np.nan)
    for i, q in enumerate(query_X):
        match = 1 - np.abs(train_X - q).mean(axis=1)
        nearest = np.argsort(-match, kind="stable")[:k]
        w = match[nearest]
        for j in range(train_R.shape[1]):
            r = train_R[nearest, j]
            seen = ~np.isnan(r)
            if seen.any() and w[seen].sum() > 0:
                preds[i, j] = (w[seen] * r[seen]).sum() / w[seen].sum()
    return preds


def evaluate_knn(train_df, test_df, rating_cols, k):
    preds = knn_predict(scaled(train_df), train_df[rating_cols].to_numpy(), scaled(test_df), k)
    actual = test_df[rating_cols].to_numpy()
    mask = ~np.isnan(actual) & ~np.isnan(preds)
    return float(np.abs(preds[mask] - actual[mask]).mean())


def main() -> None:
    df = pd.read_csv(DATA)
    X, y = df[FEATURES], df["clicked"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)

    depth, cv_auc = choose_depth(X_train, y_train)
    tree = make_tree(depth)
    tree.fit(X_train, y_train)

    proba = tree.predict_proba(X_test)[:, 1]
    pred = (proba >= 0.5).astype(int)
    baseline = max(y_test.mean(), 1 - y_test.mean())
    tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()

    # how well the predicted chances match what happened, in four risk bands
    bands = pd.cut(proba, [0, 0.15, 0.3, 0.5, 1], include_lowest=True)
    calibration = (
        pd.DataFrame({"band": bands, "predicted": proba, "actual": y_test.to_numpy()})
        .groupby("band", observed=True)
        .agg(people=("actual", "size"), predicted=("predicted", "mean"), actual=("actual", "mean"))
        .reset_index()
    )

    # comparison only: a logistic regression is more accurate here, but it cannot show the
    # user the questions behind their prediction, so the app uses the tree
    logreg = LogisticRegression(max_iter=1000).fit(X_train, y_train)
    logreg_auc = roc_auc_score(y_test, logreg.predict_proba(X_test)[:, 1])

    importance = sorted(
        ({"feature": f, "importance": round(float(v), 3)} for f, v in zip(FEATURES, tree.feature_importances_)),
        key=lambda d: -d["importance"],
    )

    # k-NN: choose K on a validation split of the training users, report on the test users
    rating_cols = [f"rating_{fix}" for fix in FIXES]
    train_users, test_users = df.loc[X_train.index], df.loc[X_test.index]
    fit_users, val_users = train_test_split(train_users, test_size=0.25, random_state=SEED)
    k_results = {k: evaluate_knn(fit_users, val_users, rating_cols, k) for k in (5, 10, 20, 40, 80)}
    best_k = min(k_results, key=k_results.get)
    knn_mae = evaluate_knn(train_users, test_users, rating_cols, best_k)
    fix_means = train_users[rating_cols].mean()
    actual = test_users[rating_cols]
    baseline_mae = float((actual - fix_means).abs().stack().mean())

    # neighbors shipped with the app: a random sample of training users keeps the file small
    sample = train_users.sample(n=1500, random_state=SEED)
    knn_export = {
        "k": best_k,
        "features": FEATURES,
        "featureRange": FEATURE_RANGE,
        "fixes": FIXES,
        "users": [
            {
                "x": [int(row[f]) for f in FEATURES],
                "r": [None if pd.isna(row[f"rating_{fix}"]) else int(row[f"rating_{fix}"]) for fix in FIXES],
            }
            for _, row in sample.iterrows()
        ],
    }

    metrics = {
        "data": {
            "users": int(len(df)),
            "train": int(len(X_train)),
            "test": int(len(X_test)),
            "clickRate": round(float(y.mean()), 3),
        },
        "tree": {
            "criterion": "gini",
            "maxDepth": depth,
            "minSamplesLeaf": 40,
            "leaves": int(tree.get_n_leaves()),
            "cvAucByDepth": {str(d): round(v, 3) for d, v in cv_auc.items()},
            "testAuc": round(float(roc_auc_score(y_test, proba)), 3),
            "bestPossibleAuc": round(float(roc_auc_score(y_test, true_probability(X_test))), 3),
            "logisticRegressionAuc": round(float(logreg_auc), 3),
            "testAccuracy": round(float(accuracy_score(y_test, pred)), 3),
            "baselineAccuracy": round(float(baseline), 3),
            "brier": round(float(brier_score_loss(y_test, proba)), 3),
            "confusion": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
            "calibration": [
                {"band": str(r.band), "people": int(r.people), "predicted": round(float(r.predicted), 3),
                 "actual": round(float(r.actual), 3)}
                for r in calibration.itertuples()
            ],
            "importance": importance,
        },
        "knn": {
            "k": best_k,
            "maeByK": {str(k): round(v, 3) for k, v in k_results.items()},
            "testMae": round(knn_mae, 3),
            "baselineMae": round(baseline_mae, 3),
            "neighborsShipped": len(sample),
        },
    }

    APP_MODEL.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    (APP_MODEL / "tree.json").write_text(json.dumps(export_tree(tree), separators=(",", ":")))
    (APP_MODEL / "knn.json").write_text(json.dumps(knn_export, separators=(",", ":")))
    (APP_MODEL / "metrics.json").write_text(json.dumps(metrics, indent=2))
    (OUTPUT / "tree.txt").write_text(export_text(tree, feature_names=FEATURES, show_weights=True))
    save_tree_picture(tree, OUTPUT / "tree.png")

    print(f"Decision tree: depth {depth}, {tree.get_n_leaves()} leaves")
    print(f"  test AUC {metrics['tree']['testAuc']} (best possible on this data: {metrics['tree']['bestPossibleAuc']}), accuracy {metrics['tree']['testAccuracy']} "
          f"(always guessing 'no click': {metrics['tree']['baselineAccuracy']})")
    print(f"  for comparison, logistic regression AUC {metrics['tree']['logisticRegressionAuc']}")
    print(f"k-NN: K = {best_k}, test MAE {knn_mae:.3f} stars (fix average only: {baseline_mae:.3f})")


if __name__ == "__main__":
    main()
