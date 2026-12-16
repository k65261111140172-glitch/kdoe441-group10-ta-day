import { derived, localized } from "@/i18n/localized"
import * as EN from "./en/steps"
import type { StepBrief } from "./types"

// Order of the game and the in-game clock (minutes since 00:00).
// `progress` = number shown in the top-bar step tracker (1–7).

export type StageKey = "welcome" | "pretest" | "intake" | "sourcing" | "screening" | "phone" | "crisis" | "offer" | "dashboard" | "reflection" | "posttest" | "thanks"

export const STAGE_ORDER: StageKey[] = ["welcome", "pretest", "intake", "sourcing", "screening", "phone", "crisis", "offer", "dashboard", "reflection", "posttest", "thanks"]

export interface StepMeta {
  clock: number
  progress?: number
  /** short Vietnamese name: the step navigator and every "Tiếp tục: {name}" button */
  name: string
  /** replaces "Tiếp tục: {name}" on the button that enters this step */
  enterLabel?: string
  title: string
  /** the one instruction line under the title (max ~15 words) */
  instruction?: string
  /** the course's 6 components, behind "Xem thêm" */
  brief?: StepBrief
}

const t = (h: number, m = 0) => h * 60 + m

// Clock jumps when a step is completed: 09:00, 10:30, 13:00, 14:00, 15:45, 17:00, 17:45.
export const STEPS_VI: Record<StageKey, StepMeta> = {
  welcome: { name: "Chào mừng", clock: t(8, 30), title: "Chào mừng" },
  pretest: { name: "Khởi động", clock: t(8, 45), title: "Khởi động: 5 câu hỏi", instruction: "Trả lời theo hiểu biết hiện tại. Nộp rồi thì không mở lại được." },
  intake: {
    name: "Intake",
    clock: t(9, 0),
    progress: 1,
    title: "[Intake](intake) với [Hiring Manager](hiringManager)",
    instruction: "Chọn 3 câu hỏi để hiểu đúng nhu cầu và cập nhật [JD](jd).",
    brief: {
      context: "Chị Chi Lan cần gấp 1 Import-Export Executive và chỉ có 30 phút.",
      task: "Hỏi 3 trong 6 câu.",
      input: ["JD cũ", "6 câu hỏi gợi ý"],
      output: "Hồ sơ vị trí với các yêu cầu đã xác nhận.",
    },
  },
  sourcing: {
    name: "Sourcing",
    clock: t(10, 30),
    progress: 2,
    title: "[Sourcing](sourcing)",
    instruction: "Chia 10 điểm cho các [kênh](channel), rồi viết một chuỗi tìm kiếm [Boolean](boolean).",
    brief: {
      context: "Có hồ sơ vị trí, giờ cần đưa ứng viên vào pipeline.",
      task: "Phân bổ 10 điểm và viết chuỗi Boolean.",
      input: ["5 kênh tuyển dụng", "80 hồ sơ mẫu để thử tìm kiếm"],
      output: "Kế hoạch sourcing và số ứng viên dự kiến.",
    },
  },
  screening: {
    name: "Lọc CV",
    clock: t(13, 0),
    progress: 3,
    title: "Lọc CV trên [ATS](ats)",
    instruction: "Đọc 6 CV, so với [must-have](mustHave), rồi chuyển thẻ sang [Shortlist](shortlist) hoặc Loại.",
    brief: {
      context: "ATS đẩy lên 6 CV có điểm cao nhất sáng nay.",
      task: "Quyết định từng CV theo must-have, không theo điểm ATS.",
      input: ["6 CV", "Must-have đã cập nhật", "Điểm match của ATS"],
      output: "Shortlist gửi Hiring Manager, kèm lý do loại.",
    },
  },
  phone: {
    name: "Phone screen",
    clock: t(14, 0),
    progress: 4,
    title: "[Phone screen](phoneScreen)",
    instruction: "Hỏi 3 câu, từng câu một, để kiểm chứng claim trên CV.",
    brief: {
      context: "CV có một câu rất ấn tượng cần kiểm tra trước khi gửi Hiring Manager.",
      task: "Hỏi 3 trong 6 câu, rồi quyết định bước tiếp theo.",
      input: ["Trích CV", "Claim cần kiểm chứng", "6 kiểu câu hỏi"],
      output: "Ghi chú phone screen và quyết định.",
    },
  },
  crisis: {
    name: "Sự cố",
    clock: t(15, 45),
    progress: 5,
    title: "Sự cố",
    instruction: "Xử lý lịch hủy, rồi trả lời Hiring Manager.",
    brief: {
      context: "Ứng viên hủy lịch 15 phút trước giờ phỏng vấn, Hiring Manager đang sốt ruột.",
      task: "Chọn 2 hành động, rồi trả lời Hiring Manager.",
      input: ["Tin nhắn hủy lịch", "Tin nhắn của Hiring Manager"],
      output: "Phản hồi cho ứng viên và Hiring Manager.",
    },
  },
  offer: {
    name: "Offer",
    clock: t(17, 0),
    progress: 6,
    title: "[Offer](offer) và thư từ chối",
    instruction: "Soạn offer trong [khung lương](band), rồi gửi thư từ chối cho ứng viên còn lại.",
    brief: {
      context: "Ứng viên của bạn qua phỏng vấn nhưng đang có offer khác.",
      task: "Soạn offer, chọn thời gian thử việc, rồi soạn thư từ chối.",
      input: ["Email ứng viên", "Khung lương (giả định)", "Quy định thử việc và dữ liệu cá nhân"],
      output: "Email offer, email từ chối, quyết định về dữ liệu.",
    },
  },
  dashboard: {
    name: "Tổng kết",
    clock: t(17, 45),
    progress: 7,
    title: "Báo cáo cuối ngày",
    instruction: "Chọn 2 chỉ số quan trọng nhất để báo cáo TA Lead.",
    brief: {
      context: "TA Lead muốn một báo cáo ngắn cuối ngày.",
      task: "Chọn 2 chỉ số, rồi xem kết quả cả ngày.",
      input: ["Số liệu cả ngày (giả định)"],
      output: "Dashboard KPI, năng lực, dòng thời gian quyết định.",
    },
  },
  reflection: { name: "Suy ngẫm", clock: t(18, 0), title: "Suy ngẫm", instruction: "Viết ngắn điều bạn rút ra và chọn việc cho 30 ngày tới." },
  posttest: {
    clock: t(18, 10),
    name: "Kiểm tra cuối",
    title: "Kiểm tra cuối",
    instruction: "Trả lời lại 5 câu lúc đầu để xem bạn đã hiểu thêm bao nhiêu.",
  },
  thanks: { clock: t(18, 15), name: "Cảm ơn", title: "Cảm ơn" },
}
export const STEPS = localized(STEPS_VI, EN.STEPS)

