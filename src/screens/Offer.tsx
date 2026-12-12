import { nextLabel } from "@/content/steps"
import { AlertTriangle, Check, CircleCheck, Loader2, Send } from "lucide-react"
import type { ReactNode } from "react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar } from "@/components/bits"
import { TypingIndicator } from "@/components/Chat"
import { FeedbackPanel, NextButton, StepShell, Task } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { BAND, ROLE } from "@/content/company"
import { CANDIDATE_ASK, COMPETING_OFFER, DATA_OPTIONS, LEVER_PICK, LEVER_SENTENCE, LEVERS, PROBATION_OPTIONS, REJECTION_TEMPLATES } from "@/content/offer"
import { offerCandidates, offerScore } from "@/game/engine"
import { useGame } from "@/game/store"
import { playSent, playSfx, startTyping } from "@/lib/sound"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { scaled, wait } from "@/lib/timing"
import { cn } from "@/lib/utils"

type SendState = "idle" | "sending" | "sent"

export function Offer() {
  const { session, cvs, update, next, setClockExtra, review } = useGame()
  const saved = session?.offer
  const { offer: cand, reject: rej, backup } = offerCandidates(cvs, session!)
  const knewBand = session?.intake?.asked.includes("band")
  type Draft = {
    salary: number
    overBand: boolean
    levers: string[]
    probation: number
    sent: boolean
    rejection: string
    data: string
  }
  const [draft] = useState(() => (saved ? undefined : loadDraft<Draft>(session?.id, "offer")))
  const [salary, setSalary] = useState(saved?.salary && !saved.overBand ? saved.salary : (draft?.salary ?? 13))
  const [overBand, setOverBand] = useState(saved?.overBand ?? draft?.overBand ?? false)
  const [levers, setLevers] = useState<string[]>(saved?.levers ?? draft?.levers ?? [])
  const [probation, setProbation] = useState(saved?.probation ?? draft?.probation ?? 0)
  const [offerState, setOfferState] = useState<SendState>(saved || draft?.sent ? "sent" : "idle")
  const [replied, setReplied] = useState(!!saved || !!draft?.sent)
  const [candTyping, setCandTyping] = useState(false)
  const [tab, setTab] = useState<"offer" | "reject">(saved ? "reject" : "offer")
  const [rejection, setRejection] = useState(saved?.rejection ?? draft?.rejection ?? "")
  const [data, setData] = useState(saved?.data ?? draft?.data ?? "")
  const [rejState, setRejState] = useState<SendState>(saved ? "sent" : "idle")
  const submitted = !!saved || rejState === "sent"
  useDraft(session?.id, "offer", { salary, overBand, levers, probation, sent: replied, rejection, data }, !submitted && !review)

  useEffect(() => {
    setClockExtra(offerState === "sent" ? 25 : 0)
  }, [offerState, setClockExtra])

  const result_ = offerScore(salary, levers, overBand)
  const finalSalary = overBand ? CANDIDATE_ASK : salary
  const offerLocked = offerState !== "idle" || !!review

  const toggleLever = (id: string) => {
    if (offerLocked) return
    setLevers((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < LEVER_PICK ? [...l, id] : l))
  }

  /** the reply replaces the task card at the top: bring it into view */
  const showResult = () => setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 60)

  const sendOffer = async () => {
    setOfferState("sending")
    await wait(scaled(1100))
    setOfferState("sent")
    playSent()
    await wait(scaled(500))
    setCandTyping(true)
    const stop = startTyping()
    await wait(scaled(1800))
    stop()
    setCandTyping(false)
    playSfx("received")
    setReplied(true)
    showResult()
  }

  const sendRejection = async () => {
    setRejState("sending")
    await wait(scaled(900))
    playSent()
    update({
      offer: {
        salary: finalSalary,
        overBand,
        levers,
        probation,
        rejection,
        data,
      },
    })
    clearDraft(session?.id, "offer")
    setRejState("sent")
    showResult()
  }

  const offerMissing = [levers.length === 0 && "chọn ít nhất 1 điều kiện ngoài lương ở mục 2", !probation && "chọn thời gian thử việc ở mục 3"].filter(Boolean) as string[]
  const offerReady = offerMissing.length === 0
  const rejMissing = [!rejection && "chọn nội dung thư", !data && "chọn cách xử lý dữ liệu"].filter(Boolean) as string[]
  const tpl = REJECTION_TEMPLATES.find((t) => t.id === rejection)

  const goodData = data === "consent" || data === "delete"
  const candPerson = { name: cand.name, seed: `${cand.name} - Candidate`, bg: "amber" as const }
  const rejPerson = { name: rej.name, seed: `${rej.name} - Candidate`, bg: "amber" as const }

  const primary = submitted ? (
    <NextButton label={nextLabel("offer")} onClick={next} />
  ) : tab === "offer" && replied ? (
    <NextButton label="Soạn thư từ chối" onClick={() => setTab("reject")} data-to-reject />
  ) : undefined

  const deadline = (t: string) => <span className="num rounded-sm border border-accent-200 bg-accent-50 px-1.5 py-px font-semibold text-accent-800">{t}</span>
  const task =
    tab === "offer" ? (
      <Task n="Bước 1/2">
        Gửi offer cho {cand.name} trước {deadline("17:30")}
      </Task>
    ) : (
      <Task n="Bước 2/2">
        Gửi thư từ chối cho {rej.name} trước {deadline("18:00")}
      </Task>
    )

  // after sending: the reply replaces the task card (teal = good outcome, amber = declined / needs review)
  const result =
    tab === "offer" ? (
      candTyping ? (
        <div className="rounded-md border bg-card px-3 py-2.5">
          <TypingIndicator person={candPerson} />
        </div>
      ) : replied ? (
        <ReplyCard
          person={candPerson}
          time="17:40"
          good={result_.accepted && !overBand}
          quote={
            result_.accepted
              ? "Em cảm ơn chị. Em xin nhận offer và sẽ bắt đầu trong vòng 30 ngày ạ."
              : "Em cảm ơn chị. Em quyết định nhận offer bên kia vì phù hợp hơn với mong muốn của em ạ."
          }
          consequence={
            !result_.accepted
              ? "Ứng viên từ chối, phải tuyển lại thêm khoảng 7 ngày."
              : overBand
                ? "Ứng viên nhận, nhưng vượt band nên phải chờ duyệt thêm 3 ngày."
                : "Ứng viên nhận offer trong band, headcount thêm 1."
          }
        />
      ) : undefined
    ) : submitted ? (
      <ReplyCard
        person={rejPerson}
        time={rejection === "ghost" ? "3 ngày sau" : "17:55"}
        good={rejection === "respectful" && goodData}
        quote={
          rejection === "ghost"
            ? "Chị ơi, em vẫn chưa nhận được kết quả phỏng vấn ạ?"
            : rejection === "respectful"
              ? "Em cảm ơn chị đã báo kết quả rõ ràng và góp ý cho em ạ."
              : "Dạ, em cảm ơn ạ."
        }
        consequence={
          data === "keep" || data === "share"
            ? "Giữ hoặc chia sẻ hồ sơ khi chưa được đồng ý là vi phạm quy định dữ liệu cá nhân."
            : rejection === "ghost"
              ? "Ứng viên không nhận được kết quả, dễ để lại ấn tượng xấu về công ty."
              : rejection === "generic"
                ? "Thư mẫu chung, ứng viên không biết mình cần cải thiện gì."
                : "Ứng viên vẫn có ấn tượng tốt về công ty."
        }
      />
    ) : undefined

  return (
    <StepShell stage="offer" task={task} result={result} primary={primary} wide>
      {backup && (
        <p className="mb-3 rounded-md border border-accent-200 bg-accent-50 p-2.5 text-sm text-accent-800" role="note">
          Ứng viên lúc 14:00 không đi tiếp, anh Quân đưa {cand.name} vào thay. Lead time thêm 2 ngày.
        </p>
      )}

      {/* the two letters as numbered sub-steps */}
      <div role="tablist" aria-label="Thư cần gửi" className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {(
          [
            ["offer", 1, `Offer cho ${cand.name}`, replied],
            ["reject", 2, `Thư từ chối ${rej.name}`, submitted],
          ] as const
        ).map(([id, n, label, done], i) => (
          <div key={id} className="flex items-center gap-2">
            {i > 0 && <span className="hidden h-px w-6 bg-gray-450 sm:block" aria-hidden />}
            <button
              role="tab"
              type="button"
              aria-selected={tab === id}
              disabled={id === "reject" && !replied}
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                tab === id ? "border-primary bg-brand-50 text-brand-800" : "bg-card enabled:hover:bg-hover",
              )}
              data-tab={id}
            >
              <span
                className={cn(
                  "num flex size-5 items-center justify-center rounded-full text-[12px]",
                  done ? "bg-brand-100 text-brand-800" : tab === id ? "bg-primary text-primary-foreground" : "border border-gray-900",
                )}
                aria-hidden
              >
                {done ? <Check className="size-3" /> : n}
              </span>
              {label}
              {done && <span className="sr-only">(đã gửi)</span>}
            </button>
          </div>
        ))}
      </div>

      {tab === "offer" ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="min-w-0 rounded-lg border bg-card" aria-labelledby="offer-h">
            <h2 id="offer-h" className="border-b px-4 py-2.5 text-base">
              Soạn offer
            </h2>
            <ol className="divide-y">
              <ComposerBlock n={1} title="Lương gross mỗi tháng" done>
                <SalaryStrip salary={salary} overBand={overBand} locked={offerLocked} onChange={setSalary} />
                <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={overBand}
                    disabled={offerLocked}
                    onChange={(e) => setOverBand(e.target.checked)}
                    className="mt-0.5 size-4 accent-primary"
                    data-overband
                  />
                  Vượt band, trả đúng {vn(CANDIDATE_ASK)} triệu (phải xin duyệt)
                </label>
                {!knewBand && <p className="mt-2 rounded-md border border-accent-200 bg-accent-50 px-2.5 py-1.5 text-sm text-accent-800">Bạn chưa hỏi band lúc intake nên giờ mới biết.</p>}
              </ComposerBlock>

              <ComposerBlock n={2} title={`Điều kiện ngoài lương (chọn ${LEVER_PICK})`} done={levers.length > 0} next={!offerLocked && levers.length === 0}>
                <p className="mb-2 text-sm">
                  <span className="font-semibold">Ứng viên quan tâm:</span> học nghiệp vụ bài bản và lộ trình phát triển rõ ràng.
                </p>
                <div className="grid gap-2">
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
              </ComposerBlock>

              <ComposerBlock n={3} title="Thời gian thử việc" done={probation > 0} next={!offerLocked && levers.length > 0 && !probation}>
                <p className="mb-2 text-sm">Ứng viên có thể bắt đầu: {cand.availability.toLowerCase()}.</p>
                <div className="flex gap-2" role="radiogroup" aria-label="Thời gian thử việc">
                  {PROBATION_OPTIONS.map((p) => (
                    <button
                      key={p.days}
                      type="button"
                      role="radio"
                      aria-checked={probation === p.days}
                      disabled={offerLocked}
                      onClick={() => setProbation(p.days)}
                      className={cn(
                        "num h-10 flex-1 rounded-md border bg-card text-sm font-medium transition-colors enabled:hover:bg-hover disabled:cursor-not-allowed",
                        probation === p.days && "border-primary bg-selected enabled:hover:bg-selected",
                        offerState === "sent" && probation === p.days && !p.legal && "border-danger-600 bg-danger-50 text-danger-700",
                      )}
                      data-probation={p.days}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </ComposerBlock>
            </ol>
          </section>

          {/* live preview of the email; the send button sits at its bottom-right */}
          <section className="flex min-w-0 flex-col rounded-lg border bg-card" aria-labelledby="preview-h">
            <div className="border-b px-4 py-2.5">
              <h2 id="preview-h" className="text-base">
                Xem trước email
              </h2>
              <div className="mt-1.5 flex items-center gap-2 text-sm">
                <PersonAvatar seed={candPerson.seed} bg="amber" name={cand.name} size={24} />
                <span>
                  <span className="font-semibold">Đến:</span> {cand.name}
                </span>
              </div>
              <p className="mt-0.5 text-sm">
                <span className="font-semibold">Tiêu đề:</span> Thư mời nhận việc {ROLE.title}
              </p>
            </div>
            <div className="space-y-2.5 px-4 py-3 text-sm leading-relaxed" aria-live="polite">
              <p>Chào {cand.name},</p>
              <p>
                Lumora Việt Nam trân trọng mời bạn nhận vị trí {ROLE.title}, mức lương <Block>{vn(finalSalary)} triệu gross mỗi tháng</Block>.
              </p>
              <p>{levers.length ? levers.map((id) => <Block key={id}>{LEVER_SENTENCE[id]} </Block>) : <Empty>điều kiện ngoài lương (mục 2)</Empty>}</p>
              <p>Bạn nhận việc trong 30 ngày, thời gian thử việc {probation ? <Block>{probation} ngày</Block> : <Empty>chọn ở mục 3</Empty>}.</p>
              <p>Bạn phản hồi giúp trong 3 ngày làm việc nhé. Có câu hỏi gì, bạn trả lời thẳng thư này cho bộ phận Tuyển dụng.</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <HypoBadge>Lương, band và offer khác là giả định</HypoBadge>
              <SendButton state={offerState} disabled={!offerReady || !!review} onClick={sendOffer} label="Gửi offer" reason={offerMissing.length ? `Còn thiếu: ${offerMissing.join("; ")}` : undefined} />
            </div>
          </section>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="min-w-0 rounded-lg border bg-card" aria-labelledby="rej-h">
            <h2 id="rej-h" className="border-b px-4 py-2.5 text-base">
              Soạn thư từ chối
            </h2>
            <ol className="divide-y">
              <ComposerBlock n={1} title="Nội dung thư" done={!!rejection} next={!rejection && !submitted && !review}>
                <div className="grid gap-2" role="radiogroup" aria-label="Nội dung thư">
                  {REJECTION_TEMPLATES.map((t) => (
                    <OptionCard
                      key={t.id}
                      selected={rejection === t.id}
                      disabled={submitted || !!review}
                      onToggle={() => setRejection(t.id)}
                      result={submitted && rejection === t.id ? t.quality : undefined}
                      why={t.why}
                      className="py-2"
                    >
                      <span className="text-sm">{t.label}</span>
                    </OptionCard>
                  ))}
                </div>
              </ComposerBlock>
              <ComposerBlock n={2} title="Dữ liệu của ứng viên không trúng tuyển" done={!!data} next={!!rejection && !data && !submitted && !review}>
                <div className="grid gap-2" role="radiogroup" aria-label="Dữ liệu của ứng viên không trúng tuyển">
                  {DATA_OPTIONS.map((d) => (
                    <OptionCard
                      key={d.id}
                      selected={data === d.id}
                      disabled={submitted || !!review}
                      onToggle={() => setData(d.id)}
                      result={submitted && data === d.id ? d.quality : undefined}
                      why={d.why}
                      className="py-2"
                    >
                      <span className="text-sm">{d.label}</span>
                    </OptionCard>
                  ))}
                </div>
              </ComposerBlock>
            </ol>
          </section>
          <section className="flex min-w-0 flex-col rounded-lg border bg-card" aria-labelledby="rej-preview-h">
            <div className="border-b px-4 py-2.5">
              <h2 id="rej-preview-h" className="text-base">
                Xem trước email
              </h2>
              <div className="mt-1.5 flex items-center gap-2 text-sm">
                <PersonAvatar seed={rejPerson.seed} bg="amber" name={rej.name} size={24} />
                <span>
                  <span className="font-semibold">Đến:</span> {rej.name}
                </span>
              </div>
              <p className="mt-0.5 text-sm">
                <span className="font-semibold">Tiêu đề:</span> Kết quả ứng tuyển {ROLE.title}
              </p>
            </div>
            <div className="px-4 py-3 text-sm leading-relaxed" aria-live="polite">
              {tpl ? rejection === "ghost" ? <p>Không có thư nào được gửi.</p> : <p>{tpl.body}</p> : <Empty>chọn nội dung thư (mục 1)</Empty>}
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-end gap-3 border-t px-4 py-3">
              <SendButton
                state={rejState}
                disabled={!rejection || !data || !!review}
                onClick={sendRejection}
                label={rejection === "ghost" ? "Lưu quyết định" : "Gửi thư từ chối"}
                reason={rejMissing.length ? `Còn thiếu: ${rejMissing.join(", ")}` : undefined}
              />
            </div>
          </section>
        </div>
      )}

      {submitted && tab === "reject" && (
        <FeedbackPanel
          headline={result_.accepted ? "Offer được nhận, headcount thêm 1" : "Offer bị từ chối, chuyện thường gặp"}
          output={
            <p>
              Offer {vn(finalSalary)} triệu
              {overBand ? " (vượt band)" : " (trong band)"}, thử việc {probation} ngày. {result_.accepted ? "Ứng viên nhận offer." : "Ứng viên từ chối."}
            </p>
          }
          criteria={[
            { label: "Giữ offer trong band", met: !overBand },
            {
              label: "Thuyết phục bằng điều ứng viên quan tâm",
              met: levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length >= 1,
              note: "Ứng viên muốn học nghiệp vụ và có lộ trình.",
            },
            { label: "Không gây áp lực quyết định vội", met: !levers.includes("pressure") },
            {
              label: "Thử việc đúng luật",
              met: probation <= 60,
              note: probation > 60 ? "Tối đa 60 ngày với công việc cần trình độ cao đẳng trở lên." : undefined,
            },
            { label: "Từ chối tôn trọng, không ghosting", met: rejection === "respectful" },
            { label: "Xử lý dữ liệu ứng viên đúng luật", met: goodData },
          ]}
          facts={["offersDeclined", "probationMax", "dataDelete"]}
        />
      )}
    </StepShell>
  )
}

