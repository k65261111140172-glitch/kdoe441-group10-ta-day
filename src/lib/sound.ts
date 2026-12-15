// Music and sound effects (v1.4).
// - Nothing plays before the player's first click ("Bắt đầu" or any click after a reload).
// - Music loops only during the 7 gameplay steps (never in the tests or the reflection), volume 0.15,
//   600 ms fades, ducked to 0.05 during the phone call and while a typing sound plays.
// - Files come from public/music and public/sfx (CC0, see public/SOURCES.md). If a file is missing or
//   cannot play, a short Web Audio sound is generated instead; the music falls back to a soft pad.
// - All audio is played through HTMLAudioElement, which also works when index.html is opened from disk.
import { getSettings, subscribeSettings } from "./settings"

export type Sfx = "typing" | "received" | "sent" | "drop" | "notify" | "success" | "error" | "connect" | "tick" | "ring" | SystemSfx
/** v1.8 mission sounds. The Kenney packs could not be downloaded, so these are generated with Web Audio
 *  (short, under 0.5 s). If public/sfx/<name>.ogg is added later it is used instead. */
export type SystemSfx = "system-notify" | "system-confirm" | "system-alert" | "system-open" | "xp-tick"
const SYSTEM_SFX: SystemSfx[] = ["system-notify", "system-confirm", "system-alert", "system-open", "xp-tick"]

const SFX_VOL: Record<Sfx, number> = { typing: 0.2, tick: 0.15, received: 0.3, sent: 0.3, drop: 0.3, notify: 0.3, success: 0.3, error: 0.3, connect: 0.3, ring: 0.3, "system-notify": 0.3, "system-confirm": 0.3, "system-alert": 0.3, "system-open": 0.25, "xp-tick": 0.2 }
const MUSIC_VOL = 0.15
const MUSIC_DUCKED = 0.05
const FADE_MS = 600

let unlocked = false
let musicWanted = false
let ducks = 0
let ctx: AudioContext | null = null
const failed = new Set<string>(["system-notify", "system-confirm", "system-alert", "system-open", "xp-tick"])
const bases: Partial<Record<Sfx, HTMLAudioElement>> = {}
let lastSfx = ""

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const master = () => clamp(getSettings().volume)
const sfxOn = () => unlocked && getSettings().sfx && master() > 0

function audioCtx() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === "suspended") void ctx.resume().catch(() => {})
    return ctx
  } catch {
    return null
  }
}

/** Call from a click handler ("Bắt đầu", "Chơi tiếp") — and automatically on the first click or key after a reload. */
export function unlockAudio() {
  if (unlocked) return
  unlocked = true
  audioCtx()
  updateMusic()
}
if (typeof window !== "undefined") {
  const first = () => {
    // only once a game is running: on Welcome, music must wait for "Bắt đầu"
    if (musicWanted) unlockAudio()
  }
  window.addEventListener("pointerdown", first, { capture: true })
  window.addEventListener("keydown", first, { capture: true })
  document.addEventListener("visibilitychange", () => updateMusic())
}

// ---------------------------------------------------------------- sound effects

/** Generated fallbacks, also used when a file fails to load. */
function synth(name: Sfx, vol: number) {
  const c = audioCtx()
  if (!c) return
  const t = c.currentTime
  const beep = (freq: number, start: number, dur: number, type: OscillatorType = "sine", peak = 0.25) => {
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t + start)
    g.gain.exponentialRampToValueAtTime(peak * vol, t + start + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur)
    o.connect(g).connect(c.destination)
    o.start(t + start)
    o.stop(t + start + dur + 0.02)
  }
  switch (name) {
    case "received": return beep(880, 0, 0.18), beep(1320, 0.07, 0.2)
    case "sent": return beep(660, 0, 0.1, "triangle")
    case "drop": return beep(220, 0, 0.12, "triangle", 0.4)
    case "notify": return beep(988, 0, 0.25)
    case "success": return beep(660, 0, 0.15), beep(880, 0.1, 0.25)
    case "error": return beep(300, 0, 0.18, "triangle"), beep(240, 0.12, 0.22, "triangle")
    case "connect": return beep(523, 0, 0.15), beep(784, 0.12, 0.3)
    case "tick": return beep(1800, 0, 0.03, "square", 0.08)
    case "ring": return [0, 0.5].forEach((s) => (beep(440, s, 0.4, "sine", 0.18), beep(480, s, 0.4, "sine", 0.18)))
    case "typing": return beep(2000 + Math.random() * 600, 0, 0.025, "square", 0.06)
    // v1.8 mission sounds: bright two-note chimes, a soft alert and a coin-like tick
    case "system-notify": return beep(784, 0, 0.12, "triangle"), beep(1175, 0.08, 0.2, "triangle")
    case "system-confirm": return beep(659, 0, 0.1, "triangle"), beep(988, 0.07, 0.12, "triangle"), beep(1319, 0.14, 0.22, "triangle")
    case "system-alert": return beep(587, 0, 0.14, "square", 0.12), beep(587, 0.2, 0.14, "square", 0.12), beep(784, 0.2, 0.2, "triangle")
    case "system-open": return beep(523, 0, 0.08, "triangle", 0.18), beep(784, 0.05, 0.16, "triangle", 0.18)
    case "xp-tick": return beep(1568, 0, 0.05, "triangle", 0.2), beep(2093, 0.04, 0.08, "triangle", 0.16)
  }
}

function fileAudio(path: string, onFail: () => void) {
  const a = new Audio(path)
  a.preload = "auto"
  a.addEventListener("error", onFail, { once: true })
  return a
}

