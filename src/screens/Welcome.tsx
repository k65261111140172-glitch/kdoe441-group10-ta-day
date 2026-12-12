import { ArrowRight } from "lucide-react"
import { Switch } from "radix-ui"
import { useId, useMemo, useState } from "react"
import hero from "@/assets/illustrations/undraw_hr-presentation_uunk.svg"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NAV_STEPS, STEPS } from "@/content/steps"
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
  // T01… for testers; TEAM01… for the team's own test runs (the sheet marks them Include = N)
  const valid = /^(T\d{2,3}|TEAM\d{1,3})$/.test(code.trim().toUpperCase())
  const ready = valid && consent

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-var(--topbar))] max-w-5xl flex-col px-4">
      <div className="grid flex-1 content-center gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <div className="self-center">
          <h1 className="text-balance text-[2rem] leading-tight">Một ngày làm Talent Acquisition Executive</h1>
          <p className="mt-3 max-w-lg text-base">Một ngày tuyển dụng ở công ty FDI tại Hà Nội, từ 09:00 đến 18:00. Khoảng 15–20 phút.</p>
          <img src={hero} alt="" className="mt-8 hidden w-64 lg:block" />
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
            className="rounded-lg border bg-card p-5"
            aria-label={saved ? "Bắt đầu lượt chơi mới" : undefined}
            onSubmit={(e) => {
              e.preventDefault()
              if (ready) {
                unlockAudio()
                start(code.trim().toUpperCase())
                playSfx("success")
              }
            }}
          >
            <label htmlFor="tester" className="text-sm font-medium">
              Mã tester
            </label>
            <Input
              id="tester"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={7}
              autoComplete="off"
              className={cn("num mt-1.5 h-10 text-base uppercase", !valid && code && "border-destructive")}
              aria-invalid={!valid}
              aria-describedby={!valid ? "tester-err" : undefined}
            />
            {!valid && (
              <p id="tester-err" className="mt-1 text-[13px] text-danger-700">
                Chữ T và 2–3 chữ số, ví dụ T01. Nhóm chạy thử dùng TEAM01.
              </p>
            )}

            <label className="mt-4 flex cursor-pointer items-center gap-2.5">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-4 shrink-0 accent-primary" />
              <span>Tôi đồng ý tham gia ẩn danh và có thể dừng bất cứ lúc nào.</span>
            </label>

            <fieldset className="mt-4 space-y-1 border-t pt-3">
              <legend className="sr-only">Cài đặt</legend>
              <SettingRow k="music" label="Nhạc nền" settings={settings} />
              <SettingRow k="sfx" label="Hiệu ứng âm thanh" settings={settings} />
              <SettingRow k="instant" label="Tin nhắn hiện ngay" settings={settings} />
              <SettingRow k="noTimeLimit" label="Không giới hạn thời gian" settings={settings} />
            </fieldset>

            <Button type="submit" size="lg" variant={saved ? "outline" : "default"} disabled={!ready} className="mt-4 w-full gap-2">
              {saved ? "Bắt đầu lượt mới" : "Bắt đầu"} <ArrowRight className="size-4" />
            </Button>
          </form>
        </div>
      </div>
      <p className="border-t py-3 text-[13px]">KDOE441 Career Decoder, Nhóm 10. Công ty và nhân vật trong game đều hư cấu.</p>
    </div>
  )
}

/** Shown when this device has a saved game that this tab has not resumed (new visit, shared laptop). */
function ResumeCard({ s, onResume }: { s: Session; onResume: () => void }) {
  const done = s.stage === "thanks"
  const idx = NAV_STEPS.findIndex((n) => n.stage === s.stage)
  const where = idx >= 0 ? `bước ${idx + 1}/7, ${NAV_STEPS[idx].label}` : STEPS[s.stage].title.replace(/\[([^\]]+)\]\(\w+\)/g, "$1")
  return (
    <section className="rounded-lg border border-brand-300 bg-card p-5" aria-labelledby="resume-title">
      <h2 id="resume-title" className="text-base font-semibold">
        {done ? "Lượt chơi trước trên máy này" : "Lượt chơi đang dở trên máy này"}
      </h2>
      <p className="mt-1 text-sm">
        Mã <span className="num font-medium">{s.testerCode}</span>, {done ? "đã chơi xong." : `đang ở ${where}.`}
      </p>
      <Button type="button" size="lg" onClick={onResume} className="mt-4 w-full gap-2" data-resume>
        {done ? "Xem kết quả" : "Chơi tiếp"} <ArrowRight className="size-4" />
      </Button>
      <p className="mt-2 text-sm">Người chơi mới thì nhập mã bên dưới.</p>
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
        className="relative h-5 w-9 shrink-0 rounded-full border border-gray-450 bg-gray-200 transition-colors duration-150 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
        data-setting={k}
      >
        <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow-pop transition-transform duration-150 data-[state=checked]:translate-x-[17px]" />
      </Switch.Root>
    </div>
  )
}
