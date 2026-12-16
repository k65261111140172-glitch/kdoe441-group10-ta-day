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
import { ArrowLeftRight, Eye, GripVertical } from "lucide-react"
import { DropdownMenu, Switch } from "radix-ui"
import { useEffect, useMemo, useState } from "react"
import { CVDocument } from "@/components/CVDocument"
import { DocFrame, HypoBadge, PersonAvatar, QualityIcon, Situation } from "@/components/bits"
import { Term } from "@/components/glossary"
import { Details, FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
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
import { MeterInfo } from "@/components/meters"

type Col = "new" | "review" | "phone" | "shortlist" | "reject"
/** `label` is the full name (menus, announcements); `short` is the column header. */
const COLS: { id: Col; label: string; short: string; icon: string }[] = [
  { id: "new", label: "Mới", short: "Mới", icon: "📥" },
  { id: "review", label: "Đang xem", short: "Đang xem", icon: "👀" },
  { id: "phone", label: "Phone screen", short: "Phone", icon: "📞" },
  { id: "shortlist", label: "Shortlist", short: "Shortlist", icon: "⭐" },
  { id: "reject", label: "Loại", short: "Loại", icon: "🚫" },
]
/** "Thiếu IELTS…" -> "thiếu IELTS…" (keeps IELTS, CV and Excel in capitals) */
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
const colLabel = (c: Col) => COLS.find((x) => x.id === c)!.label
const colIcon = (c: Col) => COLS.find((x) => x.id === c)!.icon

/** One icon and a short label per must-have (the full wording sits in the title and behind ℹ Chi tiết). */
const MUST_UI: Record<MustKey, { icon: string; short: string }> = {
  degree: { icon: "🎓", short: "Khối ngành" },
  english: { icon: "🗣️", short: "IELTS 6.0" },
  excel: { icon: "📊", short: "Excel Pivot" },
  start: { icon: "📅", short: "Nhận việc 30 ngày" },
}

/** What a chosen reason shows on a small card (the full label is in the list and in the CV panel). */
const REASON_SHORT: Record<string, string> = {
  english: "✗ IELTS",
  excel: "✗ Excel",
  start: "✗ 30 ngày",
  degree: "✗ Ngành",
  gap: "✗ Gap",
  ats: "✗ ATS thấp",
  design: "✗ Hình thức",
}

/**
 * The 3 card badges: keywords the ATS finds in the CV text (a keyword scan, like the match %).
 * They say whether the word appears, not whether the must-have is met (IELTS 5.5 still shows "✓ IELTS").
 */
const KEYWORDS = ["IELTS", "Excel", "Incoterms"] as const
function cvText(cv: CV) {
  const entries = [...cv.education, ...cv.experience, ...cv.activities].flatMap((e) => [e.org, e.role, ...e.bullets])
  return [cv.headline, ...entries, ...cv.skills.flat()].join(" ")
}
function keywordBadges(cv: CV) {
  const text = cvText(cv)
  return KEYWORDS.map((k) => ({ k, hit: text.includes(k) }))
}

/** Given names on the cards ("Anh"); two words when two candidates share one. */
function shortNames(cvs: CV[]) {
  const last = (n: string, k: number) => n.trim().split(/\s+/).slice(-k).join(" ")
  return Object.fromEntries(cvs.map((c) => [c.id, cvs.filter((o) => last(o.name, 1) === last(c.name, 1)).length > 1 ? last(c.name, 2) : last(c.name, 1)]))
}

const avatarSeed = (cv: CV) => `${cv.name} - Candidate`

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
  const names = useMemo(() => shortNames(cvs), [cvs])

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
  const undecided = cvs.length - board.phone.length - board.shortlist.length - board.reject.length
  const noReason = board.reject.filter((id) => !reasons[id]).length

  const primary = submitted ? (
    !review && <NextButton label={nextLabel("screening")} onClick={next} />
  ) : (
    <NextButton
      label="Chốt shortlist"
      arrow={false}
      disabled={!allDone}
      onClick={submit}
      reason={undecided > 0 ? `Còn ${undecided} CV` : `${noReason} thẻ Loại cần lý do`}
      data-submit
    />
  )

  // finished: no hint (word budget); the result tiles carry an eye icon and open the CV
  const hint = submitted
    ? false
    : allDone
      ? "Kiểm tra các cột, rồi chốt [shortlist](shortlist)."
      : "Mở từng CV, so với [must-have](mustHave), rồi kéo sang Shortlist hoặc Loại."

  return (
    <StepShell stage="screening" wide hint={hint} focusTitle={submitted ? "Kết quả" : "Xếp 6 CV"} primary={primary} scored={submitted}>
      {submitted ? (
        <ScreeningFeedback cvs={cvs} dec={decisions} names={names} open={setActive} />
      ) : (
        <div className="contents" data-decision="screening">
          {/* v1.8.3: the same Pipeline as the HUD and the sourcing bridge; the board shows the top of the ATS ranking */}
          <Situation>
            <span data-cv-shown={cvs.length} data-cv-of={outcome?.kpi.pipeline}>
              Đọc kỹ {cvs.length} trong {outcome?.kpi.pipeline ?? cvs.length} CV, theo điểm ATS.
            </span>{" "}
            Hiring Manager cần shortlist trước 14:00, CV bị loại phải có lý do.
          </Situation>
          <Kanban
            board={board}
            setBoard={setBoard}
            cvs={cvs}
            names={names}
            reasons={reasons}
            setReasons={setReasons}
            move={move}
            openCv={openCv}
            locked={locked}
          />
          <Details className="mt-3">
            <p>
              <b>Thanh xanh:</b> <Term k="matchPercent">match %</Term> của ATS, chấm theo từ khóa trùng JD. <b>Huy hiệu ✓ hoặc ✗:</b> CV có nhắc từ khóa đó hay không.
              ATS không kiểm tra điểm IELTS hay ngày nhận việc, nên hãy mở CV.
            </p>
            <p>Kéo thẻ bằng tay cầm ⠿, hoặc bấm nút ⇄ trên thẻ để chuyển cột. Thẻ ở cột Loại cần lý do.</p>
            <MustList missed={missed} full />
          </Details>
        </div>
      )}

      <CvSheet
        cv={activeCv}
        onClose={() => setActive(null)}
        col={activeCv ? colOf(board, activeCv.id) : undefined}
        reason={activeCv ? reasons[activeCv.id] : undefined}
        setReason={(r) => activeCv && setReasons((x) => ({ ...x, [activeCv.id]: r }))}
        move={(to) => activeCv && move(activeCv.id, to)}
        locked={locked}
        missed={missed}
        verdict={submitted && activeCv ? decisions[activeCv.id] : undefined}
      />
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

/** Must-haves found late at intake are flagged "⚠ Biết muộn". */
function isLate(m: (typeof MUST_HAVES)[number], missed: string[]) {
  return (m.origin === "intake-hidden" && missed.includes("start")) || (m.origin === "intake-change" && missed.includes("jdChange"))
}

function MustList({ missed, full }: { missed: string[]; full?: boolean }) {
  return (
    <ul className="space-y-1">
      {MUST_HAVES.map((m) => (
        <li key={m.key} className="flex flex-wrap items-center gap-1.5">
          <span aria-hidden>{MUST_UI[m.key].icon}</span>
          <span>{full ? m.label : MUST_UI[m.key].short}</span>
          {isLate(m, missed) && <span className="badge badge--warn">⚠ Biết muộn</span>}
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------- kanban

function Kanban({
  board,
  setBoard,
  cvs,
  names,
  reasons,
  setReasons,
  move,
  openCv,
  locked,
}: {
  board: Board
  setBoard: (f: (b: Board) => Board) => void
  cvs: CV[]
  names: Record<string, string>
  reasons: Record<string, string>
  setReasons: (f: (r: Record<string, string>) => Record<string, string>) => void
  move: (id: string, to: Col) => void
  openCv: (id: string) => void
  locked: boolean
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
        // the live region lives outside <main> (it is screen-reader text, not screen text)
        container: typeof document === "undefined" ? undefined : document.body,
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
                  short={names[id]}
                  col={col.id}
                  reason={reasons[id]}
                  setReason={(r) => setReasons((x) => ({ ...x, [id]: r }))}
                  move={(to) => move(id, to)}
                  open={() => openCv(id)}
                  locked={locked}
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
  const meta = COLS.find((c) => c.id === col)!
  return (
    <section
      aria-label={`Cột ${meta.label}`}
      className={cn(
        "flex min-h-24 flex-col rounded-[14px] border-[1.5px] border-soft-line bg-peach/60 transition-colors duration-150 md:h-[clamp(300px,calc(100dvh-300px),560px)]",
        isOver && "border-tangerine bg-accent-50",
      )}
      data-col={col}
    >
      <h3 className="num flex items-center gap-1.5 px-3 pb-1 pt-2 font-display text-[15px] font-bold">
        <span aria-hidden>{meta.icon}</span>
        {col === "shortlist" ? <Term k="shortlist">{meta.short}</Term> : meta.short}
        <span className="ml-auto inline-flex min-w-6 justify-center rounded-full border-[1.5px] border-ink bg-white px-1.5 text-[13px] leading-5">{ids.length}</span>
      </h3>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-1">
          {children}
        </ul>
      </SortableContext>
    </section>
  )
}

function MatchBar({ v, className }: { v: number; className?: string }) {
  return (
    <span role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={`Match ATS ${v}%`} className={cn("match block flex-1", className)}>
      <span style={{ width: `${v}%` }} />
    </span>
  )
}

function CardItem({
  cv,
  short,
  col,
  reason,
  setReason,
  move,
  open,
  locked,
  nextAction,
}: {
  nextAction?: boolean
  cv: CV
  short: string
  col: Col
  reason?: string
  setReason: (r: string) => void
  move: (to: Col) => void
  open: () => void
  locked: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cv.id, disabled: locked })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "cv-card relative px-2 transition-[border-color,box-shadow] duration-150 hover:border-ink",
        nextAction && "border-ink",
        isDragging && "z-20 border-ink shadow-[3px_3px_0_var(--ink)]",
      )}
      data-card={cv.archetype}
      data-next-action={nextAction ? "" : undefined}
    >
      <div className="flex items-center gap-1.5">
        {!locked && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Kéo thẻ ${cv.name}`}
            className="relative z-10 -ml-1 shrink-0 cursor-grab rounded-sm p-0.5 hover:bg-hover active:cursor-grabbing"
            data-grip
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        )}
        <PersonAvatar seed={avatarSeed(cv)} bg="amber" name={cv.name} size={28} className="border-[1.5px] border-ink" />
        {/* the whole card opens the CV: the button's ::after covers it; grip, menu and reason sit above */}
        <button
          type="button"
          onClick={open}
          title={cv.name}
          className="min-w-0 flex-1 truncate rounded-sm text-left font-display text-[15px] font-bold leading-tight after:absolute after:inset-0 after:rounded-[12px] after:content-[''] hover:underline"
          data-open
        >
          {short}
          <span className="sr-only">, mở CV của {cv.name}</span>
        </button>
        {!locked && <MoveMenu name={cv.name} col={col} move={move} />}
      </div>
      <MeterInfo id="ats" label={`Match ATS của ${cv.name}: ${cv.ats}%`} value={`${cv.ats}%`} className="relative z-[1] w-full">
        <span className="flex items-center gap-2">
          <span className="text-[12px] font-semibold">ATS</span>
          <MatchBar v={cv.ats} />
          <span className="num text-[13px] font-bold" aria-hidden>
            {cv.ats}%
          </span>
        </span>
      </MeterInfo>
      <ul className="flex flex-wrap gap-[3px]" aria-label="Từ khóa ATS tìm thấy">
        {keywordBadges(cv).map(({ k, hit }) => (
          <li key={k} className={cn("badge px-1 text-[12px]", hit ? "badge--ok" : "badge--miss")}>
            {hit ? "✓" : "✗"} {k}
            <span className="sr-only">{hit ? " có trong CV" : " không có trong CV"}</span>
          </li>
        ))}
      </ul>
      {col === "reject" && <ReasonSelect name={cv.name} value={reason} onChange={setReason} disabled={locked} short className="relative z-10 min-h-8 w-full text-[13px]" />}
    </li>
  )
}

function MoveMenu({ name, col, move }: { name: string; col: Col; move: (to: Col) => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-md border-[1.5px] border-soft-line bg-white hover:border-ink hover:bg-peach"
          aria-label={`Chuyển ${name} sang cột khác`}
          title="Chuyển cột"
          data-move
        >
          <ArrowLeftRight className="size-3.5" aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-44 rounded-[10px] border-2 border-ink bg-white p-1 text-sm shadow-[3px_3px_0_var(--ink)]">
          {COLS.filter((c) => c.id !== col).map((c) => (
            <DropdownMenu.Item
              key={c.id}
              onSelect={() => move(c.id)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 font-semibold outline-none data-[highlighted]:bg-peach"
              data-to={c.id}
            >
              <span aria-hidden>{c.icon}</span>
              {c.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function ReasonSelect({
  name,
  value,
  onChange,
  disabled,
  short,
  className,
}: {
  name: string
  value?: string
  onChange: (v: string) => void
  disabled?: boolean
  /** show the short label on the trigger (cards) */
  short?: boolean
  className?: string
}) {
  const full = REJECT_REASONS.find((r) => r.id === value)?.label
  return (
    <Select value={value ?? ""} disabled={disabled} onValueChange={onChange}>
      <SelectTrigger
        className={cn(
          // the chosen reason wraps instead of being cut off
          "h-auto whitespace-normal rounded-[10px] border-[1.5px] bg-white py-1.5 text-left font-semibold data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none",
          value ? "border-ink" : "border-coral",
          className,
        )}
        aria-label={`Lý do loại ${name}`}
        title={full}
        data-reason
      >
        <SelectValue placeholder="⚠ Chọn lý do">{value ? (short ? REASON_SHORT[value] : full) : undefined}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-w-[min(24rem,calc(100vw-2rem))]" data-decision="reason">
        <Situation className="mx-2 mt-1 text-[13px]">Ghi lý do loại để gửi Hiring Manager và để trả lời nếu ứng viên hỏi.</Situation>
        {REJECT_REASONS.map((r) => (
          <SelectItem key={r.id} value={r.id} className="whitespace-normal">
            <span data-opt>{r.label}</span>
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
  missed,
  verdict,
}: {
  cv?: CV
  onClose: () => void
  col?: Col
  reason?: string
  setReason: (r: string) => void
  move: (to: Col) => void
  locked: boolean
  missed: string[]
  /** after submitting: the saved decision, shown with right/wrong and the lesson */
  verdict?: ScreenDecision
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
            <SheetHeader className="gap-1 border-b-2 border-ink bg-peach px-4 py-2.5 pr-12">
              <SheetTitle className="flex items-center gap-2.5 font-display text-[17px] font-bold">
                <PersonAvatar seed={avatarSeed(cv)} bg="amber" name={cv.name} size={32} className="border-[1.5px] border-ink" />
                {cv.name}
              </SheetTitle>
              <div className="flex max-w-xs items-center gap-2">
                <span className="num whitespace-nowrap text-sm font-bold">Match {cv.ats}%</span>
                <MatchBar v={cv.ats} />
              </div>
              <SheetDescription className="sr-only">
                CV hư cấu bằng tiếng Anh. Match % do ATS chấm theo từ khóa. Đang ở cột {col ? colLabel(col) : ""}.
              </SheetDescription>
            </SheetHeader>
            <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_250px] md:overflow-hidden">
              <div className="p-3 sm:p-4 md:overflow-y-auto">
                <DocFrame
                  label="📄 CV ứng viên"
                  paper={false}
                  actions={
                    <span className="flex shrink-0 items-center gap-2 text-sm font-semibold">
                      <label htmlFor="jd-toggle" className="cursor-pointer">
                        Đối chiếu JD
                      </label>
                      <Switch.Root
                        id="jd-toggle"
                        checked={jd}
                        onCheckedChange={setJd}
                        className="relative h-6 w-10 shrink-0 rounded-full border-2 border-ink bg-white transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink data-[state=checked]:bg-tangerine"
                        data-jd-toggle
                      >
                        <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full border-[1.5px] border-ink bg-white transition-transform duration-150 data-[state=checked]:translate-x-[18px]" />
                      </Switch.Root>
                    </span>
                  }
                >
                  <CVDocument cv={cv} jd={jd} />
                </DocFrame>
              </div>
              <aside className="space-y-2 border-t-[1.5px] border-soft-line p-4 md:overflow-y-auto md:border-l-[1.5px] md:border-t-0" aria-label="Scorecard must-have">
                <h3 className="font-display text-[15px] font-bold">Must-have</h3>
                <ul className="space-y-2.5">
                  {MUST_HAVES.map((m) => (
                    <li key={m.key} className="text-sm">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5 font-semibold" title={m.label}>
                        <span aria-hidden>{MUST_UI[m.key].icon}</span>
                        {MUST_UI[m.key].short}
                        {isLate(m, missed) && <span className="badge badge--warn">⚠ Biết muộn</span>}
                      </div>
                      <div className="flex gap-1.5" role="group" aria-label={m.label}>
                        {(["yes", "no"] as const).map((v) => (
                          <button
                            key={v}
                            type="button"
                            aria-pressed={marks[m.key] === v}
                            onClick={() => setMark(m.key, v)}
                            className={cn(
                              "h-8 flex-1 rounded-[10px] border-[1.5px] border-soft-line bg-white text-[13px] font-semibold hover:border-ink",
                              marks[m.key] === v && "border-ink",
                              marks[m.key] === v && (v === "yes" ? "bg-success-100" : "bg-danger-100 text-coral-text"),
                            )}
                          >
                            {v === "yes" ? "✓ Đạt" : "✗ Thiếu"}
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t-2 border-ink bg-peach px-4 py-2.5">
              {verdict ? (
                <Verdict cv={cv} d={verdict} />
              ) : (
                !locked && (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Xếp CV vào cột">
                      {(["phone", "shortlist", "reject"] as const).map((c) => (
                        <Button
                          key={c}
                          variant="outline"
                          size="sm"
                          className={cn("h-9 gap-1 px-2.5", col === c && (c === "reject" ? "bg-danger-100" : "bg-mint"))}
                          onClick={() => move(c)}
                          aria-pressed={col === c}
                          data-sheet-to={c}
                        >
                          <span aria-hidden>{colIcon(c)}</span>
                          {COLS.find((x) => x.id === c)!.short}
                        </Button>
                      ))}
                    </div>
                    {col === "reject" && <ReasonSelect name={cv.name} value={reason} onChange={setReason} className="min-h-9 w-full sm:w-72" />}
                  </>
                )
              )}
              <Button variant="ghost" className="ml-auto h-9" onClick={onClose}>
                Đóng CV
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

/** Right/wrong for one CV after the shortlist is locked, with the lesson of its archetype. */
function Verdict({ cv, d }: { cv: CV; d: ScreenDecision }) {
  const j = judgeCV(cv, d)
  const a = ARCHETYPES.find((x) => x.id === cv.archetype)!
  const st = status(j)
  return (
    <div className="min-w-0 flex-1 text-sm" data-verdict>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge s={st} />
        <span className="font-semibold">
          Bạn chọn {d.decision === "shortlist" ? "Shortlist" : "Loại"}
          {!j.decisionOk && `, nên ${j.qualified ? "Shortlist" : "Loại"}`}.
        </span>
      </div>
      <p className="mt-1">{a.lesson}</p>
    </div>
  )
}

// ---------------------------------------------------------------- feedback

type Status = "good" | "reason" | "bad"
function status(j: ReturnType<typeof judgeCV>): Status {
  if (!j.decisionOk) return "bad"
  return j.qualified || j.reasonOk ? "good" : "reason"
}
function StatusBadge({ s }: { s: Status }) {
  return (
    <span className={cn("badge", s === "good" ? "badge--ok" : s === "reason" ? "badge--warn" : "badge--miss")}>
      {s === "good" ? "✓ Đúng" : s === "reason" ? "⚠ Sai lý do" : "✗ Sai"}
    </span>
  )
}

function ScreeningFeedback({ cvs, dec, names, open }: { cvs: CV[]; dec: Record<string, ScreenDecision>; names: Record<string, string>; open: (id: string) => void }) {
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
  const label = (d?: ScreenDecision) => (d?.decision === "shortlist" ? "Shortlist" : `Loại, ${lowerFirst(REJECT_REASONS.find((r) => r.id === d?.reason)?.label ?? "")}`)
  return (
    <FeedbackPanel
      headline={`Đúng ${judged.filter((x) => x.j.decisionOk).length}/6 CV`}
      output={
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="Kết quả từng CV">
          {judged.map(({ c, d, j }) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => open(c.id)}
                className="cv-card w-full justify-items-start text-left hover:border-ink"
                data-result={c.archetype}
              >
                <span className="flex w-full min-w-0 items-center gap-1.5">
                  <PersonAvatar seed={avatarSeed(c)} bg="amber" name={c.name} size={28} className="border-[1.5px] border-ink" />
                  <span className="truncate font-display text-[15px] font-bold" title={c.name}>
                    {names[c.id]}
                  </span>
                  <Eye className="ml-auto size-4 shrink-0" aria-hidden />
                </span>
                <StatusBadge s={status(j)} />
                <span className="sr-only">
                  {c.name}. Bạn chọn {d?.decision === "shortlist" ? "Shortlist" : "Loại"}. Mở CV.
                </span>
              </button>
            </li>
          ))}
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
          label: "Lý do loại đúng",
          met: unq.every((x) => x.j.reasonOk),
          note: "Lý do loại phải khớp must-have bị thiếu. Ví dụ: báo trước 45 ngày nghĩa là không kịp nhận việc.",
        },
        {
          label: "Không chọn theo match %",
          met: plain.d?.decision === "shortlist" && buzz.d?.decision === "reject",
          note: `Đừng để match % quyết định thay bạn: CV ${plain.c.ats}% đạt chuẩn, CV ${buzz.c.ats}% thì không.`,
        },
        {
          label: "Không loại vì thiên kiến",
          met: invalidReasons.length === 0,
          note: "Gap, hình thức và match % không phải must-have.",
        },
      ]}
      facts={["atsReference", "notice"]}
    >
      <ul className="divide-y divide-soft-line border-y border-soft-line">
        {judged.map(({ c, d, j, a }) => {
          const ok = j.decisionOk && (j.qualified || j.reasonOk)
          return (
            <li key={c.id} className="flex gap-2.5 py-2">
              <QualityIcon q={ok ? "good" : j.decisionOk ? "ok" : "bad"} className="mt-0.5 size-4.5" />
              <div className="min-w-0">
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
      <HypoBadge>CV, tên người và match % đều là dữ liệu giả định</HypoBadge>
    </FeedbackPanel>
  )
}
