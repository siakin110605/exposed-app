# Exposed

![Exposed](docs/banner.png)

### 🔗 [Try the live demo](https://exposed-app.vercel.app)

Works in any browser, no installation needed. On a phone it opens full screen like a native app.

**See yourself the way an attacker does.**

Exposed is a mobile app that scans the public information about you, predicts how likely you are to fall for a phishing message written specifically for you, and gives you a ranked plan to reduce that risk.

> This repository contains the **interactive mockup** of the app. All screens and interactions work, but scan results, predictions and recommendations use simulated data.

## Versions

| Version | What changed |
|---|---|
| **V2** (current) | Improvements from interviews with 5 reviewer teams: explanation of the click prediction, fixed category bars, a more realistic forecast with a likely range, recommendations for individuals, concrete fix steps, realistic data sources. Full details in the [V2 report](HW2_REPORT.md). |
| V1 | First interactive mockup |

## Author and Motivation

**Anastasia Kynigopoulou**, undergraduate student at the Department of Informatics, Athens University of Economics and Business (AUEB), Cybersecurity track.

Studying cybersecurity, I kept seeing the same pattern in real incidents: the attack rarely starts with a clever exploit. It starts with a convincing message, and that message is built from information the victim made public without realising it. A job title on LinkedIn, a manager's name in a post, a phone number on an old forum. Each detail is harmless on its own, but together they are exactly what an attacker needs.

Security tools usually protect people after the phishing email arrives. I wanted an app that works one step earlier, that shows ordinary users their exposure the way an attacker would see it, and helps them close the gaps before anyone uses them. This is an app I would personally download, and one I would recommend to friends and family who are not in the field.

## Assignment Requirements

| Requirement | How Exposed meets it |
|---|---|
| Novel mobile app idea | No existing consumer app combines a personal exposure scan, a predicted phishing risk and a simulated attack built from the user's own data |
| Recommender system | **Fix plan**: personalised ranking of fixes, an explanation for every recommendation, and 👍 / 👎 feedback that changes the plan |
| Predictive model | **Phishability Score**, predicted click probability with margin of error, and a 3 month exposure forecast |
| Interactive mockup | 10 connected screens. Every button works, and actions update the score, the prediction and the attack email live |
| Intuitive for a new user | Onboarding slides, a pre-filled demo profile, info sheets that explain the score, and a "How it works" screen |
| Code in a GitHub repository | This repository |
| Mockup V2 (HW2) | Interviews with 5 reviewer teams, feedback per team, changes made and rejected with reasons, all in the [V2 report](HW2_REPORT.md). V2 is live at the demo link |

## User Flow

```mermaid
flowchart LR
    A[Welcome slides<br/>+ consent] --> B[Enter details]
    B --> C[Scan]
    C --> D[Home<br/>score and prediction]
    D --> E[Exposures]
    E --> F[Exposure detail]
    D --> G[Simulated attack]
    G -->|tap highlighted detail| F
    D --> H[Fix plan]
    H -->|mark as done| D
    F -->|I fixed this| D
```

## Overview

Most phishing protection works after the attack arrives: spam filters, link scanners, warning banners. But targeted phishing (spear phishing) is effective because attackers first collect public details about the victim: where they work, who their manager is, their phone number, their routine. The more of this is public, the more convincing the message.

Exposed moves the defence earlier. It answers three questions:

1. **What can an attacker learn about me?** A scan of breach databases, public social profile data, public code and the open web, using official APIs and only accounts the user connects. No scraping.
2. **How vulnerable does that make me?** A predictive model turns the findings into a **Phishability Score** (0 to 100) and a predicted click probability, and shows the actual phishing email an attacker could write using only that information.
3. **What should I fix first?** A recommender ranks fixes by how much risk they remove per minute of effort, and adapts to user feedback.

Tools like Have I Been Pwned only report breaches, and OSINT tools are built for professionals. Exposed combines both into a personal, easy to understand view, and is the only one that shows you the attack itself.

## Features

| Feature | Description |
|---|---|
| Onboarding | Three short slides explain the app, plus a consent step: users may only scan themselves |
| Exposure scan | Animated scan across 5 public source types |
| Phishability Score | Gauge from 0 to 100 with risk level and comparison to peers |
| Click prediction | Predicted probability of clicking a targeted email, with a margin of error and an explanation of how it relates to the score |
| Exposure forecast | Score history and a predicted trend for the next 3 months if nothing changes, with a likely range |
| Exposures list | Every finding with source, severity and score impact, filterable |
| Simulated attack | A phishing email built from the user's own data. Each highlighted detail links to the exposure it came from and is crossed out once fixed |
| Red flags | Teaches how to recognise this kind of email |
| Fix plan | Personalised ranking with an explanation for every recommendation ("Why this is #1") |
| Feedback | 👍 / 👎 on suggestions; a 👎 removes the suggestion from the plan |
| Live updates | Marking a fix as done lowers the score, the click prediction and the attack email in real time |
| Monitoring settings | Continuous monitoring, alerts, re-scan frequency, delete my data |

## Prediction and Recommendation

**Predictive model.** Each exposure is a feature (breach count, public employer, guessable work email, public phone, visible routine, named colleagues, security question answers). The planned model is a classifier trained on results from simulated phishing campaigns, predicting the probability that a person with a given exposure profile clicks a targeted email. A second, time series model forecasts how the score will change based on past scans.

In the mockup these are replaced by `src/services/riskModel.js`, which has the same inputs and outputs:

- `phishabilityScore()`: weighted sum of open exposures
- `clickProbability()`: logistic curve over the score
- `forecast()`: projected score for the next months, with a likely range

**Recommender.** Fixes are ranked by `impact / sqrt(effort)`. Exposures that are used in the user's simulated attack get a boost, since fixing them breaks a real attack path. Each recommendation comes with a generated explanation, and negative feedback removes it from the plan.

## Architecture

```mermaid
flowchart LR
    U[User] --> UI[React screens]
    UI --> S[App state<br/>context + localStorage]
    S --> M[riskModel.js<br/>score, prediction, forecast, ranking]
    D[mockData.js<br/>profile, findings, attack email] --> M
    D --> UI
    M --> UI
```

In later versions, `mockData.js` will be replaced by a scan backend and `riskModel.js` by calls to the trained models. The screens do not depend on where the data comes from.

## Technologies

- React 18
- Vite
- React Router (hash routing, so it works on any static host)
- Lucide icons
- Plain CSS with custom properties

## Project Structure

```
src/
├── App.jsx                 routes
├── components/
│   ├── Layout.jsx          status bar, tab bar, toast
│   └── ui.jsx              gauge, trend chart, bottom sheet, shared UI
├── data/mockData.js        demo profile, findings, attack email
├── services/riskModel.js   scoring, prediction, forecast, fix ranking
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

## How to Use the Demo

1. Go through the three welcome slides and accept the consent note.
2. The form is pre-filled with a fictional demo profile (Daphne Kalogirou). Press **Scan my exposure**.
3. On **Home**, look at the score, the predicted click chance and the forecast.
4. Open **Attack** and tap the highlighted parts of the email to see where each detail came from.
5. Open **Fix plan** and mark a few fixes as done. The score, the prediction and the attack email update immediately.
6. To start over, use **Profile → Delete my data**.

## Ethics

Exposed only works with public information, only for the person using it, and never logs in to any account. The attack email is shown to the user as an awareness tool and is never sent.

## License

Copyright (c) 2026 Anastasia Kynigopoulou. All Rights Reserved.
