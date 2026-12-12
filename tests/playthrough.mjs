// Full playthroughs with Playwright against the built single-file game (file://).
// Usage: node tests/playthrough.mjs [strategy|all] [width] [shotsDir]
//   strategy: best | worst | mixed | all (default all)   width: 1366 | 375 | both (default both)
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const url = process.env.URL ?? "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")
const [, , stratArg = "all", widthArg = "both", shotsArg] = process.argv
const shotsDir = shotsArg ?? "screenshots"
fs.mkdirSync(shotsDir, { recursive: true })

const STRATS = {
  best: {
    code: "T01",
    pre: { q1: ["Đăng tin tuyển dụng lên mạng"], q2: ["Tổng số CV"], q3: ["Ứng viên A"], q4: ["chỉ đăng tin"], q5: ["AI tự động gửi offer"] },
    post: "correct",
    intake: ["muộn nhất là khi nào", "JD hiện tại còn điểm nào", "Ngân sách lương"],
    alloc: [2, 1, 0, 4, 3], // linkedin, topcv, facebook, university, referral
    bool: { pick: "NOT (senior OR manager)" },
    screening: "correct",
    phone: ["Câu hỏi hành vi", "Kiểm tra kỹ năng", "Câu hỏi thực tế"],
    phoneDecision: ["Cảm ơn ứng viên, dừng quy trình", 0],
    crisis: ["Gọi ngay cho ứng viên", "Báo ngay cho Hiring Manager"],
    hm: "Trả lời bằng số liệu",
    salarySteps: 4, // from 13 → 15
    levers: ["đào tạo nghiệp vụ hải quan", "Lộ trình phát triển"],
    overBand: false,
    probation: "60 ngày",
    rejection: "Cảm ơn, nêu kết quả rõ ràng",
    data: "Hỏi ý kiến ứng viên",
    report: ["Fulfillment rate so với", "Time-to-fill / lead time"],
    ratings: [5, 4],
  },
  worst: {
    code: "T02",
    pre: "correct",
    post: { q1: ["Ký hợp đồng"], q2: ["Số giờ TA"], q3: ["Ứng viên D"], q4: ["AI làm cho", "không cần tiếng Anh"], q5: ["Chatbot"] },
    intake: ["Chị muốn tuyển một bạn như thế nào", "nên đăng tin ở kênh nào", "Trong 3 tháng đầu"],
    alloc: [0, 5, 5, 0, 0],
    bool: { pick: '"xuất nhập khẩu" OR IELTS OR Excel' },
    screening: "ats", // shortlist ATS >= 80, reject others for "ATS thấp"
    phone: ["Câu hỏi dẫn dắt", "Câu hỏi riêng tư", "Động lực"],
    phoneDecision: ["Vẫn mời phỏng vấn", "Loại ứng viên sau cuộc gọi"],
    crisis: ["Gửi email nhắc ứng viên", "Chờ đến 16:00"],
    hm: "Đồng ý: gửi offer ngay",
    salarySteps: -2,
    levers: ["Thưởng thêm nếu ứng viên nhận offer"],
    overBand: false,
    probation: "90 ngày",
    rejection: "Không gửi gì",
    data: "Chia sẻ hồ sơ cho công ty đối tác",
    report: ["Số lượt xem tin", "Tổng số CV nhận được"],
    ratings: [2, 1],
  },
  mixed: {
    code: "T03",
    pre: { q1: ["Sàng lọc CV"], q2: ["Tổng số CV"], q3: ["Ứng viên C"], q4: ["làm việc với trưởng", "chỉ đăng tin"], q5: ["ATS chấm điểm"] },
    post: "correct",
    intake: ["muộn nhất là khi nào", "Trong 3 tháng đầu", "Chị muốn tuyển một bạn như thế nào"],
    alloc: [3, 3, 1, 2, 1],
    bool: { custom: '("xuất nhập khẩu" OR logistics) AND IELTS' },
    screening: "mixed", // correct except: reject gap for "gap", shortlist polished
    phone: ["Động lực", "Câu hỏi hành vi", "Câu hỏi dẫn dắt"],
    phoneDecision: ["Mời phỏng vấn, không ghi chú", "Vẫn mời phỏng vấn"],
    crisis: ["Đề xuất phỏng vấn online", "Báo ngay cho Hiring Manager"],
    hm: "Hỏi lại: chị cần người",
    salarySteps: 0,
    levers: ["hybrid"],
    overBand: true,
    probation: "30 ngày",
    rejection: "Mẫu chung",
    data: "Xóa toàn bộ dữ liệu",
    report: ["Fulfillment rate so với", "Số giờ bạn làm thêm"],
    ratings: [4, 3],
  },
}

