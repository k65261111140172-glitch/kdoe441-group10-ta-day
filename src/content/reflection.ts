// Reflection questions, "next 30 days" action 1 (always the same), and
// post-test feedback questions.
import { localized } from "@/i18n/localized"
import * as EN from "./en/reflection"

export const REFLECTION_QUESTIONS_VI = [
  "Điều gì trong công việc TA hôm nay khác nhất so với những gì bạn nghĩ trước khi chơi?",
  "Bước nào bạn thấy khó nhất, và vì sao?",
  "Năng lực nào bạn muốn chuẩn bị đầu tiên, và bạn sẽ bắt đầu bằng việc gì?",
]

export const REFLECTION_QUESTIONS = localized(REFLECTION_QUESTIONS_VI, EN.REFLECTION_QUESTIONS)

export const REACH_OUT_VI = {
  title: "Nhắn cho một người đang làm TA để xin 15 phút trò chuyện",
  template: `Em chào anh/chị [Tên],

Em là [Tên của bạn], sinh viên năm nhất [Trường]. Em đang tìm hiểu về công việc Talent Acquisition tại doanh nghiệp FDI và rất ấn tượng với [một chi tiết cụ thể trên hồ sơ/bài viết của anh/chị].

Anh/chị có thể dành 15 phút trò chuyện online với em trong 2 tuần tới không ạ? Em đã chuẩn bị sẵn 3 câu hỏi ngắn và sẽ giữ đúng thời gian.

Em cảm ơn anh/chị nhiều ạ.`,
  checklist: [
    "Chọn 1 người đang làm TA (LinkedIn, cựu sinh viên, người quen của gia đình)",
    "Cá nhân hóa tin nhắn bằng 1 chi tiết cụ thể về người đó",
    "Chuẩn bị 3 câu hỏi: việc gì tốn thời gian nhất? KPI được đo thế nào? Sinh viên năm nhất nên chuẩn bị năng lực gì?",
    "Giữ đúng 15 phút và gửi lời cảm ơn trong vòng 24 giờ",
    "Ghi lại 3 điều học được và so sánh với kết quả trò chơi hôm nay",
  ],
}
export const REACH_OUT = localized(REACH_OUT_VI, EN.REACH_OUT)

/** The 2 ratings and the comment at the end of "Kiểm tra cuối" (sent to the Google Sheet). */
export const FEEDBACK_QUESTIONS_VI = {
  usefulness: "Trải nghiệm này hữu ích với bạn ở mức nào?",
  intention: "Bạn muốn tìm hiểu thêm về nghề TA ở mức nào?",
  comment: "Góp ý ngắn (không bắt buộc, đừng ghi tên)",
}
export const FEEDBACK_QUESTIONS = localized(FEEDBACK_QUESTIONS_VI, EN.FEEDBACK_QUESTIONS)
