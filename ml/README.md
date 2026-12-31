# Exposed: synthetic data and models

This folder contains everything needed to rebuild the two models that power the app:

| File | What it does |
|---|---|
| `llm_personas.py` | Step 1a: asks a language model to write 5,000 synthetic people (`data/llm_personas/`) |
| `generate_data.py` | Step 1b: cleans the personas, adds the quiz result and the click outcome, writes `data/synthetic_users.csv` and a quality report |
| `train.py` | Step 2: trains the decision tree and the k-NN recommender, evaluates them, and exports them to `src/model/` for the app |
| `data/personas.csv` | The text part of every persona (name, job, bio, online habits, comment) |
| `output/data_quality.txt` | Diversity, duplicates, corrections and the exposures by occupation |
| `output/tree.txt`, `output/tree.png` | The trained tree as rules and as a picture |
| `requirements.txt` | Python packages |

## How to run

```bash
pip install -r ml/requirements.txt
python ml/llm_personas.py      # optional: needs an OpenAI API key in ml/.env, costs about $0.70
python ml/generate_data.py
python ml/train.py
```

The LLM answers are saved in `data/llm_personas/`, so the first command is only needed to write new people. `generate_data.py` and `train.py` work without a key and use a fixed random seed (42): running them again gives exactly the same data, models and numbers. After `train.py`, the app picks up the new model files on the next `npm run dev` or `npm run build`.

## Why synthetic data, and why an LLM

The app needs to know how likely a person is to click a phishing email written for them, given what is public about them. Real data of this kind (results of targeted phishing tests linked to each person's public exposure) is not public, and collecting it would mean phishing real people. So the training data is generated.

A purely random generator struggles to stay realistic and diverse over thousands of rows: the people end up as variations of the same average person, and the links between someone's life and what they share online (a developer's email in public commits, a tradesperson's phone number in ads, a retired person's birthday on Facebook) have to be invented one by one. A language model knows these patterns. But a language model is not reliable with numbers: it does not give calibrated probabilities and it tends to give everyone similar scores. So the work is split:

| Part | Done by | Why |
|---|---|---|
| Who the person is: job, age, life, habits | LLM | Realism and diversity |
| What is public about them (the 8 exposures) | LLM | Follows from their job and habits |
| Hidden traits: workload, comfort with technology, security training | LLM | Follows from their life |
| Their own view of each fix | LLM | Their time, skills and worries |
| The mix of jobs, ages, countries, online presence | Python (fixed shares) | So the 5,000 people are diverse and not chosen by the LLM |
| Cleaning and checks | Python | Catch impossible answers and repetition |
| Quiz result | Python | Should vary like a real test score |
| Did they click | Python (documented logistic model) | Needs calibrated probabilities |
| How much a fix is worth given the other exposures | Python (fixed values) | The LLM ignored combinations (see below) |

## Step 1a: the LLM writes the people

Python first draws a "seed" for each of the 5,000 people from fixed shares:

- **occupation**: 17 groups, from office work and retail to healthcare, software, trades, students and retired people. Retired only from age 55 (70% of people over 65), students mostly under 45.
- **age band** (18 to 80), **gender** and **country** (Greece 45%, the rest from 8 other European countries).
- **online presence**: low (30%), medium (45%) or high (25%).

The seeds are sent to the model (`gpt-6-luna`) in 250 batches of 20, with a system prompt that defines every exposure exactly as the app's scan sees it (see `SYSTEM` in `llm_personas.py`). The answers come back in a strict JSON schema, so every person has every field. For each seed the model returns a first name, age, job title, workplace, a short bio, their online habits, the 8 exposures, workload (1 to 5), comfort with technology (1 to 5), whether they had security training, a 1 to 5 rating for every fix that applies to them and one sentence in their own voice about the fix that matters most.

Three examples from `data/personas.csv`:

| Person | Bio (written by the LLM) |
|---|---|
| Mateo, 41, physiotherapist, Spain | A physiotherapist in Zaragoza who shares childcare with his partner and prefers quiet weekends hiking in the nearby foothills. |
| Stavros, 22, municipal records assistant, Greece | A recent graduate living with his parents in Peristeri, saving for his own place and playing five-a-side football. |
| Owen, 22, graduate research assistant, UK | Finishing an engineering degree in Sheffield and sharing a house with three coursemates near campus. |

The whole run used 544,366 input and 1,318,579 output tokens, about $0.71.

## Step 1b: Python turns the personas into training data

**Cleaning.** Values out of range are clipped and impossible combinations corrected. Every correction is counted in `output/data_quality.txt`. Out of 5,000 people only 3 needed one: 1 guessable work email without a public employer, and 2 ratings for fixes that did not apply.

**Quality checks.**

| Check | Result |
|---|---|
| People written | 5,000 of 5,000 |
| Different job titles | 1,381 |
| Different first names | 392 |
| Different exposure profiles (of 768 possible) | 240 |
| Duplicate bios | 0 |

The exposures follow the person's job (share of each group with the exposure). The prompt only hinted at this for one of them (email in commits, "mostly developers and students in tech"); the other differences come from the LLM:

| Group | Employer public | Phone public | Manager named | Security answers public | Email in commits |
|---|---|---|---|---|---|
| Software and IT | 74% | 3% | 29% | 11% | 89% |
| Management and executives | 89% | 48% | 74% | 35% | 1% |
| Trades and logistics | 42% | 79% | 27% | 36% | 0% |
| Retired | 7% | 34% | 7% | 83% | 0% |
| University students | 28% | 4% | 7% | 57% | 47% |

