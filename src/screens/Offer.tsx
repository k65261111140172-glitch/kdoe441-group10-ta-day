import { Inbox, Mail, MailCheck, MailX, Paperclip, Send } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { HypoBadge, OptionCard, PersonAvatar } from "@/components/bits"
import { FeedbackPanel, StepShell, scrollToFeedback } from "@/components/StepShell"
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

export function Offer() {
  const { session, cvs, update, next, setClockExtra } = useGame()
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
  const result = offerScore(salary, levers, overBand)
  const finalSalary = overBand ? CANDIDATE_ASK : salary

  const toggleLever = (id: string) => {
    if (sent) return
    setLevers((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < LEVER_PICK ? [...l, id] : l))
  }

  const sendOffer = () => {
    setSent(true)
    setClockExtra(25)
  }
  const submit = () => {
    update({ offer: { salary: finalSalary, overBand, levers, probation, rejection, data } })
    setSubmitted(true)
    scrollToFeedback()
  }

  const leverLabels = levers.map((id) => LEVERS.find((l) => l.id === id)?.label).filter(Boolean)
  const tpl = REJECTION_TEMPLATES.find((t) => t.id === rejection)

  return (
    <StepShell stage="offer">
      {backup && (
        <p className="mb-4 rounded-lg bg-highlight-soft/70 p-3 text-sm text-highlight-foreground">
          Ứng viên bạn gọi lúc 14:00 không đi tiếp. Anh Quân (TA Lead) đã đưa {cand.name} — một hồ sơ đạt chuẩn trong pipeline — vào
          phỏng vấn thay (+2 ngày lead time).
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Inbox */}
        <section className="overflow-hidden rounded-xl border bg-card shadow-soft" aria-label="Hộp thư">
          <div className="flex items-center gap-2 border-b bg-stone-50 px-4 py-2.5 text-sm font-medium">
            <Inbox className="size-4 text-primary" /> Hộp thư đến
          </div>
          <article className="p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <PersonAvatar seed={`${cand.name} - Candidate`} bg="amber" name={cand.name} size={40} />
              <div className="min-w-0">
                <div className="font-semibold">{cand.name}</div>
                <div className="truncate text-xs text-muted-foreground">Re: Kết quả phỏng vấn {ROLE.title} · 16:52</div>
              </div>
            </div>
            <div className="space-y-2 text-[15px]">
              {CANDIDATE_EMAIL(cand.name).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </article>
          <div className="space-y-3 border-t bg-stone-50/60 p-4">
            <div className="flex items-start gap-3 rounded-lg bg-white p-3 ring-1 ring-stone-200">
              <PersonAvatar seed={PEOPLE.cb.seed} bg={PEOPLE.cb.bg} name={PEOPLE.cb.name} size={32} />
              <div className="text-sm">
                <div className="font-semibold">
                  {PEOPLE.cb.name} · {PEOPLE.cb.role}
                </div>
                Band đã duyệt: <strong className="num">{BAND.min}–{BAND.max} triệu</strong> gross/tháng. Vượt band cần xin lại văn phòng khu vực.
                {!knewBand && <div className="mt-1 text-xs text-highlight-foreground">Bạn chưa hỏi band lúc intake, nên đến 16:50 mới biết con số này.</div>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <HypoBadge>Lương, band, offer cạnh tranh: giả định</HypoBadge>
            </div>
          </div>
        </section>

        {/* Composer */}
        <section className="overflow-hidden rounded-xl border bg-card shadow-lifted" aria-label="Soạn offer">
          <div className="flex items-center gap-2 border-b bg-white px-4 py-2.5 text-sm font-medium">
            <Mail className="size-4 text-primary" /> Thư mời nhận việc (Offer)
          </div>
          <div className="space-y-5 p-4 sm:p-5">
            <div className="grid gap-1 text-sm">
              <div><span className="text-muted-foreground">Đến:</span> {cand.name}</div>
              <div><span className="text-muted-foreground">Tiêu đề:</span> Offer – {ROLE.title} – Lumora Việt Nam</div>
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[15px] font-semibold">Lương gross/tháng</span>
                <span className="num text-2xl font-semibold text-primary">{finalSalary.toFixed(1)} tr</span>
              </div>
              <Slider
                value={[salary]}
                min={BAND.min}
                max={BAND.max}
                step={BAND.step}
                disabled={sent || overBand}
                onValueChange={([v]) => setSalary(v)}
                aria-label="Mức lương đề xuất"
              />
              <div className="num mt-1 flex justify-between whitespace-nowrap text-xs text-muted-foreground">
                <span>{BAND.min} tr</span>
                <span>{BAND.max} tr</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Offer cạnh tranh: <span className="num">{COMPETING_OFFER}</span> tr · Ứng viên mong muốn: <span className="num">{CANDIDATE_ASK}</span> tr
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={overBand}
                  disabled={sent}
                  onChange={(e) => setOverBand(e.target.checked)}
                  className="mt-0.5 size-4 accent-[#0f766e]"
                />
                <span>Đề xuất vượt band: trả đúng {CANDIDATE_ASK} triệu (phải xin phê duyệt)</span>
              </label>
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[15px] font-semibold">Điều kiện ngoài lương</span>
                <span className="num text-sm text-muted-foreground">tối đa {LEVER_PICK} · {levers.length}/{LEVER_PICK}</span>
              </div>
              <div className="grid gap-2">
                {LEVERS.map((l) => (
                  <OptionCard
                    key={l.id}
                    multi
                    selected={levers.includes(l.id)}
                    disabled={sent || (!levers.includes(l.id) && levers.length >= LEVER_PICK)}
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
              <span className="text-[15px] font-semibold" id="prob">Thời gian thử việc</span>
              <div className="mt-2 flex gap-2" role="radiogroup" aria-labelledby="prob">
                {PROBATION_OPTIONS.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    role="radio"
                    aria-checked={probation === p.days}
                    disabled={sent}
                    onClick={() => setProbation(p.days)}
                    className={cn(
                      "num h-11 flex-1 rounded-lg border text-[15px] font-medium transition-colors hover:border-primary",
                      probation === p.days ? "border-primary bg-primary text-white" : "bg-white",
                      sent && probation === p.days && !p.legal && "border-destructive bg-destructive",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border bg-stone-50 p-3 text-sm text-stone-700">
              <div className="mb-1 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Paperclip className="size-3.5" /> Xem trước
              </div>
              Chào {cand.name}, Lumora Việt Nam trân trọng mời bạn vào vị trí {ROLE.title} với mức lương{" "}
              <strong className="num">{finalSalary.toFixed(1)} triệu</strong> gross/tháng
              {leverLabels.length > 0 && <>, kèm: {leverLabels.join("; ").toLowerCase()}</>}. Thời gian thử việc:{" "}
              {probation ? <span className="num">{probation} ngày</span> : "…"}. Ngày bắt đầu dự kiến: trong vòng 30 ngày.
            </div>

            {!sent && (
              <div className="flex justify-end">
                <Button size="lg" disabled={!probation} onClick={sendOffer} className="gap-2">
                  <Send className="size-4" /> Gửi offer
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>

      {sent && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "mt-6 flex gap-3 rounded-xl border-2 bg-white p-4 shadow-lifted",
            result.accepted ? "border-primary/40" : "border-destructive/40",
          )}
          role="status"
        >
          {result.accepted ? <MailCheck className="size-6 shrink-0 text-primary" /> : <MailX className="size-6 shrink-0 text-destructive" />}
          <div className="text-[15px]">
            <div className="font-semibold">{cand.name} · 17:40</div>
            {result.accepted
              ? `“Em cảm ơn chị! Em xin nhận offer và sẽ bắt đầu trong vòng 30 ngày ạ.”`
              : `“Em cảm ơn chị nhiều. Sau khi cân nhắc, em quyết định nhận offer bên kia vì phù hợp hơn với mong muốn của em ạ.”`}
            {overBand && (
              <div className="mt-1 text-sm text-highlight-foreground">
                Lưu ý: vượt band nên phải chờ phê duyệt của văn phòng khu vực (+3 ngày), và tạo chênh lệch với đồng nghiệp cùng cấp.
              </div>
            )}
          </div>
        </motion.div>
      )}

      {sent && (
        <section className="mt-6 overflow-hidden rounded-xl border bg-card shadow-soft">
          <div className="flex items-center gap-2 border-b bg-white px-4 py-2.5 text-sm font-medium">
            <Mail className="size-4 text-primary" /> Email kết quả gửi {rej.name} (ứng viên không được chọn)
          </div>
          <div className="space-y-5 p-4 sm:p-5">
            <div>
              <h2 className="mb-2 text-[15px] font-semibold">Chọn nội dung email</h2>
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
              {tpl && <p className="mt-3 rounded-lg border bg-stone-50 p-3 text-sm text-stone-700">{tpl.body}</p>}
            </div>
            <div>
              <h2 className="mb-2 text-[15px] font-semibold">Dữ liệu cá nhân của ứng viên không trúng tuyển</h2>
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
            {!submitted && (
              <div className="flex justify-end">
                <Button size="lg" disabled={!rejection || !data} onClick={submit} className="gap-2">
                  <Send className="size-4" /> Gửi & lưu quyết định
                </Button>
              </div>
            )}
          </div>
        </section>
      )}

      {submitted && (
        <FeedbackPanel
          headline={result.accepted ? "Offer được nhận — headcount +1" : "Offer bị từ chối — chuyện rất thường gặp"}
          output={
            <ul className="space-y-1.5 text-[15px]">
              <li>• Offer: <span className="num">{finalSalary.toFixed(1)}</span> triệu{overBand ? " (vượt band)" : " (trong band)"}, thử việc <span className="num">{probation}</span> ngày</li>
              <li>• Ngoài lương: <span className="num">{leverLabels.length}</span> điều kiện</li>
              <li>• Kết quả: {result.accepted ? "ứng viên nhận offer" : "ứng viên từ chối"}</li>
              <li>• Thư từ chối và xử lý dữ liệu: như bạn đã chọn ở trên</li>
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
          onContinue={next}
          continueLabel="Sang 17:45 · Báo cáo cuối ngày"
        />
      )}
    </StepShell>
  )
}
