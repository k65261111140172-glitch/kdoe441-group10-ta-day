import { PhoneCall } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar, QualityIcon, SectionTitle } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { BAND, MUST_HAVES } from "@/content/company"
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
import type { MustKey } from "@/content/company"
import type { CV } from "@/game/cvgen"
import { isQualified, phoneCandidate } from "@/game/engine"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

type Line = { from: "me" | "cand"; text: string; id: string; reveal?: boolean }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The candidate's reply; a candidate who misses a must-have gives it away where the question touches it. */
function replyFor(script: PhoneScript, type: PhoneType, miss?: MustKey): { text: string; reveals: boolean } {
  if (miss === "start" && type === "practical") return { text: `Em mong khoảng 20 triệu gross. ${MUST_REVEAL.start}`, reveals: true }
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
    out.push({ from: "me", text: script.questions[t].ask, id: `q-${t}` }, { from: "cand", text: r.text, id: `a-${t}`, reveal: r.reveals })
  }
  if (complete && miss && !revealed) out.push({ from: "cand", text: MUST_REVEAL[miss], id: "reveal", reveal: true })
  return out
}

export function Phone() {
  const { session, cvs, update, next, setClockExtra } = useGame()
  const { cv, fallback } = phoneCandidate(cvs, session!)
  const script = scriptFor(session!.testerCode)
  const order = questionOrder(session!.testerCode)
  const saved = session?.phone
  const failing = !isQualified(cv)
  const miss = failing ? cv.misses[0] : undefined
  const cvHasClaim = cv.experience.some((e) => e.bullets.includes(script.cvBullet))

  const [asked, setAsked] = useState<PhoneType[]>((saved?.asked as PhoneType[]) ?? [])
  const [lines, setLines] = useState<Line[]>(() => buildLines(script, (saved?.asked as PhoneType[]) ?? [], miss, !!saved))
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
  useEffect(() => {
    setClockExtra(asked.length * 5)
  }, [asked.length, setClockExtra])

  const ask = async (t: PhoneType) => {
    if (typing || submitted || asked.includes(t) || asked.length >= PHONE_PICK) return
    const nextAsked = [...asked, t]
    setAsked(nextAsked)
    setLines((l) => [...l, { from: "me", text: script.questions[t].ask, id: `q-${t}` }])
    setTyping(true)
    await wait(550)
    const all = buildLines(script, nextAsked, miss, nextAsked.length === PHONE_PICK)
    setLines(all)
    setTyping(false)
  }

  const decisions = failing ? PHONE_DECISIONS_FAIL : phoneDecisions(script)
  const chosen = decisions.find((d) => d.id === decision)
  const submit = () => {
    update({ phone: { candidateId: cv.id, asked, decision } })
    setSubmitted(true)
    scrollToFeedback()
  }

  const verified = asked.includes("behavioural") || asked.includes("skill")
  const learned = learnedItems(script, asked, cv, miss, verified, cvHasClaim)

  const primary = submitted ? (
    <NextButton label="Sang bước Sự cố" onClick={next} />
  ) : callDone ? (
    <Button disabled={!decision} onClick={submit}>
      Lưu ghi chú phone screen
    </Button>
  ) : (
    <span className="text-sm text-muted-foreground">Hỏi đủ {PHONE_PICK} câu để kết thúc cuộc gọi</span>
  )

  const aside = (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-2 text-base font-semibold">Trích CV · {cv.name}</h2>
      <dl className="space-y-1 text-sm">
        <div>
          <dt className="inline text-muted-foreground">Tiếng Anh: </dt>
          <dd className="inline">{cv.english}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Nhận việc: </dt>
          <dd className="inline">{cv.availability}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Kỹ năng: </dt>
          <dd className="inline">{cv.skills.join(", ")}</dd>
        </div>
      </dl>
      <HypoBadge className="mt-3">Ứng viên và lời thoại là giả định</HypoBadge>
    </section>
  )

  return (
    <StepShell stage="phone" aside={aside} primary={primary} asideFirst={false}>
      {fallback && (
        <p className="mb-4 rounded-md border border-accent-200 bg-accent-50 p-3 text-sm text-accent-700" role="note">
          Bạn chưa shortlist ai, nên anh Quân (TA Lead) lấy một hồ sơ đạt chuẩn từ pipeline để bạn gọi.
        </p>
      )}

      <div className="mb-5 border-l-2 border-primary pl-3">
        <div className="text-sm font-medium text-muted-foreground">Claim cần kiểm chứng trên CV của {cv.name}</div>
        <p className="text-lg font-medium leading-snug">“{cvHasClaim ? script.claim : "Excel: Pivot Table, VLOOKUP"}”</p>
        <p className="text-sm text-muted-foreground">
          {cvHasClaim ? "Claim là câu ứng viên tự viết về mình. Một kỳ thực tập chỉ kéo dài 3–4 tháng." : "CV không ghi rõ kỹ năng này; bạn cần hỏi lại."}
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card shadow-pop">
        <div className="flex items-center gap-3 bg-brand-800 px-4 py-3 text-white">
          <PersonAvatar seed={`${cv.name} - Candidate`} bg="amber" name={cv.name} size={44} />
          <div className="min-w-0">
            <div className="font-semibold">{cv.name}</div>
            <div className="num flex items-center gap-1.5 text-sm text-brand-100">
              <PhoneCall className="size-3.5" aria-hidden /> {submitted || callDone ? "Đã kết thúc" : "Đang gọi"} · {fmt(seconds)}
            </div>
          </div>
          <span className="num ml-auto text-sm text-brand-100">
            Câu {Math.min(asked.length, PHONE_PICK)}/{PHONE_PICK}
          </span>
        </div>
        <div ref={scroller} className="h-[280px] space-y-2 overflow-y-auto bg-subtle px-3 py-4 sm:px-5" aria-live="polite" aria-label="Lời thoại cuộc gọi">
          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.div
                key={l.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className={cn("flex", l.from === "me" && "justify-end")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-lg px-3.5 py-2 leading-snug",
                    l.from === "me" ? "bg-primary text-primary-foreground" : "border bg-card",
                    l.reveal && "border-accent-300 bg-accent-50",
                  )}
                >
                  <span className="mb-0.5 block text-xs opacity-80">{l.from === "me" ? "Bạn" : cv.name}</span>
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
      </div>

      <section className="mt-6" aria-labelledby="phone-q">
        <SectionTitle aside={<span className="num">{callDone || submitted ? "Đã hỏi đủ" : `Câu ${asked.length + 1}/${PHONE_PICK}`}</span>}>
          <span id="phone-q">{callDone || submitted ? "Các câu bạn đã hỏi" : "Chọn câu hỏi tiếp theo"}</span>
        </SectionTitle>
        <div className="grid gap-2">
          {order.map((t) => {
            const type = PHONE_TYPES.find((x) => x.id === t)!
            const isAsked = asked.includes(t)
            const answered = isAsked && !(typing && asked[asked.length - 1] === t)
            const locked = !isAsked && asked.length >= PHONE_PICK
            return (
              <OptionCard
                key={t}
                multi
                selected={isAsked}
                disabled={isAsked || locked || typing || submitted}
                onToggle={() => ask(t)}
                result={answered || callDone || submitted ? type.quality : undefined}
                why={type.why}
              >
                <span className="block text-xs font-medium text-muted-foreground">{type.typeLabel}</span>
                {script.questions[t].ask}
              </OptionCard>
            )
          })}
        </div>
      </section>

      {(callDone || submitted) && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="mt-8"
          aria-labelledby="learned-h"
        >
          <SectionTitle>
            <span id="learned-h">Bạn biết được gì sau cuộc gọi</span>
          </SectionTitle>
          <ul className="mb-6 divide-y rounded-lg border bg-card">
            {learned.map((it) => (
              <li key={it.text} className="flex gap-2.5 px-4 py-2.5">
                <QualityIcon q={it.q} className="mt-0.5" />
                <span>{it.text}</span>
              </li>
            ))}
          </ul>

          <SectionTitle>Bước tiếp theo với ứng viên</SectionTitle>
          <div className="grid gap-2" role="radiogroup" aria-label="Bước tiếp theo">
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
        </motion.section>
      )}

      {submitted && (
        <FeedbackPanel
          headline="Phone screen: kiểm chứng, không phán xét"
          output={
            <div className="space-y-1.5">
              <p>
                {failing
                  ? `Cuộc gọi cho thấy ứng viên chưa đạt must-have “${MUST_HAVES.find((m) => m.key === miss)?.label}”. Lẽ ra điều này có thể phát hiện ngay ở bước lọc CV.`
                  : verified
                    ? `${script.verdictLabel}. Ghi chú của bạn đi kèm hồ sơ khi gửi Hiring Manager.`
                    : "Bạn chưa kiểm chứng claim, nên Hiring Manager sẽ nhận một hồ sơ chưa được kiểm tra."}
              </p>
            </div>
          }
          criteria={[
            { label: "Kiểm chứng claim bằng câu hỏi hành vi hoặc bài toán kỹ năng", met: verified, note: "Hai kiểu câu này cho bạn chi tiết để biết claim có thật không." },
            {
              label: "Dùng cả câu hỏi hành vi và bài toán kỹ năng",
              met: asked.includes("behavioural") && asked.includes("skill"),
              note: "Hai góc nhìn giúp chắc chắn hơn: một lần làm thật và một bài toán mới.",
            },
            { label: "Không hỏi câu dẫn dắt có/không", met: !asked.includes("leading") },
            {
              label: "Không hỏi chuyện riêng tư không liên quan công việc",
              met: !asked.includes("personal"),
              note: "Câu hỏi riêng tư làm ứng viên khó chịu và có thể bị coi là phân biệt đối xử.",
            },
            { label: "Quyết định phù hợp sau cuộc gọi", met: chosen?.quality === "good" },
          ]}
          facts={["connector"]}
        />
      )}
    </StepShell>
  )
}

