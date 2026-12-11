import { ArrowRight, CalendarClock, Gauge, ShieldAlert, Sparkles, Star, Target, TrendingDown, TrendingUp } from "lucide-react"
import { animate, motion, useMotionValue, useTransform } from "motion/react"
import { useEffect, useState } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, XAxis, YAxis } from "recharts"
import success from "@/assets/illustrations/undraw_success_288d.svg"
import { CourseLabel, FactChip, HypoBadge, OptionCard } from "@/components/bits"
import { StepShell } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { PLAN } from "@/content/company"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import { COURSE_LABELS } from "@/content/steps"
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
  pct: { label: "Điểm năng lực (%)", color: "var(--chart-1)" },
  value: { label: "Số lượng", color: "var(--chart-1)" },
} satisfies ChartConfig

export function Dashboard() {
  const { session, cvs, outcome, update, next } = useGame()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)
  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 520px)").matches

  const toggle = (id: string) => {
    if (revealed) return
    setMetrics((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < REPORT_PICK ? [...m, id] : m))
  }

  if (!revealed || !outcome) {
    return (
      <StepShell stage="dashboard">
        <section className="rounded-xl border bg-card p-4 shadow-lifted sm:p-5">
          <h2 className="text-lg">Anh Quân (TA Lead): “Gửi anh 2 con số quan trọng nhất của hôm nay nhé.”</h2>
          <p className="mb-4 text-sm text-muted-foreground">Chọn {REPORT_PICK} chỉ số đưa vào báo cáo cuối ngày.</p>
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
          <div className="mt-4 flex justify-end">
            <Button
              size="lg"
              disabled={metrics.length !== REPORT_PICK}
              onClick={() => {
                update({ report: { metrics } })
                setRevealed(true)
                window.scrollTo({ top: 0, behavior: "smooth" })
              }}
              className="gap-2"
            >
              Gửi báo cáo & xem dashboard <ArrowRight className="size-4" />
            </Button>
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

  return (
    <StepShell stage="dashboard">
      <div className="mb-6 flex flex-col items-center gap-6 rounded-xl border bg-gradient-to-br from-teal-50 via-white to-amber-50/60 p-5 shadow-soft sm:flex-row sm:p-6">
        <img src={success} alt="" className="w-40 shrink-0 sm:w-48" />
        <div>
          <CourseLabel>{COURSE_LABELS.output}</CourseLabel>
          <h2 className="mt-1 text-2xl">Bạn đã đi hết một ngày làm TA</h2>
          <p className="mt-1 text-muted-foreground">
            Báo cáo của bạn gồm: {metrics.map((id) => REPORT_METRICS.find((m) => m.id === id)?.label).join(" và ")}.
            {metrics.every((id) => REPORT_METRICS.find((m) => m.id === id)?.quality !== "bad")
              ? " Đúng trọng tâm — đây là những con số TA Lead quan tâm."
              : " Lưu ý: một số chỉ số bạn chọn chỉ “cho đẹp”, không cho biết đã tuyển được ai."}
          </p>
          <HypoBadge className="mt-2">Mọi con số trên dashboard là dữ liệu giả định</HypoBadge>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard icon={<Target className="size-4" />} label="Fulfillment rate" sub={`${k.filled}/${k.planned} vị trí so với kế hoạch ${PLAN.month}`}>
          <CountUp to={k.fulfillment} suffix="%" />
          <Progress value={k.fulfillment} className="mt-3 h-2" />
        </KpiCard>
        <KpiCard icon={<CalendarClock className="size-4" />} label="Time-to-fill dự kiến" sub={`Mục tiêu ${PLAN.targetMin}–${PLAN.targetMax} ngày cho vị trí staff`} warn={!leadOk}>
          <CountUp to={k.leadTime} suffix=" ngày" />
          <LeadBar value={k.leadTime} />
        </KpiCard>
        <KpiCard icon={<Star className="size-4" />} label="Trải nghiệm ứng viên" sub="Thang 1–5, từ cách bạn đối xử với ứng viên">
          <CountUp to={k.cx} decimals={1} suffix=" / 5" />
          <div className="mt-3 flex gap-1" aria-hidden>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} className={cn("size-4", n <= Math.round(k.cx) ? "fill-highlight text-highlight" : "text-stone-300")} />
            ))}
          </div>
        </KpiCard>
        <KpiCard icon={<ShieldAlert className="size-4" />} label="Rủi ro nghỉ trong thử việc" sub="TA theo dõi 2 tháng thử việc đầu tiên" warn={k.risk >= 1}>
          <div className="text-2xl font-semibold sm:text-3xl">{riskLabel(k.risk)}</div>
        </KpiCard>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-1 flex items-center gap-2 text-lg"><Gauge className="size-5 text-primary" /> Stage conversion</h2>
          <p className="mb-3 text-sm text-muted-foreground">Phễu tuyển dụng của bạn hôm nay</p>
          <ChartContainer config={chartConfig} className="aspect-auto h-[280px] w-full">
            <BarChart data={outcome.funnel} layout="vertical" margin={{ left: 8, right: 36 }}>
              <CartesianGrid horizontal={false} />
              <YAxis dataKey="stage" type="category" width={96} tickLine={false} axisLine={false} className="text-xs" />
              <XAxis type="number" hide />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="value" fill="var(--chart-1)" radius={6} isAnimationActive={false}>
                <LabelList dataKey="value" position="right" className="fill-foreground num" fontSize={12} />
              </Bar>
            </BarChart>
          </ChartContainer>
          <p className="text-xs text-muted-foreground">
            Pipeline → Shortlist: <span className="num">{k.pipeline ? Math.round((k.shortlisted / k.pipeline) * 100) : 0}%</span> · Offer → Nhận:{" "}
            <span className="num">{k.accepted ? 100 : 0}%</span>
          </p>
        </section>

        <section className="rounded-xl border bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-1 flex items-center gap-2 text-lg"><Sparkles className="size-5 text-primary" /> Bảng năng lực</h2>
          <p className="mb-1 text-sm text-muted-foreground">Dựa trên các lựa chọn của bạn trong 7 bước</p>
          <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[320px] w-full">
            <RadarChart data={radarData} outerRadius={narrow ? "52%" : "70%"}>
              <ChartTooltip content={<ChartTooltipContent />} />
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="comp" tick={{ fontSize: narrow ? 10 : 11, fill: "var(--muted-foreground)" }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="pct" fill="var(--chart-1)" fillOpacity={0.28} stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 3, fill: "var(--chart-2)", fillOpacity: 1 }} />
            </RadarChart>
          </ChartContainer>
        </section>
      </div>

      <section className="mt-6 rounded-xl border bg-card p-4 shadow-soft sm:p-5">
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {strongest && (
            <div className="flex gap-3 rounded-lg bg-secondary p-3">
              <TrendingUp className="size-5 shrink-0 text-primary" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-primary">{strongest.pct >= 50 ? "Mạnh nhất" : "Tốt nhất trong các năng lực"}</div>
                <div className="font-semibold">{strongest.name}</div>
                <div className="text-sm text-muted-foreground">{strongest.vi} · <span className="num">{strongest.pct}%</span></div>
              </div>
            </div>
          )}
          {weakest && (
            <div className="flex gap-3 rounded-lg bg-highlight-soft/70 p-3">
              <TrendingDown className="size-5 shrink-0 text-highlight-foreground" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-highlight-foreground">Cần chuẩn bị nhất</div>
                <div className="font-semibold">{weakest.name}</div>
                <div className="text-sm text-muted-foreground">{weakest.vi} · <span className="num">{weakest.pct}%</span></div>
              </div>
            </div>
          )}
        </div>
        <ul className="grid gap-x-8 gap-y-2.5 md:grid-cols-2">
          {[...comps].sort((a, b) => b.pct - a.pct).map((c) => (
            <li key={c.key} className="min-w-0">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium" title={c.name}>{c.name}</span>
                <span className="num shrink-0 font-semibold">{c.pct}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${c.pct}%` }}
                  transition={{ duration: 0.8 }}
                  className={cn("h-full rounded-full", c.key === outcome.weakest ? "bg-highlight" : "bg-primary")}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Điểm chỉ phản ánh các lựa chọn trong trò chơi, không phải đánh giá năng lực thật hay dự đoán nghề nghiệp.</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-xl">Myth vs Reality</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {MYTHS.map((m) => (
            <article key={m.myth} className="flex flex-col rounded-xl border bg-card p-4 shadow-soft">
              <div className="text-xs font-semibold uppercase tracking-wide text-destructive">Tưởng rằng</div>
              <p className="mt-1 font-semibold">{m.myth}</p>
              <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-primary">Thực tế hôm nay</div>
              <p className="mt-1 flex-1 text-[15px]">{fill(m.reality)}</p>
              <FactChip k={m.fact} className="mt-3" />
            </article>
          ))}
        </div>
      </section>

      <div className="mt-8 flex justify-end">
        <Button size="lg" onClick={next} className="gap-2">
          Suy ngẫm & kế hoạch 30 ngày <ArrowRight className="size-4" />
        </Button>
      </div>
    </StepShell>
  )
}

function KpiCard({ icon, label, sub, children, warn }: { icon: React.ReactNode; label: string; sub: string; children: React.ReactNode; warn?: boolean }) {
  return (
    <div className={cn("rounded-xl border bg-card p-4 shadow-soft", warn && "border-highlight/50")}>
      <div className={cn("mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground", warn && "text-highlight-foreground")}>
        <span className={cn("flex size-7 items-center justify-center rounded-md bg-secondary text-primary", warn && "bg-highlight-soft text-highlight-foreground")}>{icon}</span>
        {label}
      </div>
      <div className="num text-2xl font-semibold tracking-tight sm:text-3xl">{children}</div>
      <p className="mt-2 text-xs text-muted-foreground">{sub}</p>
    </div>
  )
}

function CountUp({ to, decimals = 0, suffix = "" }: { to: number; decimals?: number; suffix?: string }) {
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => v.toFixed(decimals) + suffix)
  useEffect(() => {
    const c = animate(mv, to, { duration: 1.1, ease: "easeOut" })
    return () => c.stop()
  }, [to, mv])
  return <motion.span>{text}</motion.span>
}

function LeadBar({ value }: { value: number }) {
  const max = 35
  const pos = (n: number) => `${Math.min(100, (n / max) * 100)}%`
  return (
    <div className="relative mt-3 h-2 rounded-full bg-muted" aria-hidden>
      <div className="absolute inset-y-0 rounded-full bg-primary/25" style={{ left: pos(PLAN.targetMin), width: `calc(${pos(PLAN.targetMax)} - ${pos(PLAN.targetMin)})` }} />
      <div className="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-2 border-white bg-highlight shadow" style={{ left: pos(value) }} />
    </div>
  )
}
