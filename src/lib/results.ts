import { APP_VERSION, RESULTS_ENDPOINT } from "@/config.js"
import { TEST_QUESTIONS, type TestAnswers } from "@/content/tests"
import type { Session } from "@/game/session"

/**
 * Before/after results for the team's Google Sheet.
 * Every finished game is saved here first ("results queue" in localStorage), then sent in the
 * background. A send that throws (offline) stays queued and is retried on the next app load and
 * when the browser comes back online. Nothing personal is sent: no names, emails or phone numbers.
 */

export interface ResultPayload {
  sessionId: string
  testerCode: string
  appVersion: string
  startedAt: string
  finishedAt: string
  durationMin: number
  pre: number[]
  post: number[]
  preAnswers: string[]
  postAnswers: string[]
  usefulness: number
  intention: number
  comment: string
  device: "desktop" | "mobile"
}

export interface QueueItem {
  payload: ResultPayload
  sent: boolean
  sentAt?: string
  tries: number
}

const KEY = "taday.v1.resultsQueue"
const EVENT = "taday-results"

/** 1 when the question is right. Single choice: the one true option. Q4 (multi): exactly the true statements. */
export function correctVector(ans?: TestAnswers): number[] {
  return TEST_QUESTIONS.map((q) => {
    const picked = ans?.[q.id] ?? []
    const truth = q.options.filter((o) => o.correct).map((o) => o.id)
    return picked.length === truth.length && truth.every((id) => picked.includes(id)) ? 1 : 0
  })
}

/** Chosen option ids per question, e.g. ["b", "b", "c", "a,c", "b"]. */
const answerIds = (ans?: TestAnswers) => TEST_QUESTIONS.map((q) => [...(ans?.[q.id] ?? [])].sort().join(","))

export function deviceKind(): "desktop" | "mobile" {
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches
  return window.innerWidth < 768 || (coarse && window.innerWidth < 1024) ? "mobile" : "desktop"
}

/** A random id per playthrough. */
export function newSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function buildPayload(s: Session, device = deviceKind()): ResultPayload {
  const finished = s.finishedAt ?? Date.now()
  return {
    sessionId: s.uuid ?? s.id,
    testerCode: s.testerCode,
    appVersion: APP_VERSION,
    startedAt: new Date(s.startedAt).toISOString(),
    finishedAt: new Date(finished).toISOString(),
    durationMin: Math.round((finished - s.startedAt) / 6000) / 10,
    pre: correctVector(s.pre),
    post: correctVector(s.post),
    preAnswers: answerIds(s.pre),
    postAnswers: answerIds(s.post),
    usefulness: s.feedback?.usefulness ?? 0,
    intention: s.feedback?.intention ?? 0,
    comment: (s.feedback?.comment ?? "").slice(0, 300),
    device,
  }
}

export function resultsQueue(): QueueItem[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as QueueItem[]) : []
  } catch {
    return []
  }
}

function saveQueue(q: QueueItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(q))
  } catch {
    /* storage blocked: the send below still runs once */
  }
  window.dispatchEvent(new Event(EVENT))
}

function patch(sessionId: string, change: Partial<QueueItem>) {
  saveQueue(resultsQueue().map((it) => (it.payload.sessionId === sessionId ? { ...it, ...change } : it)))
}

/** Saves the payload (replacing an unsent one with the same sessionId), then sends in the background. */
export function queueResult(p: ResultPayload) {
  const q = resultsQueue()
  const i = q.findIndex((it) => it.payload.sessionId === p.sessionId)
  if (i >= 0 && q[i].sent) return
  if (i >= 0) q[i] = { ...q[i], payload: p }
  else q.push({ payload: p, sent: false, tries: 0 })
  saveQueue(q)
  void flushResults()
}

/** Adds finished games that are not in the queue yet (e.g. played before v1.6d). */
export function queueMissing(sessions: Session[]) {
  const have = new Set(resultsQueue().map((it) => it.payload.sessionId))
  const add = sessions.filter((s) => s.finishedAt && s.post && !have.has(s.uuid ?? s.id))
  if (!add.length) return
  saveQueue([...resultsQueue(), ...add.map((s) => ({ payload: buildPayload(s, "desktop"), sent: false, tries: 0 }))])
}

const inFlight = new Set<string>()

/** Sends every unsent item (or every item with `all`, for "Gửi lại tất cả"). Never throws. */
export async function flushResults(opts: { all?: boolean } = {}): Promise<void> {
  if (!RESULTS_ENDPOINT) return
  const todo = resultsQueue().filter((it) => (opts.all || !it.sent) && !inFlight.has(it.payload.sessionId))
  await Promise.all(
    todo.map(async (it) => {
      const id = it.payload.sessionId
      inFlight.add(id)
      patch(id, { tries: it.tries + 1 })
      try {
        // no-cors: the response cannot be read, so a resolved fetch counts as sent.
        await fetch(RESULTS_ENDPOINT, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(it.payload),
        })
        patch(id, { sent: true, sentAt: new Date().toISOString() })
      } catch {
        /* offline or blocked: stays queued for the next load or the "online" event */
      } finally {
        inFlight.delete(id)
      }
    }),
  )
}

/** Retry on app load and whenever the browser comes back online. Returns a cleanup function. */
export function startResultsSync(): () => void {
  void flushResults()
  const onOnline = () => void flushResults()
  window.addEventListener("online", onOnline)
  return () => window.removeEventListener("online", onOnline)
}

/** Re-render when the queue changes (admin page). */
export function onResultsChange(fn: () => void): () => void {
  window.addEventListener(EVENT, fn)
  window.addEventListener("storage", fn)
  return () => {
    window.removeEventListener(EVENT, fn)
    window.removeEventListener("storage", fn)
  }
}

export function sendStatus(s: Session, q = resultsQueue()): "sent" | "queued" | "unfinished" {
  if (!s.finishedAt || !s.post) return "unfinished"
  return q.find((it) => it.payload.sessionId === (s.uuid ?? s.id))?.sent ? "sent" : "queued"
}
