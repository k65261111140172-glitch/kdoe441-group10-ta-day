import type { Widen } from "@/i18n/localized"
import type { FEEDBACK_QUESTIONS_VI, REACH_OUT_VI, REFLECTION_QUESTIONS_VI } from "../reflection"

// English text of src/content/reflection.ts. The player's own answers are never translated.

export const REFLECTION_QUESTIONS: Widen<typeof REFLECTION_QUESTIONS_VI> = [
  "What about TA work today was most different from what you expected before playing?",
  "Which step did you find hardest, and why?",
  "Which competency do you want to build first, and what will you do to start?",
]

export const REACH_OUT: Widen<typeof REACH_OUT_VI> = {
  title: "Message someone working in TA and ask for a 15-minute chat",
  template: `Hi [Name],

I'm [Your name], a first-year student at [University]. I'm learning about Talent Acquisition work at FDI companies and was really impressed by [one specific detail from your profile or post].

Could you spare 15 minutes for an online chat with me in the next 2 weeks? I have 3 short questions ready and will keep to time.

Thank you very much.`,
  checklist: [
    "Pick 1 person working in TA (LinkedIn, alumni, a family contact)",
    "Personalise the message with 1 specific detail about that person",
    "Prepare 3 questions: What takes the most time? How is your KPI measured? What competencies should a first-year student build?",
    "Keep to 15 minutes and send a thank-you within 24 hours",
    "Write down 3 things you learned and compare them with today's game results",
  ],
}

/** The 2 ratings and the comment at the end of "Final check" (sent to the Google Sheet). */
export const FEEDBACK_QUESTIONS: Widen<typeof FEEDBACK_QUESTIONS_VI> = {
  usefulness: "How useful was this experience for you?",
  intention: "How much do you want to learn more about TA work?",
  comment: "Short comment (optional, do not write your name)",
}
