import { Send } from "lucide-react"
import { useState } from "react"
import { HypoBadge, OptionCard, Situation } from "@/components/bits"
import { useTermProgress } from "@/components/glossary"
import { NextButton, StepShell } from "@/components/StepShell"
import { Mascot } from "@/components/SystemToast"
import { PLAN } from "@/content/company"
import { HM_REPLIES } from "@/content/crisis"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import { BOOLEAN_OPTIONS } from "@/content/sourcing"
import { type StageKey, nextLabel } from "@/content/steps"
import { EXPERT_NOTE } from "@/content/timeline"
import type { FactKey } from "@/content/facts"
import type { CV } from "@/game/cvgen"
import { evaluateBoolean, judgeCV, riskLabel, sourcingFunnel, sourcingResult, type Outcome } from "@/game/engine"
import type { Session } from "@/game/session"
import { useGame } from "@/game/store"
import { reducedMotion } from "@/lib/settings"
import { playSfx } from "@/lib/sound"
import { type Dict, useT } from "@/i18n"
import { formatNumber } from "@/i18n/format"
import { gradeOf } from "@/lib/xp"
import { BadgesPanel, CompsPanel, DecisionsPanel, FunnelPanel, MythsPanel, ReportHero, ReportTabs, ScorePanel, type BadgeItem, type CompBar, type DecisionDot, type Gauge } from "./report"

type Q = "good" | "ok" | "bad"
type Row = {
  stage: StageKey
  time: string
  label: string
  text: string
  q: Q
  weight: number
}

type R = Dict["report"]

/** Icons for the metric cards; the short names are in t.report.metricShort (the full option text stays for screen readers). */
const METRIC_ICON: Record<string, string> = {
  fulfillment: "🎯",
  ttf: "⏱️",
  conversion: "🧮",
  views: "👀",
  cvs: "🧾",
  overtime: "🌙",
}
const metricShort = (t: R, id: string): string | undefined => (t.metricShort as Record<string, string>)[id]

/**
 * One row per decision point: the verdict and one consequence line from the player's own choices.
 * `weight` ranks the misses (higher = shown first): offer and intake mistakes cost the most.
 */
