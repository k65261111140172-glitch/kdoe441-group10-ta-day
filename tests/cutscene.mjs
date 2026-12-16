// v1.9 cutscenes: intro after "Chấp nhận nhiệm vụ", outro between Suy ngẫm and Kiểm tra cuối.
// Usage: node tests/cutscene.mjs [width=1280]   (npm run build first; it opens dist/index.html)
// Env: URL=... another build (e.g. the live site). BROWSER=chromium to use Playwright's own Chromium; it has no
//   H.264, so the videos fail there and only the error path is checked. Default: the installed Edge (H.264 + AAC).
// Every results POST is answered locally; nothing reaches the real Google Sheet.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"

const w = Number(process.argv[2] ?? 1280)
const h = w < 600 ? 844 : 720
const base = process.env.URL ?? pathToFileURL(path.resolve("dist/index.html")).href
const channel = process.env.BROWSER === "chromium" ? undefined : process.env.BROWSER || "msedge"
const browser = await chromium.launch({ channel })
const issues = []
const check = (cond, msg) => cond || issues.push(msg)
const facts = {}

const STATE = `({
  open: !!document.querySelector("[data-cutscene]"),
  kind: document.querySelector("[data-cutscene]")?.getAttribute("data-cutscene"),
  state: document.querySelector("[data-cutscene]")?.getAttribute("data-cutscene-state"),
  paused: document.querySelector("[data-cutscene-frame] video")?.paused,
  muted: document.querySelector("[data-cutscene-frame] video")?.muted,
  t: document.querySelector("[data-cutscene-frame] video")?.currentTime,
  ended: document.querySelector("[data-cutscene-frame] video")?.ended,
  skip: (() => { const b = document.querySelector("[data-cutscene-skip]"); return b ? getComputedStyle(b).visibility : null })(),
  cont: document.querySelector("[data-cutscene-continue]")?.disabled === false,
  inside: !!document.activeElement?.closest("[data-cutscene]"),
  scrollLocked: getComputedStyle(document.body).overflow === "hidden",
  hash: location.hash,
  stashPaused: [...document.querySelectorAll("[data-cutscene-video]")].every((v) => v.paused || v.closest("[data-cutscene-frame]")),
})`
const state = (page) => page.evaluate(STATE)

