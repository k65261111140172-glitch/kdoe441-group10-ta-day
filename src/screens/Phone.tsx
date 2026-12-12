import { nextLabel } from "@/content/steps"
import { PhoneCall, PhoneOff } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar, QualityIcon } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, Task, scrollToFeedback } from "@/components/StepShell"
import { BAND, MUST_HAVES, type MustKey } from "@/content/company"
import {
  MUST_REVEAL,
  PHONE_DECISIONS_FAIL,
  PHONE_INTRO,
  PHONE_PICK,
  PHONE_TYPES,
  phoneDecisions,
  questionOrder,
  scriptFor,
  type PhoneScript,
  type PhoneType,
} from "@/content/phone"
import type { CV } from "@/game/cvgen"
import { isQualified, phoneCandidate } from "@/game/engine"
import { useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { duck, playSfx } from "@/lib/sound"
import { scaled, typingTime, wait } from "@/lib/timing"
import { bubbleMotion } from "@/components/Chat"
import { cn } from "@/lib/utils"

type Line = {
  from: "me" | "cand"
  text: string
  id: string
  reveal?: boolean
  type?: PhoneType
}

/** Split an answer into caption lines (one sentence each). */
const sentences = (t: string) =>
  t
    .match(/.+?(?:[.!?…]+(?=\s|$)|$)\s*/g) // "6.5" stays in one piece
    ?.map((x) => x.trim())
    .filter(Boolean) ?? [t]

/** Meter effects per question type (game rules, hypothetical). */
const CX_DELTA: Record<PhoneType, number> = {
  behavioural: 5,
  skill: 5,
  practical: 5,
  motivation: 5,
  leading: -10,
  personal: -40,
}
const INFO_GAIN: Record<PhoneType, number> = {
  behavioural: 40,
  skill: 35,
  practical: 20,
  motivation: 15,
  leading: 5,
  personal: 0,
}
const MINUTES: Record<PhoneType, number> = {
  behavioural: 5,
  skill: 4,
  practical: 3,
  motivation: 3,
  leading: 1,
  personal: 2,
}
const CALL_BUDGET = 15

/** The candidate's reply; a candidate who misses a must-have gives it away where the question touches it. */
function replyFor(script: PhoneScript, type: PhoneType, miss?: MustKey): { text: string; reveals: boolean } {
  if (miss === "start" && type === "practical")
    return {
      text: `Em mong khoảng 20 triệu gross. ${MUST_REVEAL.start}`,
      reveals: true,
    }
  if (miss === "excel" && (type === "skill" || type === "behavioural") && script.id === "excel") return { text: MUST_REVEAL.excel, reveals: true }
  if (miss === "english" && type === "skill" && script.id === "english") return { text: MUST_REVEAL.english, reveals: true }
  return { text: script.questions[type].reply, reveals: false }
}

function buildLines(script: PhoneScript, asked: PhoneType[], miss: MustKey | undefined, complete: boolean): Line[] {
  const out: Line[] = [{ from: "cand", text: PHONE_INTRO, id: "intro" }]
  let revealed = false
  for (const t of asked) {
    const r = replyFor(script, t, miss)
    revealed ||= r.reveals
    out.push({ from: "me", text: script.questions[t].ask, id: `q-${t}` }, { from: "cand", text: r.text, id: `a-${t}`, reveal: r.reveals, type: t })
  }
  if (complete && miss && !revealed)
    out.push({
      from: "cand",
      text: MUST_REVEAL[miss],
      id: "reveal",
      reveal: true,
    })
  return out
}

export function Phone() {
  const { session, cvs, update, next, setClockExtra, review } = useGame()
  const { cv, fallback } = phoneCandidate(cvs, session!)
  const script = scriptFor(session!.testerCode)
  const order = questionOrder(session!.testerCode)
  const saved = session?.phone
  const failing = !isQualified(cv)
  const miss = failing ? cv.misses[0] : undefined
  const cvHasClaim = cv.experience.some((e) => e.bullets.includes(script.cvBulletEn))

  const [draft] = useState(() => (saved ? undefined : loadDraft<{ asked: PhoneType[]; seconds: number }>(session?.id, "phone")))
  const [asked, setAsked] = useState<PhoneType[]>((saved?.asked as PhoneType[]) ?? draft?.asked ?? [])
  const [lines, setLines] = useState<Line[]>(() =>
    saved ? buildLines(script, saved.asked as PhoneType[], miss, true) : draft ? buildLines(script, draft.asked, miss, draft.asked.length >= PHONE_PICK) : [],
  )
  const [phase, setPhase] = useState<"dialing" | "connected">(saved || draft ? "connected" : "dialing")
  const [typing, setTyping] = useState(false)
  const [decision, setDecision] = useState(saved?.decision ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  const [seconds, setSeconds] = useState(draft?.seconds ?? 0)
  const [caption, setCaption] = useState<{ id: string; n: number } | null>(null)
  const skip = useRef(false)
  const scroller = useRef<HTMLDivElement>(null)
  const callDone = asked.length >= PHONE_PICK && !typing && !caption
  const ended = callDone || submitted

  useDraft(
    session?.id,
    "phone",
    phase === "connected"
      ? {
          asked: answeredOnly(asked, typing),
          seconds: Math.floor(seconds / 5) * 5,
        }
      : null,
    !submitted && !review && phase === "connected",
  )

  // Dialing, then connected.
  useEffect(() => {
    if (saved || draft) return
    let alive = true
    ;(async () => {
      playSfx("ring")
      await wait(scaled(1600), skip)
      if (!alive) return
      playSfx("connect")
      setPhase("connected")
      setTyping(true)
      await wait(scaled(900), skip)
      if (!alive) return
      setTyping(false)
      setLines([{ from: "cand", text: PHONE_INTRO, id: "intro" }])
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Music ducks for the whole call.
  useEffect(() => {
    if (phase !== "connected" || ended || review) return
    return duck()
  }, [phase, ended, review])

  // Call timer: runs while connected, stops when the call ends.
  useEffect(() => {
    if (phase !== "connected" || ended) return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase, ended])
  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: "smooth",
    })
  }, [lines, typing])
  useEffect(() => {
    setClockExtra(asked.length * 5)
  }, [asked.length, setClockExtra])

  const ask = async (t: PhoneType) => {
    if (typing || submitted || phase !== "connected" || asked.includes(t) || asked.length >= PHONE_PICK) return
    skip.current = false
    const nextAsked = [...asked, t]
    setAsked(nextAsked)
    playSfx("sent")
    setLines((l) => [...l, { from: "me", text: script.questions[t].ask, id: `q-${t}` }])
    setTyping(true)
    const reply = replyFor(script, t, miss).text
    await wait(Math.round(typingTime(reply) * 0.6), skip)
    // live captions: one sentence at a time with a soft tick
    const parts = sentences(reply)
    setCaption({ id: `a-${t}`, n: 1 })
    setLines(buildLines(script, nextAsked, miss, false))
    setTyping(false)
    playSfx("tick")
    for (let n = 2; n <= parts.length; n++) {
      await wait(scaled(550), skip)
      setCaption({ id: `a-${t}`, n })
      if (!skip.current) playSfx("tick")
    }
    await wait(scaled(300), skip)
    setCaption(null)
    setLines(buildLines(script, nextAsked, miss, nextAsked.length === PHONE_PICK))
  }

  const decisions = failing ? PHONE_DECISIONS_FAIL : phoneDecisions(script)
  const chosen = decisions.find((d) => d.id === decision)
  const submit = () => {
    update({ phone: { candidateId: cv.id, asked, decision } })
    clearDraft(session?.id, "phone")
    setSubmitted(true)
    scrollToFeedback()
  }

  const verified = asked.includes("behavioural") || asked.includes("skill")
  const learned = learnedItems(script, asked, cv, miss, verified, cvHasClaim)
  const answered = asked.filter((t) => !((typing || caption) && asked[asked.length - 1] === t))
  const cx = Math.max(0, Math.min(100, 80 + answered.reduce((a, t) => a + CX_DELTA[t], 0)))
  const info = Math.min(
    100,
    answered.reduce((a, t) => a + INFO_GAIN[t], 0),
  )
  const minutes = answered.reduce((a, t) => a + MINUTES[t], 0)

  const primary = submitted ? (
    <NextButton label={nextLabel("phone")} onClick={next} />
  ) : (
    <NextButton
      label="Lưu ghi chú phone screen"
      arrow={false}
      disabled={!callDone || !decision}
      onClick={submit}
      reason={!callDone ? `Hỏi đủ ${PHONE_PICK} câu để kết thúc cuộc gọi` : "Chọn bước tiếp theo với ứng viên"}
      data-submit
    />
  )
  const firstName = cv.name.split(" ").slice(-1)[0]
  const task = submitted ? (
    <Task n="2/2" done>
      Xong. Xem nhận xét rồi sang bước Sự cố.
    </Task>
  ) : callDone ? (
    <Task n="Bước 2/2">Chọn bước tiếp theo với {cv.name}.</Task>
  ) : (
    <Task n={`Câu ${Math.min(asked.length, PHONE_PICK)}/${PHONE_PICK}`}>Hỏi từng câu một để kiểm chứng claim trên CV.</Task>
  )

  const aside = (
    <>
      <section className="rounded-lg border bg-card p-4" aria-labelledby="claim-h">
        <h2 id="claim-h" className="text-sm font-semibold">
          Claim cần kiểm chứng
        </h2>
        <p className="mt-1 font-medium leading-snug">“{cvHasClaim ? script.claim : "Excel: Pivot Table, VLOOKUP"}”</p>
        <dl className="mt-2.5 space-y-0.5 border-t pt-2.5 text-sm">
          <div>
            <dt className="inline font-semibold">Tiếng Anh: </dt>
            <dd className="inline">{cv.english}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Nhận việc: </dt>
            <dd className="inline">{cv.availability}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Kỹ năng: </dt>
            <dd className="inline">{cv.tech}</dd>
          </div>
        </dl>
      </section>
      <section className="space-y-2.5 rounded-lg border bg-card p-4" aria-label="Chỉ số cuộc gọi">
        <Meter label="Trải nghiệm ứng viên" value={cx} text={`${cx}/100`} tone={cx < 50 ? "bad" : "good"} />
        <Meter label="Thông tin thu được" value={info} text={`${info}/100`} />
        <Meter label="Thời gian" value={(minutes / CALL_BUDGET) * 100} text={`${minutes}/${CALL_BUDGET} phút`} tone={minutes > CALL_BUDGET ? "bad" : undefined} />
        <HypoBadge>Ứng viên, lời thoại và chỉ số là giả định</HypoBadge>
      </section>
    </>
  )

  return (
    <StepShell stage="phone" task={task} aside={aside} primary={primary} asideFirst={false}>
      {fallback && (
        <p className="mb-3 rounded-md border border-accent-200 bg-accent-50 p-2.5 text-sm text-accent-800" role="note">
          Bạn chưa shortlist ai, nên anh Quân lấy một hồ sơ đạt chuẩn để bạn gọi.
        </p>
      )}

      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="flex items-center gap-3 bg-brand-800 px-4 py-2.5 text-white">
          <PersonAvatar seed={`${cv.name} - Candidate`} bg="amber" name={cv.name} size={36} />
          <div className="min-w-0" aria-live="polite">
            <div className="font-semibold leading-tight">{phase === "dialing" ? `Đang gọi ${cv.name}…` : cv.name}</div>
            <div className="num flex items-center gap-1.5 text-sm">
              {ended ? <PhoneOff className="size-3.5" aria-hidden /> : <PhoneCall className="size-3.5" aria-hidden />}
              {phase === "dialing" ? "Đang đổ chuông" : ended ? "Đã kết thúc cuộc gọi" : "Đã kết nối"}
              {phase === "connected" && !submitted && (
                <span role="timer" aria-label="Thời gian cuộc gọi" className="-ml-1.5">
                  , {fmt(seconds)}
                </span>
              )}
            </div>
          </div>
          {(phase === "dialing" || typing || caption) && !review ? (
            <button
              type="button"
              onClick={() => (skip.current = true)}
              className="ml-auto rounded-md px-2 py-1 text-sm font-medium text-white underline-offset-2 hover:underline"
              data-skip
            >
              Bỏ qua chờ
            </button>
          ) : (
            <span className="num ml-auto text-sm">
              Câu {Math.min(asked.length, PHONE_PICK)}/{PHONE_PICK}
            </span>
          )}
        </div>
        <div ref={scroller} role="log" aria-label="Lời thoại cuộc gọi" className="h-[clamp(160px,calc(100dvh-600px),340px)] space-y-2 overflow-y-auto bg-subtle px-3 py-3 sm:px-4">
          <AnimatePresence initial={false}>
            {lines.map((l) => {
              const type = l.type ? PHONE_TYPES.find((x) => x.id === l.type) : undefined
              return (
                <motion.div key={l.id} {...bubbleMotion} className={cn("flex flex-col", l.from === "me" ? "items-end" : "items-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3 py-1.5 leading-snug",
                      l.from === "me" ? "bg-primary text-primary-foreground" : "border bg-card",
                      l.reveal && "border-accent-300 bg-accent-50",
                    )}
                    data-line={l.from}
                  >
                    <span className="font-semibold">{l.from === "me" ? "Bạn" : firstName}: </span>
                    {caption?.id === l.id ? sentences(l.text).slice(0, caption.n).join(" ") : l.text}
                  </div>
                  {type && caption?.id !== l.id && (
                    <p className="mt-1 flex max-w-[85%] items-start gap-1.5 text-[13px]" data-feedback={type.id}>
                      <QualityIcon q={type.quality} className="mt-px size-4" />
                      {type.why}
                    </p>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
          {typing && <Waveform name={cv.name} />}
        </div>
      </div>

      {!ended ? (
        <section className="mt-3" aria-labelledby="phone-q">
          <h2 id="phone-q" className="mb-2 flex items-baseline justify-between text-base">
            Chọn câu hỏi tiếp theo
            <span className="num text-sm font-semibold text-brand-800">Còn {PHONE_PICK - asked.length} câu</span>
          </h2>
          <div
            className="grid gap-2 rounded-md border border-transparent p-1 md:grid-cols-2"
            data-next-action={phase === "connected" && !typing && !caption && !review ? "" : undefined}
          >
            {order.map((t) => {
              const type = PHONE_TYPES.find((x) => x.id === t)!
              const isAsked = asked.includes(t)
              return (
                <button
                  key={t}
                  type="button"
                  disabled={isAsked || typing || phase !== "connected"}
                  onClick={() => ask(t)}
                  className={cn(
                    "rounded-md border px-3 py-2 text-left text-sm leading-snug transition-colors duration-150 enabled:hover:border-strong enabled:hover:bg-hover disabled:cursor-default",
                    isAsked ? "border-primary bg-selected" : "bg-card",
                  )}
                  data-phone-q={t}
                >
                  <span className="block text-[13px] font-semibold">{type.typeLabel}</span>
                  {script.questions[t].ask}
                </button>
              )
            })}
          </div>
        </section>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="mt-3 grid gap-4 md:grid-cols-2"
          aria-label="Sau cuộc gọi"
        >
          <div>
            <h2 className="mb-2 text-base">Bạn biết được gì</h2>
            <ul className="divide-y rounded-lg border bg-card">
              {learned.map((it) => (
                <li key={it.text} className="flex gap-2 px-3 py-2 text-sm leading-snug">
                  <QualityIcon q={it.q} className="mt-0.5 size-4" />
                  <span>{it.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 id="next-h" className="mb-2 text-base">
              Bước tiếp theo với ứng viên
            </h2>
            <div
              className="grid gap-2 rounded-md border border-transparent p-1"
              role="radiogroup"
              aria-labelledby="next-h"
              data-next-action={!decision && !submitted && !review ? "" : undefined}
            >
              {decisions.map((d) => (
                <OptionCard
                  key={d.id}
                  selected={decision === d.id}
                  disabled={submitted}
                  onToggle={() => setDecision(d.id)}
                  result={submitted && decision === d.id ? d.quality : undefined}
                  why={d.why}
                >
                  <span className="text-sm">{d.label}</span>
                </OptionCard>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {submitted && (
        <FeedbackPanel
          headline="Phone screen: kiểm chứng, không phán xét"
          output={
            <p>
              {failing
                ? `Ứng viên chưa đạt must-have “${MUST_HAVES.find((m) => m.key === miss)?.label}”. Điều này lẽ ra thấy được ở bước lọc CV.`
                : verified
                  ? `${script.verdictLabel}. Ghi chú của bạn đi kèm hồ sơ gửi Hiring Manager.`
                  : "Bạn chưa kiểm chứng claim, Hiring Manager nhận hồ sơ chưa được kiểm tra."}
            </p>
          }
          criteria={[
            {
              label: "Kiểm chứng claim bằng câu hành vi hoặc kỹ năng",
              met: verified,
              note: "Hai kiểu câu này cho chi tiết để biết claim có thật không.",
            },
            {
              label: "Dùng cả câu hành vi và bài toán kỹ năng",
              met: asked.includes("behavioural") && asked.includes("skill"),
            },
            { label: "Không hỏi câu dẫn dắt", met: !asked.includes("leading") },
            {
              label: "Không hỏi chuyện riêng tư",
              met: !asked.includes("personal"),
              note: "Có thể bị coi là phân biệt đối xử.",
            },
            {
              label: "Quyết định phù hợp sau cuộc gọi",
              met: chosen?.quality === "good",
            },
          ]}
          facts={["connector"]}
        />
      )}
    </StepShell>
  )
}

/** Questions whose reply has arrived (the last one may still be "typing"). */
function answeredOnly(asked: PhoneType[], typing: boolean) {
  return typing ? asked.slice(0, -1) : asked
}

function Meter({ label, value, text, tone }: { label: string; value: number; text: string; tone?: "good" | "bad" }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="num font-semibold">{text}</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-gray-200"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(v)}
        aria-valuetext={text}
      >
        <motion.div
          className={cn("h-full rounded-full", tone === "bad" ? "bg-destructive" : "bg-primary")}
          initial={false}
          animate={{ width: `${v}%` }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        />
      </div>
    </div>
  )
}

function learnedItems(script: PhoneScript, asked: PhoneType[], cv: CV, miss: MustKey | undefined, verified: boolean, cvHasClaim: boolean) {
  const items: { q: "good" | "ok" | "bad"; text: string }[] = []
  if (miss)
    items.push({
      q: "bad",
      text: `Chưa đạt must-have: ${MUST_HAVES.find((m) => m.key === miss)?.label}.`,
    })
  if (verified && cvHasClaim)
    items.push({
      q: script.verdict === "true" ? "good" : "ok",
      text: `${script.verdictLabel}. ${script.learned}`,
    })
  else if (!verified) items.push({ q: "bad", text: "Claim chưa được kiểm chứng." })
  if (asked.includes("practical") && miss !== "start")
    items.push({
      q: "ok",
      text: `Mong khoảng 16 triệu, cao hơn khung ${BAND.min}–${BAND.max} triệu, và đang chờ nơi khác.`,
    })
  if (asked.includes("motivation"))
    items.push({
      q: "ok",
      text: "Muốn dùng tiếng Anh hằng ngày và học quy trình bài bản.",
    })
  if (asked.includes("leading")) items.push({ q: "bad", text: "Câu dẫn dắt chỉ nhận về “vâng”." })
  if (asked.includes("personal")) items.push({ q: "bad", text: `${cv.name} khó chịu với câu hỏi riêng tư.` })
  return items
}

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
}

/** "{Tên} đang trả lời…" with a small animated waveform (static under reduced motion). */
function Waveform({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-2" data-typing>
      <div className="flex h-8 items-center gap-0.5 rounded-lg border bg-card px-3" aria-hidden>
        {[0.5, 0.9, 0.6, 1, 0.7, 0.4].map((h, i) => (
          <motion.span
            key={i}
            className="w-1 rounded-full bg-primary"
            style={{ height: 18 * h }}
            animate={{ scaleY: [0.4, 1, 0.4] }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              delay: i * 0.1,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      <p className="text-[13px]" role="status">
        {name} đang trả lời…
      </p>
    </div>
  )
}
