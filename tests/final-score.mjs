// The "Kiểm tra cuối" result card and the queued sheet payload, for 4 fixed cases.
//   node tests/final-score.mjs
// Env: URL (default http://localhost:4173/kdoe441-group10-ta-day/ = `npm run preview`), OUT (folder for
// screenshots and results.json; default tests/tmp/final-score), STRICT=0 only reports (no exit code).
// The results endpoint is aborted (nothing reaches the sheet) and the tester code is TEAM98 (team run).
// Scoring rule: each question is 1 or 0; Q4 (multi) is 1 only when exactly a and c are chosen.
//   a  pre all right, post all right                       -> 5/5 -> 5/5, gain 0
//   b  pre Q1, Q2 right only, post all right               -> 2/5 -> 5/5, gain 3
//   c  pre all right except Q4 = "a" only, post all right  -> 4/5 -> 5/5, gain 1
//   d  pre all wrong (as in the demo), reloads in the warm-up, at Intake and in the final check,
//      post Q1 to Q4 right, Q5 wrong                       -> 0/5 -> 4/5, gain 4
//   e  pre all right, post Q3 wrong                        -> 5/5 -> 4/5, gain -1 ("Cần xem lại" on Q3)
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"

const base = process.env.URL ?? "http://localhost:4173/kdoe441-group10-ta-day/"
const outDir = path.resolve(process.env.OUT ?? "tests/tmp/final-score")
fs.mkdirSync(outDir, { recursive: true })
const fixture = JSON.parse(fs.readFileSync(path.resolve("tests/fixtures/finished-session.json"), "utf8"))

const QS = ["q1", "q2", "q3", "q4", "q5"]
const TRUTH = { q1: ["b"], q2: ["b"], q3: ["c"], q4: ["a", "c"], q5: ["b"] }
const WRONG = { q1: ["a"], q2: ["a"], q3: ["a"], q4: ["b"], q5: ["a"] }
const right = (ans, q) => {
  const p = ans[q] ?? []
  return p.length === TRUTH[q].length && TRUTH[q].every((id) => p.includes(id)) ? 1 : 0
}
const CASES = {
  a: { pre: { ...TRUTH }, post: { ...TRUTH } },
  b: { pre: { q1: ["b"], q2: ["b"], q3: ["a"], q4: ["b"], q5: ["a"] }, post: { ...TRUTH } },
  c: { pre: { ...TRUTH, q4: ["a"] }, post: { ...TRUTH } },
  d: { pre: { ...WRONG }, post: { ...TRUTH, q5: ["a"] }, reload: true },
  e: { pre: { ...TRUTH }, post: { ...TRUTH, q3: ["b"] } },
}
const KIND = (b, a) => (a ? (b ? "kept" : "better") : b ? "worse" : "wrong")

const issues = []
const results = {}

