# Exposed: Mockup V2 Report

| | |
|---|---|
| **Author** | Anastasia Kynigopoulou (solo project) |
| **Team** | 104 |
| **Assignment** | HW2, Mockup V2 |
| **Date** | December 2026 |

This report covers the second iteration of the Exposed mockup. Five reviewer teams used the first version (V1), I interviewed each of them, and V2 was built from their feedback. For every suggestion it lists what changed, what was only partly adopted and what was rejected, with the reasoning.

Live demo (V2): https://exposed-app.vercel.app

## 1. How the interviews were run

The five reviewer teams were assigned by the course. Every team was asked exactly the same questions, so the answers can be compared side by side.

Each team received the live demo link and nine short questions. Questions 1, 2, 7 and 9 are the four questions required by the assignment. Questions 3 to 6 target the parts of the app that carry the prediction and recommendation logic, so that problems there would show up clearly. The questions were neutral on purpose (for example "how useful were the suggestions, from 1 to 5" rather than "were the suggestions useful?"), and after any "no" or "a little" the reviewers were asked why.

| # | Question | Purpose |
|---|---|---|
| 1 | In one sentence: what does this app do and who is it for? | Required: who is it for |
| 2 | What did you tap first on the home screen? | Required: what they tried first |
| 3 | The Phishability Score (72) and the 77% on the home screen: did you understand what they mean? | Predictive model clarity |
| 4 | In the Attack tab: did you realise you can tap the red words in the email? | Discoverability of the main interaction |
| 5 | In the Fix plan: how useful were the suggestions, from 1 to 5? | Recommender quality |
| 6 | Did you tap "Done" on a suggestion? Did you notice what changed? | Feedback loop of the model |
| 7 | Where did you get confused or not know what to do next? | Required: where they got stuck |
| 8 | Would you download the app? (yes / maybe / no) Why? | Value of the idea |
| 9 | One thing you would add or change | Required: what to add |

## 2. Reviewer teams

| Team | Reviewer | Notes |
|---|---|---|
| T1 | Οικονόμου Άγγελος | One answer for the whole team |
| T2 | Σταμαδιανού Μαρία | Two members, answers recorded separately (A, B) |
| T3 | Νερατζάκης Αντώνης | One answer for the whole team |
| T4 | Παπαγεωργίου Θανάσης | |
| T5 | Γκιργκινούδης Θανάσης | |

## 3. Answers at a glance

| | T1 | T2 | T3 | T4 | T5 |
|---|---|---|---|---|---|
| Who is it for | Every internet user | Anyone with an online presence | All internet users | Anyone who wants safer accounts | People not familiar with tech and security |
| First action | Top 3 fixes on Home | A: scrolled Home, then Exposures. B: Home, then Attack | "New exposure found" banner | Info button of the score | Kept the demo profile, watched the scan |
| Score and 77% understood | Yes | A: yes, but the difference was not clear. B: not clear why there are two | 72 yes (after the info button), 77% not sure | Yes, but wants an info button for the 77% | No, thinks one of the two is redundant |
| Red words tappable | Yes | A: not at first glance. B: thought they were only highlights | Yes | Yes | Yes, but the hint could be less prominent |
| Fix plan (1 to 5) | 5 | 4 | Fixes 2 to 5 very useful, fix 1 should change | 5 | 3 |
| Noticed the live update after "Done" | Yes | Yes | Yes | Yes | Yes |
| Got confused | No | No | No | No | No |
| Would download | Yes | Yes (both) | Yes, out of curiosity, but would not pay | Yes | No, a breach lookup covers most of it |

**What worked in V1.** No team got lost in the navigation. All five noticed that the score and the prediction update immediately after a fix, and four of five would download the app. The Fix plan scored well (5, 4, 5, 3, plus "very useful" from T3), and reviewers specifically liked the estimated time, the points removed and the "Why this is #N" explanation. T2 called it "a very nice idea and a nice implementation".

## 4. Feedback per team

**T1, Οικονόμου Άγγελος.** Understood both numbers and the attack email without help, rated the Fix plan 5/5 and liked seeing the score change at once. Suggestion: use the user's browsing history to warn about websites and apps they should avoid.

**T2, Σταμαδιανού Μαρία (A and B).** Both understood the app's purpose. Both found the relation between the score and the 77% unclear at first. Member A did not see at first glance that the red words in the attack email can be tapped, and member B thought they were only highlighted to draw attention. Fix plan 4/5. Member A would download the app if personal data protection and the reliability of the estimates are guaranteed, and valued the breach alerts and the personalised attack. Suggestion: add simulations that prepare the user for future scenarios.

**T3, Νερατζάκης Αντώνης.** Understood the score after opening its info button, but was not sure what the 77% refers to. Liked that every red word shows where the risk comes from. Found fixes 2 to 5 very useful but said fix 1 should change. Would download out of curiosity but would not pay for a subscription. Suggestion: maybe remove the exposure forecast.

**T4, Παπαγεωργίου Θανάσης.** Fix plan 5/5, found everything easy to follow. Suggestions:
1. Add an info button for the predicted click chance that explains how it is calculated.
2. Some recommendations (for example "Ask your IT team") are aimed at organisations, while the app is for individuals.
3. Give more detailed "how to fix" steps.
4. In "Where your risk comes from", a bar that reads 14/14 is not full, because all bars share a common maximum.

