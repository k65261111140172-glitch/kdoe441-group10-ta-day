import type { MustKey } from "@/content/company"
import {
  ARCHETYPES,
  BUZZWORDS,
  FORWARDER_POOL,
  MAJOR_POOL,
  NAME_POOL,
  POLISHED_MISS_OPTIONS,
  SCHOOL_POOL,
  type Archetype,
} from "@/content/screening"
import { scriptFor } from "@/content/phone"

// Deterministic CV generator: same tester code → same 6 CVs.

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

export interface CVExperience {
  role: string
  org: string
  period: string
  bullets: string[]
}

export interface CV {
  id: Archetype
  archetype: Archetype
  name: string
  headline: string
  ats: number
  layout: "polished" | "plain" | "standard"
  school: string
  major: string
  grad: string
  gpa: string
  english: string
  availability: string
  summary: string
  experience: CVExperience[]
  skills: string[]
  gap?: string
  expectedSalary?: string
  misses: MustKey[]
}

export function generateCVs(seed: string): CV[] {
  const rnd = mulberry32(hashString(seed || "T00"))
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)]
  const names = shuffle(NAME_POOL, rnd)
  const range = ([a, b]: [number, number]) => a + Math.floor(rnd() * (b - a + 1))
  const polishedMiss = pick(POLISHED_MISS_OPTIONS)
  const buzz = shuffle(BUZZWORDS, rnd)

  // The phone-screen claim of this playthrough appears in every internship,
  // except an Excel claim on a CV whose missing must-have is Excel (that would contradict the CV).
  const claim = scriptFor(seed || "T00")
  const internship = (period: string, noClaim = false): CVExperience => ({
    role: "Thực tập sinh Xuất nhập khẩu",
    org: pick(FORWARDER_POOL),
    period,
    bullets: noClaim
      ? ["Soạn chứng từ xuất nhập khẩu theo hướng dẫn của trưởng nhóm", "Theo dõi booking với hãng tàu và cập nhật trạng thái lô hàng"]
      : [claim.cvBullet, "Theo dõi booking với hãng tàu và cập nhật trạng thái lô hàng"],
  })

  const cvs: CV[] = ARCHETYPES.map((a, i) => {
    const base = {
      id: a.id,
      archetype: a.id,
      name: names[i],
      ats: range(a.ats),
      layout: a.layout,
      school: pick(SCHOOL_POOL),
      major: pick(MAJOR_POOL),
    }
    switch (a.id) {
      case "polished": {
        const missStart = polishedMiss === "start"
        return {
          ...base,
          headline: "Import-Export Coordinator · IELTS 7.5 · Passionate about global trade",
          grad: "2024",
          gpa: "3.6/4.0",
          english: "IELTS 7.5 (2024)",
          availability: missStart
            ? "Đang làm việc, HĐ không xác định thời hạn — cần báo trước 45 ngày"
            : "Có thể nhận việc sau 1 tuần",
          summary:
            "Tốt nghiệp loại Giỏi, từng là trưởng ban đối ngoại CLB Kinh doanh quốc tế. Mong muốn phát triển sự nghiệp trong môi trường đa quốc gia.",
          experience: [
            ...(missStart
              ? [{
                  role: "Nhân viên chứng từ",
                  org: pick(FORWARDER_POOL),
                  period: "09/2024 – nay",
                  bullets: ["Soạn bộ chứng từ xuất khẩu cho khách hàng FDI", "Làm việc với hải quan điện tử"],
                }]
              : []),
            internship("06/2023 – 09/2023", claim.id === "excel" && polishedMiss === "excel"),
          ],
          skills: missStart
            ? ["Excel: Pivot Table, VLOOKUP", "Incoterms 2020", "Canva", "Thuyết trình"]
            : ["PowerPoint", "Canva", "Word", "Incoterms 2020", "Thuyết trình"],
          misses: [polishedMiss],
        }
      }
      case "buzzword":
        return {
          ...base,
          headline: `${cap(buzz[0])} & ${buzz[1]} logistics talent with a ${buzz[2]} mindset`,
          grad: "2025",
          gpa: "3.2/4.0",
          english: "Tiếng Anh lưu loát (chưa có chứng chỉ)",
          availability: "Nhận việc ngay",
          summary: `A ${buzz[3]}, ${buzz[4]} and ${buzz[5]} team player who creates synergy, drives results and embraces a growth mindset in every ${buzz[6]} project.`,
          experience: [internship("01/2025 – 04/2025")],
          skills: ["Excel: Pivot Table, VLOOKUP", "Data-driven", "Agile", "Synergy building", "Leadership", "Teamwork"],
          misses: ["english"],
        }
      case "plain":
        return {
          ...base,
          headline: `Cử nhân ${base.major}`,
          grad: "2025",
          gpa: "3.1/4.0",
          english: "IELTS 6.5 (2025)",
          availability: "Nhận việc sau 2 tuần",
          summary: "Muốn làm công việc xuất nhập khẩu tại doanh nghiệp FDI.",
          experience: [internship("06/2024 – 09/2024")],
          skills: ["Excel: Pivot Table, VLOOKUP", "Soạn invoice, packing list"],
          misses: [],
        }
      case "gap":
        return {
          ...base,
          headline: "Nhân viên xuất nhập khẩu (entry-level)",
          grad: "2023",
          gpa: "3.3/4.0",
          english: "IELTS 6.0 (2024)",
          availability: "Nhận việc ngay",
          summary: "Cẩn thận với chứng từ, thích làm việc với số liệu.",
          experience: [internship("09/2023 – 12/2023")],
          gap: "03/2024 – 11/2024: nghỉ để chăm sóc người thân bị ốm",
          skills: ["Excel: Pivot Table, VLOOKUP", "Incoterms cơ bản", "Google Sheets"],
          misses: [],
        }
      case "senior":
        return {
          ...base,
          headline: "Import-Export Supervisor · 5 năm kinh nghiệm",
          grad: "2020",
          gpa: "3.0/4.0",
          english: "IELTS 6.5 (2021)",
          availability: "Đang làm việc, HĐ không xác định thời hạn — cần báo trước 45 ngày",
          summary: "5 năm trong ngành giao nhận, quản lý nhóm 4 nhân viên chứng từ.",
          experience: [
            {
              role: "Import-Export Supervisor",
              org: pick(FORWARDER_POOL),
              period: "2021 – nay",
              bullets: ["Quản lý nhóm 4 người", "Làm việc trực tiếp với hải quan và hãng tàu"],
            },
            internship("2020"),
          ],
          skills: ["Excel nâng cao (Pivot, VLOOKUP, Power Query)", "Incoterms 2020", "C/O", "Quản lý nhóm"],
          expectedSalary: "Mong muốn: 25 triệu gross",
          misses: ["start"],
        }
      case "lowEnglish":
      default:
        return {
          ...base,
          headline: "Nhân viên xuất nhập khẩu",
          grad: "2025",
          gpa: "3.4/4.0",
          english: "IELTS 5.5 (2025)",
          availability: "Nhận việc ngay",
          summary: "Nắm vững Incoterms và quy trình thông quan, đã tự làm tờ khai mẫu.",
          experience: [internship("06/2024 – 12/2024")],
          skills: ["Excel: Pivot Table, VLOOKUP", "Incoterms 2020", "Khai báo hải quan điện tử"],
          misses: ["english"],
        }
    }
  })

  return shuffle(cvs, rnd)
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
