import { localized } from "@/i18n/localized"
import * as EN from "./en/sourcing"
import type { Option } from "./types"

// 10:00 Sourcing. All yields are HYPOTHETICAL numbers for the exercise.

export interface Channel {
  id: string
  name: string
  /** v1.8.2 the one line on the channel card: real numbers first (hồ sơ per point, share that pass), then the trade-off */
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

export const CHANNELS_VI: Channel[] = [
  {
    id: "linkedin",
    name: "LinkedIn",
    blurb: "Khoảng 4 hồ sơ mỗi điểm, 45% đạt; tiếng Anh tốt, ít người mới ra trường.",
    perPoint: 4,
    quality: 0.45,
    speed: "Trung bình",
    maxPoints: 5,
    tip: "Chất lượng tốt cho vị trí cần tiếng Anh, số lượng vừa phải.",
  },
  {
    id: "topcv",
    name: "TopCV",
    blurb: "Khoảng 10 hồ sơ mỗi điểm, 25% đạt; nhiều CV nên tốn thời gian lọc.",
    perPoint: 10,
    quality: 0.25,
    speed: "Nhanh",
    maxPoints: 5,
    tip: "Nhiều CV = nhiều thời gian sàng lọc. Sàng lọc CV vốn đã là việc tốn công nhất.",
  },
  {
    id: "facebook",
    name: "Nhóm việc làm Facebook",
    blurb: "Khoảng 12 hồ sơ mỗi điểm, 10% đạt; đông người quan tâm, ít người đúng yêu cầu.",
    perPoint: 12,
    quality: 0.1,
    speed: "Nhanh",
    maxPoints: 5,
    tip: "Số lượng lớn nhưng tỷ lệ phù hợp thấp; dễ làm đầy pipeline bằng CV không đạt.",
  },
  {
    id: "university",
    name: "Đối tác trường đại học",
    blurb: "Khoảng 5 hồ sơ mỗi điểm, 40% đạt; sinh viên mới tốt nghiệp, nhận việc ngay.",
    perPoint: 5,
    quality: 0.4,
    speed: "Trung bình",
    maxPoints: 5,
    tip: "Rất hợp với vị trí entry-level cần người nhận việc trong 30 ngày.",
  },
  {
    id: "referral",
    name: "Giới thiệu nội bộ (referral)",
    blurb: "Khoảng 2 hồ sơ mỗi điểm, 60% đạt, tối đa 3 điểm; ít người nhưng nhanh.",
    perPoint: 2,
    quality: 0.6,
    speed: "Nhanh",
    maxPoints: 3,
    tip: "Ít ứng viên nhưng tỷ lệ phù hợp cao nhất.",
  },
]

/** Boolean search options. `custom` lets the player type their own. */
export const BOOLEAN_OPTIONS_VI: (Option & { query: string })[] = [
  {
    id: "best",
    note: "chuỗi cân bằng OR, AND và NOT",
    query: '("xuất nhập khẩu" OR "import export") AND (IELTS OR "tiếng Anh") AND Excel NOT (senior OR manager)',
    label: "Có OR cho từ đồng nghĩa, AND cho must-have, NOT để loại cấp senior",
    why: "Cân bằng: OR cho từ đồng nghĩa, AND cho must-have, NOT loại cấp quản lý.",
    quality: "good",
    comp: { tech: 3, sourcing: 2 },
  },
  {
    id: "ok",
    note: "chuỗi đúng cấu trúc, chưa lọc cấp bậc",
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

/** JD keyword chips under the Boolean box; phrases are inserted with quotes. */
export const KEYWORDS_VI: string[] = ["xuất nhập khẩu", "import export", "IELTS", "Excel", "senior"]

// The English queries and keywords are the Vietnamese ones without diacritics: the search folds
// diacritics, so they find exactly the same sample profiles.
export const CHANNELS = localized(CHANNELS_VI, EN.CHANNELS)
export const BOOLEAN_OPTIONS = localized(BOOLEAN_OPTIONS_VI, EN.BOOLEAN_OPTIONS)
export const KEYWORDS = localized(KEYWORDS_VI, EN.KEYWORDS)

/** Hypothetical "number of profiles" in the simulated search database. */
export const SEARCH_BASE = 2400