const CORRECT = { q1: ["Sàng lọc CV và tìm nguồn"], q2: ["Fulfillment rate so với kế hoạch headcount"], q3: ["Ứng viên C"], q4: ["làm việc với trưởng", "phải xóa dữ liệu"], q5: ["ATS chấm điểm"] }
const MISSES_REASON = { polished: null, buzzword: "IELTS 6.0", senior: "nhận việc trong 30 ngày", lowEnglish: "IELTS 6.0" }

const report = []
const ORDER = { welcome: "00", pretest: "01", intake: "02", sourcing: "03", screening: "04", "screening-cv": "04", "screening-list": "05", "screening-feedback": "06", phone: "07", crisis: "08", offer: "09", "offer-feedback": "10", dashboard: "11", reflection: "12", posttest: "13", done: "14" }

async function shot(page, name, w) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await page.waitForTimeout(900)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await page.waitForTimeout(200)
  await page.screenshot({ path: path.join(shotsDir, `${name}-${w}.png`), fullPage: true })
}

async function checkOverflow(page, label, issues) {
  const r = await page.evaluate(() => {
    const doc = document.documentElement
    const over = doc.scrollWidth > doc.clientWidth + 1
    const offenders = []
    if (over) {
      for (const el of document.querySelectorAll("body *")) {
        const b = el.getBoundingClientRect()
        if (b.right > doc.clientWidth + 1 && b.width > 0) offenders.push(`${el.tagName}.${String(el.className).slice(0, 60)}`)
        if (offenders.length > 5) break
      }
    }
    return { over, sw: doc.scrollWidth, cw: doc.clientWidth, offenders }
  })
  if (r.over) issues.push(`${label}: horizontal overflow ${r.sw}>${r.cw} ${r.offenders.join(" | ")}`)
}

const BANNER = "Bạn đang xem lại bước này"
const clockOf = async (page) => ((await page.locator("header").first().innerText()).match(/\d\d:\d\d/) ?? [""])[0]
const hashOf = (page) => page.evaluate(() => location.hash)
async function inReview(page) {
  return page.getByText(BANNER).isVisible().catch(() => false)
}
/** Request a hash directly and check where the game lands. */
async function expectHashRedirect(page, req, expected, issues, label) {
  await page.evaluate((h) => (location.hash = h), req)
  await page.waitForTimeout(250)
  const h = await hashOf(page)
  if (h !== expected) issues.push(`${label}: requested ${req} → ${h}, expected ${expected}`)
}
async function check(issues, cond, msg) {
  if (!(await cond)) issues.push(msg)
}

async function answerTest(page, ans) {
  const a = ans === "correct" ? CORRECT : ans
  for (const q of ["q1", "q2", "q3", "q4", "q5"]) {
    for (const t of a[q]) {
      const role = q === "q4" ? "checkbox" : "radio"
      await page.getByRole(role, { name: t }).first().click()
    }
  }
}

