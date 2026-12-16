import { ArrowLeft, BookOpen, Calculator, Download, History, Info, Send, Trash2 } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import changelogVi from "../../CHANGELOG.md?raw"
import changelogEn from "../../CHANGELOG.en.md?raw"
import scoringVi from "../../docs/SCORING.md?raw"
import scoringEn from "../../docs/SCORING.en.md?raw"
import guideImg from "@/assets/illustrations/undraw_real-time-collaboration_bchs.svg"
import emptyImg from "@/assets/illustrations/undraw_empty-mailbox_ef0e.svg"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SOURCE_DETAILS } from "@/content/facts"
import { COURSE_LABELS } from "@/content/steps"
import { scoreTest } from "@/content/tests"
import { RESULTS_ENDPOINT } from "@/config.js"
import { useLang, useT } from "@/i18n"
import { locale } from "@/i18n/format"
import { FONT_SAMPLE } from "@/i18n/ui/pages"
import { flushResults, onResultsChange, queueMissing, resultsQueue, sendStatus } from "@/lib/results"
import { allSessions, deleteAllSessions, downloadCSV, toCSV } from "@/lib/storage"
import { cn } from "@/lib/utils"

export const LIVE_URL = "https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/"

function PageShell({ active, children }: { active: "guide" | "scoring" | "changelog" | "about"; children: ReactNode }) {
  const t = useT().pages
  const tabs = [
    { id: "guide", label: t.tabs.guide, icon: <BookOpen className="size-4" aria-hidden /> },
    { id: "scoring", label: t.tabs.scoring, icon: <Calculator className="size-4" aria-hidden /> },
    { id: "changelog", label: t.tabs.changelog, icon: <History className="size-4" aria-hidden /> },
    { id: "about", label: t.tabs.about, icon: <Info className="size-4" aria-hidden /> },
  ] as const
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <a href="#" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline">
        <ArrowLeft className="size-4" /> {t.back}
      </a>
      <nav className="mb-6 flex gap-4 overflow-x-auto border-b" aria-label={t.tabs.nav}>
        {tabs.map((tab) => (
          <a
            key={tab.id}
            href={`#${tab.id}`}
            aria-current={active === tab.id ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-0.5 py-2.5 text-sm font-medium transition-colors hover:text-foreground",
              active === tab.id && "border-primary text-foreground",
            )}
          >
            {tab.icon}
            {tab.label}
          </a>
        ))}
      </nav>
      <article className="rounded-lg border bg-card p-5 sm:p-7">{children}</article>
    </div>
  )
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-6 text-lg first:mt-0">{children}</h2>
}

