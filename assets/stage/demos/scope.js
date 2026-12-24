// "Try a future": a sample plan for three weeks. Each button is a change RAMenScope could show; the cards hop to where they would land.
import { h, icon, ICON, small, hop } from "../demos.js";

const JOBS = { edit: ["Edit the harbor photos", "5 hours"], text: ["Write the gallery texts", "3 hours"], test: ["Test the booking page", "2 hours"], shoot: ["Shoot with Ana", "3 hours"], mail: ["Send the newsletter", "Due next Wednesday"], live: ["The portfolio goes live", "In two weeks"] };
const PLAN = {
  now: [{ edit: 0, text: 0, test: 0, shoot: 1, mail: 1, live: 2 }, [], "This is your plan as it is. Try a change."],
  "Take on a client": [{ edit: 0, text: 1, test: 1, shoot: 1, mail: 2, live: 2 }, ["mail", "live"], "Ten hours a week for a client push your own work back. The newsletter and the launch are at risk now."],
  "Move the launch a week": [{ edit: 0, text: 0, test: 1, shoot: 1, mail: 2, live: 2 }, [], "Everything fits, with room to spare."],
  "Keep Fridays free": [{ edit: 0, text: 0, test: 1, shoot: 1, mail: 1, live: 2 }, [], "The booking page moves to next week. Still in time for the newsletter."],
};
export default function (el, { still }) {
  const cards = Object.entries(JOBS).map(([id, [a, b]]) => h("div", { class: "s-job", "data-id": id }, h("span", { text: a }), h("small", { text: b }))), cols = ["This week", "Next week", "The week after"].map((t) => h("div", { class: "s-col" }, h("h4", { text: t }), h("div", {})));
  const say = h("p", { class: "s-say", role: "status" }), past = []; let at = "now", touched = false;
  const btns = Object.keys(PLAN).slice(1).map((k) => small(k, () => { touched = true; go(k); }, { pressed: false })), undo = small("Undo", () => { touched = true; back(); }, { icon: ICON.back });
  const show = (move) => { const [place, late, text] = PLAN[at], f = () => { for (const c of cards) { cols[place[c.dataset.id]].lastChild.append(c); c.classList.toggle("late", late.includes(c.dataset.id)); } }; move ? hop(cards, f, { still, gap: 70, up: 34 }) : f(); say.textContent = text; say.classList.toggle("bad", late.length > 0); btns.forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === at))); undo.disabled = !past.length; };
  const go = (k) => { if (k === at) return back(); past.push(at); at = k; show(true); }, back = () => { if (!past.length) return; at = past.pop(); show(true); };
  el.replaceChildren(h("div", { class: "d-scope" }, h("div", { class: "s-cols" }, cols), say, h("div", { class: "d-row" }, btns, undo))); show(false);
  if (!still) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); setTimeout(() => { if (touched) return; go("Take on a client"); setTimeout(() => { if (!touched) back(); }, 3600); }, 1100); } }, { threshold: .7 }); io.observe(el); }
}
