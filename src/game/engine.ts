import { BAND, PLAN } from "@/content/company"
import { COMPETENCIES } from "@/content/competencies"
import { CANCEL_ACTIONS, CANCEL_PICK, HM_REPLIES } from "@/content/crisis"
import { INTAKE_PICK, INTAKE_QUESTIONS } from "@/content/intake"
import {
  ACCEPT_THRESHOLD,
  DATA_OPTIONS,
  LEVERS,
  REJECTION_TEMPLATES,
  REPORT_METRICS,
  REPORT_PICK,
} from "@/content/offer"
import { PHONE_DECISIONS_FAIL, PHONE_PICK, PHONE_TYPES, phoneDecisions, scriptFor } from "@/content/phone"
import { REJECT_REASONS } from "@/content/screening"
import { cvGroupLabel, GROUP_LABEL, NOTE } from "@/content/scoring"
import { BOOLEAN_OPTIONS, BUDGET_POINTS, CHANNELS, SEARCH_BASE } from "@/content/sourcing"
import type { CompKey, CompPoints, KpiEffect } from "@/content/types"
import { BOOLEAN_WORDS, matchingProfiles } from "@/content/profiles"
import { getLang, tr } from "@/i18n"
import { compileBoolean } from "@/lib/boolean"
import { generateCVs, localizeCVs, type CV } from "./cvgen"
import type { Session } from "./session"

/** The 7 scored steps. */
export type ScoreStep = "intake" | "sourcing" | "screening" | "phone" | "crisis" | "offer" | "report"

/**
 * v1.8.2 score ledger: one line per scored item, written by the same calls that add the points, so the
 * points in the ledger always add up to the competency total. `points` are competency points (x10 on the bar).
 * Nothing here changes a score; it only records why it changed.
 */
export interface LedgerEntry {
  id: string
  step: ScoreStep
  group: string
  text: string
  points: number
  cx?: number
  lead?: number
}
/** One decision: what it gave, the engine's maximum for it, and the best that one set of answers can give. */
export interface LedgerGroup {
  id: string
  step: ScoreStep
  label: string
  earned: number
  max: number
  best: number
}

type Acc = { earned: Record<CompKey, number>; max: Record<CompKey, number>; kpi: Required<KpiEffect>; log: LedgerEntry[]; groups: LedgerGroup[] }

const zero = () => Object.fromEntries(COMPETENCIES.map((c) => [c.key, 0])) as Record<CompKey, number>

function add(acc: Acc, earned: CompPoints, max: CompPoints, kpi?: KpiEffect) {
  for (const [k, v] of Object.entries(earned)) acc.earned[k as CompKey] += v ?? 0
  for (const [k, v] of Object.entries(max)) acc.max[k as CompKey] += v ?? 0
  if (kpi) {
    acc.kpi.leadTime += kpi.leadTime ?? 0
    acc.kpi.cx += kpi.cx ?? 0
    acc.kpi.risk += kpi.risk ?? 0
  }
}

/** Max per competency when picking k options = sum of the k best values. */
function topK(options: { comp?: CompPoints }[], k: number): CompPoints {
  const out: CompPoints = {}
  for (const c of COMPETENCIES) {
    const vals = options.map((o) => o.comp?.[c.key] ?? 0).filter((v) => v > 0).sort((a, b) => b - a)
    const s = vals.slice(0, k).reduce((a, b) => a + b, 0)
    if (s > 0) out[c.key] = s
  }
  return out
}

const total = (c?: CompPoints) => Object.values(c ?? {}).reduce<number>((a, v) => a + (v ?? 0), 0)

type Item = { id: string; text: string; comp?: CompPoints; kpi?: KpiEffect }

