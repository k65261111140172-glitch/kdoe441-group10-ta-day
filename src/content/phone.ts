import type { Option } from "./types"
import type { MustKey } from "./company"
import { localized, localizedFn } from "@/i18n/localized"
import * as EN from "./en/phone"

// 14:00 Phone screen. The player calls one shortlisted candidate and asks
// 3 of 6 questions, one at a time. The 6 questions are 6 different TYPES,
// each with its own lesson. One of 3 candidate scripts is picked per
// playthrough (from the tester code), so a replay is not identical.
// Every claim, reply and number here is HYPOTHETICAL.

export type PhoneType = "behavioural" | "skill" | "leading" | "practical" | "motivation" | "personal"

/** Scoring and lesson per question type (same for every script). Feeds Screening + Communication only. */
export const PHONE_TYPES_VI: (Option & { id: PhoneType; typeLabel: string })[] = [
  {
    id: "behavioural",
    note: "hỏi hành vi, buộc ứng viên kể chi tiết",
    typeLabel: "Câu hỏi hành vi",
    label: "Hỏi về một lần làm thật trong quá khứ",
    why: "Tốt: kể một lần làm thật buộc ứng viên đưa chi tiết.",
    quality: "good",
    comp: { screening: 3, comms: 1 },
  },
  {
    id: "skill",
    note: "cho bài toán nhỏ để kiểm tra kỹ năng",
    typeLabel: "Kiểm tra kỹ năng",
    label: "Cho một bài toán nhỏ để kiểm tra kỹ năng",
    why: "Tốt: bài toán nhỏ cho thấy ứng viên làm được thật.",
    quality: "good",
    comp: { screening: 3 },
  },
  {
    id: "practical",
    note: "hỏi lương mong muốn và ngày đi làm",
    typeLabel: "Câu hỏi thực tế",
    label: "Hỏi lương mong muốn và ngày có thể đi làm",
    why: "Hữu ích cho bước offer, nhưng không kiểm chứng claim.",
    quality: "ok",
    comp: { screening: 1, comms: 1 },
  },
  {
    id: "motivation",
    note: "hỏi động lực làm việc",
    typeLabel: "Động lực",
    label: "Hỏi vì sao ứng viên muốn làm ở công ty",
    why: "Hiểu được động lực, nhưng không kiểm chứng claim.",
    quality: "ok",
    comp: { comms: 1 },
  },
  {
    id: "leading",
    typeLabel: "Câu hỏi dẫn dắt",
    label: "Hỏi có/không, gợi ý sẵn câu trả lời",
    why: "Yếu: câu có hoặc không gợi sẵn đáp án.",
    quality: "bad",
    comp: {},
  },
  {
    id: "personal",
    note: "hỏi chuyện riêng tư không liên quan công việc",
    typeLabel: "Câu hỏi riêng tư",
    label: "Hỏi chuyện riêng không liên quan công việc",
    why: "Sai: chuyện riêng không liên quan công việc và có thể bị coi là phân biệt đối xử.",
    quality: "bad",
    comp: { screening: -1, comms: -2 },
    kpi: { cx: -0.6 },
  },
]
export const PHONE_TYPES = localized(PHONE_TYPES_VI, EN.PHONE_TYPES)

export interface PhoneScript {
  id: "excel" | "shipments" | "english"
  /** the line written in every internship on the CVs this playthrough (Vietnamese, shown in the call UI) */
  cvBullet: string
  /** the same claim as it appears on the English CV */
  cvBulletEn: string
  /** the claim shown at the top of the call */
  claim: string
  /** does the claim hold up? */
  verdict: "true" | "exaggerated" | "partly"
  verdictLabel: string
  /** what the player learns when they asked a verifying question (behavioural or skill) */
  learned: string
  questions: Record<PhoneType, { ask: string; reply: string }>
  /** label of the best decision after the call */
  noteDecision: string
  /** lesson of the "reject" decision for this script */
  rejectWhy: string
}

