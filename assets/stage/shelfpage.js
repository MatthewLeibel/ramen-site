// RAMen Shelf's page, around the shelf: Sam's real cards fly out of the shelves in the opening, land on the cabinet when it is
// reached, a lamp follows the mouse over the wood, every kind of thing opens one of Sam's, and the year's picture can be turned.
// shelf/shelf.js runs first and puts the shelf itself to work (ramenShelf).

import "./stage.js";                              // it says whether the scenes can move here (no-stage)
import { card, runPage } from "../../shelf/faces.js";
import { pageOf } from "../../shelf/tools.js";

const shelf = globalThis.ramenShelf, $ = (s, el = document) => el.querySelector(s), ask = (q) => matchMedia(q).matches;
const calm = ask("(prefers-reduced-motion: reduce)"), still = document.documentElement.classList.contains("no-stage"), mouse = ask("(hover: hover)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------ the opening. On a wide window the cards come out of the round window in the
// drawing and spread over the whole room: [title, across, up and down (hundredths of the window, when it is near), how far away, turned, leaning]
const WIDE = [
  ["December budget", -42, -22, -180, 16, -5], ["4 Days in Lisbon with a 6-Year-Old", 42, -25, -260, -18, 5], ["Star Snake", 41, 4, -350, -14, -4], ["Portuguese quiz", -40, 7, -440, 15, 5],
  ["Lisbon packing list (carry-on only)", -27, -6, -1050, 14, -7], ["Invoice 1042, now three weeks late", 27, 5, -1180, -16, 7], ["Ella and the dancing tree", -39, -37, -1430, 18, -5], ["12 Weeks to the Berlin Half", 39, -31, -1580, -18, 6],
  ["Names for our cat", -31, 9, -1800, 20, 6], ["Summer camps for Ella", 22, -7, -2010, -16, -5], ["Coconut Chicken Curry", -20, -9, -2230, 14, -6], ["Expenses by month", 32, 9, -2400, -16, 6], ["Two Days in Porto with Ella", -38, -31, -2620, 16, -5], ["Biology words, flash cards", 38, -36, -2800, -15, 5],
];
const SMALL = [
  ["December budget", -25, 20, -330, 14, -6], ["4 Days in Lisbon with a 6-Year-Old", 29, 12, -430, -16, 6], ["Portuguese quiz", 6, 31, -640, 8, 3],
  ["Star Snake", -33, 4, -1050, 15, -5], ["Invoice 1042, now three weeks late", 34, 20, -1300, -14, 6], ["12 Weeks to the Berlin Half", -33, -5, -1580, 16, -4], ["Ella and the dancing tree", 33, -3, -1860, -16, 5], ["Names for our cat", -31, 18, -2140, 14, 6], ["Summer camps for Ella", 30, 6, -2420, -16, -6],
];
const swarm = $(".swarm"), leg = swarm && swarm.closest(".leg"), later = $(".later");
if (swarm && !still) {
  const small = innerWidth < 700, per = small ? 760 : 1000, far = (small ? 2420 : 2800) + per * .86, room = document.createElement("div"), list = [];
  if (small) swarm.style.setProperty("--oy", "64%"); swarm.append(room);
  (small ? SMALL : WIDE).forEach(([title, x, y, z, turn, lean], i) => {
    const thing = shelf.things.find((t) => t.title === title); if (!thing) { console.warn(`not on Sam's shelf: ${title}`); return; }
    const el = document.createElement("div"); el.className = "sw"; el.innerHTML = card(thing); el.style.setProperty("--d", `${-i * 1.3}s`); room.append(el);
    const b = el.firstElementChild; b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); b.addEventListener("click", () => shelf.tryOne(thing.id));
    const f = b.querySelector("iframe"); if (f) setTimeout(() => runPage(f, pageOf(thing.files), { small: true }), 900 + i * 60);
    list.push({ el, x, y, z, turn, lean, on: null });
  });
  let queued = false, mx = 0, my = 0, px = 0, py = 0, low = 0;
  // in a low window the words reach down to where the cards come from: the near ones then hang lower, the far ones come once the words leave
  const words = $(".words", leg), reach = () => { const was = words.style.transform; words.style.transform = "none"; low = ($(".btns", words).getBoundingClientRect().bottom - leg.getBoundingClientRect().top) / innerHeight; words.style.transform = was; };
  let was = 0;
  const draw = (now) => {
    const f = now && was ? Math.min(6, (now - was) / 16.7) : 1, soft = 1 - .9 ** f; was = now || 0;
    queued = false; const r = leg.getBoundingClientRect(), vh = innerHeight, vw = Math.min(innerWidth, 2200), big = small ? 1 : clamp(Math.min(vw / 1440, vh / 860), .74, 1.5); if (r.bottom < 0) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh)), way = (p * p * .3 + p * .7) * far;
    px += (mx - px) * soft; py += (my - py) * soft;
    const rad = Math.PI / 180, a = -py * 1.8 * rad, b = px * 2.6 * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);   // where the mouse tips the room
    const l = smooth(.33, .47, p); later.style.opacity = l; later.style.transform = l < 1 ? `translateY(${((1 - l) * 9).toFixed(2)}vh) scale(${(.93 + l * .07).toFixed(3)})` : "none";
    const sink = small ? Math.max(0, low - .55) * vh * (1 - smooth(.08, .34, p)) : 0, late = low > (small ? .55 : .59) ? smooth(.05, .24, p) : 1;
    for (const [i, c] of list.entries()) {
      const z = c.z + way, show = smooth(-2250, -1500, z) * (1 - smooth(per * .6, per * .78, z)) * (i < (small ? 3 : 4) ? 1 : late), on = show > .01;
      if (on !== c.on) { c.on = on; c.el.style.visibility = on ? "visible" : "hidden"; }
      if (!on) continue;
      const out = (small ? 1 : .3 + .7 * smooth(-1650, -150, z)) + smooth(-200, per * .6, z) * (small ? .9 : .3);          // far away they are together in the window; near the camera they draw apart, so none flies into it
      // the depth is worked out here and handed over flat (the card's own place, size and slant), so every browser draws the same picture
      const x0 = c.x * vw * .01 * out, y0 = c.y * vh * .01 * (small ? 1 : out) + sink * Math.max(1, 1 - z / per), z1 = y0 * sa + z * ca, x = x0 * cb + z1 * sb - px * 26, y = y0 * ca - z * sa - py * 16;
      const near = per / Math.max(60, per + x0 * sb - z1 * cb), t = c.turn * (1 - smooth(-600, 300, z) * .5) * rad + b, k = near * near * Math.sin(t) / per;
      c.el.style.zIndex = Math.round(z + 4000); c.el.style.transform = `matrix(${(near * Math.cos(t) - x * k).toFixed(4)}, ${(-y * k).toFixed(4)}, 0, ${near.toFixed(4)}, ${(x * near).toFixed(1)}, ${(y * near).toFixed(1)}) rotate(${c.lean}deg) scale(${big.toFixed(3)})`;
      c.el.style.opacity = show.toFixed(3);
    }
    if (Math.abs(mx - px) + Math.abs(my - py) > .004) more();
  };
  const more = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const again = () => { reach(); more(); }; addEventListener("scroll", more, { passive: true }); addEventListener("resize", again); reach(); draw(); document.fonts.ready.then(again);
  if (mouse) addEventListener("pointermove", (e) => { if (scrollY > innerHeight * 3) return; mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; more(); }, { passive: true });
}

