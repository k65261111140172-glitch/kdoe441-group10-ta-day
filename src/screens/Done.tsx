import { Download, RotateCcw, Send } from "lucide-react"
import completed from "@/assets/illustrations/undraw_completed_vjc6.svg"
import { QualityIcon } from "@/components/bits"
import { Button } from "@/components/ui/button"
import { scoreTest, TEST_QUESTIONS, type TestAnswers } from "@/content/tests"
import { useGame } from "@/game/store"
import { downloadCSV, toCSV } from "@/lib/storage"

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
    <div className="wash">
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <img src={completed} alt="" className="w-44" />
          <h1 className="text-3xl">Cảm ơn bạn đã chơi!</h1>
          <p className="max-w-xl text-muted-foreground">
            Mã tester <strong className="num text-foreground">{session.testerCode}</strong>
            {minutes !== undefined && (
              <>
                {" "}· thời gian chơi khoảng <span className="num">{minutes}</span> phút
              </>
            )}
            . Kết quả đã được lưu trên thiết bị này{session.formSent ? " và gửi cho nhóm" : ""}.
          </p>
        </div>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <ScoreCard label="Trước khi chơi" value={pre} />
          <ScoreCard label="Sau khi chơi" value={post} accent />
          <div className="rounded-xl border bg-card p-5 text-center shadow-soft">
            <div className="text-sm text-muted-foreground">Thay đổi</div>
            <div className={`num mt-1 text-4xl font-semibold ${delta > 0 ? "text-primary" : delta < 0 ? "text-destructive" : ""}`}>
              {delta > 0 ? "+" : ""}
              {delta}
            </div>
            <div className="text-sm text-muted-foreground">điểm / 5</div>
          </div>
        </section>

        <section className="mt-6 rounded-xl border bg-card p-4 shadow-soft sm:p-5">
          <h2 className="mb-3 text-lg">Đáp án và giải thích</h2>
          <ul className="space-y-3">
            {TEST_QUESTIONS.map((q, i) => (
              <li key={q.id} className="rounded-lg border bg-white p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="font-medium">
                    <span className="num text-primary">{i + 1}.</span> {q.q}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">Trước <QualityIcon q={correctOf(q.id, session.pre)} className="size-4" /></span>
                    <span className="flex items-center gap-1">Sau <QualityIcon q={correctOf(q.id, session.post)} className="size-4" /></span>
                  </div>
                </div>
                <div className="mt-1 text-sm">
                  <span className="font-medium text-primary">Đáp án đúng: </span>
                  {q.options.filter((o) => o.correct).map((o) => o.label).join("; ")}
                </div>
                <div className="text-sm text-muted-foreground">{q.explain}</div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button size="lg" variant="outline" className="gap-2" onClick={() => downloadCSV(`ta-day-${session.testerCode}.csv`, toCSV([session]))}>
            <Download className="size-4" /> Tải kết quả của tôi (CSV)
          </Button>
          <Button size="lg" className="gap-2" onClick={restart}>
            <RotateCcw className="size-4" /> Người chơi tiếp theo
          </Button>
        </div>
        {session.formSent && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Send className="size-3.5" /> Đã gửi lên Google Form của nhóm.
          </p>
        )}
      </div>
    </div>
  )
}

function ScoreCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 text-center shadow-soft ${accent ? "border-primary/30 bg-secondary" : "bg-card"}`}>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className={`num mt-1 text-4xl font-semibold ${accent ? "text-primary" : ""}`}>{value}</div>
      <div className="text-sm text-muted-foreground">/ 5 điểm</div>
    </div>
  )
}
