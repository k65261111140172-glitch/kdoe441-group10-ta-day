// v1.4 playthroughs with Playwright against the built single-file game (file://).
// Usage: node tests/playthrough.mjs [kb|rm|mute|back|noaudio|all] [width]
//   kb      = keyboard only (focus + keys, no mouse), best answers; checks music and ducking
//   rm      = prefers-reduced-motion, mouse, worst answers
//   mute    = turns music and sound effects off in the top bar, sets the volume, reloads: settings persist, nothing plays
//   back    = goes back to earlier steps and reloads mid-game, mixed answers
//   noaudio = runs the game with the audio folders missing: no script errors, generated sound instead
// Env: URL=... to test the live site, DUMP=dir to save the text of each step.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const base = process.env.URL ?? "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")
const url = base + (base.includes("?") ? "&" : "?") + "delay=" + (process.env.DELAY ?? "0.05")
const [, , modeArg = "all", widthArg = "1366"] = process.argv

const PLANS = {
  kb: {
    code: "T01",
    pre: { q1: ["Đăng tin tuyển dụng lên mạng"], q2: ["Tổng số CV"], q3: ["Ứng viên A"], q4: ["chỉ đăng tin"], q5: ["AI tự động gửi offer"] },
    post: "correct",
    intake: ["start", "jdChange", "band"],
    alloc: [2, 1, 0, 4, 3],
    bool: '("xuất nhập khẩu" OR "import export") AND (IELTS OR "tiếng Anh") AND Excel NOT (senior OR manager)',
    screening: "correct",
    phone: ["behavioural", "skill", "practical"],
    crisis: ["Gọi ngay cho ứng viên", "Báo ngay cho Hiring Manager"],
    hm: "Trả lời bằng số liệu",
    salarySteps: 4,
    levers: ["đào tạo nghiệp vụ hải quan", "Lộ trình phát triển"],
    probation: 60,
    rejection: "Cảm ơn, nêu kết quả rõ ràng",
    data: "Hỏi ý kiến ứng viên",
    report: ["Fulfillment rate so với", "Time-to-fill / lead time"],
    ratings: [5, 4],
  },
  rm: {
    code: "T02",
    pre: "correct",
    post: { q1: ["Ký hợp đồng"], q2: ["Số giờ TA"], q3: ["Ứng viên D"], q4: ["AI làm cho", "không cần tiếng Anh"], q5: ["Chatbot"] },
    intake: ["vague", "where", "context"],
    alloc: [0, 5, 5, 0, 0],
    bool: '"xuất nhập khẩu" OR IELTS OR Excel OR "Hà Nội"',
    screening: "ats",
    phone: ["leading", "personal", "motivation"],
    crisis: ["Gửi email nhắc ứng viên", "Chờ đến 16:00"],
    hm: "Đồng ý: gửi offer ngay",
    salarySteps: -2,
    levers: ["Thưởng thêm nếu ứng viên nhận offer"],
    probation: 90,
    rejection: "Không gửi gì",
    data: "Chia sẻ hồ sơ cho công ty đối tác",
    report: ["Số lượt xem tin", "Tổng số CV nhận được"],
    ratings: [2, 1],
  },
  back: {
    code: "T03",
    pre: { q1: ["Sàng lọc CV"], q2: ["Tổng số CV"], q3: ["Ứng viên C"], q4: ["làm việc với trưởng", "chỉ đăng tin"], q5: ["ATS chấm điểm"] },
    post: "correct",
    intake: ["start", "context", "vague"],
    alloc: [3, 3, 1, 2, 1],
    bool: '("xuất nhập khẩu" OR logistics) AND IELTS',
    screening: "mixed",
    phone: ["motivation", "behavioural", "leading"],
    crisis: ["Đề xuất phỏng vấn online", "Báo ngay cho Hiring Manager"],
    hm: "Hỏi lại: chị cần người",
    salarySteps: 0,
    levers: ["hybrid"],
    probation: 30,
    rejection: "Mẫu chung",
    data: "Xóa toàn bộ dữ liệu",
    report: ["Fulfillment rate so với", "Số giờ bạn làm thêm"],
    ratings: [4, 3],
  },
}

PLANS.mute = { ...PLANS.kb, code: "T04" }
PLANS.noaudio = { ...PLANS.back, code: "T05" }

