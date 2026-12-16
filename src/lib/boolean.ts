// A small Boolean search engine for the Sourcing step: AND, OR, NOT, "quoted phrases"
// and ( ) groups. Matching ignores case and Vietnamese diacritics. Adjacent terms are
// joined with AND, the way most recruiting tools work.

import { tr } from "@/i18n"

type Tok = { t: "(" | ")" | "AND" | "OR" | "NOT" | "TERM"; v?: string }
type Node = { k: "and" | "or"; a: Node; b: Node } | { k: "not"; a: Node } | { k: "term"; v: string }

export class BooleanError extends Error {}

/** Lowercase, strip diacritics (đ → d), turn punctuation into spaces. */
export function fold(s: string) {
  return ` ${s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0111\u0110]/g, "d") // đ Đ
    .toLowerCase()
    .replace(/[^a-z0-9.+]+/g, " ")
    .trim()} `
}

function tokenize(q: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  while (i < q.length) {
    const c = q[i]
    if (/\s/.test(c)) {
      i++
    } else if (c === "(" || c === ")") {
      out.push({ t: c })
      i++
    } else if (c === '"' || c === "“" || c === "”") {
      const end = q.slice(i + 1).search(/["“”]/)
      if (end < 0) throw new BooleanError(tr().sourcing.err.openQuote)
      const v = q.slice(i + 1, i + 1 + end)
      if (!v.trim()) throw new BooleanError(tr().sourcing.err.emptyQuote)
      out.push({ t: "TERM", v })
      i += end + 2
    } else {
      const m = /^[^\s()"“”]+/.exec(q.slice(i))!
      const w = m[0]
      const up = w.toUpperCase()
      out.push(up === "AND" || up === "OR" || up === "NOT" ? { t: up } : { t: "TERM", v: w })
      i += w.length
    }
  }
  return out
}

function parse(toks: Tok[]): Node | null {
  let p = 0
  const peek = () => toks[p]
  const need = (op: string): never => {
    throw new BooleanError(tr().sourcing.err.after(op))
  }
  const orExpr = (): Node => {
    let a = andExpr()
    while (peek()?.t === "OR") {
      p++
      if (!peek() || peek().t === ")" || peek().t === "OR" || peek().t === "AND") need("OR")
      a = { k: "or", a, b: andExpr() }
    }
    return a
  }
  const andExpr = (): Node => {
    let a = notExpr()
    for (;;) {
      const t = peek()?.t
      if (t === "AND") {
        p++
        if (!peek() || peek().t === ")" || peek().t === "OR" || peek().t === "AND") need("AND")
        a = { k: "and", a, b: notExpr() }
      } else if (t === "TERM" || t === "(" || t === "NOT") {
        a = { k: "and", a, b: notExpr() }
      } else return a
    }
  }
  const notExpr = (): Node => {
    if (peek()?.t === "NOT") {
      p++
      if (!peek() || peek().t === ")" || peek().t === "OR" || peek().t === "AND") need("NOT")
      return { k: "not", a: notExpr() }
    }
    return primary()
  }
  const primary = (): Node => {
    const t = peek()
    if (!t) throw new BooleanError(tr().sourcing.err.unfinished)
    if (t.t === "(") {
      p++
      if (peek()?.t === ")") throw new BooleanError(tr().sourcing.err.emptyParens)
      const e = orExpr()
      if (peek()?.t !== ")") throw new BooleanError(tr().sourcing.err.openParen)
      p++
      return e
    }
    if (t.t === "TERM") {
      p++
      return { k: "term", v: fold(t.v!).trim() }
    }
    if (t.t === ")") throw new BooleanError(tr().sourcing.err.extraParen)
    throw new BooleanError(tr().sourcing.err.before(t.t))
  }
  if (!toks.length) return null
  const e = orExpr()
  if (p < toks.length) throw new BooleanError(toks[p].t === ")" ? tr().sourcing.err.extraParen : tr().sourcing.err.tail)
  return e
}

function test(n: Node, text: string): boolean {
  switch (n.k) {
    case "and":
      return test(n.a, text) && test(n.b, text)
    case "or":
      return test(n.a, text) || test(n.b, text)
    case "not":
      return !test(n.a, text)
    case "term":
      return n.v === "" || text.includes(` ${n.v} `)
  }
}

/** Compile a query. Returns a matcher, or a friendly error message. */
export function compileBoolean(q: string): { match: (text: string) => boolean; error?: undefined; empty: boolean } | { error: string } {
  try {
    const tree = parse(tokenize(q.normalize("NFC")))
    if (!tree) return { match: () => false, empty: true }
    return { match: (text) => test(tree, fold(text)), empty: false }
  } catch (e) {
    if (e instanceof BooleanError) return { error: e.message }
    throw e
  }
}

/** Same query regardless of spacing and quote style. */
export const sameQuery = (a: string, b: string) => {
  const n = (s: string) => s.normalize("NFC").replace(/[“”]/g, '"').replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").trim().toLowerCase()
  return n(a) === n(b)
}
