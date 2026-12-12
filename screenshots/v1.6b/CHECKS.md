# Screenshot checks (v1.3)

Generated 2026-12-12 from `tests/playthrough.mjs` with `SHOTS=screenshots/after`. Screenshots: `screenshots/after/<width>-<screen>.jpg`.

Checks per screen: top bar on one row and at most 56 px; the step (content plus the sticky bottom bar) fits the viewport on task screens; no text below 7:1 contrast that is grey or faded; no middle-dot separators; the glossary callout is shown on intake.

## 1440 px (kb)

| Screen | Top bar | Fits | Grey text | Separators | Note |
|---|---|---|---|---|---|
| welcome | ok (56 px) | ok | ok | ok |  |
| pretest | ok (56 px) | scrolls (900 px) | ok | ok |  |
| intake-task | ok (56 px) | ok | ok | ok | callout shown |
| intake | ok (56 px) | scrolls (1164 px) | ok | ok |  |
| sourcing-task | ok (56 px) | ok | ok | ok |  |
| sourcing | ok (56 px) | scrolls (1147 px) | ok | ok |  |
| screening-cv | ok (56 px) | scrolls (900 px) | ok | ok |  |
| screening | ok (56 px) | ok | ok | ok |  |
| phone-task | ok (56 px) | ok | ok | ok |  |
| phone | ok (56 px) | scrolls (1164 px) | ok | ok |  |
| crisis-task | ok (56 px) | ok | ok | ok |  |
| crisis | ok (56 px) | scrolls (900 px) | ok | ok |  |
| offer | ok (56 px) | FAIL (935/900) | ok | ok |  |
| offer-sent | ok (56 px) | scrolls (1032 px) | ok | ok |  |
| offer-reject | ok (56 px) | scrolls (900 px) | ok | ok |  |
| offer-feedback | ok (56 px) | scrolls (1210 px) | ok | ok |  |
| dashboard-task | ok (56 px) | ok | ok | ok |  |
| dashboard | ok (56 px) | ok | ok | ok |  |
| dashboard-all | ok (56 px) | scrolls (916 px) | ok | ok |  |
| dashboard-more | ok (56 px) | scrolls (1113 px) | ok | ok |  |
| reflection | ok (56 px) | ok | ok | ok |  |
| posttest | ok (56 px) | scrolls (900 px) | ok | ok |  |
| done | ok (56 px) | scrolls (900 px) | ok | ok |  |
| thanks | ok (56 px) | scrolls (900 px) | ok | ok |  |
| home | ok (56 px) | scrolls (844 px) | ok | ok |  |

Issues: none. Console errors: none.

## 1366 px (kb)

| Screen | Top bar | Fits | Grey text | Separators | Note |
|---|---|---|---|---|---|
| welcome | ok (56 px) | ok | ok | ok |  |
| pretest | ok (56 px) | scrolls (768 px) | ok | ok |  |
| intake-task | ok (56 px) | ok | ok | ok | callout shown |
| intake | ok (56 px) | scrolls (1032 px) | ok | ok |  |
| sourcing-task | ok (56 px) | ok | ok | ok |  |
| sourcing | ok (56 px) | scrolls (1147 px) | ok | ok |  |
| screening-cv | ok (56 px) | scrolls (768 px) | ok | ok |  |
| screening | ok (56 px) | ok | ok | ok |  |
| phone-task | ok (56 px) | ok | ok | ok |  |
| phone | ok (56 px) | scrolls (1032 px) | ok | ok |  |
| crisis-task | ok (56 px) | ok | ok | ok |  |
| crisis | ok (56 px) | scrolls (768 px) | ok | ok |  |
| offer | ok (56 px) | FAIL (935/768) | ok | ok |  |
| offer-sent | ok (56 px) | scrolls (1032 px) | ok | ok |  |
| offer-reject | ok (56 px) | scrolls (776 px) | ok | ok |  |
| offer-feedback | ok (56 px) | scrolls (1210 px) | ok | ok |  |
| dashboard-task | ok (56 px) | ok | ok | ok |  |
| dashboard | ok (56 px) | ok | ok | ok |  |
| dashboard-all | ok (56 px) | scrolls (916 px) | ok | ok |  |
| dashboard-more | ok (56 px) | scrolls (1113 px) | ok | ok |  |
| reflection | ok (56 px) | ok | ok | ok |  |
| posttest | ok (56 px) | scrolls (768 px) | ok | ok |  |
| done | ok (56 px) | scrolls (825 px) | ok | ok |  |
| thanks | ok (56 px) | scrolls (768 px) | ok | ok |  |
| home | ok (56 px) | scrolls (712 px) | ok | ok |  |

Issues: none. Console errors: none.

## 390 px (kb)

| Screen | Top bar | Fits | Grey text | Separators | Note |
|---|---|---|---|---|---|
| welcome | ok (56 px) | n/a on phone | ok | ok |  |
| pretest | ok (56 px) | scrolls (844 px) | ok | ok |  |
| intake-task | ok (56 px) | n/a on phone | ok | ok | callout shown |
| intake | ok (56 px) | scrolls (2051 px) | ok | ok |  |
| sourcing-task | ok (56 px) | n/a on phone | ok | ok |  |
| sourcing | ok (56 px) | scrolls (2416 px) | ok | ok |  |
| screening-cv | ok (56 px) | scrolls (1553 px) | ok | ok |  |
| screening | ok (56 px) | n/a on phone | ok | ok |  |
| phone-task | ok (56 px) | n/a on phone | ok | ok |  |
| phone | ok (56 px) | scrolls (1959 px) | ok | ok |  |
| crisis-task | ok (56 px) | n/a on phone | ok | ok |  |
| crisis | ok (56 px) | scrolls (1345 px) | ok | ok |  |
| offer | ok (56 px) | n/a on phone | ok | ok |  |
| offer-sent | ok (56 px) | scrolls (1868 px) | ok | ok |  |
| offer-reject | ok (56 px) | scrolls (1414 px) | ok | ok |  |
| offer-feedback | ok (56 px) | scrolls (2233 px) | ok | ok |  |
| dashboard-task | ok (56 px) | n/a on phone | ok | ok |  |
| dashboard | ok (56 px) | n/a on phone | ok | ok |  |
| dashboard-all | ok (56 px) | scrolls (1235 px) | ok | ok |  |
| dashboard-more | ok (56 px) | scrolls (1875 px) | ok | ok |  |
| reflection | ok (56 px) | n/a on phone | ok | ok |  |
| posttest | ok (56 px) | scrolls (844 px) | ok | ok |  |
| done | ok (56 px) | scrolls (1197 px) | ok | ok |  |
| thanks | ok (56 px) | scrolls (844 px) | ok | ok |  |
| home | ok (56 px) | scrolls (788 px) | ok | ok |  |

Issues: none. Console errors: none.
