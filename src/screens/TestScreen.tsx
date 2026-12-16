import { ArrowLeft, Check } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { DocFrame } from "@/components/bits"
import { FocusBlock, NextButton, StepShell } from "@/components/StepShell"
import { TEST_QUESTIONS, type TestAnswers, type TestQuestion } from "@/content/tests"
import { useGame } from "@/game/store"
import { useT } from "@/i18n"
import { loadDraft, clearDraft, useDraft } from "@/lib/draft"
import { reducedMotion } from "@/lib/settings"
import { cn } from "@/lib/utils"

const LETTERS = "ABCDEFGH"

/**
 * Pre-test, one question per screen: the question is the title of the focus block, the options are
 * lettered cards, "Câu 2/5" sits on a 5-segment progress bar. The final test (FinalTest) asks the
 * same questions on one page. Questions, options and answer keys come unchanged from content/tests.ts.
 */
export function TestScreen({ mode }: { mode: "pre" }) {
  const { session, update, next } = useGame()
  const key = `${mode}test`
  const [draft] = useState(() => loadDraft<{ ans: TestAnswers; i: number }>(session?.id, key))
  const [ans, setAns] = useState<TestAnswers>(() => session?.pre ?? draft?.ans ?? {})
  const pages = TEST_QUESTIONS.length
  const [i, setI] = useState(() => Math.min(draft?.i ?? 0, pages - 1))
  const [dir, setDir] = useState(1)
  useDraft(session?.id, key, { ans, i }, true)
  const headingRef = useRef<HTMLSpanElement>(null)
  const t = useT().start.test

  const q = TEST_QUESTIONS[i]
  const picked = ans[q.id] ?? []
  const answered = picked.length > 0
  const last = i === pages - 1
  const multi = q.type === "multi"

  // move focus to the new question so keyboard and screen-reader users start there
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true })
    moved.current = true
  }, [i])

  const toggle = (oid: string) => {
    const nextVals = multi ? (picked.includes(oid) ? picked.filter((x) => x !== oid) : [...picked, oid]) : [oid]
    setAns({ ...ans, [q.id]: nextVals })
  }

  const go = (d: 1 | -1) => {
    setDir(d)
    setI((v) => Math.max(0, Math.min(pages - 1, v + d)))
    window.scrollTo({ top: 0 })
  }

  const submit = () => {
    update({ pre: ans })
    clearDraft(session?.id, key)
    next()
  }

  const still = reducedMotion()
  const reason = multi ? t.reasonMulti : t.reasonSingle
  const actions = (
    <>
      {i > 0 && (
        <button type="button" onClick={() => go(-1)} className="btn-ghost inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[15px]" data-back data-test-back>
          <ArrowLeft className="size-4" aria-hidden /> {t.question(i)}
        </button>
      )}
      <NextButton label={last ? t.submit : t.next} disabled={!answered} reason={reason} onClick={last ? submit : () => go(1)} arrow={!last} data-test-next />
    </>
  )

  return (
    <StepShell stage="pretest" bare>
      <FocusBlock
        n={i + 1}
        partKey={`pretest:${i}`}
        title={
          <span ref={headingRef} tabIndex={-1} className="outline-none" data-question-text>
            {q.q}
          </span>
        }
        hint={multi ? t.hintMulti : t.hintSingle}
        actions={actions}
      >
        <Progress at={i} of={pages} />
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, x: still ? 0 : dir * 24 }}
            animate={{ opacity: 1, x: 0, transition: { duration: still ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, x: still ? 0 : dir * -24, transition: { duration: still ? 0 : 0.15, ease: "easeIn" } }}
            className="mt-4"
          >
            <fieldset>
              <legend className="sr-only">{q.q}</legend>
              {q.case && <CaseSheet q={q} className="mb-3" />}
              <div className={cn("grid gap-2.5", !multi && "md:grid-cols-2")} role={multi ? "group" : "radiogroup"} aria-label={q.q}>
                {q.options.map((o, k) => (
                  <Choice key={o.id} multi={multi} letter={LETTERS[k]} selected={picked.includes(o.id)} onClick={() => toggle(o.id)} data-option={o.id}>
                    {o.label}
                  </Choice>
                ))}
              </div>
            </fieldset>
          </motion.div>
        </AnimatePresence>
      </FocusBlock>
    </StepShell>
  )
}

/** "Câu 2/5" and one segment per question (done segments filled). */
function Progress({ at, of }: { at: number; of: number }) {
  const t = useT().start.test
  return (
    <div className="flex items-center gap-3">
      <span className="num shrink-0 font-display text-[15px] font-extrabold" aria-live="polite">
        {t.progress(at + 1, of)}
      </span>
      <div className="flex flex-1 gap-1.5" role="progressbar" aria-label={t.progressLabel} aria-valuemin={0} aria-valuemax={of} aria-valuenow={at + 1}>
        {Array.from({ length: of }, (_, k) => (
          <span key={k} className={cn("h-2.5 flex-1 rounded-full border-[1.5px] border-ink transition-colors duration-200", k <= at ? "bg-tangerine" : "bg-card")} />
        ))}
      </div>
    </div>
  )
}

/** The case of question 3 (vacancy and 4 candidates) as a document. Text unchanged from content/tests.ts. */
export function CaseSheet({ q, className }: { q: TestQuestion; className?: string }) {
  const t = useT().start.test
  if (!q.case) return null
  return (
    <DocFrame label={t.caseLabel} className={className}>
      <p className="text-[15px] leading-snug">{q.case.intro}</p>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {q.case.rows.map((r) => (
          <li key={r.who} className="flex items-start gap-2 text-sm leading-snug">
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-peach font-display text-[13px] font-extrabold">
              {r.who}
            </span>
            <span className="min-w-0">{r.facts}</span>
          </li>
        ))}
      </ul>
    </DocFrame>
  )
}

/** An answer card: letter badge (✓ when chosen), the option text. Radio or checkbox semantics. */
export function Choice({
  multi,
  selected,
  letter,
  onClick,
  disabled,
  compact,
  children,
  ...rest
}: {
  multi?: boolean
  selected: boolean
  letter: string
  onClick: () => void
  disabled?: boolean
  compact?: boolean
  children: ReactNode
} & Omit<ComponentProps<"button">, "onClick" | "disabled" | "children">) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-[12px] border-2 bg-card text-left leading-snug transition-[background-color,border-color,box-shadow] duration-150",
        compact ? "min-h-11 px-2.5 py-1.5 text-[15px]" : "min-h-14 px-3 py-2.5 text-base",
        selected ? "border-ink bg-selected shadow-sticker-sm" : "border-soft-line",
        !disabled && !selected && "hover:border-ink hover:bg-hover",
        disabled && "cursor-default",
      )}
      {...rest}
    >
      {/* the letter is drawn by CSS (::before) so it is not counted or read as text */}
      <span
        aria-hidden
        data-letter={selected ? undefined : letter}
        className={cn(
          "num grid shrink-0 place-items-center border-2 border-ink font-display font-extrabold before:content-[attr(data-letter)]",
          compact ? "size-6 text-[13px]" : "size-7 text-sm",
          multi ? "rounded-[7px]" : "rounded-full",
          selected ? "bg-tangerine" : "bg-card",
        )}
      >
        {selected && <Check className={compact ? "size-3.5" : "size-4"} strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  )
}
