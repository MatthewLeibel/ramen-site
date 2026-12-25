// One memory, working: what is told on the left becomes a note, what is asked on the right goes through RAMen's own lookup.
import { h, icon, ICON, small } from "../demos.js";
import { findBest, oldestFirst } from "../real/search.js";
import { LANG, T } from "../../words.js";

const DAY = 864e5, now = Date.now(), n = (app, days, q, text = q) => ({ app, t: now - days * DAY, q, text, kind: "note" });
const NOTES = [n("Claude", 2, T("My dentist is Dr. Lindqvist, please remember")), n("Gemini", 9, T("Mia's birthday is March 14 and she loves ceramics")), n("ChatGPT", 16, T("I'm allergic to penicillin")), n("Claude", 30, T("We decided the portfolio goes live on Friday, not Monday")), n("Grok", 41, T("Our wifi router is behind the bookshelf in the hall")), n("ChatGPT", 58, T("Rent for the studio is $640, due on the 1st")), n("Claude", 75, T("I like short answers, and please no emojis"))];
const ASK = [T("Who is my dentist?"), T("When is Mia's birthday?"), T("What am I allergic to?"), T("Where is the wifi router?"), T("How much is the studio rent?")];
const day = (t) => { const d = Math.round((now - t) / DAY); return d < 1 ? T("just now") : new Date(t).toLocaleDateString(LANG === "en" ? "en-US" : LANG, d < 7 ? { weekday: "long" } : { month: "long", day: "numeric" }); };

// RAMen's own lookup knows how English words belong together. In another language the words themselves have to do: what both texts share, and rare words count more
const parts = (t) => { const out = new Set(); for (const w of t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").match(/[\p{L}\d]+/gu) || []) { if (/[\u2e80-\uffef]/.test(w)) for (let i = 0; i < w.length - 1; i++) out.add(w.slice(i, i + 2)); else if (w.length > 2) out.add(w.slice(0, 5)); } return out; };
export function near(q, notes) {
  const all = notes.map((x) => parts(x.text)), ask = [...parts(q)], worth = (p) => { const n = all.filter((s) => s.has(p)).length; return n ? Math.log((all.length + 1) / n) : 0; };
  const list = notes.map((x, i) => ({ x, s: ask.reduce((k, p) => k + (all[i].has(p) ? worth(p) : 0), 0) })).sort((a, b) => b.s - a.s); return list.filter((e) => e.s > .9 && e.s >= list[0].s * .6).slice(0, 2).map((e) => e.x);
}

export default function (el, { still }) {
  const notes = [...NOTES], pile = h("ul", { class: "m-pile", "aria-label": T("Your notes in RAMen") }), out = h("div", { class: "m-out", role: "status" });
  const tell = h("input", { type: "text", "aria-label": T("Tell one AI something about you"), placeholder: T("Tell it something about you…"), maxlength: 160 }), ask = h("input", { type: "text", "aria-label": T("Ask another AI"), placeholder: T("Ask about any of it…"), maxlength: 160 });
  // the newest ones, and always those that were just found
  const some = (hit) => { const n = innerWidth < 700 ? 4 : 7, keep = new Set(hit); for (const x of notes) if (keep.size < n) keep.add(x); return notes.filter((x) => keep.has(x)); };
  const draw = (hit = [], fresh) => pile.replaceChildren(...some(hit).map((x) => { const li = h("li", { class: hit.includes(x) ? "hit" : hit.length ? "faint" : "" }, h("span", { text: x.q }), h("small", { text: `${x.app}, ${day(x.t)}` })); if (x === fresh && !still) li.animate([{ transform: "translate(-60px, -30px) rotate(-8deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.2,1.3,.35,1)" }); return li; }));
  const find = (q) => {
    if (!q.trim()) return; const hit = LANG === "en" ? findBest(q, notes, 2, (x) => x.text, .6) : near(q, notes); ask.value = q; draw(hit);
    out.replaceChildren(...(hit.length ? [h("p", { class: "m-got", text: T("RAMen hands it over") }), ...oldestFirst(hit).map((x) => h("blockquote", {}, `“${x.q}”`, h("small", { text: T("Your words, {0}, {1}", x.app, day(x.t)) })))] : [h("p", { class: "m-got", text: T("Nothing about that yet") }), h("p", { class: "m-no", text: T("Tell the AI on the left, then ask again.") })]));
    if (!still) out.animate([{ transform: "translateY(12px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "ease-out" });
  };
  const keep = () => { const v = tell.value.trim(); if (!v) return; const x = { app: "Claude", t: Date.now(), q: v, text: v, kind: "note" }; notes.unshift(x); tell.value = ""; draw([], x); ask.focus({ preventScroll: true }); ask.placeholder = T("Now ask about it here…"); ask.value = ""; out.replaceChildren(h("p", { class: "m-no", text: T("Kept. Now ask the other AI.") })); };
  const line = (input, go, label) => h("form", { class: "d-send line1", onsubmit: (e) => { e.preventDefault(); go(); } }, input, h("button", { class: "d-go", "aria-label": label }, icon(ICON.send)));
  el.replaceChildren(h("div", { class: "d-mem" },
    h("section", { class: "m-a" }, h("h3", { text: T("Tell Claude") }), line(tell, keep, T("Tell it")), pile),
    h("section", { class: "m-b" }, h("h3", { text: T("Ask ChatGPT") }), line(ask, () => find(ask.value), T("Ask")), h("div", { class: "m-chips" }, ASK.map((q) => small(q, () => find(q)))), out)));
  draw(); find(ASK[0]);
}
