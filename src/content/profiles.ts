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

const FAMILY = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô"]
const MIDDLE = ["Minh", "Thu", "Gia", "Thanh", "Hải", "Ngọc", "Quốc", "Thảo", "Đức", "Khánh"]
const GIVEN = ["Anh", "Linh", "Huy", "Trang", "Nam", "Hà", "Long", "My", "Phúc", "Vy", "Tùng", "Yến"]

// [title, min years, max years, weight]
const TITLES: [string, number, number, number][] = [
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
]
const ENGLISH = ["IELTS 6.0", "IELTS 6.5", "IELTS 7.0", "IELTS 7.5", "tiếng Anh giao tiếp", "TOEIC 650", ""]
const SKILLS = ["Excel", "Pivot Table", "VLOOKUP", "Incoterms", "C/O", "SAP", "Power BI", "CRM", "MISA"]
const CITIES = ["Hà Nội", "Hà Nội", "Hà Nội", "Bắc Ninh", "Hải Phòng", "TP.HCM"]

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function build(): Profile[] {
  const r = rng(441)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const totalW = TITLES.reduce((s, t) => s + t[3], 0)
  const names = new Set<string>()
  const out: Profile[] = []
  for (let i = 0; out.length < 80 && i < 400; i++) {
    const name = `${pick(FAMILY)} ${pick(MIDDLE)} ${pick(GIVEN)}`
    if (names.has(name)) continue
    names.add(name)
    let w = r() * totalW
    const t = TITLES.find((x) => (w -= x[3]) < 0) ?? TITLES[0]
    const years = t[1] + Math.floor(r() * (t[2] - t[1] + 1))
    const trade = /xuất nhập khẩu|Import|Logistics|Purchasing/.test(t[0])
    const skills = SKILLS.filter((s) => r() < (trade && /Excel|Incoterms|C\/O|Pivot|VLOOKUP/.test(s) ? 0.5 : 0.18))
    out.push({ id: `p${out.length + 1}`, name, title: t[0], years, english: pick(ENGLISH), skills, city: pick(CITIES) })
  }
  return out
}

export const PROFILES = build()

export const profileLine = (p: Profile) =>
  [p.title, `${p.years} năm kinh nghiệm`, p.english, p.skills.join(", "), p.city].filter(Boolean).join(", ")
