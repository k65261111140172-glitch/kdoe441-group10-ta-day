import type { Widen } from "@/i18n/localized"
import { CANDIDATE_ASK, COMPETING_OFFER } from "../offer"
import type {
  CANDIDATE_EMAIL_MARKS_VI,
  CANDIDATE_EMAIL_VI,
  DATA_OPTIONS_VI,
  DATA_SENTENCE_VI,
  LEVER_SENTENCE_VI,
  LEVERS_VI,
  OVER_BAND_TEXT_VI,
  PROBATION_OPTIONS_VI,
  REJECTION_TEMPLATES_VI,
  rejectionLetter_VI,
  REPORT_METRICS_VI,
} from "../offer"

// English text of src/content/offer.ts. Same ids, order, numbers and scores; only the words differ.
// CANDIDATE_ASK / COMPETING_OFFER are read inside functions only (this module is imported by ../offer).

export const CANDIDATE_EMAIL: Widen<typeof CANDIDATE_EMAIL_VI> = (name: string) => [
  `Hello, this is ${name}. Thank you and the Supply Chain team for taking the time to interview me today.`,
  `I really like the role at Lumora. I currently have another offer at VND ${COMPETING_OFFER} million gross, and my expectation is VND ${CANDIDATE_ASK} million.`,
  "Beyond salary, what matters most to me is proper on-the-job training and a clear development path.",
]

export const CANDIDATE_EMAIL_MARKS: Widen<typeof CANDIDATE_EMAIL_MARKS_VI> = () => [
  "proper on-the-job training",
  "a clear development path",
  `VND ${COMPETING_OFFER} million`,
  `VND ${CANDIDATE_ASK} million`,
]

export const LEVER_SENTENCE: Widen<typeof LEVER_SENTENCE_VI> = {
  training: "During your first 3 months, you will join our customs operations training programme.",
  path: "After 6 months, the company will review your salary and position against clear criteria.",
  hybrid: "You may work hybrid 1 day per week.",
  pressure: "If you confirm within the next 2 hours, you will receive an additional bonus.",
}

export const LEVERS: Widen<typeof LEVERS_VI> = [
  {
    id: "training",
    label: "Customs operations training in the first 3 months, with a mentor",
    value: 0.35,
    quality: "good",
    why: "Exactly what the candidate said matters most: learning the job properly.",
  },
  {
    id: "path",
    label: "Salary and role review after 6 months, against written criteria",
    value: 0.35,
    quality: "good",
    why: "Matches their wish for a clear path and makes up for the salary gap.",
  },
  {
    id: "hybrid",
    label: "Work from home 1 day a week, on a day of their choice",
    value: 0.15,
    quality: "ok",
    why: "It has value, but it is not what the candidate puts first.",
  },
  {
    id: "pressure",
    label: "An extra bonus if the candidate confirms the offer within 2 hours",
    value: -0.4,
    quality: "bad",
    why: "It creates pressure, so the candidate may decline or leave early.",
  },
]

export const PROBATION_OPTIONS: Widen<typeof PROBATION_OPTIONS_VI> = [
  { days: 30, label: "30 days", option: "30-day probation, enough to learn the basic trade document process", legal: true },
  { days: 60, label: "60 days", option: "60-day probation to assess both Excel and trade document skills", legal: true },
  { days: 90, label: "90 days", option: "90-day probation, a full quarter of observation before signing", legal: false },
]

export const OVER_BAND_TEXT: Widen<typeof OVER_BAND_TEXT_VI> = {
  option: "Pay the full VND 16.5 million the candidate wants, over band, needs extra approval",
}

