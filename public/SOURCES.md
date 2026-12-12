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
