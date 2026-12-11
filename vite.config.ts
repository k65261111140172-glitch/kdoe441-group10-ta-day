import path from "node:path"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// base "./" = relative paths, so the same build works on the GitHub Pages
// sub-path (/kdoe441-group10-ta-day/) AND when index.html is opened from disk.
// viteSingleFile inlines all JS/CSS/fonts/images into index.html so the game
// runs offline (file://) — only config.js and sounds/ stay as separate files.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), viteSingleFile({ removeViteModuleLoader: true })],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
})
