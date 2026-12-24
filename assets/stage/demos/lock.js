// Detail Lock, working: the messages on the left go through RAMen's own detail finder, the answer on the right through its own checker,
// at every key press.
import { h, icon, ICON, small, hop } from "../demos.js";
import { emptyLedger, addMessage, ordered } from "../real/ledger.js";
import { check } from "../real/checker.js";

const CHAT = ["Plan three days in Lisbon for 5 people in May. The budget is $900.", "My sister Mia uses a wheelchair, so no stairs. Use 24-hour times.", "Leo is coming too, so make it 6 people now."];
const ANSWER = "Lisbon in May, for 6 people\n\nDay 1: Check in at 15:00, then sunset by the river.\nDay 2: Take the stairs up to the castle, dinner in Alfama at 7 pm.\nDay 3: Belem by tram, home on the 18:20 flight.\n\nBudget: $1,150";
const FIXED = "Lisbon in May, for 6 people\n\nDay 1: Check in at 15:00, then sunset by the river.\nDay 2: Take the lift up to the castle, dinner in Alfama at 19:00.\nDay 3: Belem by tram, home on the 18:20 flight.\n\nBudget: $860";
const SAY = { number: "Number", dates: "Date", deadline: "Date", time: "Time", exclude: "Leave out", include: "Keep in", format: "Format", name: "Name", rule: "Rule", fact: "Fact", audience: "For", decision: "Decided" };

export default function (el, { still }) {
  let led = emptyLedger(), said = [];
  const chat = h("div", { class: "d-chat", role: "log", "aria-label": "Your messages" }), list = h("ul", { class: "d-list" }), count = h("b"), box = h("textarea", { rows: 2, "aria-label": "Write a message with details of your own", placeholder: "Add a message of your own…" }), verdict = h("div", { class: "d-flags", role: "status" });
  const answer = h("textarea", { class: "d-answer", "aria-label": "The AI's answer. Change it and see what Detail Lock says", spellcheck: "false" }); answer.value = ANSWER;
  const again = (fresh) => {
    const items = ordered(led), old = new Map([...list.children].map((c) => [c.dataset.id, c]));
    const { flags } = check(items, answer.value, { request: said[said.length - 1] || "" }), bad = new Map(flags.map((f) => [f.id, f]));
    hop([...list.children], () => list.replaceChildren(...items.map((i) => { const f = bad.get(i.id), li = h("li", { class: f ? "bad" : "", "data-id": i.id }, h("span", { class: "d-k", text: SAY[i.kind] || "Rule" }), h("span", { class: "d-t", text: i.text }), i.was ? h("small", { text: `was: ${i.was}` }) : null); if (!old.has(String(i.id)) && fresh && !still) li.animate([{ transform: "translateX(-26px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,1.3,.35,1)" }); return li; })), { still });
    count.textContent = items.length === 1 ? "1 detail" : `${items.length} details`;
    verdict.className = `d-flags ${flags.length ? "bad" : "good"}`;
    verdict.replaceChildren(...(flags.length ? [h("strong", {}, icon(ICON.flag, 18), flags.length === 1 ? "This answer drops 1 detail" : `This answer drops ${flags.length} details`), h("ul", {}, flags.map((f) => h("li", { text: `It ${say(f.why)}` })))] : [h("strong", {}, icon(ICON.check, 18), "Nothing dropped")]));
  };
  const say = (w) => (/^(says|mentions|uses|names|leaves|has)\b/.test(w) ? w : /^(no|not) /.test(w) ? `has ${w}`.replace("has not", "is not") : `has ${w}`);
  const send = (t) => { if (!t.trim()) return; said.push(t.trim()); const b = h("p", { text: t.trim() }); chat.append(b); if (!still) b.animate([{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-out" }); chat.scrollTop = chat.scrollHeight; addMessage(led, t.trim()); again(true); };
  const go = () => { send(box.value); box.value = ""; };
  box.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); } });
  answer.addEventListener("input", () => again());
  const fix = small("Fix the answer", () => { const v = answer.value === FIXED ? ANSWER : FIXED; answer.value = v; fix.lastChild.textContent = v === FIXED ? "Break it again" : "Fix the answer"; again(); });
  el.replaceChildren(h("div", { class: "d-lock" },
    h("section", {}, h("h3", { text: "You write" }), chat, h("form", { class: "d-send", onsubmit: (e) => { e.preventDefault(); go(); } }, box, h("button", { class: "d-go", "aria-label": "Send" }, icon(ICON.send)))),
    h("section", { class: "mid" }, h("h3", {}, "It keeps ", count), list),
    h("section", {}, h("h3", {}, "It checks answers", fix), answer, verdict)));
  CHAT.forEach((t) => { said.push(t); chat.append(h("p", { text: t })); addMessage(led, t); }); again();
}
