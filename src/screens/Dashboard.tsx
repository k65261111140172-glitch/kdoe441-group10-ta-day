import { ChevronDown } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts"
import { FactChip, HypoBadge, OptionCard, QualityIcon } from "@/components/bits"
import { NextButton, StepShell, Task } from "@/components/StepShell"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { PLAN } from "@/content/company"
import { HM_REPLIES } from "@/content/crisis"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import { PHONE_TYPES } from "@/content/phone"
import { NAV_STEPS, type StageKey } from "@/content/steps"
import { EXPERT_NOTE } from "@/content/timeline"
import type { CompKey } from "@/content/types"
import type { CV } from "@/game/cvgen"
import { judgeCV, riskLabel, sourcingResult, type Outcome } from "@/game/engine"
import type { Session } from "@/game/session"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

export const SHORT: Record<CompKey, string> = {
  sourcing: "Sourcing",
  screening: "Screening",
  coordination: "Coordination",
  workforce: "Workforce",
  analytics: "Analytics",
  tech: "Technology",
  hmPartner: "HM Partner",
  branding: "Branding & CX",
  law: "Law & Data",
  comms: "Communication",
  rigor: "Rigor",
}

const chartConfig = {
  pct: { label: "Điểm năng lực (%)", color: "var(--brand-600)" },
} satisfies ChartConfig

const INTAKE_SHORT: Record<string, string> = {
  start: "thời điểm cần người",
  jdChange: "JD còn đúng không",
  band: "band lương",
  context: "bối cảnh công việc",
  vague: "câu chung chung",
  where: "nên đăng ở đâu",
}

type Q = "good" | "ok" | "bad"

/** One row per decision point: what the player did, and how it went. */
function timeline(s: Session, cvs: CV[], o: Outcome): { stage: StageKey; time: string; text: string; q: Q }[] {
  const rows: { stage: StageKey; time: string; text: string; q: Q }[] = []
  const asked = s.intake?.asked ?? []
  const keys = ["start", "jdChange"].filter((k) => asked.includes(k)).length
  rows.push({ stage: "intake", time: "09:00", text: `Hỏi ${asked.map((a) => INTAKE_SHORT[a]).join(", ")}.`, q: keys === 2 ? "good" : keys === 1 ? "ok" : "bad" })
  if (s.sourcing) {
    const r = sourcingResult(s.sourcing.alloc)
    const met = Object.values(r.criteria).filter(Boolean).length
    rows.push({
      stage: "sourcing",
      time: "10:30",
      text: `${r.channelsUsed} kênh, ${r.qualified} ứng viên phù hợp trên ${r.candidates}.`,
      q: met >= 4 ? "good" : met >= 2 ? "ok" : "bad",
    })
  }
  if (s.screening) {
    const ok = cvs.filter((c) => judgeCV(c, s.screening!.decisions[c.id]).decisionOk).length
    rows.push({ stage: "screening", time: "13:00", text: `Quyết định đúng ${ok}/6 CV.`, q: ok === 6 ? "good" : ok >= 4 ? "ok" : "bad" })
  }
  if (s.phone) {
    const types = s.phone.asked.map((t) => PHONE_TYPES.find((x) => x.id === t)?.typeLabel.toLowerCase()).join(", ")
    const bad = s.phone.asked.some((t) => t === "personal" || t === "leading")
    const verified = s.phone.asked.includes("behavioural") || s.phone.asked.includes("skill")
    rows.push({ stage: "phone", time: "14:00", text: `Hỏi ${types}.`, q: bad ? "bad" : verified ? "good" : "ok" })
  }
  if (s.crisis) {
    const r = HM_REPLIES.find((x) => x.id === s.crisis!.hmReply)
    rows.push({ stage: "crisis", time: "15:45", text: `${r?.label.split(":")[0]}.${s.crisis.timedOut ? " Hết giờ ở sự cố." : ""}`, q: r?.quality ?? "ok" })
  }
  if (s.offer) {
    rows.push({
      stage: "offer",
      time: "17:00",
      text: `Offer ${s.offer.salary.toFixed(1)} triệu, thử việc ${s.offer.probation} ngày, ${o.kpi.accepted ? "ứng viên nhận" : "ứng viên từ chối"}.`,
      q: o.kpi.accepted && !s.offer.overBand && s.offer.probation <= 60 ? "good" : o.kpi.accepted ? "ok" : "bad",
    })
  }
  return rows
}