const CORRECT = { q1: ["Sàng lọc CV và tìm nguồn"], q2: ["Fulfillment rate so với kế hoạch headcount"], q3: ["Ứng viên C"], q4: ["làm việc với trưởng", "phải xóa dữ liệu"], q5: ["ATS chấm điểm"] }
const REASON = { english: "Thiếu IELTS", excel: "Thiếu Excel", start: "Không thể nhận việc", gap: "khoảng trống", ats: "Điểm ATS thấp" }
const MISS = { buzzword: "english", senior: "start", lowEnglish: "english" }

const results = []

async function run(mode, w) {
  const s = PLANS[mode]
  const kb = mode === "kb"
  let startUrl = url
  if (mode === "noaudio") {
    // the same build without public/sfx and public/music next to it
    const dir = path.resolve("tests/tmp/noaudio")
    fs.mkdirSync(dir, { recursive: true })
    fs.copyFileSync(path.resolve("dist/index.html"), path.join(dir, "index.html"))
    startUrl = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/") + url.slice(url.indexOf("?"))
  }
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: w, height: w >= 1440 ? 900 : w < 500 ? 844 : 768 }, reducedMotion: mode === "rm" ? "reduce" : "no-preference", acceptDownloads: true })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  const missingFiles = []
  const issues = []
  const shots = []
  const words = {}
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("console", (m) => {
    if (m.type() !== "error") return
    // a missing audio file is logged by the browser itself; the game falls back to generated sound
    if (mode === "noaudio" && /ERR_FILE_NOT_FOUND|Failed to load resource/.test(m.text())) missingFiles.push(m.text().slice(0, 80))
    else errors.push(m.text())
  })
  page.on("requestfailed", (r) => mode === "noaudio" && missingFiles.push(r.url().split("/").slice(-2).join("/")))
  const audio = () => page.evaluate(() => window.__taAudio ?? {})
  const t0 = Date.now()
  await page.goto(startUrl)

  // ---------- helpers
  /** Activate a control: keyboard (focus + key) in kb mode, else a mouse click. */
  const act = async (loc, key = "Enter") => {
    await loc.waitFor({ state: "visible" })
    if (kb) {
      await loc.focus()
      await page.keyboard.press(key)
    } else await loc.click()
  }
  /** Open an earlier step: the 7-dot navigator on laptops, the "Bước n/7" menu on phones. */
  const gotoStep = async (stage) => {
    if (w < 1024) {
      await act(page.locator("[data-step-menu]"))
      await act(page.locator(`[data-menu-step="${stage}"]`))
    } else await act(page.locator(`[data-step="${stage}"]`))
  }
  const check = (cond, msg) => {
    if (!cond) issues.push(msg)
  }
  const hash = () => page.evaluate(() => location.hash)
  const clock = () => page.locator("[data-clock]").first().getAttribute("data-clock")
  const inReview = () => page.getByText("Bạn đang xem lại bước này").isVisible().catch(() => false)
  const record = async (label) => {
    const t = await page.evaluate(() => document.querySelector("main")?.innerText ?? "")
    words[label] = t.split(/\s+/).filter(Boolean).length
    if (process.env.DUMP) {
      fs.mkdirSync(process.env.DUMP, { recursive: true })
      fs.writeFileSync(path.join(process.env.DUMP, `${label}.txt`), t)
    }
    const over = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
    check(!over, `${label}: horizontal overflow`)
    // content cut off at the right edge (even when a parent hides the overflow)
    const cut = await page.evaluate(() => {
      const out = []
      for (const el of document.querySelectorAll("main *, header *")) {
        const r = el.getBoundingClientRect()
        if (!r.width || (r.right <= window.innerWidth + 1 && r.left >= -1) || el.closest(".sr-only,[aria-hidden=true]")) continue
        let scroller = false
        for (let a = el.parentElement; a; a = a.parentElement) if (/(auto|scroll)/.test(getComputedStyle(a).overflowX)) scroller = true
        if (!scroller) out.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" ends at ${Math.round(r.right)}`)
      }
      return out.slice(0, 2)
    })
    check(!cut.length, `${label}: content past the right edge: ${cut.join("; ")}`)
    if (label !== "welcome" && label !== "done" && !(await inReview())) {
      const anchors = await page.locator("[data-anchor]:visible").count()
      check(anchors === 1, `${label}: ${anchors} task anchors (want exactly 1)`)
    }
    if (process.env.SHOTS) await shoot(label)
  }
  /** Screenshot + layout checks for the review board (SHOTS=dir). */
  const shoot = async (label) => {
    await page.waitForTimeout(250)
    const dir = process.env.SHOTS
    fs.mkdirSync(dir, { recursive: true })
    await page.screenshot({ path: path.join(dir, `${w}-${label}.jpg`), type: "jpeg", quality: 70 })
    const m = await page.evaluate(() => {
      const lum = (c) => {
        const v = c.match(/[\d.]+/g).map(Number)
        const f = (x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
        return { L: 0.2126 * f(v[0]) + 0.7152 * f(v[1]) + 0.0722 * f(v[2]), a: v[3] ?? 1, rgb: v.slice(0, 3) }
      }
      const bgOf = (el) => {
        for (let e = el; e; e = e.parentElement) {
          const b = getComputedStyle(e).backgroundColor
          const l = lum(b)
          if (l.a > 0.5) return l
        }
        return lum("rgb(255,255,255)")
      }
      const header = document.querySelector("header")
      const hb = header?.getBoundingClientRect()
      const nav = document.querySelector('nav[aria-label="Điều hướng bước"]')
      const shell = nav?.parentElement
      // whole step (content + sticky nav) height against the viewport
      const stepBottom = shell ? shell.getBoundingClientRect().bottom + window.scrollY : document.querySelector("main").scrollHeight
      const grey = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const t = n.textContent.trim()
        const el = n.parentElement
        if (!t || !el || el.closest("[aria-hidden=true],[disabled],[data-disabled],svg,.sr-only,[hidden],[data-sonner-toaster],number-flow-react")) continue
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        const cs = getComputedStyle(el)
        if (cs.visibility === "hidden" || (Number(cs.opacity) < 0.95 && !/^([+−-]|[+−-]?[\d.,]+( ngày)?|ngày)$/.test(t))) { grey.push(`opacity ${cs.opacity}: ${t.slice(0, 40)}`); continue }
        const fg = lum(cs.color), bg = bgOf(el)
        const [r1, g1, b1] = fg.rgb
        const [r2, g2, b2] = bg.rgb
        const sat = Math.max(Math.max(r1, g1, b1) - Math.min(r1, g1, b1), Math.max(r2, g2, b2) - Math.min(r2, g2, b2))
        const ratio = (Math.max(fg.L, bg.L) + 0.05) / (Math.min(fg.L, bg.L) + 0.05)
        if (sat < 40 && ratio < 7) grey.push(`${ratio.toFixed(1)}:1 ${cs.color}: ${t.slice(0, 40)}`)
      }
      return {
        headerH: hb ? Math.round(hb.height) : 0,
        headerOneRow: header ? [...header.querySelectorAll("button,a,[data-clock]")].filter((e) => {
          if (!e.getBoundingClientRect().width) return false
          for (let a = e; a && a !== header; a = a.parentElement) if (["absolute", "fixed"].includes(getComputedStyle(a).position)) return false
          return true
        }).every((e) => e.getBoundingClientRect().bottom <= hb.bottom + 1) : false,
        stepH: Math.round(stepBottom),
        vh: window.innerHeight,
        dots: document.body.innerText.includes(" · "),
        callout: !!document.querySelector("[data-callout]"),
        grey: [...new Set(grey)].slice(0, 8),
      }
    })
    shots.push({ label, ...m })
  }
  /** Fails the run if something (even invisible) sits on top of a primary button. */
  const assertClickable = async (loc, label) => {
    await loc.scrollIntoViewIfNeeded()
    const hit = await loc.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return top === el || el.contains(top) ? null : (top?.outerHTML ?? "nothing").slice(0, 120)
    })
    check(!hit, `${label}: button covered by ${hit}`)
  }
  const next = async (name) => {
    const b = page.getByRole("button", { name })
    await b.waitFor()
    await page.waitForFunction((el) => !el.disabled, await b.elementHandle(), { timeout: 12000 })
    await assertClickable(b, String(name))
    await act(b)
  }
  /** One question per screen: pick, "Tiếp", … ; the last screen is submitted by the caller ("Nộp bài"). */
  const answerTest = async (ans, post) => {
    const a = ans === "correct" ? CORRECT : ans
    const qs = ["q1", "q2", "q3", "q4", "q5"]
    for (const [n, q] of qs.entries()) {
      await page.getByText(`Câu ${n + 1}/5`).waitFor()
      const nextBtn = page.locator("[data-test-next]")
      check(await nextBtn.isDisabled(), `test ${q}: Tiếp enabled before answering`)
      check(await page.locator("[data-reason-hint]").isVisible(), `test ${q}: no reason next to the disabled button`)
      for (const t of a[q]) await act(page.getByRole(q === "q4" ? "checkbox" : "radio", { name: t }).first(), "Space")
      if (n === 1 && mode === "back") {
        // "Quay lại" inside the test keeps the earlier answer
        await act(page.locator("[data-test-back]"))
        await page.getByText("Câu 1/5").waitFor()
        check((await page.locator('[role=radio][aria-checked="true"]').count()) === 1, "test: going back lost the answer to question 1")
        await act(page.locator("[data-test-next]"))
        await page.getByText("Câu 2/5").waitFor()
      }
      if (n < qs.length - 1 || post) {
        await assertClickable(nextBtn, `test ${q} Tiếp`)
        await act(nextBtn)
      }
    }
  }

  // ---------- welcome
  await record("welcome")
  const a0 = await audio()
  check(!a0.unlocked && !a0.musicPlaying, `welcome: audio active before "Bắt đầu" (${JSON.stringify(a0)})`)
  if (kb) {
    await page.locator("#tester").focus()
    await page.keyboard.press("Control+A")
    await page.keyboard.type(s.code)
  } else await page.fill("#tester", s.code)
  await act(page.getByRole("checkbox").first(), "Space")
  await act(page.getByRole("button", { name: "Bắt đầu", exact: true }))

  // ---------- pre-test (one question per screen)
  await page.getByText("Câu 1/5").waitFor()
  check(!(await audio()).musicPlaying, `music playing during the pre-test (${JSON.stringify(await audio())})`)
  await record("pretest")
  await answerTest(s.pre)
  await next("Nộp bài")

  // ---------- intake
  await page.locator("[data-question]").first().waitFor()
  const callout = await page.locator("[data-callout]").isVisible().catch(() => false)
  if (process.env.SHOTS) await shoot("intake-task")
  check(callout, "intake: glossary callout not shown")
  if (mode === "mute") {
    // turn music and sound effects off and lower the volume in the top bar, then reload
    await page.locator("[data-audio-menu]").click()
    await page.getByRole("switch", { name: "Nhạc nền" }).click()
    await page.getByRole("switch", { name: "Hiệu ứng âm thanh" }).click()
    await page.locator("[data-volume] [role=slider]").focus()
    for (let k = 0; k < 4; k++) await page.keyboard.press("ArrowLeft")
    await page.keyboard.press("Escape")
    await page.reload()
    await page.locator("[data-question]").first().waitFor()
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem("taday.v1.settings") ?? "{}"))
    check(st.music === false && st.sfx === false && st.volume === 0.8, `settings not saved after reload: ${JSON.stringify(st)}`)
    if (w >= 640) check((await page.locator('[data-toggle="music"]').getAttribute("aria-pressed")) === "false", "music toggle not off after reload")
    await page.waitForTimeout(800)
    const am = await audio()
    check(!am.musicPlaying, `mute: music still playing (${JSON.stringify(am)})`)
  } else if (mode !== "noaudio") {
    const ok = await page.waitForFunction(() => window.__taAudio?.musicPlaying, null, { timeout: 4000 }).then(() => true, () => false)
    check(ok, `intake: music did not start (${JSON.stringify(await audio())})`)
  }
  if (mode === "back") {
    for (const [req, exp] of [["#/pretest", "#/intake"], ["#/posttest", "#/intake"], ["#/offer", "#/intake"]]) {
      await page.evaluate((h) => (location.hash = h), req)
      await page.waitForTimeout(200)
      check((await hash()) === exp, `requested ${req}, landed ${await hash()}`)
    }
  }
  for (const [i, q] of s.intake.entries()) {
    const b = page.locator(`[data-question="${q}"]`)
    await page.waitForFunction((id) => !document.querySelector(`[data-question="${id}"]`)?.disabled, q)
    await act(b)
    if (mode === "back" && i === 0) {
      await page.waitForFunction((id) => document.querySelector(`[data-question="${id}"]`)?.disabled, q)
      await page.waitForTimeout(400)
      await page.reload()
      await page.locator("[data-question]").first().waitFor()
      check(await page.locator(`[data-question="${q}"]`).isDisabled(), "reload mid-intake lost the asked question")
    }
  }
  await page.getByRole("button", { name: "Sang bước Sourcing" }).waitFor({ timeout: 20000 })
  await record("intake")
  await next("Sang bước Sourcing")

  // ---------- sourcing
  const sliders = page.getByRole("slider")
  for (let i = 0; i < s.alloc.length; i++) {
    if (!s.alloc[i]) continue
    await sliders.nth(i).focus()
    for (let k = 0; k < s.alloc[i]; k++) await page.keyboard.press("ArrowRight")
  }
  const box = page.locator("[data-boolean]")
  if (kb) {
    await box.focus()
    await page.keyboard.type("(IELTS")
    await page.waitForTimeout(400)
    check(await page.getByText("Thiếu dấu ) để đóng ngoặc.").isVisible(), "sourcing: no friendly syntax error")
    await page.keyboard.press("Control+A")
    await page.keyboard.press("Delete")
    await page.keyboard.type(s.bool)
  } else await box.fill(s.bool)
  await page.waitForTimeout(400)
  const matchText = await page.locator("#bool-status").innerText()
  check(/\d+ hồ sơ khớp/.test(matchText), `sourcing: no match count (${matchText})`)
  if (mode === "back") {
    await page.reload()
    await page.locator("[data-boolean]").waitFor()
    check((await page.locator("[data-boolean]").inputValue()) === s.bool, "reload mid-sourcing lost the Boolean string")
  }
  if (process.env.SHOTS) await shoot("sourcing-task")
  await act(page.locator("[data-submit]"))
  await page.getByRole("button", { name: "Sang bước Lọc CV" }).waitFor()
  if (mode === "back") {
    const c0 = await clock()
    await page.reload()
    await page.getByRole("button", { name: "Sang bước Lọc CV" }).waitFor()
    check((await clock()) === c0, `reload changed clock ${c0} to ${await clock()}`)
  }
  if (mode === "back") {
    // a new tab (new visit, e.g. the next tester) must open on Welcome with a "Chơi tiếp" choice
    const tab = await ctx.newPage()
    await tab.goto(url)
    const card = await tab.getByText("Lượt chơi đang dở trên máy này").waitFor({ timeout: 5000 }).then(() => true, () => false)
    check(card, "new tab did not show Welcome with the saved game")
    check(!(await tab.locator("[data-question],[data-boolean]").count()), "new tab jumped straight into the game")
    await tab.locator("[data-resume]").click()
    await tab.getByRole("button", { name: "Sang bước Lọc CV" }).waitFor()
    check((await tab.evaluate(() => location.hash)) === "#/sourcing", "Chơi tiếp did not return to sourcing")
    await tab.reload()
    check(await tab.getByRole("button", { name: "Sang bước Lọc CV" }).isVisible(), "reload after Chơi tiếp went back to Welcome")
    await tab.close()
  }
  await record("sourcing")
  await next("Sang bước Lọc CV")

  // ---------- screening (kanban)
  await page.locator("[data-card]").first().waitFor()
  const archs = ["polished", "buzzword", "plain", "gap", "senior", "lowEnglish"]
  const target = {}
  for (const a of archs) {
    if (s.screening === "correct") target[a] = a === "plain" ? "phone" : a === "gap" ? "shortlist" : "reject"
    else if (s.screening === "ats") target[a] = "ats"
    else target[a] = a === "plain" || a === "polished" ? "shortlist" : "reject"
  }
  let first = true
  for (const a of archs) {
    const card = page.locator(`[data-card="${a}"]`)
    await act(card.locator("[data-open]"))
    const sheet = page.getByRole("dialog")
    await sheet.waitFor()
    const cvText = await sheet.locator("article").innerText()
    if (first) {
      await act(sheet.locator("[data-jd-toggle]"), "Space")
      check((await sheet.locator("mark[data-jd]").count()) > 0, "screening: JD matching highlights nothing")
      await record("screening-cv")
      first = false
    }
    const ats = Number((await sheet.getByText(/Match \d+%/).first().innerText()).match(/\d+/)[0])
    let to = target[a]
    if (to === "ats") to = ats >= 80 ? "shortlist" : "reject"
    let reason
    if (to === "reject") {
      if (s.screening === "correct") reason = a === "polished" ? (cvText.includes("45 days") ? REASON.start : REASON.excel) : REASON[MISS[a]]
      else if (s.screening === "ats") reason = REASON.ats
      else reason = a === "gap" ? REASON.gap : REASON[MISS[a]] ?? REASON.english
    }
    await page.waitForTimeout(300) // let the sheet finish opening before Escape
    await page.keyboard.press("Escape")
    const closed = await sheet.waitFor({ state: "hidden", timeout: 2000 }).then(() => true, () => false)
    if (!closed) {
      const info = await page.evaluate(() => ({ active: document.activeElement?.outerHTML.slice(0, 160), toasts: document.querySelectorAll("[data-sonner-toast]").length, layers: [...document.querySelectorAll("[role=dialog],[role=menu],[role=listbox],[data-radix-popper-content-wrapper]")].map((e) => e.getAttribute("role") || "popper") }))
      issues.push(`Escape did not close CV sheet (${a}): ${JSON.stringify(info)}`)
      await page.keyboard.press("Escape")
      await sheet.waitFor({ state: "hidden" })
    }
    if (kb && a === "plain") {
      // keyboard drag with dnd-kit: Space to lift, arrows to move, Space to drop
      await card.locator("[data-grip]").focus()
      await page.keyboard.press("Space")
      await page.waitForTimeout(200)
      await page.keyboard.press(w < 768 ? "ArrowDown" : "ArrowRight")
      await page.waitForTimeout(200)
      await page.keyboard.press("Space")
      await page.waitForTimeout(300)
      const col = await page.locator(`[data-card="${a}"]`).evaluate((el) => el.closest("[data-col]")?.getAttribute("data-col"))
      check(col === "phone", `keyboard drag moved plain to ${col}, expected phone`)
      if (col !== "phone") await moveVia(page, act, a, "phone")
    } else await moveVia(page, act, a, to)
    if (reason) {
      await act(page.locator(`[data-card="${a}"] [data-reason]`))
      await act(page.getByRole("option", { name: reason }).first())
    }
  }
  await record("screening")
  await act(page.locator("[data-submit]"))
  await page.getByRole("button", { name: "Sang bước Phone screen" }).waitFor()
  if (mode === "back") {
    const c0 = await clock()
    await gotoStep("intake")
    await page.waitForTimeout(250)
    check(await inReview(), "nav to intake: no review note")
    check((await page.locator("[data-next]:visible").count()) === 0, "review intake shows a next button")
    await page.evaluate(() => (location.hash = "#/sourcing"))
    await page.waitForTimeout(250)
    check(await page.locator("[data-boolean]:visible").isDisabled(), "review sourcing: input editable")
    check((await clock()) === c0, `review changed clock ${c0} to ${await clock()}`)
    await act(page.locator("[data-back]:visible"))
    await page.waitForTimeout(250)
    check((await hash()) === "#/intake", `Quay lại from sourcing review went to ${await hash()}`)
    await act(page.locator("[data-continue]:visible"))
    await page.waitForTimeout(250)
    check((await hash()) === "#/screening", `continue landed on ${await hash()}`)
  }
  await next("Sang bước Phone screen")

  // ---------- phone
  await page.locator("[data-phone-q]").first().waitFor()
  await page.waitForFunction(() => !document.querySelector("[data-phone-q]")?.disabled, null, { timeout: 15000 })
  check(await page.getByText("Đã kết nối").isVisible(), "phone: no 'Đã kết nối' state")
  if (mode !== "mute" && mode !== "noaudio") {
    // ducking fades over 600 ms
    await page.waitForFunction(() => window.__taAudio?.musicVolume <= 0.06, null, { timeout: 2000 }).catch(() => {})
    const ap = await audio()
    check(ap.ducks >= 1 && ap.musicVolume <= 0.06, `phone: music not ducked during the call (${JSON.stringify(ap)})`)
  }
  if (process.env.SHOTS) await shoot("phone-task")
  for (const [i, q] of s.phone.entries()) {
    await page.waitForFunction((id) => !document.querySelector(`[data-phone-q="${id}"]`)?.disabled, q, { timeout: 15000 })
    await act(page.locator(`[data-phone-q="${q}"]`))
    await page.locator(`[data-feedback="${q}"]`).waitFor({ timeout: 15000 })
    if (mode === "back" && i === 0) {
      await page.waitForTimeout(300)
      await page.reload()
      await page.locator("[data-phone-q]").first().waitFor()
      check(await page.locator(`[data-phone-q="${q}"]`).isDisabled(), "reload mid-call lost the asked question")
      await gotoStep("intake")
      await page.reload()
      await page.waitForTimeout(300)
      check(await inReview(), "reload during review lost review mode")
      await act(page.locator("[data-continue]:visible"))
      await page.waitForTimeout(250)
      check((await hash()) === "#/phone", "continue from review did not return to phone")
    }
  }
  if (s.phone.includes("personal")) check((await page.locator('[data-feedback="personal"]').innerText()).length < 120, "personal question reason longer than one line")
  await page.getByText("Bạn biết được gì").waitFor()
  await act(page.getByRole("radiogroup", { name: "Bước tiếp theo với ứng viên" }).getByRole("radio").nth(mode === "kb" ? 0 : 1), "Space")
  await act(page.locator("[data-submit]"))
  await page.getByRole("button", { name: "Sang bước Sự cố" }).waitFor()
  await record("phone")
  await next("Sang bước Sự cố")

  // ---------- crisis (dialog)
  let dlg = page.getByRole("dialog")
  await dlg.waitFor()
  check(await dlg.locator("[data-crisis-timer]").isVisible(), "crisis: timer missing")
  if (process.env.SHOTS) await shoot("crisis-task")
  if (mode === "kb") await act(dlg.locator("[data-extend]"))
  if (mode === "back") {
    await page.reload()
    await act(page.locator("[data-open-crisis]")).catch(() => {})
    dlg = page.getByRole("dialog")
    await dlg.waitFor()
  }
  for (const a of s.crisis) await act(dlg.getByRole("checkbox", { name: a }), "Space")
  await act(dlg.locator("[data-crisis-next]"))
  await act(dlg.getByRole("radio", { name: s.hm }), "Space")
  await act(dlg.locator("[data-crisis-submit]"))
  await page.getByRole("button", { name: "Sang bước Offer" }).waitFor()
  await record("crisis")
  await next("Sang bước Offer")

  // ---------- offer
  await page.getByRole("slider").first().focus()
  for (let k = 0; k < Math.abs(s.salarySteps); k++) await page.keyboard.press(s.salarySteps > 0 ? "ArrowRight" : "ArrowLeft")
  for (const l of s.levers) await act(page.getByRole("checkbox", { name: l }), "Space")
  await act(page.locator(`[data-probation="${s.probation}"]`))
  if (mode === "back") {
    await page.reload()
    await page.locator(`[data-probation="${s.probation}"]`).waitFor()
    check((await page.locator(`[data-probation="${s.probation}"]`).getAttribute("aria-checked")) === "true", "reload mid-offer lost probation choice")
  }
  await record("offer")
  await page.evaluate(() => {
    window.__sawSending = false
    new MutationObserver(() => document.body.innerText.includes("Đang gửi…") && (window.__sawSending = true)).observe(document.body, { subtree: true, childList: true, characterData: true })
  })
  await act(page.locator("[data-send]"))
  await page.getByText("Đã gửi").first().waitFor()
  const sawSending = await page.evaluate(() => window.__sawSending)
  check(sawSending, "offer: no 'Đang gửi…' state")
  await page.getByText("Đã gửi").first().waitFor()
  await next("Soạn thư từ chối")
  await act(page.getByRole("radio", { name: s.rejection }), "Space")
  await act(page.getByRole("radio", { name: s.data }), "Space")
  await act(page.locator("[data-send]"))
  await page.getByRole("button", { name: "Sang bước Tổng kết" }).waitFor()
  await record("offer-feedback")
  await next("Sang bước Tổng kết")

  // ---------- dashboard
  await page.locator("[data-submit]").waitFor()
  if (process.env.SHOTS) await shoot("dashboard-task")
  for (const m of s.report) await act(page.getByRole("checkbox", { name: m }), "Space")
  await act(page.locator("[data-submit]"))
  await page.locator("[data-timeline]").first().waitFor()
  check(await page.locator("[data-headline]").isVisible(), "dashboard: no headline result")
  check((await page.locator("main [data-kpi]").count()) === 4, "dashboard: not 4 KPI cards")
  check((await page.locator("[data-comp]").count()) >= 2, "dashboard: strongest/weakest not highlighted")
  // the misses come first and the top ones are open
  const verdicts = await page.locator("[data-verdict]").evaluateAll((els) => els.map((e) => e.getAttribute("data-verdict")))
  check(verdicts.lastIndexOf("bad") < Math.max(0, verdicts.findIndex((v) => v !== "bad")) || !verdicts.includes("bad") || verdicts.every((v) => v === "bad"), `dashboard: misses not first (${verdicts})`)
  if (verdicts[0] === "bad") check((await page.locator("[data-timeline]").first().getAttribute("aria-expanded")) === "true", "dashboard: top miss not open")
  // every row opens and closes (keyboard in kb mode)
  for (const row of await page.locator("[data-timeline]").all()) {
    const was = await row.getAttribute("aria-expanded")
    await act(row)
    check((await row.getAttribute("aria-expanded")) !== was, "dashboard: row did not toggle")
    await act(row)
    check((await row.getAttribute("aria-expanded")) === was, "dashboard: row did not toggle back")
  }
  if (verdicts[0] !== "bad") await act(page.locator("[data-timeline]").first())
  check(await page.getByText("TA có kinh nghiệm sẽ").first().isVisible(), "dashboard: expert note not shown")
  await record("dashboard")
  // "Xem thêm": opens fully, nothing hidden behind the bottom bar
  await act(page.locator("[data-more]"))
  await page.locator("#dash-more").waitFor()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(400)
  const clip = await page.evaluate(() => {
    const m = document.querySelector("#dash-more").getBoundingClientRect()
    const nav = document.querySelector('nav[aria-label="Điều hướng bước"]').getBoundingClientRect()
    return Math.round(m.bottom - nav.top)
  })
  check(clip <= 0, `dashboard: Xem thêm hidden ${clip}px behind the bottom bar`)
  if (process.env.SHOTS) await shoot("dashboard-more")
  await act(page.locator("[data-more]"))
  await next("Tiếp tục: Suy ngẫm")

  // ---------- reflection
  if (process.env.SAVE_AT === "reflection") {
    await page.locator("#r0").waitFor()
    fs.writeFileSync("tests/tmp/state-reflection.json", await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage)))))
  }
  const r0 = page.locator("#r0")
  if (kb) {
    await r0.focus()
    await page.keyboard.type("TA làm nhiều việc hơn mình nghĩ.")
  } else await r0.fill("TA làm nhiều việc hơn mình nghĩ.")
  if (mode === "back") {
    await page.waitForTimeout(200)
    await page.reload()
    await page.locator("#r0").waitFor()
    check((await page.locator("#r0").inputValue()).startsWith("TA làm"), "reload lost reflection answer")
    await act(page.locator("[data-back]:visible"))
    await page.waitForTimeout(300)
    check(await inReview(), "dashboard review: no note")
    await page.goBack()
    await page.waitForTimeout(300)
  }
  await record("reflection")
  await next("Làm bài kiểm tra sau")

  // ---------- post-test (one question per screen, then the 2 ratings)
  await page.getByText("Câu 1/5").waitFor()
  await page.waitForFunction(() => !window.__taAudio?.musicPlaying, null, { timeout: 1500 }).catch(() => {})
  check(!(await audio()).musicPlaying, `music playing during the post-test (${JSON.stringify(await audio())})`)
  await record("posttest")
  await answerTest(s.post, true)
  await page.getByText("Góp ý cho nhóm").first().waitFor()
  await act(page.getByRole("radio", { name: `${s.ratings[0]} trên 5` }).first(), "Space")
  await act(page.getByRole("radio", { name: `${s.ratings[1]} trên 5` }).nth(1), "Space")
  await next("Nộp bài")
  await page.getByText("Cảm ơn bạn đã chơi").waitFor()
  await record("done")

  if (mode === "mute") check(!(await audio()).lastSfx, `mute: a sound effect played (${(await audio()).lastSfx})`)
  results.push({ mode, w, minutes: ((Date.now() - t0) / 60000).toFixed(1), words, totalWords: Object.values(words).reduce((a, b) => a + b, 0), errors, issues, ...(missingFiles.length ? { missingFiles: [...new Set(missingFiles)].length } : {}), ...(shots.length ? { shots } : {}) })
  await browser.close()
}

/** Move a card with its "Chuyển sang…" menu. */
async function moveVia(page, act, arch, to) {
  await act(page.locator(`[data-card="${arch}"] [data-move]`))
  await act(page.locator(`[role=menuitem][data-to="${to}"]`))
  await page.waitForTimeout(120)
}

const modes = modeArg === "all" ? ["kb", "rm", "mute", "back", "noaudio"] : modeArg.split(",")
for (const m of modes)
  for (const w of widthArg.split(",").map(Number)) {
    try {
      await run(m, w)
    } catch (e) {
      results.push({ mode: m, w, fatal: String(e.stack ?? e).slice(0, 1500) })
    }
  }
console.log(JSON.stringify(results, null, 2))
