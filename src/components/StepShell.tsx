import { ArrowLeft, ArrowRight, Check, ChevronDown, Info } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react"
import { playSfx } from "@/lib/sound"
import { COURSE_LABELS, STEPS, enterLabel, forwardFrom, prevReviewable, type StageKey } from "@/content/steps"
import type { Criterion } from "@/content/types"
import type { FactKey } from "@/content/facts"
import { useGame } from "@/game/store"
import { Button } from "@/components/ui/button"
import { RichText } from "@/components/glossary"
import { gotoStage } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { FactChip, QualityIcon } from "./bits"


/**
 * Every step: title + one instruction line ("Xem thêm" opens the brief), the
 * task area, and a footer that sticks to the bottom of the window with
 * "Quay lại" on the left and the primary action on the right.
 */
export function StepShell({
  stage,
  children,
  aside,
  primary,
  asideFirst = true,
  asideWidth = 320,
  wide,
  task,
  result,
  bare,
  back,
}: {
  stage: StageKey
  /** on narrow screens, show the aside above the main column */
  asideFirst?: boolean
  asideWidth?: number
  /** use the full 7xl container (kanban, two-column composers) */
  wide?: boolean
  children: ReactNode
  aside?: ReactNode
  /** the step's main action, shown bottom-right */
  primary?: ReactNode
  /** the single "do this now" anchor (teal card under the title); defaults to the step's instruction */
  task?: ReactNode
  /** replaces the teal task card after the step's action is done (e.g. the candidate's reply) */
  result?: ReactNode
  /** no title or task card: the screen draws its own heading (report, results) */
  bare?: boolean
  /** replaces "Quay lại bước trước" bottom-left (e.g. previous question inside a test) */
  back?: ReactNode
}) {
  const meta = STEPS[stage]
  const { session, review } = useGame()
  const [open, setOpen] = useState(false)
  const prev = prevReviewable(stage)
  const seen = new Set<string>()

  return (
    <div className={cn("mx-auto flex min-h-[calc(100dvh-var(--topbar))] flex-col px-4", wide ? "max-w-7xl" : "max-w-6xl")}>
      <div className="flex-1 pb-6 pt-4">
        {review && (
          <div className="mb-3 flex items-center gap-2 rounded-md border bg-subtle px-3 py-2 text-sm" role="status">
            <Info className="size-4 shrink-0" aria-hidden />
            <span>Bạn đang xem lại bước này. Lựa chọn đã được ghi nhận.</span>
          </div>
        )}

        {bare ? (
          <h1 className="sr-only">
            <RichText text={meta.title} seen={seen} />
          </h1>
        ) : (
        <header className="mb-4">
          <h1 className="text-xl">
            <RichText text={meta.title} seen={seen} />
          </h1>
          {result && !review ? (
            <div className="mt-2">{result}</div>
          ) : (task || meta.instruction || meta.brief) && (
            <div
              className={cn(
                "mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1",
                !review && "rounded-md border border-brand-200 border-l-[3px] border-l-primary bg-brand-50 py-2 pl-3 pr-2",
              )}
              data-anchor={review ? undefined : ""}
            >
              <div className="min-w-0 text-[15px] leading-snug">{task ?? (meta.instruction && <RichText text={meta.instruction} seen={seen} />)}</div>
              {meta.brief && (
                <button
                  type="button"
                  onClick={() => setOpen(!open)}
                  aria-expanded={open}
                  aria-controls={`brief-${stage}`}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-sm text-sm font-medium text-primary hover:underline"
                >
                  {open ? "Thu gọn" : "Xem bối cảnh"}
                  <ChevronDown className={cn("size-3.5 transition-transform duration-150", open && "rotate-180")} aria-hidden />
                </button>
              )}
            </div>
          )}
          {meta.brief && open && (
            <dl id={`brief-${stage}`} className="mt-2 grid gap-x-6 gap-y-1.5 rounded-md border bg-card px-3 py-2.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold">{COURSE_LABELS.context}</dt>
                <dd>{meta.brief.context}</dd>
              </div>
              <div>
                <dt className="font-semibold">{COURSE_LABELS.task}</dt>
                <dd>{meta.brief.task}</dd>
              </div>
              <div>
                <dt className="font-semibold">{COURSE_LABELS.input}</dt>
                <dd>{meta.brief.input.join(", ")}</dd>
              </div>
              <div>
                <dt className="font-semibold">{COURSE_LABELS.output}</dt>
                <dd>{meta.brief.output}</dd>
              </div>
            </dl>
          )}
        </header>
        )}

        {aside ? (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5" style={{ ["--aside" as string]: `${asideWidth}px` }}>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_var(--aside)]">
              <div className="min-w-0">{children}</div>
              <aside className={cn("min-w-0 space-y-4", asideFirst && "order-first lg:order-none")}>{aside}</aside>
            </div>
          </div>
        ) : (
          children
        )}
      </div>

      <nav aria-label="Điều hướng bước" className="sticky bottom-0 z-30 -mx-4 flex min-h-14 items-center justify-between gap-3 border-t bg-card px-4 py-2">
        {back && !review ? (
          back
        ) : prev ? (
          <button
            type="button"
            onClick={() => gotoStage(prev)}
            className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary hover:bg-hover"
            data-back
          >
            <ArrowLeft className="size-4" aria-hidden /> Quay lại
          </button>
        ) : (
          <span />
        )}
        {review && session ? (
          <Button onClick={() => gotoStage(forwardFrom(stage, session.stage))} className="gap-1.5" data-continue>
            {enterLabel(forwardFrom(stage, session.stage))} <ArrowRight className="size-4" aria-hidden />
          </Button>
        ) : (
          primary
        )}
      </nav>
    </div>
  )
}

