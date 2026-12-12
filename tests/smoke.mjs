import { chromium } from "@playwright/test"
import path from "node:path"
const url = "file:///" + path.resolve("dist/index.html").replace(/\\/g, "/")
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
const errs = []
page.on("console", (m) => m.type() === "error" && errs.push(m.text()))
page.on("pageerror", (e) => errs.push(String(e)))
await page.goto(url)
await page.waitForTimeout(800)
await page.screenshot({ path: process.argv[2] ?? "shot.png", fullPage: true })
console.log("errors:", errs)
console.log(await page.evaluate(() => document.fonts.check("16px 'Inter Variable'") + " " + getComputedStyle(document.body).fontFamily))
await browser.close()
