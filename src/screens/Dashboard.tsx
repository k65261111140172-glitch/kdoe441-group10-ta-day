import NumberFlow from "@number-flow/react"
import { AlertTriangle, Check, ChevronDown, Minus } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { FactChip, HypoBadge, OptionCard } from "@/components/bits"
import { NextButton, StepShell, Task } from "@/components/StepShell"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PLAN } from "@/content/company"
import { HM_REPLIES } from "@/content/crisis"
import { MYTHS } from "@/content/myths"
import { REPORT_METRICS, REPORT_PICK } from "@/content/offer"
import { type StageKey } from "@/content/steps"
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

/** Thin bar: how far the value is along its scale, with an optional tick at the target. */
function Bar({ fill, mark, miss }: { fill: number; mark?: number; miss: boolean }) {
  return (
    <div className="relative mt-1.5 h-1.5 rounded-full bg-gray-200" aria-hidden>
      <div className={cn("h-full rounded-full", miss ? "bg-accent-600" : "bg-primary")} style={{ width: `${Math.max(3, Math.min(100, fill * 100))}%` }} />
      {mark !== undefined && <span className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-gray-900" style={{ left: `calc(${mark * 100}% - 1px)` }} />}
    </div>
  )
}

export function Dashboard() {
  const { session, cvs, outcome, update, next, review } = useGame()
  const saved = session?.report?.metrics
  const [metrics, setMetrics] = useState<string[]>(saved ?? [])
  const [revealed, setRevealed] = useState(!!saved)
  const [opened, setOpened] = useState<Set<StageKey> | null>(null)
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
  // the weakest one, plus the second weakest when it is also under 60%
  const weak = new Set<CompKey>([sorted[0]?.key, ...(sorted[1] && sorted[1].pct < 60 && sorted[1].key !== strongest?.key ? [sorted[1].key] : [])].filter(Boolean) as CompKey[])
  const weakest = sorted[0]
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
  // misses first (most costly on top), the rest in time order
  const ordered = [...rows.filter((r) => r.q === "bad").sort((a, b) => b.weight - a.weight), ...rows.filter((r) => r.q !== "bad")]
  // the 1–2 most important misses are open by default
  const defaultOpen = new Set(ordered.filter((r) => r.q === "bad").slice(0, 2).map((r) => r.stage))
  const isOpen = (st: StageKey) => (opened ?? defaultOpen).has(st)
  const flip = (st: StageKey) => {
    const n = new Set(opened ?? defaultOpen)
    if (n.has(st)) n.delete(st)
    else n.add(st)
    setOpened(n)
  }

  const headline = `Bạn tuyển được ${k.filled}/${k.planned} vị trí trong ${k.leadTime} ngày. Mạnh nhất: ${lowerFirst(COMP_VI[strongest.key])}. Cần luyện: ${lowerFirst(COMP_VI[weakest.key])}.`

  const kpis: { label: string; value: ReactNode; target: string; ok: boolean; fill: number; mark?: number }[] = [
    {
      label: "Fulfillment rate",
      value: <NumberFlow value={counted ? k.fulfillment : 0} suffix="%" />,
      target: `Mục tiêu 100% (${k.filled}/${k.planned} vị trí ${PLAN.month})`,
      ok: k.fulfillment >= 100,
      fill: k.fulfillment / 100,
    },
    {
      label: "Time-to-fill dự kiến",
      value: <NumberFlow value={counted ? k.leadTime : 0} suffix=" ngày" />,
      target: `Mục tiêu tối đa ${PLAN.targetMax} ngày`,
      ok: k.leadTime <= PLAN.targetMax,
      fill: k.leadTime / 30,
      mark: PLAN.targetMax / 30,
    },
    {
      label: "Trải nghiệm ứng viên",
      value: <NumberFlow value={counted ? k.cx : 0} locales="vi-VN" format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix="/5" />,
      target: "Mục tiêu từ 4,0",
      ok: k.cx >= 4,
      fill: k.cx / 5,
      mark: 4 / 5,
    },
    {
      label: "Rủi ro nghỉ thử việc",
      value: riskLabel(k.risk),
      target: "Mục tiêu: thấp",
      ok: k.risk < 1,
      fill: Math.min(1, (k.risk + 0.4) / 4),
      mark: 1 / 4,
    },
  ]

  return (
    <StepShell stage="dashboard" task={<Task n="Bước 2/2">Xem kết quả và mở dòng cần xem lại.</Task>} primary={<NextButton label="Tiếp tục: Suy ngẫm" onClick={next} />} wide>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-lg font-semibold leading-snug" data-headline>
          {headline}
        </p>
        <HypoBadge>Số liệu giả định</HypoBadge>
      </div>

      <dl className="mb-2.5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((r) => (
          <div key={r.label} className={cn("rounded-lg border px-3.5 py-2", r.ok ? "bg-card" : "border-accent-200 bg-accent-50 text-accent-800")} data-kpi={r.ok ? "ok" : "miss"}>
            <dt className="flex items-center justify-between gap-2 text-sm font-medium">
              {r.label}
              <span className={cn("inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold", r.ok ? "text-brand-800" : "text-accent-800")}>
                {r.ok ? <Check className="size-3.5" aria-hidden /> : <AlertTriangle className="size-3.5" aria-hidden />}
                {r.ok ? "Đạt" : "Chưa đạt"}
              </span>
            </dt>
            <dd className="num text-[1.375rem] font-semibold leading-tight">{r.value}</dd>
            <dd>
              <Bar fill={r.fill} mark={r.mark} miss={!r.ok} />
              <span className="mt-0.5 block text-[13px]">{r.target}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-labelledby="dec-h">
          <h2 id="dec-h" className="mb-1.5 flex items-baseline justify-between gap-2 text-base">
            Quyết định của bạn
            <span className="text-[13px] font-medium">Điều cần xem lại ở trên cùng</span>
          </h2>
          <ol className="divide-y rounded-lg border bg-card">
            {ordered.map((r) => {
              const v = VERDICT[r.q]
              const open = isOpen(r.stage)
              const note = EXPERT_NOTE[r.stage]
              return (
                <li key={r.stage} className={cn(r.q === "bad" && "bg-accent-50")} data-verdict={r.q}>
                  <button
                    type="button"
                    onClick={() => flip(r.stage)}
                    aria-expanded={open}
                    aria-controls={`exp-${r.stage}`}
                    className="flex w-full items-start gap-3 px-3.5 py-1.5 text-left hover:bg-hover"
                    data-timeline={r.stage}
                  >
                    <span className="flex w-[5.75rem] shrink-0 flex-col sm:w-auto sm:flex-row sm:gap-3">
                      <span className="num w-11 pt-px text-sm font-semibold">{r.time}</span>
                      <span className={cn("inline-flex items-center gap-1 pt-px text-[13px] font-semibold sm:w-[6.5rem]", v.cls)}>
                        {v.icon}
                        {v.word}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 text-sm leading-snug">
                      <span className="font-semibold">{r.label}:</span> {r.text}
                    </span>
                    <ChevronDown className={cn("mt-0.5 size-4 shrink-0 transition-transform duration-150", open && "rotate-180")} aria-hidden />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && note && (
                      <motion.div
                        id={`exp-${r.stage}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="mb-1.5 ml-3.5 mr-3.5 border-l-2 border-primary pl-3 text-sm leading-snug sm:ml-[10.6rem]">
                          <span className="font-semibold">TA có kinh nghiệm sẽ </span>
                          {lowerFirst(note)}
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
          <h2 id="comp-h" className="mb-1.5 text-base">
            Năng lực qua các lựa chọn
          </h2>
          <ul className="space-y-1 rounded-lg border bg-card px-3.5 py-2" data-comps>
            {comps.map((c) => {
              const top = c.key === strongest.key
              const low = weak.has(c.key)
              return (
                <li key={c.key} className="grid grid-cols-[9.5rem_minmax(0,1fr)_2.75rem] items-center gap-2 text-sm" data-comp={top ? "top" : low ? "low" : undefined}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className={cn("truncate rounded-sm", (top || low) && "font-semibold", low && "text-accent-800", top && "text-brand-800")}>
                        {COMP_VI[c.key]}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-[13px]">{c.name}</TooltipContent>
                  </Tooltip>
                  <div className="h-2 rounded-full bg-gray-200" aria-hidden>
                    <div className={cn("h-full rounded-full", top ? "bg-primary" : low ? "bg-accent-600" : "bg-gray-500")} style={{ width: `${Math.max(2, c.pct)}%` }} />
                  </div>
                  <span className={cn("num text-right font-semibold", low && "text-accent-800", top && "text-brand-800")}>
                    {c.pct}%<span className="sr-only">{top ? ", mạnh nhất" : low ? ", cần luyện" : ""}</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-1.5 text-[13px]">Điểm chỉ phản ánh lựa chọn trong trò chơi, không phải đánh giá năng lực thật.</p>
        </section>
      </div>

      <div ref={moreRef} className="mt-3 scroll-mt-20">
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
