import { getSettings, reducedMotion } from "./settings"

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
  // reduced motion (system or "Giảm chuyển động") shows messages at once, like "Tin nhắn hiện ngay"
  return getSettings().instant || reducedMotion() ? 0 : Math.round(ms * DELAY_SCALE)
}

/** Typing time for a chat message: clamp(900, 35 ms × characters, 2500) × DELAY_SCALE. */
export function typingTime(text: string) {
  return scaled(Math.min(2500, Math.max(900, text.length * 35)))
}

/** Promise that resolves after a wait, or as soon as `skip.current` turns true. */
export function wait(ms: number, skip?: { current: boolean }) {
  return new Promise<void>((r) => {
    if (ms <= 0 || skip?.current) return r()
    const end = setTimeout(done, ms)
    const poll = skip ? setInterval(() => skip.current && done(), 50) : undefined
    function done() {
      clearTimeout(end)
      if (poll) clearInterval(poll)
      r()
    }
  })
}
