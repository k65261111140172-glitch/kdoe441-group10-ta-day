import NumberFlow, { NumberFlowGroup } from "@number-flow/react"
import { Check, ChevronDown, Clock3, Music, SlidersHorizontal, Volume2, VolumeX } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { DropdownMenu, Popover, Switch } from "radix-ui"
import { useEffect, useId, useRef, useState } from "react"
import { PLAN } from "@/content/company"
import { GLOSSARY } from "@/content/glossary"
import { NAV_STEPS, STEPS, stageIndex, type StageKey } from "@/content/steps"
import { useGame } from "@/game/store"
import { GlossaryButton } from "@/components/glossary"
import { InboxButton } from "@/components/inbox"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { gotoStage, hashStage, resolveView, useHash } from "@/lib/nav"
import { setSettings, useSettings } from "@/lib/settings"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

/** One row, 56px: clock | step navigator | KPI, glossary, inbox, sound. Never wraps. */
export function TopBar() {
  const { session, outcome, clockExtra } = useGame()
  const hash = useHash()
  const stage = session?.stage ?? "welcome"
  const inGame = !!session && stage !== "welcome"
  const showNav = inGame && stageIndex(stage) >= stageIndex("intake")
  const view = session ? resolveView(hashStage(hash), stage).view : stage
  const k = outcome?.kpi
  const minutes = STEPS[stage].clock + clockExtra

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="mx-auto flex h-[55px] max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-4">
        {inGame ? <GameClock minutes={minutes} /> : <a href="#" className="shrink-0 text-sm font-semibold">TA Day-in-Life</a>}

        {showNav && session && (
          <>
            <StepDots stage={stage} view={view} />
            <StepMenu stage={stage} view={view} kpi={k} />
          </>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {showNav && k && <KpiStrip kpi={k} />}
          <GlossaryButton />
          <InboxButton />
          <AudioControls />
        </div>
      </div>
    </header>
  )
}

function GameClock({ minutes }: { minutes: number }) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const label = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
  return (
    <div
      className="flex shrink-0 items-center gap-1.5 rounded-md border border-accent-200 bg-accent-50 px-2 py-1 text-accent-800"
      role="timer"
      aria-label={`Giờ trong game ${label}`}
    >
      <Clock3 className="size-4 text-accent-700" aria-hidden />
      <span className="num text-base font-semibold leading-none" aria-hidden data-clock={label}>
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

/** Desktop: 7 numbered dots, the viewed step's name next to its dot, full names in tooltips. */
function StepDots({ stage, view }: { stage: StageKey; view: StageKey }) {
  return (
    <nav aria-label="Các bước" className="mx-auto hidden min-w-0 lg:block">
      <ol className="flex items-center gap-1">
        {NAV_STEPS.map((n, i) => {
          const st = stepState(n.stage, stage)
          const viewed = n.stage === view
          const label = `Bước ${i + 1}: ${n.label}${st === "current" ? ", đang làm" : st === "done" ? ", đã xong, bấm để xem lại" : ", chưa mở"}`
          return (
            <li key={n.stage} className="flex items-center">
              {i > 0 && <span aria-hidden className={cn("mx-0.5 h-px w-3", st === "locked" ? "bg-gray-300" : "bg-brand-300")} />}
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={st === "locked" ? 0 : -1} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <button
                      type="button"
                      disabled={st === "locked"}
                      onClick={() => gotoStage(n.stage)}
                      aria-current={viewed ? "step" : undefined}
                      aria-label={label}
                      data-step={n.stage}
                      className={cn(
                        "flex h-8 items-center gap-1.5 rounded-md px-1 text-sm whitespace-nowrap disabled:border-0 disabled:bg-transparent",
                        st !== "locked" && "hover:bg-hover",
                        viewed && "bg-selected font-medium",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "num flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                          st === "done" && "bg-brand-100 text-brand-800",
                          st === "current" && "bg-primary text-primary-foreground",
                          st === "locked" && "border border-dashed border-gray-450 bg-card",
                        )}
                      >
                        {st === "done" ? <Check className="size-3.5" /> : i + 1}
                      </span>
                      {viewed && <span className="pr-1">{n.label}</span>}
                    </button>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6} className="text-[13px]">
                  {label}
                </TooltipContent>
              </Tooltip>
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
        <button type="button" className="flex h-9 min-w-0 items-center gap-1 rounded-md border px-2 text-sm font-medium hover:bg-hover lg:hidden" aria-label={`${label}, mở danh sách bước`} data-step-menu>
          <span className="truncate">{label}</span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} className="z-50 min-w-56 rounded-md border bg-card p-1 text-sm shadow-pop">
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
                <span className={cn("num flex size-5 items-center justify-center rounded-full text-xs", st === "current" ? "bg-primary text-primary-foreground" : st === "done" ? "bg-brand-100 text-brand-800" : "border border-dashed border-gray-450")}>
                  {st === "done" ? <Check className="size-3" /> : i + 1}
                </span>
                {n.label}
                <span className="ml-auto text-xs">{st === "current" ? "đang làm" : st === "done" ? "xem lại" : "chưa mở"}</span>
              </DropdownMenu.Item>
            )
          })}
          {kpi && (
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 border-t px-2 pb-1 pt-2 sm:hidden">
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
    { id: "pipeline", label: "Pipeline", value: String(kpi.pipeline), raw: kpi.pipeline, tip: GLOSSARY.pipeline.text, compact: true },
    { id: "shortlisted", label: "Shortlist", value: String(kpi.shortlisted), raw: kpi.shortlisted, tip: GLOSSARY.shortlist.text, compact: false },
    { id: "cx", label: "CX", value: kpi.cx.toFixed(1), raw: kpi.cx, tip: GLOSSARY.cx.text, compact: false },
    { id: "leadTime", label: "Lead time", value: `${kpi.leadTime} ngày`, raw: kpi.leadTime, tip: GLOSSARY.leadTime.text, compact: true, warn: kpi.leadTime > PLAN.targetMax },
  ]
  return (
    <dl className="mr-1 hidden items-center gap-3 text-sm sm:flex xl:gap-4" aria-label="Chỉ số trực tiếp">
      {items.map((it) => (
        <KpiItem key={it.id} {...it} />
      ))}
    </dl>
  )
}

function KpiItem({ id, label, value, raw, tip, compact, warn }: { id: string; label: string; value: string; raw: number; tip: string; compact: boolean; warn?: boolean }) {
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
    <Tooltip>
      <TooltipTrigger asChild>
        <div tabIndex={0} className={cn("relative flex items-baseline gap-1.5 whitespace-nowrap rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", !compact && "hidden lg:flex")} data-kpi={id}>
          <dt>{label}</dt>
          <dd className={cn("num font-semibold", warn && "text-danger-700")}>
            {value}
            {warn && <span className="sr-only"> (vượt mục tiêu)</span>}
          </dd>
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
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6} className="max-w-xs text-[13px]">
        {tip}
      </TooltipContent>
    </Tooltip>
  )
}

