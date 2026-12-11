import { BellRing, CalendarDays, MessageSquareWarning } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { OptionCard, PersonAvatar } from "@/components/bits"
import { FeedbackPanel, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { PEOPLE } from "@/content/company"
import { CANCEL_ACTIONS, CANCEL_CONTEXT, CANCEL_MESSAGE, CANCEL_PICK, HM_PUSH, HM_REPLIES, RUSH_STOP } from "@/content/crisis"
import { useGame } from "@/game/store"
import { playNotify } from "@/lib/sound"

export function Crisis() {
  const { session, cvs, outcome, update, next, setClockExtra } = useGame()
  const saved = session?.crisis
  const [showNote, setShowNote] = useState(!!saved)
  const [actions, setActions] = useState<string[]>(saved?.actions ?? [])
  const [part1Done, setPart1Done] = useState(!!saved)
  const [showHm, setShowHm] = useState(!!saved)
  const [reply, setReply] = useState(saved?.hmReply ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  const cand = PEOPLE.cancel
  const hm = PEOPLE.hm
  const buzz = cvs.find((c) => c.archetype === "buzzword")

  useEffect(() => {
    if (saved) return
    const t = setTimeout(() => {
      setShowNote(true)
      playNotify()
    }, 900)
    return () => clearTimeout(t)
  }, [saved])

  useEffect(() => setClockExtra(part1Done ? 20 : 0), [part1Done, setClockExtra])

  const toggle = (id: string) => {
    if (part1Done) return
    setActions((a) => (a.includes(id) ? a.filter((x) => x !== id) : a.length < CANCEL_PICK ? [...a, id] : a))
  }

  const confirm1 = () => {
    setPart1Done(true)
    setTimeout(() => {
      setShowHm(true)
      playNotify()
    }, 700)
  }

  const submit = () => {
    update({ crisis: { actions, hmReply: reply } })
    setSubmitted(true)
    scrollToFeedback()
  }

  const chosenReply = HM_REPLIES.find((r) => r.id === reply)

  return (
    <StepShell stage="crisis">
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="rounded-xl border bg-card p-4 shadow-soft">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <CalendarDays className="size-4 text-primary" /> Lịch chiều nay
          </h2>
          <ul className="space-y-2 text-sm">
            <li className="rounded-lg border-l-4 border-stone-300 bg-stone-50 px-3 py-2">
              <span className="num font-semibold">14:00</span> Phone screen
            </li>
            <li className="rounded-lg border-l-4 border-highlight bg-highlight-soft/50 px-3 py-2">
              <span className="num font-semibold">16:00</span> Phỏng vấn vòng 2 · {cand.name}
              <div className="text-xs text-muted-foreground">Phòng họp 3B · 2 người phỏng vấn</div>
            </li>
            <li className="rounded-lg border-l-4 border-primary bg-secondary px-3 py-2">
              <span className="num font-semibold">17:00</span> Gửi offer
            </li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">Pipeline hôm nay: <span className="num">{outcome?.kpi.pipeline ?? 0}</span> ứng viên</p>
        </div>

        <div className="space-y-5">
          <AnimatePresence>
            {showNote && (
              <motion.div
                initial={{ opacity: 0, x: 40, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 22 }}
                className="rounded-xl border-2 border-highlight bg-white p-4 shadow-lifted"
                role="alert"
              >
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-highlight-foreground">
                  <BellRing className="size-4 text-highlight" /> Tin nhắn mới · 15:45
                </div>
                <div className="flex gap-3">
                  <PersonAvatar seed={cand.seed} bg={cand.bg} name={cand.name} size={44} />
                  <div>
                    <div className="font-semibold">{cand.name}</div>
                    <p className="text-[15px]">{CANCEL_MESSAGE}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{CANCEL_CONTEXT}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {showNote && (
            <section className="rounded-xl border bg-card p-4 shadow-soft sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-lg">Sự cố 1: bạn làm gì ngay bây giờ?</h2>
                <span className="num text-sm text-muted-foreground">Chọn {CANCEL_PICK} · {actions.length}/{CANCEL_PICK}</span>
              </div>
              <div className="grid gap-2">
                {CANCEL_ACTIONS.map((a) => (
                  <OptionCard
                    key={a.id}
                    multi
                    selected={actions.includes(a.id)}
                    disabled={part1Done || (!actions.includes(a.id) && actions.length >= CANCEL_PICK)}
                    onToggle={() => toggle(a.id)}
                    result={part1Done && actions.includes(a.id) ? a.quality : undefined}
                    why={a.why}
                  >
                    {a.label}
                  </OptionCard>
                ))}
              </div>
              {!part1Done && (
                <div className="mt-4 flex justify-end">
                  <Button size="lg" disabled={actions.length !== CANCEL_PICK} onClick={confirm1}>
                    Xử lý
                  </Button>
                </div>
              )}
            </section>
          )}

          <AnimatePresence>
            {showHm && (
              <motion.section
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border bg-card p-4 shadow-soft sm:p-5"
              >
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-highlight-foreground">
                  <MessageSquareWarning className="size-4 text-highlight" /> Sự cố 2 · 16:05
                </div>
                <div className="mb-4 flex items-end gap-2">
                  <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={36} />
                  <div className="space-y-1.5">
                    {HM_PUSH.map((m) => (
                      <div key={m} className="max-w-xl rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-[15px] shadow-soft ring-1 ring-stone-200">
                        {m}
                      </div>
                    ))}
                  </div>
                </div>
                <h2 className="mb-2 text-lg">Bạn trả lời chị Chi Lan thế nào?</h2>
                <div className="grid gap-2" role="radiogroup">
                  {HM_REPLIES.map((r) => (
                    <OptionCard
                      key={r.id}
                      selected={reply === r.id}
                      disabled={submitted}
                      onToggle={() => setReply(r.id)}
                      result={submitted && reply === r.id ? r.quality : undefined}
                      why={r.why}
                    >
                      {r.label}
                    </OptionCard>
                  ))}
                </div>
                {!submitted && (
                  <div className="mt-4 flex justify-end">
                    <Button size="lg" disabled={!reply} onClick={submit}>
                      Gửi trả lời
                    </Button>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {submitted && (
        <FeedbackPanel
          headline="Sự cố là một phần của công việc"
          output={
            <div className="space-y-2 text-[15px]">
              <p>
                <strong>Với ứng viên:</strong> {actions.length} hành động (đánh dấu ở trên).
              </p>
              <p>
                <strong>Với Hiring Manager:</strong> {chosenReply?.label.split(":")[0]}
              </p>
              {reply === "rush" && buzz && (
                <p className="rounded-lg bg-highlight-soft/70 p-3 text-sm text-highlight-foreground">{RUSH_STOP(buzz.name)}</p>
              )}
            </div>
          }
          criteria={[
            { label: "Giữ liên lạc thân thiện với ứng viên", met: actions.includes("call") },
            { label: "Báo sớm cho Hiring Manager và người phỏng vấn", met: actions.includes("notify") },
            { label: "Không trách móc hay loại vội ứng viên", met: !actions.some((a) => ["scold", "remove", "wait"].includes(a)) },
            { label: "Trả lời Hiring Manager bằng số liệu và giải pháp", met: reply === "data", note: reply === "clarify" ? "Hỏi lại ưu tiên là tốt; thêm số liệu sẽ thuyết phục hơn." : undefined },
            { label: "Không bỏ qua tiêu chí chỉ để tuyển nhanh", met: reply !== "rush" },
          ]}
          facts={["candidateSilent", "leadTime"]}
          onContinue={next}
          continueLabel="Sang 17:00 · Offer"
        />
      )}
    </StepShell>
  )
}
