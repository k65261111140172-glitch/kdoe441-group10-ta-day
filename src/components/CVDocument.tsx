import { CalendarCheck2, GraduationCap, Languages, Sparkles, Wrench } from "lucide-react"
import type { CV } from "@/game/cvgen"
import { cn } from "@/lib/utils"

/** A fake CV rendered in code: white A4-ratio sheet, teal header rule, amber ATS badge. */
export function CVDocument({ cv, className }: { cv: CV; className?: string }) {
  const polished = cv.layout === "polished"
  const plain = cv.layout === "plain"
  return (
    <article
      aria-label={`CV của ${cv.name}`}
      data-archetype={cv.archetype}
      className={cn(
        "relative mx-auto w-full max-w-[560px] rounded-md bg-white p-6 text-[14px] leading-relaxed text-stone-800 shadow-lifted ring-1 ring-stone-200 sm:p-8",
        "sm:aspect-[1/1.414]",
        className,
      )}
    >
      <div className="absolute right-4 top-4 flex flex-col items-end gap-0.5 sm:right-6 sm:top-6">
        <span className="num rounded-full bg-highlight px-2.5 py-1 text-sm font-bold text-stone-900 shadow-soft">
          ATS match {cv.ats}%
        </span>
        <span className="text-[10px] text-stone-500">chỉ để tham khảo</span>
      </div>

      <header className={cn("pr-28", polished && "pb-1")}>
        <h3 className={cn("font-semibold tracking-tight text-stone-900", polished ? "text-2xl" : "text-xl")}>{cv.name}</h3>
        <p className={cn("mt-0.5 text-[13px]", polished ? "font-medium text-primary" : "text-stone-600")}>{cv.headline}</p>
      </header>
      <div className={cn("my-3 h-[3px] rounded-full", plain ? "bg-stone-300" : "bg-primary")} />

      {!plain && <p className="mb-3 text-[13px] italic text-stone-600">{cv.summary}</p>}
      {plain && <p className="mb-3 text-[13px] text-stone-600">{cv.summary}</p>}

      <dl className="mb-4 grid gap-1.5 text-[13px]">
        <Row icon={<GraduationCap className="size-3.5" />} label="Học vấn">
          {cv.major} · {cv.school} · tốt nghiệp {cv.grad} · GPA {cv.gpa}
        </Row>
        <Row icon={<Languages className="size-3.5" />} label="Tiếng Anh">
          {cv.english}
        </Row>
        <Row icon={<CalendarCheck2 className="size-3.5" />} label="Nhận việc">
          {cv.availability}
        </Row>
        {cv.expectedSalary && (
          <Row icon={<Sparkles className="size-3.5" />} label="Lương">
            {cv.expectedSalary}
          </Row>
        )}
      </dl>

      <Section title="Kinh nghiệm" polished={polished}>
        <div className="space-y-2.5">
          {cv.experience.map((e) => (
            <div key={e.role + e.period}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-semibold text-stone-900">{e.role}</span>
                <span className="num text-[12px] text-stone-500">{e.period}</span>
              </div>
              <div className="text-[13px] text-stone-600">{e.org}</div>
              <ul className="mt-0.5 list-disc pl-4 text-[13px]">
                {e.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
          {cv.gap && <div className="rounded bg-stone-50 px-2 py-1 text-[13px] text-stone-600">{cv.gap}</div>}
        </div>
      </Section>

      <Section title="Kỹ năng" polished={polished} icon={<Wrench className="size-3.5" />}>
        <div className="flex flex-wrap gap-1.5">
          {cv.skills.map((s) => (
            <span
              key={s}
              className={cn(
                "rounded px-2 py-0.5 text-[12px]",
                polished ? "bg-teal-50 text-teal-900" : "bg-stone-100 text-stone-700",
              )}
            >
              {s}
            </span>
          ))}
        </div>
      </Section>
      <p className="mt-4 text-[10px] text-stone-400">CV hư cấu, tạo tự động cho bài tập — mọi tên người, trường, công ty đều là giả định.</p>
    </article>
  )
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="flex w-24 shrink-0 items-center gap-1 font-medium text-stone-500">
        <span aria-hidden className="text-primary">{icon}</span>
        {label}
      </dt>
      <dd className="min-w-0 text-stone-800">{children}</dd>
    </div>
  )
}

function Section({
  title,
  children,
  polished,
  icon,
}: {
  title: string
  children: React.ReactNode
  polished?: boolean
  icon?: React.ReactNode
}) {
  return (
    <section className="mb-3">
      <h4
        className={cn(
          "mb-1.5 flex items-center gap-1 text-[12px] font-semibold uppercase tracking-[0.1em]",
          polished ? "text-primary" : "text-stone-500",
        )}
      >
        {icon}
        {title}
      </h4>
      {children}
    </section>
  )
}
