import type { Option } from "./types"

// 17:00 Offer + rejection. Salary numbers are HYPOTHETICAL.

export const CANDIDATE_ASK = 16.5 // millions VND gross
export const COMPETING_OFFER = 15.5

export const CANDIDATE_EMAIL = (name: string) => [
  `Chào chị, em là ${name}. Em cảm ơn chị và anh chị phòng Supply Chain đã dành thời gian phỏng vấn em hôm nay ạ.`,
  `Em rất thích công việc ở Lumora. Hiện em cũng đang có một offer khác mức ${COMPETING_OFFER} triệu gross, và mong muốn của em là ${CANDIDATE_ASK} triệu.`,
  "Ngoài lương, điều em quan tâm nhất là được học nghiệp vụ bài bản và có lộ trình phát triển rõ ràng ạ.",
]

export interface Lever {
  id: string
  label: string
  /** how much the candidate values it (0–1 scale, hypothetical) */
  value: number
  quality: "good" | "ok" | "bad"
  why: string
}

export const LEVER_PICK = 2

/** Sentence each lever adds to the offer email. */
export const LEVER_SENTENCE: Record<string, string> = {
  training: "Trong 3 tháng đầu, bạn tham gia chương trình đào tạo nghiệp vụ hải quan.",
  path: "Sau 6 tháng, công ty review lương và vị trí theo tiêu chí rõ ràng.",
  hybrid: "Bạn có thể làm hybrid 1 ngày mỗi tuần.",
  pressure: "Nếu xác nhận trong 2 giờ tới, bạn nhận thêm một khoản thưởng.",
}

export const LEVERS: Lever[] = [
  {
    id: "training",
    label: "Chương trình đào tạo nghiệp vụ hải quan trong 3 tháng đầu",
    value: 0.35,
    quality: "good",
    why: "Đúng điều ứng viên nói là quan tâm nhất: học nghiệp vụ.",
  },
  {
    id: "path",
    label: "Lộ trình phát triển: review lương và vị trí sau 6 tháng, có tiêu chí rõ ràng",
    value: 0.35,
    quality: "good",
    why: "Đúng mong muốn có lộ trình rõ ràng, bù được khoảng chênh lương.",
  },
  {
    id: "hybrid",
    label: "Làm hybrid 1 ngày/tuần",
    value: 0.15,
    quality: "ok",
    why: "Có giá trị, nhưng không phải điều ứng viên ưu tiên.",
  },
  {
    id: "pressure",
    label: "Thưởng thêm nếu ứng viên nhận offer trong vòng 2 giờ",
    value: -0.4,
    quality: "bad",
    why: "Gây áp lực, ứng viên dễ từ chối hoặc nghỉ sớm.",
  },
]

export const PROBATION_OPTIONS = [
  { days: 30, label: "30 ngày", legal: true },
  { days: 60, label: "60 ngày", legal: true },
  { days: 90, label: "90 ngày", legal: false },
]

/** threshold for the candidate to accept (salary part + levers) */
export const ACCEPT_THRESHOLD = 1.2

/** Rejection letters: `body` and `sign` only. The sentence about the candidate's data is never in a template: it comes from DATA_SENTENCE (the player's data choice), see rejectionLetter(). */
export const REJECTION_TEMPLATES: (Option & { body: string; sign: string })[] = [
  {
    id: "respectful",
    label: "Cảm ơn, nêu kết quả rõ ràng, một góp ý cụ thể",
    body:
      "Chào bạn, cảm ơn bạn đã dành thời gian cho Lumora. Sau khi cân nhắc, chúng tôi đã chọn một ứng viên phù hợp hơn với các yêu cầu bắt buộc của vị trí lần này. Chúng tôi đánh giá cao sự chuẩn bị và thái độ của bạn.",
    sign: "Chúc bạn thành công.",
    why: "Tôn trọng và minh bạch: ứng viên biết kết quả, lý do và được cảm ơn.",
    quality: "good",
    comp: { branding: 3, comms: 2, law: 1 },
    kpi: { cx: 0.3 },
  },
  {
    id: "generic",
    label: "Mẫu chung: “Rất tiếc, hồ sơ của bạn chưa phù hợp.”",
    body: "Chào bạn, rất tiếc hồ sơ của bạn chưa phù hợp với vị trí lần này.",
    sign: "Trân trọng.",
    why: "Lịch sự nhưng lạnh: không cảm ơn, không nói lý do.",
    quality: "ok",
    comp: { branding: 1 },
  },
  {
    id: "ghost",
    label: "Không gửi gì, ứng viên tự hiểu",
    body: "",
    sign: "",
    why: "Ghosting làm hại thương hiệu nhà tuyển dụng.",
    quality: "bad",
    comp: { branding: -2, comms: -1 },
    kpi: { cx: -0.8 },
  },
]

