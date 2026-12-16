import type { Widen } from "@/i18n/localized"
import type { FACTS_VI, SOURCE_DETAILS_VI, SOURCES_VI } from "../facts"

// English text of src/content/facts.ts. Same keys and sources; only the words differ.

export const SOURCES: Widen<typeof SOURCES_VI> = {
  P02: "Interview P02, Senior TA",
  P04: "Interview P04, Junior TA",
  RW: "Robert Walters Vietnam (2025)",
  LC: "Labour Code 2019",
  PDPL: "Personal Data Protection Law No. 91/2025/QH15, Article 25",
  JD: "Job ads collected by the team",
}

export const FACTS: Widen<typeof FACTS_VI> = {
  connector: { text: "TA is the “connector” between the Hiring Manager and candidates.", source: SOURCES.P02 },
  kpiHeadcount: { text: "TA's main KPI is the headcount hired against the plan.", source: SOURCES.P02 },
  leadTime: { text: "Lead time for staff-level roles is usually 15 to 20 days.", source: SOURCES.P02 },
  strictHM: { text: "Hiring Managers can be very strict about their criteria.", source: SOURCES.P02 },
  salaryGap: { text: "When the salary differs from what the candidate expects, TA has to persuade them.", source: SOURCES.P02 },
  probationDropout: { text: "TA tracks the rate of new hires who leave during the first 2 months of probation.", source: SOURCES.P02 },
  screeningTime: { text: "CV screening takes the most time and effort.", source: SOURCES.P04 },
  kpiFulfillment: { text: "TA's KPI is the fulfillment rate.", source: SOURCES.P04 },
  atsReference: { text: "The ATS score is only a reference: 85% is not always better than 75%.", source: SOURCES.P04 },
  candidateSilent: { text: "Candidates may go silent before an interview, or decline after accepting an offer.", source: SOURCES.P04 },
  urgentFirst: { text: "Urgent roles that affect revenue are filled first.", source: SOURCES.P04 },
  coordination: { text: "The biggest pressure for a new TA is working with many departments.", source: SOURCES.P04 },
  offersDeclined: { text: "87% of hiring managers in Vietnam say a candidate has turned down one of their offers.", source: SOURCES.RW },
  probationMax: { text: "Probation is at most 60 days for jobs that need a college degree or higher (Article 25).", source: SOURCES.LC },
  notice: { text: "Employees who resign must give 45 days' notice (indefinite-term contract) or 30 days (12 to 36 month contract).", source: SOURCES.LC },
  dataDelete: { text: "The data of unsuccessful candidates must be deleted, unless the candidate agrees otherwise.", source: SOURCES.PDPL },
  jdEnglish: {
    text: "In the FDI job ads the team collected, one role required at least IELTS 6.0 and another saw IELTS 7.0 as a big plus; entry-level roles asked for 0 to 1 year of experience.",
    source: SOURCES.JD,
  },
}

export const SOURCE_DETAILS: Widen<typeof SOURCE_DETAILS_VI> = [
  { label: SOURCES.P02, detail: "retail, about 10 years of experience, interviewed by the team, anonymised" },
  { label: SOURCES.P04, detail: "logistics, interviewed by the team, anonymised" },
  { label: SOURCES.RW, detail: "the source the team cites for the figure that 87% of hiring managers have had an offer declined" },
  { label: SOURCES.LC, detail: "Article 25 (probation period) and the rules on notice before resigning" },
  { label: SOURCES.PDPL, detail: "Rules on deleting the personal data of unsuccessful candidates" },
  { label: SOURCES.JD, detail: "Entry-level job ads at FDI companies (IELTS requirements, years of experience)" },
]
