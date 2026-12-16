import { systemToast, Tr } from "@/components/SystemToast"
import { Mail } from "lucide-react"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { INTERRUPTS } from "@/content/interrupts"
import { useGame } from "@/game/store"
import { playNotify } from "@/lib/sound"
import { scaled } from "@/lib/timing"
import { useT } from "@/i18n"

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
  const t = useT().shell.inbox
  if (!n) return null
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      // v1.10: shown from 1280 px to make room for the VI | EN pill; below that each message still arrives as a toast with "Xem"
      className="relative flex size-9 items-center justify-center rounded-md hover:bg-hover max-xl:hidden"
      aria-label={t.count(n)}
      title={t.title}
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
  const t = useT().shell.inbox
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-sm">
        <SheetHeader className="border-b">
          <SheetTitle>{t.title}</SheetTitle>
          <SheetDescription className="text-sm">{t.description}</SheetDescription>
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

/** "Tin nhắn mới từ {from}.", read at render so an open toast follows the VI | EN pill. */
function InboxToastText({ id }: { id: string }) {
  const t = useT().shell.inbox
  const from = INTERRUPTS.find((i) => i.id === id)?.from ?? ""
  return <>{t.toast(from)}</>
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
        systemToast("note", <InboxToastText id={i.id} />, { label: <Tr get={(t) => t.shell.inbox.toastLabel} />, id: i.id, silent: true, action: { label: <Tr get={(t) => t.shell.inbox.view} />, onClick: () => setOpen(true) } })
      }, Math.max(4500, scaled(i.after))), // never on top of the 4 s glossary callout
    )
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])
  return null
}