async function run(name, w) {
  const s = STRATS[name]
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 812 : 900 }, acceptDownloads: true })
  const page = await ctx.newPage()
  page.setDefaultTimeout(15000)
  const errors = []
  const issues = []
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  const t0 = Date.now()
  await page.goto(url)
  const tag = `${name}`
  let words = 0
  const perStep = {}
  const step = async (label) => {
    if (!["screening-cv", "screening", "offer"].includes(label)) { const t = await page.evaluate(() => document.querySelector("main")?.innerText ?? ""); const n = t.split(/\s+/).filter(Boolean).length; words += n; perStep[label] = n; if (process.env.DUMP) fs.writeFileSync(path.join(process.env.DUMP, label + ".txt"), t) }
    await checkOverflow(page, label, issues)
    if (name === "best" || label === "dashboard" || label === "done") await shot(page, `${ORDER[label] ?? "99"}-${label}${name === "best" ? "" : "-" + name}`, w)
  }
  let stepNo = 0

  // Welcome
  await step("welcome")
  for (const cb of await page.locator('input[type="checkbox"]').all()) await cb.check()
  await page.fill("#tester", s.code)
  await page.getByRole("button", { name: "Bắt đầu chơi" }).click()

  // Pre-test
  await answerTest(page, s.pre)
  await step("pretest")
  await page.getByRole("button", { name: "Nộp bài, bắt đầu 09:00" }).click()

  // Intake
  await page.getByRole("button", { name: s.intake[0] }).waitFor()
  await expectHashRedirect(page, "#/pretest", "#/intake", issues, "pretest reopen")
  await expectHashRedirect(page, "#/posttest", "#/intake", issues, "posttest skip")
  await expectHashRedirect(page, "#/offer", "#/intake", issues, "future step")
  for (const q of s.intake) {
    const b = page.getByRole("button", { name: q })
    await b.waitFor()
    await page.waitForFunction((txt) => {
      const el = [...document.querySelectorAll("button")].find((x) => x.textContent.includes(txt))
      return el && !el.disabled
    }, q, { timeout: 15000 })
    await b.click()
  }
  await page.getByRole("button", { name: "Sang bước Sourcing" }).waitFor({ timeout: 20000 })
  await step("intake")
  await page.getByRole("button", { name: "Sang bước Sourcing" }).click()

  // Sourcing
  const sliders = page.getByRole("slider")
  for (let i = 0; i < s.alloc.length; i++) {
    if (!s.alloc[i]) continue
    await sliders.nth(i).focus()
    for (let k = 0; k < s.alloc[i]; k++) await page.keyboard.press("ArrowRight")
  }
  if (s.bool.pick) await page.getByRole("radio", { name: s.bool.pick }).click()
  else {
    await page.getByRole("radio", { name: "Tự viết chuỗi" }).click()
    await page.getByLabel("Chuỗi Boolean của bạn").fill(s.bool.custom)
  }
  await page.getByRole("button", { name: "Chạy kế hoạch sourcing" }).click()
  await page.getByRole("button", { name: "Sang bước Lọc CV" }).waitFor()
  if (name === "mixed") {
    const c0 = await clockOf(page)
    await page.reload()
    await page.getByRole("button", { name: "Sang bước Lọc CV" }).waitFor().catch(() => issues.push("reload at sourcing lost the submitted result"))
    if ((await clockOf(page)) !== c0) issues.push(`reload changed clock ${c0} → ${await clockOf(page)}`)
  }
  await step("sourcing")
  await page.getByRole("button", { name: "Sang bước Lọc CV" }).click()

  // Screening
  const decide = async (arch, scope) => {
    const ats = Number((await scope.locator(`article[data-archetype="${arch}"]`).first().textContent()).match(/ATS match (\d+)%/)[1])
    let shortlist, reason
    if (s.screening === "correct") {
      shortlist = arch === "plain" || arch === "gap"
      if (!shortlist) {
        if (arch === "polished") {
          const txt = await scope.locator(`article[data-archetype="polished"]`).first().textContent()
          reason = txt.includes("45 ngày") ? "nhận việc trong 30 ngày" : "Excel (Pivot"
        } else reason = MISSES_REASON[arch]
      }
    } else if (s.screening === "ats") {
      shortlist = ats >= 80
      reason = "Điểm ATS thấp"
    } else {
      shortlist = arch === "plain" || arch === "polished"
      reason = arch === "gap" ? "khoảng trống" : MISSES_REASON[arch] ?? "IELTS 6.0"
    }
    if (shortlist) await scope.getByRole("button", { name: "Shortlist", exact: true }).click()
    else {
      await scope.getByRole("button", { name: "Loại", exact: true }).click()
      await page.getByRole("combobox").last().click()
      await page.getByRole("option", { name: reason }).click()
    }
  }
  if (w >= 1024) {
    for (const arch of ["polished", "buzzword", "plain", "gap", "senior", "lowEnglish"]) {
      await page.locator(`button[data-archetype="${arch}"]`).click()
      if (arch === "polished") await step("screening")
      await decide(arch, page)
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const dialog = page.getByRole("dialog")
      if (!(await dialog.isVisible().catch(() => false))) {
        const undecided = page.locator('button[data-archetype]').filter({ hasText: "Chưa xử lý" }).first()
        await undecided.click()
      }
      await dialog.waitFor()
      await page.waitForTimeout(300)
      if (i === 0) await step("screening-cv")
      const arch = await dialog.locator("article[data-archetype]").getAttribute("data-archetype")
      await decide(arch, dialog)
      await page.waitForTimeout(300)
    }
    if (await page.getByRole("dialog").isVisible().catch(() => false)) await page.keyboard.press("Escape")
    await page.waitForTimeout(300)
    await step("screening-list")
  }
  await page.getByRole("button", { name: "Chốt shortlist" }).click()
  await page.getByRole("button", { name: "Sang bước Phone screen" }).waitFor()
  await step("screening-feedback")
  if (name !== "mixed") {
    const c0 = await clockOf(page)
    await page.getByRole("button", { name: /Bước 1: Intake/ }).click()
    await page.waitForTimeout(250)
    await check(issues, inReview(page), "nav to Intake: no review banner")
    await check(issues, page.getByRole("heading", { level: 1 }).filter({ hasText: /intake/i }).isVisible(), "nav to Intake: wrong heading")
    await check(issues, page.locator("[data-next]:visible").count().then((n) => n === 0), "review Intake shows a next button")
    await page.getByRole("button", { name: /Bước 2: Sourcing/ }).click()
    await page.waitForTimeout(250)
    await check(issues, page.getByRole("slider").first().isDisabled(), "review Sourcing: slider editable")
    if ((await clockOf(page)) !== c0) issues.push(`review changed clock ${c0} → ${await clockOf(page)}`)
    await page.goBack()
    await page.waitForTimeout(200)
    await check(issues, hashOf(page).then((h) => h === "#/intake"), "Back from sourcing review did not go to intake review")
    await page.goBack()
    await page.waitForTimeout(250)
    await check(issues, hashOf(page).then((h) => h === "#/screening"), "Back twice did not return to screening")
    await check(issues, inReview(page).then((v) => !v), "banner still visible on current step")
    await page.getByRole("button", { name: "Sang bước Phone screen" }).waitFor()
    if ((await clockOf(page)) !== c0) issues.push(`back nav changed clock ${c0} → ${await clockOf(page)}`)
  }
  await page.getByRole("button", { name: "Sang bước Phone screen" }).click()

  // Phone
  if (name === "mixed") {
    await page.locator("button[role=checkbox]").filter({ hasText: s.phone[0] }).click()
    await page.waitForTimeout(300)
    await page.reload()
    await page.getByText("Chọn câu hỏi tiếp theo").waitFor().catch(() => issues.push("reload mid-phone did not return to phone step"))
    // review intake while mid-step, reload in review, then continue
    await page.getByRole("button", { name: /Bước 1: Intake/ }).click()
    await page.reload()
    await page.waitForTimeout(400)
    await check(issues, inReview(page), "reload during review lost review mode")
    await page.locator("[data-continue]").click()
    await page.waitForTimeout(250)
    await check(issues, hashOf(page).then((h) => h === "#/phone"), "continue from review did not return to phone")
  }
  for (const q of s.phone) {
    await page.waitForFunction(() => !document.body.textContent.includes("đang trả lời…"), null, { timeout: 10000 })
    await page.locator("button[role=checkbox]").filter({ hasText: q }).click()
    await page.waitForTimeout(150)
  }
  await page.getByText("Bạn biết được gì sau cuộc gọi").waitFor({ timeout: 10000 })
  let decided = false
  for (const d of s.phoneDecision) {
    const r = typeof d === "number" ? page.getByRole("radiogroup", { name: "Bước tiếp theo" }).getByRole("radio").nth(d) : page.getByRole("radio", { name: d })
    if (await r.count()) {
      await r.click()
      decided = true
      break
    }
  }
  if (!decided) throw new Error("no phone decision matched")
  await page.getByRole("button", { name: "Lưu ghi chú phone screen" }).click()
  await page.getByRole("button", { name: "Sang bước Sự cố" }).waitFor()
  await step("phone")
  await page.getByRole("button", { name: "Sang bước Sự cố" }).click()

  // Crisis
  await page.getByRole("alert").waitFor()
  if (name === "worst") {
    await expectHashRedirect(page, "#/posttest", "#/crisis", issues, "posttest skip from crisis")
    await expectHashRedirect(page, "#/dashboard", "#/crisis", issues, "future dashboard")
    await expectHashRedirect(page, "#/welcome", "#/crisis", issues, "welcome mid-game")
    await page.getByRole("alert").waitFor()
  }
  for (const a of s.crisis) await page.getByRole("checkbox", { name: a }).click()
  await page.getByRole("button", { name: "Xử lý lịch hủy" }).click()
  await page.getByRole("radio", { name: s.hm }).click()
  await page.getByRole("button", { name: "Gửi trả lời cho Hiring Manager" }).click()
  await page.getByRole("button", { name: "Sang bước Offer" }).waitFor()
  await step("crisis")
  await page.getByRole("button", { name: "Sang bước Offer" }).click()

  // Offer
  const sal = page.getByRole("slider").first()
  await sal.focus()
  for (let k = 0; k < Math.abs(s.salarySteps); k++) await page.keyboard.press(s.salarySteps > 0 ? "ArrowRight" : "ArrowLeft")
  if (s.overBand) await page.getByLabel("Đề xuất vượt band").check()
  for (const l of s.levers) await page.getByRole("checkbox", { name: l }).click()
  await page.getByRole("radio", { name: s.probation }).click()
  await step("offer")
  if (name === "best") {
    await page.getByRole("button", { name: "Quay lại bước trước" }).click()
    await page.waitForTimeout(250)
    await check(issues, hashOf(page).then((h) => h === "#/crisis"), "back button from offer did not open crisis")
    await check(issues, inReview(page), "crisis review: no banner")
    await page.getByRole("button", { name: /Bước 4: Phone screen/ }).click()
    await page.waitForTimeout(250)
    await check(issues, page.getByText("Bạn biết được gì sau cuộc gọi").isVisible(), "phone review does not show saved call")
    await page.locator("[data-continue]").click()
    await page.waitForTimeout(250)
    await check(issues, page.getByRole("radio", { name: s.probation }).getAttribute("aria-checked").then((v) => v === "true"), "offer lost in-progress choice after review")
  }
  await page.getByRole("button", { name: "Gửi offer cho" }).click()
  await page.getByRole("radio", { name: s.rejection }).click()
  await page.getByRole("radio", { name: s.data }).click()
  await page.getByRole("button", { name: "Gửi email từ chối" }).click()
  await page.getByRole("button", { name: "Sang bước Tổng kết" }).waitFor()
  await step("offer-feedback")
  await page.getByRole("button", { name: "Sang bước Tổng kết" }).click()

  // Dashboard
  for (const m of s.report) await page.getByRole("checkbox", { name: m }).click()
  await page.getByRole("button", { name: "Gửi báo cáo cuối ngày" }).click()
  await page.waitForTimeout(600)
  const dash = await page.evaluate(() => document.querySelector("main").innerText)
  await step("dashboard")
  await page.getByRole("button", { name: "Sang phần Suy ngẫm" }).click()

  // Reflection
  await page.fill("#r0", "TA làm nhiều việc hơn mình nghĩ: intake, sourcing, đàm phán.")
  await page.fill("#r1", "Sàng lọc CV vì phải đọc kỹ must-have.")
  await step("reflection")
  if (name === "mixed") {
    await page.getByRole("button", { name: "Quay lại bước trước" }).click()
    await page.waitForTimeout(300)
    await check(issues, inReview(page), "dashboard review: no banner")
    await check(issues, page.getByText("KPI cuối ngày").isVisible(), "dashboard review: KPI table missing")
    await page.goBack()
    await page.waitForTimeout(300)
    await check(issues, page.inputValue("#r0").then((v) => v.startsWith("TA làm")), "reflection lost typed answer after review")
  }
  await page.getByRole("button", { name: "Làm bài kiểm tra sau" }).click()

  // Post-test
  await answerTest(page, s.post)
  await page.getByRole("radio", { name: `${s.ratings[0]} trên 5` }).first().click()
  await page.getByRole("radio", { name: `${s.ratings[1]} trên 5` }).nth(1).click()
  await page.fill("#comment", "Trò chơi hay, Đăng nhập ữ ặ ỗ.")
  await step("posttest")
  await page.getByRole("button", { name: "Nộp bài, xem kết quả" }).click()
  await page.getByText("Cảm ơn bạn đã chơi").waitFor()
  await step("done")

  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải kết quả của tôi" }).click()])
  const csvPath = path.join(shotsDir, `..`, `.tmp-${name}-${w}.csv`)
  await dl.saveAs(csvPath)
  const csv = fs.readFileSync(csvPath, "utf8")
  fs.rmSync(csvPath)

  // Admin page
  await page.goto(url + "#admin")
  await page.waitForTimeout(300)
  const adminRows = await page.locator("tbody tr").count()
  if (process.env.DEBUG_ADMIN) console.error("ADMIN", await page.evaluate(() => location.hash), (await page.locator("main").innerText()).slice(0, 300))

  const minutes = ((Date.now() - t0) / 60000).toFixed(1)
  report.push({ name, w, words, perStep, errors, issues, minutes, adminRows, csvHeader: csv.split(/\r?\n/)[0].slice(0, 80), csvRow: csv.split(/\r?\n/)[1].slice(0, 300), dash: dash.replace(/\s+/g, " ").slice(0, 700) })
  await browser.close()
}

const strategies = stratArg === "all" ? Object.keys(STRATS) : [stratArg]
const widths = widthArg === "both" ? [1366, 375] : widthArg.split(",").map(Number)
for (const w of widths) for (const st of strategies) {
  try {
    await run(st, w)
  } catch (e) {
    report.push({ name: st, w, fatal: String(e.stack ?? e).slice(0, 1200) })
  }
}
console.log(JSON.stringify(report, null, 2))
