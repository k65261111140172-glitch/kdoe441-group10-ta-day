import { nextLabel } from "@/content/steps"
import { Search } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { HypoBadge, Situation } from "@/components/bits"
import { Details, FeedbackPanel, NextButton, StepShell, scrollToFeedback } from "@/components/StepShell"
import { Slider } from "@/components/ui/slider"
import { PROFILES, matchingProfiles, profileLine } from "@/content/profiles"
import { BOOLEAN_OPTIONS, BOOLEAN_OPTIONS_VI, BUDGET_POINTS, CHANNELS, KEYWORDS } from "@/content/sourcing"
import { BOOLEAN_OPTIONS as BOOLEAN_OPTIONS_EN } from "@/content/en/sourcing"
import { channelYield, evaluateBoolean, sourcingFunnel, sourcingResult, type FunnelRow } from "@/game/engine"
import type { Session } from "@/game/session"
import { useGame } from "@/game/store"
import { tr, useLang, useT } from "@/i18n"
import { compileBoolean, sameQuery } from "@/lib/boolean"
import { clearDraft, loadDraft, useDraft } from "@/lib/draft"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

/** The model string behind "Dùng chuỗi mẫu" (the balanced answer), in the language on screen. */
const sample = () => BOOLEAN_OPTIONS.find((b) => b.id === "ok")!.query

/** Operator buttons: label and what goes in. A pair of quotes leaves the cursor between them. */
const OPERATORS: { label: string; insert: string; aria?: "open" | "close" | "quotes" }[] = [
  { label: "AND", insert: "AND" },
  { label: "OR", insert: "OR" },
  { label: "NOT", insert: "NOT" },
  { label: "(", insert: "(", aria: "open" },
  { label: ")", insert: ")", aria: "close" },
  { label: '" "', insert: '""', aria: "quotes" },
]
/** One icon per channel; the short name is in the dictionary (the full name and blurb sit behind ℹ Chi tiết). */
const CHANNEL_ICON: Record<string, string> = {
  linkedin: "💼",
  topcv: "📄",
  facebook: "👥",
  university: "🎓",
  referral: "🤝",
}
/** Number of parts (budget, Boolean); `part` equals it once the search ran. */
const PART_COUNT = 2

/**
 * Map a typed string to an answer-key option when it is one of them, else "custom". Both languages'
 * answer-key strings count, so the same typed string gets the same id whatever the language on screen.
 */
function toBooleanId(text: string) {
  return [...BOOLEAN_OPTIONS_VI, ...BOOLEAN_OPTIONS_EN].find((b) => sameQuery(b.query, text))?.id ?? "custom"
}

