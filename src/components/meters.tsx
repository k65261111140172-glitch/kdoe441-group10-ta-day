import { AnimatePresence, motion } from "motion/react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { METERS } from "@/content/scoring"
import type { LedgerEntry } from "@/game/engine"
import { useGame } from "@/game/store"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { reducedMotion, useSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { pts, SCORE_STEPS, stepBreakdown, XP_PER_POINT } from "@/lib/xp"

/*
 * v1.8.2 meters you can read.
 * - <MeterInfo> wraps any bar or score: tap, hover or keyboard focus opens its card (same look as a term card):
 *   what it measures, what raises and lowers it (real point values), and what counts as "Đạt".
 * - The first time a meter is on screen, its intro card opens once inside the "LÀM TIẾP" block, like a new
 *   glossary term, with "Đã hiểu ✓". It never covers the block or the main button.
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

// ---------- intro cards ----------

/** One intro per group of meters that appear together. */
const INTROS: { key: string; meters: string[]; title: string; icon: string; lines: string[]; dialog?: true }[] = [
  {
    key: "score",
    meters: ["score"],
    title: METERS.score.name,
    icon: "⭐",
    lines: [METERS.score.what, "Mỗi lần điểm đổi, lý do hiện ngay dưới thanh trên cùng.", METERS.score.pass],
  },
  {
    key: "kpi",
    meters: ["pipeline", "shortlisted", "cx", "leadTime"],
    title: "Chỉ số trực tiếp",
    icon: "📈",
    lines: ["Pipeline: số ứng viên dự kiến.", "Shortlist: số CV bạn chọn.", "CX: trải nghiệm ứng viên, 1 đến 5.", "Lead time: số ngày để tuyển xong, mục tiêu 15 đến 20."],
  },
  {
    key: "call",
    meters: ["callCx", "callInfo", "callTime"],
    title: "3 thanh của cuộc gọi",
    icon: "📞",
    lines: ["Trải nghiệm: ứng viên thấy dễ chịu không.", "Thông tin: bạn kiểm chứng được bao nhiêu.", "Phút gọi: tối đa 15 phút."],
  },
  // the countdown only exists inside the crisis dialog, so its intro opens there (the page behind is inert)
  { key: "timer", meters: ["timer"], title: METERS.timer.name, icon: METERS.timer.icon, lines: [METERS.timer.what, METERS.timer.down[0]], dialog: true },
  { key: "ats", meters: ["ats"], title: METERS.ats.name, icon: METERS.ats.icon, lines: [METERS.ats.what, METERS.ats.pass] },
]

/** The intro card waiting to open in the "LÀM TIẾP" block (or, scope "dialog", inside a modal), if any. */
export function usePendingMeterIntro(scope: "page" | "dialog" = "page") {
  const { session, update, review } = useGame()
  const { autoTerms } = useSettings()
  const on = useSyncExternalStore(present.sub, present.get)
  const seen = useMemo(() => session?.meters ?? [], [session?.meters])
  const intro = !review && autoTerms && session ? INTROS.find((i) => !!i.dialog === (scope === "dialog") && !seen.includes(i.key) && i.meters.some((m) => on[m])) : undefined
  const done = (key: string) => {
    if (session && !seen.includes(key)) update({ meters: [...seen, key] })
  }
  return { intro, done }
}

/** The intro card itself (rendered by the term-card slot inside the "LÀM TIẾP" block). */
export function MeterIntroCard({ intro, onDone }: { intro: NonNullable<ReturnType<typeof usePendingMeterIntro>["intro"]>; onDone: () => void }) {
  return (
    <div className="term-card sys-enter" role="note" data-term-card={`meter-${intro.key}`} data-meter-intro={intro.key} key={intro.key}>
      <div className="term-card__head">
        <span className="term-card__new">MỚI</span>
        <span aria-hidden>{intro.icon}</span> {intro.title}
      </div>
      <ul className="m-0 list-none space-y-0.5 p-0">
        {intro.lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <div className="term-card__ex">Bấm hoặc rê chuột vào thanh để xem cách tính.</div>
      <button type="button" className="term-card__ok" onClick={onDone} data-meter-ok>
        Đã hiểu ✓
      </button>
    </div>
  )
}

/** The intro slot inside a modal (the crisis dialog): same card, same "Đã hiểu ✓". */
export function MeterIntroSlot() {
  const { intro, done } = usePendingMeterIntro("dialog")
  return intro ? <MeterIntroCard intro={intro} onDone={() => done(intro.key)} /> : null
}

// ---------- the meter card ----------

const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches

function MeterCardBody({ id, value }: { id: string; value?: string }) {
  const m = METERS[id]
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
          <b className="text-success-700">Tăng:</b> {m.up.join("; ")}.
        </div>
        <div>
          <b className="text-danger-700">Giảm:</b> {m.down.join("; ")}.
        </div>
        <div>
          <b>Đạt:</b> {m.pass}
        </div>
      </div>
    </>
  )
}

/**
 * A bar or score with its explanation card. Tap or click pins the card open; hover and keyboard focus open it
 * too (focus stays on the meter); Esc, a tap outside or leaving closes it. The card never takes focus unless
 * the player pressed Enter on the meter (then Tab reaches "Lịch sử điểm").
 */
export function MeterInfo({ id, label, value, children, className, side = "bottom" }: { id: string; label: string; value?: string; children: ReactNode; className?: string; side?: "bottom" | "top" }) {
  const [open, setOpen] = useState(false)
  const pinned = useRef(false)
  // Esc hands focus back to the meter; that focus must not open the card again
  const quiet = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const btn = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)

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
  useEffect(() => () => clearTimeout(timer.current), [])

  const close = () => {
    pinned.current = false
    setOpen(false)
  }
  const hoverIn = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !canHover()) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(true), 150)
  }
  const hoverOut = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || pinned.current) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), 220)
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <PopoverPrimitive.Anchor asChild>
        <button
          ref={btn}
          type="button"
          className={cn("meter-btn", className)}
          data-meter={id}
          aria-label={`${label}. Bấm để xem cách tính`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onPointerEnter={hoverIn}
          onPointerLeave={hoverOut}
          onFocus={(e) => {
            if (quiet.current) quiet.current = false
            else if (e.currentTarget.matches(":focus-visible")) setOpen(true)
          }}
          onBlur={(e) => {
            if (!pinned.current && !card.current?.contains(e.relatedTarget as Node)) setOpen(false)
          }}
          onClick={(e) => {
            clearTimeout(timer.current)
            if (pinned.current && open) return close()
            pinned.current = true
            setOpen(true)
            // keyboard: move into the card so Tab reaches its button
            if (e.detail === 0) setTimeout(() => card.current?.focus(), 30)
          }}
        >
          {children}
        </button>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={card}
          tabIndex={-1}
          side={side}
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="term-pop z-50 grid gap-1 outline-none"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onEscapeKeyDown={() =>
            setTimeout(() => {
              if (document.activeElement === btn.current) return
              quiet.current = true
              btn.current?.focus({ preventScroll: true })
            }, 0)
          }
          onPointerEnter={() => clearTimeout(timer.current)}
          onPointerLeave={hoverOut}
          data-meter-card={id}
          aria-label={METERS[id]?.name}
        >
          <MeterCardBody id={id} value={value} />
          {(id === "score" || id === "step") && (
            <button
              type="button"
              className="term-card__ok justify-self-start"
              onClick={() => {
                close()
                openScoreHistory()
              }}
              data-history-open
            >
              📜 Lịch sử điểm
            </button>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

// ---------- the score in words ----------

const fmtNum = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",")
const signed = (n: number, digits = 0) => `${n > 0 ? "+" : "−"}${digits ? fmtNum(Math.abs(n)) : Math.abs(n)}`

/** "+50 Điểm năng lực: hỏi hạn nhận việc, lộ yêu cầu 30 ngày" */
export const scoreLine = (points: number, text: string) => `${signed(points * XP_PER_POINT)} ${METERS.score.name}: ${text}`
const cxLine = (cx: number, text: string) => `${signed(cx, 1)} Trải nghiệm ứng viên: ${text}`
const leadLine = (lead: number, text: string) => `${signed(lead)} ngày Lead time: ${text}`

// ---------- deltas under the HUD ----------

type Line = { key: string; text: string; points?: number; good: boolean; kind: "score" | "kpi" }

/** At most 3 lines: the biggest score changes (the rest summed in one line, so the lines still add up), then KPI changes if there is room. */
function linesOf(fresh: LedgerEntry[]): Line[] {
  const score = fresh.filter((e) => e.points).sort((a, b) => Math.abs(b.points) - Math.abs(a.points))
  const out: Line[] = []
  const shown = score.length > 3 ? score.slice(0, 2) : score
  for (const e of shown) out.push({ key: e.id, text: scoreLine(e.points, e.text), points: e.points * XP_PER_POINT, good: e.points > 0, kind: "score" })
  const rest = score.slice(shown.length)
  if (rest.length) {
    const sum = rest.reduce((a, e) => a + e.points, 0)
    out.push({ key: "rest", text: `${signed(sum * XP_PER_POINT)} ${METERS.score.name}: ${rest.length} thay đổi khác, xem Lịch sử điểm`, points: sum * XP_PER_POINT, good: sum >= 0, kind: "score" })
  }
  for (const e of fresh) {
    if (out.length >= 3) break
    if (e.cx) out.push({ key: `${e.id}-cx`, text: cxLine(e.cx, e.text), good: e.cx > 0, kind: "kpi" })
    else if (e.lead) out.push({ key: `${e.id}-lead`, text: leadLine(e.lead, e.text), good: e.lead < 0, kind: "kpi" })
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
                {l.text}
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
  return (
    <Sheet open={open} onOpenChange={(o) => historyOpen.set(o)}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md" data-history-panel>
        <SheetHeader className="border-b-2 border-ink bg-card">
          <SheetTitle className="font-display text-xl font-extrabold">📜 Lịch sử điểm</SheetTitle>
          <SheetDescription className="text-sm text-ink">
            Tổng <b className="num" data-history-total={total}>{pts(total)}</b> {METERS.score.name}, đúng bằng số trên thanh.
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
                      {!!e.cx && <span className="text-[13px] text-ink-2">{cxLine(e.cx, e.points ? "như trên" : e.text)}</span>}
                      {!!e.lead && <span className="text-[13px] text-ink-2">{leadLine(e.lead, e.points ? "như trên" : e.text)}</span>}
                    </li>
                  ))}
                  {!rows.length && <li className="text-ink-2">Không có thay đổi.</li>}
                </ul>
              </section>
            )
          })}
          {!ledger.length && <p>Chưa có điểm nào. Điểm đổi khi bạn nộp từng bước.</p>}
        </div>
      </SheetContent>
    </Sheet>
  )
}
