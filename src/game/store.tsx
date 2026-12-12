import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { STAGE_ORDER, STEPS, type StageKey } from "@/content/steps"
import { clearCurrent, currentSession, saveSession, sendToForm, setSoundPref, soundPref } from "@/lib/storage"
import { setSoundEnabled } from "@/lib/sound"
import { generateCVs, type CV } from "./cvgen"
import { computeOutcome, type Outcome } from "./engine"
import { newSession, type Session } from "./session"

interface GameCtx {
  session?: Session
  cvs: CV[]
  outcome?: Outcome
  start: (testerCode: string) => void
  update: (patch: Partial<Session>) => void
  next: () => void
  restart: () => void
  /** extra in-game minutes used inside the current step (e.g. each intake question) */
  clockExtra: number
  setClockExtra: (m: number) => void
  sound: boolean
  setSound: (on: boolean) => void
  /** set when this subtree shows a completed step read-only (review mode) */
  review?: StageKey
}

const Ctx = createContext<GameCtx | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | undefined>(() => currentSession())
  const [clockExtra, setClockExtra] = useState(0)
  const [sound, setSoundState] = useState(soundPref())

  const cvs = useMemo(() => (session ? generateCVs(session.testerCode) : []), [session?.testerCode])
  const outcome = useMemo(() => (session ? computeOutcome(session, cvs) : undefined), [session, cvs])

  const persist = useCallback((s: Session) => {
    saveSession(s)
    setSession(s)
  }, [])

  // Retry an unsent Google Form row (e.g. Showcase wifi was down).
  useEffect(() => {
    if (session?.finishedAt && !session.formSent) {
      void sendToForm(session).then((ok) => ok && persist({ ...session, formSent: true }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = useCallback(
    (code: string) => {
      const s = newSession(code)
      persist(s)
      setClockExtra(0)
    },
    [persist],
  )

  const update = useCallback(
    (patch: Partial<Session>) => {
      setSession((prev) => {
        if (!prev) return prev
        const s = { ...prev, ...patch }
        saveSession(s)
        return s
      })
    },
    [],
  )

  const next = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev
      const idx = STAGE_ORDER.indexOf(prev.stage)
      const stage = STAGE_ORDER[Math.min(idx + 1, STAGE_ORDER.length - 1)] as StageKey
      const now = Date.now()
      const spent = (prev.stepTimes[prev.stage] ?? 0) + (now - prev.stageEnteredAt)
      const s: Session = {
        ...prev,
        stage,
        stageEnteredAt: now,
        stepTimes: { ...prev.stepTimes, [prev.stage]: spent },
        finishedAt: stage === "done" ? now : prev.finishedAt,
      }
      saveSession(s)
      if (stage === "done") {
        void sendToForm(s).then((ok) => {
          if (ok) {
            const sent = { ...s, formSent: true }
            saveSession(sent)
            setSession((cur) => (cur?.id === s.id ? sent : cur))
          }
        })
      }
      return s
    })
    setClockExtra(0)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  const restart = useCallback(() => {
    clearCurrent()
    setSession(undefined)
    setClockExtra(0)
    window.scrollTo({ top: 0 })
  }, [])

  const setSound = useCallback((on: boolean) => {
    setSoundState(on)
    setSoundPref(on)
    setSoundEnabled(on)
  }, [])

  const value: GameCtx = { session, cvs, outcome, start, update, next, restart, clockExtra, setClockExtra, sound, setSound }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Read-only scope for review mode: same data, but nothing can be changed or advanced. */
export function ReviewScope({ stage, children }: { stage: StageKey; children: ReactNode }) {
  const ctx = useGame()
  const noop = useCallback(() => {}, [])
  const value = useMemo<GameCtx>(
    () => ({ ...ctx, update: noop, next: noop, setClockExtra: noop, clockExtra: 0, review: stage }),
    [ctx, noop, stage],
  )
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
