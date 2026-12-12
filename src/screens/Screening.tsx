import { nextLabel } from "@/content/steps"
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ChevronDown, GripVertical } from "lucide-react"
import { DropdownMenu, Switch } from "radix-ui"
import { useEffect, useMemo, useState } from "react"
import { CVDocument } from "@/components/CVDocument"
import { HypoBadge, QualityIcon } from "@/components/bits"
import { FeedbackPanel, NextButton, StepShell, Task, scrollToFeedback } from "@/components/StepShell"
import { playSfx } from "@/lib/sound"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MUST_HAVES, type MustKey } from "@/content/company"
import { ARCHETYPES, REJECT_REASONS } from "@/content/screening"
import type { CV } from "@/game/cvgen"
import { judgeCV } from "@/game/engine"
import type { ScreenDecision } from "@/game/session"
import { useGame } from "@/game/store"
import { cn } from "@/lib/utils"

type Col = "new" | "review" | "phone" | "shortlist" | "reject"
const COLS: { id: Col; label: string }[] = [
  { id: "new", label: "Mới" },
  { id: "review", label: "Sàng lọc" },
  { id: "phone", label: "Phone screen" },
  { id: "shortlist", label: "Shortlist" },
  { id: "reject", label: "Loại" },
]
const colLabel = (c: Col) => COLS.find((x) => x.id === c)!.label

const MUST_SHORT: Record<MustKey, string> = {
  degree: "Khối kinh tế, kinh doanh, logistics",
  english: "IELTS 6.0 trở lên",
  excel: "Excel Pivot, VLOOKUP",
  start: "Nhận việc trong 30 ngày",
}

type Board = Record<Col, string[]>

function boardFrom(cvs: CV[], columns?: Record<string, string>): Board {
  const b: Board = {
    new: [],
    review: [],
    phone: [],
    shortlist: [],
    reject: [],
  }
  for (const c of cvs) {
    const col = columns?.[c.id] as Col | undefined
    b[col && col in b ? col : "new"].push(c.id)
  }
  return b
}

const colOf = (b: Board, id: string) => (Object.keys(b) as Col[]).find((c) => b[c].includes(id))

const draftKey = (sid: string) => `taday.v1.draft.screening.${sid}`

