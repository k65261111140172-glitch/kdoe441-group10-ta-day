import { BookOpenCheck, CircleCheck, CircleMinus, CircleX, FlaskConical } from "lucide-react"
import type { ReactNode } from "react"
import { FACTS, type FactKey } from "@/content/facts"
import { characterAvatar } from "@/lib/avatar"
import { cn } from "@/lib/utils"

/** Small label naming one of the 6 course components. */
export function CourseLabel({ children, icon, className }: { children: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary",
        className,
      )}
    >
      {icon}
      {children}
    </div>
  )
}

export function HypoBadge({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-highlight/40 bg-highlight-soft/60 px-2 py-0.5 text-[11px] font-medium text-highlight-foreground",
        className,
      )}
      title="Dữ liệu giả định cho bài tập"
    >
      <FlaskConical className="size-3" aria-hidden />
      {children ?? "Dữ liệu giả định cho bài tập"}
    </span>
  )
}

export function FactChip({ k, className }: { k: FactKey; className?: string }) {
  const f = FACTS[k]
  return (
    <figure className={cn("rounded-lg border border-primary/15 bg-secondary/60 p-3 text-sm", className)}>
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
        <BookOpenCheck className="size-3.5" aria-hidden /> Thực tế nghề
      </div>
      <blockquote className="text-foreground">{f.text}</blockquote>
      <figcaption className="mt-1 text-xs text-muted-foreground">Nguồn: {f.source}</figcaption>
    </figure>
  )
}

export function QualityIcon({ q, className }: { q: "good" | "ok" | "bad" | boolean; className?: string }) {
  const v = q === true ? "good" : q === false ? "bad" : q
  if (v === "good") return <CircleCheck className={cn("size-5 shrink-0 text-success", className)} aria-label="Tốt" />
  if (v === "ok") return <CircleMinus className={cn("size-5 shrink-0 text-highlight", className)} aria-label="Tạm được" />
  return <CircleX className={cn("size-5 shrink-0 text-destructive", className)} aria-label="Chưa tốt" />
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
      className={cn("shrink-0 rounded-full ring-2 ring-white", className)}
      style={{ width: size, height: size }}
    />
  )
}

/** Selectable option card (checkbox or radio semantics), keyboard accessible. */
export function OptionCard({
  selected,
  onToggle,
  disabled,
  multi,
  children,
  result,
  why,
  className,
}: {
  selected: boolean
  onToggle: () => void
  disabled?: boolean
  multi?: boolean
  children: ReactNode
  result?: "good" | "ok" | "bad"
  why?: string
  className?: string
}) {
  const revealed = result !== undefined
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "group flex w-full items-start gap-3 rounded-xl border bg-card p-3.5 text-left text-[15px] shadow-soft transition-all",
        "hover:border-primary/40 hover:shadow-lifted disabled:cursor-default disabled:hover:shadow-soft",
        selected && "border-primary bg-accent ring-1 ring-primary",
        revealed && !selected && "opacity-70",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 border-input bg-white transition-colors",
          multi ? "rounded-md" : "rounded-full",
          selected && "border-primary bg-primary",
        )}
      >
        {selected && (multi ? <CheckMark /> : <span className="size-2 rounded-full bg-white" />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{children}</span>
        {revealed && why && (selected || result === "good") && <span className="mt-1.5 block text-sm text-muted-foreground">{why}</span>}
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

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground", className)}>
      {children}
    </span>
  )
}
