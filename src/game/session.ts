import type { StageKey } from "@/content/steps"
import type { TestAnswers } from "@/content/tests"

export type ScreenDecision = { decision: "shortlist" | "reject"; reason?: string }

export interface Session {
  id: string
  testerCode: string
  consent: boolean
  createdAt: string
  updatedAt: string
  startedAt: number
  finishedAt?: number
  stage: StageKey
  stageEnteredAt: number
  /** milliseconds spent per stage */
  stepTimes: Partial<Record<StageKey, number>>
  pre?: TestAnswers
  post?: TestAnswers
  intake?: { asked: string[] }
  sourcing?: { alloc: Record<string, number>; booleanId: string; booleanText: string }
  screening?: { decisions: Record<string, ScreenDecision> }
  phone?: { candidateId: string; asked: string[]; decision: string }
  crisis?: { actions: string[]; hmReply: string }
  offer?: {
    salary: number
    overBand: boolean
    levers: string[]
    probation: number
    rejection: string
    data: string
  }
  report?: { metrics: string[] }
  reflection?: { answers: string[]; checklist: boolean[] }
  feedback?: { usefulness: number; intention: number; comment: string }
  formSent?: boolean
}

export function newSession(testerCode: string): Session {
  const now = Date.now()
  return {
    id: `${testerCode}-${now.toString(36)}`,
    testerCode,
    consent: true,
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    startedAt: now,
    stage: "pretest",
    stageEnteredAt: now,
    stepTimes: {},
  }
}