function decisions(t: R, s: Session, cvs: CV[], o: Outcome): Row[] {
  const rows: Row[] = []
  const asked = s.intake?.asked ?? []
  const has = (k: string) => asked.includes(k)
  const missed = ["start", "jdChange", "band"].filter((k) => !has(k))
  rows.push({
    stage: "intake",
    time: "09:00",
    label: t.stepName.intake,
    q: missed.length === 0 ? "good" : !has("start") || !has("jdChange") ? (missed.length >= 2 ? "bad" : "ok") : "ok",
    text: !has("start") ? t.did.intakeNoStart : !has("jdChange") ? t.did.intakeNoJd : !has("band") ? t.did.intakeNoBand : t.did.intakeAll,
    weight: 5,
  })
  if (s.sourcing) {
    const r = sourcingResult(s.sourcing.alloc)
    const met = Object.values(r.criteria).filter(Boolean).length
    rows.push({
      stage: "sourcing",
      time: "10:30",
      label: t.stepName.sourcing,
      q: met >= 4 ? "good" : met >= 2 ? "ok" : "bad",
      text: !r.criteria.mix
        ? t.did.srcMix(r.channelsUsed)
        : !r.criteria.ratio
          ? t.did.srcRatio(Math.round(r.ratio * 100))
          : !r.criteria.volume
            ? t.did.srcVolume(r.qualified)
            : t.did.srcAll(sourcingFunnel(s.sourcing).total, r.channelsUsed),
      weight: 2,
    })
  }
  if (s.screening) {
    const judged = cvs.map((c) => ({
      c,
      j: judgeCV(c, s.screening!.decisions[c.id]),
    }))
    const ok = judged.filter((x) => x.j.decisionOk).length
    const wrongIn = judged.find((x) => !x.j.decisionOk && !x.j.qualified)
    const wrongOut = judged.find((x) => !x.j.decisionOk && x.j.qualified)
    rows.push({
      stage: "screening",
      time: "13:00",
      label: t.stepName.screening,
      q: ok === 6 ? "good" : ok >= 4 ? "ok" : "bad",
      text: wrongIn ? t.did.scrWrongIn(wrongIn.c.name, ok) : wrongOut ? t.did.scrWrongOut(wrongOut.c.name, ok) : t.did.scrAll,
      weight: 4,
    })
  }
  if (s.phone) {
    const a = s.phone.asked
    const verified = a.includes("behavioural") || a.includes("skill")
    rows.push({
      stage: "phone",
      time: "14:00",
      label: t.stepName.phone,
      q: a.includes("personal") || a.includes("leading") ? "bad" : verified ? "good" : "ok",
      text: a.includes("personal") ? t.did.phonePersonal : a.includes("leading") ? t.did.phoneLeading : verified ? t.did.phoneVerified : t.did.phoneUnverified,
      weight: 3,
    })
  }
  if (s.crisis) {
    const r = HM_REPLIES.find((x) => x.id === s.crisis!.hmReply)
    rows.push({
      stage: "crisis",
      time: "15:45",
      label: t.stepName.crisis,
      q: r?.quality ?? "ok",
      text: (s.crisis.timedOut ? t.did.timedOut : "") + (r?.why.replace(/\.$/, "") ?? ""),
      weight: 3,
    })
  }
  if (s.offer) {
    const of = s.offer
    const accepted = o.kpi.accepted
    rows.push({
      stage: "offer",
      time: "17:00",
      label: t.stepName.offer,
      q: accepted && !of.overBand && of.probation <= 60 && of.rejection !== "ghost" ? "good" : accepted && of.probation <= 60 ? "ok" : "bad",
      text: !accepted
        ? t.did.offerDeclined
        : of.probation > 60
          ? t.did.offerProbation(of.probation)
          : of.overBand
            ? t.did.offerOverBand
            : of.rejection === "ghost"
              ? t.did.offerGhost
              : t.did.offerOk,
      weight: 6,
    })
  }
  if (s.report) {
    const m = s.report.metrics
    const both = m.includes("fulfillment") && m.includes("ttf")
    rows.push({
      stage: "dashboard",
      time: "17:45",
      label: t.stepName.report,
      q: both ? "good" : m.includes("fulfillment") || m.includes("ttf") ? "ok" : "bad",
      text: both ? t.did.reportBoth : t.did.reportSome(m.map((id) => (metricShort(t, id) ?? id).toLowerCase())),
      weight: 1,
    })
  }
  return rows
}

/**
 * Achievement badges, all read from results the game already scores (no new rules).
 * The Boolean one uses the same test as the sourcing feedback ("Chuỗi Boolean cân bằng").
 */
function achievements(t: R, s: Session, cvs: CV[], o: Outcome, rows: Row[]) {
  const src = s.sourcing
  const boolGood = !src
    ? false
    : src.booleanId === "custom"
      ? (() => {
          const e = evaluateBoolean(src.booleanText)
          return e.tech >= 2 && !e.narrow && !e.broad
        })()
      : BOOLEAN_OPTIONS.find((b) => b.id === src.booleanId)?.quality !== "bad"
  const q = (st: StageKey) => rows.find((r) => r.stage === st)?.q
  const of = s.offer
  return [
    {
      id: "boolean",
      icon: "🔎",
      name: t.badge.boolean.name,
      why: t.badge.boolean.why,
      met: boolGood,
    },
    {
      id: "screening",
      icon: "🎯",
      name: t.badge.screening.name,
      why: t.badge.screening.why(cvs.length),
      met: o.screeningCorrect === cvs.length,
    },
    {
      id: "offer",
      icon: "🤝",
      name: t.badge.offer.name,
      why: t.badge.offer.why,
      met: !!o.kpi.accepted && !of?.overBand,
    },
    {
      id: "data",
      icon: "⚖️",
      name: t.badge.data.name,
      why: t.badge.data.why,
      met: of?.data === "consent" || of?.data === "delete",
    },
    {
      id: "intake",
      icon: "🧭",
      name: t.badge.intake.name,
      why: t.badge.intake.why,
      met: q("intake") === "good",
    },
    {
      id: "phone",
      icon: "📞",
      name: t.badge.phone.name,
      why: t.badge.phone.why,
      met: q("phone") === "good",
    },
  ]
}

