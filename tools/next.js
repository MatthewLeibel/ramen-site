// What comes after a file is saved or a chat is carried on: one card, once a visit, that says what RAMen does about the same trouble next
// time. make.js loads it the first time a button did its work on somebody's own words, never for the example. The X or Escape puts it
// away. Nothing about it is kept in the browser.

import { T } from "../assets/words.js";
const LIFE = window.LIFETIME_CHECKOUT, TRIAL = "https://buy.polar.sh/polar_cl_4XjWpI4B9lwVYviQ8ZYekEpPg0b4Ri4q6ptbb24iJTG";
const el = (tag, name, text) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; return e; };
const link = (name, text, href) => { const a = el("a", name, text); a.href = href; return a; };
/** The AI this page is about comes first: it wrote what was just saved */
const three = (page) => (/claude/i.test(page) ? ["Claude", "ChatGPT", "Gemini"] : /gemini/i.test(page) ? ["Gemini", "ChatGPT", "Claude"] : ["ChatGPT", "Claude", "Gemini"]);
/** kind: the page's data-make. A chat that got too long, facts on their way to another AI, or an answer that became a file */
const WORDS = {
  carry: () => [T("Next time, it happens by itself."), T("RAMen for Chrome saves your long chats while you write, and a new chat picks up where the old one ended.")],
  move: () => ["Next time, it happens by itself.", "RAMen gives ChatGPT, Claude and Gemini one memory. Tell one, and the others know it, too."],
  file: () => [T("{0} wrote it. {1} and {2} know nothing about it.", ...three(location.pathname)), T("RAMen gives all three one memory. Tell one, and the others know it, too.")],
};

export default function next(kind, calm) {
  if (document.querySelector(".nx")) return null;
  const [head, line] = (WORDS[kind] || WORDS.file)(), card = el("aside", "nx"), say = el("div", "nx-say"), does = el("div", "nx-do"), pic = new Image(), x = el("button", "nx-x");
  pic.src = new URL("bowl-s.jpg", import.meta.url).href; pic.alt = ""; pic.width = pic.height = 256; card.setAttribute("aria-label", "RAMen");
  say.append(el("h2", "", head), el("p", "", line)); does.append(link("btn primary", T("Try it free for 14 days"), TRIAL)); if (LIFE) does.append(link("nx-life", T("Or pay once, $49"), LIFE));
  x.type = "button"; x.setAttribute("aria-label", T("Close")); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  card.append(pic, say, does, el("p", "nx-small", T("After that $1.99 a month. Cancel before, and it costs nothing.")), x); document.body.append(card);
  const key = (e) => { if (e.key === "Escape") away(); };
  function away() { removeEventListener("keydown", key); card.classList.remove("in"); card.inert = true; setTimeout(() => card.remove(), calm ? 0 : 420); }
  x.addEventListener("click", away); addEventListener("keydown", key); card.getBoundingClientRect(); card.classList.add("in"); return card;
}
