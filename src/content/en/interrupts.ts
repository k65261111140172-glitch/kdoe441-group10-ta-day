import type { Widen } from "@/i18n/localized"
import type { INTERRUPTS_VI } from "../interrupts"

// English text of src/content/interrupts.ts. Same ids, stages, delays and times.

export const INTERRUPTS: Widen<typeof INTERRUPTS_VI> = [
  {
    id: "uni-list",
    stage: "sourcing",
    after: 7000,
    from: "Quan, TA Lead",
    time: "10:40",
    text: "The university's corporate relations office just sent over this month's graduate list.",
  },
  {
    id: "hm-ping",
    stage: "screening",
    after: 9000,
    from: "Chi Lan, Hiring Manager",
    time: "13:20",
    text: "Can you send me the shortlist before 14:00?",
  },
  {
    id: "calendar",
    stage: "phone",
    after: 5000,
    from: "Calendar",
    time: "14:05",
    text: "16:00 round 2 interview with Pham Gia Han, meeting room 3B, 2 interviewers.",
  },
  {
    id: "cb-band",
    stage: "offer",
    after: 5000,
    from: "C&B team",
    time: "17:05",
    text: "Approved salary band for this role: VND 12 to 15 million gross per month.",
  },
]
