import NumberFlow from "@number-flow/react"
import { AlertTriangle, Check, ChevronDown, Info, Minus } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { FactChip, HypoBadge, OptionCard } from "@/components/bits"
import { NextButton, StepShell, Task } from "@/components/StepShell"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PLAN } from "@/content/company"
import { HM_REPLIES } from "@/content/crisis"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import { type StageKey, nextLabel } from "@/content/steps"
import { EXPERT_NOTE } from "@/content/timeline"
import type { CompKey } from "@/content/types"
import type { CV } from "@/game/cvgen"
import { judgeCV, riskLabel, sourcingResult, type Outcome } from "@/game/engine"
import type { Session } from "@/game/session"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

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
type Row = { stage: StageKey; time: string; label: string; text: string; q: Q; weight: number }

const VERDICT: Record<Q, { word: string; icon: ReactNode; cls: string }> = {
  good: { word: "Tốt", icon: <Check className="size-4" aria-hidden />, cls: "text-brand-800" },
  ok: { word: "Tạm được", icon: <Minus className="size-4" aria-hidden />, cls: "text-gray-900" },
  bad: { word: "Cần xem lại", icon: <AlertTriangle className="size-4" aria-hidden />, cls: "text-accent-800" },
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
    const judged = cvs.map((c) => ({ c, j: judgeCV(c, s.screening!.decisions[c.id]) }))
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

export function Dashboard() {
  const { session, cvs, outcome, update, next, review } = useGame()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)
  const [opened, setOpened] = useState<Set<StageKey>>(() => new Set())
  const [others, setOthers] = useState(false)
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
  const sorted = [...comps].sort((a, b) => a.pct - b.pct)
  const strongest = comps.find((c) => c.key === outcome.strongest) ?? sorted[sorted.length - 1]
  const weakest = sorted.find((c) => c.key !== strongest.key) ?? sorted[0]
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

  const rows = decisions(session!, cvs, outcome)
  // up to 3 misses as cards (most costly first); everything else folds into one line, in time order
  const misses = rows.filter((r) => r.q === "bad").sort((a, b) => b.weight - a.weight)
  const shown = misses.slice(0, 3)
  const rest = rows.filter((r) => !shown.includes(r))
  const count = (q: Q) => rest.filter((r) => r.q === q).length
  const restParts = [count("bad") && `${count("bad")} cần xem lại khác`, count("ok") && `${count("ok")} tạm được`, count("good") && `${count("good")} tốt`].filter(Boolean) as string[]
  const restAllGood = rest.every((r) => r.q === "good")
  const restLabel = restParts.length ? restParts.join(", ").replace(/^(\d+) /, "$1 quyết định ") : ""
  const flip = (st: StageKey) => {
    const n = new Set(opened)
    if (n.has(st)) n.delete(st)
    else n.add(st)
    setOpened(n)
  }
  const weak2 = sorted.filter((c) => c.key !== strongest.key).slice(0, 2)

  const kpis: { label: string; value: ReactNode; target: string; ok: boolean }[] = [
    {
      label: "Fulfillment rate",
      value: <NumberFlow value={counted ? k.fulfillment : 0} suffix="%" />,
      target: `Mục tiêu 100%: tuyển đủ ${k.planned} vị trí ${PLAN.month}. Hôm nay ${k.filled}/${k.planned}.`,
      ok: k.fulfillment >= 100,
    },
    {
      label: "Time-to-fill dự kiến",
      value: <NumberFlow value={counted ? k.leadTime : 0} suffix=" ngày" />,
      target: `Mục tiêu tối đa ${PLAN.targetMax} ngày từ lúc đăng tin đến khi ứng viên nhận việc.`,
      ok: k.leadTime <= PLAN.targetMax,
    },
    {
      label: "Trải nghiệm ứng viên",
      value: <NumberFlow value={counted ? k.cx : 0} locales="vi-VN" format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix="/5" />,
      target: "Mục tiêu từ 4,0/5, tính theo cách bạn đối xử với ứng viên cả ngày.",
      ok: k.cx >= 4,
    },
    {
      label: "Rủi ro nghỉ thử việc",
      value: riskLabel(k.risk),
      target: "Mục tiêu: thấp. Tăng khi gây áp lực, thử việc dài hoặc tuyển sai must-have.",
      ok: k.risk < 1,
    },
  ]

  return (
    <StepShell stage="dashboard" bare primary={<NextButton label={nextLabel("dashboard")} onClick={next} />} wide>
      {/* 1. the result and the 4 KPIs */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pt-2">
        <div>
          <p className="num text-[2rem] font-semibold leading-tight" data-headline>
            {k.filled}/{k.planned} vị trí, {k.leadTime} ngày
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-base font-semibold text-accent-800">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            Cần luyện: {lowerFirst(COMP_VI[weakest.key])}
          </p>
        </div>
        <HypoBadge>Số liệu giả định</HypoBadge>
      </div>

      <dl className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((r) => (
          <Tooltip key={r.label}>
            <TooltipTrigger asChild>
              <div
                tabIndex={0}
                className={cn("rounded-lg border px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring", r.ok ? "bg-card" : "border-accent-200 bg-accent-50 text-accent-800")}
                data-kpi={r.ok ? "ok" : "miss"}
              >
                <dt className="text-sm font-medium">{r.label}</dt>
                <dd className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="num text-[1.625rem] font-semibold leading-tight">{r.value}</span>
                  <span className={cn("inline-flex items-center gap-1 text-sm font-semibold", r.ok ? "text-brand-800" : "text-accent-800")}>
                    {r.ok ? <Check className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}
                    {r.ok ? "Đạt" : "Chưa đạt"}
                  </span>
                </dd>
                <dd className="sr-only">{r.target}</dd>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-60 text-[13px]">{r.target}</TooltipContent>
          </Tooltip>
        ))}
      </dl>

      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* 2. only what needs review; good decisions fold into one line */}
        <section aria-labelledby="dec-h">
          <h2 id="dec-h" className="mb-2 text-base">
            Cần xem lại
          </h2>
          {shown.length ? (
            <ul className="space-y-2">
              {shown.map((r) => {
                const open = opened.has(r.stage)
                const note = EXPERT_NOTE[r.stage]
                return (
                  <li key={r.stage} className="rounded-lg border border-accent-200 bg-accent-50 px-4 py-2.5" data-verdict="bad">
                    <p className="text-[15px] leading-snug">
                      <span className="mr-2 inline-flex items-center gap-1 font-semibold text-accent-800">
                        <AlertTriangle className="size-4 self-center" aria-hidden />
                        <span className="num">{r.time}</span> {r.label}
                      </span>
                      {r.text}.
                    </p>
                    {note && (
                      <>
                        <button
                          type="button"
                          onClick={() => flip(r.stage)}
                          aria-expanded={open}
                          aria-controls={`exp-${r.stage}`}
                          className="mt-1 inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-800 hover:underline"
                          data-timeline={r.stage}
                        >
                          Xem cách TA có kinh nghiệm làm
                          <ChevronDown className={cn("size-4 transition-transform duration-150", open && "rotate-180")} aria-hidden />
                        </button>
                        {open && (
                          <p id={`exp-${r.stage}`} className="mt-1 border-l-2 border-primary pl-3 text-sm leading-snug" data-note>
                            {note}
                          </p>
                        )}
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="flex items-center gap-1.5 rounded-lg border bg-card px-4 py-2.5 text-[15px] font-medium text-brand-800">
              <Check className="size-4" aria-hidden /> Không có quyết định nào cần xem lại.
            </p>
          )}
          {rest.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setOthers(!others)}
                aria-expanded={others}
                aria-controls="dec-rest"
                className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-brand-800 hover:underline"
                data-others
              >
                {restAllGood && <Check className="size-4" aria-hidden />}
                {restLabel}
                <ChevronDown className={cn("size-4 transition-transform duration-150", others && "rotate-180")} aria-hidden />
              </button>
              {others && (
                <ol id="dec-rest" className="mt-2 divide-y rounded-lg border bg-card">
                  {rest.map((r) => {
                    const v = VERDICT[r.q]
                    return (
                      <li key={r.stage} className="flex flex-wrap items-baseline gap-x-3 px-4 py-1.5 text-sm" data-verdict={r.q}>
                        <span className={cn("inline-flex items-center gap-1 font-semibold", v.cls)}>
                          <span className="self-center">{v.icon}</span>
                          {v.word}
                        </span>
                        <span className="num font-semibold">{r.time}</span>
                        <span className="min-w-0 flex-1">
                          <span className="font-semibold">{r.label}:</span> {r.text}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          )}
        </section>

        {/* 3. competencies: strongest and the 2 weakest; the full list on demand */}
        <section aria-labelledby="comp-h">
          <h2 id="comp-h" className="mb-2 flex items-center gap-1.5 text-base">
            Năng lực
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="rounded-full p-0.5 hover:bg-hover" aria-label="Điểm năng lực tính thế nào">
                  <Info className="size-4" aria-hidden />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-60 text-[13px]">Điểm chỉ phản ánh lựa chọn trong trò chơi, không phải đánh giá năng lực thật.</TooltipContent>
            </Tooltip>
          </h2>
          <ul className="space-y-2">
            {[strongest, ...weak2].map((c, i) => {
              const top = i === 0
              return (
                <li
                  key={c.key}
                  className={cn("flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-[15px] font-semibold", top ? "border-brand-200 bg-brand-50 text-brand-800" : "border-accent-200 bg-accent-50 text-accent-800")}
                  data-comp={top ? "top" : "low"}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {top ? <Check className="size-4 shrink-0" aria-hidden /> : <AlertTriangle className="size-4 shrink-0" aria-hidden />}
                    {COMP_VI[c.key]}
                    <span className="sr-only">{top ? ", mạnh nhất" : ", cần luyện"}</span>
                  </span>
                  <span className="num">{c.pct}%</span>
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            onClick={() => setAllComps(!allComps)}
            aria-expanded={allComps}
            aria-controls="comp-all"
            className="mt-2 inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-800 hover:underline"
            data-all-comps
          >
            {allComps ? "Thu gọn" : "Xem tất cả năng lực"}
            <ChevronDown className={cn("size-4 transition-transform duration-150", allComps && "rotate-180")} aria-hidden />
          </button>
          {allComps && (
            <ul id="comp-all" className="mt-2 space-y-1 rounded-lg border bg-card px-4 py-2.5" data-comps>
              {comps.map((c) => {
                const top = c.key === strongest.key
                const low = weak2.some((w) => w.key === c.key)
                return (
                  <li key={c.key} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_2.75rem] items-center gap-2 text-sm">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span tabIndex={0} className={cn("rounded-sm", (top || low) && "font-semibold", low && "text-accent-800", top && "text-brand-800")}>
                          {COMP_VI[c.key]}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs text-[13px]">{c.name}</TooltipContent>
                    </Tooltip>
                    <div className="h-2 rounded-full bg-gray-200" aria-hidden>
                      <div className={cn("h-full rounded-full", top ? "bg-primary" : low ? "bg-accent-600" : "bg-gray-500")} style={{ width: `${Math.max(2, c.pct)}%` }} />
                    </div>
                    <span className={cn("num text-right font-semibold", low && "text-accent-800", top && "text-brand-800")}>{c.pct}%</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <div ref={moreRef} className="mt-6 scroll-mt-20">
        <button
          type="button"
          onClick={() => setMore(!more)}
          aria-expanded={more}
          aria-controls="dash-more"
          className="inline-flex items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline"
          data-more
        >
          {more ? "Thu gọn" : "Xem thêm: phễu tuyển dụng, tưởng rằng và thực tế"}
          <ChevronDown className={cn("size-4 transition-transform duration-150", more && "rotate-180")} aria-hidden />
        </button>
        {more && (
          <div id="dash-more" className="mt-3 grid gap-5 pb-4 lg:grid-cols-2">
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
      </div>
    </StepShell>
  )
}
