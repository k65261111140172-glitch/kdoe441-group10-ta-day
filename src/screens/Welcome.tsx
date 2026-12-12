import { ArrowRight } from "lucide-react"
import { useMemo, useState } from "react"
import hero from "@/assets/illustrations/undraw_hr-presentation_uunk.svg"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { COMPANY, ROLE } from "@/content/company"
import { HypoBadge } from "@/components/bits"
import { useGame } from "@/game/store"
import { nextTesterCode } from "@/lib/storage"
import { cn } from "@/lib/utils"

const TIMELINE = [
  ["09:00", "Intake với Hiring Manager"],
  ["10:00", "Sourcing đa kênh"],
  ["11:00", "Sàng lọc 6 CV trên ATS"],
  ["14:00", "Phone screen"],
  ["15:45", "Xử lý sự cố"],
  ["17:00", "Offer và thư từ chối"],
  ["17:45", "Dashboard cuối ngày"],
]

const CONSENTS = [
  "Tôi tự nguyện tham gia thử nghiệm và có thể dừng bất cứ lúc nào.",
  "Tôi hiểu trò chơi không thu thập họ tên, email hay số điện thoại — chỉ dùng mã tester.",
  "Tôi đồng ý để Nhóm 10 dùng câu trả lời ẩn danh cho báo cáo môn KDOE441.",
]

export function Welcome() {
  const { start } = useGame()
  const suggested = useMemo(() => nextTesterCode(), [])
  const [code, setCode] = useState(suggested)
  const [checks, setChecks] = useState([false, false, false])
  const valid = /^T\d{2,3}$/.test(code.trim().toUpperCase())
  const ready = valid && checks.every(Boolean)

  return (
    <div>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-8 sm:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <p className="mb-3 text-sm text-muted-foreground">
            KDOE441 Career Decoder · Nhóm 10 · <HypoBadge>Công ty và nhân vật đều hư cấu</HypoBadge>
          </p>
          <h1 className="text-balance text-[2rem] leading-tight">Một ngày làm Talent Acquisition Executive</h1>
          <p className="mt-3 max-w-xl text-base text-muted-foreground">
            Bạn là TA Executive mới của <strong className="text-foreground">{COMPANY.name}</strong>, một doanh nghiệp FDI
            (hư cấu) ở Hà Nội. Hôm nay bạn tuyển một <strong className="text-foreground">{ROLE.title}</strong>. Tự ra
            quyết định ở từng bước để thấy công việc TA thật sự gồm những gì.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">15–20 phút · laptop hoặc điện thoại · không cần đăng nhập</p>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            <span className="font-medium text-foreground">TA (Talent Acquisition):</span> người hoặc bộ phận tìm, sàng lọc và tuyển nhân sự cho công ty. Từ chuyên môn nào xuất hiện lần đầu sẽ được giải thích ngay bên cạnh; nút “Thuật ngữ” ở thanh trên cùng có đủ danh sách.
          </p>

          <h2 className="mt-8 text-base font-semibold">Lịch trong ngày</h2>
          <ol className="mt-2 max-w-md divide-y border-y" aria-label="Lịch trình trong ngày">
            {TIMELINE.map(([t, label], i) => (
              <li key={t} className="flex items-center gap-3 py-2">
                <span className="num w-12 text-sm font-medium text-accent-600">{t}</span>
                <span>
                  <span className="num text-muted-foreground">{i + 1}.</span> {label}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-6">
          <img src={hero} alt="" className="mx-auto hidden w-full max-w-sm lg:block" />
          <form
            className="rounded-lg border bg-card p-5 sm:p-6"
            onSubmit={(e) => {
              e.preventDefault()
              if (ready) start(code.trim().toUpperCase())
            }}
          >
            <h2 className="text-lg">Trước khi bắt đầu</h2>
            <fieldset className="mt-3 space-y-2.5">
              <legend className="sr-only">Đồng ý tham gia</legend>
              {CONSENTS.map((c, i) => (
                <label key={c} className="flex cursor-pointer items-start gap-3 rounded-md p-1.5 hover:bg-hover">
                  <input
                    type="checkbox"
                    checked={checks[i]}
                    onChange={() => setChecks(checks.map((v, j) => (j === i ? !v : v)))}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                  <span>{c}</span>
                </label>
              ))}
            </fieldset>
            <div className="mt-4">
              <Label htmlFor="tester" className="text-sm">
                Mã tester (do nhóm cung cấp, ví dụ T01)
              </Label>
              <Input
                id="tester"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={4}
                autoComplete="off"
                className={cn("num mt-1.5 h-10 text-base uppercase", !valid && code && "border-destructive")}
                aria-invalid={!valid}
                aria-describedby="tester-help"
              />
              <p id="tester-help" className="mt-1 text-xs text-muted-foreground">
                Chữ T + 2–3 chữ số. Không nhập tên thật.
              </p>
            </div>
            <Button type="submit" size="lg" disabled={!ready} className="mt-5 w-full gap-2">
              Bắt đầu chơi <ArrowRight className="size-4" />
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">
              Đầu tiên là 5 câu hỏi khởi động, khoảng 2 phút. Không có câu trả lời nào bị chấm “trượt”.
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
