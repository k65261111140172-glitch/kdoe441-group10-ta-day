import { nextLabel } from "@/content/steps"
import { Loader2, Send } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { DocFrame, OptionCard, Situation } from "@/components/bits"
import { DialogueLine, TypingIndicator } from "@/components/Chat"
import { Term } from "@/components/glossary"
import { FeedbackPanel, NextButton, StepShell } from "@/components/StepShell"
import { systemToast } from "@/components/SystemToast"
import { Slider } from "@/components/ui/slider"
import { BAND, ROLE } from "@/content/company"
import { CANDIDATE_ASK, CANDIDATE_EMAIL, COMPETING_OFFER, DATA_OPTIONS, LEVER_PICK, LEVER_SENTENCE, LEVERS, OVER_BAND_OPTION, PROBATION_OPTIONS, REJECTION_TEMPLATES, rejectionLetter } from "@/content/offer"
import { offerCandidates, offerScore } from "@/game/engine"
import { useGame } from "@/game/store"
import { playSent, playSfx, startTyping } from "@/lib/sound"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { scaled, wait } from "@/lib/timing"
import { cn } from "@/lib/utils"

type SendState = "idle" | "sending" | "sent"

/** 0 compose the offer, 1 the candidate's reply, 2 rejection letter + data; PARTS.length = result */
const PARTS = ["Soạn offer", "Phản hồi", "Từ chối"]

