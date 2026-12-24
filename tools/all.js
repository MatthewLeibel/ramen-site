// The page with all the tools: each of them reads what was pasted, and the lanterns of those that can do something with it light up.
// A tap on one opens that tool with the same words in it (make.js hands them over inside this browser).

import { valueOf } from "../shelf/tools.js";
import { tablesIn } from "./grid.js";
import { planIn } from "./plan.js";
import { cardsIn } from "./cards.js";
import { pageIn } from "./run.js";

const many = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`, tryIt = (f, or) => { try { return f(); } catch (x) { console.warn(x); return or; } };
const DOES = { word: "Make a Word file", slides: "Make a PowerPoint", excel: "Make an Excel file", calendar: "Put it in my calendar", anki: "Make flash cards", run: "Run it" };
/** What an answer can become: { found: { excel: "1 table", … }, best } */
export function fits(text) {
  const page = tryIt(() => pageIn(text).page, null); if (page) return { found: { run: "1 page" }, best: "run" };
  const tables = tryIt(() => tablesIn(text), []).filter((t) => t.head[1] !== "What it says"), days = tryIt(() => planIn(text).days, []), cards = tryIt(() => cardsIn(text), { questions: [] }), talk = (text.match(/^\W*(?:slide|folie|diapositiva|diapositive)\s*\d+\b/gim) || []).length, found = { word: "", pdf: "", slides: "", docs: "", clean: "" };
  if (tables.length) found.excel = many(tables.length, "table"); if (days.length) found.calendar = many(days.length, days.every((d) => /^week/i.test(d.name)) ? "week" : "day"); if (cards.questions.length > 1) found.anki = many(cards.questions.length, "card");
  // two columns of words are something to learn, columns of numbers something to add up; a list with a word in bold before each line is only a list
  const words = tables.length === 1 && tables[0].head.length === 2 && !tables[0].rows.some((r) => valueOf(r[1]) != null), hours = days.reduce((n, d) => n + d.lines.filter((l) => l.from).length, 0);
  if (talk > 1) found.slides = `${talk} slides`;
  const best = talk > 1 ? "slides" : days.length > 1 || hours > 1 ? "calendar" : found.anki && (words || (!tables.length && cards.sure)) ? "anki" : tables.length ? "excel" : "word";
  return { found, best };
}

export default ({ root, $, $$, say, keep, mine, text }) => {
  const lamps = $$(".lamp", root), main = $("[data-do=go]"); let best = "word";
  const open = (a) => { if (text().trim() && (mine() || a.classList.contains("lit"))) try { sessionStorage.setItem("ramen-answer", text()); } catch { /* a window without storage: it opens with its example */ } location.href = a.href; };
  lamps.forEach((a) => { a.dataset.is = $("span", a).textContent; a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (a.dataset.to === "shelf" && mine() && text().trim()) keep(); else open(a); }); });
  return {
    read(t) { const none = !t.trim(); return { title: "", pages: 1, none: none ? "Paste an answer first." : "", ...(none ? { found: {}, best: "word" } : fits(t)) }; },
    draw(h) {
      best = h.best; main.textContent = DOES[best];
      for (const a of lamps) { const k = a.dataset.to, on = k in h.found || k === "shelf"; a.classList.toggle("lit", on); $("span", a).textContent = h.found[k] || (on || !(k in NONE) ? a.dataset.is : NONE[k]); }
    },
    piece() {}, press() {},
    DO: { go() { open(lamps.find((a) => a.dataset.to === best)); }, keep() { if (mine()) return void keep(); say("That is only the example. Paste an answer of your own first."); } },
  };
};
const NONE = { excel: "no table in it", calendar: "no days in it", anki: "no cards in it", run: "no code in it", word: "it is code", pdf: "it is code", slides: "it is code", docs: "it is code", clean: "it is code" };