async function runCase(name, c) {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  let blocked = 0
  await ctx.route("https://script.google.com/**", (route) => {
    blocked++
    return route.abort()
  })
  const page = await ctx.newPage()
  page.on("pageerror", (e) => issues.push(`${name}: page error ${e.message}`))
  await page.goto(base + "?lang=vi")
  await page.locator("#tester").fill("TEAM98")
  await page.getByRole("checkbox").first().check()
  await page.locator("[data-start]").click()
  // intro video: Playwright's Chromium has no H.264, so it may end in the error state; skip or continue
  const cont = page.locator("[data-cutscene-continue]")
  if (await cont.waitFor({ timeout: 8000 }).then(() => true, () => false)) {
    const skip = page.locator("[data-cutscene-skip]")
    await page.waitForTimeout(2300)
    if (await skip.isVisible().catch(() => false)) await skip.click()
    else await cont.click()
    await page.locator("[data-cutscene]").waitFor({ state: "detached", timeout: 5000 }).catch(() => {})
  }
  // warm-up, one question per page
  for (let i = 0; i < QS.length; i++) {
    await page.locator("[data-option]").first().waitFor()
    for (const id of c.pre[QS[i]]) await page.locator(`[data-option="${id}"]`).first().click()
    await page.locator("[data-test-next]").click()
    await page.waitForTimeout(300)
    if (c.reload && i === 1) {
      await page.reload()
      // the draft keeps answers and the page index: it should reopen on Q3
      const draft = await page.evaluate(() => Object.entries(sessionStorage).find(([k]) => k.startsWith("taday.v1.draft.pretest."))?.[1])
      const d = draft ? JSON.parse(draft) : undefined
      if (d?.i !== 2) issues.push(`${name}: after reload in the warm-up the draft page is ${d?.i} (expected 2)`)
    }
  }
  await page.waitForFunction(() => location.hash === "#/intake", null, { timeout: 10000 })
  if (c.reload) {
    await page.reload()
    await page.waitForTimeout(800)
  }
  const stored = await page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem("taday.v1.sessions"))
    return all[JSON.parse(localStorage.getItem("taday.v1.current"))].pre
  })
  // jump to the final check with the rest of a finished day
  await page.evaluate((fx) => {
    const all = JSON.parse(localStorage.getItem("taday.v1.sessions"))
    const s = all[JSON.parse(localStorage.getItem("taday.v1.current"))]
    for (const k of ["intake", "sourcing", "screening", "phone", "crisis", "offer", "report", "reflection", "terms", "interrupts"]) s[k] = fx[k]
    s.stage = "posttest"
    s.stageEnteredAt = Date.now()
    s.outroSeen = true
    localStorage.setItem("taday.v1.sessions", JSON.stringify(all))
  }, fixture)
  await page.reload()
  await page.evaluate(() => (location.hash = "#/posttest"))
  await page.locator("[data-final-q]").first().waitFor()
  const pick = async (qs) => {
    for (const q of qs) for (const id of c.post[q]) await page.locator(`[data-final-q=${q}] [data-option="${id}"]`).click()
  }
  if (c.reload) {
    await pick(["q1", "q2", "q3"])
    await page.waitForTimeout(600)
    await page.reload()
    await page.evaluate(() => (location.hash = "#/posttest"))
    await page.locator("[data-final-q]").first().waitFor()
    const kept = await page.locator("[data-final-q] [data-option][aria-checked=true], [data-final-q] [data-option][aria-pressed=true]").count()
    if (kept < 3) issues.push(`${name}: only ${kept} final answers kept after the reload (expected 3)`)
    await pick(["q4", "q5"])
  } else await pick(QS)
  await page.locator('[data-rating="rate-usefulness"] [role=radio]').nth(4).click()
  await page.locator('[data-rating="rate-intention"] [role=radio]').nth(3).click()
  await page.locator("[data-submit]").click()
  const card = page.locator("[data-result=final]")
  await card.waitFor()
  await page.waitForTimeout(900)

  const read = () =>
    page.evaluate(() => ({
      pre: document.querySelector("[data-score-pre]")?.textContent.trim(),
      post: document.querySelector("[data-score-post]")?.textContent.trim(),
      diff: document.querySelector("[data-score-diff]")?.textContent.trim(),
      chips: [...document.querySelectorAll("[data-change]")].map((el) => ({ kind: el.getAttribute("data-change"), text: el.textContent.trim() })),
    }))
  const vi = await read()
  await card.screenshot({ path: path.join(outDir, `${name}-vi.png`) })
  await page.locator('[data-lang="en"]').first().click()
  await page.waitForTimeout(500)
  const en = await read()
  await card.screenshot({ path: path.join(outDir, `${name}-en.png`) })
  await page.locator('[data-lang="vi"]').first().click()
  await page.waitForTimeout(300)
  const viAgain = await read()

  const queue = await page.evaluate(() => JSON.parse(localStorage.getItem("taday.v1.resultsQueue") ?? "[]"))
  const payload = queue.at(-1)?.payload
  await browser.close()

  // expected values from the raw answers, under the scoring rule
  const preV = QS.map((q) => right(c.pre, q))
  const postV = QS.map((q) => right(c.post, q))
  const preS = preV.reduce((a, b) => a + b, 0)
  const postS = postV.reduce((a, b) => a + b, 0)
  const gain = postS - preS
  const exp = {
    pre: `${preS}/5`,
    post: `${postS}/5`,
    kinds: QS.map((_, i) => KIND(preV[i], postV[i])),
    diffVi: gain > 0 ? `Tăng ${gain} điểm` : gain === 0 ? "Giữ nguyên" : `Giảm ${-gain} điểm`,
  }
  const chk = (ok, msg) => ok || issues.push(`${name}: ${msg}`)
  chk(vi.pre === exp.pre, `before shows ${vi.pre}, expected ${exp.pre}`)
  chk(vi.post === exp.post, `now shows ${vi.post}, expected ${exp.post}`)
  chk(vi.diff?.includes(exp.diffVi), `gain shows "${vi.diff}", expected "${exp.diffVi}"`)
  chk(JSON.stringify(vi.chips.map((x) => x.kind)) === JSON.stringify(exp.kinds), `chips ${vi.chips.map((x) => x.kind)} expected ${exp.kinds}`)
  chk(JSON.stringify(vi) === JSON.stringify(viAgain), "VI card changed after switching to EN and back")
  chk(en.pre === exp.pre && en.post === exp.post, `EN scores ${en.pre} ${en.post}`)
  chk(!/[à-ỹđ]/i.test(JSON.stringify(en)), `EN card still has Vietnamese: ${JSON.stringify(en)}`)
  chk(JSON.stringify(stored) === JSON.stringify(c.pre), `stored pre answers ${JSON.stringify(stored)} differ from the ones given`)
  chk(!!payload, "no queued payload")
  if (payload) {
    chk(JSON.stringify(payload.pre) === JSON.stringify(preV), `payload pre ${payload.pre} expected ${preV}`)
    chk(JSON.stringify(payload.post) === JSON.stringify(postV), `payload post ${payload.post} expected ${postV}`)
    chk(payload.testerCode === "TEAM98", `payload tester ${payload.testerCode}`)
  }
  chk(queue.every((it) => !it.sent), "a queue item is marked sent")
  results[name] = { vi, en, expected: exp, payload, blocked, sent: queue.map((it) => it.sent) }
  console.log(`${name}: VI ${vi.pre} -> ${vi.post} "${vi.diff}" [${vi.chips.map((x) => x.text).join(" | ")}]`)
  console.log(`   EN ${en.pre} -> ${en.post} "${en.diff}" [${en.chips.map((x) => x.text).join(" | ")}]`)
  console.log(`   payload pre ${payload?.pre?.join("")} post ${payload?.post?.join("")} preAnswers ${JSON.stringify(payload?.preAnswers)} | blocked ${blocked}, sent ${queue.map((it) => it.sent)}`)
}

for (const [name, c] of Object.entries(CASES)) await runCase(name, c)
fs.writeFileSync(path.join(outDir, "results.json"), JSON.stringify(results, null, 2))
console.log(issues.length ? `final-score: ${issues.length} issue(s)\n- ${issues.join("\n- ")}` : "final-score: ok")
if (issues.length && process.env.STRICT !== "0") process.exitCode = 1