/** Short labels on screen (the full option text stays for screen readers and in the letter preview). */
const LEVER_UI: Record<string, { icon: string; short: string }> = {
  training: { icon: "🎓", short: "Học nghiệp vụ" },
  path: { icon: "📈", short: "Lộ trình 6 tháng" },
  hybrid: { icon: "🏠", short: "Hybrid" },
  pressure: { icon: "⏱️", short: "Thưởng chốt nhanh" },
}
const REJ_UI: Record<string, { icon: string; short: string }> = {
  respectful: { icon: "💌", short: "Thư tử tế" },
  generic: { icon: "📄", short: "Mẫu chung" },
  ghost: { icon: "🙈", short: "Không gửi gì" },
}
const DATA_UI: Record<string, { icon: string; short: string }> = {
  consent: { icon: "🙋", short: "Hỏi rồi mới giữ" },
  delete: { icon: "🧹", short: "Xóa khi kết thúc" },
  keep: { icon: "🗄️", short: "Lưu mãi" },
  share: { icon: "📦", short: "Gửi đối tác" },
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
    part?: number
  }
  const [draft] = useState(() => (saved ? undefined : loadDraft<Draft>(session?.id, "offer")))
  const [salary, setSalary] = useState(saved?.salary && !saved.overBand ? saved.salary : (draft?.salary ?? 13))
  const [overBand, setOverBand] = useState(saved?.overBand ?? draft?.overBand ?? false)
  const [levers, setLevers] = useState<string[]>(saved?.levers ?? draft?.levers ?? [])
  const [probation, setProbation] = useState(saved?.probation ?? draft?.probation ?? 0)
  const [offerState, setOfferState] = useState<SendState>(saved || draft?.sent ? "sent" : "idle")
  const [replied, setReplied] = useState(!!saved || !!draft?.sent)
  const [candTyping, setCandTyping] = useState(false)
  const [part, setPart] = useState(saved ? PARTS.length : draft?.sent ? Math.max(1, Math.min(2, draft.part ?? 1)) : 0)
  const [rejection, setRejection] = useState(saved?.rejection ?? draft?.rejection ?? "")
  const [data, setData] = useState(saved?.data ?? draft?.data ?? "")
  const [rejState, setRejState] = useState<SendState>(saved ? "sent" : "idle")
  const submitted = !!saved || rejState === "sent"
  const shown = review || submitted ? PARTS.length : part
  useDraft(
    session?.id,
    "offer",
    {
      salary,
      overBand,
      levers,
      probation,
      sent: replied,
      rejection,
      data,
      part,
    },
    !submitted && !review,
  )

  useEffect(() => {
    setClockExtra(offerState === "sent" ? 25 : 0)
  }, [offerState, setClockExtra])

  // context that used to sit in banners: one short toast each, when the composer first opens
  useEffect(() => {
    if (saved || review || draft?.sent) return
    if (backup) systemToast("note", `${cand.name} thay ứng viên 14:00, lead time thêm 2 ngày.`, { id: "offer-backup" })
    if (!knewBand)
      systemToast("note", "Bạn chưa hỏi band lúc intake, giờ mới biết.", {
        id: "offer-band",
        silent: backup,
      })
    // once per visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const result_ = offerScore(salary, levers, overBand)
  const finalSalary = overBand ? CANDIDATE_ASK : salary
  const offerLocked = offerState !== "idle" || !!review

  const toggleLever = (id: string) => {
    if (offerLocked) return
    setLevers((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < LEVER_PICK ? [...l, id] : l))
  }

  /** the new part replaces the old one at the top: bring it into view */
  const toTop = () => setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 60)

  const sendOffer = async () => {
    setOfferState("sending")
    await wait(scaled(1100))
    setOfferState("sent")
    playSent()
    setPart(1)
    toTop()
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
    setPart(PARTS.length)
    toTop()
  }

  const offerMissing = [levers.length === 0 && "ưu đãi", !probation && "thử việc"].filter(Boolean) as string[]
  const offerReady = offerMissing.length === 0
  const rejMissing = [!rejection && "nội dung thư", !data && "cách xử lý dữ liệu"].filter(Boolean) as string[]
  const tpl = REJECTION_TEMPLATES.find((t) => t.id === rejection)

  const goodData = data === "consent" || data === "delete"
  const candPerson = {
    name: cand.name,
    seed: `${cand.name} - Candidate`,
    bg: "amber" as const,
  }
  const rejPerson = {
    name: rej.name,
    seed: `${rej.name} - Candidate`,
    bg: "amber" as const,
  }
  const offerGood = result_.accepted && !overBand

  const sendLabel = (state: SendState, label: string) => (state === "sending" ? "Đang gửi…" : state === "sent" ? "Đã gửi" : label)
  const sendIcon = (state: SendState) => (state === "sending" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Send className="size-4" aria-hidden />)

  const primary =
    shown >= PARTS.length ? (
      !review && <NextButton label={nextLabel("offer")} onClick={next} />
    ) : shown === 0 ? (
      <NextButton
        label={sendLabel(offerState, "Gửi offer")}
        icon={sendIcon(offerState)}
        arrow={false}
        onClick={sendOffer}
        disabled={!offerReady || offerState !== "idle"}
        reason={offerState === "idle" ? `Còn ${offerMissing.length} mục ⚠` : undefined}
        aria-live="polite"
        data-send
      />
    ) : shown === 1 ? (
      <NextButton
        label="Soạn thư từ chối"
        onClick={() => {
          setPart(2)
          toTop()
        }}
        disabled={!replied}
        reason="Chờ ứng viên trả lời"
        data-to-reject
      />
    ) : (
      <NextButton
        label={sendLabel(rejState, rejection === "ghost" ? "Lưu quyết định" : "Gửi thư từ chối")}
        icon={sendIcon(rejState)}
        arrow={false}
        onClick={sendRejection}
        disabled={!rejection || !data || rejState !== "idle"}
        reason={rejState === "idle" ? `Còn thiếu: ${rejMissing.join(", ")}` : undefined}
        aria-live="polite"
        data-send
      />
    )

  const hint = shown === 0 ? "Đặt 3 khối rồi gửi [offer](offer)." : shown === 1 ? "Đọc câu trả lời." : shown === 2 ? "Chọn thư và dữ liệu." : "Xem kết quả."

  const candEmail = (
    <DocFrame label="✉️ Ứng viên" aria-label={`Email của ${cand.name}`}>
      <div className="space-y-2 text-sm leading-relaxed">
        {CANDIDATE_EMAIL(cand.name).map((p) => (
          <p key={p}>
            <Highlight text={p} />
          </p>
        ))}
      </div>
    </DocFrame>
  )

  return (
    <StepShell stage="offer" primary={primary} hint={hint} parts={PARTS} part={shown} wide aside={shown === 0 ? candEmail : undefined} asideWidth={280}>
      {shown === 0 && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
          <ol className="space-y-3" aria-label="Các khối của offer">
            <ComposerBlock icon="💰" title="Lương" ok situation={<>Ứng viên muốn {vn(CANDIDATE_ASK)} triệu, có offer khác {vn(COMPETING_OFFER)}; khung lương tối đa {vn(BAND.max)} triệu.</>}>
              <SalaryStrip salary={salary} overBand={overBand} locked={offerLocked} onChange={setSalary} />
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm font-semibold">
                <input type="checkbox" checked={overBand} disabled={offerLocked} onChange={(e) => setOverBand(e.target.checked)} className="mt-0.5 size-4 accent-tangerine" data-overband />
                <span data-opt>{OVER_BAND_OPTION}</span>
              </label>
            </ComposerBlock>

            <ComposerBlock icon="🎁" title={`${LEVER_PICK} ưu đãi`} ok={levers.length > 0} situation="Ứng viên quan tâm nhất: được học nghiệp vụ và có lộ trình rõ.">
              <div className="grid gap-2 sm:grid-cols-2">
                {LEVERS.map((l) => {
                  const ui = LEVER_UI[l.id] ?? { icon: "•", short: l.label }
                  return (
                    <OptionCard
                      key={l.id}
                      multi
                      selected={levers.includes(l.id)}
                      disabled={offerLocked || (!levers.includes(l.id) && levers.length >= LEVER_PICK)}
                      onToggle={() => toggleLever(l.id)}
                      className="py-2"
                    >
                      <span className="text-sm font-semibold" data-opt>
                        <span aria-hidden>{ui.icon}</span> {l.label}
                      </span>
                    </OptionCard>
                  )
                })}
              </div>
            </ComposerBlock>

            <ComposerBlock
              icon="⏳"
              title={
                <>
                  <Term k="probation">Thử việc</Term> (ngày)
                </>
              }
              ok={probation > 0}
              situation="Offer phải ghi rõ số ngày thử việc trước khi ký chính thức."
            >
              <div className="grid gap-2" role="radiogroup" aria-label="Thời gian thử việc">
                {PROBATION_OPTIONS.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    role="radio"
                    aria-checked={probation === p.days}
                    disabled={offerLocked}
                    onClick={() => setProbation(p.days)}
                    className={cn(
                      "rounded-[10px] border-2 border-soft-line bg-card px-3 py-2 text-left text-sm font-semibold leading-snug transition-colors enabled:hover:border-ink enabled:hover:bg-hover disabled:cursor-default",
                      probation === p.days && "border-ink bg-selected shadow-sticker-sm enabled:hover:bg-selected",
                    )}
                    data-probation={p.days}
                  >
                    <span data-opt>{p.option}</span>
                  </button>
                ))}
              </div>
            </ComposerBlock>
          </ol>

          {/* the letter, built from the blocks the player sets */}
          <DocFrame label="✉️ Email offer" aria-label="Xem trước email offer">
            <div className="space-y-2 text-sm leading-relaxed" aria-live="polite">
              <p className="border-b border-dashed border-soft-line pb-1.5 text-[13px]">
                <b>Đến:</b> {cand.name}
                <br />
                <b>Tiêu đề:</b> Thư mời nhận việc {ROLE.title}
              </p>
              <p>Chào {cand.name},</p>
              <p>
                Lumora Việt Nam trân trọng mời bạn nhận vị trí {ROLE.title}, mức lương <mark className="claim">{vn(finalSalary)} triệu gross mỗi tháng</mark>.
              </p>
              <p>
                {levers.length ? (
                  levers.map((id) => (
                    <mark key={id} className="claim mr-1">
                      {LEVER_SENTENCE[id]}
                    </mark>
                  ))
                ) : (
                  <Empty>ưu đãi ngoài lương</Empty>
                )}
              </p>
              <p>Bạn nhận việc trong 30 ngày, thời gian thử việc {probation ? <mark className="claim">{probation} ngày</mark> : <Empty>số ngày</Empty>}.</p>
              <p>Bạn phản hồi giúp trong 3 ngày làm việc nhé. Có câu hỏi gì, bạn trả lời thẳng thư này cho bộ phận Tuyển dụng.</p>
              <p className="text-[12px]">Lương, band và offer khác trong trò chơi là số liệu giả định.</p>
            </div>
          </DocFrame>
        </div>
      )}

      {shown === 1 && (
        <div className="space-y-3">
          {candTyping ? (
            <TypingIndicator person={candPerson} />
          ) : replied ? (
            <div className="sys-enter space-y-3" role="status" data-result={offerGood ? "good" : "bad"}>
              <DialogueLine
                person={candPerson}
                text={
                  result_.accepted ? "Em cảm ơn chị. Em xin nhận offer và sẽ bắt đầu trong vòng 30 ngày ạ." : "Em cảm ơn chị. Em quyết định nhận offer bên kia vì phù hợp hơn với mong muốn của em ạ."
                }
              />
              <Outcome good={offerGood}>{!result_.accepted ? "Tuyển lại thêm 7 ngày" : overBand ? "Vượt band: chờ duyệt 3 ngày" : "Nhận offer trong band"}</Outcome>
            </div>
          ) : (
            <p className="text-sm font-semibold">✓ Đã gửi offer</p>
          )}
        </div>
      )}

      {shown === 2 && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-3">
            <fieldset>
              <legend className="mb-1.5 font-display font-extrabold">
                <Tick ok={!!rejection} /> Thư
              </legend>
              <div className="grid gap-2" role="radiogroup" aria-label="Nội dung thư" data-decision="rejection">
                <Situation className="text-[14px]">{rej.name} đạt yêu cầu nhưng công ty chỉ tuyển một người. Bạn gửi thư nào?</Situation>
                {REJECTION_TEMPLATES.map((t) => {
                  const ui = REJ_UI[t.id] ?? { icon: "•", short: t.label }
                  return (
                    <OptionCard key={t.id} selected={rejection === t.id} disabled={submitted || !!review} onToggle={() => setRejection(t.id)} className="py-2">
                      <span className="text-sm font-semibold" data-opt>
                        <span aria-hidden>{ui.icon}</span> {t.label}
                      </span>
                    </OptionCard>
                  )
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 font-display font-extrabold">
                <Tick ok={!!data} /> Dữ liệu
              </legend>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Dữ liệu của ứng viên không trúng tuyển" data-decision="data">
                <Situation className="text-[14px] sm:col-span-2">Hồ sơ có CV, email, số điện thoại của ứng viên. Đợt tuyển kết thúc, bạn xử lý thế nào?</Situation>
                {DATA_OPTIONS.map((d) => {
                  const ui = DATA_UI[d.id] ?? { icon: "•", short: d.label }
                  return (
                    <OptionCard key={d.id} selected={data === d.id} disabled={submitted || !!review} onToggle={() => setData(d.id)} className="py-2">
                      <span className="text-sm font-semibold" data-opt>
                        <span aria-hidden>{ui.icon}</span> {d.label}
                      </span>
                    </OptionCard>
                  )
                })}
              </div>
            </fieldset>
          </div>
          <RejectionLetter label="✉️ Thư từ chối" to={rej.name} rejection={rejection} data={data} preview />
        </div>
      )}

      {shown >= PARTS.length && saved && (
        <FeedbackPanel
          headline={result_.accepted ? "Offer được nhận" : "Offer bị từ chối"}
          output={
            <p className="flex flex-wrap items-baseline gap-x-2" data-result={offerGood && saved.rejection === "respectful" && goodData ? "good" : "bad"}>
              <span className="big-num num">{vn(finalSalary)}</span>
              <span className="font-semibold">triệu</span>
            </p>
          }
          criteria={[
            {
              label: "Giữ trong band",
              met: !overBand,
              note: overBand ? "Vượt band phải xin duyệt, thêm 3 ngày lead time." : "Offer nằm trong khung lương C&B đã duyệt.",
            },
            {
              label: "Ưu đãi trúng ý",
              met: levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length >= 1,
              note: `Ứng viên muốn học nghiệp vụ và có lộ trình. ${levers.map((id) => LEVERS.find((l) => l.id === id)?.why).join(" ")}`,
            },
            {
              label: "Không ép vội",
              met: !levers.includes("pressure"),
              note: levers.includes("pressure") ? LEVERS.find((l) => l.id === "pressure")?.why : undefined,
            },
            {
              label: "Thử việc đúng luật",
              met: probation <= 60,
              note: probation > 60 ? "Tối đa 60 ngày với công việc cần trình độ cao đẳng trở lên." : undefined,
            },
            {
              label: "Từ chối tôn trọng",
              met: rejection === "respectful",
              note: tpl?.why,
            },
            {
              label: "Dữ liệu đúng luật",
              met: goodData,
              note: DATA_OPTIONS.find((d) => d.id === data)?.why,
            },
          ]}
          facts={["offersDeclined", "probationMax", "dataDelete"]}
        >
          <p>
            <b>Offer của bạn:</b> {vn(finalSalary)} triệu {overBand ? "(vượt band)" : "(trong band)"}, thử việc {probation} ngày. {result_.accepted ? "Ứng viên nhận offer." : "Ứng viên từ chối."}
          </p>
          <DialogueLine
            person={rejPerson}
            text={
              rejection === "ghost"
                ? "Chị ơi, em vẫn chưa nhận được kết quả phỏng vấn ạ? (3 ngày sau)"
                : rejection === "respectful"
                  ? "Em cảm ơn chị đã báo kết quả rõ ràng và góp ý cho em ạ."
                  : "Dạ, em cảm ơn ạ."
            }
          />
          <RejectionLetter label="✉️ Thư đã gửi" to={rej.name} rejection={rejection} data={data} />
          <Outcome good={rejection === "respectful" && goodData}>
            {data === "keep" || data === "share"
              ? "Giữ hoặc chia sẻ hồ sơ khi chưa được đồng ý là vi phạm quy định dữ liệu cá nhân."
              : rejection === "ghost"
                ? "Ứng viên không nhận được kết quả, dễ để lại ấn tượng xấu về công ty."
                : rejection === "generic"
                  ? "Thư mẫu chung, ứng viên không biết mình cần cải thiện gì."
                  : "Ứng viên vẫn có ấn tượng tốt về công ty."}
          </Outcome>
        </FeedbackPanel>
      )}
    </StepShell>
  )
}

