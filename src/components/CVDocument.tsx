import type { ReactNode } from "react"
import type { CV, CVEntry } from "@/game/cvgen"
import { cn } from "@/lib/utils"

/** Words compared with the JD must-haves when "Đối chiếu JD" is on. */
const JD_TERMS =
  /(IELTS \d\.\d|Fluent English \(no certificate\)|Pivot Table|VLOOKUP|Excel|45 days' notice required|Available (?:immediately|in \d (?:week|weeks))|International Economics|Logistics and Supply Chain Management|International Business|Business Administration)/g

function mark(text: string, on: boolean): ReactNode {
  if (!on) return text
  const parts = text.split(JD_TERMS)
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-[2px] bg-brand-100 px-0.5 text-inherit" data-jd>
        {p}
      </mark>
    ) : (
      p
    ),
  )
}

/**
 * A fictional CV in Harvard style: name centred, one contact line, then
 * Education, Experience, Leadership & Activities, Skills & Interests.
 * Serif type on a white A4-ratio sheet with a 1px border. Text is in English.
 */
export function CVDocument({ cv, jd = false, className }: { cv: CV; jd?: boolean; className?: string }) {
  const m = (t: string) => mark(t, jd)
  return (
    <article
      aria-label={`CV của ${cv.name}`}
      data-archetype={cv.archetype}
      lang="en"
      className={cn("mx-auto w-full max-w-[600px] border border-gray-300 bg-white px-6 py-7 font-cv text-[13.5px] leading-[1.45] text-gray-900 sm:aspect-[1/1.414] sm:px-10 sm:py-9", className)}
    >
      <header className="text-center">
        <h3 className="font-cv text-[22px] font-semibold tracking-[0.01em]" lang="vi">
          {cv.name}
        </h3>
        <p className="mt-0.5 text-[13px]">{cv.contact}</p>
      </header>

      <Section title="Education">{cv.education.map((e) => <Entry key={e.org + e.dates} e={e} m={m} />)}</Section>
      <Section title="Experience">{cv.experience.map((e) => <Entry key={e.org + e.dates} e={e} m={m} />)}</Section>
      {cv.activities.length > 0 && <Section title="Leadership & Activities">{cv.activities.map((e) => <Entry key={e.org + e.dates} e={e} m={m} />)}</Section>}
      <Section title="Skills & Interests">
        <ul className="space-y-0.5">
          {cv.skills.map(([k, v]) => (
            <li key={k}>
              <span className="font-semibold">{k}:</span> {m(v)}
            </li>
          ))}
        </ul>
      </Section>
    </article>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h4 className="border-b border-gray-900 pb-0.5 text-center font-cv text-[13px] font-semibold uppercase tracking-[0.08em]">{title}</h4>
      <div className="mt-1.5 space-y-2.5">{children}</div>
    </section>
  )
}

function Entry({ e, m }: { e: CVEntry; m: (t: string) => ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{e.org}</span>
        <span className="shrink-0">{e.location}</span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="italic">{m(e.role)}</span>
        <span className="num shrink-0">{e.dates}</span>
      </div>
      {e.bullets.length > 0 && (
        <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
          {e.bullets.map((b) => (
            <li key={b}>{m(b)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
