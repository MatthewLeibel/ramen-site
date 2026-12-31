// RAMen for a team: how many people, and what it costs. Every person lights a window in the city behind (city.js).

import { HOUSE, board, dark, light, off, plan, trees } from "./city.js";

import { MAX, MOST, STOPS, many, dollars, price, place, seatCount, clearOrder, entryHint, trialTerms } from "./seat-count.js";
import { orderLink } from "./campaign.js";
export { price, MAX };
/** The sum in words: which seats cost what. */
export const how = (n) => (n <= 100 ? `${many(n)} ${n === 1 ? "person" : "people"} at $1.99${n === 1 ? "" : " each"}` : `100 people at $1.99, ${many(n - 100)} at $1.00. That is ${dollars(Math.round(price(n) / n * 100) / 100)} a person.`);

const root = document.querySelector("[data-make=seats]"), $ = (s) => root.querySelector(s), slide = $("[data-slide]"), box = $("[data-n]"), cost = $("[data-cost]"), sum = $("[data-how]"), go = $("[data-go]"), note = $("[data-note]");
const canvas = document.querySelector(".city"), c = canvas?.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)"), checkout = typeof TEAM_CHECKOUT === "string" ? TEAM_CHECKOUT : "";
// where the payment page opens with the number of seats already in it (site/worker/seats.js), and how many Polar takes in one order
const filled = typeof TEAM_SEATS === "string" ? TEAM_SEATS : "";
const params = new URLSearchParams(location.search);
const requested = seatCount(params.get("seats"));
const retry = params.get("checkout") === "retry" && requested > 1 && requested <= MOST;
let showRetry = retry;
const layer = () => { const x = document.createElement("canvas"); return { el: x, c: x.getContext("2d") }; }, base = layer(), lights = layer(), front = layer();
// want: how many people the visitor picked. Nothing is picked for them: until they type or slide, the house is simply lit and the box is empty
let P, dpr = 1, lit = 0, shown = 0, want = 0, raf = 0, last = 0, seen = true, fresh = [], font = "Inter, sans-serif", wide = 0;

// ------------------------------------------------------------------ the city
const windowsFor = (n) => (n <= HOUSE ? Math.round(n) : Math.min(P.windows.length, HOUSE + Math.ceil((n - HOUSE) / P.each)));
function build() {
  if (!c || !base.c || !lights.c || !front.c) return;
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
  if (shown !== to || fresh.length) next(); else last = 0;
}
const next = () => { if (!raf) raf = requestAnimationFrame(step); };