export function Sourcing() {
  const t = useT()
  const s = t.sourcing
  const lang = useLang()
  const PARTS = s.parts
  const { session, update, next, setClockExtra, review } = useGame()
  const saved = session?.sourcing
  const [draft] = useState(() => (saved ? undefined : loadDraft<{ alloc: Record<string, number>; text: string; part?: number }>(session?.id, "sourcing")))
  const [alloc, setAlloc] = useState<Record<string, number>>(saved?.alloc ?? draft?.alloc ?? Object.fromEntries(CHANNELS.map((c) => [c.id, 0])))
  const savedText = saved ? (saved.booleanId === "custom" ? saved.booleanText : (BOOLEAN_OPTIONS.find((b) => b.id === saved.booleanId)?.query ?? "")) : (draft?.text ?? "")
  const [text, setText] = useState(savedText)
  const [debounced, setDebounced] = useState(savedText)
  const [submitted, setSubmitted] = useState(!!saved)
  /** 0 budget, 1 Boolean; PART_COUNT once the search ran */
  const [part, setPart] = useState(saved ? PART_COUNT : (draft?.part ?? 0))
  const box = useRef<HTMLTextAreaElement>(null)
  useDraft(session?.id, "sourcing", { alloc, text, part }, !submitted && !review)

  useEffect(() => {
    setClockExtra(submitted ? 45 : 0)
  }, [submitted, setClockExtra])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text), 250)
    return () => clearTimeout(timer)
  }, [text])

  // `lang` in the deps: a syntax error message is shown in the language on screen
  const compiled = useMemo(() => compileBoolean(debounced), [debounced, lang])
  const matches = useMemo(() => ("match" in compiled && !compiled.empty ? matchingProfiles(compiled.match) : []), [compiled])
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
      <NextButton label={s.toBoolean} onClick={() => setPart(1)} disabled={used !== BUDGET_POINTS} reason={s.pointsLeft(left)} data-part-next />
    ) : (
      <NextButton
        label={s.search}
        icon={<Search className="size-4" aria-hidden />}
        arrow={false}
        onClick={submit}
        disabled={!canSubmit}
        reason={liveError ? s.fixString : used !== BUDGET_POINTS ? s.pointsLeftStep1(left) : s.buildFirst}
        data-submit
      />
    )

  const hint =
    shown === 0 ? s.hintBudget(BUDGET_POINTS) : shown === 1 ? s.hintBoolean : ""

  return (
    <StepShell stage="sourcing" primary={primary} hint={hint} parts={PARTS} part={shown} onOpenPart={(i) => setPart(i)}>
      {shown === 0 && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px] md:items-start" data-decision="channels">
          <Situation className="md:col-span-2">{s.situationBudget(BUDGET_POINTS)}</Situation>
          <ul className="space-y-3" aria-label={s.channelsAria}>
            {CHANNELS.map((c) => {
              const pts = alloc[c.id] ?? 0
              const y = channelYield(pts, c.perPoint, c.quality)
              const ui = { icon: CHANNEL_ICON[c.id] ?? "•", short: s.channelShort[c.id] ?? c.name }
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
                    aria-label={s.pointsFor(c.name)}
                    data-channel={c.id}
                  />
                  <span className="num text-right text-base font-bold">{pts}</span>
                  <span className="num text-right text-sm font-semibold text-money" aria-label={s.qualifiedAria(y.qualified)}>
                    ✓ {y.qualified}
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="rounded-[12px] border-2 border-ink bg-accent-50 p-3 text-center" aria-live="polite" data-big-number>
            <div className="big-num big-num--money num">{result.qualified}</div>
            <div className="mt-1 text-sm font-semibold">{s.expected}</div>
            <HypoBadge className="mt-2">{s.hypo}</HypoBadge>
          </div>
          <Details className="md:col-span-2">
            <p>{s.budgetDetails}</p>
            <ul className="space-y-1">
              {CHANNELS.map((c) => (
                <li key={c.id}>
                  <b>{c.name}:</b> {c.tip} {s.speed(c.speed.toLowerCase())}
                </li>
              ))}
            </ul>
          </Details>
        </div>
      )}

      {shown === 1 && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px] md:items-start" data-decision="boolean">
          <Situation className="md:col-span-2">{s.situationBoolean(PROFILES.length)}</Situation>
          <div className="min-w-0">
            <label htmlFor="bool-input" className="sr-only">
              {s.inputLabel}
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
                placeholder={s.placeholder}
                data-boolean
              />
            </div>
            <div className="mt-2.5 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={s.keywordsAria}>
                <span className="w-16 text-sm font-semibold">{s.keywords}</span>
                {KEYWORDS.map((k) => (
                  <button key={k} type="button" onClick={() => insert(k.includes(" ") ? `"${k}"` : k)} className="chip-btn" data-keyword={k}>
                    {k}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={s.operators}>
                <span className="w-16 text-sm font-semibold">{s.operators}</span>
                {OPERATORS.map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => insert(o.insert)}
                    className="chip-btn min-w-10 justify-center bg-lilac font-mono font-semibold"
                    aria-label={o.aria && s.operatorAria[o.aria]}
                    data-operator={o.label}
                  >
                    {o.label}
                  </button>
                ))}
                <button type="button" onClick={() => setText(sample())} className="ml-auto rounded-sm text-sm font-semibold text-link hover:underline" data-sample>
                  {s.useSample}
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
                <div className="num mt-1 text-sm font-semibold">{debounced.trim() ? s.matchesOf(PROFILES.length) : s.matches}</div>
              </>
            )}
          </div>
        </div>
      )}

      {shown >= PARTS.length && saved && (
        <FeedbackPanel
          headline={s.headline}
          output={<FunnelBridge src={saved} />}
          criteria={[
            {
              label: s.crit.mix,
              met: result.criteria.mix,
              note: s.crit.mixNote(result.channelsUsed),
            },
            {
              label: s.crit.ratio,
              met: result.criteria.ratio,
              note: s.crit.ratioNote(Math.round(result.ratio * 100)),
            },
            {
              label: s.crit.volume,
              met: result.criteria.volume,
              note: s.crit.volumeNote(result.qualified),
            },
            {
              label: s.crit.entry,
              met: result.criteria.entry,
              note: s.crit.entryNote,
            },
            {
              label: s.crit.bool,
              met: !!boolGood,
              note: boolId === "custom" ? customNote(boolEval!) : boolOpt?.why,
              fix: boolId === "custom" ? customFix(boolEval!) : s.fix[boolId ?? ""],
            },
          ]}
          facts={["screeningTime"]}
        >
          <p className="font-mono text-[13px]" data-boolean-result>
            {saved.booleanId === "custom" ? saved.booleanText : boolOpt?.query}
          </p>
          {matches.length > 0 && !liveError ? (
            <ol className="divide-y divide-soft-line rounded-md border border-soft-line bg-card" aria-label={s.top5Aria}>
              {matches.slice(0, 5).map((p) => (
                <li key={p.id} className="px-3 py-1.5 leading-snug">
                  <span className="font-semibold">{p.name}</span>, {profileLine(p)}
                </li>
              ))}
            </ol>
          ) : (
            <p>{s.noMatch}</p>
          )}
        </FeedbackPanel>
      )}
    </StepShell>
  )
}

