import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
// Inter Variable (UI), JetBrains Mono Variable (Boolean strings) and Source Serif 4 Variable (CV sheet only).
// fonts.css self-hosts the latin, latin-ext and vietnamese subsets of @fontsource-variable/inter,
// @fontsource-variable/jetbrains-mono and @fontsource-variable/source-serif-4.
import "./fonts.css"
import "./index.css"
import App from "./App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
