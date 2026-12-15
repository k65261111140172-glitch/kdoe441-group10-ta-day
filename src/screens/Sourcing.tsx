import { nextLabel } from "@/content/steps"
import { Search } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { HypoBadge, Situation } from "@/components/bits"
import { Details, FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PROFILES, profileLine } from "@/content/profiles"
import { BOOLEAN_OPTIONS, BUDGET_POINTS, CHANNELS } from "@/content/sourcing"
import { channelYield, evaluateBoolean, sourcingResult } from "@/game/engine"
import { useGame } from "@/game/store"
import { compileBoolean, sameQuery } from "@/lib/boolean"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

/** The model string behind "Dùng chuỗi mẫu" (the balanced answer). */
const SAMPLE = BOOLEAN_OPTIONS.find((b) => b.id === "ok")!.query

/** JD keyword chips; phrases are inserted with quotes. */
const KEYWORDS = ["xuất nhập khẩu", "import export", "IELTS", "Excel", "senior"]
/** Operator buttons: label and what goes in. A pair of quotes leaves the cursor between them. */
const OPERATORS: { label: string; insert: string; aria?: string }[] = [
  { label: "AND", insert: "AND" },
  { label: "OR", insert: "OR" },
  { label: "NOT", insert: "NOT" },
  { label: "(", insert: "(", aria: "Mở ngoặc" },
  { label: ")", insert: ")", aria: "Đóng ngoặc" },
  { label: '" "', insert: '""', aria: "Cặp ngoặc kép" },
]
/** One icon and a short name per channel (the full name and blurb sit behind ℹ Chi tiết). */
const CHANNEL_UI: Record<string, { icon: string; short: string }> = {
  linkedin: { icon: "💼", short: "LinkedIn" },
  topcv: { icon: "📄", short: "TopCV" },
  facebook: { icon: "👥", short: "Facebook" },
  university: { icon: "🎓", short: "Trường ĐH" },
  referral: { icon: "🤝", short: "Referral" },
}
const PARTS = ["Chia ngân sách kênh", "Ghép chuỗi Boolean"]

/** Map a typed string to an answer-key option when it is one of them, else "custom". */
function toBooleanId(text: string) {
  return BOOLEAN_OPTIONS.find((b) => sameQuery(b.query, text))?.id ?? "custom"
}