/** Scores one decision: adds the items' points and KPI effects (same sums as before), and writes each item to the ledger. */
function score(acc: Acc, step: ScoreStep, group: string, label: string, items: Item[], max: CompPoints, best = total(max)) {
  const earned: CompPoints = {}
  const kpi: Required<KpiEffect> = { leadTime: 0, cx: 0, risk: 0 }
  for (const it of items) {
    for (const [key, v] of Object.entries(it.comp ?? {})) earned[key as CompKey] = (earned[key as CompKey] ?? 0) + (v ?? 0)
    kpi.leadTime += it.kpi?.leadTime ?? 0
    kpi.cx += it.kpi?.cx ?? 0
    kpi.risk += it.kpi?.risk ?? 0
  }
  add(acc, earned, max, kpi)
  for (const it of items) {
    const points = total(it.comp)
    const cx = it.kpi?.cx ?? 0
    const lead = it.kpi?.leadTime ?? 0
    if (points || cx || lead) acc.log.push({ id: `${group}:${it.id}`, step, group, text: it.text, points, ...(cx ? { cx } : {}), ...(lead ? { lead } : {}) })
  }
  acc.groups.push({ id: group, step, label, earned: items.reduce((a, it) => a + total(it.comp), 0), max: total(max), best })
}

/** A KPI change that gives no points (e.g. a missed intake question adds 2 days of lead time). */
function kpiOnly(acc: Acc, step: ScoreStep, id: string, text: string, kpi: KpiEffect) {
  score(acc, step, id, GROUP_LABEL[id] ?? id, [{ id, text, kpi }], {})
}

/** Picking k options: points per option, maximum = the k best values per competency (unchanged rule). */
function pickOptions<T extends { id: string; comp?: CompPoints; kpi?: KpiEffect; why?: string; note?: string }>(
  acc: Acc,
  options: T[],
  picked: string[],
  k: number,
  step: ScoreStep,
  group: string,
) {
  const items: Item[] = []
  for (const id of picked) {
    const o = options.find((x) => x.id === id)
    if (o) items.push({ id: o.id, text: o.note ?? o.why ?? o.id, comp: o.comp, kpi: o.kpi })
  }
  // the best one set of k answers can give (the maximum above adds the best per competency, which no single set may reach)
  const best = options
    .map((o) => total(o.comp))
    .sort((a, b) => b - a)
    .slice(0, k)
    .reduce((a, b) => a + b, 0)
  score(acc, step, group, GROUP_LABEL[group] ?? group, items, topK(options, k), best)
}

// ---------- sourcing ----------

export function channelYield(points: number, perPoint: number, quality: number) {
  const candidates = points <= 0 ? 0 : Math.round(perPoint * Math.pow(points, 0.85))
  return { candidates, qualified: Math.round(candidates * quality) }
}

export function sourcingResult(alloc: Record<string, number>) {
  let candidates = 0
  let qualified = 0
  const rows = CHANNELS.map((c) => {
    const y = channelYield(alloc[c.id] ?? 0, c.perPoint, c.quality)
    candidates += y.candidates
    qualified += y.qualified
    return { ...c, points: alloc[c.id] ?? 0, ...y }
  })
  const used = Object.values(alloc).reduce((a, b) => a + b, 0)
  const channelsUsed = rows.filter((r) => r.points > 0).length
  const ratio = candidates ? qualified / candidates : 0
  const entryFit = (alloc.university ?? 0) + (alloc.referral ?? 0)
  const criteria = {
    mix: channelsUsed >= 3,
    ratio: ratio >= 0.28,
    volume: qualified >= 12,
    entry: entryFit >= 3,
    fullBudget: used === BUDGET_POINTS,
  }
  return { rows, candidates, qualified, ratio, used, channelsUsed, criteria }
}

// ---------- v1.8.3 the recruitment funnel ----------

/** CVs read closely before 14:00: the top of the ATS ranking (the screening board). */
export const CVS_READ = 6

/** How many mock LinkedIn profiles a Boolean string finds (the number on the Boolean screen). */
export function booleanMatches(text: string) {
  const c = compileBoolean(text)
  // matched on the Vietnamese profile lines in both languages (same count whatever the language)
  return "match" in c && !c.empty ? matchingProfiles(c.match).length : 0
}

/** The Boolean string the player submitted (typed, or one of the answer-key strings). */
export function booleanQuery(src: NonNullable<Session["sourcing"]>) {
  return src.booleanId === "custom" ? src.booleanText : (BOOLEAN_OPTIONS.find((b) => b.id === src.booleanId)?.query ?? "")
}

export interface FunnelRow {
  id: string
  name: string
  /** suitable candidates this source brings in one simulated week */
  value: number
  points: number
  /** LinkedIn only: profiles the Boolean string found, and how many the LinkedIn budget lets you contact */
  matches?: number
  capacity?: number
}

