import { REVIEWABLE, STAGE_ORDER, type StageKey } from "@/content/steps"

/** Hash route for a game stage, e.g. "#/intake". The end screen is "#/thank-you". */
export const stageHash = (s: StageKey) => (s === "thanks" ? "#/thank-you" : `#/${s}`)

/** Navigate (adds a browser history entry, so Back works). */
export function gotoStage(s: StageKey) {
  if (window.location.hash !== stageHash(s)) window.location.hash = stageHash(s)
}

/** Parse the current hash into a stage, if it names one. */
export function hashStage(hash: string): StageKey | undefined {
  const h = hash.replace(/^#\/?/, "").toLowerCase()
  if (h === "thank-you") return "thanks"
  return (STAGE_ORDER as string[]).includes(h) ? (h as StageKey) : undefined
}

/** Which stage to show for a requested stage, given the player's current stage. */
export function resolveView(requested: StageKey | undefined, current: StageKey): { view: StageKey; review: boolean } {
  if (!requested || requested === current) return { view: current, review: false }
  const done = STAGE_ORDER.indexOf(requested) < STAGE_ORDER.indexOf(current)
  if (done && REVIEWABLE.includes(requested)) return { view: requested, review: true }
  // Future steps, the pre-test after submission, and the post-test are never reachable this way.
  return { view: current, review: false }
}

import { useEffect, useState } from "react"

/** Current location hash (without "#"), updated on hashchange. */
export function useHash() {
  const get = () => window.location.hash
  const [h, setH] = useState(get)
  useEffect(() => {
    const fn = () => setH(get())
    window.addEventListener("hashchange", fn)
    return () => window.removeEventListener("hashchange", fn)
  }, [])
  return h
}
