# Exposed: V3 Report (data, model and connection)

| | |
|---|---|
| **Author** | Anastasia Kynigopoulou (solo project) |
| **Team** | 104 |
| **Assignment** | HW3, synthetic data, model training and connection to the app |
| **Date** | December 2026 |

In V1 and V2 the click prediction and the fix ranking were hand written formulas. In V3 both are replaced by trained models: a decision tree that predicts the chance of clicking a phishing email written for you, and a k-nearest-neighbors recommender that ranks the fixes. Both are trained on synthetic users and run inside the app. V3 also adds the "Real or phishing?" quiz that was planned after the HW2 interviews, and its result is an input of the model.

Live demo (V3): https://exposed-app.vercel.app

## Where each step is done

| Step of the assignment | Where | Summary |
|---|---|---|
| 1. Generate synthetic data | [`ml/generate_data.py`](ml/generate_data.py), [`ml/data/synthetic_users.csv`](ml/data/synthetic_users.csv) | 5,000 fictional users with 9 features, a click outcome and fix ratings |
| 2. Train the model | [`ml/train.py`](ml/train.py), [`src/model/metrics.json`](src/model/metrics.json) | Decision tree (CART, Gini) for the click, k-NN for the fixes, both evaluated on 1,000 unseen users |
| 3. Connect the model to the app | [`src/services/model.js`](src/services/model.js), [`src/screens/Quiz.jsx`](src/screens/Quiz.jsx) | The app runs both models on the user's findings and quiz result. New features: the quiz, the prediction path, the test results screen |
| 4. Test and fix | [Section 4](#4-testing-what-was-found-and-fixed), [Known issues](README.md#known-issues-and-limitations) | Every screen tested; 11 issues fixed, 7 limitations documented |
| 5. Push the final version | This repository, live demo | |

## 1. Synthetic data

The app needs to know how likely someone is to click a targeted phishing email, given what is public about them. Real data of this kind does not exist publicly, and collecting it would mean phishing real people, so the training data is generated.

Each synthetic user has exactly the inputs the app can observe, so the model can be applied to a real scan without any translation:

| Feature | Values | Where it comes from in the app |
|---|---|---|
| Breaches with a password still in use | 0 to 5 | Breach finding |
| Employer public | 0 / 1 | LinkedIn / Instagram finding |
| Work email guessable | 0 / 1 | Email format finding |
| Phone public | 0 / 1 | Forum finding |
| Routine visible | 0 / 1 | Location tag finding |
| Manager named | 0 / 1 | LinkedIn post finding |
| Security answers public | 0 / 1 | Personal details finding |
| Email in public commits | 0 / 1 | GitHub finding |
| Quiz result (awareness) | 0 to 4 | New quiz |

How the data is built (full table of assumptions in [`ml/README.md`](ml/README.md#step-1-the-synthetic-users)):

1. **Profiles with realistic correlations.** Each person has a hidden "online presence" level; people who share more have more exposures. A guessable work email requires a known employer, and people with a public employer are much more likely to name their manager.
2. **The click.** A logistic model where each exposure raises the chance and each correct quiz answer lowers it. A public employer together with a named manager gets an extra boost, because that combination is the classic CEO fraud pretext. Random noise stands for everything a scan cannot see (workload, mood, timing). The click is then drawn at random with that probability, so two identical profiles can have different outcomes, as in reality. Overall click rate: 19.8%.
3. **Fix ratings (for the recommender).** For every fix a person needed, a 1 to 5 star rating. Quick fixes are rated higher by people with low awareness and many open issues; thorough fixes by people with high awareness; some fixes matter more in combination (removing the manager's name is worth more when the employer is also public).

Everything uses a fixed random seed, so `python ml/generate_data.py` always produces the same file.

## 2. Training

### Click prediction: decision tree

The tree follows the method from the course: every node asks one question about one feature, every leaf stores the count of people who did not click and who clicked (n0, n1), and splits are chosen to minimise the Gini impurity.

- 80 / 20 stratified split into training and test users.
- Depth chosen with 5-fold cross validation on the training users only. Depths 4 to 8 all scored about the same (AUC 0.720 to 0.723), so the smallest, depth 4, was kept because it is easier to explain. At least 40 people per leaf.
- Monotonic constraints: an exposure can only raise the risk and a better quiz result can only lower it (see issue 1 in section 4).

![The trained tree](ml/output/tree.png)

| Test set, 1,000 users | Value | What it means |
|---|---|---|
| ROC AUC | **0.75** | How well it ranks clickers above non-clickers (0.5 is guessing) |
| Best possible AUC | 0.81 | Using the true probabilities the data was generated from, which no model can beat |
| Logistic regression AUC | 0.81 | For comparison (see below) |
| Accuracy | 81.2% | Only slightly above the 80.2% of always saying "no click", which is expected when only 1 in 5 click |
| Brier score | 0.137 | Average squared error of the probabilities |

Since the app shows a percentage, the key check is whether the percentages are right:

| Predicted chance | People | Predicted on average | Actually clicked |
|---|---|---|---|
| 0 to 15% | 548 | 10% | 9% |
| 15 to 30% | 307 | 23% | 25% |
| 30 to 50% | 103 | 40% | 44% |
| over 50% | 42 | 61% | 62% |

The tree relies mostly on whether the manager is named (61% of the importance), then the quiz result (16%) and the guessable work email (12%).

**Tree or logistic regression?** The logistic regression is more accurate here, because the data was generated by a logistic process. The tree was kept because the app shows every user the exact questions behind their prediction, which is what makes the number believable. In the HW2 interviews, 4 of 5 reviewer teams did not understand where the 77% came from. The tree is also the method taught in the course.

### Recommender: k-nearest neighbors

Implemented as in the course tutorial "People like you":

1. Every user is a vector of the 9 features scaled to 0 to 1.
2. distance = average gap over the features, match = 1 − distance.
3. The K users with the highest match are the neighbors.
4. For each fix, neighbors who did not need it are left out.
5. Predicted rating = match-weighted average of the neighbors' stars.

K was chosen on a validation split of the training users:

| K | 5 | 10 | **20** | 40 | 80 |
|---|---|---|---|---|---|
| Average error (stars) | 0.507 | 0.500 | **0.494** | 0.494 | 0.507 |

Small K follows a few people too closely, large K drifts towards the crowd, as the tutorial describes. On the test users, K = 20 predicts ratings with an average error of **0.49 stars**, against **0.61** when each fix gets its overall average rating, a 19% improvement.

## 3. Connecting the models to the app

`ml/train.py` exports the tree (every node and leaf count), the k-NN neighbors (1,500 training users) and all metrics to `src/model/*.json`. `src/services/model.js` runs them in the browser, so the live demo still needs no server.

| Screen | What the models do there |
|---|---|
| **Home** | The click chance comes from the tree (40% for the demo profile before the quiz) and shows how many similar people it is based on. Tapping it shows the questions the tree asked. "Fix the top 3" shows the click chance after those fixes |
| **Real or phishing? quiz** (new) | Four emails to judge. The result is stored and becomes the awareness input of both models. For the demo profile, 0 or 1 right gives 71%, 2 or more gives 40% |
| **Fix plan** | Ranked by `k-NN stars + (drop in click chance) / 10`. Each card shows the predicted rating, the click chance after the fix and the reason it is ranked there. Marking a fix as done recalculates everything |
| **Exposure detail** | Shows the click chance after fixing that exposure |
| **How it works** | The user's own path through the tree, the test results of both models and the calibration table, read from `metrics.json` |

![Quiz and prediction](docs/hw3/quiz-and-prediction.png)

Why the quiz is the "additional feature" the connection needed: a scan can only see what is public, but whether a person falls for phishing also depends on whether they can spot it. Without the quiz, the model would have to assume the same awareness for everyone. With it, two people with the same exposures get different predictions and different fix plans.

## 4. Testing: what was found and fixed

Every screen was tested in the browser, all 8 fixes were marked as done one by one, the quiz was played and retaken, and the prediction was checked for every possible combination of fixes and quiz results (256 × 5).

| # | Issue found | Fix |
|---|---|---|
| 1 | Marking a fix as done could **raise** the click chance (16% → 19%), because the first tree had learned a small accidental pattern | Monotonic constraints in the tree. All 5,120 combinations checked: no fix raises the risk |
| 2 | In V2 the click chance was a curve of the score, so it could not reflect which details are public together | Replaced by the tree. The "Score and click chance" sheet was rewritten to explain the difference and show the tree path |
| 3 | The first fix ratings hardly depended on the person, so k-NN was no better than the average rating (0.60 against 0.61 stars) | Ratings now depend on the profile, as real usefulness does (for example, removing a manager's name matters more when the employer is public). k-NN now beats the average by 19% |
| 4 | "±6%" next to the click chance was not based on anything | Replaced by the number of similar people the prediction is based on |
| 5 | "How it works" listed "Account age" as a model input, which it is not | The list is now generated from the model's actual features |
| 6 | The welcome slide and "How it works" still described the old ranking ("risk removed per minute") | Rewritten for the k-NN ranking |
| 7 | The fix plan showed "−22% click", which could be read as 22% of the current value | Shows "click → 24%", the chance after the fix |
| 8 | In the tree path, a "Yes" to "2 or more quiz answers right?" was shown in red, as if it were bad | Answers are coloured by whether they raise or lower the risk |
| 9 | When the quiz was not taken, the "average result used" note was repeated on every quiz question in the path | Shown once |
| 10 | Retaking the quiz said "average quiz result assumed" for the previous chance, which was wrong | Shows the previous result instead |
| 11 | In the quiz, the chosen answer looked greyed out and the two buttons had different heights | Same height, chosen answer highlighted |

Saved data from V2 used the old format, so the storage key was changed and old data is cleared on first load.

The issues that could not be fully fixed, why, and what was tried, are in the README under [Known issues and limitations](README.md#known-issues-and-limitations).

## 5. How to check the work

```bash
pip install -r ml/requirements.txt
python ml/generate_data.py      # writes ml/data/synthetic_users.csv
python ml/train.py              # trains, prints the results, exports to src/model/
npm install
npm run dev                     # the app with the new models
```

`train.py` prints:

```
Decision tree: depth 4, 12 leaves
  test AUC 0.75 (best possible on this data: 0.81), accuracy 0.812 (always guessing 'no click': 0.802)
  for comparison, logistic regression AUC 0.806
k-NN: K = 20, test MAE 0.494 stars (fix average only: 0.608)
```
