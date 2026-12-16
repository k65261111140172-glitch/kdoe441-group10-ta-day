import { AnimatePresence, motion } from "motion/react"
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { X } from "lucide-react"
import { AnchoredCard, useHoverCard } from "@/components/anchored"
import { METERS } from "@/content/scoring"
import type { LedgerEntry } from "@/game/engine"
import { useGame } from "@/game/store"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { reducedMotion, useSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { pts, SCORE_STEPS, stepBreakdown, XP_PER_POINT } from "@/lib/xp"
import { getLang, tr, useT, type Lang } from "@/i18n"
import { formatNumber } from "@/i18n/format"

/*
 * Meters you can read.
 * - <MeterInfo> wraps any bar or score: tap, hover or keyboard focus opens its card, anchored to the meter (v1.8.3
 *   <AnchoredCard>): what it measures, what raises and lowers it (real point values), and what counts as "Đạt".
 * - v1.8.3: nothing opens by itself at the start of the day. The first screen only shows a small hint at the HUD bar
 *   ("Điểm của bạn hiện ở đây") that closes after the first scored decision. Meters met later in the day (the ATS bar,
 *   the 3 call bars, the crisis countdown) get a one-time intro card anchored to the meter itself.
 * - <ScoreDeltaStrip> shows every score change and why ("+50 Điểm năng lực: ..."), for about 3 s, as a row
 *   under the HUD that pushes the page down (so it covers nothing). All changes stay in "Lịch sử điểm".
 */

// ---------- small stores (no context needed) ----------

function store<T>(initial: T) {
  let value = initial
  const subs = new Set<() => void>()
  return {
    get: () => value,
    set: (v: T) => {
      value = v
      subs.forEach((f) => f())
    },
    sub: (f: () => void) => {
      subs.add(f)
      return () => subs.delete(f)
    },
  }
}

/** Meters on screen right now (id -> how many), for the one-time intro card. */
const present = store<Record<string, number>>({})
function markPresent(id: string, d: 1 | -1) {
  const cur = { ...present.get() }
  cur[id] = Math.max(0, (cur[id] ?? 0) + d)
  if (!cur[id]) delete cur[id]
  present.set(cur)
}

const historyOpen = store(false)
export const openScoreHistory = () => historyOpen.set(true)

/** The visible copy of a meter (the HUD has one per layout), inside the open modal when there is one. */
function meterEl(ids: string[], dialog: boolean) {
  const root: ParentNode = (dialog && document.querySelector("[role=dialog][data-state=open]:not([data-anchored-card])")) || document
  for (const id of ids) for (const el of root.querySelectorAll<HTMLElement>(`[data-meter="${id}"]`)) if (el.getClientRects().length) return el
  return null
}

// ---------- intro cards (meters met later in the day) ----------

type Intro = { key: string; meters: string[]; title: string; icon: string; lines: string[]; dialog?: true }

/** One intro per group of meters that appear together. Built from content, once per language (read at render). */
const introCache: Partial<Record<Lang, Intro[]>> = {}
function intros(): Intro[] {
  const lang = getLang()
  const t = tr().shell.meters
  return (introCache[lang] ??= [
    {
      key: "call",
      meters: ["callCx", "callInfo", "callTime"],
      title: t.callTitle,
      icon: "📞",
      lines: t.callLines,
    },
    // the countdown only exists inside the crisis dialog, so its intro opens there (the page behind is inert)
    { key: "timer", meters: ["timer"], title: METERS.timer.name, icon: METERS.timer.icon, lines: [METERS.timer.what, METERS.timer.down[0]], dialog: true },
    { key: "ats", meters: ["ats"], title: METERS.ats.name, icon: METERS.ats.icon, lines: [METERS.ats.what, METERS.ats.pass] },
  ])
}

/** The intro card waiting to open (scope "dialog": inside a modal), if any. */
export function usePendingMeterIntro(scope: "page" | "dialog" = "page") {
  const { session, update, review } = useGame()
  const { autoTerms } = useSettings()
  const on = useSyncExternalStore(present.sub, present.get)
  const seen = useMemo(() => session?.meters ?? [], [session?.meters])
  const intro = !review && autoTerms && session ? intros().find((i) => !!i.dialog === (scope === "dialog") && !seen.includes(i.key) && i.meters.some((m) => on[m])) : undefined
  const done = (key: string) => {
    if (session && !seen.includes(key)) update({ meters: [...seen, key] })
  }
  return { intro, done }
}

/** The intro card itself, anchored to the meter it introduces. Closing it any way counts as seen. */
export function MeterIntroCard({ intro, onDone }: { intro: NonNullable<ReturnType<typeof usePendingMeterIntro>["intro"]>; onDone: () => void }) {
  const anchor = useRef<HTMLElement | null>(null)
  const [ok, setOk] = useState(false)
  const t = useT().shell
  const on = useSyncExternalStore(present.sub, present.get)
  useLayoutEffect(() => {
    anchor.current = meterEl(intro.meters, !!intro.dialog)
    setOk(!!anchor.current)
  }, [intro, on])
  if (!ok) return null
  return (
    <AnchoredCard
      id={`meter-intro:${intro.key}`}
      kind="auto"
      open
      onOpenChange={(o) => !o && onDone()}
      anchorRef={anchor}
      side={intro.key === "call" ? "top" : "bottom"}
      contentProps={{ role: "note", "data-term-card": `meter-${intro.key}`, "data-meter-intro": intro.key } as never}
      key={intro.key}
    >
      <div className="term-card__head">
        <span className="term-card__new">{t.common.new}</span>
        <span aria-hidden>{intro.icon}</span> {intro.title}
      </div>
      <ul className="m-0 list-none space-y-0.5 p-0">
        {intro.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <button type="button" className="term-card__ok" onClick={onDone} data-meter-ok>
        {t.common.gotIt}
      </button>
    </AnchoredCard>
  )
}

/** The intro slot inside a modal (the crisis dialog): same card, same "Đã hiểu ✓". */
export function MeterIntroSlot() {
  const { intro, done } = usePendingMeterIntro("dialog")
  return intro ? <MeterIntroCard intro={intro} onDone={() => done(intro.key)} /> : null
}

// ---------- the one-time hint at the HUD score ----------

/**
 * v1.8.3: on the first screen of the day, one small hint points at the HUD score bar. It waits while another card is
 * open, and closes for good after the first scored decision (or with ×).
 */
export function ScoreHint() {
  const { session, update, review } = useGame()
  const t = useT().shell.meters
  const anchor = useRef<HTMLElement | null>(null)
  const [ok, setOk] = useState(false)
  const on = useSyncExternalStore(present.sub, present.get)
  const seen = session?.meters ?? []
  const scored = !!session?.intake
  const want = !!session && !review && session.stage === "intake" && !scored && !seen.includes("score-hint")
  // the first scored decision closes it for good
  useEffect(() => {
    if (session && scored && !seen.includes("score-hint")) update({ meters: [...seen, "score-hint"] })
  }, [scored, session, seen, update])
  useLayoutEffect(() => {
    const find = () => {
      anchor.current = want ? meterEl(["score"], false) : null
      setOk(!!anchor.current)
    }
    find()
    window.addEventListener("resize", find)
    return () => window.removeEventListener("resize", find)
  }, [want, on])
  if (!want || !ok) return null
  const close = () => update({ meters: [...seen, "score-hint"] })
  return (
    <AnchoredCard
      id="score-hint"
      kind="hint"
      open
      onOpenChange={(o) => !o && close()}
      anchorRef={anchor}
      className="anchored-card--tip flex items-center gap-2"
      contentProps={{ role: "note", "data-score-hint": "", onInteractOutside: (e) => e.preventDefault() }}
    >
      <span>{t.scoreHint}</span>
      <button type="button" onClick={close} className="-mr-1 rounded-sm p-0.5 hover:bg-hover" aria-label={t.closeHint} data-score-hint-close>
        <X className="size-3.5" aria-hidden />
      </button>
    </AnchoredCard>
  )
}

// ---------- the meter card ----------

function MeterCardBody({ id, value }: { id: string; value?: string }) {
  const m = METERS[id]
  const t = useT().shell.meters
  if (!m) return null
  return (
    <>
      <div className="term-card__head">
        <span aria-hidden>{m.icon}</span> {m.name}
        {value && <span className="num ml-auto font-body text-sm font-semibold">{value}</span>}
      </div>
      <div>{m.what}</div>
      <div className="grid gap-0.5 text-[13px]">
        <div>
          <b className="text-success-700">{t.up}</b> {m.up.join("; ")}.
        </div>
        <div>
          <b className="text-danger-700">{t.down}</b> {m.down.join("; ")}.
        </div>
        <div>
          <b>{t.pass}</b> {m.pass}
        </div>
      </div>
    </>
  )
}

/**
 * A bar or score with its explanation card, anchored to the bar. Tap or click pins the card open; hover and keyboard
 * focus open it too (focus stays on the meter); Esc, a tap outside or leaving closes it. The card never takes focus
 * unless the player pressed Enter on the meter (then Tab reaches "Lịch sử điểm").
 */
export function MeterInfo({ id, label, value, children, className, side = "bottom" }: { id: string; label: string; value?: string; children: ReactNode; className?: string; side?: "bottom" | "top" }) {
  const c = useHoverCard({ delayIn: 150 })
  const btn = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const uid = useMemo(() => Math.random().toString(36).slice(2), [])
  const t = useT().shell.meters

  // register while visible, for the one-time intro
  useEffect(() => {
    const el = btn.current
    if (!el) return
    let on = false
    const check = () => {
      const vis = el.getClientRects().length > 0
      if (vis !== on) {
        on = vis
        markPresent(id, vis ? 1 : -1)
      }
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => {
      ro.disconnect()
      if (on) markPresent(id, -1)
    }
  }, [id])

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={cn("meter-btn", className)}
        data-meter={id}
        aria-label={t.howItWorks(label)}
        aria-haspopup="dialog"
        aria-expanded={c.open}
        {...c.target}
        onBlur={(e) => {
          if (!c.pinned.current && !card.current?.contains(e.relatedTarget as Node)) c.setOpen(false)
        }}
        onClick={(e) => {
          c.target.onClick()
          // keyboard: move into the card so Tab reaches its button
          if (e.detail === 0) setTimeout(() => card.current?.focus(), 30)
        }}
      >
        {children}
      </button>
      <AnchoredCard
        id={`meter:${id}:${uid}`}
        open={c.open}
        onOpenChange={c.setOpen}
        anchorRef={btn}
        side={side}
        contentRef={card}
        contentProps={{
          ...c.card,
          tabIndex: -1,
          "data-meter-card": id,
          "aria-label": METERS[id]?.name,
          onEscapeKeyDown: () =>
            setTimeout(() => {
              if (document.activeElement === btn.current) return
              c.quiet.current = true
              btn.current?.focus({ preventScroll: true })
            }, 0),
        }}
      >
        <MeterCardBody id={id} value={value} />
        {(id === "score" || id === "step") && (
          <button
            type="button"
            className="term-card__ok justify-self-start"
            onClick={() => {
              c.close()
              openScoreHistory()
            }}
            data-history-open
          >
            {t.history}
          </button>
        )}
      </AnchoredCard>
    </>
  )
}

// ---------- the score in words ----------

const fmtNum = (n: number) => formatNumber(Math.round(n * 10) / 10, { maximumFractionDigits: 1, useGrouping: false })
const signed = (n: number, digits = 0) => `${n > 0 ? "+" : "−"}${digits ? fmtNum(Math.abs(n)) : Math.abs(n)}`

/** "+50 Điểm năng lực: hỏi hạn nhận việc, lộ yêu cầu 30 ngày" */
export const scoreLine = (points: number, text: string) => `${signed(points * XP_PER_POINT)} ${METERS.score.name}: ${text}`
const cxLine = (cx: number, text: string) => tr().shell.meters.cxLine(signed(cx, 1), text)
const leadLine = (lead: number, text: string) => tr().shell.meters.leadLine(signed(lead), text)

// ---------- deltas under the HUD ----------

/**
 * One line of the strip. v1.10: it keeps ids and numbers only; the words are looked up at render (the ledger
 * entry's text by `id`, the labels from the dictionary), so a line on screen follows the VI | EN pill.
 */
type Line = { key: string; type: "score" | "rest" | "cx" | "lead"; id?: string; amount: number; count?: number; points?: number; good: boolean; kind: "score" | "kpi" }

function lineText(l: Line, text: string) {
  if (l.type === "score") return scoreLine(l.amount, text)
  if (l.type === "rest") return tr().shell.meters.rest(signed(l.amount * XP_PER_POINT), METERS.score.name, l.count ?? 0)
  return l.type === "cx" ? cxLine(l.amount, text) : leadLine(l.amount, text)
}

/** At most 3 lines: the biggest score changes (the rest summed in one line, so the lines still add up), then KPI changes if there is room. */
function linesOf(fresh: LedgerEntry[]): Line[] {
  const score = fresh.filter((e) => e.points).sort((a, b) => Math.abs(b.points) - Math.abs(a.points))
  const out: Line[] = []
  const shown = score.length > 3 ? score.slice(0, 2) : score
  for (const e of shown) out.push({ key: e.id, type: "score", id: e.id, amount: e.points, points: e.points * XP_PER_POINT, good: e.points > 0, kind: "score" })
  const rest = score.slice(shown.length)
  if (rest.length) {
    const sum = rest.reduce((a, e) => a + e.points, 0)
    out.push({ key: "rest", type: "rest", amount: sum, count: rest.length, points: sum * XP_PER_POINT, good: sum >= 0, kind: "score" })
  }
  for (const e of fresh) {
    if (out.length >= 3) break
    if (e.cx) out.push({ key: `${e.id}-cx`, type: "cx", id: e.id, amount: e.cx, good: e.cx > 0, kind: "kpi" })
    else if (e.lead) out.push({ key: `${e.id}-lead`, type: "lead", id: e.id, amount: e.lead, good: e.lead < 0, kind: "kpi" })
  }
  return out
}

/**
 * A row under the HUD with the latest score changes and why, for ~3 s. It sits inside the sticky header, so it
 * pushes the page down instead of covering anything. Reduced motion: it appears and goes without animation.
 */
export function ScoreDeltaStrip({ indent = 0 }: { indent?: number }) {
  const { outcome, session } = useGame()
  const ledger = outcome?.ledger
  const prev = useRef<{ sid?: string; map: Map<string, LedgerEntry> } | null>(null)
  const [batch, setBatch] = useState<{ key: number; lines: Line[] } | null>(null)
  const rm = reducedMotion()
  useT() // re-render on VI | EN: the lines are worded at render
  const textOf = new Map((ledger ?? []).map((e) => [e.id, e.text]))

  useEffect(() => {
    const sid = session?.id
    const map = new Map((ledger ?? []).map((e) => [e.id, e]))
    const p = prev.current
    prev.current = { sid, map }
    if (!p || p.sid !== sid || !ledger) return
    const fresh: LedgerEntry[] = []
    for (const e of ledger) {
      const o = p.map.get(e.id)
      const d = { ...e, points: e.points - (o?.points ?? 0), cx: (e.cx ?? 0) - (o?.cx ?? 0), lead: (e.lead ?? 0) - (o?.lead ?? 0) }
      if (d.points || d.cx || d.lead) fresh.push(d)
    }
    if (fresh.length) setBatch({ key: Date.now(), lines: linesOf(fresh) })
  }, [ledger, session?.id])

  useEffect(() => {
    if (!batch) return
    const t = setTimeout(() => setBatch(null), 3200)
    return () => clearTimeout(t)
  }, [batch])

  return (
    <div aria-live="polite" className="mx-auto max-w-7xl px-3 sm:px-4" data-delta-strip>
      <AnimatePresence initial={false}>
        {batch && (
          <motion.ul
            key={batch.key}
            initial={rm ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={rm ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={{ duration: rm ? 0 : 0.2, ease: "easeOut" }}
            className="m-0 grid list-none gap-1 overflow-hidden p-0"
            style={{ paddingLeft: indent }}
          >
            {batch.lines.map((l, i) => (
              <li
                key={l.key}
                className={cn("w-fit max-w-full rounded-md border px-2 py-0.5 text-[13px] font-semibold leading-snug", i === 0 && "mt-1", i === batch.lines.length - 1 && "mb-1.5", l.good ? "border-success-700/30 bg-success-50 text-success-700" : "border-danger-700/30 bg-danger-50 text-danger-700")}
                {...(l.kind === "score" ? { "data-score-delta": "", "data-points": l.points } : { "data-kpi-delta": "" })}
              >
                {lineText(l, (l.id && textOf.get(l.id)) || "")}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---------- "Lịch sử điểm" ----------

export function ScoreHistorySheet() {
  const open = useSyncExternalStore(historyOpen.sub, historyOpen.get)
  const { outcome } = useGame()
  const ledger = outcome?.ledger ?? []
  const steps = stepBreakdown(outcome?.groups ?? [])
  const total = ledger.reduce((a, e) => a + e.points, 0) * XP_PER_POINT
  const t = useT().shell.meters
  return (
    <Sheet open={open} onOpenChange={(o) => historyOpen.set(o)}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md" data-history-panel>
        <SheetHeader className="border-b-2 border-ink bg-card">
          <SheetTitle className="font-display text-xl font-extrabold">{t.history}</SheetTitle>
          <SheetDescription className="text-sm text-ink">
            {t.total} <b className="num" data-history-total={total}>{pts(total)}</b> {METERS.score.name}
            {t.totalTail}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6 pt-3">
          {SCORE_STEPS.map((st) => {
            const rows = ledger.filter((e) => e.step === st.step)
            const b = steps.find((x) => x.step === st.step)!
            if (!rows.length && !b.done) return null
            return (
              <section key={st.step} aria-label={`${st.time} ${st.name}`}>
                <h3 className="flex items-baseline gap-2 font-display text-[16px] font-extrabold">
                  <span className="num text-sm">{st.time}</span> {st.name}
                  <span className="num ml-auto text-sm">
                    {pts(b.earned)}/{b.max}
                  </span>
                </h3>
                <ul className="mt-1 space-y-1 text-sm">
                  {rows.map((e) => (
                    <li key={e.id} className="grid gap-0.5" data-history-row>
                      {e.points !== 0 && (
                        <span>
                          <b className={cn("num", e.points > 0 ? "text-success-700" : "text-danger-700")} data-history-points={e.points * XP_PER_POINT}>
                            {signed(e.points * XP_PER_POINT)}
                          </b>{" "}
                          {e.text}
                        </span>
                      )}
                      {!!e.cx && <span className="text-[13px] text-ink-2">{cxLine(e.cx, e.points ? t.sameAsAbove : e.text)}</span>}
                      {!!e.lead && <span className="text-[13px] text-ink-2">{leadLine(e.lead, e.points ? t.sameAsAbove : e.text)}</span>}
                    </li>
                  ))}
                  {!rows.length && <li className="text-ink-2">{t.noChange}</li>}
                </ul>
              </section>
            )
          })}
          {!ledger.length && <p>{t.empty}</p>}
        </div>
      </SheetContent>
    </Sheet>
  )
}