/** Vietnamese decimal: 13,5 */
const vn = (v: number) => v.toFixed(1).replace(".", ",")

/** ✓ / ⚠ consequence line with a word. */
function Outcome({ good, children }: { good: boolean; children: ReactNode }) {
  return (
    <p className={cn("flex w-fit items-start gap-1.5 rounded-[10px] border-2 border-ink px-2.5 py-1 font-semibold", good ? "bg-success-100" : "bg-accent-100")}>
      <span aria-hidden>{good ? "✓" : "⚠"}</span>
      <span className="sr-only">{good ? "Tốt:" : "Cần xem lại:"}</span>
      {children}
    </p>
  )
}

/** Tick for one block of a letter: mint ✓ when set, butter ⚠ when still missing. */
function Tick({ ok }: { ok: boolean }) {
  return (
    <>
      <span aria-hidden className={cn("mr-1 inline-grid size-5 place-items-center rounded-full border-[1.5px] border-ink align-[-3px] text-[11px] leading-none", ok ? "bg-mint" : "bg-butter")}>
        {ok ? "✓" : "⚠"}
      </span>
      <span className="sr-only">{ok ? "Đã chọn: " : "Còn thiếu: "}</span>
    </>
  )
}

/** One block of the offer: icon, title and its tick. */
function ComposerBlock({ icon, title, ok, situation, children }: { icon: string; title: ReactNode; ok: boolean; situation: ReactNode; children: ReactNode }) {
  return (
    <li className="rounded-[12px] border-[1.5px] border-soft-line bg-card px-3 py-2.5" data-block data-decision>
      <h3 className="mb-2 flex items-center gap-1.5 text-[1rem]">
        <Tick ok={ok} />
        <span aria-hidden>{icon}</span>
        {title}
      </h3>
      <Situation className="text-[14px]">{situation}</Situation>
      {children}
    </li>
  )
}

