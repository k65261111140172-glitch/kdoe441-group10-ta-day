import type { Widen } from "@/i18n/localized"
import type { MYTHS_VI } from "../myths"

// English text of src/content/myths.ts. Same {placeholders} and fact keys.

export const MYTHS: Widen<typeof MYTHS_VI> = [
  {
    myth: "TA only posts job ads and screens CVs.",
    reality: "Today you ran an intake, used {channels} channels, screened 6 CVs, did a phone screen, handled 2 incidents and negotiated an offer.",
    fact: "connector",
  },
  {
    myth: "A high ATS score means the best candidate.",
    reality: "{plainName} scored only {plainAts}% but met every must-have; {buzzName} scored {buzzAts}% but had no IELTS.",
    fact: "atsReference",
  },
  {
    myth: "Once there is an offer, the job is done.",
    reality: "You have to weigh the band, competing offers and what the candidate cares about. Today: {offerResult}.",
    fact: "offersDeclined",
  },
]
