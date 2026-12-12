import { ArrowLeft, Check } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useId, useRef, useState } from "react"
import { NextButton, StepShell } from "@/components/StepShell"
import { TEST_QUESTIONS, type TestAnswers } from "@/content/tests"
import { FEEDBACK_QUESTIONS } from "@/content/reflection"
import { useGame } from "@/game/store"
import { Textarea } from "@/components/ui/textarea"
import { loadDraft, clearDraft, useDraft } from "@/lib/draft"
import { cn } from "@/lib/utils"

type Feedback = { usefulness: number; intention: number; comment: string }

/**
 * Pre-test and post-test, one question per screen ("Câu 2/5" + progress bar).
 * The post-test adds one last screen for the 2 ratings and the comment.
 * Questions, options and answer keys come unchanged from content/tests.ts.
 */
export function TestScreen({ mode }: { mode: "pre" | "post" }) {
  const { session, update, next } = useGame()
  const key = `${mode}test`
  const [draft] = useState(() => loadDraft<{ ans: TestAnswers; fb: Feedback; i: number }>(session?.id, key))
  const [ans, setAns] = useState<TestAnswers>(() => (mode === "pre" ? session?.pre : session?.post) ?? draft?.ans ?? {})
  const [fb, setFb] = useState<Feedback>(session?.feedback ?? draft?.fb ?? { usefulness: 0, intention: 0, comment: "" })
  const pages = TEST_QUESTIONS.length + (mode === "post" ? 1 : 0)
  const [i, setI] = useState(() => Math.min(draft?.i ?? 0, pages - 1))
  const [dir, setDir] = useState(1)
  useDraft(session?.id, key, { ans, fb, i }, true)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const q = TEST_QUESTIONS[i]
  const picked = q ? (ans[q.id] ?? []) : []
  const fbDone = fb.usefulness > 0 && fb.intention > 0
  const answered = q ? picked.length > 0 : fbDone
  const last = i === pages - 1

  // move focus to the new question so keyboard and screen-reader users start there
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true })
    moved.current = true
  }, [i])

  const toggle = (oid: string) => {
    if (!q) return
    const multi = q.type === "multi"
    const nextVals = multi ? (picked.includes(oid) ? picked.filter((x) => x !== oid) : [...picked, oid]) : [oid]
    setAns({ ...ans, [q.id]: nextVals })
  }

  const go = (d: 1 | -1) => {
    setDir(d)
    setI((v) => Math.max(0, Math.min(pages - 1, v + d)))
    window.scrollTo({ top: 0 })
  }

  const submit = () => {
    if (mode === "pre") update({ pre: ans })
    else
      update({
        post: ans,
        feedback: { ...fb, comment: fb.comment.normalize("NFC") },
      })
    clearDraft(session?.id, key)
    next()
  }

  const reason = q ? (q.type === "multi" ? "Chọn ít nhất 1 đáp án để tiếp tục" : "Chọn 1 đáp án để tiếp tục") : "Chọn mức cho 2 câu góp ý để nộp bài"
  const primary = <NextButton label={last ? "Nộp bài" : "Tiếp"} disabled={!answered} reason={reason} onClick={last ? submit : () => go(1)} arrow={!last} data-test-next />
  const back =
    i > 0 ? (
      <button type="button" onClick={() => go(-1)} className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary hover:bg-hover" data-test-back>
        <ArrowLeft className="size-4" aria-hidden /> Quay lại câu {i}
      </button>
    ) : undefined

  const task = (
    <div className="w-full">
      <div className="flex items-center gap-3">
        <span className="num shrink-0 text-sm font-semibold text-brand-800" aria-live="polite">
          {q ? `Câu ${i + 1}/${TEST_QUESTIONS.length}` : "Góp ý cho nhóm"}
        </span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-label="Tiến độ" aria-valuemin={0} aria-valuemax={pages} aria-valuenow={i + 1}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out" style={{ width: `${((i + 1) / pages) * 100}%` }} />
        </div>
      </div>
      <h2 ref={headingRef} tabIndex={-1} className="mt-2 text-lg font-semibold leading-snug outline-none sm:text-xl" data-question-text>
        {q ? q.q : "Hai câu cuối: trò chơi có giúp gì cho bạn không?"}
      </h2>
      {q?.type === "multi" && <p className="mt-0.5 text-sm">Có thể chọn nhiều đáp án.</p>}
    </div>
  )

  return (
    <StepShell stage={mode === "pre" ? "pretest" : "posttest"} primary={primary} task={task} back={back}>
      <div className="mx-auto max-w-3xl">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, x: dir * 24 }}
            animate={{
              opacity: 1,
              x: 0,
              transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
            }}
            exit={{
              opacity: 0,
              x: dir * -24,
              transition: { duration: 0.15, ease: "easeIn" },
            }}
          >
            {q ? (
              <fieldset>
                <legend className="sr-only">{q.q}</legend>
                {q.case && (
                  <div className="mb-3 rounded-md border bg-card px-3 py-2 text-sm">
                    <p className="mb-1">{q.case.intro}</p>
                    {q.case.rows.map((r) => (
                      <p key={r.who}>{r.facts}</p>
                    ))}
                  </div>
                )}
                <div className="grid gap-2" role={q.type === "multi" ? "group" : "radiogroup"} aria-label={q.q}>
                  {q.options.map((o) => {
                    const sel = picked.includes(o.id)
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role={q.type === "multi" ? "checkbox" : "radio"}
                        aria-checked={sel}
                        onClick={() => toggle(o.id)}
                        className={cn(
                          "flex min-h-12 w-full items-center gap-3 rounded-md border bg-card px-4 py-3 text-left text-[15px] leading-snug transition-colors duration-150 hover:border-strong hover:bg-hover",
                          sel && "border-primary bg-brand-50 shadow-[0_0_0_1px_var(--color-primary)] hover:border-primary hover:bg-brand-50",
                        )}
                        data-option={o.id}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center border border-strong bg-card",
                            q.type === "multi" ? "rounded-sm" : "rounded-full",
                            sel && "border-primary bg-primary text-primary-foreground",
                          )}
                        >
                          {sel && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 flex-1">{o.label}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : (
              <fieldset>
                <legend className="sr-only">Góp ý</legend>
                <Rating label={FEEDBACK_QUESTIONS.usefulness} value={fb.usefulness} onChange={(v) => setFb({ ...fb, usefulness: v })} lo="Không hữu ích" hi="Rất hữu ích" />
                <Rating label={FEEDBACK_QUESTIONS.intention} value={fb.intention} onChange={(v) => setFb({ ...fb, intention: v })} lo="Không muốn" hi="Rất muốn" />
                <label className="mt-4 block text-sm font-medium" htmlFor="comment">
                  {FEEDBACK_QUESTIONS.comment}
                </label>
                <Textarea
                  id="comment"
                  value={fb.comment}
                  onChange={(e) => setFb({ ...fb, comment: e.target.value })}
                  className="mt-1.5 min-h-20"
                  aria-describedby="comment-help"
                  maxLength={800}
                />
                <p id="comment-help" className="mt-1 text-[13px]">
                  Không bắt buộc. Không ghi tên hay thông tin liên lạc.
                </p>
              </fieldset>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </StepShell>
  )
}

function Rating({ label, value, onChange, lo, hi }: { label: string; value: number; onChange: (v: number) => void; lo: string; hi: string }) {
  const id = useId()
  return (
    <div className="mb-4">
      <div className="mb-2 text-[15px] font-medium" id={id}>
        {label}
      </div>
      <div role="radiogroup" aria-labelledby={id} className="flex gap-2" data-next-action={value === 0 ? "" : undefined}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} trên 5`}
            onClick={() => onChange(n)}
            className={cn(
              "num flex size-11 items-center justify-center rounded-md border text-base font-semibold transition-colors duration-150",
              value === n ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-hover",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex max-w-[15rem] justify-between text-[13px]">
        <span>1 = {lo}</span>
        <span>5 = {hi}</span>
      </div>
    </div>
  )
}