export function GuidePage() {
  const g = useT().pages.guide
  return (
    <PageShell active="guide">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="text-2xl">{g.title}</h1>
          <p className="mt-1">{g.lead}</p>
        </div>
        <img src={guideImg} alt="" className="w-36 self-center" />
      </div>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <Item t={g.whoT}>{g.who}</Item>
        <Item t={g.howLongT}>{g.howLong}</Item>
        <Item t={g.needT}>{g.need}</Item>
        <Item t={g.linkT}>
          <a href={LIVE_URL} className="break-all font-medium text-link underline">
            {LIVE_URL}
          </a>
        </Item>
      </dl>
      <H2>{g.stepsT}</H2>
      <ol className="list-decimal space-y-1 pl-5">
        {g.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <H2>{g.glossaryT}</H2>
      <p>{g.glossary}</p>
      <H2>{g.courseT}</H2>
      <p>
        {g.course.opens}
        <b>{COURSE_LABELS.context}</b>, <b>{COURSE_LABELS.task}</b>, <b>{COURSE_LABELS.input}</b>
        {g.course.and}
        <b>{COURSE_LABELS.output}</b>
        {g.course.afterTask}
        <b>{COURSE_LABELS.feedback}</b>
        {g.course.dayEnd}
        <b>{COURSE_LABELS.reflection}</b>
        {g.course.end}
      </p>
      <H2>{g.noteT}</H2>
      <p>{g.note}</p>
    </PageShell>
  )
}

function Item({ t, children }: { t: string; children: ReactNode }) {
  return (
    <div className="rounded-md border p-3">
      <dt className="text-sm font-medium">{t}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  )
}

export function ScoringPage() {
  return (
    <PageShell active="scoring">
      <Markdown src={useLang() === "en" ? scoringEn : scoringVi} />
    </PageShell>
  )
}

export function ChangelogPage() {
  return (
    <PageShell active="changelog">
      <Markdown src={useLang() === "en" ? changelogEn : changelogVi} />
    </PageShell>
  )
}

/** Tiny renderer for the headings / bullets / paragraphs used in CHANGELOG.md. */
function Markdown({ src }: { src: string }) {
  const lines = src.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/)
  const out: ReactNode[] = []
  let list: string[] = []
  let rows: string[][] = []
  const flushTable = () => {
    if (rows.length) {
      const [head, ...body] = rows.filter((r) => !r.every((c) => /^:?-+:?$/.test(c)))
      out.push(
        <div key={out.length} className="mb-4 overflow-x-auto rounded-md border border-soft-line">
          <table className="num w-full text-sm">
            <thead className="bg-peach">
              <tr>
                {head.map((c, i) => (
                  <th key={i} className="px-2 py-1.5 text-left font-semibold">
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, i) => (
                <tr key={i} className="border-t border-soft-line">
                  {r.map((c, j) => (
                    <td key={j} className="px-2 py-1">
                      {inline(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
    }
    rows = []
  }
  const flush = () => {
    if (list.length)
      out.push(
        <ul key={out.length} className="mb-4 list-disc space-y-1.5 pl-5">
          {list.map((l) => (
            <li key={l}>{inline(l)}</li>
          ))}
        </ul>,
      )
    list = []
  }
  for (const l of lines) {
    if (l.startsWith("|")) {
      flush()
      rows.push(l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
      continue
    }
    flushTable()
    if (l.startsWith("- ")) list.push(l.slice(2))
    else {
      flush()
      if (l.startsWith("# "))
        out.push(
          <h1 key={out.length} className="mb-4 text-2xl">
            {l.slice(2)}
          </h1>,
        )
      else if (l.startsWith("### "))
        out.push(
          <h3 key={out.length} className="mb-1.5 mt-4 text-base font-semibold">
            {l.slice(4)}
          </h3>,
        )
      else if (l.startsWith("## "))
        out.push(
          <h2 key={out.length} className="mb-2 mt-6 border-t pt-4 text-lg first:mt-0 first:border-t-0 first:pt-0">
            {l.slice(3)}
          </h2>,
        )
      else if (l.trim())
        out.push(
          <p key={out.length} className="mb-3">
            {inline(l)}
          </p>,
        )
    }
  }
  flush()
  flushTable()
  return <>{out}</>
}

/** Links: docs/SCORING.md opens the in-game "Cách tính điểm" page; other links must be https or #page. */
function linkOf(md: string) {
  const m = md.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if (!m) return undefined
  const href = /SCORING(\.en)?\.md$/.test(m[2]) ? "#scoring" : /^(https:\/\/|#)/.test(m[2]) ? m[2] : undefined
  return href ? { text: m[1], href } : undefined
}

function inline(s: string) {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((p, i) =>
    linkOf(p) ? (
      <a key={i} href={linkOf(p)!.href} className="font-medium text-link hover:underline">
        {linkOf(p)!.text}
      </a>
    ) : p.startsWith("`") ? (
      <code key={i} className="rounded bg-muted px-1 text-sm">
        {p.slice(1, -1)}
      </code>
    ) : p.startsWith("**") && p.endsWith("**") && p.length > 4 ? (
      <strong key={i}>{p.slice(2, -2)}</strong>
    ) : (
      p
    ),
  )
}

export function AboutPage() {
  const a = useT().pages.about
  return (
    <PageShell active="about">
      <h1 className="text-2xl">{a.title}</h1>
      <p className="mt-2">{a.lead}</p>
      <H2>{a.aiT}</H2>
      <p>{a.ai}</p>
      <H2>{a.sourcesT}</H2>
      <p>{a.sources}</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        {SOURCE_DETAILS.map((s) => (
          <li key={s.label}>
            <strong className="font-medium">{s.label}</strong>: {s.detail}
          </li>
        ))}
      </ul>
      <H2>{a.fontsT}</H2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Baloo 2, Copyright 2019 The Baloo 2 Project Authors, SIL Open Font License 1.1</li>
        <li>Be Vietnam Pro, Copyright 2021 The Be Vietnam Pro Project Authors, SIL Open Font License 1.1</li>
        <li>JetBrains Mono, Copyright 2020 The JetBrains Mono Project Authors, SIL Open Font License 1.1</li>
      </ul>
      <H2>{a.imagesT}</H2>
      <ul className="list-disc space-y-1 pl-5">
        {a.images.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <H2>{a.libsT}</H2>
      <p>shadcn/ui, Radix, Recharts, Motion, dnd-kit, Sonner, NumberFlow, tw-animate-css</p>
      <H2>{a.audioT}</H2>
      <p className="mb-2">{a.audioLead}</p>
      <ul className="list-disc space-y-1 pl-5">
        {a.audio.map(([file, use, author]) => (
          <li key={file}>
            <span className="font-mono text-sm">{file}</span>: {use}, {author}
          </li>
        ))}
      </ul>
      <p className="mt-2">{a.webAudio}</p>
      <p className="mt-6 border-t pt-3 text-sm" lang="vi">
        {a.fontCheck}
        {FONT_SAMPLE}
        <span className="num">0123456789</span>
      </p>
    </PageShell>
  )
}

export function AdminPage() {
  const { admin: t, back } = useT().pages
  const [sessions, setSessions] = useState(() => allSessions())
  const [queue, setQueue] = useState(() => resultsQueue())
  const [sending, setSending] = useState(false)
  const done = sessions.filter((s) => s.finishedAt).length
  const sent = sessions.filter((s) => sendStatus(s, queue) === "sent").length
  useEffect(() => {
    // finished games from before v1.6d join the queue so "Gửi lại tất cả" covers them too
    queueMissing(allSessions())
    setQueue(resultsQueue())
    return onResultsChange(() => setQueue(resultsQueue()))
  }, [])
  const resendAll = async () => {
    setSending(true)
    queueMissing(allSessions())
    await flushResults({ all: true })
    setQueue(resultsQueue())
    setSending(false)
  }
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6">
      <a href="#" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline">
        <ArrowLeft className="size-4" /> {back}
      </a>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl">{t.title}</h1>
          <p className="text-sm">
            <span className="num">{sessions.length}</span>
            {t.sessions(sessions.length)}
            <span className="num">{done}</span>
            {t.done}
            <span className="num">{sent}</span>
            {t.sent}
            {RESULTS_ENDPOINT ? "" : t.noEndpoint}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!done || sending || !RESULTS_ENDPOINT} onClick={resendAll} className="gap-2" data-resend>
            <Send className="size-4" /> {sending ? t.sending : t.resendAll}
          </Button>
          <Button disabled={!sessions.length} onClick={() => downloadCSV(`ta-day-all-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(sessions))} className="gap-2">
            <Download className="size-4" /> {t.exportAll}
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={!sessions.length} className="gap-2">
                <Trash2 className="size-4" /> {t.deleteAll}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t.deleteTitle}</DialogTitle>
                <DialogDescription>{t.deleteDesc(sessions.length)}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">{t.cancel}</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      deleteAllSessions()
                      setSessions([])
                    }}
                  >
                    {t.deleteForGood}
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      {sessions.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border bg-card p-10 text-center">
          <img src={emptyImg} alt="" className="w-40" />
          <p>{t.empty}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table className="num">
            <TableHeader>
              <TableRow>
                <TableHead>Tester</TableHead>
                <TableHead>{t.col.started}</TableHead>
                <TableHead>{t.col.stage}</TableHead>
                <TableHead className="text-right">Pre</TableHead>
                <TableHead className="text-right">Post</TableHead>
                <TableHead className="text-right">{t.col.useful}</TableHead>
                <TableHead className="text-right">{t.col.intention}</TableHead>
                <TableHead className="text-right">{t.col.minutes}</TableHead>
                <TableHead>Google Sheet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-semibold">{s.testerCode}</TableCell>
                  <TableCell>{new Date(s.startedAt).toLocaleString(locale())}</TableCell>
                  <TableCell className="font-sans">{s.stage}</TableCell>
                  <TableCell className="text-right">{s.pre ? scoreTest(s.pre) : t.none}</TableCell>
                  <TableCell className="text-right">{s.post ? scoreTest(s.post) : t.none}</TableCell>
                  <TableCell className="text-right">{s.feedback?.usefulness ?? t.none}</TableCell>
                  <TableCell className="text-right">{s.feedback?.intention ?? t.none}</TableCell>
                  <TableCell className="text-right">{(((s.finishedAt ?? new Date(s.updatedAt).getTime()) - s.startedAt) / 60000).toFixed(1)}</TableCell>
                  <TableCell className="font-sans" data-status={sendStatus(s, queue)}>
                    {t.status[sendStatus(s, queue)]}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
