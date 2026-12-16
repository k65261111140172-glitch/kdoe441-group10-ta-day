import NumberFlow, { NumberFlowGroup } from "@number-flow/react"
import { Check, ChevronDown, Music, SlidersHorizontal, Volume2, VolumeX } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { DropdownMenu, Switch } from "radix-ui"
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { PLAN } from "@/content/company"
import { METERS } from "@/content/scoring"
import { NAV_STEPS, STEPS, stageIndex, type StageKey } from "@/content/steps"
import { useGame } from "@/game/store"
import { GlossaryButton } from "@/components/glossary"
import { InboxButton } from "@/components/inbox"
import { AnchoredCard, useHoverCard } from "@/components/anchored"
import { MeterInfo, ScoreDeltaStrip, ScoreHint } from "@/components/meters"
import { Mascot } from "@/components/SystemToast"
import { playSfx } from "@/lib/sound"
import { GRADE_CUTOFFS, pts, xpInfo } from "@/lib/xp"
import { gotoStage, hashStage, resolveView, useHash } from "@/lib/nav"
import { setSettings, useSettings } from "@/lib/settings"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

/**
 * v1.8 HUD. One row, 60px: mascot, clock, 7 day dots, the "Điểm năng lực" meter, KPI chips | glossary, inbox, sound.
 * v1.8.2: every meter is named and opens its card; score changes show for ~3 s in a row under it (ScoreDeltaStrip).
 */
