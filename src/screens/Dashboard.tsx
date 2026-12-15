import NumberFlow from "@number-flow/react"
import { ChevronDown, Send } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { FactChip, HypoBadge, OptionCard, Situation } from "@/components/bits"
import { openScoreHistory } from "@/components/meters"
import { METERS } from "@/content/scoring"
import { Term, useTermProgress } from "@/components/glossary"
import { NextButton, StepShell } from "@/components/StepShell"
import { Mascot } from "@/components/SystemToast"
import { PLAN } from "@/content/company"
import { HM_REPLIES } from "@/content/crisis"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import { BOOLEAN_OPTIONS } from "@/content/sourcing"
import { type StageKey, nextLabel } from "@/content/steps"
import { EXPERT_NOTE } from "@/content/timeline"
import type { CompKey } from "@/content/types"
import type { CV } from "@/game/cvgen"
import { evaluateBoolean, judgeCV, riskLabel, sourcingResult, type Outcome } from "@/game/engine"
import type { Session } from "@/game/session"
import { useGame } from "@/game/store"
import { reducedMotion } from "@/lib/settings"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"
import { costliest, gradeOf, GRADE_CUTOFFS, pts, stepBreakdown, XP_PER_POINT, type Grade } from "@/lib/xp"

/** Short Vietnamese competency names (the English framework names go in the tooltip). */
export const COMP_VI: Record<CompKey, string> = {
  sourcing: "Tìm nguồn ứng viên",
  screening: "Sàng lọc",
  coordination: "Điều phối",
  workforce: "Kế hoạch tuyển dụng",
  analytics: "Phân tích số liệu",
  tech: "Công nghệ",
  hmPartner: "Làm việc với HM",
  branding: "Trải nghiệm ứng viên",
  law: "Luật & dữ liệu",
  comms: "Giao tiếp",
  rigor: "Kỷ luật & thời gian",
}

type Q = "good" | "ok" | "bad"
type Row = {
  stage: StageKey
  time: string
  label: string
  text: string
  q: Q
  weight: number
}

const VERDICT: Record<Q, { word: string; icon: string }> = {
  good: { word: "Tốt", icon: "✓" },
  ok: { word: "Tạm được", icon: "≈" },
  bad: { word: "Cần xem lại", icon: "⚠" },
}

/** Short labels for the metric cards (the full option text stays for screen readers). */
const METRIC_UI: Record<string, { icon: string; short: string }> = {
  fulfillment: { icon: "🎯", short: "Fulfillment rate" },
  ttf: { icon: "⏱️", short: "Time-to-fill" },
  conversion: { icon: "🧮", short: "Stage conversion" },
  views: { icon: "👀", short: "Lượt xem tin" },
  cvs: { icon: "🧾", short: "Tổng số CV" },
  overtime: { icon: "🌙", short: "Giờ làm thêm" },
}

/** One short line from Sếp Cặp per grade. */
const MASCOT_LINE: Record<Grade, string> = {
  S: "Chúc mừng, xuất sắc!",
  A: "Chúc mừng, rất tốt!",
  B: "Chúc mừng, khá lắm!",
  C: "Chúc mừng, xong ngày đầu!",
}

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

/**
 * One row per decision point: the verdict and one consequence line from the player's own choices.
 * `weight` ranks the misses (higher = shown first): offer and intake mistakes cost the most.
 */
