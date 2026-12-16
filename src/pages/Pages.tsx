import { ArrowLeft, BookOpen, Calculator, Download, History, Info, Send, Trash2 } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import changelog from "../../CHANGELOG.md?raw"
import scoring from "../../docs/SCORING.md?raw"
import guideImg from "@/assets/illustrations/undraw_real-time-collaboration_bchs.svg"
import emptyImg from "@/assets/illustrations/undraw_empty-mailbox_ef0e.svg"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SOURCE_DETAILS } from "@/content/facts"
import { COURSE_LABELS } from "@/content/steps"
import { scoreTest } from "@/content/tests"
import { RESULTS_ENDPOINT } from "@/config.js"
import { flushResults, onResultsChange, queueMissing, resultsQueue, sendStatus } from "@/lib/results"
import { allSessions, deleteAllSessions, downloadCSV, toCSV } from "@/lib/storage"
import { cn } from "@/lib/utils"

export const LIVE_URL = "https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/"

function PageShell({ active, children }: { active: "guide" | "scoring" | "changelog" | "about"; children: ReactNode }) {
  const tabs = [
    { id: "guide", label: "Hướng dẫn", icon: <BookOpen className="size-4" aria-hidden /> },
    { id: "scoring", label: "Cách tính điểm", icon: <Calculator className="size-4" aria-hidden /> },
    { id: "changelog", label: "Change log", icon: <History className="size-4" aria-hidden /> },
    { id: "about", label: "Ghi công", icon: <Info className="size-4" aria-hidden /> },
  ] as const
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <a href="#" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline">
        <ArrowLeft className="size-4" /> Quay lại trò chơi
      </a>
      <nav className="mb-6 flex gap-4 overflow-x-auto border-b" aria-label="Trang thông tin">
        {tabs.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            aria-current={active === t.id ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-0.5 py-2.5 text-sm font-medium transition-colors hover:text-foreground",
              active === t.id && "border-primary text-foreground",
            )}
          >
            {t.icon}
            {t.label}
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
  return (
    <PageShell active="guide">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="text-2xl">Hướng dẫn sử dụng</h1>
          <p className="mt-1">Một ngày làm Talent Acquisition Executive, khoảng 15 đến 20 phút.</p>
        </div>
        <img src={guideImg} alt="" className="w-36 self-center" />
      </div>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <Item t="Dành cho ai">Sinh viên năm nhất khối kinh doanh/kinh tế chưa từng đi thực tập, muốn hiểu công việc Talent Acquisition (TA) Executive tại doanh nghiệp FDI.</Item>
        <Item t="Mất bao lâu">Khoảng 15 đến 20 phút (gồm 2 bài kiểm tra ngắn).</Item>
        <Item t="Cần chuẩn bị">Laptop hoặc điện thoại có trình duyệt, mã tester do nhóm cấp (T01, T02…). Không cần đăng nhập, không cần Internet sau khi mở trang.</Item>
        <Item t="Đường dẫn">
          <a href={LIVE_URL} className="break-all font-medium text-link underline">
            {LIVE_URL}
          </a>
        </Item>
      </dl>
      <H2>Các bước</H2>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Nhập mã tester, đồng ý tham gia, bấm “Chấp nhận nhiệm vụ” của Sếp Cặp, xem video mở đầu (14 giây, có tiếng, bỏ qua được sau 2 giây), làm 5 câu khởi động.</li>
        <li>09:00 Intake: chọn 3 trong 6 câu hỏi cho Hiring Manager.</li>
        <li>10:30 Sourcing: chia 10 điểm cho 5 kênh, viết chuỗi Boolean và xem số hồ sơ khớp.</li>
        <li>13:00 Lọc 6 CV trên bảng ATS: kéo thẻ hoặc dùng menu “Chuyển sang…”.</li>
        <li>14:00 Phone screen: hỏi 3 trong 6 câu, từng câu một, để kiểm chứng một dòng trên CV.</li>
        <li>15:45 Sự cố: ứng viên hủy lịch, Hiring Manager giục tuyển nhanh.</li>
        <li>17:00 Soạn offer trong band, gửi thư từ chối, xử lý dữ liệu.</li>
        <li>17:45 Báo cáo cuối ngày, suy ngẫm, video kết (10 giây), kiểm tra cuối (5 câu trên một trang) và góp ý, lời cảm ơn.</li>
      </ol>
      <H2>Thuật ngữ và xem lại</H2>
      <p>
        Thuật ngữ được tô vàng, gạch chân chấm và có dấu ⓘ. Lần đầu gặp, thẻ giải thích tự mở trong khung “LÀM TIẾP”; bấm “Đã hiểu ✓” để nhặt thẻ (tắt được trong phần cài đặt). Sau đó rê chuột, bấm Tab rồi Enter, hoặc chạm để xem lại; Esc để đóng. Nút “Thuật ngữ” trên thanh trên cùng mở danh sách đầy đủ. Bấm vào bước đã xong trên thanh bước
        hoặc nút “Quay lại” để xem lại (chỉ xem, không sửa). Tải lại trang không làm mất tiến độ.
      </p>
      <H2>6 thành phần của bài tập (cho giảng viên)</H2>
      <p>
        Nút “Xem thêm” cạnh hướng dẫn của mỗi bước mở <b>{COURSE_LABELS.context}</b>, <b>{COURSE_LABELS.task}</b>, <b>{COURSE_LABELS.input}</b> và <b>{COURSE_LABELS.output}</b>.
        Sau khi làm, khung phản hồi ghi <b>{COURSE_LABELS.feedback}</b>. Cuối ngày có <b>{COURSE_LABELS.reflection}</b>.
      </p>
      <H2>Lưu ý</H2>
      <p>
        Công ty, nhân vật, CV và mọi con số có nhãn “Dữ liệu giả định” đều là hư cấu cho mục đích học tập. Các thông tin có nhãn “Thực tế nghề” đến từ phỏng vấn và tài liệu nhóm
        thu thập. Trò chơi giúp khám phá nghề, không đảm bảo kết quả nghề nghiệp.
      </p>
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
      <Markdown src={scoring} />
    </PageShell>
  )
}

