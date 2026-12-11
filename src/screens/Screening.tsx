import { Check, Info, ListFilter, Send, X } from "lucide-react"
import { useEffect, useState } from "react"
import { CVDocument } from "@/components/CVDocument"
import { HypoBadge, QualityIcon } from "@/components/bits"
import { FeedbackPanel, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Button } from "@/components/ui/button"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { MUST_HAVES, NICE_TO_HAVES } from "@/content/company"
import { ARCHETYPES, REJECT_REASONS } from "@/content/screening"
import type { CV } from "@/game/cvgen"
import { judgeCV } from "@/game/engine"
import type { ScreenDecision } from "@/game/session"
import { useGame } from "@/game/store"
import { initialsAvatar } from "@/lib/avatar"
import { cn } from "@/lib/utils"

function useIsDesktop() {
  const q = "(min-width: 1024px)"
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const fn = () => setM(mq.matches)
    mq.addEventListener("change", fn)
    return () => mq.removeEventListener("change", fn)
  }, [])
  return m
}

export function Screening() {
  const { session, cvs, outcome, update, next, setClockExtra } = useGame()
  const saved = session?.screening?.decisions
  const [dec, setDec] = useState<Record<string, ScreenDecision>>(saved ?? {})
  const [active, setActive] = useState<string>(cvs[0]?.id)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [submitted, setSubmitted] = useState(!!saved)
  const desktop = useIsDesktop()
  const missed = outcome?.missedIntake ?? []

  const decidedCount = cvs.filter((c) => isDone(dec[c.id])).length
  useEffect(() => setClockExtra(decidedCount * 8), [decidedCount, setClockExtra])
  const activeCv = cvs.find((c) => c.id === active)!

  const setDecision = (id: string, d: ScreenDecision) => setDec((prev) => ({ ...prev, [id]: d }))

  const submit = () => {
    update({ screening: { decisions: dec } })
    setSubmitted(true)
    setSheetOpen(false)
    scrollToFeedback()
  }

  const openCv = (id: string) => {
    setActive(id)
    if (!desktop) setSheetOpen(true)
  }

  const jdPanel = (
    <div className="mb-4 grid gap-3 rounded-xl border bg-card p-4 shadow-soft md:grid-cols-[1.4fr_1fr]">
      <div>
        <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <ListFilter className="size-4 text-primary" /> Must-have (JD đã cập nhật)
        </h2>
        <ul className="space-y-1 text-[15px]">
          {MUST_HAVES.map((m) => {
            const late = (m.origin === "intake-hidden" && missed.includes("start")) || (m.origin === "intake-change" && missed.includes("jdChange"))
            return (
              <li key={m.key} className="flex flex-wrap items-baseline gap-x-2">
                <span>• {m.label}</span>
                {m.origin !== "jd" && (
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", late ? "bg-highlight-soft text-highlight-foreground" : "bg-secondary text-primary")}>
                    {late ? "biết muộn" : "từ intake"}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      <div>
        <h2 className="mb-2 text-sm font-semibold">Nice-to-have</h2>
        <ul className="space-y-1 text-sm text-muted-foreground">
          {NICE_TO_HAVES.map((n) => (
            <li key={n}>• {n}</li>
          ))}
        </ul>
        <p className="mt-3 flex gap-1.5 rounded-lg bg-highlight-soft/70 p-2 text-xs text-highlight-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Điểm “ATS match” là của ATS giả lập, chỉ đếm từ khóa — chỉ để tham khảo.
        </p>
      </div>
    </div>
  )

  const list = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b bg-stone-50 px-4 py-2.5 text-xs font-medium text-muted-foreground">
        <span>Ứng viên · Import-Export Executive</span>
        <span className="num">{decidedCount}/6 đã xử lý</span>
      </div>
      <ul className="flex-1 divide-y overflow-y-auto" role="listbox" aria-label="Danh sách CV">
        {cvs.map((c) => {
          const d = dec[c.id]
          const j = submitted ? judgeCV(c, d) : undefined
          return (
            <li key={c.id} role="option" aria-selected={active === c.id}>
              <button
                type="button"
                onClick={() => openCv(c.id)}
                data-archetype={c.archetype}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60",
                  active === c.id && desktop && "bg-accent",
                )}
              >
                <img src={initialsAvatar(c.name)} alt="" className="size-9 shrink-0 rounded-full" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{c.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{c.headline}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="num rounded-full bg-highlight-soft px-2 py-0.5 text-xs font-semibold text-highlight-foreground">{c.ats}%</span>
                  <StatusChip d={d} />
                </span>
                {j && <QualityIcon q={j.decisionOk} className="size-4" />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )

  const allDone = decidedCount === cvs.length

  return (
    <StepShell stage="screening">
      {jdPanel}
      {desktop ? (
        <div className="h-[760px] overflow-hidden rounded-xl border bg-card shadow-lifted">
          <ResizablePanelGroup orientation="horizontal">
            <ResizablePanel defaultSize="36" minSize="28">
              {list}
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize="64" minSize="45">
              <div className="flex h-full flex-col">
                <div className="flex-1 overflow-y-auto bg-stone-100/70 p-6">
                  <CVDocument cv={activeCv} />
                </div>
                <DecisionBar cv={activeCv} d={dec[activeCv.id]} onChange={(d) => setDecision(activeCv.id, d)} disabled={submitted} />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-lifted">{list}</div>
      )}

      {!desktop && (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent side="bottom" className="h-[92dvh] gap-0 rounded-t-2xl p-0">
            <SheetHeader className="border-b px-4 py-3">
              <SheetTitle>{activeCv?.name}</SheetTitle>
              <SheetDescription>Đọc CV rồi chọn Shortlist hoặc Loại.</SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto bg-stone-100/70 p-3">{activeCv && <CVDocument cv={activeCv} />}</div>
            {activeCv && (
              <DecisionBar
                cv={activeCv}
                d={dec[activeCv.id]}
                disabled={submitted}
                onChange={(d) => setDecision(activeCv.id, d)}
                onDone={() => {
                  const idx = cvs.findIndex((c) => c.id === activeCv.id)
                  const nextCv = cvs.slice(idx + 1).concat(cvs.slice(0, idx)).find((c) => !isDone(dec[c.id]) && c.id !== activeCv.id)
                  if (nextCv) setActive(nextCv.id)
                  else setSheetOpen(false)
                }}
              />
            )}
          </SheetContent>
        </Sheet>
      )}

      {!submitted && (
        <div className="mt-6 flex flex-col items-end gap-2">
          {!allDone && <p className="text-sm text-muted-foreground">Xử lý đủ 6 CV (loại thì cần chọn lý do) để gửi shortlist.</p>}
          <Button size="lg" disabled={!allDone} onClick={submit} className="gap-2">
            <Send className="size-4" /> Gửi shortlist cho Hiring Manager
          </Button>
        </div>
      )}

      {submitted && <ScreeningFeedback cvs={cvs} dec={dec} onContinue={next} />}
    </StepShell>
  )
}

function isDone(d?: ScreenDecision) {
  return !!d && (d.decision === "shortlist" || !!d.reason)
}

function StatusChip({ d }: { d?: ScreenDecision }) {
  if (!d) return <span className="text-[11px] text-muted-foreground">Chưa xem</span>
  if (d.decision === "shortlist") return <span className="text-[11px] font-medium text-primary">Shortlist</span>
  return <span className="text-[11px] font-medium text-destructive">{d.reason ? "Loại" : "Loại · cần lý do"}</span>
}

function DecisionBar({
  cv,
  d,
  onChange,
  disabled,
  onDone,
}: {
  cv: CV
  d?: ScreenDecision
  onChange: (d: ScreenDecision) => void
  disabled?: boolean
  onDone?: () => void
}) {
  return (
    <div className="space-y-2 border-t bg-white px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={d?.decision === "shortlist" ? "default" : "outline"}
          disabled={disabled}
          onClick={() => {
            onChange({ decision: "shortlist" })
            onDone?.()
          }}
          className="h-11 flex-1 gap-2 sm:flex-none"
          aria-pressed={d?.decision === "shortlist"}
        >
          <Check className="size-4" /> Shortlist
        </Button>
        <Button
          variant={d?.decision === "reject" ? "destructive" : "outline"}
          disabled={disabled}
          onClick={() => onChange({ decision: "reject", reason: d?.decision === "reject" ? d.reason : undefined })}
          className="h-11 flex-1 gap-2 sm:flex-none"
          aria-pressed={d?.decision === "reject"}
        >
          <X className="size-4" /> Loại
        </Button>
        {d?.decision === "reject" && (
          <Select
            value={d.reason ?? ""}
            disabled={disabled}
            onValueChange={(v) => {
              onChange({ decision: "reject", reason: v })
              onDone?.()
            }}
          >
            <SelectTrigger className="h-11 w-full min-w-0 sm:w-auto sm:flex-1" aria-label={`Lý do loại ${cv.name}`}>
              <SelectValue placeholder="Chọn lý do loại…" />
            </SelectTrigger>
            <SelectContent>
              {REJECT_REASONS.map((r) => (
                <SelectItem key={r.id} value={r.id} className="whitespace-normal">
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  )
}

function ScreeningFeedback({ cvs, dec, onContinue }: { cvs: CV[]; dec: Record<string, ScreenDecision>; onContinue: () => void }) {
  const judged = cvs.map((c) => ({ c, d: dec[c.id], j: judgeCV(c, dec[c.id]), a: ARCHETYPES.find((x) => x.id === c.archetype)! }))
  const qualified = judged.filter((x) => x.j.qualified)
  const unq = judged.filter((x) => !x.j.qualified)
  const plain = judged.find((x) => x.c.archetype === "plain")!
  const buzz = judged.find((x) => x.c.archetype === "buzzword")!
  const invalidReasons = judged.filter((x) => x.d?.decision === "reject" && x.j.reason && !x.j.reason.valid)
  return (
    <FeedbackPanel
      headline={`Bạn quyết định đúng ${judged.filter((x) => x.j.decisionOk).length}/6 CV`}
      output={
        <ul className="space-y-2.5">
          {judged.map(({ c, d, j, a }) => (
            <li key={c.id} className="flex gap-2.5 rounded-lg border bg-white p-2.5">
              <QualityIcon q={j.decisionOk && (j.qualified || j.reasonOk) ? "good" : j.decisionOk ? "ok" : "bad"} className="mt-0.5" />
              <div className="min-w-0 text-sm">
                <div className="font-medium text-foreground">
                  {c.name} <span className="num font-normal text-muted-foreground">· ATS {c.ats}%</span>
                </div>
                {j.decisionOk && (j.qualified || j.reasonOk) ? (
                  <div className="text-muted-foreground">
                    Bạn chọn đúng: {d?.decision === "shortlist" ? "Shortlist" : `Loại — ${REJECT_REASONS.find((r) => r.id === d?.reason)?.label ?? ""}`}
                  </div>
                ) : (
                  <div className="text-muted-foreground">
                    Bạn: {d?.decision === "shortlist" ? "Shortlist" : `Loại — ${REJECT_REASONS.find((r) => r.id === d?.reason)?.label ?? ""}`}
                    <br />
                    <span className="font-medium text-foreground">Nên:</span>{" "}
                    {j.qualified ? "Shortlist" : `Loại — ${c.misses.map((m) => REJECT_REASONS.find((r) => r.must === m)?.label).join(", ")}`}
                  </div>
                )}
                <div className="mt-0.5">{a.lesson}</div>
              </div>
            </li>
          ))}
        </ul>
      }
      criteria={[
        {
          label: "Shortlist mọi CV đạt đủ must-have",
          met: qualified.every((x) => x.d?.decision === "shortlist"),
          note: `${qualified.filter((x) => x.d?.decision === "shortlist").length}/${qualified.length} CV đạt chuẩn được chọn.`,
        },
        {
          label: "Loại mọi CV thiếu must-have",
          met: unq.every((x) => x.d?.decision === "reject"),
          note: `${unq.filter((x) => x.d?.decision === "reject").length}/${unq.length} CV thiếu must-have bị loại.`,
        },
        {
          label: "Lý do loại đúng với must-have bị thiếu",
          met: unq.every((x) => x.j.reasonOk),
          note: "Ví dụ: báo trước 45 ngày → không thể nhận việc trong 30 ngày.",
        },
        {
          label: "Không để điểm ATS quyết định thay bạn",
          met: plain.d?.decision === "shortlist" && buzz.d?.decision === "reject",
          note: `CV ATS ${plain.c.ats}% đạt chuẩn; CV ATS ${buzz.c.ats}% thì không.`,
        },
        {
          label: "Không loại vì thiên kiến (gap, hình thức, điểm ATS)",
          met: invalidReasons.length === 0,
        },
      ]}
      facts={["atsReference", "notice"]}
      onContinue={onContinue}
      continueLabel="Sang 14:00 · Phone screen"
    >
      <HypoBadge>CV, tên người và điểm ATS đều là dữ liệu giả định</HypoBadge>
    </FeedbackPanel>
  )
}