/** v1.8 mission header: id and a short title (6 words or fewer) for each work step, given by Sếp Cặp. */
export const MISSIONS_VI: Partial<Record<StageKey, { id: string; title: string }>> = {
  intake: { id: "NV-01", title: "Hiểu đúng nhu cầu tuyển" },
  sourcing: { id: "NV-02", title: "Tìm ứng viên" },
  screening: { id: "NV-03", title: "Lọc CV trên ATS" },
  phone: { id: "NV-04", title: "Gọi phỏng vấn sơ bộ" },
  crisis: { id: "NV-05", title: "Xử lý sự cố" },
  offer: { id: "NV-06", title: "Gửi offer và thư từ chối" },
  dashboard: { id: "NV-07", title: "Báo cáo cuối ngày" },
}
export const MISSIONS = localized(MISSIONS_VI, EN.MISSIONS)

/** Short words shared by every step: the mission giver's name ("Sếp Cặp" / "Boss Briefcase") and the "next" button. */
export const STEP_TEXT_VI = { mascot: "Sếp Cặp", next: "Tiếp tục" }
export const STEP_TEXT = localized(STEP_TEXT_VI, EN.STEP_TEXT)

/** Labels of the 6 course components — shown on every step. */
export const COURSE_LABELS_VI = {
  context: "Bối cảnh (Context)",
  task: "Nhiệm vụ (Learner's task)",
  input: "Dữ liệu đầu vào (Input data)",
  output: "Kết quả (Output)",
  feedback: "Tiêu chí phản hồi (Feedback criteria)",
  reflection: "Câu hỏi suy ngẫm (Reflection questions)",
}
export const COURSE_LABELS = localized(COURSE_LABELS_VI, EN.COURSE_LABELS)

/** The 7 work steps shown in the top-bar step navigator. */
export const NAV_STEPS: { stage: StageKey; label: string }[] = derived(STEPS_VI, EN.STEPS, (steps) =>
  (["intake", "sourcing", "screening", "phone", "crisis", "offer", "dashboard"] as const).map((stage) => ({ stage, label: steps[stage].name })),
)

/** Stages that can be reopened read-only once completed. Tests are never reopened. */
export const REVIEWABLE: StageKey[] = ["intake", "sourcing", "screening", "phone", "crisis", "offer", "dashboard", "reflection"]

export const stageIndex = (s: StageKey) => STAGE_ORDER.indexOf(s)

/** The step after `s` in STAGE_ORDER. */
export const nextStage = (s: StageKey): StageKey | undefined => {
  const i = stageIndex(s)
  return i < 0 ? undefined : STAGE_ORDER[i + 1]
}

/** Stages saved by older versions that no longer exist ("done" was the separate results screen). */
export function migrateStage(s: string, finished: boolean): StageKey {
  if ((STAGE_ORDER as string[]).includes(s)) return s as StageKey
  return finished || s === "done" ? "thanks" : "posttest"
}

/** Label of any button that takes the player into step `s`: "Tiếp tục: {name}" unless the step sets its own. */
export const enterLabel = (s: StageKey) => STEPS[s].enterLabel ?? `${STEP_TEXT.next}: ${STEPS[s].name}`

/** Label of the "next" button at the end of step `s`. The only source of next-step labels. */
export const nextLabel = (s: StageKey) => {
  const n = nextStage(s)
  return n ? enterLabel(n) : STEP_TEXT.next
}

/**
 * Where "Tiếp tục" goes from a step opened in review: the next step that can be
 * shown, i.e. the next completed reviewable step or the step in progress.
 */
export function forwardFrom(viewed: StageKey, current: StageKey): StageKey {
  for (let i = stageIndex(viewed) + 1; i < stageIndex(current); i++) if (REVIEWABLE.includes(STAGE_ORDER[i])) return STAGE_ORDER[i]
  return current
}

/** The reviewable stage before `s`, if any (used by "Quay lại bước trước"). */
export function prevReviewable(s: StageKey): StageKey | undefined {
  const i = REVIEWABLE.indexOf(s)
  if (i > 0) return REVIEWABLE[i - 1]
  return undefined
}
