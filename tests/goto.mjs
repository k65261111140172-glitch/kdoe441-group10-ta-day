// Open one screen with a saved game, for quick design checks (no full playthrough needed).
//   node tests/goto.mjs <stage> [width=1366] [out.png]
// Env: URL (default http://localhost:5173/ = `npm run dev`), DONE=1 keeps this step's answers
// (opens the step finished, in review), HEIGHT (default 768), FULL=1 full-page screenshot,
// AXE=1 runs axe-core. Prints words, focus-block count, primary-button count and problems.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const [, , stage = "intake", widthArg = "1366", out] = process.argv
const w = Number(widthArg)
const h = Number(process.env.HEIGHT ?? (w < 600 ? 844 : 768))
const base = process.env.URL ?? "http://localhost:5173/"
const ORDER = ["welcome", "pretest", "intake", "sourcing", "screening", "phone", "crisis", "offer", "dashboard", "reflection", "posttest", "thanks"]
const FIELD = { pretest: ["pre"], intake: ["intake"], sourcing: ["sourcing"], screening: ["screening"], phone: ["phone"], crisis: ["crisis"], offer: ["offer"], dashboard: ["report"], reflection: ["reflection"], posttest: ["post", "feedback"] }
const DOC_SKIP = '.sr-only, .paper, [data-paper], [data-glossary], .term-card, article[data-archetype], section[aria-labelledby$="preview-h"], [data-card], .doc-frame'
const WORD_SKIP = DOC_SKIP + ", [data-situation], [data-opt], [data-score-breakdown], [data-grade-cutoffs], [data-report], [data-funnel-bridge]"
// v1.8.2: the 60-word limit covers instruction/story text only; situation lines, options and glossary/meter cards are
// skipped above (documents such as CVs, the JD and letters were never counted), and `total` adds situation lines and
// options back: every word the player reads to make the decision (target about 150 on a decision screen)

const done = process.env.DONE === "1"
const s = JSON.parse(fs.readFileSync(path.resolve("tests/fixtures/finished-session.json"), "utf8"))
const at = ORDER.indexOf(stage)
if (at < 0) throw new Error(`unknown stage ${stage}`)
for (const k of ORDER.slice(done ? at + 1 : at)) {
  for (const f of FIELD[k] ?? []) delete s[f]
  delete s.stepTimes[k]
}
delete s.finishedAt
s.stage = done ? ORDER[Math.min(at + 1, ORDER.length - 1)] : stage
s.stageEnteredAt = Date.now()

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: process.env.RM === "1" ? "reduce" : "no-preference" })
await ctx.addInitScript(
  ([sess]) => {
    if (sessionStorage.getItem("goto.seeded")) return
    sessionStorage.setItem("goto.seeded", "1")
    localStorage.setItem("taday.v1.sessions", JSON.stringify({ [sess.id]: sess }))
    localStorage.setItem("taday.v1.current", JSON.stringify(sess.id))
    sessionStorage.setItem("taday.v1.tab", sess.id)
    localStorage.setItem("taday.v1.settings", JSON.stringify({ v: 4, music: false, sfx: false, volume: 1, instant: true, noTimeLimit: false, autoTerms: true, reduceMotion: false }))
  },
  [s],
)
// never reach the real Google Sheet from a design check: answer every results POST locally
const posts = []
await ctx.route("https://script.google.com/**", (route) => {
  if (route.request().method() === "POST") posts.push(route.request().postData())
  return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })
})
const page = await ctx.newPage()
const errors = []
page.on("pageerror", (e) => errors.push(e.message))
page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
await page.goto(base + "#/" + stage)
await page.waitForTimeout(1500)
const info = await page.evaluate(([skip, doc]) => {
  const n = (t) => (t ?? "").split(/\s+/).filter((x) => /\p{L}/u.test(x)).length
  const main = document.querySelector("main")
  const minus = (sel) => {
    let c = n(main?.innerText)
    for (const el of main?.querySelectorAll(sel) ?? []) if (!el.parentElement?.closest(sel) && el.getClientRects().length) c -= n(el.innerText)
    return c
  }
  const words = minus(skip)
  const total = minus(doc)
  const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden"
  const btns = [...document.querySelectorAll(".btn-sys")].filter(vis)
  return {
    hash: location.hash,
    words,
    total,
    focus: [...document.querySelectorAll(".is-focus")].filter((e) => e.getClientRects().length).length,
    primaries: btns.length,
    enabledPrimaries: btns.filter((b) => !b.disabled).length,
    primaryOutsideFocus: btns.filter((b) => !b.closest(".is-focus")).map((b) => b.textContent.trim()),
    termCards: [...document.querySelectorAll("[data-term-card]")].filter((e) => e.getClientRects().length).length,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    text: main?.innerText,
    dashes: /[\u2013\u2014]|\s\u00b7\s/.test(main?.innerText ?? ""),
  }
}, [WORD_SKIP, DOC_SKIP])
if (process.env.AXE === "1") {
  const { default: AxeBuilder } = await import("@axe-core/playwright")
  const r = await new AxeBuilder({ page }).analyze()
  info.axe = r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} ${v.nodes[0]?.target?.join(" ")}`)
}
if (process.env.TEXT !== "1") delete info.text
if (posts.length) info.stubbedPosts = posts.length
info.errors = errors
if (out) await page.screenshot({ path: out, fullPage: process.env.FULL === "1" })
console.log(JSON.stringify(info, null, 1))
await browser.close()
