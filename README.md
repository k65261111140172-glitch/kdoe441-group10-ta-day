# TA Day-in-Life: Một ngày làm TA Executive

**Live:** https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/

KDOE441 Career Decoder (FTU), Group 10. A single-player branching scenario about one working day as an HR-1 Talent Acquisition Executive at a fictional FDI company in Hanoi. It is for first-year students who have never interned. It takes about 15–20 minutes and works on a laptop or a phone.

Non-commercial student project. All people and companies in the game are fictional. Built with the help of Claude Code.

## The flow

| Stage | Clock | What the player does |
|---|---|---|
| Welcome | — | Consent, tester code (T01, T02…), 5-question pre-test |
| 1 Intake | 09:00 | Ask 3 of 6 questions in a chat; uncovers the hidden "start within 30 days" rule and a JD change |
| 2 Sourcing | 10:30 | Split 10 points over 5 channels with sliders; write a Boolean search that runs live over 80 sample profiles |
| 3 CV screening | 13:00 | Move 6 seeded English CVs (with traps) across an ATS kanban (Mới, Sàng lọc, Phone screen, Shortlist, Loại) by drag, keyboard or menu; the match % is reference only |
| 4 Phone screen | 14:00 | A call screen: ask 3 of 6 questions (6 types), one at a time, to check a CV claim; 3 live meters |
| 5 Crisis | 15:45 | A dialog with an optional 90 s timer: a candidate cancels, the Hiring Manager says "just hire faster" |
| 6 Offer | 17:00 | Two numbered sub-steps: the offer (salary on a number line with the band, competing offer and ask; 2 levers; probation) with a live email preview, then the rejection and the data choice; the candidate's reply replaces the task card |
| 7 Dashboard | 17:45 | One-line result, 4 KPI cards vs target, "Quyết định của bạn" (misses first, with what an experienced TA would do), competency bars, funnel and Myth vs Reality under "Xem thêm" |
| Reflection | 18:00 | 3 reflection questions and a 30-day plan (action 1: reach out to a TA) |
| Kiểm tra cuối | — | Entered from the reflection (which now also holds the optional 2 ratings and comment) via "Tiếp tục: Kiểm tra cuối": the same 5 questions on one page, "Nộp bài", the before/after result on the same page, "Hoàn thành" to #/thank-you (thank-you screen: "Về màn hình chính", "Tải kết quả") |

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
- `config.js`: the old Google Form settings (switched off since v1.6d; results go to the Google Sheet, see below).
- `sfx/` and `music/`: sound effects and the background loop (all CC0, listed in `public/SOURCES.md`). Music and sound are on by default after "Bắt đầu" and can be turned off in the top bar. If the files are missing the game generates simple sounds with the Web Audio API.
- `favicon.svg`.

The game runs fully offline. Copy `dist/` to any computer and double-click `index.html`.

## Google Sheet results (v1.6d)

On "Nộp bài" in "Kiểm tra cuối" the game builds one row and sends it to a Google Apps Script web app that appends it to the team's sheet. The address is `RESULTS_ENDPOINT` in `src/config.js` (bundled; change it and push). Set it to `""` to stop sending.

- Row fields: `sessionId` (crypto.randomUUID), `testerCode` (T01…, or TEAM01… for team test runs), `appVersion` (`APP_VERSION` in `src/config.js`), `startedAt`, `finishedAt`, `durationMin` (1 decimal), `pre` and `post` (5 × 1/0; Q4 counts only when exactly the two true statements are chosen), `preAnswers` and `postAnswers` (option ids, e.g. `"a,c"`), `usefulness`, `intention` (1–5), `comment` (max 300), `device` (`desktop` or `mobile`). No names, emails or phone numbers.
- Sent as `text/plain` with `mode: "no-cors"` (no CORS preflight; the reply cannot be read, so a resolved fetch counts as sent).
- Every row is saved in localStorage first (`taday.v1.resultsQueue`). A failed send (offline) stays queued and is retried on the next load and on the browser's "online" event. The thank-you screen never waits.
- `#admin` shows Đã gửi / Chưa gửi per session and "Gửi lại tất cả" (the sheet ignores a `sessionId` it already has).
- Tests: `tests/playthrough.mjs` stubs the endpoint by default. `SHEET=live CODE=TEAM01 OFFLINE=1 node tests/playthrough.mjs kb 1366` sends a real row after an offline submit.

