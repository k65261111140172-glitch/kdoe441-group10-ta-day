import { ArrowRight, Pause, Play, Volume2, VolumeX } from "lucide-react"
import { Dialog } from "radix-ui"
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react"
import { Mascot } from "@/components/SystemToast"
import { useGame } from "@/game/store"
import { reducedMotion } from "@/lib/settings"
import { duck } from "@/lib/sound"
import { cn } from "@/lib/utils"

/*
 * v1.9 cutscenes: the intro (right after "Chấp nhận nhiệm vụ") and the outro (right before the post-test).
 * - The <video> elements live outside React (created once, kept in a hidden stash so they preload). That lets
 *   playCutscene() call video.play() synchronously inside the click that opened it, so the browser allows sound.
 *   While the overlay is open the element is moved into the card; moving a playing video keeps it playing.
 * - The overlay is a modal Radix Dialog: focus trap, scroll lock, aria-modal. Nothing here touches scoring,
 *   the results payload or the session clock (the time spent watching counts like any other screen time).
 */

export type CutsceneKind = "intro" | "outro"

const META: Record<CutsceneKind, { src: string; poster: string; chip: string; label: string }> = {
  intro: {
    src: "./media/intro.mp4",
    poster: "./media/intro-poster.jpg",
    chip: "Đoạn mở đầu",
    label: "Video mở đầu: sinh viên FTU ngủ gục và bị hút vào thế giới của một chuyên viên thu hút nhân tài",
  },
  outro: {
    src: "./media/outro.mp4",
    poster: "./media/outro-poster.jpg",
    chip: "Nhiệm vụ hoàn thành",
    label: "Video kết: nhiệm vụ hoàn thành, nhân vật trở về thế giới thật và tỉnh dậy ở bàn học",
  },
}

// ---------- the video elements (outside React) ----------

const videos: Partial<Record<CutsceneKind, HTMLVideoElement>> = {}
let stash: HTMLDivElement | undefined

function videoFor(kind: CutsceneKind) {
  let v = videos[kind]
  if (v) return v
  if (!stash) {
    stash = document.createElement("div")
    stash.hidden = true
    stash.setAttribute("data-cutscene-stash", "")
    document.body.appendChild(stash)
  }
  v = document.createElement("video")
  v.preload = "auto"
  v.playsInline = true
  v.setAttribute("playsinline", "")
  v.controls = false
  v.poster = META[kind].poster
  v.src = META[kind].src
  v.setAttribute("data-cutscene-video", kind)
  v.setAttribute("aria-hidden", "true")
  v.tabIndex = -1
  v.className = "absolute inset-0 size-full bg-ink object-contain"
  stash.appendChild(v)
  videos[kind] = v
  return v
}

/** Start downloading a cutscene before it is needed (intro on Welcome, outro from the last mission). */
export function preloadCutscene(kind: CutsceneKind) {
  videoFor(kind)
}

const broken = (v: HTMLVideoElement) => !!v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE

// ---------- the open cutscene (a tiny store) ----------

type Open = { id: number; kind: CutsceneKind; onDone: () => void; play?: Promise<void> }
let current: Open | null = null
let seq = 0
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}

/**
 * Open a cutscene. Call it straight from the click handler (no await before it): video.play() runs right here,
 * inside the user's gesture, so the video starts with sound. `onDone` runs after "Tiếp tục" or "Bỏ qua", once the
 * overlay has closed.
 */
export function playCutscene(kind: CutsceneKind, onDone: () => void) {
  const v = videoFor(kind)
  let play: Promise<void> | undefined
  if (!broken(v)) {
    try {
      v.muted = false
      v.currentTime = 0
      play = v.play()
      play?.catch(() => {}) // the overlay reads the outcome
    } catch (e) {
      play = Promise.reject(e)
      play.catch(() => {})
    }
  }
  current = { id: ++seq, kind, onDone, play }
  emit()
}

// ---------- the overlay ----------

/** Mounted once in the app. Also preloads: the intro on Welcome, the outro from the last mission on. */
export function CutsceneHost() {
  const open = useSyncExternalStore(subscribe, () => current)
  const { session } = useGame()
  const stage = session?.stage
  useEffect(() => {
    if (!session) preloadCutscene("intro")
    else if ((stage === "dashboard" || stage === "reflection") && !session.outroSeen) preloadCutscene("outro")
  }, [session, stage])
  return open ? <Cutscene key={open.id} open={open} /> : null
}

