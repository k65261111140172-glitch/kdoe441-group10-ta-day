import { CircleCheck, CircleMinus, CircleX } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { FACTS, type FactKey } from "@/content/facts"
import { characterAvatar } from "@/lib/avatar"
import { cn } from "@/lib/utils"
import { useT } from "@/i18n"

/** Marks hypothetical (made-up) numbers. Neutral: it is information, not a warning. */
export function HypoBadge({ className, children }: { className?: string; children?: ReactNode }) {
  const t = useT().shell.bits
  return (
    <span className={cn("inline-flex items-center rounded-sm bg-muted px-1.5 py-0.5 text-xs", className)}>
      {children ?? t.hypothetical}
    </span>
  )
}

/** A real-world fact with its source (from content/facts.ts only). */
export function FactChip({ k, className }: { k: FactKey; className?: string }) {
  const f = FACTS[k]
  const t = useT().shell.bits
  return (
    <figure className={cn("rounded-r-md border-l-4 border-tangerine bg-brand-50 py-1.5 pl-3 pr-2 text-sm", className)}>
      <blockquote>
        <span className="font-display font-extrabold">{t.fact}</span>
        {f.text}
      </blockquote>
      <figcaption className="text-[13px]">
        {t.source} {f.source}
      </figcaption>
    </figure>
  )
}

export function QualityIcon({ q, className }: { q: "good" | "ok" | "bad" | boolean; className?: string }) {
  const v = q === true ? "good" : q === false ? "bad" : q
  const label = useT().shell.bits.quality[v]
  if (v === "good") return <CircleCheck className={cn("size-5 shrink-0 text-success", className)} aria-label={label} role="img" />
  if (v === "ok") return <CircleMinus className={cn("size-5 shrink-0 text-accent-600", className)} aria-label={label} role="img" />
  return <CircleX className={cn("size-5 shrink-0 text-destructive", className)} aria-label={label} role="img" />
}

export function PersonAvatar({
  seed,
  bg = "teal",
  name,
  size = 40,
  className,
}: {
  seed: string
  bg?: "teal" | "amber"
  name: string
  size?: number
  className?: string
}) {
  const t = useT().shell.bits
  return (
    <img
      src={characterAvatar(seed, bg)}
      alt={t.avatarAlt(name)}
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full", className)}
      style={{ width: size, height: size }}
    />
  )
}

/** Selectable option row (checkbox or radio semantics), keyboard accessible. */
export function OptionCard({
  selected,
  onToggle,
  disabled,
  multi,
  children,
  result,
  why,
  showWhy,
  className,
}: {
  selected: boolean
  onToggle: () => void
  disabled?: boolean
  multi?: boolean
  children: ReactNode
  result?: "good" | "ok" | "bad"
  why?: string
  /** force the explanation even when not selected */
  showWhy?: boolean
  className?: string
}) {
  const revealed = result !== undefined
  const whyVisible = revealed && why && (selected || showWhy)
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "flex w-full items-start gap-3 rounded-[12px] border-2 border-soft-line bg-card px-3 py-2.5 text-left transition-colors duration-150",
        "enabled:hover:border-ink enabled:hover:bg-hover disabled:cursor-default",
        selected && "border-ink bg-selected shadow-sticker-sm enabled:hover:border-ink enabled:hover:bg-selected",
        revealed && !selected && "",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 border-ink bg-card",
          multi ? "rounded-[5px]" : "rounded-full",
          selected && "bg-tangerine",
        )}
      >
        {selected && (multi ? <CheckMark /> : <span className="size-2 rounded-full bg-ink" />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{children}</span>
        {whyVisible && <span className="mt-1 block text-[13px]">{why}</span>}
      </span>
      {revealed && <QualityIcon q={result!} />}
    </button>
  )
}

function CheckMark() {
  return (
    <svg viewBox="0 0 12 12" className="size-3 text-ink" aria-hidden>
      <path d="M2.5 6.5l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * v1.8.2: one sentence above a decision's options, at most 20 words: what is happening and what is at stake.
 * Not counted in the 60-word limit (like the options and the term cards).
 */
export function Situation({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("situation", className)} data-situation>
      {children}
    </p>
  )
}

/** Small status/tag. Use only where it carries information. */
export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs font-medium", className)}>
      {children}
    </span>
  )
}

/** Section heading used inside steps instead of wrapping every block in a card. */
export function SectionTitle({ children, aside, className }: { children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1", className)}>
      <h2 className="text-lg">{children}</h2>
      {aside && <div className="text-sm">{aside}</div>}
    </div>
  )
}

/**
 * v1.8 document frame: a white card with a peach bar ("📄 CV ứng viên", "✉️ Email offer") around a
 * `.paper` sheet. Text inside the paper is the document itself: it is not counted in the screen's
 * word limit and glossary terms in it are only highlighted, never auto-opened.
 */
export function DocFrame({ label, actions, children, className, paper = true, ...rest }: { label: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; paper?: boolean } & Omit<ComponentProps<"section">, "children">) {
  return (
    <section className={cn("doc-frame", className)} {...rest}>
      <div className="doc-frame__bar">
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {actions}
      </div>
      <div className="doc-frame__body">{paper ? <div className="paper" data-paper>{children}</div> : children}</div>
    </section>
  )
}
