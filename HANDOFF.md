# Handoff: TA Day-in-Life (KDOE441 Group 10)

**Live URL:** https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/
**Repo:** https://github.com/k65261111140172-glitch/kdoe441-group10-ta-day

Every push to `main` rebuilds and redeploys the site through GitHub Actions (`.github/workflows/deploy.yml`) in about 1–2 minutes. Check the **Actions** tab if a change does not show up.

## Editing content

You can edit everything directly on GitHub (pencil icon → Commit changes). The site redeploys by itself.

| What | File |
|---|---|
| Step titles, clock times, the Brief (Context / Task / Input / Output), the one-line explanation under each step title (`lead`), the 7 steps in the top navigator | `src/content/steps.ts` |
| Step names used by every "Tiếp tục: {name}" button and the navigator (`name`, `enterLabel`); add a step to `STAGE_ORDER` and `STEPS` and all labels follow | `src/content/steps.ts` (`nextLabel`, `enterLabel`, `forwardFrom`) |
| **Glossary**: every HR term explanation (shown next to the term and in the “Thuật ngữ” side sheet) and the Boolean operator examples | `src/content/glossary.ts` |
| Intake chat questions and Hiring Manager replies | `src/content/intake.ts` |
| Sourcing channels, budget and Boolean options | `src/content/sourcing.ts` |
| CV pools (names, schools), the 6 CV types and reject reasons | `src/content/screening.ts` |
| **Phone screen**: the 6 question types and their scoring (`PHONE_TYPES`), the 3 candidate scripts with their CV claim, questions, replies and verdict (`PHONE_SCRIPTS`), the decisions after the call | `src/content/phone.ts` |
| Crisis messages and options | `src/content/crisis.ts` |
| Offer: salary band, levers, probation, rejection emails, data options | `src/content/offer.ts` |
| Pre/post-test questions | `src/content/tests.ts` |
| Reflection questions, reach-out template and checklist | `src/content/reflection.ts` |
| Myth vs Reality | `src/content/myths.ts` |
| The 11 competencies and their 30-day actions | `src/content/competencies.ts` |
| Fictional company, people, JD and must-haves | `src/content/company.ts` |
| **Real facts and sources (only these may be shown as real)** | `src/content/facts.ts` |
| Change log page | `CHANGELOG.md` |
| Sourcing: the 80 sample profiles searched by the Boolean box | `src/content/profiles.ts` |
| Dashboard: “So với TA có kinh nghiệm” notes in the decision timeline | `src/content/timeline.ts` |
| Dashboard: Vietnamese competency names and the one-line consequence for each decision | `COMP_VI` and `decisions()` in `src/screens/Dashboard.tsx` |
| Wait times (typing: clamp(900, 35 ms × characters, 2500) ms, call connect) | `src/lib/timing.ts` (`DELAY_SCALE`) |
| **Sound**: music and effect volumes, ducking, fades, generated fallbacks | `src/lib/sound.ts` |
| Sound files and their licences (rebuild with `node scripts/build-audio.mjs`) | `public/sfx/`, `public/music/`, `public/SOURCES.md`; credits list in `src/pages/Pages.tsx` (`AUDIO_CREDITS`) |
| Sourcing keyword and operator buttons, "Dùng chuỗi mẫu" | `src/screens/Sourcing.tsx` (`KEYWORDS`, `OPERATORS`, `SAMPLE`) |
| **Colours, font sizes, radii, shadows, motion** (design tokens) | `src/styles/tokens.css` |

