import { ArrowRight } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { OptionCard } from "@/components/bits"
import { StepShell } from "@/components/StepShell"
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

  return (
    <StepShell stage={mode === "pre" ? "pretest" : "posttest"}>
      <p className="mb-6 max-w-2xl text-muted-foreground">
        {mode === "pre"
          ? "Trả lời theo hiểu biết hiện tại của bạn — không cần tra cứu. Đáp án sẽ được giải thích ở cuối trò chơi."
          : "Cùng 5 câu hỏi như lúc đầu. Trả lời theo những gì bạn hiểu bây giờ, sau đó cho nhóm xin 3 góp ý ngắn."}
      </p>
      <div className="space-y-6">
        {TEST_QUESTIONS.map((q, i) => (
          <fieldset key={q.id} className="rounded-xl border bg-card p-4 shadow-soft sm:p-5">
            <legend className="sr-only">Câu {i + 1}</legend>
            <div className="mb-3 flex gap-3">
              <span className="num flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">
                {i + 1}
              </span>
              <h2 className="text-[17px] font-semibold leading-snug">{q.q}</h2>
            </div>
            {q.case && (
              <div className="mb-3 rounded-lg bg-muted/70 p-3 text-sm">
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
          <fieldset className="rounded-xl border bg-card p-4 shadow-soft sm:p-5">
            <legend className="sr-only">Góp ý</legend>
            <h2 className="mb-4 text-[17px]">Góp ý cho nhóm</h2>
            <Rating label={FEEDBACK_QUESTIONS.usefulness} value={fb.usefulness} onChange={(v) => setFb({ ...fb, usefulness: v })} lo="Không hữu ích" hi="Rất hữu ích" />
            <Rating label={FEEDBACK_QUESTIONS.intention} value={fb.intention} onChange={(v) => setFb({ ...fb, intention: v })} lo="Không muốn" hi="Rất muốn" />
            <label className="mt-4 block text-[15px] font-medium" htmlFor="comment">
              {FEEDBACK_QUESTIONS.comment}
            </label>
            <Textarea
              id="comment"
              value={fb.comment}
              onChange={(e) => setFb({ ...fb, comment: e.target.value })}
              className="mt-2 min-h-24"
              placeholder="Vui lòng không ghi tên hay thông tin liên lạc."
              maxLength={800}
            />
          </fieldset>
        )}
      </div>

      <div className="mt-6 flex flex-col items-end gap-2">
        {!allAnswered && <p className="text-sm text-muted-foreground">Hãy trả lời đủ 5 câu để tiếp tục.</p>}
        {allAnswered && !fbDone && <p className="text-sm text-muted-foreground">Chọn mức đánh giá cho 2 câu góp ý.</p>}
        <Button
          size="lg"
          disabled={!allAnswered || !fbDone}
          className="gap-2"
          onClick={() => {
            if (mode === "pre") update({ pre: ans })
            else update({ post: ans, feedback: { ...fb, comment: fb.comment.normalize("NFC") } })
            next()
          }}
        >
          {mode === "pre" ? "Bắt đầu lúc 09:00" : "Xem kết quả trước & sau"} <ArrowRight className="size-4" />
        </Button>
      </div>
    </StepShell>
  )
}

function Rating({ label, value, onChange, lo, hi }: { label: string; value: number; onChange: (v: number) => void; lo: string; hi: string }) {
  return (
    <div className="mb-4">
      <div className="mb-2 text-[15px] font-medium" id={label}>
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
              "num flex size-11 items-center justify-center rounded-lg border text-base font-semibold transition-colors hover:border-primary",
              value === n ? "border-primary bg-primary text-white" : "bg-white",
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
