import { ArrowLeft, BookOpen, Download, History, Info, Trash2 } from "lucide-react"
import { useState, type ReactNode } from "react"
import changelog from "../../CHANGELOG.md?raw"
import guideImg from "@/assets/illustrations/undraw_real-time-collaboration_bchs.svg"
import emptyImg from "@/assets/illustrations/undraw_empty-mailbox_ef0e.svg"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { SOURCE_DETAILS } from "@/content/facts"
import { COURSE_LABELS } from "@/content/steps"
import { scoreTest } from "@/content/tests"
import { allSessions, deleteAllSessions, downloadCSV, formConfig, toCSV } from "@/lib/storage"
import { cn } from "@/lib/utils"

export const LIVE_URL = "https://k65261111140172-glitch.github.io/kdoe441-group10-ta-day/"

function PageShell({ active, children }: { active: "guide" | "changelog" | "about"; children: ReactNode }) {
  const tabs = [
    { id: "guide", label: "Hướng dẫn", icon: <BookOpen className="size-4" aria-hidden /> },
    { id: "changelog", label: "Change log", icon: <History className="size-4" aria-hidden /> },
    { id: "about", label: "Giới thiệu và ghi công", icon: <Info className="size-4" aria-hidden /> },
  ] as const
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <a href="#" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" /> Quay lại trò chơi
      </a>
      <nav className="mb-6 flex gap-4 overflow-x-auto border-b" aria-label="Trang thông tin">
        {tabs.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            aria-current={active === t.id ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-0.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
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
          <p className="mt-1 text-muted-foreground">TA Day-in-Life · KDOE441 Career Decoder · Nhóm 10</p>
        </div>
        <img src={guideImg} alt="" className="w-36 self-center" />
      </div>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        <Item t="Dành cho ai">Sinh viên năm nhất khối kinh doanh/kinh tế chưa từng đi thực tập, muốn hiểu công việc Talent Acquisition (TA) Executive tại doanh nghiệp FDI.</Item>
        <Item t="Mất bao lâu">Khoảng 15–20 phút (gồm 2 bài kiểm tra ngắn).</Item>
        <Item t="Cần chuẩn bị">Laptop hoặc điện thoại có trình duyệt, mã tester do nhóm cấp (T01, T02…). Không cần đăng nhập, không cần Internet sau khi mở trang.</Item>
        <Item t="Đường dẫn">
          <a href={LIVE_URL} className="break-all font-medium text-primary underline">{LIVE_URL}</a>
        </Item>
      </dl>
      <H2>Các bước</H2>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Đồng ý tham gia, nhập mã tester, làm 5 câu khởi động.</li>
        <li>09:00 Intake: chọn 3/6 câu hỏi cho Hiring Manager.</li>
        <li>10:00 Sourcing: chia 10 điểm cho 5 kênh, chọn chuỗi Boolean.</li>
        <li>11:00 Sàng lọc 6 CV: Shortlist hoặc Loại (kèm lý do).</li>
        <li>14:00 Phone screen: hỏi 3 trong 6 câu, từng câu một, để kiểm chứng một dòng trên CV.</li>
        <li>15:45 Sự cố: ứng viên hủy lịch, Hiring Manager giục tuyển nhanh.</li>
        <li>17:00 Offer trong band lương + thư từ chối + xử lý dữ liệu.</li>
        <li>17:45 Dashboard, suy ngẫm, kế hoạch 30 ngày, kiểm tra sau và góp ý.</li>
      </ol>
      <H2>Thuật ngữ và xem lại</H2>
      <p className="text-muted-foreground">
        Mỗi thuật ngữ HR được giải thích ngay lần đầu xuất hiện. Nút “Thuật ngữ” trên thanh trên cùng mở danh sách đầy đủ. Thanh bước cho phép bấm vào
        bước đã xong để xem lại (chỉ xem, không sửa); nút Back của trình duyệt cũng dùng được và không làm mất tiến độ.
      </p>
      <H2>6 thành phần của bài tập (cho giảng viên)</H2>
      <p className="text-muted-foreground">
        Mỗi bước có khung “Brief” ghi rõ <b>{COURSE_LABELS.context}</b>, <b>{COURSE_LABELS.task}</b>, <b>{COURSE_LABELS.input}</b> và{" "}
        <b>{COURSE_LABELS.output}</b>. Sau khi làm, khung phản hồi ghi <b>{COURSE_LABELS.feedback}</b>. Cuối ngày có <b>{COURSE_LABELS.reflection}</b>.
      </p>
      <H2>Lưu ý</H2>
      <p className="text-muted-foreground">
        Công ty, nhân vật, CV và mọi con số có nhãn “Dữ liệu giả định” đều là hư cấu cho mục đích học tập. Các thông tin có nhãn “Thực tế nghề”
        đến từ phỏng vấn và tài liệu nhóm thu thập. Trò chơi giúp khám phá nghề, không đảm bảo kết quả nghề nghiệp.
      </p>
    </PageShell>
  )
}

function Item({ t, children }: { t: string; children: ReactNode }) {
  return (
    <div className="rounded-md border p-3">
      <dt className="text-sm font-medium text-muted-foreground">{t}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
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
  const flush = () => {
    if (list.length) out.push(<ul key={out.length} className="mb-4 list-disc space-y-1.5 pl-5">{list.map((l) => <li key={l}>{inline(l)}</li>)}</ul>)
    list = []
  }
  for (const l of lines) {
    if (l.startsWith("- ")) list.push(l.slice(2))
    else {
      flush()
      if (l.startsWith("# ")) out.push(<h1 key={out.length} className="mb-4 text-2xl">{l.slice(2)}</h1>)
      else if (l.startsWith("### ")) out.push(<h3 key={out.length} className="mb-1.5 mt-4 text-base font-semibold">{l.slice(4)}</h3>)
      else if (l.startsWith("## ")) out.push(<h2 key={out.length} className="mb-2 mt-6 border-t pt-4 text-lg first:mt-0 first:border-t-0 first:pt-0">{l.slice(3)}</h2>)
      else if (l.trim()) out.push(<p key={out.length} className="mb-3">{inline(l)}</p>)
    }
  }
  flush()
  return <>{out}</>
}

function inline(s: string) {
  return s.split(/(`[^`]+`)/).map((p, i) => (p.startsWith("`") ? <code key={i} className="rounded bg-muted px-1 text-sm">{p.slice(1, -1)}</code> : p))
}

export function AboutPage() {
  return (
    <PageShell active="about">
      <h1 className="text-2xl">Giới thiệu và ghi công (About/Credits)</h1>
      <H2>Về dự án</H2>
      <p>
        Dự án sinh viên phi thương mại cho học phần KDOE441 Career Decoder (FTU), Nhóm 10. Vị trí nghiên cứu: HR-1 Talent Acquisition Executive tại một
        doanh nghiệp FDI ở Hà Nội. Mọi người và công ty trong trò chơi đều là hư cấu.
      </p>
      <H2>Sử dụng AI</H2>
      <p>
        Prototype được xây dựng với sự hỗ trợ của Claude Code (Anthropic). Toàn bộ dữ liệu tin tuyển dụng, phỏng vấn và khảo sát dùng làm cơ sở cho
        kịch bản đều do nhóm tự thu thập. Các nhân vật “AI” trong trò chơi đều là kịch bản viết sẵn — trò chơi không gọi bất kỳ dịch vụ AI nào.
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
      <H2>Ghi công</H2>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Illustrations: unDraw by Katerina Limpitsouni (undraw.co), unDraw License</li>
        <li>Avatars: “Notionists” by Zoish, CC0 1.0, generated with DiceBear (MIT); ATS list uses DiceBear “Initials” (CC0 1.0)</li>
        <li>Icons: Lucide (ISC)</li>
        <li>UI: shadcn/ui, Radix UI, Recharts, Motion, tw-animate-css (MIT)</li>
        <li>Fonts: Be Vietnam Pro and Inter, SIL Open Font License 1.1</li>
        <li>Sound effects: Mixkit, Mixkit Sound Effects Free License</li>
      </ul>
      <p className="mt-5 rounded-md border bg-subtle p-3 text-sm">
        Non-commercial student project for FTU course KDOE441, Group 10. All people and companies in this game are fictional. Built with the help of Claude
        Code.
      </p>
      <p className="mt-4 text-sm text-muted-foreground">Kiểm tra phông chữ: Đăng nhập ữ ặ ỗ · <span className="num">0123456789</span></p>
    </PageShell>
  )
}

export function AdminPage() {
  const [sessions, setSessions] = useState(() => allSessions())
  const cfg = formConfig()
  const done = sessions.filter((s) => s.finishedAt).length
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6">
      <a href="#" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="size-4" /> Quay lại trò chơi
      </a>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl">Quản trị · phiên chơi trên thiết bị này</h1>
          <p className="text-sm text-muted-foreground">
            <span className="num">{sessions.length}</span> phiên · <span className="num">{done}</span> hoàn thành · Google Form:{" "}
            {cfg.FORM_URL ? "đã cấu hình" : "chưa cấu hình (bỏ qua)"}
          </p>
        </div>
        <div className="flex gap-2">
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
                <DialogDescription>
                  {sessions.length} phiên trên thiết bị này sẽ bị xóa vĩnh viễn. Hãy xuất CSV trước. Không thể hoàn tác.
                </DialogDescription>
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
          <p className="text-muted-foreground">Chưa có phiên chơi nào trên thiết bị này.</p>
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
                <TableHead>Form</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-semibold">{s.testerCode}</TableCell>
                  <TableCell>{new Date(s.startedAt).toLocaleString("vi-VN")}</TableCell>
                  <TableCell className="font-sans">{s.stage}</TableCell>
                  <TableCell className="text-right">{s.pre ? scoreTest(s.pre) : "–"}</TableCell>
                  <TableCell className="text-right">{s.post ? scoreTest(s.post) : "–"}</TableCell>
                  <TableCell className="text-right">{s.feedback?.usefulness ?? "–"}</TableCell>
                  <TableCell className="text-right">{s.feedback?.intention ?? "–"}</TableCell>
                  <TableCell className="text-right">{(((s.finishedAt ?? new Date(s.updatedAt).getTime()) - s.startedAt) / 60000).toFixed(1)}</TableCell>
                  <TableCell className="font-sans">{s.formSent ? "đã gửi" : "–"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
