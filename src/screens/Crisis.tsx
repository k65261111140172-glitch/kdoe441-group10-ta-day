import { BellRing } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { OptionCard, PersonAvatar, SectionTitle } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { PEOPLE } from "@/content/company"
import { CANCEL_ACTIONS, CANCEL_CONTEXT, CANCEL_MESSAGE, CANCEL_PICK, HM_PUSH, HM_REPLIES, RUSH_STOP } from "@/content/crisis"
import { useGame } from "@/game/store"
import { playNotify } from "@/lib/sound"

const enter = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2, ease: "easeOut" as const } }

export function Crisis() {
  const { session, cvs, outcome, update, next, setClockExtra, review } = useGame()
  const saved = session?.crisis
  const [showNote, setShowNote] = useState(!!saved)
  const [actions, setActions] = useState<string[]>(saved?.actions ?? [])
  const [part1Done, setPart1Done] = useState(!!saved)
  const [showHm, setShowHm] = useState(!!saved)
  const [reply, setReply] = useState(saved?.hmReply ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  const cand = PEOPLE.cancel
  const hm = PEOPLE.hm
  const buzz = cvs.find((c) => c.archetype === "buzzword")

  useEffect(() => {
    if (saved) return
    const t = setTimeout(() => {
      setShowNote(true)
      playNotify()
    }, 600)
    return () => clearTimeout(t)
  }, [saved])

  useEffect(() => {
    setClockExtra(part1Done ? 20 : 0)
  }, [part1Done, setClockExtra])

  const toggle = (id: string) => {
    if (part1Done || review) return
    setActions((a) => (a.includes(id) ? a.filter((x) => x !== id) : a.length < CANCEL_PICK ? [...a, id] : a))
  }

  const confirm1 = () => {
    setPart1Done(true)
    setTimeout(() => {
      setShowHm(true)
      playNotify()
    }, 500)
  }

  const submit = () => {
    update({ crisis: { actions, hmReply: reply } })
    setSubmitted(true)
    scrollToFeedback()
  }

  const chosenReply = HM_REPLIES.find((r) => r.id === reply)

  const primary = submitted ? (
    <NextButton label="Sang bước Offer" onClick={next} />
  ) : showHm ? (
    <Button disabled={!reply} onClick={submit}>
      Gửi trả lời cho Hiring Manager
    </Button>
  ) : showNote ? (
    <Button disabled={actions.length !== CANCEL_PICK} onClick={confirm1}>
      Xử lý lịch hủy
    </Button>
  ) : undefined

  const aside = (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-2 text-base font-semibold">Lịch chiều nay</h2>
      <ul className="divide-y text-sm">
        <li className="py-2">
          <span className="num font-medium">14:00</span> Phone screen <span className="text-muted-foreground">· đã xong</span>
        </li>
        <li className="py-2">
          <div>
            <span className="num font-medium">16:00</span> Phỏng vấn vòng 2 · {cand.name}
          </div>
          <div className="text-muted-foreground">Phòng họp 3B · 2 người phỏng vấn</div>
          {showNote && <div className="mt-1 text-accent-700">Ứng viên vừa báo hủy</div>}
        </li>
        <li className="py-2">
          <span className="num font-medium">17:00</span> Gửi offer
        </li>
      </ul>
      <p className="mt-2 border-t pt-2 text-sm text-muted-foreground">
        Pipeline hôm nay: <span className="num text-foreground">{outcome?.kpi.pipeline ?? 0}</span> ứng viên
      </p>
    </section>
  )

  return (
    <StepShell stage="crisis" aside={aside} primary={primary}>
      {!showNote && <p className="text-muted-foreground">Đang xem lịch chiều nay…</p>}

      {showNote && (
        <motion.div {...enter} className="mb-6 rounded-lg border border-accent-200 bg-card p-4" role="alert">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-accent-700">
            <BellRing className="size-4" aria-hidden /> Tin nhắn mới · 15:45
          </div>
          <div className="flex gap-3">
            <PersonAvatar seed={cand.seed} bg={cand.bg} name={cand.name} size={40} />
            <div>
              <div className="font-semibold">{cand.name}</div>
              <p>{CANCEL_MESSAGE}</p>
              <p className="mt-1 text-sm text-muted-foreground">{CANCEL_CONTEXT}</p>
            </div>
          </div>
        </motion.div>
      )}

      {showNote && (
        <section className="mb-6">
          <SectionTitle
            aside={
              <span className="num text-sm text-muted-foreground">
                Chọn {CANCEL_PICK} · {actions.length}/{CANCEL_PICK}
              </span>
            }
          >
            Sự cố 1: bạn làm gì ngay bây giờ?
          </SectionTitle>
          <div className="grid gap-2">
            {CANCEL_ACTIONS.map((a) => (
              <OptionCard
                key={a.id}
                multi
                selected={actions.includes(a.id)}
                disabled={part1Done || (!actions.includes(a.id) && actions.length >= CANCEL_PICK)}
                onToggle={() => toggle(a.id)}
                result={part1Done && actions.includes(a.id) ? a.quality : undefined}
                why={a.why}
              >
                {a.label}
              </OptionCard>
            ))}
          </div>
        </section>
      )}

      {showHm && (
        <motion.section {...enter}>
          <SectionTitle aside={<span className="num text-sm text-accent-700">16:05</span>}>Sự cố 2: Hiring Manager hối thúc</SectionTitle>
          <div className="mb-4 flex items-end gap-2 rounded-lg bg-subtle p-3">
            <PersonAvatar seed={hm.seed} bg={hm.bg} name={hm.name} size={32} />
            <div className="space-y-1.5">
              {HM_PUSH.map((m) => (
                <div key={m} className="max-w-xl rounded-lg border bg-card px-3 py-2">
                  {m}
                </div>
              ))}
            </div>
          </div>
          <h3 className="mb-2 text-base font-semibold">Bạn trả lời chị Chi Lan thế nào?</h3>
          <div className="grid gap-2" role="radiogroup">
            {HM_REPLIES.map((r) => (
              <OptionCard
                key={r.id}
                selected={reply === r.id}
                disabled={submitted}
                onToggle={() => setReply(r.id)}
                result={submitted && reply === r.id ? r.quality : undefined}
                why={r.why}
              >
                {r.label}
              </OptionCard>
            ))}
          </div>
        </motion.section>
      )}

      {submitted && (
        <FeedbackPanel
          headline="Kết quả xử lý sự cố"
          output={
            <div className="space-y-2">
              <p>
                Bạn giữ lịch với ứng viên bằng <span className="num">{actions.length}</span> hành động và trả lời Hiring Manager theo hướng “
                {chosenReply?.label.split(":")[0]}”.
              </p>
              {reply === "rush" && buzz && (
                <p className="rounded-md border border-accent-200 bg-accent-50 p-3 text-sm text-accent-700">{RUSH_STOP(buzz.name)}</p>
              )}
            </div>
          }
          criteria={[
            { label: "Giữ liên lạc thân thiện với ứng viên", met: actions.includes("call") },
            { label: "Báo sớm cho Hiring Manager và người phỏng vấn", met: actions.includes("notify") },
            { label: "Không trách móc hay loại vội ứng viên", met: !actions.some((a) => ["scold", "remove", "wait"].includes(a)) },
            {
              label: "Trả lời Hiring Manager bằng số liệu và giải pháp",
              met: reply === "data",
              note: reply === "clarify" ? "Hỏi lại ưu tiên là tốt; thêm số liệu sẽ thuyết phục hơn." : undefined,
            },
            { label: "Không bỏ qua tiêu chí chỉ để tuyển nhanh", met: reply !== "rush" },
          ]}
          facts={["candidateSilent", "leadTime"]}
        />
      )}
    </StepShell>
  )
}
