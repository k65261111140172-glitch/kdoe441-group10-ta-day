// Screenshots of every screen and key state, for the team review page.
// Usage: node tests/review-shots.mjs <outDir> [best|worst] [width,width]
// Saves JPEGs named <state>-<strategy>-<width>.jpg. Needs a fresh build in dist/ (or URL=...).
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const url = process.env.URL ?? "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")
const [, , out = "screenshots/review", strat = "best", widthArg = "1440,390"] = process.argv
fs.mkdirSync(out, { recursive: true })

const S = {
  best: {
    code: "T01",
    intake: ["muộn nhất là khi nào", "JD hiện tại còn điểm nào", "Ngân sách lương"],
    alloc: [2, 1, 0, 4, 3],
    bool: "NOT (senior OR manager)",
    phone: ["Câu hỏi hành vi", "Kiểm tra kỹ năng", "Câu hỏi thực tế"],
    crisis: ["Gọi ngay cho ứng viên", "Báo ngay cho Hiring Manager"],
    hm: "Trả lời bằng số liệu",
    salary: 4,
    levers: ["đào tạo nghiệp vụ hải quan", "Lộ trình phát triển"],
    probation: "60 ngày",
    rejection: "Cảm ơn, nêu kết quả rõ ràng",
    data: "Hỏi ý kiến ứng viên",
    report: ["Fulfillment rate so với", "Time-to-fill / lead time"],
  },
  worst: {
    code: "T02",
    intake: ["Chị muốn tuyển một bạn như thế nào", "nên đăng tin ở kênh nào", "Trong 3 tháng đầu"],
    alloc: [0, 5, 5, 0, 0],
    bool: '"xuất nhập khẩu" OR IELTS OR Excel',
    phone: ["Câu hỏi dẫn dắt", "Câu hỏi riêng tư", "Động lực"],
    crisis: ["Gửi email nhắc ứng viên", "Chờ đến 16:00"],
    hm: "Đồng ý: gửi offer ngay",
    salary: -2,
    levers: ["Thưởng thêm nếu ứng viên nhận offer"],
    probation: "90 ngày",
    rejection: "Không gửi gì",
    data: "Chia sẻ hồ sơ cho công ty đối tác",
    report: ["Số lượt xem tin", "Tổng số CV nhận được"],
  },
}
const CORRECT = { q1: ["Sàng lọc CV và tìm nguồn"], q2: ["Fulfillment rate so với kế hoạch headcount"], q3: ["Ứng viên C"], q4: ["làm việc với trưởng", "phải xóa dữ liệu"], q5: ["ATS chấm điểm"] }
const PRE = { q1: ["Đăng tin tuyển dụng lên mạng"], q2: ["Tổng số CV"], q3: ["Ứng viên A"], q4: ["chỉ đăng tin"], q5: ["AI tự động gửi offer"] }
const MISS = { buzzword: "IELTS 6.0", senior: "nhận việc trong 30 ngày", lowEnglish: "IELTS 6.0" }

