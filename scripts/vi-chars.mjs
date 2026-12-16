// Vietnamese letters with diacritics (both cases). Shared by scan-vi.mjs and check-i18n.mjs.
const LOWER = "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ"
export const VI_RE = new RegExp(`[${LOWER}${LOWER.toUpperCase()}]`, "u")
export const hasVi = (s) => typeof s === "string" && VI_RE.test(s.normalize("NFC"))
