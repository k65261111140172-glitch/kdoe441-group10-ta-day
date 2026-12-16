import { getLang } from "./lang"

/** Locale for Intl / toLocaleString in the language on screen ("vi-VN" or "en-US"). */
export const locale = () => (getLang() === "en" ? "en-US" : "vi-VN")

/** 18000000 → "18.000.000" (vi) or "18,000,000" (en). */
export const formatNumber = (n: number, opts?: Intl.NumberFormatOptions) => n.toLocaleString(locale(), opts)
