// v1.8 XP: the existing competency score shown as a bar. No new scoring rules:
// XP = competency points earned so far x 10, out of the points the whole day can give.
import { BAND } from "@/content/company"
import type { StageKey } from "@/content/steps"
import { computeOutcome } from "@/game/engine"
import type { CV } from "@/game/cvgen"
import type { Session } from "@/game/session"

export const XP_PER_POINT = 10

/** Grade stamp on the end-of-day report, from the overall score (earned / max over the whole day). */
export const GRADE_CUTOFFS = [
  { grade: "S", min: 0.85 },
  { grade: "A", min: 0.7 },
  { grade: "B", min: 0.5 },
  { grade: "C", min: 0 },
] as const
export type Grade = (typeof GRADE_CUTOFFS)[number]["grade"]

const STEP_FIELDS = ["intake", "sourcing", "screening", "phone", "crisis", "offer", "report"] as const
type StepField = (typeof STEP_FIELDS)[number]
const FIELD_OF: Partial<Record<StageKey, StepField>> = {
  intake: "intake",
  sourcing: "sourcing",
  screening: "screening",
  phone: "phone",
  crisis: "crisis",
  offer: "offer",
  dashboard: "report",
}

/** Placeholder answers, only used to count how many points each step can give (the maximum does not depend on the choices). */
const BLANK: Pick<Session, StepField> = {
  intake: { asked: [] },
  sourcing: { alloc: {}, booleanId: "narrow", booleanText: "" },
  screening: { decisions: {} },
  phone: { candidateId: "", asked: [], decision: "" },
  crisis: { actions: [], hmReply: "" },
  offer: { salary: BAND.min, overBand: false, levers: [], probation: 60, rejection: "", data: "" },
  report: { metrics: [] },
}

const sum = (s: Session, cvs?: CV[]) => {
  const o = computeOutcome(s, cvs)
  return { earned: o.comps.reduce((a, c) => a + c.earned, 0), max: o.comps.reduce((a, c) => a + c.max, 0) }
}

const only = (s: Session, fields: readonly StepField[], fill = false): Session => {
  const out: Session = { ...s }
  for (const f of STEP_FIELDS) {
    if (!fields.includes(f)) delete out[f]
    else if (fill && !out[f]) (out as unknown as Record<string, unknown>)[f] = BLANK[f]
  }
  return out
}

export interface XpInfo {
  /** points earned so far x 10 (never below 0) */
  xp: number
  /** what the whole day can give x 10 */
  xpMax: number
  /** what the given step can give x 10, for the "+N XP" chip */
  stepMax: number
  /** what the given step has given so far x 10 */
  stepEarned: number
}

export function xpInfo(s: Session, stage: StageKey, cvs?: CV[]): XpInfo {
  try {
    const now = sum(s, cvs)
    const all = sum(only(s, STEP_FIELDS, true), cvs)
    const f = FIELD_OF[stage]
    let stepMax = 0
    let stepEarned = 0
    if (f) {
      stepMax = sum(only(s, [f], true), cvs).max
      stepEarned = s[f] ? sum(only(s, [f]), cvs).earned : 0
    }
    return {
      xp: Math.max(0, now.earned) * XP_PER_POINT,
      xpMax: Math.max(1, all.max) * XP_PER_POINT,
      stepMax: stepMax * XP_PER_POINT,
      stepEarned: Math.max(0, stepEarned) * XP_PER_POINT,
    }
  } catch {
    return { xp: 0, xpMax: 1, stepMax: 0, stepEarned: 0 }
  }
}

export function gradeOf(earnedShare: number): Grade {
  return (GRADE_CUTOFFS.find((g) => earnedShare >= g.min) ?? GRADE_CUTOFFS[GRADE_CUTOFFS.length - 1]).grade
}
