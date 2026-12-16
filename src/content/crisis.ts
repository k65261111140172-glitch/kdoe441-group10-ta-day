import { localized, localizedFn } from "@/i18n/localized"
import * as EN from "./en/crisis"
import type { Option } from "./types"

// 15:45 Two events. Event 1: pick 2 actions. Event 2: pick 1 reply.

export const CANCEL_PICK = 2

export const CANCEL_ACTIONS_VI: Option[] = [
  {
    id: "call",
    note: "gọi ngay, đề xuất lịch mới",
    label: "Gọi ngay cho ứng viên, hỏi thăm và đề xuất 2 khung giờ phỏng vấn mới",
    why: "Gọi điện thể hiện tôn trọng và có lịch mới nhanh nhất.",
    quality: "good",
    comp: { coordination: 2, branding: 2 },
    kpi: { cx: 0.2 },
  },
  {
    id: "notify",
    note: "báo ngay Hiring Manager và người phỏng vấn",
    label: "Báo ngay Hiring Manager và 2 người phỏng vấn, xin lỗi, đề xuất lịch thay thế",
    why: "Báo sớm giúp người phỏng vấn không chờ vô ích.",
    quality: "good",
    comp: { coordination: 2, hmPartner: 2, comms: 1 },
  },
  {
    id: "online",
    note: "đề xuất phỏng vấn online tối nay",
    label: "Nhắn ứng viên chuyển sang phỏng vấn online lúc 19:00 tối nay cho kịp tiến độ",
    why: "Linh hoạt, nhưng chưa hỏi mọi người có tiện không.",
    quality: "ok",
    comp: { coordination: 1 },
  },
  {
    id: "scold",
    note: "trách ứng viên vì hủy muộn",
    label: "Gửi email nhắc ứng viên rằng hủy lịch sát giờ là thiếu chuyên nghiệp",
    why: "Trách móc làm xấu trải nghiệm ứng viên.",
    quality: "bad",
    comp: { branding: -2 },
    kpi: { cx: -0.5 },
  },
  {
    id: "remove",
    note: "xóa ứng viên khỏi pipeline quá vội",
    label: "Xóa ứng viên khỏi pipeline ngay, vì hủy sát giờ cho thấy không nghiêm túc",
    why: "Quá vội: ứng viên đã báo và có lý do.",
    quality: "bad",
    comp: { workforce: -1 },
    kpi: { cx: -0.3, leadTime: 1 },
  },
  {
    id: "wait",
    note: "chờ đến 16:00, không báo ai",
    label: "Chờ đến 16:00 xem ứng viên có đến không, tạm thời chưa báo cho ai",
    why: "Người phỏng vấn chờ vô ích, Hiring Manager mất niềm tin.",
    quality: "bad",
    comp: { hmPartner: -1 },
    kpi: { leadTime: 1 },
  },
]

export const HM_PUSH_VI = [
  "Em ơi, chị nói thật là chị cần người gấp lắm.",
  "Cứ lấy bạn nào điểm cao nhất là được, tuyển nhanh lên giúp chị nhé, tuần sau phải có người.",
]

export const HM_REPLIES_VI: Option[] = [
  {
    id: "data",
    note: "trả lời bằng số liệu, đề xuất fast-track",
    label: "Đưa số liệu: vị trí staff thường mất 15 đến 20 ngày; đề xuất gộp 2 vòng trong 48 giờ",
    why: "Dữ liệu đặt kỳ vọng thực tế, kèm giải pháp nhanh mà không bỏ tiêu chí.",
    quality: "good",
    comp: { analytics: 3, hmPartner: 3, workforce: 2, comms: 2 },
    kpi: { leadTime: -2 },
  },
  {
    id: "clarify",
    note: "hỏi lại hạn và tiêu chí linh hoạt",
    label: "Hỏi lại: chị cần người trước ngày nào, và tiêu chí nào có thể linh hoạt?",
    why: "Làm rõ ưu tiên là tốt, nhưng còn thiếu số liệu.",
    quality: "ok",
    comp: { hmPartner: 2, workforce: 2, comms: 1 },
    kpi: { leadTime: -1 },
  },
  {
    id: "rush",
    note: "offer ngay, bỏ vòng phỏng vấn",
    label: "Đồng ý: gửi offer ngay cho người có điểm ATS cao nhất, bỏ vòng phỏng vấn",
    why: "Rủi ro: CV điểm ATS cao nhất chưa đạt must-have.",
    quality: "bad",
    comp: { rigor: -2, screening: -1 },
    kpi: { risk: 2 },
  },
  {
    id: "refuse",
    note: "từ chối cứng nhắc, không hỗ trợ",
    label: "Trả lời thẳng: quy trình đã quy định, em không thể làm nhanh hơn được ạ",
    why: "Đúng nguyên tắc nhưng cứng nhắc, Hiring Manager thấy TA không hỗ trợ.",
    quality: "bad",
    comp: { hmPartner: -1 },
  },
]

/** Shown when the player chooses "rush": the TA Lead stops the offer. */
export const RUSH_STOP_VI = (name: string) =>
  `Anh Quân (TA Lead): “Hồ sơ ATS cao nhất là ${name}, chưa có chứng chỉ IELTS. Anh dừng offer đó lại nhé.”`

/** Optional time limit for the crisis dialog (seconds). "Cần thêm thời gian" multiplies it by 10. */
export const CRISIS_SECONDS = 90

/** Single strings of the incident (a string cannot be proxied, so they live in one object). */
export const CRISIS_TEXT_VI = {
  /** the candidate's message; the dialog shows it from the first ". " on */
  cancelMessage:
    "Em chào anh/chị, em xin lỗi vì báo muộn ạ. Em có việc gia đình đột xuất nên không đến phỏng vấn lúc 16:00 được ạ.",
  cancelContext:
    "Ứng viên vòng 2 vị trí Customer Service Executive, một vị trí khác bạn phụ trách. Hai người phỏng vấn đã đặt phòng.",
  timeoutNote: "Hết giờ: người phỏng vấn đã chờ thêm 10 phút. Trải nghiệm ứng viên giảm nhẹ.",
}

export const CANCEL_ACTIONS = localized(CANCEL_ACTIONS_VI, EN.CANCEL_ACTIONS)
export const HM_PUSH = localized(HM_PUSH_VI, EN.HM_PUSH)
export const HM_REPLIES = localized(HM_REPLIES_VI, EN.HM_REPLIES)
export const RUSH_STOP = localizedFn(RUSH_STOP_VI, EN.RUSH_STOP)
export const CRISIS_TEXT = localized(CRISIS_TEXT_VI, EN.CRISIS_TEXT)
