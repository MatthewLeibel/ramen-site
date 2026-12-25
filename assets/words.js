// The words of a page in its own language. A page that is not English brings them along (research/stage/tongue.py puts them in,
// <script type="application/json" id="words">); an English page brings none, and then every text stays as it is written here.
let words = {}; try { words = JSON.parse(document.getElementById("words").textContent); } catch { /* an English page, or no page at all */ }
export const LANG = (typeof document !== "undefined" && document.documentElement.lang) || "en";
/** T("Saved {0}.", name) */
export const T = (text, ...v) => (words[text] ?? text).replace(/\{(\d)\}/g, (_, i) => v[i]);
