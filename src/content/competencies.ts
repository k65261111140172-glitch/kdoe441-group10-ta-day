import { derived, localized } from "@/i18n/localized"
import * as EN from "./en/competencies"
import type { CompKey } from "./types"

// The 11 competencies of the HR-1 TA Executive framework.
// `actions` feed "Your next 30 days" when this competency is the weakest.
// Keep actions concrete, small and free — never promise career results.

export interface Competency {
  key: CompKey
  name: string // English name (kept as in the framework)
  vi: string // short Vietnamese explanation
  actions: [string, string]
}

export const COMPETENCIES_VI: Competency[] = [
  {
    key: "sourcing",
    name: "Multi-Channel Talent Sourcing",
    vi: "Tìm nguồn ứng viên đa kênh",
    actions: [
      "Chọn 1 tin tuyển dụng FDI thật, liệt kê 5 kênh có thể đăng/tìm và đoán kênh nào ra ứng viên phù hợp nhất, rồi hỏi một TA xem bạn đoán đúng không.",
      "Tập viết 3 chuỗi Boolean (AND, OR, NOT, ngoặc kép) cho 3 vị trí khác nhau và thử tìm trên LinkedIn để xem số kết quả thay đổi thế nào.",
    ],
  },
  {
    key: "screening",
    name: "Candidate Screening, Assessment & Selection",
    vi: "Sàng lọc, đánh giá và lựa chọn ứng viên",
    actions: [
      "Lấy 3 JD thật, tách rõ must-have và nice-to-have cho mỗi JD trong một bảng 2 cột.",
      "Viết 5 câu hỏi phỏng vấn hành vi theo STAR (Tình huống, Nhiệm vụ, Hành động, Kết quả) và tập hỏi với một người bạn.",
    ],
  },
  {
    key: "coordination",
    name: "Recruitment Coordination",
    vi: "Điều phối quy trình tuyển dụng",
    actions: [
      "Lập lịch phỏng vấn giả định cho 3 ứng viên và 2 người phỏng vấn trên Google Calendar, kèm phương án dự phòng khi có người hủy.",
      "Soạn sẵn 2 mẫu tin nhắn: nhắc lịch phỏng vấn và đề xuất đổi lịch, giọng văn lịch sự, ngắn gọn.",
    ],
  },
  {
    key: "workforce",
    name: "Workforce Planning & Headcount Fulfillment",
    vi: "Hoạch định nhân lực và hoàn thành headcount",
    actions: [
      "Tìm hiểu khái niệm headcount plan, fulfillment rate, time-to-fill và tự tính thử fulfillment rate với số liệu giả định.",
      "Đọc về thời gian báo trước khi nghỉ việc trong Bộ luật Lao động 2019 và giải thích vì sao nó ảnh hưởng đến ngày nhận việc của ứng viên.",
    ],
  },
  {
    key: "analytics",
    name: "Recruitment Analytics & Reporting",
    vi: "Phân tích và báo cáo tuyển dụng",
    actions: [
      "Tạo một bảng Google Sheets mô phỏng phễu tuyển dụng (ứng tuyển → sàng lọc → phỏng vấn → offer → nhận việc) và tính tỷ lệ chuyển đổi giữa các vòng.",
      "Học Pivot Table cơ bản và tự làm một báo cáo 1 trang từ bảng phễu đó.",
    ],
  },
  {
    key: "tech",
    name: "Recruitment Technology",
    vi: "Công nghệ tuyển dụng (ATS, công cụ tìm kiếm)",
    actions: [
      "Xem một video demo ATS miễn phí và ghi lại 3 việc ATS làm tốt, 3 việc vẫn cần con người kiểm tra.",
      "Thử dùng bộ lọc tìm kiếm nâng cao của LinkedIn/TopCV với chuỗi Boolean bạn tự viết.",
    ],
  },
  {
    key: "hmPartner",
    name: "Hiring Manager Partnership",
    vi: "Hợp tác với Hiring Manager",
    actions: [
      "Luyện intake: với một JD thật, viết 6 câu hỏi cho Hiring Manager rồi chọn 3 câu quan trọng nhất và giải thích vì sao.",
      "Tập đóng vai: một bạn làm Hiring Manager “muốn tuyển gấp”, bạn trả lời bằng số liệu và đề xuất giải pháp.",
    ],
  },
  {
    key: "branding",
    name: "Employer Branding & Candidate Experience",
    vi: "Thương hiệu nhà tuyển dụng và trải nghiệm ứng viên",
    actions: [
      "Ứng tuyển thử (hoặc đọc review) quy trình của 2 công ty và ghi lại điểm làm bạn thấy được tôn trọng / không được tôn trọng.",
      "Viết lại một email từ chối ứng viên sao cho tôn trọng, cụ thể và ngắn gọn.",
    ],
  },
  {
    key: "law",
    name: "Labour Law & Data Protection",
    vi: "Luật lao động và bảo vệ dữ liệu cá nhân",
    actions: [
      "Đọc Điều 25 Bộ luật Lao động 2019 (thời gian thử việc) và tóm tắt trong 5 dòng.",
      "Đọc Điều 25 Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và liệt kê những việc TA phải làm với hồ sơ ứng viên không trúng tuyển.",
    ],
  },
  {
    key: "comms",
    name: "Cross-Cultural & Multi-Level Communication",
    vi: "Giao tiếp đa văn hóa và đa cấp bậc",
    actions: [
      "Viết một email tiếng Anh ngắn gửi “Hiring Manager” cập nhật tiến độ tuyển dụng, nhờ người giỏi tiếng Anh góp ý.",
      "Luyện trình bày một vấn đề trong 60 giây cho 2 đối tượng: quản lý cấp cao và ứng viên.",
    ],
  },
  {
    key: "rigor",
    name: "Operational Rigor, Time Management & Resilience",
    vi: "Kỷ luật vận hành, quản lý thời gian và sức bền",
    actions: [
      "Dùng một bảng checklist hằng ngày trong 1 tuần: 3 việc ưu tiên nhất, việc nào gấp, việc nào quan trọng.",
      "Ghi lại một tình huống bị “dồn việc” gần đây và viết bạn sẽ xử lý khác đi thế nào.",
    ],
  },
]

export const COMPETENCIES = localized(COMPETENCIES_VI, EN.COMPETENCIES)

export const COMP_BY_KEY = derived(COMPETENCIES_VI, EN.COMPETENCIES, (list) => Object.fromEntries(list.map((c) => [c.key, c])) as Record<CompKey, Competency>)
