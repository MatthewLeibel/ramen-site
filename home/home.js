// RAMen's home page. The world flies by with the scroll (flight.js, world.js); this file moves the words with it, puts four
// real things on the shelf that turn from the AI's answer into something that works, and makes the box at the top do what it
// says: an answer pasted there opens as the thing it is. Everything runs here in the browser.

import { flight, clamp, lerp, smooth } from "./flight.js";
import { world, DRAWN, FILES, PAPERS, STEP, signs, curtain } from "./world.js";
import { CELLS } from "./cells.js";

const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const at = (p) => new URL(p, document.baseURI).href, here = (p) => new URL(p, import.meta.url).href, assets = root.dataset.assets, shelf = root.dataset.shelf;
const ask = (q) => matchMedia(q).matches, calm = ask("(prefers-reduced-motion: reduce)"), spare = !!(navigator.connection && navigator.connection.saveData);
const small = Math.min(innerWidth, innerHeight) < 620 || (navigator.deviceMemory || 8) < 4;

// ------------------------------------------------------------ the shelf's own code, when it is needed
let code = null;
const CHAT = { "December budget": "December budget", "4 Days in Lisbon with a 6-Year-Old": "4 days in Lisbon", "Your wedding on September 12": "Wedding photo quote", "Portuguese quiz": "Portuguese quiz", "Ella's Memory Game": "Memory game for Ella" };
const shelfCode = () => (code ||= Promise.all(["views", "things", "sample", "paste", "store", "ui", "faces", "tools"].map((n) => import(at(`${shelf}${n}.js`)))).then(([V, things, sample, paste, store, ui, F, T]) => {
  const known = {}, find = (title) => (known[title] ||= ((c) => ({ c, x: things.shelfOf(c).find((y) => y.title === title) }))(sample.CHATS.find((y) => y.title === CHAT[title])));
  return { V, paste, store, ui, F, T, find, icon: (x) => (F.SHELVES.find((s) => s.id === F.shelfOfKind(x)) || {}).icon };
}));

// ------------------------------------------------------------ the box: paste an answer, get the thing
const use = $("#use"), box = $("textarea", use);
async function make(words, html) {
  const S = await shelfCode(), got = words.trim().length < 12 ? [] : S.paste.fromPaste(words, html);
  if (!got.length) return S.ui.note(words.trim() ? "Paste a whole answer: a table, a plan, an email, a recipe, some code." : "Copy an answer from your AI, then paste it here.");
  const x = got.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
  if (f) f.stop();
  S.V.open(x, { icon: S.icon(x), keep: { press: () => S.store.put(got, { again: true }).then(() => { S.ui.note("On your shelf, in this browser", ["See my shelf", () => { location.href = at(shelf); }]); return true; }, () => false), see: () => { location.href = at(shelf); } } });
  box.value = "";
}
if (innerWidth < 480) box.placeholder = "Paste an AI's answer";
use.addEventListener("click", (e) => { if (e.target === use) box.focus(); });
use.addEventListener("submit", (e) => { e.preventDefault(); make(box.value, ""); });
box.addEventListener("paste", (e) => { const words = e.clipboardData.getData("text/plain"), html = e.clipboardData.getData("text/html"); if (words.trim().length < 12) return; e.preventDefault(); box.value = words.trim(); setTimeout(() => make(words, html), 260); });
for (const b of $$("[data-try]")) b.addEventListener("click", async () => {
  const S = await shelfCode(), y = S.find(b.dataset.try), answer = y.c.messages.find((m) => m.who === "ai").text;
  box.value = answer.replace(/^\W+/, "").replace(/\s+/g, " ").slice(0, 160); use.classList.add("in");
  setTimeout(() => { use.classList.remove("in"); make(answer, ""); }, 420);
});
for (const el of [box, use]) el.addEventListener("pointerenter", () => { shelfCode(); }, { once: true });
addEventListener("shelf-closed", () => { if (f && !over) f.wake(); });

