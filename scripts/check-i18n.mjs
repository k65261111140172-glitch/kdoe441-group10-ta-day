// v1.10: the Vietnamese and English text must match key for key. Bundles the dictionaries and the
// content modules (rolldown), then checks:
//  1. UI dictionaries (src/i18n/ui/*.ts): DICT_VI and DICT_EN have the same keys, the same array
//     lengths and the same non-text values; no English string is empty, contains Vietnamese or an en/em dash.
//  2. Content (src/content/X.ts and src/content/en/X.ts): every `NAME_VI` export has an English
//     `NAME` and vice versa, compared the same way; ids (`id`, `key`, `stage`, `…Id`, `…Ids`,
//     `correct`) must be identical, and so must every number and boolean (scoring reads only those).
//  3. With the language set to English, no public export of any content module still holds
//     Vietnamese (catches a text export that was never localised).
// Any problem prints the path and exits 1, which fails `npm run build`.
import { mkdirSync, readdirSync, rmSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "rolldown"
import { hasVi } from "./vi-chars.mjs"

const ROOT = join(import.meta.dirname, "..")
const OUT = join(ROOT, "node_modules", ".cache", "check-i18n")
const CONTENT = join(ROOT, "src", "content")

const viFiles = readdirSync(CONTENT).filter((f) => f.endsWith(".ts")).map((f) => f.replace(/\.ts$/, ""))
const enFiles = new Set(readdirSync(join(CONTENT, "en")).filter((f) => f.endsWith(".ts")).map((f) => f.replace(/\.ts$/, "")))

const ident = (n) => n.replace(/\W/g, "_")
let entry = `export * as DICTS from "@/i18n/index"\nexport { setLang } from "@/i18n/lang"\n`
for (const f of viFiles) entry += `export * as vi_${ident(f)} from "@/content/${f}"\n`
for (const f of enFiles) entry += `export * as en_${ident(f)} from "@/content/en/${f}"\n`

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
await build({
  input: "virtual:check-i18n",
  cwd: ROOT,
  platform: "node",
  logLevel: "warn",
  external: [/^react($|\/)/, /^react-dom/],
  resolve: { alias: { "@": join(ROOT, "src") } },
  plugins: [
    {
      name: "virtual-entry",
      resolveId: (id) => (id === "virtual:check-i18n" ? id : null),
      load: (id) => (id === "virtual:check-i18n" ? entry : null),
    },
    // the game imports a few non-code assets (markdown, css, audio); none of them matter here
    { name: "stub-assets", load: (id) => (/\.(md|css|mp3|png|svg|jpe?g|webp|woff2?)(\?.*)?$/.test(id) ? "export default ''" : null) },
  ],
  output: { file: join(OUT, "bundle.mjs"), format: "esm", codeSplitting: false },
})
const mod = await import(pathToFileURL(join(OUT, "bundle.mjs")).href)

const problems = []
const ID_KEY = /^(id|key|stage|correct)$|Ids?$/
const EN_VI_ALLOWED = new Set(["shell.lang.vi"]) // the pill names the language in its own language

function compare(vi, en, path, idContext = false) {
  const tv = Array.isArray(vi) ? "array" : vi === null ? "null" : typeof vi
  const te = Array.isArray(en) ? "array" : en === null ? "null" : typeof en
  if (tv !== te) return problems.push(`${path}: vi is ${tv}, en is ${te}`)
  if (tv === "string") {
    if (idContext && vi !== en) problems.push(`${path}: id differs (vi "${vi}", en "${en}")`)
    if (vi.trim() && !en.trim()) problems.push(`${path}: English text is empty`)
    if (hasVi(en) && !EN_VI_ALLOWED.has(path.replace(/^ui\./, ""))) problems.push(`${path}: English text contains Vietnamese: "${en.slice(0, 80)}"`)
    if (/[\u2013\u2014]/.test(en)) problems.push(`${path}: English text contains an en or em dash: "${en.slice(0, 80)}"`)
    return
  }
  if (tv === "number" || tv === "boolean" || tv === "undefined" || tv === "null") {
    if (vi !== en) problems.push(`${path}: value differs (vi ${vi}, en ${en})`)
    return
  }
  if (tv === "function") {
    if (vi.length !== en.length) problems.push(`${path}: function takes ${vi.length} argument(s) in vi, ${en.length} in en`)
    return
  }
  if (tv === "array") {
    if (vi.length !== en.length) problems.push(`${path}: ${vi.length} item(s) in vi, ${en.length} in en`)
    for (let i = 0; i < Math.min(vi.length, en.length); i++) compare(vi[i], en[i], `${path}[${i}]`, idContext)
    return
  }
  const kv = Object.keys(vi)
  const ke = Object.keys(en)
  for (const k of kv) if (!(k in en)) problems.push(`${path}.${k}: missing in en`)
  for (const k of ke) if (!(k in vi)) problems.push(`${path}.${k}: missing in vi (extra key in en)`)
  // ids live in content; a UI dictionary key that happens to be called "stage" is just a label
  for (const k of kv) if (k in en) compare(vi[k], en[k], `${path}.${k}`, !path.startsWith("ui") && ID_KEY.test(k))
}

// 1. UI dictionaries
compare(mod.DICTS.DICT_VI, mod.DICTS.DICT_EN, "ui")

// 2. Content pairs
let pairs = 0
for (const f of viFiles) {
  const vi = mod[`vi_${ident(f)}`]
  const en = enFiles.has(f) ? mod[`en_${ident(f)}`] : undefined
  const viNames = Object.keys(vi).filter((n) => n.endsWith("_VI"))
  if (viNames.length && !en) problems.push(`src/content/${f}.ts exports ${viNames.join(", ")} but src/content/en/${f}.ts is missing`)
  if (!en) continue
  for (const n of viNames) {
    const base = n.slice(0, -3)
    if (!(base in en)) problems.push(`src/content/en/${f}.ts: missing export ${base} (English of ${n})`)
    else (compare(vi[n], en[base], `content/${f}.${base}`), pairs++)
  }
  for (const base of Object.keys(en)) if (!(`${base}_VI` in vi)) problems.push(`src/content/en/${f}.ts: export ${base} has no ${base}_VI in src/content/${f}.ts`)
}

// 3. Everything public reads English once the language is English
mod.setLang("en")
const leaks = (v, path, seen = new Set()) => {
  if (typeof v === "string") return hasVi(v) ? [`${path}: "${v.slice(0, 60)}"`] : []
  if (!v || typeof v !== "object" || seen.has(v)) return []
  seen.add(v)
  return Object.keys(v).flatMap((k) => leaks(v[k], `${path}.${k}`, seen))
}
for (const f of viFiles) {
  const vi = mod[`vi_${ident(f)}`]
  for (const n of Object.keys(vi)) if (!n.endsWith("_VI")) problems.push(...leaks(vi[n], `content/${f}.${n} (lang=en)`).map((p) => `${p} is still Vietnamese: localise this export`))
}

if (problems.length) {
  console.error(problems.join("\n"))
  console.error(`\ncheck-i18n: ${problems.length} problem(s)`)
  process.exit(1)
}
const count = (o) => (typeof o === "string" ? 1 : o && typeof o === "object" ? Object.values(o).reduce((a, v) => a + count(v), 0) : 0)
console.log(`check-i18n: ok (${count(mod.DICTS.DICT_VI)} UI strings, ${pairs} content values in ${enFiles.size} file(s), vi and en match)`)
