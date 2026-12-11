import { ArrowRight, Check, Copy, MessageCircleQuestion, Rocket } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import contact from "@/assets/illustrations/undraw_contact-us_s4jn.svg"
import { CourseLabel } from "@/components/bits"
import { StepShell } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { COMP_BY_KEY } from "@/content/competencies"
import { REACH_OUT, REFLECTION_QUESTIONS } from "@/content/reflection"
import { COURSE_LABELS } from "@/content/steps"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

export function Reflection() {
  const { session, outcome, update, next } = useGame()
  const [answers, setAnswers] = useState<string[]>(session?.reflection?.answers ?? REFLECTION_QUESTIONS.map(() => ""))
  const [checks, setChecks] = useState<boolean[]>(session?.reflection?.checklist ?? REACH_OUT.checklist.map(() => false))
  const [copied, setCopied] = useState(false)
  const weakest = outcome?.weakest ? COMP_BY_KEY[outcome.weakest] : undefined
  const canGo = answers.some((a) => a.trim().length >= 3)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(REACH_OUT.template)
      setCopied(true)
      toast.success("Đã sao chép mẫu tin nhắn")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast("Không sao chép được — hãy bôi đen và sao chép thủ công.")
    }
  }

  return (
    <StepShell stage="reflection">
      <section className="rounded-xl border bg-card p-4 shadow-lifted sm:p-5">
        <CourseLabel icon={<MessageCircleQuestion className="size-3.5" />}>{COURSE_LABELS.reflection}</CourseLabel>
        <p className="mt-1 text-sm text-muted-foreground">Viết ngắn gọn, 1–3 câu cho mỗi câu hỏi. Không ghi thông tin cá nhân.</p>
        <div className="mt-4 space-y-4">
          {REFLECTION_QUESTIONS.map((q, i) => (
            <div key={q}>
              <label htmlFor={`r${i}`} className="text-[15px] font-medium">
                <span className="num text-primary">{i + 1}.</span> {q}
              </label>
              <Textarea
                id={`r${i}`}
                value={answers[i]}
                onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
                className="mt-1.5 min-h-20"
                maxLength={600}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border bg-card p-4 shadow-soft sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Rocket className="size-5 text-primary" />
          <h2 className="text-xl">30 ngày tới của bạn</h2>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-xl border-2 border-primary/30 bg-secondary/40 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-primary">Hành động 1 · cho mọi người chơi</div>
            <h3 className="mt-1 text-lg">{REACH_OUT.title}</h3>
            <div className="relative mt-3">
              <pre className="whitespace-pre-wrap rounded-lg border bg-white p-3 pr-12 font-sans text-sm leading-relaxed">{REACH_OUT.template}</pre>
              <Button size="icon-sm" variant="outline" onClick={copy} className="absolute right-2 top-2" aria-label="Sao chép mẫu tin nhắn">
                {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
              </Button>
            </div>
            <div className="mt-4 text-sm font-semibold">Checklist</div>
            <ul className="mt-2 space-y-1.5">
              {REACH_OUT.checklist.map((c, i) => (
                <li key={c}>
                  <label className="flex cursor-pointer items-start gap-2.5 text-[15px]">
                    <input
                      type="checkbox"
                      checked={checks[i]}
                      onChange={() => setChecks(checks.map((v, j) => (j === i ? !v : v)))}
                      className="mt-1 size-4 shrink-0 accent-[#0f766e]"
                    />
                    <span className={cn(checks[i] && "text-muted-foreground line-through")}>{c}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            <img src={contact} alt="" className="mx-auto hidden w-56 lg:block" />
            {weakest && (
              <div className="rounded-xl border bg-white p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-highlight-foreground">
                  Hành động 2 & 3 · cho năng lực yếu nhất
                </div>
                <div className="mt-1 font-semibold">{weakest.name}</div>
                <ol className="mt-3 space-y-3 text-[15px]">
                  {weakest.actions.map((a, i) => (
                    <li key={a} className="flex gap-2.5">
                      <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-highlight-soft text-xs font-semibold text-highlight-foreground">
                        {i + 2}
                      </span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Đây là gợi ý để khám phá nghề, không đảm bảo kết quả nghề nghiệp nào.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 flex flex-col items-end gap-2">
        {!canGo && <p className="text-sm text-muted-foreground">Trả lời ít nhất 1 câu hỏi suy ngẫm để tiếp tục.</p>}
        <Button
          size="lg"
          disabled={!canGo}
          className="gap-2"
          onClick={() => {
            update({ reflection: { answers: answers.map((a) => a.trim().normalize("NFC")), checklist: checks } })
            next()
          }}
        >
          Làm bài kiểm tra sau <ArrowRight className="size-4" />
        </Button>
      </div>
    </StepShell>
  )
}
