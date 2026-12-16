import { localized, localizedFn } from "@/i18n/localized"
import * as EN from "./en/scoring"

// v1.8.2 Score explanations. Text only: the rules live in src/game/engine.ts and are described in docs/SCORING.md.
// Each note is the reason shown next to a score change ("+30 Điểm năng lực: <note>"), at most 9 words,
// so the whole line stays within 12 words. Notes for answer options sit on the option itself (`note`).

/** The name of each decision in the score history and the end-of-day report. */
export const GROUP_LABEL_VI: Record<string, string> = {
  intake: "3 câu hỏi intake",
  channels: "Chia ngân sách kênh",
  boolean: "Chuỗi Boolean",
  phoneQ: "3 câu hỏi phone screen",
  phoneDecision: "Quyết định sau cuộc gọi",
  crisisActions: "Xử lý ứng viên hủy lịch",
  crisisReply: "Trả lời Hiring Manager",
  timeout: "Hết giờ xử lý sự cố",
  backup: "Ứng viên dự phòng",
  salary: "Mức lương offer",
  accept: "Ứng viên nhận offer",
  levers: "Quyền lợi kèm offer",
  probation: "Thời gian thử việc",
  rejection: "Thư từ chối",
  data: "Dữ liệu ứng viên",
  report: "2 chỉ số báo cáo",
  "missed-start": "Chưa hỏi hạn nhận việc",
  "missed-jdChange": "Chưa hỏi JD thay đổi",
}
export const GROUP_LABEL = localized(GROUP_LABEL_VI, EN.GROUP_LABEL)
export const cvGroupLabel_VI = (name: string) => `Xếp CV ${name}`
export const cvGroupLabel = localizedFn(cvGroupLabel_VI, EN.cvGroupLabel)

/** Reasons for score changes that do not come from one answer option. */
export const NOTE_VI = {
  missedStart: "chưa hỏi hạn nhận việc, biết muộn",
  missedJd: "chưa hỏi JD đổi gì, biết muộn",

  mix: "dùng từ 3 kênh trở lên",
  ratio: "tỷ lệ hồ sơ đạt từ 28% trở lên",
  noRatio: "tỷ lệ hồ sơ đạt dưới 28%",
  volume: "có từ 12 hồ sơ đạt trở lên",
  noVolume: "chưa đủ 12 hồ sơ đạt",
  entry: "từ 3 điểm cho trường ĐH và referral",
  boolTech: "chuỗi Boolean dùng toán tử hợp lý",
  boolWords: "từ khóa đúng nghề và tiếng Anh",

  cvShortOk: (n: string) => `shortlist đúng CV ${n}`,
  cvRejectOk: (n: string) => `loại đúng CV ${n}`,
  cvShortBad: (n: string) => `shortlist nhầm CV ${n}`,
  cvRejectBad: (n: string) => `loại nhầm CV ${n}`,
  cvReason: (n: string) => `ghi đúng lý do loại ${n}`,
  cvBadReason: (n: string) => `loại ${n} vì lý do ngoài must-have`,
  plain: "không bỏ qua CV điểm ATS thấp",
  buzzword: "không bị buzzword đánh lừa",

  timeout: "hết giờ, người phỏng vấn phải chờ",
  backup: "cần thêm ứng viên dự phòng cho HM",

  inBand: "giữ lương trong khung đã duyệt",
  overBand: "trả vượt khung lương, phải xin duyệt",
  accepted: "ứng viên nhận offer",
  declined: "ứng viên từ chối offer",
  goodLevers: "chọn quyền lợi đúng mong muốn",
  noPressure: "không gây áp lực chốt nhanh",
  pressure: "thưởng ép nhận offer trong 2 giờ",
  probationOk: "thử việc không quá 60 ngày",
  probationBad: "thử việc 90 ngày, vượt mức luật",
}
export const NOTE = localized(NOTE_VI, EN.NOTE)

/** Meters: name, icon and the explanation card. Point values are the real ones from the engine (x10 on the score bar). */
export interface MeterInfo {
  name: string
  icon: string
  /** what it measures, one sentence */
  what: string
  up: string[]
  down: string[]
  /** what counts as "Đạt" */
  pass: string
}

