import { ArrowLeft, Check, Copy, MessageCircleQuestion } from "lucide-react"
import { useState } from "react"
import { DocFrame } from "@/components/bits"
import { playCutscene } from "@/components/cutscene"
import { Details, NextButton, StepShell } from "@/components/StepShell"
import { systemToast } from "@/components/SystemToast"
import { Textarea } from "@/components/ui/textarea"
import { COMP_BY_KEY } from "@/content/competencies"
import { REACH_OUT, REFLECTION_QUESTIONS } from "@/content/reflection"
import { nextLabel } from "@/content/steps"
import { useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { cn } from "@/lib/utils"

/** One reflection question per part, then the 30-day plan. */
const PARTS = ["Điều bất ngờ nhất", "Bước khó nhất", "Năng lực muốn chuẩn bị", "Kế hoạch 30 ngày"]
const PLAN = REFLECTION_QUESTIONS.length

export function Reflection() {
  const { session, outcome, update, next, review } = useGame()
  const [draft] = useState(() => (session?.reflection ? undefined : loadDraft<{ answers: string[]; checks: boolean[]; part?: number }>(session?.id, "reflection")))
  const [answers, setAnswers] = useState<string[]>(session?.reflection?.answers ?? draft?.answers ?? REFLECTION_QUESTIONS.map(() => ""))
  const [checks, setChecks] = useState<boolean[]>(session?.reflection?.checklist ?? draft?.checks ?? REACH_OUT.checklist.map(() => false))
  /** 0 to 2 the questions, 3 the plan */
  const [part, setPart] = useState(() => Math.min(draft?.part ?? 0, PLAN))
  useDraft(session?.id, "reflection", { answers, checks, part }, !review)
  const [copied, setCopied] = useState(false)
  const weakest = outcome?.weakest ? COMP_BY_KEY[outcome.weakest] : undefined
  const canGo = answers.some((a) => a.trim().length >= 3)
  const shown = review ? PARTS.length : part

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(REACH_OUT.template)
      setCopied(true)
      systemToast("done", "Đã sao chép mẫu tin nhắn.")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      systemToast("note", "Không sao chép được, hãy bôi đen để sao chép.")
    }
  }

  const toFirst = () => {
    setPart(0)
    requestAnimationFrame(() => document.getElementById("r0")?.focus())
  }

  const save = () => {
    update({
      reflection: {
        answers: answers.map((a) => a.trim().normalize("NFC")),
        checklist: checks,
      },
    })
    clearDraft(session?.id, "reflection")
    // v1.9: the outro sits between the last step and the post-test; its "Tiếp tục" goes on to the post-test.
    // Once per playthrough: after a reload the button goes straight on.
    if (session && !session.outroSeen) {
      update({ outroSeen: true })
      playCutscene("outro", next)
    } else next()
  }

  const primary =
    review ? null : shown < PLAN ? (
      <NextButton label={shown === PLAN - 1 ? "Sang kế hoạch" : "Câu tiếp"} onClick={() => setPart(shown + 1)} data-part-next />
    ) : (
      <NextButton label={nextLabel("reflection")} disabled={!canGo} reason="Viết ít nhất 1 câu trả lời" onReason={toFirst} onClick={save} />
    )

  const back =
    !review && shown > 0 ? (
      <button type="button" onClick={() => setPart(shown - 1)} className="btn-ghost inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[15px]" data-back data-part-back>
        <ArrowLeft className="size-4" aria-hidden /> {shown === PLAN ? "Câu 3" : `Câu ${shown}`}
      </button>
    ) : undefined

  const hint = review ? "Xem lại câu trả lời và kế hoạch của bạn." : shown < PLAN ? "Viết 1 đến 3 câu, không ghi thông tin cá nhân." : "Đánh dấu việc bạn sẽ làm trong 30 ngày tới."

  const plan = (
    <DocFrame
      label="📋 Việc cần làm"
      actions={
        <button type="button" onClick={copy} className="btn-ghost inline-flex h-8 shrink-0 items-center gap-1.5 px-2.5 text-sm" aria-label="Sao chép mẫu tin nhắn" data-copy>
          {copied ? <Check className="size-4 text-money" aria-hidden /> : <Copy className="size-4" aria-hidden />} Sao chép mẫu
        </button>
      }
    >
      <h3 className="text-base">1. {REACH_OUT.title}</h3>
      <ul className="mt-2 space-y-1.5">
        {REACH_OUT.checklist.map((c, i) => (
          <li key={c}>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-snug">
              <input
                type="checkbox"
                checked={checks[i]}
                disabled={!!review}
                onChange={() => setChecks(checks.map((v, j) => (j === i ? !v : v)))}
                className="mt-0.5 size-[18px] shrink-0 accent-tangerine"
                data-check={i}
              />
              <span className={cn(checks[i] && "line-through")}>{c}</span>
            </label>
          </li>
        ))}
      </ul>
      {weakest && (
        <div className="mt-3 border-t border-dashed border-soft-line pt-3">
          <h3 className="text-base">2 và 3. Chuẩn bị {weakest.name}</h3>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-snug">
            {weakest.actions.map((a) => (
              <li key={a}>{a.replace(/\s*[–—]\s*/g, ", ")}</li>
            ))}
          </ol>
        </div>
      )}
      <p className="mt-3 text-[13px]">Gợi ý để khám phá nghề, không đảm bảo kết quả nghề nghiệp nào.</p>
    </DocFrame>
  )

  return (
    <StepShell stage="reflection" primary={primary} back={back} hint={hint} parts={PARTS} part={shown} onOpenPart={(i) => setPart(i)}>
      {shown < PLAN && (
        <div key={shown} className="sys-enter">
          <label htmlFor={`r${shown}`} className="flex items-start gap-3 font-display text-[1.15rem] font-bold leading-snug">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[10px] border-2 border-ink bg-butter">
              <MessageCircleQuestion className="size-5" />
            </span>
            <span className="min-w-0 pt-0.5">{REFLECTION_QUESTIONS[shown]}</span>
          </label>
          <Textarea
            id={`r${shown}`}
            value={answers[shown]}
            onChange={(e) => setAnswers(answers.map((a, j) => (j === shown ? e.target.value : a)))}
            className="mt-3 min-h-28 bg-card text-base"
            maxLength={600}
            data-reflection={shown}
            data-next-action={!canGo && shown === 0 ? "" : undefined}
          />
          <p className="num mt-1 text-right text-[13px]">{answers[shown].length}/600</p>
        </div>
      )}

      {shown === PLAN && (
        <div className="sys-enter space-y-3">
          {plan}
          <Details label="Mẫu tin nhắn">
            <pre className="whitespace-pre-wrap rounded-[10px] border-[1.5px] border-soft-line bg-peach p-3 font-sans text-sm leading-relaxed">{REACH_OUT.template}</pre>
          </Details>
        </div>
      )}

      {shown >= PARTS.length && (
        <div className="space-y-3">
          <DocFrame label="📝 Câu trả lời của bạn">
            <ol className="space-y-2.5">
              {REFLECTION_QUESTIONS.map((q, i) => (
                <li key={q}>
                  <p className="text-sm font-semibold">
                    <span className="num">{i + 1}.</span> {q}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm" data-reflection={i}>
                    {answers[i].trim() || "(bỏ trống)"}
                  </p>
                </li>
              ))}
            </ol>
          </DocFrame>
          {plan}
        </div>
      )}
    </StepShell>
  )
}
