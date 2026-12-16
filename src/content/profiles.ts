import { derived, localizedFn } from "@/i18n/localized"
import * as EN from "./en/profiles"

// About 80 mock candidate profiles for the Boolean search in Sourcing.
// Fully fictional and deterministic (fixed seed): the same list for every tester.

export interface Profile {
  id: string
  name: string
  title: string
  years: number
  english: string
  skills: string[]
  city: string
}

/**
 * The text pools the profiles are drawn from. Profiles are always drawn with the Vietnamese pools (so
 * the same 80 people in both languages, and the Boolean search matches the same ones); the English
 * profiles take the entry at the same index of the English pools.
 */
export const PROFILE_POOLS_VI = {
  family: ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô"],
  middle: ["Minh", "Thu", "Gia", "Thanh", "Hải", "Ngọc", "Quốc", "Thảo", "Đức", "Khánh"],
  given: ["Anh", "Linh", "Huy", "Trang", "Nam", "Hà", "Long", "My", "Phúc", "Vy", "Tùng", "Yến"],
  // [title, min years, max years, weight]
  titles: [
    ["Import Export Executive", 0, 2, 9],
    ["Nhân viên xuất nhập khẩu", 0, 3, 8],
    ["Thực tập sinh xuất nhập khẩu", 0, 0, 5],
    ["Logistics Coordinator", 1, 3, 7],
    ["Senior Import Export Specialist", 4, 8, 4],
    ["Logistics Manager", 6, 10, 3],
    ["Purchasing Executive", 1, 3, 5],
    ["Sales Executive", 0, 4, 7],
    ["Customer Service Executive", 0, 3, 6],
    ["Kế toán tổng hợp", 1, 5, 5],
    ["Marketing Executive", 0, 3, 5],
  ] as [string, number, number, number][],
  english: ["IELTS 6.0", "IELTS 6.5", "IELTS 7.0", "IELTS 7.5", "tiếng Anh giao tiếp", "TOEIC 650", ""],
  skills: ["Excel", "Pivot Table", "VLOOKUP", "Incoterms", "C/O", "SAP", "Power BI", "CRM", "MISA"],
  cities: ["Hà Nội", "Hà Nội", "Hà Nội", "Bắc Ninh", "Hải Phòng", "TP.HCM"],
}
export type ProfilePools = typeof PROFILE_POOLS_VI

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Draws the profiles with the Vietnamese pools (same draws, same tests) and writes the text of `out` at the drawn indices. */
function build(out: ProfilePools): Profile[] {
  const src = PROFILE_POOLS_VI
  const r = rng(441)
  const pick = (n: number) => Math.floor(r() * n)
  const totalW = src.titles.reduce((s, t) => s + t[3], 0)
  const names = new Set<string>()
  const list: Profile[] = []
  for (let i = 0; list.length < 80 && i < 400; i++) {
    const f = pick(src.family.length)
    const m = pick(src.middle.length)
    const g = pick(src.given.length)
    const name = `${src.family[f]} ${src.middle[m]} ${src.given[g]}`
    if (names.has(name)) continue
    names.add(name)
    let w = r() * totalW
    const ti = Math.max(0, src.titles.findIndex((x) => (w -= x[3]) < 0))
    const t = src.titles[ti]
    const years = t[1] + Math.floor(r() * (t[2] - t[1] + 1))
    const trade = TRADE_TITLE.test(t[0])
    const skills = src.skills.flatMap((s, k) => (r() < (trade && TRADE_SKILL.test(s) ? 0.5 : 0.18) ? [out.skills[k]] : []))
    const e = pick(src.english.length)
    const c = pick(src.cities.length)
    list.push({
      id: `p${list.length + 1}`,
      name: `${out.family[f]} ${out.middle[m]} ${out.given[g]}`,
      title: out.titles[ti][0],
      years,
      english: out.english[e],
      skills,
      city: out.cities[c],
    })
  }
  return list
}

// which titles count as trade roles when drawing skills (unchanged rule)
const TRADE_TITLE = /xuất nhập khẩu|Import|Logistics|Purchasing/
const TRADE_SKILL = /Excel|Incoterms|C\/O|Pivot|VLOOKUP/

/** The Vietnamese profiles: the Boolean search always matches against these (see matchingProfiles). */
const PROFILES_SRC = build(PROFILE_POOLS_VI)
export const PROFILES = derived(PROFILE_POOLS_VI, EN.PROFILE_POOLS, build)

export const profileLine_VI = (p: Profile) =>
  [p.title, `${p.years} năm kinh nghiệm`, p.english, p.skills.join(", "), p.city].filter(Boolean).join(", ")
export const profileLine = localizedFn(profileLine_VI, EN.profileLine)

/**
 * The profiles a Boolean matcher finds, in the language on screen. The match always runs on the
 * Vietnamese profile lines, so the same string finds the same people (and the same count) in both languages.
 */
export function matchingProfiles(match: (line: string) => boolean): Profile[] {
  return PROFILES_SRC.flatMap((p, i) => (match(profileLine_VI(p)) ? [PROFILES[i]] : []))
}

/**
 * Words engine.ts evaluateBoolean() looks for in the Boolean string the player types (lower-cased).
 * The same patterns in both languages: a player may type Vietnamese or English keywords.
 */
export const BOOLEAN_WORDS = {
  role: /xuất nhập khẩu|import|export|logistics|xnk/,
  english: /ielts|tiếng anh|english/,
  narrow: /\b[3-9]\+? ?(years|năm)\b/,
}