async function newPage({ seed, reduce = false, block } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduce ? "reduce" : "no-preference" })
  await ctx.route("https://script.google.com/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }))
  if (block) await ctx.route(block, (r) => r.fulfill({ status: 404, body: "" }))
  if (seed)
    await ctx.addInitScript(([sess]) => {
      if (sessionStorage.getItem("seeded")) return
      sessionStorage.setItem("seeded", "1")
      localStorage.setItem("taday.v1.sessions", JSON.stringify({ [sess.id]: sess }))
      localStorage.setItem("taday.v1.current", JSON.stringify(sess.id))
      sessionStorage.setItem("taday.v1.tab", sess.id)
      localStorage.setItem("taday.v1.settings", JSON.stringify({ v: 4, music: true, sfx: true, volume: 1, instant: true, noTimeLimit: true, autoTerms: false, reduceMotion: false }))
    }, [seed])
  const page = await ctx.newPage()
  page.on("pageerror", (e) => issues.push(`page error: ${e.message}`))
  const media = []
  page.on("request", (r) => /\/media\//.test(r.url()) && media.push(r.url().split("/media/")[1]))
  await page.goto(base)
  return { ctx, page, media }
}

/** Fill the Welcome form; `consent` false leaves the box unticked. */
async function fillWelcome(page, code, consent = true) {
  await page.fill("#tester", code)
  if (consent) await page.getByRole("checkbox").first().check()
}
const startBtn = (page) => page.getByRole("button", { name: "Chấp nhận nhiệm vụ", exact: true })

/** Layout of the open overlay: card inside the viewport, 16:9, width rule, buttons in a row or a column. */
async function layout(page, where) {
  const r = await page.evaluate(() => {
    const f = document.querySelector("[data-cutscene-frame]").getBoundingClientRect()
    const s = document.querySelector("[data-cutscene-skip]").getBoundingClientRect()
    const c = document.querySelector("[data-cutscene-continue]").getBoundingClientRect()
    const card = document.querySelector(".cutscene-card").getBoundingClientRect()
    return { f: { l: f.left, r: f.right, w: f.width, h: f.height }, card: { t: card.top, b: card.bottom }, s: { t: s.top, l: s.left }, c: { t: c.top, l: c.left }, vw: innerWidth, vh: innerHeight }
  })
  check(Math.abs(r.f.w / r.f.h - 16 / 9) < 0.02, `${where}: video frame is not 16:9 (${Math.round(r.f.w)}x${Math.round(r.f.h)})`)
  check(r.card.t >= 0 && r.card.b <= r.vh + 0.5, `${where}: overlay card not inside the viewport (${Math.round(r.card.t)}..${Math.round(r.card.b)} of ${r.vh})`)
  if (w < 640) {
    check(Math.round(r.f.w) === r.vw, `${where}: video not full width at ${w}px (${Math.round(r.f.w)})`)
    check(r.c.t < r.s.t, `${where}: buttons not stacked in a column at ${w}px`)
  } else {
    check(r.f.w <= 960.5 && r.f.w <= r.vw * 0.92 + 0.5, `${where}: video wider than min(960px, 92vw): ${Math.round(r.f.w)}`)
    check(Math.abs(r.s.t - r.c.t) < 8 && r.s.l < r.c.l, `${where}: Bỏ qua / Tiếp tục not in one row (Bỏ qua left)`)
  }
  facts[`${where} frame`] = `${Math.round(r.f.w)}x${Math.round(r.f.h)}`
}

const playable = channel !== undefined
const code = (n) => `TEAM${String(n).padStart(2, "0")}`

// ---------- 1. the Welcome checks still block, and no intro opens
{
  const { ctx, page } = await newPage()
  await page.fill("#tester", "X1")
  await page.getByRole("checkbox").first().check()
  check(await startBtn(page).isDisabled(), "welcome: start enabled with an invalid code")
  check(await page.getByText("Chữ T và 2 đến 3 chữ số").isVisible(), "welcome: invalid-code message missing")
  await page.locator("#tester").press("Enter")
  await page.waitForTimeout(600)
  check(!(await state(page)).open, "welcome: intro opened with an invalid code")
  await page.fill("#tester", code(81))
  await page.getByRole("checkbox").first().uncheck()
  check(await startBtn(page).isDisabled(), "welcome: start enabled without consent")
  await page.locator("#tester").press("Enter")
  await page.waitForTimeout(600)
  const s = await state(page)
  check(!s.open && !s.hash.includes("pretest"), "welcome: intro opened or game started without consent")
  await ctx.close()
}

// ---------- 2. a valid start plays the intro with sound; Skip after 2 s; Continue only at the end
{
  const { ctx, page, media } = await newPage()
  const pre = await page.waitForFunction(() => { const v = document.querySelector('[data-cutscene-stash] [data-cutscene-video="intro"]'); return v && v.preload === "auto" && (v.readyState >= 1 || v.error) }, null, { timeout: 8000 }).then(() => true, () => false)
  check(pre, `welcome: intro not preloaded (requests: ${media.join(", ") || "none"})`)
  await fillWelcome(page, code(82))
  await startBtn(page).click()
  await page.waitForTimeout(700)
  let s = await state(page)
  check(s.open && s.kind === "intro", "intro: overlay did not open after a valid start")
  check(s.hash === "#/pretest", `intro: next screen is ${s.hash}, expected #/pretest (as before v1.9)`)
  check(s.scrollLocked, "intro: page scroll not locked")
  check(await page.locator('[data-cutscene][aria-modal="true"][aria-label]').count(), "intro: overlay lacks aria-modal / aria-label")
  check(await page.getByText("Đoạn mở đầu").isVisible(), "intro: chip 'Đoạn mở đầu' missing")
  if (playable) {
    check(s.state === "playing" && !s.paused && !s.muted && s.t > 0.2, `intro: not playing with sound right away (${JSON.stringify(s)})`)
    check(s.skip === "hidden", "intro: Bỏ qua visible before 2 s")
    check(!s.cont, "intro: Tiếp tục enabled while the video plays")
    await layout(page, "intro")
    await page.waitForTimeout(1700)
    check((await state(page)).skip === "visible", "intro: Bỏ qua not visible after 2 s")
    // keyboard: Space pauses and resumes, M mutes and unmutes, Tab stays inside, Enter does nothing yet
    await page.keyboard.press("Space")
    await page.waitForTimeout(200)
    check((await state(page)).paused, "intro: Space did not pause")
    await page.keyboard.press("Space")
    await page.waitForTimeout(200)
    check(!(await state(page)).paused, "intro: Space did not resume")
    await page.keyboard.press("m")
    check((await state(page)).muted, "intro: M did not mute")
    await page.keyboard.press("M")
    check(!(await state(page)).muted, "intro: M did not unmute")
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab")
      if (!(await state(page)).inside) issues.push(`intro: Tab ${i + 1} left the overlay`)
    }
    await page.locator("[data-cutscene]").focus()
    await page.keyboard.press("Enter")
    await page.waitForTimeout(200)
    check((await state(page)).open, "intro: Enter closed it before the video ended")
    // click on the video pauses / resumes
    await page.locator("[data-cutscene-toggle]").click()
    await page.waitForTimeout(200)
    check((await state(page)).paused, "intro: click on the video did not pause")
    await page.locator("[data-cutscene-toggle]").click()
    await page.waitForTimeout(200)
    // the end: last frame kept, Continue lit, focused, pulsing (2 times)
    await page.waitForFunction(() => document.querySelector("[data-cutscene]")?.getAttribute("data-cutscene-state") === "ended", null, { timeout: 20000 }).catch(() => {})
    s = await state(page)
    check(s.state === "ended" && s.ended && s.cont, `intro: did not end with Tiếp tục enabled (${JSON.stringify(s)})`)
    check(await page.evaluate(() => document.activeElement?.hasAttribute("data-cutscene-continue")), "intro: Tiếp tục not focused at the end")
    const anim = await page.locator("[data-cutscene-continue]").evaluate((b) => [getComputedStyle(b).animationName, getComputedStyle(b).animationIterationCount].join(" "))
    check(anim === "cutscene-pulse 2", `intro: Tiếp tục pulse is "${anim}", expected 2 pulses`)
    check(await page.evaluate(() => { const v = document.querySelector("[data-cutscene-frame] video"); return v.currentTime > v.duration - 0.2 }), "intro: not held on the last frame")
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `cutscene-intro-end-${w}.png`) })
    await page.keyboard.press("Enter")
    await page.waitForTimeout(500)
    s = await state(page)
    check(!s.open && s.hash === "#/pretest", `intro: Enter at the end did not go on to the warm-up (${s.hash})`)
    check(await page.getByText("Câu 1/5").isVisible(), "intro: warm-up question 1 not shown after Tiếp tục")
    check(s.stashPaused, "intro: video still playing after closing")
    check(await page.evaluate(() => { const x = JSON.parse(localStorage.getItem("taday.v1.sessions"))[JSON.parse(localStorage.getItem("taday.v1.current"))]; return x.introSeen === true }), "intro: introSeen not saved in the session")
    // a reload (or any re-render) never plays it again
    await page.reload()
    await page.waitForTimeout(1200)
    check(!(await state(page)).open, "intro: played again after a reload")
  }
  await ctx.close()
}

