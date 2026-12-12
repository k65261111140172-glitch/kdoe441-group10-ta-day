import { nextLabel } from "@/content/steps"
import { BellRing, Timer } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { OptionCard, PersonAvatar } from "@/components/bits"
import { TypingIndicator, bubbleMotion, typeOut } from "@/components/Chat"
import { FeedbackPanel, NextButton, StepShell, Task, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { PEOPLE } from "@/content/company"
import { CANCEL_ACTIONS, CANCEL_CONTEXT, CANCEL_MESSAGE, CANCEL_PICK, CRISIS_SECONDS, HM_PUSH, HM_REPLIES, RUSH_STOP, TIMEOUT_NOTE } from "@/content/crisis"
import { useGame } from "@/game/store"
import { useSettings } from "@/lib/settings"
import { playNotify, playSfx } from "@/lib/sound"
import { scaled } from "@/lib/timing"
import { cn } from "@/lib/utils"

export function Crisis() {
  const { session, cvs, update, next, setClockExtra, review } = useGame()
  const settings = useSettings()
  const saved = session?.crisis
  const [open, setOpen] = useState(false)
  const [part, setPart] = useState<1 | 2>(saved ? 2 : 1)
  const [actions, setActions] = useState<string[]>(saved?.actions ?? [])
  const [reply, setReply] = useState(saved?.hmReply ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  const [timedOut, setTimedOut] = useState(saved?.timedOut ?? false)
  const [limit, setLimit] = useState(CRISIS_SECONDS)
  const [left, setLeft] = useState(CRISIS_SECONDS)
  const started = useRef(false)
  /** How many of the Hiring Manager's push messages have arrived (typing first). */
  const [pushShown, setPushShown] = useState(saved ? HM_PUSH.length : 0)
  const [hmTyping, setHmTyping] = useState(false)
  const cand = PEOPLE.cancel
  const hm = PEOPLE.hm
  const buzz = cvs.find((c) => c.archetype === "buzzword")
  const timerOn = !settings.noTimeLimit && !submitted && !review

  // The cancellation arrives a moment after the step opens.
  useEffect(() => {
    if (saved || review) return
    const t = setTimeout(() => {
      setOpen(true)
      started.current = true
      playNotify()
    }, scaled(700))
    return () => clearTimeout(t)
  }, [saved, review])

  // Optional countdown (Settings: "Không giới hạn thời gian" turns it off).
  useEffect(() => {
    if (!timerOn || !started.current || timedOut) return
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [timerOn, timedOut, open])
  useEffect(() => {
    if (timerOn && started.current && left === 0 && !timedOut) {
      setTimedOut(true)
      playSfx("error")
    }
  }, [left, timerOn, timedOut])

  useEffect(() => {
    setClockExtra(part === 2 ? 20 : 0)
  }, [part, setClockExtra])

  const toggle = (id: string) => {
    if (part !== 1 || review) return
    setActions((a) => (a.includes(id) ? a.filter((x) => x !== id) : a.length < CANCEL_PICK ? [...a, id] : a))
  }

  const toPart2 = async () => {
    setPart(2)
    playNotify()
    for (let i = 0; i < HM_PUSH.length; i++) {
      setHmTyping(true)
      await typeOut(HM_PUSH[i])
      setHmTyping(false)
      setPushShown(i + 1)
    }
  }

  const submit = () => {
    update({
      crisis: {
        actions,
        hmReply: reply,
        ...(timedOut ? { timedOut: true } : {}),
      },
    })
    setSubmitted(true)
    setOpen(false)
    scrollToFeedback()
  }

  const extend = () => {
    setLimit(CRISIS_SECONDS * 10)
    setLeft((s) => s + CRISIS_SECONDS * 9)
  }

  const chosenReply = HM_REPLIES.find((r) => r.id === reply)

  const task = submitted ? (
    <Task n="2/2" done>
      Xong. Xem kết quả rồi sang bước Offer.
    </Task>
  ) : started.current ? (
    <Task n={`Sự cố ${part}/2`}>{part === 1 ? `${cand.name} hủy phỏng vấn 16:00. Chọn 2 việc làm ngay.` : "Trả lời chị Chi Lan đang hối thúc."}</Task>
  ) : (
    <Task n="Sự cố 0/2">Đọc lịch chiều nay. Tin nhắn mới sắp đến.</Task>
  )

  const primary = submitted ? (
    <NextButton label={nextLabel("crisis")} onClick={next} />
  ) : !review ? (
    <Button onClick={() => setOpen(true)} data-open-crisis>
      {started.current ? "Tiếp tục xử lý sự cố" : "Mở tin nhắn mới"}
    </Button>
  ) : undefined

  const schedule = (
    <section className="rounded-lg border bg-card" aria-labelledby="sched-h">
      <h2 id="sched-h" className="border-b px-4 py-2.5 text-base">
        Lịch chiều nay
      </h2>
      <ul className="divide-y text-sm">
        <li className="flex gap-3 px-4 py-2.5">
          <span className="num w-12 font-semibold">14:00</span> Phone screen, đã xong
        </li>
        <li className="flex gap-3 px-4 py-2.5">
          <span className="num w-12 font-semibold">16:00</span>
          <span>
            Phỏng vấn vòng 2 với {cand.name}, phòng họp 3B
            {(started.current || saved) && <span className="block font-medium text-accent-800">Ứng viên vừa báo hủy</span>}
          </span>
        </li>
        <li className="flex gap-3 px-4 py-2.5">
          <span className="num w-12 font-semibold">17:00</span> Gửi offer
        </li>
      </ul>
    </section>
  )

  return (
    <StepShell stage="crisis" task={task} primary={primary}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {schedule}
        {(submitted || review) && saved && (
          <section className="rounded-lg border bg-card p-4 text-sm" aria-label="Lựa chọn của bạn">
            <h2 className="mb-1.5 text-base">Bạn đã xử lý</h2>
            <ul className="list-disc space-y-0.5 pl-5">
              {saved.actions.map((id) => (
                <li key={id}>{CANCEL_ACTIONS.find((a) => a.id === id)?.label}</li>
              ))}
              <li>{HM_REPLIES.find((r) => r.id === saved.hmReply)?.label}</li>
            </ul>
          </section>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[92dvh] flex-col gap-0 p-0 sm:max-w-3xl" aria-describedby="crisis-desc">
          <div className="flex items-center gap-3 border-b px-5 py-3 pr-12">
            <BellRing className="size-4 shrink-0 text-accent-700" aria-hidden />
            <DialogTitle className="text-base">{part === 1 ? "Sự cố 1: ứng viên hủy lịch" : "Sự cố 2: Hiring Manager hối thúc"}</DialogTitle>
            <span className="num ml-auto rounded-sm border border-accent-200 bg-accent-50 px-1.5 py-0.5 text-sm font-semibold text-accent-800">
              {part === 1 ? "15:45" : "16:05"}
            </span>
          </div>
          {timerOn && (
            <div className="flex items-center gap-3 border-b border-accent-200 bg-accent-50 px-5 py-2 text-sm text-accent-800" data-crisis-timer>
              <Timer className="size-4 shrink-0" aria-hidden />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent-200" aria-hidden>
                <div
                  className={cn("h-full rounded-full bg-accent-600 transition-[width] duration-1000 ease-linear", left < 20 && "bg-accent-800")}
                  style={{ width: `${(left / limit) * 100}%` }}
                />
              </div>
              <span className="num w-14 text-right text-base font-semibold" role="timer" aria-label="Thời gian còn lại">
                {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
              </span>
              {limit === CRISIS_SECONDS && !timedOut && (
                <button type="button" onClick={extend} className="rounded-sm font-medium text-accent-800 underline underline-offset-2 hover:text-gray-900" data-extend>
                  Cần thêm thời gian
                </button>
              )}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {timedOut && (
              <p className="mb-3 rounded-md border border-accent-200 bg-accent-50 p-2.5 text-sm text-accent-800" role="status">
                {TIMEOUT_NOTE}
              </p>
            )}
            {part === 1 ? (
              <>
                <div className="mb-4 flex gap-3">
                  <PersonAvatar seed={cand.seed} bg={cand.bg} name={cand.name} size={36} />
                  <div>
                    <div className="font-semibold">{cand.name}</div>
                    <p className="leading-snug">{CANCEL_MESSAGE}</p>
                    <p id="crisis-desc" className="mt-1 text-sm">
                      {CANCEL_CONTEXT}
                    </p>
                  </div>
                </div>
                <h3 className="mb-2 flex items-baseline justify-between text-base font-semibold">
                  Bạn làm gì ngay bây giờ?
                  <span className="num text-sm font-semibold text-brand-800">
                    Đã chọn {actions.length}/{CANCEL_PICK}
                  </span>
                </h3>
                <div className="grid gap-2 rounded-md border border-transparent p-1 md:grid-cols-2" data-next-action={actions.length < CANCEL_PICK && !review ? "" : undefined}>
                  {CANCEL_ACTIONS.map((a) => (
                    <OptionCard
                      key={a.id}
                      multi
                      selected={actions.includes(a.id)}
                      disabled={!actions.includes(a.id) && actions.length >= CANCEL_PICK}
                      onToggle={() => toggle(a.id)}
                    >
                      <span className="text-sm">{a.label}</span>
                    </OptionCard>
                  ))}
                </div>
              </>
            ) : (
              <>
                <DialogDescription className="sr-only">Chọn cách trả lời Hiring Manager.</DialogDescription>
                {pushShown > 0 && (
                  <div className="mb-3 flex items-end gap-2">
                    <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={32} />
                    <div className="space-y-1.5">
                      {HM_PUSH.slice(0, pushShown).map((m) => (
                        <motion.div key={m} {...bubbleMotion} className="max-w-xl rounded-lg border bg-subtle px-3 py-1.5 leading-snug">
                          {m}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
                {hmTyping && (
                  <div className="mb-3">
                    <TypingIndicator person={hm} />
                  </div>
                )}
                <h3 className="mb-2 text-base font-semibold">Bạn trả lời chị Chi Lan thế nào?</h3>
                <div
                  className="grid gap-2 rounded-md border border-transparent p-1"
                  role="radiogroup"
                  aria-label="Trả lời Hiring Manager"
                  data-next-action={!reply && pushShown === HM_PUSH.length && !review ? "" : undefined}
                >
                  {HM_REPLIES.map((r) => (
                    <OptionCard key={r.id} selected={reply === r.id} onToggle={() => setReply(r.id)}>
                      <span className="text-sm">{r.label}</span>
                    </OptionCard>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="flex items-center justify-end gap-3 border-t px-5 py-3">
            {part === 1 ? (
              <NextButton
                label="Xử lý lịch hủy"
                arrow={false}
                disabled={actions.length !== CANCEL_PICK}
                reason={`Chọn đủ ${CANCEL_PICK} việc (còn ${CANCEL_PICK - actions.length})`}
                onClick={toPart2}
                data-crisis-next
              />
            ) : (
              <NextButton label="Gửi trả lời" arrow={false} disabled={!reply} reason="Chọn 1 cách trả lời" onClick={submit} data-crisis-submit />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {submitted && (
        <FeedbackPanel
          headline="Kết quả xử lý sự cố"
          output={
            <div className="space-y-2">
              <p>Hướng trả lời Hiring Manager: “{chosenReply?.label.split(":")[0]}”.</p>
              {reply === "rush" && buzz && <p className="rounded-md border border-accent-200 bg-accent-50 p-2.5 text-sm text-accent-800">{RUSH_STOP(buzz.name)}</p>}
              <ul className="space-y-1 text-sm">
                {[...actions.map((id) => CANCEL_ACTIONS.find((a) => a.id === id)!), chosenReply!].filter(Boolean).map((o) => (
                  <li key={o.id}>
                    <span className="font-semibold">{o.quality === "good" ? "Tốt" : o.quality === "ok" ? "Tạm được" : "Chưa tốt"}:</span> {o.why}
                  </li>
                ))}
              </ul>
            </div>
          }
          criteria={[
            {
              label: "Giữ liên lạc thân thiện với ứng viên",
              met: actions.includes("call"),
            },
            {
              label: "Báo sớm cho Hiring Manager và người phỏng vấn",
              met: actions.includes("notify"),
            },
            {
              label: "Không trách móc hay loại vội ứng viên",
              met: !actions.some((a) => ["scold", "remove", "wait"].includes(a)),
            },
            {
              label: "Trả lời bằng số liệu và giải pháp",
              met: reply === "data",
              note: reply === "clarify" ? "Hỏi lại ưu tiên là tốt, thêm số liệu sẽ thuyết phục hơn." : undefined,
            },
            {
              label: "Không bỏ tiêu chí để tuyển nhanh",
              met: reply !== "rush",
            },
          ]}
          facts={["candidateSilent", "leadTime"]}
        />
      )}
    </StepShell>
  )
}
