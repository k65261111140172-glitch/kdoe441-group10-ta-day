import { Check, CircleCheck, Circle, Loader2, MailCheck, MailX, Send } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { BAND, PEOPLE, ROLE } from "@/content/company"
import { CANDIDATE_ASK, CANDIDATE_EMAIL, COMPETING_OFFER, DATA_OPTIONS, LEVER_PICK, LEVER_SENTENCE, LEVERS, PROBATION_OPTIONS, REJECTION_TEMPLATES } from "@/content/offer"
import { offerCandidates, offerScore } from "@/game/engine"
import { useGame } from "@/game/store"
import { playSent } from "@/lib/sound"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { scaled, wait } from "@/lib/timing"
import { cn } from "@/lib/utils"

type SendState = "idle" | "sending" | "sent"
const enter = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2, ease: "easeOut" as const } }

export function Offer() {
  const { session, cvs, update, next, setClockExtra, review } = useGame()
  const saved = session?.offer
  const { offer: cand, reject: rej, backup } = offerCandidates(cvs, session!)
  const knewBand = session?.intake?.asked.includes("band")
  type Draft = { salary: number; overBand: boolean; levers: string[]; probation: number; sent: boolean; rejection: string; data: string }
  const [draft] = useState(() => (saved ? undefined : loadDraft<Draft>(session?.id, "offer")))
  const [salary, setSalary] = useState(saved?.salary && !saved.overBand ? saved.salary : draft?.salary ?? 13)
  const [overBand, setOverBand] = useState(saved?.overBand ?? draft?.overBand ?? false)
  const [levers, setLevers] = useState<string[]>(saved?.levers ?? draft?.levers ?? [])
  const [probation, setProbation] = useState(saved?.probation ?? draft?.probation ?? 0)
  const [offerState, setOfferState] = useState<SendState>(saved || draft?.sent ? "sent" : "idle")
  const [replied, setReplied] = useState(!!saved || !!draft?.sent)
  const [tab, setTab] = useState<"offer" | "reject">(saved ? "reject" : "offer")
  const [rejection, setRejection] = useState(saved?.rejection ?? draft?.rejection ?? "")
  const [data, setData] = useState(saved?.data ?? draft?.data ?? "")
  const [rejState, setRejState] = useState<SendState>(saved ? "sent" : "idle")
  const submitted = !!saved || rejState === "sent"
  useDraft(session?.id, "offer", { salary, overBand, levers, probation, sent: replied, rejection, data }, !submitted && !review)

  useEffect(() => {
    setClockExtra(offerState === "sent" ? 25 : 0)
  }, [offerState, setClockExtra])

  const result = offerScore(salary, levers, overBand)
  const finalSalary = overBand ? CANDIDATE_ASK : salary
  const offerLocked = offerState !== "idle" || !!review

  const toggleLever = (id: string) => {
    if (offerLocked) return
    setLevers((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < LEVER_PICK ? [...l, id] : l))
  }

  const sendOffer = async () => {
    setOfferState("sending")
    await wait(scaled(1100))
    setOfferState("sent")
    playSent()
    await wait(scaled(1600))
    setReplied(true)
  }

  const sendRejection = async () => {
    setRejState("sending")
    await wait(scaled(900))
    playSent()
    update({ offer: { salary: finalSalary, overBand, levers, probation, rejection, data } })
    clearDraft(session?.id, "offer")
    setRejState("sent")
    scrollToFeedback()
  }

  const checks = [
    { label: "Mức lương", done: true },
    { label: "Điều kiện ngoài lương", done: levers.length > 0 },
    { label: "Thời gian thử việc", done: probation > 0 },
    { label: "Ngày nhận việc trong 30 ngày", done: true },
  ]
  const offerReady = checks.every((c) => c.done)
  const tpl = REJECTION_TEMPLATES.find((t) => t.id === rejection)

  const primary = submitted ? (
    <NextButton label="Sang bước Tổng kết" onClick={next} />
  ) : tab === "offer" ? (
    replied ? (
      <Button onClick={() => setTab("reject")} data-to-reject>
        Soạn thư từ chối
      </Button>
    ) : (
      <span className="text-sm">Gửi offer để tiếp tục</span>
    )
  ) : (
    <span className="text-sm">Gửi thư từ chối để hoàn tất</span>
  )

  return (
    <StepShell stage="offer" primary={primary} wide>
      {backup && (
        <p className="mb-3 rounded-md border border-accent-200 bg-accent-50 p-2.5 text-sm text-accent-800" role="note">
          Ứng viên lúc 14:00 không đi tiếp, anh Quân đưa {cand.name} vào thay. Lead time thêm 2 ngày.
        </p>
      )}

      <div role="tablist" aria-label="Thư cần gửi" className="mb-3 inline-flex rounded-md border bg-card p-0.5 text-sm">
        {(
          [
            ["offer", `1. Offer cho ${cand.name}`],
            ["reject", `2. Thư từ chối ${rej.name}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            disabled={id === "reject" && !replied}
            onClick={() => setTab(id)}
            className={cn("rounded-[5px] px-3 py-1.5 font-medium", tab === id ? "bg-primary text-primary-foreground" : "hover:bg-hover")}
            data-tab={id}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "offer" ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Controls */}
          <div className="space-y-3">
            <section className="rounded-lg border bg-card px-4 py-3" aria-label="Thư của ứng viên">
              <div className="mb-1.5 flex items-center gap-2.5">
                <PersonAvatar seed={`${cand.name} - Candidate`} bg="amber" name={cand.name} size={28} />
                <span className="font-semibold">{cand.name}</span>
                <span className="num ml-auto text-sm">16:52</span>
              </div>
              <p className="text-sm leading-snug">{CANDIDATE_EMAIL(cand.name).slice(1).join(" ")}</p>
              <p className="mt-2 border-t pt-2 text-sm">
                <span className="font-semibold">{PEOPLE.cb.name}, C&B:</span> band{" "}
                <span className="num font-semibold">
                  {BAND.min}–{BAND.max} triệu
                </span>{" "}
                gross.{!knewBand && " Bạn chưa hỏi band lúc intake nên giờ mới biết."}
              </p>
            </section>

            <section aria-labelledby="salary-h">
              <div className="mb-1.5 flex items-baseline justify-between">
                <h2 id="salary-h" className="text-sm font-semibold">
                  Lương gross mỗi tháng
                </h2>
                <span className="num text-lg font-semibold">{finalSalary.toFixed(1)} triệu</span>
              </div>
              <Slider value={[salary]} min={BAND.min} max={BAND.max} step={BAND.step} disabled={offerLocked || overBand} onValueChange={([v]) => setSalary(v)} aria-label="Mức lương đề xuất" />
              <div className="num mt-1 flex justify-between text-[13px]">
                <span>{BAND.min} triệu</span>
                <span>
                  Offer khác {COMPETING_OFFER}, mong muốn {CANDIDATE_ASK}
                </span>
                <span>{BAND.max} triệu</span>
              </div>
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm">
                <input type="checkbox" checked={overBand} disabled={offerLocked} onChange={(e) => setOverBand(e.target.checked)} className="mt-0.5 size-4 accent-primary" data-overband />
                Vượt band, trả đúng {CANDIDATE_ASK} triệu (phải xin duyệt)
              </label>
            </section>

            <section aria-labelledby="levers-h">
              <h2 id="levers-h" className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
                Điều kiện ngoài lương
                <span className="num font-normal">
                  Tối đa {LEVER_PICK}, đã chọn {levers.length}
                </span>
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {LEVERS.map((l) => (
                  <OptionCard
                    key={l.id}
                    multi
                    selected={levers.includes(l.id)}
                    disabled={offerLocked || (!levers.includes(l.id) && levers.length >= LEVER_PICK)}
                    onToggle={() => toggleLever(l.id)}
                    result={offerState === "sent" && levers.includes(l.id) ? l.quality : undefined}
                    why={l.why}
                    className="py-2"
                  >
                    <span className="text-sm">{l.label}</span>
                  </OptionCard>
                ))}
              </div>
            </section>

            <section aria-labelledby="prob-h">
              <h2 id="prob-h" className="mb-1.5 text-sm font-semibold">
                Thời gian thử việc
              </h2>
              <div className="flex gap-2" role="radiogroup" aria-labelledby="prob-h">
                {PROBATION_OPTIONS.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    role="radio"
                    aria-checked={probation === p.days}
                    disabled={offerLocked}
                    onClick={() => setProbation(p.days)}
                    className={cn(
                      "num h-9 flex-1 rounded-md border bg-card text-sm font-medium transition-colors enabled:hover:bg-hover disabled:cursor-not-allowed",
                      probation === p.days && "border-primary bg-selected enabled:hover:bg-selected",
                      offerState === "sent" && probation === p.days && !p.legal && "border-danger-600 bg-danger-50 text-danger-700",
                    )}
                    data-probation={p.days}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Email preview */}
          <section className="flex flex-col rounded-lg border bg-card" aria-label="Thư mời nhận việc">
            <dl className="space-y-0.5 border-b px-4 py-2.5 text-sm">
              <div>
                <dt className="inline font-semibold">Đến: </dt>
                <dd className="inline">{cand.name}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Tiêu đề: </dt>
                <dd className="inline">Thư mời nhận việc {ROLE.title}, Lumora Việt Nam</dd>
              </div>
            </dl>
            <div className="flex-1 space-y-2 px-4 py-3 text-sm leading-relaxed">
              <p>Chào {cand.name},</p>
              <p>
                Lumora Việt Nam trân trọng mời bạn nhận vị trí {ROLE.title}, mức lương <Block>{finalSalary.toFixed(1)} triệu gross mỗi tháng</Block>, nhận việc trong vòng 30 ngày.
              </p>
              {levers.length > 0 && (
                <p>
                  {levers.map((id) => (
                    <Block key={id}>{LEVER_SENTENCE[id]} </Block>
                  ))}
                </p>
              )}
              <p>Thời gian thử việc: {probation ? <Block>{probation} ngày</Block> : <Empty>chọn thời gian</Empty>}.</p>
              <p>Mong sớm nhận phản hồi của bạn.</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[13px]" aria-label="Kiểm tra nội dung">
                {checks.map((c) => (
                  <li key={c.label} className="flex items-center gap-1">
                    {c.done ? <CircleCheck className="size-4 text-success" aria-hidden /> : <Circle className="size-4" aria-hidden />}
                    <span>
                      {c.label}
                      <span className="sr-only">{c.done ? ", xong" : ", chưa xong"}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <SendButton state={offerState} disabled={!offerReady || !!review} onClick={sendOffer} label="Gửi offer" />
            </div>
          </section>

          {replied && (
            <motion.div {...enter} className="flex gap-3 rounded-lg border bg-card p-4 lg:col-span-2" role="status">
              {result.accepted ? <MailCheck className="size-5 shrink-0 text-success" aria-hidden /> : <MailX className="size-5 shrink-0 text-destructive" aria-hidden />}
              <div className="text-sm">
                <div className="font-semibold">
                  {cand.name}, 17:40: {result.accepted ? "nhận offer" : "từ chối offer"}
                </div>
                {result.accepted ? "“Em cảm ơn chị. Em xin nhận offer và sẽ bắt đầu trong vòng 30 ngày ạ.”" : "“Em cảm ơn chị. Em quyết định nhận offer bên kia vì phù hợp hơn với mong muốn của em ạ.”"}
                {overBand && <div className="mt-1 text-accent-800">Vượt band nên phải chờ văn phòng khu vực duyệt thêm 3 ngày.</div>}
              </div>
            </motion.div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <section aria-labelledby="tpl-h">
              <h2 id="tpl-h" className="mb-1.5 text-sm font-semibold">
                Nội dung thư
              </h2>
              <div className="grid gap-2" role="radiogroup" aria-labelledby="tpl-h">
                {REJECTION_TEMPLATES.map((t) => (
                  <OptionCard key={t.id} selected={rejection === t.id} disabled={submitted || !!review} onToggle={() => setRejection(t.id)} result={submitted && rejection === t.id ? t.quality : undefined} why={t.why} className="py-2">
                    <span className="text-sm">{t.label}</span>
                  </OptionCard>
                ))}
              </div>
            </section>
            <section aria-labelledby="data-h">
              <h2 id="data-h" className="mb-1.5 text-sm font-semibold">
                Dữ liệu của ứng viên không trúng tuyển
              </h2>
              <div className="grid gap-2" role="radiogroup" aria-labelledby="data-h">
                {DATA_OPTIONS.map((d) => (
                  <OptionCard key={d.id} selected={data === d.id} disabled={submitted || !!review} onToggle={() => setData(d.id)} result={submitted && data === d.id ? d.quality : undefined} why={d.why} className="py-2">
                    <span className="text-sm">{d.label}</span>
                  </OptionCard>
                ))}
              </div>
            </section>
          </div>
          <section className="flex flex-col rounded-lg border bg-card" aria-label="Xem trước thư từ chối">
            <dl className="space-y-0.5 border-b px-4 py-2.5 text-sm">
              <div>
                <dt className="inline font-semibold">Đến: </dt>
                <dd className="inline">{rej.name}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Tiêu đề: </dt>
                <dd className="inline">Kết quả ứng tuyển {ROLE.title}</dd>
              </div>
            </dl>
            <div className="flex-1 px-4 py-3 text-sm leading-relaxed">{tpl ? <p>{tpl.body}</p> : <Empty>Chọn nội dung thư ở bên trái.</Empty>}</div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <HypoBadge>Lương, band và offer khác là giả định</HypoBadge>
              <SendButton state={rejState} disabled={!rejection || !data || !!review} onClick={sendRejection} label={rejection === "ghost" ? "Lưu quyết định" : "Gửi thư"} />
            </div>
          </section>
        </div>
      )}

      {submitted && (
        <FeedbackPanel
          headline={result.accepted ? "Offer được nhận, headcount thêm 1" : "Offer bị từ chối, chuyện thường gặp"}
          output={
            <p>
              Offer {finalSalary.toFixed(1)} triệu{overBand ? " (vượt band)" : " (trong band)"}, thử việc {probation} ngày. {result.accepted ? "Ứng viên nhận offer." : "Ứng viên từ chối."}
            </p>
          }
          criteria={[
            { label: "Giữ offer trong band", met: !overBand },
            { label: "Thuyết phục bằng điều ứng viên quan tâm", met: levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length >= 1, note: "Ứng viên muốn học nghiệp vụ và có lộ trình." },
            { label: "Không gây áp lực quyết định vội", met: !levers.includes("pressure") },
            { label: "Thử việc đúng luật", met: probation <= 60, note: probation > 60 ? "Tối đa 60 ngày với công việc cần trình độ cao đẳng trở lên." : undefined },
            { label: "Từ chối tôn trọng, không ghosting", met: rejection === "respectful" },
            { label: "Xử lý dữ liệu ứng viên đúng luật", met: data === "consent" || data === "delete" },
          ]}
          facts={["offersDeclined", "probationMax", "dataDelete"]}
        />
      )}
    </StepShell>
  )
}

function Block({ children }: { children: React.ReactNode }) {
  return <mark className="rounded-[3px] bg-brand-50 px-0.5 font-medium text-brand-800">{children}</mark>
}

function Empty({ children }: { children: React.ReactNode }) {
  return <span className="rounded-[3px] border border-dashed border-gray-450 px-1 italic">{children}</span>
}

function SendButton({ state, disabled, onClick, label }: { state: SendState; disabled: boolean; onClick: () => void; label: string }) {
  return (
    <Button onClick={onClick} disabled={disabled || state !== "idle"} className="min-w-28 gap-1.5" aria-live="polite" data-send>
      {state === "idle" && (
        <>
          <Send className="size-4" aria-hidden /> {label}
        </>
      )}
      {state === "sending" && (
        <>
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Đang gửi…
        </>
      )}
      {state === "sent" && (
        <>
          <Check className="size-4" aria-hidden /> Đã gửi
        </>
      )}
    </Button>
  )
}
