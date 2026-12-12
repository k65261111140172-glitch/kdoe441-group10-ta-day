// Screenshots of the info pages (guide, changelog, credits, admin) at 1366 and 375.
import { chromium } from "@playwright/test"
import path from "node:path"
import { pathToFileURL } from "node:url"
const url = pathToFileURL(path.resolve("dist/index.html")).href
const out = process.argv[2] ?? "screenshots"
const browser = await chromium.launch()
for (const w of [1366, 375]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  for (const [i, h] of ["guide", "changelog", "credits", "admin"].entries()) {
    await page.goto(url + "#" + h)
    await page.waitForTimeout(600)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    await page.screenshot({ path: path.join(out, `20-page-${i}-${h}-${w}.png`), fullPage: true })
    console.log(w, h, overflow ? "OVERFLOW" : "ok")
  }
  console.log("errors", errors)
  await page.close()
}
await browser.close()
