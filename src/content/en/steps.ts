import type { Widen } from "@/i18n/localized"
import type { COURSE_LABELS_VI, MISSIONS_VI, STEP_TEXT_VI, STEPS_VI } from "../steps"

// English text of src/content/steps.ts. Same keys, ids and clock values; only the words differ.

const t = (h: number, m = 0) => h * 60 + m

export const STEPS: Widen<typeof STEPS_VI> = {
  welcome: { name: "Welcome", clock: t(8, 30), title: "Welcome" },
  pretest: { name: "Warm-up", clock: t(8, 45), title: "Warm-up: 5 questions", instruction: "Answer with what you know now. Once submitted, it cannot be reopened." },
  intake: {
    name: "Intake",
    clock: t(9, 0),
    progress: 1,
    title: "[Intake](intake) with the [Hiring Manager](hiringManager)",
    instruction: "Pick 3 questions to understand the real need and update the [JD](jd).",
    brief: {
      context: "Ms Chi Lan urgently needs 1 Import-Export Executive and has only 30 minutes.",
      task: "Ask 3 of the 6 questions.",
      input: ["Old JD", "6 suggested questions"],
      output: "A role profile with confirmed requirements.",
    },
  },
  sourcing: {
    name: "Sourcing",
    clock: t(10, 30),
    progress: 2,
    title: "[Sourcing](sourcing)",
    instruction: "Split 10 points across the [channels](channel), then write a [Boolean](boolean) search string.",
    brief: {
      context: "The role profile is ready. Now the candidate pipeline needs filling.",
      task: "Allocate 10 points and write a Boolean string.",
      input: ["5 recruiting channels", "80 sample profiles to test your search"],
      output: "A sourcing plan and the expected number of candidates.",
    },
  },
  screening: {
    name: "CV screening",
    clock: t(13, 0),
    progress: 3,
    title: "CV screening in the [ATS](ats)",
    instruction: "Read 6 CVs, check them against the [must-haves](mustHave), then move each card to [Shortlist](shortlist) or Reject.",
    brief: {
      context: "The ATS has pushed up this morning's 6 highest-scoring CVs.",
      task: "Decide on each CV by the must-haves, not by the ATS score.",
      input: ["6 CVs", "Updated must-haves", "ATS match scores"],
      output: "A shortlist for the Hiring Manager, with reasons for each rejection.",
    },
  },
  phone: {
    name: "Phone screen",
    clock: t(14, 0),
    progress: 4,
    title: "[Phone screen](phoneScreen)",
    instruction: "Ask 3 questions, one at a time, to verify a claim on the CV.",
    brief: {
      context: "One CV has a very impressive line that needs checking before it goes to the Hiring Manager.",
      task: "Ask 3 of the 6 questions, then decide the next step.",
      input: ["CV extract", "The claim to verify", "6 question types"],
      output: "Phone screen notes and a decision.",
    },
  },
  crisis: {
    name: "Incident",
    clock: t(15, 45),
    progress: 5,
    title: "Incident",
    instruction: "Handle the cancellation, then reply to the Hiring Manager.",
    brief: {
      context: "A candidate cancels 15 minutes before the interview, and the Hiring Manager is getting impatient.",
      task: "Choose 2 actions, then reply to the Hiring Manager.",
      input: ["The cancellation message", "The Hiring Manager's message"],
      output: "Replies to the candidate and the Hiring Manager.",
    },
  },
  offer: {
    name: "Offer",
    clock: t(17, 0),
    progress: 6,
    title: "[Offer](offer) and rejection letter",
    instruction: "Draft the offer within the [salary band](band), then send a rejection letter to the other candidate.",
    brief: {
      context: "Your candidate passed the interview but is holding another offer.",
      task: "Draft the offer, choose the probation period, then write the rejection letter.",
      input: ["The candidate's email", "Salary band (hypothetical)", "Probation and personal data rules"],
      output: "An offer email, a rejection email and a decision about the data.",
    },
  },
  dashboard: {
    name: "Wrap-up",
    clock: t(17, 45),
    progress: 7,
    title: "End-of-day report",
    instruction: "Pick the 2 most important metrics to report to the TA Lead.",
    brief: {
      context: "The TA Lead wants a short end-of-day report.",
      task: "Pick 2 metrics, then review the whole day's results.",
      input: ["The whole day's figures (hypothetical)"],
      output: "KPI dashboard, competencies and a timeline of decisions.",
    },
  },
  reflection: { name: "Reflection", clock: t(18, 0), title: "Reflection", instruction: "Write briefly what you learned and choose actions for the next 30 days." },
  posttest: {
    clock: t(18, 10),
    name: "Final check",
    title: "Final check",
    instruction: "Answer the same 5 questions again to see how much more you understand.",
  },
  thanks: { clock: t(18, 15), name: "Thank you", title: "Thank you" },
}

export const MISSIONS: Widen<typeof MISSIONS_VI> = {
  intake: { id: "NV-01", title: "Understand the real hiring need" },
  sourcing: { id: "NV-02", title: "Find candidates" },
  screening: { id: "NV-03", title: "Screen CVs in the ATS" },
  phone: { id: "NV-04", title: "Run a phone screen" },
  crisis: { id: "NV-05", title: "Handle an incident" },
  offer: { id: "NV-06", title: "Send the offer and rejection" },
  dashboard: { id: "NV-07", title: "End-of-day report" },
}

export const STEP_TEXT: Widen<typeof STEP_TEXT_VI> = { mascot: "Boss Briefcase", next: "Continue" }

export const COURSE_LABELS: Widen<typeof COURSE_LABELS_VI> = {
  context: "Context",
  task: "Learner's task",
  input: "Input data",
  output: "Output",
  feedback: "Feedback criteria",
  reflection: "Reflection questions",
}
