import { systemToast } from "@/components/SystemToast"
import { Mail } from "lucide-react"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { INTERRUPTS } from "@/content/interrupts"
import { useGame } from "@/game/store"
import { playNotify } from "@/lib/sound"
import { scaled } from "@/lib/timing"

const Ctx = createContext<{ open: boolean; setOpen: (o: boolean) => void } | null>(null)

/** "Tin nhắn": every scripted interruption shown so far (mirrors the toasts). */
export function InboxProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Ctx.Provider value={{ open, setOpen }}>
      {children}
      <InboxSheet open={open} setOpen={setOpen} />
    </Ctx.Provider>
  )
}

function useInbox() {
  const c = useContext(Ctx)
  if (!c) throw new Error("useInbox outside InboxProvider")
  return c
}

export function InboxButton() {
  const { session } = useGame()
  const { setOpen } = useInbox()
  const n = session?.interrupts?.length ?? 0
  if (!n) return null
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative flex size-9 items-center justify-center rounded-md hover:bg-hover"
      aria-label={`Tin nhắn, ${n} tin`}
      title="Tin nhắn"
    >
      <Mail className="size-4.5" aria-hidden />
      <span className="num absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-primary px-0.5 text-[11px] font-semibold text-primary-foreground" aria-hidden>
        {n}
      </span>
    </button>
  )
}

function InboxSheet({ open, setOpen }: { open: boolean; setOpen: (o: boolean) => void }) {
  const { session } = useGame()
  const items = INTERRUPTS.filter((i) => session?.interrupts?.includes(i.id))
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle>Tin nhắn</SheetTitle>
          <SheetDescription className="text-sm">Tin nhắn nội bộ trong ngày.</SheetDescription>
        </SheetHeader>
        <ul className="divide-y px-4" role="log">
          {items.map((i) => (
            <li key={i.id} className="py-3">
              <div className="flex justify-between gap-3 text-sm">
                <span className="font-semibold">{i.from}</span>
                <span className="num">{i.time}</span>
              </div>
              <p className="mt-0.5">{i.text}</p>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  )
}

/** Fires the step's scripted interruption once per playthrough (never in review mode). */
export function Interruptions() {
  const { session, update } = useGame()
  const { setOpen } = useInbox()
  const stage = session?.stage
  useEffect(() => {
    if (!session || !stage) return
    const due = INTERRUPTS.filter((i) => i.stage === stage && !session.interrupts?.includes(i.id))
    const timers = due.map((i) =>
      setTimeout(() => {
        update({ interrupts: [...(session.interrupts ?? []), i.id] })
        playNotify()
        systemToast("note", `Tin nhắn mới từ ${i.from}.`, { label: "Hộp thư", id: i.id, silent: true, action: { label: "Xem", onClick: () => setOpen(true) } })
      }, Math.max(4500, scaled(i.after))), // never on top of the 4 s glossary callout
    )
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])
  return null
}
