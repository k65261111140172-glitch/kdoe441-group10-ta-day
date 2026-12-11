import type { CompPoints, KpiEffect } from "./types"

// 09:00 Intake chat. The player picks 3 of these 6 questions.
// `reveals` marks questions that uncover hidden information.

export interface IntakeQuestion {
  id: string
  ask: string
  reply: string[] // Hiring Manager's chat bubbles
  quality: "good" | "ok" | "bad"
  reveals?: "start" | "jdChange" | "band" | "context"
  why: string
  comp: CompPoints
  kpi?: KpiEffect
}

export const INTAKE_OPENING = [
  "Chào em, chị Chi Lan đây 👋 Chị cần gấp 1 bạn Import-Export Executive.",
  "JD cũ chị gửi trong file rồi. Chị có 30 phút trước giờ họp, em hỏi đi.",
]

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "start",
    ask: "Chị cần người mới bắt đầu làm việc muộn nhất là khi nào, và vì sao ạ?",
    reply: [
      "Câu này quan trọng đấy! Bạn hiện tại nghỉ sau 1 tháng nữa, chị cần người mới vào kịp để bàn giao.",
      "Nên bạn mới phải nhận việc trong vòng 30 ngày. Ai đang đi làm mà phải báo trước lâu hơn thì chị chịu.",
    ],
    quality: "good",
    reveals: "start",
    why: "Lộ ra yêu cầu ẩn: nhận việc trong 30 ngày. Thiếu nó, bạn dễ shortlist người không đến kịp.",
    comp: { workforce: 3, hmPartner: 2 },
  },
  {
    id: "jdChange",
    ask: "JD hiện tại còn điểm nào cần cập nhật so với công việc thực tế không ạ?",
    reply: [
      "À đúng rồi, may em hỏi. Từ tháng sau văn phòng khu vực yêu cầu báo cáo shipment hằng tuần.",
      "Nên Excel (Pivot Table, VLOOKUP) giờ là bắt buộc. Còn Incoterms thì vào học cũng được, chuyển sang nice-to-have nhé.",
    ],
    quality: "good",
    reveals: "jdChange",
    why: "JD thường lỗi thời. Câu này làm lộ thay đổi: Excel thành must-have, Incoterms thành nice-to-have.",
    comp: { hmPartner: 3, screening: 1 },
  },
  {
    id: "band",
    ask: "Ngân sách lương đã được duyệt cho vị trí này là bao nhiêu ạ?",
    reply: [
      "C&B duyệt 12–15 triệu gross/tháng em nhé (số liệu giả định).",
      "Đừng hứa cao hơn, vượt band là chị phải xin lại sếp khu vực, mất thêm cả tuần.",
    ],
    quality: "good",
    reveals: "band",
    why: "Biết band lương từ đầu giúp bạn sàng lọc đúng và đàm phán offer mà không phải chờ phê duyệt.",
    comp: { rigor: 2, workforce: 1 },
  },
  {
    id: "context",
    ask: "Trong 3 tháng đầu, người này làm việc với ai nhiều nhất và thách thức lớn nhất là gì ạ?",
    reply: [
      "Ngày nào cũng email với nhà cung cấp Hàn Quốc và bên forwarder, toàn bằng tiếng Anh.",
      "Thách thức là mùa cao điểm quý 1, hàng về dồn dập, phải cẩn thận chứng từ.",
    ],
    quality: "ok",
    reveals: "context",
    why: "Câu hỏi tốt về tiêu chí thành công, nhưng không làm lộ yêu cầu ẩn nào.",
    comp: { hmPartner: 1, comms: 2 },
  },
  {
    id: "vague",
    ask: "Chị muốn tuyển một bạn như thế nào ạ?",
    reply: ["Thì… một bạn giỏi, chăm chỉ, nhanh nhẹn, có trách nhiệm là được em ạ."],
    quality: "bad",
    why: "Câu hỏi quá chung chung nhận về câu trả lời chung chung. Hãy hỏi điều cụ thể, kiểm chứng được.",
    comp: {},
  },
  {
    id: "where",
    ask: "Chị thấy em nên đăng tin ở kênh nào ạ?",
    reply: ["Ơ, cái này em là TA mà, em tư vấn cho chị chứ 😅"],
    quality: "bad",
    why: "Chọn kênh là việc của TA — hỏi câu này làm Hiring Manager kém tin bạn.",
    comp: { hmPartner: -1 },
  },
]

export const INTAKE_PICK = 3

/** Shown when the player missed a key question — the information arrives late. */
export const INTAKE_LATE: Record<"start" | "jdChange", string> = {
  start: "13:30 — Chị Chi Lan nhắn bổ sung: “À chị quên, bạn mới phải nhận việc trong 30 ngày nhé!” (bạn biết muộn → phải lọc lại hồ sơ, +2 ngày lead time)",
  jdChange: "13:30 — Chị Chi Lan nhắn bổ sung: “Excel Pivot/VLOOKUP giờ là bắt buộc nhé em.” (JD thay đổi muộn → +2 ngày lead time)",
}

export const INTAKE_CLOSING = "Ok em, chị đi họp đây. Có gì nhắn chị nhé!"
