// v1.4 playthroughs with Playwright against the built single-file game (file://).
// Usage: node tests/playthrough.mjs [kb|rm|mute|back|noaudio|all] [width]
//   kb      = keyboard only (focus + keys, no mouse), best answers; checks music and ducking
//   rm      = prefers-reduced-motion, mouse, worst answers
//   mute    = turns music and sound effects off in the top bar, sets the volume, reloads: settings persist, nothing plays
//   back    = goes back to earlier steps and reloads mid-game, mixed answers
//   noaudio = runs the game with the audio folders missing: no script errors, generated sound instead
// Env: URL=... to test the live site, DUMP=dir to save the text of each step.
//   STATE_OUT=file saves the finished runs on this "device" at the end; STATE_IN=file starts with them,
//   so two runs (e.g. kb then 390) end up in one admin CSV like two testers on one laptop.
//   CODE=TEAM01 overrides the tester code. Results go to a local stub of the Google Sheet endpoint unless
//   SHEET=live (then the row really reaches the sheet). OFFLINE=1 submits the final test offline, then
//   reconnects and checks the queued row is sent exactly once.
import { chromium } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import fs from "node:fs"
import path from "node:path"

const base = process.env.URL ?? "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")
const url = base + (base.includes("?") ? "&" : "?") + "delay=" + (process.env.DELAY ?? "0.05")
const [, , modeArg = "all", widthArg = "1366"] = process.argv

/** Not counted at all: documents (.paper, CVs, email previews, the JD), the glossary, term and meter cards. */
const DOC_SKIP = '.sr-only, .paper, [data-paper], [data-glossary], .term-card, article[data-archetype], section[aria-labelledby$="preview-h"], [data-card], .doc-frame'
/** v1.8.2: the 60-word limit is for instruction/story text only, so situation lines and options are skipped too
 *  (they are counted in `totals`, the words a player reads on the screen: about 150 at most on a decision screen). */
const WORD_SKIP = DOC_SKIP + ", [data-situation], [data-opt], [data-score-breakdown], [data-grade-cutoffs], [data-report], [data-funnel-bridge], [data-criterion-fix]"

/** An open modal (sheet or dialog); a meter card is a popover with role=dialog too, so it is left out. */
const MODAL = "[role=dialog][data-state=open]:not([data-anchored-card])"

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
    crisis: ["Gọi ngay cho ứng viên", "Báo ngay Hiring Manager"],
    hm: "Đưa số liệu",
    salarySteps: 4,
    levers: ["Học nghiệp vụ hải quan", "Review lương và vị trí"],
    probation: 60,
    rejection: "Cảm ơn ứng viên, nói rõ kết quả",
    data: "Hỏi ý kiến ứng viên",
    report: ["Fulfillment rate:", "Time-to-fill:"],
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
    levers: ["Thưởng thêm một khoản"],
    probation: 90,
    rejection: "Không gửi thư",
    data: "Gửi hồ sơ cho công ty đối tác",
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
    crisis: ["Nhắn ứng viên chuyển sang phỏng vấn online", "Báo ngay Hiring Manager"],
    hm: "Hỏi lại: chị cần người",
    salarySteps: 0,
    levers: ["Làm việc tại nhà"],
    probation: 30,
    rejection: "Gửi thư mẫu chung",
    data: "Xóa hồ sơ khi đợt",
    report: ["Fulfillment rate:", "Số giờ bạn làm thêm"],
    ratings: [4, 3],
  },
}

PLANS.mute = { ...PLANS.kb, code: "T04" }
PLANS.noaudio = { ...PLANS.back, code: "T05" }

const CORRECT = { q1: ["Sàng lọc CV và tìm nguồn"], q2: ["Fulfillment rate so với kế hoạch headcount"], q3: ["Ứng viên C"], q4: ["làm việc với trưởng", "phải xóa dữ liệu"], q5: ["ATS chấm điểm"] }
const REASON = { english: "Thiếu IELTS", excel: "Thiếu Excel", start: "Không nhận việc được", gap: "khoảng trống", ats: "Điểm match ATS thấp" }
const MISS = { buzzword: "english", senior: "start", lowEnglish: "english" }

const results = []
const langScreens = new Set()
const APP_VERSION = fs.readFileSync(path.resolve("src/config.js"), "utf8").match(/APP_VERSION = "([^"]+)"/)[1]
const ENDPOINT = "https://script.google.com/macros/s/"
const PAYLOAD_KEYS = "sessionId testerCode appVersion startedAt finishedAt durationMin pre post preAnswers postAnswers usefulness intention comment device".split(" ")