/** Highlights the candidate's asks in their email (numbers and what they care about). */
function Highlight({ text }: { text: string }) {
  const keys = ["học nghiệp vụ bài bản", "lộ trình phát triển rõ ràng", `${COMPETING_OFFER} triệu`, `${CANDIDATE_ASK} triệu`]
  const re = new RegExp(`(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g")
  return (
    <>
      {text.split(re).map((s, i) =>
        keys.includes(s) ? (
          <mark key={i} className="claim">
            {s.replace(/(\d+)\.(\d)/, "$1,$2")}
          </mark>
        ) : (
          s
        ),
      )}
    </>
  )
}

/**
 * Salary strip: a number line from 12 to 17 triệu with the band, the competing offer and the
 * candidate's ask. The slider covers the band only.
 */
function SalaryStrip({ salary, overBand, locked, onChange }: { salary: number; overBand: boolean; locked: boolean; onChange: (v: number) => void }) {
  const lo = BAND.min
  const hi = 17
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  const bandW = ((BAND.max - lo) / (hi - lo)) * 100
  const final = overBand ? CANDIDATE_ASK : salary
  return (
    <div data-strip>
      <p className="flex items-baseline gap-1.5">
        <span className="big-num big-num--money num" data-salary>
          {vn(final)}
        </span>
        <span className="font-semibold">triệu</span>
      </p>
      {/* tick numbers */}
      <div className="num relative mx-2 mt-2 h-5 text-[13px] font-semibold" aria-hidden>
        {[BAND.min, BAND.max, COMPETING_OFFER, CANDIDATE_ASK].map((v) => (
          <span key={v} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: pos(v) }}>
            {vn(v).replace(",0", "")}
          </span>
        ))}
      </div>
      {/* the line: band (slider) + over-band zone with the two markers */}
      <div className="relative mx-2 flex h-6 items-center">
        <div style={{ width: `${bandW}%` }}>
          <Slider value={[salary]} min={BAND.min} max={BAND.max} step={BAND.step} disabled={locked || overBand} onValueChange={([v]) => onChange(v)} aria-label="Mức lương đề xuất trong band" />
        </div>
        <div className="h-0 flex-1 border-t-2 border-dashed border-gray-450" aria-hidden />
        <span className="absolute size-3 -translate-x-1/2 rotate-45 border-[1.5px] border-ink bg-pink" style={{ left: pos(COMPETING_OFFER) }} aria-hidden />
        <span className={cn("absolute size-3.5 -translate-x-1/2 rounded-full border-2 border-ink", overBand ? "bg-tangerine" : "bg-lilac")} style={{ left: pos(CANDIDATE_ASK) }} aria-hidden />
      </div>
      <ul className="mx-2 mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold">
        <li className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full bg-tangerine" aria-hidden />
          <Term k="band">Band</Term>
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rotate-45 border-[1.5px] border-ink bg-pink" aria-hidden />
          <span>
            Offer khác <span className="num">{vn(COMPETING_OFFER)}</span>
          </span>
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-[1.5px] border-ink bg-lilac" aria-hidden />
          <span>
            Mong muốn <span className="num">{vn(CANDIDATE_ASK)}</span>
          </span>
        </li>
      </ul>
    </div>
  )
}

/**
 * The rejection letter, built only by rejectionLetter() (template + the data sentence for the player's choice).
 * The data choice is a chip above the paper, never a line inside the letter.
 */
function RejectionLetter({ label, to, rejection, data, preview = false }: { label: string; to: string; rejection: string; data: string; preview?: boolean }) {
  const paras = rejectionLetter(rejection, data)
  const ui = DATA_UI[data]
  return (
    <DocFrame
      label={label}
      aria-label={preview ? "Xem trước thư từ chối" : "Thư từ chối đã gửi"}
      actions={
        ui && (
          <span className="chip bg-card font-body text-[12px]" data-data-chip={data}>
            <span aria-hidden>🗂</span> <span className="sr-only">Dữ liệu: </span>
            {ui.short}
          </span>
        )
      }
      data-letter={preview ? "preview" : "sent"}
    >
      <div className="space-y-2 text-sm leading-relaxed" aria-live={preview ? "polite" : undefined}>
        <p className="border-b border-dashed border-soft-line pb-1.5 text-[13px]">
          <b>Đến:</b> {to}
          <br />
          <b>Tiêu đề:</b> Kết quả ứng tuyển {ROLE.title}
        </p>
        <div className="space-y-2" data-letter-body>
          {!rejection ? <Empty>chọn nội dung thư</Empty> : paras ? paras.map((p) => <p key={p}>{p}</p>) : <p>(Không có thư nào được gửi.)</p>}
        </div>
      </div>
    </DocFrame>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <span className="rounded-[3px] border border-dashed border-ink-2 px-1 italic">[{children}]</span>
}
