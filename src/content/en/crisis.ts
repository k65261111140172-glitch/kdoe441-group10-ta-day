import type { Widen } from "@/i18n/localized"
import type { CANCEL_ACTIONS_VI, CRISIS_TEXT_VI, HM_PUSH_VI, HM_REPLIES_VI, RUSH_STOP_VI } from "../crisis"

// English text of src/content/crisis.ts. Same ids, order and points; only the words differ.

export const CANCEL_ACTIONS: Widen<typeof CANCEL_ACTIONS_VI> = [
  {
    id: "call",
    note: "call now, suggest a new time",
    label: "Call the candidate right away, check in and offer 2 new interview slots",
    why: "A call shows respect and gets a new time booked fastest.",
    quality: "good",
    comp: { coordination: 2, branding: 2 },
    kpi: { cx: 0.2 },
  },
  {
    id: "notify",
    note: "tell the Hiring Manager and interviewers right away",
    label: "Tell the Hiring Manager and the 2 interviewers right away, apologise, suggest a new time",
    why: "Telling them early saves the interviewers a pointless wait.",
    quality: "good",
    comp: { coordination: 2, hmPartner: 2, comms: 1 },
  },
  {
    id: "online",
    note: "suggest an online interview tonight",
    label: "Message the candidate to switch to an online interview at 19:00 tonight to stay on track",
    why: "Flexible, but you haven't asked whether it suits everyone.",
    quality: "ok",
    comp: { coordination: 1 },
  },
  {
    id: "scold",
    note: "blame the candidate for cancelling late",
    label: "Email the candidate that cancelling this close to the time is unprofessional",
    why: "Blaming the candidate hurts the candidate experience.",
    quality: "bad",
    comp: { branding: -2 },
    kpi: { cx: -0.5 },
  },
  {
    id: "remove",
    note: "remove the candidate from the pipeline too soon",
    label: "Remove the candidate from the pipeline now, since a last-minute cancellation shows they aren't serious",
    why: "Too hasty: the candidate let you know and gave a reason.",
    quality: "bad",
    comp: { workforce: -1 },
    kpi: { cx: -0.3, leadTime: 1 },
  },
  {
    id: "wait",
    note: "wait until 16:00, tell no one",
    label: "Wait until 16:00 to see if the candidate shows up, and tell no one for now",
    why: "The interviewers wait for nothing and the Hiring Manager loses trust.",
    quality: "bad",
    comp: { hmPartner: -1 },
    kpi: { leadTime: 1 },
  },
]

export const HM_PUSH: Widen<typeof HM_PUSH_VI> = [
  "Hey, honestly, I really need someone ASAP.",
  "Just go with whoever scored highest and speed things up for me, ok? I need someone in by next week.",
]

export const HM_REPLIES: Widen<typeof HM_REPLIES_VI> = [
  {
    id: "data",
    note: "reply with data, propose a fast-track",
    label: "Share the data: staff roles usually take 15 to 20 days; propose merging 2 rounds within 48 hours",
    why: "Data sets realistic expectations and offers a faster route without dropping any criteria.",
    quality: "good",
    comp: { analytics: 3, hmPartner: 3, workforce: 2, comms: 2 },
    kpi: { leadTime: -2 },
  },
  {
    id: "clarify",
    note: "ask about the deadline and flexible criteria",
    label: "Ask back: by what date do you need someone, and which criteria can be flexible?",
    why: "Clarifying priorities is good, but the reply still has no data.",
    quality: "ok",
    comp: { hmPartner: 2, workforce: 2, comms: 1 },
    kpi: { leadTime: -1 },
  },
  {
    id: "rush",
    note: "offer now, skip the interviews",
    label: "Agree: send an offer now to the top ATS score and skip the interview round",
    why: "Risky: the CV with the top ATS score does not meet the must-haves.",
    quality: "bad",
    comp: { rigor: -2, screening: -1 },
    kpi: { risk: 2 },
  },
  {
    id: "refuse",
    note: "refuse rigidly, offer no help",
    label: "Reply flatly: the process is set, so I'm afraid I can't make it any faster",
    why: "By the book but rigid: the Hiring Manager feels TA isn't supporting them.",
    quality: "bad",
    comp: { hmPartner: -1 },
  },
]

export const RUSH_STOP: Widen<typeof RUSH_STOP_VI> = (name: string) =>
  `Quan (TA Lead): “The top ATS profile is ${name}, and there's no IELTS certificate yet. I'm putting that offer on hold.”`

export const CRISIS_TEXT: Widen<typeof CRISIS_TEXT_VI> = {
  cancelMessage: "Hi, I'm really sorry for the late notice. Something urgent came up with my family, so I can't make the 16:00 interview.",
  cancelContext: "Round 2 candidate for Customer Service Executive, another role you handle. The two interviewers have already booked a room.",
  timeoutNote: "Time's up: the interviewers waited 10 more minutes. Candidate experience dips slightly.",
}
