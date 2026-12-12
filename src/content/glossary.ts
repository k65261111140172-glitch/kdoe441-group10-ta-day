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

export const GLOSSARY = {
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
    text: "Số ngày từ khi mở vị trí đến khi ứng viên nhận offer. Vị trí cấp nhân viên thường mất 15–20 ngày.",
  },
  cx: {
    term: "Candidate experience (CX)",
    short: "Candidate experience",
    text: "Cảm nhận của ứng viên về cách công ty đối xử với họ, kể cả khi bị từ chối. Game chấm thang 1–5.",
  },
  offer: {
    term: "Offer",
    short: "Offer",
    text: "Lời mời nhận việc chính thức: mức lương, ngày bắt đầu, thời gian thử việc và các điều kiện khác.",
  },
  band: {
    term: "Khung lương (salary band)",
    short: "Khung lương",
    text: "Mức lương thấp nhất và cao nhất công ty đã duyệt cho vị trí. Trong game: 12–15 triệu gross mỗi tháng (giả định).",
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

export type TermKey = keyof typeof GLOSSARY

/** Boolean operators with a tiny example on this job (shown under the Boolean entry). */
export const BOOLEAN_OPERATORS: { op: string; meaning: string; example: string }[] = [
  { op: "AND", meaning: "bắt buộc có cả hai", example: '"xuất nhập khẩu" AND IELTS' },
  { op: "OR", meaning: "có một trong các từ là được", example: '"xuất nhập khẩu" OR "import export"' },
  { op: "NOT", meaning: "loại trừ", example: "NOT senior" },
  { op: '" "', meaning: "tìm đúng cụm từ", example: '"import export"' },
  { op: "( )", meaning: "gom nhóm", example: '(IELTS OR "tiếng Anh") AND Excel' },
]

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
