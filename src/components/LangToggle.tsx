import { LANGS, setLang, useLang } from "@/i18n/lang"
import { useT } from "@/i18n"
import { cn } from "@/lib/utils"

/**
 * v1.10 VI | EN pill, top right of the top bar on every screen (Welcome included). Quiet on purpose:
 * small, outlined, no colour block. Switching keeps the game exactly where it is; only words change.
 */
export function LangToggle({ className }: { className?: string }) {
  const lang = useLang()
  const t = useT()
  return (
    <div role="group" aria-label={t.shell.lang.group} className={cn("lang-pill", className)} data-lang-toggle>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          aria-label={t.shell.lang[l]}
          title={t.shell.lang[l]}
          onClick={() => setLang(l)}
          data-lang={l}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
