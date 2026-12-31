# Exposed: V3 Report (data, model and connection)

| | |
|---|---|
| **Author** | Anastasia Kynigopoulou (solo project) |
| **Team** | 104 |
| **Assignment** | HW3, synthetic data, model training and connection to the app |
| **Date** | December 2026 |

In V1 and V2 the click prediction and the fix ranking were hand written formulas. In V3 both are replaced by trained models: a decision tree that predicts the chance of clicking a phishing email written for you, and a k-nearest-neighbors recommender that ranks the fixes. Both are trained on 5,000 synthetic people written by a language model and completed in Python, and both run inside the app. V3 also adds two features that feed the models: "Check yourself", where anyone gets a prediction and a fix plan from their own answers, and the "Real or phishing?" quiz that was planned after the HW2 interviews.

Live demo (V3): https://exposed-app.vercel.app

## Where each step is done

| Step of the assignment | Where | Summary |
|---|---|---|
| 1. Generate synthetic data | [`ml/llm_personas.py`](ml/llm_personas.py), [`ml/generate_data.py`](ml/generate_data.py), [`ml/data/`](ml/data/) | 5,000 people written by an LLM from diverse seeds, then cleaned, checked and given a quiz result, a click outcome and fix ratings in Python |
| 2. Train the model | [`ml/train.py`](ml/train.py), [`src/model/metrics.json`](src/model/metrics.json) | Decision tree (CART, Gini) for the click, k-NN for the fixes, both evaluated on 1,000 unseen people |
| 3. Connect the model to the app | [`src/services/model.js`](src/services/model.js), [`src/screens/SelfCheck.jsx`](src/screens/SelfCheck.jsx), [`src/screens/Quiz.jsx`](src/screens/Quiz.jsx) | The app runs both models on the user's findings and quiz result. New features: Check yourself, the quiz, the prediction path, the test results screen |
| 4. Test and fix | [Section 4](#4-testing-what-was-found-and-fixed), [Known issues](README.md#known-issues-and-limitations) | Data, models and every screen tested; 15 issues fixed, 9 limitations documented |
| 5. Push the final version | This repository, live demo | |

## 1. Synthetic data

The app needs to know how likely someone is to click a targeted phishing email, given what is public about them. Real data of this kind does not exist publicly, and collecting it would mean phishing real people, so the training data is generated.

Each synthetic person has exactly the inputs the app can observe, so the model can be applied to a real scan without any translation:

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

### LLM and Python, each for what it does well

Keeping thousands of rows realistic and diverse is hard with random numbers alone: people turn into variations of one average person. A language model knows how a nurse, a developer or a retired teacher lives and what they share online. But it is not reliable with numbers: it does not give calibrated probabilities and gives everyone similar scores. So the work is split:

| Part | Done by |
|---|---|
| The mix of occupations, ages, genders, countries and online presence (fixed shares) | Python |
| Each person: job, workplace, bio, online habits | LLM |
| What is public about them (the 8 exposures) | LLM |
| Hidden traits: workload, comfort with technology, security training | LLM |
| Their own rating of each fix that applies to them | LLM |
| Cleaning, checks, quality report | Python |
| Quiz result, the click, the value of a fix given the other exposures | Python, with documented numbers |

**Step 1a, the LLM writes the people** ([`ml/llm_personas.py`](ml/llm_personas.py)). Python draws a seed for each person: one of 17 occupation groups (retail, office work, healthcare, software, trades, students, retired people and more), an age band from 18 to 80, gender, one of 9 European countries and a low, medium or high online presence. The seeds go to the model (`gpt-6-luna`) in 250 batches of 20, with a prompt that defines every exposure exactly as the app's scan sees it, and the answers come back in a strict JSON schema. All answers are saved in `ml/data/llm_personas/`, so the rest of the pipeline runs without an API key. Cost of the whole run: about $0.71.

Examples from [`ml/data/personas.csv`](ml/data/personas.csv):

| Person | Bio (written by the LLM) |
|---|---|
| Mateo, 41, physiotherapist, Spain | A physiotherapist in Zaragoza who shares childcare with his partner and prefers quiet weekends hiking in the nearby foothills. |
| Stavros, 22, municipal records assistant, Greece | A recent graduate living with his parents in Peristeri, saving for his own place and playing five-a-side football. |

**Step 1b, Python completes the data** ([`ml/generate_data.py`](ml/generate_data.py)):

1. **Cleaning.** Out-of-range values are clipped and impossible combinations corrected, and every correction is counted.
2. **Quiz result.** Each of the 4 quiz emails is judged correctly with a chance that rises with comfort with technology and training.
3. **The click.** A logistic model where each exposure raises the chance and each correct quiz answer lowers it. A public employer together with a named manager gets an extra boost (the classic CEO fraud pretext). The two hidden traits add to it (rushed people check less), and they are not visible to the app, like real differences between people. The click is then drawn at random with that probability. Click rate: 20.1%.
4. **Fix ratings.** The LLM's rating (the person's own view) plus a fixed value for how much the fix is worth given the other exposures, for example removing the manager's name is worth more when the employer is also public. Why this was needed is issue 2 in section 4.

