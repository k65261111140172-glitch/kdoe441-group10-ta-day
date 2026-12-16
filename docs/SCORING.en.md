# How scoring works in TA Day-in-Life (v1.8.3)

This document only describes what the code does (`src/game/engine.ts`, `src/lib/xp.ts`, `src/screens/Phone.tsx`, `src/screens/Crisis.tsx`). There are no new rules. Every number is hypothetical and made for the exercise. In the game, this explanation sits in the "Scoring" tab of the end-of-day report (since v1.8.3, the welcome screen no longer has a scoring card).

## 1. What are the measures?

| Measure | Where | What it measures | Scale |
|---|---|---|---|
| ⭐ **Competency points** | Top bar (HUD) | Total points for your TA decisions during the day | Max 1030 (1020 if you call a candidate who does not qualify); can go below zero |
| ⭐ **Step points** | Chip at the top of each mission | Before you play: the step's max. After: the points you earned | Per step |
| 👥 **Pipeline** | Top meter bar | Suitable candidates after 1 week, from all channels (LinkedIn comes from the Boolean string). See section 7 | People |
| ⭐ **Shortlist** | Top meter bar | CVs you moved to Shortlist | 0 to 6 |
| 💛 **Candidate experience (CX)** | Top meter bar | How well candidates feel they were treated | 1 to 5, starts at 4.0 |
| ⏱ **Lead time** | Top meter bar | Expected number of days to finish hiring | Starts at 16 days, target 15 to 20 |
| Early leaving risk | End-of-day report | Risk that the new hire leaves during probation | Low (0), Medium (1 to 2), High (3 or more) |
| Fulfillment rate | End-of-day report | People hired against the plan | 2/4 before today, 3/4 if the candidate accepts the offer |
| Grades S, A, B, C | End-of-day report | Competency points over the max for the whole day | See section 4 |
| 💛 Call experience | Phone screen | How pleasant the call is | 0 to 100, starts at 80 |
| 🔎 Information gathered | Phone screen | How much more you know to check the claim | 0 to 100 |
| 📞 Call minutes | Phone screen | Minutes used | 15 minutes planned |
| ⏳ Time to respond | Incident 15:45 | Time left to choose | 90 seconds (optional) |
| 🎯 Channel budget | Sourcing | Budget points not yet allocated | 10 points |
| 🤖 ATS match | CV card | The ATS software scores the CV by keyword match | 0 to 100% |

The last three measures give you no points. ATS match is a deliberate distraction: only the must-haves decide which CV is right.

## 2. Competency points

Each choice gives points to one or more of the 11 competencies in the HR-1 framework (for example Hiring Manager Partnership, Labour Law & Data Protection). The ⭐ bar adds them all up and multiplies by 10. For example, a question that gives 3 points in Workforce Planning and 2 points in Hiring Manager Partnership raises the bar by **+50**.

