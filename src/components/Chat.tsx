import { motion } from "motion/react"
import { PersonAvatar } from "@/components/bits"
import { playSfx, startTyping } from "@/lib/sound"
import { typingTime, wait } from "@/lib/timing"

type Person = { name: string; seed: string; bg: "teal" | "amber" }

/**
 * "{Tên} đang nhập…" row: the avatar, a bubble with three pulsing dots, and the
 * name line under it. The dots are decorative; the line is read out once.
 */
export function TypingIndicator({ person, verb = "đang nhập" }: { person: Person; verb?: string }) {
  return (
    <div className="flex items-start gap-2" data-typing>
      <PersonAvatar seed={person.seed} bg={person.bg} name={person.name} size={24} />
      <div>
        <div className="flex w-fit gap-1 rounded-lg border bg-card px-3 py-2.5" aria-hidden>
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
        <p className="mt-0.5 text-[13px]" role="status">
          {person.name} {verb}…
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
