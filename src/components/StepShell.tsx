import { ArrowLeft, ArrowRight, Check, ChevronDown, Info } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { playSfx } from "@/lib/sound"
import { COURSE_LABELS, MISSIONS, STEPS, enterLabel, forwardFrom, prevReviewable, type StageKey } from "@/content/steps"
import type { Criterion } from "@/content/types"
import type { FactKey } from "@/content/facts"
import { useGame } from "@/game/store"
import { Button } from "@/components/ui/button"
import { RichText, TermCardSlot, plain } from "@/components/glossary"
import { MeterInfo } from "@/components/meters"
import { MascotBadge } from "@/components/SystemToast"
import { gotoStage } from "@/lib/nav"
import { pts, xpInfo } from "@/lib/xp"
import { cn } from "@/lib/utils"
import { useT } from "@/i18n"
import { FactChip, QualityIcon } from "./bits"

/*
 * v1.8 step layout. Quiet by default, one loud block:
 *   mission header (one line: mascot, NV id + title, "Bước n trên m", +XP)
 *   done parts   -> one quiet line each, "✓ Xong"
 *   THE FOCUS    -> .is-focus "LÀM TIẾP": part number + title, one hint sentence, the term card,
 *                   the controls, and the screen's only primary button (bottom right, sticky on phones)
 *   later parts  -> one quiet dashed line each, "🔒 Sau bước n"
 *   aside        -> quiet context column on the right (.side-panel)
 */
