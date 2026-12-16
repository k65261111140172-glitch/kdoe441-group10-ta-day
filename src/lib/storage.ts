import { COMPETENCIES } from "@/content/competencies"
import { scoreTest, TEST_QUESTIONS, type TestAnswers } from "@/content/tests"
import { computeOutcome } from "@/game/engine"
import type { Session } from "@/game/session"
import { FORM_ENABLED } from "@/config.js"
import { correctVector, resultsQueue, sendStatus } from "@/lib/results"
import { CSV_SHEET_STATUS } from "@/i18n/ui/shell"

const KEY_SESSIONS = "taday.v1.sessions"
const KEY_CURRENT = "taday.v1.current"
const KEY_SOUND = "taday.v1.sound"

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked — the game still works for this visit */
  }
}

export function allSessions(): Session[] {
  const map = read<Record<string, Session>>(KEY_SESSIONS, {})
  return Object.values(map).sort((a, b) => a.startedAt - b.startedAt)
}

export function saveSession(s: Session) {
  const map = read<Record<string, Session>>(KEY_SESSIONS, {})
  map[s.id] = { ...s, updatedAt: new Date().toISOString() }
  write(KEY_SESSIONS, map)
  write(KEY_CURRENT, s.id)
}

export function currentSession(): Session | undefined {
  const id = read<string | null>(KEY_CURRENT, null)
  if (!id) return undefined
  const map = read<Record<string, Session>>(KEY_SESSIONS, {})
  return map[id]
}

export function clearCurrent() {
  try {
    localStorage.removeItem(KEY_CURRENT)
  } catch {
    /* ignore */
  }
}

export function deleteAllSessions() {
  write(KEY_SESSIONS, {})
  clearCurrent()
}

export function soundPref(): boolean {
  return read<boolean>(KEY_SOUND, false)
}
export function setSoundPref(on: boolean) {
  write(KEY_SOUND, on)
}

export function nextTesterCode(): string {
  const nums = allSessions()
    .map((s) => /^T(\d+)$/.exec(s.testerCode)?.[1])
    .filter(Boolean)
    .map(Number)
  const n = (nums.length ? Math.max(...nums) : 0) + 1
  return `T${String(n).padStart(2, "0")}`
}

// ---------- CSV ----------

function fmtAnswers(a?: TestAnswers) {
  if (!a) return ""
  return TEST_QUESTIONS.map((q) => `${q.id}:${(a[q.id] ?? []).join("+")}`).join("|")
}

export const CSV_COLUMNS = [
  "tester_code",
  "session_id",
  "started_at",
  "finished_at",
  "completed",
  "time_spent_min",
  "pre_answers",
  "pre_score",
  "post_answers",
  "post_score",
  "score_change",
  "usefulness",
  "intention",
  "comment",
  "intake_questions",
  "sourcing_alloc",
  "boolean_choice",
  "boolean_text",
  "screening_decisions",
  "screening_correct_of_6",
  "phone_candidate",
  "phone_questions",
  "phone_decision",
  "crisis_actions",
  "hm_reply",
  "offer_salary",
  "offer_over_band",
  "offer_levers",
  "probation_days",
  "offer_accepted",
  "rejection_template",
  "data_handling",
  "report_metrics",
  "reflection_1",
  "reflection_2",
  "reflection_3",
  "reach_out_checklist",
  "kpi_fulfillment_pct",
  "kpi_lead_time_days",
  "kpi_candidate_experience",
  "kpi_probation_risk",
  ...COMPETENCIES.map((c) => `comp_${c.key}_pct`),
  "strongest",
  "weakest",
  "step_times_sec",
  // the same fields as the row sent to the Google Sheet
  "session_uuid",
  "app_version",
  "duration_min",
  "pre_correct",
  "post_correct",
  "device",
  "sheet_status",
] as const

export type CsvRow = Record<(typeof CSV_COLUMNS)[number], string>