export const DATA_OPTIONS: Option[] = [
  {
    id: "consent",
    label: "Hỏi ý kiến ứng viên: đồng ý thì giữ trong talent pool, không đồng ý thì xóa dữ liệu",
    why: "Đúng luật và vẫn giữ được ứng viên tốt cho sau này.",
    quality: "good",
    comp: { law: 3 },
  },
  {
    id: "delete",
    label: "Xóa toàn bộ dữ liệu ngay khi kết thúc tuyển dụng",
    why: "Đúng luật, nhưng bỏ lỡ cơ hội xin đồng ý để giữ một ứng viên tốt.",
    quality: "ok",
    comp: { law: 2 },
  },
  {
    id: "keep",
    label: "Lưu hồ sơ vô thời hạn trên drive chung để dùng sau",
    why: "Sai: phải xóa dữ liệu trừ khi ứng viên đồng ý.",
    quality: "bad",
    comp: { law: -1 },
  },
  {
    id: "share",
    label: "Chia sẻ hồ sơ cho công ty đối tác đang cần người",
    why: "Vi phạm: chia sẻ dữ liệu khi chưa được đồng ý.",
    quality: "bad",
    comp: { law: -2, branding: -1 },
  },
]

/**
 * What the rejection letter says about the candidate's data, one sentence per DATA_OPTIONS id.
 * The only place this sentence is written: the preview, the sent copy and the tests all read it from here.
 * Bad choices are written truthfully too, so the player sees the consequence in their own letter.
 */
export const DATA_SENTENCE: Record<string, string> = {
  consent:
    "Nếu bạn đồng ý, chúng tôi xin phép lưu hồ sơ để liên hệ khi có vị trí phù hợp. Bạn chỉ cần trả lời email này để xác nhận. Nếu không, chúng tôi sẽ xóa hồ sơ khi đợt tuyển dụng kết thúc.",
  delete: "Theo quy định bảo vệ dữ liệu cá nhân, chúng tôi sẽ xóa hồ sơ của bạn khi đợt tuyển dụng này kết thúc.",
  keep: "Hồ sơ của bạn sẽ được lưu lại trong hệ thống của chúng tôi để dùng cho các đợt tuyển dụng sau.",
  share: "Hồ sơ của bạn sẽ được chia sẻ với công ty đối tác của chúng tôi đang cần tuyển người.",
}

/**
 * The rejection letter as paragraphs: template body, the data sentence for the player's choice, sign-off.
 * null when no letter is sent ("ghost") or no template is chosen yet. No data choice yet: no data sentence.
 */
export function rejectionLetter(templateId: string, dataId: string): string[] | null {
  const t = REJECTION_TEMPLATES.find((x) => x.id === templateId)
  if (!t || t.id === "ghost") return null
  return [t.body, DATA_SENTENCE[dataId], t.sign].filter((p): p is string => !!p)
}

// 17:45 End-of-day report: pick 2 metrics.
export const REPORT_PICK = 2

export const REPORT_METRICS: Option[] = [
  { id: "fulfillment", label: "Fulfillment rate so với kế hoạch headcount", why: "KPI chính của TA.", quality: "good", comp: { analytics: 2, workforce: 1 } },
  { id: "ttf", label: "Time-to-fill / lead time so với mục tiêu 15 đến 20 ngày", why: "Cho biết tốc độ tuyển so với mục tiêu.", quality: "good", comp: { analytics: 2 } },
  { id: "conversion", label: "Tỷ lệ chuyển đổi giữa các vòng (stage conversion)", why: "Cho biết phễu bị “tắc” ở đâu.", quality: "ok", comp: { analytics: 1 } },
  { id: "views", label: "Số lượt xem tin tuyển dụng", why: "Chỉ số cho đẹp, không cho biết đã tuyển được ai.", quality: "bad", comp: {} },
  { id: "cvs", label: "Tổng số CV nhận được", why: "Nhiều CV chưa chắc tốt, có thể chỉ thêm việc sàng lọc.", quality: "bad", comp: {} },
  { id: "overtime", label: "Số giờ bạn làm thêm hôm nay", why: "Không phải KPI tuyển dụng.", quality: "bad", comp: {} },
]
