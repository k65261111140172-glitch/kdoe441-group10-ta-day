import { ArrowRight, ChevronDown, Settings2 } from "lucide-react"
import { Switch } from "radix-ui"
import { useId, useMemo, useState } from "react"
import { Mascot, MascotBadge } from "@/components/SystemToast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MASCOT, NAV_STEPS, STEPS } from "@/content/steps"
import type { Session } from "@/game/session"
import { useGame } from "@/game/store"
import { setSettings, useSettings, type Settings } from "@/lib/settings"
import { playSfx, unlockAudio } from "@/lib/sound"
import { nextTesterCode } from "@/lib/storage"
import { cn } from "@/lib/utils"

export function Welcome() {
  const { start, saved, resume } = useGame()
  const settings = useSettings()
  const suggested = useMemo(() => nextTesterCode(), [])
  const [code, setCode] = useState(suggested)
  const [consent, setConsent] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const settingsId = useId()
  // T01… for testers; TEAM01… for the team's own test runs (the sheet marks them Include = N)
  const valid = /^(T\d{2,3}|TEAM\d{1,3})$/.test(code.trim().toUpperCase())
  const ready = valid && consent

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-var(--topbar))] max-w-5xl flex-col px-4">
      <div className="grid flex-1 content-center gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center lg:gap-12">
        <div className="space-y-4">
          {/* the mission: Sếp Cặp and his order */}
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
          <Mascot size={120} className="sys-enter max-sm:w-24" />
          <section className="sys-window sys-enter w-full flex-1 border-2 border-ink shadow-sticker" aria-labelledby="mission-h">
            <div className="sys-window__header sys-window__header--loud">
              <MascotBadge />
              <h1 id="mission-h" className="m-0 text-[1.15rem] leading-tight">
                {MASCOT}
              </h1>
              <span className="chip ml-auto bg-card font-body text-[13px]">⏱ 15 đến 20 phút</span>
            </div>
            <div className="sys-window__body">
              <p className="text-pretty text-lg font-semibold leading-snug" data-mission-text>
                Phát hiện linh hồn sinh viên FTU trong cơ thể một TA. Nhiệm vụ: vượt qua 1 ngày thử việc và đạt KPI để quay về.
              </p>
            </div>
          </section>
          </div>
          {/* laptops: under the mission; phones: under the form, so the start button stays in the first screen */}
          <ScoringCard className="hidden lg:block" />
        </div>

        <div className="space-y-4">
          {saved && (
            <ResumeCard
              s={saved}
              onResume={() => {
                unlockAudio()
                resume()
              }}
            />
          )}
          <form
            className="block p-5"
            aria-label={saved ? "Bắt đầu lượt chơi mới" : "Nhận nhiệm vụ"}
            onSubmit={(e) => {
              e.preventDefault()
              if (ready) {
                unlockAudio()
                start(code.trim().toUpperCase())
                playSfx("success")
              }
            }}
          >
            <label htmlFor="tester" className="text-sm font-semibold">
              Mã tester
            </label>
            <Input
              id="tester"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={7}
              autoComplete="off"
              className={cn("num mt-1.5 h-11 border-2 text-lg font-semibold uppercase", valid ? "border-ink" : code && "border-coral")}
              aria-invalid={!valid}
              aria-describedby={!valid ? "tester-err" : undefined}
            />
            {!valid && (
              <p id="tester-err" className="mt-1 text-[13px] font-semibold text-coral-text">
                ⚠ Chữ T và 2 đến 3 chữ số, ví dụ T01. Nhóm chạy thử dùng TEAM01.
              </p>
            )}

            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-[15px] leading-snug">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-tangerine" />
              <span>Tôi đồng ý tham gia ẩn danh và có thể dừng bất cứ lúc nào.</span>
            </label>

            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              aria-expanded={showSettings}
              aria-controls={settingsId}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-link hover:underline"
              data-settings-toggle
            >
              <Settings2 className="size-4" aria-hidden /> Cài đặt
              <ChevronDown className={cn("size-3.5 transition-transform duration-150", showSettings && "rotate-180")} aria-hidden />
            </button>
            <fieldset id={settingsId} hidden={!showSettings} className="mt-2 space-y-1 border-t-[1.5px] border-soft-line pt-2">
              <legend className="sr-only">Cài đặt</legend>
              <SettingRow k="music" label="🎵 Nhạc nền" settings={settings} />
              <SettingRow k="sfx" label="🔔 Hiệu ứng âm thanh" settings={settings} />
              <SettingRow k="instant" label="💬 Tin nhắn hiện ngay" settings={settings} />
              <SettingRow k="noTimeLimit" label="⏱ Không giới hạn thời gian" settings={settings} />
            </fieldset>

            <Button type="submit" size="lg" variant={saved ? "outline" : "default"} disabled={!ready} className={cn("mt-4 w-full gap-2", !saved && "h-12")} data-start>
              {saved ? "Nhận nhiệm vụ mới" : "Chấp nhận nhiệm vụ"} <ArrowRight className="size-4" aria-hidden />
            </Button>
          </form>
          <ScoringCard className="lg:hidden" />
        </div>
      </div>
      <p className="border-t-[1.5px] border-soft-line py-3 text-[13px]">KDOE441, Nhóm 10. Công ty và nhân vật đều hư cấu.</p>
    </div>
  )
}

