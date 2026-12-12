import { nextLabel } from "@/content/steps"
import { Check, Info, Search, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { HypoBadge } from "@/components/bits"
import { useGlossary } from "@/components/glossary"
import { FeedbackPanel, NextButton, StepShell, Task, scrollToFeedback } from "@/components/StepShell"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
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
const COACH_KEY = "taday.coach.boolean"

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
  const savedText = saved ? (saved.booleanId === "custom" ? saved.booleanText : (BOOLEAN_OPTIONS.find((b) => b.id === saved.booleanId)?.query ?? "")) : (draft?.text ?? "")
  const [text, setText] = useState(savedText)
  const [debounced, setDebounced] = useState(savedText)
  const [submitted, setSubmitted] = useState(!!saved)
  const box = useRef<HTMLTextAreaElement>(null)
  const [coach, setCoach] = useState(() => {
    try {
      return !localStorage.getItem(COACH_KEY)
    } catch {
      return false
    }
  })
  const dismissCoach = () => {
    setCoach(false)
    try {
      localStorage.setItem(COACH_KEY, "1")
    } catch {
      /* private mode: show again next time */
    }
  }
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
  useEffect(() => {
    if (liveError && !submitted && !review) playSfx("error")
  }, [liveError, submitted, review])

  const used = Object.values(alloc).reduce((a, b) => a + b, 0)
  const left = BUDGET_POINTS - used
  const result = sourcingResult(alloc)
  const nowCompiled = compileBoolean(text)
  const textOk = !("error" in nowCompiled) && text.trim().length > 5
  const canSubmit = used === BUDGET_POINTS && textOk
  /** Current sub-step: 1 budget, 2 Boolean, 3 search. 4 = done. */
  const cur = submitted ? 4 : used !== BUDGET_POINTS ? 1 : !textOk ? 2 : 3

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
    if (coach) dismissCoach()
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
    scrollToFeedback()
  }

  const boolId = saved?.booleanId
  const boolOpt = BOOLEAN_OPTIONS.find((b) => b.id === boolId)
  const boolEval = boolId === "custom" ? evaluateBoolean(saved!.booleanText) : undefined
  const boolGood = boolId === "custom" ? boolEval!.tech >= 2 && !boolEval!.narrow && !boolEval!.broad : boolOpt?.quality !== "bad"

  const reason =
    used !== BUDGET_POINTS
      ? `Làm bước 1 trước: chia đủ ${BUDGET_POINTS} điểm (còn ${left})`
      : liveError
        ? "Sửa lỗi trong chuỗi Boolean trước"
        : "Làm bước 2 trước: viết chuỗi tìm kiếm"
  const primary = submitted && <NextButton label={nextLabel("sourcing")} onClick={next} />

  const task =
    cur === 4 ? (
      <Task n="3/3" done>
        Xong. Xem kết quả rồi sang Lọc CV.
      </Task>
    ) : cur === 1 ? (
      <Task n="Bước 1/3">{`Chia đủ ${BUDGET_POINTS} điểm cho các [kênh](channel).`}</Task>
    ) : cur === 2 ? (
      <Task n="Bước 2/3">Ghép chuỗi [Boolean](boolean) từ từ khóa trong JD.</Task>
    ) : (
      <Task n="Bước 3/3">Bấm "Tìm hồ sơ" để chạy kế hoạch.</Task>
    )

  return (
    <StepShell stage="sourcing" primary={primary} task={task} wide>
      <div className="grid gap-4 lg:grid-cols-2">
        <SubStep
          n={1}
          cur={cur}
          title="Chia ngân sách cho các kênh"
          id="channels-h"
          aside={
            <span className={cn("num text-base font-semibold", left === 0 ? "text-brand-800" : "text-gray-900")} aria-live="polite">
              Còn lại {left}/{BUDGET_POINTS} điểm
            </span>
          }
          extra={
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="rounded-sm" aria-label="Một điểm nghĩa là gì">
                  <Info className="size-4" aria-hidden />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs text-[13px]">1 điểm bằng khoảng 30 phút làm việc hoặc một khoản phí đăng tin. Số liệu giả định.</TooltipContent>
            </Tooltip>
          }
        >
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
                    <span className="num w-8 text-right text-base font-semibold">{pts}</span>
                  </div>
                  <div className="num col-start-2 row-start-1 text-right text-[13px] leading-tight sm:col-start-auto sm:row-start-auto" aria-live="polite">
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
        </SubStep>

        <div className="space-y-4">
          <SubStep
            n={2}
            cur={cur}
            title="Viết chuỗi tìm kiếm Boolean"
            id="bool-h"
            aside={
              <button type="button" onClick={() => openGlossary(["boolean"])} className="rounded-sm text-sm font-medium text-primary hover:underline">
                Xem cú pháp
              </button>
            }
          >
            <label htmlFor="bool-input" className="sr-only">
              Chuỗi Boolean
            </label>
            {coach && cur === 2 && !review && (
              <div className="relative mb-2.5 flex items-start gap-2 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground" role="note" data-coach>
                <span className="flex-1">
                  <strong className="font-semibold">Bắt đầu từ đây.</strong> Bấm từ khóa và toán tử bên dưới, hoặc gõ thẳng vào ô.
                </span>
                <button
                  type="button"
                  onClick={dismissCoach}
                  className="-my-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-sm hover:bg-brand-800"
                  aria-label="Đóng gợi ý"
                  data-coach-dismiss
                >
                  <X className="size-4" aria-hidden />
                </button>
                <span className="absolute -bottom-1.5 left-5 size-3 rotate-45 bg-primary" aria-hidden />
              </div>
            )}
            <div
              className={cn(
                "flex items-start gap-2 rounded-md border bg-card px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-brand-200",
                liveError && "border-destructive",
              )}
            >
              <Search className="mt-1 size-4 shrink-0" aria-hidden />
              <textarea
                ref={box}
                id="bool-input"
                value={text}
                disabled={submitted}
                onChange={(e) => {
                  setText(e.target.value)
                  if (coach) dismissCoach()
                }}
                rows={2}
                spellCheck={false}
                aria-describedby="bool-status"
                aria-invalid={!!liveError}
                className="min-h-12 w-full resize-none bg-transparent font-mono text-sm leading-relaxed outline-none"
                placeholder="Bấm từ khóa và toán tử bên dưới, hoặc gõ trực tiếp"
                data-boolean
              />
            </div>
            {!submitted && (
              <div className="mt-2 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Từ khóa trong JD">
                  <span className="w-20 text-sm font-semibold">Từ khóa</span>
                  {KEYWORDS.map((k) => (
                    <button key={k} type="button" onClick={() => insert(k.includes(" ") ? `"${k}"` : k)} className="chip-btn" data-keyword={k}>
                      {k}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toán tử">
                  <span className="w-20 text-sm font-semibold">Toán tử</span>
                  {OPERATORS.map((o) => (
                    <button
                      key={o.label}
                      type="button"
                      onClick={() => insert(o.insert)}
                      className="chip-btn min-w-10 justify-center font-mono font-semibold"
                      aria-label={o.aria}
                      data-operator={o.label}
                    >
                      {o.label}
                    </button>
                  ))}
                  <button type="button" onClick={() => setText(SAMPLE)} className="ml-auto rounded-sm text-sm font-medium text-primary hover:underline" data-sample>
                    Dùng chuỗi mẫu
                  </button>
                </div>
              </div>
            )}

            <div id="bool-status" className="mt-2.5" aria-live="polite">
              {liveError ? (
                <p className="text-sm font-medium text-destructive">{liveError}</p>
              ) : debounced.trim() ? (
                <p className="num text-sm">
                  <span className="text-base font-semibold">{matches.length} hồ sơ khớp</span> trong {PROFILES.length} hồ sơ mẫu
                </p>
              ) : (
                <p className="text-sm">Số hồ sơ khớp hiện ở đây khi bạn ghép chuỗi.</p>
              )}
            </div>
          </SubStep>

          <SubStep n={3} cur={cur} title="Tìm hồ sơ" id="search-h">
            {!submitted ? (
              <NextButton
                label="Tìm hồ sơ"
                icon={<Search className="size-4" aria-hidden />}
                arrow={false}
                onClick={submit}
                disabled={!canSubmit}
                reason={reason}
                align="start"
                data-submit
              />
            ) : matches.length > 0 && !liveError ? (
              <ol className="divide-y rounded-lg border bg-card text-sm" aria-label="5 hồ sơ đầu tiên">
                {matches.slice(0, 5).map((p) => (
                  <li key={p.id} className="px-3 py-1.5 leading-snug">
                    <span className="font-semibold">{p.name}</span>, {profileLine(p)}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm">Chuỗi này không khớp hồ sơ mẫu nào. Xem nhận xét bên dưới.</p>
            )}
          </SubStep>
        </div>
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
            {
              label: "Dùng ít nhất 3 kênh",
              met: result.criteria.mix,
              note: `Bạn dùng ${result.channelsUsed} kênh.`,
            },
            {
              label: "Tỷ lệ phù hợp từ 28% trở lên",
              met: result.criteria.ratio,
              note: `Của bạn: ${Math.round(result.ratio * 100)}%.`,
            },
            {
              label: "Có ít nhất 12 ứng viên phù hợp",
              met: result.criteria.volume,
              note: `Của bạn: ${result.qualified}.`,
            },
            {
              label: "Ưu tiên kênh hợp với entry-level",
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

/**
 * One numbered sub-step. Only the current one is highlighted; done ones get a
 * quiet teal check; later ones are dimmed, inert and say which step comes first.
 */
function SubStep({ n, cur, title, id, aside, extra, children }: { n: number; cur: number; title: string; id: string; aside?: ReactNode; extra?: ReactNode; children: ReactNode }) {
  const state = cur === n ? "current" : cur > n ? "done" : "todo"
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-lg border p-3 sm:p-4", state === "current" ? "border-primary bg-card ring-1 ring-primary" : "bg-subtle")}
      data-substep={n}
      data-state={state}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id={id} className="flex items-center gap-2 text-lg font-semibold">
          <span
            className={cn(
              "num flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
              state === "current" && "bg-primary text-primary-foreground",
              state === "done" && "bg-brand-50 text-brand-800 ring-1 ring-brand-200",
              state === "todo" && "border border-gray-900 text-gray-900",
            )}
            aria-hidden
          >
            {state === "done" ? <Check className="size-3.5" /> : n}
          </span>
          {title}
          {extra}
          {state === "done" && <span className="sr-only">(xong)</span>}
        </h2>
        {state === "todo" ? <span className="text-sm font-medium">Làm bước {n - 1} trước</span> : aside && <div className="text-sm">{aside}</div>}
      </div>
      <div className={cn(state === "todo" && "pointer-events-none opacity-50")} inert={state === "todo" || undefined}>
        {children}
      </div>
    </section>
  )
}