export function ChangelogPage() {
  return (
    <PageShell active="changelog">
      <Markdown src={changelog} />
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
  const href = /SCORING\.md$/.test(m[2]) ? "#scoring" : /^(https:\/\/|#)/.test(m[2]) ? m[2] : undefined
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

/** Audio files (same as public/SOURCES.md). */
const AUDIO_CREDITS: [string, string, string][] = [
  ["music/loop.ogg", "nhạc nền", "“Chill lofi inspired [loop edit]”, qubodup (bản gốc: omfgdude), OpenGameArt, CC0"],
  ["sfx/typing.wav", "đang nhập", "Keyboard Soundpack #1, Unicae Games, OpenGameArt, CC0"],
  ["sfx/received.wav", "nhận tin", "Interface Sounds, Kenney, CC0"],
  ["sfx/sent.wav", "gửi tin", "Interface Sounds, Kenney, CC0"],
  ["sfx/drop.wav", "thả thẻ CV", "Interface Sounds, Kenney, CC0"],
  ["sfx/notify.wav", "thông báo", "Interface Sounds, Kenney, CC0"],
  ["sfx/success.wav", "hoàn thành bước", "Interface Sounds, Kenney, CC0"],
  ["sfx/error.wav", "lỗi nhẹ", "Interface Sounds, Kenney, CC0"],
  ["sfx/connect.wav", "nối máy", "Interface Sounds, Kenney, CC0"],
  ["sfx/tick.wav", "phụ đề cuộc gọi", "Interface Sounds, Kenney, CC0"],
  ["sfx/ring.wav", "chuông điện thoại", "tạo bằng Web Audio API, Nhóm 10"],
  ["system-notify, system-confirm, system-alert, system-open, xp-tick", "âm báo nhiệm vụ (v1.8)", "tạo bằng Web Audio API ngay trong trình duyệt, Nhóm 10"],
]

export function AboutPage() {
  return (
    <PageShell active="about">
      <h1 className="text-2xl">Ghi công</h1>
      <p className="mt-2">Dự án học tập phi thương mại, môn KDOE441, Nhóm 10. Mọi người và công ty trong game đều là hư cấu.</p>
      <H2>Sử dụng AI</H2>
      <p>
        Prototype được xây dựng với sự hỗ trợ của Claude Code (Anthropic). Toàn bộ dữ liệu tin tuyển dụng, phỏng vấn và khảo sát dùng làm cơ sở cho kịch bản đều do nhóm tự thu
        thập. Mọi lời thoại trong trò chơi đều là kịch bản viết sẵn, trò chơi không gọi dịch vụ AI nào.
      </p>
      <H2>Nguồn dữ liệu thực tế</H2>
      <p>Chỉ những thông tin có nhãn “Thực tế nghề” là dữ liệu thật; mọi số liệu khác là giả định cho bài tập.</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        {SOURCE_DETAILS.map((s) => (
          <li key={s.label}>
            <strong className="font-medium">{s.label}</strong>: {s.detail}
          </li>
        ))}
      </ul>
      <H2>Phông chữ (đóng gói sẵn qua Fontsource)</H2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Baloo 2, Copyright 2019 The Baloo 2 Project Authors, SIL Open Font License 1.1</li>
        <li>Be Vietnam Pro, Copyright 2021 The Be Vietnam Pro Project Authors, SIL Open Font License 1.1</li>
        <li>JetBrains Mono, Copyright 2020 The JetBrains Mono Project Authors, SIL Open Font License 1.1</li>
      </ul>
      <H2>Giao diện, linh vật, hình ảnh và biểu tượng</H2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Giao diện “Startup Mission” và linh vật “Sếp Cặp”: thiết kế gốc của Nhóm 10, K65</li>
        <li>DiceBear Notionists (CC0), ảnh đại diện nhân vật</li>
        <li>unDraw, hình minh họa (unDraw License), đổi màu nhấn sang cam</li>
        <li>Lucide (ISC), biểu tượng</li>
        <li>Emoji: ký tự Unicode, hiển thị bằng phông emoji của hệ điều hành</li>
      </ul>
      <H2>Thư viện (MIT)</H2>
      <p>shadcn/ui, Radix, Recharts, Motion, dnd-kit, Sonner, NumberFlow, tw-animate-css</p>
      <H2>Âm thanh</H2>
      <p className="mb-2">Tất cả là CC0 (miền công cộng). Đã cắt, làm mờ đầu cuối và chuẩn hóa âm lượng. Danh sách đầy đủ ở file SOURCES.md.</p>
      <ul className="list-disc space-y-1 pl-5">
        {AUDIO_CREDITS.map(([file, use, author]) => (
          <li key={file}>
            <span className="font-mono text-sm">{file}</span>: {use}, {author}
          </li>
        ))}
      </ul>
      <p className="mt-2">Một số âm thanh được tạo bằng Web Audio API: tiếng chuông điện thoại, 5 âm báo nhiệm vụ của v1.8, và nhạc nền dự phòng khi trình duyệt không phát được file OGG.</p>
      <p className="mt-6 border-t pt-3 text-sm" lang="vi">
        Kiểm tra phông chữ: Trường, thương, tưởng tượng, Đặng, Nguyễn, ữ, ự, ặ, ỗ, <span className="num">0123456789</span>
      </p>
    </PageShell>
  )
}

export function AdminPage() {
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
        <ArrowLeft className="size-4" /> Quay lại trò chơi
      </a>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl">Quản trị: phiên chơi trên thiết bị này</h1>
          <p className="text-sm">
            <span className="num">{sessions.length}</span> phiên, <span className="num">{done}</span> hoàn thành, <span className="num">{sent}</span> đã gửi về Google Sheet
            {RESULTS_ENDPOINT ? "" : " (chưa cấu hình địa chỉ gửi)"}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!done || sending || !RESULTS_ENDPOINT} onClick={resendAll} className="gap-2" data-resend>
            <Send className="size-4" /> {sending ? "Đang gửi…" : "Gửi lại tất cả"}
          </Button>
          <Button disabled={!sessions.length} onClick={() => downloadCSV(`ta-day-all-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(sessions))} className="gap-2">
            <Download className="size-4" /> Xuất tất cả (CSV)
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={!sessions.length} className="gap-2">
                <Trash2 className="size-4" /> Xóa tất cả
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Xóa toàn bộ phiên chơi?</DialogTitle>
                <DialogDescription>{sessions.length} phiên trên thiết bị này sẽ bị xóa vĩnh viễn. Hãy xuất CSV trước. Không thể hoàn tác.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Hủy</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      deleteAllSessions()
                      setSessions([])
                    }}
                  >
                    Xóa vĩnh viễn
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
          <p>Chưa có phiên chơi nào trên thiết bị này.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table className="num">
            <TableHeader>
              <TableRow>
                <TableHead>Tester</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead>Bước hiện tại</TableHead>
                <TableHead className="text-right">Pre</TableHead>
                <TableHead className="text-right">Post</TableHead>
                <TableHead className="text-right">Hữu ích</TableHead>
                <TableHead className="text-right">Ý định</TableHead>
                <TableHead className="text-right">Phút</TableHead>
                <TableHead>Google Sheet</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-semibold">{s.testerCode}</TableCell>
                  <TableCell>{new Date(s.startedAt).toLocaleString("vi-VN")}</TableCell>
                  <TableCell className="font-sans">{s.stage}</TableCell>
                  <TableCell className="text-right">{s.pre ? scoreTest(s.pre) : "chưa có"}</TableCell>
                  <TableCell className="text-right">{s.post ? scoreTest(s.post) : "chưa có"}</TableCell>
                  <TableCell className="text-right">{s.feedback?.usefulness ?? "chưa có"}</TableCell>
                  <TableCell className="text-right">{s.feedback?.intention ?? "chưa có"}</TableCell>
                  <TableCell className="text-right">{(((s.finishedAt ?? new Date(s.updatedAt).getTime()) - s.startedAt) / 60000).toFixed(1)}</TableCell>
                  <TableCell className="font-sans" data-status={sendStatus(s, queue)}>
                    {{ sent: "Đã gửi", queued: "Chưa gửi", unfinished: "Chưa xong" }[sendStatus(s, queue)]}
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
