// The page about Abeto (research/stage/pages_abeto.py): one tap copies the address where Abeto shows a lost code.
// The cards are export.js. People read this inside Instagram and TikTok, where the clipboard may be closed: then the old way.
import { T } from "../assets/words.js";

for (const b of document.querySelectorAll("[data-copy-it]")) b.addEventListener("click", async () => {
  const text = "https://" + b.previousElementSibling.textContent.trim();
  try { await navigator.clipboard.writeText(text); }
  catch { const x = document.createElement("textarea"); x.value = text; x.readOnly = true; x.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(x); x.select(); x.setSelectionRange(0, text.length); document.execCommand("copy"); x.remove(); }
  b.textContent = T("Copied"); clearTimeout(b.back); b.back = setTimeout(() => (b.textContent = T("Copy")), 2600);
});
