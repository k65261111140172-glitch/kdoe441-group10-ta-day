import { Search } from "lucide-react"
import { useMemo, useEffect, useState } from "react"
import { HypoBadge, OptionCard, SectionTitle, TermNote } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { BOOLEAN_OPERATORS } from "@/content/glossary"
import { BOOLEAN_OPTIONS, BUDGET_POINTS, CHANNELS } from "@/content/sourcing"
import { booleanCount, channelYield, evaluateBoolean, sourcingResult } from "@/game/engine"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

export function Sourcing() {
  const { session, update, next, setClockExtra } = useGame()
  const saved = session?.sourcing
  const [alloc, setAlloc] = useState<Record<string, number>>(saved?.alloc ?? Object.fromEntries(CHANNELS.map((c) => [c.id, 0])))
  const [boolId, setBoolId] = useState(saved?.booleanId ?? "")
  const [boolText, setBoolText] = useState(saved?.booleanText ?? "")
  const [submitted, setSubmitted] = useState(!!saved)
  // the clock follows saved progress, so a reload never winds it back
  useEffect(() => {
    setClockExtra(submitted ? 45 : 0)
  }, [submitted, setClockExtra])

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
    scrollToFeedback()
  }

  const boolEval = boolId === "custom" ? evaluateBoolean(boolText) : undefined
  const boolOpt = BOOLEAN_OPTIONS.find((b) => b.id === boolId)
  const boolGood = boolId === "custom" ? boolEval!.tech >= 2 && !boolEval!.narrow && !boolEval!.broad : boolOpt?.quality !== "bad"

  const hint = used !== BUDGET_POINTS ? `Phân bổ đủ ${BUDGET_POINTS} điểm` : !boolId ? "Chọn một chuỗi Boolean" : ""
  const primary = submitted ? (
    <NextButton label="Sang bước Lọc CV" onClick={next} />
  ) : (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
      <Button disabled={!canSubmit} onClick={submit}>
        Chạy kế hoạch sourcing
      </Button>
    </div>
  )

  return (
    <StepShell stage="sourcing" primary={primary}>
      <section aria-labelledby="channels-h">
        <SectionTitle
          aside={
            <span className={cn("num font-medium", left === 0 ? "text-success" : "text-foreground")} aria-live="polite">
              Còn {left}/{BUDGET_POINTS} điểm
            </span>
          }
        >
          <span id="channels-h">Phân bổ 10 điểm cho các kênh</span>
        </SectionTitle>
        <TermNote k="channel" className="mb-1 max-w-3xl" />
        <p className="mb-3 text-sm text-muted-foreground">
          1 điểm ≈ 30 phút làm việc hoặc một khoản phí đăng tin. <HypoBadge />
        </p>
        <ul className="divide-y rounded-lg border bg-card">
          {CHANNELS.map((c) => {
            const pts = alloc[c.id] ?? 0
            const y = channelYield(pts, c.perPoint, c.quality)
            return (
              <li key={c.id} className="grid gap-x-6 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_200px_auto] md:items-center">
                <div className="min-w-0">
                  <h3 className="font-medium">{c.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {c.blurb} <span className="whitespace-nowrap">Tốc độ: {c.speed.toLowerCase()}.</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Slider
                    value={[pts]}
                    min={0}
                    max={c.maxPoints}
                    step={1}
                    disabled={submitted}
                    onValueChange={([v]) => setPoints(c.id, v, c.maxPoints)}
                    aria-label={`Điểm cho ${c.name}`}
                    className="flex-1"
                  />
                  <span className="num w-10 text-right font-semibold">
                    {pts}
                    <span className="text-xs font-normal text-muted-foreground">/{c.maxPoints}</span>
                  </span>
                </div>
                <div className="num whitespace-nowrap text-sm text-muted-foreground md:text-right">
                  {submitted ? (
                    <span className="text-foreground">
                      {y.candidates} ứng viên · {y.qualified} phù hợp
                    </span>
                  ) : (
                    <span>Kết quả sau khi chạy</span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="bool-h" className="mt-8">
        <SectionTitle>
          <span id="bool-h">Chuỗi tìm kiếm Boolean</span>
        </SectionTitle>
        <div className="mb-4 max-w-3xl">
          <TermNote k="boolean" />
          <ul className="mt-2 space-y-1.5 text-sm">
            {BOOLEAN_OPERATORS.map((o) => (
              <li key={o.op} className="grid gap-x-3 sm:grid-cols-[110px_minmax(0,1fr)]">
                <span className="text-sm font-semibold">{o.op}</span>
                <span className="text-muted-foreground">
                  <span className="text-foreground">{o.meaning}</span> {o.example}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-3 flex items-center gap-2 rounded-md border border-input bg-card px-3 py-2.5">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <code className="min-w-0 flex-1 truncate font-mono text-sm" title={query}>
            {query || <span className="text-muted-foreground">Chọn hoặc tự viết một chuỗi bên dưới</span>}
          </code>
          {boolId && (
            <span className="num shrink-0 text-sm text-muted-foreground" aria-live="polite">
              ≈ <span className="font-semibold text-foreground">{count.toLocaleString("vi-VN")}</span> hồ sơ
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
              <code className="block break-words font-mono text-sm">{b.query}</code>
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

      {submitted && (
        <FeedbackPanel
          headline="Kết quả sourcing sau 1 tuần (mô phỏng)"
          output={
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-md border">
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
                    {result.rows
                      .filter((r) => r.points > 0)
                      .map((r) => (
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
              <HypoBadge>Số ứng viên là dữ liệu giả định</HypoBadge>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {CHANNELS.filter((c) => (alloc[c.id] ?? 0) > 0).map((c) => (
                  <li key={c.id}>
                    <span className="font-medium text-foreground">{c.name}:</span> {c.tip}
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
              note: `Của bạn: ${Math.round(result.ratio * 100)}%. Tỷ lệ thấp nghĩa là nhiều giờ sàng lọc CV không đạt.`,
            },
            { label: "Có ít nhất 12 ứng viên phù hợp", met: result.criteria.volume, note: `Của bạn: ${result.qualified}.` },
            {
              label: "Ưu tiên kênh hợp với entry-level cần nhận việc nhanh",
              met: result.criteria.entry,
              note: "Đối tác trường đại học và giới thiệu nội bộ cộng lại từ 3 điểm.",
            },
            {
              label: "Chuỗi Boolean cân bằng, không quá rộng, không quá hẹp",
              met: !!boolGood,
              note: boolId === "custom" ? customNote(boolEval!) : boolOpt?.why,
            },
          ]}
          facts={["screeningTime"]}
        />
      )}
    </StepShell>
  )
}

function customNote(e: ReturnType<typeof evaluateBoolean>) {
  if (e.narrow) return "Chuỗi của bạn quá hẹp: quá nhiều AND hoặc yêu cầu nhiều năm kinh nghiệm."
  if (e.broad) return "Chuỗi của bạn quá rộng: chỉ dùng OR."
  const tips = []
  if (!e.ands) tips.push("thêm AND cho must-have")
  if (!(e.ors && e.parens)) tips.push("gom từ đồng nghĩa trong (… OR …)")
  if (!e.nots) tips.push("thử NOT để loại cấp senior")
  if (!e.hasEnglish) tips.push("thêm IELTS hoặc tiếng Anh")
  return tips.length ? `Gợi ý: ${tips.join(", ")}.` : "Cấu trúc tốt: có AND, OR trong ngoặc và NOT."
}
