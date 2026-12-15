import { nextLabel } from "@/content/steps"
import { PhoneCall, PhoneOff } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { DocFrame, HypoBadge, OptionCard, PersonAvatar, QualityIcon, Situation } from "@/components/bits"
import { Details, FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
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
import { reducedMotion } from "@/lib/settings"
import { scaled, typingTime, wait } from "@/lib/timing"
import { DialogueLine, TypingIndicator, bubbleMotion } from "@/components/Chat"
import { cn } from "@/lib/utils"
import { MeterInfo } from "@/components/meters"
import { METERS } from "@/content/scoring"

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

/** One picture per question type on the question cards. */
const TYPE_ICON: Record<PhoneType, string> = {
  behavioural: "🕰️",
  skill: "🧮",
  practical: "💵",
  motivation: "💡",
  leading: "👉",
  personal: "🏠",
}

const PARTS = ["Gọi điện", "Quyết định"]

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

/** "Mời phỏng vấn với Hiring Manager, ghi chú: ..." -> the action and the note, shown on two lines. */
function splitDecision(label: string) {
  const at = label.indexOf(", ghi chú: ")
  return at < 0 ? { head: label, note: "" } : { head: label.slice(0, at), note: label.slice(at + 11) }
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

  const [draft] = useState(() => (saved ? undefined : loadDraft<{ asked: PhoneType[]; seconds: number; part?: number }>(session?.id, "phone")))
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
  /** 0 the call, 1 the decision; PARTS.length once the notes are saved */
  const [part, setPart] = useState(saved ? PARTS.length : draft && draft.asked.length >= PHONE_PICK ? (draft.part ?? 0) : 0)
  const skip = useRef(false)
  const logEnd = useRef<HTMLDivElement>(null)
  const callDone = asked.length >= PHONE_PICK && !typing && !caption
  const ended = callDone || submitted
  const shown = review || submitted ? PARTS.length : part

  useDraft(
    session?.id,
    "phone",
    phase === "connected"
      ? {
          asked: answeredOnly(asked, typing),
          seconds: Math.floor(seconds / 5) * 5,
          part,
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
    setClockExtra(asked.length * 5)
  }, [asked.length, setClockExtra])
  // Keep the newest line in view (the bottom bar covers the end of the page on phones).
  useEffect(() => {
    if (!asked.length || submitted) return
    logEnd.current?.scrollIntoView({
      block: "nearest",
      behavior: reducedMotion() ? "auto" : "smooth",
    })
  }, [lines.length, typing, caption, asked.length, submitted])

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
    setPart(PARTS.length)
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
  const firstName = cv.name.split(" ").slice(-1)[0]
  const candP = {
    name: firstName,
    seed: `${cv.name} - Candidate`,
    bg: "amber" as const,
  }
  const busy = phase === "dialing" || typing || !!caption

  const primary =
    shown >= PARTS.length ? (
      !review && <NextButton label={nextLabel("phone")} onClick={next} />
    ) : shown === 0 ? (
      <NextButton
        label="Gác máy"
        icon={<PhoneOff className="size-4" aria-hidden />}
        arrow={false}
        onClick={() => {
          setPart(1)
          window.scrollTo({
            top: 0,
            behavior: reducedMotion() ? "auto" : "smooth",
          })
        }}
        disabled={!callDone}
        reason={asked.length < PHONE_PICK ? `Còn ${PHONE_PICK - asked.length} câu` : "Chờ trả lời"}
        data-part-next
      />
    ) : (
      <NextButton label="Lưu ghi chú" arrow={false} disabled={!callDone || !decision} onClick={submit} reason="Chưa chọn" data-submit />
    )

  const hint =
    shown === 0
      ? phase === "dialing"
        ? "Chờ ứng viên nghe máy."
        : callDone
          ? "Bấm gác máy."
          : asked.length
            ? "Hỏi tiếp."
            : "Hỏi 3 câu [phone screen](phoneScreen)."
      : shown === 1
        ? "Chọn 1 bước."
        : "Xem lại."

  /** One line of the call: a dialogue bubble, and under each answer the lesson of that question type. */
  const renderLine = (l: Line) => {
    if (l.from === "me")
      return (
        <motion.div key={l.id} {...bubbleMotion} data-line="me">
          <DialogueLine me>
            {/* the player's own question was just on the card: its first words are enough here */}
            <ShortText text={l.text} max={6} />
          </DialogueLine>
        </motion.div>
      )
    const type = l.type ? PHONE_TYPES.find((x) => x.id === l.type) : undefined
    const live = caption?.id === l.id
    return (
      <motion.div key={l.id} {...bubbleMotion} data-line="cand">
        <DialogueLine
          person={candP}
          text={live ? sentences(l.text).slice(0, caption.n).join(" ") : l.text}
          className={l.reveal ? "[&_.dialogue__bubble]:border-ink [&_.dialogue__bubble]:bg-butter" : undefined}
        />
        {type && !live && (
          <div className="ml-[58px] mt-1 flex flex-wrap items-start gap-x-2 gap-y-1 text-[13px] font-semibold leading-snug" data-feedback={type.id}>
            <span className="flex items-center gap-1">
              <span aria-hidden>
                <QualityIcon q={type.quality} className="size-4" />
              </span>
              {QUALITY_WORD[type.quality]}
            </span>
            <Details label="Vì sao">
              <p>{type.why}</p>
            </Details>
          </div>
        )}
        {l.reveal && !live && <p className="ml-[58px] mt-1 text-[13px] font-semibold">⚠ Thiếu must-have</p>}
      </motion.div>
    )
  }

  // Only the latest exchange stays on screen; earlier lines fold behind "ℹ Lời thoại trước".
  const lastMe = lines.map((l) => l.from).lastIndexOf("me")
  const older = lastMe > 0 ? lines.slice(0, lastMe) : []
  const current = lastMe > 0 ? lines.slice(lastMe) : lines

  const callBar = (
    <div className="flex items-center gap-3 rounded-[12px] border-2 border-ink bg-peach px-3 py-2">
      <PersonAvatar seed={`${cv.name} - Candidate`} bg="amber" name={cv.name} size={40} className="border-2 border-ink" />
      <div className="min-w-0" aria-live="polite">
        <span className="sr-only">{cv.name}</span>
        <div className="num flex items-center gap-1.5 font-semibold">
          {ended ? <PhoneOff className="size-3.5" aria-hidden /> : <PhoneCall className="size-3.5" aria-hidden />}
          {(phase === "connected" && asked.length > 0) || submitted ? (
            <span className="sr-only">{ended ? "Đã kết thúc" : "Đã kết nối"}</span>
          ) : (
            <span>{phase === "dialing" ? "Đang đổ chuông" : ended ? "Đã kết thúc" : "Đã kết nối"}</span>
          )}
          {phase === "connected" && !submitted && (
            <span role="timer" aria-label="Thời gian cuộc gọi">
              {fmt(seconds)}
            </span>
          )}
        </div>
      </div>
      {busy && !review ? (
        <button type="button" onClick={() => (skip.current = true)} className="btn-ghost ml-auto h-9 shrink-0 px-3 text-sm" data-skip>
          Bỏ qua chờ
        </button>
      ) : (
        <span className="chip chip--req num ml-auto shrink-0">
          <span aria-hidden>❓</span>
          <span className="sr-only">Câu</span> {Math.min(asked.length, PHONE_PICK)}/{PHONE_PICK}
        </span>
      )}
    </div>
  )

  const notes = (
    <ul className="space-y-1.5 text-sm">
      {learned.map((it) => (
        <li key={it.text} className="flex gap-2 leading-snug">
          <QualityIcon q={it.q} className="mt-0.5 size-4" />
          <span>
            {it.text}
            {it.more && (
              <Details className="mt-0.5">
                <p>{it.more}</p>
              </Details>
            )}
          </span>
        </li>
      ))}
    </ul>
  )

  const aside = (
    <>
      {fallback && (
        <p className="text-sm font-semibold" role="note">
          📌 Chưa có shortlist, anh Quân chọn sẵn hồ sơ.
        </p>
      )}
      {!submitted && (
        <DocFrame label="📄 CV">
          <p className="leading-snug">
            <mark className="claim">{cvHasClaim ? script.claim : "Excel: Pivot Table, VLOOKUP"}</mark>
          </p>
          <dl className="mt-2 space-y-0.5 text-sm">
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
        </DocFrame>
      )}
      {ended && <DocFrame label="📝 Bạn biết được gì">{notes}</DocFrame>}
      {shown === 0 && answered.length > 0 && !ended && (
        <section className="kpi space-y-2" aria-label="Chỉ số cuộc gọi">
          <Meter id="callCx" icon="💛" label="Trải nghiệm" value={cx} text={`${cx}`} bad={cx < 50} />
          <Meter id="callInfo" icon="🔎" label="Thông tin" value={info} text={`${info}`} />
          <Meter id="callTime" icon="📞" label="Phút gọi" value={(minutes / CALL_BUDGET) * 100} text={`${minutes}/${CALL_BUDGET}`} bad={minutes > CALL_BUDGET} />
          <HypoBadge>Giả định</HypoBadge>
        </section>
      )}
    </>
  )

  return (
    <StepShell stage="phone" primary={primary} hint={hint} parts={PARTS} part={shown} aside={aside} asideWidth={290}>
      {shown === 0 && (
        <div className="space-y-3">
          {callBar}
          <div role="log" aria-label="Lời thoại cuộc gọi" className="space-y-3">
            {older.some((l) => l.from === "me") && (
              <Details label="Lời thoại trước">
                <div className="space-y-3">{older.map(renderLine)}</div>
              </Details>
            )}
            <AnimatePresence initial={false}>{current.map(renderLine)}</AnimatePresence>
            {typing && <TypingIndicator person={candP} verb="đang trả lời" />}
            <div ref={logEnd} className="scroll-mb-36" aria-hidden />
          </div>
          {!ended && (
            <section aria-labelledby="phone-q" data-decision="phoneQ">
              <h3 id="phone-q" className="sr-only">
                Chọn câu hỏi tiếp theo
              </h3>
              <Situation>Bạn có khoảng {CALL_BUDGET} phút gọi. Hỏi 3 câu nào để biết claim trên CV có thật?</Situation>
              <div className="grid gap-2 sm:grid-cols-2" data-next-action={phase === "connected" && !typing && !caption && !review ? "" : undefined}>
                {order.map((t) => {
                  const isAsked = asked.includes(t)
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={isAsked || typing || phase !== "connected"}
                      onClick={() => ask(t)}
                      className={cn(
                        "flex items-start gap-2.5 rounded-[12px] border-2 px-3 py-2 text-left text-[14px] leading-snug transition-colors duration-150 disabled:cursor-default",
                        isAsked ? "border-soft-line bg-selected" : "border-soft-line bg-card enabled:hover:border-ink enabled:hover:bg-hover",
                      )}
                      data-phone-q={t}
                    >
                      <span aria-hidden className="text-xl leading-none">
                        {isAsked ? `✓${TYPE_ICON[t]}` : TYPE_ICON[t]}
                      </span>
                      {/* v1.8.2: the question itself, so the player judges the wording, not a type name */}
                      <span className={cn("font-semibold", isAsked && "sr-only")} data-opt>
                        {script.questions[t].ask}
                        {isAsked && " (đã hỏi)"}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {shown === 1 && (
        <Details label="Ghi chú" className="mb-3 lg:hidden">
          {notes}
        </Details>
      )}
      {shown === 1 && (
        <div
          className="grid gap-2"
          role="radiogroup"
          aria-label="Bước tiếp theo với ứng viên"
          data-decision="phoneDecision"
          data-next-action={!decision && !submitted && !review ? "" : undefined}
        >
          <Situation>Cuộc gọi đã xong. Hiring Manager chỉ đọc CV và ghi chú của bạn. Bạn làm gì tiếp?</Situation>
          {decisions.map((d) => {
            const { head, note } = splitDecision(d.label)
            return (
              <OptionCard key={d.id} selected={decision === d.id} disabled={submitted} onToggle={() => setDecision(d.id)}>
                <span data-opt>
                  <span className="font-semibold">{head}</span>
                  {note && <span className="mt-0.5 block text-sm">📝 Ghi chú: {note}</span>}
                </span>
              </OptionCard>
            )
          })}
        </div>
      )}

      {shown >= PARTS.length && submitted && (
        <FeedbackPanel
          headline="Kiểm chứng, không phán xét"
          output={verified && cvHasClaim && !failing ? <p>{script.verdictLabel}.</p> : undefined}
          criteria={[
            {
              label: "Kiểm chứng claim",
              met: verified,
              note: "Câu hỏi hành vi hoặc bài toán kỹ năng cho chi tiết để biết claim có thật không.",
            },
            {
              label: "Hành vi, kỹ năng",
              met: asked.includes("behavioural") && asked.includes("skill"),
            },
            { label: "Không dẫn dắt", met: !asked.includes("leading") },
            {
              label: "Không riêng tư",
              met: !asked.includes("personal"),
              note: "Có thể bị coi là phân biệt đối xử.",
            },
            {
              label: "Quyết định đúng",
              met: chosen?.quality === "good",
              note:
                chosen &&
                `Bạn chọn: ${splitDecision(chosen.label).head}. ${chosen.why}${failing ? ` Ứng viên chưa đạt must-have “${MUST_HAVES.find((m) => m.key === miss)?.label}”, điều này lẽ ra thấy được ở bước lọc CV.` : ""}`,
            },
          ]}
          facts={["connector"]}
        >
          {verified && cvHasClaim && <p>{script.learned}</p>}
          <ul className="space-y-1">
            {order.map((t) => {
              const type = PHONE_TYPES.find((x) => x.id === t)!
              return (
                <li key={t}>
                  <span aria-hidden>{TYPE_ICON[t]}</span> <b>{type.typeLabel}:</b> {type.label}. {type.why}
                </li>
              )
            })}
          </ul>
          <div className="space-y-3 rounded-md border border-soft-line bg-card p-3" aria-label="Lời thoại cuộc gọi">
            {lines.map(renderLine)}
          </div>
        </FeedbackPanel>
      )}
    </StepShell>
  )
}

const QUALITY_WORD = { good: "Tốt", ok: "Tạm được", bad: "Chưa tốt" } as const

/** A long line shows its first `max` words (12), "…" and ▶; a click shows all of it. The whole line is always there for screen readers. */
function ShortText({ text, max = 12 }: { text: string; max?: number }) {
  const [open, setOpen] = useState(false)
  const all = text.split(/\s+/)
  if (open || all.length <= max + 2) return <>{text}</>
  return (
    <button type="button" className="text-left" aria-expanded={false} onClick={() => setOpen(true)} title="Bấm để xem hết">
      <span aria-hidden>
        {all.slice(0, max).join(" ")}… <span className="font-display font-extrabold">▶</span>
      </span>
      <span className="sr-only">{text}</span>
    </button>
  )
}

/** Questions whose reply has arrived (the last one may still be "typing"). */
function answeredOnly(asked: PhoneType[], typing: boolean) {
  return typing ? asked.slice(0, -1) : asked
}

/** v1.8.2: name + number over the bar; the whole meter opens its card (what moves it, by how much). */
function Meter({ id, icon, label, value, text, bad }: { id: string; icon: string; label: string; value: number; text: string; bad?: boolean }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <MeterInfo id={id} label={`${METERS[id].name}: ${text}`} value={text} className="w-full" side="top">
      <span className="grid gap-1">
        <span className="flex items-baseline justify-between gap-2 text-[13px] font-semibold">
          <span>
            <span aria-hidden>{icon}</span> {label}
          </span>
          <span className="num" aria-hidden>
            {bad && "⚠"}
            {text}
          </span>
        </span>
        <span
          className="block h-2.5 overflow-hidden rounded-full border-[1.5px] border-ink bg-cream"
          role="meter"
          aria-label={METERS[id].name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(v)}
          aria-valuetext={text}
        >
          <motion.span
            className={cn("block h-full rounded-full", bad ? "bg-coral" : "bg-mint")}
            initial={false}
            animate={{ width: `${v}%` }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          />
        </span>
      </span>
    </MeterInfo>
  )
}

function learnedItems(script: PhoneScript, asked: PhoneType[], cv: CV, miss: MustKey | undefined, verified: boolean, cvHasClaim: boolean) {
  const items: { q: "good" | "ok" | "bad"; text: string; more?: string }[] = []
  if (miss)
    items.push({
      q: "bad",
      text: `Chưa đạt must-have: ${MUST_HAVES.find((m) => m.key === miss)?.label}.`,
    })
  if (verified && cvHasClaim)
    items.push({
      q: script.verdict === "true" ? "good" : "ok",
      text: `${script.verdictLabel}.`,
      more: script.learned,
    })
  else if (!verified) items.push({ q: "bad", text: "Claim chưa được kiểm chứng." })
  if (asked.includes("practical") && miss !== "start")
    items.push({
      q: "ok",
      text: `Mong khoảng 16 triệu, cao hơn khung ${BAND.min} đến ${BAND.max} triệu, và đang chờ nơi khác.`,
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