**Quiz result** (`awareness`, 0 to 4 right): each of the 4 quiz emails is judged correctly with a chance that rises with comfort with technology and security training and falls a little with workload. Average: 2.3.

**The click.** The chance of clicking follows a logistic model. Each exposure adds to the log-odds and each correct quiz answer subtracts:

| Factor | Effect on log-odds | Reasoning |
|---|---|---|
| Starting point | −3.0 | With no exposure and an average person, very few click |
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
| Workload (LLM, hidden) | +0.35 per point above 3 | Rushed people check senders less |
| Comfort with technology (LLM, hidden) | −0.20 per point above 3 | |
| Everything else | random, sd 0.3 | Mood, timing, the exact email |

The click is then a random draw with that probability. Click rate: 20.1%. The effect sizes are design assumptions, chosen so that the order of importance matches what security awareness research reports (pretexts built on work context and named colleagues are the most effective), not values measured on real people. The two hidden traits are not visible to the app, so they act like real unobserved differences between people.

**Fix ratings.** The final star rating is the LLM's rating (the person's own view) plus a fixed combination value, plus small noise (sd 0.4), rounded and kept between 1 and 5. The combination value is how much the fix is worth given the person's other public details, for example +1.2 for removing the manager's name when the employer is also public (CEO fraud), +0.8 for hiding a phone number when the employer is public (a fake call from IT), +0.3 per extra breach for changing leaked passwords. All values are in `COMBINATION_VALUE` in `generate_data.py`.

Why this was needed: the LLM's own ratings were almost the same for everyone (for example "hide your employer" got 2 stars from nearly every person, whatever else was public), so the recommender had nothing to learn: k-NN was 0.408 stars off against 0.411 for the plain average. A second LLM pass, with instructions to think about combinations, made it worse: almost every fix got 4 or 5 stars. With the combination values the recommender beats the average (below).

## Step 2: the models

### Click prediction: decision tree (CART)

- `DecisionTreeClassifier` with the Gini criterion, as in the course tutorial: every split is one question about one feature, and each leaf stores how many people of each class landed there. The predicted click chance is the share of clickers in the leaf.
- 80% of the users are used for training and 20% are held out for testing (stratified).
- The depth is chosen with 5-fold cross validation on the training set (ROC AUC). Depths 4 to 8 all scored about 0.81, so the smallest, depth 4, was kept because a shorter tree is easier to explain in the app. Every leaf must hold at least 40 people.
- **Monotonic constraints.** Each exposure can only raise the predicted click chance, and a better quiz result can only lower it. The first version of the tree did not have this, and testing in the app showed that marking one fix as done could raise the click chance, because the tree had learned a small accidental pattern. With the constraint, all 19,712 checks (every profile, every single fix and every quiz step) were run and none increases the risk.

Results on the 1,000 test users:

| Metric | Value |
|---|---|
| Depth / leaves | 4 / 12 |
| ROC AUC | 0.84 |
| Ceiling: AUC of the true probabilities, which also use the hidden traits | 0.89 |
| Logistic regression ROC AUC, for comparison | 0.89 |
| Accuracy | 83.6% (79.9% if it always predicted "no click") |
| Brier score | 0.119 |

Calibration, the most important check for an app that shows a percentage:

| Predicted chance | People | Average predicted | Actually clicked |
|---|---|---|---|
| 0 to 15% | 450 | 5% | 4% |
| 15 to 30% | 266 | 23% | 16% |
| 30 to 50% | 171 | 39% | 39% |
| over 50% | 113 | 64% | 66% |

The 15 to 30% band is a little too high (23% predicted, 16% clicked). The tree puts several different profiles in the same leaf there, so they share one average. Deeper trees showed no overall gain in cross validation and would make the explanation in the app longer, so depth 4 was kept.

The tree relies on whether the manager is named (69% of the importance), the number of breaches (17%) and the quiz result (11%).

**Why accuracy is not the main metric.** Only 1 in 5 people click, so a model that always says "no click" is already 80% accurate. The app never shows a yes/no answer; it shows a probability, so what matters is that the probabilities are well ordered (AUC) and match reality (calibration).

**Why a tree and not logistic regression.** Logistic regression is more accurate here, because the click was generated by a logistic process. The tree was kept because the app shows each user the exact questions that led to their prediction ("Manager named in posts? Yes → 2 or more breaches? Yes → ..."), which a logistic regression cannot do as clearly, and because it is the method taught in the course. The cost is a coarser prediction: some fixes do not change the predicted click chance on their own, which the app explains to the user.

### Fix plan: k-nearest neighbors recommender

Following the course k-NN tutorial:

1. Each user is a vector of the 9 features, each scaled to 0 to 1 (breaches divided by 5, quiz by 4).
2. **distance** = average absolute gap over the features, **match** = 1 − distance.
3. Keep the K users with the highest match.
4. For each fix, drop neighbors who did not need that fix (they have no rating).
5. Predicted rating = match-weighted average of the remaining neighbors' stars.

K was chosen on a validation split of the training users:

| K | 5 | 10 | 20 | 40 | **80** | 160 |
|---|---|---|---|---|---|---|
| Average error (stars) | 0.565 | 0.556 | 0.553 | 0.549 | **0.545** | 0.552 |

A large K works best here because part of each rating comes from the person's hidden traits and own view, which the neighbors cannot share; averaging over more neighbors removes that noise, until K = 160 starts mixing in people who are too different. On the test users the predicted rating is off by **0.555 stars** on average, against **0.618 stars** when every fix simply gets its average rating.

The app ships a random sample of 1,500 training users as neighbors, to keep the download small. With those the error is **0.564 stars**, a 9% improvement over the average rating. This is the number shown in the app.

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
