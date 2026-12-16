import type { Widen } from "@/i18n/localized"
import type { BOOLEAN_OPTIONS_VI, CHANNELS_VI, KEYWORDS_VI } from "../sourcing"

// English text of src/content/sourcing.ts. Same ids, numbers and order; only the words differ.
// Queries and keywords: the Vietnamese ones without diacritics (the search folds diacritics,
// so every query finds exactly the same sample profiles in both languages).

export const CHANNELS: Widen<typeof CHANNELS_VI> = [
  {
    id: "linkedin",
    name: "LinkedIn",
    blurb: "About 4 profiles per point, 45% qualify; good English, few fresh graduates.",
    perPoint: 4,
    quality: 0.45,
    speed: "Medium",
    maxPoints: 5,
    tip: "Good quality for roles that need English, in moderate numbers.",
  },
  {
    id: "topcv",
    name: "TopCV",
    blurb: "About 10 profiles per point, 25% qualify; many CVs, so screening takes time.",
    perPoint: 10,
    quality: 0.25,
    speed: "Fast",
    maxPoints: 5,
    tip: "More CVs = more screening time. CV screening is already the most time-consuming task.",
  },
  {
    id: "facebook",
    name: "Facebook job groups",
    blurb: "About 12 profiles per point, 10% qualify; lots of interest, few meet the requirements.",
    perPoint: 12,
    quality: 0.1,
    speed: "Fast",
    maxPoints: 5,
    tip: "High volume but a low match rate; it is easy to fill the pipeline with CVs that do not qualify.",
  },
  {
    id: "university",
    name: "University partners",
    blurb: "About 5 profiles per point, 40% qualify; fresh graduates who can start right away.",
    perPoint: 5,
    quality: 0.4,
    speed: "Medium",
    maxPoints: 5,
    tip: "A great fit for an entry-level role that needs someone to start within 30 days.",
  },
  {
    id: "referral",
    name: "Employee referrals",
    blurb: "About 2 profiles per point, 60% qualify, max 3 points; few people but fast.",
    perPoint: 2,
    quality: 0.6,
    speed: "Fast",
    maxPoints: 3,
    tip: "Few candidates, but the highest match rate.",
  },
]

export const BOOLEAN_OPTIONS: Widen<typeof BOOLEAN_OPTIONS_VI> = [
  {
    id: "best",
    note: "balanced string with OR, AND and NOT",
    query: '("xuat nhap khau" OR "import export") AND (IELTS OR "tieng Anh") AND Excel NOT (senior OR manager)',
    label: "OR for synonyms, AND for must-haves, NOT to drop senior roles",
    why: "Balanced: OR for synonyms, AND for must-haves, NOT drops manager-level profiles.",
    quality: "good",
    comp: { tech: 3, sourcing: 2 },
  },
  {
    id: "ok",
    note: "correct structure, no seniority filter yet",
    query: '("xuat nhap khau" OR "import export" OR logistics) AND (IELTS OR "tieng Anh")',
    label: "Uses OR and AND, no seniority filter yet",
    why: "The structure is right, but it does not drop senior roles and Excel is missing.",
    quality: "ok",
    comp: { tech: 2, sourcing: 1 },
  },
  {
    id: "broad",
    query: '"xuat nhap khau" OR IELTS OR Excel OR "Ha Noi"',
    label: "All OR",
    why: "Too broad: a single word is enough to match.",
    quality: "bad",
    comp: {},
  },
  {
    id: "narrow",
    query: '"import export" AND logistics AND IELTS AND Excel AND Incoterms AND "5 years"',
    label: "All AND",
    why: "Too narrow: every word is required, and it asks for 5 years of experience.",
    quality: "bad",
    comp: {},
  },
]

export const KEYWORDS: Widen<typeof KEYWORDS_VI> = ["xuat nhap khau", "import export", "IELTS", "Excel", "senior"]
