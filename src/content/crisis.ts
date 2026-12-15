import type { Option } from "./types"

// 15:45 Two events. Event 1: pick 2 actions. Event 2: pick 1 reply.

export const CANCEL_MESSAGE =
  "Em chào anh/chị, em xin lỗi vì báo muộn ạ. Em có việc gia đình đột xuất nên không đến phỏng vấn lúc 16:00 được ạ."

export const CANCEL_CONTEXT =
  "Ứng viên vòng 2 vị trí Customer Service Executive, một vị trí khác bạn phụ trách. Hai người phỏng vấn đã đặt phòng."

export const CANCEL_PICK = 2

export const CANCEL_ACTIONS: Option[] = [
  {
    id: "call",
    label: "Gọi ngay cho ứng viên: hỏi thăm, giữ thái độ thân thiện, đề xuất 2 khung giờ mới",
    why: "Gọi điện thể hiện tôn trọng và có lịch mới nhanh nhất.",
    quality: "good",
    comp: { coordination: 2, branding: 2 },
    kpi: { cx: 0.2 },
  },
  {
    id: "notify",
    label: "Báo ngay cho Hiring Manager và người phỏng vấn, xin lỗi và đề xuất lịch thay thế",
    why: "Báo sớm giúp người phỏng vấn không chờ vô ích.",
    quality: "good",
    comp: { coordination: 2, hmPartner: 2, comms: 1 },
  },
  {
    id: "online",
    label: "Đề xuất phỏng vấn online lúc 19:00 tối nay",
    why: "Linh hoạt, nhưng chưa hỏi mọi người có tiện không.",
    quality: "ok",
    comp: { coordination: 1 },
  },
  {
    id: "scold",
    label: "Gửi email nhắc ứng viên về tính chuyên nghiệp và việc hủy muộn",
    why: "Trách móc làm xấu trải nghiệm ứng viên.",
    quality: "bad",
    comp: { branding: -2 },
    kpi: { cx: -0.5 },
  },
  {
    id: "remove",
    label: "Xóa ứng viên khỏi pipeline ngay lập tức",
    why: "Quá vội: ứng viên đã báo và có lý do.",
    quality: "bad",
    comp: { workforce: -1 },
    kpi: { cx: -0.3, leadTime: 1 },
  },
  {
    id: "wait",
    label: "Chờ đến 16:00 xem ứng viên có đến không, chưa báo ai",
    why: "Người phỏng vấn chờ vô ích, Hiring Manager mất niềm tin.",
    quality: "bad",
    comp: { hmPartner: -1 },
    kpi: { leadTime: 1 },
  },
]

export const HM_PUSH = [
  "Em ơi, chị nói thật là chị cần người gấp lắm.",
  "Cứ lấy bạn nào điểm cao nhất là được, tuyển nhanh lên giúp chị nhé, tuần sau phải có người.",
]

export const HM_REPLIES: Option[] = [
  {
    id: "data",
    label:
      "Trả lời bằng số liệu: lead time thường 15 đến 20 ngày cho vị trí staff, đề xuất fast-track phỏng vấn trong 48 giờ, gộp 2 vòng",
    why: "Dữ liệu đặt kỳ vọng thực tế, kèm giải pháp nhanh mà không bỏ tiêu chí.",
    quality: "good",
    comp: { analytics: 3, hmPartner: 3, workforce: 2, comms: 2 },
    kpi: { leadTime: -2 },
  },
  {
    id: "clarify",
    label: "Hỏi lại: chị cần người trước ngày nào, và tiêu chí nào có thể linh hoạt?",
    why: "Làm rõ ưu tiên là tốt, nhưng còn thiếu số liệu.",
    quality: "ok",
    comp: { hmPartner: 2, workforce: 2, comms: 1 },
    kpi: { leadTime: -1 },
  },
  {
    id: "rush",
    label: "Đồng ý: gửi offer ngay cho người có điểm ATS cao nhất, bỏ vòng phỏng vấn",
    why: "Rủi ro: CV điểm ATS cao nhất chưa đạt must-have.",
    quality: "bad",
    comp: { rigor: -2, screening: -1 },
    kpi: { risk: 2 },
  },
  {
    id: "refuse",
    label: "Trả lời thẳng: quy trình là quy trình, em không làm nhanh hơn được",
    why: "Đúng nguyên tắc nhưng cứng nhắc, Hiring Manager thấy TA không hỗ trợ.",
    quality: "bad",
    comp: { hmPartner: -1 },
  },
]

/** Shown when the player chooses "rush": the TA Lead stops the offer. */
export const RUSH_STOP = (name: string) =>
  `Anh Quân (TA Lead): “Hồ sơ ATS cao nhất là ${name}, chưa có chứng chỉ IELTS. Anh dừng offer đó lại nhé.”`

/** Optional time limit for the crisis dialog (seconds). "Cần thêm thời gian" multiplies it by 10. */
export const CRISIS_SECONDS = 90
export const TIMEOUT_NOTE = "Hết giờ: người phỏng vấn đã chờ thêm 10 phút. Trải nghiệm ứng viên giảm nhẹ."
