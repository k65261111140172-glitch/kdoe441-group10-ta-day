import { Download, House } from "lucide-react"
import completed from "@/assets/illustrations/undraw_completed_vjc6.svg"
import { NextButton, StepShell } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { REACH_OUT } from "@/content/reflection"
import { useGame } from "@/game/store"
import { downloadCSV, toCSV } from "@/lib/storage"
import { singleClick } from "@/screens/FinalTest"

/**
 * The true end (#/thank-you). Reloading stays here. "Về màn hình chính" forgets only the game in
 * progress (every run stays saved for the admin export); a new run starts only from "Bắt đầu".
 */
export function Thanks() {
  const { session, restart } = useGame()
  if (!session) return null
  return (
    <StepShell
      stage="thanks"
      bare
      primary={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" className="gap-2" onClick={() => downloadCSV(`ta-day-${session.testerCode}.csv`, toCSV([session]))} data-download>
            <Download className="size-4" aria-hidden /> Tải kết quả
          </Button>
          <NextButton label="Về màn hình chính" arrow={false} icon={<House className="size-4" aria-hidden />} onClick={singleClick(restart)} data-home />
        </div>
      }
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center pt-12 text-center">
        <img src={completed} alt="" className="w-32" />
        <h2 className="mt-6 text-balance text-2xl font-semibold leading-snug sm:text-3xl" data-thanks>
          Cảm ơn bạn đã trải nghiệm một ngày làm Talent Acquisition Executive.
        </h2>
        <p className="mt-4 text-base">
          <span className="font-semibold">Trong 30 ngày tới:</span> {REACH_OUT.title.charAt(0).toLowerCase() + REACH_OUT.title.slice(1)}.
        </p>
        <p className="mt-2 text-sm">Kết quả đã được lưu trên thiết bị này{session.formSent ? " và gửi cho nhóm" : ""}.</p>
      </div>
    </StepShell>
  )
}
