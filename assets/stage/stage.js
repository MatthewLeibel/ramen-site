// The stage's own small machine (see stage.css): brings the scenes near the window to life, takes the camera into them with the
// scroll, lets the words and the floating things go with it, and starts the things to try when they come near.

import { alive, canvas, warm } from "./alive.js";
import "./frame.js";

const root = document.documentElement, body = document.body, $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ask = (q) => matchMedia(q).matches, calm = ask("(prefers-reduced-motion: reduce)"), spare = !!(navigator.connection && navigator.connection.saveData);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a || 1e-6)); return k * k * (3 - 2 * k); };
const here = (p) => new URL(p, import.meta.url).href, assets = here("../");
const still = calm || spare || root.classList.contains("no-stage"); let flat = false;       // the page's head has looked already, before anything was drawn
// no 3D here after all (an old graphics card, a computer without one): the pictures stand still, all the rest goes on and nothing changes its place
if (!still && document.querySelector("[data-scene], [data-art]")) try { flat = !warm(); } catch (e) { console.warn(e); flat = true; }
root.classList.toggle("no-stage", still); body.classList.toggle("calmed", calm);

// ------------------------------------------------------------ the scenes
const parts = (s, d) => (s ? s.split(",").map(Number) : d);
const scenes = [];
/** box: what holds the canvas; leg: the stretch of scroll it belongs to (null for a band at the foot of a section) */
// how far a picture is gone into at most: beyond this what stands in front gets ragged edges (looked at on every page, 24 Dec 2026)
const DEEP = innerWidth < 561 ? .15 : .19;
function scene(box, name, leg) {
  const s = { box, name, leg, api: null, canvas: null, near: false, far: 0, dive: Math.min(DEEP, parts(box.dataset.dive, [leg ? .16 : .05])[0]), from: Math.min(DEEP * .6, parts(box.dataset.from, [0])[0]), at: parts(box.dataset.at, [.5, 1]), eye: parts(box.dataset.eye, [.5, .62]) };
  scenes.push(s); return s;
}
for (const v of $$(".view[data-scene]")) scene(v, v.dataset.scene, v.closest(".leg"));
for (const v of $$(".scene[data-art]")) { const m = /assets\/(v\d\/[\w-]+)\.jpg/.exec(v.dataset.art); if (m) scene(v, m[1], null); }
function wake(s) {
  if (s.api || still || flat) return;
  const m = innerWidth < 561 ? "-m" : "", name = s.name.split("/")[1], c = s.canvas = canvas(); c.setAttribute("aria-hidden", "true"); c.className = s.leg ? "" : "band-view"; s.box.append(c);
  // the still picture below is not even unpacked, unless the network is slow or something fails (the opening's is there from the start)
  const bare = () => { clearTimeout(s.wait); s.box.classList.remove("lit"); }; if (s.leg && s !== scenes[0]) { s.box.classList.add("lit"); clearTimeout(s.wait); s.wait = setTimeout(bare, 1300); }
  try { s.api = alive(c, { ready: () => clearTimeout(s.wait), failed: bare, pic: `${assets}${s.name}${m}.jpg`, deep: here(`deep/${name}${m}-d.webp`), back: here(`deep/${name}${m}-b.webp`), at: s.at, eye: s.eye, sparks: s.leg ? 1 : .6, most: m ? 2 : 1.6 }); } catch (e) { console.warn(e); }
  if (!s.api) { c.remove(); s.canvas = null; bare(); return; }
  s.api.dive = s.now || 0; s.api.on(s.seen === true);
}
function sleep(s) { if (!s.api) return; s.api.end(); s.canvas.remove(); s.api = s.canvas = null; }
if (!still && !flat) {
  const near = new IntersectionObserver((es) => { for (const e of es) { const s = scenes.find((x) => x.box === e.target); s.near = e.isIntersecting; if (s.near) { clearTimeout(s.far); wake(s); } else s.far = setTimeout(() => { if (!s.near) sleep(s); }, 1500); } }, { rootMargin: "70% 0px" });
  const seen = new IntersectionObserver((es) => { for (const e of es) { const s = scenes.find((x) => x.box === e.target); s.seen = e.isIntersecting; if (s.api) s.api.on(s.seen && !document.hidden); } });
  for (const s of scenes) { near.observe(s.box); seen.observe(s.box); }
  document.addEventListener("visibilitychange", () => { for (const s of scenes) if (s.api) s.api.on(!!s.seen && !document.hidden); });
  // the surfaces for the scenes to come are made ready while the opening is looked at
  if (scenes.length > 1) addEventListener("load", () => { for (let i = 1; i < Math.min(3, scenes.length); i++) setTimeout(() => { try { warm(); } catch (e) { console.warn(e); } }, 900 + i * 500); });
  let narrow = innerWidth < 561; addEventListener("resize", () => { const n = innerWidth < 561; if (n !== narrow) { narrow = n; for (const s of scenes) if (s.api) { sleep(s); if (s.near) wake(s); } } });
}

