import { localized } from "@/i18n/localized"
import * as EN from "./en/glossary"
import type { StageKey } from "./steps"

// GLOSSARY — every HR term in the game, explained in plain Vietnamese.
// Shown in the "Thuật ngữ" side sheet (top bar) and in the popover of a
// dotted-underlined term. No other inline explanation paragraphs.
// Keep each `text` under 30 words and specific to this game.

export interface Term {
  /** full name in the glossary */
  term: string
  /** short name for the "Thuật ngữ mới" callout */
  short: string
  text: string
}

export const GLOSSARY_VI = {
  ta: {
    term: "TA (Talent Acquisition)",
    short: "TA",
    text: "Người hoặc bộ phận tìm, sàng lọc và tuyển nhân sự cho công ty. Trong game, bạn là TA Executive.",
  },
  hiringManager: {
    term: "Hiring Manager",
    short: "Hiring Manager",
    text: "Quản lý trực tiếp của vị trí cần tuyển, ở đây là chị Chi Lan. Chị quyết định cuối cùng có nhận ứng viên hay không.",
  },
  intake: {
    term: "Intake",
    short: "Intake",
    text: "Buổi trao đổi đầu tiên giữa TA và Hiring Manager để thống nhất cần tuyển ai, khi nào và mức lương bao nhiêu.",
  },
  jd: {
    term: "JD (Job Description)",
    short: "JD",
    text: "Bản mô tả công việc, gồm nhiệm vụ và yêu cầu với ứng viên. JD cũ có thể không còn khớp với nhu cầu thật.",
  },
  mustHave: {
    term: "Must-have, nice-to-have",
    short: "Must-have",
    text: "Must-have là yêu cầu bắt buộc, thiếu một điều là loại. Nice-to-have là điểm cộng, không có vẫn có thể nhận.",
  },
  sourcing: {
    term: "Sourcing",
    short: "Sourcing",
    text: "Tìm và thu hút ứng viên phù hợp vào pipeline trước khi sàng lọc, gồm đăng tin và chủ động tìm hồ sơ.",
  },
  channel: {
    term: "Kênh tuyển dụng",
    short: "Kênh tuyển dụng",
    text: "Nơi tìm ứng viên: LinkedIn, TopCV, nhóm Facebook, trường đại học, nhân viên giới thiệu. Mỗi kênh mạnh ở một kiểu ứng viên.",
  },
  boolean: {
    term: "Boolean",
    short: "Boolean",
    text: "Boolean là cách kết hợp từ khóa để tìm và lọc hồ sơ nhanh hơn trên các nền tảng tuyển dụng, giúp khoanh vùng đúng những hồ sơ sát yêu cầu.",
  },
  pipeline: {
    term: "Pipeline",
    short: "Pipeline",
    text: "Tất cả ứng viên bạn đang theo dõi cho vị trí này, ở mọi vòng tuyển. Con số ở thanh trên cùng.",
  },
  ats: {
    term: "ATS (Applicant Tracking System)",
    short: "ATS",
    text: "Phần mềm lưu hồ sơ và theo dõi ứng viên qua từng vòng, như bảng kanban ở bước Lọc CV.",
  },
  matchPercent: {
    term: "Match %",
    short: "Match %",
    text: "Điểm ATS tự chấm theo mức trùng từ khóa giữa CV và JD. Không đo năng lực thật, chỉ để tham khảo.",
  },
  shortlist: {
    term: "Shortlist",
    short: "Shortlist",
    text: "Danh sách ngắn những hồ sơ đạt mọi must-have, được chuyển sang vòng tiếp theo.",
  },
  phoneScreen: {
    term: "Phone screen",
    short: "Phone screen",
    text: "Cuộc gọi ngắn khoảng 15 phút để kiểm tra thông tin trên CV trước khi mời ứng viên phỏng vấn với Hiring Manager.",
  },
  leadTime: {
    term: "Time-to-fill, lead time",
    short: "Lead time",
    text: "Số ngày từ khi mở vị trí đến khi ứng viên nhận offer. Vị trí cấp nhân viên thường mất 15 đến 20 ngày.",
  },
  cx: {
    term: "Candidate experience (CX)",
    short: "Candidate experience",
    text: "Cảm nhận của ứng viên về cách công ty đối xử với họ, kể cả khi bị từ chối. Game chấm thang 1 đến 5.",
  },
  offer: {
    term: "Offer",
    short: "Offer",
    text: "Lời mời nhận việc chính thức: mức lương, ngày bắt đầu, thời gian thử việc và các điều kiện khác.",
  },
  band: {
    term: "Khung lương (salary band)",
    short: "Khung lương",
    text: "Mức lương thấp nhất và cao nhất công ty đã duyệt cho vị trí. Trong game: 12 đến 15 triệu gross mỗi tháng (giả định).",
  },
  probation: {
    term: "Thử việc (probation)",
    short: "Thử việc",
    text: "Giai đoạn đầu để hai bên đánh giá nhau. Luật cho tối đa 60 ngày với vị trí yêu cầu trình độ cao đẳng trở lên.",
  },
  fulfillment: {
    term: "Fulfillment rate",
    short: "Fulfillment rate",
    text: "Số vị trí đã tuyển được chia cho số vị trí cần tuyển theo kế hoạch. Đây là KPI chính của TA.",
  },
  conversion: {
    term: "Conversion",
    short: "Conversion",
    text: "Tỷ lệ ứng viên đi tiếp từ vòng này sang vòng sau. Tỷ lệ thấp cho biết vòng nào đang “rơi” nhiều người.",
  },
} satisfies Record<string, Term>

export const GLOSSARY = localized(GLOSSARY_VI, EN.GLOSSARY)

export type TermKey = keyof typeof GLOSSARY_VI

