import { Download, RotateCcw } from "lucide-react"
import completed from "@/assets/illustrations/undraw_completed_vjc6.svg"
import { QualityIcon } from "@/components/bits"
import { Button } from "@/components/ui/button"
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

export function Done() {
  const { session, restart } = useGame()
  if (!session) return null
  const pre = scoreTest(session.pre)
  const post = scoreTest(session.post)
  const delta = Math.round((post - pre) * 10) / 10
  const minutes = session.finishedAt ? Math.round((session.finishedAt - session.startedAt) / 60000) : undefined

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <img src={completed} alt="" className="w-32 shrink-0" />
        <div>
          <h1 className="text-2xl">Cảm ơn bạn đã chơi</h1>
          <p className="mt-1 text-muted-foreground">
            Mã tester <span className="num font-semibold text-foreground">{session.testerCode}</span>
            {minutes !== undefined && (
              <>
                {" "}
                · thời gian chơi khoảng <span className="num">{minutes}</span> phút
              </>
            )}
            . Kết quả đã được lưu trên thiết bị này{session.formSent ? " và gửi lên Google Form của nhóm" : ""}.
          </p>
        </div>
      </div>

      <dl className="mt-8 grid grid-cols-3 divide-x rounded-lg border bg-card">
        <Score label="Trước khi chơi" value={`${pre}`} sub="/ 5 điểm" />
        <Score label="Sau khi chơi" value={`${post}`} sub="/ 5 điểm" />
        <Score
          label="Thay đổi"
          value={`${delta > 0 ? "+" : ""}${delta}`}
          sub="điểm"
          className={delta > 0 ? "text-success" : delta < 0 ? "text-danger-600" : undefined}
        />
      </dl>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Đáp án và giải thích</h2>
        <ul className="divide-y rounded-lg border bg-card">
          {TEST_QUESTIONS.map((q, i) => (
            <li key={q.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="font-medium">
                  <span className="num">{i + 1}.</span> {q.q}
                </div>
                <div className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground">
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
              {!correctOf(q.id, session.post) && <div className="text-sm text-muted-foreground">{q.explain}</div>}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:justify-between">
        <Button variant="outline" className="gap-2" onClick={() => downloadCSV(`ta-day-${session.testerCode}.csv`, toCSV([session]))}>
          <Download className="size-4" aria-hidden /> Tải kết quả của tôi (CSV)
        </Button>
        <Button className="gap-2" onClick={restart}>
          <RotateCcw className="size-4" aria-hidden /> Bắt đầu lượt chơi mới
        </Button>
      </div>
    </div>
  )
}

function Score({ label, value, sub, className }: { label: string; value: string; sub: string; className?: string }) {
  return (
    <div className="p-4 text-center">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("num mt-1 text-3xl font-semibold", className)}>{value}</dd>
      <dd className="text-sm text-muted-foreground">{sub}</dd>
    </div>
  )
}
