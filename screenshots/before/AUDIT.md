# Before audit (v1.1, 12/12/2026)

Shots: `<state>-best-1440.jpg` and `-390.jpg` (full page). Word counts per screen from the playthrough text dump:
welcome 250, pre-test 386, intake 766, sourcing 668, screening (with feedback) 680, phone 725, crisis 547, offer (with feedback) 766, dashboard 569, reflection 362, post-test 453, done 221. About 6,400 words in all.

## Section 1 (general rules)
- 1.1 Too much text. Every step has: a clock/step/tool line, a glossary sentence under the title, a collapsed brief, inline TermNote paragraphs (intake has 7: Hiring Manager, JD, must-have, band, pipeline, lead time, CX), a helper line next to the primary button ("Phân bổ đủ 10 điểm"), and feedback outputs of 3–6 sentences.
- 1.2 Nothing fits one laptop screen. Measured at 1440x900: welcome 1040px, intake 1330px, sourcing 1580px (Boolean options start below 1100px), screening (JD panel + 760px workspace), phone (claim + call + 6 options), crisis, offer (two long columns + rejection block below). At 1366x768 the primary button is below the fold on every step.
- 1.3 Secondary explanations are permanent text (term notes, option "why" lines, "Cách đọc thanh trên cùng" block). No hover/tap detail anywhere except the step names.
- 1.4 Grey text everywhere: `text-muted-foreground` (gray-600) on helper lines, card metadata, table headers, KPI labels, term notes; `text-faint` (gray-500) on locked step names; gray-400 typing dots; `text-xs text-gray-400` disclaimer at the bottom of each CV; `opacity-80` on chat sender names.
- 1.5 Middle dots: welcome ("KDOE441 Career Decoder · Nhóm 10 ·", "15–20 phút · laptop hoặc điện thoại · không cần đăng nhập"), every step header ("09:00 · Bước 1/7 · Chat nội bộ"), brief toggle, course labels ("Bối cảnh · Context"), JD subtitle, HM role line, CV list header, phone call header ("Đang gọi · 00:12"), crisis schedule, offer preview line, dashboard competency lines, footer, sourcing results ("12 ứng viên · 5 phù hợp"), test case rows (Q3).
- 1.6 "KDOE441 / Nhóm 10" appears on the welcome top line, in the consent text, in the footer of every screen, and on the about page.
- 1.7 Mostly fine; "Bắt đầu chơi" can be "Bắt đầu". No exclamation marks found in UI copy.

## Section 2 (screens)
- 2.1 Top bar is two rows in game (logo + clock + KPI + tools, then a 7-tab step bar): 96px. The logo takes the left slot; the clock is second. Guide icon adds a fourth tool.
- 2.2 Welcome: three-sentence intro, device/login line, TA definition paragraph, "Lịch trong ngày" list, three consent checkboxes, helper lines under the code input and the button. Team/course at top and in footer.
- 2.3 Pre/post-test Q3 lists candidate facts joined with " · ". Questions are one long column (about 1,900px).
- 2.4 Terms are explained inline (TermNote paragraphs and the lead line under each title). Glossary sheet exists but there is no "new terms" badge, callout or "Mới" marker, and no dotted-underline popovers. Boolean entry text differs from the required wording.
- 2.5 CVs are app-styled cards in Vietnamese with icons, a teal rule, skill chips and a grey disclaimer; not a resume.

## Section 4 (features already present)
Present: 6 phone question types with randomised order and 3 candidate scripts; step navigator, review mode, hash routes, reload safety; intake chat with DiceBear avatars and typing indicator; budget sliders; Sonner toaster mounted (unused); Recharts radar; sound off by default (Mixkit clip).
Missing: NumberFlow clock with step jumps (clock times are 09:00/10:00/11:00); "Bỏ qua chờ" and DELAY_SCALE; "Hồ sơ vị trí" chips; Boolean search over mock profiles; ATS kanban with dnd-kit; scripted toasts and an inbox; crisis dialog with timer; email composer with blocks, self-ticking checklist and send states; KPI delta chips; decision timeline with expert comparison; MotionConfig; settings (instant messages, no time limit); phone call states and meters.
