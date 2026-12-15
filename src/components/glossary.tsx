import { AnimatePresence, motion } from "motion/react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react"
import { createPortal } from "react-dom"
import { BOOLEAN_OPERATORS, GLOSSARY, GLOSSARY_ORDER, TERM_CARDS, type TermKey } from "@/content/glossary"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { systemToast } from "@/components/SystemToast"
import { useGame } from "@/game/store"
import { MeterIntroCard, usePendingMeterIntro } from "@/components/meters"
import { reducedMotion, useSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

/*
 * v1.8 glossary terms nobody can miss.
 * - Every term in on-screen text is a <Term>: yellow highlighter, dotted underline, small ⓘ.
 * - The first time a term shows up inside the "LÀM TIẾP" block, its card opens by itself under the
 *   hint (<TermCardSlot>). It never blocks the controls and never takes keyboard focus.
 * - "Đã hiểu" collects the card: it flies to the HUD "📖 x/y" button and a toast names it.
 * - Tapping, hovering or focusing + Enter on a term reopens its card any time; Esc closes it.
 * - Collected terms are stored in the session on this device only (never in the results payload).
 */

interface GlossaryCtx {
  open: boolean
  filter: TermKey[] | null
  /** terms whose card has been shown (auto-open happens once per term) */
  introduced: TermKey[]
  /** terms collected ("Đã hiểu", or opened by tapping) */
  collected: TermKey[]
  openGlossary: (filter?: TermKey[] | null) => void
  close: () => void
  introduce: (k: TermKey) => void
  collect: (k: TermKey, from?: HTMLElement | null, toast?: boolean) => void
}

const Ctx = createContext<GlossaryCtx | null>(null)

export function useGlossary() {
  const c = useContext(Ctx)
  if (!c) throw new Error("useGlossary outside GlossaryProvider")
  return c
}

/** Collected and total terms, for the HUD button and the end-of-day report. */
export function useTermProgress() {
  const { collected } = useGlossary()
  return { collected: collected.filter((k) => GLOSSARY_ORDER.includes(k)).length, total: GLOSSARY_ORDER.length, all: GLOSSARY_ORDER.every((k) => collected.includes(k)) }
}

type Flight = { id: number; label: string; from: DOMRect; to: DOMRect }

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const { session, update } = useGame()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<TermKey[] | null>(null)
  const [flights, setFlights] = useState<Flight[]>([])
  const introduced = useMemo(() => (session?.terms?.introduced ?? []) as TermKey[], [session?.terms?.introduced])
  const collected = useMemo(() => (session?.terms?.opened ?? []) as TermKey[], [session?.terms?.opened])
  // latest values for callbacks that run after a click (no stale closures)
  const latest = useRef({ introduced, collected, session })
  latest.current = { introduced, collected, session }

  const introduce = useCallback(
    (k: TermKey) => {
      const { introduced: i, collected: c, session: s } = latest.current
      if (!s || i.includes(k)) return
      latest.current = { ...latest.current, introduced: [...i, k] }
      update({ terms: { introduced: [...i, k], opened: c } })
    },
    [update],
  )

  const collect = useCallback(
    (k: TermKey, from?: HTMLElement | null, toast = true) => {
      const { introduced: i, collected: c, session: s } = latest.current
      if (!s || c.includes(k)) return
      const next = { introduced: i.includes(k) ? i : [...i, k], opened: [...c, k] }
      latest.current = { ...latest.current, ...{ introduced: next.introduced as TermKey[], collected: next.opened as TermKey[] } }
      update({ terms: next })
      const to = document.querySelector("[data-glossary-btn]")?.getBoundingClientRect()
      if (from && to && !reducedMotion()) setFlights((f) => [...f, { id: Date.now(), label: GLOSSARY[k].short, from: from.getBoundingClientRect(), to }])
      if (toast) systemToast("term", `Bạn nhặt được thẻ: ${GLOSSARY[k].short}`, { label: "Thẻ mới" })
    },
    [update],
  )

  const value: GlossaryCtx = {
    open,
    filter,
    introduced,
    collected,
    openGlossary: (f) => {
      setFilter(f ?? null)
      setOpen(true)
    },
    close: () => setOpen(false),
    introduce,
    collect,
  }
  return (
    <Ctx.Provider value={value}>
      {children}
      <GlossarySheet />
      {createPortal(
        <AnimatePresence>
          {flights.map((f) => (
            <motion.div
              key={f.id}
              aria-hidden
              className="term-card pointer-events-none fixed z-[60] m-0 overflow-hidden"
              style={{ left: f.from.left, top: f.from.top, width: f.from.width, height: f.from.height, transformOrigin: "top left" }}
              initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              animate={{ x: f.to.left - f.from.left, y: f.to.top - f.from.top, scale: 0.15, opacity: 0.2 }}
              transition={{ duration: 0.5, ease: "easeIn" }}
              onAnimationComplete={() => setFlights((all) => all.filter((x) => x.id !== f.id))}
              data-term-flight
            >
              <span className="term-card__head">📖 {f.label}</span>
            </motion.div>
          ))}
        </AnimatePresence>,
        document.body,
      )}
    </Ctx.Provider>
  )
}

