import { toast } from "sonner"
import { playSfx } from "@/lib/sound"
import { cn } from "@/lib/utils"

/** Sếp Cặp, the smiling briefcase who gives the missions (original design by Group 10). */
export function Mascot({ size = 32, className }: { size?: number; className?: string }) {
  return <img src="./mascot-sep-cap.svg" alt="" aria-hidden width={size} height={Math.round(size * 0.92)} className={cn("shrink-0", className)} />
}

/** The mascot in its butter badge (mission header, mission window). */
export function MascotBadge({ className }: { className?: string }) {
  return (
    <span className={cn("sys-hex", className)} aria-hidden>
      <img src="./mascot-sep-cap.svg" alt="" />
    </span>
  )
}

export type ToastKind = "done" | "note" | "crisis" | "term"
const ICON: Record<ToastKind, string> = { done: "✅", note: "📌", crisis: "🚨", term: "📖" }
const LABEL: Record<ToastKind, string> = { done: "Xong", note: "Lưu ý", crisis: "Sự cố", term: "Thẻ mới" }
const CLS: Record<ToastKind, string> = { done: "sys-toast--success", note: "sys-toast--warn", crisis: "sys-toast--crisis", term: "sys-toast--warn" }
const SOUND = { done: "system-confirm", note: "system-notify", crisis: "system-alert", term: "xp-tick" } as const

/**
 * v1.8 toast: a white sticker card with a light tint per kind, icon + bold label + at most 12 words.
 * Floats top right under the HUD and disappears after about 3.5 s.
 */
export function systemToast(kind: ToastKind, text: string, opts?: { label?: string; silent?: boolean; id?: string; action?: { label: string; onClick: () => void } }) {
  if (!opts?.silent) playSfx(SOUND[kind])
  toast.custom(
    (tid) => (
      <div className={cn("sys-toast", CLS[kind])} role="status" data-toast={kind}>
        <span aria-hidden className="text-lg leading-none">
          {ICON[kind]}
        </span>
        <span>
          <b>{opts?.label ?? LABEL[kind]}.</b> {text}
        </span>
        {opts?.action && (
          <button
            type="button"
            className="btn-ghost ml-auto h-8 shrink-0 px-2.5 text-sm"
            onClick={() => {
              opts.action!.onClick()
              toast.dismiss(tid)
            }}
          >
            {opts.action.label}
          </button>
        )}
      </div>
    ),
    { duration: opts?.action ? 6000 : 3500, id: opts?.id },
  )
}