// ------------------------------------------------------------ with the scroll
const legs = $$(".leg").map((el) => ({ el, hold: el.querySelector(":scope > .hold"), words: el.querySelector(".words"), show: el.querySelector(".try"), dim: el.querySelector(".dim"), open: el.classList.contains("open"), fade: parts(el.dataset.fade, null), flies: $$(".fly", el).map((f) => ({ f, k: Number(f.dataset.deep || 1) })), edge: el.querySelector(":scope > .edge") }));
// on small windows words and thing scroll past the picture (stage.css): each then comes in when it reaches the window itself
const flow = matchMedia("(max-width: 900px), (max-height: 700px)");
function rise(el, vh, far) {
  const top = el.getBoundingClientRect().top - (el.shift || 0), k = smooth(1.02, .74, top / vh); el.shift = (1 - k) * far;
  el.style.transform = k < .999 ? `translateY(${el.shift}px)` : "none"; el.style.opacity = clamp(k * 1.5); return k;
}
const edges = $$(".edge"), days = $$(".noon, .leg.light"), grounds = $$(".leg, .calm"), foot = document.querySelector(".foot"); let head = ""; let queued = false, px = 0, py = 0, mx = 0, my = 0, moving = 0;
function go() {
  queued = false; const vh = innerHeight, vw = innerWidth;
  body.classList.toggle("moved", scrollY > vh * .12);
  // one line for both, the middle of the menu: with two it stood white on cream for a moment between two parts
  const line = 36 + Math.min(168, Math.max(74, vw * .11)) * .4, here = (e) => { const r = e.getBoundingClientRect(); return r.top <= line && r.bottom > line; } , day = days.find(here); let under = day; if (!under) for (const g of grounds) if (here(g)) under = g;
  if (under || scrollY < 40) body.classList.toggle("by-day", !!day);
  if (under) { const c = (under.sky ||= getComputedStyle(under).getPropertyValue("--sky").trim() || "#fff6e6"); if (c !== head) body.style.setProperty("--head", head = c); }
  if (foot) body.classList.toggle("at-foot", foot.getBoundingClientRect().top < 84 + Math.min(168, Math.max(74, vw * .11)) * .8);
  if (still) return;
  for (const l of legs) {
    const r = l.el.getBoundingClientRect(), by = r.top < vh * 1.9 && r.bottom > -vh * .9; if (by !== l.by) l.el.classList.toggle("at-hand", l.by = by);      // its moving parts get layers of their own in time
    if (r.top > vh * 1.2 || r.bottom < -vh * .2) continue;
    const p = clamp(-r.top / Math.max(1, r.height - l.hold.clientHeight)), inn = clamp(1 - r.top / vh);
    l.p = p;
    if (l.show && flow.matches) { if (l.words) rise(l.words, vh, 60); const k = rise(l.show, vh, 90); if (l.dim) l.dim.style.opacity = k * .8; continue; }
    if (l.words) {
      if (l.fade) { const k = smooth(l.fade[0], l.fade[1], p); l.words.style.transform = k ? `translateY(${-k * 15}vh) scale(${1 + k * .12})` : "none"; l.words.style.opacity = 1 - k; l.words.style.pointerEvents = k > .5 ? "none" : ""; }
      else if (l.open) { const k = smooth(.12, 1, p); l.words.style.transform = k ? `translateY(${-k * 9}vh) scale(${1 + k * .5})` : "none"; l.words.style.opacity = 1 - smooth(.35, .92, p); l.words.style.pointerEvents = p > .6 ? "none" : ""; }
      else { const k = smooth(.34, .92, inn); l.words.style.transform = k < 1 ? `translateY(${(1 - k) * 70}px)` : "none"; l.words.style.opacity = k; }
    }
    if (l.show) { const k = l.open ? 1 : smooth(.5, 1, inn) * .35 + smooth(0, .22, p) * .65; l.show.style.transform = k < .999 ? `translateY(${(1 - k) * 16}svh) rotate(${(1 - k) * -1.6}deg)` : "none"; l.show.style.opacity = clamp(k * 2.9); }
    if (l.dim) l.dim.style.opacity = smooth(0, .3, p);
    for (const { f, k } of l.flies) { f.style.setProperty("--fx", `${(px * 16 * k).toFixed(1)}px`); f.style.setProperty("--fy", `${(py * 10 * k - (l.open ? p : inn - 1 + p) * 120 * k).toFixed(1)}px`); }
  }
  for (const s of scenes) {
    const r = (s.leg || s.box).getBoundingClientRect(); if (r.top > vh * 1.8 || r.bottom < -vh * .8) continue;
    if (s.leg) { const p = clamp(-r.top / Math.max(1, r.height - s.box.clientHeight)), before = clamp(r.top / vh), after = clamp(1 - r.bottom / vh); s.now = s.from + (s.dive - s.from) * (p * .9 + after * .1); if (s.api) { s.api.dive = s.now; s.api.lift = before * -.035 + after * .03; } }
    else { const k = clamp((vh - (r.bottom - vw * .5625)) / (vh + vw * .5625)); s.now = k * s.dive; if (s.api) { s.api.dive = s.now; s.api.lift = (k - .5) * .03; } }
  }
  for (const e of edges) { const r = e.getBoundingClientRect(), by = r.top < vh * 1.7 && r.bottom > -vh * .7; if (by !== e.by) e.classList.toggle("at-hand", e.by = by); if (r.top < vh && r.bottom > 0) e.style.setProperty("--slip", `${((r.top / vh - .5) * 90).toFixed(1)}px`); }
}
/** Headlines: the plain part and the coloured part stand on lines of their own whenever that needs no line more; otherwise the lines are
    made about equally long (Safari leaves headlines with a coloured part out of text-wrap: balance, so there it is done here) */
