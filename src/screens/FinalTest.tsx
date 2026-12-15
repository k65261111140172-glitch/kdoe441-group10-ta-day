import { ArrowRight, Check } from "lucide-react"
import { useRef, useState, type Ref } from "react"
import { QualityIcon } from "@/components/bits"
import { Details, NextButton, StepShell } from "@/components/StepShell"
import { scoreTest, TEST_QUESTIONS, type TestAnswers, type TestQuestion } from "@/content/tests"
import { Textarea } from "@/components/ui/textarea"
import { FEEDBACK_QUESTIONS } from "@/content/reflection"
import { useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"
import { CaseSheet, Choice } from "@/screens/TestScreen"

const LETTERS = "ABCDEFGH"
const PARTS = ["5 câu hỏi và 2 đánh giá"]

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
 * "Kiểm tra cuối": the 5 pre-test questions on one page (same questions, options and keys) and the
 * 2 ratings, all in the focus block. After "Nộp bài" the block shows the before/after scores as big
 * numbers and one ✓/⚠ chip per question; the answers stay behind "ℹ Xem lại bài làm".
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
    el?.querySelector<HTMLElement>("[data-option], [role=radio], [role=checkbox]")?.focus({ preventScroll: true })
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

  const hint = submitted ? (
    "Xem bạn đã tiến bộ thế nào so với lúc đầu."
  ) : (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span>Trả lời lại 5 câu lúc đầu, rồi chấm 2 câu đánh giá.</span>
      <span className="chip chip--xp num" aria-live="polite" data-answered>
        Đã trả lời {answered}/5
      </span>
    </span>
  )

  const questions = (
    <ol className="grid gap-3 lg:grid-cols-2" aria-label="5 câu hỏi">
      {TEST_QUESTIONS.map((q, i) => {
        const picked = ans[q.id] ?? []
        const multi = q.type === "multi"
        const wide = !!q.case
        const done = picked.length > 0
        return (
          <li
            key={q.id}
            id={`fq${i + 1}`}
            className={cn("scroll-mt-24 rounded-[14px] border-[1.5px] bg-card p-3", done && !submitted ? "border-ink" : "border-soft-line", wide && "lg:col-span-2")}
            data-final-q={q.id}
          >
            <fieldset>
              <legend className="flex w-full items-start gap-2 text-[15px] font-semibold leading-snug">
                <span className={cn("num grid size-[26px] shrink-0 place-items-center rounded-full border-[1.5px] border-ink font-display text-[0.85rem] font-extrabold", done && !submitted ? "bg-mint" : "bg-peach")} aria-hidden>
                  {done && !submitted ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className="sr-only">Câu {i + 1}.</span>
                <span className="min-w-0 flex-1 pt-0.5">
                  {q.q}
                  {multi && <span className="ml-1.5 inline-block rounded-full border-[1.5px] border-soft-line bg-peach px-2 align-middle text-[13px] font-semibold">☑ Nhiều đáp án</span>}
                </span>
                {submitted && <QualityIcon q={isRight(q, session?.post)} className="mt-0.5 size-5" />}
              </legend>
              {q.case && <CaseSheet q={q} className="mt-2" />}
              <div className={cn("mt-2 grid gap-1.5", wide && "sm:grid-cols-2 lg:grid-cols-4")} role={multi ? "group" : "radiogroup"} aria-label={`Câu ${i + 1}`}>
                {q.options.map((o, k) => (
                  <Choice key={o.id} compact multi={multi} letter={LETTERS[k]} selected={picked.includes(o.id)} disabled={submitted} onClick={() => toggle(q, o.id)} data-option={o.id}>
                    {o.label}
                  </Choice>
                ))}
              </div>
            </fieldset>
          </li>
        )
      })}
    </ol>
  )

  return (
    <StepShell stage="posttest" primary={primary} hint={hint} parts={PARTS} part={submitted ? PARTS.length : 0} wide>
      {submitted && session ? (
        <>
          <Result ref={resultRef} pre={session.pre} post={session.post} />
          <Details label="Xem lại bài làm" className="mt-3">
            {questions}
          </Details>
        </>
      ) : (
        <>
          {questions}
          <section className="mt-3 rounded-[14px] border-[1.5px] border-soft-line bg-peach/60 p-3" aria-label="Đánh giá cho nhóm" data-rate-block>
            <div className="grid gap-x-6 gap-y-3 lg:grid-cols-[auto_auto_minmax(0,1fr)]">
              <RatingRow id="rate-usefulness" label={FEEDBACK_QUESTIONS.usefulness} value={fb.usefulness} onChange={(v) => setFb({ ...fb, usefulness: v })} lo="Không hữu ích" hi="Rất hữu ích" />
              <RatingRow id="rate-intention" label={FEEDBACK_QUESTIONS.intention} value={fb.intention} onChange={(v) => setFb({ ...fb, intention: v })} lo="Không muốn" hi="Rất muốn" />
              <div className="min-w-0">
                <label htmlFor="comment" className="text-sm font-semibold">
                  {FEEDBACK_QUESTIONS.comment}
                </label>
                <Textarea
                  id="comment"
                  value={fb.comment}
                  onChange={(e) => setFb({ ...fb, comment: e.target.value.slice(0, 300) })}
                  maxLength={300}
                  rows={2}
                  className="mt-1 min-h-[60px] resize-none bg-card text-sm"
                  aria-describedby="comment-count"
                  data-comment
                />
                <p id="comment-count" className="num mt-0.5 text-right text-[13px]">
                  {fb.comment.length}/300
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </StepShell>
  )
}

/** Before and after as two big numbers, then one ✓/⚠ chip per question. Right answers behind ℹ. */
function Result({ pre, post, ref }: { pre?: TestAnswers; post?: TestAnswers; ref: Ref<HTMLDivElement> }) {
  const rows = TEST_QUESTIONS.map((q, i) => ({ q, n: i + 1, before: isRight(q, pre), after: isRight(q, post) }))
  const wrong = rows.filter((r) => !r.after)
  const a = scoreTest(pre)
  const b = scoreTest(post)
  const diff = Math.round((b - a) * 10) / 10
  const up = diff > 0
  return (
    <div ref={ref} tabIndex={-1} className="outline-none" data-result="final" aria-label="Kết quả kiểm tra cuối">
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
        <dl className="flex items-center gap-2 sm:gap-3" data-scores>
          <div className="rounded-[12px] border-[1.5px] border-soft-line bg-card px-4 py-2 text-center">
            <dt className="text-sm font-semibold">Lúc đầu</dt>
            <dd className="big-num num mt-1" data-score-pre>
              {vn(a)}/5
            </dd>
          </div>
          <ArrowRight className="size-6 shrink-0" aria-hidden />
          <div className="rounded-[12px] border-2 border-ink bg-accent-50 px-4 py-2 text-center shadow-sticker-sm">
            <dt className="text-sm font-semibold">Bây giờ</dt>
            <dd className="big-num big-num--money num mt-1" data-score-post>
              {vn(b)}/5
            </dd>
          </div>
        </dl>
        <span className={cn("chip num text-base", up ? "bg-success-100" : "bg-accent-100")} data-score-diff>
          {up ? `✓ Tăng ${vn(diff)} điểm` : diff === 0 ? "⚠ Giữ nguyên" : `⚠ Giảm ${vn(-diff)} điểm`}
        </span>
      </div>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Từng câu" data-changes>
        {rows.map((r) => {
          const kind = r.after ? (r.before ? "kept" : "better") : r.before ? "worse" : "wrong"
          const word = { kept: "Đúng", better: "Tiến bộ", worse: "Sai lại", wrong: "Chưa đúng" }[kind]
          return (
            <li key={r.q.id} className={cn("chip text-[15px]", r.after ? "bg-success-100" : "bg-accent-100")} data-change={kind}>
              <span className="num">Câu {r.n}</span> {r.after ? "✓" : "⚠"} {word}
            </li>
          )
        })}
      </ul>
      {wrong.length > 0 && (
        <Details label="Đáp án đúng" className="mt-3">
          {wrong.map((r) => (
            <p key={r.q.id}>
              <b>Câu {r.n}:</b> {rightAnswer(r.q)}
            </p>
          ))}
        </Details>
      )}
    </div>
  )
}

/** One rating: the question and 5 tappable buttons (1 to 5). */
function RatingRow({ id, label, value, onChange, lo, hi }: { id: string; label: string; value: number; onChange: (v: number) => void; lo: string; hi: string }) {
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
            onClick={() => onChange(n)}
            className={cn(
              "num flex size-11 items-center justify-center rounded-[10px] border-2 font-display text-lg font-extrabold transition-colors duration-150 lg:size-10",
              value === n ? "border-ink bg-tangerine shadow-sticker-sm" : "border-soft-line bg-card hover:border-ink hover:bg-hover",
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
