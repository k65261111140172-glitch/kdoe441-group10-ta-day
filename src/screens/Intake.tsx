import { AlertTriangle, Lock, Send } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { HypoBadge, PersonAvatar, QualityIcon, TermNote } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { OLD_JD, PEOPLE, ROLE } from "@/content/company"
import { INTAKE_CLOSING, INTAKE_LATE, INTAKE_OPENING, INTAKE_PICK, INTAKE_QUESTIONS } from "@/content/intake"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

type Msg = { from: "hm" | "me"; text: string; id: string }

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function Intake() {
  const { session, update, next, setClockExtra } = useGame()
  const saved = session?.intake?.asked
  const [asked, setAsked] = useState<string[]>(saved ?? [])
  const [msgs, setMsgs] = useState<Msg[]>(() => (saved ? replay(saved) : []))
  const [typing, setTyping] = useState(false)
  const [done, setDone] = useState(!!saved)
  const scroller = useRef<HTMLDivElement>(null)
  const hm = PEOPLE.hm

  useEffect(() => {
    if (saved) return
    let alive = true
    ;(async () => {
      for (const [i, t] of INTAKE_OPENING.entries()) {
        setTyping(true)
        await wait(i === 0 ? 400 : 600)
        if (!alive) return
        setTyping(false)
        setMsgs((m) => [...m, { from: "hm", text: t, id: `o${i}` }])
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [msgs, typing])

  useEffect(() => {
    setClockExtra(Math.min(asked.length, 3) * 10)
  }, [asked.length, setClockExtra])

  const ask = async (id: string) => {
    if (typing || done || asked.includes(id) || asked.length >= INTAKE_PICK) return
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)!
    const nextAsked = [...asked, id]
    setAsked(nextAsked)
    setMsgs((m) => [...m, { from: "me", text: q.ask, id: `q-${id}` }])
    for (const [i, r] of q.reply.entries()) {
      setTyping(true)
      await wait(350 + Math.min(r.length * 3, 300))
      setTyping(false)
      setMsgs((m) => [...m, { from: "hm", text: r, id: `r-${id}-${i}` }])
    }
    if (nextAsked.length === INTAKE_PICK) {
      setTyping(true)
      await wait(450)
      setTyping(false)
      setMsgs((m) => [...m, { from: "hm", text: INTAKE_CLOSING, id: "close" }])
      update({ intake: { asked: nextAsked } })
      setDone(true)
      scrollToFeedback()
    }
  }

  const knows = (k: string) => asked.includes(k)
  const missed = (["start", "jdChange"] as const).filter((k) => !knows(k))

  const note = (
    <div className="space-y-2">
      <ul className="space-y-1">
        <li>• Vị trí: {ROLE.title} — {ROLE.level}</li>
        <li className={cn(!knows("start") && "text-muted-foreground")}>
          • Nhận việc trong 30 ngày: {knows("start") ? "đã xác nhận" : "chưa hỏi → biết muộn"}
        </li>
        <li className={cn(!knows("jdChange") && "text-muted-foreground")}>
          • JD mới: Excel thành must-have: {knows("jdChange") ? "đã xác nhận" : "chưa hỏi → biết muộn"}
        </li>
        <li className={cn(!knows("band") && "text-muted-foreground")}>
          • Band lương: {knows("band") ? "12–15 triệu gross (giả định)" : "chưa biết"}
        </li>
        {knows("context") && <li>• Tiếng Anh dùng hằng ngày với nhà cung cấp Hàn Quốc</li>}
      </ul>
      {missed.map((k) => (
        <div key={k} className="flex gap-2 rounded-md border border-accent-200 bg-accent-50 p-2.5 text-sm text-accent-700" role="note">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {INTAKE_LATE[k]}
        </div>
      ))}
    </div>
  )

  const aside = (
    <>
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-base font-semibold">JD hiện tại (bản cũ)</h2>
        <p className="mb-2 text-sm text-muted-foreground">
          {ROLE.title} · {ROLE.vi} · <HypoBadge />
        </p>
        <TermNote k="jd" className="mb-3" />
        <div className="text-sm font-medium">Must-have</div>
        <ul className="mb-2 mt-1 space-y-1 text-sm">
          {OLD_JD.must.map((m) => (
            <li key={m} className={cn(knows("jdChange") && m.includes("Incoterms") && "text-muted-foreground line-through")}>• {m}</li>
          ))}
          {knows("jdChange") && <li className="font-medium text-primary">+ Excel: Pivot Table, VLOOKUP (mới)</li>}
          {knows("start") && <li className="font-medium text-primary">+ Nhận việc trong 30 ngày (yêu cầu ẩn)</li>}
        </ul>
        <div className="text-sm font-medium">Nice-to-have</div>
        <ul className="mt-1 space-y-1 text-sm">
          {OLD_JD.nice.map((m) => (
            <li key={m}>• {m}</li>
          ))}
        </ul>
        <TermNote k="mustHave" className="mt-3" />
      </section>
      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-2 text-base font-semibold">Intake note của bạn</h2>
        {asked.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có thông tin. Chọn một câu hỏi để bắt đầu.</p> : <div className="text-sm">{note}</div>}
        {knows("band") && <TermNote k="band" className="mt-3" />}
      </section>
      <section className="space-y-2 px-1">
        <h2 className="text-sm font-medium">Cách đọc thanh trên cùng</h2>
        <TermNote k="pipeline" />
        <TermNote k="leadTime" />
        <TermNote k="cx" />
      </section>
    </>
  )

  const remaining = INTAKE_PICK - asked.length

  return (
    <StepShell stage="intake" aside={aside} primary={done && <NextButton label="Sang bước Sourcing" onClick={next} />}>
      <TermNote k="hiringManager" className="mb-3" />
      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={40} />
          <div className="min-w-0">
            <div className="font-semibold leading-tight">{hm.name}</div>
            <div className="truncate text-xs text-muted-foreground">{hm.role}</div>
          </div>
          <span className="ml-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <span className="size-2 rounded-full bg-success" aria-hidden /> Đang hoạt động
          </span>
        </div>
        <div ref={scroller} className="h-[340px] space-y-2.5 overflow-y-auto bg-subtle px-3 py-4 sm:h-[380px] sm:px-5" aria-live="polite">
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className={cn("flex items-end gap-2", m.from === "me" && "justify-end")}
              >
                {m.from === "hm" && <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={28} />}
                <div
                  className={cn(
                    "max-w-[82%] rounded-lg px-3.5 py-2 leading-snug",
                    m.from === "hm" ? "border bg-card" : "bg-primary text-primary-foreground",
                  )}
                >
                  {m.text}
                </div>
              </motion.div>
            ))}
            {typing && (
              <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="flex items-end gap-2">
                <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={28} />
                <div className="flex gap-1 rounded-lg border bg-card px-3.5 py-3" aria-label="Đang soạn tin">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 rounded-full bg-gray-400" />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="border-t p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">Chọn câu hỏi để gửi</span>
            <span className="num text-muted-foreground">
              {done ? "Đã hỏi đủ 3 câu" : `Còn ${remaining}/${INTAKE_PICK} câu`}
            </span>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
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
                    "flex items-start gap-2 rounded-md border px-3 py-2.5 text-left text-sm leading-snug transition-colors duration-150",
                    "enabled:hover:border-strong enabled:hover:bg-hover disabled:cursor-default",
                    isAsked ? "border-primary bg-selected" : "bg-card",
                    !isAsked && (locked || typing) && "text-muted-foreground",
                  )}
                >
                  {done ? (
                    <QualityIcon q={q.quality} className="size-4" />
                  ) : isAsked ? (
                    <Send className="mt-0.5 size-4 shrink-0 text-primary" />
                  ) : locked ? (
                    <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Send className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  )}
                  <span>
                    {q.ask}
                    {done && (isAsked || q.quality === "good") && <span className="mt-1 block text-sm text-muted-foreground">{q.why}</span>}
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
          criteria={[
            { label: "Hỏi thời điểm cần người", met: knows("start"), note: "Phát hiện yêu cầu ẩn: nhận việc trong 30 ngày." },
            { label: "Kiểm tra JD còn đúng với công việc thật không", met: knows("jdChange"), note: "JD đổi: Excel thành must-have." },
            { label: "Biết band lương trước khi đi tìm ứng viên", met: knows("band"), note: "Giúp đàm phán offer không phải chờ duyệt." },
            {
              label: "Không hỏi câu chung chung hay câu thuộc chuyên môn của TA",
              met: !knows("vague") && !knows("where"),
            },
          ]}
          facts={["strictHM"]}
        >
          <p className="text-sm text-muted-foreground">
            Hỏi sai ở intake thì mọi bước sau đều phải làm lại.
          </p>
        </FeedbackPanel>
      )}
    </StepShell>
  )
}

function replay(asked: string[]): Msg[] {
  const out: Msg[] = INTAKE_OPENING.map((t, i) => ({ from: "hm", text: t, id: `o${i}` }))
  for (const id of asked) {
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)
    if (!q) continue
    out.push({ from: "me", text: q.ask, id: `q-${id}` })
    q.reply.forEach((r, i) => out.push({ from: "hm", text: r, id: `r-${id}-${i}` }))
  }
  out.push({ from: "hm", text: INTAKE_CLOSING, id: "close" })
  return out
}
