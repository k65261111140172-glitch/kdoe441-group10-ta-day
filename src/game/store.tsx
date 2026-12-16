import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { migrateStage, nextStage, STEPS, type StageKey } from "@/content/steps"
import type { TestAnswers } from "@/content/tests"
import { useLang } from "@/i18n"
import { buildPayload, queueResult, startResultsSync } from "@/lib/results"
import { clearCurrent, currentSession, saveSession } from "@/lib/storage"
import { generateCVs, localizeCVs, type CV } from "./cvgen"
import { computeOutcome, type Outcome } from "./engine"
import { newSession, type Session } from "./session"

interface GameCtx {
  session?: Session
  cvs: CV[]
  outcome?: Outcome
  start: (testerCode: string) => void
  update: (patch: Partial<Session>) => void
  next: () => void
  /** saves the final-test answers and ratings, marks the run finished and queues the result for the sheet */
  finish: (post: TestAnswers, feedback: NonNullable<Session["feedback"]>) => void
  restart: () => void
  /** extra in-game minutes used inside the current step (e.g. each intake question) */
  clockExtra: number
  setClockExtra: (m: number) => void
  /** a game saved on this device that this tab has not resumed yet (Welcome offers "Chơi tiếp") */
  saved?: Session
  resume: () => void
  /** set when this subtree shows a completed step read-only (review mode) */
  review?: StageKey
}

const Ctx = createContext<GameCtx | null>(null)

// sessionStorage survives a reload but not a new tab or reopening the link, so a reload resumes
// the game straight away while a new visit (e.g. the next tester on a shared laptop) sees Welcome first.
const TAB_KEY = "taday.v1.tab"
function tabSession(): string | null {
  try {
    return sessionStorage.getItem(TAB_KEY)
  } catch {
    return null
  }
}
function markTab(id?: string) {
  try {
    if (id) sessionStorage.setItem(TAB_KEY, id)
    else sessionStorage.removeItem(TAB_KEY)
  } catch {
    /* private mode: every load counts as a new visit */
  }
}

/** The saved current game, with stages from older versions mapped onto today's steps. */
function loadCurrent(): Session | undefined {
  const s = currentSession()
  if (!s) return undefined
  const stage = migrateStage(s.stage, !!s.finishedAt)
  return stage === s.stage ? s : { ...s, stage }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [stored, setSession] = useState<Session | undefined>(loadCurrent)
  // Resume straight away on a reload of this tab, and always on the thank-you route of a finished
  // game, so reloading the last screen never sends the player back to the start.
  const [resumed, setResumed] = useState(() => !!stored && (tabSession() === stored.id || (stored.stage === "thanks" && /^#\/?thank-you$/i.test(window.location.hash))))
  const session = resumed ? stored : undefined
  // A finished game is never offered to the next tester; the admin page still has it.
  const saved = resumed || stored?.stage === "thanks" ? undefined : stored
  const [clockExtra, setClockExtra] = useState(0)

  // v1.10: the CVs are generated once per tester code (never again on a language switch); only the
  // displayed copy and the outcome's text (ledger, labels, funnel) follow the language. Scores and KPIs
  // read ids and numbers only, so they are the same in both languages.
  const lang = useLang()
  const generated = useMemo(() => (stored ? generateCVs(stored.testerCode) : []), [stored?.testerCode])
  const cvs = useMemo(() => localizeCVs(generated, lang), [generated, lang])
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `lang`: the outcome holds text read from content at compute time
  const outcome = useMemo(() => (session ? computeOutcome(session, cvs) : undefined), [session, cvs, lang])

  const persist = useCallback((s: Session) => {
    saveSession(s)
    setSession(s)
  }, [])

  const resume = useCallback(() => {
    if (!stored) return
    markTab(stored.id)
    setResumed(true)
    setClockExtra(0)
  }, [stored])

  // Send queued results (e.g. Showcase wifi was down) now and whenever the browser comes back online.
  useEffect(() => startResultsSync(), [])

  const start = useCallback(
    (code: string) => {
      const s = newSession(code)
      persist(s)
      markTab(s.id)
      setResumed(true)
      setClockExtra(0)
    },
    [persist],
  )

  const update = useCallback((patch: Partial<Session>) => {
    setSession((prev) => {
      if (!prev) return prev
      const s = { ...prev, ...patch }
      saveSession(s)
      return s
    })
  }, [])

  // Only ever moves forward. At the last step (or an unknown one) it does nothing,
  // so the game can never wrap around to the start by itself.
  const next = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev
      const stage = nextStage(prev.stage)
      if (!stage) return prev
      const now = Date.now()
      const spent = (prev.stepTimes[prev.stage] ?? 0) + (now - prev.stageEnteredAt)
      const s: Session = {
        ...prev,
        stage,
        stageEnteredAt: now,
        stepTimes: { ...prev.stepTimes, [prev.stage]: spent },
        finishedAt: prev.finishedAt ?? (stage === "thanks" ? now : undefined),
      }
      saveSession(s)
      return s
    })
    setClockExtra(0)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  // Saves first, then the result goes to the queue and is sent in the background; nothing waits for the network.
  const finish = useCallback((post: TestAnswers, feedback: NonNullable<Session["feedback"]>) => {
    setSession((prev) => {
      if (!prev) return prev
      const s: Session = { ...prev, post, feedback, finishedAt: prev.finishedAt ?? Date.now() }
      saveSession(s)
      queueResult(buildPayload(s))
      return s
    })
  }, [])

  // Back to Welcome: forgets only which game is in progress. Every saved run stays for the admin export,
  // and a new run starts only when the next tester presses "Bắt đầu".
  const restart = useCallback(() => {
    clearCurrent()
    markTab()
    setSession(undefined)
    setResumed(false)
    setClockExtra(0)
    if (window.location.hash) window.location.hash = "#/"
    window.scrollTo({ top: 0 })
  }, [])

  const value: GameCtx = { session, cvs, outcome, start, update, next, finish, restart, clockExtra, setClockExtra, saved, resume }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Read-only scope for review mode: same data, but nothing can be changed or advanced. */
export function ReviewScope({ stage, children }: { stage: StageKey; children: ReactNode }) {
  const ctx = useGame()
  const noop = useCallback(() => {}, [])
  const value = useMemo<GameCtx>(() => ({ ...ctx, update: noop, next: noop, finish: noop, setClockExtra: noop, clockExtra: 0, review: stage }), [ctx, noop, stage])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useGame() {
  const c = useContext(Ctx)
  if (!c) throw new Error("useGame outside GameProvider")
  return c
}

export function clockLabel(stage: StageKey, extra = 0) {
  const m = STEPS[stage].clock + extra
  const h = Math.floor(m / 60)
  const mm = m % 60
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`
}