export function TopBar() {
  const { session, outcome, clockExtra, cvs } = useGame()
  const hash = useHash()
  const stage = session?.stage ?? "welcome"
  const inGame = !!session && stage !== "welcome"
  const showNav = inGame && stageIndex(stage) >= stageIndex("intake")
  const view = session ? resolveView(hashStage(hash), stage).view : stage
  const k = outcome?.kpi
  const minutes = STEPS[stage].clock + clockExtra
  const xp = useMemo(() => (session && inGame ? xpInfo(session, stage, cvs) : undefined), [session, stage, cvs, inGame])
  const row = useRef<HTMLDivElement>(null)
  const meter = useRef<HTMLDivElement>(null)
  const [indent, setIndent] = useState(0)
  // line the score changes up under the meter (desktop); full width on phones
  useLayoutEffect(() => {
    const measure = () => {
      const m = meter.current?.getBoundingClientRect()
      const r = row.current?.getBoundingClientRect()
      setIndent(m && r && m.width && window.innerWidth >= 768 ? Math.max(0, Math.min(m.left - r.left - 12, r.width - 420)) : 0)
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [showNav, stage])

  return (
    <header className="hud sticky top-0 z-40" data-hud-pipeline={k?.pipeline}>
      <div ref={row} className="mx-auto flex h-[58px] max-w-7xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <a href="#" className={cn("flex shrink-0 items-center gap-2 rounded-md", inGame && "max-[429px]:hidden")} aria-label="TA Day-in-Life, màn hình chính">
          <Mascot size={34} />
          {!inGame && <span className="font-display text-base font-extrabold max-sm:hidden">TA Day-in-Life</span>}
        </a>
        {inGame && <GameClock minutes={minutes} />}

        {showNav && session && (
          <>
            <StepDots stage={stage} view={view} />
            <StepMenu stage={stage} view={view} kpi={k} />
          </>
        )}
        {showNav && xp && (
          <div ref={meter} className="shrink-0">
            <ScoreMeter xp={xp.xp} max={xp.xpMax} />
            <ScoreHint />
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {showNav && k && <KpiStrip kpi={k} />}
          <GlossaryButton />
          <InboxButton />
          <AudioControls />
        </div>
      </div>
      {showNav && <ScoreDeltaStrip indent={indent} />}
    </header>
  )
}

function GameClock({ minutes }: { minutes: number }) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const label = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
  return (
    <div className="hud__clock flex shrink-0 items-center gap-1" role="timer" aria-label={`Giờ trong game ${label}`}>
      <span aria-hidden className="text-base max-sm:hidden">⏱</span>
      <span className="num leading-none" aria-hidden data-clock={label}>
        <NumberFlowGroup>
          <NumberFlow value={h} format={{ minimumIntegerDigits: 2 }} transformTiming={{ duration: 250, easing: "ease-out" }} />
          :
          <NumberFlow value={m} format={{ minimumIntegerDigits: 2 }} transformTiming={{ duration: 250, easing: "ease-out" }} digits={{ 1: { max: 5 } }} />
        </NumberFlowGroup>
      </span>
    </div>
  )
}

type StepState = "done" | "current" | "locked"
function stepState(s: StageKey, current: StageKey): StepState {
  if (s === current) return "current"
  return stageIndex(s) < stageIndex(current) ? "done" : "locked"
}

/** Desktop: the 7 day dots (done mint, now tangerine). Done dots reopen the step; names in tooltips. */
function StepDots({ stage, view }: { stage: StageKey; view: StageKey }) {
  return (
    <nav aria-label="Các bước" className="hidden shrink-0 lg:block">
      <ol className="flex items-center gap-0.5">
        {NAV_STEPS.map((n, i) => {
          const st = stepState(n.stage, stage)
          const viewed = n.stage === view
          const label = `Bước ${i + 1}: ${n.label}${st === "current" ? ", đang làm" : st === "done" ? ", đã xong, bấm để xem lại" : ", chưa mở"}`
          return (
            <li key={n.stage} className="flex items-center">
              {i > 0 && <span aria-hidden className={cn("h-0.5 w-2", st === "locked" ? "bg-soft-line" : "bg-ink")} />}
              <StepDot label={label} locked={st === "locked"}>
                <button
                  type="button"
                  disabled={st === "locked"}
                  onClick={() => gotoStage(n.stage)}
                  aria-current={viewed ? "step" : undefined}
                  aria-label={label}
                  data-step={n.stage}
                  className={cn("flex size-7 items-center justify-center rounded-full disabled:bg-transparent", st !== "locked" && "hover:bg-hover", viewed && st === "done" && "bg-accent-100")}
                >
                  <span aria-hidden className="hud__node" data-state={st === "done" ? "done" : st === "current" ? "now" : "todo"} />
                </button>
              </StepDot>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Phones and tablets: "Bước 3/7" with a dropdown, still one row. */
function StepMenu({ stage, view, kpi }: { stage: StageKey; view: StageKey; kpi?: Kpi }) {
  const idx = NAV_STEPS.findIndex((n) => n.stage === view)
  const label = idx >= 0 ? `Bước ${idx + 1}/7` : STEPS[view].title.replace(/\[([^\]]+)\]\(\w+\)/g, "$1")
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className={cn("hud-btn min-w-0 lg:hidden", idx >= 0 && "shrink-0 max-[379px]:shrink")} aria-label={`${label}, mở danh sách bước`} data-step-menu>
          <span className="truncate">{idx >= 0 ? `${idx + 1}/7` : label}</span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 min-w-56 rounded-[12px] border-2 border-ink bg-card p-1 text-sm shadow-pop">
          {NAV_STEPS.map((n, i) => {
            const st = stepState(n.stage, stage)
            return (
              <DropdownMenu.Item
                key={n.stage}
                disabled={st === "locked"}
                onSelect={() => gotoStage(n.stage)}
                data-menu-step={n.stage}
                className={cn(
                  "flex h-9 cursor-pointer items-center gap-2 rounded-sm px-2 outline-none data-[disabled]:cursor-not-allowed data-[highlighted]:bg-hover",
                  n.stage === view && "bg-selected font-medium",
                )}
              >
                <span className={cn("num flex size-5 items-center justify-center rounded-full border-2 text-xs", st === "current" ? "border-ink bg-tangerine" : st === "done" ? "border-ink bg-mint" : "border-gray-450")}>
                  {st === "done" ? <Check className="size-3" /> : i + 1}
                </span>
                {n.label}
                <span className="ml-auto text-xs">{st === "current" ? "đang làm" : st === "done" ? "xem lại" : "chưa mở"}</span>
              </DropdownMenu.Item>
            )
          })}
          {kpi && (
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-soft-line px-2 pb-1 pt-2 text-money sm:hidden">
              <span>Pipeline <b className="num">{kpi.pipeline}</b></span>
              <span>Shortlist <b className="num">{kpi.shortlisted}</b></span>
              <span>CX <b className="num">{kpi.cx.toFixed(1)}</b></span>
              <span>Lead time <b className="num">{kpi.leadTime} ngày</b></span>
            </div>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

type Kpi = { pipeline: number; shortlisted: number; cx: number; leadTime: number }

/** KPI mini-counter with a short-lived delta chip after each change. */
function KpiStrip({ kpi }: { kpi: Kpi }) {
  const items = [
    { id: "pipeline", label: "Pipeline", value: String(kpi.pipeline), raw: kpi.pipeline, compact: true },
    { id: "shortlisted", label: "Shortlist", value: String(kpi.shortlisted), raw: kpi.shortlisted, compact: false },
    { id: "cx", label: "CX", value: kpi.cx.toFixed(1), raw: kpi.cx, compact: false },
    { id: "leadTime", label: "Lead time", value: `${kpi.leadTime} ngày`, raw: kpi.leadTime, compact: true, warn: kpi.leadTime > PLAN.targetMax },
  ]
  return (
    <div role="group" className="chip chip--money mr-1 hidden h-[38px] gap-3 rounded-[10px] px-2.5 text-sm md:flex" aria-label="Chỉ số trực tiếp">
      <span aria-hidden>📈</span>
      {items.map((it) => (
        <KpiItem key={it.id} {...it} />
      ))}
    </div>
  )
}

function KpiItem({ id, label, value, raw, compact, warn }: { id: string; label: string; value: string; raw: number; compact: boolean; warn?: boolean }) {
  const prev = useRef(raw)
  const [delta, setDelta] = useState<number | null>(null)
  useEffect(() => {
    const d = Math.round((raw - prev.current) * 10) / 10
    prev.current = raw
    if (!d) return
    setDelta(d)
    const t = setTimeout(() => setDelta(null), 3000)
    return () => clearTimeout(t)
  }, [raw])
  // more pipeline, shortlist and CX is good; more lead time is bad
  const good = delta !== null && (id === "leadTime" ? delta < 0 : delta > 0)
  return (
    <MeterInfo id={id} label={`${METERS[id].name}: ${value}`} value={value} className={cn(!compact && "hidden xl:block")}>
        <span className="relative flex items-baseline gap-1 whitespace-nowrap rounded-sm" data-kpi={id}>
          <span className="font-body text-[13px] font-semibold text-ink">{label}</span>
          <span className={cn("num font-extrabold text-money", warn && "text-danger-700")}>
            {value}
            {warn && <span className="sr-only"> (vượt mục tiêu)</span>}
          </span>
          <AnimatePresence>
            {delta !== null && (
              <motion.span
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={cn(
                  "num absolute -bottom-4 right-0 rounded-sm px-1 text-[11px] font-semibold leading-4",
                  good ? "bg-success-50 text-success-700" : "bg-danger-50 text-danger-700",
                )}
                data-delta
              >
                {delta > 0 ? "+" : "−"}
                {Math.abs(delta)}
                {id === "leadTime" ? " ngày" : ""}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
    </MeterInfo>
  )
}

/** v1.8.3: the step name as a small anchored tip (hover or keyboard focus), pointing at its dot. */
function StepDot({ label, locked, children }: { label: string; locked: boolean; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const c = useHoverCard({ delayIn: 150, delayOut: 80 })
  return (
    <>
      <span
        ref={ref}
        tabIndex={locked ? 0 : -1}
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onPointerEnter={c.target.onPointerEnter}
        onPointerLeave={c.target.onPointerLeave}
        onFocus={(e) => {
          if ((e.target as HTMLElement).matches(":focus-visible")) c.setOpen(true)
        }}
        onBlur={() => c.close()}
        onClick={() => c.close()}
      >
        {children}
      </span>
      <AnchoredCard id={`step-dot:${label}`} open={c.open} onOpenChange={c.setOpen} anchorRef={ref} className="anchored-card--tip" contentProps={{ role: "tooltip", "data-step-tip": "" }}>
        {label}
      </AnchoredCard>
    </>
  )
}

/** Two toggles (Nhạc, Âm thanh) and a small panel with the volume, anchored to its button. Saved in localStorage. */
function AudioControls() {
  const { music, sfx, volume, autoTerms, reduceMotion } = useSettings()
  const iconBtn = "hud-btn relative w-[38px] justify-center px-0"
  const audioBtn = useRef<HTMLButtonElement>(null)
  const [audioOpen, setAudioOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setSettings({ music: !music })} className={cn(iconBtn, "max-sm:hidden")} aria-pressed={music} aria-label="Nhạc nền" title={music ? "Tắt nhạc nền" : "Bật nhạc nền"} data-toggle="music">
        <Music className="size-4.5" aria-hidden />
        {!music && <span className="absolute h-0.5 w-6 rotate-45 rounded-full bg-current" aria-hidden />}
      </button>
      <button type="button" onClick={() => setSettings({ sfx: !sfx })} className={cn(iconBtn, "max-sm:hidden")} aria-pressed={sfx} aria-label="Âm thanh" title={sfx ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"} data-toggle="sfx">
        {sfx ? <Volume2 className="size-4.5" aria-hidden /> : <VolumeX className="size-4.5" aria-hidden />}
      </button>
      <button ref={audioBtn} type="button" className={iconBtn} aria-label="Âm lượng và cài đặt âm thanh" aria-expanded={audioOpen} aria-haspopup="dialog" onClick={() => setAudioOpen(!audioOpen)} data-audio-menu>
        <SlidersHorizontal className="size-4.5" aria-hidden />
      </button>
      <AnchoredCard id="audio-settings" open={audioOpen} onOpenChange={setAudioOpen} anchorRef={audioBtn} autoFocus className="anchored-card--panel w-72 text-sm" contentProps={{ "aria-label": "Cài đặt âm thanh", "data-audio-panel": "" }}>
        <div>
            <div className="flex items-center justify-between">
              <label htmlFor="vol" className="font-medium">
                Âm lượng
              </label>
              <span className="num">{Math.round(volume * 100)}%</span>
            </div>
            <Slider id="vol" value={[Math.round(volume * 100)]} min={0} max={100} step={5} onValueChange={([v]) => setSettings({ volume: v / 100 })} className="mt-2" aria-label="Âm lượng" data-volume />
            <div className="mt-3 space-y-1 border-t pt-2">
              <AudioSwitch label="Nhạc nền" checked={music} onChange={(v) => setSettings({ music: v })} />
              <AudioSwitch label="Hiệu ứng âm thanh" checked={sfx} onChange={(v) => setSettings({ sfx: v })} />
            </div>
            <div className="mt-2 space-y-1 border-t border-soft-line pt-2">
              <AudioSwitch label="Tự mở giải thích thuật ngữ" checked={autoTerms} onChange={(v) => setSettings({ autoTerms: v })} />
              <AudioSwitch label="Giảm chuyển động" checked={reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} />
            </div>
        </div>
      </AnchoredCard>
    </>
  )
}

function AudioSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId()
  return (
    <div className="flex h-9 items-center justify-between">
      <label htmlFor={id}>{label}</label>
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-6 w-10 shrink-0 rounded-full border-2 border-ink bg-peach transition-colors duration-150 data-[state=checked]:bg-tangerine"
      >
        <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full border-2 border-ink bg-white transition-transform duration-150 data-[state=checked]:translate-x-[18px]" />
      </Switch.Root>
    </div>
  )
}

/** The lowest passing grade (B), marked with a small tick on the bar. */
const PASS = GRADE_CUTOFFS.find((g) => g.grade === "B")!.min

/**
 * "⭐ Điểm năng lực 120/1030" over a bar with a tick at the B line (50%). Points = the existing competency
 * points x 10. Below 1024 px: a small "⭐ 120" over "/1030 điểm" chip. Both open the meter card. A tick sounds when it grows.
 */
function ScoreMeter({ xp, max }: { xp: number; max: number }) {
  const prev = useRef(xp)
  useEffect(() => {
    if (xp > prev.current) playSfx("xp-tick")
    prev.current = xp
  }, [xp])
  const pct = Math.max(0, Math.min(100, (xp / max) * 100))
  const label = `${METERS.score.name}: ${pts(xp)} trên ${max}`
  return (
    <div className="shrink-0" data-xp={xp} data-xp-max={max}>
      {/* name on top, then bar + number side by side, so "990/1030" never runs under the KPI strip */}
      <MeterInfo id="score" label={label} value={`${pts(xp)}/${max}`} className="hidden lg:block">
        <span className="flex flex-col gap-1 leading-none">
          <span className="whitespace-nowrap text-[12px] font-semibold">
            <span aria-hidden>⭐</span> {METERS.score.name}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="xpbar relative block w-14 xl:w-28" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={xp} aria-label={METERS.score.name}>
              <span style={{ width: `${pct}%` }} />
              <i aria-hidden className="xpbar__tick" style={{ left: `${PASS * 100}%` }} title="Mốc hạng B (50%)" />
            </span>
            <span className="num whitespace-nowrap text-[12px] font-extrabold">
              <NumberFlow value={xp} />
              <span className="font-semibold text-ink-2">/{max}</span>
            </span>
          </span>
        </span>
      </MeterInfo>
      <MeterInfo id="score" label={label} value={`${pts(xp)}/${max}`} className="lg:hidden">
        <span className="chip chip--xp flex h-[38px] flex-col justify-center gap-0 px-1.5 leading-none">
          <span className="num text-[13px] font-extrabold">
            <span aria-hidden>⭐</span> {pts(xp)}
          </span>
          <span className="num whitespace-nowrap text-[9px] font-semibold">/{max} điểm</span>
        </span>
      </MeterInfo>
    </div>
  )
}
