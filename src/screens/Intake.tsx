import { nextLabel } from "@/content/steps"
import { AlertTriangle, Lock, Send } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { HypoBadge, PersonAvatar, QualityIcon } from "@/components/bits"
import { TypingIndicator, bubbleMotion, typeOut } from "@/components/Chat"
import { FeedbackPanel, NextButton, StepShell, Task, scrollToFeedback } from "@/components/StepShell"
import { OLD_JD, PEOPLE, ROLE } from "@/content/company"
import { INTAKE_CLOSING, INTAKE_LATE, INTAKE_OPENING, INTAKE_PICK, INTAKE_QUESTIONS } from "@/content/intake"
import { clockLabel, useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

type Msg = { from: "hm" | "me"; text: string; id: string; at: string }

/** In-game time of a message: 09:00 for the opening, then 10 minutes per question. */
const at = (q: number, m = 0) => clockLabel("intake", q * 10 + m)

/** Chips added to the "Hồ sơ vị trí" card by each question that uncovers something. */
const PROFILE_CHIPS: Record<string, string[]> = {
  start: ["Nhận việc trong 30 ngày"],
  jdChange: ["Excel Pivot, VLOOKUP bắt buộc", "Incoterms thành nice-to-have"],
  band: ["Band 12–15 triệu gross"],
  context: ["Email tiếng Anh hằng ngày"],
}

export function Intake() {
  const { session, update, next, setClockExtra, review } = useGame()
  const saved = session?.intake?.asked
  const [draft] = useState(() => (saved ? undefined : loadDraft<string[]>(session?.id, "intake")))
  const [asked, setAsked] = useState<string[]>(saved ?? draft ?? [])
  const [msgs, setMsgs] = useState<Msg[]>(() => (saved ? replay(saved) : draft?.length ? replay(draft, false) : []))
  const [typing, setTyping] = useState(false)
  const [done, setDone] = useState(!!saved)
  const skip = useRef(false)
  const scroller = useRef<HTMLDivElement>(null)
  const hm = PEOPLE.hm

  const say = async (text: string, id: string, time: string) => {
    setTyping(true)
    await typeOut(text, skip)
    setTyping(false)
    setMsgs((m) => [...m, { from: "hm", text, id, at: time }])
  }

  useDraft(session?.id, "intake", asked, !saved && !review)

  useEffect(() => {
    if (saved || draft?.length) return
    let alive = true
    ;(async () => {
      for (const [i, t] of INTAKE_OPENING.entries()) {
        if (!alive) return
        await say(t, `o${i}`, at(0))
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: "smooth",
    })
  }, [msgs, typing])

  useEffect(() => {
    setClockExtra(Math.min(asked.length, 3) * 10)
  }, [asked.length, setClockExtra])

  const ask = async (id: string) => {
    if (typing || done || asked.includes(id) || asked.length >= INTAKE_PICK) return
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)!
    const nextAsked = [...asked, id]
    skip.current = false
    setAsked(nextAsked)
    playSfx("sent")
    setMsgs((m) => [...m, { from: "me", text: q.ask, id: `q-${id}`, at: at(asked.length, 2) }])
    for (const [i, r] of q.reply.entries()) await say(r, `r-${id}-${i}`, at(asked.length, 3))
    if (nextAsked.length === INTAKE_PICK) {
      await say(INTAKE_CLOSING, "close", at(INTAKE_PICK))
      update({ intake: { asked: nextAsked } })
      clearDraft(session?.id, "intake")
      setDone(true)
      scrollToFeedback()
    }
  }

  const knows = (k: string) => asked.includes(k)
  const missed = (["start", "jdChange"] as const).filter((k) => !knows(k))
  const chips = asked.flatMap((id) => PROFILE_CHIPS[id] ?? [])
  const remaining = INTAKE_PICK - asked.length

  const aside = (
    <>
      <section className="rounded-lg border bg-card p-4" aria-labelledby="profile-h">
        <h2 id="profile-h" className="text-base">
          Hồ sơ vị trí
        </h2>
        <p className="mt-0.5 text-sm">
          {ROLE.title}, {ROLE.level}
        </p>
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-live="polite">
          <AnimatePresence initial={false}>
            {chips.map((c) => (
              <motion.li
                key={c}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className="rounded-sm border border-brand-200 bg-brand-50 px-2 py-0.5 text-sm font-medium text-brand-800"
              >
                {c}
              </motion.li>
            ))}
          </AnimatePresence>
          {chips.length === 0 && <li className="text-sm">Câu hỏi tốt sẽ thêm thông tin vào đây.</li>}
        </ul>
        {done &&
          missed.map((k) => (
            <p key={k} className="mt-2.5 flex gap-2 rounded-md border border-accent-200 bg-accent-50 p-2 text-sm text-accent-800" role="note">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {INTAKE_LATE[k]}
            </p>
          ))}
      </section>
      <section className="rounded-lg border bg-card p-4" aria-labelledby="jd-h">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="jd-h" className="text-base">
            JD bản cũ
          </h2>
          <HypoBadge />
        </div>
        <h3 className="mt-2 text-sm font-semibold">Must-have</h3>
        <ul className="mt-0.5 space-y-0.5 text-sm">
          {OLD_JD.must.map((m) => (
            <li key={m} className={cn(knows("jdChange") && m.includes("Incoterms") && "line-through")}>
              {m}
            </li>
          ))}
          {knows("jdChange") && <li className="font-medium text-brand-800">Excel: Pivot Table, VLOOKUP (mới)</li>}
          {knows("start") && <li className="font-medium text-brand-800">Nhận việc trong 30 ngày (mới)</li>}
        </ul>
        <h3 className="mt-2 text-sm font-semibold">Nice-to-have</h3>
        <ul className="mt-0.5 space-y-0.5 text-sm">
          {OLD_JD.nice.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </section>
    </>
  )

  const task = done ? (
    <Task n="3/3" done>
      Đã hỏi đủ. Đọc kết quả rồi sang Sourcing.
    </Task>
  ) : (
    <Task n={`${asked.length}/3`}>Chọn 3 câu hỏi để gửi chị Chi Lan. Hỏi điều sẽ làm thay đổi JD.</Task>
  )

  return (
    <StepShell stage="intake" task={task} aside={aside} asideFirst={false} primary={done && <NextButton label={nextLabel("intake")} onClick={next} />}>
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="flex items-center gap-3 border-b px-4 py-2">
          <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={32} />
          <div className="min-w-0">
            <div className="font-semibold leading-tight">{hm.name}</div>
            <div className="text-[13px]">{hm.role}</div>
          </div>
          {typing && !review && (
            <button type="button" onClick={() => (skip.current = true)} className="ml-auto rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-hover" data-skip>
              Bỏ qua chờ
            </button>
          )}
        </div>
        <div
          ref={scroller}
          role="log"
          aria-label="Tin nhắn với Hiring Manager"
          className="h-[clamp(200px,calc(100dvh-540px),400px)] space-y-2 overflow-y-auto bg-subtle px-3 py-3 sm:px-4"
        >
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div key={m.id} {...bubbleMotion} className={cn("flex items-end gap-2", m.from === "me" && "justify-end")}>
                {m.from === "hm" && <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={24} />}
                <div className={cn("max-w-[82%] rounded-lg px-3 py-1.5 leading-snug", m.from === "hm" ? "border bg-card" : "bg-primary text-primary-foreground")}>
                  {m.text}
                  <span className={cn("num ml-2 align-baseline text-[11px]", m.from === "me" ? "text-primary-foreground" : "text-brand-800")}>{m.at}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {typing && <TypingIndicator person={hm} />}
        </div>
        <div className="border-t p-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base">Chọn câu hỏi để gửi</h2>
            <span className={cn("num text-sm font-semibold", !done && "text-brand-800")}>{done ? "Đã hỏi đủ 3 câu" : `Còn ${remaining} câu`}</span>
          </div>
          <div className="grid gap-2 rounded-md border border-transparent p-1 md:grid-cols-2" data-next-action={!done && !typing && !review ? "" : undefined}>
            {INTAKE_QUESTIONS.map((q) => {
              const isAsked = asked.includes(q.id)
              const locked = done || (!isAsked && asked.length >= INTAKE_PICK)
              return (
                <button
                  key={q.id}
                  type="button"
                  disabled={isAsked || locked || typing}
                  onClick={() => ask(q.id)}
                  className={cn(
                    "flex items-start gap-2 rounded-md border px-3 py-2 text-left text-sm leading-snug transition-colors duration-150",
                    "enabled:hover:border-strong enabled:hover:bg-hover disabled:cursor-default",
                    isAsked ? "border-primary bg-selected" : "bg-card",
                  )}
                  data-question={q.id}
                >
                  {done ? (
                    <QualityIcon q={q.quality} className="size-4" />
                  ) : locked ? (
                    <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  ) : (
                    <Send className={cn("mt-0.5 size-4 shrink-0", isAsked && "text-primary")} aria-hidden />
                  )}
                  <span>
                    {q.ask}
                    {done && (isAsked || q.quality === "good") && <span className="mt-0.5 block text-[13px]">{q.why}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {done && (
        <FeedbackPanel
          headline="Kết quả intake"
          output={<p>Hỏi sai ở intake thì các bước sau phải làm lại.</p>}
          criteria={[
            {
              label: "Hỏi thời điểm cần người",
              met: knows("start"),
              note: "Yêu cầu ẩn: nhận việc trong 30 ngày.",
            },
            {
              label: "Kiểm tra JD còn đúng không",
              met: knows("jdChange"),
              note: "JD đổi: Excel thành must-have.",
            },
            {
              label: "Hỏi band lương trước khi sourcing",
              met: knows("band"),
              note: "Thiếu band, offer phải chờ duyệt.",
            },
            {
              label: "Không hỏi câu chung chung",
              met: !knows("vague") && !knows("where"),
            },
          ]}
          facts={["strictHM"]}
        />
      )}
    </StepShell>
  )
}

function replay(asked: string[], complete = true): Msg[] {
  const out: Msg[] = INTAKE_OPENING.map((t, i) => ({
    from: "hm",
    text: t,
    id: `o${i}`,
    at: at(0),
  }))
  for (const [k, id] of asked.entries()) {
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)
    if (!q) continue
    out.push({ from: "me", text: q.ask, id: `q-${id}`, at: at(k, 2) })
    q.reply.forEach((r, i) => out.push({ from: "hm", text: r, id: `r-${id}-${i}`, at: at(k, 3) }))
  }
  if (complete)
    out.push({
      from: "hm",
      text: INTAKE_CLOSING,
      id: "close",
      at: at(INTAKE_PICK),
    })
  return out
}
