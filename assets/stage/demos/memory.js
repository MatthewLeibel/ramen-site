// One memory, working: what is told on the left becomes a note, what is asked on the right goes through RAMen's own lookup.
import { h, icon, ICON, small } from "../demos.js";
import { findBest, oldestFirst } from "../real/search.js";

const DAY = 864e5, now = Date.now(), n = (app, days, q, text = q) => ({ app, t: now - days * DAY, q, text, kind: "note" });
const NOTES = [n("Claude", 2, "My dentist is Dr. Lindqvist, please remember"), n("Gemini", 9, "Mia's birthday is March 14 and she loves ceramics"), n("ChatGPT", 16, "I'm allergic to penicillin"), n("Claude", 30, "We decided the portfolio goes live on Friday, not Monday"), n("Grok", 41, "Our wifi router is behind the bookshelf in the hall"), n("ChatGPT", 58, "Rent for the studio is $640, due on the 1st"), n("Claude", 75, "I like short answers, and please no emojis")];
const ASK = ["Who is my dentist?", "When is Mia's birthday?", "What am I allergic to?", "Where is the wifi router?", "How much is the studio rent?"];
const day = (t) => { const d = Math.round((now - t) / DAY); return d < 1 ? "just now" : new Date(t).toLocaleDateString("en-US", d < 7 ? { weekday: "long" } : { month: "long", day: "numeric" }); };

export default function (el, { still }) {
  const notes = [...NOTES], pile = h("ul", { class: "m-pile", "aria-label": "Your notes in RAMen" }), out = h("div", { class: "m-out", role: "status" });
  const tell = h("input", { type: "text", "aria-label": "Tell one AI something about you", placeholder: "Tell it something about you…", maxlength: 160 }), ask = h("input", { type: "text", "aria-label": "Ask another AI", placeholder: "Ask about any of it…", maxlength: 160 });
  // the newest ones, and always those that were just found
  const some = (hit) => { const n = innerWidth < 700 ? 4 : 7, keep = new Set(hit); for (const x of notes) if (keep.size < n) keep.add(x); return notes.filter((x) => keep.has(x)); };
  const draw = (hit = [], fresh) => pile.replaceChildren(...some(hit).map((x) => { const li = h("li", { class: hit.includes(x) ? "hit" : hit.length ? "faint" : "" }, h("span", { text: x.q }), h("small", { text: `${x.app}, ${day(x.t)}` })); if (x === fresh && !still) li.animate([{ transform: "translate(-60px, -30px) rotate(-8deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.2,1.3,.35,1)" }); return li; }));
  const find = (q) => {
    if (!q.trim()) return; const hit = findBest(q, notes, 2, (x) => x.text, .6); ask.value = q; draw(hit);
    out.replaceChildren(...(hit.length ? [h("p", { class: "m-got", text: "RAMen hands it over" }), ...oldestFirst(hit).map((x) => h("blockquote", {}, `“${x.q}”`, h("small", { text: `Your words, ${x.app}, ${day(x.t)}` })))] : [h("p", { class: "m-got", text: "Nothing about that yet" }), h("p", { class: "m-no", text: "Tell the AI on the left, then ask again." })]));
    if (!still) out.animate([{ transform: "translateY(12px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "ease-out" });
  };
  const keep = () => { const v = tell.value.trim(); if (!v) return; const x = { app: "Claude", t: Date.now(), q: v, text: v, kind: "note" }; notes.unshift(x); tell.value = ""; draw([], x); ask.focus({ preventScroll: true }); ask.placeholder = "Now ask about it here…"; ask.value = ""; out.replaceChildren(h("p", { class: "m-no", text: "Kept. Now ask the other AI." })); };
  const line = (input, go, label) => h("form", { class: "d-send line1", onsubmit: (e) => { e.preventDefault(); go(); } }, input, h("button", { class: "d-go", "aria-label": label }, icon(ICON.send)));
  el.replaceChildren(h("div", { class: "d-mem" },
    h("section", { class: "m-a" }, h("h3", { text: "Tell Claude" }), line(tell, keep, "Tell it"), pile),
    h("section", { class: "m-b" }, h("h3", { text: "Ask ChatGPT" }), line(ask, () => find(ask.value), "Ask"), h("div", { class: "m-chips" }, ASK.map((q) => small(q, () => find(q)))), out)));
  draw(); find(ASK[0]);
}