export function StepShell({
  stage,
  children,
  aside,
  primary,
  asideFirst = false,
  asideWidth = 300,
  wide,
  task,
  hint,
  result,
  bare,
  back,
  parts,
  part = 0,
  focusTitle,
  onOpenPart,
  scored,
  lead,
}: {
  stage: StageKey
  children: ReactNode
  /** quiet context column (hiring manager's request, mini KPIs) */
  aside?: ReactNode
  /** the screen's ONLY primary button; it is placed inside the focus block, bottom right */
  primary?: ReactNode
  /** on narrow screens, show the aside above the focus block */
  asideFirst?: boolean
  asideWidth?: number
  /** use the full 7xl container (kanban, two-column composers) */
  wide?: boolean
  /** one sentence (max 15 words) saying what to do now; "[label](termKey)" marks glossary terms */
  hint?: ReactNode
  /** @deprecated v1.7 name of `hint` */
  task?: ReactNode
  /** replaces the hint after the part's action is done (e.g. the candidate's reply) */
  result?: ReactNode
  /** the screen draws its own focus block (exported FocusBlock) under the mission header */
  bare?: boolean
  /** replaces "Quay lại" bottom-left (e.g. previous question inside a test) */
  back?: ReactNode
  /** the parts of this step, short titles (each becomes a numbered block) */
  parts?: string[]
  /** index of the part in progress; parts.length = every part done (the focus shows the result) */
  part?: number
  /** title of the focus block; defaults to the current part, then "Kết quả", then the step title */
  focusTitle?: ReactNode
  /** lets the player reopen a done part ("✓ Xong, xem lại") */
  onOpenPart?: (index: number) => void
  /** the step's result is on screen (steps without `parts`): the chip shows "Đạt x/max" */
  scored?: boolean
  /** v1.8.3: quiet content above the focus block (the end-of-day report), so the focus block holds only what is next */
  lead?: ReactNode
}) {
  const meta = STEPS[stage]
  const { session, review } = useGame()
  const t = useT().shell.step
  const prev = prevReviewable(stage)
  const allDone = !!parts && part >= parts.length
  const n = parts ? Math.min(part, parts.length - 1) : 0

  const hintNode = result && !review ? result : (hint ?? task ?? (meta.instruction ? meta.instruction : undefined))
  const hintEl = typeof hintNode === "string" ? <RichText text={hintNode} /> : hintNode
  const title = focusTitle ?? (parts ? (allDone ? t.result : parts[n]) : plain(meta.title))

  const backBtn =
    back && !review ? (
      back
    ) : prev ? (
      <button type="button" onClick={() => gotoStage(prev)} className="btn-ghost inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[15px]" data-back>
        <ArrowLeft className="size-4" aria-hidden /> {t.back}
      </button>
    ) : null
  const main =
    review && session ? (
      <Button onClick={() => gotoStage(forwardFrom(stage, session.stage))} className="gap-1.5" data-continue>
        {enterLabel(forwardFrom(stage, session.stage))} <ArrowRight className="size-4" aria-hidden />
      </Button>
    ) : (
      primary
    )
  const actions = (backBtn || main) && (
    <>
      {backBtn}
      {main}
    </>
  )

  return (
    <div className={cn("mx-auto flex min-h-[calc(100dvh-var(--topbar))] flex-col px-4", wide ? "max-w-7xl" : "max-w-6xl")}>
      <div className="flex-1 pb-10 pt-4">
        {review && (
          <div className="mb-3 flex items-center gap-2 rounded-[12px] border-[1.5px] border-soft-line bg-card px-3 py-2 text-sm" role="status">
            <Info className="size-4 shrink-0" aria-hidden />
            <span>{t.reviewing}</span>
          </div>
        )}

        <MissionHeader stage={stage} step={parts && !allDone ? { n: part + 1, of: parts.length } : undefined} scored={allDone || scored} />

        {bare ? (
          <div className="mt-4">
            {children}
            {/* a bare screen draws its own focus block; a primary passed anyway still shows (never dropped) */}
            {primary && actions && (
              <div className="focus-actions mt-4" role="group" aria-label={t.nav} data-step-nav>
                {actions}
              </div>
            )}
          </div>
        ) : (
          <div className={cn("mt-5 grid grid-cols-[minmax(0,1fr)] gap-6", aside && "lg:grid-cols-[minmax(0,1fr)_var(--aside)]")} style={{ ["--aside" as string]: `${asideWidth}px` }}>
            <div className="min-w-0 space-y-4">
              {lead}
              {parts?.slice(0, allDone ? parts.length : part).map((p, i) => (
                <PartLine key={p} n={i + 1} title={p} state="done" onOpen={onOpenPart && !allDone && !review ? () => onOpenPart(i) : undefined} />
              ))}
              <FocusBlock n={!parts ? undefined : allDone ? <Check className="size-4" aria-hidden /> : n + 1} title={title} hint={hintEl} partKey={`${stage}:${part}`} actions={actions}>
                {children}
              </FocusBlock>
              {parts && !allDone && parts.slice(part + 1).map((p, i) => <PartLine key={p} n={part + 2 + i} title={p} state="locked" after={part + 1 + i} />)}
            </div>
            {aside && (
              <aside className={cn("side-panel min-w-0 space-y-4", asideFirst && "order-first lg:order-none")} aria-label={t.aside}>
                {aside}
              </aside>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/** One-line mission header: mascot badge, "NV-02 Tìm ứng viên", "Bước 2 trên 3", "⭐ Tối đa 110" (then "Đạt 90/110"), and "ℹ Chi tiết" (the brief). */
export function MissionHeader({ stage, step, scored }: { stage: StageKey; step?: { n: number; of: number }; scored?: boolean }) {
  const meta = STEPS[stage]
  const mission = MISSIONS[stage]
  const { session, cvs } = useGame()
  const t = useT().shell.step
  const [open, setOpen] = useState(false)
  const xp = useMemo(() => (session && mission ? xpInfo(session, stage, cvs) : undefined), [session, stage, cvs, mission])
  const done = !!session?.stepTimes?.[stage] || !!scored
  return (
    <section className="sys-window" aria-label={t.mission}>
      <div className="sys-window__header">
        <MascotBadge />
        <h1 className="m-0 text-[1rem] leading-tight" data-mission={mission?.id}>
          {mission ? `${t.missionId(mission.id)} ${mission.title}` : plain(meta.title)}
        </h1>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {step && step.of > 1 && (
            <span className="font-body text-sm font-semibold" data-part-count>
              {t.partOf(step.n, step.of)}
            </span>
          )}
          {xp && xp.stepMax > 0 && (
            <MeterInfo id="step" label={done ? t.scoreDone(pts(xp.stepEarned), xp.stepMax) : t.scoreMax(xp.stepMax)} value={done ? `${pts(xp.stepEarned)}/${xp.stepMax}` : undefined}>
              <span className="chip chip--xp whitespace-nowrap" data-step-score={done ? xp.stepEarned : ""}>
                ⭐ {done ? t.chipDone(pts(xp.stepEarned), xp.stepMax) : t.chipMax(xp.stepMax)}
              </span>
            </MeterInfo>
          )}
          {meta.brief && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-controls={`brief-${stage}`}
              className="inline-flex size-8 items-center justify-center gap-0.5 rounded-md font-body text-base font-semibold text-link hover:bg-hover"
              aria-label={t.missionDetails}
              title={t.missionDetails}
              data-details
            >
              <span aria-hidden>ℹ</span>
              <ChevronDown className={cn("size-3.5 transition-transform duration-150", open && "rotate-180")} aria-hidden />
            </button>
          )}
        </span>
      </div>
      {meta.brief && open && (
        <dl id={`brief-${stage}`} className="grid gap-x-6 gap-y-1.5 px-4 py-3 text-sm sm:grid-cols-2" data-details-body>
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
    </section>
  )
}

/** A part that is not the current one: done ("✓ Xong") or locked ("🔒 Sau bước n"). Quiet. */
export function PartLine({ n, title, state, after, onOpen }: { n: number; title: ReactNode; state: "done" | "locked"; after?: number; onOpen?: () => void }) {
  const t = useT().shell.step
  return (
    <section className={cn("part-block", state === "done" ? "block--done" : "block--locked")} data-part={state}>
      <h2 className="block__title">
        <span className="step-num">{state === "done" ? <Check className="size-3.5" aria-hidden /> : n}</span>
        <span className="min-w-0">{title}</span>
        <span className="ml-auto shrink-0 text-[0.9rem]">
          {state === "done" ? (
            onOpen ? (
              <button type="button" onClick={onOpen} className="font-body font-semibold text-link hover:underline">
                {t.doneReview}
              </button>
            ) : (
              t.done
            )
          ) : (
            t.after(after ?? n - 1)
          )}
        </span>
      </h2>
    </section>
  )
}

/**
 * THE loud block ("LÀM TIẾP"). Exactly one per screen. Holds the part number and title, one hint
 * sentence, the auto-opening term card, the controls and the only primary button (in `actions`).
 */
export function FocusBlock({
  n,
  title,
  hint,
  children,
  actions,
  partKey,
  className,
}: {
  n?: ReactNode
  title: ReactNode
  hint?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  /** changes when the player moves to another part; closes an open term card */
  partKey?: string
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const id = useId()
  const t = useT().shell.step
  return (
    <section ref={ref} className={cn("is-focus", className)} data-focus-label={t.focusLabel} data-anchor="" aria-labelledby={id}>
      <h2 id={id} className="block__title">
        {n !== undefined && <span className="step-num">{n}</span>}
        <span className="min-w-0">{title}</span>
      </h2>
      {hint && <div className="focus-hint">{hint}</div>}
      <TermCardSlot partKey={partKey ?? String(title)} />
      <div className="mt-3 min-w-0">{children}</div>
      {actions ? (
        <div className="focus-actions" role="group" aria-label={t.nav} data-step-nav>
          {actions}
        </div>
      ) : (
        <div className="h-4" />
      )}
    </section>
  )
}

/** "ℹ Chi tiết": background and full explanations, closed by default (not rendered while closed). */
export function Details({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  const t = useT().shell.step
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className={className}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-link hover:underline" data-details>
        <span aria-hidden>ℹ</span> {label ?? t.details}
        <ChevronDown className={cn("size-3.5 transition-transform duration-150", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div id={id} className="mt-2 space-y-2 text-sm" data-details-body>
          {children}
        </div>
      )}
    </div>
  )
}

/**
 * Primary action (tangerine sticker button). When disabled it always says why, beside it (`reason`);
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
  /** "start": button first, reason to its right */
  align?: "start" | "end"
} & Omit<ComponentProps<"button">, "onClick" | "disabled">) {
  const id = useId()
  const why = disabled && reason
  const hint =
    why &&
    (onReason ? (
      <button type="button" id={id} onClick={onReason} className="text-left text-sm font-semibold underline decoration-dotted underline-offset-4 hover:text-link" data-reason-hint>
        {reason}
      </button>
    ) : (
      <span id={id} className="text-sm font-semibold" data-reason-hint>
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

/** "Bước 1/3" + the instruction (v1.7). Kept for screens that build their own hint line. */
export function Task({ n, done, children }: { n?: string; done?: boolean; children: ReactNode }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      {n && (
        <span className="num inline-flex items-center gap-1 text-sm font-semibold">
          {done && <Check className="size-3.5 self-center" aria-hidden />}
          {n}
        </span>
      )}
      <strong className="font-semibold">{typeof children === "string" ? <RichText text={children} /> : children}</strong>
    </span>
  )
}

/**
 * Feedback after a step, inside the focus block: a headline and at most one short sentence (`output`),
 * the criteria as ✓/⚠ rows with a word, and the notes and real-world facts behind "ℹ Chi tiết".
 */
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
  const t = useT().shell.step
  const { review } = useGame()
  useEffect(() => {
    if (!review) playSfx("system-confirm")
  }, [review])
  const notes = criteria.filter((c) => c.note)
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      aria-live="polite"
      className="mt-4 rounded-[12px] border-[1.5px] border-soft-line bg-cream/60 p-3"
      id="feedback"
      data-feedback
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[1.05rem]">{headline}</h3>
        <span className={cn("chip", met === criteria.length ? "bg-success-100" : "bg-accent-100")}>
          {met === criteria.length ? "✓" : "⚠"} {t.metCount(met, criteria.length)}
        </span>
      </div>
      {output && <div className="mt-1">{output}</div>}
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2" aria-label={COURSE_LABELS.feedback}>
        {criteria.map((c) => (
          <li key={c.label} className="flex items-start gap-2 leading-snug">
            <QualityIcon q={c.met} className="mt-0.5 size-4.5" />
            <span>
              {c.label} <span className="sr-only">{c.met ? t.met : t.notMet}</span>
              {!c.met && c.fix && (
                <span className="mt-0.5 block text-[13px] text-ink-2" data-criterion-fix>
                  {c.fix}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {(notes.length > 0 || facts.length > 0 || children) && (
        <Details className="mt-2">
          {notes.map((c) => (
            <p key={c.label}>
              <b>
                {c.met ? "✓" : "⚠"} {c.label}:
              </b>{" "}
              {c.note}
            </p>
          ))}
          {children}
          {facts.map((f) => (
            <FactChip key={f} k={f} />
          ))}
        </Details>
      )}
    </motion.section>
  )
}

export function scrollToFeedback() {
  setTimeout(() => document.getElementById("feedback")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80)
}
