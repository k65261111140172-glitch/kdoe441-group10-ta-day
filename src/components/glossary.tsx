import { BookOpen, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { BOOLEAN_OPERATORS, GLOSSARY, GLOSSARY_ORDER, STEP_TERMS, type TermKey } from "@/content/glossary"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

interface GlossaryCtx {
  open: boolean
  filter: TermKey[] | null
  /** terms introduced but not opened yet ("Mới") */
  fresh: TermKey[]
  /** terms of the callout shown right now */
  callout: TermKey[] | null
  openGlossary: (filter?: TermKey[] | null) => void
  close: () => void
  dismissCallout: () => void
}

const Ctx = createContext<GlossaryCtx | null>(null)

export function useGlossary() {
  const c = useContext(Ctx)
  if (!c) throw new Error("useGlossary outside GlossaryProvider")
  return c
}

const CALLOUT_MS = 4000

/**
 * Glossary state: which terms the player has met (callout + badge, once per playthrough,
 * stored in the session so a reload does not repeat them) and the side sheet.
 */
export function GlossaryProvider({ children }: { children: ReactNode }) {
  const { session, update } = useGame()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<TermKey[] | null>(null)
  const [callout, setCallout] = useState<TermKey[] | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const introduced = useMemo(() => (session?.terms?.introduced ?? []) as TermKey[], [session?.terms?.introduced])
  const opened = useMemo(() => (session?.terms?.opened ?? []) as TermKey[], [session?.terms?.opened])
  const fresh = introduced.filter((k) => !opened.includes(k))
  const stage = session?.stage

  // Entering a step that brings new terms: badge + a short callout under the button.
  useEffect(() => {
    if (!stage || !session) return
    const keys = (STEP_TERMS[stage] ?? []).filter((k) => !introduced.includes(k))
    if (!keys.length) return
    update({ terms: { introduced: [...introduced, ...keys], opened } })
    setCallout(keys)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCallout(null), CALLOUT_MS)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])
  useEffect(() => () => clearTimeout(timer.current), [])

  const openGlossary = useCallback(
    (f?: TermKey[] | null) => {
      setFilter(f ?? null)
      setOpen(true)
      setCallout(null)
    },
    [],
  )

  // Opening the sheet marks the shown terms as read (after it closes, so "Mới" stays visible while open).
  const shownRef = useRef<TermKey[]>([])
  useEffect(() => {
    if (open) shownRef.current = filter ?? introduced
    else if (shownRef.current.length && session) {
      const next = Array.from(new Set([...opened, ...shownRef.current.filter((k) => introduced.includes(k))]))
      shownRef.current = []
      if (next.length !== opened.length) update({ terms: { introduced, opened: next } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const value: GlossaryCtx = {
    open,
    filter,
    fresh,
    callout,
    openGlossary,
    close: () => setOpen(false),
    dismissCallout: () => setCallout(null),
  }
  return (
    <Ctx.Provider value={value}>
      {children}
      <GlossarySheet />
    </Ctx.Provider>
  )
}

/** Top-bar button with the "new terms" badge and the 4-second callout anchored under it. */
export function GlossaryButton() {
  const { fresh, callout, openGlossary, dismissCallout } = useGlossary()
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => openGlossary(null)}
        className="relative flex h-9 items-center gap-1.5 rounded-md px-2 text-sm hover:bg-hover"
        aria-label={fresh.length ? `Thuật ngữ, ${fresh.length} thuật ngữ mới` : "Thuật ngữ"}
      >
        <BookOpen className="size-4.5" aria-hidden />
        <span className="hidden sm:inline">Thuật ngữ</span>
        {fresh.length > 0 && (
          <span className="num flex h-4.5 min-w-4.5 items-center justify-center rounded-sm bg-primary px-1 text-xs font-semibold text-primary-foreground" aria-hidden>
            {fresh.length}
          </span>
        )}
      </button>
      <div role="status" aria-live="polite" className="absolute right-0 top-full z-50 mt-2 max-sm:fixed max-sm:inset-x-4 max-sm:top-[calc(var(--topbar,56px)+8px)] max-sm:mt-0">
        <AnimatePresence>
          {callout && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="flex w-max max-w-[min(20rem,calc(100vw-2rem))] items-start max-sm:w-full max-sm:max-w-none gap-1 rounded-md border bg-card py-1 pl-3 pr-1 text-sm shadow-pop"
            >
              <button type="button" onClick={() => openGlossary(callout)} className="py-1 text-left hover:underline" data-callout>
                <span className="font-semibold">Thuật ngữ mới:</span> {callout.map((k) => GLOSSARY[k].short).join(", ")}
              </button>
              <button type="button" onClick={dismissCallout} className="flex size-7 shrink-0 items-center justify-center rounded-sm hover:bg-hover" aria-label="Đóng thông báo thuật ngữ">
                <X className="size-4" aria-hidden />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function GlossarySheet() {
  const { open, close, filter, fresh, openGlossary } = useGlossary()
  const [freshAtOpen, setFreshAtOpen] = useState<TermKey[]>([])
  useEffect(() => {
    if (open) setFreshAtOpen(fresh)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const keys = filter ?? GLOSSARY_ORDER
  return (
    <Sheet open={open} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Thuật ngữ</SheetTitle>
          <SheetDescription className="text-sm">
            {filter ? (
              <button type="button" className="text-primary underline-offset-2 hover:underline" onClick={() => openGlossary(null)}>
                Xem tất cả {GLOSSARY_ORDER.length} thuật ngữ
              </button>
            ) : (
              "Theo thứ tự xuất hiện trong ngày."
            )}
          </SheetDescription>
        </SheetHeader>
        <dl className="divide-y px-4 pb-6">
          {keys.map((key) => (
            <div key={key} className="py-3" data-glossary={key}>
              <dt className="flex items-center gap-2 font-semibold">
                {GLOSSARY[key].term}
                {freshAtOpen.includes(key) && <span className="rounded-sm bg-selected px-1.5 py-0.5 text-xs font-medium text-brand-800">Mới</span>}
              </dt>
              <dd className="mt-0.5 text-sm">{GLOSSARY[key].text}</dd>
              {key === "boolean" && (
                <dd className="mt-2">
                  <table className="w-full text-sm">
                    <tbody className="divide-y">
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

/** A glossary term in step text: dotted underline, definition on hover/focus (tooltip) or tap (popover). */
export function Term({ k, children, className }: { k: TermKey; children?: ReactNode; className?: string }) {
  const t = GLOSSARY[k]
  const label = children ?? t.short
  const trigger = (
    <button type="button" className={cn("term rounded-sm text-inherit", className)} data-term={k} aria-label={`${typeof label === "string" ? label : t.short}, xem giải thích`}>
      {label}
    </button>
  )
  const body = (
    <>
      <span className="block font-semibold">{t.term}</span>
      {t.text}
    </>
  )
  if (canHover())
    return (
      <Tooltip>
        <TooltipTrigger asChild>{trigger}</TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4} className="max-w-xs text-left text-[13px] font-normal leading-snug">
          {body}
        </TooltipContent>
      </Tooltip>
    )
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side="bottom"
          sideOffset={4}
          collisionPadding={12}
          className="z-50 max-w-[min(20rem,calc(100vw-1.5rem))] rounded-md border bg-card px-3 py-2 text-[13px] font-normal leading-snug shadow-pop"
        >
          {body}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/** Renders "[label](termKey)" markup as <Term>; each term is underlined only on its first occurrence. */
export function RichText({ text, seen }: { text: string; seen?: Set<string> }) {
  const parts: ReactNode[] = []
  const re = /\[([^\]]+)\]\((\w+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  const used = seen ?? new Set<string>()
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
