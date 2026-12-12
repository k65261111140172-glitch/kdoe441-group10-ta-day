import { Info, Search } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { HypoBadge, SectionTitle } from "@/components/bits"
import { useGlossary } from "@/components/glossary"
import { FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { PROFILES, profileLine } from "@/content/profiles"
import { BOOLEAN_OPTIONS, BUDGET_POINTS, CHANNELS } from "@/content/sourcing"
import { channelYield, evaluateBoolean, sourcingResult } from "@/game/engine"
import { useGame } from "@/game/store"
import { compileBoolean, sameQuery } from "@/lib/boolean"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { cn } from "@/lib/utils"

/** Example chips: a decent, a too broad and a too narrow string, so the player can compare. */
const EXAMPLES = ["ok", "broad", "narrow"].map((id) => BOOLEAN_OPTIONS.find((b) => b.id === id)!)

/** Map a typed string to an answer-key option when it is one of them, else "custom". */
function toBooleanId(text: string) {
  return BOOLEAN_OPTIONS.find((b) => sameQuery(b.query, text))?.id ?? "custom"
}

export function Sourcing() {
  const { session, update, next, setClockExtra, review } = useGame()
  const { openGlossary } = useGlossary()
  const saved = session?.sourcing
  const [draft] = useState(() => (saved ? undefined : loadDraft<{ alloc: Record<string, number>; text: string }>(session?.id, "sourcing")))
  const [alloc, setAlloc] = useState<Record<string, number>>(saved?.alloc ?? draft?.alloc ?? Object.fromEntries(CHANNELS.map((c) => [c.id, 0])))
  const savedText = saved ? (saved.booleanId === "custom" ? saved.booleanText : BOOLEAN_OPTIONS.find((b) => b.id === saved.booleanId)?.query ?? "") : draft?.text ?? ""
  const [text, setText] = useState(savedText)
  const [debounced, setDebounced] = useState(savedText)
  const [submitted, setSubmitted] = useState(!!saved)
  useDraft(session?.id, "sourcing", { alloc, text }, !submitted && !review)

  useEffect(() => {
    setClockExtra(submitted ? 45 : 0)
  }, [submitted, setClockExtra])

  useEffect(() => {
    const t = setTimeout(() => setDebounced(text), 250)
    return () => clearTimeout(t)
  }, [text])

  const compiled = useMemo(() => compileBoolean(debounced), [debounced])
  const matches = useMemo(() => ("match" in compiled && !compiled.empty ? PROFILES.filter((p) => compiled.match(profileLine(p))) : []), [compiled])
  const liveError = "error" in compiled ? compiled.error : undefined

  const used = Object.values(alloc).reduce((a, b) => a + b, 0)
  const left = BUDGET_POINTS - used
  const result = sourcingResult(alloc)
  const nowCompiled = compileBoolean(text)
  const textOk = !("error" in nowCompiled) && text.trim().length > 5
  const canSubmit = used === BUDGET_POINTS && textOk

  const setPoints = (id: string, v: number, max: number) => {
    const others = used - (alloc[id] ?? 0)
    setAlloc({ ...alloc, [id]: Math.max(0, Math.min(v, max, BUDGET_POINTS - others)) })
  }

  const submit = () => {
    const clean = text.normalize("NFC").trim()
    const id = toBooleanId(clean)
    update({ sourcing: { alloc, booleanId: id, booleanText: id === "custom" ? clean : "" } })
    clearDraft(session?.id, "sourcing")
    setSubmitted(true)
    scrollToFeedback()
  }

  const boolId = saved?.booleanId
  const boolOpt = BOOLEAN_OPTIONS.find((b) => b.id === boolId)
  const boolEval = boolId === "custom" ? evaluateBoolean(saved!.booleanText) : undefined
  const boolGood = boolId === "custom" ? boolEval!.tech >= 2 && !boolEval!.narrow && !boolEval!.broad : boolOpt?.quality !== "bad"

  const hint = used !== BUDGET_POINTS ? `Chia đủ ${BUDGET_POINTS} điểm` : !textOk ? "Viết chuỗi tìm kiếm" : ""
  const primary = submitted ? (
    <NextButton label="Sang bước Lọc CV" onClick={next} />
  ) : (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {hint && <span className="text-sm">{hint}</span>}
      <Button disabled={!canSubmit} onClick={submit} data-submit>
        Chạy kế hoạch sourcing
      </Button>
    </div>
  )

  return (
    <StepShell stage="sourcing" primary={primary} wide>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="channels-h">
          <SectionTitle
            aside={
              <span className={cn("num font-semibold", left === 0 && "text-success")} aria-live="polite">
                Còn {left}/{BUDGET_POINTS} điểm
              </span>
            }
          >
            <span id="channels-h" className="inline-flex items-center gap-1.5">
              Kênh tuyển dụng
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" className="rounded-sm" aria-label="Một điểm nghĩa là gì">
                    <Info className="size-4" aria-hidden />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs text-[13px]">1 điểm bằng khoảng 30 phút làm việc hoặc một khoản phí đăng tin. Số liệu giả định.</TooltipContent>
              </Tooltip>
            </span>
          </SectionTitle>
          <ul className="divide-y rounded-lg border bg-card">
            {CHANNELS.map((c) => {
              const pts = alloc[c.id] ?? 0
              const y = channelYield(pts, c.perPoint, c.quality)
              return (
                <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_150px_96px] sm:items-center">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold leading-tight">{c.name}</h3>
                    <p className="text-[13px] leading-snug">
                      {c.blurb} Tốc độ {c.speed.toLowerCase()}.
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                    <Slider
                      value={[pts]}
                      min={0}
                      max={c.maxPoints}
                      step={1}
                      disabled={submitted}
                      onValueChange={([v]) => setPoints(c.id, v, c.maxPoints)}
                      aria-label={`Điểm cho ${c.name}`}
                      className="flex-1"
                      data-channel={c.id}
                    />
                    <span className="num w-8 text-right font-semibold">{pts}</span>
                  </div>
                  <div className="num row-start-1 text-right text-[13px] leading-tight sm:row-start-auto" aria-live="polite">
                    <span className="block font-semibold">{y.candidates} ứng viên</span>
                    {y.qualified} phù hợp
                  </div>
                </li>
              )
            })}
            <li className="num flex items-center justify-between px-4 py-2 text-sm font-semibold">
              <span>Tổng</span>
              <span>
                {result.candidates} ứng viên, {result.qualified} phù hợp
              </span>
            </li>
          </ul>
          <HypoBadge className="mt-2">Số ứng viên là dữ liệu giả định</HypoBadge>
        </section>

        <section aria-labelledby="bool-h">
          <SectionTitle
            aside={
              <button type="button" onClick={() => openGlossary(["boolean"])} className="rounded-sm text-sm font-medium text-primary hover:underline">
                Xem cú pháp
              </button>
            }
          >
            <span id="bool-h">Chuỗi tìm kiếm Boolean</span>
          </SectionTitle>
          <label htmlFor="bool-input" className="sr-only">
            Chuỗi Boolean
          </label>
          <div className={cn("flex items-start gap-2 rounded-md border bg-card px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-brand-200", liveError && "border-destructive")}>
            <Search className="mt-1 size-4 shrink-0" aria-hidden />
            <textarea
              id="bool-input"
              value={text}
              disabled={submitted}
              onChange={(e) => setText(e.target.value)}
              rows={2}
              spellCheck={false}
              aria-describedby="bool-status"
              aria-invalid={!!liveError}
              className="min-h-12 w-full resize-none bg-transparent font-mono text-sm leading-relaxed outline-none"
              placeholder='Ví dụ: "import export" AND IELTS'
              data-boolean
            />
          </div>
          {!submitted && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
              <span className="font-medium">Thử ví dụ:</span>
              {EXAMPLES.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setText(b.query)}
                  className="max-w-full truncate rounded-md border bg-card px-2 py-0.5 font-mono text-[13px] hover:border-strong hover:bg-hover"
                  title={b.query}
                  data-example={b.id}
                >
                  {i + 1}. {b.query.length > 34 ? `${b.query.slice(0, 32)}…` : b.query}
                </button>
              ))}
            </div>
          )}

          <div id="bool-status" className="mt-3" aria-live="polite">
            {liveError ? (
              <p className="text-sm font-medium text-destructive">{liveError}</p>
            ) : debounced.trim() ? (
              <p className="num text-sm">
                <span className="font-semibold">{matches.length} hồ sơ khớp</span> trong {PROFILES.length} hồ sơ mẫu
              </p>
            ) : (
              <p className="text-sm">Kết quả hiện ở đây khi bạn gõ.</p>
            )}
          </div>
          {matches.length > 0 && !liveError && (
            <ol className="mt-1.5 divide-y rounded-lg border bg-card text-sm" aria-label="5 hồ sơ đầu tiên">
              {matches.slice(0, 5).map((p) => (
                <li key={p.id} className="px-3 py-1.5 leading-snug">
                  <span className="font-semibold">{p.name}</span>, {profileLine(p)}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {submitted && (
        <FeedbackPanel
          headline="Kết quả sourcing sau 1 tuần (mô phỏng)"
          output={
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
                        <TableCell>{r.name}</TableCell>
                        <TableCell className="text-right">{r.points}</TableCell>
                        <TableCell className="text-right">{r.candidates}</TableCell>
                        <TableCell className="text-right">{r.qualified}</TableCell>
                      </TableRow>
                    ))}
                  <TableRow className="font-semibold">
                    <TableCell>Tổng</TableCell>
                    <TableCell className="text-right">{result.used}</TableCell>
                    <TableCell className="text-right">{result.candidates}</TableCell>
                    <TableCell className="text-right">
                      {result.qualified} ({Math.round(result.ratio * 100)}%)
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          }
          criteria={[
            { label: "Dùng ít nhất 3 kênh", met: result.criteria.mix, note: `Bạn dùng ${result.channelsUsed} kênh.` },
            { label: "Tỷ lệ phù hợp từ 28% trở lên", met: result.criteria.ratio, note: `Của bạn: ${Math.round(result.ratio * 100)}%.` },
            { label: "Có ít nhất 12 ứng viên phù hợp", met: result.criteria.volume, note: `Của bạn: ${result.qualified}.` },
            { label: "Ưu tiên kênh hợp với entry-level", met: result.criteria.entry, note: "Trường đại học và referral cộng lại từ 3 điểm." },
            { label: "Chuỗi Boolean cân bằng", met: !!boolGood, note: boolId === "custom" ? customNote(boolEval!) : boolOpt?.why },
          ]}
          facts={["screeningTime"]}
        />
      )}
    </StepShell>
  )
}

function customNote(e: ReturnType<typeof evaluateBoolean>) {
  if (e.narrow) return "Quá hẹp: quá nhiều AND hoặc đòi nhiều năm kinh nghiệm."
  if (e.broad) return "Quá rộng: chỉ dùng OR."
  const tips = []
  if (!e.ands) tips.push("thêm AND cho must-have")
  if (!(e.ors && e.parens)) tips.push("gom từ đồng nghĩa trong ngoặc với OR")
  if (!e.nots) tips.push("thêm NOT để loại cấp senior")
  if (!e.hasEnglish) tips.push("thêm IELTS")
  return tips.length ? `Gợi ý: ${tips.join(", ")}.` : "Cấu trúc tốt: có AND, OR trong ngoặc và NOT."
}
