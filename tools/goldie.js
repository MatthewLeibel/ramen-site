// Goldie, the AI with a three-second memory: who says what when. Her head is goldie-brain.js, her body goldie-bowl.js (25 December 2026).
// No AI, nothing is sent. The notes on her bowl and how often you have met stay in this browser.
import { goldie, nameIn } from "./goldie-brain.js";
import { bowl } from "./goldie-bowl.js";

const root = document.querySelector("[data-goldie]"), $ = (q) => root.querySelector(q), KEY = "ramen-goldie", URL_ = "https://getramenai.com/goldie/";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches;
const g = goldie(), b = bowl($("[data-tank]"), { calm });
const keep = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
let met = keep.met || 0, notes = (keep.notes || []).filter((x) => typeof x === "string").slice(0, 3), since = keep.since || 0, turn = 0, idle = 0, idled = 0, knew = 0, meals = 0, name = "", asked = 0, sound = false, ctx = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ met, notes, since })); } catch { /* a private window */ } };
const wait = (ms, me) => new Promise((r) => setTimeout(() => r(me === turn), ms));

// ------------------------------------------------------------------ sounds, only when somebody wants them
function blip(from, to, s = .1, v = .12, type = "sine", at = 0) {
  if (!sound) return; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + s); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + s + .02);
}
const SOUND = { blub: () => { blip(260, 620, .09); blip(320, 760, .08, .09, "sine", .1); }, pop: () => blip(900, 180, .07, .1), lose: () => { blip(620, 150, .5, .1); }, note: () => { blip(150, 70, .09, .3, "triangle"); }, joy: () => { [523, 659, 784, 1047].forEach((f, i) => blip(f, f * 1.01, .16, .09, "triangle", i * .09)); }, say: () => blip(380 + Math.random() * 260, 420 + Math.random() * 260, .035, .035, "triangle") };

// ------------------------------------------------------------------ what stands on the page
const sayBox = $("[data-say]"), youBox = $("[data-you]"), input = $("[data-in]"), lamps = $("[data-lamps]"), card = $("[data-card]");
const light = (n) => [...lamps.children].forEach((x, i) => x.classList.toggle("on", i < n));
function told(text) { youBox.textContent = text; youBox.hidden = !text; youBox.classList.remove("gone"); }
function status() {
  const el = $("[data-met]");
  if (notes.length && since) { const s = Math.max(1, Math.round((Date.now() - since) / 1000)), u = s < 90 ? [s, "second"] : s < 5400 ? [Math.round(s / 60), "minute"] : s < 129600 ? [Math.round(s / 3600), "hour"] : [Math.round(s / 86400), "day"]; el.textContent = knew ? `She’s known you for ${u[0]} ${u[1]}${u[0] === 1 ? "" : "s"}.` : ""; }
  else el.textContent = met > 1 ? `You’ve met for the first time ${met} times.` : met ? "You’ve met for the first time." : "";
}
setInterval(status, 1000);

async function talk(text, mood, me, atOnce = calm) {
  b.mood(mood); card.classList.remove("gone"); $("[data-live]").textContent = text; sayBox.textContent = "";
  const seen = document.createElement("span"), rest = document.createElement("span"); rest.className = "gd-rest"; sayBox.append(seen, rest); rest.textContent = text;
  if (atOnce) { seen.textContent = text; rest.textContent = ""; return wait(200, me); }
  const all = [...text], t0 = performance.now(); let due = 0, n = 0; const when = all.map((ch) => { const at = due; due += ch === "…" ? 430 : /[.!?]/.test(ch) ? 95 : 23; return at; });          // by the clock, so a slow machine doesn't slow her down
  while (n < all.length) {
    const t = performance.now() - t0, was = n; while (n < all.length && when[n] <= t) n++;
    if (n > was) { seen.textContent = all.slice(0, n).join(""); rest.textContent = all.slice(n).join(""); if (Math.floor(n / 3) > Math.floor(was / 3) && /[\p{L}\d]/u.test(all[n - 1])) SOUND.say(); b.talk(all[n - 1] !== "…"); }
    if (!(await wait(23, me))) return false;
  }
  if (!(await wait(due - when[all.length - 1], me))) return false;
  b.talk(false); return true;
}