/** Boolean operators with a tiny example on this job (shown under the Boolean entry). */
export const BOOLEAN_OPERATORS_VI: { op: string; meaning: string; example: string }[] = [
  { op: "AND", meaning: "bắt buộc có cả hai", example: '"xuất nhập khẩu" AND IELTS' },
  { op: "OR", meaning: "có một trong các từ là được", example: '"xuất nhập khẩu" OR "import export"' },
  { op: "NOT", meaning: "loại trừ", example: "NOT senior" },
  { op: '" "', meaning: "tìm đúng cụm từ", example: '"import export"' },
  { op: "( )", meaning: "gom nhóm", example: '(IELTS OR "tiếng Anh") AND Excel' },
]

export const BOOLEAN_OPERATORS = localized(BOOLEAN_OPERATORS_VI, EN.BOOLEAN_OPERATORS)

/** New terms introduced when the player enters each step (callout + badge, once per playthrough). */
export const STEP_TERMS: Partial<Record<StageKey, TermKey[]>> = {
  intake: ["ta", "hiringManager", "intake", "jd", "mustHave"],
  sourcing: ["sourcing", "channel", "boolean", "pipeline"],
  screening: ["ats", "matchPercent", "shortlist"],
  phone: ["phoneScreen"],
  crisis: ["leadTime", "cx"],
  offer: ["offer", "band", "probation"],
  dashboard: ["fulfillment", "conversion"],
}

/** Order in the glossary sheet = order the terms appear in the game. */
export const GLOSSARY_ORDER = Object.values(STEP_TERMS).flat() as TermKey[]

/**
 * v1.8 term cards: the card that opens by itself the first time a term appears, and when a marked
 * term is tapped. `def` at most 20 words, `ex` at most 10 words tied to the task where it appears.
 * The full explanation stays in GLOSSARY[...].text (the "Thuật ngữ" panel).
 */
export const TERM_CARDS_VI: Record<TermKey, { def: string; ex: string }> = {
  ta: { def: "Người tìm, sàng lọc và tuyển nhân sự cho công ty. Hôm nay bạn là TA.", ex: "TA hỏi Hiring Manager để hiểu cần tuyển ai." },
  hiringManager: { def: "Quản lý trực tiếp của vị trí cần tuyển, người quyết định nhận ai.", ex: "Chị Chi Lan là Hiring Manager." },
  intake: { def: "Buổi trao đổi đầu tiên để thống nhất tuyển ai, khi nào, lương bao nhiêu.", ex: "Hỏi 3 câu trong buổi intake." },
  jd: { def: "Bản mô tả công việc: nhiệm vụ và yêu cầu với ứng viên.", ex: "JD cũ thiếu yêu cầu đi làm trong 30 ngày." },
  mustHave: { def: "Yêu cầu bắt buộc. Thiếu một điều là loại. Nice-to-have chỉ là điểm cộng.", ex: "IELTS 6.0 là must-have." },
  sourcing: { def: "Tìm và thu hút ứng viên phù hợp vào pipeline trước khi lọc.", ex: "Chia 10 điểm ngân sách cho các kênh." },
  channel: { def: "Nơi tìm ứng viên, như LinkedIn, TopCV, trường đại học, người giới thiệu.", ex: "TopCV hợp ứng viên mới ra trường." },
  boolean: { def: "Cách ghép từ khoá bằng AND, OR, NOT để lọc hồ sơ chính xác hơn.", ex: 'Excel AND "xuất nhập khẩu"' },
  pipeline: { def: "Tất cả ứng viên bạn đang theo dõi cho vị trí này, ở mọi vòng.", ex: "Pipeline 24 nghĩa là đang theo 24 người." },
  ats: { def: "Phần mềm lưu hồ sơ và theo dõi ứng viên qua từng vòng tuyển.", ex: "Kéo thẻ CV giữa các cột ATS." },
  matchPercent: { def: "Điểm ATS chấm theo từ khoá trùng với JD. Không đo năng lực thật.", ex: "Match 91% vẫn có thể thiếu IELTS." },
  shortlist: { def: "Danh sách ngắn hồ sơ đạt mọi must-have, đi tiếp vòng sau.", ex: "Kéo CV đạt yêu cầu vào cột Shortlist." },
  phoneScreen: { def: "Cuộc gọi khoảng 15 phút để kiểm tra thông tin trên CV.", ex: "Hỏi ứng viên một câu bằng tiếng Anh." },
  leadTime: { def: "Số ngày từ khi mở vị trí đến khi ứng viên nhận offer.", ex: "Vị trí nhân viên thường mất 15 đến 20 ngày." },
  cx: { def: "Cảm nhận của ứng viên về cách công ty đối xử với họ, chấm 1 đến 5.", ex: "Báo lịch rõ ràng giúp CX tăng." },
  offer: { def: "Lời mời nhận việc chính thức: lương, ngày bắt đầu, thử việc.", ex: "Soạn offer cho ứng viên đạt yêu cầu." },
  band: { def: "Mức lương thấp nhất và cao nhất đã duyệt cho vị trí.", ex: "Khung lương 12 đến 15 triệu gross." },
  probation: { def: "Giai đoạn đầu để hai bên đánh giá nhau. Luật cho tối đa 60 ngày.", ex: "Chọn thử việc 60 ngày." },
  fulfillment: { def: "Số vị trí đã tuyển chia cho số vị trí cần tuyển. KPI chính của TA.", ex: "Tuyển 3 trên 4 vị trí là 75%." },
  conversion: { def: "Tỷ lệ ứng viên đi tiếp từ vòng này sang vòng sau.", ex: "10 CV, 3 người qua phone screen." },
}

export const TERM_CARDS = localized(TERM_CARDS_VI, EN.TERM_CARDS)
