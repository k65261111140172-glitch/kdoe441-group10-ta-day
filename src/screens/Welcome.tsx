import { ArrowRight } from "lucide-react"
import { Switch } from "radix-ui"
import { useId, useMemo, useState } from "react"
import hero from "@/assets/illustrations/undraw_hr-presentation_uunk.svg"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useGame } from "@/game/store"
import { setSettings, useSettings, type Settings } from "@/lib/settings"
import { nextTesterCode } from "@/lib/storage"
import { cn } from "@/lib/utils"

export function Welcome() {
  const { start } = useGame()
  const settings = useSettings()
  const suggested = useMemo(() => nextTesterCode(), [])
  const [code, setCode] = useState(suggested)
  const [consent, setConsent] = useState(false)
  const valid = /^T\d{2,3}$/.test(code.trim().toUpperCase())
  const ready = valid && consent

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-var(--topbar))] max-w-5xl flex-col px-4">
      <div className="grid flex-1 content-center gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <div className="self-center">
          <h1 className="text-balance text-[2rem] leading-tight">Một ngày làm Talent Acquisition Executive</h1>
          <p className="mt-3 max-w-lg text-base">Một ngày tuyển dụng ở công ty FDI tại Hà Nội, từ 09:00 đến 18:00. Khoảng 15–20 phút.</p>
          <img src={hero} alt="" className="mt-8 hidden w-64 lg:block" />
        </div>

        <form
          className="rounded-lg border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (ready) start(code.trim().toUpperCase())
          }}
        >
          <label htmlFor="tester" className="text-sm font-medium">
            Mã tester
          </label>
          <Input
            id="tester"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={4}
            autoComplete="off"
            className={cn("num mt-1.5 h-10 text-base uppercase", !valid && code && "border-destructive")}
            aria-invalid={!valid}
            aria-describedby={!valid ? "tester-err" : undefined}
          />
          {!valid && (
            <p id="tester-err" className="mt-1 text-[13px] text-danger-700">
              Chữ T và 2–3 chữ số, ví dụ T01.
            </p>
          )}

          <label className="mt-4 flex cursor-pointer items-center gap-2.5">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-4 shrink-0 accent-primary" />
            <span>Tôi đồng ý tham gia ẩn danh và có thể dừng bất cứ lúc nào.</span>
          </label>

          <fieldset className="mt-4 space-y-1 border-t pt-3">
            <legend className="sr-only">Cài đặt</legend>
            <SettingRow k="sound" label="Âm thanh" settings={settings} />
            <SettingRow k="instant" label="Tin nhắn hiện ngay" settings={settings} />
            <SettingRow k="noTimeLimit" label="Không giới hạn thời gian" settings={settings} />
          </fieldset>

          <Button type="submit" size="lg" disabled={!ready} className="mt-4 w-full gap-2">
            Bắt đầu <ArrowRight className="size-4" />
          </Button>
        </form>
      </div>
      <p className="border-t py-3 text-[13px]">KDOE441 Career Decoder, Nhóm 10. Công ty và nhân vật trong game đều hư cấu.</p>
    </div>
  )
}

function SettingRow({ k, label, settings }: { k: keyof Settings; label: string; settings: Settings }) {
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