// ------------------------------------------------------------------ the numbers
const per = $("[data-per]");
function write(n) {
  cost.textContent = dollars(price(n));
  slide.style.setProperty("--k", (place(want) / (STOPS.length - 1)).toFixed(4));
}
function invalid() {
  want = 0; showRetry = false;
  clearOrder(box, slide, go); go.setAttribute("role", "button"); go.tabIndex = 0;
  root.classList.add("ask");
  cost.textContent = ""; per.textContent = "";
  sum.textContent = entryHint;
  note.textContent = "Choose a seat count to see the monthly price.";
  next();
}
function set(n, from) {
  box.removeAttribute("aria-invalid"); go.removeAttribute("aria-disabled"); go.removeAttribute("role"); go.removeAttribute("tabindex");
  if (from) showRetry = false;
  want = Math.max(1, Math.min(MAX, Math.round(n) || 1)); if (from !== box) box.value = many(want); if (from !== slide) slide.value = String(Math.round(place(want)));
  write(want); // The price must match the button immediately, even while windows light up.
  slide.setAttribute("aria-valuetext", `${many(want)} ${want === 1 ? "person" : "people"}, ${dollars(price(want))} a month`); sum.textContent = how(want); per.textContent = "a month"; root.classList.remove("ask");
  const seats = `${many(want)} ${want === 1 ? "seat" : "seats"}`, card = Boolean(filled && want <= MOST); go.textContent = card ? `Try ${seats} free` : `Ask for ${seats}`;
  note.textContent = card ? trialTerms(want) : "Request a payment link by email. Your draft will include the number of seats and the monthly price.";
  if (showRetry && card) {
    go.textContent = `Retry for ${seats}`;
    note.textContent = `We couldn’t confirm ${seats} at checkout. You haven’t been charged. Try again or `;
    const help = document.createElement("a");
    help.href = "mailto:getramenai@gmail.com?subject=" + encodeURIComponent("Help starting a trial for " + seats);
    help.textContent = "contact support";
    note.append(help, ".");
  }
  if (card) go.dataset.do = "team"; else delete go.dataset.do;          // our count of presses (assets/visits.js)
  if (card) go.href = orderLink(filled + want);
  else go.href = `mailto:getramenai@gmail.com?subject=${encodeURIComponent(`RAMen for ${many(want)} people`)}&body=${encodeURIComponent(`Hi RAMen,\n\nwe would like ${seats} (${dollars(price(want))} a month).\n\nOur company: \nMy name: \n`)}`;
  next();
}
slide.max = String(STOPS.length - 1);
slide.addEventListener("input", () => set(STOPS[+slide.value], slide));
box.setAttribute("aria-describedby", "seat-explanation");
sum.id = "seat-explanation";
note.setAttribute("aria-live", "polite");
box.addEventListener("input", () => { const n = seatCount(box.value); if (n) set(n, box); else invalid(); });
// the button before a number is there: it asks for one
go.addEventListener("click", (e) => { if (want) return; e.preventDefault(); invalid(); box.focus(); });
// the orange button in the bar and in the menu means this trial here, not the one for a single person
if (checkout || filled) for (const b of document.querySelectorAll("header .btn.primary, #menu .btn.primary")) { b.href = "#seats"; b.addEventListener("click", (e) => { e.preventDefault(); const m = document.getElementById("menu"); if (m && m.open) m.close(); if (!want) scrollTo({ top: 0, behavior: "auto" }); go.click(); }); }
// a press on the box picks the whole number, so 40 typed is 40 and not 401. A mouse would drop the selection again when it is let go: that press is ours
let mouse = false; box.addEventListener("pointerdown", (e) => { mouse = e.pointerType === "mouse"; }); box.addEventListener("mousedown", (e) => { if (mouse) { e.preventDefault(); box.focus(); box.select(); } });
for (const k of ["focus", "click"]) box.addEventListener(k, () => { box.select(); setTimeout(() => { if (document.activeElement === box && box.selectionStart === box.selectionEnd) box.select(); }); });
box.addEventListener("blur", () => { if (want) box.value = many(want); });
box.addEventListener("keydown", (e) => { const by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (by) { e.preventDefault(); set(want + by, "keyboard"); } else if (e.key === "Enter") { e.preventDefault(); go.click(); } });
if (!requested) { go.textContent = "Start the free trial"; go.removeAttribute("href"); go.setAttribute("role", "button"); go.tabIndex = 0; }
go.addEventListener("keydown", e => {
  if (e.key === " " || (e.key === "Enter" && !go.hasAttribute("href"))) { e.preventDefault(); go.click(); }
});
if (checkout) { document.querySelectorAll("[data-team-live]").forEach((x) => { x.hidden = false; }); document.querySelectorAll("[data-team-soon]").forEach((x) => { x.hidden = true; }); }

// ------------------------------------------------------------------ the start: the lights come on, one after the other
if (requested) set(requested); else if (params.has("seats")) invalid();
if (canvas && typeof IntersectionObserver === "function") new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && P) draw(); }).observe(canvas);
let wait = 0; if (canvas && typeof ResizeObserver === "function") new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { if (P && canvas.clientWidth === wide && Math.abs(canvas.clientHeight - P.H) < 90) return; build(); }, P ? 160 : 0); }).observe(canvas);
build(); next(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => P && draw());
window.ramenSeats = { price, how, set, get city() { return P; }, get now() { return { want, shown, lit }; } };
