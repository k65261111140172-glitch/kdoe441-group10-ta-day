import type { StepBrief } from "./types"

// Order of the game and the in-game clock (minutes since 00:00).
// `progress` = number shown in the top-bar step tracker (1–7).

export type StageKey =
  | "welcome"
  | "pretest"
  | "intake"
  | "sourcing"
  | "screening"
  | "phone"
  | "crisis"
  | "offer"
  | "dashboard"
  | "reflection"
  | "posttest"
  | "done"

export const STAGE_ORDER: StageKey[] = [
  "welcome",
  "pretest",
  "intake",
  "sourcing",
  "screening",
  "phone",
  "crisis",
  "offer",
  "dashboard",
  "reflection",
  "posttest",
  "done",
]

export interface StepMeta {
  clock: number
  progress?: number
  title: string
  tool: string
  brief?: StepBrief
}

const t = (h: number, m = 0) => h * 60 + m

export const STEPS: Record<StageKey, StepMeta> = {
  welcome: { clock: t(8, 30), title: "Chào mừng", tool: "" },
  pretest: { clock: t(8, 45), title: "Khởi động: 5 câu hỏi nhanh", tool: "Bài kiểm tra trước (pre-test)" },
  intake: {
    clock: t(9, 0),
    progress: 1,
    title: "Intake với Hiring Manager",
    tool: "Chat nội bộ",
    brief: {
      context:
        "Ngày đầu tiên bạn tự phụ trách một vị trí. Chị Chi Lan (Supply Chain Manager) cần tuyển gấp 1 Import-Export Executive. Bạn có 30 phút intake trước khi chị vào họp.",
      task: "Chọn 3 trong 6 câu hỏi để hỏi Hiring Manager. Mục tiêu: hiểu đúng nhu cầu thật trước khi đi tìm ứng viên.",
      input: ["JD cũ của vị trí (bên dưới)", "6 câu hỏi gợi ý", "Thời gian: chỉ đủ hỏi 3 câu"],
      output: "Bản tóm tắt nhu cầu tuyển dụng (intake note) với các yêu cầu đã được xác nhận.",
    },
  },
  sourcing: {
    clock: t(10, 0),
    progress: 2,
    title: "Sourcing: tìm nguồn ứng viên",
    tool: "Sourcing planner",
    brief: {
      context:
        "Bạn đã có intake note. Giờ cần đưa ứng viên vào pipeline. Nguồn lực có hạn: 10 điểm (thời gian + ngân sách đăng tin) cho hôm nay.",
      task: "Phân bổ 10 điểm cho 5 kênh và chọn (hoặc tự viết) một chuỗi tìm kiếm Boolean.",
      input: ["5 kênh tuyển dụng và đặc điểm của từng kênh", "Intake note", "10 điểm nguồn lực (giả định)"],
      output: "Kế hoạch sourcing: số ứng viên dự kiến và tỷ lệ phù hợp của từng kênh.",
    },
  },
  screening: {
    clock: t(11, 0),
    progress: 3,
    title: "Sàng lọc CV trên ATS",
    tool: "ATS",
    brief: {
      context:
        "ATS đã đẩy lên 6 CV có điểm cao nhất sáng nay. Hiring Manager chỉ muốn gặp những người thực sự đạt yêu cầu.",
      task: "Đọc từng CV, chọn Shortlist hoặc Loại. Nếu loại, chọn lý do. So với must-have của JD, không chỉ dựa vào điểm ATS.",
      input: ["6 CV (tạo ngẫu nhiên theo mã tester)", "Must-have và nice-to-have đã cập nhật", "Điểm match của ATS giả lập"],
      output: "Shortlist gửi Hiring Manager, kèm lý do loại từng hồ sơ.",
    },
  },
  phone: {
    clock: t(14, 0),
    progress: 4,
    title: "Phone screen",
    tool: "Cuộc gọi",
    brief: {
      context:
        "Bạn gọi 15 phút cho một ứng viên trong shortlist. CV ghi một con số rất ấn tượng — bạn cần kiểm tra trước khi giới thiệu cho Hiring Manager.",
      task: "Chọn 3 trong 5 câu hỏi follow-up để kiểm tra thông tin trên CV, rồi quyết định bước tiếp theo.",
      input: ["CV của ứng viên", "Câu nói cần kiểm chứng (claim)", "5 câu hỏi gợi ý"],
      output: "Ghi chú phone screen và quyết định: mời phỏng vấn hay dừng.",
    },
  },
  crisis: {
    clock: t(15, 45),
    progress: 5,
    title: "Sự cố bất ngờ",
    tool: "Thông báo",
    brief: {
      context:
        "Buổi chiều luôn có chuyện bất ngờ. Một ứng viên hủy lịch 15 phút trước giờ phỏng vấn, và Hiring Manager đang sốt ruột.",
      task: "Chọn 2 hành động xử lý việc hủy lịch, sau đó trả lời yêu cầu “tuyển nhanh lên” của Hiring Manager.",
      input: ["Tin nhắn hủy lịch của ứng viên", "Tin nhắn của Hiring Manager", "Pipeline hiện tại của bạn"],
      output: "Phản hồi cho ứng viên và Hiring Manager.",
    },
  },
  offer: {
    clock: t(17, 0),
    progress: 6,
    title: "Offer & thư từ chối",
    tool: "Email",
    brief: {
      context:
        "Ứng viên bạn giới thiệu đã qua vòng phỏng vấn với Hiring Manager, nhưng đang có một offer khác. Một ứng viên khác cần được thông báo kết quả.",
      task: "Soạn offer trong band lương đã duyệt, chọn thời gian thử việc; sau đó chọn thư từ chối và cách xử lý dữ liệu ứng viên.",
      input: ["Email của ứng viên", "Band lương (giả định)", "Quy định về thử việc và dữ liệu cá nhân"],
      output: "Email offer, email từ chối và quyết định lưu/xóa dữ liệu.",
    },
  },
  dashboard: {
    clock: t(17, 45),
    progress: 7,
    title: "Báo cáo cuối ngày",
    tool: "Dashboard",
    brief: {
      context: "Cuối ngày, TA Lead muốn một báo cáo ngắn. Sau đó bạn xem kết quả cả ngày của mình.",
      task: "Chọn 2 chỉ số quan trọng nhất để báo cáo, rồi đọc dashboard KPI và bảng năng lực.",
      input: ["Số liệu cả ngày của bạn (giả định)", "Các chỉ số có thể báo cáo"],
      output: "Dashboard KPI, bảng năng lực mạnh/yếu, Myth vs Reality.",
    },
  },
  reflection: { clock: t(18, 0), title: "Suy ngẫm & 30 ngày tới", tool: "" },
  posttest: { clock: t(18, 10), title: "Kiểm tra sau & góp ý", tool: "Bài kiểm tra sau (post-test)" },
  done: { clock: t(18, 15), title: "Hoàn thành", tool: "" },
}

/** Labels of the 6 course components — shown on every step. */
export const COURSE_LABELS = {
  context: "Bối cảnh · Context",
  task: "Nhiệm vụ · Learner's task",
  input: "Dữ liệu đầu vào · Input data",
  output: "Kết quả · Output",
  feedback: "Tiêu chí phản hồi · Feedback criteria",
  reflection: "Câu hỏi suy ngẫm · Reflection questions",
}
