// PRE-TEST and POST-TEST — the SAME 5 questions are asked before and after.
// Max score = 5: each question is 1 or 0; Q4 counts only when exactly the two true statements (a, c) are chosen.
import { localized } from "@/i18n/localized"
import * as EN from "./en/tests"

export interface TestQuestion {
  id: string
  q: string
  type: "single" | "multi"
  /** optional case table shown above the options */
  case?: { intro: string; rows: { who: string; facts: string }[] }
  options: { id: string; label: string; correct: boolean }[]
  explain: string
}

export const TEST_QUESTIONS_VI: TestQuestion[] = [
  {
    id: "q1",
    q: "Với một TA mới, công việc nào tốn nhiều thời gian và công sức nhất?",
    type: "single",
    options: [
      { id: "a", label: "Đăng tin tuyển dụng lên mạng xã hội", correct: false },
      { id: "b", label: "Sàng lọc CV và tìm nguồn ứng viên (sourcing)", correct: true },
      { id: "c", label: "Ký hợp đồng lao động với ứng viên", correct: false },
      { id: "d", label: "Tổ chức hoạt động team building", correct: false },
    ],
    explain: "Theo P04 (Junior TA), sàng lọc CV là việc tốn thời gian và công sức nhất.",
  },
  {
    id: "q2",
    q: "Doanh nghiệp thường dùng chỉ số nào để đánh giá hiệu quả công việc của TA?",
    type: "single",
    options: [
      { id: "a", label: "Số lượt thích và chia sẻ bài đăng tuyển dụng", correct: false },
      { id: "b", label: "Fulfillment rate so với kế hoạch headcount / time-to-fill", correct: true },
      { id: "c", label: "Tổng số CV nhận được mỗi tháng", correct: false },
      { id: "d", label: "Số giờ TA làm việc mỗi tuần", correct: false },
    ],
    explain: "P02 và P04: KPI chính là headcount tuyển được so với kế hoạch (fulfillment rate).",
  },
  {
    id: "q3",
    q: "Ứng viên nào đáp ứng TẤT CẢ các yêu cầu bắt buộc (must-have)?",
    type: "single",
    case: {
      intro:
        "Vị trí giả định: Purchasing Executive. Must-have: tốt nghiệp đại học, IELTS ≥ 6.0, dùng được Excel, nhận việc trong 30 ngày. Nice-to-have: IELTS ≥ 7.0.",
      rows: [
        { who: "A", facts: "Ứng viên A: đã tốt nghiệp, IELTS 7.5, dùng được Excel, đang có hợp đồng không xác định thời hạn nên phải báo trước 45 ngày." },
        { who: "B", facts: "Ứng viên B: đã tốt nghiệp, IELTS 7.0, chưa dùng Excel, nhận việc ngay." },
        { who: "C", facts: "Ứng viên C: đã tốt nghiệp, IELTS 6.5, dùng được Excel, nhận việc sau 2 tuần." },
        { who: "D", facts: "Ứng viên D: còn 2 năm nữa mới tốt nghiệp, IELTS 7.0, dùng được Excel, nhận việc ngay." },
      ],
    },
    options: [
      { id: "a", label: "Ứng viên A", correct: false },
      { id: "b", label: "Ứng viên B", correct: false },
      { id: "c", label: "Ứng viên C", correct: true },
      { id: "d", label: "Ứng viên D", correct: false },
    ],
    explain: "Chỉ C đạt mọi must-have; C thiếu nice-to-have (IELTS 7.0) nhưng nice-to-have không bắt buộc.",
  },
  {
    id: "q4",
    q: "Những nhận định nào ĐÚNG về TA tại doanh nghiệp FDI? (chọn tất cả đáp án đúng)",
    type: "multi",
    options: [
      { id: "a", label: "TA làm việc với trưởng các phòng ban để hiểu nhu cầu tuyển dụng", correct: true },
      { id: "b", label: "TA chỉ đăng tin tuyển dụng và lọc CV", correct: false },
      { id: "c", label: "TA phải xóa dữ liệu của ứng viên không trúng tuyển, trừ khi họ đồng ý khác", correct: true },
      { id: "d", label: "Vị trí TA ở công ty FDI không cần tiếng Anh", correct: false },
      { id: "e", label: "AI làm cho nhà tuyển dụng không còn cần thiết", correct: false },
    ],
    explain: "Đúng: (a) và (c). TA là “người kết nối” (P02); Luật 91/2025/QH15 Điều 25 về xóa dữ liệu ứng viên.",
  },
  {
    id: "q5",
    q: "Ví dụ nào cho thấy AI HỖ TRỢ chứ không THAY THẾ TA?",
    type: "single",
    options: [
      { id: "a", label: "AI tự động gửi offer cho ứng viên có điểm cao nhất", correct: false },
      { id: "b", label: "ATS chấm điểm mức độ phù hợp, nhưng TA vẫn đọc lại từng CV", correct: true },
      { id: "c", label: "Chatbot phỏng vấn thay Hiring Manager và tự quyết định tuyển", correct: false },
      { id: "d", label: "TA không dùng bất kỳ công cụ công nghệ nào", correct: false },
    ],
    explain: "P04: điểm ATS chỉ để tham khảo, TA vẫn phải đọc và đánh giá.",
  },
]

export const TEST_QUESTIONS = localized(TEST_QUESTIONS_VI, EN.TEST_QUESTIONS)

export type TestAnswers = Record<string, string[]>

/**
 * 1 when the question is right, else 0. Single choice: the one true option. Q4 (multi): exactly the
 * true statements (a and c), no partial credit. Same rule as `correctVector` in src/lib/results.ts.
 */
export function isCorrect(q: Pick<TestQuestion, "id" | "options">, ans: TestAnswers | undefined): boolean {
  const picked = ans?.[q.id] ?? []
  const truth = q.options.filter((o) => o.correct).map((o) => o.id)
  return picked.length === truth.length && truth.every((id) => picked.includes(id))
}

/** Whole number from 0 to 5: the number of right questions. */
export function scoreTest(ans: TestAnswers | undefined): number {
  if (!ans) return 0
  return TEST_QUESTIONS_VI.filter((q) => isCorrect(q, ans)).length
}
