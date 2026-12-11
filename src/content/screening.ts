import type { MustKey } from "./company"

// 11:00 CV screening. Six CVs are generated from these pools with a seed
// (the tester code), so each tester sees different names/schools but the same
// six "archetypes". All people, schools and companies are FICTIONAL.

export const NAME_POOL = [
  "Nguyễn Minh Anh", "Trần Thu Hà", "Lê Quang Huy", "Phạm Ngọc Linh", "Hoàng Đức Minh",
  "Vũ Khánh Ly", "Đỗ Thanh Tùng", "Bùi Phương Thảo", "Đặng Hải Nam", "Ngô Bảo Châu Anh",
  "Phan Gia Bảo", "Trịnh Mai Phương", "Lý Hoàng Long", "Đinh Thùy Dương", "Mạc Tuấn Kiệt",
  "Tạ Diệu Linh", "Cao Minh Khôi", "Kiều Ngọc Hân",
]

export const SCHOOL_POOL = [
  "Đại học Kinh tế Hồ Gươm",
  "Học viện Thương mại Sông Hồng",
  "Đại học Kinh doanh Tây Hồ",
  "Đại học Quốc tế Ba Đình",
  "Học viện Logistics Thăng Hoa",
]

export const MAJOR_POOL = [
  "Kinh tế đối ngoại",
  "Logistics & Quản lý chuỗi cung ứng",
  "Kinh doanh quốc tế",
  "Quản trị kinh doanh",
]

export const FORWARDER_POOL = [
  "Công ty Giao nhận Hưng Phát",
  "Sao Mai Freight",
  "Bảo Tín Logistics",
  "Cảng cạn An Khánh",
]

export const BUZZWORDS = [
  "dynamic", "synergy", "data-driven", "growth mindset", "proactive",
  "passionate", "result-oriented", "agile", "game-changer", "visionary",
]

/** The claim checked later in the phone screen (appears in every internship). */
export const CLAIM = "Phụ trách toàn bộ chứng từ cho 50+ lô hàng mỗi tháng"

export type Archetype = "polished" | "buzzword" | "plain" | "gap" | "senior" | "lowEnglish"

export interface ArchetypeDef {
  id: Archetype
  /** short label used in feedback, e.g. "CV bóng bẩy" */
  label: string
  /** ATS score range [min, max] — keyword-based, deliberately misleading */
  ats: [number, number]
  layout: "polished" | "plain" | "standard"
  /** which must-haves this CV misses (for "polished" the seed picks one of the list) */
  misses: MustKey[] | "seeded"
  lesson: string
}

export const ARCHETYPES: ArchetypeDef[] = [
  {
    id: "polished",
    label: "CV trình bày đẹp, IELTS cao",
    ats: [86, 91],
    layout: "polished",
    misses: "seeded",
    lesson: "CV đẹp, IELTS 7.5 nhưng thiếu một must-have. Đẹp không thay được yêu cầu bắt buộc.",
  },
  {
    id: "buzzword",
    label: "CV nhiều buzzword",
    ats: [90, 95],
    layout: "standard",
    misses: ["english"],
    lesson: "Nhiều từ khóa nên ATS chấm rất cao, nhưng “tiếng Anh lưu loát” mà không có chứng chỉ thì chưa đạt must-have IELTS 6.0.",
  },
  {
    id: "plain",
    label: "CV đơn giản, đạt mọi must-have",
    ats: [68, 74],
    layout: "plain",
    misses: [],
    lesson: "Trình bày đơn giản, điểm ATS thấp nhất nhóm — nhưng đạt mọi must-have. Đây là ứng viên nên shortlist.",
  },
  {
    id: "gap",
    label: "CV có khoảng trống, đạt must-have",
    ats: [72, 78],
    layout: "standard",
    misses: [],
    lesson: "Khoảng trống 8 tháng có lý do rõ ràng không phải lý do để loại. Ứng viên đạt mọi must-have.",
  },
  {
    id: "senior",
    label: "CV kinh nghiệm cao (senior)",
    ats: [82, 87],
    layout: "standard",
    misses: ["start"],
    lesson: "5 năm kinh nghiệm, HĐ không xác định thời hạn nên phải báo trước 45 ngày — không kịp nhận việc trong 30 ngày.",
  },
  {
    id: "lowEnglish",
    label: "CV IELTS dưới yêu cầu",
    ats: [76, 82],
    layout: "standard",
    misses: ["english"],
    lesson: "Các điểm khác tốt, nhưng IELTS 5.5 chưa đạt must-have 6.0.",
  },
]

/** Options for "polished" — the seed picks which must-have it misses. */
export const POLISHED_MISS_OPTIONS: MustKey[] = ["start", "excel"]

export interface RejectReason {
  id: string
  label: string
  /** valid = a real must-have reason; invalid = a bias/shortcut */
  valid: boolean
  must?: MustKey
  note?: string
}

export const REJECT_REASONS: RejectReason[] = [
  { id: "english", label: "Chưa đạt must-have: IELTS 6.0 (hoặc không có chứng chỉ)", valid: true, must: "english" },
  { id: "excel", label: "Chưa đạt must-have: Excel (Pivot, VLOOKUP)", valid: true, must: "excel" },
  { id: "start", label: "Không thể nhận việc trong 30 ngày", valid: true, must: "start" },
  { id: "degree", label: "Không đúng khối ngành yêu cầu", valid: true, must: "degree" },
  { id: "gap", label: "Có khoảng trống thời gian trong CV", valid: false, note: "Khoảng trống không phải must-have; loại vì gap dễ là thiên kiến." },
  { id: "ats", label: "Điểm ATS thấp", valid: false, note: "Điểm ATS chỉ để tham khảo, không phải lý do loại." },
  { id: "design", label: "CV trình bày đơn giản, không ấn tượng", valid: false, note: "Hình thức CV không nằm trong yêu cầu công việc." },
]