function Cutscene({ open }: { open: Open }) {
  const meta = META[open.kind]
  const v = videoFor(open.kind)
  // the portal mounts a tick after this component, so the frame is filled by a callback ref, not an effect
  const frame = (node: HTMLDivElement | null) => {
    if (node && v.parentElement !== node) node.prepend(v)
  }
  const bar = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const go = useRef<HTMLButtonElement>(null)
  const [closing, setClosing] = useState(false)
  const [ended, setEnded] = useState(false)
  const [failed, setFailed] = useState(() => broken(v))
  const [blocked, setBlocked] = useState(false)
  const [paused, setPaused] = useState(v.paused)
  const [muted, setMuted] = useState(v.muted)
  const [skipShown, setSkipShown] = useState(false)
  const done = ended || failed

  // listen while open; the element goes back to the stash after
  const live = useRef(false)
  useEffect(() => {
    live.current = true
    const onEnded = () => setEnded(true)
    const onError = () => setFailed(true)
    const onPlay = () => {
      setPaused(false)
      setBlocked(false)
    }
    const onPause = () => setPaused(true)
    const onVolume = () => setMuted(v.muted)
    v.addEventListener("ended", onEnded)
    v.addEventListener("error", onError)
    v.addEventListener("play", onPlay)
    v.addEventListener("pause", onPause)
    v.addEventListener("volumechange", onVolume)
    const release = duck() // the game music steps back while the video talks
    return () => {
      live.current = false
      v.removeEventListener("ended", onEnded)
      v.removeEventListener("error", onError)
      v.removeEventListener("play", onPlay)
      v.removeEventListener("pause", onPause)
      v.removeEventListener("volumechange", onVolume)
      release()
      // React's dev StrictMode runs this cleanup once right after mounting: only stop if it really unmounted
      queueMicrotask(() => {
        if (live.current) return
        v.pause()
        stash?.appendChild(v)
      })
    }
  }, [v])

  // what happened to the play() started in the click
  useEffect(() => {
    let live = true
    open.play?.catch((e: unknown) => {
      if (!live) return
      const name = e instanceof DOMException ? e.name : ""
      if (name === "NotAllowedError") setBlocked(true)
      else if (name !== "AbortError") setFailed(true)
    })
    return () => {
      live = false
    }
  }, [open.play])

  // "Bỏ qua" only after 2 s, so a double click on "Chấp nhận nhiệm vụ" does not skip by accident
  useEffect(() => {
    const t = window.setTimeout(() => setSkipShown(true), 2000)
    return () => window.clearTimeout(t)
  }, [])

  // the thin progress bar follows currentTime (display only)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (bar.current) {
        const d = v.duration
        bar.current.style.width = `${d > 0 && Number.isFinite(d) ? Math.min(100, (v.currentTime / d) * 100) : 0}%`
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [v])

  // when the video ends, "Tiếp tục" becomes the one loud thing on screen and takes focus
  useEffect(() => {
    if (done) requestAnimationFrame(() => go.current?.focus())
  }, [done])

  const close = () => {
    if (closing) return
    v.pause()
    v.muted = true
    setClosing(true)
    const finish = () => {
      if (current?.id === open.id) {
        current = null
        emit()
      }
      open.onDone()
    }
    if (reducedMotion()) finish()
    else window.setTimeout(finish, 200)
  }
  const toggle = () => {
    if (done || closing) return
    if (v.paused) v.play().catch(() => setBlocked(true))
    else v.pause()
  }
  const toggleMute = () => {
    v.muted = !v.muted
  }
  const watch = () => {
    v.play().catch(() => setFailed(true))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const onButton = (e.target as HTMLElement).closest("button")
    if (e.key === " " || e.key === "Spacebar") {
      if (onButton) return // Space presses the focused button
      e.preventDefault()
      toggle()
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault()
      toggleMute()
    } else if (e.key === "Enter" && !onButton) {
      e.preventDefault()
      if (done) close()
    }
  }

  return (
    <Dialog.Root open modal>
      <Dialog.Portal>
        <Dialog.Overlay className="cutscene-overlay fixed inset-0 z-[200] bg-[rgba(31,26,23,0.82)] backdrop-blur-[3px]" data-phase={closing ? "closing" : "open"} />
        <Dialog.Content
          ref={content}
          tabIndex={-1}
          aria-modal="true"
          aria-label={meta.label}
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            content.current?.focus()
          }}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => {
            e.preventDefault()
            close()
          }}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed inset-0 z-[201] flex items-center justify-center outline-none sm:px-4"
          data-cutscene={open.kind}
          data-cutscene-state={failed ? "error" : blocked ? "blocked" : ended ? "ended" : paused ? "paused" : "playing"}
        >
          <Dialog.Title className="sr-only">{meta.label}</Dialog.Title>
          <div className="cutscene-card flex w-full flex-col gap-3 sm:w-[min(960px,92vw,calc((100dvh-220px)*16/9))]" data-phase={closing ? "closing" : "open"}>
            {/* header: Sếp Cặp, what this is, sound */}
            <div className="flex items-center gap-2.5 max-sm:px-4">
              <Mascot size={40} />
              <span className="chip bg-butter font-display text-[14px] font-bold">{meta.chip}</span>
              <button
                type="button"
                onClick={toggleMute}
                className="ml-auto inline-flex size-10 items-center justify-center rounded-[10px] border-2 border-ink bg-cream text-ink hover:bg-white"
                aria-label={muted ? "Bật tiếng (M)" : "Tắt tiếng (M)"}
                aria-pressed={muted}
                data-cutscene-mute
              >
                {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
              </button>
            </div>

            {/* the video card, 16:9 */}
            <div ref={frame} className="relative aspect-video w-full overflow-hidden border-ink bg-ink sm:rounded-[20px] sm:border-[3px] sm:shadow-[6px_6px_0_var(--tangerine)]" data-cutscene-frame>
              {/* the <video> is prepended here; this button over it pauses and resumes (click or Space) */}
              <button
                type="button"
                onClick={toggle}
                disabled={done}
                className="absolute inset-0 flex items-center justify-center outline-offset-[-4px] disabled:cursor-default"
                aria-label={paused ? "Phát tiếp video (Space)" : "Tạm dừng video (Space)"}
                data-cutscene-toggle
              >
                {paused && !done && !blocked && !closing && (
                  <span className="flex size-16 items-center justify-center rounded-full border-2 border-ink bg-cream/90 shadow-sticker" aria-hidden>
                    <Pause className="size-7" />
                  </span>
                )}
              </button>
              {blocked && !failed && (
                <button
                  type="button"
                  onClick={watch}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/40 font-display text-lg font-bold text-cream"
                  data-cutscene-watch
                >
                  <span className="flex size-20 items-center justify-center rounded-full border-[3px] border-ink bg-tangerine text-ink shadow-sticker" aria-hidden>
                    <Play className="size-9 translate-x-0.5 fill-current" />
                  </span>
                  Bấm để xem
                </button>
              )}
              {failed && (
                <div className="absolute inset-0" data-cutscene-error>
                  <img src={meta.poster} alt="" className="size-full object-cover" />
                  <p role="alert" className="absolute inset-x-3 bottom-3 rounded-[10px] border-2 border-ink bg-cream px-3 py-2 text-center text-[15px] font-semibold text-ink">
                    Không phát được video
                  </p>
                </div>
              )}
            </div>

            {/* progress (display only, no seeking) */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream/25 max-sm:mx-4 max-sm:w-auto" aria-hidden>
              <div ref={bar} className="h-full w-0 rounded-full bg-tangerine" data-cutscene-progress />
            </div>

            <div className="flex items-center justify-between gap-3 max-sm:flex-col-reverse max-sm:items-stretch max-sm:px-4">
              <button
                type="button"
                onClick={close}
                className={cn("h-11 rounded-[10px] px-3 font-display text-[15px] font-bold text-cream/75 hover:text-cream hover:underline", !skipShown && "invisible")}
                data-cutscene-skip
              >
                Bỏ qua
              </button>
              <button
                ref={go}
                type="button"
                onClick={close}
                disabled={!done}
                className={cn("btn-sys inline-flex items-center justify-center gap-2 px-6", !done && "opacity-60", done && "cutscene-pulse")}
                data-cutscene-continue
              >
                Tiếp tục <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
