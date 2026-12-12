import { useState } from "react"
import { OptionCard } from "@/components/bits"
import { NextButton, StepShell } from "@/components/StepShell"
import { TEST_QUESTIONS, type TestAnswers } from "@/content/tests"
import { FEEDBACK_QUESTIONS } from "@/content/reflection"
import { useGame } from "@/game/store"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export function TestScreen({ mode }: { mode: "pre" | "post" }) {
  const { session, update, next } = useGame()
  const [ans, setAns] = useState<TestAnswers>(() => (mode === "pre" ? session?.pre : session?.post) ?? {})
  const [fb, setFb] = useState(session?.feedback ?? { usefulness: 0, intention: 0, comment: "" })
  const allAnswered = TEST_QUESTIONS.every((q) => (ans[q.id] ?? []).length > 0)
  const fbDone = mode === "pre" || (fb.usefulness > 0 && fb.intention > 0)

  const toggle = (qid: string, oid: string, multi: boolean) => {
    const cur = ans[qid] ?? []
    const nextVals = multi ? (cur.includes(oid) ? cur.filter((x) => x !== oid) : [...cur, oid]) : [oid]
    setAns({ ...ans, [qid]: nextVals })
  }

  const submit = () => {
    if (mode === "pre") update({ pre: ans })
    else update({ post: ans, feedback: { ...fb, comment: fb.comment.normalize("NFC") } })
    next()
  }

  const hint = !allAnswered ? "Trả lời đủ 5 câu để tiếp tục." : !fbDone ? "Chọn mức đánh giá cho 2 câu góp ý." : ""

  return (
    <StepShell
      stage={mode === "pre" ? "pretest" : "posttest"}
      primary={
        <div className="flex flex-wrap items-center justify-end gap-3">
          {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
          <NextButton label={mode === "pre" ? "Nộp bài, bắt đầu 09:00" : "Nộp bài, xem kết quả"} disabled={!allAnswered || !fbDone} onClick={submit} />
        </div>
      }
    >
      <p className="mb-6 max-w-2xl text-muted-foreground">
        {mode === "pre"
          ? "Trả lời theo hiểu biết hiện tại, không cần tra cứu. Đáp án được giải thích ở cuối trò chơi. Sau khi nộp, bạn không mở lại bài này được."
          : "Cùng 5 câu hỏi như lúc đầu. Trả lời theo những gì bạn hiểu bây giờ, rồi cho nhóm xin 3 góp ý ngắn."}
      </p>
      <div className="max-w-3xl divide-y border-y">
        {TEST_QUESTIONS.map((q, i) => (
          <fieldset key={q.id} className="py-6">
            <legend className="sr-only">Câu {i + 1}</legend>
            <h2 className="mb-3 text-base font-semibold leading-snug">
              <span className="num mr-1.5 text-muted-foreground">{i + 1}.</span>
              {q.q}
            </h2>
            {q.case && (
              <div className="mb-3 rounded-md border bg-subtle p-3 text-sm">
                <p className="mb-2">{q.case.intro}</p>
                <ul className="space-y-1">
                  {q.case.rows.map((r) => (
                    <li key={r.who} className="flex gap-2">
                      <span className="num w-5 shrink-0 font-semibold">{r.who}</span>
                      <span>{r.facts}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="grid gap-2" role={q.type === "multi" ? "group" : "radiogroup"} aria-label={q.q}>
              {q.options.map((o) => (
                <OptionCard
                  key={o.id}
                  multi={q.type === "multi"}
                  selected={(ans[q.id] ?? []).includes(o.id)}
                  onToggle={() => toggle(q.id, o.id, q.type === "multi")}
                >
                  {o.label}
                </OptionCard>
              ))}
            </div>
          </fieldset>
        ))}

        {mode === "post" && (
          <fieldset className="py-6">
            <legend className="sr-only">Góp ý</legend>
            <h2 className="mb-4 text-base font-semibold">Góp ý cho nhóm</h2>
            <Rating label={FEEDBACK_QUESTIONS.usefulness} value={fb.usefulness} onChange={(v) => setFb({ ...fb, usefulness: v })} lo="Không hữu ích" hi="Rất hữu ích" />
            <Rating label={FEEDBACK_QUESTIONS.intention} value={fb.intention} onChange={(v) => setFb({ ...fb, intention: v })} lo="Không muốn" hi="Rất muốn" />
            <label className="mt-4 block text-sm font-medium" htmlFor="comment">
              {FEEDBACK_QUESTIONS.comment}
            </label>
            <Textarea
              id="comment"
              value={fb.comment}
              onChange={(e) => setFb({ ...fb, comment: e.target.value })}
              className="mt-1.5 min-h-24"
              placeholder="Vui lòng không ghi tên hay thông tin liên lạc."
              maxLength={800}
            />
          </fieldset>
        )}
      </div>
    </StepShell>
  )
}

function Rating({ label, value, onChange, lo, hi }: { label: string; value: number; onChange: (v: number) => void; lo: string; hi: string }) {
  return (
    <div className="mb-4">
      <div className="mb-2 text-sm font-medium" id={label}>
        {label}
      </div>
      <div role="radiogroup" aria-labelledby={label} className="flex gap-2">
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
      <div className="mt-1 flex max-w-[15rem] justify-between text-xs text-muted-foreground">
        <span>1 = {lo}</span>
        <span>5 = {hi}</span>
      </div>
    </div>
  )
}
