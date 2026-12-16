import type { StageKey } from "@/content/steps"
import type { TestAnswers } from "@/content/tests"
import { newSessionId } from "@/lib/results"

export type ScreenDecision = { decision: "shortlist" | "reject"; reason?: string }

export interface Session {
  id: string
  /** random id per playthrough (crypto.randomUUID), the "sessionId" sent to the Google Sheet */
  uuid?: string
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
  /** `columns` = kanban column per CV (display only; scoring uses `decisions`) */
  screening?: { decisions: Record<string, ScreenDecision>; columns?: Record<string, string> }
  phone?: { candidateId: string; asked: string[]; decision: string }
  crisis?: { actions: string[]; hmReply: string; timedOut?: boolean }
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
  /** old Google Form flag (the form is switched off since v1.6d) */
  formSent?: boolean
  /** glossary terms introduced (callout shown) and opened in the glossary */
  terms?: { introduced: string[]; opened: string[] }
  /** v1.8.2 meter intro cards already shown (this device only, never in the results payload) */
  meters?: string[]
  /** scripted interruptions already shown as toasts */
  interrupts?: string[]
  /** v1.9 cutscenes already shown in this playthrough (this device only, never in the results payload) */
  introSeen?: boolean
  outroSeen?: boolean
}

export function newSession(testerCode: string): Session {
  const now = Date.now()
  return {
    id: `${testerCode}-${now.toString(36)}`,
    uuid: newSessionId(),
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
