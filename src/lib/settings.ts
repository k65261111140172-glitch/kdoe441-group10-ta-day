import { useSyncExternalStore } from "react"

// Player settings, persisted in localStorage (they survive a reload and a new game).
// v1.4: music and sound effects are ON by default; they only start after the player clicks "Bắt đầu"
// (browsers block audio before a click). Sound is never the only signal for anything.
export interface Settings {
  /** background music during the 7 gameplay steps */
  music: boolean
  /** sound effects (typing, messages, cards, phone, toasts) */
  sfx: boolean
  /** master volume 0..1 */
  volume: number
  /** messages appear at once (no typing wait, no typing sound) */
  instant: boolean
  /** no countdown in the 15:45 crisis */
  noTimeLimit: boolean
  /** v1.8: a term card opens by itself the first time a glossary term appears ("Tự mở giải thích thuật ngữ") */
  autoTerms: boolean
  /** v1.8: "Giảm chuyển động": same as the system's reduced-motion setting (no typewriter, confetti or pop-ins) */
  reduceMotion: boolean
}

const KEY = "taday.v1.settings"
const DEFAULTS: Settings = { music: true, sfx: true, volume: 1, instant: false, noTimeLimit: false, autoTerms: true, reduceMotion: false }

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    const saved = JSON.parse(raw) as Partial<Settings> & { sound?: boolean; v?: number }
    // v1.3 saved {sound:false} by default; only carry choices made with the v1.4 controls
    const { sound: _old, ...rest } = saved
    return saved.v === 4 ? { ...DEFAULTS, ...rest } : { ...DEFAULTS, instant: !!saved.instant, noTimeLimit: !!saved.noTimeLimit }
  } catch {
    return DEFAULTS
  }
}

let current = load()
const listeners = new Set<() => void>()

export function getSettings() {
  return current
}

export function setSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...current, v: 4 }))
  } catch {
    /* storage blocked: settings last for this visit only */
  }
  listeners.forEach((l) => l())
}

export function subscribeSettings(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

const systemReduce = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Reduced motion from the system setting or from "Giảm chuyển động". */
export function reducedMotion() {
  return current.reduceMotion || systemReduce()
}

// <html data-reduce-motion> lets CSS turn every animation into an instant change
function applyMotion() {
  if (typeof document !== "undefined") document.documentElement.dataset.reduceMotion = String(current.reduceMotion)
}
applyMotion()
subscribeSettings(applyMotion)

export function useSettings(): Settings {
  return useSyncExternalStore(subscribeSettings, () => current, () => current)
}
