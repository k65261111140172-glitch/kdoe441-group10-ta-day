import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
// Baloo 2 (headings, buttons, numbers), Be Vietnam Pro (body, dialogue, CVs) and JetBrains Mono (Boolean strings).
// fonts.css self-hosts their latin, latin-ext and vietnamese subsets from @fontsource (no Google Fonts request).
import "./fonts.css"
import "./index.css"
import App from "./App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
