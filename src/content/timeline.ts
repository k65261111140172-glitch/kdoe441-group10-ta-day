import { localized } from "@/i18n/localized"
import * as EN from "./en/timeline"
import type { StageKey } from "./steps"

// "So với TA có kinh nghiệm": what a seasoned TA usually does at each decision point.
// General good practice for the exercise, not quotes from the interviews.

export const EXPERT_NOTE_VI: Partial<Record<StageKey, string>> = {
  intake: "Hỏi ngày cần người, JD còn đúng không và band lương trước khi đăng tin.",
  sourcing: "Trộn 3 đến 4 kênh, ưu tiên kênh hợp entry-level, chuỗi tìm có AND, OR trong ngoặc và NOT.",
  screening: "Đối chiếu từng CV với must-have, coi match % chỉ để tham khảo.",
  phone: "Hỏi một câu hành vi và một bài toán nhỏ để kiểm chứng claim, không hỏi chuyện riêng.",
  crisis: "Gọi ngay cho ứng viên, báo người phỏng vấn, trả lời Hiring Manager bằng số liệu.",
  offer: "Giữ lương trong band, thuyết phục bằng điều ứng viên quan tâm, thử việc tối đa 60 ngày.",
  dashboard: "Báo cáo fulfillment rate và time-to-fill: 2 con số cho biết tuyển có kịp kế hoạch.",
}

export const EXPERT_NOTE = localized(EXPERT_NOTE_VI, EN.EXPERT_NOTE)