async function run(mode, w) {
  const s = { ...PLANS[mode], ...(process.env.CODE ? { code: process.env.CODE } : {}) }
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
  const seeded = process.env.STATE_IN && fs.existsSync(process.env.STATE_IN) ? JSON.parse(fs.readFileSync(process.env.STATE_IN, "utf8")) : undefined
  if (seeded)
    await ctx.addInitScript((items) => {
      if (sessionStorage.getItem("__seeded")) return
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v)
      sessionStorage.setItem("__seeded", "1")
    }, seeded)
  const earlier = seeded ? Object.values(JSON.parse(seeded["taday.v1.sessions"] ?? "{}")).map((x) => x.testerCode) : []
  // the Google Sheet endpoint: every POST is recorded; it only reaches the real sheet with SHEET=live
  const posts = []
  let netOff = false
  await ctx.route(ENDPOINT + "**", async (route) => {
    const req = route.request()
    // routes run before the offline emulation, so refuse here too while "offline"
    if (netOff) return route.abort("internetdisconnected")
    if (req.method() === "POST") posts.push({ body: req.postData(), ct: req.headers()["content-type"] })
    if (process.env.SHEET === "live") await route.continue()
    else await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })
  })
  // v1.8.2 (d): add up every score delta the player is shown (kept in sessionStorage across reloads), note its length,
  // whether it was animated in, and whether it ever overlaps the LÀM TIẾP block or the primary button
  await ctx.addInitScript(() => {
    const KEY = "__deltas"
    const load = () => JSON.parse(sessionStorage.getItem(KEY) ?? '{"sum":0,"n":0,"kpi":0,"long":[],"animated":0,"cover":[],"texts":[]}')
    const seen = new WeakSet()
    const scan = () => {
      for (const el of document.querySelectorAll("[data-score-delta],[data-kpi-delta]")) {
        if (seen.has(el)) continue
        seen.add(el)
        const s = load()
        const text = (el.textContent ?? "").trim()
        const words = text.split(/\s+/).filter((x) => /\p{L}/u.test(x)).length
        if (el.hasAttribute("data-score-delta")) {
          s.sum += Number(el.getAttribute("data-points"))
          s.n++
        } else s.kpi++
        if (s.texts.length < 40) s.texts.push(text)
        if (words > 12) s.long.push(text)
        if (Number(getComputedStyle(el.closest("ul") ?? el).opacity) < 0.99) s.animated++
        // it must push the page instead of floating over it: in normal flow inside the sticky header, and the primary
        // button (when on screen below the header) is still what a click at its centre hits
        const flow = []
        for (let e = el; e && e !== document.body; e = e.parentElement) flow.push(getComputedStyle(e).position)
        const inHeader = !!el.closest("header")
        if (!inHeader || flow.some((p) => p === "fixed" || p === "absolute")) s.cover.push(`${text.slice(0, 40)}: floats (${flow.join(",")})`)
        setTimeout(() => {
          const head = document.querySelector("header")?.getBoundingClientRect()
          for (const f of document.querySelectorAll(".btn-sys")) {
            const q = f.getBoundingClientRect()
            const x = q.left + q.width / 2, y = q.top + q.height / 2
            if (!q.width || !head || y <= head.bottom || y >= innerHeight) continue
            if (document.elementFromPoint(x, y)?.closest("[data-delta-strip]")) {
              const t = load()
              t.cover.push(`${text.slice(0, 40)} over the main button`)
              sessionStorage.setItem(KEY, JSON.stringify(t))
            }
          }
        }, 260)
        sessionStorage.setItem(KEY, JSON.stringify(s))
      }
    }
    new MutationObserver(scan).observe(document, { childList: true, subtree: true })
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  const missingFiles = []
  const issues = []
  const shots = []
  const words = {}
  const totals = {}
  const optWords = new Map()
  const metersTried = new Set()
  const introsSeen = []
  /** v1.8.3: every kind of anchored card that was opened and measured */
  const cardsChecked = new Set()
  let funnelTotal = NaN
  let reportTabs = {}
  const axe = []
  if (process.env.WORDS) process.on("exit", () => fs.writeFileSync(process.env.WORDS, JSON.stringify(words, null, 2)))
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("console", (m) => {
    if (m.type() !== "error") return
    // a missing audio file is logged by the browser itself; the game falls back to generated sound
    if (mode === "noaudio" && /ERR_FILE_NOT_FOUND|Failed to load resource/.test(m.text())) missingFiles.push(m.text().slice(0, 80))
    // the browser's own log line for the send refused while the test is offline
    else if (process.env.OFFLINE === "1" && /ERR_INTERNET_DISCONNECTED/.test(m.text())) return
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
  const inReview = () => page.getByText("Đang xem lại, lựa chọn đã lưu").isVisible().catch(() => false)
  /**
   * v1.8.3 every popup points at what it explains: the arrow tip is under the target (inside its box, within 8 px of
   * its centre), the target has the ring, the card is fully inside the viewport and never covers the main button.
   */
  const checkCard = async (sel, kind, where) => {
    await page.locator(sel).first().waitFor({ state: "visible", timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(120)
    const measure = () => page.evaluate((sel) => {
      const card = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length)
      if (!card) return null
      const c = card.getBoundingClientRect()
      const arrow = card.querySelector("[data-card-arrow]")
      const a = arrow?.getBoundingClientRect()
      const shown = !!arrow && a.width > 0 && getComputedStyle(arrow.parentElement).visibility !== "hidden"
      const t = document.querySelector("[data-card-target]")?.getBoundingClientRect()
      const tip = a && { x: a.left + a.width / 2 }
      const ov = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1
      const btns = [...document.querySelectorAll(".is-focus .btn-sys")].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect())
      return { c: { l: c.left, r: c.right, t: c.top, b: c.bottom }, vw: innerWidth, vh: innerHeight, shown, tip, t: t && { l: t.left, r: t.right, cx: t.left + t.width / 2 }, covers: btns.some((b) => ov(c, b)), rings: document.querySelectorAll("[data-card-target]").length }
    }, sel)
    let r = await measure()
    if (!r) {
      // hover cards can re-open a moment later (pointer settling): look once more before failing
      await page.waitForTimeout(400)
      r = await measure()
    }
    if (!r) return check(false, `${where}: ${kind} card did not open`)
    cardsChecked.add(kind)
    check(r.rings === 1 && r.t, `${where}: ${kind} card target has ${r.rings} rings`)
    check(r.shown, `${where}: ${kind} card arrow hidden (could not point at its target)`)
    if (r.shown && r.t) {
      check(r.tip.x >= r.t.l - 0.5 && r.tip.x <= r.t.r + 0.5, `${where}: ${kind} arrow tip x ${Math.round(r.tip.x)} outside its target ${Math.round(r.t.l)}..${Math.round(r.t.r)}`)
      check(Math.abs(r.tip.x - r.t.cx) <= 8, `${where}: ${kind} arrow tip ${Math.round(Math.abs(r.tip.x - r.t.cx))} px from the target centre`)
    }
    check(r.c.l >= -0.5 && r.c.t >= -0.5 && r.c.r <= r.vw + 0.5 && r.c.b <= r.vh + 0.5, `${where}: ${kind} card outside the viewport (${Math.round(r.c.l)},${Math.round(r.c.t)})-(${Math.round(r.c.r)},${Math.round(r.c.b)})`)
    check(!r.covers, `${where}: ${kind} card covers the main button`)
  }
  /** v1.8.2: the first time a meter appears its card opens by itself; "Đã hiểu ✓" closes it for good. */
  const dismissIntros = async (where, { terms = true } = {}) => {
    // v1.8.3: intro and term cards are anchored popovers (portaled to <body>), pointing at their meter or term
    const scope = ""
    for (let k = 0; k < 8; k++) {
      if (!(await page.locator(`${scope}[data-meter-ok]:visible`).count())) {
        // one card at a time: a term card that is still open holds the meter intro back, so close it like a player would
        if (!terms || !(await page.locator(`${scope}[data-term-ok]:visible`).count())) {
          // an auto card whose target is off screen stays hidden (and holds the queue): scroll to it like a player would
          const hidden = await page.evaluate(() => {
            const card = document.querySelector('[data-anchored-card][data-card-kind="auto"]')
            const t = card && document.querySelector("[data-card-target]")
            if (!t || card.checkVisibility()) return false
            t.scrollIntoView({ block: "center" })
            return true
          })
          if (!hidden) break
          await page.waitForTimeout(400)
          continue
        }
        await checkCard("[data-term-card]", "auto term", where)
        await act(page.locator(`${scope}[data-term-ok]:visible`).first())
        await page.waitForTimeout(400)
        continue
      }
      const key = await page.locator(`${scope}[data-meter-intro]`).first().getAttribute("data-term-card")
      check(!introsSeen.includes(key), `${where}: meter intro ${key} shown again`)
      const ok = page.locator(`${scope}[data-meter-ok]:visible`).first()
      await page.waitForTimeout(250)
      if (!(await ok.isVisible())) continue // hidden for a moment (re-placing after a scroll): look again
      await checkCard(`[data-meter-intro="${key.replace("meter-", "")}"]`, `intro ${key}`, where)
      introsSeen.push(key)
      await act(ok)
      await page.locator(`${scope}[data-meter-intro="${key.replace("meter-", "")}"]`).waitFor({ state: "detached", timeout: 2000 }).catch(() => {})
      await page.waitForTimeout(450) // the next queued card (a term) opens a moment later
    }
  }
  /** v1.8.2 (c): a meter's card opens on mouse hover and on keyboard focus. */
  const tryMeter = async (id, where) => {
    const scope = (await page.locator(MODAL).count()) ? MODAL + " " : ""
    const btn = page.locator(`${scope}[data-meter="${id}"]:visible`).first()
    const card = page.locator(`[data-meter-card="${id}"]`)
    const opens = () => card.first().waitFor({ state: "visible", timeout: 2000 }).then(() => true, () => false)
    const close = async () => {
      if (await card.count()) await page.keyboard.press("Escape")
      await card.first().waitFor({ state: "detached", timeout: 2000 }).catch(() => {})
    }
    await btn.scrollIntoViewIfNeeded()
    if (!kb) {
      await btn.hover()
      let hovered = await opens()
      if (!hovered) {
        // one retry: move off and back, like a player whose pointer slipped
        await page.mouse.move(2, (await page.evaluate(() => innerHeight)) - 2)
        await page.waitForTimeout(300)
        await btn.hover()
        hovered = await opens()
      }
      check(hovered, `${where}: meter ${id} card did not open on hover`)
      await checkCard(`[data-meter-card="${id}"]`, `meter ${id}`, where)
      await page.mouse.move(2, (await page.evaluate(() => innerHeight)) - 2)
      await page.waitForTimeout(350)
      await close()
    }
    await page.keyboard.press("Shift")
    await btn.focus()
    const byKey = await opens()
    check(byKey, `${where}: meter ${id} card did not open on keyboard focus`)
    if (kb && byKey) await checkCard(`[data-meter-card="${id}"]`, `meter ${id}`, where)
    if (byKey) {
      const text = await card.first().innerText()
      check(/Tăng/.test(text) && /Đạt/.test(text), `${where}: meter ${id} card has no Tăng/Đạt lines`)
    }
    await close()
    await page.evaluate(() => document.activeElement?.blur())
  }
  /** v1.8.2 (a)(b)(c) on whatever is on screen now. */
  const checkDecisions = async (where, { meters = true } = {}) => {
    const d = await page.evaluate(() => {
      const n = (s) => (s ?? "").split(/\s+/).filter((w) => /\p{L}/u.test(w)).length
      const vis = (el) => (el.getClientRects().length || el.firstElementChild?.getClientRects().length) && getComputedStyle(el).visibility !== "hidden" && !el.closest("[hidden]")
      return {
        opts: [...document.querySelectorAll("[data-opt]")].filter(vis).map((e) => ({ t: e.innerText.trim().replace(/\s+/g, " "), n: n(e.innerText) })),
        decisions: [...document.querySelectorAll("[data-decision]")].filter(vis).map((e) => ({ id: e.getAttribute("data-decision"), sit: !!e.querySelector("[data-situation]") })),
        meters: [...document.querySelectorAll("[data-meter]")].filter((e) => e.getClientRects().length && (!document.querySelector("[role=dialog][data-state=open]:not([data-meter-card])") || e.closest("[role=dialog]:not([data-meter-card])"))).map((e) => ({ id: e.getAttribute("data-meter"), label: /\p{L}/u.test(e.innerText) })),
      }
    })
    for (const o of d.opts) {
      optWords.set(o.t, o.n)
      check(o.n >= 6, `${where}: option under 6 words: "${o.t}"`)
    }
    for (const x of d.decisions) check(x.sit, `${where}: decision ${x.id || "(block)"} has no situation line`)
    for (const m of meters ? d.meters : []) {
      check(m.label, `${where}: meter ${m.id} has no visible label`)
      if (!metersTried.has(m.id)) {
        metersTried.add(m.id)
        await tryMeter(m.id, where)
      }
    }
  }
  const record = async (label) => {
    // let smooth scrolling settle so measurements and screenshots match what the player sees
    await page.waitForFunction(() => new Promise((ok) => { const y = scrollY; setTimeout(() => ok(scrollY === y), 120) }), null, { timeout: 3000 }).catch(() => {})
    const t = await page.evaluate(() => document.querySelector("main")?.innerText ?? "")
    // instruction/story words: visible text in <main> minus documents (CVs, emails, JD), the glossary and closed details
    words[label] = await page.evaluate((skip) => {
      const n = (s) => (s ?? "").split(/\s+/).filter((w) => /\p{L}/u.test(w)).length
      const main = document.querySelector("main")
      if (!main) return 0
      let total = n(main.innerText)
      for (const el of main.querySelectorAll(skip)) if (!el.parentElement?.closest(skip) && el.getClientRects().length) total -= n(el.innerText)
      return total
    }, WORD_SKIP)
    totals[label] = await page.evaluate((skip) => {
      const n = (s) => (s ?? "").split(/\s+/).filter((w) => /\p{L}/u.test(w)).length
      const main = document.querySelector("main")
      let total = n(main?.innerText)
      for (const el of main?.querySelectorAll(skip) ?? []) if (!el.parentElement?.closest(skip) && el.getClientRects().length) total -= n(el.innerText)
      return total
    }, DOC_SKIP)
    // the tests keep their v1.6 text; the call transcript can run over when the candidate answers at length (v1.8 note)
    check(words[label] <= 60 || ["welcome", "home", "pretest", "posttest", "thanks", "phone-call"].includes(label), `${label}: ${words[label]} instruction words (max 60)`)
    await checkDecisions(label)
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
    // v1.8 focus rule: exactly one "LÀM TIẾP" block, and exactly one visible primary (.btn-sys), inside it
    if (!["welcome", "home", "done", "thanks"].includes(label)) {
      const f = await page.evaluate(() => {
        const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden"
        const btns = [...document.querySelectorAll(".btn-sys")].filter(vis)
        return { focus: [...document.querySelectorAll(".is-focus")].filter((e) => e.getClientRects().length).length, btns: btns.length, enabled: btns.filter((b) => !b.disabled).length, outside: btns.filter((b) => !b.closest(".is-focus")).map((b) => b.textContent.trim().slice(0, 30)) }
      })
      check(f.focus === 1, `${label}: ${f.focus} focus blocks (want exactly 1)`)
      check(f.btns === 1 && f.enabled <= 1, `${label}: ${f.btns} visible primary buttons, ${f.enabled} enabled (want exactly 1)`)
      check(!f.outside.length, `${label}: primary button outside the focus block: ${f.outside.join(", ")}`)
    }
    if (process.env.AXE === "1") {
      const r = await new AxeBuilder({ page }).analyze()
      for (const v of r.violations) axe.push(`${w} ${label}: ${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target?.join(" ")}`)
    }
    if (process.env.BLUR) {
      // blur test: squint at the page; the focus block should be the one thing that stands out
      fs.mkdirSync(process.env.BLUR, { recursive: true })
      await page.addStyleTag({ content: "body{filter:blur(7px)} [data-sonner-toaster]{display:none}" }).then(async (h) => {
        await page.waitForTimeout(120)
        await page.screenshot({ path: path.join(process.env.BLUR, `${w}-${label}.jpg`), type: "jpeg", quality: 60 })
        await h.evaluate((el) => el.remove())
      })
    }
    // no two text blocks overlap and no text is clipped: at the current scroll and at the bottom of the page
    const y0 = await page.evaluate(() => window.scrollY)
    for (const at of ["here", "bottom"]) {
      if (at === "bottom") {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        await page.waitForTimeout(150)
      }
      const hits = await page.evaluate(layoutHits)
      for (const h of hits) check(false, `${label}${at === "bottom" ? " (scrolled)" : ""}: ${h}`)
    }
    await page.evaluate((y) => window.scrollTo(0, y), y0)
    if (process.env.SHOTS) await shoot(label)
    if (process.env.LANGCHECK === "1") await langCheck(label)
    await dismissIntros(label)
  }
  /**
   * v1.10 (LANGCHECK=1): at every checkpoint switch the interface to English, check that no Vietnamese is left
   * (text the test itself typed excepted), that nothing overflows, then switch back and check that nothing
   * stored changed and the Vietnamese screen is the same as before.
   */
  const langCheck = async (label) => {
    const state = () =>
      page.evaluate(() => {
        const out = {}
        // scripted interruptions fire on a timer per step (inbox.tsx, deps [stage] only); one may land during the check
        for (const [k, v] of Object.entries(localStorage)) if (k !== "taday.v1.lang") out[k] = v.replace(/"updatedAt":"[^"]*"/g, "").replace(/,?"interrupts":\[[^\]]*\]/g, "")
        return JSON.stringify(out)
      })
    const viText = async () => (await page.locator("main").innerText().catch(() => "")).replace(/\d/g, "")
    // let running animations finish first (the intake chip waits 1.1 s under the reply, then flies into the card)
    for (let i = 0, prev = await viText(); i < 6; i++) {
      await page.waitForTimeout(1300)
      const now = await viText()
      if (now === prev) break
      prev = now
    }
    const s0 = await state()
    const t0 = await viText()
    await page.evaluate(() => document.querySelector("[data-lang=en]")?.click())
    await page.waitForTimeout(250)
    const typed = ["TA làm nhiều việc hơn mình nghĩ", "Hay, nên có thêm ví dụ"]
    const left = await page.evaluate(
      ([src, typed]) => {
        const re = new RegExp(src, "i")
        const out = []
        // dnd-kit's live region keeps the last drag announcement (read once, in the language of that moment)
        const skip = (el) => el.closest("[lang=vi], [data-cutscene-stash], [id^=DndLiveRegion]")
        const ok = (t) => typed.some((x) => t.includes(x) || x.includes(t.trim()))
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement
          if (!el || skip(el) || !re.test(n.nodeValue) || ok(n.nodeValue)) continue
          if (!el.getClientRects().length && !el.closest(".sr-only")) continue
          out.push(`"${n.nodeValue.trim().slice(0, 50)}"`)
        }
        for (const el of document.querySelectorAll("[aria-label], [title], [alt], [placeholder]"))
          for (const a of ["aria-label", "title", "alt", "placeholder"]) {
            const v = el.getAttribute(a)
            if (v && re.test(v) && !skip(el) && !ok(v)) out.push(`${a}="${v.slice(0, 50)}"`)
          }
        if (re.test(document.title)) out.push(`<title>`)
        return [...new Set(out)].slice(0, 6)
      },
      [/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/.source, typed],
    )
    check(!left.length, `EN ${label}: Vietnamese left: ${left.join("; ")}`)
    const dashes = await page.evaluate(() => {
      const out = []
      const walker = document.createTreeWalker(document.querySelector("#root") ?? document.body, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (/[\u2013\u2014]/.test(n.nodeValue) && n.parentElement?.getClientRects().length) out.push(`"${n.nodeValue.trim().slice(0, 40)}"`)
      return out.slice(0, 4)
    })
    check(!dashes.length, `EN ${label}: en/em dash in English text: ${dashes.join("; ")}`)
    langScreens.add(label)
    const over = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
    check(!over, `EN ${label}: horizontal overflow`)
    const clipped = await page.evaluate(() => {
      const out = []
      for (const el of document.querySelectorAll("button, [role=button], [role=tab], [role=radio], [role=checkbox], a, .chip, [data-opt], [role=note], [role=dialog], [role=tooltip]")) {
        const r = el.getBoundingClientRect()
        if (!r.width || el.closest(".sr-only,[aria-hidden=true],[data-cutscene-stash]")) continue
        if (r.right > window.innerWidth + 1 || r.left < -1) out.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 30)}" past the edge`)
        else if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX !== "auto" && getComputedStyle(el).overflowX !== "scroll") out.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 30)}" text wider than its box (${el.scrollWidth} > ${el.clientWidth})`)
      }
      return out.slice(0, 4)
    })
    check(!clipped.length, `EN ${label}: ${clipped.join("; ")}`)
    for (const h of await page.evaluate(layoutHits)) check(false, `EN ${label}: ${h}`)
    if (process.env.LANGSHOTS) {
      fs.mkdirSync(process.env.LANGSHOTS, { recursive: true })
      await page.screenshot({ path: path.join(process.env.LANGSHOTS, `${w}-${label}-en.jpg`), type: "jpeg", quality: 60 })
    }
    await page.evaluate(() => document.querySelector("[data-lang=vi]")?.click())
    await page.waitForTimeout(250)
    const s1 = await state()
    if (s1 !== s0) {
      const a = JSON.parse(s0), b = JSON.parse(s1)
      const diff = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => {
        let i = 0
        while (i < (a[k] ?? "").length && a[k]?.[i] === b[k]?.[i]) i++
        return `${k} @${i}: ${(a[k] ?? "").slice(i, i + 60)} → ${(b[k] ?? "").slice(i, i + 60)}`
      })
      check(false, `EN ${label}: switching language changed what is stored: ${diff.join(" | ")}`)
    }
    const t1 = await viText()
    if (t1 !== t0) {
      let i = 0
      while (t0[i] === t1[i]) i++
      check(false, `EN ${label}: the Vietnamese screen differs after switching back at ${i}: "${t0.slice(Math.max(0, i - 30), i + 40)}" → "${t1.slice(Math.max(0, i - 30), i + 40)}"`)
    }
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
      const nav = document.querySelector('[data-step-nav]')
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
        termCard: !!document.querySelector("[data-term-card]"),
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
  /**
   * v1.9 cutscenes. Playwright's Chromium has no H.264, so the video fails here and the overlay shows the poster with
   * "Không phát được video" and an enabled "Tiếp tục" (tests/cutscene.mjs checks real playback in Edge). Either way
   * the game must never get stuck: "Tiếp tục" when it is lit, else "Bỏ qua" once it shows (after 2 s).
   */
  const passCutscene = async (kind, where) => {
    const cs = page.locator(`[data-cutscene="${kind}"]`)
    const opened = await cs.waitFor({ timeout: 4000 }).then(() => true, () => false)
    check(opened, `${where}: ${kind} cutscene did not open`)
    if (!opened) return
    check(await cs.evaluate((e) => e.getAttribute("aria-modal") === "true" && !!e.getAttribute("aria-label")), `${where}: ${kind} overlay lacks aria-modal / aria-label`)
    check(mode === "noaudio" || (await audio())?.ducks >= 1, `${where}: music not ducked during the ${kind}`)
    const go = page.locator("[data-cutscene-continue]")
    await page.waitForFunction(() => { const c = document.querySelector("[data-cutscene-continue]"); const k = document.querySelector("[data-cutscene-skip]"); return (c && !c.disabled) || (k && getComputedStyle(k).visibility === "visible") }, null, { timeout: 6000 })
    if (await go.isEnabled()) {
      if (kb) await page.keyboard.press("Enter") // focus is on "Tiếp tục" once it lights up
      else await go.click()
    } else await act(page.locator("[data-cutscene-skip]"))
    const closed = await cs.waitFor({ state: "detached", timeout: 3000 }).then(() => true, () => false)
    check(closed, `${where}: ${kind} cutscene did not close`)
    await page.waitForTimeout(150)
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
  check(!a0.unlocked && !a0.musicPlaying, `welcome: audio active before "Chấp nhận nhiệm vụ" (${JSON.stringify(a0)})`)
  if (kb) {
    await page.locator("#tester").focus()
    await page.keyboard.press("Control+A")
    await page.keyboard.type(s.code)
  } else await page.fill("#tester", s.code)
  await act(page.getByRole("checkbox").first(), "Space")
  await act(page.getByRole("button", { name: "Chấp nhận nhiệm vụ", exact: true }))
  await passCutscene("intro", "welcome")

  // ---------- pre-test (one question per screen)
  await page.getByText("Câu 1/5").waitFor()
  if (mode !== "noaudio") {
    const ok = await page.waitForFunction(() => window.__taAudio?.musicPlaying, null, { timeout: 4000 }).then(() => true, () => false)
    check(ok, `pre-test: music did not start (${JSON.stringify(await audio())})`)
  }
  await record("pretest")
  await answerTest(s.pre)
  await next("Nộp bài")

  // ---------- intake
  await page.locator("[data-question]").first().waitFor()
  // v1.8.3: a fresh first screen opens no meter card and shows no scoring card; the term card points at its term
  await page.waitForTimeout(1200)
  check(!(await page.locator("[data-meter-intro], [data-meter-card]").count()), "intake: a meter card opened by itself on the first screen")
  check(!(await page.locator("[data-scoring-card]").count()), "intake: the scoring card is still on the first screen")
  check(await page.locator("[data-step-score]").isVisible(), "intake: no step score chip")
  // v1.8 term cards: a fresh game shows exactly one auto card; "Đã hiểu" collects it (+1 on the HUD)
  await page.locator("[data-term-card]").first().waitFor({ timeout: 5000 }).catch(() => {})
  check((await page.locator("[data-term-card]").count()) === 1, `intake: ${await page.locator("[data-term-card]").count()} term cards (want 1)`)
  await checkCard("[data-term-card]", "auto term", "intake")
  if (process.env.SHOTS) await shoot("intake-task")
  const got0 = Number(await page.locator("[data-glossary-btn]").first().getAttribute("data-collected"))
  if (await page.locator("[data-term-ok]").count()) {
    await act(page.locator("[data-term-ok]"))
    if (mode === "rm") check(!(await page.locator("[data-term-flight]").count()), "reduced motion: the term card still flies to the HUD")
    await page.waitForTimeout(700)
    const got1 = Number(await page.locator("[data-glossary-btn]").first().getAttribute("data-collected"))
    check(got1 === got0 + 1, `term card: Đã hiểu did not add 1 (${got0} to ${got1})`)
  }
  {
    // a term opens its own card (keyboard: Enter; mouse: a click), anchored to the term; Esc closes it
    const term = page.locator("main [data-term]").first()
    if (await term.count()) {
      await act(term)
      const opened = await page.locator("[data-term-pop]").first().waitFor({ timeout: 2000 }).then(() => true, () => false)
      check(opened, "intake: opening a term did not open its card")
      if (opened) await checkCard("[data-term-pop]", "term", "intake")
      await page.keyboard.press("Escape")
      await page.waitForTimeout(250)
      check(!(await page.locator("[data-term-pop]").count()), "intake: Esc did not close the term card")
    }
  }
  // the day's dots name their step in a small anchored tip (laptops)
  if (w >= 1024) {
    const dot = page.locator('[data-step="intake"]')
    if (kb) {
      await page.keyboard.press("Shift")
      await dot.focus()
    } else await dot.hover()
    await checkCard("[data-step-tip]", "step tip", "intake")
    await page.mouse.move(2, (await page.evaluate(() => innerHeight)) - 2)
    await page.evaluate(() => document.activeElement?.blur())
    await page.waitForTimeout(200)
  }
  // v1.8.3: once the term cards are closed, one small hint points at the HUD score (it waits for other cards)
  await dismissIntros("intake")
  const scoreHint = await page.locator("[data-score-hint]").waitFor({ timeout: 3000 }).then(() => true, () => false)
  check(scoreHint, "intake: no hint at the HUD score")
  if (scoreHint) {
    check((await page.locator("[data-score-hint]").innerText()).split(/\s+/).filter((x) => /\p{L}/u.test(x)).length <= 8, "intake: score hint over 8 words")
    await checkCard("[data-score-hint]", "score hint", "intake")
  }
  if (process.env.SHOTS) await shoot("intake-task")
  await checkDecisions("intake-task")
  if (mode === "mute") {
    // turn music and sound effects off and lower the volume in the top bar, then reload
    await page.locator("[data-audio-menu]").click()
    await checkCard("[data-audio-panel]", "audio panel", "intake")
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
  // v1.8: "Xem kết quả" (enabled once chị Chi Lan has finished typing), then the result
  await page.waitForFunction(() => { const b = document.querySelector("[data-part-next]"); return b && !b.disabled }, null, { timeout: 20000 })
  await record("intake-chat")
  await act(page.locator("[data-part-next]"))
  await page.getByRole("button", { name: "Tiếp tục: Sourcing" }).waitFor({ timeout: 20000 })
  await page.waitForTimeout(300)
  check(!(await page.locator("[data-score-hint]").count()), "intake: the score hint is still open after the first scored decision")
  await record("intake")
  await next("Tiếp tục: Sourcing")

  // ---------- sourcing
  const sliders = page.getByRole("slider")
  for (let i = 0; i < s.alloc.length; i++) {
    if (!s.alloc[i]) continue
    await sliders.nth(i).focus()
    for (let k = 0; k < s.alloc[i]; k++) await page.keyboard.press("ArrowRight")
  }
  if (process.env.SHOTS) await shoot("sourcing-budget")
  await checkDecisions("sourcing-channels")
  await dismissIntros("sourcing-channels")
  await act(page.locator("[data-part-next]"))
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
  check(/\d+\s*hồ sơ khớp/.test(matchText), `sourcing: no match count (${matchText})`)
  const boolMatches = Number(matchText.match(/(\d+)\s*hồ sơ khớp/)?.[1] ?? NaN)
  if (mode === "back") {
    await page.reload()
    await page.locator("[data-boolean]").waitFor()
    check((await page.locator("[data-boolean]").inputValue()) === s.bool, "reload mid-sourcing lost the Boolean string")
  }
  if (process.env.SHOTS) await shoot("sourcing-task")
  await checkDecisions("sourcing-boolean")
  await act(page.locator("[data-submit]"))
  await page.getByRole("button", { name: "Tiếp tục: Lọc CV" }).waitFor()
  // v1.8.3 (funnel): the bridge adds up, its total is the HUD Pipeline, LinkedIn is the Boolean result
  {
    const bridge = page.locator("[data-funnel-bridge]")
    const total = Number(await bridge.getAttribute("data-total"))
    const rows = await page.locator("[data-funnel-row]").evaluateAll((els) => els.map((e) => ({ id: e.getAttribute("data-funnel-row"), v: Number(e.getAttribute("data-value")), text: e.innerText })))
    const hud = Number(await page.locator("header").getAttribute("data-hud-pipeline"))
    const li = rows.find((r) => r.id === "linkedin")
    check(rows.reduce((a, r) => a + r.v, 0) === total, `funnel: rows ${rows.map((r) => r.v).join("+")} do not add up to ${total}`)
    check(total === hud, `funnel: bridge total ${total} is not the HUD Pipeline ${hud}`)
    check(Number(await bridge.getAttribute("data-boolean-matches")) === boolMatches, `funnel: bridge uses ${await bridge.getAttribute("data-boolean-matches")} Boolean matches, the search showed ${boolMatches}`)
    // LinkedIn = the Boolean match count, unless the LinkedIn budget is too small (then the row says so)
    check(!!li && (li.v === boolMatches || /chỉ đủ liên hệ|không chia điểm/.test(li.text)), `funnel: LinkedIn row ${li?.v} is not the Boolean count ${boolMatches} and gives no reason`)
    check(/ứng viên phù hợp sau 1 tuần/.test(await bridge.innerText()) && /đọc kỹ 6 CV/.test(await bridge.innerText()), "funnel: bridge has no total line or next-step line")
    funnelTotal = total
    // a failed Boolean check says why in one line, with a balanced example
    if (mode === "rm") check(/Quá rộng/.test(await page.locator("[data-criterion-fix]").first().innerText().catch(() => "")), "sourcing: the failed Boolean check has no one-line reason")
  }
  if (mode === "back") {
    const c0 = await clock()
    await page.reload()
    await page.getByRole("button", { name: "Tiếp tục: Lọc CV" }).waitFor()
    check((await clock()) === c0, `reload changed clock ${c0} to ${await clock()}`)
  }
  if (mode === "back") {
    // a new tab (new visit, e.g. the next tester) must open on Welcome with a "Chơi tiếp" choice
    const tab = await ctx.newPage()
    await tab.goto(url)
    const card = await tab.getByText("Lượt chơi đang dở").waitFor({ timeout: 5000 }).then(() => true, () => false)
    check(card, "new tab did not show Welcome with the saved game")
    check(!(await tab.locator("[data-question],[data-boolean]").count()), "new tab jumped straight into the game")
    await tab.locator("[data-resume]").click()
    await tab.waitForTimeout(500)
    check(!(await tab.locator("[data-cutscene]").count()), "Chơi tiếp replayed the intro")
    await tab.getByRole("button", { name: "Tiếp tục: Lọc CV" }).waitFor()
    check((await tab.evaluate(() => location.hash)) === "#/sourcing", "Chơi tiếp did not return to sourcing")
    await tab.reload()
    check(await tab.getByRole("button", { name: "Tiếp tục: Lọc CV" }).isVisible(), "reload after Chơi tiếp went back to Welcome")
    await tab.close()
  }
  await record("sourcing")
  await next("Tiếp tục: Lọc CV")

  // ---------- screening (kanban)
  await page.locator("[data-card]").first().waitFor()
  check((await page.locator("[data-cv-of]").getAttribute("data-cv-of")) === String(funnelTotal) && (await page.locator("[data-cv-shown]").getAttribute("data-cv-shown")) === "6", `screening: board does not say 6 of ${funnelTotal} CVs`)
  // v1.8.3: the ATS intro opens on the board, anchored to the first card's ATS bar
  // the pointer may rest where an ATS bar now sits (its own card would hold the intro back): move it away
  await page.mouse.move(2, (await page.evaluate(() => innerHeight)) - 2)
  await page.waitForTimeout(400)
  await page.locator('[data-meter="ats"]:visible').first().scrollIntoViewIfNeeded().catch(() => {})
  await page.waitForTimeout(300)
  await dismissIntros("screening")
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
      if (!optWords.has("__reasons")) {
        await page.getByRole("option").first().waitFor()
        await checkDecisions("screening-reason", { meters: false })
        optWords.set("__reasons", 0)
      }
      await act(page.getByRole("option", { name: reason }).first())
    }
  }
  await record("screening")
  await act(page.locator("[data-submit]"))
  await page.getByRole("button", { name: "Tiếp tục: Phone screen" }).waitFor()
  if (mode === "back") {
    const c0 = await clock()
    await gotoStep("intake")
    await page.waitForTimeout(250)
    check(await inReview(), "nav to intake: no review note")
    check((await page.locator("[data-next]:visible").count()) === 0, "review intake shows a next button")
    await page.evaluate(() => (location.hash = "#/sourcing"))
    await page.waitForTimeout(250)
    check((await page.locator("[data-boolean]:visible").count()) === 0, "review sourcing: input editable")
    check((await clock()) === c0, `review changed clock ${c0} to ${await clock()}`)
    await act(page.locator("[data-back]:visible"))
    await page.waitForTimeout(250)
    check((await hash()) === "#/intake", `Quay lại from sourcing review went to ${await hash()}`)
    for (const want of ["#/sourcing", "#/screening"]) {
      check((await page.locator("[data-continue]:visible").innerText()).startsWith("Tiếp tục: "), "review continue label not from the step config")
      await act(page.locator("[data-continue]:visible"))
      await page.waitForTimeout(250)
      check((await hash()) === want, `continue landed on ${await hash()}, want ${want}`)
    }
  }
  await next("Tiếp tục: Phone screen")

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
  await checkDecisions("phone-task")
  await dismissIntros("phone-task")
  for (const [i, q] of s.phone.entries()) {
    await page.waitForFunction((id) => !document.querySelector(`[data-phone-q="${id}"]`)?.disabled, q, { timeout: 15000 })
    await act(page.locator(`[data-phone-q="${q}"]`))
    await page.locator(`[data-feedback="${q}"]`).waitFor({ timeout: 15000 })
    if (i === 0) {
      // the 3 call meters appear after the first answer
      await page.locator('[data-meter="callCx"]').waitFor({ timeout: 5000 }).catch(() => {})
      // a player reads the one-time intro first (it sits next to the meters until "Đã hiểu ✓");
      // the card stays hidden while its meter is off screen (phone width), so scroll to the meters like a player
      await page.mouse.move(2, (await page.evaluate(() => innerHeight)) - 2)
      await page.locator('[data-meter="callCx"]:visible').first().scrollIntoViewIfNeeded().catch(() => {})
      // the intro opens a moment after the meters mount; wait for it to settle before reading it
      await page.locator('[data-meter-intro="call"]:visible').waitFor({ timeout: 3000 }).catch(() => {})
      await page.waitForTimeout(400)
      await dismissIntros("phone-meters")
      await checkDecisions("phone-meters")
    }
    if (q === "personal") check((await page.locator('[data-feedback="personal"]').innerText()).length < 120, "personal question reason longer than one line")
    if (mode === "back" && i === 0) {
      await page.waitForTimeout(300)
      await page.reload()
      await page.locator("[data-phone-q]").first().waitFor()
      check(await page.locator(`[data-phone-q="${q}"]`).isDisabled(), "reload mid-call lost the asked question")
      await gotoStep("intake")
      await page.reload()
      await page.waitForTimeout(300)
      check(await inReview(), "reload during review lost review mode")
      for (let k = 0; k < 4 && (await hash()) !== "#/phone"; k++) {
        await act(page.locator("[data-continue]:visible"))
        await page.waitForTimeout(250)
      }
      check((await hash()) === "#/phone", "continue from review did not return to phone")
    }
  }
  await page.getByText("Bạn biết được gì").waitFor()
  // v1.8: "Kết thúc cuộc gọi" opens the decision part
  await page.waitForFunction(() => { const b = document.querySelector("[data-part-next]"); return b && !b.disabled }, null, { timeout: 15000 })
  await record("phone-call")
  await act(page.locator("[data-part-next]"))
  await page.getByRole("radiogroup", { name: "Bước tiếp theo với ứng viên" }).waitFor()
  await checkDecisions("phone-decision")
  await act(page.getByRole("radiogroup", { name: "Bước tiếp theo với ứng viên" }).getByRole("radio").nth(mode === "kb" ? 0 : 1), "Space")
  await act(page.locator("[data-submit]"))
  await page.getByRole("button", { name: "Tiếp tục: Sự cố" }).waitFor()
  await record("phone")
  await next("Tiếp tục: Sự cố")

  // ---------- crisis (dialog)
  let dlg = page.getByRole("dialog")
  await dlg.waitFor()
  check(await dlg.locator("[data-crisis-timer]").isVisible(), "crisis: timer missing")
  if (process.env.SHOTS) await shoot("crisis-task")
  await checkDecisions("crisis-task")
  await dismissIntros("crisis-task")
  if (mode === "kb") await act(dlg.locator("[data-extend]"))
  if (mode === "back") {
    await page.reload()
    await act(page.locator("[data-open-crisis]")).catch(() => {})
    dlg = page.getByRole("dialog")
    await dlg.waitFor()
  }
  for (const a of s.crisis) await act(dlg.getByRole("checkbox", { name: a }), "Space")
  await act(dlg.locator("[data-crisis-next]"))
  await dlg.getByRole("radio", { name: s.hm }).waitFor()
  await checkDecisions("crisis-reply")
  await act(dlg.getByRole("radio", { name: s.hm }), "Space")
  await act(dlg.locator("[data-crisis-submit]"))
  await page.getByRole("button", { name: "Tiếp tục: Offer" }).waitFor()
  await record("crisis")
  await next("Tiếp tục: Offer")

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
  const sawSending = await page.evaluate(() => window.__sawSending)
  check(sawSending, "offer: no 'Đang gửi…' state")
  await page.locator("[data-result]").waitFor({ timeout: 15000 })
  await page.waitForFunction(() => scrollY < 5, null, { timeout: 3000 }).catch(() => {})
  check(await page.locator("[data-result]").isVisible() && (await page.locator("[data-result]").evaluate((e) => e.getBoundingClientRect().top >= 0)), "offer: reply card not scrolled into view")
  await page.waitForFunction(() => { const b = document.querySelector("[data-to-reject]"); return b && !b.disabled }, null, { timeout: 15000 })
  await record("offer-sent")
  await act(page.locator("[data-to-reject]"))
  await act(page.getByRole("radio", { name: s.rejection }), "Space")
  await act(page.getByRole("radio", { name: s.data }), "Space")
  await record("offer-reject")
  await act(page.locator("[data-send]"))
  await page.getByRole("button", { name: "Tiếp tục: Tổng kết" }).waitFor()
  await page.locator("[data-result]").waitFor()
  await page.waitForFunction(() => scrollY < 5, null, { timeout: 3000 }).catch(() => {})
  await record("offer-feedback")
  await next("Tiếp tục: Tổng kết")

  // ---------- dashboard
  await page.locator("[data-submit]").waitFor()
  if (process.env.SHOTS) await shoot("dashboard-task")
  await checkDecisions("dashboard-task")
  for (const m of s.report) await act(page.getByRole("checkbox", { name: m }), "Space")
  await act(page.locator("[data-submit]"))
  await page.locator("[data-headline]").waitFor()
  // v1.8.2 (d): every score change was shown as a delta, and the shown deltas add up to the bar
  await page.waitForTimeout(600)
  const deltas = await page.evaluate(() => JSON.parse(sessionStorage.getItem("__deltas") ?? "{}"))
  const bar = Number(await page.locator("[data-xp]").first().getAttribute("data-xp"))
  check(deltas.sum === bar, `deltas: shown deltas add up to ${deltas.sum}, the bar says ${bar}`)
  check(!deltas.long?.length, `deltas over 12 words: ${deltas.long?.join(" | ")}`)
  check(!deltas.cover?.length, `deltas covered the focus block or button: ${deltas.cover?.join(" | ")}`)
  if (mode === "rm") check(deltas.n > 0 && deltas.animated === 0, `reduced motion: ${deltas.animated} of ${deltas.n + deltas.kpi} deltas animated in`)
  // phones (< 768 px) show the KPI numbers as labelled text inside the step menu, not as meters
  const kpiMeters = w >= 768 ? ["pipeline", "leadTime", ...(w >= 1280 ? ["shortlisted", "cx"] : [])] : []
  // v1.8.3: no meter intro at the start of the day; the ones met later still open once, anchored to their meter
  for (const k of ["ats", "call", "timer"]) check(introsSeen.includes(`meter-${k}`), `meter intro ${k} never opened (seen: ${introsSeen.join(", ")})`)
  check(!introsSeen.includes("meter-score") && !introsSeen.includes("meter-kpi"), `start-of-day meter intro still opens (${introsSeen.join(", ")})`)
  for (const m of ["score", "step", ...kpiMeters, "ats", "callCx", "callInfo", "callTime", "timer"]) check(metersTried.has(m), `meter ${m} never checked`)
  // v1.8.3 report: the hero (stamp, headline, 4 gauges) fits one laptop screen without scrolling
  check((await page.locator("main [data-kpi]").count()) === 4, "dashboard: not 4 KPI gauges")
  check(/Tuyển được \d\/\d vị trí trong \d+ ngày/.test(await page.locator("[data-headline] h2").innerText()), "dashboard: no headline line")
  await page.locator("[data-delta-strip] li").first().waitFor({ state: "detached", timeout: 6000 }).catch(() => {})
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  check((await page.locator("[data-step-score]").first().getAttribute("data-step-score")) !== "", "dashboard: step chip still shows the maximum after the result")
  if (w >= 1024) {
    const heroBottom = await page.locator("[data-headline]").evaluate((e) => e.getBoundingClientRect().bottom)
    check(heroBottom <= (await page.evaluate(() => innerHeight)), `dashboard: hero ends at ${Math.round(heroBottom)} px, below the screen`)
  }
  check((await page.getByText("Điểm chỉ phản ánh lựa chọn trong trò chơi").count()) === 1, "dashboard: the disclaimer is not shown exactly once")
  check((await page.locator(".is-focus").count()) === 1 && (await page.locator(".is-focus .btn-sys").count()) === 1, "dashboard: the focus block is not just the next-step button")
  await record("dashboard")
  // 6 tabs, one visual each, at most about 40 words
  const tabWords = {}
  for (const t of ["decisions", "funnel", "comps", "badges", "myths", "score"]) {
    await act(page.locator(`[data-report-tab="${t}"]`))
    const panel = page.locator(`[data-report-panel="${t}"]`)
    await panel.waitFor()
    await page.waitForTimeout(250)
    tabWords[t] = await panel.evaluate((e) => e.innerText.split(/\s+/).filter((x) => /\p{L}/u.test(x)).length)
    check(tabWords[t] <= 42, `dashboard tab ${t}: ${tabWords[t]} words (about 40 at most)`)
    if (t === "decisions") {
      check((await page.locator("[data-timeline]").count()) === 7, "dashboard: timeline does not have 7 dots")
      for (const dot of (await page.locator("[data-timeline]").all()).slice(0, w < 600 ? 7 : 3)) {
        await dot.scrollIntoViewIfNeeded()
        await act(dot)
        await checkCard("[data-note]", "decision dot", "dashboard")
        check(/Bạn:/.test(await page.locator("[data-note]").first().innerText()), "dashboard: decision card has no 'Bạn:' line")
        await page.keyboard.press("Escape")
        await page.locator("[data-note]").first().waitFor({ state: "detached", timeout: 2000 }).catch(() => {})
      }
    }
    if (t === "funnel") check(Number(await page.locator("[data-funnel-chart]").getAttribute("data-pipeline")) === funnelTotal, `dashboard: report funnel starts at ${await page.locator("[data-funnel-chart]").getAttribute("data-pipeline")}, the bridge said ${funnelTotal}`)
    if (t === "comps") {
      check((await page.locator("[data-comp]").count()) === 3, "dashboard: not 1 strongest + 2 weakest competency bars")
      await act(page.locator("[data-all-comps]"))
      check((await page.locator("[data-comps] li").count()) > 3, "dashboard: full competency list did not open")
      await act(page.locator("[data-all-comps]"))
    }
    if (t === "badges") {
      const b = page.locator("[data-achv]").first()
      await act(b)
      await checkCard("[data-badge-hint]", "badge hint", "dashboard")
      await page.keyboard.press("Escape")
    }
    if (t === "myths") {
      await act(page.locator('[data-myth="0"]'))
      check((await page.locator('[data-myth="0"]').getAttribute("aria-pressed")) === "true", "dashboard: myth card did not flip")
      await act(page.locator('[data-myth="0"]'))
    }
    if (t === "score") {
      const shownTotal = Number(await page.locator("[data-breakdown-total]").getAttribute("data-breakdown-total"))
      check(shownTotal === bar, `dashboard: breakdown total ${shownTotal} is not the bar value ${bar}`)
      check((await page.locator("[data-step-points]").count()) === 7, "dashboard: not 7 steps in the score tab")
      check(/S ≥85%/.test(await page.locator("[data-grade-cutoffs]").innerText()), "dashboard: no grade cut-offs in the score tab")
      if (process.env.SHOTS) await shoot("dashboard-score")
    }
    if (t === "funnel" && process.env.SHOTS) await shoot("dashboard-funnel")
  }
  reportTabs = tabWords
  await next("Tiếp tục: Suy ngẫm")

  // ---------- reflection
  if (process.env.SAVE_AT === "reflection") {
    await page.locator("#r0").waitFor()
    fs.writeFileSync("tests/tmp/state-reflection.json", await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage)))))
  }
  const r0 = page.locator("#r0")
  if (kb) {
    await r0.evaluate((e) => (e.__mark = 1))
    await r0.focus()
    const f0 = await page.evaluate(() => document.activeElement?.id)
    await page.keyboard.type("TA làm nhiều việc hơn mình nghĩ.")
    const probe = await page.evaluate(() => {
      const e = document.querySelector("#r0")
      return { same: e?.__mark === 1, hidden: !!e?.closest("[hidden]"), value: e?.value, n: document.querySelectorAll("#r0").length, hash: location.hash }
    })
    if (process.env.PROBE) console.error("PROBE", f0, JSON.stringify(probe))
  } else await r0.fill("TA làm nhiều việc hơn mình nghĩ.")
  await page.waitForTimeout(300)
  const typed = await r0.inputValue()
  if (!typed.startsWith("TA làm")) {
    issues.push(`reflection: typed answer lost (value "${typed}", focus ${await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 90))})`)
    await r0.fill("TA làm nhiều việc hơn mình nghĩ.")
  }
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
  // v1.8: one question per screen ("Câu tiếp", "Câu tiếp", "Sang kế hoạch"), then the plan part
  for (let i = 0; i < 3; i++) {
    await act(page.locator("[data-part-next]"))
    await page.waitForTimeout(200)
  }
  await record("reflection-plan")
  await next("Tiếp tục: Kiểm tra cuối")
  await passCutscene("outro", "reflection")

  // ---------- Kiểm tra cuối: the 5 questions on one page
  await page.locator("[data-final-q]").first().waitFor()
  check((await page.locator("[data-final-q]").count()) === 5, "final test: not 5 questions on one page")
  check((await page.locator("main h1").first().innerText()).trim() === "Kiểm tra cuối", "final test: title is not 'Kiểm tra cuối'")
  if (mode !== "noaudio") {
    const playing = (await audio()).musicPlaying
    check(mode === "mute" ? !playing : playing, `final test: music ${playing ? "playing" : "not playing"}`)
  }
  const submitBtn = page.locator("[data-submit]")
  check(await submitBtn.isDisabled(), "final test: Nộp bài enabled before answering")
  const fa = s.post === "correct" ? CORRECT : s.post
  const pick = async (q) => {
    for (const t of fa[q]) await act(page.locator(`[data-final-q=${q}]`).getByRole(q === "q4" ? "checkbox" : "radio", { name: t }).first(), "Space")
  }
  for (const q of ["q1", "q2", "q3"]) await pick(q)
  check((await page.locator("[data-answered]").innerText()).includes("Đã trả lời 3/5"), "final test: progress text is not 'Đã trả lời 3/5'")
  check(await submitBtn.isDisabled(), "final test: Nộp bài enabled with 2 questions missing")
  const hint = page.locator("[data-reason-hint]")
  check((await hint.innerText()).includes("câu 4, 5 và 2 câu đánh giá"), `final test: missing line says "${await hint.innerText()}"`)
  check((await page.locator('[data-final-q=q1] [aria-checked="true"]').count()) === 1, "final test: q1 not shown as selected")
  await record("posttest")
  await act(hint)
  await page.waitForTimeout(600)
  const q4box = await page.locator("#fq4").evaluate((e) => {
    const r = e.getBoundingClientRect()
    return { inView: r.top >= 0 && r.top < innerHeight - 120, focus: !!document.activeElement?.closest("#fq4") }
  })
  check(q4box.inView, "final test: the missing line did not scroll to question 4")
  check(q4box.focus, "final test: focus not moved to question 4")
  for (const q of ["q4", "q5"]) await pick(q)
  check(await submitBtn.isDisabled(), "final test: Nộp bài enabled without the 2 ratings")
  check((await hint.innerText()).trim() === "Còn thiếu 2 câu đánh giá", `final test: missing line says "${await hint.innerText()}"`)
  // the 2 ratings (5 buttons each) and the optional comment, after the questions
  const rate = page.locator("[data-rate-block]")
  await act(rate.locator('[data-rating="rate-usefulness"]').getByRole("radio", { name: `${s.ratings[0]} trên 5` }), "Space")
  await act(rate.locator('[data-rating="rate-intention"]').getByRole("radio", { name: `${s.ratings[1]} trên 5` }), "Space")
  const comment = "Hay, nên có thêm ví dụ.".padEnd(320, ".")
  if (kb) {
    await page.locator("[data-comment]").focus()
    await page.keyboard.type(comment.slice(0, 40))
  } else await page.locator("[data-comment]").fill(comment)
  if (!kb) check((await page.locator("[data-comment]").inputValue()).length === 300, "final test: comment not capped at 300 characters")
  check(!(await submitBtn.isDisabled()), "final test: Nộp bài still disabled with all 5 answered and rated")
  if (process.env.SHOTS) await shoot("posttest-filled")
  const offline = process.env.OFFLINE === "1"
  if (offline) {
    netOff = true
    await ctx.setOffline(true)
  }
  const postsBefore = posts.length
  await next("Nộp bài")
  await page.locator("[data-result=final]").waitFor()
  await page.waitForFunction(() => scrollY < 5, null, { timeout: 3000 }).catch(() => {})
  const pre = await page.locator("[data-score-pre]").innerText()
  const post = await page.locator("[data-score-post]").innerText()
  // v1.10.1: whole numbers only (each question 1 or 0, Q4 all-or-nothing); "0,4/5" was the v1.10 bug
  check(/^[0-5]\/5$/.test(pre) && /^[0-5]\/5$/.test(post), `final test: scores "${pre}" / "${post}" are not whole numbers out of 5`)
  if (s.post === "correct") check(post === "5/5", `final test: all-correct plan scored ${post}`)
  check((await page.locator("[data-changes] li").count()) > 0, "final test: no list of changed questions")
  check(!(await page.locator("[data-submit]").count()), "final test: Nộp bài still shown after submitting")
  check(await page.locator("[data-result=final]").evaluate((e) => e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().top < innerHeight / 2), "final test: result not in view after submitting")
  const savedPost = await page.evaluate(() => {
    const id = JSON.parse(localStorage.getItem("taday.v1.current"))
    const x = JSON.parse(localStorage.getItem("taday.v1.sessions"))[id]
    return !!(x.post && x.finishedAt)
  })
  check(savedPost, "final test: answers not saved with finishedAt after Nộp bài")
  const queueNow = () => page.evaluate(() => JSON.parse(localStorage.getItem("taday.v1.resultsQueue") ?? "[]"))
  const mineQueued = async () => (await queueNow()).filter((it) => it.payload.testerCode === s.code)
  check((await mineQueued()).length === 1, `results queue: ${(await mineQueued()).length} items for ${s.code}, expected 1`)
  if (offline) {
    await page.waitForTimeout(800)
    check((await mineQueued())[0]?.sent === false, "offline: result marked sent while offline")
  } else {
    await page.waitForFunction((code) => JSON.parse(localStorage.getItem("taday.v1.resultsQueue") ?? "[]").some((it) => it.payload.testerCode === code && it.sent), s.code, { timeout: 15000 }).catch(() => {})
    check((await mineQueued())[0]?.sent === true, "results queue: not marked sent after the send")
    // v1.9 adds no field to the payload: exactly the v1.8.3 keys
    const KEYS = "appVersion comment device durationMin finishedAt intention post postAnswers pre preAnswers sessionId startedAt testerCode usefulness"
    const keys = Object.keys((await mineQueued())[0]?.payload ?? {}).sort().join(" ")
    check(keys === KEYS, `payload keys changed: ${keys}`)
    check(posts.length - postsBefore === 1, `sheet: ${posts.length - postsBefore} POSTs after Nộp bài, expected 1`)
  }
  await record("posttest-result")
  if (kb) await next("Hoàn thành")
  else {
    // a double-click on "Hoàn thành" must not also press "Về màn hình chính", which sits in the same spot
    await page.locator("[data-finish]").dblclick()
    await page.waitForTimeout(1000)
  }

  // ---------- thank-you: the true end (never waits for the network)
  await page.locator("[data-thanks]").waitFor({ timeout: 3000 })
  if (offline) {
    check((await mineQueued())[0]?.sent === false, "offline: queued row not kept on the thank-you screen")
    const n0 = posts.length
    netOff = false
    await ctx.setOffline(false)
    await page.waitForFunction((code) => JSON.parse(localStorage.getItem("taday.v1.resultsQueue") ?? "[]").some((it) => it.payload.testerCode === code && it.sent), s.code, { timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(2500)
    check((await mineQueued())[0]?.sent === true, "offline: queued row not sent after going back online")
    check(posts.length - n0 === 1, `offline: ${posts.length - n0} POSTs after going back online, expected exactly 1`)
  }
  // the row itself: exactly the agreed fields, nothing personal
  const sentRows = posts.map((p) => JSON.parse(p.body)).filter((p) => p.testerCode === s.code)
  const row = sentRows.at(-1)
  check(!!row, "sheet: no row sent for this tester")
  if (row) {
    check(posts.at(-1).ct === "text/plain;charset=utf-8", `sheet: content-type ${posts.at(-1).ct}`)
    check(JSON.stringify(Object.keys(row)) === JSON.stringify(PAYLOAD_KEYS), `sheet: fields ${Object.keys(row).join(",")}`)
    check(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(row.sessionId), `sheet: sessionId ${row.sessionId}`)
    const bits = (a) => Array.isArray(a) && a.length === 5 && a.every((x) => x === 0 || x === 1)
    check(bits(row.pre) && bits(row.post), `sheet: pre ${row.pre} post ${row.post}`)
    const want = (plan) => ["q1", "q2", "q3", "q4", "q5"].map((q) => (plan === "correct" ? 1 : 0))
    if (s.post === "correct") check(row.post.join("") === "11111", `sheet: all-correct post sent as ${row.post}`)
    if (s.pre === "correct") check(row.pre.join("") === "11111", `sheet: all-correct pre sent as ${row.pre}`)
    if (typeof s.pre === "object" && mode === "kb") check(row.pre.join("") === want().join(""), `sheet: all-wrong pre sent as ${row.pre}`)
    check(row.preAnswers.length === 5 && row.postAnswers.length === 5 && row.postAnswers.every((x) => typeof x === "string" && x), `sheet: answers ${row.preAnswers} / ${row.postAnswers}`)
    check(row.usefulness === s.ratings[0] && row.intention === s.ratings[1], `sheet: ratings ${row.usefulness}/${row.intention}`)
    check(typeof row.comment === "string" && row.comment.length <= 300 && row.comment.startsWith("Hay"), `sheet: comment (${row.comment.length} chars)`)
    check(row.device === (w < 768 ? "mobile" : "desktop"), `sheet: device ${row.device} at ${w}px`)
    check(typeof row.durationMin === "number" && Math.abs(row.durationMin * 10 - Math.round(row.durationMin * 10)) < 1e-9, `sheet: durationMin ${row.durationMin}`)
    check(row.appVersion === APP_VERSION && row.testerCode === s.code, `sheet: appVersion ${row.appVersion}, code ${row.testerCode}`)
    check(!/@|\d{9,}/.test(row.comment) && !/name|email|phone/i.test(Object.keys(row).join(" ")), "sheet: something personal in the row")
    check(new Date(row.finishedAt) > new Date(row.startedAt), "sheet: finishedAt not after startedAt")
  }
  check((await hash()) === "#/thank-you", `thank-you: hash is ${await hash()}`)
  if (mode !== "noaudio") {
    const playing = (await audio()).musicPlaying
    check(mode === "mute" ? !playing : playing, `thank-you: music ${playing ? "playing" : "not playing"}`)
  }
  await record("thanks")
  await page.reload()
  const stayed = await page.locator("[data-thanks]").waitFor({ timeout: 6000 }).then(() => true, () => false)
  check(stayed && (await hash()) === "#/thank-you", `reload on thank-you: left the screen (hash ${await hash()})`)
  await page.waitForTimeout(1200)
  check(await page.locator("[data-thanks]").isVisible(), "thank-you: left the screen by itself")
  const [dl] = await Promise.all([page.waitForEvent("download"), act(page.locator("[data-download]"))])
  const mine = fs.readFileSync(await dl.path(), "utf8").split(/\r\n/)
  check(mine.length === 2 && mine[1].startsWith(s.code + ","), "thank-you: Tải kết quả is not a one-row CSV for this tester")
  await act(page.locator("[data-home]"))
  await page.locator("#tester").waitFor()
  await page.waitForTimeout(1500)
  check((await page.locator("#tester").isVisible()) && !(await page.getByText("Câu 1/5").isVisible()), "home: a new run started by itself")
  check(!(await page.locator("[data-resume]").isVisible()), "home: finished game offered as 'Chơi tiếp'")
  check(!(await hash()).includes("thank-you"), `home: hash still ${await hash()}`)
  await record("home")

  // a new run starts only when the next tester presses "Bắt đầu"
  const finished = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== "taday.v1.current"))))
  const code2 = await page.locator("#tester").inputValue()
  check(code2 !== s.code, `home: suggested code ${code2} repeats the last tester`)
  await act(page.getByRole("checkbox").first(), "Space")
  await act(page.getByRole("button", { name: "Chấp nhận nhiệm vụ", exact: true }))
  await passCutscene("intro", "new run") // a new tester sees the intro again
  await page.getByText("Câu 1/5").waitFor()
  check((await hash()) === "#/pretest", `new run: hash ${await hash()}`)

  // admin export: every finished run on this device
  await page.evaluate(() => (location.hash = "#admin"))
  const [all] = await Promise.all([page.waitForEvent("download"), act(page.getByRole("button", { name: "Xuất tất cả (CSV)" }))])
  const rows = fs.readFileSync(await all.path(), "utf8").replace(/^\uFEFF/, "").split(/\r\n/).slice(1).map((l) => l.split(","))
  const doneCodes = rows.filter((r) => r[4] === "yes").map((r) => r[0])
  check(doneCodes.includes(s.code), `admin CSV: this run (${s.code}) missing, finished rows ${doneCodes.join(" ")}`)
  for (const c of earlier) check(doneCodes.includes(c), `admin CSV: earlier run ${c} missing`)
  check(rows.some((r) => r[0] === code2 && r[4] === "no"), "admin CSV: the new run in progress missing")
  for (const c of earlier) check((await page.locator("tr", { hasText: c }).first().locator("[data-status]").innerText()) === "Đã gửi", `admin: earlier run ${c} not shown as Đã gửi`)
  check((await page.locator("tr", { hasText: s.code }).locator("[data-status]").innerText()) === "Đã gửi", "admin: this run not shown as Đã gửi")
  check((await page.locator("tr", { hasText: code2 }).locator("[data-status]").innerText()) === "Chưa xong", "admin: the run in progress not shown as Chưa xong")
  if (process.env.SHEET !== "live") {
    // "Gửi lại tất cả" sends every finished run again (the sheet ignores a sessionId it already has)
    const n0 = posts.length
    await act(page.locator("[data-resend]"))
    await page.waitForFunction(() => !document.querySelector("[data-resend]")?.textContent?.includes("Đang gửi"), null, { timeout: 15000 })
    check(posts.length - n0 === 1 + earlier.length, `admin: Gửi lại tất cả sent ${posts.length - n0} rows, expected ${1 + earlier.length}`)
  }
  if (process.env.STATE_OUT) fs.writeFileSync(process.env.STATE_OUT, finished)

  if (mode === "mute") check(!(await audio()).lastSfx, `mute: a sound effect played (${(await audio()).lastSfx})`)
  // v1.8.3: every kind of popup was opened and measured
  const wantCards = ["auto term", "term", "score hint", "meter score", "meter step", "meter ats", "meter timer", "intro meter-ats", "intro meter-call", "intro meter-timer", "decision dot", "badge hint", ...(w >= 1024 ? ["step tip"] : []), ...(mode === "mute" ? ["audio panel"] : [])]
  for (const k of wantCards) check(cardsChecked.has(k), `popup "${k}" never opened and measured`)
  results.push({ mode, w, code: s.code, ...(process.env.LANGCHECK === "1" ? { langScreens: langScreens.size } : {}), reportTabs, cardsChecked: [...cardsChecked], posts: posts.length, adminFinished: doneCodes, minutes: ((Date.now() - t0) / 60000).toFixed(1), words, totals, totalWords: Object.values(words).reduce((a, b) => a + b, 0), deltaCheck: { ...(await page.evaluate(() => JSON.parse(sessionStorage.getItem("__deltas") ?? "{}")).catch(() => ({}))), texts: undefined }, introsSeen, metersTried: [...metersTried], shortOptions: [...optWords].filter(([t, n]) => t !== "__reasons" && n < 8).map(([t, n]) => `${n}: ${t}`), optionWords: [...optWords.values()].filter((n) => n).sort((a, b) => a - b), errors, issues, ...(missingFiles.length ? { missingFiles: [...new Set(missingFiles)].length } : {}), ...(process.env.AXE === "1" ? { axe } : {}), ...(shots.length ? { shots } : {}) })
  await browser.close()
}

