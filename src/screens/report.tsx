import { Tabs } from "radix-ui"
import { useRef, useState, type ReactNode } from "react"
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { AnchoredCard, useHoverCard } from "@/components/anchored"
import { openScoreHistory } from "@/components/meters"
import { FACTS, type FactKey } from "@/content/facts"
import type { Outcome } from "@/game/engine"
import { useT } from "@/i18n"
import { reducedMotion } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { costliest, GRADE_CUTOFFS, pts, stepBreakdown, XP_PER_POINT, type Grade } from "@/lib/xp"

/*
 * v1.8.3 end-of-day report: less text, more visual. A hero that fits one laptop screen (grade stamp, one headline,
 * 4 KPI gauges with their target marked), then 6 tabs with one visual each and at most about 40 words of text.
 * Every fact appears in one place only.
 */

// ---------- hero ----------

export interface Gauge {
  id: string
  label: string
  /** the value as shown in the middle */
  value: string
  /** where the value sits on the scale, 0..1 */
  at: number
  /** where the target sits on the scale, 0..1 */
  target: number
  targetText: string
  ok: boolean
}

const R = 30
const C = 2 * Math.PI * R
const ARC = 0.75 * C
const pointOn = (t: number, r: number) => {
  const a = ((135 + 270 * t) * Math.PI) / 180
  return [40 + r * Math.cos(a), 40 + r * Math.sin(a)]
}

