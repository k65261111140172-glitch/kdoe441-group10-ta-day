# Change log

## v1.10.1: final check scores are whole numbers, 2026-12-18

- **Problem:** The result card on the final check could show a fraction, for example "Before 0.4/5 → Now 5/5, ✓ Up 4.6 points" (seen in the demo recording). Under the scoring rule each question scores 1 or 0, so a score must be a whole number from 0 to 5. Cause: `scoreTest` (src/content/tests.ts) still gave Q4 partial credit, 0.2 for each statement judged correctly, including statements left unticked. A wrong Q4 (for example only b) still scored 0.4. The per-question chips and the data sent to the Sheet already used the right rule (Q4 is right only with exactly a and c), so only the numbers on the card were off.
- **Change:** `scoreTest` counts right questions with the same rule as the data sent to the Sheet: each question 1 or 0, Q4 is 1 only when exactly statements a and c are chosen. "Before" and "Now" are always whole numbers out of 5; the change line is their difference: "Up N points", "No change" or "Down N points". Per-question chips: "Improved" (wrong before, right after), "Still right" (right both times), "Not yet right" (wrong after), "Needs review" (right before, wrong after). Vietnamese: Tiến bộ, Giữ vững, Chưa đúng, Cần xem lại. The same numbers are also fixed in the downloaded CSV and the admin sessions table (`pre_score`, `post_score`, `score_change`).
- **Reason:** Players and the team see the same score, under the published scoring rule.

  Before and after (result card, 4 cases): [a before](docs/screens/v1.10.1-final-a-before.png), [a after](docs/screens/v1.10.1-final-a-after.png), [b before](docs/screens/v1.10.1-final-b-before.png), [b after](docs/screens/v1.10.1-final-b-after.png), [c before](docs/screens/v1.10.1-final-c-before.png), [c after](docs/screens/v1.10.1-final-c-after.png), [d before](docs/screens/v1.10.1-final-d-before.png), [d after](docs/screens/v1.10.1-final-d-after.png).

Unchanged: the scoring rule, option ids, the wording and order of the 5 pre and post questions, the game steps, the ⭐ competency score, the report tabs, the videos. The data sent to the Sheet is unchanged and was never wrong: since v1.6d `pre` and `post` are five 1/0 values under the right rule (only `appVersion` becomes 1.10.1). Fractions were in the downloaded CSV from the first version and on the result card since v1.6c. New automated check: tests/final-score.mjs (5 cases, results endpoint blocked, code TEAM98: scores, change line and chips in VI and EN, reloads mid-game, queued data compared with the answers). tests/playthrough.mjs now accepts only whole-number scores.

## v1.10: one game, two languages (VI | EN switch), 2026-12-16

