// The press page: a button that copies the sentence next to it (research/stage/pages_press.py)
import { T } from "../assets/words.js";
for (const b of document.querySelectorAll("[data-copy-text]")) b.addEventListener("click", async () => {
  const text = b.parentElement.querySelector("p").textContent;
  try { await navigator.clipboard.writeText(text); }
  catch { const x = document.createElement("textarea"); x.value = text; x.readOnly = true; x.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(x); x.select(); x.setSelectionRange(0, text.length); document.execCommand("copy"); x.remove(); }
  b.textContent = T("Copied"); clearTimeout(b.later); b.later = setTimeout(() => { b.textContent = T("Copy"); }, 2400);
});
