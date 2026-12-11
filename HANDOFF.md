# Handoff · TA Day-in-Life (KDOE441 Group 10)

**Live URL:** https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/
**Repo:** https://github.com/k65261111140172-glitch/kdoe441-group10-ta-day

Every push to `main` rebuilds and redeploys the site through GitHub Actions (`.github/workflows/deploy.yml`) in about 1–2 minutes. Check the **Actions** tab if a change does not show up.

## Editing content

You can edit everything directly on GitHub (pencil icon → Commit changes). The site redeploys by itself.

| What | File |
|---|---|
| Step titles, clock times, the Brief (Context / Task / Input / Output) | `src/content/steps.ts` |
| Intake chat questions and Hiring Manager replies | `src/content/intake.ts` |
| Sourcing channels, budget and Boolean options | `src/content/sourcing.ts` |
| CV pools (names, schools), the 6 CV types and reject reasons | `src/content/screening.ts` |
| Phone screen questions and answers | `src/content/phone.ts` |
| Crisis messages and options | `src/content/crisis.ts` |
| Offer: salary band, levers, probation, rejection emails, data options | `src/content/offer.ts` |
| Pre/post-test questions | `src/content/tests.ts` |
| Reflection questions, reach-out template and checklist | `src/content/reflection.ts` |
| Myth vs Reality | `src/content/myths.ts` |
| The 11 competencies and their 30-day actions | `src/content/competencies.ts` |
| Fictional company, people, JD and must-haves | `src/content/company.ts` |
| **Real facts and sources (only these may be shown as real)** | `src/content/facts.ts` |
| Change log page | `CHANGELOG.md` |

Rules:
- Every option has a `quality` (`good` / `ok` / `bad`) and a `why` shown after the player chooses it.
- `comp` gives points to competencies and `kpi` changes lead time, candidate experience (cx) or probation risk.
- Only add a real-world number to `facts.ts` if the group has a source. Anything else must stay labelled as hypothetical.
- Keep Vietnamese text in normal Unicode (NFC). Typing in VS Code or on GitHub is fine.
- After each test round, add a `## v2 — date` section at the top of `CHANGELOG.md`.

## Google Form setup

See README.md → "Google Form setup". In short:
1. Make the form and get the pre-filled link.
2. Copy the `entry.NNNN` IDs into `public/config.js`.
3. Set `FORM_URL` to the `…/formResponse` address.
4. Push.

If `FORM_URL` is empty, nothing is sent.

## Exporting results

- **Each player:** the "Tải kết quả của tôi (CSV)" button on the last screen.
- **On a shared testing laptop:** open `<live URL>#admin` and use "Xuất tất cả (CSV)". It lists every session played in that browser on that device. Export before clearing the browser data or switching devices.
- **Google Form** (if set up): responses sheet in Google Drive.
- CSV columns cover the tester code, timestamps, time spent, pre/post answers and scores, ratings, comment, every in-game choice, KPIs, the % for each of the 11 competencies, strongest/weakest and seconds per step. The file opens in Excel with Vietnamese intact (UTF-8 with BOM).

## Running a test session

1. Give each tester a code: T01, T02… The welcome screen suggests the next free code on that device.
2. Ask them not to type names, emails or phone numbers.
3. After the session, use "Người chơi tiếp theo" on the final screen, or "Bắt đầu lại" in the footer.

## Local development

```powershell
npm install
```

```powershell
npm run dev
```

Full test run (builds first, plays 6 times, saves screenshots):

```powershell
npm run build; node tests/playthrough.mjs all both screenshots
```