/** v1.8.3: the one line under "Chuỗi Boolean cân bằng ✗": why it failed and what a balanced string looks like. */
// The answer-key lines are t.sourcing.fix (by option id); a typed string gets one of these.
function customFix(e: ReturnType<typeof evaluateBoolean>) {
  const f = tr().sourcing.customFix
  if (e.narrow) return f.narrow
  if (e.broad) return f.broad
  return f.unbalanced
}

/** Icon used in the funnel bridge; the names are t.sourcing.bridge (LinkedIn is the player's own Boolean search). */
const BRIDGE_ICON: Record<string, string> = {
  linkedin: "💼",
  topcv: "📄",
  facebook: "👥",
  university: "🎓",
  referral: "🤝",
  direct: "🌐",
}

/**
 * v1.8.3 funnel bridge: where the Pipeline comes from after 1 simulated week, one bar per source, the total (the same
 * number as the HUD Pipeline and the report), and what happens next (the top 6 CVs by ATS score).
 */
export function FunnelBridge({ src }: { src: NonNullable<Session["sourcing"]> }) {
  const s = useT().sourcing
  const f = sourcingFunnel(src)
  const rows = f.rows.filter((r) => r.id === "linkedin" || r.points > 0 || r.value > 0)
  const top = Math.max(1, ...rows.map((r) => r.value))
  const sub = (r: FunnelRow) =>
    r.id !== "linkedin" ? null : r.points === 0 ? s.bridgeNoPoints(r.matches!) : r.matches! > r.capacity! ? s.bridgeCapacity(r.matches!, r.points, r.capacity!) : null
  return (
    <div className="space-y-2" data-funnel-bridge data-total={f.total} data-boolean-matches={f.matches}>
      <ul className="space-y-1.5" aria-label={s.bridgeAria}>
        {rows.map((r) => {
          const ui = { icon: BRIDGE_ICON[r.id] ?? "•", name: s.bridge[r.id] ?? r.name }
          const note = sub(r)
          return (
            <li key={r.id} className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)_2.25rem] items-center gap-x-2 max-sm:grid-cols-[minmax(0,1fr)_2.25rem]" data-funnel-row={r.id} data-value={r.value}>
              <span className="min-w-0 text-[14px] font-semibold leading-tight">
                <span aria-hidden>{ui.icon}</span> {ui.name}
              </span>
              <span className="match max-sm:col-span-2 max-sm:row-start-2" aria-hidden>
                <span className={cn(r.id === "linkedin" ? "!bg-tangerine" : "!bg-mint")} style={{ width: `${Math.max(r.value ? 4 : 0, (r.value / top) * 100)}%` }} />
              </span>
              <span className="num text-right text-base font-extrabold max-sm:col-start-2 max-sm:row-start-1">{r.value}</span>
              {note && <span className="col-span-3 text-[13px] text-ink-2 max-sm:col-span-2">{note}</span>}
            </li>
          )
        })}
      </ul>
      <p className="flex flex-wrap items-baseline gap-x-2 border-t border-soft-line pt-2">
        <span className="big-num big-num--money num text-[2rem]" data-funnel-total={f.total}>
          {f.total}
        </span>
        <span className="font-semibold">{s.bridgeTotal}</span>
      </p>
      <p className="text-sm">{s.bridgeNext(Math.min(f.read, f.total))}</p>
    </div>
  )
}

function customNote(e: ReturnType<typeof evaluateBoolean>) {
  const n = tr().sourcing.customNote
  if (e.narrow) return n.narrow
  if (e.broad) return n.broad
  const tips = []
  if (!e.ands) tips.push(n.ands)
  if (!(e.ors && e.parens)) tips.push(n.orParens)
  if (!e.nots) tips.push(n.nots)
  if (!e.hasEnglish) tips.push(n.english)
  return tips.length ? n.tips(tips.join(", ")) : n.good
}
