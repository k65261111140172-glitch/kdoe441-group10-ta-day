import { soundPref } from "./storage"

// Optional UI sound (Mixkit clip trimmed to < 1 s). OFF by default.
let audio: HTMLAudioElement | null = null
let enabled = soundPref()

export function preloadSound() {
  if (audio || typeof Audio === "undefined") return
  audio = new Audio("./sounds/notify.wav")
  audio.preload = "auto"
  audio.volume = 0.5
}

export function setSoundEnabled(on: boolean) {
  enabled = on
  if (on) preloadSound()
}

export function playNotify() {
  if (!enabled) return
  preloadSound()
  try {
    audio!.currentTime = 0
    void audio!.play().catch(() => {})
  } catch {
    /* ignore */
  }
}