// ------------------------------------------------------------ the four things that stand on the shelf
const THINGS = ["December budget", "4 Days in Lisbon with a 6-Year-Old", "Portuguese quiz", "Ella's Memory Game"];
const flips = $$(".turn").map((el, k) => ({ el, k, on: null, made: false }));
async function build(c) {
  if (c.made) return; c.made = true;
  const S = await shelfCode(), { x, c: chat } = S.find(THINGS[c.k]), { h } = S.ui, front = $(".t-front", c.el), back = $(".t-back", c.el);
  const answer = chat.messages.find((m) => m.who === "ai").text, codeAt = answer.indexOf("```"), date = S.ui.day(x.t);
  front.replaceChildren(h("div.ans-top", { html: `${S.ui.logo(x.app)}<span></span><small></small>` }), h("div.ans", codeAt >= 0 && codeAt < 400 ? h("pre", answer.slice(answer.indexOf("\n", codeAt) + 1, codeAt + 1500)) : { html: S.T.htmlOf(answer) }));
  $(".ans-top span", front).textContent = x.app; $(".ans-top small", front).textContent = date;
  const { body, foot } = S.V.inside(x);
  back.replaceChildren(h("div.s-top", h("span.s-ic", { icon: S.icon(x) }), h("div.s-name", h("h2", x.title), h("p.quiet", `From ${x.app}, ${date}`))), body, foot);
  if (c.k === 0) { const b = $$(".seg button", body).find((y) => y.textContent === "Chart"); if (b) b.click(); }
  const room = innerWidth < 860 ? 1 : 2; [...foot.children].slice(room).forEach((b) => b.remove());
  foot.append(h("button.b.full", { type: "button", icon: "open", onclick: () => { if (f) f.stop(); S.V.open(x, { icon: S.icon(x) }); } }, "Open it"));
  for (const b of $$("button, a, input, select, summary, iframe", back)) b.tabIndex = -1;      // the same thing opens whole with its own keys
}
function flips3d(t, F) {
  const w = F.L.w, h = F.L.h, narrow = w <= 860;
  for (const c of flips) {
    const u = t - STEP.at(c.k), near = u > -.5 && u < STEP.len + .3;
    if (near) build(c);
    const live = u > -.005 && u < STEP.len + .045;
    if (live !== c.on) { c.on = live; c.el.style.visibility = live ? "visible" : "hidden"; }
    if (!live) continue;
    const inn = smooth(0, .095, u), turn = smooth(.115, .175, u), out = smooth(.285, .365, u), cw = c.w ||= c.el.offsetWidth, ch = c.h ||= c.el.offsetHeight;
    const cx = narrow ? w / 2 : Math.min(w / 2 + 640, w * .97) - cw / 2, cy = narrow ? h - ch / 2 - 22 : h * .53, [hx, hy] = F.where(...STEP.home(c.k)), k = inn * (1 - out);
    const flat = inn === 1 && turn === 1 && out === 0, s = lerp(.1, 1, k), X = lerp(hx, cx, k) - cw / 2, Y = lerp(hy, cy, k) - Math.sin(k * Math.PI) * h * .07 - ch / 2;
    c.el.classList.toggle("flat", flat);
    c.el.style.pointerEvents = flat ? "auto" : "none";
    c.el.style.opacity = clamp(inn * 5) * (1 - smooth(.6, 1, out));
    c.el.style.transform = flat ? `translate(${Math.round(X)}px, ${Math.round(Y)}px)` : `translate(${X}px, ${Y}px) perspective(1500px) scale(${s}) rotateY(${turn * 180 + (1 - inn) * -55 + out * 40}deg) rotateZ(${(1 - inn) * -9 + out * 7}deg)`;
  }
}

// ------------------------------------------------------------ words that come and go on the way
for (const el of $$(".say")) { const a = STEP.at(Number(el.dataset.step)); el.dataset.show = [a + .02, a + .1, a + .275, a + .335].join(); }
const shows = $$("[data-show]").map((el) => ({ el, k: el.dataset.show.split(",").map(Number), through: el.dataset.go === "through", v: -1 }));
function words(t) {
  for (const s of shows) {
    const [a, b, c, d] = s.k, inn = smooth(a, b, t), out = smooth(c, d, t), v = inn * (1 - out), key = Math.round(v * 1000) + (out > 0 ? 5000 : 0);
    if (key === s.v) continue; s.v = key;
    s.el.style.visibility = v > .004 ? "visible" : "hidden"; s.el.style.opacity = v;
    s.el.style.transform = v === 1 ? "none" : s.through && out ? `translateY(${-out * 12}vh) scale(${1 + out * 1.5})` : `translateY(${out ? -out * 46 : (1 - inn) * 54}px)`;
  }
}

