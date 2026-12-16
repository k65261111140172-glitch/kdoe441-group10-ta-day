import type { MustKey } from "@/content/company"
import {
  ARCHETYPES_VI,
  BUZZWORDS,
  CV_TEXT,
  CV_TEXT_VI,
  FORWARDER_POOL,
  MAJOR_POOL,
  NAME_POOL_VI,
  POLISHED_MISS_OPTIONS,
  SCHOOL_POOL,
  type Archetype,
} from "@/content/screening"
import { PHONE_SCRIPTS_VI, scriptFor } from "@/content/phone"
import type { Lang } from "@/i18n"

// Deterministic CV generator: same tester code → same 6 CVs.
// v1.10: always generated from the Vietnamese content (the same CVs, ATS scores and misses whatever
// the language on screen); localizeCVs() makes the English copy for display.

export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** One entry in Harvard style: organisation (bold) and location on one line, role (italic) and dates on the next. */
export interface CVEntry {
  org: string
  location: string
  role: string
  dates: string
  bullets: string[]
}

export interface CV {
  id: Archetype
  archetype: Archetype
  name: string
  /** PersonAvatar seed, from the generated name: the same face in both languages */
  avatar: string
  /** one line for the ATS card (not printed on the CV) */
  headline: string
  ats: number
  layout: "polished" | "plain" | "standard"
  /** "Thang Long City, Vietnam, name@example.com" */
  contact: string
  education: CVEntry[]
  experience: CVEntry[]
  activities: CVEntry[]
  /** Skills & Interests lines, e.g. ["Languages", "English (IELTS 6.5), Vietnamese (native)"] */
  skills: [string, string][]
  /** Vietnamese summaries for the game UI (phone screen aside) */
  english: string
  availability: string
  tech: string
  misses: MustKey[]
}

const CITY = "Thang Long City"

/** "Nguyễn Minh Anh" → "Nguyen Minh Anh" (how Vietnamese names are written in English). */
export function stripDiacritics(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0111/g, "d")
    .replace(/\u0110/g, "D")
}

/** Lowercase ASCII email from a Vietnamese name: "Nguyễn Minh Anh" → "minhanh.nguyen@example.com". */
function emailFor(name: string) {
  const ascii = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0111\u0110]/g, "d")
    .toLowerCase()
    .split(/\s+/)
  return `${ascii.slice(1).join("")}.${ascii[0]}@example.com`
}

