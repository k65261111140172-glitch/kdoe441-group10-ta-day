// Shared types for all content files. Team members normally only edit the
// other files in src/content/ — the types here keep typos from breaking the game.

export type CompKey =
  | "sourcing"
  | "screening"
  | "coordination"
  | "workforce"
  | "analytics"
  | "tech"
  | "hmPartner"
  | "branding"
  | "law"
  | "comms"
  | "rigor"

/** Points an option gives to each competency (can be negative). */
export type CompPoints = Partial<Record<CompKey, number>>

/** Effects an option has on the live KPIs. */
export interface KpiEffect {
  /** + adds days to projected time-to-fill, − saves days */
  leadTime?: number
  /** change in candidate-experience score (1–5 scale) */
  cx?: number
  /** change in probation drop-out risk (0 = low) */
  risk?: number
}

export interface Option {
  id: string
  label: string
  /** short explanation shown after submitting */
  why: string
  /** v1.8.2 the reason next to the score change, at most 9 words (falls back to `why`) */
  note?: string
  /** "good" | "ok" | "bad" — drives the ✓ / ~ / ✗ icon in feedback */
  quality: "good" | "ok" | "bad"
  comp?: CompPoints
  kpi?: KpiEffect
}

/** One feedback criterion shown under "Tiêu chí phản hồi (Feedback criteria)". */
export interface Criterion {
  label: string
  met: boolean
  note?: string
  /** v1.8.3: one line shown right under the label when the criterion is not met (why, and what good looks like) */
  fix?: string
}

/** Text blocks that label the 6 course components on every step. */
export interface StepBrief {
  context: string
  task: string
  input: string[]
  output: string
}
