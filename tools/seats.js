// RAMen for a team: how many people, and what it costs. Every person lights a window in the city behind (city.js).

import { HOUSE, board, dark, light, off, plan, trees } from "./city.js";

/** What this many seats cost a month, in dollars: $1.99 for each of the first hundred, $1.00 for each one above. */
export const price = (n) => (Math.min(n, 100) * 199 + Math.max(0, n - 100) * 100) / 100;
export const MAX = 100000;
const STOPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000];
const many = (n) => n.toLocaleString("en-US"), dollars = (x) => "$" + x.toLocaleString("en-US", { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
/** The sum in words: which seats cost what. */
export const how = (n) => (n <= 100 ? `${many(n)} ${n === 1 ? "person" : "people"} at $1.99${n === 1 ? "" : " each"}` : `100 people at $1.99, ${many(n - 100)} at $1.00. That is ${dollars(Math.round(price(n) / n * 100) / 100)} a person.`);

const root = document.querySelector("[data-make=seats]"), $ = (s) => root.querySelector(s), slide = $("[data-slide]"), box = $("[data-n]"), cost = $("[data-cost]"), sum = $("[data-how]"), go = $("[data-go]"), note = $("[data-note]");
const canvas = document.querySelector(".city"), c = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)"), checkout = typeof TEAM_CHECKOUT === "string" ? TEAM_CHECKOUT : "";
// where the payment page opens with the number of seats already in it (site/worker/seats.js), and how many Polar takes in one order
const filled = typeof TEAM_SEATS === "string" ? TEAM_SEATS : "", MOST = 10000;
const layer = () => { const x = document.createElement("canvas"); return { el: x, c: x.getContext("2d") }; }, base = layer(), lights = layer(), front = layer();
// want: how many people the visitor picked. Nothing is picked for them: until they type or slide, the house is simply lit and the box is empty
let P, dpr = 1, lit = 0, shown = 0, want = 0, raf = 0, last = 0, seen = true, fresh = [], font = "Inter, sans-serif", wide = 0;

// ------------------------------------------------------------------ the city
const windowsFor = (n) => (n <= HOUSE ? Math.round(n) : Math.min(P.windows.length, HOUSE + Math.ceil((n - HOUSE) / P.each)));
function build() {
  const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
  wide = W; dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H))); P = plan(W, H, Math.max(44, Math.min(96, W * .058)));
  for (const x of [{ el: canvas, c }, base, lights, front]) { x.el.width = Math.round(W * dpr); x.el.height = Math.round(H * dpr); x.c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  font = getComputedStyle(document.body).fontFamily; dark(base.c, P); trees(front.c, P); lit = 0; fresh = []; turn(); draw();
}
/** Turns on or off what is missing or too much; the newest ones shine for a moment. */
function turn(now = performance.now()) {
  const to = windowsFor(shown); fresh = fresh.filter((f) => { if (f.i >= to) return false; if (now - f.at < 260) return true; light(lights.c, P, f.i); return false; });
  for (; lit < to; lit++) { const quick = calm.matches || to - lit > 160; light(lights.c, P, lit, !quick); if (!quick) fresh.push({ i: lit, at: now }); }
  for (; lit > to; lit--) off(lights.c, P, lit - 1);
}
function draw() {
  c.clearRect(0, 0, P.W, P.H); c.drawImage(base.el, 0, 0, P.W, P.H); board(c, P, 1, shown > 100, font);
  // the light the house throws on what stands around it
  const k = Math.min(1, lit / HOUSE), h = P.house, x = h.mid, y = h.tiers[1].y, R = h.cw * 13, g = c.createRadialGradient(x, y, h.cw, x, y, R);
  g.addColorStop(0, `rgba(255, 176, 92, ${(.2 * k).toFixed(3)})`); g.addColorStop(1, "rgba(255, 150, 90, 0)"); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
  c.drawImage(lights.el, 0, 0, P.W, P.H); board(c, P, 0, true, font); c.drawImage(front.el, 0, 0, P.W, P.H);
}
function step(now) {
  // as fast on a slow computer as on a quick one: it goes by the clock, not by the picture
  raf = 0; const to = want || HOUSE, d = to - shown, ms = Math.min(400, last ? now - last : 16); last = now;
  if (calm.matches || Math.abs(d) < .6) shown = to; else shown += Math.sign(d) * Math.max(ms * .036, Math.abs(d) * (1 - Math.exp(-ms / 170)));
  if ((d > 0 && shown > to) || (d < 0 && shown < to)) shown = to;
  if (P) { turn(now); if (seen) draw(); }
  if (want) write(shown); if (shown !== to || fresh.length) next(); else last = 0;
}
const next = () => { if (!raf) raf = requestAnimationFrame(step); };