export const METERS_VI: Record<string, MeterInfo> = {
  score: {
    name: "Điểm năng lực",
    icon: "⭐",
    what: "Điểm của các quyết định nghề TA trong ngày, cộng dồn qua 7 bước.",
    up: ["Hỏi đúng câu ở intake: +50 (hạn nhận việc)", "Xếp đúng mỗi CV: +20", "Thư từ chối tử tế: +60"],
    down: ["Hỏi chuyện riêng tư: −30", "Chia sẻ dữ liệu khi chưa được đồng ý: −30", "Thử việc 90 ngày: −20"],
    pass: "Hạng B từ 50% điểm tối đa, A từ 70%, S từ 85%.",
  },
  step: {
    name: "Điểm bước này",
    icon: "⭐",
    what: "Trước khi làm: điểm tối đa của bước. Sau khi làm: điểm bạn nhận được.",
    up: ["Mỗi lựa chọn tốt cộng điểm vào Điểm năng lực"],
    down: ["Lựa chọn sai có thể trừ điểm"],
    pass: "Không có mức riêng cho từng bước; hạng tính trên cả ngày.",
  },
  pipeline: {
    name: "Pipeline",
    icon: "👥",
    what: "Số ứng viên phù hợp sau 1 tuần: LinkedIn là số hồ sơ chuỗi Boolean của bạn tìm được, các kênh khác theo ngân sách.",
    up: ["Chuỗi Boolean khớp thêm hồ sơ, trong giới hạn điểm cho LinkedIn", "Thêm điểm cho kênh: thêm ứng viên, càng về sau càng ít"],
    down: ["Không có gì làm giảm sau bước Sourcing"],
    pass: "Điểm Sourcing chấm kế hoạch ngân sách: từ 12 người phù hợp dự kiến và tỷ lệ từ 28%.",
  },
  shortlisted: {
    name: "Shortlist",
    icon: "⭐",
    what: "Số CV bạn chuyển sang Shortlist ở bước lọc CV.",
    up: ["Mỗi CV kéo sang Shortlist: +1"],
    down: ["Mỗi CV xếp sai: lead time +1 ngày"],
    pass: "Đạt khi chỉ shortlist CV đạt đủ 4 must-have.",
  },
  cx: {
    name: "Trải nghiệm ứng viên (CX)",
    icon: "💛",
    what: "Ứng viên thấy được đối xử tốt đến đâu, thang 1 đến 5, bắt đầu 4,0.",
    up: ["Gọi điện hỏi thăm khi ứng viên hủy lịch: +0,2", "Thư từ chối tử tế: +0,3"],
    down: ["Hỏi chuyện riêng tư: −0,6", "Không gửi thư từ chối: −0,8", "Email trách móc: −0,5"],
    pass: "Từ 4,0 trở lên là tốt.",
  },
  leadTime: {
    name: "Lead time",
    icon: "⏱",
    what: "Số ngày dự kiến để tuyển xong, bắt đầu 16 ngày.",
    up: ["Bỏ sót câu hỏi intake quan trọng: +2 ngày mỗi câu", "Mỗi CV xếp sai: +1 ngày", "Ứng viên từ chối offer: +7 ngày"],
    down: ["Trả lời Hiring Manager bằng số liệu: −2 ngày"],
    pass: "Đạt khi trong mục tiêu 15 đến 20 ngày.",
  },
  callCx: {
    name: "Trải nghiệm trong cuộc gọi",
    icon: "💛",
    what: "Ứng viên thấy cuộc gọi dễ chịu đến đâu, thang 0 đến 100, bắt đầu 80.",
    up: ["Mỗi câu hỏi công việc: +5"],
    down: ["Câu dẫn dắt: −10", "Câu hỏi riêng tư: −40"],
    pass: "Từ 50 trở lên; dưới 50 thanh chuyển đỏ.",
  },
  callInfo: {
    name: "Thông tin thu được",
    icon: "🔎",
    what: "Bạn đã biết thêm bao nhiêu để kiểm chứng claim, thang 0 đến 100.",
    up: ["Câu hành vi: +40", "Bài toán kỹ năng: +35", "Lương và ngày đi làm: +20"],
    down: ["Câu dẫn dắt chỉ +5, câu riêng tư +0"],
    pass: "Không có mức đạt; chỉ để bạn thấy câu nào cho nhiều thông tin.",
  },
  callTime: {
    name: "Phút gọi",
    icon: "📞",
    what: "Số phút cuộc gọi đã dùng, trên 15 phút dự kiến.",
    up: ["Câu hành vi: 5 phút", "Bài toán kỹ năng: 4 phút", "Câu dẫn dắt: 1 phút"],
    down: ["Không có gì làm giảm"],
    pass: "Trong 15 phút là đạt; quá 15 phút thanh chuyển đỏ.",
  },
  timer: {
    name: "Thời gian xử lý",
    icon: "⏳",
    what: "Thời gian còn lại để chọn cách xử lý, 90 giây.",
    up: ["“Cần thêm thời gian” nhân thời gian lên 10 lần"],
    down: ["Hết giờ: trải nghiệm ứng viên −0,2"],
    pass: "Chọn xong trước khi hết giờ.",
  },
  ats: {
    name: "Match ATS",
    icon: "🤖",
    what: "Phần mềm ATS chấm CV khớp bao nhiêu từ khóa, 0 đến 100%.",
    up: ["CV có nhiều từ khóa của JD"],
    down: ["CV viết đơn giản, ít từ khóa"],
    pass: "Không dùng để chấm điểm bạn: chỉ must-have quyết định.",
  },
  budget: {
    name: "Ngân sách kênh",
    icon: "🎯",
    what: "Số điểm ngân sách còn lại để chia cho các kênh, tổng 10 điểm.",
    up: ["Kéo thanh của một kênh về 0 để lấy lại điểm"],
    down: ["Mỗi điểm cho một kênh: −1"],
    pass: "Phải dùng đủ 10 điểm mới sang bước Boolean.",
  },
}
export const METERS = localized(METERS_VI, EN.METERS)
