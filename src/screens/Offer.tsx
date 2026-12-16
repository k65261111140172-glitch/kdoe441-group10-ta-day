import { nextLabel } from "@/content/steps"
import { Loader2, Send } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { DocFrame, OptionCard, Situation } from "@/components/bits"
import { DialogueLine, TypingIndicator } from "@/components/Chat"
import { Term } from "@/components/glossary"
import { FeedbackPanel, NextButton, StepShell } from "@/components/StepShell"
import { Tr, systemToast } from "@/components/SystemToast"
import { Slider } from "@/components/ui/slider"
import { BAND, ROLE } from "@/content/company"
import { CANDIDATE_ASK, CANDIDATE_EMAIL, CANDIDATE_EMAIL_MARKS, COMPETING_OFFER, DATA_OPTIONS, LEVER_PICK, LEVER_SENTENCE, LEVERS, OVER_BAND_TEXT, PROBATION_OPTIONS, REJECTION_TEMPLATES, rejectionLetter } from "@/content/offer"
import { offerCandidates, offerScore } from "@/game/engine"
import { useLang, useT } from "@/i18n"
import { formatNumber } from "@/i18n/format"
import { useGame } from "@/game/store"
import { playSent, playSfx, startTyping } from "@/lib/sound"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { scaled, wait } from "@/lib/timing"
import { cn } from "@/lib/utils"

type SendState = "idle" | "sending" | "sent"

/** 0 compose the offer, 1 the candidate's reply, 2 rejection letter + data (names: t.offer.parts); PART_COUNT = result */
const PART_COUNT = 3

/** Icons per option id; the short labels are in t.offer.leverShort / rejShort / dataShort (the full option text stays for screen readers and in the letter preview). */
const LEVER_ICON: Record<string, string> = { training: "🎓", path: "📈", hybrid: "🏠", pressure: "⏱️" }
const REJ_ICON: Record<string, string> = { respectful: "💌", generic: "📄", ghost: "🙈" }
const DATA_ICON: Record<string, string> = { consent: "🙋", delete: "🧹", keep: "🗄️", share: "📦" }

