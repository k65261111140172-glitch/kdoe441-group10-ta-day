import type { Option } from "./types"
import type { MustKey } from "./company"

// 14:00 Phone screen. Pick 3 of 5 follow-up questions.

export interface PhoneQuestion extends Option {
  answer: string
}

export const PHONE_INTRO = [
  "Alo, em chào chị ạ. Em nghe đây ạ!",
]

export const PHONE_QUESTIONS: PhoneQuestion[] = [
  {
    id: "star",
    label: "Bạn kể chi tiết một lô hàng bạn đã xử lý: có những chứng từ gì, bạn làm bước nào?",
    answer:
      "Dạ, em chuẩn bị invoice, packing list và theo dõi booking với hãng tàu. Thật ra em tự làm khoảng 10 lô mỗi tháng, còn 50 lô là của cả team ạ.",
    why: "Câu hỏi hành vi (STAR) buộc ứng viên kể chi tiết — cách tốt nhất để phát hiện con số bị phóng đại.",
    quality: "good",
    comp: { screening: 3 },
  },
  {
    id: "scope",
    label: "Lúc đó team có mấy người, ai là người chịu trách nhiệm chính về chứng từ?",
    answer: "Team em có 4 người, anh trưởng nhóm duyệt và chịu trách nhiệm chính. Em hỗ trợ phần soạn chứng từ ạ.",
    why: "Hỏi về phạm vi vai trò giúp tách “tôi làm” khỏi “team làm”.",
    quality: "good",
    comp: { screening: 2, comms: 1 },
  },
  {
    id: "excel",
    label: "Bạn đã dùng Pivot Table vào việc gì cụ thể?",
    answer: "Em làm báo cáo tổng hợp số lô theo cảng và theo tuần, dùng VLOOKUP để ghép mã hàng ạ.",
    why: "Kiểm tra must-have (Excel) bằng một ví dụ cụ thể thay vì tin vào dòng “thành thạo Excel”.",
    quality: "good",
    comp: { screening: 1, tech: 1 },
  },
  {
    id: "leading",
    label: "50 lô một tháng là rất ấn tượng, chắc bạn giỏi lắm đúng không?",
    answer: "Dạ… vâng ạ, em cũng cố gắng nhiều ạ.",
    why: "Câu hỏi dẫn dắt (gợi ý sẵn câu trả lời) không cho bạn thông tin mới.",
    quality: "bad",
    comp: {},
  },
  {
    id: "personal",
    label: "Bạn đã lập gia đình chưa, có dự định sinh con sớm không?",
    answer: "Dạ… câu này em không tiện chia sẻ ạ. Nó có liên quan đến công việc không chị?",
    why: "Hỏi về hôn nhân, con cái không liên quan công việc, dễ bị coi là phân biệt đối xử.",
    quality: "bad",
    comp: { law: -2, branding: -1 },
    kpi: { cx: -0.6 },
  },
]

export const PHONE_PICK = 3

/** What a wrongly-shortlisted candidate reveals in the call. */
export const MUST_REVEAL: Record<MustKey, string> = {
  english: "À chị ơi, em chưa thi IELTS ạ, em tự tin giao tiếp thôi.",
  excel: "Excel thì em mới dùng cơ bản thôi ạ, chưa làm Pivot bao giờ.",
  start: "Em đang có hợp đồng không xác định thời hạn nên phải báo trước 45 ngày ạ.",
  degree: "Em học ngành khác ạ.",
}

export const PHONE_DECISIONS: Option[] = [
  {
    id: "invite-notes",
    label: "Mời phỏng vấn với Hiring Manager, ghi chú rõ: con số 50 lô là của cả team, ứng viên tự làm ~10 lô/tháng",
    why: "Tốt nhất: ứng viên trung thực và vẫn đạt must-have; ghi chú chính xác giúp Hiring Manager phỏng vấn đúng trọng tâm.",
    quality: "good",
    comp: { screening: 2, hmPartner: 2, comms: 1 },
  },
  {
    id: "invite-silent",
    label: "Mời phỏng vấn, không cần ghi chú gì thêm",
    why: "Chưa đủ: Hiring Manager sẽ tin con số 50 lô và có thể thất vọng trong buổi phỏng vấn.",
    quality: "ok",
    comp: { screening: 1 },
  },
  {
    id: "reject",
    label: "Loại ngay vì đã phóng đại trong CV",
    why: "Quá khắt khe: nhiều sinh viên ghi thành tích của team; ứng viên đã thành thật và vẫn đạt must-have.",
    quality: "bad",
    comp: { branding: -1 },
  },
]

/** Used when the called candidate actually fails a must-have. */
export const PHONE_DECISIONS_FAIL: Option[] = [
  {
    id: "stop-polite",
    label: "Cảm ơn ứng viên, dừng quy trình vì chưa đạt must-have và hẹn gửi kết quả qua email",
    why: "Đúng: phone screen đã phát hiện ứng viên thiếu must-have. Dừng lịch sự, minh bạch giữ trải nghiệm ứng viên tốt.",
    quality: "good",
    comp: { screening: 2, branding: 1 },
  },
  {
    id: "invite-anyway",
    label: "Vẫn mời phỏng vấn, để Hiring Manager tự quyết",
    why: "Không nên: Hiring Manager đã nói rõ must-have. Chuyển hồ sơ không đạt làm mất thời gian và niềm tin.",
    quality: "bad",
    comp: { hmPartner: -1 },
  },
]