function decisions(s: Session, cvs: CV[], o: Outcome): Row[] {
  const rows: Row[] = []
  const asked = s.intake?.asked ?? []
  const has = (k: string) => asked.includes(k)
  const missed = ["start", "jdChange", "band"].filter((k) => !has(k))
  rows.push({
    stage: "intake",
    time: "09:00",
    label: "Intake",
    q: missed.length === 0 ? "good" : !has("start") || !has("jdChange") ? (missed.length >= 2 ? "bad" : "ok") : "ok",
    text: !has("start")
      ? "Chưa hỏi ngày cần người, nên không biết phải nhận việc trong 30 ngày"
      : !has("jdChange")
        ? "Chưa hỏi JD còn đúng không, nên Excel thành bắt buộc mà không biết"
        : !has("band")
          ? "Chưa hỏi band, đến bước offer mới biết khung lương"
          : "Hỏi đủ ngày cần người, JD mới và band lương",
    weight: 5,
  })
  if (s.sourcing) {
    const r = sourcingResult(s.sourcing.alloc)
    const met = Object.values(r.criteria).filter(Boolean).length
    rows.push({
      stage: "sourcing",
      time: "10:30",
      label: "Sourcing",
      q: met >= 4 ? "good" : met >= 2 ? "ok" : "bad",
      text: !r.criteria.mix
        ? `Chỉ dùng ${r.channelsUsed} kênh, phụ thuộc vào một nguồn`
        : !r.criteria.ratio
          ? `Chỉ ${Math.round(r.ratio * 100)}% ứng viên phù hợp, tốn giờ lọc CV`
          : !r.criteria.volume
            ? `Chỉ có ${r.qualified} ứng viên phù hợp, ít lựa chọn`
            : `${r.qualified} ứng viên phù hợp từ ${r.channelsUsed} kênh`,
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
      label: "Lọc CV",
      q: ok === 6 ? "good" : ok >= 4 ? "ok" : "bad",
      text: wrongIn
        ? `Shortlist ${wrongIn.c.name} dù thiếu must-have (đúng ${ok}/6 CV)`
        : wrongOut
          ? `Loại nhầm ${wrongOut.c.name} dù đạt chuẩn (đúng ${ok}/6 CV)`
          : "Đúng cả 6 CV, không tin mù điểm ATS",
      weight: 4,
    })
  }
  if (s.phone) {
    const a = s.phone.asked
    const verified = a.includes("behavioural") || a.includes("skill")
    rows.push({
      stage: "phone",
      time: "14:00",
      label: "Phone screen",
      q: a.includes("personal") || a.includes("leading") ? "bad" : verified ? "good" : "ok",
      text: a.includes("personal")
        ? "Hỏi chuyện riêng tư, trải nghiệm ứng viên giảm mạnh"
        : a.includes("leading")
          ? "Câu hỏi gợi ý sẵn đáp án, chưa kiểm chứng được claim"
          : verified
            ? "Kiểm chứng claim trên CV bằng câu hỏi cụ thể"
            : "Chưa kiểm chứng claim trên CV",
      weight: 3,
    })
  }
  if (s.crisis) {
    const r = HM_REPLIES.find((x) => x.id === s.crisis!.hmReply)
    rows.push({
      stage: "crisis",
      time: "15:45",
      label: "Sự cố",
      q: r?.quality ?? "ok",
      text: (s.crisis.timedOut ? "Hết giờ. " : "") + (r?.why.replace(/\.$/, "") ?? ""),
      weight: 3,
    })
  }
  if (s.offer) {
    const of = s.offer
    const accepted = o.kpi.accepted
    rows.push({
      stage: "offer",
      time: "17:00",
      label: "Offer",
      q: accepted && !of.overBand && of.probation <= 60 && of.rejection !== "ghost" ? "good" : accepted && of.probation <= 60 ? "ok" : "bad",
      text: !accepted
        ? "Ứng viên từ chối offer, phải tuyển lại thêm khoảng 7 ngày"
        : of.probation > 60
          ? `Thử việc ${of.probation} ngày, vượt mức luật cho phép`
          : of.overBand
            ? "Vượt band, phải xin duyệt thêm 3 ngày"
            : of.rejection === "ghost"
              ? "Ứng viên còn lại không nhận được thư từ chối"
              : "Ứng viên nhận offer trong band",
      weight: 6,
    })
  }
  return rows
}

/**
 * Achievement badges, all read from results the game already scores (no new rules).
 * The Boolean one uses the same test as the sourcing feedback ("Chuỗi Boolean cân bằng").
 */
