import { AlertTriangle, FileText, Lock, NotebookPen, Send } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { HypoBadge, PersonAvatar, QualityIcon } from "@/components/bits"
import { FeedbackPanel, StepShell, scrollToFeedback } from "@/components/StepShell"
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
        await wait(i === 0 ? 500 : 800)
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

  useEffect(() => setClockExtra(Math.min(asked.length, 3) * 10), [asked.length, setClockExtra])

  const ask = async (id: string) => {
    if (typing || done || asked.includes(id) || asked.length >= INTAKE_PICK) return
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)!
    const nextAsked = [...asked, id]
    setAsked(nextAsked)
    setMsgs((m) => [...m, { from: "me", text: q.ask, id: `q-${id}` }])
    for (const [i, r] of q.reply.entries()) {
      setTyping(true)
      await wait(700 + Math.min(r.length * 8, 700))
      setTyping(false)
      setMsgs((m) => [...m, { from: "hm", text: r, id: `r-${id}-${i}` }])
    }
    if (nextAsked.length === INTAKE_PICK) {
      setTyping(true)
      await wait(600)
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
      <ul className="space-y-1.5 text-[15px]">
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
        <div key={k} className="flex gap-2 rounded-lg bg-highlight-soft/70 p-2.5 text-sm text-highlight-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {INTAKE_LATE[k]}
        </div>
      ))}
    </div>
  )

  const aside = (
    <>
      <div className="rounded-xl border bg-card p-4 shadow-soft">
        <div className="mb-2 space-y-1.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="size-4 text-primary" /> JD hiện tại (bản cũ)
          </h2>
          <HypoBadge />
        </div>
        <p className="mb-2 text-sm text-muted-foreground">{ROLE.title} · {ROLE.vi}</p>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Must-have</div>
        <ul className="mb-2 mt-1 space-y-1 text-sm">
          {OLD_JD.must.map((m) => (
            <li key={m} className={cn(knows("jdChange") && m.includes("Incoterms") && "line-through decoration-highlight decoration-2")}>• {m}</li>
          ))}
          {knows("jdChange") && <li className="font-medium text-highlight-foreground">+ Excel: Pivot Table, VLOOKUP (mới)</li>}
          {knows("start") && <li className="font-medium text-highlight-foreground">+ Nhận việc trong 30 ngày (yêu cầu ẩn)</li>}
        </ul>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nice-to-have</div>
        <ul className="mt-1 space-y-1 text-sm">
          {OLD_JD.nice.map((m) => (
            <li key={m}>• {m}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl border bg-card p-4 shadow-soft">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <NotebookPen className="size-4 text-primary" /> Intake note của bạn
        </h2>
        {asked.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có thông tin. Hãy bắt đầu hỏi.</p> : note}
      </div>
    </>
  )

  const remaining = INTAKE_PICK - asked.length

  return (
    <StepShell stage="intake" aside={aside}>
      <div className="overflow-hidden rounded-xl border bg-card shadow-lifted">
        <div className="flex items-center gap-3 border-b bg-white px-4 py-3">
          <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={40} />
          <div className="min-w-0">
            <div className="font-semibold leading-tight">{hm.name}</div>
            <div className="truncate text-xs text-muted-foreground">{hm.role}</div>
          </div>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-success">
            <span className="size-2 rounded-full bg-success" /> <span className="hidden sm:inline">Đang hoạt động</span>
          </span>
        </div>
        <div ref={scroller} className="h-[340px] space-y-2.5 overflow-y-auto bg-gradient-to-b from-stone-50 to-white px-3 py-4 sm:h-[380px] sm:px-5" aria-live="polite">
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
                className={cn("flex items-end gap-2", m.from === "me" && "justify-end")}
              >
                {m.from === "hm" && <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={28} className="ring-0" />}
                <div
                  className={cn(
                    "max-w-[82%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug shadow-soft",
                    m.from === "hm" ? "rounded-bl-md bg-white ring-1 ring-stone-200" : "rounded-br-md bg-primary text-white",
                  )}
                >
                  {m.text}
                </div>
              </motion.div>
            ))}
            {typing && (
              <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-end gap-2">
                <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={28} className="ring-0" />
                <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-3.5 py-3 ring-1 ring-stone-200" aria-label="Đang soạn tin">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="size-1.5 rounded-full bg-stone-400"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="border-t bg-white p-3 sm:p-4">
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
                    "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-[14px] leading-snug transition-all",
                    "hover:border-primary/50 hover:bg-accent disabled:cursor-not-allowed",
                    isAsked ? "border-primary/40 bg-accent text-accent-foreground" : "bg-white",
                    !isAsked && (locked || typing) && "opacity-55",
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
                    {done && <span className="mt-1 block text-xs text-muted-foreground">{q.why}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {done && (
        <FeedbackPanel
          headline="Intake xong — vì sao bước này quan trọng?"
          output={note}
          criteria={[
            { label: "Hỏi thời điểm cần người", met: knows("start"), note: "Phát hiện yêu cầu ẩn: nhận việc trong 30 ngày." },
            { label: "Kiểm tra JD còn đúng với công việc thật không", met: knows("jdChange"), note: "JD đổi: Excel thành must-have." },
            { label: "Biết band lương trước khi đi tìm ứng viên", met: knows("band"), note: "Giúp đàm phán offer không phải chờ duyệt." },
            {
              label: "Không hỏi câu chung chung hay câu thuộc chuyên môn của TA",
              met: !knows("vague") && !knows("where"),
            },
          ]}
          facts={["connector", "strictHM"]}
          onContinue={next}
          continueLabel="Sang 10:00 · Sourcing"
        >
          <p className="text-sm text-muted-foreground">
            Intake là nơi TA và Hiring Manager thống nhất “tuyển ai, khi nào, giá bao nhiêu”. Hỏi sai ở đây thì mọi bước sau
            đều phải làm lại.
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
