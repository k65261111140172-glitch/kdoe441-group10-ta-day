import type { Widen } from "@/i18n/localized"
import type { ARCHETYPES_VI, CV_TEXT_VI, NAME_POOL_VI, REJECT_REASONS_VI } from "../screening"

// English text of src/content/screening.ts. Same keys, ids and numbers; only the words differ.

export const NAME_POOL: Widen<typeof NAME_POOL_VI> = [
  "Nguyen Minh Anh", "Tran Thu Ha", "Le Quang Huy", "Pham Ngoc Linh", "Hoang Duc Minh",
  "Vu Khanh Ly", "Do Thanh Tung", "Bui Phuong Thao", "Dang Hai Nam", "Ngo Bao Chau Anh",
  "Phan Gia Bao", "Trinh Mai Phuong", "Ly Hoang Long", "Dinh Thuy Duong", "Mac Tuan Kiet",
  "Ta Dieu Linh", "Cao Minh Khoi", "Kieu Ngoc Han",
]

export const ARCHETYPES: Widen<typeof ARCHETYPES_VI> = [
  {
    id: "polished",
    label: "Polished CV, high IELTS",
    ats: [86, 91],
    layout: "polished",
    misses: "seeded",
    lesson: "Impressive CV and IELTS 7.5, but it misses one must-have.",
  },
  {
    id: "buzzword",
    label: "Buzzword-heavy CV",
    ats: [90, 95],
    layout: "standard",
    misses: ["english"],
    lesson: "The ATS scores it high for its keywords, but there is no IELTS certificate.",
  },
  {
    id: "plain",
    label: "Plain CV, meets every must-have",
    ats: [68, 74],
    layout: "plain",
    misses: [],
    lesson: "Lowest ATS score, but it meets every must-have, so shortlist it.",
  },
  {
    id: "gap",
    label: "CV with a gap, meets the must-haves",
    ats: [72, 78],
    layout: "standard",
    misses: [],
    lesson: "A gap with a clear reason is no reason to reject.",
  },
  {
    id: "senior",
    label: "Highly experienced (senior) CV",
    ats: [82, 87],
    layout: "standard",
    misses: ["start"],
    lesson: "Needs to give 45 days' notice, so cannot start within 30 days.",
  },
  {
    id: "lowEnglish",
    label: "CV with IELTS below the requirement",
    ats: [76, 82],
    layout: "standard",
    misses: ["english"],
    lesson: "IELTS 5.5 does not meet the 6.0 must-have.",
  },
]

export const REJECT_REASONS: Widen<typeof REJECT_REASONS_VI> = [
  { id: "english", label: "No IELTS 6.0: score below 6.0 or no certificate on the CV", valid: true, must: "english" },
  { id: "excel", label: "No Excel: the CV shows no use of Pivot Table or VLOOKUP", valid: true, must: "excel" },
  { id: "start", label: "Cannot start within 30 days because of a longer notice period", valid: true, must: "start" },
  { id: "degree", label: "No degree in economics, business or logistics as required", valid: true, must: "degree" },
  { id: "gap", label: "The CV has a gap of a few months with no study and no work", valid: false, note: "A gap is not a must-have; rejecting for a gap is easily bias." },
  { id: "ats", label: "Lower ATS match score than the other CVs on the list", valid: false, note: "The ATS score is only a reference, not a reason to reject." },
  { id: "design", label: "Plain CV layout, no colour, no photo, not impressive", valid: false, note: "How a CV looks is not part of the job requirements." },
]

export const CV_TEXT: Widen<typeof CV_TEXT_VI> = {
  english: {
    ielts75: "IELTS 7.5 (2024)",
    noCert: "Fluent English, no certificate",
    ielts65new: "IELTS 6.5 (2025)",
    ielts60: "IELTS 6.0 (2024)",
    ielts65old: "IELTS 6.5 (2021)",
    ielts55: "IELTS 5.5 (2025)",
  },
  availability: {
    notice45: "On an indefinite-term contract, 45 days' notice",
    week1: "Can start in 1 week",
    week2: "Can start in 2 weeks",
    now: "Can start immediately",
  },
  tech: {
    polishedExcel: "Excel (Pivot Table, VLOOKUP), Incoterms 2020, Canva",
    polishedOffice: "PowerPoint, Canva, Word, Incoterms 2020",
    buzzword: "Excel (Pivot Table, VLOOKUP)",
    plain: "Excel (Pivot Table, VLOOKUP), invoice, packing list",
    gap: "Excel (Pivot Table, VLOOKUP), basic Incoterms",
    senior: "Advanced Excel (Pivot, VLOOKUP, Power Query), Incoterms, C/O",
    lowEnglish: "Excel (Pivot Table, VLOOKUP), Incoterms 2020, e-customs declarations",
  },
}
