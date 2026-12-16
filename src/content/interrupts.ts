import { localized } from "@/i18n/localized"
import * as EN from "./en/interrupts"
import type { StageKey } from "./steps"

// Scripted interruptions: shown once per playthrough as a toast a few seconds
// after the player enters the step, and kept in the "Tin nhắn" inbox.
export interface Interrupt {
  id: string
  stage: StageKey
  /** base delay in ms after entering the step (scaled by DELAY_SCALE) */
  after: number
  from: string
  time: string
  text: string
}

export const INTERRUPTS_VI: Interrupt[] = [
  {
    id: "uni-list",
    stage: "sourcing",
    after: 7000,
    from: "Anh Quân, TA Lead",
    time: "10:40",
    text: "Phòng quan hệ doanh nghiệp của trường vừa gửi danh sách sinh viên tốt nghiệp tháng này.",
  },
  {
    id: "hm-ping",
    stage: "screening",
    after: 9000,
    from: "Chị Chi Lan, Hiring Manager",
    time: "13:20",
    text: "Trước 14:00 em gửi chị shortlist nhé.",
  },
  {
    id: "calendar",
    stage: "phone",
    after: 5000,
    from: "Lịch",
    time: "14:05",
    text: "16:00 phỏng vấn vòng 2 với Phạm Gia Hân, phòng họp 3B, 2 người phỏng vấn.",
  },
  {
    id: "cb-band",
    stage: "offer",
    after: 5000,
    from: "Phòng C&B",
    time: "17:05",
    text: "Khung lương đã duyệt cho vị trí này: 12 đến 15 triệu gross mỗi tháng.",
  },
]

export const INTERRUPTS = localized(INTERRUPTS_VI, EN.INTERRUPTS)
