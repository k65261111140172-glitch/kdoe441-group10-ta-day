import { Check, Copy } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import contact from "@/assets/illustrations/undraw_contact-us_s4jn.svg"
import { SectionTitle } from "@/components/bits"
import { NextButton, StepShell } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { COMP_BY_KEY } from "@/content/competencies"
import { REACH_OUT, REFLECTION_QUESTIONS } from "@/content/reflection"
import { COURSE_LABELS } from "@/content/steps"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

export function Reflection() {
  const { session, outcome, update, next, review } = useGame()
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
      toast("Không sao chép được. Hãy bôi đen và sao chép thủ công.")
    }
  }

  const primary = (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {!canGo && <span className="text-sm text-muted-foreground">Trả lời ít nhất 1 câu hỏi để tiếp tục</span>}
      <NextButton
        label="Làm bài kiểm tra sau"
        disabled={!canGo}
        onClick={() => {
          update({ reflection: { answers: answers.map((a) => a.trim().normalize("NFC")), checklist: checks } })
          next()
        }}
      />
    </div>
  )

  return (
    <StepShell stage="reflection" primary={primary}>
      <section>
        <SectionTitle>{COURSE_LABELS.reflection}</SectionTitle>
        <p className="-mt-2 text-sm text-muted-foreground">Viết ngắn gọn, 1–3 câu cho mỗi câu hỏi. Không ghi thông tin cá nhân.</p>
        <div className="mt-4 space-y-5">
          {REFLECTION_QUESTIONS.map((q, i) => (
            <div key={q}>
              <label htmlFor={`r${i}`} className="font-medium">
                <span className="num">{i + 1}.</span> {q}
              </label>
              <Textarea
                id={`r${i}`}
                value={answers[i]}
                readOnly={!!review}
                onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
                className="mt-1.5 min-h-20"
                maxLength={600}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 border-t pt-8">
        <SectionTitle>30 ngày tới của bạn</SectionTitle>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div>
            <div className="text-sm font-medium text-muted-foreground">Hành động 1 · cho mọi người chơi</div>
            <h3 className="mt-0.5 text-base font-semibold">{REACH_OUT.title}</h3>
            <div className="relative mt-3">
              <pre className="whitespace-pre-wrap rounded-md border bg-subtle p-3 pr-12 font-sans text-sm leading-relaxed">{REACH_OUT.template}</pre>
              <Button size="icon-sm" variant="outline" onClick={copy} className="absolute right-2 top-2" aria-label="Sao chép mẫu tin nhắn">
                {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
              </Button>
            </div>
            <div className="mt-5 font-semibold">Checklist</div>
            <ul className="mt-2 space-y-1.5">
              {REACH_OUT.checklist.map((c, i) => (
                <li key={c}>
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={checks[i]}
                      disabled={!!review}
                      onChange={() => setChecks(checks.map((v, j) => (j === i ? !v : v)))}
                      className="mt-1 size-4 shrink-0 accent-primary"
                    />
                    <span className={cn(checks[i] && "text-muted-foreground line-through")}>{c}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            <img src={contact} alt="" className="mx-auto hidden w-48 lg:block" />
            {weakest && (
              <div className="rounded-lg border bg-card p-4">
                <div className="text-sm font-medium text-muted-foreground">Hành động 2 và 3 · cho năng lực cần chuẩn bị nhất</div>
                <div className="mt-0.5 font-semibold">{weakest.name}</div>
                <ol className="mt-3 space-y-3">
                  {weakest.actions.map((a, i) => (
                    <li key={a} className="flex gap-2.5">
                      <span className="num w-5 shrink-0 font-semibold text-muted-foreground">{i + 2}.</span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <p className="text-sm text-muted-foreground">Đây là gợi ý để khám phá nghề, không đảm bảo kết quả nghề nghiệp nào.</p>
          </div>
        </div>
      </section>
    </StepShell>
  )
}
