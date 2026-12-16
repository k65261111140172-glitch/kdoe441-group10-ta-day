import type { Widen } from "@/i18n/localized"
import type { PROFILE_POOLS_VI, Profile } from "../profiles"

// English text of src/content/profiles.ts. Same order and numbers: the English profile takes the
// entry at the same index, so the 80 people (and who the Boolean search finds) do not change.

export const PROFILE_POOLS: Widen<typeof PROFILE_POOLS_VI> = {
  family: ["Nguyen", "Tran", "Le", "Pham", "Hoang", "Vu", "Dang", "Bui", "Do", "Ngo"],
  middle: ["Minh", "Thu", "Gia", "Thanh", "Hai", "Ngoc", "Quoc", "Thao", "Duc", "Khanh"],
  given: ["Anh", "Linh", "Huy", "Trang", "Nam", "Ha", "Long", "My", "Phuc", "Vy", "Tung", "Yen"],
  // [title, min years, max years, weight]
  titles: [
    ["Import Export Executive", 0, 2, 9],
    ["Import-Export Officer", 0, 3, 8],
    ["Import-Export Intern", 0, 0, 5],
    ["Logistics Coordinator", 1, 3, 7],
    ["Senior Import Export Specialist", 4, 8, 4],
    ["Logistics Manager", 6, 10, 3],
    ["Purchasing Executive", 1, 3, 5],
    ["Sales Executive", 0, 4, 7],
    ["Customer Service Executive", 0, 3, 6],
    ["General Accountant", 1, 5, 5],
    ["Marketing Executive", 0, 3, 5],
  ],
  english: ["IELTS 6.0", "IELTS 6.5", "IELTS 7.0", "IELTS 7.5", "conversational English", "TOEIC 650", ""],
  skills: ["Excel", "Pivot Table", "VLOOKUP", "Incoterms", "C/O", "SAP", "Power BI", "CRM", "MISA"],
  cities: ["Ha Noi", "Ha Noi", "Ha Noi", "Bac Ninh", "Hai Phong", "Ho Chi Minh City"],
}

export const profileLine = (p: Profile) =>
  [p.title, p.years === 1 ? "1 year of experience" : `${p.years} years of experience`, p.english, p.skills.join(", "), p.city].filter(Boolean).join(", ")
