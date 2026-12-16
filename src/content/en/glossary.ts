import type { Widen } from "@/i18n/localized"
import type { BOOLEAN_OPERATORS_VI, GLOSSARY_VI, TERM_CARDS_VI } from "../glossary"

// English text of src/content/glossary.ts. Same term keys; only the words differ.

export const GLOSSARY: Widen<typeof GLOSSARY_VI> = {
  ta: {
    term: "TA (Talent Acquisition)",
    short: "TA",
    text: "The person or team that finds, screens and hires staff for the company. In this game, you are the TA Executive.",
  },
  hiringManager: {
    term: "Hiring Manager",
    short: "Hiring Manager",
    text: "The direct manager of the role being filled, here Ms Chi Lan. She makes the final call on whether to hire a candidate.",
  },
  intake: {
    term: "Intake",
    short: "Intake",
    text: "The first meeting between TA and the Hiring Manager to agree who to hire, by when and at what salary.",
  },
  jd: {
    term: "JD (Job Description)",
    short: "JD",
    text: "The job description: the tasks and what is required of candidates. An old JD may no longer match the real need.",
  },
  mustHave: {
    term: "Must-have, nice-to-have",
    short: "Must-have",
    text: "A must-have is required: miss one and the candidate is rejected. A nice-to-have is a bonus; without it, the candidate can still be hired.",
  },
  sourcing: {
    term: "Sourcing",
    short: "Sourcing",
    text: "Finding and attracting suitable candidates into the pipeline before screening, by posting jobs and actively searching for profiles.",
  },
  channel: {
    term: "Recruiting channel",
    short: "Recruiting channel",
    text: "Where you find candidates: LinkedIn, TopCV, Facebook groups, universities, employee referrals. Each channel is strong for a certain type of candidate.",
  },
  boolean: {
    term: "Boolean",
    short: "Boolean",
    text: "Boolean is a way to combine keywords to search and filter profiles faster on recruiting platforms, narrowing the results to profiles that fit the requirements.",
  },
  pipeline: {
    term: "Pipeline",
    short: "Pipeline",
    text: "All the candidates you are tracking for this role, at every stage. The number is in the top bar.",
  },
  ats: {
    term: "ATS (Applicant Tracking System)",
    short: "ATS",
    text: "Software that stores CVs and tracks candidates through each stage, like the kanban board in the CV screening step.",
  },
  matchPercent: {
    term: "Match %",
    short: "Match %",
    text: "A score the ATS gives by how many keywords a CV shares with the JD. It does not measure real ability; use it only as a reference.",
  },
  shortlist: {
    term: "Shortlist",
    short: "Shortlist",
    text: "A short list of the profiles that meet every must-have and move on to the next round.",
  },
  phoneScreen: {
    term: "Phone screen",
    short: "Phone screen",
    text: "A short call of about 15 minutes to check the CV details before inviting the candidate to interview with the Hiring Manager.",
  },
  leadTime: {
    term: "Time-to-fill, lead time",
    short: "Lead time",
    text: "The number of days from opening a role to the candidate accepting the offer. Staff-level roles usually take 15 to 20 days.",
  },
  cx: {
    term: "Candidate experience (CX)",
    short: "Candidate experience",
    text: "How candidates feel about the way the company treats them, even when they are rejected. The game scores it from 1 to 5.",
  },
  offer: {
    term: "Offer",
    short: "Offer",
    text: "The formal job offer: salary, start date, probation period and other terms.",
  },
  band: {
    term: "Salary band",
    short: "Salary band",
    text: "The lowest and highest salary the company has approved for the role. In this game: VND 12 to 15 million gross per month (hypothetical).",
  },
  probation: {
    term: "Probation",
    short: "Probation",
    text: "The first period, when both sides assess each other. The law allows up to 60 days for roles that require a college degree or higher.",
  },
  fulfillment: {
    term: "Fulfillment rate",
    short: "Fulfillment rate",
    text: "The number of roles filled divided by the number of roles planned. This is the main KPI for TA.",
  },
  conversion: {
    term: "Conversion",
    short: "Conversion",
    text: "The share of candidates who move from one stage to the next. A low rate shows which stage is \"losing\" the most people.",
  },
}

export const BOOLEAN_OPERATORS: Widen<typeof BOOLEAN_OPERATORS_VI> = [
  { op: "AND", meaning: "must have both", example: '"import export" AND IELTS' },
  { op: "OR", meaning: "any one of the words is enough", example: '"import export" OR logistics' },
  { op: "NOT", meaning: "leave out", example: "NOT senior" },
  { op: '" "', meaning: "exact phrase", example: '"import export"' },
  { op: "( )", meaning: "group terms", example: '(IELTS OR "English") AND Excel' },
]

export const TERM_CARDS: Widen<typeof TERM_CARDS_VI> = {
  ta: { def: "The person who finds, screens and hires staff for the company. Today, you are the TA.", ex: "TA asks the Hiring Manager who to hire." },
  hiringManager: { def: "The direct manager of the role being filled, who decides who gets hired.", ex: "Ms Chi Lan is the Hiring Manager." },
  intake: { def: "The first meeting to agree who to hire, by when and at what salary.", ex: "Ask 3 questions in the intake meeting." },
  jd: { def: "The job description: the tasks and what is required of candidates.", ex: "The old JD misses the start-within-30-days need." },
  mustHave: { def: "A required criterion. Miss one and the candidate is rejected. A nice-to-have is only a bonus.", ex: "IELTS 6.0 is a must-have." },
  sourcing: { def: "Finding and attracting suitable candidates into the pipeline before screening.", ex: "Split 10 budget points across the channels." },
  channel: { def: "Where you find candidates, such as LinkedIn, TopCV, universities, referrals.", ex: "TopCV suits fresh graduates." },
  boolean: { def: "A way to combine keywords with AND, OR, NOT to filter profiles more precisely.", ex: 'Excel AND "import export"' },
  pipeline: { def: "All the candidates you are tracking for this role, at every stage.", ex: "Pipeline 24 means you are tracking 24 people." },
  ats: { def: "Software that stores CVs and tracks candidates through each hiring stage.", ex: "Drag CV cards between the ATS columns." },
  matchPercent: { def: "An ATS score based on keywords shared with the JD. It does not measure real ability.", ex: "A 91% match can still lack IELTS." },
  shortlist: { def: "A short list of profiles that meet every must-have and move to the next round.", ex: "Drag qualifying CVs into the Shortlist column." },
  phoneScreen: { def: "A call of about 15 minutes to check the details on the CV.", ex: "Ask the candidate one question in English." },
  leadTime: { def: "The number of days from opening a role to the candidate accepting the offer.", ex: "Staff-level roles usually take 15 to 20 days." },
  cx: { def: "How candidates feel about the way the company treats them, scored 1 to 5.", ex: "Clear scheduling updates raise CX." },
  offer: { def: "The formal job offer: salary, start date, probation.", ex: "Draft an offer for the qualified candidate." },
  band: { def: "The lowest and highest salary approved for the role.", ex: "Salary band: VND 12 to 15 million gross." },
  probation: { def: "The first period, when both sides assess each other. The law allows up to 60 days.", ex: "Choose a 60-day probation." },
  fulfillment: { def: "Roles filled divided by roles planned. The main KPI for TA.", ex: "Filling 3 of 4 roles is 75%." },
  conversion: { def: "The share of candidates who move from one stage to the next.", ex: "10 CVs, 3 people pass the phone screen." },
}