Rules:
- Glossary entries: keep each explanation under 30 words and specific to this game. To show a term next to new text, use `<TermNote k="key" />` with a key from `glossary.ts`.
- Phone scripts: each script needs a reply for all 6 types. Which script a player gets depends on the tester code (`scriptFor` in `phone.ts`); with the current codes T01 gets “50+ lô hàng”, T02 gets “Excel”, T03 gets “tiếng Anh”.
- Colours: only use the tokens in `tokens.css` (Tailwind classes like `bg-brand-600`, `text-accent-700`, `text-foreground`). Secondary text stays near-black (7:1 or more); never use light grey text or opacity on text. Amber (`accent-*`) is only for the in-game clock, warnings and the ATS match badge. Check new colour pairs with `.claude/skills/professional-web-ui/scripts/contrast.py`.
- Every option has a `quality` (`good` / `ok` / `bad`) and a `why` shown after the player chooses it.
- `comp` gives points to competencies and `kpi` changes lead time, candidate experience (cx) or probation risk.
- Only add a real-world number to `facts.ts` if the group has a source. Anything else must stay labelled as hypothetical.
- Keep Vietnamese text in normal Unicode (NFC). Typing in VS Code or on GitHub is fine.
- No middle-dot separators, no exclamation marks, buttons start with a verb, sentence case. “Nhóm 10” only on the Welcome footer and the Ghi công page.
- After each test round, add a `## v2 – date` section at the top of `CHANGELOG.md` (`###` for sub-headings).

## Google Sheet results

Each finished game sends one row to the team's Google Sheet (Apps Script address: `RESULTS_ENDPOINT` in `src/config.js`). Rows are queued on the device first and resent automatically when the network is back; `#admin` shows Đã gửi / Chưa gửi and has "Gửi lại tất cả". Team test runs use codes starting with TEAM (the sheet marks them Include = N). See README.md → "Google Sheet results".

## Google Form setup (switched off since v1.6d)

See README.md → "Google Form setup". In short:
1. Make the form and get the pre-filled link.
2. Copy the `entry.NNNN` IDs into `public/config.js`.
3. Set `FORM_URL` to the `…/formResponse` address.
4. Push.

If `FORM_URL` is empty, nothing is sent.

## Exporting results

- **Each player:** the "Tải kết quả" button (CSV) on the thank-you screen (`#/thank-you`).
- **On a shared testing laptop:** open `<live URL>#admin` and use "Xuất tất cả (CSV)". It lists every session played in that browser on that device. Export before clearing the browser data or switching devices.
- **Google Sheet:** one row per finished game, sent automatically (see above).
- CSV columns cover the tester code, timestamps, time spent, pre/post answers and scores, ratings, comment, every in-game choice, KPIs, the % for each of the 11 competencies, strongest/weakest and seconds per step. The file opens in Excel with Vietnamese intact (UTF-8 with BOM).

## Running a test session

1. Give each tester a code: T01, T02… The welcome screen suggests the next free code on that device.
2. Ask them not to type names, emails or phone numbers.
3. After the session, use "Bắt đầu lượt chơi mới" on the final screen, or "Bắt đầu lại" in the footer.

## How navigation works (v1.1)

- Each step has its own address (`#/intake`, `#/sourcing`, … `#/posttest`, `#/thank-you`). Progress is saved in the browser after every step, so Back, reload and closing the tab never lose finished steps. The game only moves forward and never restarts by itself; "Về màn hình chính" forgets only the game in progress, and every run stays for the admin CSV.
- Finished steps open read-only (review mode) from the step bar or “Quay lại bước trước”. The step in progress stays open in the background, so choices not yet submitted survive a review. Choices inside a step that was not submitted yet are lost on reload.
- The pre-test cannot be reopened after it is submitted; the post-test and future steps cannot be reached by typing an address. This logic is in `src/lib/nav.ts` and `src/App.tsx`.

## Local development

```powershell
npm install
```

```powershell
npm run dev
```

Full test run (builds first, plays 6 times with 3 strategies at 1366 and 375 px, including going back, browser Back, reloads and blocked addresses):

```powershell
npm run build; node tests/playthrough.mjs all both screenshots/tmp
```

Screenshots at 1440 / 1024 / 390 px (start `npx vite preview --port 4173` first):

```powershell
$env:URL="http://localhost:4173/"; node tests/playthrough.mjs best 1440,1024,390 screenshots/game
```

The UI rules the project follows are in `.claude/skills/professional-web-ui/` (SKILL.md and `references/review-checklist.md`).
