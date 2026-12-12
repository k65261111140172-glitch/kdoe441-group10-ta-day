import { Check, ChevronDown, Copy } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { NextButton, StepShell, Task } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { COMP_BY_KEY } from "@/content/competencies"
import { FEEDBACK_QUESTIONS, REACH_OUT, REFLECTION_QUESTIONS } from "@/content/reflection"
import { COURSE_LABELS, nextLabel } from "@/content/steps"
import { useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { cn } from "@/lib/utils"
import { Rating } from "@/screens/TestScreen"

type Feedback = { usefulness: number; intention: number; comment: string }

export function Reflection() {
  const { session, outcome, update, next, review } = useGame()
  const [draft] = useState(() => (session?.reflection ? undefined : loadDraft<{ answers: string[]; checks: boolean[]; fb?: Feedback }>(session?.id, "reflection")))
  const [answers, setAnswers] = useState<string[]>(session?.reflection?.answers ?? draft?.answers ?? REFLECTION_QUESTIONS.map(() => ""))
  const [checks, setChecks] = useState<boolean[]>(session?.reflection?.checklist ?? draft?.checks ?? REACH_OUT.checklist.map(() => false))
  const [fb, setFb] = useState<Feedback>(session?.feedback ?? draft?.fb ?? { usefulness: 0, intention: 0, comment: "" })
  useDraft(session?.id, "reflection", { answers, checks, fb }, !review)
  const [copied, setCopied] = useState(false)
  const [showTpl, setShowTpl] = useState(false)
  const weakest = outcome?.weakest ? COMP_BY_KEY[outcome.weakest] : undefined
  const canGo = answers.some((a) => a.trim().length >= 3)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(REACH_OUT.template)
      setCopied(true)
      toast.success("Đã sao chép mẫu tin nhắn")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast("Không sao chép được. Hãy bôi đen và sao chép thủ công.")
    }
  }

  const primary = (
    <NextButton
      label={nextLabel("reflection")}
      disabled={!canGo}
      reason="Viết ít nhất 1 câu trả lời để tiếp tục"
      onReason={() => document.getElementById("r0")?.focus()}
      onClick={() => {
        update({
          reflection: {
            answers: answers.map((a) => a.trim().normalize("NFC")),
            checklist: checks,
          },
          feedback: { ...fb, comment: fb.comment.trim().normalize("NFC") },
        })
        clearDraft(session?.id, "reflection")
        next()
      }}
    />
  )
  const task = canGo ? (
    <Task n="2/2" done>
      Xong. Xem kế hoạch 30 ngày rồi bấm “{nextLabel("reflection")}”.
    </Task>
  ) : (
    <Task n="1/2">Trả lời ít nhất 1 câu hỏi bên dưới.</Task>
  )

  return (
    <StepShell stage="reflection" primary={primary} task={task} wide>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section aria-labelledby="refl-h">
          <h2 id="refl-h" className="text-base">
            {COURSE_LABELS.reflection}
          </h2>
          <p className="mb-3 text-sm">Mỗi câu 1–3 câu trả lời, không ghi thông tin cá nhân.</p>
          <div className="space-y-3">
            {REFLECTION_QUESTIONS.map((q, i) => (
              <div key={q}>
                <label htmlFor={`r${i}`} className="text-[15px] font-medium">
                  <span className="num">{i + 1}.</span> {q}
                </label>
                <Textarea
                  id={`r${i}`}
                  value={answers[i]}
                  readOnly={!!review}
                  onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
                  className="mt-1 min-h-16"
                  maxLength={600}
                  data-reflection={i}
                  data-next-action={!canGo && !review && i === 0 ? "" : undefined}
                />
              </div>
            ))}
          </div>

          <fieldset className="mt-5 rounded-lg border bg-card p-4" disabled={!!review} data-feedback>
            <legend className="px-1 text-[15px] font-semibold">Góp ý cho nhóm</legend>
            <Rating label={FEEDBACK_QUESTIONS.usefulness} value={fb.usefulness} onChange={(v) => setFb({ ...fb, usefulness: v })} lo="Không hữu ích" hi="Rất hữu ích" />
            <Rating label={FEEDBACK_QUESTIONS.intention} value={fb.intention} onChange={(v) => setFb({ ...fb, intention: v })} lo="Không muốn" hi="Rất muốn" />
            <label htmlFor="comment" className="text-sm font-medium">
              {FEEDBACK_QUESTIONS.comment}
            </label>
            <Textarea id="comment" value={fb.comment} readOnly={!!review} onChange={(e) => setFb({ ...fb, comment: e.target.value })} className="mt-1 min-h-14" maxLength={800} />
            <p className="mt-1 text-[13px]">Không ghi tên hay thông tin liên lạc.</p>
          </fieldset>
        </section>

        <section aria-labelledby="next30-h">
          <h2 id="next30-h" className="text-base">
            30 ngày tới của bạn
          </h2>
          <div className="mt-2 rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold">1. {REACH_OUT.title}</h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTpl(!showTpl)}
                aria-expanded={showTpl}
                className="inline-flex items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline"
              >
                {showTpl ? "Ẩn mẫu tin nhắn" : "Xem mẫu tin nhắn"}
                <ChevronDown className={cn("size-4 transition-transform duration-150", showTpl && "rotate-180")} aria-hidden />
              </button>
              <Button size="sm" variant="outline" onClick={copy} className="ml-auto gap-1.5" aria-label="Sao chép mẫu tin nhắn">
                {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />} Sao chép
              </Button>
            </div>
            {showTpl && <pre className="mt-2 whitespace-pre-wrap rounded-md border bg-subtle p-3 font-sans text-sm leading-relaxed">{REACH_OUT.template}</pre>}
            <ul className="mt-3 space-y-1 border-t pt-3">
              {REACH_OUT.checklist.map((c, i) => (
                <li key={c}>
                  <label className="flex cursor-pointer items-start gap-2 text-sm leading-snug">
                    <input
                      type="checkbox"
                      checked={checks[i]}
                      disabled={!!review}
                      onChange={() => setChecks(checks.map((v, j) => (j === i ? !v : v)))}
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    <span className={cn(checks[i] && "line-through")}>{c}</span>
                  </label>
                </li>
              ))}
            </ul>
            {weakest && (
              <div className="mt-3 border-t pt-3">
                <h3 className="text-sm font-semibold">2 và 3. Chuẩn bị {weakest.name}</h3>
                <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-snug">
                  {weakest.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
          <p className="mt-2 text-[13px]">Gợi ý để khám phá nghề, không đảm bảo kết quả nghề nghiệp nào.</p>
        </section>
      </div>
    </StepShell>
  )
}