/** Vietnamese decimal: 13,5 */
const vn = (v: number) => v.toFixed(1).replace(".", ",")

/** The candidate's reply after sending, shown in place of the task card. */
function ReplyCard({ person, time, quote, consequence, good }: { person: { name: string; seed: string; bg: "amber" }; time: string; quote: string; consequence: string; good: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("rounded-md border border-l-[3px] px-3 py-2.5", good ? "border-brand-200 border-l-primary bg-brand-50" : "border-accent-200 border-l-accent-600 bg-accent-50")}
      role="status"
      data-result={good ? "good" : "bad"}
    >
      <div className="flex gap-3">
        <PersonAvatar seed={person.seed} bg={person.bg} name={person.name} size={36} />
        <div className="min-w-0">
          <div className="text-sm">
            <span className="font-semibold">{person.name}</span> <span className="num">{time}</span>
          </div>
          <blockquote className="text-[15px] leading-snug">“{quote}”</blockquote>
          <p className={cn("mt-1.5 flex items-start gap-1.5 text-sm font-semibold", good ? "text-brand-800" : "text-accent-800")}>
            {good ? <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />}
            {consequence}
          </p>
        </div>
      </div>
    </motion.div>
  )
}

/**
 * Salary decision strip: a number line from 12 to 17 triệu with the band, the
 * competing offer and the candidate's ask. The slider covers the band only.
 */