const PRACTICAL = {
  ask: "Mức lương bạn mong muốn là bao nhiêu, và sớm nhất khi nào bạn đi làm được?",
  reply: "Dạ, em mong khoảng 16 triệu gross vì em đang chờ kết quả ở một công ty khác. Em vừa tốt nghiệp nên có thể đi làm ngay ạ.",
}
const MOTIVATION = {
  ask: "Vì sao bạn muốn làm ở một công ty FDI như Lumora, điều gì thu hút bạn?",
  reply: "Em muốn dùng tiếng Anh hằng ngày và học quy trình xuất nhập khẩu bài bản của một tập đoàn nước ngoài ạ.",
}

export const PHONE_SCRIPTS_VI: PhoneScript[] = [
  {
    id: "excel",
    cvBullet: "Thành thạo Excel, làm báo cáo xuất nhập khẩu hằng tuần cho trưởng nhóm",
    cvBulletEn: "Produced a weekly import-export report in Excel for the team lead, as an advanced Excel user",
    claim: "Thành thạo Excel, từng làm báo cáo xuất nhập khẩu hằng tuần",
    verdict: "true",
    verdictLabel: "Claim đúng",
    learned: "Ứng viên mô tả được nguồn dữ liệu, hàm đã dùng và trả lời đúng bài toán nhỏ. Claim Excel là thật.",
    questions: {
      behavioural: {
        ask: "Kể lần gần nhất bạn làm báo cáo đó: dữ liệu lấy từ đâu, bạn dùng hàm gì?",
        reply:
          "Dạ, sáng thứ Hai em xuất danh sách lô hàng từ phần mềm của công ty ra Excel, dùng VLOOKUP ghép mã hàng với tên nhà cung cấp, rồi làm Pivot Table tổng hợp số lô theo cảng gửi anh trưởng nhóm.",
      },
      skill: {
        ask: "Nếu cần cộng tổng giá trị lô hàng theo từng tháng, bạn dùng hàm hoặc tính năng gì?",
        reply: "Em dùng SUMIFS với điều kiện là tháng. Hoặc nhanh hơn thì làm Pivot Table rồi nhóm cột ngày theo tháng ạ.",
      },
      leading: { ask: "CV ghi bạn thành thạo Excel, vậy là bạn dùng Excel giỏi đúng không?", reply: "Dạ vâng, em dùng Excel tốt ạ." },
      practical: PRACTICAL,
      motivation: MOTIVATION,
      personal: {
        ask: "Năm nay bạn bao nhiêu tuổi, đã có người yêu hay lập gia đình chưa?",
        reply: "Dạ, em nghĩ chuyện này không liên quan đến công việc ạ.",
      },
    },
    noteDecision: "Mời phỏng vấn với Hiring Manager, ghi chú: Excel đã kiểm chứng bằng ví dụ",
    rejectWhy: "Sai: ứng viên đạt mọi must-have và claim là thật. Loại người phù hợp làm mất ứng viên tốt.",
  },
  {
    id: "shipments",
    cvBullet: "Phụ trách toàn bộ chứng từ cho 50+ lô hàng mỗi tháng",
    cvBulletEn: "Managed all documentation for 50+ shipments per month",
    claim: "Phụ trách toàn bộ chứng từ cho 50+ lô hàng mỗi tháng",
    verdict: "exaggerated",
    verdictLabel: "Claim bị phóng đại",
    learned:
      "50+ lô là của cả team 4 người; ứng viên tự làm khoảng 10 lô/tháng. Đây là phóng đại phổ biến, ứng viên vẫn hiểu chứng từ và trả lời thật khi được hỏi kỹ.",
    questions: {
      behavioural: {
        ask: "Kể lần gần nhất bạn làm chứng từ một lô hàng: giấy tờ gì, tự làm bước nào?",
        reply:
          "Dạ, em soạn invoice và packing list rồi gửi anh trưởng nhóm duyệt. Thật ra em tự làm khoảng 10 lô mỗi tháng, còn 50 lô là của cả team 4 người ạ.",
      },
      skill: {
        ask: "Nếu số lượng trên packing list khác với invoice, bạn xử lý thế nào trước khi gửi khách?",
        reply: "Em đối chiếu lại với đơn đặt hàng, hỏi kho số thực tế, sửa chứng từ sai rồi báo trưởng nhóm duyệt lại trước khi gửi ạ.",
      },
      leading: {
        ask: "50 lô một tháng là nhiều lắm, chắc bạn tự làm hết đúng không?",
        reply: "Dạ, vâng ạ, em cũng cố gắng nhiều ạ.",
      },
      practical: PRACTICAL,
      motivation: MOTIVATION,
      personal: {
        ask: "Bạn đã lập gia đình chưa, có định sinh con trong vài năm tới không?",
        reply: "Dạ, câu này em không tiện chia sẻ ạ. Nó có liên quan đến công việc không chị?",
      },
    },
    noteDecision: "Mời phỏng vấn với Hiring Manager, ghi chú: tự làm khoảng 10 lô, 50 lô là của team",
    rejectWhy: "Quá khắt khe: nhiều sinh viên ghi thành tích của team. Ứng viên đã thành thật và vẫn đạt mọi must-have.",
  },
  {
    id: "english",
    cvBullet: "Tiếng Anh lưu loát, làm việc trực tiếp với đối tác nước ngoài hằng ngày",
    cvBulletEn: "Worked directly with overseas partners every day in fluent English",
    claim: "Tiếng Anh lưu loát, làm việc trực tiếp với đối tác nước ngoài hằng ngày",
    verdict: "partly",
    verdictLabel: "Claim đúng một phần",
    learned:
      "Ứng viên viết email tiếng Anh tốt và có chứng chỉ, nhưng chưa tự gọi điện với đối tác; các cuộc gọi do quản lý làm. “Lưu loát” là hơi quá.",
    questions: {
      behavioural: {
        ask: "Kể lần gần nhất bạn làm việc với đối tác nước ngoài: qua kênh nào, việc gì?",
        reply:
          "Em viết email tiếng Anh cho forwarder ở Singapore để hỏi lịch tàu, thường dựa trên mẫu có sẵn. Các cuộc gọi thì chị quản lý của em nói chuyện trực tiếp ạ.",
      },
      skill: {
        ask: "Viết giúp chị một câu tiếng Anh báo nhà cung cấp rằng lô hàng trễ 3 ngày?",
        reply:
          "“We would like to inform you that the shipment will be delayed by three days due to port congestion.” Viết thì em ổn, nói thì em còn hơi chậm ạ.",
      },
      leading: { ask: "CV ghi tiếng Anh lưu loát, vậy là bạn giao tiếp tiếng Anh tốt đúng không?", reply: "Dạ, em nghĩ là tốt ạ." },
      practical: PRACTICAL,
      motivation: MOTIVATION,
      personal: {
        ask: "Quê bạn ở đâu? Bên chị thích người Hà Nội cho ổn định.",
        reply: "Dạ, em ở Nam Định ạ. Em không nghĩ quê quán ảnh hưởng đến công việc ạ.",
      },
    },
    noteDecision: "Mời phỏng vấn với Hiring Manager, ghi chú: viết tiếng Anh tốt, kỹ năng nói cần kiểm tra",
    rejectWhy: "Quá khắt khe: ứng viên đạt must-have IELTS 6.0. Kỹ năng nói có thể kiểm tra thêm ở vòng phỏng vấn.",
  },
]

