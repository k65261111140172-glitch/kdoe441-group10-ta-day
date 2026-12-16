import type { Widen } from "@/i18n/localized"
import type { COMPETENCIES_VI } from "../competencies"

// English text of src/content/competencies.ts. Same keys and order; `name` is the framework name in
// both languages, `vi` holds the short plain-language explanation.

export const COMPETENCIES: Widen<typeof COMPETENCIES_VI> = [
  {
    key: "sourcing",
    name: "Multi-Channel Talent Sourcing",
    vi: "Finding candidates on many channels",
    actions: [
      "Pick 1 real FDI job ad, list 5 channels where you could post or search, and guess which one brings the best-fit candidates. Then ask a TA if you guessed right.",
      "Practise writing 3 Boolean strings (AND, OR, NOT, quotation marks) for 3 different roles and try them on LinkedIn to see how the number of results changes.",
    ],
  },
  {
    key: "screening",
    name: "Candidate Screening, Assessment & Selection",
    vi: "Screening, assessing and choosing candidates",
    actions: [
      "Take 3 real JDs and split each one into must-haves and nice-to-haves in a 2-column table.",
      "Write 5 behavioural interview questions using STAR (Situation, Task, Action, Result) and practise asking them with a friend.",
    ],
  },
  {
    key: "coordination",
    name: "Recruitment Coordination",
    vi: "Keeping the hiring process running",
    actions: [
      "Plan a hypothetical interview schedule for 3 candidates and 2 interviewers in Google Calendar, with a backup plan if someone cancels.",
      "Draft 2 message templates: an interview reminder and a request to reschedule, polite and short.",
    ],
  },
  {
    key: "workforce",
    name: "Workforce Planning & Headcount Fulfillment",
    vi: "Planning staff needs and filling headcount",
    actions: [
      "Look up headcount plan, fulfillment rate and time-to-fill, then work out a fulfillment rate yourself with hypothetical numbers.",
      "Read about the notice period for resigning in the Labour Code 2019 and explain why it affects a candidate's start date.",
    ],
  },
  {
    key: "analytics",
    name: "Recruitment Analytics & Reporting",
    vi: "Analysing and reporting hiring data",
    actions: [
      "Build a Google Sheets table of a hiring funnel (applied → screened → interviewed → offer → hired) and work out the conversion rate between stages.",
      "Learn basic Pivot Tables and make a 1-page report from that funnel table.",
    ],
  },
  {
    key: "tech",
    name: "Recruitment Technology",
    vi: "Hiring technology (ATS, search tools)",
    actions: [
      "Watch a free ATS demo video and note 3 things the ATS does well and 3 things a person still needs to check.",
      "Try the advanced search filters on LinkedIn or TopCV with a Boolean string you wrote yourself.",
    ],
  },
  {
    key: "hmPartner",
    name: "Hiring Manager Partnership",
    vi: "Working with the Hiring Manager",
    actions: [
      "Practise intake: for a real JD, write 6 questions for the Hiring Manager, then pick the 3 most important and explain why.",
      "Role-play: a friend plays a Hiring Manager who “needs someone now”, and you answer with numbers and suggest a solution.",
    ],
  },
  {
    key: "branding",
    name: "Employer Branding & Candidate Experience",
    vi: "Employer brand and candidate experience",
    actions: [
      "Apply to (or read reviews of) the hiring process at 2 companies and note what made you feel respected or not respected.",
      "Rewrite a candidate rejection email so it is respectful, specific and short.",
    ],
  },
  {
    key: "law",
    name: "Labour Law & Data Protection",
    vi: "Labour law and personal data protection",
    actions: [
      "Read Article 25 of the Labour Code 2019 (probation period) and sum it up in 5 lines.",
      "Read Article 25 of the Personal Data Protection Law 91/2025/QH15 and list what TA must do with the profiles of unsuccessful candidates.",
    ],
  },
  {
    key: "comms",
    name: "Cross-Cultural & Multi-Level Communication",
    vi: "Communicating across cultures and levels",
    actions: [
      "Write a short email in English to a “Hiring Manager” with a hiring progress update, and ask someone with strong English for feedback.",
      "Practise presenting one problem in 60 seconds to 2 audiences: a senior manager and a candidate.",
    ],
  },
  {
    key: "rigor",
    name: "Operational Rigor, Time Management & Resilience",
    vi: "Discipline, time management and staying power",
    actions: [
      "Use a daily checklist for 1 week: your top 3 priorities, which tasks are urgent and which are important.",
      "Write down a recent time when work piled up on you and how you would handle it differently.",
    ],
  },
]
