# Bilingual game (v1.10): terminology and conventions

One game, two languages. The VI | EN pill in the top bar switches every visible string at once.
Scoring, ids, the order of screens and the results payload never depend on the language.

## How the text is organised

| What | Vietnamese | English |
|---|---|---|
| Interface strings of an area (buttons, headings, hints, aria-label, alt, toasts, errors) | `src/i18n/ui/<area>.ts` → `vi` | same file → `en: typeof vi` |
| Content (missions, options, explanations, letters, glossary cards, questions) | `src/content/<file>.ts` → `NAME_VI` | `src/content/en/<file>.ts` → `NAME` |
| Long pages | `docs/SCORING.md`, `CHANGELOG.md` | `docs/SCORING.en.md`, `CHANGELOG.en.md` |

* Components read interface strings with `const t = useT()` (from `@/i18n`), e.g. `t.shell.lang.group`.
  Outside React (handlers, toasts, lib code) use `tr()` at the moment the text is needed.
  Interpolation: a function entry, `cvLeft: (n: number) => \`Còn ${n} CV\`` / `(n: number) => \`${n} CVs left\``.
* Content keeps its export name. In `src/content/X.ts`:
  ```ts
  export const CHANNELS_VI = [...]                       // the Vietnamese data, unchanged
  export const CHANNELS = localized(CHANNELS_VI, EN.CHANNELS)
  ```
  and in `src/content/en/X.ts`: `export const CHANNELS: Widen<typeof CHANNELS_VI> = [...]`.
  `localized` returns a proxy that reads the language on screen, so every existing import keeps working.
  Functions: `localizedFn(viFn, enFn)` (export both as `NAME_VI` and `NAME`). Values computed at module
  load from content (lookup tables, derived lists): `derived(SRC_VI, EN.SRC, build)`. A string
  constant cannot be proxied: put it in an object (`STEP_TEXT.mascot`).
* Never read content into a module-level variable, a `useState` initial value or a `useMemo`
  without `lang` in its deps: the text would stay in the language that was on screen at the time.
* Scoring and the engine read only ids and numbers. Ids, numbers, booleans and array order are
  identical in both languages (checked at build time).
* Glossary links inside text, `[shortlist](shortlist)`, keep the key in brackets `(key)`; only the
  visible part changes.
* Numbers on screen: `formatNumber` from `@/i18n/format` (18.000.000 in VI, 18,000,000 in EN).

Build checks (part of `npm run build`, CI fails on any problem):

* `node scripts/check-i18n.mjs`: same keys, array lengths, ids and numbers in vi and en, no empty
  or Vietnamese English strings, and no content export left in Vietnamese when the language is EN.
* `node scripts/scan-vi.mjs`: zero Vietnamese string literals, template parts, JSX text or regexes
  outside `src/i18n/**` and `src/content/*.ts` (comments are ignored).

## English style

* Natural English as used by HR teams in FDI companies in Vietnam. Plain, short sentences.
* No em dash or en dash in visible text: use a comma, a colon, parentheses or a new sentence.
* Options keep roughly the length of the Vietnamese (about 8 to 20 words).
* Buttons and headings in sentence case ("Accept mission", "End-of-day report").
* Keep every number, amount and funnel figure exactly. Money: "VND 18 million", "18,000,000 VND".
* No Vietnamese diacritics anywhere in English text. Vietnamese names are written without them
  (Chi Lan, Minh Anh, Ha Noi, Ho Chi Minh City). Honorifics: chị → Ms, anh → Mr, or the name alone.
* Translate faithfully: same facts, same tone, same jokes where they work. Do not add or drop
  content, hints or answers.

## Terms

| Vietnamese | English |
|---|---|
| Chuyên viên thu hút nhân tài | Talent Acquisition Executive |
| Thu hút nhân tài / tuyển dụng | Talent Acquisition / recruitment, hiring |
| Sếp Cặp | Boss Briefcase |
| nhiệm vụ (NV-01 …) | mission (M-01 … on screen; the id stays NV-01 in data) |
| bước | step |
| Chấp nhận nhiệm vụ | Accept mission |
| Tiếp tục / Tiếp tục: {bước} | Continue / Continue: {step} |
| Quay lại / Quay lại bước trước | Back / Back to the previous step |
| Bỏ qua | Skip |
| Xem thêm / Chi tiết / Thu gọn | Show more / Details / Show less |
| Khởi động | Warm-up |
| Intake | Intake |
| Sourcing | Sourcing |
| Lọc CV / sàng lọc | CV screening / screening |
| Phone screen / phỏng vấn sơ bộ | Phone screen |
| Sự cố | Incident |
| Offer / thư mời nhận việc | Offer / offer letter |
| Tổng kết | Wrap-up |
| Báo cáo cuối ngày | End-of-day report |
| Suy ngẫm | Reflection |
| Kiểm tra cuối | Final check |
| Cảm ơn | Thank you |
| ứng viên | candidate |
| Hiring Manager / quản lý tuyển dụng | Hiring Manager |
| TA Lead | TA Lead |
| JD / mô tả công việc | JD (job description) |
| ATS | ATS |
| hồ sơ vị trí | role profile |
| yêu cầu bắt buộc / must-have | must-have |
| điểm cộng / nice-to-have | nice-to-have |
| kênh tuyển dụng | recruiting channel |
| chuỗi tìm kiếm Boolean | Boolean search string |
| pipeline ứng viên | candidate pipeline |
| phễu tuyển dụng | hiring funnel |
| Shortlist / Loại | Shortlist / Reject |
| lý do loại | rejection reason |
| claim trên CV | claim on the CV |
| câu hỏi hành vi | behavioural question |
| hủy lịch phỏng vấn | cancel the interview |
| khung lương | salary band |
| thử việc | probation |
| thư từ chối | rejection letter (rejection email when sent by email) |
| dữ liệu cá nhân | personal data |
| giả định | hypothetical |
| năng lực | competency |
| chỉ số | metric |
| điểm (score) / Tối đa / Đạt | points, score / Max / Earned |
| đồng hồ trong game | in-game clock |
| mã người chơi | tester code |
| Thuật ngữ (bảng) | Glossary |
| Hộp thư | Inbox |
| Nhạc nền / Âm thanh / Âm lượng | Background music / Sound effects / Volume |
| Giảm chuyển động | Reduce motion |
| Đoạn mở đầu / Nhiệm vụ hoàn thành (video) | Opening scene / Mission complete |
