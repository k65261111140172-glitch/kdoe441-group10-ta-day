// v1.10 language checks (VI | EN pill). Never reaches the real Google Sheet: every results POST is answered locally.
//   node tests/lang.mjs [url|switch|payload|all]   (default all)
// Env: URL (default dist/index.html), W (viewport width, default 1280),
//      LANG_RUN=vi|en and OUT=file for the payload part (vi also works on builds older than v1.10).
//
//  url      ?lang=en opens in English, a reload keeps it, the saved choice applies without the parameter,
//           ?lang=vi wins over the saved choice, the pill rewrites ?lang=, <html lang> and the tab title follow.
//  switch   mission 2 (Sourcing) in progress: switching VI → EN → VI keeps the step, the points already
//           placed, the score, the clock and the saved session, without a reload; EN shows no Vietnamese.
//  payload  plays the warm-up and the final check with fixed answers (chosen by option id) and saves the
//           payload sent to the sheet (OUT). Compare two files with tests/lang-compare.mjs.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const part = process.argv[2] ?? "all"
const base = (process.env.URL ?? "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")).replace(/[?#].*$/, "")
const w = Number(process.env.W ?? 1280)
const h = w < 600 ? 844 : 800
const VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i
const issues = []
const check = (ok, msg) => {
  if (!ok) issues.push(msg)
}

async function open(seed) {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  if (seed)
    await ctx.addInitScript((items) => {
      if (sessionStorage.getItem("__seeded")) return
      for (const [k, v] of Object.entries(items)) (k === "taday.v1.tab" ? sessionStorage : localStorage).setItem(k, v)
      sessionStorage.setItem("__seeded", "1")
    }, seed)
  const posts = []
  await ctx.route("https://script.google.com/**", (route) => {
    if (route.request().method() === "POST") posts.push(route.request().postData())
    return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })
  })
  const page = await ctx.newPage()
  page.on("pageerror", (e) => issues.push(`page error: ${e.message}`))
  return { browser, ctx, page, posts }
}

/** Visible text and accessible names on the page that still contain Vietnamese (the pill's "Tiếng Việt" excepted). */
const vietnameseLeft = (page) =>
  page.evaluate((src) => {
    const re = new RegExp(src, "i")
    const out = []
    const skip = (el) => el.closest("[lang=vi], [data-cutscene-stash], .sr-only-ok")
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement
      if (!el || skip(el) || !re.test(n.nodeValue)) continue
      if (!el.getClientRects().length && !el.closest(".sr-only")) continue
      out.push(`text "${n.nodeValue.trim().slice(0, 60)}"`)
    }
    for (const el of document.querySelectorAll("[aria-label], [title], [alt], [placeholder], [aria-description]"))
      for (const a of ["aria-label", "title", "alt", "placeholder", "aria-description"]) {
        const v = el.getAttribute(a)
        if (v && re.test(v) && !skip(el)) out.push(`${a} "${v.slice(0, 60)}"`)
      }
    if (re.test(document.title)) out.push(`title "${document.title}"`)
    return [...new Set(out)].slice(0, 8)
  }, VI.source)

const langState = (page) =>
  page.evaluate(() => ({
    html: document.documentElement.lang,
    title: document.title,
    pressed: document.querySelector("[data-lang][aria-pressed=true]")?.getAttribute("data-lang"),
    search: location.search,
    saved: (() => {
      try {
        return localStorage.getItem("taday.v1.lang")
      } catch {
        return "?"
      }
    })(),
  }))

const clickLang = (page, l) => page.locator(`[data-lang=${l}]`).click()

async function partUrl() {
  const { browser, page } = await open()
  await page.goto(base + "?lang=en")
  await page.locator("#tester").waitFor()
  let s = await langState(page)
  check(s.html === "en" && s.pressed === "en" && /A day/.test(s.title), `url: ?lang=en did not open in English (${JSON.stringify(s)})`)
  const left = await vietnameseLeft(page)
  check(!left.length, `url: Vietnamese on the English welcome screen: ${left.join("; ")}`)
  check(await page.locator("[data-lang-toggle]").isVisible(), "url: pill not visible on Welcome")
  await page.reload()
  await page.locator("#tester").waitFor()
  s = await langState(page)
  check(s.html === "en" && s.pressed === "en", `url: reload lost English (${JSON.stringify(s)})`)
  await page.goto(base)
  await page.locator("#tester").waitFor()
  s = await langState(page)
  check(s.html === "en" && s.saved === "en", `url: saved English not applied without ?lang (${JSON.stringify(s)})`)
  await clickLang(page, "vi")
  s = await langState(page)
  check(s.html === "vi" && s.pressed === "vi" && /Một ngày/.test(s.title) && s.saved === "vi", `url: pill did not switch to Vietnamese (${JSON.stringify(s)})`)
  await page.reload()
  await page.locator("#tester").waitFor()
  check((await langState(page)).html === "vi", "url: reload lost Vietnamese")
  await page.goto(base + "?lang=en")
  await page.locator("#tester").waitFor()
  check((await langState(page)).html === "en", "url: ?lang=en did not win over the saved Vietnamese")
  await clickLang(page, "vi")
  s = await langState(page)
  check(s.search === "?lang=vi", `url: the pill did not rewrite ?lang= (${s.search})`)
  await page.goto(base + "?lang=xx")
  await page.locator("#tester").waitFor()
  check((await langState(page)).html === "vi", "url: an unknown ?lang= changed the language")
  await browser.close()
}

