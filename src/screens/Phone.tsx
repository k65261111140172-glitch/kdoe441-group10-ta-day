import { Mic, MicOff, PhoneCall, Quote, Volume2 } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { OptionCard, PersonAvatar } from "@/components/bits"
import { FeedbackPanel, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { MUST_HAVES } from "@/content/company"
import { MUST_REVEAL, PHONE_DECISIONS, PHONE_DECISIONS_FAIL, PHONE_INTRO, PHONE_PICK, PHONE_QUESTIONS } from "@/content/phone"
import { CLAIM } from "@/content/screening"
import { isQualified, phoneCandidate } from "@/game/engine"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

type Line = { from: "me" | "cand"; text: string; id: string }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function Phone() {
  const { session, cvs, update, next, setClockExtra } = useGame()
  const { cv, fallback } = phoneCandidate(cvs, session!)
  const saved = session?.phone
  const failing = !isQualified(cv)
  const [asked, setAsked] = useState<string[]>(saved?.asked ?? [])
  const [lines, setLines] = useState<Line[]>(() => (saved ? replay(saved.asked, cv.misses[0], failing) : [{ from: "cand", text: PHONE_INTRO[0], id: "intro" }]))
  const [typing, setTyping] = useState(false)
  const [decision, setDecision] = useState(saved?.decision ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  const [seconds, setSeconds] = useState(saved ? 15 * 60 : 0)
  const scroller = useRef<HTMLDivElement>(null)
  const callDone = asked.length >= PHONE_PICK && !typing

  useEffect(() => {
    if (submitted) return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [submitted])
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [lines, typing])
  useEffect(() => setClockExtra(asked.length * 5), [asked.length, setClockExtra])

  const ask = async (id: string) => {
    if (typing || asked.includes(id) || asked.length >= PHONE_PICK) return
    const q = PHONE_QUESTIONS.find((x) => x.id === id)!
    const nextAsked = [...asked, id]
    setAsked(nextAsked)
    setLines((l) => [...l, { from: "me", text: q.label, id: `q-${id}` }])
    setTyping(true)
    await wait(900)
    setLines((l) => [...l, { from: "cand", text: answerFor(q.id, q.answer, cv.misses), id: `a-${id}` }])
    if (nextAsked.length === PHONE_PICK && failing && !(cv.misses[0] === "excel" && nextAsked.includes("excel"))) {
      await wait(800)
      setLines((l) => [...l, { from: "cand", text: MUST_REVEAL[cv.misses[0]], id: "reveal" }])
    }
    setTyping(false)
  }

  const decisions = failing ? PHONE_DECISIONS_FAIL : PHONE_DECISIONS
  const chosen = decisions.find((d) => d.id === decision)
  const submit = () => {
    update({ phone: { candidateId: cv.id, asked, decision } })
    setSubmitted(true)
    scrollToFeedback()
  }

  const asideCv = (
    <div className="rounded-xl border bg-card p-4 shadow-soft">
      <h2 className="mb-2 text-sm font-semibold">Trích CV · {cv.name}</h2>
      <dl className="space-y-1 text-sm">
        <div><dt className="inline text-muted-foreground">Tiếng Anh: </dt><dd className="inline">{cv.english}</dd></div>
        <div><dt className="inline text-muted-foreground">Nhận việc: </dt><dd className="inline">{cv.availability}</dd></div>
        <div><dt className="inline text-muted-foreground">Kỹ năng: </dt><dd className="inline">{cv.skills.join(", ")}</dd></div>
      </dl>
      <div className="mt-3 rounded-lg border border-highlight/40 bg-highlight-soft/60 p-3">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-highlight-foreground">
          <Quote className="size-3.5" /> Claim cần kiểm chứng
        </div>
        <p className="text-[15px] font-medium">“{CLAIM}”</p>
        <p className="mt-1 text-xs text-muted-foreground">Trong một kỳ thực tập 3–4 tháng.</p>
      </div>
    </div>
  )

  return (
    <StepShell stage="phone" aside={asideCv}>
      {fallback && (
        <p className="mb-4 rounded-lg bg-highlight-soft/70 p-3 text-sm text-highlight-foreground">
          Bạn chưa shortlist ai, nên anh Quân (TA Lead) lấy một hồ sơ đạt chuẩn từ pipeline để bạn gọi.
        </p>
      )}
      <div className="overflow-hidden rounded-xl border bg-card shadow-lifted">
        <div className="relative flex flex-col items-center gap-2 bg-gradient-to-br from-teal-800 via-teal-700 to-teal-600 px-4 py-6 text-white">
          <motion.div
            animate={submitted ? {} : { scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 2.4 }}
            className="rounded-full p-1 ring-4 ring-white/20"
          >
            <PersonAvatar seed={`${cv.name} - Candidate`} bg="amber" name={cv.name} size={72} />
          </motion.div>
          <div className="text-lg font-semibold">{cv.name}</div>
          <div className="num flex items-center gap-1.5 text-sm text-teal-100">
            <PhoneCall className="size-4" /> {submitted ? "Đã kết thúc" : "Đang gọi"} · {fmt(seconds)}
          </div>
          <div className="mt-1 flex gap-3" aria-hidden>
            <span className="flex size-10 items-center justify-center rounded-full bg-white/15"><Mic className="size-4" /></span>
            <span className="flex size-10 items-center justify-center rounded-full bg-white/15"><Volume2 className="size-4" /></span>
            <span className="flex size-10 items-center justify-center rounded-full bg-white/15"><MicOff className="size-4 opacity-50" /></span>
          </div>
        </div>
        <div ref={scroller} className="h-[260px] space-y-2 overflow-y-auto bg-stone-50 px-3 py-4 sm:px-5" aria-live="polite" aria-label="Lời thoại cuộc gọi">
          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.div key={l.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex", l.from === "me" && "justify-end")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug shadow-soft",
                    l.from === "me" ? "rounded-br-md bg-primary text-white" : "rounded-bl-md bg-white ring-1 ring-stone-200",
                    l.id === "reveal" && "ring-2 ring-highlight",
                  )}
                >
                  <span className="mb-0.5 block text-[11px] opacity-70">{l.from === "me" ? "Bạn" : cv.name}</span>
                  {l.text}
                </div>
              </motion.div>
            ))}
            {typing && (
              <motion.div key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-muted-foreground">
                {cv.name} đang trả lời…
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="border-t bg-white p-3 sm:p-4">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium">Câu hỏi follow-up</span>
            <span className="num text-muted-foreground">{Math.min(asked.length, PHONE_PICK)}/{PHONE_PICK} đã hỏi</span>
          </div>
          <div className="grid gap-2">
            {PHONE_QUESTIONS.map((q) => {
              const isAsked = asked.includes(q.id)
              const locked = !isAsked && asked.length >= PHONE_PICK
              return (
                <OptionCard
                  key={q.id}
                  multi
                  selected={isAsked}
                  disabled={isAsked || locked || typing || submitted}
                  onToggle={() => ask(q.id)}
                  result={submitted ? q.quality : undefined}
                  why={q.why}
                  className={cn(locked && !submitted && "opacity-50")}
                >
                  {q.label}
                </OptionCard>
              )
            })}
          </div>
        </div>
      </div>

      {callDone && (
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-xl border bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-3 text-lg">Kết thúc cuộc gọi — bước tiếp theo?</h2>
          <div className="grid gap-2" role="radiogroup">
            {decisions.map((d) => (
              <OptionCard
                key={d.id}
                selected={decision === d.id}
                disabled={submitted}
                onToggle={() => setDecision(d.id)}
                result={submitted && decision === d.id ? d.quality : undefined}
                why={d.why}
              >
                {d.label}
              </OptionCard>
            ))}
          </div>
          {!submitted && (
            <div className="mt-4 flex justify-end">
              <Button size="lg" disabled={!decision} onClick={submit}>
                Lưu ghi chú phone screen
              </Button>
            </div>
          )}
        </motion.section>
      )}

      {submitted && (
        <FeedbackPanel
          headline="Phone screen: kiểm chứng, không phán xét"
          output={
            <div className="space-y-2 text-[15px]">
              <p>
                <strong>Ghi chú:</strong> {chosen?.label}
              </p>
              {failing ? (
                <p className="text-muted-foreground">
                  Cuộc gọi cho thấy ứng viên chưa đạt must-have “{MUST_HAVES.find((m) => m.key === cv.misses[0])?.label}”. Lẽ ra
                  điều này có thể phát hiện ngay ở bước sàng lọc CV.
                </p>
              ) : (
                <p className="text-muted-foreground">
                  Con số “50+ lô/tháng” là của cả team; ứng viên tự làm khoảng 10 lô. Đây là phóng đại phổ biến, không phải nói dối
                  — điều quan trọng là bạn biết con số thật.
                </p>
              )}
            </div>
          }
          criteria={[
            { label: "Dùng câu hỏi hành vi để kiểm chứng con số", met: asked.includes("star") },
            { label: "Làm rõ phạm vi “tôi làm” và “team làm”", met: asked.includes("scope") },
            { label: "Không hỏi câu dẫn dắt", met: !asked.includes("leading") },
            { label: "Không hỏi chuyện riêng tư không liên quan công việc", met: !asked.includes("personal"), note: asked.includes("personal") ? "Câu hỏi về hôn nhân/con cái làm giảm trải nghiệm ứng viên." : undefined },
            { label: "Quyết định phù hợp sau cuộc gọi", met: chosen?.quality === "good" },
          ]}
          facts={["connector"]}
          onContinue={next}
          continueLabel="Sang 15:45 · Sự cố"
        />
      )}
    </StepShell>
  )
}

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
}

function replay(asked: string[], miss: keyof typeof MUST_REVEAL | undefined, failing: boolean): Line[] {
  const out: Line[] = [{ from: "cand", text: PHONE_INTRO[0], id: "intro" }]
  for (const id of asked) {
    const q = PHONE_QUESTIONS.find((x) => x.id === id)
    if (!q) continue
    out.push({ from: "me", text: q.label, id: `q-${id}` }, { from: "cand", text: answerFor(q.id, q.answer, miss ? [miss] : []), id: `a-${id}` })
  }
  if (failing && miss && !(miss === "excel" && asked.includes("excel"))) out.push({ from: "cand", text: MUST_REVEAL[miss], id: "reveal" })
  return out
}

function answerFor(id: string, answer: string, misses: string[]) {
  return id === "excel" && misses.includes("excel") ? MUST_REVEAL.excel : answer
}