export function Offer() {
  const { session, cvs, update, next, setClockExtra, review } = useGame()
  const t = useT()
  const T = t.offer
  const PARTS = T.parts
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
  const [part, setPart] = useState(saved ? PART_COUNT : draft?.sent ? Math.max(1, Math.min(2, draft.part ?? 1)) : 0)
  const [rejection, setRejection] = useState(saved?.rejection ?? draft?.rejection ?? "")
  const [data, setData] = useState(saved?.data ?? draft?.data ?? "")
  const [rejState, setRejState] = useState<SendState>(saved ? "sent" : "idle")
  const submitted = !!saved || rejState === "sent"
  const shown = review || submitted ? PART_COUNT : part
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
    if (backup) systemToast("note", <BackupToastText id={cand.id} />, { id: "offer-backup" })
    if (!knewBand)
      systemToast("note", <Tr get={(t) => t.offer.toastBand} />, {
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
    setPart(PART_COUNT)
    toTop()
  }

  const offerMissing = [levers.length === 0 && T.missing.perks, !probation && T.missing.probation].filter(Boolean) as string[]
  const offerReady = offerMissing.length === 0
  const rejMissing = [!rejection && T.missing.letter, !data && T.missing.data].filter(Boolean) as string[]
  const tpl = REJECTION_TEMPLATES.find((x) => x.id === rejection)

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

  const sendLabel = (state: SendState, label: string) => (state === "sending" ? T.sending : state === "sent" ? T.sent : label)
  const sendIcon = (state: SendState) => (state === "sending" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Send className="size-4" aria-hidden />)

  const primary =
    shown >= PART_COUNT ? (
      !review && <NextButton label={nextLabel("offer")} onClick={next} />
    ) : shown === 0 ? (
      <NextButton
        label={sendLabel(offerState, T.sendOffer)}
        icon={sendIcon(offerState)}
        arrow={false}
        onClick={sendOffer}
        disabled={!offerReady || offerState !== "idle"}
        reason={offerState === "idle" ? T.reasonLeft(offerMissing.length) : undefined}
        aria-live="polite"
        data-send
      />
    ) : shown === 1 ? (
      <NextButton
        label={T.toReject}
        onClick={() => {
          setPart(2)
          toTop()
        }}
        disabled={!replied}
        reason={T.waitReply}
        data-to-reject
      />
    ) : (
      <NextButton
        label={sendLabel(rejState, rejection === "ghost" ? T.saveDecision : T.sendRejection)}
        icon={sendIcon(rejState)}
        arrow={false}
        onClick={sendRejection}
        disabled={!rejection || !data || rejState !== "idle"}
        reason={rejState === "idle" ? T.reasonMissing(rejMissing.join(", ")) : undefined}
        aria-live="polite"
        data-send
      />
    )

  const hint = shown === 0 ? T.hint.compose : shown === 1 ? T.hint.reply : shown === 2 ? T.hint.reject : T.hint.result

  const candEmail = (
    <DocFrame label={T.candLabel} aria-label={T.candAria(cand.name)}>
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
          <ol className="space-y-3" aria-label={T.blocksAria}>
            <ComposerBlock icon="💰" title={T.salaryTitle} ok situation={T.salarySituation(vn(CANDIDATE_ASK), vn(COMPETING_OFFER), vn(BAND.max))}>
              <SalaryStrip salary={salary} overBand={overBand} locked={offerLocked} onChange={setSalary} />
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-sm font-semibold">
                <input type="checkbox" checked={overBand} disabled={offerLocked} onChange={(e) => setOverBand(e.target.checked)} className="mt-0.5 size-4 accent-tangerine" data-overband />
                <span data-opt>{OVER_BAND_TEXT.option}</span>
              </label>
            </ComposerBlock>

            <ComposerBlock icon="🎁" title={T.perksTitle(LEVER_PICK)} ok={levers.length > 0} situation={T.perksSituation}>
              <div className="grid gap-2 sm:grid-cols-2">
                {LEVERS.map((l) => {
                  const ui = { icon: LEVER_ICON[l.id] ?? "•" }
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
                  <Term k="probation">{T.probationTerm}</Term> {T.probationUnit}
                </>
              }
              ok={probation > 0}
              situation={T.probationSituation}
            >
              <div className="grid gap-2" role="radiogroup" aria-label={T.probationAria}>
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
          <DocFrame label={T.email.label} aria-label={T.email.aria}>
            <div className="space-y-2 text-sm leading-relaxed" aria-live="polite">
              <p className="border-b border-dashed border-soft-line pb-1.5 text-[13px]">
                <b>{T.email.to}</b> {cand.name}
                <br />
                <b>{T.email.subjectLabel}</b> {T.email.subject(ROLE.title)}
              </p>
              <p>{T.email.greeting(cand.name)}</p>
              <p>
                {T.email.intro(ROLE.title)}
                <mark className="claim">{T.email.salary(vn(finalSalary))}</mark>.
              </p>
              <p>
                {levers.length ? (
                  levers.map((id) => (
                    <mark key={id} className="claim mr-1">
                      {LEVER_SENTENCE[id]}
                    </mark>
                  ))
                ) : (
                  <Empty>{T.email.emptyPerks}</Empty>
                )}
              </p>
              <p>
                {T.email.start}
                {probation ? <mark className="claim">{T.email.days(probation)}</mark> : <Empty>{T.email.emptyDays}</Empty>}.
              </p>
              <p>{T.email.reply}</p>
              <p className="text-[12px]">{T.email.hypo}</p>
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
                text={result_.accepted ? T.candAccept : T.candDecline}
              />
              <Outcome good={offerGood}>{!result_.accepted ? T.outcomeDeclined : overBand ? T.outcomeOverBand : T.outcomeInBand}</Outcome>
            </div>
          ) : (
            <p className="text-sm font-semibold">{T.offerSent}</p>
          )}
        </div>
      )}

      {shown === 2 && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-3">
            <fieldset>
              <legend className="mb-1.5 font-display font-extrabold">
                <Tick ok={!!rejection} /> {T.letterLegend}
              </legend>
              <div className="grid gap-2" role="radiogroup" aria-label={T.letterAria} data-decision="rejection">
                <Situation className="text-[14px]">{T.letterSituation(rej.name)}</Situation>
                {REJECTION_TEMPLATES.map((r) => {
                  const ui = { icon: REJ_ICON[r.id] ?? "•" }
                  return (
                    <OptionCard key={r.id} selected={rejection === r.id} disabled={submitted || !!review} onToggle={() => setRejection(r.id)} className="py-2">
                      <span className="text-sm font-semibold" data-opt>
                        <span aria-hidden>{ui.icon}</span> {r.label}
                      </span>
                    </OptionCard>
                  )
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1.5 font-display font-extrabold">
                <Tick ok={!!data} /> {T.dataLegend}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={T.dataAria} data-decision="data">
                <Situation className="text-[14px] sm:col-span-2">{T.dataSituation}</Situation>
                {DATA_OPTIONS.map((d) => {
                  const ui = { icon: DATA_ICON[d.id] ?? "•" }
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
          <RejectionLetter label={T.rejLabel} to={rej.name} rejection={rejection} data={data} preview />
        </div>
      )}

      {shown >= PART_COUNT && saved && (
        <FeedbackPanel
          headline={result_.accepted ? T.fb.accepted : T.fb.declined}
          output={
            <p className="flex flex-wrap items-baseline gap-x-2" data-result={offerGood && saved.rejection === "respectful" && goodData ? "good" : "bad"}>
              <span className="big-num num">{vn(finalSalary)}</span>
              <span className="font-semibold">{T.million}</span>
            </p>
          }
          criteria={[
            {
              label: T.fb.band,
              met: !overBand,
              note: overBand ? T.fb.bandOver : T.fb.bandIn,
            },
            {
              label: T.fb.perks,
              met: levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length >= 1,
              note: `${T.fb.perksLead} ${levers.map((id) => LEVERS.find((l) => l.id === id)?.why).join(" ")}`,
            },
            {
              label: T.fb.noRush,
              met: !levers.includes("pressure"),
              note: levers.includes("pressure") ? LEVERS.find((l) => l.id === "pressure")?.why : undefined,
            },
            {
              label: T.fb.probation,
              met: probation <= 60,
              note: probation > 60 ? T.fb.probationMax : undefined,
            },
            {
              label: T.fb.rejection,
              met: rejection === "respectful",
              note: tpl?.why,
            },
            {
              label: T.fb.data,
              met: goodData,
              note: DATA_OPTIONS.find((d) => d.id === data)?.why,
            },
          ]}
          facts={["offersDeclined", "probationMax", "dataDelete"]}
        >
          <p>
            <b>{T.fb.yourOffer}</b> {T.fb.summary(vn(finalSalary), overBand, probation)} {result_.accepted ? T.fb.candAccepted : T.fb.candDeclined}
          </p>
          <DialogueLine
            person={rejPerson}
            text={
              rejection === "ghost" ? T.fb.rejGhost : rejection === "respectful" ? T.fb.rejRespectful : T.fb.rejGeneric
            }
          />
          <RejectionLetter label={T.sentLabel} to={rej.name} rejection={rejection} data={data} />
          <Outcome good={rejection === "respectful" && goodData}>
            {data === "keep" || data === "share"
              ? T.fb.outcomeData
              : rejection === "ghost"
                ? T.fb.outcomeGhost
                : rejection === "generic"
                  ? T.fb.outcomeGeneric
                  : T.fb.outcomeGood}
          </Outcome>
        </FeedbackPanel>
      )}
    </StepShell>
  )
}

/** Amount with one decimal in the language on screen: 13,5 (vi) or 13.5 (en). */
const vn = (v: number) => formatNumber(v, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })

/** ✓ / ⚠ consequence line with a word. */
function Outcome({ good, children }: { good: boolean; children: ReactNode }) {
  const T = useT().offer
  return (
    <p className={cn("flex w-fit items-start gap-1.5 rounded-[10px] border-2 border-ink px-2.5 py-1 font-semibold", good ? "bg-success-100" : "bg-accent-100")}>
      <span aria-hidden>{good ? "✓" : "⚠"}</span>
      <span className="sr-only">{good ? T.good : T.review}</span>
      {children}
    </p>
  )
}

/** Tick for one block of a letter: mint ✓ when set, butter ⚠ when still missing. */
function Tick({ ok }: { ok: boolean }) {
  const T = useT().offer
  return (
    <>
      <span aria-hidden className={cn("mr-1 inline-grid size-5 place-items-center rounded-full border-[1.5px] border-ink align-[-3px] text-[11px] leading-none", ok ? "bg-mint" : "bg-butter")}>
        {ok ? "✓" : "⚠"}
      </span>
      <span className="sr-only">{ok ? T.picked : T.stillMissing}</span>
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
  const lang = useLang()
  const keys = CANDIDATE_EMAIL_MARKS()
  const re = new RegExp(`(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g")
  return (
    <>
      {text.split(re).map((s, i) =>
        keys.includes(s) ? (
          <mark key={i} className="claim">
            {lang === "vi" ? s.replace(/(\d+)\.(\d)/, "$1,$2") : s}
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
  const T = useT().offer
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
        <span className="font-semibold">{T.million}</span>
      </p>
      {/* tick numbers */}
      <div className="num relative mx-2 mt-2 h-5 text-[13px] font-semibold" aria-hidden>
        {[BAND.min, BAND.max, COMPETING_OFFER, CANDIDATE_ASK].map((v) => (
          <span key={v} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: pos(v) }}>
            {formatNumber(v, { maximumFractionDigits: 1, useGrouping: false })}
          </span>
        ))}
      </div>
      {/* the line: band (slider) + over-band zone with the two markers */}
      <div className="relative mx-2 flex h-6 items-center">
        <div style={{ width: `${bandW}%` }}>
          <Slider value={[salary]} min={BAND.min} max={BAND.max} step={BAND.step} disabled={locked || overBand} onValueChange={([v]) => onChange(v)} aria-label={T.salaryAria} />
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
            {T.otherOffer} <span className="num">{vn(COMPETING_OFFER)}</span>
          </span>
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-[1.5px] border-ink bg-lilac" aria-hidden />
          <span>
            {T.ask} <span className="num">{vn(CANDIDATE_ASK)}</span>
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
  const T = useT().offer
  const paras = rejectionLetter(rejection, data)
  const ui = DATA_ICON[data] ? { short: T.dataShort[data] } : undefined
  return (
    <DocFrame
      label={label}
      aria-label={preview ? T.rej.previewAria : T.rej.sentAria}
      actions={
        ui && (
          <span className="chip bg-card font-body text-[12px]" data-data-chip={data}>
            <span aria-hidden>🗂</span> <span className="sr-only">{T.rej.dataSr}</span>
            {ui.short}
          </span>
        )
      }
      data-letter={preview ? "preview" : "sent"}
    >
      <div className="space-y-2 text-sm leading-relaxed" aria-live={preview ? "polite" : undefined}>
        <p className="border-b border-dashed border-soft-line pb-1.5 text-[13px]">
          <b>{T.email.to}</b> {to}
          <br />
          <b>{T.email.subjectLabel}</b> {T.rej.subject(ROLE.title)}
        </p>
        <div className="space-y-2" data-letter-body>
          {!rejection ? <Empty>{T.rej.empty}</Empty> : paras ? paras.map((p) => <p key={p}>{p}</p>) : <p>{T.rej.none}</p>}
        </div>
      </div>
    </DocFrame>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <span className="rounded-[3px] border border-dashed border-ink-2 px-1 italic">[{children}]</span>
}

/** "{name} replaces the 14:00 candidate…", worded at render so an open toast follows the VI | EN pill. */
function BackupToastText({ id }: { id: string }) {
  const { cvs } = useGame()
  return <Tr get={(t) => t.offer.toastBackup(cvs.find((c) => c.id === id)?.name ?? "")} />
}