// ------------------------------------------------------------------ the numbers
const per = $("[data-per]");
const place = (n) => { if (n <= STOPS[0]) return 0; for (let i = 1; i < STOPS.length; i++) if (n <= STOPS[i]) return i - 1 + (Math.log(n) - Math.log(STOPS[i - 1])) / (Math.log(STOPS[i]) - Math.log(STOPS[i - 1])); return STOPS.length - 1; };
function write(n) {
  cost.textContent = dollars(price(n === want ? want : Math.round(n)));
  slide.style.setProperty("--k", (place(want) / (STOPS.length - 1)).toFixed(4));
}
function set(n, from) {
  want = Math.max(1, Math.min(MAX, Math.round(n) || 1)); if (from !== box) box.value = many(want); if (from !== slide) slide.value = String(Math.round(place(want)));
  slide.setAttribute("aria-valuetext", `${many(want)} people, ${dollars(price(want))} a month`); sum.textContent = how(want); per.textContent = "a month"; root.classList.remove("ask");
  const seats = `${many(want)} ${want === 1 ? "seat" : "seats"}`, card = checkout && want <= MOST; go.textContent = card ? `Try ${seats} free` : `Ask for ${seats}`;
  note.textContent = card ? `You pay $0 today. After 14 days it’s ${dollars(price(want))} a month. Cancel before that and it costs nothing.` : "This opens an email. You get one link to pay by card.";
  if (card) go.dataset.do = "team"; else delete go.dataset.do;          // our count of presses (assets/visits.js)
  if (card) go.href = filled ? filled + want : checkout;
  else go.href = `mailto:support@getramenai.com?subject=${encodeURIComponent(`RAMen for ${many(want)} people`)}&body=${encodeURIComponent(`Hi RAMen,\n\nwe would like ${seats} (${dollars(price(want))} a month).\n\nOur company: \nMy name: \n`)}`;
  next();
}
slide.max = String(STOPS.length - 1);
slide.addEventListener("input", () => set(STOPS[+slide.value], slide));
box.addEventListener("input", () => { const n = parseInt(box.value.replace(/\D/g, ""), 10); if (n) set(n, box); });
// the button before a number is there: it asks for one
go.addEventListener("click", (e) => { if (want || !checkout) return; e.preventDefault(); note.textContent = "How many people? Type a number, or move the slider."; root.classList.add("ask"); box.focus(); });
// the orange button in the bar and in the menu means this trial here, not the one for a single person
if (checkout) for (const b of document.querySelectorAll("header .btn.primary, #menu .btn.primary")) { b.href = "#seats"; b.addEventListener("click", (e) => { e.preventDefault(); const m = document.getElementById("menu"); if (m && m.open) m.close(); if (!want) scrollTo({ top: 0, behavior: "auto" }); go.click(); }); }
// a press on the box picks the whole number, so 40 typed is 40 and not 401. A mouse would drop the selection again when it is let go: that press is ours
let mouse = false; box.addEventListener("pointerdown", (e) => { mouse = e.pointerType === "mouse"; }); box.addEventListener("mousedown", (e) => { if (mouse) { e.preventDefault(); box.focus(); box.select(); } });
for (const k of ["focus", "click"]) box.addEventListener(k, () => { box.select(); setTimeout(() => { if (document.activeElement === box && box.selectionStart === box.selectionEnd) box.select(); }); });
box.addEventListener("blur", () => { box.value = want ? many(want) : ""; });
box.addEventListener("keydown", (e) => { const by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (by) { e.preventDefault(); set(want + by); } else if (e.key === "Enter") box.blur(); });
if (!checkout) set(25);          // without a payment page the button writes an email, and that one needs a number
if (checkout) { document.querySelectorAll("[data-team-live]").forEach((x) => { x.hidden = false; }); document.querySelectorAll("[data-team-soon]").forEach((x) => { x.hidden = true; }); }

// ------------------------------------------------------------------ the start: the lights come on, one after the other
const asked = parseInt(new URLSearchParams(location.search).get("seats") || "", 10);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && P) draw(); }).observe(canvas);
let wait = 0; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { if (P && canvas.clientWidth === wide && Math.abs(canvas.clientHeight - P.H) < 90) return; build(); }, P ? 160 : 0); }).observe(canvas);
build(); next(); if (asked > 0) set(asked); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => P && draw());
window.ramenSeats = { price, how, set, get city() { return P; }, get now() { return { want, shown, lit }; } };