Points can also be taken away. Each time the score changes, the game shows a small line just under the top bar for about 3 seconds, for example “+50 Competency points: asked the start date, revealed the 30-day deadline”, and saves it in the **Score history** (opened from the bar's explanation card). The lines in the Score history always add up to the number on the bar.

Below are the points on the bar (already multiplied by 10).

### 09:00 Intake (max 150, highest reachable 120)

Pick 3 of 6 questions.

| Question | Points | KPI |
|---|---|---|
| Ask when the new hire must start | +50 | |
| Ask what in the JD needs updating | +40 | |
| Ask about the salary budget | +30 | |
| Ask about the team and the challenges of the first 3 months | +30 | |
| Ask a vague “what kind of person do you want” | 0 | |
| Ask the Hiring Manager which channel to post on | −10 | |
| Not asking about the start date | 0 | Lead time +2 days |
| Not asking about JD updates | 0 | Lead time +2 days |

Why the max is 150 but you can only reach 120: the code works out the max by adding the 3 best points **for each competency**, so those points come from different questions and no set of 3 questions has them all. The best set (start date, JD, then budget or team context) gives 120.

### 10:30 Sourcing (max 110)

**Split 10 budget points across 5 channels.** Candidates from a channel = round(candidates per point × points^0.85). Candidates meeting the must-haves = round(candidates × fit rate).

| Channel | Candidates per point | Fit rate | Max points |
|---|---|---|---|
| LinkedIn | 4 | 45% | 5 |
| TopCV | 10 | 25% | 5 |
| Facebook groups | 12 | 10% | 5 |
| Universities | 5 | 40% | 5 |
| Referral | 2 | 60% | 3 |

| Criterion | Points | KPI |
|---|---|---|
| Use 3 or more channels | +20 | |
| Qualified share of all candidates is 28% or more | +20 | If not met: lead time +2 days |
| 12 or more qualified candidates | +10 | If not met: lead time +2 days |
| Universities + referral get 3 points or more | +10 | |

**Boolean string** (max 50). If your string matches one of the ready-made samples: the balanced sample (OR, AND, NOT) +50, the sample with no seniority filter +30, the all-OR or all-AND sample 0. If you write your own:

- Structure (max +30): +10 for 1 to 4 ANDs, +10 for OR with brackets, +10 for NOT.
- Keywords (max +20): +10 for a job word (the Vietnamese word for import-export, import, export, logistics), +10 for IELTS or English.
- A string that is too narrow (5 ANDs or more, or asking for 3+ years of experience) or too broad (no AND, 2 ORs or more): structure max +10, keywords 0.

### 13:00 CV screening (max 200)

For each of the 6 CVs:

| Action | Points | KPI |
|---|---|---|
| Sorted correctly (shortlist a CV with every must-have, reject one that lacks any) | +20 | |
| Sorted wrongly | 0 | Lead time +1 day |
| Reject a CV that lacks a must-have and pick the right missing must-have as the reason | +10 | |
| Reject a CV for a reason that is not a must-have (gap, ATS score, layout) | −10 | |
| The plain CV with the lowest ATS score that meets everything: shortlist it | +20 extra | |
| The buzzword-heavy CV with a high ATS score but no IELTS: reject it | +20 extra | |

### 14:00 Phone screen (max 140, highest reachable 130)

Pick 3 of 6 questions.

| Question | Points | During the call |
|---|---|---|
| Ask about a real time they did it (behavioural) | +40 | Experience +5, information +40, 5 minutes |
| Give a small task to test the skill | +30 | Experience +5, information +35, 4 minutes |
| Expected salary and start date | +20 | Experience +5, information +20, 3 minutes |
| Why they want to work at the company | +10 | Experience +5, information +15, 3 minutes |
| Leading yes/no question | 0 | Experience −10, information +5, 1 minute |
| Private life | −30, CX −0.6 | Experience −40, information 0, 2 minutes |

The three bars in the call are only there for you to see; they do not add to Competency points. Experience below 50 and call minutes over 15 turn the bar red.

The decision after the call, if the candidate meets every must-have: invite to interview with the right notes +40, invite without notes +10, reject −10. If the candidate you called actually lacks a must-have: stop politely and say the result will follow +30, invite to interview anyway −10.

The max is 140 but you can reach 130, for the same reason as Intake (the best set of 3 questions gives 90, the recorded max is 100).

### 15:45 Incident (max 190)

The candidate cancels the interview. Choose 2 actions:

| Action | Points | KPI |
|---|---|---|
| Call now, check in, offer 2 new time slots | +40 | CX +0.2 |
| Tell the Hiring Manager and the interviewers now | +50 | |
| Suggest an online interview at 19:00 | +10 | |
| Email the candidate about professionalism | −20 | CX −0.5 |
| Remove the candidate from the pipeline | −10 | CX −0.3, lead time +1 |
| Wait until 16:00, tell no one yet | −10 | Lead time +1 |

The Hiring Manager pushes you. Choose 1 reply: data and fast-track +100 (lead time −2), clarify the deadline and criteria +50 (lead time −1), send an offer now to the top ATS score −30 (risk +2), a rigid refusal −10.

When the 90 seconds run out (if the time limit is on): CX −0.2. “Need more time” multiplies the time by 10.

### 17:00 Offer and rejection letter (max 190)

**Does the candidate accept the offer?** Appeal score = salary part + value of the benefits. Salary part = (salary − 12) / (15 − 12), or 1.5 if you pay above the band at VND 16.5 million. Benefits: customs training 0.35, 6-month development path 0.35, hybrid 0.15, 2-hour signing bonus −0.4. The candidate accepts when the appeal score is 1.2 or more.

| Decision | Points | KPI |
|---|---|---|
| The candidate accepts the offer | +30 | If they decline: lead time +7 days |
| Salary within the VND 12 to 15 million band | +20 | |
| Paying above the band | −10 | Lead time +3 days |
| Each good benefit (training, development path) | +10 | |
| No quick signing bonus | +10 | |
| Using the quick signing bonus | −20 | CX −0.3, risk +1 |
| Probation of 30 or 60 days | +20 | |
| Probation of 90 days | −20 | CX −0.3 |
| A kind rejection letter | +60 | CX +0.3 |
| A generic template letter | +10 | |
| No letter | −30 | CX −0.8 |
| Ask for consent before keeping the CV | +30 | |
| Delete the CV when hiring ends | +20 | |
| Keep the CV indefinitely | −10 | |
| Share the CV with a partner company | −30 | |

If the phone screen does not lead to a qualified candidate being invited to interview, the game uses a backup candidate: lead time +2 days.

### 17:45 Report (max 50)

Choose 2 metrics: fulfillment rate +30, time-to-fill +20, conversion rate +10, job ad views 0, total CVs 0, overtime hours 0.

## 3. Maximum total score

| Step | Max (used for the grade) | Highest reachable |
|---|---|---|
| Intake | 150 | 120 |
| Sourcing | 110 | 110 |
| CV screening | 200 | 200 |
| Phone screen | 140 (130 if you call a candidate who does not qualify) | 130 (120) |
| Incident | 190 | 190 |
| Offer | 190 | 190 |
| Report | 50 | 50 |
| **Whole day** | **1030** | **990** |

## 4. End-of-day grade

Ratio = Competency points ÷ max for the whole day (1030 or 1020).

| Grade | Ratio |
|---|---|
| S | 85% or more |
| A | 70% or more |
| B | 50% or more |
| C | below 50% |

The code has only these 4 thresholds. In the game, “Earned” means grade B or higher. The small mark on the ⭐ bar shows the 50% threshold.

## 5. The KPI metrics

- **Pipeline** = the total of the hiring funnel (section 7). The same number appears in the top bar, on the Sourcing result card, on the CV screening screen and in the Funnel tab of the report.
- **Shortlist** = the number of CVs in the Shortlist column when you confirm.
- **CX** = 4.0 + the sum of the CX changes above, rounded to 1 decimal place, kept between 1 and 5.
- **Lead time** = 16 days + the sum of the lead time changes above. Over 20 days, the number turns red.
- **Early leaving risk** = total risk (offer now +2, quick signing bonus +1).
- **Fulfillment rate** = (2 + 1 if the candidate accepts the offer) ÷ 4.

## 6. What the end-of-day report shows

- **Top section:** the grade stamp, one result line (for example "Hired 3/4 positions in 16 days") and 4 KPI rings with target marks: Fulfillment (target 4/4), Time-to-fill (target ≤20 days), CX (target ≥4/5), Probation leaving risk (target ≤1). Each ring shows ✓ Met or ⚠ Not met.
- **Decisions:** 7 dots by time of day; click a dot to see what you did and what an experienced TA would do.
- **Funnel:** Pipeline → CVs read in full → Shortlist → Phone screen → Offer → Offer accepted, with the % between each pair of stages.
- **Competencies:** 11 bars, each bar = points in that competency ÷ the max for that competency. The highest bar is green, the 2 lowest are yellow.
- **Badges**, **Myth and reality** (flip cards).
- **Scoring:** points for each step (09:00 to 17:45) over the step's max, the thresholds S ≥85%, A ≥70%, B ≥50% (below 50% is C), and the 2 decisions that cost you the most points. "Lost" = the best score any set of answers could get on that decision, minus the points you got.

## 7. Hiring funnel

The funnel is for display only and **does not change the score**. Sourcing is still scored on the budget plan and the Boolean rules in section 2 (`sourcingResult`). Code: `sourcingFunnel()` in `src/game/engine.ts`.

### Before v1.8.3 (why the numbers did not match)

| Where it showed | Old formula |
|---|---|
| Top bar, Pipeline | Total **candidates** across all channels: Σ round(candidates per point × points^0.85) |
| Sourcing result card | Total **qualified candidates**: Σ round(candidates × fit rate) |
| Boolean string | The number of matching profiles was only used for scoring, not in the funnel |
| CV screening screen | Always 6 CVs, without saying out of how many |
| Report, Pipeline | Total candidates again (as in the top bar) |

Example plan LinkedIn 2, TopCV 1, Facebook 0, Universities 4, Referral 3: the top bar showed 38, the result card showed 15, the Boolean string matched 7 profiles but this was shown nowhere, and the CV screening screen had 6 CVs.

### Since v1.8.3

One week after the job is posted, each channel brings in a number of suitable candidates:

- **LinkedIn** = min(profiles your Boolean string matches, people your LinkedIn budget lets you contact). People you can contact = round(4 × LinkedIn points^0.85). With 0 LinkedIn points, LinkedIn brings in 0, however many profiles the string matches.
- **Other channels** = round(candidates per point × points^0.85 × fit rate), the same "qualified candidates" number as before.
- **Total** = the sum of the channels. If the total is below 6, the gap is filled by "Direct applications via the company website" so there are always 6 CVs to read.
- **CVs read in full** = 6: the ATS ranks the whole funnel, and before 14:00 you only have time to read the 6 CVs with the highest scores. The CV screening screen says "6 of N CVs, by ATS score".

Matching profiles in the sample set of 80 LinkedIn profiles: balanced string 7, string with no seniority filter 27, all-OR string 73, all-AND string 0.

The example above (LinkedIn 2 points, balanced string): LinkedIn min(7, 7) = 7, TopCV 3, Facebook 0, Universities 6, Referral 3, **total 19**. The number 19 appears in the top bar, the result card, the CV screening screen ("6 of 19 CVs") and the Funnel tab. If the string matches more profiles than you can contact (for example it matches 15, but 3 LinkedIn points only let you contact 10), the result card says so: "The string matches 15 profiles; 3 points only cover contacting 10."

Scoring still follows the plan: the criteria "12 or more qualified candidates" and "Qualified share of 28% or more" use the expected numbers from the budget, so the game shows them as "Plan reaches 12 suitable candidates".