const QUICK = [["Tell me a joke", "Are you an AI?"], ["What’s my name?", "Write me a poem"], ["Do you know ChatGPT?", "2 + 2?"], ["I love you", "Write my email"], ["What’s water?", "There’s a cat!"], ["You’re useless", "Tell me a story"]];
function quick() {
  const box = $("[data-quick]"), list = QUICK[asked++ % QUICK.length]; box.textContent = "";
  for (const t of list) { const x = document.createElement("button"); x.type = "button"; x.textContent = t; x.onclick = () => answer(t); box.append(x); }
}

// ------------------------------------------------------------------ the loop: hello, three seconds, gone
async function greet() {
  const me = ++turn; clearTimeout(idle); light(3); told(""); const h = g.hello(notes);
  if (!h.known) met++; if (met >= 3) root.classList.add("pad"); if (met >= 5) root.classList.add("cat"); save(); status(); quick();
  if (!(await talk(h.say, h.known ? "happy" : h.mood, me))) return;
  if (h.then) {
    b.mood("read"); b.look(.8, -.5); if (!(await wait(calm ? 100 : 950, me))) return; SOUND.joy(); b.hearts(7); knew++; status(); if (!(await talk(h.then, "love", me))) return;
    b.look(.3, 0); if (!root.classList.contains("knows") && (await wait(1500, me))) { root.classList.add("knows"); $("[data-idea]").hidden = false; }
  } else if (idled < 2) idle = setTimeout(() => { if (me === turn && !input.value.trim() && !root.classList.contains("writing")) { idled++; lose(me); } }, calm ? 14000 : 7000);
}
async function hold(me) { for (let n = 3; n > 0; n--) { light(n); if (!(await wait(1000, me))) return; } light(0); lose(me); }
async function lose(me) {
  b.talk(false); b.mood("blank"); SOUND.lose(); g.forget(); if (!(await wait(620, me))) return;
  card.classList.add("gone"); youBox.classList.add("gone"); b.blub(9); SOUND.pop(); const s = b.round(1.3); if (!(await wait(s * 1000, me))) return; greet();
}
async function answer(text) {
  const t = String(text).trim().slice(0, 600); if (!t) return; const me = ++turn; clearTimeout(idle); idled = 9; light(3); told(t); b.talk(false); SOUND.blub();
  const r = g.hear(t, notes); if (r.name) name = r.name; if (r.kind === "cat" || /\bcats?\b/i.test(t)) root.classList.add("cat");
  if (!(await wait(calm ? 60 : 330, me))) return; if (r.mood === "love") b.hearts(r.known ? 5 : 3);
  if (!(await talk(r.say, r.mood, me, calm || !!r.link))) return;
  if (r.link) { const a = document.createElement("a"); a.href = r.link; a.rel = "noopener"; a.textContent = "findahelpline.com"; sayBox.textContent = r.say.replace("findahelpline.com", ""); sayBox.append(a); return; }          // this one she lets stand
  if (await wait(500, me)) hold(me);
}
async function feed() {
  const me = ++turn; clearTimeout(idle); idled = 9; light(3); meals++; told(""); b.feed(); b.look(-.1, -.8); b.mood("shock"); if (!(await wait(calm ? 200 : 1500, me))) return;
  b.look(.3, 0); SOUND.blub(); const r = g.eat(); if (!(await talk(r.say, r.mood, me))) return; if (meals > 1) { $("[data-met]").textContent = `That was meal no. ${meals}.`; } if (await wait(500, me)) hold(me);
}

