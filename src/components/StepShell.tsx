import { ArrowRight, ChevronDown, ClipboardList, Compass, Database, FileOutput, Gauge } from "lucide-react"
import { motion } from "motion/react"
import { useState, type ReactNode } from "react"
import { COURSE_LABELS, STEPS, type StageKey } from "@/content/steps"
import type { Criterion } from "@/content/types"
import type { FactKey } from "@/content/facts"
import { clockLabel, useGame } from "@/game/store"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CourseLabel, FactChip, QualityIcon } from "./bits"

export function StepShell({ stage, children, aside }: { stage: StageKey; children: ReactNode; aside?: ReactNode }) {
  const meta = STEPS[stage]
  const { clockExtra } = useGame()
  const [open, setOpen] = useState(stage === "intake")
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:pt-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-1">
        <div className="num text-4xl font-semibold tracking-tight text-highlight sm:text-5xl" aria-hidden>
          {clockLabel(stage, clockExtra)}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium text-muted-foreground">
            {meta.progress ? (
              <>
                Bước <span className="num">{meta.progress}</span>/7 · {meta.tool}
              </>
            ) : (
              meta.tool
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl">{meta.title}</h1>
        </div>
      </motion.div>

      {meta.brief && (
        <section aria-label="Thông tin nhiệm vụ" className="mb-6 rounded-xl border bg-card shadow-soft">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold sm:px-5"
          >
            <span className="flex items-center gap-2">
              <ClipboardList className="size-4 text-primary" aria-hidden /> Brief của bước này{!open && <span className="font-normal text-muted-foreground"> · bấm để xem bối cảnh, dữ liệu đầu vào, kết quả</span>}
            </span>
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
          </button>
          {!open && (
            <p className="border-t px-4 py-3 text-[15px] sm:px-5">
              <CourseLabel icon={<Gauge className="size-3.5" />} className="mr-2 align-middle">
                {COURSE_LABELS.task}
              </CourseLabel>
              {meta.brief.task}
            </p>
          )}
          {open && (
            <div className="grid gap-4 border-t px-4 py-4 sm:px-5 md:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_1fr]">
              <div>
                <CourseLabel icon={<Compass className="size-3.5" />}>{COURSE_LABELS.context}</CourseLabel>
                <p className="mt-1 text-[15px] text-foreground/90">{meta.brief.context}</p>
              </div>
              <div>
                <CourseLabel icon={<Gauge className="size-3.5" />}>{COURSE_LABELS.task}</CourseLabel>
                <p className="mt-1 text-[15px] text-foreground/90">{meta.brief.task}</p>
              </div>
              <div>
                <CourseLabel icon={<Database className="size-3.5" />}>{COURSE_LABELS.input}</CourseLabel>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[15px] text-foreground/90">
                  {meta.brief.input.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
              <div>
                <CourseLabel icon={<FileOutput className="size-3.5" />}>{COURSE_LABELS.output}</CourseLabel>
                <p className="mt-1 text-[15px] text-foreground/90">{meta.brief.output}</p>
              </div>
            </div>
          )}
        </section>
      )}

      {aside ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0">{children}</div>
          <aside className="order-first min-w-0 space-y-4 lg:order-none">{aside}</aside>
        </div>
      ) : (
        children
      )}
    </div>
  )
}

export function FeedbackPanel({
  headline,
  output,
  criteria,
  facts = [],
  children,
  onContinue,
  continueLabel = "Tiếp tục",
}: {
  headline: string
  output?: ReactNode
  criteria: Criterion[]
  facts?: FactKey[]
  children?: ReactNode
  onContinue: () => void
  continueLabel?: string
}) {
  const met = criteria.filter((c) => c.met).length
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 26 }}
      aria-live="polite"
      className="mt-6 overflow-hidden rounded-xl border border-primary/20 bg-card shadow-lifted"
      id="feedback"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-teal-50 to-white px-5 py-4">
        <h2 className="text-lg">{headline}</h2>
        <span className="num rounded-full bg-white px-3 py-1 text-sm font-semibold text-primary ring-1 ring-primary/20">
          {met}/{criteria.length} tiêu chí đạt
        </span>
      </div>
      <div className="grid gap-6 p-5 md:grid-cols-2">
        <div className="space-y-4">
          {output && (
            <div>
              <CourseLabel icon={<FileOutput className="size-3.5" />}>{COURSE_LABELS.output}</CourseLabel>
              <div className="mt-2 text-[15px]">{output}</div>
            </div>
          )}
          {children}
        </div>
        <div className="space-y-4">
          <div>
            <CourseLabel icon={<Gauge className="size-3.5" />}>{COURSE_LABELS.feedback}</CourseLabel>
            <ul className="mt-2 space-y-2.5">
              {criteria.map((c) => (
                <li key={c.label} className="flex gap-2.5">
                  <QualityIcon q={c.met} className="mt-0.5" />
                  <div>
                    <div className="text-[15px] font-medium leading-snug">{c.label}</div>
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
      <div className="flex justify-end border-t bg-muted/40 px-5 py-3">
        <Button size="lg" onClick={onContinue} className="gap-2" autoFocus>
          {continueLabel} <ArrowRight className="size-4" />
        </Button>
      </div>
    </motion.section>
  )
}

export function scrollToFeedback() {
  setTimeout(() => document.getElementById("feedback")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80)
}