const apple = navigator.vendor.startsWith("Apple"), heads = $$("main h1, main h2").filter((h) => h.matches("h1, .leg h2, .big-h, .shelfy h2") && !h.closest(".paper, .pin, .sr-only, dialog") && ![...h.children].some((c) => getComputedStyle(c).display === "block")).map((h) => {
  const s = [...h.children].find((c) => c.matches(".shine")); if (!s || s.previousElementSibling || !(s.previousSibling && s.previousSibling.data || "").trim() || (s.nextSibling && s.nextSibling.data || "").trim()) return { h };
  const lead = document.createElement("span"); lead.className = "h-lead"; lead.append(s.previousSibling); h.prepend(lead); return { h, s, lead };
});
function compose({ h, s, lead }) {
  h.classList.remove("h-parts"); h.style.maxWidth = h.style.marginInline = ""; const c = getComputedStyle(h), high = parseFloat(c.lineHeight), rows = () => Math.round(h.offsetHeight / high), n = rows(), room = h.clientWidth; if (n < 2 || !room) return;
  if (s) { h.classList.add("h-parts"); const a = lead.offsetWidth, b = s.offsetWidth; const whole = /[.!?]\s*$/.test(lead.textContent) && h.closest(".beside") ? 1 : 0; if (rows() <= n + whole && Math.min(a, b) > Math.max(a, b) * .3) return; h.classList.remove("h-parts"); }      // two sentences beside a thing stay apart, even if that takes a line more
  if (!apple) return; if (c.textAlign === "center") h.style.marginInline = "auto";
  let a = room * .4, b = room; while (b - a > 5) { const m = (a + b) / 2; h.style.maxWidth = `${m}px`; if (rows() > n || h.scrollWidth > m + 1) a = m; else b = m; } h.style.maxWidth = `${Math.ceil(b)}px`;
}
/** What floats in an opening keeps clear of its words, its buttons and the others, whatever the window's size: it moves down, or stays away */
const letters = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange(), out = []; while (w.nextNode()) if (w.currentNode.data.trim()) { r.selectNodeContents(w.currentNode); out.push(...r.getClientRects()); } return out; };
function clear() {
  for (const l of legs) {
    if (!l.open || !l.words || !l.flies.length) continue; const was = l.words.style.transform; l.words.style.transform = "none"; for (const { f } of l.flies) f.style.cssText = f.style.cssText.replace(/margin-top:[^;]*;?|visibility:[^;]*;?/g, "");
    const top = l.hold.getBoundingClientRect().top, solid = [...l.words.querySelectorAll("h1, p")].flatMap(letters).concat([...l.words.querySelectorAll(".btn, input")].map((b) => b.getBoundingClientRect())).map((r) => ({ left: r.left - 12, right: r.right + 12, top: r.top - 12, bottom: r.bottom + 12 }));
    for (const { f } of l.flies) {
      if (!f.offsetWidth) continue; const b = f.getBoundingClientRect(), fx = parseFloat(f.style.getPropertyValue("--fx")) || 0, fy = parseFloat(f.style.getPropertyValue("--fy")) || 0, r = { left: b.left - fx, right: b.right - fx, top: b.top - fy, bottom: b.bottom - fy }; let down = 0;
      for (let k = 0; k < 12; k++) { const s = solid.find((x) => r.left < x.right && x.left < r.right && r.top + down < x.bottom && x.top < r.bottom + down); if (!s) break; down = s.bottom - r.top + 2; }
      if (r.bottom + down - top > l.hold.clientHeight * .96) f.style.visibility = "hidden"; else { if (down) f.style.marginTop = `${Math.round(down)}px`; solid.push({ left: r.left - 6, right: r.right + 6, top: r.top + down - 6, bottom: r.bottom + down + 6 }); }
    }
    l.words.style.transform = was;
  }
}
{ let wait = 0, wide = innerWidth; const settle = () => { heads.forEach(compose); clear(); }; settle(); document.fonts.ready.then(settle); addEventListener("resize", () => { if (innerWidth === wide && ask("(hover: none)")) return; wide = innerWidth; clearTimeout(wait); wait = setTimeout(settle, 160); }); }
const ask2 = () => { if (!queued) { queued = true; requestAnimationFrame(go); } };
addEventListener("scroll", ask2, { passive: true }); addEventListener("resize", ask2); go();
if (!still && ask("(hover: hover)")) {
  let was = 0; const glide = (now) => { const soft = 1 - .91 ** (was ? Math.min(6, (now - was) / 16.7) : 1); was = now; px += (mx - px) * soft; py += (my - py) * soft; for (const s of scenes) if (s.api) { s.api.x = -mx; s.api.y = -my; } ask2(); if (Math.abs(mx - px) + Math.abs(my - py) > .004) requestAnimationFrame(glide); else moving = was = 0; };
  addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; if (!moving) { moving = 1; requestAnimationFrame(glide); } }, { passive: true });
}

