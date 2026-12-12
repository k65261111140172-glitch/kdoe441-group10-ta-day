import { MailCheck, MailX } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar, SectionTitle, TermNote } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { BAND, PEOPLE, ROLE } from "@/content/company"
import {
  CANDIDATE_ASK,
  CANDIDATE_EMAIL,
  COMPETING_OFFER,
  DATA_OPTIONS,
  LEVER_PICK,
  LEVERS,
  PROBATION_OPTIONS,
  REJECTION_TEMPLATES,
} from "@/content/offer"
import { offerCandidates, offerScore } from "@/game/engine"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

const enter = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.2, ease: "easeOut" as const } }

export function Offer() {
  const { session, cvs, update, next, setClockExtra, review } = useGame()
  const saved = session?.offer
  const { offer: cand, reject: rej, backup } = offerCandidates(cvs, session!)
  const knewBand = session?.intake?.asked.includes("band")
  const [salary, setSalary] = useState(saved?.salary ?? 13)
  const [overBand, setOverBand] = useState(saved?.overBand ?? false)
  const [levers, setLevers] = useState<string[]>(saved?.levers ?? [])
  const [probation, setProbation] = useState(saved?.probation ?? 0)
  const [sent, setSent] = useState(!!saved)
  const [rejection, setRejection] = useState(saved?.rejection ?? "")
  const [data, setData] = useState(saved?.data ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  // the clock follows saved progress, so a reload never winds it back
  useEffect(() => {
    setClockExtra(sent ? 25 : 0)
  }, [sent, setClockExtra])
  const result = offerScore(salary, levers, overBand)
  const finalSalary = overBand ? CANDIDATE_ASK : salary
  const locked = sent || !!review

  const toggleLever = (id: string) => {
    if (locked) return
    setLevers((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < LEVER_PICK ? [...l, id] : l))
  }

  const sendOffer = () => {
    setSent(true)
  }
  const submit = () => {
    update({ offer: { salary: finalSalary, overBand, levers, probation, rejection, data } })
    setSubmitted(true)
    scrollToFeedback()
  }

  const leverLabels = levers.map((id) => LEVERS.find((l) => l.id === id)?.label).filter(Boolean)
  const tpl = REJECTION_TEMPLATES.find((t) => t.id === rejection)

  const primary = submitted ? (
    <NextButton label="Sang bước Tổng kết" onClick={next} />
  ) : sent ? (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {(!rejection || !data) && <span className="text-sm text-muted-foreground">Chọn nội dung email và cách xử lý dữ liệu</span>}
      <Button disabled={!rejection || !data} onClick={submit}>
        Gửi email từ chối
      </Button>
    </div>
  ) : (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {!probation && <span className="text-sm text-muted-foreground">Chọn thời gian thử việc</span>}
      <Button disabled={!probation} onClick={sendOffer}>
        Gửi offer cho {cand.name}
      </Button>
    </div>
  )

  return (
    <StepShell stage="offer" primary={primary}>
      {backup && (
        <p className="mb-4 rounded-md border border-accent-200 bg-accent-50 p-3 text-sm text-accent-700" role="note">
          Ứng viên bạn gọi lúc 14:00 không đi tiếp. Anh Quân (TA Lead) đã đưa {cand.name}, một hồ sơ đạt chuẩn trong pipeline, vào phỏng vấn
          thay (+2 ngày lead time).
        </p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Inbox */}
        <section className="rounded-lg border bg-card" aria-label="Hộp thư">
          <h2 className="border-b px-4 py-2.5 text-sm font-semibold">Hộp thư đến</h2>
          <article className="p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <PersonAvatar seed={`${cand.name} - Candidate`} bg="amber" name={cand.name} size={36} />
              <div className="min-w-0">
                <div className="font-semibold">{cand.name}</div>
                <div className="truncate text-sm text-muted-foreground">Re: Kết quả phỏng vấn {ROLE.title} · 16:52</div>
              </div>
            </div>
            <div className="space-y-2">
              {CANDIDATE_EMAIL(cand.name).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </article>
          <div className="space-y-3 border-t bg-subtle p-4">
            <div className="flex items-start gap-3">
              <PersonAvatar seed={PEOPLE.cb.seed} bg={PEOPLE.cb.bg} name={PEOPLE.cb.name} size={32} />
              <div className="text-sm">
                <div className="font-semibold">
                  {PEOPLE.cb.name} · {PEOPLE.cb.role}
                </div>
                Band đã duyệt:{" "}
                <span className="num font-semibold">
                  {BAND.min}–{BAND.max} triệu
                </span>{" "}
                gross/tháng. Vượt band cần xin lại văn phòng khu vực.
                {!knewBand && <div className="mt-1 text-accent-700">Bạn chưa hỏi band lúc intake, nên đến 16:50 mới biết con số này.</div>}
              </div>
            </div>
            {!knewBand && <TermNote k="band" />}
            <HypoBadge>Lương, band, offer cạnh tranh: giả định</HypoBadge>
          </div>
        </section>

        {/* Composer */}
        <section className="rounded-lg border bg-card" aria-label="Soạn offer">
          <h2 className="border-b px-4 py-2.5 text-sm font-semibold">Thư mời nhận việc (offer)</h2>
          <div className="space-y-6 p-4 sm:p-5">
            <dl className="grid gap-1 text-sm">
              <div>
                <dt className="inline text-muted-foreground">Đến: </dt>
                <dd className="inline">{cand.name}</dd>
              </div>
              <div>
                <dt className="inline text-muted-foreground">Tiêu đề: </dt>
                <dd className="inline">Offer – {ROLE.title} – Lumora Việt Nam</dd>
              </div>
            </dl>

            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="font-semibold">Lương gross/tháng</span>
                <span className="num text-xl font-semibold">{finalSalary.toFixed(1)} tr</span>
              </div>
              <Slider
                value={[salary]}
                min={BAND.min}
                max={BAND.max}
                step={BAND.step}
                disabled={locked || overBand}
                onValueChange={([v]) => setSalary(v)}
                aria-label="Mức lương đề xuất"
              />
              <div className="num mt-1 flex justify-between whitespace-nowrap text-sm text-muted-foreground">
                <span>{BAND.min} tr</span>
                <span>{BAND.max} tr</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Offer cạnh tranh: <span className="num">{COMPETING_OFFER}</span> tr · Ứng viên mong muốn: <span className="num">{CANDIDATE_ASK}</span> tr
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={overBand}
                  disabled={locked}
                  onChange={(e) => setOverBand(e.target.checked)}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span>Đề xuất vượt band: trả đúng {CANDIDATE_ASK} triệu (phải xin phê duyệt)</span>
              </label>
            </div>

            <div>
              <SectionTitle
                className="mb-2"
                aside={
                  <span className="num">
                    tối đa {LEVER_PICK} · {levers.length}/{LEVER_PICK}
                  </span>
                }
              >
                <span className="text-base">Điều kiện ngoài lương</span>
              </SectionTitle>
              <div className="grid gap-2">
                {LEVERS.map((l) => (
                  <OptionCard
                    key={l.id}
                    multi
                    selected={levers.includes(l.id)}
                    disabled={locked || (!levers.includes(l.id) && levers.length >= LEVER_PICK)}
                    onToggle={() => toggleLever(l.id)}
                    result={sent && levers.includes(l.id) ? l.quality : undefined}
                    why={l.why}
                  >
                    {l.label}
                  </OptionCard>
                ))}
              </div>
            </div>

            <div>
              <span className="font-semibold" id="prob">
                Thời gian thử việc
              </span>
              <TermNote k="probation" className="mt-0.5" />
              <div className="mt-2 flex gap-2" role="radiogroup" aria-labelledby="prob">
                {PROBATION_OPTIONS.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    role="radio"
                    aria-checked={probation === p.days}
                    disabled={locked}
                    onClick={() => setProbation(p.days)}
                    className={cn(
                      "num h-10 flex-1 rounded-md border border-input bg-card font-medium transition-colors enabled:hover:bg-hover disabled:cursor-not-allowed",
                      probation === p.days && "border-primary bg-selected text-foreground enabled:hover:bg-selected",
                      sent && probation === p.days && !p.legal && "border-danger-600 bg-danger-50 text-danger-700",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-md border bg-subtle p-3 text-sm">
              <div className="mb-1 text-sm font-medium text-muted-foreground">Xem trước</div>
              <span className="num font-semibold">{finalSalary.toFixed(1)} triệu</span> gross/tháng · thử việc{" "}
              {probation ? <span className="num">{probation} ngày</span> : "…"} · <span className="num">{leverLabels.length}</span> điều kiện ngoài lương · bắt đầu trong vòng 30 ngày
            </div>
          </div>
        </section>
      </div>

      {sent && (
        <motion.div {...enter} className="mt-6 flex gap-3 rounded-lg border bg-card p-4" role="status">
          {result.accepted ? (
            <MailCheck className="size-5 shrink-0 text-success" aria-hidden />
          ) : (
            <MailX className="size-5 shrink-0 text-destructive" aria-hidden />
          )}
          <div>
            <div className="font-semibold">
              {cand.name} · 17:40 · {result.accepted ? "nhận offer" : "từ chối offer"}
            </div>
            {result.accepted
              ? `“Em cảm ơn chị. Em xin nhận offer và sẽ bắt đầu trong vòng 30 ngày ạ.”`
              : `“Em cảm ơn chị nhiều. Sau khi cân nhắc, em quyết định nhận offer bên kia vì phù hợp hơn với mong muốn của em ạ.”`}
            {overBand && (
              <div className="mt-1 text-sm text-accent-700">
                Lưu ý: vượt band nên phải chờ phê duyệt của văn phòng khu vực (+3 ngày), và tạo chênh lệch với đồng nghiệp cùng cấp.
              </div>
            )}
          </div>
        </motion.div>
      )}

      {sent && (
        <motion.section {...enter} className="mt-6 rounded-lg border bg-card">
          <h2 className="border-b px-4 py-2.5 text-sm font-semibold">Email kết quả gửi {rej.name} (ứng viên không được chọn)</h2>
          <div className="space-y-6 p-4 sm:p-5">
            <div>
              <h3 className="mb-2 font-semibold">Chọn nội dung email</h3>
              <div className="grid gap-2" role="radiogroup">
                {REJECTION_TEMPLATES.map((t) => (
                  <OptionCard
                    key={t.id}
                    selected={rejection === t.id}
                    disabled={submitted}
                    onToggle={() => setRejection(t.id)}
                    result={submitted && rejection === t.id ? t.quality : undefined}
                    why={t.why}
                  >
                    {t.label}
                  </OptionCard>
                ))}
              </div>
              {tpl && <p className="mt-3 rounded-md border bg-subtle p-3 text-sm">{tpl.body}</p>}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Dữ liệu cá nhân của ứng viên không trúng tuyển</h3>
              <div className="grid gap-2" role="radiogroup">
                {DATA_OPTIONS.map((d) => (
                  <OptionCard
                    key={d.id}
                    selected={data === d.id}
                    disabled={submitted}
                    onToggle={() => setData(d.id)}
                    result={submitted && data === d.id ? d.quality : undefined}
                    why={d.why}
                  >
                    {d.label}
                  </OptionCard>
                ))}
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {submitted && (
        <FeedbackPanel
          headline={result.accepted ? "Offer được nhận, headcount +1" : "Offer bị từ chối, chuyện thường gặp"}
          output={
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Offer: <span className="num">{finalSalary.toFixed(1)}</span> triệu{overBand ? " (vượt band)" : " (trong band)"}, thử việc{" "}
                <span className="num">{probation}</span> ngày
              </li>
              <li>Kết quả: {result.accepted ? "ứng viên nhận offer" : "ứng viên từ chối"}</li>
            </ul>
          }
          criteria={[
            { label: "Giữ offer trong band đã duyệt", met: !overBand },
            {
              label: "Thuyết phục bằng điều ứng viên quan tâm, không chỉ bằng tiền",
              met: levers.filter((id) => LEVERS.find((l) => l.id === id)?.quality === "good").length >= 1,
              note: "Ứng viên nói rõ: học nghiệp vụ và lộ trình phát triển.",
            },
            { label: "Không gây áp lực để ứng viên quyết định vội", met: !levers.includes("pressure") },
            {
              label: "Thời gian thử việc đúng luật",
              met: probation <= 60,
              note: probation > 60 ? "90 ngày vượt mức tối đa 60 ngày cho công việc yêu cầu trình độ cao đẳng trở lên." : undefined,
            },
            { label: "Từ chối tôn trọng, không “ghosting”", met: rejection === "respectful" },
            { label: "Xử lý dữ liệu ứng viên đúng luật", met: data === "consent" || data === "delete" },
          ]}
          facts={["offersDeclined", "probationMax", "dataDelete"]}
        />
      )}
    </StepShell>
  )
}