function learnedItems(script: PhoneScript, asked: PhoneType[], cv: CV, miss: MustKey | undefined, verified: boolean, cvHasClaim: boolean) {
  const items: { q: "good" | "ok" | "bad"; text: string }[] = []
  if (miss) items.push({ q: "bad", text: `Ứng viên chưa đạt must-have: ${MUST_HAVES.find((m) => m.key === miss)?.label}.` })
  if (verified && cvHasClaim) items.push({ q: script.verdict === "true" ? "good" : "ok", text: `${script.verdictLabel}: ${script.learned}` })
  else if (!verified) items.push({ q: "bad", text: "Claim chưa được kiểm chứng: bạn không hỏi câu hành vi hay bài toán kỹ năng nào." })
  if (asked.includes("practical") && miss !== "start")
    items.push({
      q: "ok",
      text: `Lương mong muốn khoảng 16 triệu gross, cao hơn khung ${BAND.min}–${BAND.max} triệu, và đang chờ một nơi khác. Cần chuẩn bị cho bước offer. Có thể đi làm ngay.`,
    })
  if (asked.includes("motivation")) items.push({ q: "ok", text: "Động lực: muốn dùng tiếng Anh hằng ngày và học quy trình bài bản. Tốt, nhưng không nói gì về claim." })
  if (asked.includes("leading")) items.push({ q: "bad", text: "Câu dẫn dắt chỉ nhận về “vâng”, không có thông tin mới." })
  if (asked.includes("personal")) items.push({ q: "bad", text: `${cv.name} khó chịu với câu hỏi riêng tư. Trải nghiệm ứng viên giảm.` })
  return items
}

function fmt(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
}
