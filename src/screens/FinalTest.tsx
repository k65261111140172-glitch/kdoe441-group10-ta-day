import { Check } from "lucide-react"
import { useRef, useState, type Ref } from "react"
import { QualityIcon } from "@/components/bits"
import { NextButton, StepShell } from "@/components/StepShell"
import { scoreTest, TEST_QUESTIONS, type TestAnswers, type TestQuestion } from "@/content/tests"
import { Textarea } from "@/components/ui/textarea"
import { FEEDBACK_QUESTIONS } from "@/content/reflection"
import { useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

/** A question counts as right when every option is judged correctly (Q4 still scores partial credit in scoreTest). */
export function isRight(q: TestQuestion, ans?: TestAnswers) {
  const picked = ans?.[q.id] ?? []
  if (q.type === "single") return !!q.options.find((o) => o.id === picked[0])?.correct
  return q.options.every((o) => picked.includes(o.id) === o.correct)
}

const rightAnswer = (q: TestQuestion) =>
  q.options
    .filter((o) => o.correct)
    .map((o) => o.label)
    .join("; ")

type Feedback = { usefulness: number; intention: number; comment: string }

const vn = (n: number) => String(n).replace(".", ",")

/**
 * The end screens put their main button in the same spot. The second click of a double-click
 * (event.detail 2) would land on the next screen's button, e.g. "Về màn hình chính", so it is ignored.
 * Keyboard presses (detail 0) and single clicks always work.
 */
export const singleClick = (fn: () => void) => (e?: { detail?: number }) => {
  if ((e?.detail ?? 0) > 1) return
  fn()
}

/**
 * "Kiểm tra cuối": the 5 pre-test questions on one page (same questions, options and keys),
 * then the before/after result on the same page and "Hoàn thành" to the thank-you screen.
 */
export function FinalTest() {
  const { session, finish, next } = useGame()
  const [draft] = useState(() => (session?.post ? undefined : loadDraft<{ ans: TestAnswers; fb?: Feedback }>(session?.id, "posttest")))
  const [ans, setAns] = useState<TestAnswers>(() => session?.post ?? draft?.ans ?? {})
  const [fb, setFb] = useState<Feedback>(() => session?.feedback ?? draft?.fb ?? { usefulness: 0, intention: 0, comment: "" })
  const submitted = !!session?.post
  useDraft(session?.id, "posttest", { ans, fb }, !submitted)
  const resultRef = useRef<HTMLDivElement>(null)

  const missing = TEST_QUESTIONS.map((q, i) => ((ans[q.id] ?? []).length ? 0 : i + 1)).filter(Boolean)
  const answered = TEST_QUESTIONS.length - missing.length
  const ratesMissing = (fb.usefulness ? 0 : 1) + (fb.intention ? 0 : 1)

  const toggle = (q: TestQuestion, oid: string) => {
    if (submitted) return
    const picked = ans[q.id] ?? []
    const vals = q.type === "multi" ? (picked.includes(oid) ? picked.filter((x) => x !== oid) : [...picked, oid]) : [oid]
    setAns({ ...ans, [q.id]: vals })
  }

  const toFirstMissing = () => {
    const el = missing.length ? document.getElementById(`fq${missing[0]}`) : document.getElementById(fb.usefulness ? "rate-intention" : "rate-usefulness")
    el?.scrollIntoView({ behavior: "smooth", block: "center" })
    el?.querySelector<HTMLElement>("[data-option], [role=radio]")?.focus({ preventScroll: true })
  }

  const submit = () => {
    if (missing.length || ratesMissing) return toFirstMissing()
    finish(ans, { usefulness: fb.usefulness, intention: fb.intention, comment: fb.comment.trim().normalize("NFC").slice(0, 300) })
    clearDraft(session?.id, "posttest")
    playSfx("success")
    window.scrollTo({ top: 0, behavior: "smooth" })
    requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: true }))
  }

  const rateText = ratesMissing === 2 ? "2 câu đánh giá" : ratesMissing ? "1 câu đánh giá" : ""
  const reason = missing.length || ratesMissing ? `Còn thiếu ${[missing.length ? `câu ${missing.join(", ")}` : "", rateText].filter(Boolean).join(" và ")}` : undefined
  const primary = submitted ? (
    <NextButton label="Hoàn thành" arrow={false} icon={<Check className="size-4" aria-hidden />} onClick={singleClick(next)} data-finish />
  ) : (
    <NextButton label="Nộp bài" arrow={false} disabled={missing.length > 0 || ratesMissing > 0} reason={reason} onReason={toFirstMissing} onClick={submit} data-submit />
  )

  const task = (
    <span className="font-medium">
      Trả lời lại 5 câu lúc đầu để xem bạn đã hiểu thêm bao nhiêu.{" "}
      <span className="num font-semibold text-brand-800" aria-live="polite" data-answered>
        Đã trả lời {answered}/5
      </span>
    </span>
  )

  return (
    <StepShell stage="posttest" primary={primary} task={task} result={submitted && session ? <Result ref={resultRef} pre={session.pre} post={session.post} /> : undefined} wide>
      <ol className="grid gap-3 lg:grid-cols-2" aria-label="5 câu hỏi">
        {TEST_QUESTIONS.map((q, i) => {
          const picked = ans[q.id] ?? []
          const wide = !!q.case
          return (
            <li key={q.id} id={`fq${i + 1}`} className={cn("scroll-mt-24 rounded-lg border bg-card p-3", wide && "lg:col-span-2")} data-final-q={q.id}>
              <fieldset>
                <legend className="flex w-full items-start gap-2 text-[15px] font-semibold leading-snug">
                  <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm text-brand-800">{i + 1}</span>
                  <span className="min-w-0 flex-1 pt-0.5">
                    {q.q}
                    {q.type === "multi" && <span className="font-normal"> Có thể chọn nhiều đáp án.</span>}
                  </span>
                  {submitted && <QualityIcon q={isRight(q, session?.post)} className="mt-0.5 size-5" />}
                </legend>
                {q.case && (
                  <div className="mt-2 rounded-md border px-3 py-2 text-sm leading-snug">
                    <p>{q.case.intro}</p>
                    <div className="mt-1 grid gap-x-6 gap-y-0.5 lg:grid-cols-2">
                      {q.case.rows.map((r) => (
                        <p key={r.who}>{r.facts}</p>
                      ))}
                    </div>
                  </div>
                )}
                <div className={cn("mt-2 grid gap-1.5", wide && "lg:grid-cols-2")} role={q.type === "multi" ? "group" : "radiogroup"} aria-label={`Câu ${i + 1}`}>
                  {q.options.map((o) => {
                    const sel = picked.includes(o.id)
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role={q.type === "multi" ? "checkbox" : "radio"}
                        aria-checked={sel}
                        aria-disabled={submitted || undefined}
                        onClick={() => toggle(q, o.id)}
                        className={cn(
                          "flex min-h-9 w-full items-center gap-2.5 rounded-md border bg-card px-3 py-1.5 text-left text-sm leading-snug transition-colors duration-150",
                          !submitted && "hover:border-strong hover:bg-hover",
                          sel && "border-primary bg-brand-50 shadow-[0_0_0_1px_var(--color-primary)] hover:border-primary hover:bg-brand-50",
                          submitted && "cursor-default",
                        )}
                        data-option={o.id}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-[18px] shrink-0 items-center justify-center border border-strong bg-card",
                            q.type === "multi" ? "rounded-sm" : "rounded-full",
                            sel && "border-primary bg-primary text-primary-foreground",
                          )}
                        >
                          {sel && <Check className="size-3" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 flex-1">{o.label}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </li>
          )
        })}
      </ol>

      <section className="mt-3 rounded-lg border bg-card p-3" aria-label="Đánh giá cho nhóm" data-rate-block>
        <div className="grid gap-x-6 gap-y-3 lg:grid-cols-[auto_auto_minmax(0,1fr)]">
          <RatingRow
            id="rate-usefulness"
            label={FEEDBACK_QUESTIONS.usefulness}
            value={fb.usefulness}
            onChange={(v) => setFb({ ...fb, usefulness: v })}
            lo="Không hữu ích"
            hi="Rất hữu ích"
            disabled={submitted}
          />
          <RatingRow
            id="rate-intention"
            label={FEEDBACK_QUESTIONS.intention}
            value={fb.intention}
            onChange={(v) => setFb({ ...fb, intention: v })}
            lo="Không muốn"
            hi="Rất muốn"
            disabled={submitted}
          />
          <div className="min-w-0">
            <label htmlFor="comment" className="text-sm font-semibold">
              {FEEDBACK_QUESTIONS.comment}
            </label>
            <Textarea
              id="comment"
              value={fb.comment}
              readOnly={submitted}
              onChange={(e) => setFb({ ...fb, comment: e.target.value.slice(0, 300) })}
              maxLength={300}
              rows={2}
              className="mt-1 min-h-[60px] resize-none text-sm"
              aria-describedby="comment-count"
              data-comment
            />
            <p id="comment-count" className="num mt-0.5 text-right text-[13px]">
              {fb.comment.length}/300
            </p>
          </div>
        </div>
      </section>
    </StepShell>
  )
}

/** Before vs after, then which questions changed. Right answers in one line each. */
function Result({ pre, post, ref }: { pre?: TestAnswers; post?: TestAnswers; ref: Ref<HTMLDivElement> }) {
  const rows = TEST_QUESTIONS.map((q, i) => ({ q, n: i + 1, before: isRight(q, pre), after: isRight(q, post) }))
  const better = rows.filter((r) => !r.before && r.after)
  const wrong = rows.filter((r) => !r.after)
  const kept = rows.filter((r) => r.before && r.after)
  return (
    <div ref={ref} tabIndex={-1} className="rounded-lg border border-brand-200 bg-card p-3 outline-none" data-result="final" aria-label="Kết quả kiểm tra cuối">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <dl className="flex shrink-0 gap-2" data-scores>
          <div className="rounded-md border px-4 py-1.5 text-center">
            <dt className="text-sm font-medium">Trước</dt>
            <dd className="num text-xl font-semibold" data-score-pre>
              {vn(scoreTest(pre))}/5
            </dd>
          </div>
          <div className="rounded-md border border-primary bg-brand-50 px-4 py-1.5 text-center">
            <dt className="text-sm font-medium text-brand-800">Sau</dt>
            <dd className="num text-xl font-semibold text-brand-800" data-score-post>
              {vn(scoreTest(post))}/5
            </dd>
          </div>
        </dl>
        <ul className="min-w-0 flex-1 space-y-1 text-sm leading-snug" data-changes>
          {better.length > 0 && (
            <li className="flex items-start gap-1.5" data-change="better">
              <QualityIcon q className="mt-px size-4" />
              <span>
                <span className="font-semibold">Đúng hơn lúc đầu:</span> câu {better.map((r) => r.n).join(", ")}.
              </span>
            </li>
          )}
          {kept.length > 0 && (
            <li className="flex items-start gap-1.5" data-change="kept">
              <QualityIcon q className="mt-px size-4" />
              <span>
                <span className="font-semibold">Đúng cả hai lần:</span> câu {kept.map((r) => r.n).join(", ")}.
              </span>
            </li>
          )}
          {wrong.map((r) => (
            <li key={r.q.id} className="flex items-start gap-1.5" data-change={r.before ? "worse" : "wrong"}>
              <QualityIcon q={false} className="mt-px size-4" />
              <span>
                <span className="font-semibold">
                  Câu {r.n} {r.before ? "lúc đầu đúng, giờ chưa đúng" : "vẫn chưa đúng"}.
                </span>{" "}
                Đáp án: {rightAnswer(r.q)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** One rating: the question and 5 tappable buttons (1–5). */
function RatingRow({
  id,
  label,
  value,
  onChange,
  lo,
  hi,
  disabled,
}: {
  id: string
  label: string
  value: number
  onChange: (v: number) => void
  lo: string
  hi: string
  disabled?: boolean
}) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="text-sm font-semibold" id={`${id}-label`}>
        {label}
      </div>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="mt-1.5 flex gap-1.5" data-rating={id}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} trên 5`}
            aria-disabled={disabled || undefined}
            onClick={() => !disabled && onChange(n)}
            className={cn(
              "num flex size-11 items-center justify-center rounded-md border text-base font-semibold transition-colors duration-150 lg:size-10",
              value === n ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card",
              !disabled && value !== n && "hover:bg-hover",
              disabled && "cursor-default",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex max-w-[15rem] justify-between gap-2 text-[13px]">
        <span>1 = {lo}</span>
        <span>5 = {hi}</span>
      </div>
    </div>
  )
}