function achievements(s: Session, cvs: CV[], o: Outcome, rows: Row[]) {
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
      name: "Thợ săn Boolean",
      why: "Chuỗi Boolean cân bằng ở bước tìm ứng viên.",
      met: boolGood,
    },
    {
      id: "screening",
      icon: "🎯",
      name: "Lọc chuẩn",
      why: `Lọc đúng cả ${cvs.length} CV.`,
      met: o.screeningCorrect === cvs.length,
    },
    {
      id: "offer",
      icon: "🤝",
      name: "Chốt offer gọn",
      why: "Ứng viên nhận offer trong band.",
      met: !!o.kpi.accepted && !of?.overBand,
    },
    {
      id: "data",
      icon: "⚖️",
      name: "Giữ đúng luật",
      why: "Xử lý dữ liệu ứng viên đúng luật.",
      met: of?.data === "consent" || of?.data === "delete",
    },
    {
      id: "intake",
      icon: "🧭",
      name: "Hỏi đủ intake",
      why: "Hỏi đủ ngày cần người, JD mới và band.",
      met: q("intake") === "good",
    },
    {
      id: "phone",
      icon: "📞",
      name: "Hỏi đúng chỗ",
      why: "Kiểm chứng claim bằng câu hỏi cụ thể.",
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
  const terms = useTermProgress()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)
  const [opened, setOpened] = useState<Set<StageKey>>(() => new Set())
  const [allComps, setAllComps] = useState(false)
  const [more, setMore] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  // KPI numbers count up once, the first time the report opens (not in review)
  const [counted, setCounted] = useState(!!review)
  useEffect(() => {
    if (!revealed || counted) return
    const t = requestAnimationFrame(() => setCounted(true))
    return () => cancelAnimationFrame(t)
  }, [revealed, counted])
  useEffect(() => {
    if (more) moreRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [more])

  const toggle = (id: string) => {
    if (revealed || review) return
    setMetrics((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < REPORT_PICK ? [...m, id] : m))
  }

  if (!revealed || !outcome) {
    const left = REPORT_PICK - metrics.length
    const primary = !review && (
      <NextButton
        label="Gửi báo cáo"
        icon={<Send className="size-4" aria-hidden />}
        arrow={false}
        disabled={metrics.length !== REPORT_PICK}
        reason={`Còn ${left} chỉ số`}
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
      <StepShell stage="dashboard" hint={`Chọn ${REPORT_PICK} con số anh Quân cần nhất.`} focusTitle={`Chọn ${REPORT_PICK} chỉ số`} primary={primary}>
        <div data-decision="report">
        <Situation>Anh Quân đọc báo cáo lúc 17:45 trong 1 phút. Con số nào cho biết tuyển dụng có đúng tiến độ?</Situation>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label={`Chọn ${REPORT_PICK} chỉ số cho báo cáo`}>
          {REPORT_METRICS.map((m) => {
            // the content text writes ranges with a dash; the UI says "đến"
            const full = m.label.replace(/\s*[–—]\s*/g, " đến ")
            const ui = METRIC_UI[m.id] ?? { icon: "•", short: full }
            return (
              <OptionCard key={m.id} multi selected={metrics.includes(m.id)} disabled={!metrics.includes(m.id) && metrics.length >= REPORT_PICK} onToggle={() => toggle(m.id)}>
                <span className="font-semibold" data-opt>
                  <span aria-hidden>{ui.icon}</span> {full}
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
      .replace("{offerResult}", k.accepted ? "ứng viên đã nhận offer" : "ứng viên đã từ chối offer")

  // grade: the existing competency score over the whole day (earned / max), cut-offs in GRADE_CUTOFFS
  const earned = comps.reduce((a, c) => a + c.earned, 0)
  const max = comps.reduce((a, c) => a + c.max, 0)
  const share = max > 0 ? Math.max(0, Math.min(1, earned / max)) : 0
  const grade = gradeOf(share)

  const rows = decisions(session!, cvs, outcome)
  // up to 3 misses as cards (most costly first); everything else goes under "Xem thêm", in time order
  const misses = rows.filter((r) => r.q === "bad").sort((a, b) => b.weight - a.weight)
  const shown = misses.slice(0, 3)
  const rest = rows.filter((r) => !shown.includes(r))
  const flip = (st: StageKey) => {
    const n = new Set(opened)
    if (n.has(st)) n.delete(st)
    else n.add(st)
    setOpened(n)
  }

  // 2 to 3 badges: the earned ones first; when fewer than 2 are earned, locked ones fill up to 2
  const all = achievements(session!, cvs, outcome, rows)
  const earnedBadges = all.filter((a) => a.met).slice(0, 3)
  const badges = earnedBadges.length >= 2 ? earnedBadges : [...earnedBadges, ...all.filter((a) => !a.met).slice(0, 2 - earnedBadges.length)]

  const animated = !reducedMotion()
  const kpis: {
    id: string
    label: string
    name: ReactNode
    value: ReactNode
    target: string
    ok: boolean
    text?: boolean
  }[] = [
    {
      id: "fulfillment",
      label: "Fulfillment",
      name: <Term k="fulfillment">Fulfillment rate</Term>,
      value: <NumberFlow value={counted ? k.fulfillment : 0} suffix="%" animated={animated} />,
      target: `Mục tiêu 100%: tuyển đủ ${k.planned} vị trí ${PLAN.month}. Hôm nay ${k.filled}/${k.planned}.`,
      ok: k.fulfillment >= 100,
    },
    {
      id: "ttf",
      label: "Time-to-fill",
      name: "Time-to-fill dự kiến",
      value: (
        <>
          <NumberFlow value={counted ? k.leadTime : 0} animated={animated} />
          <span className="ml-1 font-body text-base font-semibold">ngày</span>
        </>
      ),
      target: `Mục tiêu tối đa ${PLAN.targetMax} ngày từ lúc đăng tin đến khi ứng viên nhận việc.`,
      ok: k.leadTime <= PLAN.targetMax,
    },
    {
      id: "cx",
      label: "CX",
      name: <Term k="cx">Trải nghiệm ứng viên (CX)</Term>,
      value: <NumberFlow value={counted ? k.cx : 0} locales="vi-VN" format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix="/5" animated={animated} />,
      target: "Mục tiêu từ 4,0/5, tính theo cách bạn đối xử với ứng viên cả ngày.",
      ok: k.cx >= 4,
    },
    {
      id: "risk",
      label: "Rủi ro",
      name: "Rủi ro nghỉ thử việc",
      value: riskLabel(k.risk),
      text: true,
      target: "Mục tiêu: thấp. Tăng khi gây áp lực, thử việc dài hoặc tuyển sai must-have.",
      ok: k.risk < 1,
    },
  ]

  return (
    <StepShell
      stage="dashboard"
      wide
      scored
      focusTitle="Nhiệm vụ hoàn thành"
      hint={
        <span className="flex items-center gap-2">
          <Mascot size={34} />
          <span data-mascot-line>{MASCOT_LINE[grade]}</span>
        </span>
      }
      primary={!review && <NextButton label={nextLabel("dashboard")} onClick={next} />}
    >
      {/* 1. grade stamp + the 4 KPIs as big numbers */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-4 sm:items-center sm:gap-x-6" data-headline>
        <div className="flex flex-col items-center gap-1">
          <div className={cn("stamp max-sm:size-16 max-sm:text-[2.2rem]", animated && "sys-enter")} role="img" aria-label={`Xếp hạng ${grade}`} data-grade={grade}>
            {grade}
          </div>
          <div className="max-w-[7.5rem] text-center text-[12px] leading-tight max-sm:max-w-16" data-grade-cutoffs>
            <div className="num font-semibold">{Math.round(share * 100)}% điểm</div>
            <div className="num flex flex-wrap justify-center gap-x-1.5">
              {GRADE_CUTOFFS.filter((g) => g.min > 0).map((g) => (
                <span key={g.grade} className={cn(g.grade === grade && "font-extrabold")}>
                  {g.grade} ≥{Math.round(g.min * 100)}%
                </span>
              ))}
            </div>
          </div>
          <HypoBadge className="sm:mt-2">Giả định</HypoBadge>
        </div>
        <dl className="grid grid-cols-2 gap-2.5 self-start lg:grid-cols-4">
          {kpis.map((r) => (
            <div key={r.id} className={cn("kpi flex flex-col gap-1", !r.ok && "bg-accent-50")} data-kpi={r.ok ? "ok" : "miss"}>
              <dt className="text-sm font-semibold">{r.label}</dt>
              <dd className={cn("big-num num max-sm:text-[1.8rem]", r.text && "text-[1.6rem] leading-tight max-sm:text-[1.4rem]")}>{r.value}</dd>
              <dd>
                <span className={cn("badge", r.ok ? "badge--ok" : "badge--warn")}>
                  {r.ok ? "✓ Đạt" : "⚠ Hụt"}
                  <span className="sr-only"> mục tiêu</span>
                </span>
              </dd>
              <dd className="sr-only">{r.target}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* v1.8.2: points per step out of the step's maximum, and the 2 decisions that cost the most */}
      <ScoreBreakdown outcome={outcome} />

      {/* 2. at most 3 closed "Cần xem lại" cards, and the badges */}
      <div className="mt-5 grid gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-labelledby="dec-h">
          <h3 id="dec-h" className="mb-1.5 text-[1rem]">
            Cần xem lại
          </h3>
          {shown.length ? (
            <ul className="space-y-2">
              {shown.map((r) => {
                const open = opened.has(r.stage)
                const note = EXPERT_NOTE[r.stage]
                return (
                  <li key={r.stage} className="rounded-[12px] border-[1.5px] border-soft-line bg-accent-50" data-verdict="bad">
                    <button
                      type="button"
                      onClick={() => flip(r.stage)}
                      aria-expanded={open}
                      aria-controls={`exp-${r.stage}`}
                      className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left font-display font-extrabold hover:bg-hover"
                      data-timeline={r.stage}
                    >
                      <span aria-hidden>⚠</span>
                      <span className="sr-only">Cần xem lại:</span>
                      <span className="num text-sm font-semibold">{r.time}</span>
                      <span className="min-w-0 flex-1">{r.label}</span>
                      <span className="text-sm text-link" aria-hidden>
                        ℹ
                      </span>
                      <ChevronDown className={cn("size-4 transition-transform duration-150", open && "rotate-180")} aria-hidden />
                    </button>
                    {open && (
                      <div id={`exp-${r.stage}`} className="space-y-1.5 px-3 pb-2.5 text-sm leading-snug">
                        <p>{r.text}.</p>
                        {note && (
                          <p className="border-l-[3px] border-tangerine pl-2.5" data-note>
                            <b>TA có kinh nghiệm:</b> {note}
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-1.5 font-semibold">
              <span className="badge badge--ok">✓ Không có</span>
            </p>
          )}
        </section>

        <section aria-labelledby="achv-h">
          <h3 id="achv-h" className="sr-only">
            Huy hiệu
          </h3>
          <ul className="flex flex-wrap gap-2" data-badges>
            {badges.map((b) => (
              <li key={b.id} className={cn("achv", b.met ? "shadow-sticker-sm border-ink" : "border-dashed")} title={b.why} data-achv={b.id} data-earned={b.met || undefined}>
                <span aria-hidden>{b.met ? b.icon : "🔒"}</span>
                {b.name}
                <span className="sr-only">{b.met ? `, đã đạt: ${b.why}` : ", chưa mở"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap items-center gap-2 font-semibold" data-terms>
            <span>
              Thẻ thuật ngữ đã nhặt:{" "}
              <span className="num">
                {terms.collected}/{terms.total}
              </span>
            </span>
            {terms.all && (
              <span className="achv border-ink shadow-sticker-sm" data-achv="dictionary">
                <span aria-hidden>📒</span> Từ điển sống
              </span>
            )}
          </p>
        </section>
      </div>

      {/* 3. competencies and the rest, on demand */}
      <div ref={moreRef} className="mt-5 scroll-mt-20">
        <Toggle open={more} onClick={() => setMore(!more)} controls="dash-more" data-more>
          Xem thêm
        </Toggle>

        {more && (
          <div id="dash-more" className="mt-3 space-y-5 pb-4 text-sm">
            <section className="rounded-[12px] border-[1.5px] border-soft-line bg-card px-3 py-2.5" aria-labelledby="comp-h">
              <h3 id="comp-h" className="mb-1 text-[1rem]">
                Năng lực
              </h3>
              <p className="mb-2">
                <b>✓ Mạnh nhất:</b> {lowerFirst(COMP_VI[strongest.key])}. <b>⚠ Cần luyện:</b> {weak2.map((c) => lowerFirst(COMP_VI[c.key])).join(", ")}.
              </p>
              <Toggle open={allComps} onClick={() => setAllComps(!allComps)} controls="comp-all" data-all-comps>
                Tất cả năng lực
              </Toggle>
              {allComps && (
                <ul id="comp-all" className="mt-2 space-y-1.5" data-comps>
                  {comps.map((c) => {
                    const top = c.key === strongest.key
                    const low = weak2.some((w) => w.key === c.key)
                    return (
                      <li key={c.key} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3.5rem] items-center gap-2" title={c.name} data-comp={top ? "top" : low ? "low" : undefined}>
                        <span className={cn((top || low) && "font-semibold")}>
                          {COMP_VI[c.key]}
                          {(top || low) && <span className="sr-only">{top ? ", mạnh nhất" : ", cần luyện"}</span>}
                        </span>
                        <span className="match" aria-hidden>
                          <span className={cn(top ? "bg-mint" : low ? "!bg-tangerine" : "!bg-butter")} style={{ width: `${Math.max(2, c.pct)}%` }} />
                        </span>
                        <span className="num text-right font-semibold">
                          {top ? "✓ " : low ? "⚠ " : ""}
                          {c.pct}%
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
              <p className="mt-2">Điểm chỉ phản ánh lựa chọn trong trò chơi, không phải đánh giá năng lực thật.</p>
            </section>
            <div className="grid gap-5 lg:grid-cols-2">
              <section aria-labelledby="rest-h">
                <h3 id="rest-h" className="mb-1.5 text-[1rem]">
                  Các quyết định khác
                </h3>
                {rest.length ? (
                  <ol id="dec-rest" className="divide-y divide-soft-line rounded-[12px] border-[1.5px] border-soft-line bg-card">
                    {rest.map((r) => {
                      const v = VERDICT[r.q]
                      return (
                        <li key={r.stage} className="flex flex-wrap items-baseline gap-x-3 px-3 py-1.5" data-verdict={r.q}>
                          <span className="font-semibold">
                            <span aria-hidden>{v.icon}</span> {v.word}
                          </span>
                          <span className="num font-semibold">{r.time}</span>
                          <span className="min-w-0 flex-1">
                            <b>{r.label}:</b> {r.text}
                          </span>
                        </li>
                      )
                    })}
                  </ol>
                ) : (
                  <p>Không có.</p>
                )}
                <h3 className="mb-1.5 mt-4 text-[1rem]">Mục tiêu KPI</h3>
                <ul className="list-disc space-y-1 pl-5">
                  {kpis.map((r) => (
                    <li key={r.id}>
                      <b>{r.name}:</b> {r.target}
                    </li>
                  ))}
                </ul>
                <h3 className="mb-1.5 mt-4 text-[1rem]">Huy hiệu</h3>
                <ul className="space-y-1">
                  {all.map((b) => (
                    <li key={b.id}>
                      <span aria-hidden>{b.met ? b.icon : "🔒"}</span> <b>{b.name}:</b> {b.why} {b.met ? "✓ Đã đạt." : "Chưa mở."}
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="funnel-h">
                <h3 id="funnel-h" className="mb-1.5 text-[1rem]">
                  <Term k="conversion">Conversion</Term> giữa các vòng
                </h3>
                <table className="num w-full overflow-hidden rounded-[12px] border-[1.5px] border-soft-line bg-card text-left">
                  <thead className="border-b border-soft-line bg-peach">
                    <tr>
                      <th scope="col" className="px-3 py-1.5 font-semibold">
                        Vòng
                      </th>
                      <th scope="col" className="px-3 py-1.5 text-right font-semibold">
                        Số người
                      </th>
                      <th scope="col" className="px-3 py-1.5 text-right font-semibold">
                        Đi tiếp
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-soft-line">
                    {outcome.funnel.map((f, i) => {
                      const prev = outcome.funnel[i - 1]?.value
                      return (
                        <tr key={f.stage}>
                          <th scope="row" className="px-3 py-1 font-medium">
                            {f.stage}
                          </th>
                          <td className="px-3 py-1 text-right">{f.value}</td>
                          <td className="px-3 py-1 text-right">{i > 0 && prev ? `${Math.round((f.value / prev) * 100)}%` : ""}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <h3 className="mb-1.5 mt-4 text-[1rem]">Tưởng rằng và thực tế</h3>
                <ul className="divide-y divide-soft-line rounded-[12px] border-[1.5px] border-soft-line bg-card">
                  {MYTHS.map((m) => (
                    <li key={m.myth} className="space-y-1.5 p-3">
                      <p>
                        <b>Tưởng rằng:</b> {m.myth}
                      </p>
                      <p>
                        <b>Hôm nay:</b> {fill(m.reality)}
                      </p>
                      <FactChip k={m.fact} />
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}
      </div>
    </StepShell>
  )
}

/** Quiet "ℹ label ▾" disclosure button (same look as Chi tiết), keeps the test hooks. */
function Toggle({
  open,
  onClick,
  controls,
  children,
  ...rest
}: {
  open: boolean
  onClick: () => void
  controls: string
  children: ReactNode
} & Record<`data-${string}`, unknown>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      className="inline-flex items-center gap-1 rounded-md text-sm font-semibold text-link hover:underline"
      {...rest}
    >
      <span aria-hidden>ℹ</span> {children}
      <ChevronDown className={cn("size-3.5 transition-transform duration-150", open && "rotate-180")} aria-hidden />
    </button>
  )
}

/** "Điểm theo bước": 09:00 to 17:45, earned / max per step, then the 2 decisions that lost the most points. */
function ScoreBreakdown({ outcome }: { outcome: Outcome }) {
  const steps = stepBreakdown(outcome.groups)
  const worst = costliest(outcome.groups, 2)
  const total = outcome.ledger.reduce((a, e) => a + e.points, 0) * XP_PER_POINT
  const max = steps.reduce((a, st) => a + st.max, 0)
  return (
    <section className="mt-5 rounded-[12px] border-[1.5px] border-soft-line bg-card px-3 py-2.5" aria-labelledby="steps-h" data-score-breakdown>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id="steps-h" className="text-[1rem]">
          <span aria-hidden>⭐</span> {METERS.score.name} theo bước
        </h3>
        <span className="num font-semibold" data-breakdown-total={total}>
          {pts(total)}/{max}
        </span>
        <button type="button" onClick={openScoreHistory} className="ml-auto text-sm font-semibold text-link hover:underline" data-history-open>
          📜 Lịch sử điểm
        </button>
      </div>
      <ol className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {steps.map((st) => {
          const pct = st.max > 0 ? Math.max(0, Math.min(100, (st.earned / st.max) * 100)) : 0
          return (
            <li key={st.step} className="rounded-[10px] border-[1.5px] border-soft-line bg-cream/60 px-2 py-1.5" data-step-points={st.step}>
              <div className="flex items-baseline justify-between gap-1 text-[12px]">
                <span className="num font-semibold">{st.time}</span>
                <span className="num font-extrabold">
                  {pts(st.earned)}/{st.max}
                </span>
              </div>
              <div className="truncate text-[13px] font-semibold">{st.name}</div>
              <span className="match mt-1 block" aria-hidden>
                <span style={{ width: `${pct}%` }} />
              </span>
            </li>
          )
        })}
      </ol>
      {worst.length > 0 && (
        <div className="mt-2 text-sm" data-costliest>
          <b>Mất nhiều điểm nhất:</b>{" "}
          {worst.map((g, i) => (
            <span key={g.id}>
              {i > 0 && "; "}
              {g.label} <span className="num font-semibold text-danger-700">−{g.lost}</span>
            </span>
          ))}
          .
        </div>
      )}
    </section>
  )
}