export function sessionRow(s: Session, queue = resultsQueue()): CsvRow {
  const queued = queue.find((it) => it.payload.sessionId === (s.uuid ?? s.id))
  const status = sendStatus(s, queue)
  const o = computeOutcome(s)
  const pre = scoreTest(s.pre)
  const post = scoreTest(s.post)
  const end = s.finishedAt ?? Date.now()
  const comps = Object.fromEntries(o.comps.map((c) => [`comp_${c.key}_pct`, c.max ? String(c.pct) : ""]))
  const times = Object.fromEntries(Object.entries(s.stepTimes).map(([k, v]) => [k, Math.round((v ?? 0) / 1000)]))
  return {
    tester_code: s.testerCode,
    session_id: s.id,
    started_at: new Date(s.startedAt).toISOString(),
    finished_at: s.finishedAt ? new Date(s.finishedAt).toISOString() : "",
    completed: s.finishedAt ? "yes" : "no",
    time_spent_min: ((end - s.startedAt) / 60000).toFixed(1),
    pre_answers: fmtAnswers(s.pre),
    pre_score: s.pre ? String(pre) : "",
    post_answers: fmtAnswers(s.post),
    post_score: s.post ? String(post) : "",
    score_change: s.pre && s.post ? (Math.round((post - pre) * 10) / 10).toString() : "",
    usefulness: s.feedback ? String(s.feedback.usefulness) : "",
    intention: s.feedback ? String(s.feedback.intention) : "",
    comment: s.feedback?.comment ?? "",
    intake_questions: s.intake?.asked.join("|") ?? "",
    sourcing_alloc: s.sourcing
      ? Object.entries(s.sourcing.alloc)
          .map(([k, v]) => `${k}:${v}`)
          .join("|")
      : "",
    boolean_choice: s.sourcing?.booleanId ?? "",
    boolean_text: s.sourcing?.booleanId === "custom" ? s.sourcing.booleanText : "",
    screening_decisions: s.screening
      ? Object.entries(s.screening.decisions)
          .map(([id, d]) => `${id}:${d.decision}${d.reason ? ":" + d.reason : ""}`)
          .join("|")
      : "",
    screening_correct_of_6: s.screening ? String(o.screeningCorrect) : "",
    phone_candidate: s.phone?.candidateId ?? "",
    phone_questions: s.phone?.asked.join("|") ?? "",
    phone_decision: s.phone?.decision ?? "",
    crisis_actions: s.crisis?.actions.join("|") ?? "",
    hm_reply: s.crisis?.hmReply ?? "",
    offer_salary: s.offer ? String(s.offer.salary) : "",
    offer_over_band: s.offer ? (s.offer.overBand ? "yes" : "no") : "",
    offer_levers: s.offer?.levers.join("|") ?? "",
    probation_days: s.offer ? String(s.offer.probation) : "",
    offer_accepted: o.kpi.accepted === undefined ? "" : o.kpi.accepted ? "yes" : "no",
    rejection_template: s.offer?.rejection ?? "",
    data_handling: s.offer?.data ?? "",
    report_metrics: s.report?.metrics.join("|") ?? "",
    reflection_1: s.reflection?.answers[0] ?? "",
    reflection_2: s.reflection?.answers[1] ?? "",
    reflection_3: s.reflection?.answers[2] ?? "",
    reach_out_checklist: s.reflection ? `${s.reflection.checklist.filter(Boolean).length}/${s.reflection.checklist.length}` : "",
    kpi_fulfillment_pct: s.offer ? String(o.kpi.fulfillment) : "",
    kpi_lead_time_days: s.offer ? String(o.kpi.leadTime) : "",
    kpi_candidate_experience: s.offer ? String(o.kpi.cx) : "",
    kpi_probation_risk: s.offer ? String(o.kpi.risk) : "",
    ...(comps as Record<string, string>),
    strongest: s.report ? (o.strongest ?? "") : "",
    weakest: s.report ? (o.weakest ?? "") : "",
    step_times_sec: JSON.stringify(times),
    session_uuid: s.uuid ?? s.id,
    app_version: queued?.payload.appVersion ?? "",
    duration_min: s.finishedAt ? String(Math.round((s.finishedAt - s.startedAt) / 6000) / 10) : "",
    pre_correct: s.pre ? correctVector(s.pre).join("") : "",
    post_correct: s.post ? correctVector(s.post).join("") : "",
    device: queued?.payload.device ?? "",
    sheet_status: status === "sent" ? CSV_SHEET_STATUS.sent : status === "queued" ? CSV_SHEET_STATUS.queued : "",
  } as CsvRow
}

function esc(v: string) {
  const s = (v ?? "").normalize("NFC")
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCSV(sessions: Session[]): string {
  const lines = [CSV_COLUMNS.join(",")]
  for (const s of sessions) {
    const r = sessionRow(s)
    lines.push(CSV_COLUMNS.map((c) => esc(r[c])).join(","))
  }
  // BOM so Excel opens Vietnamese characters correctly
  return "﻿" + lines.join("\r\n")
}

export function downloadCSV(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---------- Google Form (optional, configured in public/config.js) ----------

interface FormConfig {
  FORM_URL?: string
  ENTRY?: Record<string, string>
}

export function formConfig(): FormConfig {
  return ((window as unknown as { TA_DAY_CONFIG?: FormConfig }).TA_DAY_CONFIG ?? {}) as FormConfig
}

/** Sends one row to Google Forms. Switched off since v1.6d (FORM_ENABLED in src/config.js); results go to the Google Sheet instead. */
export async function sendToForm(s: Session): Promise<boolean> {
  if (!FORM_ENABLED) return false
  const cfg = formConfig()
  const url = (cfg.FORM_URL ?? "").trim()
  if (!url || !cfg.ENTRY) return false
  const row = sessionRow(s) as Record<string, string>
  const body = new URLSearchParams()
  let any = false
  for (const [col, entryId] of Object.entries(cfg.ENTRY)) {
    if (!entryId) continue
    const value = col === "all_data" ? JSON.stringify(row) : (row[col] ?? "")
    body.append(entryId, value)
    any = true
  }
  if (!any) return false
  try {
    await fetch(url, { method: "POST", mode: "no-cors", body })
    return true
  } catch {
    return false
  }
}