async function run(w) {
  const s = S[strat]
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 } })
  page.setDefaultTimeout(15000)
  const snap = async (name, { full = true, top = true } = {}) => {
    if (top) await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await page.waitForTimeout(350)
    await page.screenshot({ path: path.join(out, `${name}-${strat}-${w}.jpg`), type: "jpeg", quality: 62, fullPage: full })
  }
  const answer = async (a) => {
    for (const q of ["q1", "q2", "q3", "q4", "q5"]) for (const t of a[q]) await page.getByRole(q === "q4" ? "checkbox" : "radio", { name: t }).first().click()
  }
  await page.goto(url)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  if (strat === "best") await snap("01-welcome")
  for (const cb of await page.locator('input[type="checkbox"]').all()) await cb.check()
  await page.fill("#tester", s.code)
  await page.getByRole("button", { name: "Bắt đầu chơi" }).click()
  await answer(PRE)
  if (strat === "best") await snap("02-pretest")
  await page.getByRole("button", { name: "Nộp bài, bắt đầu 09:00" }).click()

  // Intake
  await page.getByRole("button", { name: s.intake[0] }).waitFor()
  await page.waitForTimeout(1300)
  if (strat === "best") await snap("03a-intake-start")
  for (const q of s.intake) {
    await page.waitForFunction((t) => { const el = [...document.querySelectorAll("button")].find((x) => x.textContent.includes(t)); return el && !el.disabled }, q)
    await page.getByRole("button", { name: q }).click()
  }
  await page.getByRole("button", { name: "Sang bước Sourcing" }).waitFor({ timeout: 20000 })
  await snap("03b-intake-result")
  if (strat === "best") {
    await page.getByRole("button", { name: "Thuật ngữ" }).click()
    await page.waitForTimeout(400)
    await snap("14-glossary", { full: false, top: false })
    await page.keyboard.press("Escape")
    await page.waitForTimeout(300)
  }
  await page.getByRole("button", { name: "Sang bước Sourcing" }).click()

  // Sourcing
  if (strat === "best") await snap("04a-sourcing-start")
  const sliders = page.getByRole("slider")
  for (let i = 0; i < s.alloc.length; i++) {
    if (!s.alloc[i]) continue
    await sliders.nth(i).focus()
    for (let k = 0; k < s.alloc[i]; k++) await page.keyboard.press("ArrowRight")
  }
  await page.getByRole("radio", { name: s.bool }).click()
  await page.getByRole("button", { name: "Chạy kế hoạch sourcing" }).click()
  await page.getByRole("button", { name: "Sang bước Lọc CV" }).waitFor()
  await snap("04b-sourcing-result")
  await page.getByRole("button", { name: "Sang bước Lọc CV" }).click()

  // Screening
  const decide = async (arch, scope) => {
    const ats = Number((await scope.locator(`article[data-archetype="${arch}"]`).first().textContent()).match(/ATS match (\d+)%/)[1])
    let shortlist, reason
    if (strat === "best") {
      shortlist = arch === "plain" || arch === "gap"
      if (!shortlist) {
        if (arch === "polished") reason = (await scope.locator(`article[data-archetype="polished"]`).first().textContent()).includes("45 ngày") ? "nhận việc trong 30 ngày" : "Excel (Pivot"
        else reason = MISS[arch]
      }
    } else {
      shortlist = ats >= 80
      reason = "Điểm ATS thấp"
    }
    if (shortlist) await scope.getByRole("button", { name: "Shortlist", exact: true }).click()
    else {
      await scope.getByRole("button", { name: "Loại", exact: true }).click()
      await page.getByRole("combobox").last().click()
      await page.getByRole("option", { name: reason }).click()
    }
  }
  if (w >= 1024) {
    let first = true
    for (const arch of ["polished", "buzzword", "plain", "gap", "senior", "lowEnglish"]) {
      await page.locator(`button[data-archetype="${arch}"]`).click()
      if (first && strat === "best") await snap("05a-screening-start")
      first = false
      await decide(arch, page)
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const dialog = page.getByRole("dialog")
      if (!(await dialog.isVisible().catch(() => false))) await page.locator("button[data-archetype]").filter({ hasText: "Chưa xử lý" }).first().click()
      await dialog.waitFor()
      await page.waitForTimeout(300)
      if (i === 0 && strat === "best") {
        await snap("05a-screening-start", { full: false, top: false })
      }
      await decide(await dialog.locator("article[data-archetype]").getAttribute("data-archetype"), dialog)
      await page.waitForTimeout(300)
    }
    if (await page.getByRole("dialog").isVisible().catch(() => false)) await page.keyboard.press("Escape")
  }
  await page.getByRole("button", { name: "Chốt shortlist" }).click()
  await page.getByRole("button", { name: "Sang bước Phone screen" }).waitFor()
  await snap("05b-screening-result")
  await page.getByRole("button", { name: "Sang bước Phone screen" }).click()

  // Phone
  if (strat === "best") await snap("06a-phone-start")
  for (const [i, q] of s.phone.entries()) {
    await page.waitForFunction(() => !document.body.textContent.includes("đang trả lời…"))
    await page.locator("button[role=checkbox]").filter({ hasText: q }).click()
    if (i === 0) {
      await page.waitForFunction(() => !document.body.textContent.includes("đang trả lời…"))
      await page.waitForTimeout(300)
      await snap("06b-phone-after-1-question")
    }
  }
  await page.getByText("Bạn biết được gì sau cuộc gọi").waitFor()
  const dec = page.getByRole("radiogroup", { name: "Bước tiếp theo" }).getByRole("radio")
  await (strat === "best" ? dec.first() : dec.last()).click()
  await page.getByRole("button", { name: "Lưu ghi chú phone screen" }).click()
  await page.getByRole("button", { name: "Sang bước Sự cố" }).waitFor()
  await snap("06c-phone-result")
  if (strat === "best") {
    await page.getByRole("button", { name: /Bước 1: Intake/ }).click()
    await page.waitForTimeout(400)
    await snap("13-review-mode")
    await page.locator("[data-continue]").click()
    await page.waitForTimeout(300)
  }
  await page.getByRole("button", { name: "Sang bước Sự cố" }).click()

  // Crisis
  await page.getByRole("alert").waitFor()
  if (strat === "best") await snap("07a-crisis-alert")
  for (const a of s.crisis) await page.getByRole("checkbox", { name: a }).click()
  await page.getByRole("button", { name: "Xử lý lịch hủy" }).click()
  await page.getByRole("radio", { name: s.hm }).click()
  await page.getByRole("button", { name: "Gửi trả lời cho Hiring Manager" }).click()
  await page.getByRole("button", { name: "Sang bước Offer" }).waitFor()
  await snap("07b-crisis-result")
  await page.getByRole("button", { name: "Sang bước Offer" }).click()

  // Offer
  if (strat === "best") await snap("08a-offer-start")
  const sal = page.getByRole("slider").first()
  await sal.focus()
  for (let k = 0; k < Math.abs(s.salary); k++) await page.keyboard.press(s.salary > 0 ? "ArrowRight" : "ArrowLeft")
  for (const l of s.levers) await page.getByRole("checkbox", { name: l }).click()
  await page.getByRole("radio", { name: s.probation }).click()
  await page.getByRole("button", { name: "Gửi offer cho" }).click()
  await page.getByRole("radio", { name: s.rejection }).click()
  await page.getByRole("radio", { name: s.data }).click()
  await page.getByRole("button", { name: "Gửi email từ chối" }).click()
  await page.getByRole("button", { name: "Sang bước Tổng kết" }).waitFor()
  await snap("08b-offer-result")
  await page.getByRole("button", { name: "Sang bước Tổng kết" }).click()

  // Dashboard
  if (strat === "best") await snap("09a-dashboard-pick")
  for (const m of s.report) await page.getByRole("checkbox", { name: m }).click()
  await page.getByRole("button", { name: "Gửi báo cáo cuối ngày" }).click()
  await page.waitForTimeout(600)
  await snap("09b-dashboard")
  await page.getByRole("button", { name: "Sang phần Suy ngẫm" }).click()

  // Reflection, post-test, done
  await page.fill("#r0", "TA làm nhiều việc hơn mình nghĩ: intake, sourcing, đàm phán.")
  if (strat === "best") await snap("10-reflection")
  await page.getByRole("button", { name: "Làm bài kiểm tra sau" }).click()
  await answer(CORRECT)
  await page.getByRole("radio", { name: "5 trên 5" }).first().click()
  await page.getByRole("radio", { name: "4 trên 5" }).nth(1).click()
  if (strat === "best") await snap("11-posttest")
  await page.getByRole("button", { name: "Nộp bài, xem kết quả" }).click()
  await page.getByText("Cảm ơn bạn đã chơi").waitFor()
  if (strat === "best") await snap("12-done")
  await browser.close()
}

for (const w of widthArg.split(",").map(Number)) await run(w)
console.log("done", strat, widthArg)