/** A 270° ring: the value as a fill (mint when the target is met, yellow when not), the target as a tick. */
function Ring({ g }: { g: Gauge }) {
  const [x1, y1] = pointOn(g.target, R - 8)
  const [x2, y2] = pointOn(g.target, R + 8)
  const f = Math.max(0, Math.min(1, g.at))
  return (
    <svg viewBox="0 0 80 80" className="size-[84px] shrink-0 max-sm:size-[72px]" aria-hidden>
      <circle cx="40" cy="40" r={R} fill="none" stroke="var(--soft-line)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${ARC} ${C}`} transform="rotate(135 40 40)" />
      {f > 0 && (
        <circle cx="40" cy="40" r={R} fill="none" stroke={g.ok ? "var(--mint)" : "var(--butter)"} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${Math.max(0.01, ARC * f)} ${C}`} transform="rotate(135 40 40)" />
      )}
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
      <text x="40" y="45" textAnchor="middle" className="num" style={{ font: "800 15px var(--font-display)", fill: "var(--ink)" }}>
        {g.value}
      </text>
    </svg>
  )
}

export function ReportHero({ grade, headline, gauges, animated }: { grade: Grade; headline: string; gauges: Gauge[]; animated: boolean }) {
  const t = useT().report
  return (
    <section className="rounded-[14px] border-[1.5px] border-soft-line bg-card p-4 max-sm:p-3" aria-labelledby="hero-h" data-headline data-report>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 max-sm:gap-x-3">
        <div className={cn("stamp max-sm:size-16 max-sm:text-[2.2rem]", animated && "sys-enter")} role="img" aria-label={t.hero.gradeAria(grade)} data-grade={grade}>
          {grade}
        </div>
        <h2 id="hero-h" className="m-0 text-[1.35rem] leading-tight max-sm:text-[1.1rem]">
          {headline}
        </h2>
        <ul className="col-span-2 grid grid-cols-2 gap-2.5 lg:grid-cols-4" aria-label={t.hero.kpiList}>
          {gauges.map((g) => (
            <li key={g.id} className={cn("kpi flex items-center gap-2 max-sm:flex-col max-sm:text-center", !g.ok && "bg-accent-50")} data-kpi={g.ok ? "ok" : "miss"} data-kpi-id={g.id}>
              <Ring g={g} />
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-semibold leading-tight">{g.label}</div>
                <div className="text-[12px] leading-tight text-ink-2">{g.targetText}</div>
                <span className={cn("badge", g.ok ? "badge--ok" : "badge--warn")}>
                  {g.ok ? t.hero.met : t.hero.miss}
                  <span className="sr-only">
                    {" "}
                    {g.label}: {g.value}
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ---------- tabs ----------

export type TabKey = "decisions" | "funnel" | "comps" | "badges" | "myths" | "score"
/** Tab order and icons; the labels are in t.report.tabs. */
const TABS: { key: TabKey; icon: string }[] = [
  { key: "decisions", icon: "🕘" },
  { key: "funnel", icon: "🔻" },
  { key: "comps", icon: "📊" },
  { key: "badges", icon: "🏅" },
  { key: "myths", icon: "🔄" },
  { key: "score", icon: "🧮" },
]

export function ReportTabs({ panels }: { panels: Record<TabKey, ReactNode> }) {
  const [tab, setTab] = useState<TabKey>("decisions")
  const tt = useT().report.tabs
  return (
    <Tabs.Root value={tab} onValueChange={(v) => setTab(v as TabKey)} className="mt-4" data-report>
      <Tabs.List className="flex flex-wrap gap-1.5" aria-label={tt.list}>
        {TABS.map((t) => (
          <Tabs.Trigger
            key={t.key}
            value={t.key}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border-[1.5px] border-soft-line bg-card px-3 text-[14px] font-semibold hover:bg-hover data-[state=active]:border-ink data-[state=active]:bg-accent-100"
            data-report-tab={t.key}
          >
            <span aria-hidden>{t.icon}</span> {tt[t.key]}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {TABS.map((t) => (
        <Tabs.Content key={t.key} value={t.key} className="mt-2 rounded-[14px] border-[1.5px] border-soft-line bg-card p-4 outline-none max-sm:p-3" data-report-panel={t.key}>
          {panels[t.key]}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  )
}

// ---------- 1. Quyết định: a 7-dot timeline ----------

export interface DecisionDot {
  stage: string
  time: string
  label: string
  good: boolean
  did: string
  expert?: string
}

function Dot({ d }: { d: DecisionDot }) {
  const btn = useRef<HTMLButtonElement>(null)
  const c = useHoverCard({ focusOpens: false })
  const t = useT().report.dots
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
      <button
        ref={btn}
        type="button"
        className={cn("relative z-[1] grid size-9 place-items-center rounded-full border-2 border-ink text-[15px] font-extrabold", d.good ? "bg-mint" : "bg-butter")}
        aria-label={t.aria(d.time, d.label, d.good)}
        aria-expanded={c.open}
        {...c.target}
        data-timeline={d.stage}
        data-verdict={d.good ? "good" : "warn"}
      >
        <span aria-hidden>{d.good ? "✓" : "⚠"}</span>
      </button>
      <span className="num text-[12px] font-semibold leading-none">{d.time}</span>
      <span className="text-[12px] leading-tight max-sm:hidden">{d.label}</span>
      <AnchoredCard id={`dot:${d.stage}`} open={c.open} onOpenChange={c.setOpen} anchorRef={btn} contentProps={{ ...c.card, role: "note", "data-note": d.stage }}>
        <div className="term-card__head">
          <span className="num">{d.time}</span> {d.label}
        </div>
        <p>
          <b>{t.you}</b> {d.did}.
        </p>
        {d.expert && (
          <p className="border-l-[3px] border-tangerine pl-2">
            <b>{t.expert}</b> {d.expert}
          </p>
        )}
      </AnchoredCard>
    </li>
  )
}

export function DecisionsPanel({ dots }: { dots: DecisionDot[] }) {
  const t = useT().report.dots
  return (
    <div>
      <ol className="relative flex items-start justify-between gap-1" aria-label={t.list}>
        <span aria-hidden className="pointer-events-none absolute left-[7%] right-[7%] top-[17px] h-0.5 bg-ink" />
        {dots.map((d) => (
          <Dot key={d.stage} d={d} />
        ))}
      </ol>
      <p className="mt-3 text-sm">{t.help}</p>
    </div>
  )
}

// ---------- 2. Phễu: horizontal funnel bars ----------

export function FunnelPanel({ funnel }: { funnel: Outcome["funnel"] }) {
  const t = useT().report.funnel
  const data = funnel.map((f, i) => {
    const prev = funnel[i - 1]?.value
    return { ...f, pct: i > 0 && prev ? Math.round((f.value / prev) * 100) : null }
  })
  const label = (p: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; index?: number }) => {
    const d = data[p.index ?? 0]
    const x = Number(p.x) + Number(p.width) + 6
    const y = Number(p.y) + Number(p.height) / 2 + 4
    return (
      <text x={x} y={y} style={{ font: "700 13px var(--font-body)", fill: "var(--ink)" }}>
        {d.value}
        {d.pct !== null && <tspan style={{ fontWeight: 500, fill: "var(--ink-2)" }}>{`  ${d.pct}%`}</tspan>}
      </text>
    )
  }
  return (
    <div data-funnel-chart data-pipeline={funnel[0]?.value}>
      <div className="h-[236px] w-full" role="img" aria-label={funnel.map((f) => `${f.stage} ${f.value}`).join(", ")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }} barCategoryGap={4}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis type="category" dataKey="stage" width={108} tickLine={false} axisLine={false} tick={{ fontSize: 13, fill: "var(--ink)" }} />
            <Tooltip
              cursor={{ fill: "var(--peach)" }}
              formatter={(v, _n, item) => [t.tip(Number(v), item?.payload?.pct), ""]}
              separator=""
              contentStyle={{ border: "2px solid var(--ink)", borderRadius: 10, background: "var(--accent-50)", fontSize: 13 }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={!reducedMotion()} minPointSize={2}>
              {data.map((d, i) => (
                // the last stage of the funnel is "accepted the offer"
                <Cell key={d.stage} fill={i === data.length - 1 ? "var(--tangerine)" : "var(--mint)"} />
              ))}
              <LabelList dataKey="value" content={label} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-sm">{t.help}</p>
    </div>
  )
}

// ---------- 3. Năng lực ----------

export interface CompBar {
  key: string
  name: string
  pct: number
  role: "top" | "low" | "mid"
}

export function CompsPanel({ comps }: { comps: CompBar[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? comps : comps.filter((c) => c.role !== "mid")
  const t = useT().report.comps
  return (
    <div>
      <ul className="space-y-2" data-comps>
        {shown.map((c) => (
          <li key={c.key} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3.25rem] items-center gap-2 max-sm:grid-cols-[minmax(0,8rem)_minmax(0,1fr)_3rem]" data-comp={c.role === "mid" ? undefined : c.role}>
            <span className={cn("text-sm leading-tight", c.role !== "mid" && "font-semibold")}>
              {c.name}
              {c.role !== "mid" && <span className="sr-only">{c.role === "top" ? t.top : t.low}</span>}
            </span>
            <span className="h-3.5 overflow-hidden rounded-full border-[1.5px] border-ink bg-white" aria-hidden>
              <span className={cn("block h-full rounded-r-full", c.role === "top" ? "bg-mint" : c.role === "low" ? "bg-butter" : "bg-gray-200")} style={{ width: `${Math.max(2, c.pct)}%` }} />
            </span>
            <span className="num text-right text-sm font-semibold">
              {c.role === "top" ? "✓ " : c.role === "low" ? "⚠ " : ""}
              {c.pct}%
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="mt-3 text-sm font-semibold text-link hover:underline" data-all-comps>
        {all ? t.less : t.all(comps.length)}
      </button>
    </div>
  )
}

// ---------- 4. Huy hiệu ----------

export interface BadgeItem {
  id: string
  icon: string
  name: string
  why: string
  met: boolean
}

function Sticker({ b }: { b: BadgeItem }) {
  const btn = useRef<HTMLButtonElement>(null)
  const c = useHoverCard({ focusOpens: false })
  const t = useT().report.badges
  return (
    <li>
      <button
        ref={btn}
        type="button"
        className={cn("flex h-full w-full flex-col items-center gap-1 rounded-[14px] p-2.5 text-center font-display text-[14px] font-extrabold leading-tight", b.met ? "border-2 border-ink bg-accent-100 shadow-sticker-sm" : "border-2 border-dashed border-gray-450 bg-transparent text-ink-2")}
        aria-expanded={c.open}
        {...c.target}
        data-achv={b.id}
        data-earned={b.met || undefined}
      >
        <span aria-hidden className={cn("text-2xl leading-none", !b.met && "grayscale")}>
          {b.met ? b.icon : "🔒"}
        </span>
        {b.name}
        <span className="sr-only">{b.met ? t.earned : t.locked}</span>
      </button>
      <AnchoredCard id={`badge:${b.id}`} open={c.open} onOpenChange={c.setOpen} anchorRef={btn} className="anchored-card--tip" contentProps={{ ...c.card, role: "note", "data-badge-hint": b.id }}>
        {b.met ? `✓ ${b.why}` : t.unlock(`${b.why.charAt(0).toLowerCase()}${b.why.slice(1)}`)}
      </AnchoredCard>
    </li>
  )
}

export function BadgesPanel({ badges }: { badges: BadgeItem[] }) {
  const t = useT().report.badges
  return (
    <div>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7" data-badges>
        {badges.map((b) => (
          <Sticker key={b.id} b={b} />
        ))}
      </ul>
      <p className="mt-3 text-sm">{t.help}</p>
    </div>
  )
}

// ---------- 5. Tưởng rằng và thực tế: flip cards ----------

export function MythsPanel({ myths }: { myths: { myth: string; reality: string; fact: FactKey }[] }) {
  const [flipped, setFlipped] = useState<number[]>([])
  const t = useT().report.myths
  return (
    <div>
      <ul className="grid gap-3 md:grid-cols-3">
        {myths.map((m, i) => {
          const on = flipped.includes(i)
          const f = FACTS[m.fact]
          return (
            <li key={m.myth} className="flip-card" data-flipped={on || undefined}>
              <button type="button" className="flip-card__inner" aria-pressed={on} onClick={() => setFlipped(on ? flipped.filter((x) => x !== i) : [...flipped, i])} data-myth={i}>
                <span className="flip-card__face flip-card__front" aria-hidden={on}>
                  <span className="text-[12px] font-semibold uppercase tracking-wide">{t.front}</span>
                  <span className="font-display text-[16px] font-extrabold leading-snug">{m.myth}</span>
                  <span className="mt-auto text-[12px] font-semibold text-link">{t.flip}</span>
                </span>
                <span className="flip-card__face flip-card__back" aria-hidden={!on}>
                  <span className="text-[12px] font-semibold uppercase tracking-wide">{t.back}</span>
                  <span className="text-[14px] leading-snug">{m.reality}</span>
                  <span className="mt-auto text-[12px] leading-snug">
                    📌 {f.text} <span className="text-ink-2">{t.source(f.source)}</span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ---------- 6. Cách tính điểm: the player's own points ----------

export function ScorePanel({ outcome, share, grade }: { outcome: Outcome; share: number; grade: Grade }) {
  const steps = stepBreakdown(outcome.groups)
  const worst = costliest(outcome.groups, 2)
  const total = outcome.ledger.reduce((a, e) => a + e.points, 0) * XP_PER_POINT
  const max = steps.reduce((a, st) => a + st.max, 0)
  const t = useT().report.score
  return (
    <div className="space-y-3" data-score-breakdown>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-[1.05rem] font-extrabold">
          <span className="num" data-breakdown-total={total}>
            {pts(total)}/{max}
          </span>{" "}
          {t.points}
        </span>
        <button type="button" onClick={openScoreHistory} className="ml-auto text-sm font-semibold text-link hover:underline" data-history-open>
          {t.history}
        </button>
      </div>
      <ol className="space-y-1.5" aria-label={t.byStep}>
        {steps.map((st) => {
          const f = st.max > 0 ? Math.max(0, Math.min(1, st.earned / st.max)) : 0
          return (
            <li key={st.step} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm max-sm:grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_4.25rem]" data-step-points={st.step}>
              <span className="truncate">
                <span className="num font-semibold">{st.time}</span> {st.name}
              </span>
              <span className="flex h-3.5 overflow-hidden rounded-full border-[1.5px] border-ink bg-white" aria-hidden>
                <span className="h-full bg-mint" style={{ width: `${f * 100}%` }} />
                <span className="h-full flex-1 bg-[repeating-linear-gradient(135deg,var(--gray-100)_0_4px,var(--gray-200)_4px_8px)]" />
              </span>
              <span className={cn("num text-right font-semibold", st.earned < 0 && "text-danger-700")}>
                {pts(st.earned)}/{st.max}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" data-grade-cutoffs>
        <b>{t.you(Math.round(share * 100))}</b>
        {GRADE_CUTOFFS.map((g) => (
          <span key={g.grade} className={cn("rounded-md px-1.5", g.grade === grade && "border-[1.5px] border-ink bg-accent-100 font-extrabold")}>
            {g.grade} {g.min > 0 ? `≥${Math.round(g.min * 100)}%` : "<50%"}
          </span>
        ))}
      </p>
      {worst.length > 0 && (
        <p className="text-sm" data-costliest>
          <b>{t.costliest}</b>{" "}
          {worst.map((g, i) => (
            <span key={g.id}>
              {i > 0 && "; "}
              {g.label} <span className="num font-semibold text-danger-700">−{g.lost}</span>
            </span>
          ))}
        </p>
      )}
    </div>
  )
}