export function Screening() {
  const { session, cvs, outcome, update, next, setClockExtra, review } = useGame()
  const saved = session?.screening
  const draft = useMemo(() => {
    if (saved || !session) return undefined
    try {
      return JSON.parse(sessionStorage.getItem(draftKey(session.id)) ?? "null") as {
        columns: Record<string, string>
        reasons: Record<string, string>
      } | null
    } catch {
      return null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [board, setBoard] = useState<Board>(() => boardFrom(cvs, saved?.columns ?? draft?.columns ?? legacyColumns(saved?.decisions)))
  const [reasons, setReasons] = useState<Record<string, string>>(() =>
    saved ? Object.fromEntries(Object.entries(saved.decisions).flatMap(([k, d]) => (d.reason ? [[k, d.reason]] : []))) : (draft?.reasons ?? {}),
  )
  const [active, setActive] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(!!saved)
  const locked = submitted || !!review
  const missed = outcome?.missedIntake ?? []

  const decisions = useMemo(() => toDecisions(board, reasons), [board, reasons])
  const decidedCount = cvs.filter((c) => isDone(decisions[c.id])).length
  useEffect(() => setClockExtra(decidedCount * 8), [decidedCount, setClockExtra])

  // Keep a draft so a reload in the middle of the step keeps the board.
  useEffect(() => {
    if (!session || submitted || review) return
    try {
      const columns = Object.fromEntries(cvs.map((c) => [c.id, colOf(board, c.id) ?? "new"]))
      sessionStorage.setItem(draftKey(session.id), JSON.stringify({ columns, reasons }))
    } catch {
      /* storage blocked: the board still works */
    }
  }, [board, reasons, session, submitted, review, cvs])

  const move = (id: string, to: Col, silent = false) => {
    if (locked) return
    if (!silent && colOf(board, id) !== to) playSfx("drop")
    setBoard((b) => {
      const from = colOf(b, id)
      if (!from || from === to) return b
      return {
        ...b,
        [from]: b[from].filter((x) => x !== id),
        [to]: [...b[to], id],
      }
    })
  }

  const openCv = (id: string) => {
    setActive(id)
    if (!locked && colOf(board, id) === "new") move(id, "review", true)
  }

  const submit = () => {
    const columns = Object.fromEntries(cvs.map((c) => [c.id, colOf(board, c.id)!]))
    update({ screening: { decisions, columns } })
    try {
      if (session) sessionStorage.removeItem(draftKey(session.id))
    } catch {
      /* ignore */
    }
    setSubmitted(true)
    setActive(null)
    scrollToFeedback()
  }

  const allDone = decidedCount === cvs.length
  const activeCv = cvs.find((c) => c.id === active)

  return (
    <StepShell
      stage="screening"
      wide
      task={
        submitted ? (
          <Task n="6/6" done>
            Xong. Xem kết quả rồi gọi phone screen.
          </Task>
        ) : allDone ? (
          <Task n="6/6" done>
            Đã xử lý đủ 6 CV. Bấm "Chốt shortlist".
          </Task>
        ) : (
          <Task n={`${decidedCount}/6 CV`}>Mở từng CV, so với [must-have](mustHave), rồi chuyển sang [Shortlist](shortlist) hoặc Loại (kèm lý do).</Task>
        )
      }
      primary={
        submitted ? (
          <NextButton label={nextLabel("screening")} onClick={next} />
        ) : (
          <NextButton
            label="Chốt shortlist"
            arrow={false}
            disabled={!allDone}
            onClick={submit}
            reason={`Còn ${cvs.length - decidedCount} CV chưa xử lý (thẻ Loại cần lý do)`}
            data-submit
          />
        )
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
        <span className="font-semibold">Must-have:</span>
        {MUST_HAVES.map((m) => {
          const late = (m.origin === "intake-hidden" && missed.includes("start")) || (m.origin === "intake-change" && missed.includes("jdChange"))
          return (
            <span key={m.key} className={cn("rounded-sm border px-2 py-0.5", late ? "border-accent-200 bg-accent-50 text-accent-800" : "bg-card")} title={m.label}>
              {MUST_SHORT[m.key]}
              {late && ", biết muộn"}
            </span>
          )
        })}
      </div>

      <Kanban
        board={board}
        setBoard={setBoard}
        cvs={cvs}
        reasons={reasons}
        setReasons={setReasons}
        move={move}
        openCv={openCv}
        locked={locked}
        submitted={submitted}
        decisions={decisions}
      />

      <CvSheet
        cv={activeCv}
        onClose={() => setActive(null)}
        col={activeCv ? colOf(board, activeCv.id) : undefined}
        reason={activeCv ? reasons[activeCv.id] : undefined}
        setReason={(r) => activeCv && setReasons((x) => ({ ...x, [activeCv.id]: r }))}
        move={(to) => activeCv && move(activeCv.id, to)}
        locked={locked}
      />

      {submitted && <ScreeningFeedback cvs={cvs} dec={decisions} />}
    </StepShell>
  )
}

/** Saves from v1.1 have decisions but no columns. */
function legacyColumns(d?: Record<string, ScreenDecision>) {
  if (!d) return undefined
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.decision === "shortlist" ? "shortlist" : "reject"]))
}

function toDecisions(b: Board, reasons: Record<string, string>): Record<string, ScreenDecision> {
  const out: Record<string, ScreenDecision> = {}
  for (const id of [...b.phone, ...b.shortlist]) out[id] = { decision: "shortlist" }
  for (const id of b.reject) out[id] = { decision: "reject", reason: reasons[id] }
  return out
}

function isDone(d?: ScreenDecision) {
  return !!d && (d.decision === "shortlist" || !!d.reason)
}

// ---------------------------------------------------------------- kanban

function Kanban({
  board,
  setBoard,
  cvs,
  reasons,
  setReasons,
  move,
  openCv,
  locked,
  submitted,
  decisions,
}: {
  board: Board
  setBoard: (f: (b: Board) => Board) => void
  cvs: CV[]
  reasons: Record<string, string>
  setReasons: (f: (r: Record<string, string>) => Record<string, string>) => void
  move: (id: string, to: Col) => void
  openCv: (id: string) => void
  locked: boolean
  submitted: boolean
  decisions: Record<string, ScreenDecision>
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const nameOf = (id: string | number) => cvs.find((c) => c.id === id)?.name ?? "thẻ"
  const where = (id: string | number | undefined) => {
    if (id === undefined) return ""
    const c = (COLS.find((x) => x.id === id)?.id ?? colOf(board, String(id))) as Col | undefined
    return c ? colLabel(c) : ""
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Đã nhấc thẻ ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `Thẻ ${nameOf(active.id)} đang ở cột ${where(over.id)}.` : `Thẻ ${nameOf(active.id)} chưa ở cột nào.`),
    onDragEnd: ({ active, over }) => (over ? `Đã thả thẻ ${nameOf(active.id)} vào cột ${where(over.id)}.` : `Đã thả thẻ ${nameOf(active.id)}.`),
    onDragCancel: ({ active }) => `Đã hủy. Thẻ ${nameOf(active.id)} về chỗ cũ.`,
  }

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || locked) return
    const id = String(active.id)
    const from = colOf(board, id)
    const to = (COLS.some((c) => c.id === over.id) ? over.id : colOf(board, String(over.id))) as Col | undefined
    if (!from || !to || from === to) return
    setBoard((b) => {
      const overIdx = b[to].indexOf(String(over.id))
      const at = overIdx >= 0 ? overIdx : b[to].length
      return {
        ...b,
        [from]: b[from].filter((x) => x !== id),
        [to]: [...b[to].slice(0, at), id, ...b[to].slice(at)],
      }
    })
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || locked) return
    playSfx("drop")
    const c = colOf(board, String(active.id))
    if (!c) return
    const a = board[c].indexOf(String(active.id))
    const o = board[c].indexOf(String(over.id))
    if (o >= 0 && a !== o) setBoard((b) => ({ ...b, [c]: arrayMove(b[c], a, o) }))
  }

  /** The next card to handle: the first one nobody has opened yet. */
  const firstOpen = board.new[0]
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "Nhấn Space để nhấc thẻ, dùng phím mũi tên để chuyển cột, Space để thả, Esc để hủy.",
        },
      }}
    >
      <div className="grid gap-3 md:grid-cols-5">
        {COLS.map((col) => (
          <Column key={col.id} col={col.id} ids={board[col.id]}>
            {board[col.id].map((id) => {
              const cv = cvs.find((c) => c.id === id)!
              return (
                <CardItem
                  key={id}
                  cv={cv}
                  col={col.id}
                  reason={reasons[id]}
                  setReason={(r) => setReasons((x) => ({ ...x, [id]: r }))}
                  move={(to) => move(id, to)}
                  open={() => openCv(id)}
                  locked={locked}
                  result={submitted ? judgeCV(cv, decisions[id]) : undefined}
                  nextAction={!locked && id === firstOpen}
                />
              )
            })}
          </Column>
        ))}
      </div>
    </DndContext>
  )
}

