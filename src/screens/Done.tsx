import { Check, Download, House } from "lucide-react"
import { FocusBlock, NextButton, StepShell } from "@/components/StepShell"
import { Mascot } from "@/components/SystemToast"
import { Button } from "@/components/ui/button"
import { REACH_OUT } from "@/content/reflection"
import { useGame } from "@/game/store"
import { downloadCSV, toCSV } from "@/lib/storage"
import { singleClick } from "@/screens/FinalTest"

/**
 * The true end (#/thank-you). Reloading stays here. "Về màn hình chính" forgets only the game in
 * progress (every run stays saved for the admin export); a new run starts only from the Welcome button.
 */
export function Thanks() {
  const { session, restart } = useGame()
  if (!session) return null
  return (
    <StepShell stage="thanks" bare>
      <FocusBlock
        n={<Check className="size-4" aria-hidden />}
        title="Nhiệm vụ hoàn thành"
        partKey="thanks"
        actions={
          <>
            <Button variant="outline" className="mr-auto gap-2" onClick={() => downloadCSV(`ta-day-${session.testerCode}.csv`, toCSV([session]))} data-download>
              <Download className="size-4" aria-hidden /> Tải kết quả
            </Button>
            <NextButton label="Về màn hình chính" arrow={false} icon={<House className="size-4" aria-hidden />} onClick={singleClick(restart)} data-home />
          </>
        }
      >
        <div className="mx-auto flex max-w-2xl flex-col items-center py-4 text-center sm:py-6">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-end sm:gap-4">
            <Mascot size={120} className="sys-enter" />
            <p className="relative rounded-[14px] border-2 border-ink bg-butter px-4 py-2 font-display text-lg font-extrabold shadow-sticker-sm sm:mb-6" data-real-world>
              Bạn có thể trở về thế giới thực. 🎉
            </p>
          </div>
          <h2 className="mt-6 text-balance text-2xl leading-snug sm:text-[1.75rem]" data-thanks>
            Cảm ơn bạn đã trải nghiệm một ngày làm Talent Acquisition Executive.
          </h2>
          <p className="mt-4 flex items-start gap-2 text-left text-base">
            <span aria-hidden className="text-xl leading-none">
              📅
            </span>
            <span>
              <span className="font-semibold">Trong 30 ngày tới:</span> {REACH_OUT.title.charAt(0).toLowerCase() + REACH_OUT.title.slice(1)}.
            </span>
          </p>
          <p className="mt-2 text-sm">✓ Kết quả đã lưu và sẽ gửi cho nhóm khi có mạng.</p>
        </div>
      </FocusBlock>
    </StepShell>
  )
}
