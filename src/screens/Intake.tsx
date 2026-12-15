import { nextLabel } from "@/content/steps"
import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { DocFrame, HypoBadge, QualityIcon } from "@/components/bits"
import { DialogueLine, TypingIndicator, typeOut } from "@/components/Chat"
import { systemToast } from "@/components/SystemToast"
import { Details, FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { OLD_JD, PEOPLE, ROLE } from "@/content/company"
import { INTAKE_CLOSING, INTAKE_LATE, INTAKE_OPENING, INTAKE_PICK, INTAKE_QUESTIONS } from "@/content/intake"
import { clockLabel, useGame } from "@/game/store"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { reducedMotion } from "@/lib/settings"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

type Msg = { from: "hm" | "me"; text: string; id: string; at: string }

/** In-game time of a message: 09:00 for the opening, then 10 minutes per question. */
const at = (q: number, m = 0) => clockLabel("intake", q * 10 + m)

/** Display only: "12–15" reads "12 đến 15" (no dash characters in the UI). */
const undash = (s: string) => s.replace(/\s*[–—]\s*/g, " đến ")

/** Requirement chips added to the "Hồ sơ vị trí" card by each question that uncovers something. */
const PROFILE_CHIPS: Record<string, string[]> = {
  start: ["⏰ ≤30 ngày"],
  jdChange: ["Cần Excel"],
  band: ["12 đến 15 triệu"],
  context: ["Email tiếng Anh"],
}
/** Short chip for a key question that was not asked (the full INTAKE_LATE text sits behind Chi tiết). */
/** Full wording read out (and shown on hover) for chips whose visible label is very short. */
const CHIP_FULL: Record<string, string> = { "⏰ ≤30 ngày": "Nhận việc trong 30 ngày" }
/** Chip body: the short label, plus the full wording for screen readers when it differs. */
const chipText = (c: string) =>
  CHIP_FULL[c] ? (
    <span title={CHIP_FULL[c]}>
      <span aria-hidden>{c}</span>
      <span className="sr-only">{CHIP_FULL[c]}</span>
    </span>
  ) : (
    c
  )
const LATE_CHIP: Record<"start" | "jdChange", string> = {
  start: "Muộn: 30 ngày",
  jdChange: "Muộn: Excel",
}
const QUALITY_WORD = { good: "Tốt", ok: "Tạm được", bad: "Chưa tốt" } as const
const PARTS = ["Hỏi 3 câu"]
/** the profile card sits beside the focus block from this width (StepShell's lg aside) */
const WIDE = "(min-width: 1024px)"

export function Intake() {
  const { session, update, next, setClockExtra, review } = useGame()
  const saved = session?.intake?.asked
  const [draft] = useState(() => (saved ? undefined : loadDraft<string[]>(session?.id, "intake")))
  const [asked, setAsked] = useState<string[]>(saved ?? draft ?? [])
  const [msgs, setMsgs] = useState<Msg[]>(() => (saved ? replay(saved) : draft?.length ? replay(draft, false) : []))
  const [typing, setTyping] = useState(false)
  const [done, setDone] = useState(!!saved)
  /** 0 asking; PARTS.length once the player opened the result */
  const [part, setPart] = useState(saved ? PARTS.length : 0)
  /** chips that just came out of an answer: shown under the reply, then they fly into the profile card */
  const [landing, setLanding] = useState<string | null>(null)
  const landTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const skip = useRef(false)
  const hm = PEOPLE.hm

  /** `alive` lets a cancelled caller (React StrictMode re-running the opening) drop its line. */
  const say = async (text: string, id: string, time: string, alive?: () => boolean) => {
    setTyping(true)
    await typeOut(text, skip)
    if (alive && !alive()) return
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
        await say(t, `o${i}`, at(0), () => alive)
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    setClockExtra(Math.min(asked.length, 3) * 10)
  }, [asked.length, setClockExtra])

  useEffect(() => () => clearTimeout(landTimer.current), [])

  /** Save the three questions (same payload as before) and close the draft. */
  const finish = (list: string[]) => {
    update({ intake: { asked: list } })
    clearDraft(session?.id, "intake")
    setDone(true)
  }

  const ask = async (id: string) => {
    if (typing || done || asked.includes(id) || asked.length >= INTAKE_PICK) return
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)!
    const nextAsked = [...asked, id]
    skip.current = false
    clearTimeout(landTimer.current)
    setLanding(null)
    setAsked(nextAsked)
    playSfx("sent")
    setMsgs((m) => [...m, { from: "me", text: q.ask, id: `q-${id}`, at: at(asked.length, 2) }])
    for (const [i, r] of q.reply.entries()) await say(r, `r-${id}-${i}`, at(asked.length, 3))
    if (PROFILE_CHIPS[id]) {
      const wide = window.matchMedia?.(WIDE).matches ?? true
      // wide: the chip pops under the reply, then flies into the card beside it; phone (card below): a toast names it
      if (!wide) systemToast("done", PROFILE_CHIPS[id].map((c) => CHIP_FULL[c] ?? c).join(", "), { label: "Hồ sơ" })
      else if (!reducedMotion()) {
        setLanding(id)
        landTimer.current = setTimeout(() => setLanding(null), 1100)
      }
    }
    if (nextAsked.length === INTAKE_PICK) {
      await say(INTAKE_CLOSING, "close", at(INTAKE_PICK))
      finish(nextAsked)
    }
  }

  const openResult = () => {
    if (!done) finish(asked) // a reload right after the third question left the save undone
    setPart(PARTS.length)
    scrollToFeedback()
  }

  const knows = (k: string) => asked.includes(k)
  const missed = (["start", "jdChange"] as const).filter((k) => !knows(k))
  const remaining = INTAKE_PICK - asked.length
  const shown = review ? PARTS.length : part
  const flying = landing ?? undefined
  /** questions whose whole answer has arrived: only these update the profile card and the JD */
  const answered = asked.filter((id) => {
    const q = INTAKE_QUESTIONS.find((x) => x.id === id)
    return !!q && msgs.some((m) => m.id === `r-${id}-${q.reply.length - 1}`)
  })
  const heard = (k: string) => answered.includes(k)
  const cardChips = answered.flatMap((id) => (id === flying ? [] : (PROFILE_CHIPS[id] ?? [])))

  // the stage shows the latest turn only: my last question (short label) and the last line after it
  const lastMe = msgs.map((m) => m.from).lastIndexOf("me")
  const me = lastMe >= 0 ? msgs[lastMe] : undefined
  const hmLines = msgs.slice(lastMe + 1).slice(-1)
  const hasOlder = msgs.length > hmLines.length + (me ? 1 : 0)

  const history = (
    <ol className="max-h-80 space-y-2 overflow-y-auto rounded-[10px] border-[1.5px] border-soft-line bg-card p-2.5" aria-label="Toàn bộ tin nhắn">
      {msgs.map((m) => (
        <li key={m.id} className={cn("flex gap-2 leading-snug", m.from === "me" && "justify-end")}>
          <span className={cn("max-w-[85%] rounded-[10px] px-2.5 py-1", m.from === "me" ? "bg-accent-100" : "border-[1.5px] border-soft-line bg-card")}>
            <b className="font-display">{m.from === "me" ? "Bạn" : "Chị Chi Lan"}: </b>
            {undash(m.text)} <span className="num text-[12px] font-semibold">{m.at}</span>
          </span>
        </li>
      ))}
    </ol>
  )

  const aside = (
    <div className="space-y-4 lg:sticky lg:top-[calc(var(--topbar)+1rem)]">
      <section className="rounded-[12px] border-2 border-ink bg-card p-3" aria-labelledby="profile-h" data-profile>
        <h2 id="profile-h" className="flex items-center gap-1.5 text-base">
          <span aria-hidden>🧩</span> Hồ sơ
        </h2>
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-live="polite" aria-label="Yêu cầu mới từ buổi intake">
          {cardChips.map((c) => (
            <motion.li
              key={c}
              layoutId={`req-${c}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="chip chip--req text-sm font-semibold"
            >
              <span aria-hidden>📌</span> {chipText(c)}
            </motion.li>
          ))}
          {cardChips.length === 0 && !flying && (
            <li className="chip border-dashed text-sm font-semibold">
              <span aria-hidden>＋ ?</span>
              <span className="sr-only">Chưa có yêu cầu mới. Câu hỏi tốt sẽ thêm yêu cầu vào đây.</span>
            </li>
          )}
          {done &&
            missed.map((k) => (
              <li key={k} className="chip chip--crisis text-sm font-semibold">
                <span aria-hidden>⚠</span> {LATE_CHIP[k]}
              </li>
            ))}
        </ul>
      </section>
      <DocFrame label="📋 JD cũ" data-old-jd>
        <div className="space-y-2 text-sm leading-snug">
          <p className="font-semibold">
            {ROLE.title}, {undash(ROLE.level)}
          </p>
          <div>
            <h3 className="text-sm font-bold">Must-have</h3>
            <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
              {OLD_JD.must.map((m) => (
                <li key={m} className={cn(heard("jdChange") && m.includes("Incoterms") && "line-through")}>
                  {m}
                </li>
              ))}
              {heard("jdChange") && (
                <li>
                  <mark className="claim font-semibold">Excel: Pivot Table, VLOOKUP (mới)</mark>
                </li>
              )}
              {heard("start") && (
                <li>
                  <mark className="claim font-semibold">Nhận việc trong 30 ngày (mới)</mark>
                </li>
              )}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold">Nice-to-have</h3>
            <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
              {OLD_JD.nice.map((m) => (
                <li key={m}>{m}</li>
              ))}
              {heard("jdChange") && (
                <li>
                  <mark className="claim font-semibold">Hiểu Incoterms (chuyển xuống)</mark>
                </li>
              )}
            </ul>
          </div>
          <HypoBadge />
        </div>
      </DocFrame>
    </div>
  )

  const primary =
    shown >= PARTS.length ? (
      !review && <NextButton label={nextLabel("intake")} onClick={next} />
    ) : (
      <NextButton
        label="Xem kết quả"
        onClick={openResult}
        disabled={typing || remaining > 0}
        reason={typing ? "Chị Chi Lan đang trả lời" : `Còn ${remaining} câu`}
        data-part-next
      />
    )

  const hint =
    shown >= PARTS.length
      ? "Đọc nhận xét về buổi [intake](intake)."
      : done
        ? "Bấm Xem kết quả."
        : asked.length
          ? "Hỏi tiếp."
          : "Chọn 3 câu hỏi [Hiring Manager](hiringManager) về [JD](jd)."

  return (
    <StepShell stage="intake" primary={primary} hint={hint} parts={PARTS} part={shown} aside={aside}>
      {shown < PARTS.length && (
        <div className="space-y-3">
          <div
            className="min-h-44 space-y-2.5 rounded-[12px] border-[1.5px] border-soft-line bg-cream/60 p-3"
            role="log"
            aria-live="polite"
            aria-label="Trò chuyện với Hiring Manager"
            data-chat
          >
            {me && <DialogueLine key={me.id} me text={INTAKE_QUESTIONS.find((q) => `q-${q.id}` === me.id)?.short ?? me.text} />}
            {hmLines.map((m) => (
              <motion.div key={m.id} initial={reducedMotion() ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}>
                <span className="sr-only">{hm.name}:</span>
                <DialogueLine person={{ ...hm, name: "" }} text={undash(m.text)} />
              </motion.div>
            ))}
            {typing && (
              <div className="flex items-start justify-between gap-2">
                <TypingIndicator person={hm} />
                {!review && (
                  <button type="button" onClick={() => (skip.current = true)} className="btn-ghost h-8 shrink-0 px-2.5 text-sm" data-skip>
                    Bỏ qua chờ
                  </button>
                )}
              </div>
            )}
            {landing && !typing && (
              <div className="flex flex-wrap items-center gap-1.5 pl-[3.6rem]" data-new-req>
                {(PROFILE_CHIPS[landing] ?? []).map((c) => (
                  <motion.span
                    key={c}
                    layoutId={`req-${c}`}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                    className="chip chip--req text-sm font-semibold shadow-[2px_2px_0_var(--ink)]"
                  >
                    <span aria-hidden>📌</span> {chipText(c)}
                  </motion.span>
                ))}
              </div>
            )}
          </div>

          {!done && (
            <div
              className="grid grid-cols-2 gap-2 sm:grid-cols-3"
              role="group"
              aria-label="Câu hỏi để gửi chị Chi Lan"
              data-next-action={!done && !typing && !review ? "" : undefined}
            >
              {INTAKE_QUESTIONS.map((q) => {
                const isAsked = asked.includes(q.id)
                const locked = done || (!isAsked && asked.length >= INTAKE_PICK)
                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={isAsked || locked || typing}
                    onClick={() => ask(q.id)}
                    title={q.ask}
                    className={cn(
                      "flex min-h-12 items-center gap-2 rounded-[10px] border-2 px-2.5 py-2 text-left text-[15px] font-semibold leading-snug transition-colors duration-150",
                      isAsked
                        ? "border-ink bg-card"
                        : locked
                          ? "border-dashed border-soft-line bg-cream"
                          : "border-ink bg-card shadow-[2px_2px_0_var(--ink)] enabled:hover:bg-accent-50 enabled:active:translate-x-0.5 enabled:active:translate-y-0.5 enabled:active:shadow-none disabled:cursor-wait",
                    )}
                    data-question={q.id}
                  >
                    <span aria-hidden className="text-xl leading-none">
                      {isAsked ? `✓ ${q.icon}` : locked ? "🔒" : q.icon}
                    </span>
                    {/* an asked card keeps only ✓ and its icon; the question is in your bubble and under Nguyên văn */}
                    <span className={cn("min-w-0", isAsked && "sr-only")}>
                      {q.short}
                      {isAsked && " (đã hỏi)"}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {(!done || hasOlder) && (
              <Details label="Nguyên văn">
                {!done && (
                  <ul className="space-y-1" aria-label="Câu hỏi đầy đủ">
                    {INTAKE_QUESTIONS.map((q) => (
                      <li key={q.id}>
                        <span aria-hidden>{q.icon} </span>
                        <b>{q.short}</b> {q.ask}
                      </li>
                    ))}
                  </ul>
                )}
                {hasOlder && (
                  <>
                    <h4 className="pt-1 text-sm font-bold">Cả cuộc trò chuyện</h4>
                    {history}
                  </>
                )}
              </Details>
            )}
          </div>
        </div>
      )}

      {shown >= PARTS.length && saved && (
        <>
          <FeedbackPanel
            headline="Buổi intake"
            criteria={[
              {
                label: "Hạn nhận việc",
                met: knows("start"),
                note: "Yêu cầu ẩn: nhận việc trong 30 ngày.",
              },
              {
                label: "Kiểm tra JD",
                met: knows("jdChange"),
                note: "JD đổi: Excel thành must-have.",
              },
              {
                label: "Hỏi band lương",
                met: knows("band"),
                note: "Thiếu band, offer phải chờ duyệt.",
              },
              {
                label: "Tránh hỏi chung",
                met: !knows("vague") && !knows("where"),
              },
            ]}
            facts={["strictHM"]}
          >
            <p>Hỏi sai ở intake thì các bước sau phải làm lại.</p>
            {missed.map((k) => (
              <p key={k}>
                <b>⚠ Biết muộn:</b> {INTAKE_LATE[k]}
              </p>
            ))}
            <ul className="space-y-1.5">
              {INTAKE_QUESTIONS.map((q) => (
                <li key={q.id} className="flex items-start gap-2 leading-snug">
                  <QualityIcon q={q.quality} className="mt-0.5 size-4" />
                  <span>
                    <b>
                      {QUALITY_WORD[q.quality]}
                      {asked.includes(q.id) && ", bạn đã hỏi"}:
                    </b>{" "}
                    {q.ask} {q.why}
                  </span>
                </li>
              ))}
            </ul>
            <h4 className="pt-1 text-sm font-bold">Cả cuộc trò chuyện</h4>
            {history}
          </FeedbackPanel>
        </>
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
