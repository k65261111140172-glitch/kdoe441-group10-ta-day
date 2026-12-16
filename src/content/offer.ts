import { localized, localizedFn } from "@/i18n/localized"
import * as EN from "./en/offer"
import type { Option } from "./types"

// 17:00 Offer + rejection. Salary numbers are HYPOTHETICAL.

export const CANDIDATE_ASK = 16.5 // millions VND gross
export const COMPETING_OFFER = 15.5

export const CANDIDATE_EMAIL_VI = (name: string) => [
  `Chào chị, em là ${name}. Em cảm ơn chị và anh chị phòng Supply Chain đã dành thời gian phỏng vấn em hôm nay ạ.`,
  `Em rất thích công việc ở Lumora. Hiện em cũng đang có một offer khác mức ${COMPETING_OFFER} triệu gross, và mong muốn của em là ${CANDIDATE_ASK} triệu.`,
  "Ngoài lương, điều em quan tâm nhất là được học nghiệp vụ bài bản và có lộ trình phát triển rõ ràng ạ.",
]
export const CANDIDATE_EMAIL = localizedFn(CANDIDATE_EMAIL_VI, EN.CANDIDATE_EMAIL)

/** The parts of CANDIDATE_EMAIL highlighted on screen (the candidate's asks), exactly as written in the email. */
export const CANDIDATE_EMAIL_MARKS_VI = () => ["học nghiệp vụ bài bản", "lộ trình phát triển rõ ràng", `${COMPETING_OFFER} triệu`, `${CANDIDATE_ASK} triệu`]
export const CANDIDATE_EMAIL_MARKS = localizedFn(CANDIDATE_EMAIL_MARKS_VI, EN.CANDIDATE_EMAIL_MARKS)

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
export const LEVER_SENTENCE_VI: Record<string, string> = {
  training: "Trong 3 tháng đầu, bạn tham gia chương trình đào tạo nghiệp vụ hải quan.",
  path: "Sau 6 tháng, công ty review lương và vị trí theo tiêu chí rõ ràng.",
  hybrid: "Bạn có thể làm hybrid 1 ngày mỗi tuần.",
  pressure: "Nếu xác nhận trong 2 giờ tới, bạn nhận thêm một khoản thưởng.",
}
export const LEVER_SENTENCE = localized(LEVER_SENTENCE_VI, EN.LEVER_SENTENCE)

export const LEVERS_VI: Lever[] = [
  {
    id: "training",
    label: "Học nghiệp vụ hải quan trong 3 tháng đầu, có người kèm cặp",
    value: 0.35,
    quality: "good",
    why: "Đúng điều ứng viên nói là quan tâm nhất: học nghiệp vụ.",
  },
  {
    id: "path",
    label: "Review lương và vị trí sau 6 tháng theo tiêu chí ghi rõ",
    value: 0.35,
    quality: "good",
    why: "Đúng mong muốn có lộ trình rõ ràng, bù được khoảng chênh lương.",
  },
  {
    id: "hybrid",
    label: "Làm việc tại nhà 1 ngày mỗi tuần, linh hoạt chọn ngày",
    value: 0.15,
    quality: "ok",
    why: "Có giá trị, nhưng không phải điều ứng viên ưu tiên.",
  },
  {
    id: "pressure",
    label: "Thưởng thêm một khoản nếu ứng viên xác nhận offer trong 2 giờ",
    value: -0.4,
    quality: "bad",
    why: "Gây áp lực, ứng viên dễ từ chối hoặc nghỉ sớm.",
  },
]
export const LEVERS = localized(LEVERS_VI, EN.LEVERS)

