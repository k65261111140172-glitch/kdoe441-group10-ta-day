// Opens the build with a crafted session at a given stage (for quick visual checks).
import { chromium } from "@playwright/test"
import path from "node:path"
const url = "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")
const [, , stage = "dashboard", width = "1366", out = "inject.png", evalJs = ""] = process.argv
const now = Date.now()
const s = {
  id: "T09-x", testerCode: "T09", consent: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  startedAt: now - 900000, stage, stageEnteredAt: now, stepTimes: {},
  pre: { q1: ["a"], q2: ["b"], q3: ["c"], q4: ["a"], q5: ["b"] },
  intake: { asked: ["start", "vague", "band"] },
  sourcing: { alloc: { linkedin: 2, topcv: 3, facebook: 1, university: 2, referral: 2 }, booleanId: "ok", booleanText: "" },
  screening: { decisions: { polished: { decision: "shortlist" }, buzzword: { decision: "reject", reason: "english" }, plain: { decision: "shortlist" }, gap: { decision: "reject", reason: "gap" }, senior: { decision: "reject", reason: "start" }, lowEnglish: { decision: "reject", reason: "english" } } },
  phone: { candidateId: "polished", asked: ["star", "scope", "excel"], decision: "invite-notes" },
  crisis: { actions: ["call", "online"], hmReply: "clarify" },
  offer: { salary: 14, overBand: false, levers: ["training", "hybrid"], probation: 60, rejection: "generic", data: "delete" },
  report: stage === "dashboard" ? { metrics: ["fulfillment", "views"] } : undefined,
}
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } })
const errs = []
page.on("pageerror", (e) => errs.push(String(e)))
await page.addInitScript((sess) => {
  if (!sessionStorage.getItem("seeded")) {
    localStorage.setItem("taday.v1.sessions", JSON.stringify({ [sess.id]: sess }))
    localStorage.setItem("taday.v1.current", JSON.stringify(sess.id))
    sessionStorage.setItem("seeded", "1")
  }
}, s)
await page.goto(url)
await page.waitForTimeout(2000)
if (evalJs) console.log(await page.evaluate(evalJs))
await page.screenshot({ path: out, fullPage: true })
console.log("errors", errs)
await browser.close()
