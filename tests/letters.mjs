// v1.8.1: the letters on the Offer step must follow the player's choices.
//   node tests/letters.mjs [width=1366]
// Env: URL (default dist/index.html; http://localhost:5173/ for `npm run dev`).
// For every candidate-data option (one browser per option, both letter templates):
//   the rejection preview has that option's sentence and none of the others, the data choice is a chip
//   outside the paper, the send button is locked with "Còn thiếu: cách xử lý dữ liệu" until a choice is made,
//   and the sent copy shows exactly the preview's text. The offer email follows salary, perks and probation.
// The sentences are read from src/content/offer.ts (the one place they are written). Never reaches the real sheet.
import { chromium } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"

const w = Number(process.argv[2] ?? 1366)
const base = process.env.URL ?? pathToFileURL(path.resolve("dist/index.html")).href
const src = fs.readFileSync(path.resolve("src/content/offer.ts"), "utf8")
/** `key: "sentence"` pairs of one `export const NAME: Record<string, string> = { ... }` block */
const table = (name) => {
  const block = src.slice(src.indexOf(`export const ${name}`)).split(/\r?\n\}\r?\n/)[0]
  return Object.fromEntries([...block.matchAll(/(\w+):\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]))
}
const DATA = table("DATA_SENTENCE")
const LEVER = table("LEVER_SENTENCE")
const DATA_RADIO = { consent: /Hỏi ý kiến ứng viên/, delete: /Xóa hồ sơ khi đợt/, keep: /Lưu hồ sơ vô thời hạn/, share: /Gửi hồ sơ cho công ty đối tác/ }
const CHIP = { consent: "Hỏi rồi mới giữ", delete: "Xóa khi kết thúc", keep: "Lưu mãi", share: "Gửi đối tác" }
const TEMPLATES = [
  { radio: /Cảm ơn ứng viên/, has: "cảm ơn bạn đã dành thời gian cho Lumora" },
  { radio: /Gửi thư mẫu chung/, has: "rất tiếc hồ sơ của bạn chưa phù hợp" },
]
if (Object.keys(DATA).length !== 4 || Object.keys(LEVER).length !== 4) throw new Error(`could not read sentences: ${Object.keys(DATA)} / ${Object.keys(LEVER)}`)

const fixture = JSON.parse(fs.readFileSync(path.resolve("tests/fixtures/finished-session.json"), "utf8"))
const ORDER = ["offer", "dashboard", "reflection", "posttest", "thanks"]
const FIELD = { offer: ["offer"], dashboard: ["report"], reflection: ["reflection"], posttest: ["post", "feedback"] }
const issues = []
const check = (ok, msg) => ok || issues.push(msg)
const vn = (v) => v.toFixed(1).replace(".", ",")