// ------------------------------------------------------------------ notes on the glass
const pen = $("[data-pen]"), area = pen.querySelector("textarea");
function hang(fresh = -1) {
  const box = $("[data-notes]"); box.textContent = "";
  notes.forEach((t, i) => { const n = document.createElement("div"), p = document.createElement("span"), x = document.createElement("button"); n.className = `gd-note${i === fresh ? " fresh" : ""}${t.length > 26 ? " long" : ""}`; n.style.setProperty("--i", i); p.textContent = t; x.type = "button"; x.setAttribute("aria-label", `Take off the note: ${t}`); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'; x.onclick = () => { notes.splice(i, 1); if (!notes.length) { since = 0; knew = 0; } hang(); save(); status(); SOUND.pop(); if (!notes.length) greet(); }; n.append(p, x); box.append(n); });
  root.classList.toggle("noted", notes.length > 0); root.classList.toggle("full", notes.length > 2); $("[data-pad-t]").textContent = notes.length ? "One more note" : "Stick a note on her bowl";
}
function write(on = true) {
  if (on && notes.length > 2) return;
  root.classList.toggle("writing", on); pen.hidden = !on; if (!on) return;
  clearTimeout(idle); area.value = notes.length ? ["", "I like ", "My cat is called "][notes.length] || "" : `My name is ${name}`; area.focus({ preventScroll: true }); area.setSelectionRange(area.value.length, area.value.length);
}
async function stick() {
  let t = area.value.replace(/\s+/g, " ").trim().slice(0, 60); if (!t || /^my name is$/i.test(t)) { area.focus(); pen.classList.remove("no"); void pen.offsetWidth; pen.classList.add("no"); return; }
  if (!notes.length && nameIn(t, true) === t) t = `My name is ${t}`;
  notes.push(t); since ||= Date.now(); save(); write(false); hang(notes.length - 1); SOUND.note(); if (touch) area.blur(); else input.focus({ preventScroll: true }); idled = 9; const me = ++turn; b.nod(); b.mood("shock"); b.look(.8, -.5); if (await wait(calm ? 200 : 900, me)) { g.forget(); greet(); }
}

// ------------------------------------------------------------------ hands
$("[data-form]").addEventListener("submit", (e) => { e.preventDefault(); const t = input.value; if (!t.trim()) return input.focus(); input.value = ""; answer(t); });
$("[data-feed]").onclick = feed; $("[data-pad]").onclick = () => write(pen.hidden); $("[data-pen-x]").onclick = () => { write(false); $("[data-pad]").focus({ preventScroll: true }); }; $("[data-on]").onclick = () => root.classList.add("on");  pen.addEventListener("submit", (e) => { e.preventDefault(); stick(); });
area.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); stick(); } if (e.key === "Escape") { write(false); $("[data-pad]").focus({ preventScroll: true }); } });
$("[data-sound]").onclick = (e) => { sound = !sound; e.currentTarget.setAttribute("aria-pressed", String(sound)); if (sound) SOUND.blub(); };
input.addEventListener("focus", () => b.look(.75, .55)); input.addEventListener("input", () => b.look(.4 + Math.min(.6, input.value.length * .03), .55));
if (!touch) root.addEventListener("pointermove", (e) => { if (root.classList.contains("writing") || document.activeElement === input) return; const r = $("[data-tank]").getBoundingClientRect(); b.look((e.clientX - r.left - r.width * .55) / (r.width * .7), (e.clientY - r.top - r.height * .5) / (r.height * .7)); }, { passive: true });
for (const s of root.querySelectorAll("[data-share]")) s.onclick = async () => {
  const text = notes.length ? "It took one note, and now Goldie knows me." : `Goldie and I have met for the first time ${Math.max(1, met)} time${met > 1 ? "s" : ""}.`, was = s.textContent;
  try { if (touch && navigator.share) { await navigator.share({ title: "Goldie, the AI with a three-second memory", text, url: URL_ }); return; } await navigator.clipboard.writeText(`${text} ${URL_}`); s.textContent = "Link copied"; } catch (e) { if (e?.name === "AbortError") return; s.textContent = "getramenai.com/goldie"; }
  setTimeout(() => { s.textContent = was; }, 2200);
};
// a phone with its keyboard open: everything stays in sight above it
const vv = window.visualViewport;
if (vv && touch) { const fit = () => { const small = document.activeElement === input || document.activeElement === area; root.classList.toggle("typing", small && vv.height < innerHeight * .8); root.style.setProperty("--H", small && vv.height < innerHeight * .8 ? `${Math.max(300, Math.round(vv.height))}px` : ""); if (small) scrollTo(0, 0); }; vv.addEventListener("resize", fit); for (const e of [input, area]) { e.addEventListener("focus", () => setTimeout(fit, 60)); e.addEventListener("blur", () => setTimeout(fit, 120)); } }

hang(); if (notes.length) root.classList.add("pad"); root.classList.add("ready"); setTimeout(greet, calm ? 0 : 450);
window.ramenGoldie = { g, b, answer, greet, write, stick, get notes() { return notes; }, get met() { return met; } };          // for our own tests