export const REJECTION_TEMPLATES: Widen<typeof REJECTION_TEMPLATES_VI> = [
  {
    id: "respectful",
    note: "a kind rejection letter that gives a reason",
    label: "Thank the candidate, state the result clearly, add one specific comment",
    body:
      "Hello, thank you for the time you have given to Lumora. After careful consideration, we have selected a candidate who more closely matches the must-have requirements of this role. We truly appreciated your preparation and your attitude.",
    sign: "We wish you every success.",
    why: "Respectful and transparent: the candidate learns the result and the reason, and is thanked.",
    quality: "good",
    comp: { branding: 3, comms: 2, law: 1 },
    kpi: { cx: 0.3 },
  },
  {
    id: "generic",
    note: "a generic template, polite but cold",
    label: "Send the generic template: “Unfortunately, your profile is not a fit.”",
    body: "Hello, unfortunately your profile is not a fit for this role.",
    sign: "Kind regards.",
    why: "Polite but cold: no thanks and no reason.",
    quality: "ok",
    comp: { branding: 1 },
  },
  {
    id: "ghost",
    note: "no letter sent, the candidate is left hanging",
    label: "Send no letter; if the candidate hears nothing, they will know they failed",
    body: "",
    sign: "",
    why: "Ghosting damages the employer brand.",
    quality: "bad",
    comp: { branding: -2, comms: -1 },
    kpi: { cx: -0.8 },
  },
]

export const DATA_OPTIONS: Widen<typeof DATA_OPTIONS_VI> = [
  {
    id: "consent",
    note: "ask for consent before keeping the file",
    label: "Ask the candidate: keep them in the talent pool if they agree, delete if not",
    why: "Lawful, and you still keep a good candidate for later.",
    quality: "good",
    comp: { law: 3 },
  },
  {
    id: "delete",
    note: "delete the file when hiring ends",
    label: "Delete the file when this hiring round ends, keeping no copy",
    why: "Lawful, but you miss the chance to ask a good candidate for consent to keep it.",
    quality: "ok",
    comp: { law: 2 },
  },
  {
    id: "keep",
    note: "keep the file indefinitely without consent",
    label: "Keep the file indefinitely on the shared drive to reuse in future hiring rounds",
    why: "Wrong: the data must be deleted unless the candidate consents.",
    quality: "bad",
    comp: { law: -1 },
  },
  {
    id: "share",
    note: "share the file without consent",
    label: "Send the file to a partner company that is hiring for a similar role",
    why: "A breach: sharing data without consent.",
    quality: "bad",
    comp: { law: -2, branding: -1 },
  },
]

/** One sentence per DATA_OPTIONS id, written truthfully for the bad choices too (see ../offer). */
export const DATA_SENTENCE: Widen<typeof DATA_SENTENCE_VI> = {
  consent:
    "With your consent, we would like to keep your profile on file and contact you when a suitable position opens. Simply reply to this email to confirm. Otherwise, we will delete your profile when this hiring round ends.",
  delete: "In line with personal data protection regulations, we will delete your profile when this hiring round ends.",
  keep: "Your profile will be kept in our system for use in future hiring rounds.",
  share: "Your profile will be shared with a partner company of ours that is currently hiring.",
}

/** Same logic as the Vietnamese rejectionLetter: template body, the data sentence for the player's choice, sign-off. */
export const rejectionLetter: Widen<typeof rejectionLetter_VI> = (templateId: string, dataId: string) => {
  const t = REJECTION_TEMPLATES.find((x) => x.id === templateId)
  if (!t || t.id === "ghost") return null
  return [t.body, DATA_SENTENCE[dataId], t.sign].filter((p): p is string => !!p)
}

export const REPORT_METRICS: Widen<typeof REPORT_METRICS_VI> = [
  { id: "fulfillment", note: "report the fulfillment rate", label: "Fulfillment rate: roles filled against this month's headcount plan", why: "The main KPI for TA.", quality: "good", comp: { analytics: 2, workforce: 1 } },
  { id: "ttf", note: "report time-to-fill against the target", label: "Time-to-fill: days to fill one role against the 15 to 20 day target", why: "Shows hiring speed against the target.", quality: "good", comp: { analytics: 2 } },
  { id: "conversion", note: "report conversion between rounds", label: "Stage conversion: share of candidates moving through each round, from CV to offer", why: "Shows where the funnel gets “stuck”.", quality: "ok", comp: { analytics: 1 } },
  { id: "views", label: "Job ad views across all channels over the past week", why: "A vanity metric: it does not show who was hired.", quality: "bad", comp: {} },
  { id: "cvs", label: "Total CVs received from all channels since the start of the month", why: "More CVs are not always better; they may just mean more screening.", quality: "bad", comp: {} },
  { id: "overtime", label: "Hours of overtime you worked today to get the shortlist and offer out", why: "Not a recruitment KPI.", quality: "bad", comp: {} },
]
