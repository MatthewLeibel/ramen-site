// "How to see your ChatGPT Wrapped" (research/stage/pages_see.py): one tap copies the sentence next to it. The cards are export.js.
import { T } from "../assets/words.js";

for (const b of document.querySelectorAll("[data-copy-line]")) b.addEventListener("click", async () => {
  const text = b.previousElementSibling.textContent.trim();
  try { await navigator.clipboard.writeText(text); }
  catch { const x = document.createElement("textarea"); x.value = text; x.readOnly = true; x.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(x); x.select(); x.setSelectionRange(0, text.length); document.execCommand("copy"); x.remove(); }
  b.textContent = T("Copied"); clearTimeout(b.back); b.back = setTimeout(() => (b.textContent = T("Copy")), 2600);
});
