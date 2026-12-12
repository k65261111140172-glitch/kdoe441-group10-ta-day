import { motion } from "motion/react"
import { useState } from "react"
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts"
import { FactChip, HypoBadge, OptionCard, SectionTitle, TermNote } from "@/components/bits"
import { NextButton, StepShell } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { PLAN } from "@/content/company"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import type { CompKey } from "@/content/types"
import { riskLabel } from "@/game/engine"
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

export function Dashboard() {
  const { session, cvs, outcome, update, next, review } = useGame()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)
  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 520px)").matches

  const toggle = (id: string) => {
    if (revealed || review) return
    setMetrics((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < REPORT_PICK ? [...m, id] : m))
  }

  if (!revealed || !outcome) {
    const primary = (
      <div className="flex flex-wrap items-center justify-end gap-3">
        {metrics.length !== REPORT_PICK && <span className="text-sm text-muted-foreground">Chọn đủ {REPORT_PICK} chỉ số</span>}
        <Button
          disabled={metrics.length !== REPORT_PICK}
          onClick={() => {
            update({ report: { metrics } })
            setRevealed(true)
            window.scrollTo({ top: 0, behavior: "smooth" })
          }}
        >
          Gửi báo cáo cuối ngày
        </Button>
      </div>
    )
    return (
      <StepShell stage="dashboard" primary={primary}>
        <section>
          <SectionTitle aside={<span className="num">{metrics.length}/{REPORT_PICK}</span>}>
            Anh Quân (TA Lead): “Gửi anh 2 con số quan trọng nhất của hôm nay.”
          </SectionTitle>
          <div className="mb-4 space-y-1.5">
            <TermNote k="fulfillment" />
            <TermNote k="conversion" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {REPORT_METRICS.map((m) => (
              <OptionCard
                key={m.id}
                multi
                selected={metrics.includes(m.id)}
                disabled={!metrics.includes(m.id) && metrics.length >= REPORT_PICK}
                onToggle={() => toggle(m.id)}
              >
                {m.label}
              </OptionCard>
            ))}
          </div>
        </section>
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
  const leadOk = k.leadTime <= PLAN.targetMax
  const goodReport = metrics.every((id) => REPORT_METRICS.find((m) => m.id === id)?.quality !== "bad")

  const kpis: { label: string; value: string; target: string; ok: boolean }[] = [
    { label: "Fulfillment rate", value: `${k.fulfillment}%`, target: `${k.filled}/${k.planned} vị trí so với kế hoạch ${PLAN.month}`, ok: k.fulfillment >= 100 },
    {
      label: "Time-to-fill dự kiến",
      value: `${k.leadTime} ngày`,
      target: `Mục tiêu ${PLAN.targetMin}–${PLAN.targetMax} ngày cho vị trí staff`,
      ok: leadOk,
    },
    { label: "Candidate experience", value: `${k.cx.toFixed(1)} / 5`, target: "Từ cách bạn đối xử với ứng viên, mục tiêu từ 4,0", ok: k.cx >= 4 },
    { label: "Rủi ro nghỉ trong thử việc", value: riskLabel(k.risk), target: "TA theo dõi 2 tháng thử việc đầu tiên", ok: k.risk < 1 },
  ]
  const maxFunnel = Math.max(1, ...outcome.funnel.map((f) => f.value))

  return (
    <StepShell stage="dashboard" primary={<NextButton label="Sang phần Suy ngẫm" onClick={next} />}>
      <section className="mb-8 max-w-3xl">
        <div>
          <h2 className="text-xl font-semibold">Bạn đã đi hết một ngày làm TA</h2>
          <p className="mt-1 text-muted-foreground">
            Báo cáo của bạn gồm: {metrics.map((id) => REPORT_METRICS.find((m) => m.id === id)?.label).join(" và ")}.
            {goodReport
              ? " Đúng trọng tâm: đây là những con số TA Lead quan tâm."
              : " Một số chỉ số bạn chọn chỉ “cho đẹp”, không cho biết đã tuyển được ai."}
          </p>
          <HypoBadge className="mt-2">Mọi con số trên dashboard là dữ liệu giả định</HypoBadge>
        </div>
      </section>

      {/* KPI table */}
      <section className="mb-8">
        <SectionTitle>KPI cuối ngày</SectionTitle>
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-subtle text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Chỉ số</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Kết quả</th>
                <th scope="col" className="hidden px-4 py-2 font-medium sm:table-cell">Mục tiêu / cách tính</th>
                <th scope="col" className="px-4 py-2 font-medium">Đánh giá</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {kpis.map((r) => (
                <tr key={r.label}>
                  <th scope="row" className="px-4 py-2.5 font-medium">
                    {r.label}
                    <div className="font-normal text-muted-foreground sm:hidden">{r.target}</div>
                  </th>
                  <td className="num whitespace-nowrap px-4 py-2.5 text-right text-base font-semibold">{r.value}</td>
                  <td className="hidden px-4 py-2.5 text-muted-foreground sm:table-cell">{r.target}</td>
                  <td className={cn("whitespace-nowrap px-4 py-2.5", r.ok ? "text-success" : "text-danger-600")}>{r.ok ? "Đạt" : "Chưa đạt"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mb-8 grid gap-8 lg:grid-cols-2">
        {/* Funnel table */}
        <section>
          <SectionTitle>Conversion giữa các vòng</SectionTitle>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-subtle text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Vòng</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Số người</th>
                  <th scope="col" className="px-4 py-2 text-right font-medium">Đi tiếp</th>
                  <th scope="col" className="w-1/3 px-4 py-2"><span className="sr-only">Biểu đồ</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {outcome.funnel.map((f, i) => {
                  const prev = outcome.funnel[i - 1]?.value
                  const conv = i === 0 ? "—" : prev ? `${Math.round((f.value / prev) * 100)}%` : "—"
                  return (
                    <tr key={f.stage}>
                      <th scope="row" className="px-4 py-2 font-medium">{f.stage}</th>
                      <td className="num px-4 py-2 text-right">{f.value}</td>
                      <td className="num px-4 py-2 text-right text-muted-foreground">{conv}</td>
                      <td className="px-4 py-2" aria-hidden>
                        <div className="h-2 rounded-sm bg-muted">
                          <div className="h-full rounded-sm bg-primary" style={{ width: `${(f.value / maxFunnel) * 100}%` }} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Competencies */}
        <section>
          <SectionTitle>Bảng năng lực</SectionTitle>
          <p className="-mt-2 mb-2 text-sm text-muted-foreground">Dựa trên các lựa chọn của bạn trong 7 bước</p>
          <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[300px] w-full">
            <RadarChart data={radarData} outerRadius={narrow ? "52%" : "70%"}>
              <ChartTooltip content={<ChartTooltipContent />} />
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="comp" tick={{ fontSize: narrow ? 10 : 11, fill: "var(--text-secondary)" }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="pct" fill="var(--brand-600)" fillOpacity={0.2} stroke="var(--brand-600)" strokeWidth={2} isAnimationActive={false} />
            </RadarChart>
          </ChartContainer>
        </section>
      </div>

      <section className="mb-8">
        <dl className="mb-4 grid gap-4 sm:grid-cols-2">
          {strongest && (
            <div className="border-l-2 border-primary pl-3">
              <dt className="text-sm font-medium text-muted-foreground">{strongest.pct >= 50 ? "Mạnh nhất" : "Tốt nhất trong các năng lực"}</dt>
              <dd className="font-semibold">{strongest.name}</dd>
              <dd className="text-sm text-muted-foreground">
                {strongest.vi} · <span className="num">{strongest.pct}%</span>
              </dd>
            </div>
          )}
          {weakest && (
            <div className="border-l-2 border-gray-400 pl-3">
              <dt className="text-sm font-medium text-muted-foreground">Cần chuẩn bị nhất</dt>
              <dd className="font-semibold">{weakest.name}</dd>
              <dd className="text-sm text-muted-foreground">
                {weakest.vi} · <span className="num">{weakest.pct}%</span>
              </dd>
            </div>
          )}
        </dl>
        <ul className="divide-y rounded-lg border bg-card">
          {[...comps]
            .sort((a, b) => b.pct - a.pct)
            .map((c) => (
              <li key={c.key} className="grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-x-4 px-4 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_3.5rem]">
                <span className="min-w-0 truncate text-sm font-medium" title={c.name}>
                  {c.name}
                </span>
                <div className="hidden h-2 rounded-sm bg-muted sm:block" aria-hidden>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${c.pct}%` }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className={cn("h-full rounded-sm", c.key === outcome.weakest ? "bg-gray-400" : "bg-primary")}
                  />
                </div>
                <span className="num text-right text-sm font-semibold">{c.pct}%</span>
              </li>
            ))}
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">
          Điểm chỉ phản ánh các lựa chọn trong trò chơi, không phải đánh giá năng lực thật hay dự đoán nghề nghiệp.
        </p>
      </section>

      <section>
        <SectionTitle>Tưởng rằng và thực tế</SectionTitle>
        <ul className="divide-y rounded-lg border bg-card">
          {MYTHS.map((m) => (
            <li key={m.myth} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:gap-6">
              <div>
                <div className="text-sm text-muted-foreground">Tưởng rằng</div>
                <p className="font-semibold">{m.myth}</p>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Thực tế hôm nay</div>
                <p>{fill(m.reality)}</p>
              </div>
              <FactChip k={m.fact} />
            </li>
          ))}
        </ul>
      </section>
    </StepShell>
  )
}
