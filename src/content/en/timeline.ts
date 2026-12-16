import type { Widen } from "@/i18n/localized"
import type { EXPERT_NOTE_VI } from "../timeline"

// English text of src/content/timeline.ts: what a seasoned TA usually does at each decision point.

export const EXPERT_NOTE: Widen<typeof EXPERT_NOTE_VI> = {
  intake: "Ask when the person is needed, whether the JD is still right, and the salary band before posting.",
  sourcing: "Mix 3 to 4 channels, favour ones that suit entry-level, and search with AND, OR in brackets, and NOT.",
  screening: "Check each CV against the must-haves and treat match % as a reference only.",
  phone: "Ask one behavioural question and one small task to check a claim. Don't ask about private life.",
  crisis: "Call the candidate right away, tell the interviewers, and answer the Hiring Manager with data.",
  offer: "Keep the salary in the band, persuade with what the candidate cares about, and keep probation to 60 days at most.",
  dashboard: "Report fulfillment rate and time-to-fill: the 2 numbers that show whether hiring is on plan.",
}
