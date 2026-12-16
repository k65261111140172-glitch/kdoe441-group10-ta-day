import { nextLabel } from "@/content/steps"
import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { DocFrame, HypoBadge, QualityIcon, Situation } from "@/components/bits"
import { DialogueLine, TypingIndicator, typeOut } from "@/components/Chat"
import { Tr, systemToast } from "@/components/SystemToast"
import { Details, FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { OLD_JD, OLD_JD_VI, PEOPLE, ROLE } from "@/content/company"
import { INTAKE_LATE, INTAKE_OPENING, INTAKE_PICK, INTAKE_QUESTIONS, INTAKE_TEXT } from "@/content/intake"
import { clockLabel, useGame } from "@/game/store"
import { tr, useT } from "@/i18n"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { reducedMotion } from "@/lib/settings"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

type Msg = { from: "hm" | "me"; text: string; id: string; at: string }

/** In-game time of a message: 09:00 for the opening, then 10 minutes per question. */
const at = (q: number, m = 0) => clockLabel("intake", q * 10 + m)

/** Display only: "12–15" reads "12 đến 15" / "12 to 15" (no dash characters in the UI). */
const undash = (s: string) => s.replace(/\s*[–—]\s*/g, tr().intake.rangeWord)

/** A requirement chip on the "Hồ sơ vị trí" card (src/i18n/ui/intake.ts `chips`, by question id). */
type Chip = { label: string; full?: string }
/** Chips added to the profile card by each question that uncovers something, in the language on screen. */
const chipsOf = (id: string): Chip[] => tr().intake.chips[id] ?? []
/** Chip body: the short label, plus the full wording for screen readers when it differs. */
const chipText = (c: Chip) =>
  c.full ? (
    <span title={c.full}>
      <span aria-hidden>{c.label}</span>
      <span className="sr-only">{c.full}</span>
    </span>
  ) : (
    c.label
  )
/** Text of a chat message in the language on screen, found again from its id (messages keep the text they were typed with). */
const msgText = (m: Msg): string => {
  if (m.id === "close") return INTAKE_TEXT.closing
  const o = /^o(\d+)$/.exec(m.id)
  if (o) return INTAKE_OPENING[Number(o[1])] ?? m.text
  const q = /^q-(.+)$/.exec(m.id)
  if (q) return INTAKE_QUESTIONS.find((x) => x.id === q[1])?.ask ?? m.text
  const r = /^r-(.+)-(\d+)$/.exec(m.id)
  if (r) return INTAKE_QUESTIONS.find((x) => x.id === r[1])?.reply[Number(r[2])] ?? m.text
  return m.text
}
/** the profile card sits beside the focus block from this width (StepShell's lg aside) */
const WIDE = "(min-width: 1024px)"

export function Intake() {
  const T = useT().intake
  const PARTS = T.parts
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
      for (const [i, line] of INTAKE_OPENING.entries()) {
        if (!alive) return
        await say(line, `o${i}`, at(0), () => alive)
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
    if (chipsOf(id).length) {
      const wide = window.matchMedia?.(WIDE).matches ?? true
      // wide: the chip pops under the reply, then flies into the card beside it; phone (card below): a toast names it
      if (!wide) systemToast("done", <Tr get={(t) => (t.intake.chips[id] ?? []).map((c) => c.full ?? c.label).join(", ")} />, { label: <Tr get={(t) => t.intake.toastLabel} /> })
      else if (!reducedMotion()) {
        setLanding(id)
        landTimer.current = setTimeout(() => setLanding(null), 1100)
      }
    }
    if (nextAsked.length === INTAKE_PICK) {
      await say(INTAKE_TEXT.closing, "close", at(INTAKE_PICK))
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
  const cardChips = answered.flatMap((id) => (id === flying ? [] : chipsOf(id).map((c, i) => ({ ...c, k: `${id}-${i}` }))))

  // the stage shows the latest turn only: my last question (short label) and the last line after it
  const lastMe = msgs.map((m) => m.from).lastIndexOf("me")
  const me = lastMe >= 0 ? msgs[lastMe] : undefined
  const hmLines = msgs.slice(lastMe + 1).slice(-1)
  const hasOlder = msgs.length > hmLines.length + (me ? 1 : 0)

  const history = (
    <ol className="max-h-80 space-y-2 overflow-y-auto rounded-[10px] border-[1.5px] border-soft-line bg-card p-2.5" aria-label={T.historyLabel}>
      {msgs.map((m) => (
        <li key={m.id} className={cn("flex gap-2 leading-snug", m.from === "me" && "justify-end")}>
          <span className={cn("max-w-[85%] rounded-[10px] px-2.5 py-1", m.from === "me" ? "bg-accent-100" : "border-[1.5px] border-soft-line bg-card")}>
            <b className="font-display">{m.from === "me" ? T.you : hm.name}: </b>
            {undash(msgText(m))} <span className="num text-[12px] font-semibold">{m.at}</span>
          </span>
        </li>
      ))}
    </ol>
  )

  const aside = (
    <div className="space-y-4 lg:sticky lg:top-[calc(var(--topbar)+1rem)]">
      <section className="rounded-[12px] border-2 border-ink bg-card p-3" aria-labelledby="profile-h" data-profile>
        <h2 id="profile-h" className="flex items-center gap-1.5 text-base">
          <span aria-hidden>🧩</span> {T.profileTitle}
        </h2>
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-live="polite" aria-label={T.profileListLabel}>
          {cardChips.map((c) => (
            <motion.li
              key={c.k}
              layoutId={`req-${c.k}`}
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
              <span className="sr-only">{T.profileEmpty}</span>
            </li>
          )}
          {done &&
            missed.map((k) => (
              <li key={k} className="chip chip--crisis text-sm font-semibold">
                <span aria-hidden>⚠</span> {T.lateChip[k]}
              </li>
            ))}
        </ul>
      </section>
      <DocFrame label={T.oldJd} data-old-jd>
        <div className="space-y-2 text-sm leading-snug">
          <p className="font-semibold">
            {ROLE.title}, {undash(ROLE.level)}
          </p>
          <div>
            <h3 className="text-sm font-bold">Must-have</h3>
            <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
              {OLD_JD.must.map((m, i) => (
                <li key={m} className={cn(heard("jdChange") && OLD_JD_VI.must[i].includes("Incoterms") && "line-through")}>
                  {m}
                </li>
              ))}
              {heard("jdChange") && (
                <li>
                  <mark className="claim font-semibold">{T.newExcel}</mark>
                </li>
              )}
              {heard("start") && (
                <li>
                  <mark className="claim font-semibold">{T.newStart}</mark>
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
                  <mark className="claim font-semibold">{T.movedIncoterms}</mark>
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
        label={T.seeResult}
        onClick={openResult}
        disabled={typing || remaining > 0}
        reason={typing ? T.hmTyping : T.left(remaining)}
        data-part-next
      />
    )

  const hint =
    shown >= PARTS.length
      ? T.hintFeedback
      : done
        ? T.hintDone
        : asked.length
          ? T.hintMore
          : T.hintStart

  return (
    <StepShell stage="intake" primary={primary} hint={hint} parts={PARTS} part={shown} aside={aside}>
      {shown < PARTS.length && (
        <div className="space-y-3">
          <div
            className="min-h-44 space-y-2.5 rounded-[12px] border-[1.5px] border-soft-line bg-cream/60 p-3"
            role="log"
            aria-live="polite"
            aria-label={T.chatLabel}
            data-chat
          >
            {me && <DialogueLine key={me.id} me text={msgText(me)} />}
            {hmLines.map((m) => (
              <motion.div key={m.id} initial={reducedMotion() ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}>
                <span className="sr-only">{hm.name}:</span>
                <DialogueLine person={{ ...hm, name: "" }} text={undash(msgText(m))} />
              </motion.div>
            ))}
            {typing && (
              <div className="flex items-start justify-between gap-2">
                <TypingIndicator person={hm} />
                {!review && (
                  <button type="button" onClick={() => (skip.current = true)} className="btn-ghost h-8 shrink-0 px-2.5 text-sm" data-skip>
                    {T.skipWait}
                  </button>
                )}
              </div>
            )}
            {landing && !typing && (
              <div className="flex flex-wrap items-center gap-1.5 pl-[3.6rem]" data-new-req>
                {chipsOf(landing).map((c, i) => (
                  <motion.span
                    key={`${landing}-${i}`}
                    layoutId={`req-${landing}-${i}`}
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
            <div data-decision="intake">
            <Situation>{T.situation}</Situation>
            <div
              className="grid gap-2 sm:grid-cols-2"
              role="group"
              aria-label={T.questionsLabel}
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
                    className={cn(
                      "flex min-h-12 items-center gap-2 rounded-[10px] border-2 px-2.5 py-2 text-left text-[14px] font-semibold leading-snug transition-colors duration-150",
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
                    <span className={cn("min-w-0", isAsked && "sr-only")} data-opt>
                      {q.ask}
                      {isAsked && T.askedMark}
                    </span>
                  </button>
                )
              })}
            </div>
            </div>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {hasOlder && (
              <Details label={T.transcript}>
                {hasOlder && (
                  <>
                    <h4 className="pt-1 text-sm font-bold">{T.wholeChat}</h4>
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
            headline={T.feedback.headline}
            criteria={[
              {
                label: T.feedback.startLabel,
                met: knows("start"),
                note: T.feedback.startNote,
              },
              {
                label: T.feedback.jdLabel,
                met: knows("jdChange"),
                note: T.feedback.jdNote,
              },
              {
                label: T.feedback.bandLabel,
                met: knows("band"),
                note: T.feedback.bandNote,
              },
              {
                label: T.feedback.vagueLabel,
                met: !knows("vague") && !knows("where"),
              },
            ]}
            facts={["strictHM"]}
          >
            <p>{T.feedback.lesson}</p>
            {missed.map((k) => (
              <p key={k}>
                <b>{T.feedback.late}</b> {INTAKE_LATE[k]}
              </p>
            ))}
            <ul className="space-y-1.5">
              {INTAKE_QUESTIONS.map((q) => (
                <li key={q.id} className="flex items-start gap-2 leading-snug">
                  <QualityIcon q={q.quality} className="mt-0.5 size-4" />
                  <span>
                    <b>
                      {T.quality[q.quality]}
                      {asked.includes(q.id) && T.feedback.youAsked}:
                    </b>{" "}
                    {q.ask} {q.why}
                  </span>
                </li>
              ))}
            </ul>
            <h4 className="pt-1 text-sm font-bold">{T.wholeChat}</h4>
            {history}
          </FeedbackPanel>
        </>
      )}
    </StepShell>
  )
}

function replay(asked: string[], complete = true): Msg[] {
  const out: Msg[] = INTAKE_OPENING.map((line, i) => ({
    from: "hm",
    text: line,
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
      text: INTAKE_TEXT.closing,
      id: "close",
      at: at(INTAKE_PICK),
    })
  return out
}
