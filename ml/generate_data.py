"""Generate the synthetic users that the Exposed models are trained on.

Every row is one fictional person with:
  - the same exposure features the app detects in a scan,
  - an awareness score (0 to 4), the result of the in-app phishing quiz,
  - the outcome of one simulated, targeted phishing email (clicked: 0 or 1),
  - how useful they rated each fix they needed (1 to 5 stars, empty if the fix did not apply).

The click outcome is drawn from a logistic process whose effects come from the assumptions
documented in ml/README.md. Random noise is added on purpose, so the data is not perfectly
separable and the model has to learn the pattern instead of reading off a rule.

Usage:
    python ml/generate_data.py            (writes ml/data/synthetic_users.csv)
"""

from pathlib import Path

import numpy as np
import pandas as pd

SEED = 42
N_USERS = 5000
OUT = Path(__file__).parent / "data" / "synthetic_users.csv"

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

# Fixes, one per exposure feature (the awareness feature has no fix, it improves with practice).
FIXES = [
    "breach-email",
    "employer-public",
    "email-format",
    "phone-forum",
    "routine-location",
    "manager-name",
    "security-answers",
    "github-email",
]
FIX_FEATURE = dict(zip(FIXES, FEATURES[:8]))
FIX_EFFORT = {
    "breach-email": 15, "employer-public": 5, "email-format": 4, "phone-forum": 10,
    "routine-location": 3, "manager-name": 5, "security-answers": 8, "github-email": 4,
}

# Effect of each feature on the log-odds of clicking a targeted phishing email.
BASE_LOGIT = -2.4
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


def sample_profiles(rng: np.random.Generator, n: int) -> pd.DataFrame:
    """Draw exposure profiles. Some features are correlated, as they are in real life."""
    online_presence = rng.beta(2, 2, n)  # 0 = very private person, 1 = shares a lot

    def flag(base, weight):
        p = np.clip(base + weight * (online_presence - 0.5), 0.02, 0.98)
        return (rng.random(n) < p).astype(int)

    employer_public = flag(0.55, 0.6)
    df = pd.DataFrame({
        "unresolved_breaches": np.clip(rng.poisson(1.1, n), 0, 5),
        "employer_public": employer_public,
        # a guessable work email needs a known employer
        "work_email_exposed": employer_public * (rng.random(n) < 0.6).astype(int),
        "phone_public": flag(0.30, 0.4),
        "routine_visible": flag(0.40, 0.8),
        # naming a manager is much more common when the employer is already public
        "manager_named": (rng.random(n) < np.where(employer_public == 1, 0.45, 0.10)).astype(int),
        "personal_answers_public": flag(0.45, 0.7),
        "email_in_commits": flag(0.20, 0.2),
        "awareness": rng.binomial(4, 0.5, n),
    })
    return df


def sample_clicks(rng: np.random.Generator, df: pd.DataFrame) -> np.ndarray:
    logit = np.full(len(df), BASE_LOGIT)
    for feature, effect in EFFECTS.items():
        logit += effect * df[feature].to_numpy()
    logit += PRETEXT_BONUS * df["employer_public"].to_numpy() * df["manager_named"].to_numpy()
    logit += rng.normal(0, 0.5, len(df))  # unobserved personal factors
    p = 1 / (1 + np.exp(-logit))
    return (rng.random(len(df)) < p).astype(int)


def sample_ratings(rng: np.random.Generator, df: pd.DataFrame) -> pd.DataFrame:
    """Star ratings (1 to 5) for every fix a person needed. Fixes they did not need stay empty.

    People find a fix more useful when it is quick, when it closes an exposure that attackers
    use often, and, for people with low awareness, when it is simple to follow.
    """
    usefulness = {
        "breach-email": 4.0, "employer-public": 3.8, "email-format": 3.2, "phone-forum": 3.6,
        "routine-location": 3.4, "manager-name": 3.3, "security-answers": 2.8, "github-email": 3.0,
    }
    ratings = {}
    awareness = df["awareness"].to_numpy()
    employer = df["employer_public"].to_numpy()
    # how many other exposures a person has: people with many open issues value quick wins more
    open_issues = (df[FEATURES[:8]].to_numpy() > 0).sum(axis=1)
    for fix, feature in FIX_FEATURE.items():
        needed = df[feature].to_numpy() > 0
        stars = np.full(len(df), usefulness[fix] - 0.3)
        quick = FIX_EFFORT[fix] <= 5
        # low awareness: quick, concrete fixes feel more useful; high awareness: the thorough ones
        stars += np.where(quick, 0.35 * (2 - awareness), 0.30 * (awareness - 2))
        stars += np.where(quick, 0.15 * (open_issues - 3), 0.0)
        if fix == "manager-name":
            stars += 1.4 * employer - 0.4  # the pretext only works when the employer is known too
        if fix == "email-format":
            stars += 1.0 * df["manager_named"].to_numpy() - 0.3
        if fix == "breach-email":
            stars += 0.35 * df["unresolved_breaches"].to_numpy()
        if fix == "phone-forum":
            stars += 0.9 * employer - 0.4  # a phone number plus employer enables a convincing call
        if fix == "routine-location":
            stars += 0.8 * df["phone_public"].to_numpy() - 0.2
        if fix == "github-email":
            stars += 0.8 * df["work_email_exposed"].to_numpy() - 0.2
        stars += rng.normal(0, 0.5, len(df))
        stars = np.clip(np.rint(stars), 1, 5)
        ratings[f"rating_{fix}"] = np.where(needed, stars, np.nan)
    return pd.DataFrame(ratings)


def main() -> None:
    rng = np.random.default_rng(SEED)
    df = sample_profiles(rng, N_USERS)
    df["clicked"] = sample_clicks(rng, df)
    df = pd.concat([df, sample_ratings(rng, df)], axis=1)
    df.insert(0, "user_id", [f"u{i:05d}" for i in range(N_USERS)])

    OUT.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(OUT, index=False, float_format="%.0f")
    print(f"Wrote {len(df)} synthetic users to {OUT}")
    print(f"Click rate: {df['clicked'].mean():.1%}")


if __name__ == "__main__":
    main()
