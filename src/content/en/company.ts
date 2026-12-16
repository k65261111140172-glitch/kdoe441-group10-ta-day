import type { Widen } from "@/i18n/localized"
import type { COMPANY_VI, MUST_HAVES_VI, NICE_TO_HAVES_VI, OLD_JD_VI, PEOPLE_VI, PLAN_VI, ROLE_VI } from "../company"

// English text of src/content/company.ts. Same keys, ids, seeds and numbers; only the words differ.

export const COMPANY: Widen<typeof COMPANY_VI> = {
  name: "Lumora Vietnam",
  full: "Lumora Vietnam Co., Ltd. (fictional)",
  desc: "An FDI company that makes smart home devices, with an office in Ha Noi, working with suppliers in South Korea and Singapore.",
}

export const PEOPLE: Widen<typeof PEOPLE_VI> = {
  hm: { name: "Ms Chi Lan", role: "Supply Chain Manager, Hiring Manager", seed: "Chi Lan - Hiring Manager", bg: "teal" },
  lead: { name: "Mr Quan", role: "TA Lead, your direct manager", seed: "Quan - TA Lead", bg: "amber" },
  cb: { name: "Ms Hanh", role: "C&B Specialist", seed: "Hanh - C&B", bg: "teal" },
  cancel: { name: "Pham Gia Han", role: "Customer Service Executive candidate", seed: "Gia Han - Candidate", bg: "amber" },
}

export const ROLE: Widen<typeof ROLE_VI> = {
  title: "Import-Export Executive",
  vi: "Import-export staff",
  level: "Staff, entry-level (0 to 1 year of experience)",
  why: "The current employee is leaving, and the Q1 order peak is coming, so this role directly affects revenue.",
}

export const MUST_HAVES: Widen<typeof MUST_HAVES_VI> = [
  { key: "degree", label: "University degree in economics, business or logistics", origin: "jd" },
  { key: "english", label: "IELTS 6.0 or higher (with certificate)", origin: "jd" },
  { key: "excel", label: "Excel: Pivot Table, VLOOKUP, for the weekly shipment report", origin: "intake-change" },
  { key: "start", label: "Can start within 30 days", origin: "intake-hidden" },
]

export const NICE_TO_HAVES: Widen<typeof NICE_TO_HAVES_VI> = [
  "IELTS 7.0 or higher (a big plus)",
  "Internship at a logistics or import-export company",
  "Knows Incoterms and C/O documents",
]

export const OLD_JD: Widen<typeof OLD_JD_VI> = {
  must: [
    "University degree in economics, business or logistics",
    "IELTS 6.0 or higher (with certificate)",
    "Knows Incoterms and C/O documents",
  ],
  nice: ["IELTS 7.0 or higher", "Basic office Excel"],
}

export const PLAN: Widen<typeof PLAN_VI> = {
  month: "December",
  planned: 4,
  filledBefore: 2,
  baseLeadTime: 16,
  targetMin: 15,
  targetMax: 20,
  startCx: 4.0,
}
