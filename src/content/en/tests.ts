import type { Widen } from "@/i18n/localized"
import type { TEST_QUESTIONS_VI } from "../tests"

// English text of src/content/tests.ts. Same questions, order, option ids and answer keys.

export const TEST_QUESTIONS: Widen<typeof TEST_QUESTIONS_VI> = [
  {
    id: "q1",
    q: "For a new TA, which task takes the most time and effort?",
    type: "single",
    options: [
      { id: "a", label: "Posting job ads on social media", correct: false },
      { id: "b", label: "Screening CVs and finding candidates (sourcing)", correct: true },
      { id: "c", label: "Signing labour contracts with candidates", correct: false },
      { id: "d", label: "Organising team-building activities", correct: false },
    ],
    explain: "According to P04 (Junior TA), CV screening takes the most time and effort.",
  },
  {
    id: "q2",
    q: "Which metric do companies usually use to judge how well a TA is doing?",
    type: "single",
    options: [
      { id: "a", label: "Likes and shares on job posts", correct: false },
      { id: "b", label: "Fulfillment rate against the headcount plan / time-to-fill", correct: true },
      { id: "c", label: "Total number of CVs received each month", correct: false },
      { id: "d", label: "Hours the TA works each week", correct: false },
    ],
    explain: "P02 and P04: the main KPI is headcount hired against the plan (fulfillment rate).",
  },
  {
    id: "q3",
    q: "Which candidate meets ALL the must-have requirements?",
    type: "single",
    case: {
      intro:
        "Hypothetical role: Purchasing Executive. Must-have: university degree, IELTS ≥ 6.0, can use Excel, can start within 30 days. Nice-to-have: IELTS ≥ 7.0.",
      rows: [
        { who: "A", facts: "Candidate A: graduated, IELTS 7.5, can use Excel, on a permanent contract so must give 45 days' notice." },
        { who: "B", facts: "Candidate B: graduated, IELTS 7.0, has not used Excel, can start now." },
        { who: "C", facts: "Candidate C: graduated, IELTS 6.5, can use Excel, can start in 2 weeks." },
        { who: "D", facts: "Candidate D: 2 years left before graduating, IELTS 7.0, can use Excel, can start now." },
      ],
    },
    options: [
      { id: "a", label: "Candidate A", correct: false },
      { id: "b", label: "Candidate B", correct: false },
      { id: "c", label: "Candidate C", correct: true },
      { id: "d", label: "Candidate D", correct: false },
    ],
    explain: "Only C meets every must-have; C misses the nice-to-have (IELTS 7.0), but a nice-to-have is not required.",
  },
  {
    id: "q4",
    q: "Which statements about TA at an FDI company are TRUE? (choose all correct answers)",
    type: "multi",
    options: [
      { id: "a", label: "TA works with department heads to understand hiring needs", correct: true },
      { id: "b", label: "TA only posts job ads and screens CVs", correct: false },
      { id: "c", label: "TA must delete the data of unsuccessful candidates, unless they agree otherwise", correct: true },
      { id: "d", label: "A TA role at an FDI company does not need English", correct: false },
      { id: "e", label: "AI makes recruiters unnecessary", correct: false },
    ],
    explain: "True: (a) and (c). TA is the “connector” (P02); Law 91/2025/QH15, Article 25, on deleting candidate data.",
  },
  {
    id: "q5",
    q: "Which example shows AI SUPPORTING the TA rather than REPLACING them?",
    type: "single",
    options: [
      { id: "a", label: "AI automatically sends an offer to the top-scoring candidate", correct: false },
      { id: "b", label: "The ATS scores how well each CV fits, but the TA still reads every CV", correct: true },
      { id: "c", label: "A chatbot interviews in place of the Hiring Manager and decides who to hire", correct: false },
      { id: "d", label: "The TA does not use any technology tools", correct: false },
    ],
    explain: "P04: the ATS score is only a reference; the TA still has to read and judge.",
  },
]
