import { nextLabel } from "@/content/steps"
import { X } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { OptionCard, QualityIcon, Situation } from "@/components/bits"
import { DialogueLine, TypingIndicator, bubbleMotion, typeOut } from "@/components/Chat"
import { Details, FeedbackPanel, FocusBlock, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { PEOPLE } from "@/content/company"
import { CANCEL_ACTIONS, CANCEL_CONTEXT, CANCEL_MESSAGE, CANCEL_PICK, CRISIS_SECONDS, HM_PUSH, HM_REPLIES, RUSH_STOP, TIMEOUT_NOTE } from "@/content/crisis"
import type { Option } from "@/content/types"
import { useGame } from "@/game/store"
import { hashStage, useHash } from "@/lib/nav"
import { reducedMotion, useSettings } from "@/lib/settings"
import { playNotify, playSfx } from "@/lib/sound"
import { scaled } from "@/lib/timing"
import { cn } from "@/lib/utils"
import { MeterInfo, MeterIntroSlot } from "@/components/meters"

const PARTS = ["Hủy lịch", "Hiring Manager giục"]

/** Short labels for the result rows after submitting (v1.8.2: the option cards show the full sentence). */
const SHORT: Record<string, string> = {
  call: "Gọi ngay ứng viên",
  notify: "Báo Hiring Manager",
  online: "Hẹn online 19:00",
  scold: "Email nhắc nhở",
  remove: "Xóa khỏi pipeline",
  wait: "Chờ đến 16:00",
  data: "Số liệu, fast-track",
  clarify: "Hỏi lại",
  rush: "Offer ngay",
  refuse: "Từ chối",
}

type Effect = { icon: "⏱" | "💰" | "⭐"; text: string; good: boolean }
/**
 * Consequence chips (⏱ thời gian, 💰 chi phí, ⭐ trải nghiệm ứng viên), read only from the option's
 * existing KPI effect and its feedback line. Shown after the choice, so they never give the answer away.
 */
function effectsOf(o: Option): Effect[] {
  const k = o.kpi ?? {}
  const out: Effect[] = []
  if (k.leadTime) out.push({ icon: "⏱", text: k.leadTime < 0 ? "Nhanh" : "Chậm", good: k.leadTime < 0 })
  else if (o.id === "notify") out.push({ icon: "⏱", text: "Nhanh", good: true })
  if (k.risk) out.push({ icon: "💰", text: "Rủi ro", good: false })
  if (k.cx) out.push({ icon: "⭐", text: k.cx > 0 ? "Tốt" : "Giảm", good: k.cx > 0 })
  return out
}


/** Content uses "15–20"; the UI writes ranges with "đến". */
const noDash = (t: string) => t.replace(/\s*[\u2013\u2014]\s*/g, " đến ")

const DIM: Record<Effect["icon"], string> = { "⏱": "Thời gian", "💰": "Chi phí", "⭐": "Trải nghiệm ứng viên" }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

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
  // This screen stays mounted (hidden) while the player reviews an earlier step: only show the dialog on its own route.
  const onScreen = hashStage(useHash()) === "crisis"
  const dialogOpen = open && onScreen && !submitted && !review

  // The cancellation arrives a moment after the step opens.
  useEffect(() => {
    if (saved || review) return
    const t = setTimeout(() => {
      setOpen(true)
      started.current = true
      playSfx("system-alert")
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
  const shown = submitted || review ? PARTS.length : part - 1
  const time = part === 1 ? "15:45" : "16:05"

  /** Pink alert: 🚨 Sự cố, the clock time, and the countdown ring (or the time-out note). */
  const alert = (body?: ReactNode) => (
    <div className="flex flex-col gap-3 rounded-[12px] sm:flex-row sm:items-start border-2 border-ink bg-pink p-3" data-crisis-alert>
      {timerOn && (
        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:gap-1">
          <MeterInfo id="timer" label={`Thời gian còn lại: ${Math.floor(left / 60)} phút ${left % 60} giây`} className="shrink-0">
            <span className="flex flex-col items-center gap-0.5">
              <Ring left={left} limit={limit} />
              <span className="text-[12px] font-semibold">Còn lại</span>
            </span>
          </MeterInfo>
          {limit === CRISIS_SECONDS && !timedOut && (
            <button type="button" onClick={extend} className="btn-ghost h-8 px-2 text-sm font-bold" aria-label="Cần thêm thời gian" title="Cần thêm thời gian" data-extend>
              <span aria-hidden>＋⏱</span>
            </button>
          )}
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {part === 1 && <span className="chip chip--crisis">🚨 Sự cố</span>}
          <span className="chip chip--time num">🕒 {time}</span>
        </div>
        {timedOut && (
          <p className="text-sm font-semibold" role="status">
            ⏱ {TIMEOUT_NOTE}
          </p>
        )}
        {body}
      </div>
    </div>
  )

  const dialogBody =
    part === 1 ? (
      <div className="space-y-3">
        {alert(<DialogueLine person={{ ...cand, name: "Gia Hân" }} text={CANCEL_MESSAGE.slice(CANCEL_MESSAGE.indexOf(". ") + 2)} />)}
        <MeterIntroSlot />
        <div data-decision="crisisActions">
        <Situation>Ứng viên vòng 2 của vị trí khác hủy buổi 16:00; hai người phỏng vấn đã đặt phòng. Chọn 2 việc.</Situation>
        <div className="grid gap-2 md:grid-cols-2" data-next-action={actions.length < CANCEL_PICK && !review ? "" : undefined}>
          {CANCEL_ACTIONS.map((a) => (
            <OptionCard
              key={a.id}
              multi
              selected={actions.includes(a.id)}
              disabled={!actions.includes(a.id) && actions.length >= CANCEL_PICK}
              onToggle={() => toggle(a.id)}
            >
              <span className="font-semibold" data-opt>
                {noDash(a.label)}
              </span>
            </OptionCard>
          ))}
        </div>
        </div>
        <Details>
          <p>
            <b>{cand.name}:</b> “{CANCEL_MESSAGE}”
          </p>
          <p>{CANCEL_CONTEXT}</p>
        </Details>
      </div>
    ) : (
      <div className="space-y-3">
        {alert(
          <div className="space-y-1.5">
            {HM_PUSH.slice(0, pushShown).map((m, i) => (
              <motion.div key={m} {...bubbleMotion}>
                {i === 0 ? (
                  <DialogueLine person={{ ...hm, name: "Chi Lan" }} text={m} />
                ) : (
                  <div className="dialogue">
                    <span aria-hidden />
                    <div className="dialogue__bubble">{m}</div>
                  </div>
                )}
              </motion.div>
            ))}
            {hmTyping && <TypingIndicator person={hm} />}
          </div>,
        )}
        <div
          className="grid gap-2"
          role="radiogroup"
          aria-label="Trả lời Hiring Manager"
          data-decision="crisisReply"
          data-next-action={!reply && pushShown === HM_PUSH.length && !review ? "" : undefined}
        >
          <Situation>Chị Chi Lan giục lấy người điểm ATS cao nhất để tuần sau có người. Bạn trả lời sao?</Situation>
          {HM_REPLIES.map((r) => (
            <OptionCard key={r.id} selected={reply === r.id} onToggle={() => setReply(r.id)}>
              <span className="font-semibold" data-opt>
                {noDash(r.label)}
              </span>
            </OptionCard>
          ))}
        </div>
      </div>
    )

  const dialog = (
    <Dialog open={dialogOpen} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        // the first focusable is now the countdown meter; focusing it on open would pop its card over the message
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).focus({ preventScroll: true })
        }}
        className="max-h-[92dvh] gap-0 overflow-y-auto border-0 bg-transparent p-0 pb-3 pr-3 pt-5 shadow-none sm:max-w-3xl">
        <FocusBlock
          n={part}
          partKey={`crisis-dialog:${part}`}
          title={
            <DialogPrimitive.Title asChild>
              <span className="pr-10">{PARTS[part - 1]}</span>
            </DialogPrimitive.Title>
          }
          hint={
            <DialogPrimitive.Description asChild>
              <span>{part === 1 ? `Chọn ${CANCEL_PICK} việc ngay.` : "Chọn cách đáp."}</span>
            </DialogPrimitive.Description>
          }
          actions={
            part === 1 ? (
              <NextButton
                label="Xác nhận"
                arrow={false}
                disabled={actions.length !== CANCEL_PICK}
                reason={`Còn ${CANCEL_PICK - actions.length} việc`}
                onClick={toPart2}
                data-crisis-next
              />
            ) : (
              <NextButton label="Gửi" arrow={false} disabled={!reply} reason="Chọn 1 câu" onClick={submit} data-crisis-submit />
            )
          }
        >
          {dialogBody}
        </FocusBlock>
        <DialogPrimitive.Close className="btn-ghost absolute right-6 top-8 inline-flex size-9 items-center justify-center p-0 sm:right-7" aria-label="Đóng">
          <X className="size-4" aria-hidden />
        </DialogPrimitive.Close>
      </DialogContent>
    </Dialog>
  )

  const schedule = (
    <section className="kpi" aria-labelledby="sched-h">
      <h2 id="sched-h" className="mb-1.5 text-base">
        🗓️ Lịch chiều nay
      </h2>
      <ul className="space-y-1.5 text-sm">
        <li className="flex gap-3">
          <span className="num w-12 shrink-0 font-semibold">14:00</span> ✓ Phone screen
        </li>
        <li className="flex gap-3">
          <span className="num w-12 shrink-0 font-semibold">16:00</span>
          <span>
            Phỏng vấn {cand.name}
            {started.current && <span className="block font-semibold">🚨 Vừa báo hủy</span>}
          </span>
        </li>
        <li className="flex gap-3">
          <span className="num w-12 shrink-0 font-semibold">17:00</span> Gửi offer
        </li>
      </ul>
    </section>
  )

  // While the dialog is open it holds the one focus block; the page behind it stays quiet.
  if (dialogOpen)
    return (
      <StepShell stage="crisis" bare>
        {dialog}
      </StepShell>
    )

  const primary = submitted ? (
    !review && <NextButton label={nextLabel("crisis")} onClick={next} />
  ) : !review ? (
    <Button onClick={() => setOpen(true)} data-open-crisis>
      {started.current ? "Tiếp tục xử lý" : "Mở tin nhắn mới"}
    </Button>
  ) : undefined

  const hint = submitted || review ? "Xem lại." : started.current ? "Mở lại tin nhắn để xử lý tiếp." : "Đọc lịch chiều nay, tin nhắn mới sắp đến."
  const picked = [...actions.map((id) => CANCEL_ACTIONS.find((a) => a.id === id)), chosenReply].filter((o): o is Option => !!o)

  return (
    <StepShell stage="crisis" hint={hint} primary={primary} parts={PARTS} part={shown} aside={!submitted ? schedule : undefined} asideWidth={260}>
      {!submitted && started.current && alert(<p className="font-semibold">{cand.name} vừa hủy lịch 16:00.</p>)}
      {!submitted && !started.current && <p className="font-semibold">📩 Tin nhắn mới sắp đến…</p>}
      {dialog}

      {submitted && (
        <FeedbackPanel
          headline="Hậu quả"
          output={
            <div className="space-y-2">
              <ul className="grid gap-2" aria-label="Lựa chọn của bạn">
                {picked.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-[12px] border-2 border-soft-line bg-card px-3 py-2">
                    <QualityIcon q={o.quality} className="size-4.5" />
                    <span className="font-semibold">{SHORT[o.id] ?? o.label}</span>
                    <span className="flex flex-wrap gap-1.5 sm:ml-auto">
                      {effectsOf(o).map((e) => (
                        <span key={e.icon} className={cn("chip", e.good ? "bg-success-100" : "bg-danger-100")} title={`${DIM[e.icon]}: ${e.text.toLowerCase()}`}>
                          <span aria-hidden>{e.icon}</span>
                          <span className="sr-only">{DIM[e.icon]}:</span> {e.text}
                        </span>
                      ))}
                      {o.id === "rush" && buzz && <span className="chip bg-danger-100" title="Anh Quân dừng offer">🛑 Dừng</span>}
                    </span>
                  </li>
                ))}
              </ul>
              {saved?.timedOut && (
                <p className="text-sm font-semibold">
                  ⏱ Hết giờ <span className="chip ml-1 bg-danger-100">⭐ Giảm</span>
                </p>
              )}
            </div>
          }
          criteria={[
            {
              label: "Gọi lại",
              met: actions.includes("call"),
              note: "Gọi điện cho ứng viên thể hiện tôn trọng và có lịch mới nhanh nhất.",
            },
            {
              label: "Báo sớm",
              met: actions.includes("notify"),
              note: "Báo ngay cho Hiring Manager và người phỏng vấn để không ai chờ vô ích.",
            },
            {
              label: "Không trách",
              met: !actions.some((a) => ["scold", "remove", "wait"].includes(a)),
              note: "Không trách móc, không loại vội và không để ai chờ vô ích.",
            },
            {
              label: "Có số liệu",
              met: reply === "data",
              note: reply === "clarify" ? "Hỏi lại ưu tiên là tốt, thêm số liệu sẽ thuyết phục hơn." : undefined,
            },
            {
              label: "Giữ tiêu chí",
              met: reply !== "rush",
              note: "Tuyển nhanh không có nghĩa là bỏ qua must-have.",
            },
          ]}
          facts={["candidateSilent", "leadTime"]}
        >
          <ul className="space-y-1">
            {picked.map((o) => (
              <li key={o.id}>
                <b>
                  {o.quality === "good" ? "✓ Tốt" : o.quality === "ok" ? "⚠ Tạm được" : "✗ Chưa tốt"}: {noDash(o.label)}.
                </b>{" "}
                {o.why}
              </li>
            ))}
          </ul>
          {reply === "rush" && buzz && <p>{RUSH_STOP(buzz.name)}</p>}
          {saved?.timedOut && <p>{TIMEOUT_NOTE}</p>}
        </FeedbackPanel>
      )}
    </StepShell>
  )
}

/** Countdown ring driven by the crisis timer; the time is also written in the middle. Static with reduced motion. */
function Ring({ left, limit }: { left: number; limit: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  const frac = limit > 0 ? left / limit : 0
  const low = left < 20
  return (
    <span className="relative block size-16" data-crisis-timer>
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="var(--white)" stroke="var(--ink)" strokeWidth="8" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--cream)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={low ? "var(--coral)" : "var(--tangerine)"}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: reducedMotion() ? "none" : "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <span className="num absolute inset-0 grid place-items-center font-display text-[15px] font-extrabold leading-none" role="timer" aria-label="Thời gian còn lại">
        {low ? "⚠" : ""}
        {clock(left)}
      </span>
    </span>
  )
}