/**
 * v1.8.3 the funnel after one simulated week. The Boolean search IS the LinkedIn channel: LinkedIn brings the profiles
 * your string found, up to the number your LinkedIn budget lets you contact (its applicants per point x points^0.85).
 * Every other channel brings its suitable applicants from the budget split (round(applicants x share that pass)).
 * The total is the Pipeline everywhere (HUD, this bridge, the report); the ATS ranks it and you read the top 6 CVs.
 * If the total is under 6, the gap comes from people who applied directly on the company website.
 * Display only: the sourcing score still comes from sourcingResult() (budget plan) and the Boolean rules.
 */
export function sourcingFunnel(src: NonNullable<Session["sourcing"]>) {
  const r = sourcingResult(src.alloc)
  const matches = booleanMatches(booleanQuery(src))
  const rows: FunnelRow[] = r.rows.map((c) =>
    c.id === "linkedin" ? { id: c.id, name: c.name, value: Math.min(matches, c.candidates), points: c.points, matches, capacity: c.candidates } : { id: c.id, name: c.name, value: c.qualified, points: c.points },
  )
  let total = rows.reduce((a, x) => a + x.value, 0)
  if (total < CVS_READ) {
    rows.push({ id: "direct", name: tr().screening.engine.direct, value: CVS_READ - total, points: 0 })
    total = CVS_READ
  }
  return { rows, total, matches, read: CVS_READ, planned: r.qualified }
}

