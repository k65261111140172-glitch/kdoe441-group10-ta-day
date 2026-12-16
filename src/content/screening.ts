import { localized } from "@/i18n/localized"
import type { MustKey } from "./company"
import * as EN from "./en/screening"

// 11:00 CV screening. Six CVs are generated from these pools with a seed
// (the tester code), so each tester sees different names/schools but the same
// six "archetypes". All people, schools and companies are FICTIONAL.

// cvgen.ts generates from NAME_POOL_VI in both languages (same CVs whatever the language);
// the English list is the same names without diacritics, as cvgen.ts shows them in English.
export const NAME_POOL_VI = [
  "Nguyễn Minh Anh", "Trần Thu Hà", "Lê Quang Huy", "Phạm Ngọc Linh", "Hoàng Đức Minh",
  "Vũ Khánh Ly", "Đỗ Thanh Tùng", "Bùi Phương Thảo", "Đặng Hải Nam", "Ngô Bảo Châu Anh",
  "Phan Gia Bảo", "Trịnh Mai Phương", "Lý Hoàng Long", "Đinh Thùy Dương", "Mạc Tuấn Kiệt",
  "Tạ Diệu Linh", "Cao Minh Khôi", "Kiều Ngọc Hân",
]
export const NAME_POOL = localized(NAME_POOL_VI, EN.NAME_POOL)

export const SCHOOL_POOL = [
  "Ho Guom University of Economics",
  "Song Hong Academy of Commerce",
  "Tay Ho Business University",
  "Ba Dinh International University",
  "Thang Hoa Logistics Academy",
]

export const MAJOR_POOL = [
  "B.A. in International Economics",
  "B.Sc. in Logistics and Supply Chain Management",
  "B.A. in International Business",
  "B.A. in Business Administration",
]

export const FORWARDER_POOL = [
  "Hung Phat Forwarding Co.",
  "Sao Mai Freight",
  "Bao Tin Logistics",
  "An Khanh Dry Port",
]

export const BUZZWORDS = [
  "dynamic", "synergy", "data-driven", "growth mindset", "proactive",
  "passionate", "result-oriented", "agile", "game-changer", "visionary",
]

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

export const ARCHETYPES_VI: ArchetypeDef[] = [
  {
    id: "polished",
    label: "CV trình bày đẹp, IELTS cao",
    ats: [86, 91],
    layout: "polished",
    misses: "seeded",
    lesson: "CV ấn tượng, IELTS 7.5 nhưng thiếu một must-have.",
  },
  {
    id: "buzzword",
    label: "CV nhiều buzzword",
    ats: [90, 95],
    layout: "standard",
    misses: ["english"],
    lesson: "ATS chấm cao vì nhiều từ khóa, nhưng không có chứng chỉ IELTS.",
  },
  {
    id: "plain",
    label: "CV đơn giản, đạt mọi must-have",
    ats: [68, 74],
    layout: "plain",
    misses: [],
    lesson: "Điểm ATS thấp nhất nhưng đạt mọi must-have, nên shortlist.",
  },
  {
    id: "gap",
    label: "CV có khoảng trống, đạt must-have",
    ats: [72, 78],
    layout: "standard",
    misses: [],
    lesson: "Khoảng trống có lý do rõ không phải lý do để loại.",
  },
  {
    id: "senior",
    label: "CV kinh nghiệm cao (senior)",
    ats: [82, 87],
    layout: "standard",
    misses: ["start"],
    lesson: "Phải báo trước 45 ngày nên không kịp nhận việc trong 30 ngày.",
  },
  {
    id: "lowEnglish",
    label: "CV IELTS dưới yêu cầu",
    ats: [76, 82],
    layout: "standard",
    misses: ["english"],
    lesson: "IELTS 5.5 chưa đạt must-have 6.0.",
  },
]
export const ARCHETYPES = localized(ARCHETYPES_VI, EN.ARCHETYPES)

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

export const REJECT_REASONS_VI: RejectReason[] = [
  { id: "english", label: "Thiếu IELTS 6.0: điểm dưới 6.0 hoặc CV không có chứng chỉ", valid: true, must: "english" },
  { id: "excel", label: "Thiếu Excel: CV không cho thấy đã dùng Pivot Table, VLOOKUP", valid: true, must: "excel" },
  { id: "start", label: "Không nhận việc được trong 30 ngày vì phải báo nghỉ lâu hơn", valid: true, must: "start" },
  { id: "degree", label: "Không tốt nghiệp khối kinh tế, kinh doanh hay logistics như yêu cầu", valid: true, must: "degree" },
  { id: "gap", label: "CV có khoảng trống vài tháng không đi học, không đi làm", valid: false, note: "Khoảng trống không phải must-have; loại vì gap dễ là thiên kiến." },
  { id: "ats", label: "Điểm match ATS thấp hơn các CV khác trong danh sách", valid: false, note: "Điểm ATS chỉ để tham khảo, không phải lý do loại." },
  { id: "design", label: "CV trình bày đơn giản, không màu, không ảnh, kém ấn tượng", valid: false, note: "Hình thức CV không nằm trong yêu cầu công việc." },
]
export const REJECT_REASONS = localized(REJECT_REASONS_VI, EN.REJECT_REASONS)

/**
 * Short summaries of a CV for the game UI (phone-screen aside): `english`, `availability`, `tech`.
 * cvgen.ts writes the Vietnamese text into the CV; in English, localizeCV() swaps each one for the
 * entry with the same key here. Keys are ids: never shown.
 */
export const CV_TEXT_VI = {
  english: {
    ielts75: "IELTS 7.5 (2024)",
    noCert: "Tiếng Anh lưu loát, chưa có chứng chỉ",
    ielts65new: "IELTS 6.5 (2025)",
    ielts60: "IELTS 6.0 (2024)",
    ielts65old: "IELTS 6.5 (2021)",
    ielts55: "IELTS 5.5 (2025)",
  },
  availability: {
    notice45: "Đang có HĐ không xác định thời hạn, báo trước 45 ngày",
    week1: "Nhận việc sau 1 tuần",
    week2: "Nhận việc sau 2 tuần",
    now: "Nhận việc ngay",
  },
  tech: {
    polishedExcel: "Excel (Pivot Table, VLOOKUP), Incoterms 2020, Canva",
    polishedOffice: "PowerPoint, Canva, Word, Incoterms 2020",
    buzzword: "Excel (Pivot Table, VLOOKUP)",
    plain: "Excel (Pivot Table, VLOOKUP), invoice, packing list",
    gap: "Excel (Pivot Table, VLOOKUP), Incoterms cơ bản",
    senior: "Excel nâng cao (Pivot, VLOOKUP, Power Query), Incoterms, C/O",
    lowEnglish: "Excel (Pivot Table, VLOOKUP), Incoterms 2020, khai hải quan điện tử",
  },
}
export const CV_TEXT = localized(CV_TEXT_VI, EN.CV_TEXT)