// ------------------------------------------------------------ the cards land on the shelf when it is reached, once
const box = $("#cabinet");
if (box && !calm && "IntersectionObserver" in window) {
  let first = true;
  const count = () => { box.querySelectorAll(".board").forEach((b, k) => b.querySelectorAll(".thing").forEach((t, i) => t.style.setProperty("--i", Math.min(26, i * 1.5 + (k % 3) * 2.5)))); };
  shelf.ready.then(() => {
    if (box.getBoundingClientRect().top < innerHeight * .8) return;                    // already there: nothing jumps
    box.classList.add("waiting");
    const io = new IntersectionObserver((es) => { if (!first || !es.some((e) => e.isIntersecting)) return; first = false; io.disconnect(); count(); box.classList.replace("waiting", "landing"); setTimeout(() => box.classList.remove("landing"), 2400); }, { rootMargin: "0px 0px -14% 0px" });
    io.observe(box);
  });
}

// ------------------------------------------------------------ a lamp over the wood
const wood = $("#shelf .room");
if (wood && mouse && !calm) {
  const lamp = document.createElement("div"), light = document.createElement("i"); lamp.className = "lamp"; lamp.setAttribute("aria-hidden", "true"); lamp.append(light); wood.append(lamp); let q = 0, e = null;
  const put = () => { q = 0; const r = lamp.getBoundingClientRect(); light.style.setProperty("--x", `${(e.clientX - r.left).toFixed(0)}px`); light.style.setProperty("--y", `${(e.clientY - r.top).toFixed(0)}px`); };
  wood.addEventListener("pointermove", (ev) => { e = ev; lamp.classList.add("on"); if (!q) q = requestAnimationFrame(put); }, { passive: true }); wood.addEventListener("pointerleave", () => lamp.classList.remove("on"));
}

// ------------------------------------------------------------ one of each kind
for (const b of document.querySelectorAll("[data-try]")) b.addEventListener("click", () => shelf.tryOne(b.dataset.try));

// ------------------------------------------------------------ the year's picture turns with the mouse
const tilt = $(".tilt"), year = $("#your-year");
if (tilt && mouse && !calm) {
  let q = 0, e = null;
  const put = () => { q = 0; const r = tilt.getBoundingClientRect(), x = clamp((e.clientX - r.left - r.width / 2) / (innerWidth * .6), -1, 1), y = clamp((e.clientY - r.top - r.height / 2) / (innerHeight * .7), -1, 1); tilt.style.setProperty("--ry", `${(x * 17).toFixed(1)}deg`); tilt.style.setProperty("--rx", `${(-y * 12).toFixed(1)}deg`); tilt.style.setProperty("--gx", `${(50 - x * 50).toFixed(0)}%`); };
  year.addEventListener("pointermove", (ev) => { e = ev; if (!q) q = requestAnimationFrame(put); }, { passive: true });
  year.addEventListener("pointerleave", () => { tilt.style.setProperty("--ry", "0deg"); tilt.style.setProperty("--rx", "0deg"); });
}