/** Heuristic evaluation of a typed Boolean string. */
export function evaluateBoolean(q: string) {
  const s = q.trim()
  const up = s.toUpperCase()
  const ands = (up.match(/\bAND\b/g) ?? []).length
  const ors = (up.match(/\bOR\b/g) ?? []).length
  const nots = (up.match(/\bNOT\b/g) ?? []).length
  const quotes = (s.match(/"[^"]+"/g) ?? []).length
  const parens = s.includes("(") && s.includes(")")
  const lower = s.toLowerCase()
  const hasRole = BOOLEAN_WORDS.role.test(lower)
  const hasEnglish = BOOLEAN_WORDS.english.test(lower)
  const narrow = ands >= 5 || BOOLEAN_WORDS.narrow.test(lower)
  const broad = ands === 0 && ors >= 2
  let count = SEARCH_BASE
  if (!s) count = 0
  else {
    count = SEARCH_BASE * Math.pow(0.32, ands) * (1 + ors * 0.35) * Math.pow(0.75, nots)
    if (broad) count = SEARCH_BASE * (1 + ors * 0.8)
    if (!hasRole) count *= 1.6
    count = Math.max(0, Math.round(count))
  }
  let tech = 0
  if (ands >= 1 && ands <= 4) tech += 1
  if (ors >= 1 && parens) tech += 1
  if (nots >= 1) tech += 1
  if (narrow || broad) tech = Math.min(tech, 1)
  let sourcing = 0
  if (hasRole) sourcing += 1
  if (hasEnglish) sourcing += 1
  if (narrow || broad) sourcing = Math.min(sourcing, 0)
  return { ands, ors, nots, quotes, parens, hasRole, hasEnglish, narrow, broad, count, tech, sourcing }
}

export function booleanCount(id: string, text: string) {
  if (id === "custom") return evaluateBoolean(text).count
  const o = BOOLEAN_OPTIONS.find((b) => b.id === id)
  return o ? evaluateBoolean(o.query).count : 0
}

// ---------- screening ----------

export function isQualified(cv: CV) {
  return cv.misses.length === 0
}

export function judgeCV(cv: CV, d?: { decision: "shortlist" | "reject"; reason?: string }) {
  const qualified = isQualified(cv)
  if (!d) return { decisionOk: false, reasonOk: false, qualified }
  const decisionOk = qualified ? d.decision === "shortlist" : d.decision === "reject"
  const reason = REJECT_REASONS.find((r) => r.id === d.reason)
  const reasonOk = d.decision === "reject" && !qualified && !!reason?.valid && !!reason.must && cv.misses.includes(reason.must)
  return { decisionOk, reasonOk, qualified, reason }
}

// ---------- phone / offer candidates ----------

export function phoneCandidate(cvs: CV[], s: Session): { cv: CV; fallback: boolean } {
  const dec = s.screening?.decisions ?? {}
  const shortlisted = cvs.filter((c) => dec[c.id]?.decision === "shortlist")
  const good = shortlisted.find((c) => isQualified(c))
  if (good) return { cv: good, fallback: false }
  if (shortlisted[0]) return { cv: shortlisted[0], fallback: false }
  return { cv: cvs.find((c) => c.archetype === "plain")!, fallback: true }
}

export function offerCandidates(cvs: CV[], s: Session) {
  const qualified = cvs.filter(isQualified)
  const phone = s.phone ? cvs.find((c) => c.id === s.phone!.candidateId) : undefined
  const phoneOk = phone && isQualified(phone) && s.phone?.decision.startsWith("invite")
  const offer = phoneOk ? phone! : qualified.find((c) => c.id !== phone?.id) ?? qualified[0]
  const reject = qualified.find((c) => c.id !== offer.id) ?? cvs.find((c) => c.archetype === "polished")!
  return { offer, reject, backup: !phoneOk }
}

export function offerScore(salary: number, levers: string[], overBand: boolean) {
  const sal = overBand ? 1.5 : (salary - BAND.min) / (BAND.max - BAND.min)
  const lev = levers.reduce((a, id) => a + (LEVERS.find((l) => l.id === id)?.value ?? 0), 0)
  const score = sal + lev
  return { score, accepted: score >= ACCEPT_THRESHOLD }
}

// ---------- full outcome ----------

export interface Outcome {
  comps: { key: CompKey; name: string; vi: string; earned: number; max: number; pct: number }[]
  strongest?: CompKey
  weakest?: CompKey
  kpi: {
    pipeline: number
    qualified: number
    shortlisted: number
    cx: number
    leadTime: number
    risk: number
    filled: number
    planned: number
    fulfillment: number
    accepted?: boolean
  }
  /** `id` is the stage key (compare this, never `stage`, which is display text in the language on screen) */
  funnel: { id: "pipeline" | "read" | "shortlist" | "phone" | "hm" | "offer" | "accepted"; stage: string; value: number }[]
  screeningCorrect: number
  missedIntake: ("start" | "jdChange")[]
  /** v1.8.2: why the score and the KPIs changed, in the order the day happened */
  ledger: LedgerEntry[]
  groups: LedgerGroup[]
}

export function computeOutcome(s: Session, cvsIn?: CV[]): Outcome {
  // without CVs from the store: the same generated CVs, shown in the language on screen (ledger text only)
  const cvs = cvsIn ?? localizeCVs(generateCVs(s.testerCode), getLang())
  const acc: Acc = { earned: zero(), max: zero(), kpi: { leadTime: 0, cx: 0, risk: 0 }, log: [], groups: [] }
  const missedIntake: ("start" | "jdChange")[] = []

  // Intake
  if (s.intake) {
    pickOptions(acc, INTAKE_QUESTIONS, s.intake.asked, INTAKE_PICK, "intake", "intake")
    for (const key of ["start", "jdChange"] as const) {
      if (!s.intake.asked.includes(key)) {
        missedIntake.push(key)
        kpiOnly(acc, "intake", `missed-${key}`, key === "start" ? NOTE.missedStart : NOTE.missedJd, { leadTime: 2 })
      }
    }
  }

  // Sourcing
  let pipeline = 0
  let qualifiedPool = 0
  if (s.sourcing) {
    const r = sourcingResult(s.sourcing.alloc)
    // v1.8.3: the funnel total (Boolean = LinkedIn), the same number as the bridge and the report
    pipeline = sourcingFunnel(s.sourcing).total
    qualifiedPool = r.qualified
    const c = r.criteria
    score(
      acc,
      "sourcing",
      "channels",
      GROUP_LABEL.channels,
      [
        { id: "mix", text: NOTE.mix, comp: { sourcing: c.mix ? 2 : 0 } },
        { id: "ratio", text: c.ratio ? NOTE.ratio : NOTE.noRatio, comp: { sourcing: c.ratio ? 1 : 0, rigor: c.ratio ? 1 : 0 }, kpi: { leadTime: c.ratio ? 0 : 2 } },
        { id: "volume", text: c.volume ? NOTE.volume : NOTE.noVolume, comp: { sourcing: c.volume ? 1 : 0 }, kpi: { leadTime: c.volume ? 0 : 2 } },
        { id: "entry", text: NOTE.entry, comp: { workforce: c.entry ? 1 : 0 } },
      ],
      { sourcing: 4, rigor: 1, workforce: 1 },
    )
    if (s.sourcing.booleanId === "custom") {
      const e = evaluateBoolean(s.sourcing.booleanText)
      score(
        acc,
        "sourcing",
        "boolean",
        GROUP_LABEL.boolean,
        [
          { id: "tech", text: NOTE.boolTech, comp: { tech: e.tech } },
          { id: "words", text: NOTE.boolWords, comp: { sourcing: e.sourcing } },
        ],
        { tech: 3, sourcing: 2 },
      )
    } else {
      pickOptions(acc, BOOLEAN_OPTIONS, [s.sourcing.booleanId], 1, "sourcing", "boolean")
    }
  }

  // Screening
  let shortlisted = 0
  let screeningCorrect = 0
  if (s.screening) {
    const dec = s.screening.decisions
    for (const cv of cvs) {
      const d = dec[cv.id]
      const j = judgeCV(cv, d)
      if (d?.decision === "shortlist") shortlisted++
      if (j.decisionOk) screeningCorrect++
      const max: CompPoints = { screening: 2 }
      // a wrong decision (shortlist someone who misses a must-have, or reject someone who has them all) costs a day
      const wrong = !!d && (j.qualified ? d.decision === "reject" : d.decision === "shortlist")
      const items: Item[] = [
        {
          id: "decision",
          text: d?.decision === "shortlist" ? (j.decisionOk ? NOTE.cvShortOk(cv.name) : NOTE.cvShortBad(cv.name)) : j.decisionOk ? NOTE.cvRejectOk(cv.name) : NOTE.cvRejectBad(cv.name),
          comp: { screening: j.decisionOk ? 2 : 0 },
          kpi: { leadTime: wrong ? 1 : 0 },
        },
      ]
      if (!j.qualified) {
        const lawish = cv.misses.includes("start")
        if (lawish) max.law = 1
        else max.rigor = 1
        items.push({ id: "reason", text: NOTE.cvReason(cv.name), comp: { [lawish ? "law" : "rigor"]: j.reasonOk ? 1 : 0 } })
      }
      if (cv.archetype === "plain") {
        max.tech = 2
        items.push({ id: "tech", text: NOTE.plain, comp: { tech: d?.decision === "shortlist" ? 2 : 0 } })
      }
      if (cv.archetype === "buzzword") {
        max.tech = 2
        items.push({ id: "tech", text: NOTE.buzzword, comp: { tech: d?.decision === "reject" ? 2 : 0 } })
      }
      if (d?.decision === "reject" && j.reason && !j.reason.valid) {
        items.push({ id: "badReason", text: NOTE.cvBadReason(cv.name), comp: { branding: -1 } })
      }
      score(acc, "screening", `cv-${cv.id}`, cvGroupLabel(cv.name), items, max)
    }
  }

  // Phone screen
  if (s.phone) {
    pickOptions(acc, PHONE_TYPES, s.phone.asked, PHONE_PICK, "phone", "phoneQ")
    const cv = cvs.find((c) => c.id === s.phone!.candidateId)
    const opts = cv && !isQualified(cv) ? PHONE_DECISIONS_FAIL : phoneDecisions(scriptFor(s.testerCode))
    pickOptions(acc, opts, [s.phone.decision], 1, "phone", "phoneDecision")
  }

  // Crisis
  if (s.crisis) {
    pickOptions(acc, CANCEL_ACTIONS, s.crisis.actions, CANCEL_PICK, "crisis", "crisisActions")
    pickOptions(acc, HM_REPLIES, [s.crisis.hmReply], 1, "crisis", "crisisReply")
    // soft consequence when the optional crisis timer ran out
    if (s.crisis.timedOut) kpiOnly(acc, "crisis", "timeout", NOTE.timeout, { cx: -0.2 })
  }

  // Backup candidate needed for the HM interview (phone screen did not lead to a qualified invite)
  if (s.phone && s.offer && offerCandidates(cvs, s).backup) kpiOnly(acc, "offer", "backup", NOTE.backup, { leadTime: 2 })

  // Offer
  let accepted: boolean | undefined
  if (s.offer) {
    const o = s.offer
    const r = offerScore(o.salary, o.levers, o.overBand)
    accepted = r.accepted
    const goodLevers = o.levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length
    const pressure = o.levers.includes("pressure")
    // the same points and KPI effects as one sum, split into the 4 decisions they come from
    score(acc, "offer", "salary", GROUP_LABEL.salary, [{ id: "band", text: o.overBand ? NOTE.overBand : NOTE.inBand, comp: { rigor: o.overBand ? -1 : 2 }, kpi: { leadTime: o.overBand ? 3 : 0 } }], { rigor: 2 })
    score(acc, "offer", "accept", GROUP_LABEL.accept, [{ id: "accept", text: accepted ? NOTE.accepted : NOTE.declined, comp: { workforce: accepted ? 3 : 0 }, kpi: { leadTime: accepted ? 0 : 7 } }], { workforce: 3 })
    score(
      acc,
      "offer",
      "levers",
      GROUP_LABEL.levers,
      [
        { id: "good", text: NOTE.goodLevers, comp: { comms: goodLevers } },
        { id: "pressure", text: pressure ? NOTE.pressure : NOTE.noPressure, comp: { branding: pressure ? -2 : 1 }, kpi: { cx: pressure ? -0.3 : 0, risk: pressure ? 1 : 0 } },
      ],
      { comms: 2, branding: 1 },
    )
    score(acc, "offer", "probation", GROUP_LABEL.probation, [{ id: "days", text: o.probation <= 60 ? NOTE.probationOk : NOTE.probationBad, comp: { law: o.probation <= 60 ? 2 : -2 }, kpi: { cx: o.probation > 60 ? -0.3 : 0 } }], { law: 2 })
    pickOptions(acc, REJECTION_TEMPLATES, [o.rejection], 1, "offer", "rejection")
    pickOptions(acc, DATA_OPTIONS, [o.data], 1, "offer", "data")
  }

  // Report
  if (s.report) pickOptions(acc, REPORT_METRICS, s.report.metrics, REPORT_PICK, "report", "report")

  const comps = COMPETENCIES.map((c) => {
    const earned = acc.earned[c.key]
    const max = acc.max[c.key]
    const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((earned / max) * 100))) : 0
    return { key: c.key, name: c.name, vi: c.vi, earned, max, pct }
  })
  const scored = comps.filter((c) => c.max > 0)
  const sorted = [...scored].sort((a, b) => b.pct - a.pct || b.max - a.max)
  const strongest = sorted[0]?.key
  const weakest = [...scored].sort((a, b) => a.pct - b.pct || b.max - a.max)[0]?.key

  const filled = PLAN.filledBefore + (accepted ? 1 : 0)
  const cx = Math.max(1, Math.min(5, Math.round((PLAN.startCx + acc.kpi.cx) * 10) / 10))
  const leadTime = PLAN.baseLeadTime + acc.kpi.leadTime

  const st = tr().screening.engine.funnel
  const funnel: Outcome["funnel"] = [
    { id: "pipeline", stage: st.pipeline, value: pipeline },
    { id: "read", stage: st.read, value: s.screening ? Math.min(cvs.length, pipeline) : 0 },
    { id: "shortlist", stage: st.shortlist, value: shortlisted },
    { id: "phone", stage: st.phone, value: s.phone ? 1 : 0 },
    { id: "hm", stage: st.hm, value: s.offer ? 1 : 0 },
    { id: "offer", stage: st.offer, value: s.offer ? 1 : 0 },
    { id: "accepted", stage: st.accepted, value: accepted ? 1 : 0 },
  ]

  return {
    comps,
    strongest,
    weakest,
    kpi: {
      pipeline,
      qualified: qualifiedPool,
      shortlisted,
      cx,
      leadTime,
      risk: Math.max(0, acc.kpi.risk),
      filled,
      planned: PLAN.planned,
      fulfillment: Math.round((filled / PLAN.planned) * 100),
      accepted,
    },
    funnel,
    screeningCorrect,
    missedIntake,
    ledger: acc.log,
    groups: acc.groups,
  }
}

export function riskLabel(r: number) {
  const t = tr().screening.engine.risk
  return r >= 3 ? t.high : r >= 1 ? t.mid : t.low
}