/** Two toggles (Nhạc, Âm thanh) and a small popover with the volume. Saved in localStorage. */
function AudioControls() {
  const { music, sfx, volume } = useSettings()
  const iconBtn = "relative flex size-9 items-center justify-center rounded-md hover:bg-hover"
  return (
    <>
      <button type="button" onClick={() => setSettings({ music: !music })} className={cn(iconBtn, "max-sm:hidden")} aria-pressed={music} aria-label="Nhạc nền" title={music ? "Tắt nhạc nền" : "Bật nhạc nền"} data-toggle="music">
        <Music className="size-4.5" aria-hidden />
        {!music && <span className="absolute h-0.5 w-6 rotate-45 rounded-full bg-current" aria-hidden />}
      </button>
      <button type="button" onClick={() => setSettings({ sfx: !sfx })} className={cn(iconBtn, "max-sm:hidden")} aria-pressed={sfx} aria-label="Âm thanh" title={sfx ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"} data-toggle="sfx">
        {sfx ? <Volume2 className="size-4.5" aria-hidden /> : <VolumeX className="size-4.5" aria-hidden />}
      </button>
      <Popover.Root>
        <Popover.Trigger asChild>
          <button type="button" className={iconBtn} aria-label="Âm lượng và cài đặt âm thanh" data-audio-menu>
            <SlidersHorizontal className="size-4.5" aria-hidden />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="end" sideOffset={6} className="z-50 w-64 rounded-md border bg-card p-3 text-sm shadow-pop">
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
            <p className="mt-2 text-[13px]">Nhạc chỉ phát trong 7 bước chơi, không phát khi làm bài kiểm tra.</p>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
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
        className="relative h-5 w-9 shrink-0 rounded-full border border-gray-450 bg-gray-200 transition-colors duration-150 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
      >
        <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow-pop transition-transform duration-150 data-[state=checked]:translate-x-[17px]" />
      </Switch.Root>
    </div>
  )
}
