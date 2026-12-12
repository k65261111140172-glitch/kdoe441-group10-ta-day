import { ArrowLeft, ArrowRight, ChevronDown, Info } from "lucide-react"
import { motion } from "motion/react"
import { useState, type ReactNode } from "react"
import { COURSE_LABELS, NAV_STEPS, STEPS, prevReviewable, type StageKey } from "@/content/steps"
import type { Criterion } from "@/content/types"
import type { FactKey } from "@/content/facts"
import { useGame } from "@/game/store"
import { Button } from "@/components/ui/button"
import { RichText } from "@/components/glossary"
import { gotoStage } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { FactChip, QualityIcon } from "./bits"

/** Label for the button that returns from review mode to the step in progress. */
export function continueLabel(stage: StageKey) {
  const i = NAV_STEPS.findIndex((n) => n.stage === stage)
  if (i >= 0) return `Tiếp tục bước ${i + 1}: ${NAV_STEPS[i].label}`
  if (stage === "reflection") return "Tiếp tục: Suy ngẫm"
  if (stage === "posttest") return "Tiếp tục: Kiểm tra sau"
  if (stage === "done") return "Tiếp tục: Kết quả"
  return "Tiếp tục"
}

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

        <header className="mb-4">
          <h1 className="text-xl">
            <RichText text={meta.title} seen={seen} />
          </h1>
          {(meta.instruction || meta.brief) && (
            <p className="mt-0.5">
              {meta.instruction && <RichText text={meta.instruction} seen={seen} />}
              {meta.brief && (
                <button
                  type="button"
                  onClick={() => setOpen(!open)}
                  aria-expanded={open}
                  aria-controls={`brief-${stage}`}
                  className="ml-2 inline-flex items-center gap-0.5 rounded-sm text-sm font-medium text-primary hover:underline"
                >
                  {open ? "Thu gọn" : "Xem thêm"}
                  <ChevronDown className={cn("size-3.5 transition-transform duration-150", open && "rotate-180")} aria-hidden />
                </button>
              )}
            </p>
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
        {prev ? (
          <button type="button" onClick={() => gotoStage(prev)} className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary hover:bg-hover" data-back>
            <ArrowLeft className="size-4" aria-hidden /> Quay lại
          </button>
        ) : (
          <span />
        )}
        {review && session ? (
          <Button onClick={() => gotoStage(session.stage)} className="gap-1.5" data-continue>
            {continueLabel(session.stage)} <ArrowRight className="size-4" aria-hidden />
          </Button>
        ) : (
          primary
        )}
      </nav>
    </div>
  )
}

/** Primary "go to next step" button used in step footers. */
export function NextButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Button onClick={onClick} disabled={disabled} className="gap-1.5" data-next>
      {label} <ArrowRight className="size-4" aria-hidden />
    </Button>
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
