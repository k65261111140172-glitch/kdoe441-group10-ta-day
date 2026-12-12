// Turns the JSON printed by `SHOTS=... node tests/playthrough.mjs` into screenshots/CHECKS.md.
// Usage: node tests/checks-report.mjs <playthrough-output.json> [screenshots/CHECKS.md]
import fs from "node:fs"

const [, , input, out = "screenshots/CHECKS.md"] = process.argv
const raw = fs.readFileSync(input, "utf8")
const runs = JSON.parse(raw.slice(raw.indexOf("[")))
// Screens where the player's main task must fit without scrolling (feedback states may scroll).
const TASK = new Set(["welcome", "intake-task", "sourcing-task", "screening", "phone-task", "crisis-task", "offer", "dashboard-task", "dashboard", "reflection"])

const lines = ["# Screenshot checks (v1.3)", "", `Generated ${new Date().toISOString().slice(0, 10)} from \`tests/playthrough.mjs\` with \`SHOTS=screenshots/after\`. Screenshots: \`screenshots/after/<width>-<screen>.jpg\`.`, ""]
lines.push("Checks per screen: top bar on one row and at most 56 px; the step (content plus the sticky bottom bar) fits the viewport on task screens; no text below 7:1 contrast that is grey or faded; no middle-dot separators; the glossary callout is shown on intake.", "")
for (const r of runs) {
  lines.push(`## ${r.w} px (${r.mode})`, "")
  if (r.fatal) {
    lines.push("Run failed: `" + r.fatal.split("\n")[0] + "`", "")
    continue
  }
  lines.push("| Screen | Top bar | Fits | Grey text | Separators | Note |", "|---|---|---|---|---|---|")
  for (const s of r.shots ?? []) {
    const top = s.headerH <= 56 && s.headerOneRow ? `ok (${s.headerH} px)` : `FAIL (${s.headerH} px${s.headerOneRow ? "" : ", wraps"})`
    const phone = r.w < 768
    const fits = !TASK.has(s.label) ? `scrolls (${s.stepH} px)` : phone ? "n/a on phone" : s.stepH <= s.vh ? "ok" : `FAIL (${s.stepH}/${s.vh})`
    // KPI delta chips ("+0.3", "−2 ngày") caught mid fade-out are not text the player reads.
    const g = s.grey.filter((x) => !/^opacity [\d.e-]+: ([+−-]|[+−-]?[\d.,]+( ngày)?)$/.test(x))
    const grey = g.length ? "FAIL: " + g.join("; ").replace(/\|/g, "/") : "ok"
    const note = s.label === "intake-task" ? (s.callout ? "callout shown" : "FAIL: no callout") : ""
    lines.push(`| ${s.label} | ${top} | ${fits} | ${grey} | ${s.dots ? "FAIL" : "ok"} | ${note} |`)
  }
  lines.push("", `Issues: ${r.issues.length ? r.issues.join("; ") : "none"}. Console errors: ${r.errors.length ? r.errors.join("; ") : "none"}.`, "")
}
fs.writeFileSync(out, lines.join("\n"))
console.log("wrote", out)