function seededAt(stage) {
  const ORDER = ["welcome", "pretest", "intake", "sourcing", "screening", "phone", "crisis", "offer", "dashboard", "reflection", "posttest", "thanks"]
  const FIELD = { pretest: ["pre"], intake: ["intake"], sourcing: ["sourcing"], screening: ["screening"], phone: ["phone"], crisis: ["crisis"], offer: ["offer"], dashboard: ["report"], reflection: ["reflection"], posttest: ["post", "feedback"] }
  const s = JSON.parse(fs.readFileSync(path.resolve("tests/fixtures/finished-session.json"), "utf8"))
  for (const k of ORDER.slice(ORDER.indexOf(stage))) {
    for (const f of FIELD[k] ?? []) delete s[f]
    delete s.stepTimes[k]
  }
  delete s.finishedAt
  s.stage = stage
  s.stageEnteredAt = Date.now()
  s.meters = ["xp", "budget", "pipeline", "quality", "relationship", "candidateExperience", "compliance"]
  return {
    "taday.v1.sessions": JSON.stringify({ [s.id]: s }),
    "taday.v1.current": JSON.stringify(s.id),
    "taday.v1.tab": s.id,
    "taday.v1.settings": JSON.stringify({ v: 4, music: false, sfx: false, volume: 1, instant: true, noTimeLimit: false, autoTerms: false, reduceMotion: false }),
  }
}

async function partSwitch() {
  const { browser, page } = await open(seededAt("sourcing"))
  await page.goto(base + "?lang=vi#/sourcing")
  const slider = page.locator('[data-channel="topcv"] [role=slider]')
  await slider.waitFor()
  await page.evaluate(() => (window.__marker = 1))
  await slider.focus()
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight")
  await page.locator('[data-channel="linkedin"] [role=slider]').focus()
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(400)
  const snap = () =>
    page.evaluate(() => {
      const sess = JSON.parse(localStorage.getItem("taday.v1.sessions") ?? "{}")
      for (const s of Object.values(sess)) delete s.updatedAt
      const drafts = Object.fromEntries(Object.entries(sessionStorage).filter(([k]) => !k.startsWith("__")))
      return {
        marker: window.__marker,
        hash: location.hash,
        sliders: [...document.querySelectorAll("[data-channel] [role=slider]")].map((e) => `${e.closest("[data-channel]").dataset.channel}=${e.getAttribute("aria-valuenow")}`).join(" "),
        numbers: (document.querySelector("header")?.innerText.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]/g, "")).join(" "),
        clock: document.querySelector("[data-clock]")?.getAttribute("data-clock"),
        funnel: [...document.querySelectorAll("[data-funnel-row]")].map((e) => e.dataset.value).join(" "),
        session: JSON.stringify(sess),
        drafts: JSON.stringify(drafts),
      }
    })
  const before = await snap()
  check(before.sliders.includes("topcv=") && before.clock, `switch: could not read the sourcing state (${JSON.stringify(before).slice(0, 200)})`)
  const viText = await page.locator("main").innerText()
  await clickLang(page, "en")
  await page.waitForTimeout(400)
  const mid = await snap()
  const left = await vietnameseLeft(page)
  check(!left.length, `switch: Vietnamese left on Sourcing in English: ${left.join("; ")}`)
  const enText = await page.locator("main").innerText()
  check(enText !== viText, "switch: the text did not change")
  for (const k of Object.keys(before)) check(before[k] === mid[k], `switch: ${k} changed after VI → EN\n  before ${String(before[k]).slice(0, 300)}\n  after  ${String(mid[k]).slice(0, 300)}`)
  await page.locator('[data-channel="facebook"] [role=slider]').focus()
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(300)
  const enMoved = await snap()
  check(enMoved.sliders !== mid.sliders, "switch: the game does not respond in English")
  await clickLang(page, "vi")
  await page.waitForTimeout(400)
  const after = await snap()
  for (const k of Object.keys(before)) if (k !== "sliders" && k !== "funnel" && k !== "drafts" && k !== "numbers") check(enMoved[k] === after[k], `switch: ${k} changed after EN → VI`)
  check(enMoved.sliders === after.sliders, "switch: points changed after EN → VI")
  await browser.close()
}