const browser = await chromium.launch()
let n = 0
for (const [i, dataId] of Object.keys(DATA).entries()) {
  const tpl = TEMPLATES[i % TEMPLATES.length]
  const s = structuredClone(fixture)
  for (const k of ORDER) {
    for (const f of FIELD[k] ?? []) delete s[f]
    delete s.stepTimes[k]
  }
  delete s.finishedAt
  s.stage = "offer"
  s.stageEnteredAt = Date.now()
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 768 } })
  await ctx.addInitScript(([sess]) => {
    if (sessionStorage.getItem("letters.seeded")) return
    sessionStorage.setItem("letters.seeded", "1")
    localStorage.setItem("taday.v1.sessions", JSON.stringify({ [sess.id]: sess }))
    localStorage.setItem("taday.v1.current", JSON.stringify(sess.id))
    sessionStorage.setItem("taday.v1.tab", sess.id)
    localStorage.setItem("taday.v1.settings", JSON.stringify({ v: 4, music: false, sfx: false, volume: 1, instant: true, noTimeLimit: true, autoTerms: false, reduceMotion: true }))
  }, [s])
  await ctx.route("https://script.google.com/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }))
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  await page.goto(base + "#/offer")
  const tag = `[${dataId} + ${tpl.radio.source}]`

  // ---------- the offer email follows salary, perks and probation
  const offer = page.locator('[aria-label="Xem trước email offer"]')
  await offer.waitFor()
  const salaryNow = async () => Number((await page.locator("[data-salary]").innerText()).replace(",", "."))
  await page.getByRole("slider").first().focus()
  for (let k = 0; k < i + 1; k++) await page.keyboard.press("ArrowRight")
  const sal = await salaryNow()
  check((await offer.innerText()).includes(`${vn(sal)} triệu gross`), `${tag} offer email salary is not ${vn(sal)}`)
  for (const d of [30, 60, 90]) {
    await page.locator(`[data-probation="${d}"]`).click()
    const t = await offer.innerText()
    check(t.includes(`thời gian thử việc ${d} ngày`), `${tag} offer email probation is not ${d}`)
    for (const o of [30, 60, 90]) if (o !== d) check(!t.includes(`thử việc ${o} ngày`), `${tag} offer email still says ${o} days after picking ${d}`)
  }
  const levers = page.locator("[data-block]").nth(1).getByRole("checkbox")
  const leverIds = ["training", "path", "hybrid", "pressure"]
  for (const [k, id] of leverIds.entries()) {
    const cb = levers.nth(k)
    await cb.click()
    const on = (await cb.getAttribute("aria-checked")) === "true"
    check((await offer.innerText()).includes(LEVER[id]) === on, `${tag} offer email ${on ? "misses" : "still has"} the ${id} sentence`)
    if (on) await cb.click() // keep at most one on, so the next one can be ticked
    check(!(await offer.innerText()).includes(LEVER[id]), `${tag} offer email keeps the ${id} sentence after un-ticking`)
  }
  await levers.nth(0).click()
  await page.locator('[data-probation="60"]').click()
  await page.locator("[data-overband]").check()
  check((await offer.innerText()).includes("16,5 triệu gross"), `${tag} offer email does not show the over-band salary 16,5`)
  await page.locator("[data-overband]").uncheck()
  check((await offer.innerText()).includes(`${vn(sal)} triệu gross`), `${tag} offer email did not go back to ${vn(sal)} after un-ticking over-band`)
  await page.locator("[data-send]").click()
  await page.waitForFunction(() => { const b = document.querySelector("[data-to-reject]"); return b && !b.disabled }, null, { timeout: 15000 })
  await page.locator("[data-to-reject]").click()

  // ---------- the rejection letter follows the data choice
  const preview = page.locator('[data-letter="preview"]')
  const body = preview.locator("[data-letter-body]")
  await preview.waitFor()
  await page.getByRole("radio", { name: tpl.radio }).click()
  const t0 = await body.innerText()
  check(t0.includes(tpl.has), `${tag} letter body missing its template text`)
  for (const sentence of Object.values(DATA)) check(!t0.includes(sentence), `${tag} letter has a data sentence before any data choice`)
  check((await preview.locator("[data-data-chip]").count()) === 0, `${tag} data chip shown before any data choice`)
  check(await page.locator("[data-send]").isDisabled(), `${tag} send not locked without a data choice`)
  check((await page.locator("[data-reason-hint]").innerText()).trim() === "Còn thiếu: cách xử lý dữ liệu", `${tag} reason is "${await page.locator("[data-reason-hint]").innerText()}"`)
  // every option in turn, ending on this run's option
  for (const id of [...Object.keys(DATA).filter((x) => x !== dataId), dataId]) {
    await page.getByRole("radio", { name: DATA_RADIO[id] }).click()
    const t = await body.innerText()
    check(t.includes(DATA[id]), `${tag} preview after picking ${id} lacks its sentence`)
    for (const [o, sentence] of Object.entries(DATA)) if (o !== id) check(!t.includes(sentence), `${tag} preview after picking ${id} also has the ${o} sentence`)
    check(!/Dữ liệu ứng viên/.test(await preview.innerText()), `${tag} meta line "Dữ liệu ứng viên" still inside the letter`)
    const chip = await preview.locator("[data-data-chip]")
    check((await chip.textContent()).replace(/\s+/g, " ").includes(`Dữ liệu: ${CHIP[id]}`) && (await chip.getAttribute("data-data-chip")) === id, `${tag} chip does not say ${CHIP[id]}`)
    check((await preview.locator("[data-paper] [data-data-chip]").count()) === 0, `${tag} chip is inside the paper`)
  }
  check((await body.innerText()).includes("lưu lại trong hệ thống") === (dataId === "keep"), `${tag} "lưu lại trong hệ thống" must appear only with the keep option`)
  const previewText = (await body.innerText()).trim()
  await page.locator("[data-send]").click()
  await page.getByRole("button", { name: "Tiếp tục: Tổng kết" }).waitFor()

  // ---------- the sent copy is the same letter
  await page.locator("[data-feedback] details summary, [data-feedback] [aria-expanded]").first().click()
  const sent = page.locator('[data-letter="sent"]')
  await sent.waitFor({ timeout: 5000 })
  const sentText = (await sent.locator("[data-letter-body]").innerText()).trim()
  check(sentText === previewText, `${tag} sent letter differs from the preview:\n  preview: ${previewText}\n  sent:    ${sentText}`)
  check((await sent.locator("[data-data-chip]").innerText()).includes(CHIP[dataId]), `${tag} sent letter chip does not say ${CHIP[dataId]}`)
  // and again after a reload (review mode reads the saved choice)
  await page.reload()
  await page.getByRole("button", { name: "Tiếp tục: Tổng kết" }).waitFor()
  await page.locator("[data-feedback] details summary, [data-feedback] [aria-expanded]").first().click()
  await sent.waitFor({ timeout: 5000 })
  check((await sent.locator("[data-letter-body]").innerText()).trim() === previewText, `${tag} sent letter changed after reload`)
  check(errors.length === 0, `${tag} page errors: ${errors.join(" | ")}`)
  n++
  await ctx.close()
}
await browser.close()
console.log(JSON.stringify({ width: w, runs: n, options: Object.keys(DATA), issues }, null, 1))
process.exit(issues.length ? 1 : 0)