function SalaryStrip({ salary, overBand, locked, onChange }: { salary: number; overBand: boolean; locked: boolean; onChange: (v: number) => void }) {
  const lo = BAND.min
  const hi = 17
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  const bandW = ((BAND.max - lo) / (hi - lo)) * 100
  const final = overBand ? CANDIDATE_ASK : salary
  return (
    <div data-strip>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm">Bạn đề xuất</span>
        <span className="key-num" data-salary>
          {vn(final)} triệu
        </span>
      </div>
      {/* tick numbers */}
      <div className="num relative mt-2 h-5 text-[13px]" aria-hidden>
        {[
          [BAND.min, "font-medium"],
          [BAND.max, "font-medium"],
          [COMPETING_OFFER, "font-semibold text-accent-800"],
          [CANDIDATE_ASK, "font-semibold"],
        ].map(([v, cls]) => (
          <span key={v} className={cn("absolute top-0 -translate-x-1/2 whitespace-nowrap", cls as string)} style={{ left: pos(v as number) }}>
            {vn(v as number).replace(",0", "")}
          </span>
        ))}
      </div>
      {/* the line: band (slider) + over-band zone with the two markers */}
      <div className="relative flex h-6 items-center">
        <div style={{ width: `${bandW}%` }}>
          <Slider
            value={[salary]}
            min={BAND.min}
            max={BAND.max}
            step={BAND.step}
            disabled={locked || overBand}
            onValueChange={([v]) => onChange(v)}
            aria-label="Mức lương đề xuất trong band"
            className={cn(overBand && "opacity-40")}
          />
        </div>
        <div className="h-0 flex-1 border-t-2 border-dashed border-gray-450" aria-hidden />
        <span className="absolute size-3 -translate-x-1/2 rotate-45 bg-accent-600" style={{ left: pos(COMPETING_OFFER) }} aria-hidden />
        <span
          className={cn("absolute -translate-x-1/2 rounded-full", overBand ? "size-4 border-2 border-primary bg-card" : "size-3 bg-gray-900")}
          style={{ left: pos(CANDIDATE_ASK) }}
          aria-hidden
        />
      </div>
      {/* zone labels */}
      <div className="mt-1 flex text-[13px]" aria-hidden>
        <span className="border-t-2 border-primary pt-0.5 font-medium text-brand-800" style={{ width: `${bandW}%` }}>
          Band (C&B)
        </span>
        <span className="flex-1 border-t-2 border-transparent pl-2 pt-0.5">Vượt band</span>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rotate-45 bg-accent-600" aria-hidden />
          <span>
            Offer bên khác <span className="num font-semibold">{vn(COMPETING_OFFER)}</span>
          </span>
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-gray-900" aria-hidden />
          <span>
            Ứng viên mong muốn <span className="num font-semibold">{vn(CANDIDATE_ASK)}</span>
          </span>
        </li>
      </ul>
    </div>
  )
}

