// "Myth vs Reality" recap. {placeholders} are filled with the player's own data.
import { localized } from "@/i18n/localized"
import * as EN from "./en/myths"

export const MYTHS_VI = [
  {
    myth: "TA chỉ đăng tin tuyển dụng và lọc CV.",
    reality:
      "Hôm nay bạn intake, chạy {channels} kênh, lọc 6 CV, phone screen, xử lý 2 sự cố và đàm phán offer.",
    fact: "connector",
  },
  {
    myth: "Điểm ATS cao nghĩa là ứng viên tốt nhất.",
    reality:
      "{plainName} chỉ được {plainAts}% nhưng đạt mọi must-have, {buzzName} được {buzzAts}% nhưng không có IELTS.",
    fact: "atsReference",
  },
  {
    myth: "Có offer là xong việc.",
    reality:
      "Phải cân nhắc band, offer cạnh tranh và điều ứng viên quan tâm. Hôm nay: {offerResult}.",
    fact: "offersDeclined",
  },
] as const
export const MYTHS = localized(MYTHS_VI, EN.MYTHS)
