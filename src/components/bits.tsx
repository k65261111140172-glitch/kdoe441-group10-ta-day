import { CircleCheck, CircleMinus, CircleX } from "lucide-react"
import type { ReactNode } from "react"
import { FACTS, type FactKey } from "@/content/facts"
import { GLOSSARY, type TermKey } from "@/content/glossary"
import { characterAvatar } from "@/lib/avatar"
import { cn } from "@/lib/utils"

/** Small label naming one of the 6 course components (sentence case, secondary). */
export function CourseLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("text-sm font-medium text-muted-foreground", className)}>{children}</div>
}

/** Marks hypothetical (made-up) numbers. Neutral: it is information, not a warning. */
export function HypoBadge({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground", className)}>
      {children ?? "Dữ liệu giả định"}
    </span>
  )
}

/** A real-world fact with its source (from content/facts.ts only). */
export function FactChip({ k, className }: { k: FactKey; className?: string }) {
  const f = FACTS[k]
  return (
    <figure className={cn("border-l-2 border-primary pl-3 text-sm", className)}>
      <div className="text-xs font-medium text-primary">Thực tế nghề</div>
      <blockquote className="mt-0.5">{f.text}</blockquote>
      <figcaption className="text-xs text-muted-foreground">Nguồn: {f.source}</figcaption>
    </figure>
  )
}

/** Plain explanation of an HR term, shown the first time the term appears. */
export function TermNote({ k, className, children }: { k: TermKey; className?: string; children?: ReactNode }) {
  const t = GLOSSARY[k]
  return (
    <div className={cn("text-sm text-muted-foreground", className)} data-term={k}>
      <span className="font-medium text-foreground">{t.term}:</span> {t.text}
      {children}
    </div>
  )
}

const QUALITY_LABEL = { good: "Tốt", ok: "Tạm được", bad: "Chưa tốt" } as const

export function QualityIcon({ q, className }: { q: "good" | "ok" | "bad" | boolean; className?: string }) {
  const v = q === true ? "good" : q === false ? "bad" : q
  const label = QUALITY_LABEL[v]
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
  return (
    <img
      src={characterAvatar(seed, bg)}
      alt={`Ảnh đại diện minh họa của ${name}`}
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
  const whyVisible = revealed && why && (selected || showWhy || result === "good")
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "flex w-full items-start gap-3 rounded-md border bg-card px-3.5 py-3 text-left text-base transition-colors duration-150",
        "enabled:hover:border-strong enabled:hover:bg-hover disabled:cursor-default",
        selected && "border-primary bg-selected enabled:hover:border-primary enabled:hover:bg-selected",
        revealed && !selected && "text-muted-foreground",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-4.5 shrink-0 items-center justify-center border border-strong bg-card",
          multi ? "rounded-sm" : "rounded-full",
          selected && "border-primary bg-primary",
        )}
      >
        {selected && (multi ? <CheckMark /> : <span className="size-1.5 rounded-full bg-white" />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{children}</span>
        {whyVisible && <span className="mt-1 block text-sm text-muted-foreground">{why}</span>}
      </span>
      {revealed && <QualityIcon q={result!} />}
    </button>
  )
}

function CheckMark() {
  return (
    <svg viewBox="0 0 12 12" className="size-3 text-white" aria-hidden>
      <path d="M2.5 6.5l2.2 2.2 4.8-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Small status/tag. Use only where it carries information. */
export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground", className)}>
      {children}
    </span>
  )
}

/** Section heading used inside steps instead of wrapping every block in a card. */
export function SectionTitle({ children, aside, className }: { children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1", className)}>
      <h2 className="text-lg font-semibold">{children}</h2>
      {aside && <div className="text-sm text-muted-foreground">{aside}</div>}
    </div>
  )
}