// ---------- 3. Bỏ qua in the middle: stops, silent, goes on; Esc does the same
for (const how of ["skip", "esc"]) {
  const { ctx, page } = await newPage()
  await fillWelcome(page, code(how === "skip" ? 83 : 84))
  await startBtn(page).click()
  await page.waitForTimeout(how === "skip" ? 2400 : 900)
  const before = await state(page)
  if (how === "skip") await page.locator("[data-cutscene-skip]").click()
  else await page.keyboard.press("Escape")
  await page.waitForTimeout(450)
  const s = await state(page)
  check(!s.open, `${how}: overlay still open`)
  check(s.hash === "#/pretest" && (await page.getByText("Câu 1/5").isVisible()), `${how}: did not go on to the warm-up`)
  if (playable) {
    check(before.state === "playing", `${how}: was not playing before (${before.state})`)
    const v = await page.evaluate(() => { const x = document.querySelector('[data-cutscene-video="intro"]'); return { paused: x.paused, muted: x.muted } })
    check(v.paused && v.muted, `${how}: video not stopped and silent after closing (${JSON.stringify(v)})`)
  }
  await ctx.close()
}

// ---------- 4. the video does not load: poster, message, Tiếp tục at once
{
  const { ctx, page } = await newPage({ block: "**/media/intro.mp4" })
  await fillWelcome(page, code(85))
  await startBtn(page).click()
  await page.waitForTimeout(1200)
  const s = await state(page)
  check(s.open && s.state === "error", `error: overlay not in the error state (${JSON.stringify(s)})`)
  check(await page.getByText("Không phát được video").isVisible(), "error: 'Không phát được video' not shown")
  check(await page.locator("[data-cutscene-error] img").evaluate((i) => i.complete && i.naturalWidth > 0), "error: poster not shown")
  check(s.cont, "error: Tiếp tục not enabled")
  await page.locator("[data-cutscene-continue]").click()
  await page.waitForTimeout(450)
  check(!(await state(page)).open && (await page.getByText("Câu 1/5").isVisible()), "error: Tiếp tục did not go on")
  await ctx.close()
}