export function Sourcing() {
  const { session, update, next, setClockExtra, review } = useGame()
  const saved = session?.sourcing
  const [draft] = useState(() => (saved ? undefined : loadDraft<{ alloc: Record<string, number>; text: string; part?: number }>(session?.id, "sourcing")))
  const [alloc, setAlloc] = useState<Record<string, number>>(saved?.alloc ?? draft?.alloc ?? Object.fromEntries(CHANNELS.map((c) => [c.id, 0])))
  const savedText = saved ? (saved.booleanId === "custom" ? saved.booleanText : (BOOLEAN_OPTIONS.find((b) => b.id === saved.booleanId)?.query ?? "")) : (draft?.text ?? "")
  const [text, setText] = useState(savedText)
  const [debounced, setDebounced] = useState(savedText)
  const [submitted, setSubmitted] = useState(!!saved)
  /** 0 budget, 1 Boolean; PARTS.length once the search ran */
  const [part, setPart] = useState(saved ? PARTS.length : (draft?.part ?? 0))
  const box = useRef<HTMLTextAreaElement>(null)
  useDraft(session?.id, "sourcing", { alloc, text, part }, !submitted && !review)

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
  useEffect(() => {
    if (liveError && !submitted && !review) playSfx("error")
  }, [liveError, submitted, review])

  const used = Object.values(alloc).reduce((a, b) => a + b, 0)
  const left = BUDGET_POINTS - used
  const result = sourcingResult(alloc)
  const nowCompiled = compileBoolean(text)
  const textOk = !("error" in nowCompiled) && text.trim().length > 5
  const canSubmit = used === BUDGET_POINTS && textOk
  const shown = review || submitted ? PARTS.length : part

  /** Insert a token at the cursor with single spaces around it, then put the cursor after it. */
  const insert = (token: string) => {
    const el = box.current
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    const before = text.slice(0, start)
    const after = text.slice(end)
    const glue = (a: string, b: string) => (a && !/[\s(]$/.test(a) && !/^[)\s]/.test(b) ? " " : "")
    const tok = token === ")" ? token : glue(before, token) + token
    const tail = after && !/^[\s)]/.test(after) && token !== "(" ? " " : ""
    const nextText = (token === ")" ? before.replace(/\s+$/, "") : before) + tok + tail + after
    const caret = (token === ")" ? before.replace(/\s+$/, "") : before).length + tok.length - (token === '""' ? 1 : 0)
    setText(nextText)
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(caret, caret)
    })
  }

  const setPoints = (id: string, v: number, max: number) => {
    const others = used - (alloc[id] ?? 0)
    setAlloc({
      ...alloc,
      [id]: Math.max(0, Math.min(v, max, BUDGET_POINTS - others)),
    })
  }

  const submit = () => {
    const clean = text.normalize("NFC").trim()
    const id = toBooleanId(clean)
    update({
      sourcing: {
        alloc,
        booleanId: id,
        booleanText: id === "custom" ? clean : "",
      },
    })
    clearDraft(session?.id, "sourcing")
    setSubmitted(true)
    setPart(PARTS.length)
    scrollToFeedback()
  }

  const boolId = saved?.booleanId
  const boolOpt = BOOLEAN_OPTIONS.find((b) => b.id === boolId)
  const boolEval = boolId === "custom" ? evaluateBoolean(saved!.booleanText) : undefined
  const boolGood = boolId === "custom" ? boolEval!.tech >= 2 && !boolEval!.narrow && !boolEval!.broad : boolOpt?.quality !== "bad"

  const primary =
    shown >= PARTS.length ? (
      !review && <NextButton label={nextLabel("sourcing")} onClick={next} />
    ) : shown === 0 ? (
      <NextButton label="Xong, sang Boolean" onClick={() => setPart(1)} disabled={used !== BUDGET_POINTS} reason={`Còn ${left} điểm`} data-part-next />
    ) : (
      <NextButton
        label="Tìm hồ sơ"
        icon={<Search className="size-4" aria-hidden />}
        arrow={false}
        onClick={submit}
        disabled={!canSubmit}
        reason={liveError ? "Sửa lỗi trong chuỗi" : used !== BUDGET_POINTS ? `Còn ${left} điểm ở bước 1` : "Ghép chuỗi trước"}
        data-submit
      />
    )

  const hint =
    shown === 0 ? `Kéo để chia đủ ${BUDGET_POINTS} điểm cho các [kênh](channel).` : shown === 1 ? "Bấm từ khóa và toán tử để ghép chuỗi [Boolean](boolean)." : ""

  return (
    <StepShell stage="sourcing" primary={primary} hint={hint} parts={PARTS} part={shown} onOpenPart={(i) => setPart(i)}>
      {shown === 0 && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px] md:items-start" data-decision="channels">
          <Situation className="md:col-span-2">Bạn có {BUDGET_POINTS} điểm ngân sách cho 5 kênh và cần ít nhất 12 hồ sơ đạt must-have.</Situation>
          <ul className="space-y-3" aria-label="Kênh tuyển dụng">
            {CHANNELS.map((c) => {
              const pts = alloc[c.id] ?? 0
              const y = channelYield(pts, c.perPoint, c.quality)
              const ui = CHANNEL_UI[c.id] ?? { icon: "•", short: c.name }
              return (
                <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_2rem_3.5rem] items-center gap-x-3 gap-y-1">
                  <span className="col-span-3 flex min-w-0 items-start gap-2" data-opt>
                    <span aria-hidden className="text-xl leading-none">
                      {ui.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="text-[15px] font-semibold">{c.name}</span>
                      <span className="block text-[13px] leading-snug">{c.blurb}</span>
                    </span>
                  </span>
                  <Slider
                    value={[pts]}
                    min={0}
                    max={c.maxPoints}
                    step={1}
                    disabled={submitted}
                    onValueChange={([v]) => setPoints(c.id, v, c.maxPoints)}
                    aria-label={`Điểm cho ${c.name}`}
                    data-channel={c.id}
                  />
                  <span className="num text-right text-base font-bold">{pts}</span>
                  <span className="num text-right text-sm font-semibold text-money" aria-label={`${y.qualified} phù hợp`}>
                    ✓ {y.qualified}
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="rounded-[12px] border-2 border-ink bg-accent-50 p-3 text-center" aria-live="polite" data-big-number>
            <div className="big-num big-num--money num">{result.qualified}</div>
            <div className="mt-1 text-sm font-semibold">ứng viên phù hợp</div>
            <HypoBadge className="mt-2">Giả định</HypoBadge>
          </div>
          <Details className="md:col-span-2">
            <p>1 điểm bằng khoảng 30 phút làm việc hoặc một khoản phí đăng tin. Cột ✓ là số ứng viên phù hợp. Càng thêm điểm cho một kênh, mỗi điểm càng mang về ít hồ sơ hơn.</p>
            <ul className="space-y-1">
              {CHANNELS.map((c) => (
                <li key={c.id}>
                  <b>{c.name}:</b> {c.tip} Tốc độ {c.speed.toLowerCase()}.
                </li>
              ))}
            </ul>
          </Details>
        </div>
      )}

      {shown === 1 && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px] md:items-start" data-decision="boolean">
          <Situation className="md:col-span-2">Kho thử có {PROFILES.length} hồ sơ. Chuỗi cần đủ hẹp để chỉ còn người đúng vị trí.</Situation>
          <div className="min-w-0">
            <label htmlFor="bool-input" className="sr-only">
              Chuỗi Boolean
            </label>
            <div
              className={cn(
                "flex items-start gap-2 rounded-[10px] border-2 border-ink bg-card px-3 py-2 focus-within:shadow-[3px_3px_0_var(--tangerine)]",
                liveError && "border-coral",
              )}
            >
              <Search className="mt-1 size-4 shrink-0" aria-hidden />
              <textarea
                ref={box}
                id="bool-input"
                value={text}
                disabled={submitted}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                spellCheck={false}
                aria-describedby="bool-status"
                aria-invalid={!!liveError}
                className="min-h-12 w-full resize-none bg-transparent font-mono text-sm leading-relaxed outline-none"
                placeholder="Bấm chip bên dưới hoặc gõ vào đây"
                data-boolean
              />
            </div>
            <div className="mt-2.5 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Từ khóa trong JD">
                <span className="w-16 text-sm font-semibold">Từ khóa</span>
                {KEYWORDS.map((k) => (
                  <button key={k} type="button" onClick={() => insert(k.includes(" ") ? `"${k}"` : k)} className="chip-btn" data-keyword={k}>
                    {k}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toán tử">
                <span className="w-16 text-sm font-semibold">Toán tử</span>
                {OPERATORS.map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => insert(o.insert)}
                    className="chip-btn min-w-10 justify-center bg-lilac font-mono font-semibold"
                    aria-label={o.aria}
                    data-operator={o.label}
                  >
                    {o.label}
                  </button>
                ))}
                <button type="button" onClick={() => setText(SAMPLE)} className="ml-auto rounded-sm text-sm font-semibold text-link hover:underline" data-sample>
                  Dùng chuỗi mẫu
                </button>
              </div>
            </div>
          </div>
          <div id="bool-status" className="rounded-[12px] border-2 border-ink bg-accent-50 p-3 text-center" aria-live="polite" data-big-number>
            {liveError ? (
              <p className="text-sm font-semibold text-coral-text">⚠ {liveError}</p>
            ) : (
              <>
                <div className="big-num num">{debounced.trim() ? matches.length : "?"}</div>
                <div className="num mt-1 text-sm font-semibold">{debounced.trim() ? `hồ sơ khớp trên ${PROFILES.length}` : "hồ sơ khớp"}</div>
              </>
            )}
          </div>
        </div>
      )}

      {shown >= PARTS.length && saved && (
        <FeedbackPanel
          headline="Sau 1 tuần (mô phỏng)"
          output={
            <p className="flex items-baseline gap-2" data-big-number>
              <span className="big-num big-num--money num">{result.qualified}</span>
              <span className="font-semibold">ứng viên phù hợp</span>
            </p>
          }
          criteria={[
            {
              label: "Dùng từ 3 kênh",
              met: result.criteria.mix,
              note: `Bạn dùng ${result.channelsUsed} kênh.`,
            },
            {
              label: "Tỷ lệ phù hợp từ 28%",
              met: result.criteria.ratio,
              note: `Của bạn: ${Math.round(result.ratio * 100)}%.`,
            },
            {
              label: "Từ 12 người phù hợp",
              met: result.criteria.volume,
              note: `Của bạn: ${result.qualified}.`,
            },
            {
              label: "Ưu tiên kênh entry-level",
              met: result.criteria.entry,
              note: "Trường đại học và referral cộng lại từ 3 điểm.",
            },
            {
              label: "Chuỗi Boolean cân bằng",
              met: !!boolGood,
              note: boolId === "custom" ? customNote(boolEval!) : boolOpt?.why,
            },
          ]}
          facts={["screeningTime"]}
        >
          <div className="overflow-x-auto rounded-md border border-soft-line bg-card">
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
          <p className="font-mono text-[13px]" data-boolean-result>
            {saved.booleanId === "custom" ? saved.booleanText : boolOpt?.query}
          </p>
          {matches.length > 0 && !liveError ? (
            <ol className="divide-y divide-soft-line rounded-md border border-soft-line bg-card" aria-label="5 hồ sơ đầu tiên">
              {matches.slice(0, 5).map((p) => (
                <li key={p.id} className="px-3 py-1.5 leading-snug">
                  <span className="font-semibold">{p.name}</span>, {profileLine(p)}
                </li>
              ))}
            </ol>
          ) : (
            <p>Chuỗi này không khớp hồ sơ mẫu nào.</p>
          )}
        </FeedbackPanel>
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