export function generateCVs(seed: string): CV[] {
  const rnd = mulberry32(hashString(seed || "T00"))
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)]
  const names = shuffle(NAME_POOL_VI, rnd)
  const range = ([a, b]: [number, number]) => a + Math.floor(rnd() * (b - a + 1))
  const polishedMiss = pick(POLISHED_MISS_OPTIONS)
  const buzz = shuffle(BUZZWORDS, rnd)

  // The phone-screen claim of this playthrough appears in every internship,
  // except an Excel claim on a CV whose missing must-have is Excel (that would contradict the CV).
  const claimId = scriptFor(seed || "T00").id
  const claim = PHONE_SCRIPTS_VI.find((s) => s.id === claimId)!
  const internship = (dates: string, noClaim = false): CVEntry => ({
    org: pick(FORWARDER_POOL),
    location: CITY,
    role: "Import-Export Intern",
    dates,
    bullets: noClaim
      ? ["Prepared export document sets under the team lead's guidance", "Tracked bookings with 3 shipping lines and updated shipment status daily"]
      : [claim.cvBulletEn, "Tracked bookings with 3 shipping lines and updated shipment status daily"],
  })
  const school = (degree: string, honours: string, dates: string, bullets: string[]): CVEntry => ({
    org: pick(SCHOOL_POOL),
    location: CITY,
    role: `${degree}, ${honours}`,
    dates,
    bullets,
  })

  const cvs: CV[] = ARCHETYPES_VI.map((a, i) => {
    const name = names[i]
    const base = {
      id: a.id,
      archetype: a.id,
      name,
      avatar: `${name} - Candidate`,
      ats: range(a.ats),
      layout: a.layout,
      contact: `${CITY}, Vietnam, ${emailFor(name)}`,
    }
    const major = pick(MAJOR_POOL)
    switch (a.id) {
      case "polished": {
        const missStart = polishedMiss === "start"
        const tech = missStart ? CV_TEXT_VI.tech.polishedExcel : CV_TEXT_VI.tech.polishedOffice
        return {
          ...base,
          headline: "Import-Export Coordinator, IELTS 7.5, passionate about global trade",
          education: [school(major, "GPA 3.6/4.0, graduated with distinction", "Jun 2024", ["IELTS 7.5 (2024)", "Coursework: International Trade, Customs Procedures, Incoterms"])],
          experience: [
            ...(missStart
              ? [{ org: pick(FORWARDER_POOL), location: CITY, role: "Documentation Officer", dates: "Sep 2024 – Present", bullets: ["Prepare export document sets for 6 FDI clients", "File e-customs declarations for 30+ shipments a month"] }]
              : []),
            internship("Jun 2023 – Sep 2023", claim.id === "excel" && polishedMiss === "excel"),
          ],
          activities: [
            {
              org: "International Business Club",
              location: CITY,
              role: "Head of External Relations",
              dates: "2022 – 2023",
              bullets: ["Secured 4 corporate sponsors for the annual trade fair, raising 60 million VND", "Led a team of 8 to run 3 networking events with 300+ attendees"],
            },
          ],
          skills: [
            ["Languages", "English (IELTS 7.5), Vietnamese (native)"],
            ["Technical", tech],
            ["Availability", missStart ? "Employed on an indefinite contract, 45 days' notice required" : "Available in 1 week"],
            ["Interests", "Public speaking, travel photography"],
          ],
          english: CV_TEXT_VI.english.ielts75,
          availability: missStart ? CV_TEXT_VI.availability.notice45 : CV_TEXT_VI.availability.week1,
          tech,
          misses: [polishedMiss],
        }
      }
      case "buzzword":
        return {
          ...base,
          headline: `${cap(buzz[0])} and ${buzz[1]} logistics talent with a ${buzz[2]} mindset`,
          education: [school(major, "GPA 3.2/4.0", "Jun 2025", ["Fluent English (no certificate)"])],
          experience: [internship("Jan 2025 – Apr 2025")],
          activities: [
            {
              org: "Youth Volunteer Network",
              location: CITY,
              role: "Member",
              dates: "2023 – 2024",
              bullets: [`Championed a ${buzz[3]}, ${buzz[4]} culture that drives synergy`, `Embraced a ${buzz[5]} approach in every ${buzz[6]} project`],
            },
          ],
          skills: [
            ["Languages", "Fluent English (no certificate), Vietnamese (native)"],
            ["Technical", "Excel (Pivot Table, VLOOKUP)"],
            ["Strengths", "Data-driven, agile, synergy building, leadership, teamwork"],
            ["Availability", "Available immediately"],
          ],
          english: CV_TEXT_VI.english.noCert,
          availability: CV_TEXT_VI.availability.now,
          tech: CV_TEXT_VI.tech.buzzword,
          misses: ["english"],
        }
      case "plain":
        return {
          ...base,
          headline: major.replace(/^B\.\w+\. in /, "Graduate in "),
          education: [school(major, "GPA 3.1/4.0", "Jun 2025", ["IELTS 6.5 (2025)"])],
          experience: [internship("Jun 2024 – Sep 2024")],
          activities: [],
          skills: [
            ["Languages", "English (IELTS 6.5), Vietnamese (native)"],
            ["Technical", "Excel (Pivot Table, VLOOKUP), invoices and packing lists"],
            ["Availability", "Available in 2 weeks"],
          ],
          english: CV_TEXT_VI.english.ielts65new,
          availability: CV_TEXT_VI.availability.week2,
          tech: CV_TEXT_VI.tech.plain,
          misses: [],
        }
      case "gap":
        return {
          ...base,
          headline: "Entry-level import-export officer",
          education: [school(major, "GPA 3.3/4.0", "Jun 2023", ["IELTS 6.0 (2024)"])],
          experience: [
            { org: "Career break", location: CITY, role: "Family care", dates: "Mar 2024 – Nov 2024", bullets: ["Cared full time for a family member during an illness", "Completed an online Excel course (Pivot Table, VLOOKUP) with a final score of 92/100"] },
            internship("Sep 2023 – Dec 2023"),
          ],
          activities: [
            { org: "Logistics Student Club", location: CITY, role: "Member", dates: "2021 – 2023", bullets: ["Organised 2 port visits for 40 students", "Wrote 5 short guides on export documents for new members"] },
          ],
          skills: [
            ["Languages", "English (IELTS 6.0), Vietnamese (native)"],
            ["Technical", "Excel (Pivot Table, VLOOKUP), basic Incoterms, Google Sheets"],
            ["Availability", "Available immediately"],
          ],
          english: CV_TEXT_VI.english.ielts60,
          availability: CV_TEXT_VI.availability.now,
          tech: CV_TEXT_VI.tech.gap,
          misses: [],
        }
      case "senior":
        return {
          ...base,
          headline: "Import-Export Supervisor, 5 years of experience",
          education: [school(major, "GPA 3.0/4.0", "Jun 2020", ["IELTS 6.5 (2021)"])],
          experience: [
            {
              org: pick(FORWARDER_POOL),
              location: CITY,
              role: "Import-Export Supervisor",
              dates: "2021 – Present",
              bullets: ["Lead a team of 4 documentation staff handling 120 shipments a month", "Cut customs clearance time from 3 days to 2 with a standard document checklist"],
            },
            internship("Jan 2020 – Jun 2020"),
          ],
          activities: [
            { org: "Logistics Student Club", location: CITY, role: "Volunteer Mentor", dates: "2022 – Present", bullets: ["Coach 10 students a year on customs procedures", "Run 2 mock-interview sessions each semester"] },
          ],
          skills: [
            ["Languages", "English (IELTS 6.5), Vietnamese (native)"],
            ["Technical", "Advanced Excel (Pivot Table, VLOOKUP, Power Query), Incoterms 2020, C/O"],
            ["Availability", "Employed on an indefinite contract, 45 days' notice required"],
            ["Salary expectation", "25 million VND gross per month"],
          ],
          english: CV_TEXT_VI.english.ielts65old,
          availability: CV_TEXT_VI.availability.notice45,
          tech: CV_TEXT_VI.tech.senior,
          misses: ["start"],
        }
      case "lowEnglish":
      default:
        return {
          ...base,
          headline: "Import-export officer, customs procedures",
          education: [school(major, "GPA 3.4/4.0", "Jun 2025", ["IELTS 5.5 (2025)"])],
          experience: [internship("Jun 2024 – Dec 2024")],
          activities: [
            { org: "Faculty Academic Club", location: CITY, role: "Member", dates: "2023 – 2024", bullets: ["Built a mock customs declaration set used in 2 student workshops", "Presented Incoterms 2020 changes to 60 classmates"] },
          ],
          skills: [
            ["Languages", "English (IELTS 5.5), Vietnamese (native)"],
            ["Technical", "Excel (Pivot Table, VLOOKUP), Incoterms 2020, e-customs declaration"],
            ["Availability", "Available immediately"],
          ],
          english: CV_TEXT_VI.english.ielts55,
          availability: CV_TEXT_VI.availability.now,
          tech: CV_TEXT_VI.tech.lowEnglish,
          misses: ["english"],
        }
    }
  })

  return shuffle(cvs, rnd)
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