/** `option` is the sentence on the choice (v1.8.2); `label` stays the short name used elsewhere. */
export const PROBATION_OPTIONS_VI = [
  { days: 30, label: "30 ngày", option: "Thử việc 30 ngày, đủ để làm quen quy trình chứng từ cơ bản", legal: true },
  { days: 60, label: "60 ngày", option: "Thử việc 60 ngày để đánh giá cả kỹ năng Excel và chứng từ", legal: true },
  { days: 90, label: "90 ngày", option: "Thử việc 90 ngày để có đủ một quý quan sát trước khi ký", legal: false },
]
export const PROBATION_OPTIONS = localized(PROBATION_OPTIONS_VI, EN.PROBATION_OPTIONS)

/** v1.8.2 the over-band checkbox, as a full sentence (v1.10: in an object, so it can follow the language) */
export const OVER_BAND_TEXT_VI = { option: "Trả đúng 16,5 triệu ứng viên muốn, vượt khung, phải xin duyệt thêm" }
export const OVER_BAND_TEXT = localized(OVER_BAND_TEXT_VI, EN.OVER_BAND_TEXT)

/** threshold for the candidate to accept (salary part + levers) */
export const ACCEPT_THRESHOLD = 1.2

/** Rejection letters: `body` and `sign` only. The sentence about the candidate's data is never in a template: it comes from DATA_SENTENCE (the player's data choice), see rejectionLetter(). */
export const REJECTION_TEMPLATES_VI: (Option & { body: string; sign: string })[] = [
  {
    id: "respectful",
    note: "thư từ chối tử tế, có lý do",
    label: "Cảm ơn ứng viên, nói rõ kết quả, kèm một góp ý cụ thể",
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
    note: "thư mẫu chung, lịch sự nhưng lạnh",
    label: "Gửi thư mẫu chung: “Rất tiếc, hồ sơ của bạn chưa phù hợp.”",
    body: "Chào bạn, rất tiếc hồ sơ của bạn chưa phù hợp với vị trí lần này.",
    sign: "Trân trọng.",
    why: "Lịch sự nhưng lạnh: không cảm ơn, không nói lý do.",
    quality: "ok",
    comp: { branding: 1 },
  },
  {
    id: "ghost",
    note: "không gửi thư, ứng viên bị bỏ rơi",
    label: "Không gửi thư; ứng viên không nghe tin gì sẽ tự hiểu là trượt",
    body: "",
    sign: "",
    why: "Ghosting làm hại thương hiệu nhà tuyển dụng.",
    quality: "bad",
    comp: { branding: -2, comms: -1 },
    kpi: { cx: -0.8 },
  },
]
export const REJECTION_TEMPLATES = localized(REJECTION_TEMPLATES_VI, EN.REJECTION_TEMPLATES)

export const DATA_OPTIONS_VI: Option[] = [
  {
    id: "consent",
    note: "hỏi đồng ý trước khi lưu hồ sơ",
    label: "Hỏi ý kiến ứng viên: đồng ý thì giữ trong talent pool, không thì xóa",
    why: "Đúng luật và vẫn giữ được ứng viên tốt cho sau này.",
    quality: "good",
    comp: { law: 3 },
  },
  {
    id: "delete",
    note: "xóa hồ sơ khi kết thúc tuyển dụng",
    label: "Xóa hồ sơ khi đợt tuyển dụng kết thúc, không giữ lại bản nào",
    why: "Đúng luật, nhưng bỏ lỡ cơ hội xin đồng ý để giữ một ứng viên tốt.",
    quality: "ok",
    comp: { law: 2 },
  },
  {
    id: "keep",
    note: "lưu hồ sơ vô thời hạn khi chưa đồng ý",
    label: "Lưu hồ sơ vô thời hạn trên drive chung để dùng lại cho các đợt tuyển sau",
    why: "Sai: phải xóa dữ liệu trừ khi ứng viên đồng ý.",
    quality: "bad",
    comp: { law: -1 },
  },
  {
    id: "share",
    note: "chia sẻ hồ sơ khi chưa được đồng ý",
    label: "Gửi hồ sơ cho công ty đối tác đang cần tuyển vị trí tương tự",
    why: "Vi phạm: chia sẻ dữ liệu khi chưa được đồng ý.",
    quality: "bad",
    comp: { law: -2, branding: -1 },
  },
]
export const DATA_OPTIONS = localized(DATA_OPTIONS_VI, EN.DATA_OPTIONS)

