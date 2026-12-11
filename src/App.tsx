import { useEffect, useState } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { TopBar } from "@/components/TopBar"
import { GameProvider, useGame } from "@/game/store"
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

function useHash() {
  const get = () => window.location.hash.replace(/^#\/?/, "").toLowerCase()
  const [h, setH] = useState(get)
  useEffect(() => {
    const fn = () => {
      setH(get())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener("hashchange", fn)
    return () => window.removeEventListener("hashchange", fn)
  }, [])
  return h
}

function Game() {
  const { session } = useGame()
  if (!session) return <Welcome />
  switch (session.stage) {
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

function Footer() {
  const { session, restart } = useGame()
  return (
    <footer className="border-t bg-white/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 text-xs text-muted-foreground">
        <span>KDOE441 · Nhóm 10 · Dự án sinh viên phi thương mại</span>
        <a href="#guide" className="hover:text-primary hover:underline">Hướng dẫn</a>
        <a href="#changelog" className="hover:text-primary hover:underline">Change log</a>
        <a href="#about" className="hover:text-primary hover:underline">Giới thiệu & Ghi công</a>
        {session && session.stage !== "done" && (
          <button
            type="button"
            className="hover:text-primary hover:underline"
            onClick={() => {
              if (window.confirm("Bắt đầu lại từ đầu với người chơi mới? Phiên hiện tại vẫn được lưu trên thiết bị.")) restart()
            }}
          >
            Bắt đầu lại
          </button>
        )}
        <span className="ml-auto">Công ty, nhân vật và số liệu có nhãn “giả định” đều hư cấu.</span>
      </div>
    </footer>
  )
}

function Router() {
  const hash = useHash()
  let page
  if (hash === "guide") page = <GuidePage />
  else if (hash === "changelog") page = <ChangelogPage />
  else if (hash === "about" || hash === "credits") page = <AboutPage />
  else if (hash === "admin") page = <AdminPage />
  else page = <Game />
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <GameProvider>
      <TooltipProvider>
        <Router />
        <Toaster position="top-center" />
      </TooltipProvider>
    </GameProvider>
  )
}
