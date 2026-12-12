import { getSettings } from "./settings"

/**
 * Global multiplier for every scripted wait (typing dots, call connecting,
 * toasts that follow a decision). 1 = normal pace (play time 15–20 min).
 * The "Tin nhắn hiện ngay" setting makes waits 0.
 * Tests can override it with `?delay=0` in the URL.
 */
export const DELAY_SCALE = (() => {
  if (typeof window === "undefined") return 1
  const q = new URLSearchParams(window.location.search).get("delay")
  const n = q === null ? NaN : Number(q)
  return Number.isFinite(n) && n >= 0 ? n : 1
})()

/** Scaled wait in ms for a base duration. */
export function scaled(ms: number) {
  return getSettings().instant ? 0 : Math.round(ms * DELAY_SCALE)
}

/** Typing time for a chat message: 600–1500 ms × DELAY_SCALE, longer for longer text. */
export function typingTime(text: string) {
  return scaled(Math.min(1500, Math.max(600, 400 + text.length * 12)))
}

/** Promise that resolves after a scaled wait, or at once when `skip.current` is set. */
export function wait(ms: number, skip?: { current: boolean }) {
  const t = skip?.current ? 0 : ms
  return new Promise<void>((r) => (t <= 0 ? r() : setTimeout(r, t)))
}
