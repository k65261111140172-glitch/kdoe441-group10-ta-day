// Compare the results payloads saved by `tests/lang.mjs payload` (OUT=...). Same answers must give the same
// payload whatever the interface language. Fields that differ per run by nature are left out:
// sessionId (random per run), startedAt / finishedAt / durationMin (clock), appVersion (reported, not compared).
//   node tests/lang-compare.mjs a.json b.json [c.json …]
import fs from "node:fs"

const files = process.argv.slice(2)
const VOLATILE = new Set(["sessionId", "startedAt", "finishedAt", "durationMin", "appVersion"])
const load = (f) => JSON.parse(fs.readFileSync(f, "utf8"))
const norm = (p) => ({ keys: Object.keys(p).join(" "), ...Object.fromEntries(Object.entries(p).filter(([k]) => !VOLATILE.has(k))) })
const runs = files.map((f) => ({ f, d: load(f) }))
let bad = 0
const ref = norm(runs[0].d.posted[0])
for (const { f, d } of runs) {
  const p = d.posted[0]
  console.log(`${f}: lang ${d.lang}, appVersion ${p.appVersion}, ${d.posted.length} POST(s)`)
  const n = norm(p)
  for (const k of new Set([...Object.keys(ref), ...Object.keys(n)])) {
    if (JSON.stringify(ref[k]) !== JSON.stringify(n[k])) {
      bad++
      console.log(`  DIFF ${k}: ${JSON.stringify(ref[k])} vs ${JSON.stringify(n[k])}`)
    }
  }
}
console.log(bad ? `lang-compare: ${bad} difference(s)` : `lang-compare: identical payloads (${files.length} runs; compared ${Object.keys(ref).join(", ")})`)
process.exit(bad ? 1 : 0)
