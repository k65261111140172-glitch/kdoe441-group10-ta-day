import { getLang, useLang } from "./lang"
import * as shell from "./ui/shell"
import * as start from "./ui/start"
import * as intake from "./ui/intake"
import * as sourcing from "./ui/sourcing"
import * as screening from "./ui/screening"
import * as phone from "./ui/phone"
import * as crisis from "./ui/crisis"
import * as offer from "./ui/offer"
import * as report from "./ui/report"
import * as pages from "./ui/pages"

/**
 * All interface strings, one dictionary file per area of the game (src/i18n/ui/*.ts). Content
 * (missions, options, letters) lives in src/content/*.ts (Vietnamese) and src/content/en/*.ts.
 */
export const DICT_VI = { shell: shell.vi, start: start.vi, intake: intake.vi, sourcing: sourcing.vi, screening: screening.vi, phone: phone.vi, crisis: crisis.vi, offer: offer.vi, report: report.vi, pages: pages.vi }
export const DICT_EN: typeof DICT_VI = { shell: shell.en, start: start.en, intake: intake.en, sourcing: sourcing.en, screening: screening.en, phone: phone.en, crisis: crisis.en, offer: offer.en, report: report.en, pages: pages.en }
export type Dict = typeof DICT_VI

/** The dictionary of the language on screen; re-renders the component when the language changes. */
export function useT(): Dict {
  return useLang() === "en" ? DICT_EN : DICT_VI
}

/** Same, outside React (event handlers, toasts, lib code). Call it when the text is needed, not at module load. */
export const tr = (): Dict => (getLang() === "en" ? DICT_EN : DICT_VI)

export { getLang, setLang, useLang } from "./lang"
export type { Lang } from "./lang"