**T5, Γκιργκινούδης Θανάσης.** The most critical review. Did not see why there are two different numbers when they use the same data, and rated the Fix plan 3/5 because the advice about old posts was not very useful. Would not download the app, because a single query on a breach lookup service covers most of its value. Main point: an app cannot read Instagram stories or LinkedIn by scraping, since the platforms do not allow it and most stories disappear after a day. Also found the exposure forecast exaggerated, and said the category bars should read like "6 of 50" rather than "6/6". Liked the alerts for newly exposed information.

## 5. Changes made in V2

| # | Problem | Raised by | Change in V2 |
|---|---|---|---|
| C1 | The difference between the score (72) and the click chance (77%) is unclear, and one may look redundant | T2, T3, T4, T5 (4 of 5) | The click chance card now has an info button. It explains that the two numbers answer different questions (how much an attacker can learn vs. how likely you are to click), that the second is calculated from the first, and why they do not grow at the same rate, with a small table of click chances for scores 20, 40, 60 and 80. |
| C2 | Category bars in "Where your risk comes from" do not match their labels | T4, T5 | Each category now shows its points out of the current total score (for example "Work: 29 of 72 pts, 40%") and the bar width is that share. Fixed categories show how many points were removed. |
| C3 | A recommendation is aimed at companies ("Ask your IT team") | T4, T3 | Replaced with something an individual can do: a rule in their own mail app that marks emails from outside their company, plus confirming unexpected "internal" requests on a second channel. |
| C4 | Data sources were not realistic (Instagram stories, scraping) | T5 | The routine finding now comes from location tags on public posts instead of stories. "How it works" has a new "Where the data comes from" section: official breach APIs, the public GitHub API, public search results, and only public data from accounts the user chooses to connect. No scraping, and short lived content such as stories is never collected. |
| C5 | The exposure forecast is exaggerated | T5, T3 | The forecast is now more conservative: growth slows down over time because most details are already public. It also shows a likely range as a shaded band, and the text explains what the dashed line assumes. |
| C6 | It is not obvious that the red words in the attack email can be tapped, while the instruction itself is too prominent | T2 (A and B), T5 | Each highlighted detail now has a small marker that pulses until the user taps one, plus a hover state. Because the words now look tappable, the instruction above the email was shortened. |
| C7 | "A breach lookup gives 80% of the value" | T5 | "How it works" has a new "More than a breach check" section showing that in the demo scan breaches are only 14 of 72 points, and that the other 58 come from details a breach lookup never sees. |
| C8 | "How to fix" steps are too general, especially for old posts | T4, T5 | Every fix now has concrete steps with where to tap (for example "LinkedIn: open the post, tap ... > Edit post"), and the Fix plan cards use short action titles, with the full steps in Details. |

## 6. Before and after

**C2 and C5: category bars and forecast (Home).** In V1 every bar was measured against the largest category, so "14 / 14 pts" looked half empty. In V2 each bar is that category's share of the score, and the forecast is more conservative and shows a likely range.

![Category bars and forecast, V1 and V2](docs/hw2/home-bars-forecast.png)

**C1: click chance explanation (Home).** New in V2: tapping the click chance card explains how it differs from the score.

![Click chance explanation](docs/hw2/click-chance-info.png)

**C6: tappable details (Attack).** In V2 each highlighted detail has a marker that pulses until the first tap.

![Attack email highlights, V1 and V2](docs/hw2/attack-highlights.png)

**C3 and C8: Fix plan.** The company oriented fix ("Ask your IT team") is gone, and every card has a short action title, with concrete steps in Details.

![Fix plan, V1 and V2](docs/hw2/fix-plan.png)

**C4 and C7: How it works.** New sections on where the data comes from and how Exposed differs from a breach lookup.

![New sections in How it works](docs/hw2/how-it-works-new.png)

## 7. Suggestions only partly adopted

| Suggestion | Raised by | Decision |
|---|---|---|
| Remove the exposure forecast | T3 | Kept, because it is part of the predictive model, but made more conservative and better explained (C5). T5 had the same concern, so the problem was fixed without losing the feature. |
| Guarantee data protection and reliability of the estimates | T2 (A) | Covered with the data sources section (C4) and the explanation of the click chance and its margin (C1). |
| Simulations that prepare the user for future scenarios | T2 | A good fit for the app. It is a new feature rather than a fix, so it is planned for the next version: a short "real or phishing?" practice mode built from the user's own exposures. |

## 8. Suggestions rejected

| Suggestion | Raised by | Reason |
|---|---|---|
| Analyse the user's browsing history to warn about unsafe websites and apps | T1 | It goes against the core principle of the app: Exposed only uses public information and never reads data from the user's accounts or device. Browsing history would need very invasive permissions, and warning about unsafe websites is a different product (safe browsing). |
| Would not pay for a subscription | T3 | No change needed. The mockup has no payments. The comment is noted for when a business model is defined. |
| "Would not download it" | T5 | Not a change in itself, but the reasons behind it (C4, C5, C7) were all addressed. |

## 9. Summary

V1 worked well as a whole: nobody got lost, everyone noticed the live update, and four of five teams would download the app. The interviews still found real problems. The most common one, raised by four of five teams, was that the prediction was not explained well enough next to the score. Other issues were a display bug in the category bars, a recommendation meant for companies, and data sources that were not realistic. V2 fixes all of these, while keeping the scope of an interactive mockup.

| Screen | What changed |
|---|---|
| Home | Click chance explanation, category bars, forecast with range |
| Attack | Tappable markers on the highlighted details |
| Fix plan / Exposure detail | Short action titles and concrete steps |
| How it works | Data sources, comparison with breach lookups |
