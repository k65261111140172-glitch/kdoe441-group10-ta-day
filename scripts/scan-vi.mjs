// v1.10: no hard-coded Vietnamese outside the dictionary files. Parses every source file (oxc, via
// rolldown) and reports each string literal, template part, JSX text or regex that contains a
// Vietnamese letter with diacritics. Comments are ignored. Exit code 1 if anything is found.
//
// Dictionary files (allowed to hold Vietnamese): src/i18n/** and the Vietnamese content files
// src/content/*.ts. The English content files src/content/en/** are scanned like any component.
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { parseSync } from "rolldown/experimental"
import { hasVi } from "./vi-chars.mjs"

const ROOT = join(import.meta.dirname, "..")
const SRC = join(ROOT, "src")

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) yield* walk(p)
    else if (/\.(tsx?|jsx?|mjs)$/.test(name) && !name.endsWith(".d.ts")) yield p
  }
}

const rel = (p) => relative(ROOT, p).split(sep).join("/")
const isDictionary = (r) => r.startsWith("src/i18n/") || /^src\/content\/[^/]+\.ts$/.test(r)

const found = []
let files = 0
for (const file of walk(SRC)) {
  const r = rel(file)
  if (isDictionary(r)) continue
  files++
  const code = readFileSync(file, "utf8")
  const lang = file.endsWith("x") ? "tsx" : file.endsWith(".ts") ? "ts" : "js"
  const { program, errors } = parseSync(r, code, { lang })
  if (errors.length) {
    found.push(`${r}: parse error ${errors[0].message}`)
    continue
  }
  const lineOf = (pos) => code.slice(0, pos).split("\n").length
  const visit = (node) => {
    if (!node || typeof node !== "object") return
    if (Array.isArray(node)) return node.forEach(visit)
    let text
    if (node.type === "Literal" && typeof node.value === "string") text = node.value
    else if (node.type === "Literal" && node.regex) text = node.regex.pattern
    else if (node.type === "TemplateElement") text = node.value?.cooked ?? node.value?.raw
    else if (node.type === "JSXText") text = node.value
    if (text !== undefined && hasVi(text)) found.push(`${r}:${lineOf(node.start)}: ${text.trim().replace(/\s+/g, " ").slice(0, 90)}`)
    for (const k in node) if (k !== "start" && k !== "end") visit(node[k])
  }
  visit(program.body)
}

if (found.length) {
  console.error(found.join("\n"))
  console.error(`\nscan-vi: ${found.length} Vietnamese string(s) outside the dictionary files (${files} files scanned). Move them to src/i18n/ui/*.ts or src/content/*.ts.`)
  process.exit(1)
}
console.log(`scan-vi: 0 Vietnamese strings outside the dictionary files (${files} files scanned)`)