async function partPayload() {
  const lang = process.env.LANG_RUN ?? "vi"
  const { browser, page, posts } = await open()
  await page.goto(lang === "en" ? base + "?lang=en" : base)
  await page.locator("#tester").fill("T77")
  await page.getByRole("checkbox").first().check()
  await page.locator(".btn-sys:visible").first().click()
  // intro cutscene: Playwright's Chromium cannot play H.264, so it ends in the error state; Continue either way
  const cont = page.locator("[data-cutscene-continue]")
  if (await cont.waitFor({ timeout: 8000 }).then(() => true, () => false)) {
    await page.waitForFunction(() => !document.querySelector("[data-cutscene-continue]")?.disabled, null, { timeout: 30000 }).catch(() => {})
    const skip = page.locator("[data-cutscene-skip]")
    if (await cont.isDisabled()) await skip.click()
    else await cont.click()
    await page.locator("[data-cutscene]").waitFor({ state: "detached", timeout: 5000 }).catch(() => {})
  }
  const PRE = { q1: ["b"], q2: ["a"], q3: ["c"], q4: ["a", "d"], q5: ["b"] }
  for (const q of ["q1", "q2", "q3", "q4", "q5"]) {
    await page.locator("[data-option]").first().waitFor()
    for (const id of PRE[q]) await page.locator(`[data-option="${id}"]`).first().click()
    await page.locator("[data-test-next]").click()
    await page.waitForTimeout(250)
  }
  await page.waitForFunction(() => location.hash === "#/intake", null, { timeout: 10000 })
  // jump to the final check with the rest of a finished day (same for every run)
  await page.evaluate((fixture) => {
    const all = JSON.parse(localStorage.getItem("taday.v1.sessions"))
    const id = JSON.parse(localStorage.getItem("taday.v1.current"))
    const s = all[id]
    for (const k of ["intake", "sourcing", "screening", "phone", "crisis", "offer", "report", "reflection", "terms", "interrupts"]) s[k] = fixture[k]
    s.stage = "posttest"
    s.stageEnteredAt = Date.now()
    s.outroSeen = true
    localStorage.setItem("taday.v1.sessions", JSON.stringify(all))
  }, JSON.parse(fs.readFileSync(path.resolve("tests/fixtures/finished-session.json"), "utf8")))
  await page.reload()
  await page.evaluate(() => (location.hash = "#/posttest"))
  if (!(await page.locator("[data-final-q]").first().waitFor({ timeout: 8000 }).then(() => true, () => false))) {
    if (process.env.DEBUG_SHOT) await page.screenshot({ path: process.env.DEBUG_SHOT })
    console.log("final check not shown:", await page.evaluate(() => ({ hash: location.hash, stage: Object.values(JSON.parse(localStorage.getItem("taday.v1.sessions")))[0]?.stage, h1: document.querySelector("main h1")?.textContent })))
  }
  await page.locator("[data-final-q]").first().waitFor()
  const POST = { q1: ["a"], q2: ["b"], q3: ["c"], q4: ["b", "c"], q5: ["a"] }
  for (const [q, ids] of Object.entries(POST)) for (const id of ids) await page.locator(`[data-final-q=${q}] [data-option="${id}"]`).click()
  await page.locator('[data-rating="rate-usefulness"] [role=radio]').nth(3).click()
  await page.locator('[data-rating="rate-intention"] [role=radio]').nth(2).click()
  await page.locator("[data-comment]").fill("Hay, nên có thêm ví dụ.")
  if (lang === "en") {
    const left = await vietnameseLeft(page)
    // the comment the player typed is theirs; nothing else may be Vietnamese
    check(left.every((l) => l.includes("Hay, nên")), `payload: Vietnamese on the English final check: ${left.join("; ")}`)
  }
  await page.locator("[data-submit]").click()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("taday.v1.resultsQueue") ?? "[]").some((it) => it.sent), null, { timeout: 20000 }).catch(() => {})
  const queued = await page.evaluate(() => JSON.parse(localStorage.getItem("taday.v1.resultsQueue") ?? "[]").map((it) => it.payload))
  check(posts.length >= 1, `payload: ${posts.length} POSTs to the sheet`)
  const out = { lang, posted: posts.map((p) => JSON.parse(p)), queued }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 2))
  console.log(`payload (${lang}): ${posts.length} POST(s), keys ${Object.keys(out.posted[0] ?? {}).join(" ")}`)
  await browser.close()
}

if (part === "url" || part === "all") await partUrl()
if (part === "switch" || part === "all") await partSwitch()
if (part === "payload") await partPayload()
console.log(issues.length ? `lang ${part} (${w}): ${issues.length} issue(s)\n- ${issues.join("\n- ")}` : `lang ${part} (${w}): ok`)
process.exit(issues.length ? 1 : 0)
