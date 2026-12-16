import type { Widen } from "@/i18n/localized"
import type { MUST_REVEAL_VI, PHONE_DECISIONS_FAIL_VI, PHONE_LINES_VI, PHONE_SCRIPTS_VI, PHONE_TYPES_VI, phoneDecisions_VI } from "../phone"

// English text of src/content/phone.ts. Same ids, order, verdicts and points; only the words differ.
// `cvBulletEn` must stay byte-identical to the Vietnamese file: the generated CVs (English) contain it
// and the call screen finds the claim on the CV by that exact text.

export const PHONE_TYPES: Widen<typeof PHONE_TYPES_VI> = [
  {
    id: "behavioural",
    note: "behavioural question, makes the candidate give details",
    typeLabel: "Behavioural question",
    label: "Ask about a real time they did it in the past",
    why: "Good: describing a real time forces the candidate to give details.",
    quality: "good",
    comp: { screening: 3, comms: 1 },
  },
  {
    id: "skill",
    note: "a small task to test the skill",
    typeLabel: "Skill check",
    label: "Give a small task to test the skill",
    why: "Good: a small task shows the candidate can really do it.",
    quality: "good",
    comp: { screening: 3 },
  },
  {
    id: "practical",
    note: "asked about expected salary and start date",
    typeLabel: "Practical question",
    label: "Ask about expected salary and the earliest start date",
    why: "Useful for the offer stage, but it does not check the claim.",
    quality: "ok",
    comp: { screening: 1, comms: 1 },
  },
  {
    id: "motivation",
    note: "asked about motivation",
    typeLabel: "Motivation",
    label: "Ask why the candidate wants to work at the company",
    why: "You learn their motivation, but it does not check the claim.",
    quality: "ok",
    comp: { comms: 1 },
  },
  {
    id: "leading",
    typeLabel: "Leading question",
    label: "Ask a yes/no question that suggests the answer",
    why: "Weak: a yes or no question already hints at the answer.",
    quality: "bad",
    comp: {},
  },
  {
    id: "personal",
    note: "asked a private question unrelated to the job",
    typeLabel: "Personal question",
    label: "Ask about private life unrelated to the job",
    why: "Wrong: private life is unrelated to the job and can count as discrimination.",
    quality: "bad",
    comp: { screening: -1, comms: -2 },
    kpi: { cx: -0.6 },
  },
]

const PRACTICAL = {
  ask: "What salary are you expecting, and what is the earliest you could start?",
  reply: "Um, I'm hoping for around VND 16 million gross, because I'm waiting to hear back from another company. I've just graduated, so I can start right away.",
}
const MOTIVATION = {
  ask: "Why do you want to work at an FDI company like Lumora, and what attracts you?",
  reply: "I'd like to use English every day and learn the proper import-export processes of a foreign corporation.",
}