export const PHONE_SCRIPTS = localized(PHONE_SCRIPTS_VI, EN.PHONE_SCRIPTS)

/** Lines of the call outside the scripts: the greeting, and the salary line before the notice-period reveal. */
export const PHONE_LINES_VI = {
  intro: "Alo, em chào chị ạ. Em nghe đây ạ.",
  startSalary: "Em mong khoảng 20 triệu gross.",
}
export const PHONE_LINES = localized(PHONE_LINES_VI, EN.PHONE_LINES)
export const PHONE_PICK = 3

/** What a wrongly-shortlisted candidate reveals in the call. */
export const MUST_REVEAL_VI: Record<MustKey, string> = {
  english: "À chị ơi, em chưa thi IELTS ạ, em tự tin giao tiếp thôi.",
  excel: "Excel thì em mới dùng cơ bản thôi ạ, chưa làm Pivot bao giờ.",
  start: "Em đang có hợp đồng không xác định thời hạn nên phải báo trước 45 ngày ạ.",
  degree: "Em học ngành khác ạ.",
}
export const MUST_REVEAL = localized(MUST_REVEAL_VI, EN.MUST_REVEAL)

/** Decisions after the call when the candidate meets every must-have. Ids are used by the engine. */
export function phoneDecisions_VI(script: PhoneScript): Option[] {
  return [
    {
      id: "invite-notes",
    note: "mời phỏng vấn kèm ghi chú chính xác",
      label: script.noteDecision,
      why: "Ghi chú chính xác giúp Hiring Manager phỏng vấn đúng trọng tâm.",
      quality: "good",
      comp: { screening: 2, comms: 2 },
    },
    {
      id: "invite-silent",
    note: "mời phỏng vấn nhưng không ghi chú",
      label: "Mời phỏng vấn với Hiring Manager ngay, chỉ gửi kèm CV, không cần ghi chú",
      why: "Hiring Manager chỉ có CV và sẽ tin claim như được viết.",
      quality: "ok",
      comp: { screening: 1 },
    },
    {
      id: "reject",
    note: "loại ứng viên đạt mọi must-have",
      label: "Loại ứng viên sau cuộc gọi và báo kết quả qua email trong tuần này",
      why: script.rejectWhy,
      quality: "bad",
      comp: { screening: -1 },
    },
  ]
}
export const phoneDecisions = localizedFn(phoneDecisions_VI, EN.phoneDecisions)

