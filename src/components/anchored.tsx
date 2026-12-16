import { Popover as PopoverPrimitive } from "radix-ui"
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode, type RefObject } from "react"
import { cn } from "@/lib/utils"

/*
 * v1.8.3 one popup for the whole game: <AnchoredCard>.
 * - It is anchored to the element it explains (the term, the meter, the button), never to the sentence or the block.
 *   Its arrow tip sits under the horizontal centre of that element; Radix (Floating UI) flips and shifts it to stay on
 *   screen and recomputes on scroll and resize.
 * - While it is open, its target gets a 2 px tangerine ring ([data-card-target]), so it is clear what the card is about
 *   even when the card had to shift.
 * - One card at a time. A card the player opens ("user": tap, hover, focus) closes the previous one. Cards the game opens
 *   by itself ("auto": a new term, a meter met for the first time) wait while a player card is open and come back after.
 *   A "hint" (the one-time HUD hint) is the quietest: it shows only when no other card is open.
 * - It never covers the main button of the "LÀM TIẾP" block: if it does, it moves to the other side of its target.
 */

type Kind = "user" | "auto" | "hint"

function store<T>(initial: T) {
  let value = initial
  const subs = new Set<() => void>()
  return {
    get: () => value,
    set: (v: T) => {
      if (Object.is(v, value)) return
      value = v
      subs.forEach((f) => f())
    },
    sub: (f: () => void) => {
      subs.add(f)
      return () => {
        subs.delete(f)
      }
    },
  }
}

/** The card the player opened, if any (only one at a time). */
const userCard = store<string | null>(null)
/** Auto cards that want to be open right now (a queue of one per slot; the hint waits for all of them). */
const autoCards = store<string[]>([])

/** Close whichever card the player has open (for example before a modal opens). */
export const closeUserCard = () => userCard.set(null)

const MAIN_BUTTON = ".is-focus .btn-sys"

/** Cards open on each target (a hint and a meter card can share one), so closing one never removes the other's ring. */
const rings = new WeakMap<Element, number>()
function ring(el: Element, d: 1 | -1) {
  const n = Math.max(0, (rings.get(el) ?? 0) + d)
  rings.set(el, n)
  if (n) el.setAttribute("data-card-target", "")
  else el.removeAttribute("data-card-target")
}

function overlap(a: DOMRect, b: DOMRect) {
  const x = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return x > 0 && y > 0 ? x * y : 0
}

export interface AnchoredCardProps {
  /** unique per card, for "one card at a time" */
  id: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** the element the card explains */
  anchorRef: RefObject<HTMLElement | null>
  kind?: Kind
  side?: "top" | "bottom"
  /** move focus into the card when it opens (settings panels); explanation cards never take focus */
  autoFocus?: boolean
  className?: string
  children: ReactNode
  contentRef?: RefObject<HTMLDivElement | null>
  contentProps?: Omit<ComponentProps<typeof PopoverPrimitive.Content>, "children" | "className" | "side" | "ref"> & Record<`data-${string}`, unknown>
}

