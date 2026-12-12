import { useEffect } from "react"

// Unsaved choices inside a step, kept in sessionStorage so a reload in the middle
// of a step does not lose them. The finished step is saved in the session as before.

const key = (sid: string, step: string) => `taday.v1.draft.${step}.${sid}`

export function loadDraft<T>(sid: string | undefined, step: string): T | undefined {
  if (!sid) return undefined
  try {
    const raw = sessionStorage.getItem(key(sid, step))
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}

export function clearDraft(sid: string | undefined, step: string) {
  if (!sid) return
  try {
    sessionStorage.removeItem(key(sid, step))
  } catch {
    /* storage blocked */
  }
}

/** Save `value` while `active` (not in review, step not finished). */
export function useDraft(sid: string | undefined, step: string, value: unknown, active: boolean) {
  const json = JSON.stringify(value)
  useEffect(() => {
    if (!sid || !active) return
    try {
      sessionStorage.setItem(key(sid, step), json)
    } catch {
      /* storage blocked: the step still works */
    }
  }, [sid, step, json, active])
}