function Column({ col, ids, children }: { col: Col; ids: string[]; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: col })
  return (
    <section
      aria-label={`Cột ${colLabel(col)}`}
      className={cn(
        "flex min-h-24 flex-col rounded-lg border bg-subtle transition-colors duration-150 md:h-[clamp(260px,calc(100dvh-330px),520px)]",
        isOver && "border-primary bg-selected",
      )}
      data-col={col}
    >
      <h2 className="num flex items-center justify-between border-b px-3 py-2 text-sm font-semibold">
        {colLabel(col)}
        <span className="font-normal">{ids.length}</span>
      </h2>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
          {children}
        </ul>
      </SortableContext>
    </section>
  )
}

function CardItem({
  cv,
  col,
  reason,
  setReason,
  move,
  open,
  locked,
  result,
  nextAction,
}: {
  nextAction?: boolean
  cv: CV
  col: Col
  reason?: string
  setReason: (r: string) => void
  move: (to: Col) => void
  open: () => void
  locked: boolean
  result?: ReturnType<typeof judgeCV>
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cv.id, disabled: locked })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("rounded-md border bg-card p-2.5 text-sm", isDragging && "relative z-10 border-primary shadow-pop")}
      data-card={cv.archetype}
      data-next-action={nextAction ? "" : undefined}
    >
      <div className="flex items-start gap-1.5">
        {!locked && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Kéo thẻ ${cv.name}`}
            className="-ml-1 mt-0.5 shrink-0 cursor-grab rounded-sm p-0.5 hover:bg-hover active:cursor-grabbing"
            data-grip
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        )}
        <button type="button" onClick={open} className="min-w-0 flex-1 rounded-sm text-left" data-open>
          <span className="block font-semibold leading-snug hover:underline">{cv.name}</span>
          <span className="line-clamp-2 block text-[13px] leading-snug">{cv.headline}</span>
        </button>
        {result && <QualityIcon q={result.decisionOk} className="size-4" />}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
        <MatchBadge v={cv.ats} />
        {!locked && <MoveMenu name={cv.name} col={col} move={move} />}
      </div>
      {col === "reject" && <ReasonSelect name={cv.name} value={reason} onChange={setReason} disabled={locked} className="mt-2 min-h-8 w-full text-[13px]" />}
    </li>
  )
}

function MatchBadge({ v }: { v: number }) {
  return (
    <span
      className="num whitespace-nowrap rounded-sm border border-accent-200 bg-accent-50 px-1.5 py-0.5 text-[13px] font-semibold text-accent-800"
      title="Match % do ATS chấm theo từ khóa, chỉ để tham khảo"
    >
      Match {v}%
    </span>
  )
}

function MoveMenu({ name, col, move }: { name: string; col: Col; move: (to: Col) => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="inline-flex h-7 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 text-[13px] font-medium text-primary hover:bg-hover"
          aria-label={`Chuyển ${name} sang cột khác`}
          data-move
        >
          Chuyển <ChevronDown className="size-3.5" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-40 rounded-md border bg-card p-1 text-sm shadow-pop">
          {COLS.filter((c) => c.id !== col).map((c) => (
            <DropdownMenu.Item
              key={c.id}
              onSelect={() => move(c.id)}
              className="flex h-8 cursor-pointer items-center rounded-sm px-2 outline-none data-[highlighted]:bg-hover"
              data-to={c.id}
            >
              {c.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function ReasonSelect({ name, value, onChange, disabled, className }: { name: string; value?: string; onChange: (v: string) => void; disabled?: boolean; className?: string }) {
  return (
    <Select value={value ?? ""} disabled={disabled} onValueChange={onChange}>
      <SelectTrigger
        className={cn(
          // the chosen reason wraps instead of being cut off
          "h-auto whitespace-normal py-1.5 text-left data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none",
          !value && "border-destructive",
          className,
        )} aria-label={`Lý do loại ${name}`} data-reason>
        <SelectValue placeholder="Chọn lý do loại" />
      </SelectTrigger>
      <SelectContent>
        {REJECT_REASONS.map((r) => (
          <SelectItem key={r.id} value={r.id} className="whitespace-normal">
            {r.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ---------------------------------------------------------------- CV side sheet

type Mark = "yes" | "no"

function CvSheet({
  cv,
  onClose,
  col,
  reason,
  setReason,
  move,
  locked,
}: {
  cv?: CV
  onClose: () => void
  col?: Col
  reason?: string
  setReason: (r: string) => void
  move: (to: Col) => void
  locked: boolean
}) {
  const [jd, setJd] = useState(false)
  const [score, setScore] = useState<Record<string, Partial<Record<MustKey, Mark>>>>({})
  const marks = cv ? (score[cv.id] ?? {}) : {}
  const setMark = (k: MustKey, v: Mark) =>
    cv &&
    setScore((s) => ({
      ...s,
      [cv.id]: { ...s[cv.id], [k]: s[cv.id]?.[k] === v ? undefined : v },
    }))

  return (
    <Sheet open={!!cv} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[min(980px,96vw)]">
        {cv && (
          <>
            <SheetHeader className="border-b px-4 py-3 pr-12">
              <SheetTitle className="flex flex-wrap items-center gap-2 text-base">
                {cv.name} <MatchBadge v={cv.ats} />
              </SheetTitle>
              <SheetDescription>CV hư cấu bằng tiếng Anh. Đang ở cột {col ? colLabel(col) : ""}.</SheetDescription>
            </SheetHeader>
            <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_280px] md:overflow-hidden">
              <div className="bg-subtle p-3 sm:p-5 md:overflow-y-auto">
                <CVDocument cv={cv} jd={jd} />
              </div>
              <aside className="space-y-4 border-t p-4 md:overflow-y-auto md:border-l md:border-t-0" aria-label="Scorecard">
                <div className="flex h-9 items-center justify-between gap-3 text-sm">
                  <label htmlFor="jd-toggle" className="cursor-pointer font-medium">
                    Đối chiếu JD
                  </label>
                  <Switch.Root
                    id="jd-toggle"
                    checked={jd}
                    onCheckedChange={setJd}
                    className="relative h-5 w-9 shrink-0 rounded-full border border-gray-450 bg-gray-200 transition-colors duration-150 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                    data-jd-toggle
                  >
                    <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow-pop transition-transform duration-150 data-[state=checked]:translate-x-[17px]" />
                  </Switch.Root>
                </div>
                <div>
                  <h3 className="mb-1.5 text-sm font-semibold">Scorecard</h3>
                  <ul className="space-y-1.5">
                    {MUST_HAVES.map((m) => (
                      <li key={m.key} className="text-sm">
                        <div className="mb-1">{MUST_SHORT[m.key]}</div>
                        <div className="flex gap-1.5" role="group" aria-label={MUST_SHORT[m.key]}>
                          {(["yes", "no"] as const).map((v) => (
                            <button
                              key={v}
                              type="button"
                              aria-pressed={marks[m.key] === v}
                              onClick={() => setMark(m.key, v)}
                              className={cn(
                                "h-7 flex-1 rounded-md border text-[13px] font-medium hover:bg-hover",
                                marks[m.key] === v && (v === "yes" ? "border-success bg-success-50 text-success-700" : "border-destructive bg-danger-50 text-danger-700"),
                              )}
                            >
                              {v === "yes" ? "Đạt" : "Thiếu"}
                            </button>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                {!locked && (
                  <div>
                    <h3 className="mb-1.5 text-sm font-semibold">Chuyển thẻ</h3>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["phone", "shortlist", "reject"] as const).map((c) => (
                        <Button
                          key={c}
                          variant={col === c ? (c === "reject" ? "destructive" : "default") : "outline"}
                          size="sm"
                          className="px-1 text-[13px]"
                          onClick={() => move(c)}
                          aria-pressed={col === c}
                          data-sheet-to={c}
                        >
                          {colLabel(c)}
                        </Button>
                      ))}
                    </div>
                    {col === "reject" && <ReasonSelect name={cv.name} value={reason} onChange={setReason} className="mt-2 min-h-9 w-full" />}
                  </div>
                )}
                <Button variant="outline" className="w-full" onClick={onClose}>
                  Đóng CV
                </Button>
              </aside>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

// ---------------------------------------------------------------- feedback

function ScreeningFeedback({ cvs, dec }: { cvs: CV[]; dec: Record<string, ScreenDecision> }) {
  const judged = cvs.map((c) => ({
    c,
    d: dec[c.id],
    j: judgeCV(c, dec[c.id]),
    a: ARCHETYPES.find((x) => x.id === c.archetype)!,
  }))
  const qualified = judged.filter((x) => x.j.qualified)
  const unq = judged.filter((x) => !x.j.qualified)
  const plain = judged.find((x) => x.c.archetype === "plain")!
  const buzz = judged.find((x) => x.c.archetype === "buzzword")!
  const invalidReasons = judged.filter((x) => x.d?.decision === "reject" && x.j.reason && !x.j.reason.valid)
  const label = (d?: ScreenDecision) => (d?.decision === "shortlist" ? "Shortlist" : `Loại, ${REJECT_REASONS.find((r) => r.id === d?.reason)?.label.toLowerCase() ?? ""}`)
  return (
    <FeedbackPanel
      headline={`Bạn quyết định đúng ${judged.filter((x) => x.j.decisionOk).length}/6 CV`}
      output={
        <ul className="divide-y border-y">
          {judged.map(({ c, d, j, a }) => {
            const ok = j.decisionOk && (j.qualified || j.reasonOk)
            return (
              <li key={c.id} className="flex gap-2.5 py-2">
                <QualityIcon q={ok ? "good" : j.decisionOk ? "ok" : "bad"} className="mt-0.5 size-4.5" />
                <div className="min-w-0 text-sm">
                  <div className="font-semibold">
                    {c.name} <span className="num font-normal">(match {c.ats}%)</span>
                  </div>
                  <div>
                    Bạn chọn: {label(d)}.{!ok && ` Nên: ${j.qualified ? "Shortlist" : "Loại"}.`} {a.lesson}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      }
      criteria={[
        {
          label: "Shortlist mọi CV đạt must-have",
          met: qualified.every((x) => x.d?.decision === "shortlist"),
          note: `${qualified.filter((x) => x.d?.decision === "shortlist").length}/${qualified.length} CV đạt được chọn.`,
        },
        {
          label: "Loại mọi CV thiếu must-have",
          met: unq.every((x) => x.d?.decision === "reject"),
          note: `${unq.filter((x) => x.d?.decision === "reject").length}/${unq.length} CV thiếu bị loại.`,
        },
        {
          label: "Lý do loại khớp must-have bị thiếu",
          met: unq.every((x) => x.j.reasonOk),
          note: "Ví dụ: báo trước 45 ngày nghĩa là không kịp nhận việc.",
        },
        {
          label: "Không để match % quyết định thay bạn",
          met: plain.d?.decision === "shortlist" && buzz.d?.decision === "reject",
          note: `CV ${plain.c.ats}% đạt chuẩn, CV ${buzz.c.ats}% thì không.`,
        },
        {
          label: "Không loại vì thiên kiến",
          met: invalidReasons.length === 0,
          note: "Gap, hình thức và match % không phải must-have.",
        },
      ]}
      facts={["atsReference", "notice"]}
    >
      <HypoBadge>CV, tên người và match % đều là dữ liệu giả định</HypoBadge>
    </FeedbackPanel>
  )
}
