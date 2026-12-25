// The prompts for the year: which AI to ask, one tap to ask it, and a copy at hand. ChatGPT and Claude open with the words already in their
// box (chatgpt.com/?q=, claude.ai/new?q=); Gemini has no such address, so there the copy does it. Nothing is sent anywhere from here.

import { copy } from "../shelf/ui.js";
import { T } from "../assets/words.js";

const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const AIS = { chatgpt: ["ChatGPT", (q) => `https://chatgpt.com/?q=${q}`], claude: ["Claude", (q) => `https://claude.ai/new?q=${q}`], gemini: ["Gemini", () => "https://gemini.google.com/app"], copilot: ["Copilot", () => "https://m365.cloud.microsoft/chat"] };
let ai = document.querySelector("[data-ai]:not(button)")?.dataset.ai || "chatgpt";          // the pages for one AI say which: claude-wrapped, gemini-wrapped, copilot-wrapped
const all = $$(".slip").filter((s) => s.querySelector("pre")), slips = all.filter((s) => s.querySelector("[data-ask]")), words = (slip) => slip.querySelector("pre").textContent;

function choose(k) {
  ai = k; $$(".pr-ai button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ai === k)));
  for (const s of slips) { const a = s.querySelector("[data-ask]"), of = AIS[k === "claude" && "paints" in a.dataset ? "chatgpt" : k]; a.href = of[1](encodeURIComponent(words(s))); a.textContent = T("Ask {0}", of[0]); s.querySelector(".pr-said").hidden = true; }
}
const say = (slip, text) => { const p = slip.querySelector(".pr-said"); p.textContent = text; p.hidden = false; };

for (const s of all) {
  const a = s.querySelector("[data-ask]"), c = s.querySelector(".pr-copy"), of = s.querySelector(".words-of"), pre = of.querySelector("pre");
  if (!a) { const b = s.querySelector("[data-copy]"); b.addEventListener("click", async () => { await copy(words(s)); say(s, T("Copied. Paste it into {0}.", b.dataset.copy)); }); }
  else c.hidden = false;
  if (a) c.addEventListener("click", async () => { await copy(words(s)); say(s, T("Copied. Paste it into {0}.", AIS[ai][0])); });
  if (a) a.addEventListener("click", () => { copy(words(s)); say(s, a.href.includes("?q=") ? T("The words are in the box: press send. Is it empty? Then paste, they are copied, too.") : T("Copied. Paste it into {0}.", AIS[ai][0])); });
  // a long prompt shows its first lines; a tap opens it
  const more = document.createElement("button"); more.type = "button"; more.className = "pr-more"; more.textContent = T("Read it all"); more.setAttribute("aria-expanded", "false"); more.hidden = true; of.append(more);
  const fits = () => { if (!of.classList.contains("all")) more.hidden = pre.scrollHeight <= pre.clientHeight + 4; };
  more.addEventListener("click", () => { of.classList.add("all"); more.hidden = true; pre.tabIndex = -1; pre.focus({ preventScroll: true }); });
  new ResizeObserver(fits).observe(pre); fits();
}
const row = document.querySelector(".pr-ai"); if (row) row.hidden = false; if (row) row.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) choose(b.dataset.ai); });
window.ramenPrompts = { choose, get ai() { return ai; } };
