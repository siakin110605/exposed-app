# Exposed

![Exposed](docs/banner.png)

### 🔗 [Try the live demo](https://exposed-app.vercel.app)

Works in any browser, no installation needed. On a phone it opens full screen like a native app.

**Try it in 2 minutes**

1. Go through the welcome slides, choose **Check yourself** and answer the 8 questions.
2. On Home, tap the **predicted click chance** to see the questions the decision tree asked about you.
3. Take the **Real or phishing?** quiz and see if your prediction changes.
4. Open **Fix plan**, mark the first fix as done and watch the score and the prediction update.

To see a profile with many exposures, go to **Profile** and switch to the demo profile. For HW3, the [V3 report](HW3_REPORT.md#where-each-step-is-done) shows where each step of the assignment is done.

**See yourself the way an attacker does.**

Exposed is a mobile app that scans the public information about you, predicts how likely you are to fall for a phishing message written specifically for you, and gives you a ranked plan to reduce that risk.

> The click prediction and the fix recommendations come from **two trained models** (a decision tree and a k-nearest-neighbors recommender), trained on synthetic data and running inside the app. **Check yourself** runs them on your own answers to 8 questions. The demo scan is simulated and always returns the same fictional profile. See [Known issues](#known-issues-and-limitations).

## Versions

| Version | What changed |
|---|---|
| **V3** (current) | Synthetic data, two trained models connected to the app, a "Check yourself" mode that runs the models on your own answers, a "Real or phishing?" quiz that feeds the prediction, and fixes from a full test of every screen. Details in the [V3 report](HW3_REPORT.md) and in [`ml/`](ml/README.md). |
| V2 | Improvements from interviews with 5 reviewer teams: explanation of the click prediction, fixed category bars, a more realistic forecast with a likely range, recommendations for individuals, concrete fix steps, realistic data sources. Full details in the [V2 report](HW2_REPORT.md). |
| V1 | First interactive mockup |

## Author and Motivation

**Anastasia Kynigopoulou**, undergraduate student at the Department of Informatics, Athens University of Economics and Business (AUEB), Cybersecurity track.

Studying cybersecurity, I kept seeing the same pattern in real incidents: the attack rarely starts with a clever exploit. It starts with a convincing message, and that message is built from information the victim made public without realising it. A job title on LinkedIn, a manager's name in a post, a phone number on an old forum. Each detail is harmless on its own, but together they are exactly what an attacker needs.

Security tools usually protect people after the phishing email arrives. I wanted an app that works one step earlier, that shows ordinary users their exposure the way an attacker would see it, and helps them close the gaps before anyone uses them. This is an app I would personally download, and one I would recommend to friends and family who are not in the field.

## Assignment Requirements

| Requirement | How Exposed meets it |
|---|---|
| Novel mobile app idea | No existing consumer app combines a personal exposure scan, a predicted phishing risk and a simulated attack built from the user's own data |
| Recommender system | **Fix plan**: a k-nearest-neighbors recommender predicts how useful each fix is for people with a profile like yours, combined with how much each fix lowers your predicted click chance. Every recommendation is explained |
| Predictive model | **Predicted click chance** from a decision tree, with the questions that led to it shown to the user, plus the Phishability Score and a 3 month exposure forecast |
| Interactive mockup | 12 connected screens. Every button works, and actions update the score, the prediction and the attack email live |
| Intuitive for a new user | Onboarding slides, a choice between checking yourself and a ready demo profile, info sheets that explain the score, and a "How it works" screen |
| Code in a GitHub repository | This repository |
| Mockup V2 (HW2) | Interviews with 5 reviewer teams, feedback per team, changes made and rejected with reasons, all in the [V2 report](HW2_REPORT.md) |
| Data, model and connection (HW3) | 5,000 synthetic users written by an LLM and completed in Python, a decision tree and a k-NN recommender trained and evaluated on them, both running in the app, two new features that feed the models (Check yourself and the quiz), and a full test of the app. Code in [`ml/`](ml/README.md), summary in the [V3 report](HW3_REPORT.md). V3 is live at the demo link |

## User Flow

```mermaid
flowchart LR
    A[Welcome slides<br/>+ consent] --> B[Choose]
    B -->|demo profile| C[Scan]
    B -->|own answers| Y[Check yourself]
    Y --> D
    C --> D[Home<br/>score and prediction]
    D --> E[Exposures]
    E --> F[Exposure detail]
    D --> G[Simulated attack]
    G -->|tap highlighted detail| F
    D --> H[Fix plan]
    H -->|mark as done| D
    D --> Q[Real or phishing? quiz]
    Q -->|quiz result| D
    F -->|I fixed this| D
```

## Overview

Most phishing protection works after the attack arrives: spam filters, link scanners, warning banners. But targeted phishing (spear phishing) is effective because attackers first collect public details about the victim: where they work, who their manager is, their phone number, their routine. The more of this is public, the more convincing the message.

Exposed moves the defence earlier. It answers three questions:

1. **What can an attacker learn about me?** A scan of breach databases, public social profile data, public code and the open web, using official APIs and only accounts the user connects. No scraping.
2. **How vulnerable does that make me?** The findings give a **Phishability Score** (0 to 100), and a decision tree predicts the chance of clicking an email written for you, from your exposures and your quiz result. The app also shows the actual phishing email an attacker could write using only that information.
3. **What should I fix first?** A k-nearest-neighbors recommender ranks fixes by what people with a profile like yours found useful and by how much each fix lowers your predicted click chance.

Tools like Have I Been Pwned only report breaches, and OSINT tools are built for professionals. Exposed combines both into a personal, easy to understand view, and is the only one that shows you the attack itself.

## Features

| Feature | Description |
|---|---|
| Onboarding | Three short slides explain the app, plus a consent step: users may only scan themselves |
| Check yourself | 8 questions about what is public. The score, the prediction, the fix plan and the attack email are then built from the user's own answers. It asks if a detail is public, never for the detail itself, and the answers stay on the device |
| Exposure scan | Animated demo scan across 5 public source types |
| Phishability Score | Gauge from 0 to 100 with risk level and comparison to peers |
| Click prediction | Predicted chance of clicking a targeted email, from a trained decision tree. The user can see every question the tree asked and how many similar people clicked |
| Real or phishing? quiz | Four short emails to judge. The result is an input of the prediction, so the same exposures are riskier for someone who misses the tricks |
| Exposure forecast | Score history and a predicted trend for the next 3 months if nothing changes, with a likely range |
| Exposures list | Every finding with source, severity and score impact, filterable |
| Simulated attack | A phishing email built from the user's own data. Each highlighted detail links to the exposure it came from and is crossed out once fixed |
| Red flags | Teaches how to recognise this kind of email |
| Fix plan | k-NN ranking with the predicted rating, the click chance after each fix, and an explanation ("Why this is #1") |
| How it works | The user's own path through the tree, the test results of both models, and where the data comes from |
| Feedback | 👍 / 👎 on suggestions; a 👎 removes the suggestion from the plan |
| Live updates | Marking a fix as done lowers the score, the click prediction and the attack email in real time |
| Monitoring settings | Continuous monitoring, alerts, re-scan frequency, delete my data |

## Prediction and Recommendation

Both models are trained in Python on 5,000 synthetic users and exported to JSON, so they run in the browser and the live demo needs no server. The full method, the assumptions behind the data and all results are in [`ml/README.md`](ml/README.md).

**Synthetic data.** Every synthetic user has the same features the app detects in a scan (breaches with a password still in use, public employer, guessable work email, public phone, visible routine, named manager, public security answers, email in commits), a quiz result from 0 to 4, whether they clicked a simulated targeted phishing email, and star ratings for the fixes they needed. Real data of this kind is not public, so it is generated in two parts. A language model writes each person (job, age, life, online habits, what is public about them, how rushed and how confident with technology they are), from seeds that Python draws with fixed shares of occupations, ages and countries, so the 5,000 people are realistic and diverse. Python then adds what an LLM is not reliable at: the quiz result, whether they clicked (a documented logistic model) and the value of each fix given the person's other exposures. The result is checked for diversity, duplicates and impossible combinations ([quality report](ml/output/data_quality.txt)).

**Predictive model: decision tree.** A CART tree (Gini) predicts whether a person clicks. The predicted chance is the share of clickers in the leaf the person lands in. Depth chosen with 5-fold cross validation, and monotonic constraints so that fixing an exposure can never raise the risk.

| Test set (1,000 users) | Value |
|---|---|
| ROC AUC | 0.84 (ceiling with the hidden traits: 0.89) |
| Accuracy | 84% (80% by always predicting "no click") |
| Calibration | predicted 5 / 23 / 39 / 64%, actually clicked 4 / 16 / 39 / 66% |

**Recommender: k-nearest neighbors.** Finds the K = 80 synthetic users whose profile is closest to yours and predicts the rating of each fix as a match-weighted average of their stars, as in the course tutorial. Average error in the app 0.56 stars, against 0.62 for the average rating of each fix (9% better). The fix plan combines it with the tree: `stars + (drop in click chance) / 10`.

**Score and forecast.** The Phishability Score is a weighted count of what is public (`src/services/riskModel.js`), and the forecast projects it for the next 3 months with a likely range. These are rule based, not trained.

## Architecture

```mermaid
flowchart LR
    U[User] --> UI[React screens]
    UI --> S[App state<br/>context + localStorage]
    S --> M[model.js<br/>decision tree + k-NN]
    S --> R[riskModel.js<br/>score, forecast]
    J[src/model/*.json<br/>trained models] --> M
    D[mockData.js<br/>demo profile, findings, attack email, quiz] --> S
    D --> UI
    M --> UI
    R --> UI
    P[ml/ LLM + Python<br/>generate data, train] -->|export| J
```

A real version would replace `mockData.js` with a scan backend. The models and the screens do not depend on where the findings come from.

## Technologies

- React 18
- Vite
- React Router (hash routing, so it works on any static host)
- Lucide icons
- Plain CSS with custom properties
- Python, NumPy, pandas and scikit-learn for the data and the models
- OpenAI API (gpt-6-luna) to write the synthetic personas

## Project Structure

```
ml/
├── llm_personas.py         the LLM writes the synthetic people
├── generate_data.py        cleaning, quiz, click, quality report
├── train.py                trains, evaluates and exports both models
├── data/                   LLM answers, personas and the training dataset
└── output/                 the tree (rules and picture), data quality report
src/
├── App.jsx                 routes
├── components/
│   ├── Layout.jsx          status bar, tab bar, toast
│   ├── TreePath.jsx        the questions behind a prediction
│   └── ui.jsx              gauge, trend chart, bottom sheet, shared UI
├── data/mockData.js        demo profile, findings, attack email, quiz
├── data/selfCheck.js       the 8 questions, and the findings and attack built from the answers
├── model/                  trained models and test results (JSON, written by ml/train.py)
├── services/model.js       runs the tree and k-NN in the app, ranks fixes
├── services/riskModel.js   score and forecast
├── services/peers.js       average score of the synthetic people
├── state/AppState.jsx      global state and actions
└── screens/                one file per screen
```

## Screenshots

| Home | Exposures | Exposure detail |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Exposures](docs/screenshots/exposures.png) | ![Detail](docs/screenshots/exposures-routine-location.png) |

| Simulated attack | Fix plan | How it works |
|---|---|---|
| ![Attack](docs/screenshots/attack.png) | ![Fix plan](docs/screenshots/fixes.png) | ![Model](docs/screenshots/model.png) |

| Real or phishing? quiz | Quiz result | Prediction explained |
|---|---|---|
| ![Quiz](docs/screenshots/quiz.png) | ![Quiz result](docs/screenshots/quiz-result.png) | ![Tree path](docs/screenshots/tree-path.png) |

| Choose | Check yourself | Your own result | Your own attack |
|---|---|---|---|
| ![Choose](docs/screenshots/setup.png) | ![Check yourself](docs/screenshots/self-check.png) | ![Own result](docs/screenshots/self-result.png) | ![Own attack](docs/screenshots/self-attack.png) |

## Installation

The quickest way to see the app is the [live demo](https://exposed-app.vercel.app). To run it locally you need Node.js 18 or newer.

```bash
npm install
npm run dev
```

Then open the URL shown in the terminal (usually http://localhost:5173). On a desktop browser the app is shown inside a phone frame. On a phone it uses the full screen.

To build a static version:

```bash
npm run build
```

To generate the data and retrain the models (Python 3.10 or newer):

```bash
pip install -r ml/requirements.txt
python ml/llm_personas.py      # optional, needs an OpenAI API key in ml/.env; the answers are already saved
python ml/generate_data.py
python ml/train.py
```

## How to Use the Demo

1. Go through the three welcome slides and accept the consent note.
2. Choose **Check yourself** to answer 8 questions and get your own result, or press **Run the demo scan** to see the fictional demo profile (Daphne Kalogirou). The steps below work with both, except the forecast, which only the demo has. You can switch at any time from **Profile**.
3. On **Home**, look at the score, the predicted click chance and the forecast. Tap the click chance to see the questions the decision tree asked.
4. Take the **Real or phishing?** quiz from Home. Your result changes the prediction and the order of the fix plan.
5. Open **Attack** and tap the highlighted parts of the email to see where each detail came from.
6. Open **Fix plan** and mark a few fixes as done. The score, the prediction, the plan and the attack email update immediately.
7. **Profile → How the prediction works** shows the test results of both models.
8. To start over, use **Profile → Delete my data**.

## Known issues and limitations

These were found while testing every screen for V3 and could not be fully solved within the project. Issues that were found and fixed are listed in the [V3 report](HW3_REPORT.md#4-testing-what-was-found-and-fixed).

| Issue | Why | What was tried |
|---|---|---|
| The scan is simulated and always returns the same demo profile. The app cannot look up a real person by itself | A real scan needs official API access (breach notification services, LinkedIn, Instagram) and a backend that stores tokens safely, which is outside the scope of a course project | The scan screen, the data model and the model inputs are built so that real findings can replace `mockData.js` without changing the models. **Check yourself** was added so that anyone can use the models today: the person answers what a scan would look up. It depends on honest and informed answers, so every question says how to check |
| The simulated attack in Check yourself has placeholders such as "[your manager]" | The app does not ask for the real details, to protect the user's privacy | The email includes only the kinds of detail the person said are public, and tapping one explains it |
| The models are trained on synthetic data | Real results of targeted phishing tests linked to people's public exposure are not public, and collecting them would mean phishing real people | The people are written by an LLM for realism and diversity, the click comes from assumptions documented one by one in [`ml/README.md`](ml/README.md), the data is checked and reproducible, and the app states that predictions come from synthetic data |
| Some fixes do not change the predicted click chance on their own | The tree has 12 leaves, so it groups people coarsely. For the demo profile, for example, removing the employer from Instagram does not move the person to a different leaf | A deeper tree was tested; it did not predict better on unseen users (cross validation AUC 0.808 at depth 4, 0.809 at depth 6) and was harder to explain. The app says so in the recommendation text, and the k-NN rating still ranks these fixes |
| A logistic regression predicts clicks better than the tree (AUC 0.89 against 0.84) | The data was generated by a logistic process, which favours that model | The tree was kept because the app can show each user the exact questions behind their prediction, and because it is the method taught in the course. Both are reported in `metrics.json` |
| The LLM gave almost the same fix ratings to everyone and ignored combinations of exposures | Language models are not reliable at fine numeric judgements | A second LLM pass with explicit instructions about combinations was tried and rated almost every fix 4 or 5. The ratings now combine the LLM's rating (the person's own view) with fixed combination values in Python, documented in [`ml/README.md`](ml/README.md) |
| 👍 does not change the ranking | The k-NN ratings come from the synthetic users, not from the person using the app, and one person's votes are too few to retrain | 👎 removes the fix from the plan. In a real version, votes would be stored as new ratings and the neighbors updated |
| Notifications, monitoring and the forecast are simulated | They need a backend that re-scans on a schedule and keeps history | The settings are saved locally and the forecast uses the demo score history |
| The quiz has only 4 emails | A longer quiz would give a finer awareness score, but the model was trained with a 0 to 4 scale | The 4 emails cover the main tricks (lookalike domain, fake manager, and two real emails), and the quiz can be retaken |

## Ethics

Exposed only works with public information, only for the person using it, and never logs in to any account. The attack email is shown to the user as an awareness tool and is never sent. The demo profile and all synthetic users are fictional.

## License

Copyright (c) 2026 Anastasia Kynigopoulou. All Rights Reserved.
