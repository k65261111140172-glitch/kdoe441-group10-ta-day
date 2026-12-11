// "Myth vs Reality" recap. {placeholders} are filled with the player's own data.

export const MYTHS = [
  {
    myth: "TA chỉ đăng tin tuyển dụng và lọc CV.",
    reality:
      "Hôm nay bạn đã intake với Hiring Manager, phân bổ nguồn lực cho {channels} kênh, sàng lọc 6 CV, phone screen, xử lý 2 sự cố và đàm phán offer. TA là “người kết nối” giữa Hiring Manager và ứng viên.",
    fact: "connector",
  },
  {
    myth: "Điểm ATS cao nghĩa là ứng viên tốt nhất.",
    reality:
      "CV của {plainName} chỉ được ATS chấm {plainAts}% nhưng đạt mọi must-have; CV của {buzzName} được {buzzAts}% nhưng không có chứng chỉ IELTS. Điểm ATS chỉ để tham khảo.",
    fact: "atsReference",
  },
  {
    myth: "Có offer là xong việc.",
    reality:
      "Bạn phải cân nhắc band lương, offer cạnh tranh và điều ứng viên thật sự quan tâm. Kết quả hôm nay: {offerResult}.",
    fact: "offersDeclined",
  },
] as const
