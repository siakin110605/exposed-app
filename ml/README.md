# Exposed: synthetic data and models

This folder contains everything needed to rebuild the two models that power the app:

| File | What it does |
|---|---|
| `generate_data.py` | Generates 5,000 synthetic users (`data/synthetic_users.csv`) |
| `train.py` | Trains the decision tree and the k-NN recommender, evaluates them, and exports them to `src/model/` for the app |
| `output/tree.txt` | The trained tree as readable rules |
| `requirements.txt` | Python packages |

## How to run

```bash
pip install -r ml/requirements.txt
python ml/generate_data.py
python ml/train.py
```

Both scripts use a fixed random seed (42), so running them again gives exactly the same data, the same models and the same numbers. After `train.py`, the app picks up the new model files on the next `npm run dev` or `npm run build`.

## Why synthetic data

The app needs to know how likely a person is to click a phishing email written for them, given what is public about them. Real data of this kind (results of targeted phishing tests linked to each person's public exposure) is not public, and collecting it would mean phishing real people. So the training data is generated from a set of documented assumptions, with random noise added so that the patterns are realistic and not perfectly clean.

## Step 1: the synthetic users

Every row is one fictional person. The columns are the same features the app detects in a scan, plus the quiz result:

| Column | Values | Meaning |
|---|---|---|
| `unresolved_breaches` | 0 to 5 | Breaches where the leaked password is still in use |
| `employer_public` | 0 / 1 | Employer and role visible on social profiles |
| `work_email_exposed` | 0 / 1 | Work email format can be guessed (only possible if the employer is known) |
| `phone_public` | 0 / 1 | Phone number on a public page |
| `routine_visible` | 0 / 1 | Weekly routine visible from public posts with location tags |
| `manager_named` | 0 / 1 | Manager or colleagues named in public posts |
| `personal_answers_public` | 0 / 1 | Pet name, birthday or similar security answers in public posts |
| `email_in_commits` | 0 / 1 | Personal email in public code commits |
| `awareness` | 0 to 4 | Result of the "Real or phishing?" quiz |
| `clicked` | 0 / 1 | **Target**: did the person click a simulated targeted phishing email |
| `rating_<fix>` | 1 to 5 or empty | How useful the person found each fix they needed (empty if the fix did not apply to them) |

**How the profiles are drawn.** Each person gets a hidden "online presence" value between 0 (very private) and 1 (shares a lot). People who share more are more likely to have each exposure, so the features are correlated, as they are in real life. Two dependencies are built in: a guessable work email needs a known employer, and people with a public employer are much more likely to also name their manager (45% against 10%).

**How the click is drawn.** The chance of clicking follows a logistic model. Each exposure adds to the log-odds and each correct quiz answer subtracts:

| Factor | Effect on log-odds | Reasoning |
|---|---|---|
| Starting point | −2.4 | With no exposure, about 8% click if they got no quiz answer right, and about 3% with an average result |
| Each unresolved breach | +0.30 | Confirms the email is active and gives the attacker old passwords to mention |
| Employer public | +0.70 | The basis of most pretexts (HR, IT, payroll) |
| Work email guessable | +0.50 | The attacker can write to the right inbox |
| Phone public | +0.55 | Enables a follow up call or SMS that makes the email more believable |
| Routine visible | +0.45 | Timing the email when the person is busy or away |
| Manager named | +0.50 | A familiar name lowers suspicion |
| Security answers public | +0.25 | Personal details make the message feel genuine |
| Email in commits | +0.15 | Small: mostly confirms the address |
| Each correct quiz answer | −0.55 | People who spot phishing in practice click less |
| Employer public **and** manager named | +0.80 extra | A real manager at a real employer is the strongest pretext (CEO fraud) |
| Unobserved personal factors | random, sd 0.5 | Mood, workload, timing: things no scan can see |

The click itself is then a random draw with that probability. The resulting click rate is 19.8%, a plausible rate for an email written for the person. The effect sizes are design assumptions, chosen so that the order of importance matches what security awareness research reports (pretexts built on work context and named colleagues are the most effective), not values measured on real people.

**How the ratings are drawn.** Every fix has a base usefulness. On top of that, quick fixes feel more useful to people with low awareness and many open issues, and thorough fixes feel more useful to people with high awareness. Some fixes matter more in combination: removing the manager's name is rated much higher by people whose employer is also public, and hiding a phone number is rated higher when the employer is public. Ratings are rounded to whole stars and get random noise (sd 0.5).

## Step 2: the models

### Click prediction: decision tree (CART)

- `DecisionTreeClassifier` with the Gini criterion, as in the course tutorial: every split is one question about one feature, and each leaf stores how many people of each class landed there. The predicted click chance is the share of clickers in the leaf.
- 80% of the users are used for training and 20% are held out for testing (stratified).
- The depth is chosen with 5-fold cross validation on the training set (ROC AUC). The smallest depth within 0.005 of the best score is kept, because a shorter tree is easier to explain in the app. Every leaf must hold at least 40 people.
- **Monotonic constraints.** Each exposure can only raise the predicted click chance, and a better quiz result can only lower it. The first version of the tree did not have this, and testing in the app showed that marking one fix as done could raise the click chance (16% → 19%), because the tree had learned a small accidental pattern. With the constraint, all 5,120 combinations of fixes and quiz results were checked and none increases the risk.

Results on the 1,000 test users:

| Metric | Value |
|---|---|
| Depth / leaves | 4 / 12 |
| ROC AUC | 0.75 |
| Best possible ROC AUC on this data | 0.81 (using the true probabilities the data was generated from) |
| Logistic regression ROC AUC, for comparison | 0.81 |
| Accuracy | 81.2% (80.2% if it always predicted "no click") |
| Brier score | 0.137 |

Calibration, the most important check for an app that shows a percentage:

| Predicted chance | People | Average predicted | Actually clicked |
|---|---|---|---|
| 0 to 15% | 548 | 10% | 9% |
| 15 to 30% | 307 | 23% | 25% |
| 30 to 50% | 103 | 40% | 44% |
| over 50% | 42 | 61% | 62% |

**Why accuracy is not the main metric.** Only 1 in 5 people click, so a model that always says "no click" is already 80% accurate. The app never shows a yes/no answer; it shows a probability, so what matters is that the probabilities are well ordered (AUC) and match reality (calibration).

**Why a tree and not logistic regression.** Logistic regression comes closer to the best possible AUC, because the data was generated by a logistic process. The tree was kept because the app shows each user the exact questions that led to their prediction ("Manager named in posts? Yes → Quiz: 2 or more right? No → ..."), which a logistic regression cannot do as clearly, and because it is the method taught in the course. The cost is a coarser prediction: some fixes do not change the predicted click chance on their own, which the app explains to the user.

### Fix plan: k-nearest neighbors recommender

Following the course k-NN tutorial:

1. Each user is a vector of the 9 features, each scaled to 0 to 1 (breaches divided by 5, quiz by 4).
2. **distance** = average absolute gap over the features, **match** = 1 − distance.
3. Keep the K users with the highest match.
4. For each fix, drop neighbors who did not need that fix (they have no rating).
5. Predicted rating = match-weighted average of the remaining neighbors' stars.

K was chosen on a validation split of the training users (K = 5, 10, 20, 40, 80); K = 20 had the lowest error. On the test users the predicted rating is off by **0.49 stars** on average, against **0.61 stars** when every fix simply gets its average rating, a 19% improvement.

The app ships a random sample of 1,500 training users as neighbors, to keep the download small.

## Step 3: how the app uses the models

`train.py` writes three files to `src/model/`:

- `tree.json`: every node of the tree (feature, threshold, children) and the class counts of every leaf
- `knn.json`: K, the feature scaling and the 1,500 neighbor profiles with their ratings
- `metrics.json`: all evaluation results, shown on the "How it works" screen

`src/services/model.js` runs both models in the browser, so the live demo needs no server:

- `featuresFor()` turns the user's open findings and quiz result into the model input. Marking a fix as done sets its feature to 0.
- `predictClick()` sends the user down the tree and returns the click chance, the leaf counts and the path of questions.
- `predictRatings()` runs k-NN over the shipped neighbors.
- `rankFixes()` combines both: for every open fix it takes the k-NN predicted rating and the drop in predicted click chance if that fix is done (from the tree), and ranks by `stars + drop / 10` (every 10 points of click chance removed counts as one extra star).

If the quiz has not been taken, the average quiz result of the synthetic users (2 of 4) is used, and the app says so.
