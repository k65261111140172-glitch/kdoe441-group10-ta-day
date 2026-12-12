// Optional UI sound, OFF by default (see settings.ts). No background music.
// Uses the short Mixkit clip in public/sfx when it loads, otherwise a soft Web Audio tone.
let audio: HTMLAudioElement | null = null
let enabled = false
let ctx: AudioContext | null = null

export function setSoundEnabled(on: boolean) {
  enabled = on
  if (on && !audio && typeof Audio !== "undefined") {
    audio = new Audio("./sfx/notify.wav")
    audio.preload = "auto"
    audio.volume = 0.5
  }
}

function tone(freq: number, ms: number) {
  try {
    ctx ??= new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + ms / 1000)
  } catch {
    /* audio unavailable */
  }
}

/** New message / interruption. */
export function playNotify() {
  if (!enabled) return
  if (audio) {
    audio.currentTime = 0
    void audio.play().catch(() => tone(880, 160))
  } else tone(880, 160)
}

/** Short confirmation after sending (offer, report). */
export function playSent() {
  if (enabled) tone(660, 120)
}
