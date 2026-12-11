// Fictional company, people and job. ALL hypothetical (labelled in the UI).

export const COMPANY = {
  name: "Lumora Việt Nam",
  full: "Công ty TNHH Lumora Việt Nam (hư cấu)",
  desc: "Doanh nghiệp FDI sản xuất thiết bị nhà thông minh, văn phòng tại Hà Nội, làm việc với nhà cung cấp ở Hàn Quốc và Singapore.",
}

export interface Character {
  name: string
  role: string
  /** fixed DiceBear "notionists" seed — change the seed to change the face */
  seed: string
  bg: "teal" | "amber"
}

export const PEOPLE = {
  hm: { name: "Chị Chi Lan", role: "Supply Chain Manager · Hiring Manager", seed: "Chi Lan - Hiring Manager", bg: "teal" },
  lead: { name: "Anh Quân", role: "TA Lead · quản lý trực tiếp của bạn", seed: "Quan - TA Lead", bg: "amber" },
  cb: { name: "Chị Hạnh", role: "C&B Specialist", seed: "Hanh - C&B", bg: "teal" },
  cancel: { name: "Phạm Gia Hân", role: "Ứng viên Customer Service Executive", seed: "Gia Han - Candidate", bg: "amber" },
} satisfies Record<string, Character>

export const ROLE = {
  title: "Import-Export Executive",
  vi: "Nhân viên Xuất nhập khẩu",
  level: "Staff · entry-level (0–1 năm kinh nghiệm)",
  why: "Nhân viên hiện tại sẽ nghỉ việc; mùa cao điểm đơn hàng quý 1 sắp tới nên vị trí này ảnh hưởng trực tiếp đến doanh thu.",
}

export type MustKey = "degree" | "english" | "excel" | "start"

export interface Requirement {
  key: MustKey
  label: string
  /** where the requirement comes from */
  origin: "jd" | "intake-hidden" | "intake-change"
}

/** Final must-haves used by the rule-based answer key in CV screening. */
export const MUST_HAVES: Requirement[] = [
  { key: "degree", label: "Tốt nghiệp đại học khối kinh tế / kinh doanh / logistics", origin: "jd" },
  { key: "english", label: "IELTS 6.0 trở lên (có chứng chỉ)", origin: "jd" },
  { key: "excel", label: "Excel: Pivot Table, VLOOKUP — để làm báo cáo shipment hằng tuần", origin: "intake-change" },
  { key: "start", label: "Nhận việc trong vòng 30 ngày", origin: "intake-hidden" },
]

export const NICE_TO_HAVES = [
  "IELTS 7.0 trở lên (điểm cộng lớn)",
  "Đã thực tập ở công ty logistics / xuất nhập khẩu",
  "Hiểu Incoterms, chứng từ C/O",
]

/** Original (outdated) JD the player sees before intake. */
export const OLD_JD = {
  must: [
    "Tốt nghiệp đại học khối kinh tế / kinh doanh / logistics",
    "IELTS 6.0 trở lên (có chứng chỉ)",
    "Hiểu Incoterms, chứng từ C/O",
  ],
  nice: ["IELTS 7.0 trở lên", "Biết Excel văn phòng"],
}

/** Headcount plan — hypothetical. */
export const PLAN = {
  month: "tháng 12",
  planned: 4,
  filledBefore: 2,
  baseLeadTime: 16, // projected days to fill if everything goes well (hypothetical)
  targetMin: 15, // from P02
  targetMax: 20, // from P02
  startCx: 4.0,
}

/** Salary band approved by C&B — hypothetical. Millions VND gross / month. */
export const BAND = { min: 12, max: 15, step: 0.5 }
