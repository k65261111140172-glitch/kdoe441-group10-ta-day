import { Check, CircleCheck, Circle, Loader2, MailCheck, MailX, Send } from "lucide-react"
import type { ReactNode } from "react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar } from "@/components/bits"
import { TypingIndicator } from "@/components/Chat"
import { FeedbackPanel, NextButton, StepShell, Task, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { BAND, PEOPLE, ROLE } from "@/content/company"
import { CANDIDATE_ASK, COMPETING_OFFER, DATA_OPTIONS, LEVER_PICK, LEVER_SENTENCE, LEVERS, PROBATION_OPTIONS, REJECTION_TEMPLATES } from "@/content/offer"
import { offerCandidates, offerScore } from "@/game/engine"
import { useGame } from "@/game/store"
import { playSent, playSfx, startTyping } from "@/lib/sound"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { scaled, wait } from "@/lib/timing"
import { cn } from "@/lib/utils"

type SendState = "idle" | "sending" | "sent"
const enter = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.2, ease: "easeOut" as const },
}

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
    await wait(scaled(500))
    setCandTyping(true)
    const stop = startTyping()
    await wait(scaled(1800))
    stop()
    setCandTyping(false)
    playSfx("received")
    setReplied(true)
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
    scrollToFeedback()
  }

  /** Self-ticking checklist, one line per composer block. */
  const checks = [
    { label: "Lời chào", done: true, missing: "" },
    {
      label: "Vị trí và lương",
      done: levers.length > 0,
      missing: "chọn ít nhất 1 điều kiện ngoài lương ở mục 2",
    },
    {
      label: "Ngày bắt đầu",
      done: probation > 0,
      missing: "chọn thời gian thử việc ở mục 3",
    },
    { label: "Hạn phản hồi", done: true, missing: "" },
    { label: "Người liên hệ", done: true, missing: "" },
  ]
  const offerReady = checks.every((c) => c.done)
  const offerMissing = checks.filter((c) => !c.done).map((c) => c.missing)
  const rejMissing = [!rejection && "chọn nội dung thư", !data && "chọn cách xử lý dữ liệu"].filter(Boolean) as string[]
  const tpl = REJECTION_TEMPLATES.find((t) => t.id === rejection)

  const primary = submitted ? (
    <NextButton label="Sang bước Tổng kết" onClick={next} />
  ) : tab === "offer" && replied ? (
    <NextButton label="Soạn thư từ chối" onClick={() => setTab("reject")} data-to-reject />
  ) : undefined

  const deadline = (t: string) => <span className="num rounded-sm border border-accent-200 bg-accent-50 px-1.5 py-px font-semibold text-accent-800">{t}</span>
  const task = submitted ? (
    <Task n="2/2" done>
      Đã gửi cả hai thư. Xem kết quả rồi sang Tổng kết.
    </Task>
  ) : tab === "offer" ? (
    replied ? (
      <Task n="1/2" done>
        Offer đã gửi. Bấm "Soạn thư từ chối".
      </Task>
    ) : (
      <Task n="Thư 1/2">
        Gửi offer cho {cand.name} trước {deadline("17:30")}
      </Task>
    )
  ) : (
    <Task n="Thư 2/2">
      Gửi thư từ chối cho {rej.name} trước {deadline("18:00")}
    </Task>
  )

  return (
    <StepShell stage="offer" task={task} primary={primary} wide>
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
        <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* What you need to know, then the checklist and the send button (sticky on laptops) */}
          <div className="h-fit min-w-0 space-y-3 lg:sticky lg:top-[calc(var(--topbar,56px)+12px)]">
            <section className="rounded-lg border bg-card" aria-labelledby="info-h">
              <h2 id="info-h" className="border-b px-4 py-2.5 text-base">
                Thông tin cần dùng
              </h2>
              <div className="flex items-center gap-2.5 px-4 pt-3">
                <PersonAvatar seed={`${cand.name} - Candidate`} bg="amber" name={cand.name} size={32} />
                <div className="min-w-0">
                  <div className="font-semibold leading-tight">{cand.name}</div>
                  <div className="text-[13px]">Ứng viên {ROLE.title}</div>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-4 py-3">
                <Fact label={`Band (${PEOPLE.cb.name}, C&B)`}>
                  {BAND.min}–{BAND.max} triệu
                </Fact>
                <Fact label="Ứng viên mong muốn">{CANDIDATE_ASK} triệu</Fact>
                <Fact label="Offer bên khác" tone="amber">
                  {COMPETING_OFFER} triệu
                </Fact>
                <div>
                  <dt className="text-[13px] font-medium">Có thể bắt đầu</dt>
                  <dd className="text-[15px] font-semibold leading-snug">{cand.availability}</dd>
                </div>
              </dl>
              <p className="border-t px-4 py-2.5 text-sm leading-snug">
                <span className="font-semibold">Điều ứng viên quan tâm:</span> học nghiệp vụ bài bản và lộ trình phát triển rõ ràng.
              </p>
              {!knewBand && (
                <p className="mx-4 mb-3 rounded-md border border-accent-200 bg-accent-50 px-2.5 py-1.5 text-sm text-accent-800">Bạn chưa hỏi band lúc intake nên giờ mới biết.</p>
              )}
              <p className="border-t px-4 py-2 text-[13px]">
                Thư của ứng viên lúc <span className="num font-semibold">16:52</span>. Lương gross mỗi tháng.
              </p>
            </section>
            <div className="rounded-lg border bg-card px-4 py-3">
              <h2 className="mb-1.5 text-base">Kiểm tra trước khi gửi</h2>
              <ul className="mb-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm" aria-label="Kiểm tra nội dung">
                {checks.map((c) => (
                  <li key={c.label} className={cn("flex items-center gap-1", c.done && "font-medium text-brand-800")}>
                    {c.done ? <CircleCheck className="size-4" aria-hidden /> : <Circle className="size-4" aria-hidden />}
                    <span>
                      {c.label}
                      <span className="sr-only">{c.done ? ", xong" : ", chưa xong"}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <SendButton
                state={offerState}
                disabled={!offerReady || !!review}
                onClick={sendOffer}
                label="Gửi email"
                reason={offerMissing.length ? `Còn thiếu: ${offerMissing.join("; ")}` : undefined}
              />
            </div>
          </div>

          {/* Composer */}
          <section className="flex min-w-0 flex-col rounded-lg border bg-card" aria-labelledby="composer-h">
            <div className="border-b px-4 py-2.5">
              <h2 id="composer-h" className="text-base">
                Soạn thư mời nhận việc
              </h2>
              <p className="truncate text-[13px]">
                Đến: {cand.name}. Tiêu đề: Thư mời nhận việc {ROLE.title}
              </p>
            </div>
            <ol className="flex-1 divide-y">
              <ComposerBlock inline n={1} title="Lời chào" done>
                <p className="text-sm">Chào {cand.name},</p>
              </ComposerBlock>

              <ComposerBlock n={2} title="Vị trí và lương" done={levers.length > 0} next={!offerLocked && levers.length === 0}>
                <p className="text-sm leading-relaxed">
                  Lumora Việt Nam trân trọng mời bạn nhận vị trí {ROLE.title}, mức lương <Block>{finalSalary.toFixed(1)} triệu gross mỗi tháng</Block>.{" "}
                  {levers.map((id) => (
                    <Block key={id}>{LEVER_SENTENCE[id]} </Block>
                  ))}
                </p>
                <div className="mt-2.5">
                  <div className="mb-1 flex items-baseline justify-between">
                    <h3 id="salary-h" className="text-sm font-semibold">
                      Lương gross
                    </h3>
                    <span className="key-num">{finalSalary.toFixed(1)} triệu</span>
                  </div>
                  <div className="num flex items-center gap-3 text-[13px]">
                    <span>{BAND.min}</span>
                    <Slider
                      className="flex-1"
                      value={[salary]}
                      min={BAND.min}
                      max={BAND.max}
                      step={BAND.step}
                      disabled={offerLocked || overBand}
                      onValueChange={([v]) => setSalary(v)}
                      aria-label="Mức lương đề xuất"
                    />
                    <span>{BAND.max} triệu</span>
                  </div>
                  <label className="mt-1.5 flex cursor-pointer items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={overBand}
                      disabled={offerLocked}
                      onChange={(e) => setOverBand(e.target.checked)}
                      className="mt-0.5 size-4 accent-primary"
                      data-overband
                    />
                    Vượt band, trả đúng {CANDIDATE_ASK} triệu (phải xin duyệt)
                  </label>
                </div>
                <div className="mt-3">
                  <h3 id="levers-h" className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
                    Điều kiện ngoài lương
                    <span className="num text-brand-800">
                      Đã chọn {levers.length}/{LEVER_PICK}
                    </span>
                  </h3>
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
                </div>
              </ComposerBlock>

              <ComposerBlock n={3} title="Ngày bắt đầu" done={probation > 0} next={!offerLocked && levers.length > 0 && !probation}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p className="text-sm leading-relaxed">Nhận việc trong 30 ngày. Thử việc: {probation ? <Block>{probation} ngày</Block> : <Empty>chọn</Empty>}.</p>
                  <div className="flex min-w-[240px] flex-1 gap-2" role="radiogroup" aria-label="Thời gian thử việc">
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
                </div>
              </ComposerBlock>

              <ComposerBlock inline n={4} title="Hạn phản hồi" done>
                <p className="text-sm">Bạn phản hồi giúp trong 3 ngày làm việc nhé.</p>
              </ComposerBlock>
              <ComposerBlock inline n={5} title="Người liên hệ" done>
                <p className="text-sm">Có câu hỏi gì, bạn trả lời thẳng thư này cho bộ phận Tuyển dụng.</p>
              </ComposerBlock>
            </ol>
          </section>

          {candTyping && (
            <div className="lg:col-span-2">
              <TypingIndicator
                person={{
                  name: cand.name,
                  seed: `${cand.name} - Candidate`,
                  bg: "amber",
                }}
              />
            </div>
          )}
          {replied && (
            <motion.div {...enter} className="flex gap-3 rounded-lg border bg-card p-4 lg:col-span-2" role="status">
              {result.accepted ? <MailCheck className="size-5 shrink-0 text-success" aria-hidden /> : <MailX className="size-5 shrink-0 text-destructive" aria-hidden />}
              <div className="text-sm">
                <div className="font-semibold">
                  {cand.name}, <span className="num">17:40</span>: {result.accepted ? "nhận offer" : "từ chối offer"}
                </div>
                {result.accepted
                  ? "“Em cảm ơn chị. Em xin nhận offer và sẽ bắt đầu trong vòng 30 ngày ạ.”"
                  : "“Em cảm ơn chị. Em quyết định nhận offer bên kia vì phù hợp hơn với mong muốn của em ạ.”"}
                {overBand && (
                  <div className="mt-1 rounded-md border border-accent-200 bg-accent-50 px-2 py-1 text-accent-800">Vượt band nên phải chờ văn phòng khu vực duyệt thêm 3 ngày.</div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <section aria-labelledby="tpl-h">
              <h2 id="tpl-h" className="mb-1.5 text-base">
                1. Nội dung thư
              </h2>
              <div
                className="grid gap-2 rounded-md border border-transparent p-1"
                role="radiogroup"
                aria-labelledby="tpl-h"
                data-next-action={!rejection && !submitted && !review ? "" : undefined}
              >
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
            </section>
            <section aria-labelledby="data-h">
              <h2 id="data-h" className="mb-1.5 text-base">
                2. Dữ liệu của ứng viên không trúng tuyển
              </h2>
              <div
                className="grid gap-2 rounded-md border border-transparent p-1"
                role="radiogroup"
                aria-labelledby="data-h"
                data-next-action={!!rejection && !data && !submitted && !review ? "" : undefined}
              >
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
              <SendButton
                state={rejState}
                disabled={!rejection || !data || !!review}
                onClick={sendRejection}
                label={rejection === "ghost" ? "Lưu quyết định" : "Gửi thư"}
                reason={rejMissing.length ? `Còn thiếu: ${rejMissing.join(", ")}` : undefined}
              />
            </div>
          </section>
        </div>
      )}

      {submitted && (
        <FeedbackPanel
          headline={result.accepted ? "Offer được nhận, headcount thêm 1" : "Offer bị từ chối, chuyện thường gặp"}
          output={
            <p>
              Offer {finalSalary.toFixed(1)} triệu
              {overBand ? " (vượt band)" : " (trong band)"}, thử việc {probation} ngày. {result.accepted ? "Ứng viên nhận offer." : "Ứng viên từ chối."}
            </p>
          }
          criteria={[
            { label: "Giữ offer trong band", met: !overBand },
            {
              label: "Thuyết phục bằng điều ứng viên quan tâm",
              met: levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length >= 1,
              note: "Ứng viên muốn học nghiệp vụ và có lộ trình.",
            },
            {
              label: "Không gây áp lực quyết định vội",
              met: !levers.includes("pressure"),
            },
            {
              label: "Thử việc đúng luật",
              met: probation <= 60,
              note: probation > 60 ? "Tối đa 60 ngày với công việc cần trình độ cao đẳng trở lên." : undefined,
            },
            {
              label: "Từ chối tôn trọng, không ghosting",
              met: rejection === "respectful",
            },
            {
              label: "Xử lý dữ liệu ứng viên đúng luật",
              met: data === "consent" || data === "delete",
            },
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

function SendButton({ state, disabled, onClick, label, reason }: { state: SendState; disabled: boolean; onClick: () => void; label: string; reason?: string }) {
  const why = disabled && state === "idle" && reason
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {why && (
        <span id={`why-${label}`} className="text-sm font-medium" data-reason-hint>
          {reason}
        </span>
      )}
      <Button
        onClick={onClick}
        disabled={disabled || state !== "idle"}
        className="min-w-28 gap-1.5"
        aria-live="polite"
        aria-describedby={why ? `why-${label}` : undefined}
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

/** One key fact in "Thông tin cần dùng": small label, big number. Amber only for the competing offer (pressure). */
function Fact({ label, children, tone }: { label: string; children: ReactNode; tone?: "amber" }) {
  return (
    <div>
      <dt className="text-[13px] font-medium">{label}</dt>
      <dd className={cn("key-num", tone === "amber" && "text-accent-800")}>{children}</dd>
    </div>
  )
}

/** A numbered composer block: teal check when done, teal border when it is the next thing to fill. */
function ComposerBlock({ n, title, done, next, inline, children }: { n: number; title: string; done?: boolean; next?: boolean; inline?: boolean; children: ReactNode }) {
  return (
    <li className={cn("px-4", inline ? "flex flex-wrap items-baseline gap-x-3 py-2" : "py-3", next && "border-l-[3px] border-l-primary bg-brand-50")} data-block={n}>
      <h3 className={cn("flex shrink-0 items-center gap-2 text-sm font-semibold", !inline && "mb-1", inline && "self-center")}>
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
