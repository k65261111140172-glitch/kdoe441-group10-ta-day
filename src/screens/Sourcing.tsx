import { BriefcaseBusiness, GraduationCap, Handshake, Megaphone, Play, Search, UsersRound } from "lucide-react"
import { useMemo, useState } from "react"
import { HypoBadge, OptionCard } from "@/components/bits"
import { FeedbackPanel, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { BOOLEAN_OPTIONS, BUDGET_POINTS, CHANNELS } from "@/content/sourcing"
import { booleanCount, channelYield, evaluateBoolean, sourcingResult } from "@/game/engine"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

const ICONS: Record<string, React.ReactNode> = {
  linkedin: <BriefcaseBusiness className="size-5" />,
  topcv: <Megaphone className="size-5" />,
  facebook: <UsersRound className="size-5" />,
  university: <GraduationCap className="size-5" />,
  referral: <Handshake className="size-5" />,
}

export function Sourcing() {
  const { session, update, next, setClockExtra } = useGame()
  const saved = session?.sourcing
  const [alloc, setAlloc] = useState<Record<string, number>>(
    saved?.alloc ?? Object.fromEntries(CHANNELS.map((c) => [c.id, 0])),
  )
  const [boolId, setBoolId] = useState(saved?.booleanId ?? "")
  const [boolText, setBoolText] = useState(saved?.booleanText ?? "")
  const [submitted, setSubmitted] = useState(!!saved)

  const used = Object.values(alloc).reduce((a, b) => a + b, 0)
  const left = BUDGET_POINTS - used
  const query = boolId === "custom" ? boolText : BOOLEAN_OPTIONS.find((b) => b.id === boolId)?.query ?? ""
  const count = useMemo(() => (boolId ? booleanCount(boolId, boolText) : 0), [boolId, boolText])
  const result = sourcingResult(alloc)
  const canSubmit = used === BUDGET_POINTS && !!boolId && (boolId !== "custom" || boolText.trim().length > 5)

  const setPoints = (id: string, v: number, max: number) => {
    const others = used - (alloc[id] ?? 0)
    const clamped = Math.max(0, Math.min(v, max, BUDGET_POINTS - others))
    setAlloc({ ...alloc, [id]: clamped })
  }

  const submit = () => {
    update({ sourcing: { alloc, booleanId: boolId, booleanText: boolText.normalize("NFC") } })
    setSubmitted(true)
    setClockExtra(45)
    scrollToFeedback()
  }

  const boolEval = boolId === "custom" ? evaluateBoolean(boolText) : undefined
  const boolOpt = BOOLEAN_OPTIONS.find((b) => b.id === boolId)
  const boolGood = boolId === "custom" ? (boolEval!.tech >= 2 && !boolEval!.narrow && !boolEval!.broad) : boolOpt?.quality !== "bad"

  return (
    <StepShell stage="sourcing">
      <section aria-labelledby="channels-h" className="rounded-xl border bg-card p-4 shadow-lifted sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="channels-h" className="text-lg">Phân bổ nguồn lực cho các kênh</h2>
            <p className="text-sm text-muted-foreground">1 điểm ≈ 30 phút làm việc hoặc một khoản phí đăng tin.</p>
          </div>
          <div className="flex items-center gap-3">
            <HypoBadge />
            <div
              className={cn(
                "num rounded-lg px-3 py-1.5 text-sm font-semibold ring-1",
                left === 0 ? "bg-secondary text-primary ring-primary/20" : "bg-highlight-soft text-highlight-foreground ring-highlight/30",
              )}
              aria-live="polite"
            >
              Còn {left}/{BUDGET_POINTS} điểm
            </div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CHANNELS.map((c) => {
            const y = channelYield(alloc[c.id] ?? 0, c.perPoint, c.quality)
            return (
              <div key={c.id} className={cn("rounded-xl border bg-white p-4 transition-shadow", (alloc[c.id] ?? 0) > 0 && "border-primary/40 shadow-soft")}>
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">{ICONS[c.id]}</span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold">{c.name}</h3>
                    <p className="text-sm text-muted-foreground">{c.blurb}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <Slider
                    value={[alloc[c.id] ?? 0]}
                    min={0}
                    max={c.maxPoints}
                    step={1}
                    disabled={submitted}
                    onValueChange={([v]) => setPoints(c.id, v, c.maxPoints)}
                    aria-label={`Điểm cho ${c.name}`}
                    className="flex-1"
                  />
                  <span className="num w-8 text-right text-lg font-semibold">{alloc[c.id] ?? 0}</span>
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>Tối đa {c.maxPoints} · Tốc độ: {c.speed}</span>
                  {submitted && (
                    <span className="num font-medium text-foreground">
                      {y.candidates} ứng viên · {y.qualified} phù hợp
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="bool-h" className="mt-6 rounded-xl border bg-card p-4 shadow-lifted sm:p-5">
        <h2 id="bool-h" className="text-lg">Chuỗi tìm kiếm Boolean</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          AND = bắt buộc có · OR = có một trong các từ · NOT = loại trừ · “ngoặc kép” = cụm từ chính xác.
        </p>
        <div className="mb-4 flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-white px-3 py-2.5 shadow-soft">
          <Search className="size-5 shrink-0 text-primary" aria-hidden />
          <code className="min-w-0 flex-1 truncate font-mono text-sm text-stone-700" title={query}>
            {query || "Chọn hoặc tự viết một chuỗi bên dưới…"}
          </code>
          {boolId && (
            <span className="num shrink-0 rounded-md bg-highlight-soft px-2 py-0.5 text-xs font-semibold text-highlight-foreground" aria-live="polite">
              ≈ {count.toLocaleString("vi-VN")} hồ sơ
            </span>
          )}
        </div>
        <div className="grid gap-2" role="radiogroup" aria-labelledby="bool-h">
          {BOOLEAN_OPTIONS.map((b) => (
            <OptionCard
              key={b.id}
              selected={boolId === b.id}
              onToggle={() => !submitted && setBoolId(b.id)}
              disabled={submitted}
              result={submitted && boolId === b.id ? b.quality : undefined}
              why={b.why}
            >
              <code className="block break-words font-mono text-[13px] text-stone-800">{b.query}</code>
            </OptionCard>
          ))}
          <OptionCard selected={boolId === "custom"} onToggle={() => !submitted && setBoolId("custom")} disabled={submitted}>
            Tự viết chuỗi của tôi
          </OptionCard>
          {boolId === "custom" && (
            <Textarea
              value={boolText}
              disabled={submitted}
              onChange={(e) => setBoolText(e.target.value)}
              placeholder='Ví dụ: ("xuất nhập khẩu" OR "import export") AND IELTS'
              className="font-mono text-sm"
              aria-label="Chuỗi Boolean của bạn"
            />
          )}
        </div>
      </section>

      {!submitted && (
        <div className="mt-6 flex flex-col items-end gap-2">
          {used !== BUDGET_POINTS && <p className="text-sm text-muted-foreground">Phân bổ đủ {BUDGET_POINTS} điểm để chạy kế hoạch.</p>}
          <Button size="lg" disabled={!canSubmit} onClick={submit} className="gap-2">
            <Play className="size-4" /> Chạy kế hoạch sourcing
          </Button>
        </div>
      )}

      {submitted && (
        <FeedbackPanel
          headline="Kết quả sourcing sau 1 tuần (mô phỏng)"
          output={
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-lg border">
                <Table className="num">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kênh</TableHead>
                      <TableHead className="text-right">Điểm</TableHead>
                      <TableHead className="text-right">Ứng viên</TableHead>
                      <TableHead className="text-right">Phù hợp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.rows.filter((r) => r.points > 0).map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-sans">{r.name}</TableCell>
                        <TableCell className="text-right">{r.points}</TableCell>
                        <TableCell className="text-right">{r.candidates}</TableCell>
                        <TableCell className="text-right">{r.qualified}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-semibold">
                      <TableCell className="font-sans">Tổng</TableCell>
                      <TableCell className="text-right">{result.used}</TableCell>
                      <TableCell className="text-right">{result.candidates}</TableCell>
                      <TableCell className="text-right">
                        {result.qualified} ({Math.round(result.ratio * 100)}%)
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
              <HypoBadge>Số ứng viên là dữ liệu giả định cho bài tập</HypoBadge>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {CHANNELS.filter((c) => (alloc[c.id] ?? 0) > 0).map((c) => (
                  <li key={c.id}>
                    <strong className="text-foreground">{c.name}:</strong> {c.tip}
                  </li>
                ))}
              </ul>
            </div>
          }
          criteria={[
            { label: "Dùng ít nhất 3 kênh", met: result.criteria.mix, note: `Bạn dùng ${result.channelsUsed} kênh. Đa kênh giảm rủi ro phụ thuộc một nguồn.` },
            {
              label: "Tỷ lệ ứng viên phù hợp từ 28% trở lên",
              met: result.criteria.ratio,
              note: `Của bạn: ${Math.round(result.ratio * 100)}%. Tỷ lệ thấp = nhiều giờ sàng lọc CV không đạt.`,
            },
            { label: "Có ít nhất 12 ứng viên phù hợp", met: result.criteria.volume, note: `Của bạn: ${result.qualified}.` },
            {
              label: "Ưu tiên kênh hợp với entry-level cần nhận việc nhanh",
              met: result.criteria.entry,
              note: "Đối tác trường đại học + giới thiệu nội bộ ≥ 3 điểm.",
            },
            {
              label: "Chuỗi Boolean cân bằng (không quá rộng, không quá hẹp)",
              met: !!boolGood,
              note: boolId === "custom" ? customNote(boolEval!) : boolOpt?.why,
            },
          ]}
          facts={["screeningTime"]}
          onContinue={next}
          continueLabel="Sang 11:00 · Sàng lọc CV"
        />
      )}
    </StepShell>
  )
}

function customNote(e: ReturnType<typeof evaluateBoolean>) {
  if (e.narrow) return "Chuỗi của bạn quá hẹp (quá nhiều AND hoặc yêu cầu nhiều năm kinh nghiệm)."
  if (e.broad) return "Chuỗi của bạn quá rộng (chỉ dùng OR)."
  const tips = []
  if (!e.ands) tips.push("thêm AND cho must-have")
  if (!(e.ors && e.parens)) tips.push("gom từ đồng nghĩa trong (… OR …)")
  if (!e.nots) tips.push("thử NOT để loại cấp senior")
  if (!e.hasEnglish) tips.push("thêm IELTS / tiếng Anh")
  return tips.length ? `Gợi ý: ${tips.join(", ")}.` : "Cấu trúc tốt: có AND, OR trong ngoặc và NOT."
}
