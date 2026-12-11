import { BriefcaseBusiness, CalendarClock, Clock3, Info, Star, UsersRound, Volume2, VolumeX, ListChecks } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { STEPS } from "@/content/steps"
import { PLAN } from "@/content/company"
import { clockLabel, useGame } from "@/game/store"
import { cn } from "@/lib/utils"

const STEP_NAMES = ["Intake", "Sourcing", "Sàng lọc CV", "Phone screen", "Sự cố", "Offer", "Báo cáo"]

export function TopBar() {
  const { session, outcome, clockExtra, sound, setSound } = useGame()
  const stage = session?.stage ?? "welcome"
  const meta = STEPS[stage]
  const inGame = !!session && stage !== "welcome"
  const progress = meta.progress ?? (["reflection", "posttest", "done"].includes(stage) ? 8 : 0)
  const k = outcome?.kpi

  return (
    <header className="sticky top-0 z-40 border-b bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 sm:gap-5">
        <a href="#" className="flex shrink-0 items-center gap-2 rounded-md" aria-label="TA Day-in-Life — trang chơi">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-white shadow-soft">
            <BriefcaseBusiness className="size-4.5" aria-hidden />
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-sm font-semibold">TA Day-in-Life</span>
            <span className="block text-[11px] text-muted-foreground">KDOE441 · Nhóm 10</span>
          </span>
        </a>

        {inGame && (
          <div
            className="flex items-center gap-1.5 rounded-lg bg-highlight-soft px-2.5 py-1 text-highlight-foreground ring-1 ring-highlight/30"
            aria-label={`Giờ trong game ${clockLabel(stage, clockExtra)}`}
          >
            <Clock3 className="size-4 text-highlight" aria-hidden />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={clockLabel(stage, clockExtra)}
                initial={{ y: -8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 8, opacity: 0 }}
                className="num text-lg font-semibold leading-none"
              >
                {clockLabel(stage, clockExtra)}
              </motion.span>
            </AnimatePresence>
          </div>
        )}

        {inGame && (
          <nav aria-label="Tiến độ" className="hidden min-w-0 flex-1 flex-col gap-1.5 md:flex">
            <span className="truncate text-xs text-muted-foreground">
              {progress >= 1 && progress <= 7 ? (
                <>
                  Bước <span className="num font-semibold text-foreground">{progress}</span>/7 ·{" "}
                  <span className="font-medium text-foreground">{STEP_NAMES[progress - 1]}</span>
                </>
              ) : progress > 7 ? (
                "Đã xong 7/7 bước"
              ) : (
                "Khởi động"
              )}
            </span>
            <ol className="flex max-w-md gap-1">
              {STEP_NAMES.map((n, i) => {
                const done = progress > i + 1
                const current = progress === i + 1
                return (
                  <li
                    key={n}
                    title={`${i + 1} · ${n}`}
                    aria-label={`Bước ${i + 1}: ${n}${done ? " (xong)" : current ? " (đang làm)" : ""}`}
                    aria-current={current ? "step" : undefined}
                    className={cn("h-1.5 flex-1 rounded-full bg-muted transition-colors", done && "bg-primary/55", current && "bg-highlight")}
                  />
                )
              })}
            </ol>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
          {inGame && k && (
            <div className="hidden items-center gap-3 rounded-lg border bg-white px-3 py-1 text-xs lg:flex" aria-label="KPI trực tiếp">
              <Kpi icon={<UsersRound className="size-3.5" />} label="Pipeline" value={k.pipeline} />
              <Kpi icon={<ListChecks className="size-3.5" />} label="Shortlist" value={k.shortlisted} />
              <Kpi icon={<Star className="size-3.5" />} label="CX" value={k.cx.toFixed(1)} />
              <Kpi icon={<CalendarClock className="size-3.5" />} label="Lead time" value={`${k.leadTime}d`} warn={k.leadTime > PLAN.targetMax} />
            </div>
          )}
          {inGame && k && (
            <div className="flex items-center gap-2 rounded-lg border bg-white px-2 py-1 text-xs lg:hidden" aria-label="KPI trực tiếp">
              <Kpi icon={<UsersRound className="size-3.5" />} label="" value={k.pipeline} />
              <Kpi icon={<CalendarClock className="size-3.5" />} label="" value={`${k.leadTime}d`} warn={k.leadTime > PLAN.targetMax} />
            </div>
          )}
          <button
            type="button"
            onClick={() => setSound(!sound)}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
            aria-pressed={sound}
            aria-label={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
          >
            {sound ? <Volume2 className="size-4.5" /> : <VolumeX className="size-4.5" />}
          </button>
          <a
            href="#guide"
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
            aria-label="Hướng dẫn và thông tin"
            title="Hướng dẫn"
          >
            <Info className="size-4.5" />
          </a>
        </div>
      </div>
    </header>
  )
}

function Kpi({ icon, label, value, warn }: { icon: React.ReactNode; label: string; value: string | number; warn?: boolean }) {
  return (
    <span className={cn("flex items-center gap-1 whitespace-nowrap text-muted-foreground", warn && "text-destructive")} title={label || undefined}>
      <span aria-hidden>{icon}</span>
      {label && <span>{label}</span>}
      <motion.span
        key={String(value)}
        initial={{ scale: 1.25, color: "#f59e0b" }}
        animate={{ scale: 1, color: warn ? "#c2410c" : "#1c1917" }}
        transition={{ duration: 0.5 }}
        className="num font-semibold"
      >
        {value}
      </motion.span>
    </span>
  )
}