export function AnchoredCard({ id, open, onOpenChange, anchorRef, kind = "user", side = "bottom", autoFocus, className, children, contentRef, contentProps }: AnchoredCardProps) {
  const user = useSyncExternalStore(userCard.sub, userCard.get)
  const autos = useSyncExternalStore(autoCards.sub, autoCards.get)
  const latest = useRef(onOpenChange)
  latest.current = onOpenChange

  // one player card at a time: opening this one closes the previous one
  useEffect(() => {
    if (kind !== "user") return
    if (open) userCard.set(id)
    else if (userCard.get() === id) userCard.set(null)
  }, [open, id, kind])
  useEffect(() => {
    if (kind === "user" && open && user !== null && user !== id) latest.current(false)
  }, [user, open, id, kind])
  useEffect(
    () => () => {
      if (userCard.get() === id) userCard.set(null)
    },
    [id],
  )
  // auto cards register while they want to be open (the hint waits for them)
  useEffect(() => {
    if (kind !== "auto" || !open) return
    autoCards.set([...autoCards.get().filter((x) => x !== id), id])
    return () => autoCards.set(autoCards.get().filter((x) => x !== id))
  }, [open, id, kind])

  const shown = open && (kind === "user" || (user === null && (kind === "auto" || autos.length === 0)))

  // the ring on the target while the card is open
  useEffect(() => {
    const el = anchorRef.current
    if (!shown || !el) return
    ring(el, 1)
    return () => ring(el, -1)
  }, [shown, anchorRef])

  // never cover the main button: try the other side once per opening
  const [flip, setFlip] = useState(false)
  const tried = useRef(false)
  const inner = useRef<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    if (!shown) {
      setFlip(false)
      tried.current = false
    }
  }, [shown])
  useEffect(() => {
    if (!shown) return
    let raf = 0
    const check = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const card = inner.current?.getBoundingClientRect()
        if (!card || !card.width || tried.current) return
        for (const b of document.querySelectorAll<HTMLElement>(MAIN_BUTTON)) {
          if (!b.getClientRects().length || anchorRef.current?.closest(".is-focus") !== b.closest(".is-focus")) continue
          if (overlap(card, b.getBoundingClientRect()) > 0) {
            tried.current = true
            setFlip(true)
            return
          }
        }
      })
    }
    const t = setTimeout(check, 60)
    window.addEventListener("scroll", check, true)
    window.addEventListener("resize", check)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", check, true)
      window.removeEventListener("resize", check)
    }
  }, [shown, anchorRef])

  const actualSide = flip ? (side === "bottom" ? "top" : "bottom") : side

  return (
    <PopoverPrimitive.Root open={shown} onOpenChange={(o) => onOpenChange(o)}>
      <PopoverPrimitive.Anchor virtualRef={anchorRef as RefObject<HTMLElement>} />
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          {...contentProps}
          ref={(el) => {
            inner.current = el
            if (contentRef) contentRef.current = el
          }}
          side={actualSide}
          align="center"
          sideOffset={10}
          collisionPadding={8}
          arrowPadding={10}
          sticky="partial"
          hideWhenDetached
          className={cn("anchored-card z-50", className)}
          onOpenAutoFocus={(e) => {
            if (!autoFocus) e.preventDefault()
            contentProps?.onOpenAutoFocus?.(e)
          }}
          onCloseAutoFocus={(e) => {
            if (!autoFocus) e.preventDefault()
            contentProps?.onCloseAutoFocus?.(e)
          }}
          // a tap on the target itself is its own toggle, not "outside"
          onInteractOutside={(e) => {
            if (anchorRef.current?.contains(e.target as Node)) e.preventDefault()
            contentProps?.onInteractOutside?.(e)
          }}
          // cards the game opened stay while a keyboard player moves on (Esc or a tap elsewhere closes them)
          onFocusOutside={(e) => {
            if (kind !== "user") e.preventDefault()
            contentProps?.onFocusOutside?.(e)
          }}
          data-anchored-card={id}
          data-card-kind={kind}
        >
          {children}
          <PopoverPrimitive.Arrow asChild width={18} height={10}>
            <svg viewBox="0 0 18 10" className="anchored-card__arrow" data-card-arrow aria-hidden>
              <path d="M0 0 L9 9 L18 0 Z" className="anchored-card__arrow-fill" />
              <path d="M0 0 L9 9 L18 0" className="anchored-card__arrow-line" />
            </svg>
          </PopoverPrimitive.Arrow>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches

/**
 * Open and close behaviour shared by explanation cards: hover (mouse) opens after a short delay and leaving closes it,
 * a tap or click pins it open, keyboard focus opens it (focus stays on the target), Esc closes it.
 */
export function useHoverCard({ delayIn = 160, delayOut = 220, focusOpens = true } = {}) {
  const [open, setOpen] = useState(false)
  const pinned = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Esc hands focus back to the target; that focus must not open the card again
  const quiet = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  const close = () => {
    pinned.current = false
    clearTimeout(timer.current)
    setOpen(false)
  }
  const out = () => {
    if (pinned.current) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), delayOut)
  }
  const target = {
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || !canHover()) return
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setOpen(true), delayIn)
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") out()
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (quiet.current) quiet.current = false
      else if (focusOpens && e.currentTarget.matches(":focus-visible")) setOpen(true)
    },
    onClick: () => {
      clearTimeout(timer.current)
      if (pinned.current && open) return close()
      pinned.current = true
      setOpen(true)
    },
  }
  const card = {
    onPointerEnter: () => clearTimeout(timer.current),
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") out()
    },
  }
  return {
    open,
    setOpen: (o: boolean) => (o ? setOpen(true) : close()),
    close,
    pinned,
    quiet,
    target,
    card,
  }
}
