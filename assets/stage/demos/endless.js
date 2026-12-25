// A long chat that is saved and goes on somewhere else. The two numbers are measured: an 80-message chat, 48 questions about it in fresh
// chats, Claude Sonnet 5.5 (how-it-works.html#endless).
import { h, icon, ICON, small, wait } from "../demos.js";
import { LANG, T } from "../../words.js";

const TALK = [["me", T("Can you help me plan the team offsite in March?")], ["ai", T("Of course. How many people, how many days, and what's the budget?")], ["me", T("12 people, two days, $4,000.")], ["ai", T("Got it. Here are three places within two hours of you.")], ["me", T("The lake house looks best. No early start, half of them come by train.")], ["ai", T("Then day one begins at 11:00, after the 10:38 arrives.")], ["me", T("Good. Vegetarian food for four of them.")], ["ai", T("Noted. I'll ask the kitchen for a second menu.")], ["me", T("Two more are joining. So 14 now.")], ["ai", T("14 it is. The lake house has room for 16.")], ["me", T("Write the invitation. Friendly, short.")], ["ai", T("Here's a draft: “We're off to the lake! Two days, good food, no slides.”")], ["me", T("Love it. Leave out the word team.")], ["ai", T("Done. Shall I list what's still open?")]];
const KEPT = [[T("Where it stands"), T("Lake house chosen, invitation written")], [T("Numbers"), T("14 people (was 12), $4,000, two days in March")], [T("Decided"), T("Start at 11:00, second menu for four vegetarians")], [T("Still open"), T("Book the lake house, send the invitation")], [T("Draft"), T("“We're off to the lake! Two days, good food, no slides.”")]];
export default function (el, { still }) {
  const n = h("b", { class: "e-n" }), note = h("span"), log = h("div", { class: "e-log", tabindex: 0, role: "log", "aria-label": T("A long chat") }), bar = h("i"), title = h("h3"), foot = h("div", { class: "d-row" }); let from = 32539;
  const count = (to) => { if (still) { n.textContent = to.toLocaleString(LANG === "en" ? "en-US" : LANG); from = to; return; } const a = from, t0 = performance.now(); from = to; const f = (t) => { const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 3; n.textContent = Math.round(a + (to - a) * e).toLocaleString(LANG === "en" ? "en-US" : LANG); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  const bub = (who, text) => h("p", { class: `e-${who}`, text });
  const meter = (v) => { count(v); bar.style.setProperty("--k", v / 32539); };
  function long() { title.textContent = T("A long chat in Claude"); note.textContent = T("tokens read again for every answer"); log.className = "e-log"; log.replaceChildren(...TALK.map(([w, t]) => bub(w, t))); log.scrollTop = log.scrollHeight; meter(32539); foot.replaceChildren(small(T("Save this chat to RAMen"), save, { main: true })); }
  async function save() {
    foot.replaceChildren(); if (!still) { const a = [...log.children]; a.reverse().forEach((p, i) => p.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${40 + i * 8}px) scale(.5)`, opacity: 0 }], { duration: 360, delay: i * 28, easing: "ease-in", fill: "forwards" })); await wait(700); }
    title.textContent = T("Saved"); note.textContent = T("tokens to go on from it"); log.className = "e-log kept"; log.replaceChildren(h("dl", {}, KEPT.map(([k, v]) => h("div", {}, h("dt", { text: k }), h("dd", { text: v }))))); if (!still) [...log.querySelectorAll("dl > div")].forEach((d, i) => d.animate([{ transform: "translateY(18px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, delay: i * 70, easing: "cubic-bezier(.2,1.2,.35,1)", fill: "backwards" }));
    meter(5478); foot.replaceChildren(small(T("Go on in ChatGPT"), on, { main: true }), small(T("Back to the long chat"), long));
  }
  async function on() {
    title.textContent = T("A fresh chat in ChatGPT"); log.className = "e-log"; foot.replaceChildren(small(T("Start over"), long, { icon: ICON.again })); log.replaceChildren(bub("me", T("Continue my RAMen chat “team offsite”. How many people are coming now, and what was it before?"))); if (!still) await wait(800);
    const p = bub("ai", T("14 people now. It was 12 before. Still open: book the lake house, and send the invitation.")); log.append(p); if (!still) p.animate([{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "ease-out" });
  }
  el.replaceChildren(h("div", { class: "d-end" }, h("div", { class: "e-left" }, title, log, foot), h("div", { class: "e-right" }, n, note, h("div", { class: "e-bar" }, bar), h("small", { text: T("Measured: an 80-message chat, then 48 questions about it. All 48 answers right both ways.") })))); long();
}