/** HUD button "📖 7/20": collected terms out of all terms. */
export function GlossaryButton() {
  const { openGlossary } = useGlossary()
  const { collected, total } = useTermProgress()
  return (
    <button
      type="button"
      onClick={() => openGlossary(null)}
      className="hud-btn"
      title={`Đã nhặt ${collected} trên ${total} thẻ thuật ngữ`}
      data-glossary-btn
      data-collected={collected}
    >
      <span aria-hidden>📖</span>
      <span className="num">
        {collected}/{total}
      </span>
      <span className="sr-only xl:not-sr-only">Thuật ngữ</span>
    </button>
  )
}

function GlossarySheet() {
  const { open, close, filter, collected, openGlossary } = useGlossary()
  const keys = filter ?? GLOSSARY_ORDER
  const got = keys.filter((k) => collected.includes(k))
  const rest = keys.filter((k) => !collected.includes(k))
  return (
    <Sheet open={open} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md" data-glossary-panel>
        <SheetHeader className="border-b-2 border-ink bg-card">
          <SheetTitle className="font-display text-xl font-extrabold">📖 Thuật ngữ</SheetTitle>
          <SheetDescription className="text-sm text-ink">
            {filter ? (
              <button type="button" className="text-link underline-offset-2 hover:underline" onClick={() => openGlossary(null)}>
                Xem tất cả {GLOSSARY_ORDER.length} thuật ngữ
              </button>
            ) : (
              `Đã nhặt ${got.length}/${GLOSSARY_ORDER.length} thẻ. Thẻ đã nhặt ở trên cùng.`
            )}
          </SheetDescription>
        </SheetHeader>
        {got.length > 0 && (
          <ul className="grid grid-cols-2 gap-2 px-4 pt-4" aria-label="Thẻ đã nhặt">
            {got.map((k) => (
              <li key={k} className="rounded-[10px] border-2 border-ink bg-accent-50 px-2.5 py-1.5" data-glossary={k}>
                <div className="font-display font-extrabold leading-tight">✓ {GLOSSARY[k].short}</div>
                <div className="mt-0.5 text-[13px] leading-snug">{TERM_CARDS[k].def}</div>
              </li>
            ))}
          </ul>
        )}
        <dl className="divide-y divide-soft-line px-4 pb-6 pt-2">
          {[...got, ...rest].map((key) => (
            <div key={key} className="py-3" data-glossary={key}>
              <dt className="flex flex-wrap items-center gap-2 font-display text-[17px] font-extrabold">
                {GLOSSARY[key].term}
                {collected.includes(key) ? <span className="badge badge--ok">✓ Đã nhặt</span> : <span className="badge">Chưa nhặt</span>}
              </dt>
              <dd className="mt-0.5 text-sm">{GLOSSARY[key].text}</dd>
              {key === "boolean" && (
                <dd className="mt-2">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-soft-line">
                      {BOOLEAN_OPERATORS.map((o) => (
                        <tr key={o.op}>
                          <th scope="row" className="w-12 py-1 pr-2 text-left align-top font-mono font-semibold">
                            {o.op}
                          </th>
                          <td className="py-1">
                            {o.meaning}
                            <code className="mt-0.5 block font-mono text-[13px]">{o.example}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </dd>
              )}
            </div>
          ))}
        </dl>
      </SheetContent>
    </Sheet>
  )
}

const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches

/** The body of a term card: name, short definition, one example. */
function CardBody({ k, fresh }: { k: TermKey; fresh?: boolean }) {
  return (
    <>
      <div className="term-card__head">
        {fresh && <span className="term-card__new">MỚI</span>}
        <span aria-hidden>📒</span> {GLOSSARY[k].term}
      </div>
      <div>{TERM_CARDS[k].def}</div>
      <div className="term-card__ex">Ví dụ: {TERM_CARDS[k].ex}</div>
    </>
  )
}

/**
 * A glossary term in on-screen text: highlighted, dotted underline, ⓘ. Tap, hover or Enter opens
 * its card (non-modal: focus stays on the term); Esc or a tap outside closes it.
 */
export function Term({ k, children, className }: { k: TermKey; children?: ReactNode; className?: string }) {
  const { collect } = useGlossary()
  const [open, setOpen] = useState(false)
  const pinned = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const label = children ?? GLOSSARY[k].short
  const set = (o: boolean) => {
    setOpen(o)
    if (o) collect(k, null, false)
    else pinned.current = false
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  const hoverIn = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !canHover()) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => set(true), 180)
  }
  const hoverOut = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || pinned.current) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), 220)
  }
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={set}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          className={cn("term", className)}
          data-term={k}
          onPointerEnter={hoverIn}
          onPointerLeave={hoverOut}
          onClick={() => {
            clearTimeout(timer.current)
            pinned.current = true
          }}
        >
          {label}
          <span className="sr-only"> (thuật ngữ, bấm để xem giải thích)</span>
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="term-pop z-50 grid gap-1"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onPointerEnter={() => clearTimeout(timer.current)}
          onPointerLeave={hoverOut}
          data-term-pop={k}
        >
          <CardBody k={k} />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/**
 * Inside the "LÀM TIẾP" block, right under the hint: the card of the first term in the block that the
 * player has not met yet. One card at a time; the next one opens after "Đã hiểu". The card closes when
 * the part changes (`partKey`). Terms inside documents (.paper) are never auto-opened.
 */
