// A small RAMen Bowl whiteboard with a sample life on it: memories to the left, today in the middle, what is coming to the right.
import { h, icon, ICON, small } from "../demos.js";

const PART = { Work: "#ffb46a", Family: "#f6a8c8", Trips: "#7fd8cf", Home: "#c6b4ff" };
const CARDS = [
  { id: "start", x: -2360, y: 8, part: "Work", when: "January", app: "ChatGPT", text: "Should I go freelance?" },
  { id: "price", x: -2080, y: 52, part: "Work", when: "March", app: "Claude", text: "Decided: weddings from $1,900", to: "quote" },
  { id: "move", x: -1800, y: 6, part: "Home", when: "May", app: "ChatGPT", text: "Moved into the studio on Harbor Street" },
  { id: "mia", x: -1520, y: 54, part: "Family", when: "August", app: "Gemini", text: "Mia's birthday is March 14. She loves ceramics.", to: "gift" },
  { id: "folio", x: -1240, y: 8, part: "Work", when: "October", app: "Claude", text: "Portfolio: white background", was: "was: black", to: "live" },
  { id: "lis", x: -960, y: 54, part: "Trips", when: "November", app: "Gemini", text: "Lisbon in May, 6 people, no stairs", to: "fly" },
  { id: "dent", x: -680, y: 8, part: "Home", when: "Last week", app: "Claude", text: "New dentist: Dr. Lindqvist", to: "call" },
  { id: "quote", x: -390, y: 52, part: "Work", when: "Today", kind: "todo", text: "Send Nora and Theo their quote", to: "wed" },
  { id: "call", x: -110, y: 8, part: "Home", when: "Today", kind: "todo", text: "Call the dentist for a new date" },
  { id: "live", x: 180, y: 54, part: "Work", when: "Likely Fri to Mon", kind: "next", text: "The new portfolio goes live" },
  { id: "fly", x: 470, y: 8, part: "Trips", when: "Likely by January 20", kind: "next", text: "Flights to Lisbon booked" },
  { id: "gift", x: 760, y: 54, part: "Family", when: "Before March 14", kind: "next", text: "A present for Mia. Ceramics?" },
  { id: "wed", x: 1060, y: 10, part: "Work", when: "June 6", kind: "next", text: "Nora and Theo get married. 120 guests." },
];
export default function (el, { still }) {
  const world = h("div", { class: "b-world" }), view = h("div", { class: "b-view", tabindex: 0, role: "group", "aria-label": "A sample whiteboard. Drag it, or use the arrow keys." }, world), say = h("p", { class: "b-say", role: "status" });
  const line = document.createElementNS("http://www.w3.org/2000/svg", "svg"); line.setAttribute("class", "b-lines"); line.setAttribute("aria-hidden", "true"); world.append(line, h("div", { class: "b-today" }, h("span", { text: "Today" })));
  const state = new Map(CARDS.map((c) => [c.id, { ...c }]));
  for (const c of state.values()) { c.el = h("article", { class: `b-card ${c.kind || "memory"}`, style: `--c:${PART[c.part]}` }, h("header", {}, h("b", { text: c.part }), h("span", { text: c.when })), h("p", { text: c.text }), c.was ? h("small", { text: c.was }) : c.app ? h("small", { text: `From ${c.app}` }) : null); world.append(c.el); }
  const W = 236; let at = 0, goal = 0, v = 0, raf = 0, was = 0, drag = null;
  const put = () => { for (const c of state.values()) { c.el.style.left = `${c.x}px`; c.el.style.top = `${c.y}%`; } wires(); };
  function wires() { const H = view.clientHeight || 360; line.innerHTML = ""; for (const c of state.values()) { const t = state.get(c.to); if (!t || c.el.classList.contains("away") || t.el.classList.contains("away")) continue; const y = (k) => k.y / 100 * H + 58, x1 = c.x + W, x2 = t.x, a = y(c), b = y(t), m = Math.min(220, (x2 - x1) / 2), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", `M${x1 + 2600} ${a}C${x1 + 2600 + m} ${a} ${x2 + 2600 - m} ${b} ${x2 + 2600} ${b}`); p.setAttribute("stroke", PART[c.part]); line.append(p); } }
  const lim = () => { const w = view.clientWidth; return [-(1060 + W + 60) + w / 2, 2360 + 60 - w / 2]; };
  const draw = (now) => { const f = now && was ? Math.min(6, (now - was) / 16.7) : 1; was = now || 0; raf = 0; if (!drag) { if (Math.abs(v) > .2) { goal = at + v * f; v *= .93 ** f; } at += (goal - at) * (Math.abs(v) > .2 ? 1 : still ? 1 : 1 - .89 ** f); } const [lo, hi] = lim(); goal = Math.max(lo, Math.min(hi, goal)); at = Math.max(lo - 60, Math.min(hi + 60, at)); world.style.transform = `translate3d(${at}px, 0, 0)`; if (Math.abs(goal - at) > .3 || Math.abs(v) > .2) raf = requestAnimationFrame(draw); else was = 0; };
  const to = (x) => { v = 0; goal = -x; raf ||= requestAnimationFrame(draw); };
  view.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, a: at, l: e.clientX, t: e.timeStamp, on: false }; v = 0; });
  addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 5) return; drag.on = true; view.classList.add("drag"); try { view.setPointerCapture(e.pointerId); } catch { /* a touch that is over */ } } v = (e.clientX - drag.l) * .8; drag.l = e.clientX; at = goal = drag.a + dx; raf ||= requestAnimationFrame(draw); });
  const up = () => { if (!drag) return; drag = null; view.classList.remove("drag"); raf ||= requestAnimationFrame(draw); }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
  view.addEventListener("keydown", (e) => { const d = e.key === "ArrowRight" ? 300 : e.key === "ArrowLeft" ? -300 : 0; if (d) { e.preventDefault(); to(-goal + d); } });
  const only = (f) => { for (const c of state.values()) { c.el.classList.toggle("away", !f(c)); c.el.classList.remove("lit"); } wires(); };
  const pick = (b) => { for (const x of asks.children) x.setAttribute("aria-pressed", String(x === b)); };
  const live = state.get("live"); let moved = false;
  const reset = () => { only(() => true); if (moved) { moved = false; live.x = 180; live.el.querySelector("header span").textContent = "Likely Fri to Mon"; put(); } };
  const ask = (q, f) => { const b = small(q, () => { const again = b.getAttribute("aria-pressed") === "true"; reset(); if (again) { pick(null); say.textContent = START; to(0); return; } pick(b); f(); }, { pressed: false }); return b; };
  const START = "Drag the board, or ask it something.";
  const asks = h("div", { class: "b-asks" },
    ask("What's at risk?", () => { live.el.classList.add("lit"); to(live.x + W / 2); say.textContent = "The portfolio. It needs 9 hours before Friday, and you have 6."; }),
    ask("Move the launch to Monday", () => { moved = true; live.x = 236; live.el.querySelector("header span").textContent = "Likely Mon to Tue"; put(); live.el.classList.add("lit"); to(live.x + W / 2); say.textContent = "Moved. 9 hours of work, 11 free: it fits. Press again to undo."; }),
    ask("Show me only work", () => { only((c) => c.part === "Work"); to(-120); say.textContent = "Only work, from the first idea to June."; }));
  say.textContent = START;
  el.replaceChildren(h("div", { class: "d-board" }, h("div", { class: "b-top" }, h("div", { class: "b-go" }, small("The start", () => to(-2130)), small("Today", () => to(0), { main: true }), small("What's coming", () => to(860))), h("div", { class: "b-parts" }, Object.entries(PART).map(([k, c]) => h("span", { style: `--c:${c}`, text: k })))), view, h("div", { class: "b-ask" }, asks, say)));
  put(); draw(); new ResizeObserver(() => { wires(); raf ||= requestAnimationFrame(draw); }).observe(view);
  if (!still) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); if (!drag && !at) { at = goal = 900; draw(); to(0); } } }, { threshold: .5 }); io.observe(view); }
}