/**
 * Primary action. When disabled it always says why, in dark text beside it (`reason`);
 * with `onReason` the reason is a link that takes the player to what is missing.
 */
export function NextButton({
  label,
  onClick,
  disabled,
  reason,
  onReason,
  arrow = true,
  icon,
  align = "end",
  className,
  ...rest
}: {
  label: ReactNode
  onClick: () => void
  disabled?: boolean
  reason?: string
  onReason?: () => void
  arrow?: boolean
  icon?: ReactNode
  /** "start": button first, reason to its right (for buttons inside the task area) */
  align?: "start" | "end"
} & Omit<ComponentProps<"button">, "onClick" | "disabled">) {
  const id = useId()
  const why = disabled && reason
  const hint =
    why &&
    (onReason ? (
      <button type="button" id={id} onClick={onReason} className="text-left text-sm font-medium underline decoration-dotted underline-offset-4 hover:text-primary" data-reason-hint>
        {reason}
      </button>
    ) : (
      <span id={id} className="text-sm font-medium" data-reason-hint>
        {reason}
      </span>
    ))
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", align === "end" ? "justify-end" : "justify-start")}>
      {align === "end" && hint}
      <Button onClick={onClick} disabled={disabled} aria-describedby={why ? id : undefined} className={cn("gap-1.5", className)} data-next {...rest}>
        {icon}
        {label} {arrow && <ArrowRight className="size-4" aria-hidden />}
      </Button>
      {align === "start" && hint}
    </div>
  )
}

/** "Bước 1/3" + the instruction, for the task card. `done` turns the number into a teal check. */
export function Task({ n, done, children }: { n?: string; done?: boolean; children: ReactNode }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      {n && (
        <span className="num inline-flex items-center gap-1 text-sm font-semibold text-brand-800">
          {done && <Check className="size-3.5 self-center" aria-hidden />}
          {n}
        </span>
      )}
      <strong className="font-semibold">{typeof children === "string" ? <RichText text={children} /> : children}</strong>
    </span>
  )
}

/** Feedback after a step: what came out (max 2 sentences), the criteria, and the real-world facts. */
export function FeedbackPanel({
  headline,
  output,
  criteria,
  facts = [],
  children,
}: {
  headline: string
  output?: ReactNode
  criteria: Criterion[]
  facts?: FactKey[]
  children?: ReactNode
}) {
  const met = criteria.filter((c) => c.met).length
  const { review } = useGame()
  useEffect(() => {
    if (!review) playSfx("success")
  }, [review])
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      aria-live="polite"
      className="mt-5 rounded-lg border bg-card"
      id="feedback"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-base">{headline}</h2>
        <span className="num text-sm">
          <span className="font-semibold">
            {met}/{criteria.length}
          </span>{" "}
          tiêu chí đạt
        </span>
      </div>
      <div className="grid gap-5 p-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {output && <div>{output}</div>}
          {children}
          {facts.map((f) => (
            <FactChip key={f} k={f} />
          ))}
        </div>
        <div className="min-w-0">
          <h3 className="mb-1.5 text-sm font-semibold">{COURSE_LABELS.feedback}</h3>
          <ul className="space-y-1.5">
            {criteria.map((c) => (
              <li key={c.label} className="flex gap-2">
                <QualityIcon q={c.met} className="mt-0.5 size-4.5" />
                <div className="leading-snug">
                  {c.label}
                  {c.note && !c.met && <div className="text-[13px]">{c.note}</div>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.section>
  )
}

export function scrollToFeedback() {
  setTimeout(() => document.getElementById("feedback")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80)
}
