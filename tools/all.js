// The page with all the tools: each of them reads what was pasted, and the lanterns of those that can do something with it light up.
// A tap on one opens that tool with the same words in it (make.js hands them over inside this browser).

import { T } from "../assets/words.js";
import { valueOf } from "../shelf/tools.js";
import { tablesIn } from "./grid.js";
import { planIn } from "./plan.js";
import { cardsIn } from "./cards.js";
import { pageIn } from "./run.js";

const many = (n, one, more) => (n === 1 ? one : more), tryIt = (f, or) => { try { return f(); } catch (x) { console.warn(x); return or; } };
const DOES = { word: T("Make a Word file"), slides: T("Make a PowerPoint"), excel: T("Make an Excel file"), calendar: T("Put it in my calendar"), anki: T("Make flash cards"), run: T("Run it") };
/** What an answer can become: { found: { excel: "1 table", … }, best } */
export function fits(text) {
  const page = tryIt(() => pageIn(text).page, null); if (page) return { found: { run: T("1 page") }, best: "run" };
  const tables = tryIt(() => tablesIn(text), []).filter((t) => !t.loose), days = tryIt(() => planIn(text).days, []), cards = tryIt(() => cardsIn(text), { questions: [] }), talk = (text.match(/^\W*(?:slide|folie|diapositiva|diapositive)\s*\d+\b/gim) || []).length, found = { word: "", pdf: "", slides: "", docs: "", clean: "" };
  if (tables.length) found.excel = many(tables.length, T("1 table"), T("{0} tables", tables.length)); if (days.length) found.calendar = days.every((d) => /^week/i.test(d.name)) ? many(days.length, T("1 week"), T("{0} weeks", days.length)) : many(days.length, T("1 day"), T("{0} days", days.length)); if (cards.questions.length > 1) found.anki = many(cards.questions.length, T("1 card"), T("{0} cards", cards.questions.length));
  // two columns of words are something to learn, columns of numbers something to add up; a list with a word in bold before each line is only a list
  const words = tables.length === 1 && tables[0].head.length === 2 && !tables[0].rows.some((r) => valueOf(r[1]) != null), hours = days.reduce((n, d) => n + d.lines.filter((l) => l.from).length, 0);
  if (talk > 1) found.slides = T("{0} slides", talk);
  const best = talk > 1 ? "slides" : days.length > 1 || hours > 1 || (hours && days[0].rep) ? "calendar" : found.anki && (words || (!tables.length && cards.sure)) ? "anki" : tables.length ? "excel" : "word";
  return { found, best };
}

export default ({ root, $, $$, say, keep, mine, text }) => {
  const lamps = $$(".lamp", root), main = $("[data-do=go]"); let best = "word";
  const open = (a) => { if (text().trim() && (mine() || a.classList.contains("lit"))) try { sessionStorage.setItem("ramen-answer", text()); } catch { /* a window without storage: it opens with its example */ } location.href = a.href; };
  lamps.forEach((a) => { a.dataset.is = $("span", a).textContent; a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (a.dataset.to === "shelf" && mine() && text().trim()) keep(); else open(a); }); });
  return {
    read(t) { const none = !t.trim(); return { title: "", pages: 1, none: none ? T("Paste an answer first.") : "", ...(none ? { found: {}, best: "word" } : fits(t)) }; },
    draw(h) {
      best = h.best; main.textContent = DOES[best];
      for (const a of lamps) { const k = a.dataset.to, on = k in h.found || k === "shelf"; a.classList.toggle("lit", on); $("span", a).textContent = h.found[k] || (on || !(k in NONE) ? a.dataset.is : NONE[k]); }
    },
    piece() {}, press() {},
    DO: { go() { open(lamps.find((a) => a.dataset.to === best)); }, keep() { if (mine()) return void keep(); say(T("That is only the example. Paste an answer of your own first.")); } },
  };
};
const CODE = T("it is code"), NONE = { excel: T("no table in it"), calendar: T("no days in it"), anki: T("no cards in it"), run: T("no code in it"), word: CODE, pdf: CODE, slides: CODE, docs: CODE, clean: CODE };