type CvTextGroup = keyof typeof CV_TEXT_VI

/** The English entry with the same key as a Vietnamese summary written by generateCVs (unknown text is kept). */
function swapText(group: CvTextGroup, text: string) {
  const vi: Record<string, string> = CV_TEXT_VI[group]
  const en: Record<string, string> = CV_TEXT[group]
  const key = Object.keys(vi).find((k) => vi[k] === text)
  return key ? en[key] : text
}

/**
 * The CVs as shown in the language on screen. Vietnamese: the generated CVs themselves. English: copies
 * with the name written without diacritics and the summaries in English. Ids, ATS scores, misses and the
 * CV document (already in English) are untouched, so scoring is the same in both languages.
 * Call it with `getLang()` / `useLang()` so CV_TEXT reads the same language.
 */
export function localizeCVs(cvs: CV[], lang: Lang): CV[] {
  if (lang !== "en") return cvs
  return cvs.map((cv) => ({
    ...cv,
    name: stripDiacritics(cv.name),
    english: swapText("english", cv.english),
    availability: swapText("availability", cv.availability),
    tech: swapText("tech", cv.tech),
    // English text has no en dash: "Sep 2023 – Dec 2023" reads "Sep 2023 to Dec 2023" (display only, nothing reads dates)
    education: cv.education.map(enDates),
    experience: cv.experience.map(enDates),
    activities: cv.activities.map(enDates),
  }))
}
const enDates = (e: CVEntry): CVEntry => ({ ...e, dates: e.dates.replace(/\s*\u2013\s*/g, " to ") })