All effect sizes and the reasoning behind each are in [`ml/README.md`](ml/README.md#step-1b-python-turns-the-personas-into-training-data).

### Checking realism and diversity

The full report is in [`ml/output/data_quality.txt`](ml/output/data_quality.txt).

| Check | Result |
|---|---|
| People written | 5,000 of 5,000 |
| Corrections needed | 3 (1 work email without a public employer, 2 ratings for fixes that did not apply) |
| Different job titles | 1,381 |
| Different exposure profiles | 240 |
| Duplicate bios | 0 |

The exposures follow each person's job. The prompt only hinted at this for one of them (email in commits, "mostly developers and students in tech"); the other differences come from the LLM:

| Group | Employer public | Phone public | Manager named | Security answers public | Email in commits |
|---|---|---|---|---|---|
| Software and IT | 74% | 3% | 29% | 11% | 89% |
| Management and executives | 89% | 48% | 74% | 35% | 1% |
| Trades and logistics | 42% | 79% | 27% | 36% | 0% |
| Retired | 7% | 34% | 7% | 83% | 0% |
| University students | 28% | 4% | 7% | 57% | 47% |

## 2. Training

### Click prediction: decision tree

The tree follows the method from the course: every node asks one question about one feature, every leaf stores the count of people who did not click and who clicked (n0, n1), and splits are chosen to minimise the Gini impurity.

- 80 / 20 stratified split into training and test people.
- Depth chosen with 5-fold cross validation on the training people only. Depths 4 to 8 all scored about the same (AUC 0.808 to 0.809), so the smallest, depth 4, was kept because it is easier to explain. At least 40 people per leaf.
- Monotonic constraints: an exposure can only raise the risk and a better quiz result can only lower it (see issue 1 in section 4).

![The trained tree](ml/output/tree.png)

| Test set, 1,000 people | Value | What it means |
|---|---|---|
| ROC AUC | **0.84** | How well it ranks clickers above non-clickers (0.5 is guessing) |
| Ceiling | 0.89 | AUC of the true probabilities, which also use the hidden traits the app cannot see |
| Logistic regression AUC | 0.89 | For comparison (see below) |
| Accuracy | 83.6% | Above the 79.9% of always saying "no click", which is a high bar when only 1 in 5 click |
| Brier score | 0.119 | Average squared error of the probabilities |

Since the app shows a percentage, the key check is whether the percentages are right:

| Predicted chance | People | Predicted on average | Actually clicked |
|---|---|---|---|
| 0 to 15% | 450 | 5% | 4% |
| 15 to 30% | 266 | 23% | 16% |
| 30 to 50% | 171 | 39% | 39% |
| over 50% | 113 | 64% | 66% |

Three of the four bands match closely. The 15 to 30% band is too high, because one leaf groups several profiles together; a deeper tree did not improve the overall result in cross validation, so it was kept and noted in the README.

The tree relies mostly on whether the manager is named (69% of the importance), then the number of breaches (17%) and the quiz result (11%).

**Tree or logistic regression?** The logistic regression is more accurate here, because the click was generated by a logistic process. The tree was kept because the app shows every user the exact questions behind their prediction, which is what makes the number believable. In the HW2 interviews, 4 of 5 reviewer teams did not understand where the 77% came from. The tree is also the method taught in the course.

### Recommender: k-nearest neighbors

Implemented as in the course tutorial "People like you":

1. Every person is a vector of the 9 features scaled to 0 to 1.
2. distance = average gap over the features, match = 1 − distance.
3. The K people with the highest match are the neighbors.
4. For each fix, neighbors who did not need it are left out.
5. Predicted rating = match-weighted average of the neighbors' stars.

K was chosen on a validation split of the training people:

| K | 5 | 10 | 20 | 40 | **80** | 160 |
|---|---|---|---|---|---|---|
| Average error (stars) | 0.565 | 0.556 | 0.553 | 0.549 | **0.545** | 0.552 |

Small K follows a few people too closely, large K drifts towards the crowd, as the tutorial describes. A fairly large K wins here because part of every rating is the person's own view, which neighbors cannot share. On the test people, K = 80 predicts ratings with an average error of **0.555 stars**, against **0.618** when each fix gets its overall average rating. The app ships 1,500 of the 4,000 training people to stay light, and with those the error is **0.564 stars**, a 9% improvement over the average.

## 3. Connecting the models to the app

`ml/train.py` exports the tree (every node and leaf count), the k-NN neighbors (1,500 training people) and all metrics to `src/model/*.json`. `src/services/model.js` runs them in the browser, so the live demo still needs no server.

**Are the predictions in the app correct?** The tree in the app was compared with the scikit-learn tree on all 3,840 possible inputs (every combination of exposures, breaches and quiz results): the predictions are the same. The k-NN in the app was run on the 1,000 test people and gives the 0.564 stars reported above.

| Screen | What the models do there |
|---|---|
| **Check yourself** (new) | 8 questions, one per exposure the models know. The answers become the input of both models, so every screen below shows the person's own result |
| **Home** | The click chance comes from the tree (54% for the demo profile before the quiz) and shows how many similar people it is based on. Tapping it shows the questions the tree asked. "Fix the top 3" shows the click chance after those fixes (54% → 9%) |
| **Real or phishing? quiz** (new) | Four emails to judge. The result is stored and becomes the awareness input of both models. For the demo profile, 0 or 1 right gives 78%, 2 right 54%, 3 or 4 right 44% |
| **Fix plan** | Ranked by `k-NN stars + (drop in click chance) / 10`. Each card shows the predicted rating, the click chance after the fix and the reason it is ranked there. Marking a fix as done recalculates everything |
| **Exposure detail** | Shows the click chance after fixing that exposure |
| **How it works** | The user's own path through the tree, the test results of both models and the calibration table, read from `metrics.json` |

![Quiz and prediction](docs/hw3/quiz-and-prediction.png)

### Check yourself: the models on any person

The demo scan always returns the same profile, so on its own it shows the models working for one person only. Check yourself asks the 8 things a scan would look up (for example "Can a stranger see where you work?", with a hint on how to check). From the answers the app builds the person's own findings, score, prediction, tree path, fix plan and simulated attack. For example, someone with 1 leaked password in use, a public employer, a public phone number and a named manager gets 26%, and 2% after the top 3 fixes. Answering like the demo profile gives the same 54%, and answering No to everything gives 2%.

It never asks for the details themselves, only whether they are public, and the answers stay on the device. That is why the attack email shows placeholders such as "[your employer]". The result screen says that this is an estimate from synthetic people and not a measurement.

![Check yourself](docs/hw3/check-yourself.png)

### The quiz

Why the quiz was needed too: a scan can only see what is public, but whether a person falls for phishing also depends on whether they can spot it. Without the quiz, the model would have to assume the same awareness for everyone. With it, two people with the same exposures get different predictions and different fix plans.

## 4. Testing: what was found and fixed

The data was checked with the quality report, the models on unseen people, and the app screen by screen: all 8 fixes were marked as done one by one, the quiz was played and retaken, and the prediction was checked for every profile, every single fix and every quiz step (19,712 checks). Check yourself was tested with all 576 possible sets of answers, each with every quiz result.

| # | Issue found | Fix |
|---|---|---|
| 1 | Marking a fix as done could **raise** the click chance, because the first tree had learned a small accidental pattern | Monotonic constraints in the tree. All 19,712 checks pass: no fix raises the risk |
| 2 | The LLM gave almost the same rating to a fix whatever else was public (for example 2 stars for hiding the employer from nearly everyone), so k-NN was no better than the average (0.408 against 0.411 stars). A second LLM pass with instructions about combinations rated almost everything 4 or 5 | The rating is now the LLM's rating plus a fixed combination value in Python. k-NN in the app now beats the average by 9% |
| 3 | The first test batch had seeds like a 45 year old "retired" person, because occupation and age were drawn separately | Occupation is now drawn to fit the age (retired only from 55, students mostly under 45) |
| 4 | The LLM people share more than the first estimate, so the click rate came out at 27% | The starting point of the click model was lowered (−2.4 to −3.0), back to about 1 in 5 |
| 5 | In V2 the click chance was a curve of the score, so it could not reflect which details are public together | Replaced by the tree. The "Score and click chance" sheet was rewritten to explain the difference and show the tree path |
| 6 | "±6%" next to the click chance was not based on anything | Replaced by the number of similar people the prediction is based on |
| 7 | "How it works" listed "Account age" as a model input, which it is not | The list is now generated from the model's actual features |
| 8 | The welcome slide and "How it works" still described the old ranking ("risk removed per minute") | Rewritten for the k-NN ranking |
| 9 | The fix plan showed "−22% click", which could be read as 22% of the current value | Shows "click → 9%", the chance after the fix |
| 10 | In the tree path, a "Yes" to "2 or more quiz answers right?" was shown in red, as if it were bad | Answers are coloured by whether they raise or lower the risk |
| 11 | When the quiz was not taken, the "average result used" note was repeated on every quiz question in the path | Shown once |
| 12 | Retaking the quiz said "average quiz result assumed" for the previous chance, which was wrong | Shows the previous result instead |
| 13 | In the quiz, the chosen answer looked greyed out and the two buttons had different heights | Same height, chosen answer highlighted |
| 14 | The app always showed the same demo person, so nobody could see the models work for themselves | Added Check yourself. All screens now read the active profile instead of the demo data |
| 15 | For a few rare profiles none of the 80 neighbors had needed a fix, and the app still said "people with a profile like yours rated it 3.0" (11 of 12,480 cases) | The fix now gets its average rating, and the text says so |

Saved data from V2 used the old format, so the storage key was changed and old data is cleared on first load.

The issues that could not be fully fixed, why, and what was tried, are in the README under [Known issues and limitations](README.md#known-issues-and-limitations).

## 5. How to check the work

```bash
pip install -r ml/requirements.txt
python ml/llm_personas.py       # optional: needs an OpenAI API key, the answers are already saved
python ml/generate_data.py      # cleaning, quiz, click, quality report
python ml/train.py              # trains, prints the results, exports to src/model/
npm install
npm run dev                     # the app with the new models
```

`train.py` prints:

```
Decision tree: depth 4, 12 leaves
  test AUC 0.842 (ceiling with the hidden traits: 0.891), accuracy 0.836 (always guessing 'no click': 0.799)
  for comparison, logistic regression AUC 0.889
k-NN: K = 80, test MAE 0.555 stars (fix average only: 0.618), in the app with 1500 neighbors 0.564
```