## Google Form setup (switched off)

Kept for reference; `FORM_ENABLED = false` in `src/config.js` turns it off. Results are always saved on the device and can be downloaded as CSV.

1. Create a Google Form with one **Short answer** question per field you want to collect. Suggested fields: `tester_code`, `started_at`, `time_spent_min`, `pre_answers`, `pre_score`, `post_answers`, `post_score`, `usefulness`, `intention`, `comment` and `all_data`. Make `all_data` a **Paragraph** question; it receives the whole result row as JSON.
2. In the form editor, open ⋮ → **Get pre-filled link**. Type a recognisable value in each field (for example the field name), then click **Get link** and copy it.
3. The link looks like `…/viewform?usp=pp_url&entry.123456789=tester_code&entry.987654321=started_at…`. Each `entry.NNNN` is the ID for the field whose value follows it.
4. Open `public/config.js` (or `dist/config.js` in an already-built copy):
   - Set `FORM_URL` to the form's address with `viewform` replaced by `formResponse`, for example `https://docs.google.com/forms/d/e/1FAIpQLS…/formResponse`.
   - Paste each `entry.NNNN` into the matching key under `ENTRY`. Leave a key `""` to skip that field.
5. Commit and push (the site redeploys automatically), or re-upload `dist/`. Play once and check that a response appears in the form.

The game sends one response when a player finishes. If the device is offline, it retries the next time the game opens. Google Forms gives no confirmation to the page, so always keep the CSV export as the backup.

## Exporting results

- **Player:** "Tải kết quả" (CSV) on the thank-you screen.
- **Team:** open `…/#admin` on the testing device to see every session stored on that device and export them all as one CSV. Data lives in that browser's localStorage only, so export before clearing the browser.

## Editing content

All text and numbers are in `src/content/` (one file per step, plus `facts.ts`, `competencies.ts`, `tests.ts` and `myths.ts`). Edit, then run `npm run build` (or push). See [HANDOFF.md](HANDOFF.md).

## Testing

`tests/playthrough.mjs` plays the whole game, including the post-test, in 5 ways: `kb` (keyboard only, best answers), `rm` (prefers-reduced-motion, worst answers), `mute` (turns music and sound off and lowers the volume in the top bar, reloads, checks the settings stay), `back` (goes back to earlier steps and reloads mid-game, mixed answers) and `noaudio` (the build without its audio files). It checks for script errors, horizontal overflow, the hash routes, exactly one task card per screen, that no invisible element covers a primary button, that a disabled button says why, that music starts only after "Bắt đầu", plays on every screen and ducks during the phone call, that no two text blocks overlap and no text is clipped (every recorded screen and state, at the current scroll and at the bottom), and that a reload never loses progress or moves the clock. Waits run at 5% speed through `?delay=0.05` (`DELAY=1` for real speed).

```powershell
npx playwright install chromium
```

```powershell
npm run build; node tests/playthrough.mjs all 1366,390
```

With `SHOTS=dir` it also saves a screenshot of every screen and checks it: top bar on one row and at most 56 px, the step fits the screen, no grey text under 7:1, no middle-dot separators, the glossary callout on intake. The v1.4 shots are in `screenshots/v1.4` with the results in `screenshots/v1.4/CHECKS.md` (v1.3: `screenshots/after`, before that: `screenshots/before`).

```powershell
$env:SHOTS="screenshots/v1.4"; node tests/playthrough.mjs kb 1440,1366,390
```

Audio files are rebuilt from the downloaded originals with `node scripts/build-audio.mjs` (see the comments at the top of the script).

## Stack

Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui (Radix), dnd-kit, Sonner, NumberFlow, Recharts, Motion, lucide-react, DiceBear (Notionists and Initials, generated locally), unDraw illustrations. Fonts (bundled): Inter Variable for the interface, JetBrains Mono for Boolean strings, Source Serif 4 for the CVs. There is no backend, no API keys and no live AI: every character is scripted. Credits are in the app under "Ghi công".