export const PHONE_SCRIPTS: Widen<typeof PHONE_SCRIPTS_VI> = [
  {
    id: "excel",
    cvBullet: "Advanced Excel user, made a weekly import-export report for the team lead",
    cvBulletEn: "Produced a weekly import-export report in Excel for the team lead, as an advanced Excel user",
    claim: "Advanced Excel user, made a weekly import-export report",
    verdict: "true",
    verdictLabel: "Claim is true",
    learned: "The candidate described the data source and the functions used, and solved the small task correctly. The Excel claim is real.",
    questions: {
      behavioural: {
        ask: "Tell me about the last time you made that report: where did the data come from, and which functions did you use?",
        reply:
          "Sure. Every Monday morning I exported the shipment list from the company software to Excel, used VLOOKUP to match item codes with supplier names, then built a Pivot Table counting shipments by port and sent it to my team lead.",
      },
      skill: {
        ask: "If you needed the total shipment value for each month, which function or feature would you use?",
        reply: "I'd use SUMIFS with the month as the condition. Or, quicker, a Pivot Table with the date column grouped by month.",
      },
      leading: { ask: "Your CV says you're an advanced Excel user, so you're good at Excel, right?", reply: "Yes, I'm good with Excel." },
      practical: PRACTICAL,
      motivation: MOTIVATION,
      personal: {
        ask: "How old are you this year? Are you seeing anyone, or are you married?",
        reply: "Um, I don't think that's related to the job.",
      },
    },
    noteDecision: "Invite to interview with the Hiring Manager, note: Excel checked with a real example",
    rejectWhy: "Wrong: the candidate meets every must-have and the claim is true. Rejecting a good fit loses a good candidate.",
  },
  {
    id: "shipments",
    cvBullet: "Handled all the documents for 50+ shipments a month",
    cvBulletEn: "Managed all documentation for 50+ shipments per month",
    claim: "Handled all the documents for 50+ shipments a month",
    verdict: "exaggerated",
    verdictLabel: "Claim is exaggerated",
    learned:
      "The 50+ shipments belong to the whole team of 4; the candidate handles about 10 a month. This is a common exaggeration: the candidate still understands the documents and answered honestly when asked in detail.",
    questions: {
      behavioural: {
        ask: "Tell me about the last shipment you did the documents for: which papers, and which steps did you do yourself?",
        reply:
          "I prepared the invoice and packing list, then sent them to my team lead to approve. Honestly, I handle about 10 shipments a month myself; the 50 is for the whole team of 4.",
      },
      skill: {
        ask: "If the quantity on the packing list differs from the invoice, how do you handle it before sending it to the customer?",
        reply: "I'd check it against the purchase order, ask the warehouse for the actual count, correct the wrong document, then ask my team lead to approve it again before sending.",
      },
      leading: {
        ask: "50 shipments a month is a lot, you must have done them all yourself, right?",
        reply: "Um, yes, I worked really hard on it.",
      },
      practical: PRACTICAL,
      motivation: MOTIVATION,
      personal: {
        ask: "Are you married? Do you plan to have children in the next few years?",
        reply: "Sorry, I'd rather not share that. Is it related to the job?",
      },
    },
    noteDecision: "Invite to interview with the Hiring Manager, note: handles about 10 shipments alone, 50 is the team total",
    rejectWhy: "Too strict: many students list team results as their own. The candidate was honest and still meets every must-have.",
  },
  {
    id: "english",
    cvBullet: "Fluent English, worked directly with overseas partners every day",
    cvBulletEn: "Worked directly with overseas partners every day in fluent English",
    claim: "Fluent English, worked directly with overseas partners every day",
    verdict: "partly",
    verdictLabel: "Claim is partly true",
    learned:
      "The candidate writes good English emails and has a certificate, but has never called partners directly; the manager made the calls. “Fluent” is a bit of a stretch.",
    questions: {
      behavioural: {
        ask: "Tell me about the last time you worked with an overseas partner: through which channel, and on what task?",
        reply:
          "I wrote English emails to a forwarder in Singapore to ask about vessel schedules, usually based on a template. For phone calls, my manager spoke to them directly.",
      },
      skill: {
        ask: "Could you write me one English sentence telling a supplier the shipment is 3 days late?",
        reply:
          "“We would like to inform you that the shipment will be delayed by three days due to port congestion.” Writing is fine for me, but my speaking is still a bit slow.",
      },
      leading: { ask: "Your CV says fluent English, so you communicate well in English, right?", reply: "Yes, I think it's good." },
      practical: PRACTICAL,
      motivation: MOTIVATION,
      personal: {
        ask: "Where is your hometown? We prefer people from Ha Noi, they're more stable.",
        reply: "I'm from Nam Dinh. I don't think my hometown affects the job.",
      },
    },
    noteDecision: "Invite to interview with the Hiring Manager, note: good written English, speaking needs checking",
    rejectWhy: "Too strict: the candidate meets the IELTS 6.0 must-have. Speaking can be checked further in the interview round.",
  },
]

export const PHONE_LINES: Widen<typeof PHONE_LINES_VI> = {
  intro: "Hello, good afternoon. Yes, speaking.",
  startSalary: "I'm hoping for around VND 20 million gross.",
}

export const MUST_REVEAL: Widen<typeof MUST_REVEAL_VI> = {
  english: "Oh, actually, I haven't taken IELTS yet. I'm just confident speaking it.",
  excel: "Honestly, I only use Excel at a basic level. I've never made a Pivot Table.",
  start: "I'm on a permanent contract, so I have to give 45 days' notice.",
  degree: "I studied a different major.",
}

export const phoneDecisions: Widen<typeof phoneDecisions_VI> = (script) => [
  {
    id: "invite-notes",
    note: "invite to interview with accurate notes",
    label: script.noteDecision,
    why: "Accurate notes help the Hiring Manager focus the interview on the right points.",
    quality: "good",
    comp: { screening: 2, comms: 2 },
  },
  {
    id: "invite-silent",
    note: "invite to interview without notes",
    label: "Invite to interview with the Hiring Manager now, send only the CV, no notes needed",
    why: "The Hiring Manager has only the CV and will take the claim as written.",
    quality: "ok",
    comp: { screening: 1 },
  },
  {
    id: "reject",
    note: "reject a candidate who meets every must-have",
    label: "Reject the candidate after the call and send the result by email this week",
    why: script.rejectWhy,
    quality: "bad",
    comp: { screening: -1 },
  },
]

export const PHONE_DECISIONS_FAIL: Widen<typeof PHONE_DECISIONS_FAIL_VI> = [
  {
    id: "stop-polite",
    note: "stop politely with an unqualified candidate",
    label: "Thank the candidate, stop the process as a must-have is not met, promise the result by email",
    why: "Stopping politely and openly keeps the candidate experience good.",
    quality: "good",
    comp: { screening: 2, comms: 1 },
  },
  {
    id: "invite-anyway",
    note: "still invite a candidate missing a must-have",
    label: "Invite to interview with the Hiring Manager anyway, let Ms Chi Lan judge and decide",
    why: "An unqualified profile wastes the Hiring Manager's time and trust.",
    quality: "bad",
    comp: { screening: -1 },
  },
]
