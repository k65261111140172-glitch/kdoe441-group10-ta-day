// GLOSSARY — plain-Vietnamese explanations of every HR term in the game.
// Each explanation is shown (1) next to the term the first time it appears in
// the game and (2) in the "Thuật ngữ" side sheet in the top bar.
// Keep each `text` under 30 words and specific to this game.

export interface Term {
  term: string
  text: string
}

export const GLOSSARY = {
  ta: {
    term: "TA (Talent Acquisition)",
    text: "Người hoặc bộ phận tìm, sàng lọc và tuyển nhân sự cho công ty. Trong game, bạn là TA Executive.",
  },
  hiringManager: {
    term: "Hiring Manager",
    text: "Quản lý trực tiếp của vị trí cần tuyển, ở đây là chị Chi Lan. Người quyết định cuối cùng có nhận ứng viên hay không.",
  },
  intake: {
    term: "Intake",
    text: "Buổi trao đổi đầu tiên giữa TA và Hiring Manager để thống nhất cần tuyển ai, khi nào và mức lương bao nhiêu.",
  },
  jd: {
    term: "JD (Job Description)",
    text: "Bản mô tả công việc: nhiệm vụ và yêu cầu với ứng viên. JD cũ có thể không còn khớp với nhu cầu thật.",
  },
  mustHave: {
    term: "Must-have / nice-to-have",
    text: "Must-have là yêu cầu bắt buộc, thiếu một điều là loại. Nice-to-have là điểm cộng, không có vẫn có thể nhận.",
  },
  band: {
    term: "Khung lương (salary band)",
    text: "Mức lương thấp nhất và cao nhất công ty đã duyệt cho vị trí. Trong game: 12–15 triệu gross/tháng (giả định).",
  },
  pipeline: {
    term: "Pipeline",
    text: "Tất cả ứng viên bạn đang theo dõi cho vị trí này, ở mọi vòng tuyển.",
  },
  sourcing: {
    term: "Sourcing",
    text: "Tìm và thu hút ứng viên phù hợp vào pipeline, trước khi sàng lọc. Gồm đăng tin và chủ động tìm hồ sơ.",
  },
  channel: {
    term: "Kênh tuyển dụng",
    text: "Nơi tìm ứng viên: LinkedIn, TopCV, nhóm Facebook, trường đại học, nhân viên giới thiệu (referral). Mỗi kênh mạnh ở một kiểu ứng viên.",
  },
  boolean: {
    term: "Boolean",
    text: "Boolean là cách kết hợp từ khóa để tìm và lọc hồ sơ nhanh hơn trên các nền tảng tuyển dụng (LinkedIn, TopCV...), giúp khoanh vùng đúng những hồ sơ sát yêu cầu.",
  },
  ats: {
    term: "ATS và “match %”",
    text: "ATS là phần mềm lưu và lọc hồ sơ. “Match %” chỉ đo mức trùng từ khóa giữa CV và JD, không đo năng lực thật.",
  },
  shortlist: {
    term: "Shortlist",
    text: "Danh sách ngắn những hồ sơ đạt mọi must-have, được chuyển sang vòng tiếp theo.",
  },
  phoneScreen: {
    term: "Phone screen",
    text: "Cuộc gọi ngắn khoảng 15 phút để kiểm tra thông tin trên CV trước khi mời ứng viên phỏng vấn với Hiring Manager.",
  },
  offer: {
    term: "Offer",
    text: "Lời mời nhận việc chính thức: mức lương, ngày bắt đầu, thời gian thử việc và các điều kiện khác.",
  },
  probation: {
    term: "Thử việc (probation)",
    text: "Giai đoạn đầu để hai bên đánh giá nhau. Luật giới hạn tối đa 60 ngày với vị trí yêu cầu trình độ cao đẳng trở lên.",
  },
  fulfillment: {
    term: "Fulfillment rate",
    text: "Số vị trí đã tuyển được chia cho số vị trí cần tuyển theo kế hoạch. Là KPI chính của TA.",
  },
  leadTime: {
    term: "Time-to-fill / lead time",
    text: "Số ngày từ khi mở vị trí đến khi ứng viên nhận offer. Vị trí cấp nhân viên thường mất 15–20 ngày.",
  },
  conversion: {
    term: "Conversion giữa các vòng",
    text: "Tỷ lệ ứng viên đi tiếp từ vòng này sang vòng sau, ví dụ từ pipeline sang shortlist. Tỷ lệ thấp cho biết vòng nào đang “rơi” nhiều người.",
  },
  cx: {
    term: "Candidate experience (CX)",
    text: "Cảm nhận của ứng viên về cách công ty đối xử với họ trong cả quy trình, kể cả khi bị từ chối. Game chấm thang 1–5.",
  },
} satisfies Record<string, Term>

export type TermKey = keyof typeof GLOSSARY

/** Boolean operators with a tiny example on this job (shown under the Boolean explanation). */
export const BOOLEAN_OPERATORS: { op: string; meaning: string; example: string }[] = [
  { op: "AND", meaning: "bắt buộc có cả hai.", example: "“xuất nhập khẩu” AND IELTS → hồ sơ phải có cả hai từ." },
  {
    op: "OR",
    meaning: "có một trong các từ là được.",
    example: "“xuất nhập khẩu” OR “import export” → bắt được cả hồ sơ viết tiếng Việt lẫn tiếng Anh.",
  },
  { op: "NOT", meaning: "loại trừ.", example: "NOT senior → bỏ hồ sơ cấp cao, không hợp vị trí mới ra trường." },
  { op: "“ngoặc kép”", meaning: "tìm đúng cụm từ, không tách rời.", example: "“import export” → không bắt hồ sơ chỉ có chữ “import”." },
  { op: "(ngoặc đơn)", meaning: "gom nhóm, như trong toán.", example: "(IELTS OR “tiếng Anh”) AND Excel → một trong hai từ đầu, và phải có Excel." },
]

/** Order in the glossary sheet = order the terms appear in the game. */
export const GLOSSARY_ORDER: TermKey[] = [
  "ta",
  "hiringManager",
  "intake",
  "jd",
  "mustHave",
  "band",
  "pipeline",
  "leadTime",
  "cx",
  "sourcing",
  "channel",
  "boolean",
  "ats",
  "shortlist",
  "phoneScreen",
  "offer",
  "probation",
  "fulfillment",
  "conversion",
]
