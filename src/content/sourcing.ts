import type { Option } from "./types"

// 10:00 Sourcing. All yields are HYPOTHETICAL numbers for the exercise.

export interface Channel {
  id: string
  name: string
  blurb: string
  /** candidates per point before diminishing returns */
  perPoint: number
  /** share of candidates who match the must-haves (0–1) */
  quality: number
  /** how fast candidates come in, for display */
  speed: "Nhanh" | "Trung bình" | "Chậm"
  maxPoints: number
  tip: string
}

export const BUDGET_POINTS = 10

export const CHANNELS: Channel[] = [
  {
    id: "linkedin",
    name: "LinkedIn",
    blurb: "Tiếng Anh tốt, ít người 0 đến 1 năm kinh nghiệm.",
    perPoint: 4,
    quality: 0.45,
    speed: "Trung bình",
    maxPoints: 5,
    tip: "Chất lượng tốt cho vị trí cần tiếng Anh, số lượng vừa phải.",
  },
  {
    id: "topcv",
    name: "TopCV",
    blurb: "Nhiều CV, chất lượng không đều.",
    perPoint: 10,
    quality: 0.25,
    speed: "Nhanh",
    maxPoints: 5,
    tip: "Nhiều CV = nhiều thời gian sàng lọc. Sàng lọc CV vốn đã là việc tốn công nhất.",
  },
  {
    id: "facebook",
    name: "Nhóm việc làm Facebook",
    blurb: "Rất nhiều lượt quan tâm, phần lớn chưa đúng yêu cầu.",
    perPoint: 12,
    quality: 0.1,
    speed: "Nhanh",
    maxPoints: 5,
    tip: "Số lượng lớn nhưng tỷ lệ phù hợp thấp; dễ làm đầy pipeline bằng CV không đạt.",
  },
  {
    id: "university",
    name: "Đối tác trường đại học",
    blurb: "Sinh viên mới tốt nghiệp, nhận việc ngay.",
    perPoint: 5,
    quality: 0.4,
    speed: "Trung bình",
    maxPoints: 5,
    tip: "Rất hợp với vị trí entry-level cần người nhận việc trong 30 ngày.",
  },
  {
    id: "referral",
    name: "Giới thiệu nội bộ (referral)",
    blurb: "Ít người nhưng chất lượng cao và nhanh.",
    perPoint: 2,
    quality: 0.6,
    speed: "Nhanh",
    maxPoints: 3,
    tip: "Ít ứng viên nhưng tỷ lệ phù hợp cao nhất.",
  },
]

/** Boolean search options. `custom` lets the player type their own. */
export const BOOLEAN_OPTIONS: (Option & { query: string })[] = [
  {
    id: "best",
    query: '("xuất nhập khẩu" OR "import export") AND (IELTS OR "tiếng Anh") AND Excel NOT (senior OR manager)',
    label: "Có OR cho từ đồng nghĩa, AND cho must-have, NOT để loại cấp senior",
    why: "Cân bằng: OR cho từ đồng nghĩa, AND cho must-have, NOT loại cấp quản lý.",
    quality: "good",
    comp: { tech: 3, sourcing: 2 },
  },
  {
    id: "ok",
    query: '("xuất nhập khẩu" OR "import export" OR logistics) AND (IELTS OR "tiếng Anh")',
    label: "Có OR và AND, chưa lọc cấp bậc",
    why: "Cấu trúc đúng, nhưng chưa loại cấp senior và thiếu Excel.",
    quality: "ok",
    comp: { tech: 2, sourcing: 1 },
  },
  {
    id: "broad",
    query: '"xuất nhập khẩu" OR IELTS OR Excel OR "Hà Nội"',
    label: "Toàn OR",
    why: "Quá rộng: chỉ cần một từ là khớp.",
    quality: "bad",
    comp: {},
  },
  {
    id: "narrow",
    query: '"import export" AND logistics AND IELTS AND Excel AND Incoterms AND "5 years"',
    label: "Toàn AND",
    why: "Quá hẹp: bắt buộc mọi từ, lại đòi 5 năm kinh nghiệm.",
    quality: "bad",
    comp: {},
  },
]

/** Hypothetical "number of profiles" in the simulated search database. */
export const SEARCH_BASE = 2400