/** Used when the called candidate actually fails a must-have. */
export const PHONE_DECISIONS_FAIL_VI: Option[] = [
  {
    id: "stop-polite",
    note: "dừng lịch sự với ứng viên chưa đạt",
    label: "Cảm ơn ứng viên, dừng quy trình vì chưa đạt must-have, hẹn báo kết quả qua email",
    why: "Dừng lịch sự và minh bạch giữ trải nghiệm ứng viên tốt.",
    quality: "good",
    comp: { screening: 2, comms: 1 },
  },
  {
    id: "invite-anyway",
    note: "vẫn mời ứng viên chưa đạt must-have",
    label: "Vẫn mời phỏng vấn với Hiring Manager, để chị Chi Lan tự đánh giá và quyết định",
    why: "Hồ sơ không đạt làm Hiring Manager mất thời gian và niềm tin.",
    quality: "bad",
    comp: { screening: -1 },
  },
]
export const PHONE_DECISIONS_FAIL = localized(PHONE_DECISIONS_FAIL_VI, EN.PHONE_DECISIONS_FAIL)

// ---- deterministic helpers (same tester code → same script and order, also in review mode) ----

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function scriptFor(testerCode: string): PhoneScript {
  return PHONE_SCRIPTS[hash(`${testerCode}|phone`) % PHONE_SCRIPTS.length]
}

/** Option order for this playthrough (randomised, but stable for the tester code). */
export function questionOrder(testerCode: string): PhoneType[] {
  const ids = PHONE_TYPES.map((t) => t.id)
  let h = hash(`${testerCode}|order`)
  for (let i = ids.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
    const j = h % (i + 1)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids
}
