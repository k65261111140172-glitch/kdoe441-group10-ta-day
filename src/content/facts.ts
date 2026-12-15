// REAL-WORLD FACTS — the ONLY numbers/claims the game presents as real.
// Every item comes from the group's research (brief section 3).
// Anything else in the game is labelled "Dữ liệu giả định" (hypothetical).
// Do not add a fact here unless the group has a source for it.

export interface Fact {
  text: string
  source: string
}

// Short labels shown under each fact; full descriptions are in SOURCE_DETAILS (About page).
export const SOURCES = {
  P02: "Phỏng vấn P02, Senior TA",
  P04: "Phỏng vấn P04, Junior TA",
  RW: "Robert Walters Vietnam (2025)",
  LC: "Bộ luật Lao động 2019",
  PDPL: "Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, Điều 25",
  JD: "Tin tuyển dụng do nhóm thu thập",
} as const

export const FACTS = {
  connector: { text: "TA là “người kết nối” giữa Hiring Manager và ứng viên.", source: SOURCES.P02 },
  kpiHeadcount: { text: "KPI chính của TA là số headcount tuyển được so với kế hoạch.", source: SOURCES.P02 },
  leadTime: { text: "Lead time cho vị trí cấp nhân viên (staff) thường là 15 đến 20 ngày.", source: SOURCES.P02 },
  strictHM: { text: "Hiring Manager có thể rất khắt khe về tiêu chí.", source: SOURCES.P02 },
  salaryGap: { text: "Khi lương chênh lệch với kỳ vọng, TA phải thuyết phục ứng viên.", source: SOURCES.P02 },
  probationDropout: { text: "TA theo dõi tỷ lệ nghỉ việc trong 2 tháng thử việc đầu tiên.", source: SOURCES.P02 },
  screeningTime: { text: "Sàng lọc CV là việc tốn nhiều thời gian và công sức nhất.", source: SOURCES.P04 },
  kpiFulfillment: { text: "KPI của TA là fulfillment rate.", source: SOURCES.P04 },
  atsReference: { text: "Điểm ATS chỉ để tham khảo: 85% chưa chắc đã tốt hơn 75%.", source: SOURCES.P04 },
  candidateSilent: { text: "Ứng viên có thể im lặng trước buổi phỏng vấn hoặc từ chối sau khi đã nhận offer.", source: SOURCES.P04 },
  urgentFirst: { text: "Vị trí gấp, ảnh hưởng đến doanh thu được ưu tiên tuyển trước.", source: SOURCES.P04 },
  coordination: { text: "Áp lực lớn nhất với TA mới là phối hợp với nhiều phòng ban.", source: SOURCES.P04 },
  offersDeclined: { text: "87% hiring manager tại Việt Nam cho biết đã từng có offer bị ứng viên từ chối.", source: SOURCES.RW },
  probationMax: { text: "Thời gian thử việc tối đa 60 ngày với công việc yêu cầu trình độ cao đẳng trở lên (Điều 25).", source: SOURCES.LC },
  notice: { text: "Người lao động nghỉ việc phải báo trước 45 ngày (HĐ không xác định thời hạn) hoặc 30 ngày (HĐ 12 đến 36 tháng).", source: SOURCES.LC },
  dataDelete: { text: "Phải xóa dữ liệu của ứng viên không trúng tuyển, trừ khi ứng viên đồng ý khác.", source: SOURCES.PDPL },
  jdEnglish: { text: "Trong các tin tuyển dụng FDI nhóm thu thập: một vị trí yêu cầu tối thiểu IELTS 6.0, một vị trí khác coi IELTS 7.0 là điểm cộng lớn; cấp entry-level yêu cầu 0 đến 1 năm kinh nghiệm.", source: SOURCES.JD },
} satisfies Record<string, Fact>

export type FactKey = keyof typeof FACTS

/** Full source descriptions, listed on the About page. */
export const SOURCE_DETAILS: { label: string; detail: string }[] = [
  { label: SOURCES.P02, detail: "ngành bán lẻ, ~10 năm kinh nghiệm, phỏng vấn do nhóm thực hiện, đã ẩn danh" },
  { label: SOURCES.P04, detail: "ngành logistics, phỏng vấn do nhóm thực hiện, đã ẩn danh" },
  { label: SOURCES.RW, detail: "nguồn nhóm trích dẫn cho số liệu 87% hiring manager từng có offer bị từ chối" },
  { label: SOURCES.LC, detail: "Điều 25 (thời gian thử việc) và quy định về thời hạn báo trước khi nghỉ việc" },
  { label: SOURCES.PDPL, detail: "Quy định xóa dữ liệu cá nhân của ứng viên không trúng tuyển" },
  { label: SOURCES.JD, detail: "Tin tuyển dụng vị trí entry-level tại doanh nghiệp FDI (yêu cầu IELTS, số năm kinh nghiệm)" },
]
