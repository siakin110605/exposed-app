"""Step 1b: turn the LLM personas into the training data.

The LLM (ml/llm_personas.py) writes who each person is and what is public about them. This
script does the parts an LLM is not reliable at, with fixed, documented numbers:

  1. Cleaning: values out of range are clipped and impossible combinations are corrected
     (for example a guessable work email when the employer is not public). Every correction is counted.
  2. Quiz result (awareness, 0 to 4 correct answers): drawn from the person's comfort with
     technology and security training, so it varies like a real test score.
  3. The click: drawn from a logistic model of the exposures, the quiz result and the two hidden
     traits. LLMs are not good at giving calibrated probabilities, so the outcome is not asked from it.
  4. A quality report (ml/output/data_quality.txt): diversity, duplicates, corrections and
     how the features are spread.

Outputs:
    ml/data/synthetic_users.csv   numbers used for training (one row per person)
    ml/data/personas.csv          the text part of every persona (name, job, bio, comment)

Usage:
    python ml/generate_data.py
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).parent
RAW = ROOT / "data" / "llm_personas"
OUT = ROOT / "data" / "synthetic_users.csv"
OUT_TEXT = ROOT / "data" / "personas.csv"
REPORT = ROOT / "output" / "data_quality.txt"
SEED = 42

# Exposure features, in the same order the app uses them.
FEATURES = [
    "unresolved_breaches",   # breaches where the leaked password is still in use (0 to 5)
    "employer_public",       # employer and role visible on social profiles
    "work_email_exposed",    # work email format guessable and no external sender warning
    "phone_public",          # phone number on a public page
    "routine_visible",       # weekly routine visible from public posts with location tags
    "manager_named",         # manager or colleagues named in public posts
    "personal_answers_public",  # pet name, birthday or similar security answers in public posts
    "email_in_commits",      # personal email in public code commits
    "awareness",             # quiz result, 0 to 4 correct answers
]
FIXES = [
    "breach-email", "employer-public", "email-format", "phone-forum",
    "routine-location", "manager-name", "security-answers", "github-email",
]
FIX_FEATURE = dict(zip(FIXES, FEATURES[:8]))

# Effect of each feature on the log-odds of clicking a targeted phishing email (see ml/README.md).
BASE_LOGIT = -3.0
EFFECTS = {
    "unresolved_breaches": 0.30,  # per breach
    "employer_public": 0.70,
    "work_email_exposed": 0.50,
    "phone_public": 0.55,
    "routine_visible": 0.45,
    "manager_named": 0.50,
    "personal_answers_public": 0.25,
    "email_in_commits": 0.15,
    "awareness": -0.55,           # per correct quiz answer
}
# A named manager is far more convincing when the employer is also public (a ready made pretext).
PRETEXT_BONUS = 0.80
# Hidden traits, written by the LLM, that a scan cannot see. Centred on the middle value 3.
WORKLOAD_EFFECT = 0.35       # per point: rushed people check senders less
TECH_COMFORT_EFFECT = -0.20  # per point
NOISE_SD = 0.3               # everything else (mood, timing, the exact email)

# Fix ratings: the LLM gives each person's own view (time, skills, worries). Tested twice, it rated
# fixes almost the same for everyone and ignored combinations (see ml/README.md), so the value of a
# fix given the person's other public details is added here, with fixed numbers.
COMBINATION_VALUE = {
    "manager-name":     lambda d: 1.2 * d["employer_public"] - 0.4,       # boss name + employer: CEO fraud
    "employer-public":  lambda d: 0.8 * d["manager_named"] + 0.4 * d["work_email_exposed"] - 0.5,
    "email-format":     lambda d: 0.8 * d["manager_named"] - 0.3,         # internal looking email from the boss
    "phone-forum":      lambda d: 0.8 * d["employer_public"] - 0.4,       # fake call from IT or the bank
    "routine-location": lambda d: 0.7 * d["phone_public"] - 0.2,          # a call that knows where you are
    "breach-email":     lambda d: 0.3 * (d["unresolved_breaches"] - 1),   # more leaks, more accounts at risk
    "security-answers": lambda d: 0.5 * (d["unresolved_breaches"] > 0) - 0.2,  # answers + leaked password: resets
    "github-email":     lambda d: 0.7 * d["work_email_exposed"] - 0.2,
}
RATING_NOISE_SD = 0.4


def load_personas():
    rows, seeds = {}, {}
    for path in sorted(RAW.glob("batch_*.json")):
        batch = json.loads(path.read_text(encoding="utf-8"))
        for seed in batch["seeds"]:
            seeds[seed["seed_id"]] = seed
        for person in batch["people"]:
            if person["seed_id"] in seeds and person["seed_id"] not in rows:
                rows[person["seed_id"]] = person
    return seeds, rows


def clean(seeds, rows, report):
    corrections = {"work email without public employer": 0, "value out of range": 0,
                   "rating for a fix that does not apply": 0, "missing rating for a fix that applies": 0,
                   "age outside the seed band": 0}
    records, texts = [], []
    for seed_id, p in rows.items():
        seed = seeds[seed_id]
        r = {"user_id": seed_id}

        def clip(value, low, high):
            if not low <= value <= high:
                corrections["value out of range"] += 1
            return int(min(max(value, low), high))

        r["unresolved_breaches"] = clip(p["unresolved_breaches"], 0, 5)
        for f in FEATURES[1:8]:
            r[f] = int(p[f])
        if r["work_email_exposed"] and not r["employer_public"]:
            r["work_email_exposed"] = 0
            corrections["work email without public employer"] += 1
        r["workload"] = clip(p["workload"], 1, 5)
        r["tech_comfort"] = clip(p["tech_comfort"], 1, 5)
        r["security_training"] = int(p["security_training"])

        for fix, feature in FIX_FEATURE.items():
            stars = p["ratings"].get(fix)
            needed = r[feature] > 0
            if stars is not None and not needed:
                corrections["rating for a fix that does not apply"] += 1
                stars = None
            if stars is None and needed:
                corrections["missing rating for a fix that applies"] += 1
            r[f"rating_{fix}"] = None if stars is None else clip(stars, 1, 5)

        low, high = (int(x) for x in seed["age_band"].split("-"))
        if not low <= p["age"] <= high:
            corrections["age outside the seed band"] += 1
        records.append(r)
        texts.append({"user_id": seed_id, "first_name": p["first_name"], "age": p["age"],
                      "gender": seed["gender"], "country": seed["country"], "occupation_group": seed["occupation"],
                      "online_presence": seed["online_presence"], "job_title": p["job_title"],
                      "workplace": p["workplace"], "bio": p["bio"], "online_habits": p["online_habits"],
                      "fix_comment": p["fix_comment"]})
    report.append("Corrections made to the LLM answers:")
    for name, count in corrections.items():
        report.append(f"  {name}: {count}")
    return pd.DataFrame(records), pd.DataFrame(texts)


def add_ratings(df, rng):
    for fix in FIXES:
        col = f"rating_{fix}"
        llm = df[col].astype(float)
        stars = llm + COMBINATION_VALUE[fix](df).astype(float) + rng.normal(0, RATING_NOISE_SD, len(df))
        df[col] = np.where(llm.isna(), np.nan, np.clip(np.rint(stars), 1, 5))
    return df


def add_awareness_and_clicks(df, rng):
    # quiz result: 4 emails, each judged right with a chance that grows with tech comfort and training
    z = -0.2 + 0.45 * (df["tech_comfort"] - 3) + 0.9 * df["security_training"] - 0.15 * (df["workload"] - 3)
    df["awareness"] = rng.binomial(4, 1 / (1 + np.exp(-z)))

    logit = np.full(len(df), BASE_LOGIT)
    for feature, effect in EFFECTS.items():
        logit += effect * df[feature].to_numpy()
    logit += PRETEXT_BONUS * df["employer_public"].to_numpy() * df["manager_named"].to_numpy()
    logit += WORKLOAD_EFFECT * (df["workload"].to_numpy() - 3)
    logit += TECH_COMFORT_EFFECT * (df["tech_comfort"].to_numpy() - 3)
    # the probability without noise is kept only to measure the best AUC any model could reach
    df["true_probability"] = 1 / (1 + np.exp(-logit))
    logit = logit + rng.normal(0, NOISE_SD, len(df))
    df["clicked"] = (rng.random(len(df)) < 1 / (1 + np.exp(-logit))).astype(int)
    return df


def quality_report(df, text, n_seeds, report):
    report.insert(0, f"People written by the LLM: {len(df)} of {n_seeds} seeds")
    report.append("")
    report.append("Diversity:")
    report.append(f"  different job titles: {text['job_title'].str.lower().str.strip().nunique()}")
    report.append(f"  different first names: {text['first_name'].nunique()}")
    report.append(f"  different exposure profiles (8 exposures): {df[FEATURES[:8]].drop_duplicates().shape[0]}")
    dup_bios = text["bio"].str.lower().str.replace(r"\W+", " ", regex=True).str.strip().duplicated().sum()
    report.append(f"  duplicate bios: {dup_bios}")
    report.append("")
    report.append("Share of people with each exposure, by occupation group:")
    groups = df.join(text.set_index("user_id")["occupation_group"], on="user_id")
    groups["occupation_group"] = groups["occupation_group"].str.split(" \\(").str[0]
    table = groups.groupby("occupation_group")[FEATURES[1:8]].mean().round(2)
    report.append(table.to_string())
    report.append("")
    report.append("Averages: " + ", ".join(f"{f} {df[f].mean():.2f}" for f in
                                           ["unresolved_breaches", "awareness", "workload", "tech_comfort"]))
    report.append(f"Click rate: {df['clicked'].mean():.1%}")


def main() -> None:
    seeds, rows = load_personas()
    if not rows:
        raise SystemExit("No personas found. Run ml/llm_personas.py first.")
    report = []
    df, text = clean(seeds, rows, report)
    df = df.sort_values("user_id").reset_index(drop=True)
    text = text.sort_values("user_id").reset_index(drop=True)
    rng = np.random.default_rng(SEED)
    df = add_awareness_and_clicks(df, rng)
    df = add_ratings(df, rng)
    quality_report(df, text, len(seeds), report)

    cols = ["user_id"] + FEATURES + ["workload", "tech_comfort", "security_training", "true_probability", "clicked"] \
        + [f"rating_{fix}" for fix in FIXES]
    for fix in FIXES:
        df[f"rating_{fix}"] = df[f"rating_{fix}"].astype("Int64")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    df[cols].to_csv(OUT, index=False, float_format="%.4f")
    text.to_csv(OUT_TEXT, index=False)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report[:12]))
    print(f"Wrote {len(df)} users to {OUT}")


if __name__ == "__main__":
    main()
