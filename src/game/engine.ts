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
import { BOOLEAN_OPTIONS, BUDGET_POINTS, CHANNELS, SEARCH_BASE } from "@/content/sourcing"
import type { CompKey, CompPoints, KpiEffect } from "@/content/types"
import { generateCVs, type CV } from "./cvgen"
import type { Session } from "./session"

type Acc = { earned: Record<CompKey, number>; max: Record<CompKey, number>; kpi: Required<KpiEffect> }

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

function pickOptions<T extends { id: string; comp?: CompPoints; kpi?: KpiEffect }>(
  acc: Acc,
  options: T[],
  picked: string[],
  k: number,
) {
  const earned: CompPoints = {}
  const kpi: KpiEffect = {}
  for (const id of picked) {
    const o = options.find((x) => x.id === id)
    if (!o) continue
    for (const [key, v] of Object.entries(o.comp ?? {})) earned[key as CompKey] = (earned[key as CompKey] ?? 0) + (v ?? 0)
    kpi.leadTime = (kpi.leadTime ?? 0) + (o.kpi?.leadTime ?? 0)
    kpi.cx = (kpi.cx ?? 0) + (o.kpi?.cx ?? 0)
    kpi.risk = (kpi.risk ?? 0) + (o.kpi?.risk ?? 0)
  }
  add(acc, earned, topK(options, k), kpi)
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
  const hasRole = /xuất nhập khẩu|import|export|logistics|xnk/.test(lower)
  const hasEnglish = /ielts|tiếng anh|english/.test(lower)
  const narrow = ands >= 5 || /\b[3-9]\+? ?(years|năm)\b/.test(lower)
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
  funnel: { stage: string; value: number }[]
  screeningCorrect: number
  missedIntake: ("start" | "jdChange")[]
}

export function computeOutcome(s: Session, cvsIn?: CV[]): Outcome {
  const cvs = cvsIn ?? generateCVs(s.testerCode)
  const acc: Acc = { earned: zero(), max: zero(), kpi: { leadTime: 0, cx: 0, risk: 0 } }
  const missedIntake: ("start" | "jdChange")[] = []

  // Intake
  if (s.intake) {
    pickOptions(acc, INTAKE_QUESTIONS, s.intake.asked, INTAKE_PICK)
    for (const key of ["start", "jdChange"] as const) {
      if (!s.intake.asked.includes(key)) {
        missedIntake.push(key)
        acc.kpi.leadTime += 2
      }
    }
  }

  // Sourcing
  let pipeline = 0
  let qualifiedPool = 0
  if (s.sourcing) {
    const r = sourcingResult(s.sourcing.alloc)
    pipeline = r.candidates
    qualifiedPool = r.qualified
    const c = r.criteria
    add(
      acc,
      { sourcing: (c.mix ? 2 : 0) + (c.ratio ? 1 : 0) + (c.volume ? 1 : 0), rigor: c.ratio ? 1 : 0, workforce: c.entry ? 1 : 0 },
      { sourcing: 4, rigor: 1, workforce: 1 },
      { leadTime: (c.ratio ? 0 : 2) + (c.volume ? 0 : 2) },
    )
    if (s.sourcing.booleanId === "custom") {
      const e = evaluateBoolean(s.sourcing.booleanText)
      add(acc, { tech: e.tech, sourcing: e.sourcing }, { tech: 3, sourcing: 2 })
    } else {
      pickOptions(acc, BOOLEAN_OPTIONS, [s.sourcing.booleanId], 1)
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
      const earned: CompPoints = { screening: j.decisionOk ? 2 : 0 }
      const max: CompPoints = { screening: 2 }
      if (!j.qualified) {
        const lawish = cv.misses.includes("start")
        if (lawish) {
          max.law = 1
          earned.law = j.reasonOk ? 1 : 0
        } else {
          max.rigor = 1
          earned.rigor = j.reasonOk ? 1 : 0
        }
        if (d?.decision === "shortlist") acc.kpi.leadTime += 1
      } else if (d?.decision === "reject") {
        acc.kpi.leadTime += 1
      }
      if (cv.archetype === "plain") {
        max.tech = 2
        earned.tech = d?.decision === "shortlist" ? 2 : 0
      }
      if (cv.archetype === "buzzword") {
        max.tech = 2
        earned.tech = d?.decision === "reject" ? 2 : 0
      }
      if (d?.decision === "reject" && j.reason && !j.reason.valid) {
        earned.branding = (earned.branding ?? 0) - 1
      }
      add(acc, earned, max)
    }
  }

  // Phone screen
  if (s.phone) {
    pickOptions(acc, PHONE_TYPES, s.phone.asked, PHONE_PICK)
    const cv = cvs.find((c) => c.id === s.phone!.candidateId)
    const opts = cv && !isQualified(cv) ? PHONE_DECISIONS_FAIL : phoneDecisions(scriptFor(s.testerCode))
    pickOptions(acc, opts, [s.phone.decision], 1)
  }

  // Crisis
  if (s.crisis) {
    pickOptions(acc, CANCEL_ACTIONS, s.crisis.actions, CANCEL_PICK)
    pickOptions(acc, HM_REPLIES, [s.crisis.hmReply], 1)
    // soft consequence when the optional crisis timer ran out
    if (s.crisis.timedOut) acc.kpi.cx -= 0.2
  }

  // Backup candidate needed for the HM interview (phone screen did not lead to a qualified invite)
  if (s.phone && s.offer && offerCandidates(cvs, s).backup) acc.kpi.leadTime += 2

  // Offer
  let accepted: boolean | undefined
  if (s.offer) {
    const o = s.offer
    const r = offerScore(o.salary, o.levers, o.overBand)
    accepted = r.accepted
    const goodLevers = o.levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length
    const pressure = o.levers.includes("pressure")
    add(
      acc,
      {
        workforce: accepted ? 3 : 0,
        rigor: o.overBand ? -1 : 2,
        comms: goodLevers,
        branding: pressure ? -2 : 1,
        law: o.probation <= 60 ? 2 : -2,
      },
      { workforce: 3, rigor: 2, comms: 2, branding: 1, law: 2 },
      {
        leadTime: (o.overBand ? 3 : 0) + (accepted ? 0 : 7),
        cx: (pressure ? -0.3 : 0) + (o.probation > 60 ? -0.3 : 0),
        risk: pressure ? 1 : 0,
      },
    )
    pickOptions(acc, REJECTION_TEMPLATES, [o.rejection], 1)
    pickOptions(acc, DATA_OPTIONS, [o.data], 1)
  }

  // Report
  if (s.report) pickOptions(acc, REPORT_METRICS, s.report.metrics, REPORT_PICK)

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

  const funnel = [
    { stage: "Pipeline", value: pipeline },
    { stage: "CV đọc kỹ", value: s.screening ? cvs.length : 0 },
    { stage: "Shortlist", value: shortlisted },
    { stage: "Phone screen", value: s.phone ? 1 : 0 },
    { stage: "Phỏng vấn HM", value: s.offer ? 1 : 0 },
    { stage: "Offer", value: s.offer ? 1 : 0 },
    { stage: "Nhận offer", value: accepted ? 1 : 0 },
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
  }
}

export function riskLabel(r: number) {
  return r >= 3 ? "Cao" : r >= 1 ? "Trung bình" : "Thấp"
}
