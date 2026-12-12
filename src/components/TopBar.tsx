import { BookOpen, BriefcaseBusiness, Check, Clock3, Info, Volume2, VolumeX } from "lucide-react"
import { PLAN } from "@/content/company"
import { BOOLEAN_OPERATORS, GLOSSARY, GLOSSARY_ORDER } from "@/content/glossary"
import { NAV_STEPS, stageIndex } from "@/content/steps"
import { clockLabel, useGame } from "@/game/store"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { gotoStage, hashStage, resolveView, useHash } from "@/lib/nav"
import { cn } from "@/lib/utils"

export function TopBar() {
  const { session, outcome, clockExtra, sound, setSound } = useGame()
  const hash = useHash()
  const stage = session?.stage ?? "welcome"
  const inGame = !!session && stage !== "welcome"
  const showNav = inGame && stageIndex(stage) >= stageIndex("intake")
  const view = session ? resolveView(hashStage(hash), stage).view : stage
  const k = outcome?.kpi

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-4">
        <a href="#" className="flex shrink-0 items-center gap-2 rounded-md" aria-label="TA Day-in-Life, về màn hình đang chơi">
          <BriefcaseBusiness className="size-5 text-primary" aria-hidden />
          <span className="hidden text-sm font-semibold sm:inline">TA Day-in-Life</span>
        </a>

        {inGame && (
          <div
            className="flex items-center gap-1.5 rounded-md border border-accent-200 bg-accent-50 px-2 py-1 text-accent-700"
            aria-label={`Giờ trong game ${clockLabel(stage, clockExtra)}`}
          >
            <Clock3 className="size-4 text-accent-500" aria-hidden />
            <span className="num text-base font-semibold leading-none">{clockLabel(stage, clockExtra)}</span>
          </div>
        )}

        {inGame && k && (
          <dl className="hidden items-center gap-4 text-sm lg:flex" aria-label="Chỉ số trực tiếp">
            <Kpi label="Pipeline" value={k.pipeline} />
            <Kpi label="Shortlist" value={k.shortlisted} />
            <Kpi label="CX" value={k.cx.toFixed(1)} />
            <Kpi label="Lead time" value={`${k.leadTime} ngày`} warn={k.leadTime > PLAN.targetMax} />
          </dl>
        )}

        <div className="ml-auto flex items-center gap-1">
          {inGame && k && (
            <dl className="mr-1 flex items-center gap-3 text-sm lg:hidden" aria-label="Chỉ số trực tiếp">
              <Kpi label="Pipeline" value={k.pipeline} compact />
              <Kpi label="Lead time" value={`${k.leadTime}n`} warn={k.leadTime > PLAN.targetMax} compact />
            </dl>
          )}
          <GlossarySheet />
          <button
            type="button"
            onClick={() => setSound(!sound)}
            className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
            aria-pressed={sound}
            aria-label={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
          >
            {sound ? <Volume2 className="size-4.5" /> : <VolumeX className="size-4.5" />}
          </button>
          <a
            href="#guide"
            className="hidden size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground sm:flex"
            aria-label="Hướng dẫn"
            title="Hướng dẫn"
          >
            <Info className="size-4.5" />
          </a>
        </div>
      </div>

      {showNav && session && (
        <nav aria-label="Các bước" className="mx-auto max-w-6xl px-2 sm:px-4">
          <ol className="-mb-px flex overflow-x-auto">
            {NAV_STEPS.map((n, i) => {
              const done = stageIndex(n.stage) < stageIndex(stage)
              const current = n.stage === stage
              const viewed = n.stage === view
              const enabled = done || current
              return (
                <li key={n.stage} className="shrink-0">
                  <button
                    type="button"
                    disabled={!enabled}
                    onClick={() => gotoStage(n.stage)}
                    aria-current={viewed ? "page" : undefined}
                    aria-label={`Bước ${i + 1}: ${n.label}${current ? " (đang làm)" : done ? " (đã xong, xem lại)" : " (chưa mở)"}`}
                    className={cn(
                      "flex h-10 items-center gap-1.5 border-b-2 border-transparent px-2.5 text-sm whitespace-nowrap transition-colors duration-150",
                      enabled ? "text-muted-foreground hover:text-foreground" : "cursor-not-allowed text-faint",
                      viewed && "border-primary font-medium text-foreground",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "num flex size-5 items-center justify-center rounded-full text-xs",
                        done && "bg-selected text-primary",
                        current && "bg-primary text-primary-foreground",
                        !enabled && "border border-border",
                      )}
                    >
                      {done ? <Check className="size-3" /> : i + 1}
                    </span>
                    <span className={cn(!viewed && "hidden md:inline")}>{n.label}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
      )}
    </header>
  )
}

function Kpi({ label, value, warn, compact }: { label: string; value: string | number; warn?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <dt className={cn("text-muted-foreground", compact && "sr-only")}>{label}</dt>
      {compact && (
        <span aria-hidden className="text-xs text-muted-foreground">
          {label === "Pipeline" ? "PL" : "LT"}
        </span>
      )}
      <dd className={cn("num font-semibold", warn && "text-danger-600")}>
        {value}
        {warn && <span className="sr-only"> (vượt mục tiêu)</span>}
      </dd>
    </div>
  )
}

function GlossarySheet() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground hover:bg-hover hover:text-foreground"
          aria-label="Thuật ngữ"
        >
          <BookOpen className="size-4.5" aria-hidden />
          <span className="hidden sm:inline">Thuật ngữ</span>
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Thuật ngữ</SheetTitle>
          <SheetDescription>Các từ chuyên môn trong trò chơi, theo thứ tự xuất hiện.</SheetDescription>
        </SheetHeader>
        <dl className="divide-y px-4 pb-6">
          {GLOSSARY_ORDER.map((key) => (
            <div key={key} className="py-3">
              <dt className="font-medium">{GLOSSARY[key].term}</dt>
              <dd className="mt-0.5 text-sm text-muted-foreground">{GLOSSARY[key].text}</dd>
              {key === "boolean" && (
                <dd className="mt-2">
                  <ul className="space-y-1 text-sm">
                    {BOOLEAN_OPERATORS.map((o) => (
                      <li key={o.op}>
                        <code className="num rounded-sm bg-muted px-1 text-xs font-semibold">{o.op}</code>{" "}
                        <span className="text-muted-foreground">{o.meaning}</span>
                      </li>
                    ))}
                  </ul>
                </dd>
              )}
            </div>
          ))}
        </dl>
      </SheetContent>
    </Sheet>
  )
}