/** The 3-line scoring summary (at most 30 words); the full rules live at #scoring (docs/SCORING.md). */
const SCORING_LINES = [
  { icon: "⭐", text: "Quyết định đúng nghề TA được cộng điểm ngay." },
  { icon: "⚠️", text: "Hỏi riêng tư, loại sai lý do, ép ứng viên: trừ điểm." },
  { icon: "🏆", text: "Hạng theo % điểm tối đa: S\u00a0≥85%, A\u00a0≥70%, B\u00a0≥50%." },
]

function ScoringCard({ className }: { className?: string }) {
  return (
    <section className={cn("rounded-[14px] border-2 border-ink bg-card p-4 shadow-sticker", className)} aria-label="Cách tính điểm" data-scoring-card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-base">Cách tính điểm</h2>
        <a href="#scoring" className="text-sm font-semibold text-link hover:underline" data-scoring-link>
          Xem đầy đủ →
        </a>
      </div>
      <ul className="mt-2 space-y-1.5 text-[15px] leading-snug">
        {SCORING_LINES.map((l) => (
          <li key={l.icon} className="flex gap-2">
            <span aria-hidden className="w-5 shrink-0 text-center">
              {l.icon}
            </span>
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Shown when this device has a saved game that this tab has not resumed (new visit, shared laptop). */
function ResumeCard({ s, onResume }: { s: Session; onResume: () => void }) {
  const done = s.stage === "thanks"
  const idx = NAV_STEPS.findIndex((n) => n.stage === s.stage)
  const where = idx >= 0 ? `bước ${idx + 1}/7, ${NAV_STEPS[idx].label}` : STEPS[s.stage].title.replace(/\[([^\]]+)\]\(\w+\)/g, "$1")
  return (
    <section className="rounded-[14px] border-2 border-ink bg-accent-50 p-5 shadow-sticker" aria-labelledby="resume-title">
      <h2 id="resume-title" className="text-lg">
        ⏸ {done ? "Lượt chơi trước trên máy này" : "Lượt chơi đang dở"}
      </h2>
      <p className="mt-1 text-sm">
        Mã <span className="num font-semibold">{s.testerCode}</span>, {done ? "đã chơi xong." : `đang ở ${where}.`}
      </p>
      <Button type="button" size="lg" onClick={onResume} className="mt-4 h-12 w-full gap-2" data-resume>
        {done ? "Xem kết quả" : "Chơi tiếp"} <ArrowRight className="size-4" aria-hidden />
      </Button>
      <p className="mt-2 text-sm">Người chơi mới: nhập mã bên dưới.</p>
    </section>
  )
}

function SettingRow({ k, label, settings }: { k: "music" | "sfx" | "instant" | "noTimeLimit"; label: string; settings: Settings }) {
  const id = useId()
  return (
    <div className="flex h-9 items-center justify-between gap-3 text-sm">
      <label htmlFor={id} className="cursor-pointer">
        {label}
      </label>
      <Switch.Root
        id={id}
        checked={settings[k]}
        onCheckedChange={(v) => setSettings({ [k]: v })}
        className="relative h-6 w-10 shrink-0 rounded-full border-2 border-ink bg-peach transition-colors duration-150 data-[state=checked]:bg-tangerine"
        data-setting={k}
      >
        <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full border-[1.5px] border-ink bg-white transition-transform duration-150 data-[state=checked]:translate-x-[18px]" />
      </Switch.Root>
    </div>
  )
}