export function playSfx(name: Sfx) {
  if (!sfxOn()) return
  lastSfx = name
  const vol = clamp(SFX_VOL[name] * master())
  if (failed.has(name) || typeof Audio === "undefined") return synth(name, vol)
  const file = (SYSTEM_SFX as string[]).includes(name) ? `./sfx/${name}.ogg` : `./sfx/${name}.wav`
  const base = (bases[name] ??= fileAudio(file, () => failed.add(name)))
  const a = base.cloneNode() as HTMLAudioElement
  a.volume = vol
  void a.play().catch(() => {
    failed.add(name)
    synth(name, vol)
  })
}

/** Looping keyboard sound for "{Tên} đang nhập…". Returns stop(). Silent with "Tin nhắn hiện ngay". */
export function startTyping(): () => void {
  if (!sfxOn() || getSettings().instant) return () => {}
  const release = duck()
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let el: HTMLAudioElement | null = null
  const synthLoop = () => {
    if (stopped) return
    synth("typing", clamp(SFX_VOL.typing * master()) * 3)
    timer = setTimeout(synthLoop, 70 + Math.random() * 110)
  }
  if (failed.has("typing")) synthLoop()
  else {
    el = fileAudio("./sfx/typing.wav", () => {
      failed.add("typing")
      synthLoop()
    })
    el.loop = true
    el.volume = clamp(SFX_VOL.typing * master())
    el.currentTime = Math.random() * 1.5
    void el.play().catch(() => {
      failed.add("typing")
      synthLoop()
    })
  }
  return () => {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    el?.pause()
    release()
  }
}

// ---------------------------------------------------------------- music

let music: HTMLAudioElement | null = null
let musicMode: "file" | "pad" | "none" = "none"
let vol = 0
let fadeRaf = 0
let pad: { gain: GainNode; stop: () => void } | null = null

/** Soft, slow pad (no melody) for browsers that cannot play the music file. */
function startPad() {
  const c = audioCtx()
  if (!c || pad) return
  const gain = c.createGain()
  gain.gain.value = 0
  const filter = c.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.value = 700
  filter.connect(gain).connect(c.destination)
  const chords = [
    [130.81, 164.81, 196.0, 246.94],
    [110.0, 130.81, 164.81, 196.0],
    [87.31, 130.81, 174.61, 220.0],
    [98.0, 123.47, 146.83, 196.0],
  ]
  const oscs = chords[0].map((f) => {
    const o = c.createOscillator()
    o.type = "triangle"
    o.frequency.value = f
    const g = c.createGain()
    g.gain.value = 0.18
    o.connect(g).connect(filter)
    o.start()
    return o
  })
  let i = 0
  const timer = setInterval(() => {
    i = (i + 1) % chords.length
    oscs.forEach((o, k) => o.frequency.setTargetAtTime(chords[i][k], c.currentTime, 1.2))
  }, 8000)
  pad = {
    gain,
    stop: () => {
      clearInterval(timer)
      oscs.forEach((o) => o.stop())
      pad = null
    },
  }
}

function ensureMusic() {
  if (musicMode !== "none") return
  const canOgg = typeof Audio !== "undefined" && new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== ""
  if (canOgg && !failed.has("music")) {
    musicMode = "file"
    music = fileAudio("./music/loop.ogg", () => {
      failed.add("music")
      music = null
      musicMode = "pad"
      startPad()
      applyVolume()
    })
    music.loop = true
    music.volume = 0
  } else {
    musicMode = "pad"
    startPad()
  }
}

function target() {
  if (!unlocked || !musicWanted || !getSettings().music || (typeof document !== "undefined" && document.hidden)) return 0
  return (ducks > 0 ? MUSIC_DUCKED : MUSIC_VOL) * master()
}

function applyVolume() {
  if (musicMode === "file" && music) {
    music.volume = clamp(vol)
    if (vol > 0.0005 && music.paused) void music.play().catch(() => {})
    if (vol <= 0.0005 && !music.paused) music.pause()
  } else if (musicMode === "pad" && pad && ctx) {
    pad.gain.gain.setTargetAtTime(vol * 0.6, ctx.currentTime, 0.05)
  }
}

function updateMusic() {
  const to = target()
  if (to > 0) ensureMusic()
  if (musicMode === "none") return
  cancelAnimationFrame(fadeRaf)
  const from = vol
  const t0 = performance.now()
  const ms = ducks > 0 || from > to ? FADE_MS / 2 : FADE_MS
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms)
    vol = from + (to - from) * k
    applyVolume()
    if (k < 1) fadeRaf = requestAnimationFrame(step)
  }
  fadeRaf = requestAnimationFrame(step)
  // rAF does not run in background tabs; make sure the end state is reached
  setTimeout(() => {
    if (Math.abs(vol - to) > 0.001 && target() === to) {
      vol = to
      applyVolume()
    }
  }, ms + 100)
}

/** The game turns background music on (every screen, once audio is unlocked by "Bắt đầu"). */
export function setMusicStage(active: boolean) {
  if (musicWanted === active) return
  musicWanted = active
  updateMusic()
}

/** Lower the music (phone call, typing). Returns release(). */
export function duck(): () => void {
  ducks++
  updateMusic()
  let done = false
  return () => {
    if (done) return
    done = true
    ducks = Math.max(0, ducks - 1)
    updateMusic()
  }
}

subscribeSettings(() => updateMusic())

// ---------------------------------------------------------------- shorthands used by screens
export const playNotify = () => playSfx("notify")
export const playSent = () => playSfx("sent")

// Read-only state for the automated tests (tests/playthrough.mjs).
if (typeof window !== "undefined") {
  Object.defineProperty(window, "__taAudio", {
    get: () => ({ unlocked, musicWanted, ducks, musicMode, musicVolume: +vol.toFixed(3), musicPlaying: musicMode === "file" ? !!music && !music.paused : vol > 0, lastSfx }),
  })
}