// ---------- 5. reduced motion: no pulse, no open animation, the video still plays
if (playable) {
  const { ctx, page } = await newPage({ reduce: true })
  await fillWelcome(page, code(86))
  await startBtn(page).click()
  await page.waitForTimeout(500)
  const a = await page.evaluate(() => [getComputedStyle(document.querySelector(".cutscene-overlay")).animationName, getComputedStyle(document.querySelector(".cutscene-card")).animationName, getComputedStyle(document.querySelector("[data-cutscene-continue]")).animationName])
  check(a.every((x) => x === "none"), `reduced motion: animations still on (${a.join(", ")})`)
  check((await state(page)).state === "playing", "reduced motion: video not playing")
  await ctx.close()
}

// ---------- 6. the outro: preloaded on the last steps, plays between Suy ngẫm and Kiểm tra cuối, once
{
  const sess = JSON.parse(fs.readFileSync(path.resolve("tests/fixtures/finished-session.json"), "utf8"))
  for (const f of ["reflection", "post", "feedback", "finishedAt", "outroSeen"]) delete sess[f]
  delete sess.stepTimes.reflection
  delete sess.stepTimes.posttest
  sess.stage = "reflection"
  sess.stageEnteredAt = Date.now()
  sess.introSeen = true
  const { ctx, page, media } = await newPage({ seed: sess })
  await page.locator("#r0").waitFor()
  check(!media.includes("intro.mp4"), "outro: intro downloaded during a game in progress")
  check(media.includes("outro.mp4"), `outro: not preloaded on Suy ngẫm (requests: ${media.join(", ") || "none"})`)
  await page.fill("#r0", "Bất ngờ nhất là phải dùng số liệu khi nói chuyện với Hiring Manager.")
  for (let i = 0; i < 3; i++) {
    await page.locator("[data-part-next]").click()
    await page.waitForTimeout(250)
  }
  await page.getByRole("button", { name: "Tiếp tục: Kiểm tra cuối" }).click()
  await page.waitForTimeout(700)
  let s = await state(page)
  check(s.open && s.kind === "outro", `outro: did not open after Suy ngẫm (${JSON.stringify(s)})`)
  check(s.hash === "#/reflection", `outro: post-test showed before the outro (${s.hash})`)
  check(await page.getByText("Nhiệm vụ hoàn thành", { exact: true }).isVisible(), "outro: chip 'Nhiệm vụ hoàn thành' missing")
  if (playable) {
    check(s.state === "playing" && !s.muted, `outro: not playing with sound (${JSON.stringify(s)})`)
    await layout(page, "outro")
    await page.waitForFunction(() => document.querySelector("[data-cutscene]")?.getAttribute("data-cutscene-state") === "ended", null, { timeout: 30000 }).catch(() => {})
    check((await state(page)).cont, "outro: Tiếp tục not enabled at the end")
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `cutscene-outro-end-${w}.png`) })
  } else await page.waitForTimeout(2300)
  await page.locator(playable ? "[data-cutscene-continue]" : "[data-cutscene-skip]").click()
  await page.waitForTimeout(500)
  s = await state(page)
  check(!s.open && s.hash === "#/posttest", `outro: Tiếp tục did not open the post-test (${s.hash})`)
  check((await page.locator("[data-final-q]").count()) === 5, "outro: post-test does not have its 5 questions")
  // back to Suy ngẫm and forward again: no second outro
  await page.goBack()
  await page.waitForTimeout(600)
  check(!(await state(page)).open, "outro: replayed when going back")
  await ctx.close()
}

await browser.close()
console.log(JSON.stringify({ width: w, browser: channel ?? "chromium (no H.264: error path only)", facts, issues }, null, 1))