export function Dashboard() {
  const { session, cvs, outcome, update, next, review } = useGame()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)
  const [open, setOpen] = useState<StageKey | null>(null)
  const [more, setMore] = useState(false)
  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 520px)").matches

  const toggle = (id: string) => {
    if (revealed || review) return
    setMetrics((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < REPORT_PICK ? [...m, id] : m))
  }

  if (!revealed || !outcome) {
    const primary = (
      <NextButton
        label="Gửi báo cáo cuối ngày"
        arrow={false}
        disabled={metrics.length !== REPORT_PICK}
        reason={`Chọn đủ ${REPORT_PICK} chỉ số (còn ${REPORT_PICK - metrics.length})`}
        onClick={() => {
          update({ report: { metrics } })
          setRevealed(true)
          window.scrollTo({ top: 0, behavior: "smooth" })
        }}
        data-submit
      />
    )
    const task = (
      <Task n={`Bước 1/2, đã chọn ${metrics.length}/${REPORT_PICK}`} done={metrics.length === REPORT_PICK}>
        Chọn {REPORT_PICK} con số anh Quân cần nhất.
      </Task>
    )
    return (
      <StepShell stage="dashboard" task={task} primary={primary}>
        <p className="mb-3 font-medium">Anh Quân, TA Lead: “Gửi anh 2 con số quan trọng nhất của hôm nay.”</p>
        <div className="grid gap-2 rounded-md border border-transparent p-1 sm:grid-cols-2" data-next-action={metrics.length < REPORT_PICK && !review ? "" : undefined}>
          {REPORT_METRICS.map((m) => (
            <OptionCard key={m.id} multi selected={metrics.includes(m.id)} disabled={!metrics.includes(m.id) && metrics.length >= REPORT_PICK} onToggle={() => toggle(m.id)}>
              {m.label}
            </OptionCard>
          ))}
        </div>
      </StepShell>
    )
  }

  const k = outcome.kpi
  const comps = outcome.comps.filter((c) => c.max > 0)
  const radarData = comps.map((c) => ({ comp: SHORT[c.key], pct: c.pct }))
  const strongest = comps.find((c) => c.key === outcome.strongest)
  const weakest = comps.find((c) => c.key === outcome.weakest)
  const plain = cvs.find((c) => c.archetype === "plain")!
  const buzz = cvs.find((c) => c.archetype === "buzzword")!
  const channels = Object.values(session?.sourcing?.alloc ?? {}).filter((v) => v > 0).length
  const fill = (s: string) =>
    s
      .replace("{channels}", String(channels))
      .replace("{plainName}", plain.name)
      .replace("{plainAts}", String(plain.ats))
      .replace("{buzzName}", buzz.name)
      .replace("{buzzAts}", String(buzz.ats))
      .replace("{offerResult}", k.accepted ? "ứng viên đã nhận offer" : "ứng viên đã từ chối offer")
  const goodReport = metrics.every((id) => REPORT_METRICS.find((m) => m.id === id)?.quality !== "bad")
  const rows = timeline(session!, cvs, outcome)

  const kpis = [
    { label: "Fulfillment rate", value: `${k.fulfillment}%`, target: `${k.filled}/${k.planned} vị trí ${PLAN.month}`, ok: k.fulfillment >= 100 },
    { label: "Time-to-fill dự kiến", value: `${k.leadTime} ngày`, target: `Mục tiêu ${PLAN.targetMin}–${PLAN.targetMax} ngày`, ok: k.leadTime <= PLAN.targetMax },
    { label: "Candidate experience", value: `${k.cx.toFixed(1)}/5`, target: "Mục tiêu từ 4,0", ok: k.cx >= 4 },
    { label: "Rủi ro nghỉ thử việc", value: riskLabel(k.risk), target: "Theo dõi 2 tháng đầu", ok: k.risk < 1 },
  ]

  return (
    <StepShell
      stage="dashboard"
      task={<Task n="Bước 2/2">Đọc 4 chỉ số và dòng thời gian (bấm từng dòng để so với TA có kinh nghiệm), rồi sang Suy ngẫm.</Task>}
      primary={<NextButton label="Sang phần Suy ngẫm" onClick={next} />}
      wide
    >
      <p className="mb-3">
        {goodReport ? "Báo cáo đúng trọng tâm: đây là những con số TA Lead quan tâm." : "Một số chỉ số bạn chọn chỉ cho đẹp, không cho biết đã tuyển được ai."}{" "}
        <HypoBadge>Số liệu giả định</HypoBadge>
      </p>

      <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((r) => (
          <div key={r.label} className={cn("rounded-lg border px-4 py-3", r.ok ? "bg-card" : "border-accent-200 bg-accent-50 text-accent-800")} data-kpi={r.ok ? "ok" : "miss"}>
            <dt className="text-sm font-medium">{r.label}</dt>
            <dd className="num mt-0.5 text-2xl font-semibold">{r.value}</dd>
            <dd className="flex items-center gap-1.5 text-[13px]">
              <QualityIcon q={r.ok} className="size-4" />
              {r.ok ? "Đạt" : "Chưa đạt"}, {r.target}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section aria-labelledby="tl-h">
          <h2 id="tl-h" className="mb-2 text-base">
            Dòng thời gian quyết định
          </h2>
          <ol className="divide-y rounded-lg border bg-card">
            {rows.map((r) => {
              const label = NAV_STEPS.find((n) => n.stage === r.stage)?.label ?? r.stage
              const isOpen = open === r.stage
              return (
                <li key={r.stage}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : r.stage)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-hover"
                    data-timeline={r.stage}
                  >
                    <span className="num w-11 shrink-0 pt-px text-sm font-semibold">{r.time}</span>
                    <QualityIcon q={r.q} className="mt-0.5 size-4" />
                    <span className="min-w-0 flex-1 text-sm leading-snug">
                      <span className="font-semibold">{label}.</span> {r.text}
                    </span>
                    <ChevronDown className={cn("mt-0.5 size-4 shrink-0 transition-transform duration-150", isOpen && "rotate-180")} aria-hidden />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="ml-[4.75rem] mr-4 border-l-2 border-primary pb-3 pl-3 text-sm">
                          <span className="font-semibold">So với TA có kinh nghiệm: </span>
                          {EXPERT_NOTE[r.stage]}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ol>
        </section>

        <section aria-labelledby="comp-h">
          <h2 id="comp-h" className="mb-2 text-base">
            Năng lực qua các lựa chọn
          </h2>
          <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[190px] w-full">
            <RadarChart data={radarData} outerRadius={narrow ? "52%" : "68%"}>
              <ChartTooltip content={<ChartTooltipContent />} />
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="comp" tick={{ fontSize: narrow ? 10 : 12, fill: "var(--gray-900)" }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="pct" fill="var(--brand-600)" fillOpacity={0.2} stroke="var(--brand-600)" strokeWidth={2} isAnimationActive={false} />
            </RadarChart>
          </ChartContainer>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {strongest && (
              <div className="border-l-2 border-primary pl-3">
                <dt className="font-medium">Mạnh nhất</dt>
                <dd className="font-semibold">
                  {strongest.name}, <span className="num">{strongest.pct}%</span>
                </dd>
              </div>
            )}
            {weakest && (
              <div className="border-l-2 border-gray-450 pl-3">
                <dt className="font-medium">Cần chuẩn bị nhất</dt>
                <dd className="font-semibold">
                  {weakest.name}, <span className="num">{weakest.pct}%</span>
                </dd>
              </div>
            )}
          </dl>
          <p className="mt-2 text-[13px]">Điểm chỉ phản ánh lựa chọn trong trò chơi, không phải đánh giá năng lực thật.</p>
        </section>
      </div>

      <button
        type="button"
        onClick={() => setMore(!more)}
        aria-expanded={more}
        aria-controls="dash-more"
        className="mt-5 inline-flex items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline"
      >
        {more ? "Thu gọn" : "Xem thêm: phễu tuyển dụng và tưởng rằng, thực tế"}
        <ChevronDown className={cn("size-4 transition-transform duration-150", more && "rotate-180")} aria-hidden />
      </button>
      {more && (
        <div id="dash-more" className="mt-3 grid gap-5 lg:grid-cols-2">
          <section aria-labelledby="funnel-h">
            <h2 id="funnel-h" className="mb-2 text-base">
              Conversion giữa các vòng
            </h2>
            <table className="num w-full rounded-lg border bg-card text-left text-sm">
              <thead className="border-b bg-subtle">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">
                    Vòng
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Số người
                  </th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">
                    Đi tiếp
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {outcome.funnel.map((f, i) => {
                  const prev = outcome.funnel[i - 1]?.value
                  return (
                    <tr key={f.stage}>
                      <th scope="row" className="px-4 py-1.5 font-medium">
                        {f.stage}
                      </th>
                      <td className="px-4 py-1.5 text-right">{f.value}</td>
                      <td className="px-4 py-1.5 text-right">{i > 0 && prev ? `${Math.round((f.value / prev) * 100)}%` : ""}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
          <section aria-labelledby="myth-h">
            <h2 id="myth-h" className="mb-2 text-base">
              Tưởng rằng và thực tế
            </h2>
            <ul className="divide-y rounded-lg border bg-card">
              {MYTHS.map((m) => (
                <li key={m.myth} className="space-y-1.5 p-3 text-sm">
                  <p>
                    <span className="font-semibold">Tưởng rằng:</span> {m.myth}
                  </p>
                  <p>
                    <span className="font-semibold">Hôm nay:</span> {fill(m.reality)}
                  </p>
                  <FactChip k={m.fact} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </StepShell>
  )
}
