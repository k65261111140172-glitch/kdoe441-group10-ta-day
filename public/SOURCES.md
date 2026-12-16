# Audio sources

Every file below was checked on its source page on 12/12/2026. All are CC0 (public domain), so no attribution is required; we credit the authors anyway. The files were trimmed, faded, normalised and converted to mono WAV by `scripts/build-audio.mjs` (no other changes).

| File | Used for | Original file | Source | Author | Licence |
|---|---|---|---|---|---|
| `music/loop.ogg` | Background music (7 gameplay steps only) | `chilllofir-loop.ogg` ("Chill lofi inspired [loop edit]") | https://opengameart.org/content/chill-lofi-inspired-loop-edit | qubodup (loop edit; original by omfgdude) | CC0 1.0 |
| `sfx/typing.wav` | "đang nhập…" typing | `Human Typing/human_vel-003.wav` ("Keyboard Soundpack #1") | https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes | Unicae Games (unicaegames) | CC0 1.0 |
| `sfx/received.wav` | Message received | `glass_001.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/sent.wav` | Message sent | `pluck_001.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/drop.wav` | Card moved or dropped | `drop_002.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/notify.wav` | Notification / toast | `bong_001.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/success.wav` | Step completed | `confirmation_001.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/error.wav` | Soft error | `error_008.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/connect.wav` | Call connected | `confirmation_002.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/tick.wav` | Live caption tick | `select_001.ogg` ("Interface Sounds") | https://kenney.nl/assets/interface-sounds | Kenney | CC0 1.0 |
| `sfx/ring.wav` | Phone ringing | none | Generated with the Web Audio API (440 Hz + 480 Hz) in `scripts/build-audio.mjs` | Nhóm 10 | — |

Not downloaded on purpose: the only CC0 phone ring found on OpenGameArt is based on a film ringtone, so the ring is generated instead. Browsers that cannot play OGG (some Safari versions) get a soft ambient pad generated with the Web Audio API instead of the music file.

## v1.8 sounds

`system-notify`, `system-confirm`, `system-alert`, `system-open` and `xp-tick` are generated in the browser with the Web Audio API (`src/lib/sound.ts`), by Nhóm 10. No file is downloaded. (The Kenney site refused automated downloads when v1.8 was built, so no new Kenney files were added; the Kenney files above are from earlier versions.)

# Fonts

Bundled from npm via Fontsource (`@fontsource/*`), Vietnamese, Latin and Latin Extended subsets. No requests to Google Fonts.

| Font | Used for | Copyright | Licence |
|---|---|---|---|
| Baloo 2 (600, 700, 800) | Headings, buttons, numbers | Copyright 2019 The Baloo 2 Project Authors | SIL Open Font License 1.1 |
| Be Vietnam Pro (400, 500, 600, 700) | Body text | Copyright 2021 The Be Vietnam Pro Project Authors | SIL Open Font License 1.1 |
| JetBrains Mono (400, 600) | Boolean strings, codes | Copyright 2020 The JetBrains Mono Project Authors | SIL Open Font License 1.1 |

# Images and icons

| Item | Source | Licence |
|---|---|---|
| "Sếp Cặp" mascot (`mascot-sep-cap.svg`) and the "Startup Mission" theme | Original design by Nhóm 10, K65 | Ours |
| Character avatars | DiceBear "notionists" | CC0 1.0 |
| Illustrations | unDraw (accent colour changed to tangerine) | unDraw License |
| Icons | Lucide | ISC |
| Emoji | Unicode characters drawn by the device's emoji font | No files included |

Not used on purpose: Storyset, game-icons.net, neobrutalism components (the look was restyled by hand, nothing copied), Fluent Emoji files.

# Video

| Item | Source | Licence |
|---|---|---|
| Intro and outro cutscenes (`media/intro.mp4`, `media/outro.mp4`) and their posters | Made by Nhóm 10 and supplied with the v1.9 brief | Nhóm 10 (any meme, music or voice inside is listed by the group, not here) |
