// TA Day-in-Life settings that are bundled into the build.

/** Shown in the results payload ("appVersion"). Bump with each release. */
export const APP_VERSION = "1.10.1"

/**
 * Google Apps Script web app that adds one row per finished game to the team's Google Sheet
 * (before/after results). It is a public "append a row" URL, not a key. Rows are sent as text/plain
 * so the browser skips the CORS preflight; the sheet ignores a sessionId it already has.
 * Leave "" to turn sending off (results then stay on the device and in the admin CSV).
 */
export const RESULTS_ENDPOINT = "https://script.google.com/macros/s/AKfycbzC-drnvSuM5-5B_LTFDLSiEJZCF5Cy69jD1gJs0roo78PLsqh4bV2tF-N8EsqaJHc/exec"

/** The older Google Form connection (public/config.js). Kept in the code but switched off. */
export const FORM_ENABLED = false
