import { useSyncExternalStore } from "react"
import { setSoundEnabled } from "./sound"

// Player settings, persisted in localStorage. Sound is OFF by default.
export interface Settings {
  sound: boolean
  /** messages appear at once (no typing wait) */
  instant: boolean
  /** no countdown in the 15:45 crisis */
  noTimeLimit: boolean
}

const KEY = "taday.v1.settings"
const OLD_SOUND_KEY = "taday.v1.sound"
const DEFAULTS: Settings = { sound: false, instant: false, noTimeLimit: false }

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) }
    const oldSound = localStorage.getItem(OLD_SOUND_KEY)
    return { ...DEFAULTS, sound: oldSound === "true" }
  } catch {
    return DEFAULTS
  }
}

let current = load()
const listeners = new Set<() => void>()
setSoundEnabled(current.sound)

export function getSettings() {
  return current
}

export function setSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    /* storage blocked: settings last for this visit only */
  }
  setSoundEnabled(current.sound)
  listeners.forEach((l) => l())
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
    () => current,
  )
}
