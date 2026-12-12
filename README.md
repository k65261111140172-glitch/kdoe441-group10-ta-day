# TA Day-in-Life · Một ngày làm TA Executive

**Live:** https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/

KDOE441 Career Decoder (FTU), Group 10. A single-player branching scenario about one working day as an HR-1 Talent Acquisition Executive at a fictional FDI company in Hanoi. It is for first-year students who have never interned. It takes about 15–20 minutes and works on a laptop or a phone.

Non-commercial student project. All people and companies in the game are fictional. Built with the help of Claude Code.

## The flow

| Stage | Clock | What the player does |
|---|---|---|
| Welcome | — | Consent, tester code (T01, T02…), 5-question pre-test |
| 1 Intake | 09:00 | Ask 3 of 6 questions in a chat; uncovers the hidden "start within 30 days" rule and a JD change |
| 2 Sourcing | 10:00 | Split 10 points over 5 channels and pick or write a Boolean search |
| 3 CV screening | 11:00 | Shortlist or reject 6 seeded CVs (with traps) on a fake ATS; the ATS score is reference only |
| 4 Phone screen | 14:00 | Ask 3 of 6 questions (6 different types), one at a time, to check a CV claim |
| 5 Crisis | 15:45 | A candidate cancels; the Hiring Manager says "just hire faster" |
| 6 Offer | 17:00 | Make an offer within the band against a competing offer; send a respectful rejection; handle the data |
| 7 Dashboard | 17:45 | KPIs, 11-competency scorecard, Myth vs Reality ×3 |
| Reflection | 18:00 | 3 reflection questions and a 30-day plan (action 1: reach out to a TA) |
| Post-test | — | The same 5 questions, 2 ratings and a comment; pre vs post |

Each step labels the six course components: Context, Learner's task, Input data, Output, Feedback criteria and Reflection questions.

**Real facts.** Only items marked "Thực tế nghề" are real. They come from the group's research, kept in `src/content/facts.ts`. Every other number is labelled "Dữ liệu giả định" (hypothetical).

## Run and build

You need Node.js 20 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

```powershell
npm run build
```

`npm run build` writes `dist/`:
- `index.html`: the whole app in one file (fonts, images and code inlined).
- `config.js`: the Google Form settings.
- `sounds/`: the notification sound.
- `favicon.svg`.

The game runs fully offline. Copy `dist/` to any computer and double-click `index.html`.

## Google Form setup (optional)

Results are always saved on the device and can be downloaded as CSV. Sending to a Google Form is optional; when `FORM_URL` is empty the game skips it silently.

1. Create a Google Form with one **Short answer** question per field you want to collect. Suggested fields: `tester_code`, `started_at`, `time_spent_min`, `pre_answers`, `pre_score`, `post_answers`, `post_score`, `usefulness`, `intention`, `comment` and `all_data`. Make `all_data` a **Paragraph** question; it receives the whole result row as JSON.
2. In the form editor, open ⋮ → **Get pre-filled link**. Type a recognisable value in each field (for example the field name), then click **Get link** and copy it.
3. The link looks like `…/viewform?usp=pp_url&entry.123456789=tester_code&entry.987654321=started_at…`. Each `entry.NNNN` is the ID for the field whose value follows it.
4. Open `public/config.js` (or `dist/config.js` in an already-built copy):
   - Set `FORM_URL` to the form's address with `viewform` replaced by `formResponse`, for example `https://docs.google.com/forms/d/e/1FAIpQLS…/formResponse`.
   - Paste each `entry.NNNN` into the matching key under `ENTRY`. Leave a key `""` to skip that field.
5. Commit and push (the site redeploys automatically), or re-upload `dist/`. Play once and check that a response appears in the form.

The game sends one response when a player finishes. If the device is offline, it retries the next time the game opens. Google Forms gives no confirmation to the page, so always keep the CSV export as the backup.

## Exporting results

- **Player:** "Tải kết quả của tôi (CSV)" on the final screen.
- **Team:** open `…/#admin` on the testing device to see every session stored on that device and export them all as one CSV. Data lives in that browser's localStorage only, so export before clearing the browser.

## Editing content

All text and numbers are in `src/content/` (one file per step, plus `facts.ts`, `competencies.ts`, `tests.ts` and `myths.ts`). Edit, then run `npm run build` (or push). See [HANDOFF.md](HANDOFF.md).

## Testing

`tests/playthrough.mjs` plays the whole game 3 ways (best, worst and mixed) at 1366 px and 375 px. It checks for console errors and horizontal overflow, the CSV export and the admin page, and saves screenshots.

```powershell
npx playwright install chromium
```

```powershell
npm run build; node tests/playthrough.mjs all both screenshots
```

`tests/pages.mjs` screenshots the Guide, Change log, About and Admin pages. Screenshots are in `screenshots/`.

## Stack

Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui (Radix), Recharts, Motion, lucide-react, DiceBear (Notionists and Initials, generated locally), unDraw illustrations, Be Vietnam Pro and Inter fonts (bundled). There is no backend, no API keys and no live AI: every character is scripted. Credits are in the app under "Giới thiệu & Ghi công".
