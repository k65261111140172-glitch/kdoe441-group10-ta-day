import { motion } from "motion/react"
import { useState, type ReactNode } from "react"
import { PersonAvatar } from "@/components/bits"
import { playSfx, startTyping } from "@/lib/sound"
import { typingTime, wait } from "@/lib/timing"
import { useT } from "@/i18n"

type Person = { name: string; seed: string; bg: "teal" | "amber" }

/**
 * "{Tên} đang nhập…" row: the avatar, a bubble with three pulsing dots, and the
 * name line under it. The dots are decorative; the line is read out once.
 */
export function TypingIndicator({ person, verb }: { person: Person; verb?: string }) {
  const t = useT().shell.chat
  return (
    <div className="dialogue" data-typing>
      <span className="dialogue__portrait" aria-hidden>
        <PersonAvatar seed={person.seed} bg={person.bg} name={person.name} size={44} />
      </span>
      <div>
        <div className="dialogue__bubble flex w-fit gap-1 py-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-1.5 rounded-full bg-gray-900"
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{
                duration: 1,
                repeat: Infinity,
                delay: i * 0.18,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
        <p className="mt-0.5 text-[13px] text-ink-2" role="status">
          {person.name} {verb ?? t.typing}…
        </p>
      </div>
    </div>
  )
}

/** Waits for the typing time of `text` with the typing sound on, then plays "received". */
export async function typeOut(text: string, skip?: { current: boolean }) {
  const stop = startTyping()
  await wait(typingTime(text), skip)
  stop()
  playSfx("received")
}

/** Shared bubble entrance: 150 ms slide-up. */
export const bubbleMotion = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.15, ease: "easeOut" },
} as const

const words = (s: string) => s.split(/\s+/).filter(Boolean).length
/** Lines longer than this show 2 lines first; a click shows the rest. */
export const BUBBLE_WORDS = 25
const firstWords = (s: string, n: number) => s.split(/\s+/).slice(0, n).join(" ").replace(/[,.;:!?]+$/, "")

/**
 * v1.8 dialogue line for chats and calls: round outlined portrait, name in Baloo 2, outlined bubble.
 * A line over 25 words shows 2 lines and "▶"; clicking the bubble shows all of it.
 * `me` = the player (right-aligned, butter bubble, no portrait).
 */
export function DialogueLine({ person, text, me, children, className }: { person?: Person; text?: string; me?: boolean; children?: ReactNode; className?: string }) {
  const long = !!text && words(text) > BUBBLE_WORDS
  const [open, setOpen] = useState(false)
  const t = useT().shell.chat
  const body = children ?? text
  const bubble = long ? (
    <button type="button" className="dialogue__bubble" aria-expanded={open} onClick={() => setOpen(true)} title={open ? undefined : t.showAll}>
      {open || children ? (
        <span className="inline-block" data-clamped={!open && !!children}>
          {body}
        </span>
      ) : (
        <>
          {/* really cut (not only hidden by CSS): the first words, "…" and ▶; the whole line for screen readers */}
          <span aria-hidden data-clamped="false">
            {firstWords(text!, BUBBLE_WORDS - 5)}…{" "}
            <span className="font-display font-extrabold">▶</span>
          </span>
          <span className="sr-only">{text}</span>
        </>
      )}
    </button>
  ) : (
    <div className="dialogue__bubble">{body}</div>
  )
  if (me)
    return (
      <div className={`dialogue dialogue--me ${className ?? ""}`} data-me>
        <span className="sr-only">{t.you}</span>
        {bubble}
      </div>
    )
  return (
    <div className={`dialogue ${className ?? ""}`}>
      <span className="dialogue__portrait" aria-hidden>
        {person && <PersonAvatar seed={person.seed} bg={person.bg} name={person.name} size={44} />}
      </span>
      <div className="min-w-0">
        {person && <div className="dialogue__name">{person.name}</div>}
        {bubble}
      </div>
    </div>
  )
}