/** A short burst of paper confetti in the brand colours. Removes itself; never with reduced motion. */
function confetti() {
  if (typeof document === "undefined" || reducedMotion() || !("animate" in Element.prototype)) return
  const box = document.createElement("div")
  box.setAttribute("aria-hidden", "true")
  box.dataset.confetti = ""
  Object.assign(box.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    overflow: "hidden",
    zIndex: "70",
  })
  const colours = ["var(--tangerine)", "var(--butter)", "var(--mint)", "var(--lilac)", "var(--pink)"]
  const n = 90
  const h = window.innerHeight
  let left = n
  for (let i = 0; i < n; i++) {
    const p = document.createElement("span")
    const size = 7 + Math.random() * 6
    Object.assign(p.style, {
      position: "absolute",
      top: "-20px",
      left: `${Math.random() * 100}%`,
      width: `${size}px`,
      height: `${size * 0.6}px`,
      background: colours[i % colours.length],
      border: "1.5px solid var(--ink)",
      borderRadius: i % 3 === 0 ? "50%" : "2px",
    })
    box.appendChild(p)
    const dx = (Math.random() - 0.5) * 240
    const rot = Math.random() * 900 - 450
    const anim = p.animate(
      [
        { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${dx}px, ${h + 40}px) rotate(${rot}deg)`,
          opacity: 0.9,
        },
      ],
      {
        duration: 1700 + Math.random() * 1400,
        delay: Math.random() * 500,
        easing: "cubic-bezier(.25,.6,.45,1)",
        fill: "forwards",
      },
    )
    anim.onfinish = () => {
      if (--left === 0) box.remove()
    }
  }
  document.body.appendChild(box)
  window.setTimeout(() => box.remove(), 4500)
}

export function Dashboard() {
  const { session, cvs, outcome, update, next, review } = useGame()
  const t = useT().report
  const terms = useTermProgress()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)

  const toggle = (id: string) => {
    if (revealed || review) return
    setMetrics((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < REPORT_PICK ? [...m, id] : m))
  }

  if (!revealed || !outcome) {
    const left = REPORT_PICK - metrics.length
    const primary = !review && (
      <NextButton
        label={t.pick.submit}
        icon={<Send className="size-4" aria-hidden />}
        arrow={false}
        disabled={metrics.length !== REPORT_PICK}
        reason={t.pick.left(left)}
        onClick={() => {
          update({ report: { metrics } })
          setRevealed(true)
          playSfx("system-confirm")
          confetti()
          window.scrollTo({ top: 0, behavior: "smooth" })
        }}
        data-submit
      />
    )
    return (
      <StepShell stage="dashboard" hint={t.pick.hint(REPORT_PICK)} focusTitle={t.pick.focus(REPORT_PICK)} primary={primary}>
        <div data-decision="report">
        <Situation>{t.pick.situation}</Situation>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label={t.pick.group(REPORT_PICK)}>
          {REPORT_METRICS.map((m) => {
            // the content text writes ranges with a dash; the UI says t.report.pick.rangeTo
            const full = m.label.replace(/\s*[–—]\s*/g, t.pick.rangeTo)
            const icon = METRIC_ICON[m.id] ?? "•"
            return (
              <OptionCard key={m.id} multi selected={metrics.includes(m.id)} disabled={!metrics.includes(m.id) && metrics.length >= REPORT_PICK} onToggle={() => toggle(m.id)}>
                <span className="font-semibold" data-opt>
                  <span aria-hidden>{icon}</span> {full}
                </span>
              </OptionCard>
            )
          })}
        </div>
        </div>
      </StepShell>
    )
  }

  const k = outcome.kpi
  const comps = outcome.comps.filter((c) => c.max > 0)
  const sorted = [...comps].sort((a, b) => a.pct - b.pct)
  const strongest = comps.find((c) => c.key === outcome.strongest) ?? sorted[sorted.length - 1]
  const weak2 = sorted.filter((c) => c.key !== strongest.key).slice(0, 2)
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
      .replace("{offerResult}", k.accepted ? t.offerResult.accepted : t.offerResult.declined)

  // grade: the existing competency score over the whole day (earned / max), cut-offs in GRADE_CUTOFFS
  const earned = comps.reduce((a, c) => a + c.earned, 0)
  const max = comps.reduce((a, c) => a + c.max, 0)
  const share = max > 0 ? Math.max(0, Math.min(1, earned / max)) : 0
  const grade = gradeOf(share)

  const rows = decisions(t, session!, cvs, outcome)
  const dots: DecisionDot[] = rows.map((r) => ({ stage: r.stage, time: r.time, label: r.label, good: r.q === "good", did: r.text, expert: EXPERT_NOTE[r.stage] }))
  const badges: BadgeItem[] = [
    ...achievements(t, session!, cvs, outcome, rows),
    { id: "dictionary", icon: "📒", name: t.badge.dictionary.name, why: t.badge.dictionary.why(terms.total, terms.collected), met: terms.all },
  ]
  const compBars: CompBar[] = [...comps]
    .sort((a, b) => b.pct - a.pct)
    .map((c) => ({ key: c.key, name: t.comp[c.key], pct: c.pct, role: c.key === strongest.key ? "top" : weak2.some((w) => w.key === c.key) ? "low" : "mid" }))

  // the hero: one headline and 4 gauges, each with its target marked on the ring
  const gauges: Gauge[] = [
    { id: "fulfillment", label: "Fulfillment", value: `${k.fulfillment}%`, at: k.fulfillment / 100, target: 1, targetText: t.gauge.fulfillmentTarget(k.planned), ok: k.fulfillment >= 100 },
    { id: "ttf", label: "Time-to-fill", value: `${k.leadTime}`, at: k.leadTime / 30, target: PLAN.targetMax / 30, targetText: t.gauge.ttfTarget(PLAN.targetMax), ok: k.leadTime <= PLAN.targetMax },
    { id: "cx", label: "CX", value: formatNumber(k.cx, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), at: k.cx / 5, target: 4 / 5, targetText: t.gauge.cxTarget, ok: k.cx >= 4 },
    { id: "risk", label: t.gauge.risk, value: riskLabel(k.risk), at: Math.min(k.risk, 4) / 4, target: 1 / 4, targetText: t.gauge.riskTarget, ok: k.risk < 1 },
  ]
  const headline = t.headline(k.filled, k.planned, k.leadTime)
  const myths = MYTHS.map((m) => ({ myth: m.myth, reality: fill(m.reality), fact: m.fact as FactKey }))

  return (
    <StepShell
      stage="dashboard"
      wide
      scored
      focusTitle={t.missionDone}
      hint={
        <span className="flex items-center gap-2">
          <Mascot size={34} />
          <span data-mascot-line>{t.mascot[grade]}</span>
        </span>
      }
      lead={
        <div>
          <ReportHero grade={grade} headline={headline} gauges={gauges} animated={!reducedMotion()} />
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-ink-2" data-disclaimer>
            <HypoBadge>{t.hypo}</HypoBadge>
            {t.disclaimer}
          </p>
          <ReportTabs
            panels={{
              decisions: <DecisionsPanel dots={dots} />,
              funnel: <FunnelPanel funnel={outcome.funnel} />,
              comps: <CompsPanel comps={compBars} />,
              badges: <BadgesPanel badges={badges} />,
              myths: <MythsPanel myths={myths} />,
              score: <ScorePanel outcome={outcome} share={share} grade={grade} />,
            }}
          />
        </div>
      }
      primary={!review && <NextButton label={nextLabel("dashboard")} onClick={next} />}
    >
      {null}
    </StepShell>
  )
}

