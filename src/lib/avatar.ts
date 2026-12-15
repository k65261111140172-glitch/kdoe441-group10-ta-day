import { Avatar, Style } from "@dicebear/core"
import notionists from "@dicebear/styles/notionists.json"
import initials from "@dicebear/styles/initials.json"

// Only CC0 styles: "notionists" for characters, "initials" for the ATS list.
const notionistsStyle = new Style(notionists as never)
const initialsStyle = new Style(initials as never)
const cache = new Map<string, string>()

// v1.8: no blue or cyan. "teal" is now a light lilac, "amber" a light butter (key names kept for the callers)
const BG = { teal: "e9e1ff", amber: "ffefc2" } as const

export function characterAvatar(seed: string, bg: "teal" | "amber" = "teal"): string {
  const key = `n:${seed}:${bg}`
  if (!cache.has(key)) {
    cache.set(key, new Avatar(notionistsStyle, { seed, size: 96, backgroundColor: BG[bg] } as never).toDataUri())
  }
  return cache.get(key)!
}

export function initialsAvatar(name: string): string {
  const key = `i:${name}`
  if (!cache.has(key)) {
    // use the last two words of a Vietnamese name, e.g. "Minh Anh" → "MA"
    const parts = name.trim().split(/\s+/)
    const seed = parts.slice(-2).join(" ")
    cache.set(
      key,
      new Avatar(initialsStyle, { seed, size: 64, backgroundColor: "0f766e", fontWeight: 600 } as never).toDataUri(),
    )
  }
  return cache.get(key)!
}
