import type { Widen } from "@/i18n/localized"
import type { INTAKE_LATE_VI, INTAKE_OPENING_VI, INTAKE_QUESTIONS_VI, INTAKE_TEXT_VI } from "../intake"

// English text of src/content/intake.ts. Same ids, order, icons and points; only the words differ.

export const INTAKE_OPENING: Widen<typeof INTAKE_OPENING_VI> = [
  "Hi, Chi Lan here. I urgently need 1 Import-Export Executive.",
  "The old JD is in the file I sent. I've got 30 minutes before a meeting, so go ahead and ask.",
]

export const INTAKE_QUESTIONS: Widen<typeof INTAKE_QUESTIONS_VI> = [
  {
    id: "start",
    note: "asked the start deadline, uncovered the 30-day rule",
    short: "When needed?",
    icon: "⏰",
    ask: "What's the latest date the new person must start, and why?",
    reply: [
      "That's an important one. The current person leaves in a month, and I need the new one in time for the handover.",
      "So the new hire must start within 30 days. Anyone employed with a longer notice period won't work for me.",
    ],
    quality: "good",
    reveals: "start",
    why: "Uncovers a hidden requirement: start within 30 days.",
    comp: { workforce: 3, hmPartner: 2 },
  },
  {
    id: "jdChange",
    note: "checked the old JD, learned Excel is now required",
    short: "JD changed?",
    icon: "📝",
    ask: "Is anything in the current JD different from the actual job?",
    reply: [
      "Yes, good thing you asked. From next month the regional office wants a weekly shipment report.",
      "So Excel (Pivot Table, VLOOKUP) is now a must. Incoterms can be learned on the job, so move it to nice-to-have.",
    ],
    quality: "good",
    reveals: "jdChange",
    why: "The old JD is out of date: Excel is now a must-have.",
    comp: { hmPartner: 3, screening: 1 },
  },
  {
    id: "band",
    note: "asked the salary budget right at the start",
    short: "Budget?",
    icon: "💰",
    ask: "What salary budget has been approved for this role?",
    reply: [
      "C&B approved VND 12 to 15 million gross a month (hypothetical figures).",
      "Don't promise more. Going over the band means I have to ask the regional boss again, and that takes another week.",
    ],
    quality: "good",
    reveals: "band",
    why: "Knowing the band early means the offer won't wait for approval.",
    comp: { rigor: 2, workforce: 1 },
  },
  {
    id: "context",
    note: "asked about the work in the first 3 months",
    short: "First 3 months?",
    icon: "🤝",
    ask: "In the first 3 months, who will the new hire work with most, and what's hardest?",
    reply: [
      "Emails every day with our Korean suppliers and the forwarder, all in English.",
      "The challenge is the Q1 peak season: shipments pile up and the paperwork has to be right.",
    ],
    quality: "ok",
    reveals: "context",
    why: "Useful, but it uncovers no hidden requirement.",
    comp: { hmPartner: 1, comms: 2 },
  },
  {
    id: "vague",
    short: "Who to hire?",
    icon: "💭",
    ask: "What kind of personality are you looking for, and what qualities do they need?",
    reply: ["Well, someone good, hard-working, quick and responsible will do."],
    quality: "bad",
    why: "A vague question gets a vague answer.",
    comp: {},
  },
  {
    id: "where",
    note: "asked the Hiring Manager to pick channels, a TA job",
    short: "Post where?",
    icon: "📣",
    ask: "In your view, which channel should I post the job on to get the best results?",
    reply: ["You're the TA here. You should be advising me on that."],
    quality: "bad",
    why: "Choosing channels is the TA's job. Asking this makes the Hiring Manager trust you less.",
    comp: { hmPartner: -1 },
  },
]

export const INTAKE_LATE: Widen<typeof INTAKE_LATE_VI> = {
  start: "13:30 Ms Chi Lan only now mentions it: the hire must start within 30 days. You re-screen the profiles, and lead time grows by 2 days.",
  jdChange: "13:30 Ms Chi Lan only now mentions it: Excel is required. Lead time grows by 2 days.",
}

export const INTAKE_TEXT: Widen<typeof INTAKE_TEXT_VI> = {
  closing: "OK, I'm off to my meeting. Message me if you need anything.",
}