- **Problem:** The English version was a separate repo and site running an old version of the game (no videos, no scoring explanation, no new funnel). The two drifted apart after every fix.
- **Change:** Added a "VI | EN" pill at the top right of the top bar, on every screen, including the welcome screen before the tester code is typed. One click switches the whole interface at once: buttons, headings, instructions, missions, situations, options, explanations, rejection letters, glossary cards, pointer popups, the end-of-day report (6 tabs), the scoring explanation, the pre and post questions, error messages, the text around the video player, aria-labels and alt text. Switching mid-game keeps the answers, score, step and clock. Vietnamese is the default; the choice is remembered on the device (localStorage). A `?lang=en` or `?lang=vi` link wins over the remembered choice. `<html lang>` and the tab title follow the language. The English text uses the HR vocabulary of FDI companies (Talent Acquisition, sourcing, screening, Boolean search, JD, ATS, shortlist, Hiring Manager, offer, candidate pipeline); "Sep Cap" is "Boss Briefcase". Both videos are shared by the two languages, without subtitles; only the text around the player is translated. The Scoring and Change log pages have English versions (docs/SCORING.en.md, CHANGELOG.en.md).
- **Top bar:** to make room for the VI | EN pill, the 2 quick toggles for music and sound moved into the volume panel (the slider button next to them, with the same switches), the glossary button shows only its icon and count (screen readers still read its name), and the Inbox button is hidden below 1280 px (messages still appear as notifications). The bar fits from 360 to 1366 px and wider in both languages. In English, CV dates read "Sep 2023 to Dec 2023".
- **How:** Every visible string lives in a dictionary file: interface strings in src/i18n/ui/*.ts (`vi` and `en`), content in src/content/*.ts (Vietnamese) and src/content/en/*.ts (English). Content keeps its ids, points and order; only the words differ. Scoring reads only ids and numbers. `npm run build` runs 2 extra checks and fails if: a key is missing or extra between `vi` and `en`, an id or number differs, an English string is empty or still contains Vietnamese (scripts/check-i18n.mjs); a component still has hard-coded Vietnamese (scripts/scan-vi.mjs, the result must be 0). Terms and conventions: docs/i18n-glossary.md.
- **Reason:** One version to fix and deploy; players choose their language.

Unchanged: scoring, option and question ids, the number and order of the pre and post questions, the data sent to the Sheet (still exactly 14 fields, no language field; answers are sent as ids such as "b" or "a,c"; the comment box sends exactly what the player typed), how time is measured, the order of screens, the videos, the theme. The old English version (repo `kdoe441-group10-ta-day-en` and its GitHub Pages site) is retired; this repo has no link to it. New automated checks: tests/lang.mjs (`?lang=` links, reload, switching language in mission 2, the data sent), tests/lang-compare.mjs, and the `LANGCHECK=1` mode of tests/playthrough.mjs (at every checkpoint: switch to EN, no Vietnamese left, no text overflow, switching back to VI changes nothing).

## v1.9: opening and closing videos, 2026-12-16

- **Problem:** The game jumped straight into the 5 warm-up questions and ended with a test. Nothing told the story of "an FTU student who lands in the body of a TA".
- **Change:** Added 2 videos made by the team (1280×720, with the text already in the picture). The opening video (14 seconds) plays right after a valid click on "Accept mission", on top of the 5 warm-up questions screen. The closing video (10 seconds) plays when you click "Continue: Final check" in the Reflection step, before the final check. Both use the same `CutscenePlayer` overlay (src/components/cutscene.tsx): dark background, a 16:9 video card with an ink border, Boss Briefcase and a chip reading "Opening scene" or "Mission complete", a speaker button and an orange progress bar (display only). "Skip" appears after 2 seconds. "Continue" lights up only when the video ends, blinks twice, then stays still. Space pauses, M mutes, Esc skips, Enter continues; Tab does not leave the overlay. If the video fails, the poster image appears with the line "Video could not be played", and "Continue" can be clicked right away. Each playthrough shows each video only once (reloading the page, going back or "Resume game" does not replay it); a new tester sees them again from the start. Background music gets quieter while a video plays. The opening video preloads on the welcome screen, the closing video preloads from the Report step.
- **Reason:** Open and close the story for the player, but never block the way: the videos can be skipped, and a video error does not get the game stuck.

Unchanged: scoring, option ids, the pre and post questions, the data sent to the Sheet (no new fields; the automated check compares exactly 14 fields, as in v1.8.3), how time is measured. Time spent watching the videos **is** counted in the session length (`durationMin`): the clock starts when "Accept mission" is clicked (before the opening video) and stops when the final check is submitted (after the closing video), so a playthrough that watches both videos to the end is about 24 seconds longer. In the admin page CSV, the opening video time falls in the warm-up step (`pretest`) and the closing video in the Reflection step (`reflection`). The English version (separate repo) does not have the videos yet. New automated check: tests/cutscene.mjs (runs in Edge, because Playwright's Chromium has no H.264) at 1280 and 390 px.

## v1.8.3: scoring explained at the end of the day, popups that point at the right place, a funnel that adds up, a shorter report, 2026-12-16

### 1. Explaining scoring at the very start was confusing
- **Problem:** The welcome screen had a "How scoring works" card, and on entering Intake the meter cards (score, KPIs) opened one after another. Players had to read the rules before doing anything.
- **Change:** Removed the "How scoring works" card from the welcome screen. No meter card opens on its own at the start. Instead, a small hint next to the score bar: "⭐ Your score shows here", which turns off after the first scored decision. Meters still open their card on hover, tap or Tab. The floating score line stays as in v1.8.2. The full explanation moved to the "How scoring works" tab of the end-of-day report. Cards now open on their own only for the ATS, the call timer and the incident timer, exactly when they appear.
- **Reason:** Rules are easier to learn after playing: players see the score change with their decisions, and read why at the end of the day.

### 2. Explanation cards did not point at what they explained
- **Problem:** Each type of card (glossary term, meter, tooltip, sound settings) placed itself in its own way. Some cards sat in the middle of the NEXT UP panel, far from the term; arrows pointed at nothing; at 390 px some cards spilled off the screen.
- **Change:** One shared component, `AnchoredCard` (Radix Popover). The arrow tip sits under the horizontal centre of the thing being explained (8 px off at most). The card flips and slides to always stay on screen at 1366×768 and 390 px, and recalculates on scroll and resize. The thing being explained gets a 2 px orange outline while the card is open. Only one card is open at a time; cards that open on their own queue up, each attached to its own term. A card never covers the main button of the NEXT UP panel; if it would, it moves to the other side.
  Cards moved to `AnchoredCard`:
  - glossary card on hover or tap (`Term`);
  - glossary card that opens on its own the first time ("Got it ✓");
  - meter intro cards that open on their own: ATS, call, incident timer (also inside the incident dialog);
  - meter cards: ⭐ Competency score (top bar and compact version), Pipeline, Shortlist, CX, Lead time, the Points this step chip, the ATS bar, the 3 call bars, the incident timer;
  - step name tooltip on the progress bar;
  - sound settings panel;
  - new: the "Your score shows here" hint, the card for each decision and the "How to unlock" card for badges in the report.
  Not moved: browser `title` attributes that only repeat text already shown, and the "ℹ Details" sections (they open inside the page, not as floating cards).
- **Reason:** A card must show clearly which words it is about, and must never cover the button the player needs to click.

### 3. The hiring funnel did not add up
- **Problem:** The same day had 3 different numbers. The Pipeline bar added up all candidates from all channels, the Sourcing result card added up suitable candidates, and the CV screening screen always had 6 CVs without saying out of how many. However many profiles the Boolean search string matched, it had no effect on the funnel. Example plan LinkedIn 2, TopCV 1, Universities 4, Referral 3: the bar showed 38, the card showed 15, the string matched 7 but that number appeared nowhere.
- **Change:** The number of profiles the Boolean search string matches now **is** the LinkedIn row of the funnel: LinkedIn = min(profiles matched, number of people the LinkedIn budget lets you contact). Other channels keep their number of suitable candidates as before. The total is "N suitable candidates after 1 week", and exactly that number appears on the Pipeline bar, the result card, the CV screening screen ("Read 6 of N CVs closely, ranked by ATS score") and the Funnel tab of the report. The result card becomes a "funnel bridge": one row per channel (icon, name, number, horizontal bar), the LinkedIn row reads "your Boolean search string", then the total and the line "The ATS has ranked them. Before 14:00 you only have time to read the top 6 CVs closely." If the string matches more profiles than you can contact, the LinkedIn row says clearly why it is capped. The criterion "Balanced Boolean string ✗" gives the reason in one line and shows an example of a balanced string. The example above is now: LinkedIn 7, TopCV 3, Universities 6, Referral 3, total 19 everywhere. Old and new formulas: [docs/SCORING.md](docs/SCORING.md), section "Hiring funnel".
- **Reason:** A hiring funnel has to add up from top to bottom, and players should see how many candidates their Boolean search string really brings in.

Score unchanged: Sourcing points are still based on the budget plan and the Boolean rules as in v1.8.2, so the two volume criteria are now labelled "Plan reaches 12 suitable candidates" and "Based on your budget". Early leaving risk and rank are unchanged.

### 4. The end-of-day report was too long
- **Problem:** The report was one long page: rank, comments, KPIs, funnel, 11 competency bars, badges, myths, points per step, score history. A lot of information was repeated in 2 or 3 places; players had to scroll several screens to reach the "Reflection" button.
- **Change:** The top part fits one 1366×768 screen: the rank stamp, a one-line result ("Filled 3/4 roles in 16 days") and 4 KPI rings with target marks (Fulfillment, Time-to-fill, CX, Probation dropout risk), each marked ✓ Met or ⚠ Not met. Below it is a small note line (only once) and 6 tabs, each with about 40 words at most: Decisions (7 dots, click to compare with an experienced TA), Funnel (chart, % between stages), Competencies (highest in green, 2 lowest in yellow, all 11 on click), Badges (🔒 with how to unlock), Myth vs reality (flip cards), How scoring works (points per step out of the max, S/A/B thresholds, the 2 decisions that lost the most points). Each piece of information appears only once. The only highlighted block is the button to the Reflection step.
- **Reason:** Players grasp the result in a few seconds, then choose which part to look at closely.

  Before and after (the same low-scoring playthrough): [1366 before](docs/screens/v1.8.3-report-before-1366.png), [1366 after](docs/screens/v1.8.3-report-after-1366.png), [390 before](docs/screens/v1.8.3-report-before-390.png), [390 after](docs/screens/v1.8.3-report-after-390.png).

Unchanged: scoring rules, option ids, the pre and post questions, the data sent to the Sheet (only `appVersion` becomes 1.8.3; Pipeline is not part of the data sent). New automated checks (tests/playthrough.mjs): for every floating card, the arrow tip is inside the box of the thing being explained and at most 8 px from its centre, the card is fully on screen and does not cover the main button, at 1366×768 and 390 px; the first screen has no meter card that opens on its own; funnel bridge total = Pipeline on the bar = Funnel tab, the LinkedIn row = profiles matched (or has a line explaining the cap), the CV screening screen shows exactly "6 of N"; each report tab is under 42 words and the top of the report needs no scrolling at 1366×768.

## v1.8.2: options with context, clear scoring, 2026-12-16

### 1. Options too short, not enough context
- **Problem:** After cutting text in v1.8, many options were down to 1 to 4 words ("Hybrid", "Keep forever", "Ask again", the probation button only said "30"). Players did not know what they were choosing unless they opened "Details", and the right option was easy to guess because it was usually longer.
- **Change:** Each decision has a situation line (20 words at most, orange border on the left) right above the options. Each option is a sentence of 8 to 20 words, with the numbers you need already in it (30-day deadline, band of 12 to 15 million, 48 hours…). Sourcing channels show the channel name and one line of figures: profiles per point, pass rate. Intake and phone screen question cards show the question itself instead of the question type. Options within the same decision are about the same length; the right option is no longer the longest sentence (checked in Intake, Incident, CV rejection reasons, data handling). Labels, buttons, chips and step names stay at 1 to 4 words.
- **Reason:** An option has to stand on its own: you read it and understand the consequence, with nothing more to open, and you cannot guess the answer from its length.

The 60-word limit now applies only to instructions and narration. Situation lines, options, glossary cards and meter cards do not count towards the 60 words, but a whole decision screen should stay under about 150 words.

| | v1.8.1 | v1.8.2 |
|---|---|---|
| Options under 6 words | 50 | 0 |
| Words in one option | 0 to 7 | 10 to 19 |
| Decisions with a situation line | 0/15 | 15/15 |

Words on decision screens (1366×768, instructions / whole screen including situation and options, not counting CVs, letters, JDs): Intake 44/154, Sourcing 42/142, CV screening 37/56, Phone screen 40/153, Offer letter drafting 45/182, Report 26/130. Offer is over 150 because one screen has 3 decisions (salary, benefits, probation).

### 2. No idea how the score works
- **Problem:** The score bar at the top had no name and no number; players did not know why their score went up or down, or what the S/A/B/C ranks were based on.
- **Change:** Every scoring rule was rewritten in plain Vietnamese in [docs/SCORING.md](docs/SCORING.md), readable inside the game on the "How scoring works" page. The top bar is named "⭐ Competency score", shows a number (for example 120/1030) and a mark for rank B. Every meter (score, step points, Pipeline, Shortlist, CX, Lead time, ATS, the 3 call bars, the incident timer) has a name; hover, tap or Tab on it to open an explanation card: what it measures, how much it goes up or down, what counts as "Met". The first time a meter appears, its card opens once on its own in the NEXT UP panel ("Got it ✓"). Each time the score changes, a short line appears under the bar for about 3 seconds, for example "+50 Competency score: asked about the start date, revealed the 30-day requirement"; every line goes into "Score history" and they add up exactly to the number on the bar. The welcome screen has a 3-line "How scoring works" card. The end-of-day report shows points per step (09:00 to 17:45) out of the max, the 2 decisions that lost the most points, and the thresholds S ≥85%, A ≥70%, B ≥50% next to the rank.
- **Reason:** Players learn the job when they see right away how many points each decision earns and why.

Unchanged: scoring rules, option ids, correct answers, the pre and post questions, the data sent to the Sheet. The number on the bar can now be negative (before, the bar stopped at 0) so it always matches the Score history total; the rank is calculated as before. New automated checks (tests/playthrough.mjs): no option under 6 words, every decision has a situation line, every meter has a name and opens its card with both mouse and keyboard, the sum of the score lines shown equals the final number on the bar.

## v1.8.1: rejection letter matches the data choice, 2026-12-15

- **Problem:** the rejection letter said "your profile will be kept on file" even when the player chose to delete the data. The line "Candidate data: …" was also inside the letter body as if it were part of the email.
- **Change:** the sentence about data now follows the choice, and the note line is gone from the letter body. Each way of handling data has exactly one sentence, written in a single place in the code (src/content/offer.ts). Letter templates only have the opening and closing, and no longer write a data sentence themselves. The choice shows as a small label "🗂 Delete when done" above the letter. If nothing is chosen, the letter has no data sentence and the send button is locked with the reason "Missing: how to handle the data". The sent letter can be reviewed in "Details" in the results, exactly like the preview. If the player chooses to keep the data forever or send it to a partner, the letter says exactly that, so the player sees the consequence in their own letter.
- **Reason:** the letter has to match the player's decision, and follow the spirit of the personal data protection law.

Unchanged: scoring, option ids, the data sent to the Sheet. Only the label and feedback line of the two letter templates drop the part about keeping profiles on file, because that sentence now belongs to the data choice. New automated checks (tests/letters.mjs): for each way of handling data, the preview letter has exactly that choice's sentence, none of the other choices' sentences, and the sent letter is identical; the offer email changes with salary, benefits and the number of probation days.

## v1.8: after user testing, 2026-12-15

New "Startup Mission" interface: you are an FTU student who lands in the body of a TA, with 1 day of probation to hit your KPIs. Every screen, every decision, the scoring, the pre and post questions and the data sent to the Sheet stay the same.

### 1. Too much text
- **Problem:** After the 12/12 test, internal feedback from the team: every screen had too much text, and players had to read for a long time to know what to do. The Intake screen had 485 words, the Final check had 508 words.
- **Change:** Each screen has 60 words at most. Each step is split into small parts, and only the part you are working on is open in the "NEXT UP" panel, with exactly one main button. Long dialogue is shortened; click ▶ to see all of it. Explanations and detailed figures sit behind "ℹ Details". Short notifications appear in a corner of the screen.
- **Reason:** Players look at one place and do one thing, so they move faster and do not miss steps.

Words visible on screen (1366×768, counting only words with letters, not counting CVs, letters and in-game documents):

| Screen | v1.6d | v1.8 |
|---|---|---|
| Welcome | 69 | 62 |
| Warm-up (1 question) | 58 | 63 |
| Intake | 485 | 51 |
| Sourcing | 329 | 55 |
| CV screening, CV open | 131 | 60 |
| CV screening, results | 122 | 59 |
| Phone screen, results | 436 | 53 |
| Incident | 255 | 53 |
| Offer, drafting the letter | 164 | 58 |
| Offer, reply | 202 | 58 |
| Offer, rejection letter | 160 | 58 |
| Offer, results | 375 | 60 |
| End-of-day report | 131 | 59 |
| Reflection | 243 | 57 |
| Final check (5 questions, unchanged) | 420 | 335 |
| Final check, results | 508 | 54 |
| Thank you | 50 | 60 |
| **Total** | **4138** | **1255** |

New screens split out in v1.8: Intake while asking 44, Phone screen during the call 92, Reflection plan 53. Still over 60 words: the warm-up and final check questions (content unchanged), and when the candidate gives a long answer during the phone screen call.

### 2. A dull interface
- **Problem:** T07: "a bit lacking in colour… important elements with a standout background would be easier to see" and "a bit lacking in colour".
- **Change:** An orange, butter, pink and mint palette on a cream background, with bold borders and sticker-style shadows. The Boss Briefcase mascot hands out the missions. The top bar has the clock, the steps, XP and KPIs. The active panel has a white background, a black border and an orange shadow so it stands out most on the screen. The fonts Baloo 2, Be Vietnam Pro and JetBrains Mono are bundled with the game. Badges and S, A, B, C stamps in the end-of-day report. Added a "Reduce motion" button.
- **Reason:** Important parts have a standout background so the eye finds them right away, exactly as T07 suggested.

### 3. Glossary terms went unnoticed
- **Problem:** T04: "didn't understand what some of the terms meant, so didn't understand some questions". The glossary was there but players did not notice it.
- **Change:** The first time you meet a term, a "NEW" card opens right next to it, with a definition and an example. Click "Got it ✓" to collect the card, and it flies up to the "📖 x/20" box in the top bar. The end-of-day report shows how many cards you collected; collect them all to earn the "Walking dictionary" badge. "Auto-open term explanations" can be turned off in settings.
- **Reason:** The explanation appears exactly when it is needed, and players do not have to go looking for it.

### Other
- New system sounds generated with Web Audio inside the game (the Kenney sound pack could not be downloaded). Background music and sound settings stay the same.
- The Credits page and public/SOURCES.md list the new fonts, mascot, illustrations and sounds.
- Automated checks: each screen has exactly 1 "NEXT UP" panel and 1 main button, word counts, axe, a blurred screenshot to see what stands out most, keyboard-only play, reduced motion, 1366, 1440 and 390.

## v1.6d: sending before and after results to Google Sheet, 2026-12-12

### Final check
- After the 5 questions, before the "Submit" button: 2 rating questions (each with 5 buttons, 1 to 5) "How useful was this experience for you?" and "How much do you want to learn more about the TA profession?", plus a box "Short feedback (optional, do not write your name)", up to 300 characters. These two questions moved here from the Reflection screen.
- "Submit" can be clicked once all 5 questions and the 2 rating questions are answered; a bold line next to it says what is missing, for example "Missing questions 4, 5 and the 2 rating questions".

### Sending results to Google Sheet
- When "Submit" is clicked, the game creates one results row: a random session id, the tester code (T01…, or TEAM01… for team trial runs), version, start and submit time, number of minutes, right/wrong for each pre and post question (question 4 is only right when exactly the 2 true statements are chosen), the answers chosen, the 2 ratings, the feedback, and the device type (desktop or mobile). No name, email or phone number is sent.
- The results row is always saved on the device first (the "results queue"), then sent in the background. If the connection drops, it is kept and sent again automatically when the game is reopened or the connection comes back. The thank-you page appears right away, without waiting for the network.
- The address it sends to is in src/config.js (RESULTS_ENDPOINT). The old Google Form sending code is still in the code but turned off (FORM_ENABLED = false).
- The welcome screen accepts TEAM01… codes for team trial runs.

### Admin page (#admin)
- Each session has a status: Sent, Not sent or Not finished; the "Resend all" button resends every finished playthrough (the Sheet skips session ids it already has).
- The CSV has extra columns matching the row that is sent: session_uuid, app_version, duration_min, pre_correct, post_correct, device, sheet_status.

### Automated checks
- The test playthrough catches every request sent to Google Sheet and checks the row sent: the right fields, a session id in UUID format, right/wrong for each question, ratings, device based on screen width, sent exactly once. By default nothing is really sent; only SHEET=live sends to the Sheet.
- Real runs: TEAM01 (keyboard only, 1366, submitted while offline then back online: sent exactly once) and T99 (390). The Sheet confirms the TEAM01 row is there.

## v1.6c: final check and thank-you page, 2026-12-12

### End of the game, in this exact order
- End-of-day report → Reflection → Final check → Thank you. Removed the separate "Results" screen. Button labels come from the step list: "Continue: Reflection", "Continue: Final check".
- The two rating questions and the feedback for the team (optional) moved to the Reflection screen, and are still saved to the CSV as before.

### Final check: one page
- All 5 questions on one page, numbered, each answer a box as wide as the panel; the selected box has a teal border, a light teal background and a tick. Questions, answers and correct answers stay the same as the warm-up.
- "Answered 3/5" on the mission card. "Submit" (bottom right corner) can only be clicked when all 5 questions are answered; if not, a bold line next to it says "Missing questions 4, 5", and clicking it scrolls to the first missing question.
- After submitting, right on the page: "Before: X/5" and "After: Y/5" side by side, the questions you now get right that you got wrong at first, and the questions still wrong with the correct answer in one line. Results are saved right away (this device, CSV, Google Form if set up). Then a "Finish" button.

### Thank-you page
- "Thank you for spending a day as a Talent Acquisition Executive.", one line about something to do in the next 30 days, the buttons "Back to home" (main) and "Download results" (CSV). The music keeps playing.
- Its own address, #/thank-you. Reloading the page stays on the thank-you page.

### Bug: finishing the game sent you back to the start
- Cause 1: the main buttons at the end of the game are in the same place (bottom right corner). Double-clicking "Submit" or "Continue" made the second click land on the next screen's button; on the thank-you page that button is "Back to home", so the player was sent back to the first screen without seeing the thank-you page. Now, on the last screens, the second click of a double-click is ignored, so you cannot skip past the thank-you page "by accident". A single click or the keyboard still works right away.
- Cause 2: the function that goes to the next step calculated "current position + 1". For a step no longer in the list (a playthrough saved from an older version), the position was −1, so the next step was the first step: the game started again from the warm-up. Now the function only moves forward, does nothing on the last step, and old steps are mapped to the matching new step when reopened.
- Cause 3: reloading the thank-you page in a new tab led to the welcome screen. Now #/thank-you always reopens the finished playthrough.
- Also fixed: right after each "Continue" button, for a moment the game showed the step just finished again in review mode and hid the new step, so keyboard users could lose focus (typing did not go into the answer box). Now the new step appears right away.
- "Back to home" only drops the current playthrough; all saved playthroughs remain for the admin page to export as CSV. A new playthrough only starts when the next player clicks "Start". A finished playthrough no longer shows a "See results" card to the next player.

### Sourcing on phones
- The "candidates, suitable" number of each channel sometimes overlapped the channel name on 390 screens. It now always sits in the right-hand column.

### Automated checks
- Play from the welcome screen to the thank-you page twice on the same "device" (once keyboard only at 1366, once at 390 with a double-click on "Finish"), reload on the thank-you page, go back to home, start a new playthrough, then export the CSV from the admin page: both finished playthroughs are there.

## v1.6b: bug fixes, 2026-12-12

### Parts of v1.5 that were missing, now done
- Background music plays on every screen (warm-up, reflection, final test, results), starting when "Start" is clicked. Before, it only played in the 7 work steps.
- Offer step redone: mission cards "Step 1/2" and "Step 2/2", items numbered 1 to 3, a salary bar shaped like a number line (band, other company's offer 15.5, candidate's expectation 16.5), an email preview that updates as soon as you choose, and the send button in the bottom right corner of the email.
- End of the game: Reflection → "See how much more you understand" (final test) → Results → Thank-you note → "Back to home".

### Offer: no more hidden text
- Cause: the left column ("Information you need" and "Check before sending") stayed fixed while scrolling (sticky), so it covered the candidate's reply. Removed sticky and removed the check card; the "Sent" button now sits exactly where the send button was in the email.
- After sending, the candidate's reply (avatar, in-game time, quote) replaces the mission card at the top, with one sentence about the consequence: teal when the outcome is good, amber when the candidate declines or something needs review. The page scrolls up automatically so you see the reply.

### A tighter end-of-day report
- At the top: "2/4 roles, 25 days" in large type and one line "Needs practice: …". Removed the long sentence and the instruction card.
- The 4 metric cards now show only the name, a large number and Met/Not met. Targets and explanations moved into a tooltip; removed the progress bar.
- "Needs review" shows only the decisions that need review (up to 3 cards), each with the time, the step name, one sentence and "See how an experienced TA does it" (closed by default). Good decisions are grouped into one line, "N good decisions".
- "Competencies" shows only 3 boxes: the strongest (teal) and the 2 weakest (amber), with "See all competencies". The note about scores sits in a tooltip next to the heading.

### "Continue" button labels
- Every button to the next step takes its name from a single place (the step list): "Continue: {next step name}". After the report it is "Continue: Reflection". When a new step is added, the label is right automatically.
- When reviewing an earlier step, the "Continue" button goes to the next step (just as "Back" goes back), and no longer reads "Continue: Post-test".
- The final test can only be reached from the Reflection screen, through the "See how much more you understand" button.

### Automated checks
- On every screen and state (1440×900, 1366×768, 390), the test playthrough checks that no two blocks of text overlap and that no text is cut off in a box that hides overflow, both at the current position and when scrolled to the bottom.
- Play to the thank-you screen, then go back to home.

## v1.6: end-of-day report, 2026-12-12

### One result sentence at the top
- A large result sentence built from the playthrough itself: "You filled 3/4 roles in 14 days. Strongest: screening. Needs practice: communication." The "Hypothetical figures" label is still next to it.
- Removed the extra sentence "A focused report…"; the instruction is now one short line: "Review the results and open the rows that need review."

### 4 tighter metrics
- Each card has a value (counts up once), a target, a small bar comparing the value with the target (the black mark is the target) and a status with an icon plus the word Met or Not met.
- Only cards that are not met have an amber background; met cards keep a white background with a teal check. Decimals use a comma (4,5/5).

### "Your decisions" replaces the timeline
- 6 rows from 09:00 to 17:00, each with a rating that matches the real choice: Good (teal check), Acceptable (dash), Needs review (amber warning), with one sentence on the consequence, for example "Did not ask about the band, only learned the salary band at the offer step".
- "Needs review" rows come first, sorted by how costly they are (offer and intake first). The 2 most important rows are open by default with "An experienced TA would…"; the other rows are closed, click or use the keyboard to open them.

### Competencies as horizontal bars
- Replaced the 11-axis radar chart in English with a list of horizontal bars with short Vietnamese names (Candidate sourcing, Screening, …, Discipline & time), with a %. The strongest in teal, the 1 or 2 weakest competencies in amber. The full English name appears on hover or focus.

### Other
- The hiring funnel and "Myth vs reality" are grouped under "Show more", closed by default; when opened, the page scrolls to them and shows them in full, without the bottom bar covering them.
- The main button becomes "Continue: Reflection", matching the next step. The instruction sentence no longer mentions the next step's name, so when reviewing, the "Continue" button points exactly to where you left off.
- The whole screen fits 1366×768 with no scrolling (for both the best and the worst playthrough).
- The automated test playthrough checks: there is a result sentence, 4 metric cards, the rows that need review come first and are open by default, every row opens and closes with the keyboard, "Show more" is not covered.

## v1.4: internal team feedback, 2026-12-12

### Fixed the "Take the post-test" button
- Reflection screen: the button now says clearly why it cannot be clicked yet ("Write at least 1 answer to continue"; clicking it jumps to the answer box), and the box to fill in has a teal border. The bug could not be reproduced on the team's devices (mouse and touch, 1366 and 390); a possible cause is the hidden 3-character minimum and the phone keyboard closing, which made the page shift.
- New rule for every screen: a locked button always has a bold line next to it saying what is missing, and is never covered by an invisible layer. The automated test playthrough checks this for every main button and plays all the way through the post-test.

### Colour that guides the eye
- Each screen has exactly one teal mission card at the top left (3 px left border, step number, bold text). The next thing to do has a teal border and a light teal background; finished parts have a teal check.
- Amber is used only for time, warnings and changes: the clock, the 17:30 deadline in Offer, the time bar in Incident, the other company's offer, KPIs not met.
- Important numbers are larger, weight 600; section headings are clearer. No gradients, no glow. All new colour pairs are 5.7:1 or higher.

### Music and sound
- Lo-fi background music plays only in the 7 game steps (not in the 2 tests or Reflection), at low volume, fading in and out, and much quieter during calls and while typing sounds play.
- Sounds for typing, receiving a message, sending a message, dropping a CV card, the phone ringing, the call connecting, notifications, finishing a step and a soft error.
- On by default after clicking "Start". The top bar has 2 buttons, Music and Sound, plus a volume panel; choices are saved. Sound is never the only signal.
- All files are CC0 (Kenney, Unicae Games, qubodup); the phone ring is generated with the Web Audio API. The list is on the Credits page and in `public/SOURCES.md`. If a file is missing, the game generates a replacement sound, without errors.

### Tests: one question per screen
- "Question 2/5" with a progress bar, the question in large type, answers as wide cards with a check when selected. "Next" can be clicked after answering, "Back" goes to the previous question, the last question has "Submit". Questions slide gently when changing (only fade when reduce motion is on). Questions, answers and scoring stay the same.

### Messages and calls with a real rhythm
- Chat: "{Name} is typing…" under the avatar with typing sounds, a wait based on the message length (0.9 to 2.5 seconds), and the message appears with a "received" sound and the in-game time. "Skip wait" and the "Show messages instantly" setting are still there.
- Calls: ringing, the connection sound, your line appears first ("You: …"), then "{Name} is answering…" with a sound wave and subtitles line by line.

### Sourcing: 3 numbered steps
- Step 1 splits the points (with "Remaining"), step 2 builds the Boolean search string, step 3 clicks "Find profiles". Only the current step is highlighted; later steps are faded and say "Do step n first".
- String builder: keyword buttons from the JD ("import export" in both Vietnamese and English, IELTS, Excel, senior) and the operators AND, OR, NOT, ( ), " " insert at the cursor position; you can still type by hand; "Use sample string"; matching profiles are counted as you type; errors are easy to understand. The first time, there is a "Start here" hint (can be closed).

### Hierarchy on each screen
- Offer redone: left column "Information you need" (band, expectation, other company's offer, possible start date) and "Check before sending"; right column for drafting the letter in 5 numbered blocks. "Send email" can only be clicked when everything is done; if not, it says clearly what is missing. The rejection letter also has its own mission card.
- Intake, CV screening, Phone screen, Incident and Wrap-up follow the same pattern: a mission card with a counter, the next task with a teal border, and buttons that give a reason when locked.
- Review notes (one sentence per screen, a 5-second test, Nielsen principles) in `screenshots/v1.4/UX-AUDIT.md`.

### Other
- A "Skip to main content" link, buttons at least 44 px tall on touch screens, and the input in use is never covered by the top and bottom bars.
- Automated test playthrough: keyboard, reduced motion, sound off (checking the setting survives a reload), going back midway, and running with sound files missing. Screenshots in `screenshots/v1.4`.
- Play time: at real speed, the total scripted waiting time (typing, connecting, subtitles) is about 1 minute for a whole playthrough; the number of words on screen is almost unchanged from v1.3 (about 3,200 words, not counting the 2 tests), so the estimate is still 15 to 20 minutes. Needs to be measured again with real players.

## v1.3: internal team feedback (before user testing), 2026-12-12

### Read less, see more clearly
- Each step now has about 15 words of instruction, and feedback is 2 sentences at most. Text on the game screens dropped by about half (measured with Playwright: from about 5,600 to about 3,000 words, not counting the 2 tests).
- Each step fits one laptop screen at 1366×768 and 1440×900; on phones the main button is always in the bottom bar.
- Secondary text changed to near black (contrast 7:1 or more), removed light grey text, removed the middle dot used as a separator, removed exclamation marks; buttons start with a verb.
- “Group 10” now appears only in the Welcome footer and on the Credits page.
- Fonts: Inter Variable for the interface, JetBrains Mono for the Boolean string, Source Serif 4 for CVs; removed Be Vietnam Pro. Body text 15 to 16 px, tabular numbers.

### Top bar and navigation
- One row 56 px tall: the clock on the left, 7 step dots in the middle, KPIs, Glossary, inbox and sound on the right. Phones: a “Step n/7” menu.
- The clock jumps between the times 09:00, 10:30, 13:00, 14:00, 15:45, 17:00 (with a rolling number effect). KPIs show a +/− chip when they change.
- “Back” button in the bottom left corner; earlier steps can be reviewed in read-only mode. Reloading the page midway does not lose choices in progress.

### Glossary
- The glossary is a side sheet, each entry under 30 words. New terms show a count on the button, a 4-second notification and a “New” label; words with a dotted underline open an explanation, and work with the keyboard.

### Game steps
- Intake: avatar, a “typing” indicator, a “Skip wait” button, and the role profile fills itself in when you ask the right questions.
- Sourcing: sliders with the candidate count updated instantly; the Boolean box really runs on 80 sample profiles (AND, OR, NOT, quotation marks, parentheses), shows “N profiles match”, the first 5 results and easy-to-understand syntax errors.
- CV screening: English CVs in Harvard style on an A4 page; a kanban board New, Screening, Phone screen, Shortlist, Reject that you can drag and drop with the mouse, the keyboard or a “Move” menu; the CV opens alongside with “Compare with JD” and a scoring sheet. Traps and answers stay the same.
- Phone screen: a call screen (“Calling…”, “Connected” and a timer), 3 meters: Candidate experience, Information gathered, Time.
- 3 to 5 interrupting messages during the day, kept in the inbox.
- Incident: a dialog with a 90-second timer (ask for more time, or turn it off in settings); running out of time only takes a little off candidate experience.
- Offer: draft the email from blocks, a checklist that ticks itself, Send → Sending… → Sent, and the candidate replies.
- Wrap-up: added a “Decision timeline”, and each step opens a “Compared with an experienced TA” view.
- Sound off by default; respects the device's reduce motion setting.

### Other
- Opening the link (new tab) always goes to the Welcome page; if the device still has a playthrough in progress there is a “Resume game” button, and a new player enters a new code. Reloading the page in the same tab still resumes right away. Reason: on a shared laptop, the next person is not dropped straight into the middle of the previous person's playthrough.
- A “Credits” page lists fonts, images, libraries and sounds.
- 3 automated test playthroughs: keyboard only, reduced motion, going back and reloading midway. A screenshot script checks the top bar is one row, fits the screen, and has no grey text.

## v1.1: internal team feedback (team review, before user testing), 2026-12-12

### A more professional interface, less “AI-looking”
- All colours, font sizes, corner radii and shadows are gathered in one token file (`src/styles/tokens.css`); the teal #0F766E and amber #F59E0B scales are generated automatically and their contrast has been checked. Reason: consistent colours, easy to change in one place.
- Amber is now used only for the in-game clock, warnings and the “ATS match” label. Reason: an accent colour used everywhere leaves players unsure what to pay attention to.
- Removed gradients, shadows on cards, pill-shaped buttons, icons in coloured boxes, bounce effects and rolling counters. Shadows remain only on dialogs, notifications and the call window. Reason: these decorative details make the product look AI-generated.
- The ATS screen and the KPI dashboard are shown as tables/lists; removed cards inside cards. Reason: record-type data is faster to read in a table.
- The main button is always in the bottom right corner, written as verb + object (“Finalise shortlist”, “Send rejection email”); removed exclamation marks. Reason: a consistent position and wording mean players do not have to look for the button.
- Controls (inputs, selects) have darker borders to reach 3:1 contrast. Reason: the WCAG 2.2 AA accessibility standard.

### Explaining HR terms
- Each step has one explanatory sentence right under the heading; each term is explained the first time it appears (Hiring Manager, intake, JD, must-have / nice-to-have, sourcing, recruiting channel, Boolean, ATS and “match %”, shortlist, phone screen, offer, salary band, probation, fulfillment rate, lead time, conversion, candidate experience). Reason: the players are first-year students, and many do not know these words yet.
- The Boolean part explains each operator (AND, OR, NOT, “quotation marks”, (parentheses)) with examples based on the role being hired.
- The “Glossary” button in the top bar opens the full list, each explanation under 30 words. Reason: look things up again at any time without leaving the screen.

### Phone screen at 14:00 redone
- The claim on the CV that needs checking is clearly shown; 6 questions of 6 different types (behavioural, skill check, leading yes/no, practical questions on salary and start date, motivation, a private question that must not be asked); ask 3 questions, one at a time, see the answer and feedback right after each one. Reason: the old version let you pick 3 questions at once, so players did not see the consequence of each question.
- 3 candidates with 3 different claims (Excel, number of shipments, English); each playthrough meets one of them based on the tester code, and the question order also changes. Reason: to avoid memorising answers when replaying.
- Scoring: behavioural and skill check questions get the most points; practical and motivation questions get partial points; leading questions get no points; private questions lose points, with an explanation of why a TA must never ask them. At the end of the call there is a “What you learned” section and a conclusion on whether the claim is true. This step counts towards the competencies “Candidate Screening, Assessment & Selection” and “Cross-Cultural & Multi-Level Communication”.

### Reviewing completed steps
- Step bar (7 steps) at the top: finished steps can be clicked to review, steps not yet reached are locked. A “Back to the previous step” button in the bottom left corner.
- Review mode is read-only, with the line “You are reviewing this step. Your choices have been recorded.” and a “Continue step X” button.
- Each step has its own address (#/intake, #/sourcing…), so the browser Back button works, and reloading the page does not lose progress or turn the clock back. The pre-test cannot be reopened after submitting, and you cannot jump straight to the post-test. Reason: team feedback that players want to reread earlier feedback.

### Other
- Cut repeated text (results that duplicated notes, the offer preview, explanations of correct answers on the last screen) to make room for the new term explanations, keeping play time at about 15 to 20 minutes.
- Cut the “typing” wait in chat to under 0.7 seconds.
- Bug fix: new Chromium browsers froze the screen after clicking “Start playing”.

## v1: 2026-12-11, first trial version (prototype)

- A 7-step scenario, “A day as a TA Executive”: Intake (chat with the Hiring Manager), Sourcing (split 10 points across 5 channels + a Boolean search string), screening 6 CVs in a simulated ATS, Phone screen, Handling an incident, Offer & rejection letter, End-of-day dashboard.
- 6 CVs generated at random from the tester code using a hypothetical data set, with 3 “traps”: a good-looking CV missing a must-have, a CV full of buzzwords, a plain CV that meets every must-have.
- KPI dashboard (fulfillment rate, time-to-fill against 15 to 20 days, candidate experience, stage conversion), an 11-competency chart (radar), Myth vs Reality.
- Reflection (3 questions) and “Next 30 days”, always starting with messaging a working TA.
- Pre-test and post-test with the same 5 questions, 2 rating questions and 1 open feedback box; before/after score comparison.
- Results saved on the device, CSV download, a hidden admin page `#admin`, sending to Google Form (optional, set up in `config.js`).
- Guide, Change log, About & Credits pages. Vietnamese interface, works offline, phone friendly.

<!-- Later versions (v2, v3…) will be added after each round of user testing. -->
