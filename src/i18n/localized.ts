import { getLang } from "./lang"

/**
 * The English mirror of a Vietnamese content value: same shape, same ids, same numbers, only the
 * strings may differ. Numbers and booleans keep their exact types, so a changed score in an English
 * file is a type error; ids are checked by scripts/check-i18n.mjs.
 */
export type Widen<T> = T extends string
  ? string
  : T extends (...a: infer A) => infer R
    ? (...a: A) => Widen<R>
    : T extends object
      ? { [K in keyof T]: Widen<T[K]> }
      : T

/**
 * One exported content value for both languages. Every read goes to the object of the language on
 * screen at that moment, so `CHANNELS.map(...)` inside a render always shows the current language
 * and existing imports keep working unchanged. Read it during render, never copy it into a
 * module-level constant (use `derived` for values computed from content).
 */
export function localized<T extends object>(vi: T, en: Widen<T>): T {
  const pick = (): T => (getLang() === "en" ? (en as T) : vi)
  return new Proxy(vi, {
    get: (_t, k) => Reflect.get(pick(), k),
    has: (_t, k) => Reflect.has(pick(), k),
    ownKeys: () => Reflect.ownKeys(pick()),
    getOwnPropertyDescriptor: (_t, k) => Reflect.getOwnPropertyDescriptor(pick(), k),
  })
}

/** A content function (a letter, an email) in both languages, picked at call time. */
export function localizedFn<A extends unknown[], R>(vi: (...a: A) => R, en: (...a: A) => Widen<R>): (...a: A) => R {
  return (...a: A) => (getLang() === "en" ? (en(...a) as R) : vi(...a))
}

/** A module-level value computed from content (a lookup table, a sorted list), built once per language. */
export function derived<S extends object, T extends object>(vi: S, en: Widen<S>, build: (src: S) => T): T {
  return localized(build(vi), build(en as S) as Widen<T>)
}

