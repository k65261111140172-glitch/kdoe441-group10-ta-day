import { useSyncExternalStore } from "react"

/**
 * v1.10 interface language. One game, two languages: the VI | EN pill in the top bar switches every
 * visible string at once. Scoring, ids and the results payload never depend on it.
 *
 * Order of precedence when the page opens: `?lang=en|vi` in the URL, then the choice saved on this
 * device (localStorage), then Vietnamese.
 */
export type Lang = "vi" | "en"
export const LANGS: Lang[] = ["vi", "en"]

const KEY = "taday.v1.lang"
const TITLES: Record<Lang, string> = {
  vi: "TA Day-in-Life: Một ngày làm TA Executive",
  en: "TA Day-in-Life: A day as a TA Executive",
}

const isLang = (v: unknown): v is Lang => v === "vi" || v === "en"

function fromUrl(): Lang | undefined {
  try {
    const v = new URLSearchParams(window.location.search).get("lang")
    return isLang(v) ? v : undefined
  } catch {
    return undefined
  }
}

function fromStorage(): Lang | undefined {
  try {
    const v = localStorage.getItem(KEY)
    return isLang(v) ? v : undefined
  } catch {
    return undefined
  }
}

function save(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    /* private mode or blocked storage: the choice lasts until the tab closes */
  }
}

function applyToDocument(lang: Lang) {
  if (typeof document === "undefined") return
  document.documentElement.lang = lang
  document.title = TITLES[lang]
}

const initial = typeof window === "undefined" ? "vi" : (fromUrl() ?? fromStorage() ?? "vi")
let current: Lang = initial
if (typeof window !== "undefined") {
  if (fromUrl()) save(current)
  applyToDocument(current)
}

const listeners = new Set<() => void>()

export const getLang = (): Lang => current

export function setLang(lang: Lang) {
  if (lang === current) return
  current = lang
  save(lang)
  applyToDocument(lang)
  // keep a `?lang=` in the address in step with the pill, so a reload opens the language on screen
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", lang)
      window.history.replaceState(window.history.state, "", url)
    }
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** The current language; re-renders the caller when it changes. */
export const useLang = (): Lang => useSyncExternalStore(subscribe, getLang, getLang)
