import { MotionConfig } from "motion/react"
import { useEffect, useRef } from "react"
import { GlossaryProvider } from "@/components/glossary"
import { InboxProvider, Interruptions } from "@/components/inbox"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { TopBar } from "@/components/TopBar"
import type { StageKey } from "@/content/steps"
import { GameProvider, ReviewScope, useGame } from "@/game/store"
import { hashStage, resolveView, stageHash, useHash } from "@/lib/nav"
import { setMusicStage } from "@/lib/sound"

import { AboutPage, AdminPage, ChangelogPage, GuidePage } from "@/pages/Pages"
import { Crisis } from "@/screens/Crisis"
import { Dashboard } from "@/screens/Dashboard"
import { Done } from "@/screens/Done"
import { Intake } from "@/screens/Intake"
import { Offer } from "@/screens/Offer"
import { Phone } from "@/screens/Phone"
import { Reflection } from "@/screens/Reflection"
import { Screening } from "@/screens/Screening"
import { Sourcing } from "@/screens/Sourcing"
import { TestScreen } from "@/screens/TestScreen"
import { Welcome } from "@/screens/Welcome"

const MUSIC_STAGES = new Set<StageKey>(["intake", "sourcing", "screening", "phone", "crisis", "offer", "dashboard"])

function screenFor(stage: StageKey) {
  switch (stage) {
    case "welcome":
    case "pretest":
      return <TestScreen mode="pre" key="pre" />
    case "intake":
      return <Intake />
    case "sourcing":
      return <Sourcing />
    case "screening":
      return <Screening />
    case "phone":
      return <Phone />
    case "crisis":
      return <Crisis />
    case "offer":
      return <Offer />
    case "dashboard":
      return <Dashboard />
    case "reflection":
      return <Reflection />
    case "posttest":
      return <TestScreen mode="post" key="post" />
    case "done":
      return <Done />
  }
}

const PAGES = ["guide", "changelog", "about", "credits", "admin"]
const pageOf = (hash: string) => {
  const h = hash.replace(/^#\/?/, "").toLowerCase()
  return PAGES.includes(h) ? h : undefined
}

/**
 * The game. The step in progress stays mounted (hidden while reviewing) so
 * nothing typed or chosen there is lost; a completed step opens read-only
 * inside ReviewScope. Each step has its own hash (#/intake …) so the browser
 * Back button moves between steps.
 */
/** `hash` comes from Router so the page check and the step check always see the same value. */
function Game({ hidden, hash }: { hidden: boolean; hash: string }) {
  const { session } = useGame()
  const lastStage = useRef<StageKey | undefined>(undefined)
  const current = session?.stage
  const { view, review } = current ? resolveView(hashStage(hash), current) : { view: undefined, review: false }

  // Keep the URL in step with the game: canonicalise on load / invalid routes,
  // and add a history entry whenever the player moves to a new stage.
  useEffect(() => {
    if (!current || hidden) return
    const changed = lastStage.current !== undefined && lastStage.current !== current
    lastStage.current = current
    if (changed) {
      if (window.location.hash !== stageHash(current)) window.location.hash = stageHash(current)
      return
    }
    if (view && window.location.hash !== stageHash(view)) window.location.replace(stageHash(view))
  }, [current, view, hidden, hash])

  // background music only during the 7 gameplay steps (never in the tests or the reflection)
  useEffect(() => {
    setMusicStage(!!current && !hidden && MUSIC_STAGES.has(current))
  }, [current, hidden])

  if (!session || !current) return hidden ? null : <Welcome />
  return (
    <>
      {!hidden && <Interruptions />}
      <div hidden={hidden || review} key={current}>
        {screenFor(current)}
      </div>
      {review && view && !hidden && (
        <ReviewScope stage={view} key={`review-${view}`}>
          {screenFor(view)}
        </ReviewScope>
      )}
    </>
  )
}

function Footer() {
  const { session, restart } = useGame()
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 text-sm">
        <a href="#guide" className="hover:text-foreground hover:underline">
          Hướng dẫn
        </a>
        <a href="#changelog" className="hover:text-foreground hover:underline">
          Change log
        </a>
        <a href="#credits" className="hover:text-foreground hover:underline">
          Ghi công
        </a>
        {session && session.stage !== "done" && (
          <button
            type="button"
            className="hover:text-foreground hover:underline"
            onClick={() => {
              if (window.confirm("Bắt đầu lại từ đầu với người chơi mới? Phiên hiện tại vẫn được lưu trên thiết bị.")) restart()
            }}
          >
            Bắt đầu lại
          </button>
        )}
      </div>
    </footer>
  )
}

function Router() {
  const hash = useHash()
  const page = pageOf(hash)
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [hash])
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        onClick={(e) => (e.preventDefault(), document.getElementById("main")?.focus())}
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-2"
      >
        Bỏ qua đến nội dung chính
      </a>
      <TopBar />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {page === "guide" && <GuidePage />}
        {page === "changelog" && <ChangelogPage />}
        {(page === "about" || page === "credits") && <AboutPage />}
        {page === "admin" && <AdminPage />}
        <Game hidden={!!page} hash={hash} />
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <GameProvider>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: "easeOut" }}>
        <TooltipProvider delayDuration={150}>
          <GlossaryProvider>
            <InboxProvider>
              <Router />
              <Toaster position="top-right" offset={64} visibleToasts={1} />
            </InboxProvider>
          </GlossaryProvider>
        </TooltipProvider>
      </MotionConfig>
    </GameProvider>
  )
}