// ------------------------------------------------------------ plain parts come in when they are reached
const parts2 = $$(".pins, .figs, .sites, .versus"); for (const p of parts2) [...p.children].forEach((c, i) => c.style.setProperty("--i", i));
if (calm || !("IntersectionObserver" in window)) for (const p of parts2) p.classList.add("in");
else { const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add("in"); } }, { rootMargin: "0px 0px -12% 0px" }); for (const p of parts2) io.observe(p); }
for (const c of $$(".cmdl:not(.own), .code")) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Copy"; b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(c.querySelector("code").textContent.trim()); b.textContent = "Copied"; } catch { b.textContent = "Press Ctrl+C"; getSelection().selectAllChildren(c.querySelector("code")); } setTimeout(() => { b.textContent = "Copy"; }, 1800); }); c.append(b); }

if (!calm && "IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { for (const e of es) e.target.style.animationPlayState = e.isIntersecting ? "running" : "paused"; }); for (const s of $$(".shine, .fly > *")) io.observe(s); }

// ------------------------------------------------------------ pages to read: the pin beside the text, and links to a closed answer
const toc = document.querySelector(".toc2");
if (toc) {
  const links = [...toc.querySelectorAll("a")], parts = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))), pin = document.createElement("span"); pin.className = "pin-at"; toc.querySelector("ol").append(pin); let on = -1;
  const mark = () => { let k = 0; parts.forEach((x, i) => { if (x && x.getBoundingClientRect().top < innerHeight * .34) k = i; }); if (k === on) return; on = k; links.forEach((a, i) => a.classList.toggle("on", i === k)); const a = links[k]; pin.style.setProperty("--y", `${a.offsetTop + Math.min(a.offsetHeight, 36) / 2 - 9.5}px`); if (toc.scrollHeight > toc.clientHeight) toc.scrollTo({ top: a.offsetTop - toc.clientHeight / 2, behavior: calm ? "auto" : "smooth" }); };
  addEventListener("scroll", mark, { passive: true }); addEventListener("resize", () => { on = -1; mark(); }); mark();
}
/** A link to a part of the page: a closed answer opens, and the part stays in its place while things above it still arrive, until the visitor moves */
let landing = 0;
const land = (first) => {
  const id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id); if (!el) return; const d = el.closest("details"), closed = d && !d.open; if (d) d.open = true;
  const me = ++landing, place = () => Math.round(el.getBoundingClientRect().top + scrollY), jump = () => el.scrollIntoView({ block: "start", behavior: "instant" }), t0 = performance.now(); let y = place(), at = scrollY, rest = 0;
  if (first) jump(); else if (closed) el.scrollIntoView({ block: "start" });
  const step = (now) => {
    if (me !== landing || now - t0 > 6000) return; rest = Math.abs(scrollY - at) < 1 ? rest + 1 : 0; at = scrollY;          // a smooth ride there ends first
    if ((first || rest > 7) && Math.abs(place() - y) > 1) { y = place(); jump(); } requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(e, () => { landing++; }, { passive: true, capture: true });
addEventListener("hashchange", () => land()); land(true);

// ------------------------------------------------------------ things to try
const tries = $$("[data-demo]");
if (tries.length) {
  let code = null; const get = () => (code ||= import("./demos.js")), begin = (t) => { if (t.woken) return; t.woken = true; io.unobserve(t); get().then((d) => d.start(t, { still: calm })).catch((x) => console.error(x)); }, io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) begin(e.target); }, { rootMargin: "110% 0px" });
  if (!spare) addEventListener("load", () => setTimeout(() => get().then((d) => d.fetch(tries)).catch(() => {}), 1200));                  // their code comes while the opening is still being looked at
  for (const t of tries) io.observe(t);
  // with the keyboard: all of them are there from the first Tab on, and the one that gets the focus stands where it can be seen
  addEventListener("keydown", (e) => { if (e.key === "Tab") tries.forEach(begin); });
}
addEventListener("focusin", (e) => {
  if (still || flow.matches || !e.target.matches(":focus-visible")) return; const l = legs.find((x) => x.el.contains(e.target)); if (!l || l.el.classList.contains("tall")) return;
  const top = l.el.getBoundingClientRect().top + scrollY, room = l.el.offsetHeight - innerHeight, at = (scrollY - top) / Math.max(1, room), want = l.show && !l.open ? .6 : 0;
  if (want ? at < .24 || at > 1 : at < -.02 || at > .3) scrollTo({ top: top + room * want, behavior: "instant" });
});

window.ramenStage = { scenes, legs };
