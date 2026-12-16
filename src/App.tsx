import { useT } from "@/i18n"
import { useLang } from "@/i18n/lang"
import { useSettings } from "@/lib/settings"
import { MotionConfig } from "motion/react"
import { useEffect, useRef } from "react"
import { CutsceneHost } from "@/components/cutscene"
import { GlossaryProvider } from "@/components/glossary"
import { InboxProvider, Interruptions } from "@/components/inbox"
import { Toaster } from "@/components/ui/sonner"
import { ScoreHistorySheet } from "@/components/meters"
import { TopBar } from "@/components/TopBar"
import type { StageKey } from "@/content/steps"
import { GameProvider, ReviewScope, useGame } from "@/game/store"
import { hashStage, resolveView, stageHash, useHash } from "@/lib/nav"
import { setMusicStage } from "@/lib/sound"

import { AboutPage, AdminPage, ChangelogPage, GuidePage, ScoringPage } from "@/pages/Pages"
import { Crisis } from "@/screens/Crisis"
import { Dashboard } from "@/screens/Dashboard"
import { Thanks } from "@/screens/Done"
import { FinalTest } from "@/screens/FinalTest"
import { Intake } from "@/screens/Intake"
import { Offer } from "@/screens/Offer"
import { Phone } from "@/screens/Phone"
import { Reflection } from "@/screens/Reflection"
import { Screening } from "@/screens/Screening"
import { Sourcing } from "@/screens/Sourcing"
import { TestScreen } from "@/screens/TestScreen"
import { Welcome } from "@/screens/Welcome"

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
      return <FinalTest />
    case "thanks":
      return <Thanks />
  }
}

const PAGES = ["guide", "scoring", "changelog", "about", "credits", "admin"]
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
  // Right after "Tiếp tục" the stage has changed but the hash still names the step just left, for one
  // render. Without this, that render showed the old step in review mode and hid the new one, so focus
  // (a keyboard player's next field) was lost. The old hash is ignored until the URL catches up.
  const seenStage = useRef<StageKey | undefined>(undefined)
  const movedFrom = useRef<StageKey | undefined>(undefined)
  if (current && seenStage.current !== current) {
    movedFrom.current = seenStage.current
    seenStage.current = current
  }
  const requested = hashStage(hash)
  if (requested === current) movedFrom.current = undefined
  const { view, review } = current ? resolveView(requested && requested === movedFrom.current ? current : requested, current) : { view: undefined, review: false }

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

  // background music on every screen; it starts once the player presses "Bắt đầu" (browsers block audio before a click)
  useEffect(() => {
    setMusicStage(true)
  }, [])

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
  const t = useT().shell.app
  return (
    <footer className="border-t-[1.5px] border-soft-line bg-cream">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 text-sm">
        <a href="#guide" className="hover:text-foreground hover:underline">
          {t.guide}
        </a>
        <a href="#scoring" className="hover:text-foreground hover:underline">
          {t.scoring}
        </a>
        <a href="#changelog" className="hover:text-foreground hover:underline">
          {t.changelog}
        </a>
        <a href="#credits" className="hover:text-foreground hover:underline">
          {t.credits}
        </a>
        {session && session.stage !== "thanks" && (
          <button
            type="button"
            className="hover:text-foreground hover:underline"
            onClick={() => {
              if (window.confirm(t.restartConfirm)) restart()
            }}
          >
            {t.restart}
          </button>
        )}
      </div>
    </footer>
  )
}

function Router() {
  const hash = useHash()
  const page = pageOf(hash)
  const t = useT().shell.app
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [hash])
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        onClick={(e) => (e.preventDefault(), document.getElementById("main")?.focus())}
        className="sr-only z-50 rounded-md border-2 border-ink bg-tangerine px-3 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-2"
      >
        {t.skipToMain}
      </a>
      <TopBar />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {page === "guide" && <GuidePage />}
        {page === "scoring" && <ScoringPage />}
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
  const { reduceMotion } = useSettings()
  // v1.10: subscribing here re-renders the whole tree (nothing is memoised) when VI | EN changes, so every
  // string switches at once while all state (answers, score, step, clock) stays where it is.
  useLang()
  return (
    <GameProvider>
      <MotionConfig reducedMotion={reduceMotion ? "always" : "user"} transition={{ duration: 0.2, ease: "easeOut" }}>
        <GlossaryProvider>
          <InboxProvider>
            <Router />
            <Toaster position="top-right" offset={72} visibleToasts={1} />
            <ScoreHistorySheet />
            <CutsceneHost />
          </InboxProvider>
        </GlossaryProvider>
      </MotionConfig>
    </GameProvider>
  )
}