/**
 * What the rejection letter says about the candidate's data, one sentence per DATA_OPTIONS id.
 * The only place this sentence is written: the preview, the sent copy and the tests all read it from here.
 * Bad choices are written truthfully too, so the player sees the consequence in their own letter.
 */
export const DATA_SENTENCE_VI: Record<string, string> = {
  consent:
    "Nếu bạn đồng ý, chúng tôi xin phép lưu hồ sơ để liên hệ khi có vị trí phù hợp. Bạn chỉ cần trả lời email này để xác nhận. Nếu không, chúng tôi sẽ xóa hồ sơ khi đợt tuyển dụng kết thúc.",
  delete: "Theo quy định bảo vệ dữ liệu cá nhân, chúng tôi sẽ xóa hồ sơ của bạn khi đợt tuyển dụng này kết thúc.",
  keep: "Hồ sơ của bạn sẽ được lưu lại trong hệ thống của chúng tôi để dùng cho các đợt tuyển dụng sau.",
  share: "Hồ sơ của bạn sẽ được chia sẻ với công ty đối tác của chúng tôi đang cần tuyển người.",
}
export const DATA_SENTENCE = localized(DATA_SENTENCE_VI, EN.DATA_SENTENCE)

/**
 * The rejection letter as paragraphs: template body, the data sentence for the player's choice, sign-off.
 * null when no letter is sent ("ghost") or no template is chosen yet. No data choice yet: no data sentence.
 */
export function rejectionLetter_VI(templateId: string, dataId: string): string[] | null {
  const t = REJECTION_TEMPLATES_VI.find((x) => x.id === templateId)
  if (!t || t.id === "ghost") return null
  return [t.body, DATA_SENTENCE_VI[dataId], t.sign].filter((p): p is string => !!p)
}
export const rejectionLetter = localizedFn(rejectionLetter_VI, EN.rejectionLetter)

// 17:45 End-of-day report: pick 2 metrics.
export const REPORT_PICK = 2

export const REPORT_METRICS_VI: Option[] = [
  { id: "fulfillment", note: "báo cáo fulfillment rate", label: "Fulfillment rate: số vị trí đã tuyển được so với kế hoạch headcount tháng này", why: "KPI chính của TA.", quality: "good", comp: { analytics: 2, workforce: 1 } },
  { id: "ttf", note: "báo cáo time-to-fill so với mục tiêu", label: "Time-to-fill: số ngày tuyển xong một vị trí so với mục tiêu 15 đến 20 ngày", why: "Cho biết tốc độ tuyển so với mục tiêu.", quality: "good", comp: { analytics: 2 } },
  { id: "conversion", note: "báo cáo tỷ lệ chuyển đổi giữa các vòng", label: "Stage conversion: tỷ lệ ứng viên đi tiếp qua từng vòng, từ CV đến offer", why: "Cho biết phễu bị “tắc” ở đâu.", quality: "ok", comp: { analytics: 1 } },
  { id: "views", label: "Số lượt xem tin tuyển dụng trên tất cả các kênh trong tuần qua", why: "Chỉ số cho đẹp, không cho biết đã tuyển được ai.", quality: "bad", comp: {} },
  { id: "cvs", label: "Tổng số CV nhận được từ tất cả các kênh kể từ đầu tháng", why: "Nhiều CV chưa chắc tốt, có thể chỉ thêm việc sàng lọc.", quality: "bad", comp: {} },
  { id: "overtime", label: "Số giờ bạn làm thêm hôm nay để kịp gửi shortlist và offer", why: "Không phải KPI tuyển dụng.", quality: "bad", comp: {} },
]
export const REPORT_METRICS = localized(REPORT_METRICS_VI, EN.REPORT_METRICS)
