import { Download, House } from "lucide-react"
import completed from "@/assets/illustrations/undraw_completed_vjc6.svg"
import { QualityIcon } from "@/components/bits"
import { NextButton, StepShell } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { nextLabel } from "@/content/steps"
import { scoreTest, TEST_QUESTIONS, type TestAnswers } from "@/content/tests"
import { useGame } from "@/game/store"
import { downloadCSV, toCSV } from "@/lib/storage"
import { cn } from "@/lib/utils"

function correctOf(qid: string, ans?: TestAnswers) {
  const q = TEST_QUESTIONS.find((x) => x.id === qid)!
  const picked = ans?.[qid] ?? []
  if (q.type === "single") return !!q.options.find((o) => o.id === picked[0])?.correct
  return q.options.every((o) => picked.includes(o.id) === o.correct)
}

/** Results of the final test: before vs after, then the answers. */
export function Done() {
  const { session, next } = useGame()
  if (!session) return null
  const pre = scoreTest(session.pre)
  const post = scoreTest(session.post)
  const delta = Math.round((post - pre) * 10) / 10

  return (
    <StepShell stage="done" bare primary={<NextButton label={nextLabel("done")} onClick={next} />}>
      <div className="mx-auto max-w-4xl pt-4">
        <h2 className="text-2xl font-semibold">Bạn đã hiểu thêm bao nhiêu</h2>
        <dl className="mt-5 grid grid-cols-3 divide-x rounded-lg border bg-card" data-results>
          <Score label="Trước khi chơi" value={`${pre}`} sub="/ 5 điểm" />
          <Score label="Sau khi chơi" value={`${post}`} sub="/ 5 điểm" />
          <Score label="Thay đổi" value={`${delta > 0 ? "+" : ""}${delta}`} sub="điểm" className={delta > 0 ? "text-success" : delta < 0 ? "text-danger-600" : undefined} />
        </dl>

        <section className="mt-8">
          <h3 className="mb-3 text-lg font-semibold">Đáp án và giải thích</h3>
          <ul className="divide-y rounded-lg border bg-card">
            {TEST_QUESTIONS.map((q, i) => (
              <li key={q.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="font-medium">
                    <span className="num">{i + 1}.</span> {q.q}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-sm">
                    <span className="flex items-center gap-1">
                      Trước <QualityIcon q={correctOf(q.id, session.pre)} className="size-4" />
                    </span>
                    <span className="flex items-center gap-1">
                      Sau <QualityIcon q={correctOf(q.id, session.post)} className="size-4" />
                    </span>
                  </div>
                </div>
                <div className="mt-1 text-sm">
                  <span className="font-medium">Đáp án đúng: </span>
                  {q.options
                    .filter((o) => o.correct)
                    .map((o) => o.label)
                    .join("; ")}
                </div>
                {!correctOf(q.id, session.post) && <div className="text-sm">{q.explain}</div>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </StepShell>
  )
}

/** Thank-you screen; "Về màn hình chính" closes this game (it stays saved on the device) and opens Welcome. */
export function Thanks() {
  const { session, restart } = useGame()
  if (!session) return null
  const minutes = session.finishedAt ? Math.round((session.finishedAt - session.startedAt) / 60000) : undefined
  return (
    <StepShell
      stage="thanks"
      bare
      primary={
        <NextButton label="Về màn hình chính" arrow={false} icon={<House className="size-4" aria-hidden />} onClick={restart} data-home />
      }
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center pt-10 text-center">
        <img src={completed} alt="" className="w-32" />
        <h2 className="mt-6 text-3xl font-semibold">Cảm ơn bạn đã chơi</h2>
        <p className="mt-3 text-base">
          Mã tester <span className="num font-semibold">{session.testerCode}</span>
          {minutes !== undefined && (
            <>
              , khoảng <span className="num">{minutes}</span> phút
            </>
          )}
          . Kết quả đã được lưu trên thiết bị này{session.formSent ? " và gửi cho nhóm" : ""}.
        </p>
        <Button variant="outline" className="mt-6 gap-2" onClick={() => downloadCSV(`ta-day-${session.testerCode}.csv`, toCSV([session]))}>
          <Download className="size-4" aria-hidden /> Tải kết quả của tôi (CSV)
        </Button>
      </div>
    </StepShell>
  )
}

function Score({ label, value, sub, className }: { label: string; value: string; sub: string; className?: string }) {
  return (
    <div className="p-4 text-center">
      <dt className="text-sm">{label}</dt>
      <dd className={cn("num mt-1 text-3xl font-semibold", className)}>{value}</dd>
      <dd className="text-sm">{sub}</dd>
    </div>
  )
}
