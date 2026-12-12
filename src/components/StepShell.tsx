import { ArrowLeft, ArrowRight, ChevronDown, Info } from "lucide-react"
import { motion } from "motion/react"
import { useState, type ReactNode } from "react"
import { GLOSSARY } from "@/content/glossary"
import { COURSE_LABELS, NAV_STEPS, STEPS, prevReviewable, type StageKey } from "@/content/steps"
import type { Criterion } from "@/content/types"
import type { FactKey } from "@/content/facts"
import { clockLabel, useGame } from "@/game/store"
import { Button } from "@/components/ui/button"
import { gotoStage } from "@/lib/nav"
import { cn } from "@/lib/utils"
import { CourseLabel, FactChip, QualityIcon } from "./bits"

/** Label for the button that returns from review mode to the step in progress. */
export function continueLabel(stage: StageKey) {
  const i = NAV_STEPS.findIndex((n) => n.stage === stage)
  if (i >= 0) return `Tiếp tục bước ${i + 1}: ${NAV_STEPS[i].label}`
  if (stage === "reflection") return "Tiếp tục: Suy ngẫm"
  if (stage === "posttest") return "Tiếp tục: Kiểm tra sau"
  if (stage === "done") return "Tiếp tục: Kết quả"
  return "Tiếp tục"
}

export function StepShell({
  stage,
  children,
  aside,
  primary,
  asideFirst = true,
}: {
  stage: StageKey
  /** on narrow screens, show the aside above the main column */
  asideFirst?: boolean
  children: ReactNode
  aside?: ReactNode
  /** the step's main action, shown bottom-right (e.g. "Sang bước Sourcing") */
  primary?: ReactNode
}) {
  const meta = STEPS[stage]
  const { session, clockExtra, review } = useGame()
  const [open, setOpen] = useState(false)
  const prev = prevReviewable(stage)
  const lead = meta.lead ? ("term" in meta.lead ? GLOSSARY[meta.lead.term].text : meta.lead.text) : undefined
  const leadTerm = meta.lead && "term" in meta.lead ? GLOSSARY[meta.lead.term].term : undefined

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:pt-8">
      {review && (
        <div className="mb-5 flex items-start gap-2.5 rounded-md border bg-subtle px-3.5 py-2.5 text-sm" role="status">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span>Bạn đang xem lại bước này. Lựa chọn đã được ghi nhận.</span>
        </div>
      )}

      <header className="mb-5 max-w-3xl">
        <div className="text-sm text-muted-foreground">
          <span className="num font-medium text-accent-600">{clockLabel(stage, clockExtra)}</span>
          {meta.progress ? (
            <>
              {" "}
              · Bước <span className="num">{meta.progress}</span>/7 · {meta.tool}
            </>
          ) : meta.tool ? (
            <> · {meta.tool}</>
          ) : null}
        </div>
        <h1 className="mt-1 text-2xl">{meta.title}</h1>
        {lead && (
          <p className="mt-1.5 text-base text-muted-foreground" data-term={"term" in (meta.lead ?? {}) ? (meta.lead as { term: string }).term : undefined}>
            {leadTerm && <span className="font-medium text-foreground">{leadTerm}: </span>}
            {lead}
          </p>
        )}
      </header>

      {meta.brief && (
        <section aria-label="Thông tin nhiệm vụ" className="mb-6 rounded-lg border bg-card">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-left text-sm hover:bg-hover sm:px-5"
          >
            <span>
              <span className="font-medium">Brief của bước này</span>
{!open && <span className="text-muted-foreground"> · bối cảnh, nhiệm vụ, dữ liệu đầu vào, kết quả</span>}
            </span>
            <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden />
          </button>
          {open && (
            <div className="grid gap-x-6 gap-y-4 border-t px-4 py-4 sm:px-5 md:grid-cols-2">
              <div>
                <CourseLabel>{COURSE_LABELS.context}</CourseLabel>
                <p className="mt-0.5">{meta.brief.context}</p>
              </div>
              <div>
                <CourseLabel>{COURSE_LABELS.task}</CourseLabel>
                <p className="mt-0.5">{meta.brief.task}</p>
              </div>
              <div>
                <CourseLabel>{COURSE_LABELS.input}</CourseLabel>
                <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                  {meta.brief.input.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
              <div>
                <CourseLabel>{COURSE_LABELS.output}</CourseLabel>
                <p className="mt-0.5">{meta.brief.output}</p>
              </div>
            </div>
          )}
        </section>
      )}

      {aside ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">{children}</div>
          <aside className={cn("min-w-0 space-y-5", asideFirst && "order-first lg:order-none")}>{aside}</aside>
        </div>
      ) : (
        children
      )}

      <nav aria-label="Điều hướng bước" className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        {prev ? (
          <button
            type="button"
            onClick={() => gotoStage(prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary hover:bg-hover"
          >
            <ArrowLeft className="size-4" aria-hidden /> Quay lại bước trước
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
      className="mt-6 rounded-lg border bg-card"
      id="feedback"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-3.5">
        <h2 className="text-lg">{headline}</h2>
        <span className="num text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {met}/{criteria.length}
          </span>{" "}
          tiêu chí đạt
        </span>
      </div>
      <div className="grid gap-6 p-5 md:grid-cols-2">
        <div className="min-w-0 space-y-4">
          {output && (
            <div>
              <CourseLabel>{COURSE_LABELS.output}</CourseLabel>
              <div className="mt-1.5">{output}</div>
            </div>
          )}
          {children}
        </div>
        <div className="min-w-0 space-y-4">
          <div>
            <CourseLabel>{COURSE_LABELS.feedback}</CourseLabel>
            <ul className="mt-1.5 space-y-2">
              {criteria.map((c) => (
                <li key={c.label} className="flex gap-2.5">
                  <QualityIcon q={c.met} className="mt-0.5" />
                  <div>
                    <div className="leading-snug">{c.label}</div>
                    {c.note && !c.met && <div className="text-sm text-muted-foreground">{c.note}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          {facts.map((f) => (
            <FactChip key={f} k={f} />
          ))}
        </div>
      </div>
    </motion.section>
  )
}

export function scrollToFeedback() {
  setTimeout(() => document.getElementById("feedback")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80)
}
