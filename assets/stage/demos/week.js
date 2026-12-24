// "Your week, honestly": how many hours the work of each day needs against the hours that are free, the way RAMen Bowl says it.
import { h, icon, ICON, small, hop } from "../demos.js";

const DAYS = [["Mon", 5], ["Tue", 4], ["Wed", 6], ["Thu", 5], ["Fri", 6]];
const WORK = [["Quote for Nora and Theo", 2, 0], ["Dentist, 15:00", 1, 1], ["Edit the harbor photos", 5, 4], ["Write the gallery texts", 3, 4], ["Test the booking page", 2, 4], ["Portfolio goes live", 2, 4], ["Pack for Lisbon", 1, 3]];
const FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], hours = (x) => (x === 1 ? "1 hour" : `${x} hours`);

export default function (el, { still }) {
  const jobs = WORK.map(([name, need, day], id) => ({ id, name, need, day, fixed: /Dentist|live/.test(name) })); let held = null;
  const say = h("p", { class: "w-say", role: "status" }), cols = DAYS.map(([d, free], k) => h("div", { class: "w-day", "data-day": k, onclick: () => held && place(held, k) }, h("header", {}, h("b", { text: d }), h("span")), h("div", { class: "w-bar" }, h("i")), h("div", { class: "w-list" })));
  const cards = jobs.map((j) => { const b = h("button", { type: "button", class: `w-job ${j.fixed ? "fixed" : ""}`, title: j.fixed ? "This one has a fixed day" : "Drag it to another day, or tap it and tap a day" }, h("span", { text: j.name }), h("small", { text: `${j.need} h` })); j.el = b; b.addEventListener("pointerdown", (e) => grab(e, j)); b.addEventListener("click", (e) => { e.stopPropagation(); if (j.moved) { j.moved = false; return; } if (j.fixed) return; held = held === j ? null : j; mark(); }); b.addEventListener("keydown", (e) => { const s = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (s && !j.fixed) { e.preventDefault(); place(j, Math.max(0, Math.min(4, j.day + s))); b.focus(); } }); return b; });
  const mark = () => { for (const j of jobs) j.el.classList.toggle("held", j === held); el.classList.toggle("holding", !!held); };
  const load = (k) => jobs.filter((j) => j.day === k).reduce((a, j) => a + j.need, 0);
  function tell() {
    const over = DAYS.map(([, free], k) => [k, load(k), free]).filter(([, need, free]) => need > free);
    cols.forEach((c, k) => { const need = load(k), free = DAYS[k][1]; c.classList.toggle("over", need > free); c.querySelector("header span").textContent = `${need} of ${free} h`; c.querySelector("i").style.setProperty("--k", Math.min(1, need / free)); });
    say.replaceChildren(...(over.length ? [h("b", { text: `${FULL[over[0][0]]} needs ${hours(over[0][1])}. You have ${over[0][2]}.` })] : [h("b", { text: "Every day fits." })])); say.classList.toggle("good", !over.length); fit.disabled = !over.length;
  }
  const put = () => { for (const j of jobs) cols[j.day].querySelector(".w-list").append(j.el); };
  function place(j, k) { held = null; mark(); if (j.day === k) return; past.push(jobs.map((x) => x.day)); hop(cards, () => { j.day = k; put(); }, { still }); undo.disabled = false; tell(); }
  // the same idea as Bowl's planner: what has a fixed day stays, the rest goes to the first days before it that still have room
  function spread() { past.push(jobs.map((x) => x.day)); hop(cards, () => { const room = DAYS.map(([, free], k) => free - jobs.filter((j) => j.fixed && j.day === k).reduce((a, j) => a + j.need, 0)); for (const j of jobs.filter((x) => !x.fixed).sort((a, b) => a.day - b.day || b.need - a.need)) { let k = room.findIndex((r, i) => r >= j.need && i <= Math.max(j.day, 0)); if (k < 0) k = room.findIndex((r) => r >= j.need); if (k < 0) k = j.day; room[k] -= j.need; j.day = k; } put(); }, { still, gap: 70 }); undo.disabled = false; tell(); }
  const past = [], undo = small("Undo", () => { if (!past.length) return; const p = past.pop(); hop(cards, () => { jobs.forEach((j, i) => { j.day = p[i]; }); put(); }, { still }); undo.disabled = !past.length; tell(); }, { icon: ICON.back }), fit = small("Make it fit", spread, { main: true }); undo.disabled = true;
  function grab(e, j) {
    if (j.fixed || e.button) return; const x0 = e.clientX, y0 = e.clientY, b = j.el; let on = false, k = null;
    const move = (m) => { const dx = m.clientX - x0, dy = m.clientY - y0; if (!on) { if (e.pointerType !== "mouse" || Math.hypot(dx, dy) < 6) return; on = true; b.classList.add("drag"); b.setPointerCapture(e.pointerId); } b.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-5, Math.min(5, dx / 30))}deg)`; const r = cols.findIndex((c) => { const q = c.getBoundingClientRect(); return m.clientX >= q.left && m.clientX <= q.right && m.clientY >= q.top - 40 && m.clientY <= q.bottom + 40; }); if (r !== k) { cols.forEach((c, i) => c.classList.toggle("here", i === r)); k = r; } };
    const end = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); cols.forEach((c) => c.classList.remove("here")); if (!on) return; j.moved = true; b.classList.remove("drag"); const r = b.getBoundingClientRect(); b.style.transform = ""; if (k != null && k >= 0 && k !== j.day) { past.push(jobs.map((x) => x.day)); j.day = k; put(); undo.disabled = false; tell(); } const q = b.getBoundingClientRect(); if (!still) b.animate([{ transform: `translate(${r.left - q.left}px, ${r.top - q.top}px)` }, { transform: "none" }], { duration: 260, easing: "ease-out" }); };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }
  el.replaceChildren(h("div", { class: "d-week" }, h("div", { class: "w-top" }, say, h("div", { class: "d-row" }, undo, fit)), h("div", { class: "w-days" }, cols)));
  put(); tell();
}