/**
 * Runs in the page. Visible text inside <main> must not overlap other text,
 * and no element that hides its overflow may cut off its text.
 * The sticky top bar, the bottom bar, toasts and popovers float by design and are skipped.
 */
function layoutHits() {
  const skip = 'header, [data-step-nav], [data-sonner-toaster], [data-radix-popper-content-wrapper], [role=tooltip], [role=dialog], .sr-only, [aria-hidden=true], [data-callout]'
  const main = document.querySelector("main")
  if (!main) return []
  const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0
  const bottom = document.querySelector('[data-step-nav]')?.getBoundingClientRect().top ?? innerHeight
  const boxes = []
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue
    const el = n.parentElement
    if (!el || el.closest(skip) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const range = document.createRange()
    range.selectNodeContents(n)
    // the visible part of the nearest scroll box (chat logs, the kanban): text scrolled out of it is hidden, not overlapping
    let clip = null
    for (let a = el.parentElement; a && a !== main; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (/auto|scroll/.test(cs.overflowY + cs.overflowX)) {
        clip = a.getBoundingClientRect()
        break
      }
    }
    // v1.8: Baloo 2 has a tall content box; trim each text box to roughly its glyph height (1.1em) so tight big numbers don't count as overlapping
    const fs = parseFloat(getComputedStyle(el).fontSize) || 16
    for (const rr of range.getClientRects()) {
      const pad = Math.max(0, (rr.height - fs * 1.1) / 2)
      const r0 = new DOMRect(rr.left, rr.top + pad, rr.width, rr.height - 2 * pad)
      const r = clip ? new DOMRect(r0.left, Math.max(r0.top, clip.top), r0.width, Math.min(r0.bottom, clip.bottom) - Math.max(r0.top, clip.top)) : r0
      if (r.width < 2 || r.height < 2 || r.bottom <= top || r.top >= bottom) continue
      boxes.push({ r, n, t: n.textContent.trim().slice(0, 28) })
    }
  }
  const out = []
  boxes.sort((a, b) => a.r.top - b.r.top)
  for (let i = 0; i < boxes.length && out.length < 3; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].r
      const b = boxes[j].r
      if (b.top >= a.bottom - 4) break
      if (boxes[i].n === boxes[j].n) continue
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (w > 3 && h > 4) {
        out.push(`text overlaps: "${boxes[i].t}" and "${boxes[j].t}"`)
        break
      }
    }
  }
  for (const el of main.querySelectorAll("*")) {
    if (out.length >= 5) break
    if (el.closest(skip) || !el.textContent.trim() || !el.checkVisibility()) continue
    const cs = getComputedStyle(el)
    const hideX = /hidden|clip/.test(cs.overflowX)
    const hideY = /hidden|clip/.test(cs.overflowY)
    if (!hideX && !hideY) continue
    if (el.clientWidth < 2 || el.clientHeight < 2) continue
    if (el.getAnimations({ subtree: true }).length) continue
    if ((hideY && el.scrollHeight > el.clientHeight + 2) || (hideX && el.scrollWidth > el.clientWidth + 2)) {
      out.push(`text clipped in <${el.tagName.toLowerCase()}> "${el.textContent.trim().slice(0, 28)}"`)
    }
  }
  return out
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
// a run that failed leaves its browser open; do not hang on it
process.exit(0)