function Block({ children }: { children: React.ReactNode }) {
  return <mark className="rounded-[3px] bg-brand-50 px-0.5 font-medium text-brand-800">{children}</mark>
}

function Empty({ children }: { children: React.ReactNode }) {
  return <span className="rounded-[3px] border border-dashed border-gray-500 px-1 italic">{children}</span>
}

/** Send button at the bottom-right of a preview; after sending it stays in place as a disabled "Đã gửi". */
function SendButton({ state, disabled, onClick, label, reason }: { state: SendState; disabled: boolean; onClick: () => void; label: string; reason?: string }) {
  const why = disabled && state === "idle" && reason
  const id = `why-${label.replace(/\s/g, "")}`
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {why && (
        <span id={id} className="text-sm font-medium" data-reason-hint>
          {reason}
        </span>
      )}
      <Button
        onClick={onClick}
        disabled={disabled || state !== "idle"}
        variant={state === "sent" ? "outline" : "default"}
        className="min-w-28 gap-1.5"
        aria-live="polite"
        aria-describedby={why ? id : undefined}
        data-send
      >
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
    </div>
  )
}

/** A numbered sub-step: teal check when done, teal border when it is the next thing to fill. */
function ComposerBlock({ n, title, done, next, children }: { n: number; title: string; done?: boolean; next?: boolean; children: ReactNode }) {
  return (
    <li className={cn("px-4 py-3", next && "border-l-[3px] border-l-primary bg-brand-50")} data-block={n}>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <span
          className={cn(
            "num flex size-5 shrink-0 items-center justify-center rounded-full text-[12px]",
            done ? "bg-brand-50 text-brand-800 ring-1 ring-brand-200" : next ? "bg-primary text-primary-foreground" : "border border-gray-900",
          )}
          aria-hidden
        >
          {done ? <Check className="size-3" /> : n}
        </span>
        {title}
        {done && <span className="sr-only">(xong)</span>}
      </h3>
      {children}
    </li>
  )
}