// ------------------------------------------------------------ the flight
let over = false, start = null;
const canvas = $("#world");
let f = null;
try { f = calm || spare || !canvas ? null : flight(canvas, world, { small, cells: CELLS, onframe: (t, now, F) => { words(t); flips3d(t, F); if (start && f.ready(start)) { start = null; f.busy = false; f.L.t0 = now / 1000; root.classList.add("flying"); setTimeout(() => { root.classList.add("flown"); ahead(); }, 1100); } }, onlost: () => { const y = innerHeight / 2, leg = $$(".leg, .plan-cards, .d").find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }); still(); if (leg) leg.scrollIntoView(); } }); } catch (e) { console.error(e); }          // a graphics card that will not draw it: the still page
/** The page without the flight: normal sections on still pictures, and the four things stand there ready */
function still() {
  root.classList.add("no-flight"); root.classList.remove("flying");
  const io = new IntersectionObserver((seen) => { for (const e of seen) if (e.isIntersecting) { io.unobserve(e.target); const c = flips.find((y) => y.el === e.target); c.el.classList.add("flat"); c.el.style.pointerEvents = "auto"; build(c); } }, { rootMargin: "500px" });
  for (const c of flips) io.observe(c.el);
}
/** The four things are made in quiet moments, before anyone gets there */
const quiet = (go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 500));
function ahead() { quiet(() => shelfCode().then(async () => { for (const c of flips) await new Promise((r) => quiet(() => build(c).then(r, r))); })); }
addEventListener("resize", () => { for (const c of flips) c.w = c.h = 0; });
if (!f) still();
else {
  window.ramenFlight = f;
  const s = small ? "-s" : "", pic = (n) => f.load(n, { src: n === "band" ? at(`${assets}v2/band-1200.webp`) : here(`art/${n}${s}.webp`) }), paper = (n) => f.load(n, { src: here(`art/sheets/${n}.webp`) });
  for (const [n, d] of Object.entries(DRAWN)) f.load(n, d);
  f.L.t0 = 1e9;
  const groups = [
    [[...FILES.first, ...PAPERS, "noren"], () => [...FILES.first.map(pic), ...PAPERS.map(paper), curtain(here(`art/noren${s}.webp`)).then((c) => f.load("noren", c))]],
    [FILES.room, () => FILES.room.map(pic)],
    [[...FILES.street, "signs"], () => [...FILES.street.map(pic), document.fonts.ready.then(() => signs(at(`${assets}logos/works.svg`))).then((c) => f.load("signs", c))]],
    [FILES.far, () => FILES.far.map(pic)],
  ];
  // whoever comes back into the middle of the page gets that place first
  const far = (g) => (g[0].some((n) => f.near(n)) ? 0 : 1); if (f.t > 1.2) groups.sort((a, b) => far(a) - far(b));
  (async () => { for (const [k, [names, get]] of groups.entries()) { await Promise.all(get()); if (!k) start = names; } })()
    .catch((e) => console.error(e)).then(() => { f.loaded = true; });
}
// the menu's look follows what is under it; when the light part of the page covers the world, the world rests
const day = $("#day"), plans = $(".plan-cards"), foot = $(".foot"), look = () => {
  document.body.classList.toggle("at-foot", foot.getBoundingClientRect().top < 84 + clamp(innerWidth * .11, 74, 168) * .8);
  const y = day.getBoundingClientRect().top, o = y < -40; document.body.classList.toggle("by-day", y < 58 + .56 * clamp(innerWidth * .13, 90, 200)); document.body.classList.toggle("on-cards", plans.getBoundingClientRect().top < 66);
  if (o !== over) { over = o; if (f) f.over = o; if (f && root.classList.contains("flying")) o ? f.stop() : f.wake(); }
};
addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); look();

// ------------------------------------------------------------ small things
import(at(`${assets}stage/frame.js`));                                                  // the whole menu on phones
import(at(`${shelf}ui.js`)).then(({ icon }) => { for (const a of $$("[data-ic]")) a.prepend(icon(a.dataset.ic)); });
const go = () => { const id = location.hash.slice(1), d = id && document.getElementById(id), box2 = d && d.closest("details"); if (box2) box2.open = true; };
addEventListener("hashchange", go); go();
window.ramenHome = true;          // the page's head waits for this word, else it shows the still page
