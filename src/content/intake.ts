import { localized } from "@/i18n/localized"
import * as EN from "./en/intake"
import type { CompPoints, KpiEffect } from "./types"

// 09:00 Intake chat. The player picks 3 of these 6 questions.
// `reveals` marks questions that uncover hidden information.

export interface IntakeQuestion {
  id: string
  ask: string
  /** short name (at most 5 words), used where space is tight; v1.8.2 cards and the chat bubble show the full `ask` */
  short: string
  /** v1.8 emoji on the question card */
  icon: string
  reply: string[] // Hiring Manager's chat bubbles
  quality: "good" | "ok" | "bad"
  reveals?: "start" | "jdChange" | "band" | "context"
  why: string
  /** v1.8.2 the reason next to the score change, at most 9 words */
  note?: string
  comp: CompPoints
  kpi?: KpiEffect
}

export const INTAKE_OPENING_VI = [
  "Chào em, chị Chi Lan đây. Chị cần gấp 1 bạn Import-Export Executive.",
  "JD cũ chị gửi trong file rồi. Chị có 30 phút trước giờ họp, em hỏi đi.",
]

export const INTAKE_QUESTIONS_VI: IntakeQuestion[] = [
  {
    id: "start",
    note: "hỏi hạn nhận việc, lộ yêu cầu 30 ngày",
    short: "Khi nào cần?",
    icon: "⏰",
    ask: "Chị cần người mới đi làm muộn nhất là ngày nào, và vì sao ạ?",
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
    note: "hỏi JD cũ, biết Excel thành bắt buộc",
    short: "JD đổi?",
    icon: "📝",
    ask: "JD hiện tại có điểm nào khác so với công việc thực tế không ạ?",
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
    note: "hỏi ngân sách lương ngay từ đầu",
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
    note: "hỏi bối cảnh công việc 3 tháng đầu",
    short: "3 tháng đầu?",
    icon: "🤝",
    ask: "Trong 3 tháng đầu, bạn mới làm việc với ai nhiều nhất và khó nhất là gì ạ?",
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
    ask: "Chị muốn tuyển một bạn tính cách thế nào, cần có tố chất gì ạ?",
    reply: ["Thì một bạn giỏi, chăm chỉ, nhanh nhẹn, có trách nhiệm là được em ạ."],
    quality: "bad",
    why: "Hỏi chung chung thì nhận câu trả lời chung chung.",
    comp: {},
  },
  {
    id: "where",
    note: "hỏi Hiring Manager chọn kênh, việc của TA",
    short: "Đăng đâu?",
    icon: "📣",
    ask: "Theo chị, em nên đăng tin tuyển dụng ở kênh nào thì hiệu quả nhất ạ?",
    reply: ["Cái này em là TA mà, em tư vấn cho chị chứ."],
    quality: "bad",
    why: "Chọn kênh là việc của TA, hỏi vậy làm Hiring Manager kém tin bạn.",
    comp: { hmPartner: -1 },
  },
]

export const INTAKE_PICK = 3

/** Shown when the player missed a key question — the information arrives late. */
export const INTAKE_LATE_VI: Record<"start" | "jdChange", string> = {
  start: "13:30 chị Chi Lan mới báo: phải nhận việc trong 30 ngày. Bạn lọc lại hồ sơ, lead time thêm 2 ngày.",
  jdChange: "13:30 chị Chi Lan mới báo: Excel là bắt buộc. Lead time thêm 2 ngày.",
}

/** Single lines of the chat (a string cannot be localised on its own, so they sit in an object). */
export const INTAKE_TEXT_VI = {
  closing: "Ok em, chị đi họp đây. Có gì nhắn chị nhé.",
}

export const INTAKE_OPENING = localized(INTAKE_OPENING_VI, EN.INTAKE_OPENING)
export const INTAKE_QUESTIONS = localized(INTAKE_QUESTIONS_VI, EN.INTAKE_QUESTIONS)
export const INTAKE_LATE = localized(INTAKE_LATE_VI, EN.INTAKE_LATE)
export const INTAKE_TEXT = localized(INTAKE_TEXT_VI, EN.INTAKE_TEXT)