export function TermCardSlot({ scope, partKey }: { scope?: RefObject<HTMLElement | null>; partKey: string }) {
  const { introduced, collected, introduce, collect } = useGlossary()
  const { autoTerms } = useSettings()
  const { review } = useGame()
  // v1.8.2: a meter seen for the first time gets its intro card here first (one card at a time)
  const meter = usePendingMeterIntro()
  const [found, setFound] = useState<TermKey[]>([])
  const [active, setActive] = useState<TermKey | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const rescan = useRef<() => void>(() => {})

  // which terms are on screen in the block (outside documents), in reading order.
  // The block is found from the slot itself: a parent's ref is not attached yet when this runs.
  useLayoutEffect(() => {
    const el = scope?.current ?? slotRef.current?.closest<HTMLElement>(".is-focus, [data-anchor]") ?? slotRef.current?.parentElement
    if (!el) return
    const scan = () => {
      const keys: TermKey[] = []
      el.querySelectorAll<HTMLElement>("[data-term]").forEach((t) => {
        const k = t.dataset.term as TermKey
        if (!t.closest(".paper, [data-paper]") && GLOSSARY[k] && !keys.includes(k)) keys.push(k)
      })
      setFound((prev) => (prev.join() === keys.join() ? prev : keys))
    }
    rescan.current = scan
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(el, { subtree: true, childList: true })
    return () => mo.disconnect()
  }, [scope])

  // a new part: close the card that was open (it counts as met)
  // read the new part's terms right away, so a term from the previous part never opens here
  const lastPart = useRef(partKey)
  useLayoutEffect(() => {
    if (lastPart.current === partKey) return
    lastPart.current = partKey
    setActive(null)
    rescan.current()
  }, [partKey])

  useEffect(() => {
    if (active || review || !autoTerms || meter.intro) return
    const next = found.find((k) => !introduced.includes(k) && !collected.includes(k))
    if (!next) return
    setActive(next)
    introduce(next)
  }, [found, introduced, collected, active, review, autoTerms, introduce, meter.intro])

  // collected some other way (tapped the term): the auto card is no longer needed
  useEffect(() => {
    if (active && collected.includes(active)) setActive(null)
  }, [active, collected])

  return (
    <div aria-live="polite" ref={slotRef} data-term-slot>
      {!active && meter.intro && <MeterIntroCard intro={meter.intro} onDone={() => meter.done(meter.intro!.key)} />}
      {active && (
        <div className="term-card sys-enter" role="note" ref={cardRef} data-term-card={active} key={active}>
          <CardBody k={active} fresh />
          <button
            type="button"
            className="term-card__ok"
            onClick={() => {
              const k = active
              collect(k, cardRef.current)
              setActive(null)
            }}
            data-term-ok
          >
            Đã hiểu ✓
          </button>
        </div>
      )}
    </div>
  )
}

/** Renders "[label](termKey)" markup as <Term>; each term is marked only on its first occurrence. */
export function RichText({ text, seen }: { text: string; seen?: Set<string> }) {
  const parts: ReactNode[] = []
  const re = /\[([^\]]+)\]\((\w+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  // a copy: rendering must not change the caller's set (React may render twice)
  const used = new Set<string>(seen)
  while ((m = re.exec(text))) {
    parts.push(text.slice(last, m.index))
    const key = m[2] as TermKey
    if (GLOSSARY[key] && !used.has(key)) {
      used.add(key)
      parts.push(
        <Term key={m.index} k={key}>
          {m[1]}
        </Term>,
      )
    } else parts.push(m[1])
    last = m.index + m[0].length
  }
  parts.push(text.slice(last))
  return <>{parts}</>
}

/** Plain text of "[label](key)" markup. */
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\(\w+\)/g, "$1")
