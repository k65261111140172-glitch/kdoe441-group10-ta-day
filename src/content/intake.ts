import type { CompPoints, KpiEffect } from "./types"

// 09:00 Intake chat. The player picks 3 of these 6 questions.
// `reveals` marks questions that uncover hidden information.

export interface IntakeQuestion {
  id: string
  ask: string
  /** v1.8 short card label (at most 5 words); the full `ask` shows in the chat bubble once asked */
  short: string
  /** v1.8 emoji on the question card */
  icon: string
  reply: string[] // Hiring Manager's chat bubbles
  quality: "good" | "ok" | "bad"
  reveals?: "start" | "jdChange" | "band" | "context"
  why: string
  comp: CompPoints
  kpi?: KpiEffect
}

export const INTAKE_OPENING = [
  "Chào em, chị Chi Lan đây. Chị cần gấp 1 bạn Import-Export Executive.",
  "JD cũ chị gửi trong file rồi. Chị có 30 phút trước giờ họp, em hỏi đi.",
]

export const INTAKE_QUESTIONS: IntakeQuestion[] = [
  {
    id: "start",
    short: "Khi nào cần?",
    icon: "⏰",
    ask: "Chị cần người mới bắt đầu làm việc muộn nhất là khi nào, và vì sao ạ?",
    reply: [
      "Câu này quan trọng đấy. Bạn hiện tại nghỉ sau 1 tháng nữa, chị cần người mới vào kịp để bàn giao.",
      "Nên bạn mới phải nhận việc trong vòng 30 ngày. Ai đang đi làm mà phải báo trước lâu hơn thì chị chịu.",
    ],
    quality: "good",
    reveals: "start",
    why: "Lộ ra yêu cầu ẩn: nhận việc trong 30 ngày.",
    comp: { workforce: 3, hmPartner: 2 },
  },
  {
    id: "jdChange",
    short: "JD đổi?",
    icon: "📝",
    ask: "JD hiện tại còn điểm nào cần cập nhật so với công việc thực tế không ạ?",
    reply: [
      "Đúng rồi, may em hỏi. Từ tháng sau văn phòng khu vực yêu cầu báo cáo shipment hằng tuần.",
      "Nên Excel (Pivot Table, VLOOKUP) giờ là bắt buộc. Còn Incoterms thì vào học cũng được, chuyển sang nice-to-have nhé.",
    ],
    quality: "good",
    reveals: "jdChange",
    why: "JD cũ đã lỗi thời: Excel thành must-have.",
    comp: { hmPartner: 3, screening: 1 },
  },
  {
    id: "band",
    short: "Ngân sách?",
    icon: "💰",
    ask: "Ngân sách lương đã được duyệt cho vị trí này là bao nhiêu ạ?",
    reply: [
      "C&B duyệt 12 đến 15 triệu gross/tháng em nhé (số liệu giả định).",
      "Đừng hứa cao hơn, vượt band là chị phải xin lại sếp khu vực, mất thêm cả tuần.",
    ],
    quality: "good",
    reveals: "band",
    why: "Biết band lương sớm, offer không phải chờ duyệt.",
    comp: { rigor: 2, workforce: 1 },
  },
  {
    id: "context",
    short: "3 tháng đầu?",
    icon: "🤝",
    ask: "Trong 3 tháng đầu, người này làm việc với ai nhiều nhất và thách thức lớn nhất là gì ạ?",
    reply: [
      "Ngày nào cũng email với nhà cung cấp Hàn Quốc và bên forwarder, toàn bằng tiếng Anh.",
      "Thách thức là mùa cao điểm quý 1, hàng về dồn dập, phải cẩn thận chứng từ.",
    ],
    quality: "ok",
    reveals: "context",
    why: "Hữu ích, nhưng không lộ yêu cầu ẩn nào.",
    comp: { hmPartner: 1, comms: 2 },
  },
  {
    id: "vague",
    short: "Tuyển ai?",
    icon: "💭",
    ask: "Chị muốn tuyển một bạn như thế nào ạ?",
    reply: ["Thì một bạn giỏi, chăm chỉ, nhanh nhẹn, có trách nhiệm là được em ạ."],
    quality: "bad",
    why: "Hỏi chung chung thì nhận câu trả lời chung chung.",
    comp: {},
  },
  {
    id: "where",
    short: "Đăng đâu?",
    icon: "📣",
    ask: "Chị thấy em nên đăng tin ở kênh nào ạ?",
    reply: ["Cái này em là TA mà, em tư vấn cho chị chứ."],
    quality: "bad",
    why: "Chọn kênh là việc của TA, hỏi vậy làm Hiring Manager kém tin bạn.",
    comp: { hmPartner: -1 },
  },
]

export const INTAKE_PICK = 3

/** Shown when the player missed a key question — the information arrives late. */
export const INTAKE_LATE: Record<"start" | "jdChange", string> = {
  start: "13:30 chị Chi Lan mới báo: phải nhận việc trong 30 ngày. Bạn lọc lại hồ sơ, lead time thêm 2 ngày.",
  jdChange: "13:30 chị Chi Lan mới báo: Excel là bắt buộc. Lead time thêm 2 ngày.",
}

export const INTAKE_CLOSING = "Ok em, chị đi họp đây. Có gì nhắn chị nhé."
