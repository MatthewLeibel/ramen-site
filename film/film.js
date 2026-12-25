// The New Year's fishbowl in 24 seconds, upright, in three languages (?l=es). Goldie, her bowl and the paper animals are the page's own
// (site/tools/goldie-bowl.js, origami.js), drawn live. The tune is "Auld Lang Syne" (music.py, 20 to 30), older than any right.
import * as K from "./kit.js";
import { bowl } from "/tools/goldie-bowl.js";
import { fold } from "/tools/origami.js";

const { $, el, clamp, lerp, seg, out, inn, io, back, rnd, put, see, say, words, burst, ring, once } = K;
const LONG = 24, FPS = 30, Q = new URLSearchParams(location.search), L = Q.get("l") || "en", STILL = Q.has("cover");     // the cover: the full bowl with its headline still there
const TEXT = {
  en: { one: ["Christmas", "is over."], two: ["Now fill", "your 2027."], ask: "Fill my 2027!", yes: "On my way!", day: ["A wish for", "every day."], lock: ["Nobody can", "read them."], what: "Read what?", end: ["Make yours.", "It’s free."], url: "getramenai.com/fishbowl", me: "SAM", wishes: [["Laugh every day.", "Mia"], ["May you finally find your keys.", "Leo"], ["Eat well, my love.", "Grandma"]], date: (d, m) => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m]} ${d}` },
  es: { one: ["¿Ya abriste", "tu árbol?"], two: ["Ahora llena", "tu 2027."], ask: "¡Llena mi 2027!", yes: "¡Ya voy!", day: ["Un deseo para", "cada día."], lock: ["Nadie puede", "leerlos."], what: "¿Leer qué?", end: ["Crea la tuya.", "Es gratis."], url: "getramenai.com/es/pecera", me: "SOFI", wishes: [["Que rías cada día.", "Ana"], ["Que por fin encuentres tus llaves.", "Luis"], ["Que comas bien, mi amor.", "Abuela"]], date: (d, m) => `${d} ${["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][m]}` },
  pt: { one: ["Já abriu", "sua árvore?"], two: ["Agora encha", "o seu 2027."], ask: "Encha o meu 2027!", yes: "Já vou!", day: ["Um desejo para", "cada dia."], lock: ["Ninguém", "consegue ler."], what: "Ler o quê?", end: ["Crie o seu.", "É grátis."], url: "getramenai.com/pt/aquario", me: "BIA", wishes: [["Que você ria todo dia.", "Ana"], ["Que você ache suas chaves.", "Léo"], ["Come direitinho, meu amor.", "Vovó"]], date: (d, m) => `${d} ${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][m]}` },
}[L];

// ------------------------------------------------------------ the bowl moves by the film's own hand: one step for every picture, the same on every machine
let job = null, steps = 0, B = null, seed = 20270101;
window.requestAnimationFrame = (f) => { job = f; return 1; }; window.cancelAnimationFrame = () => { job = null; };
Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const step = () => { const f = job; job = null; if (f) f(++steps * 1000 / FPS); };

// ------------------------------------------------------------ when what happens
const FOLDS = [[8, 1], [6, 4], [3, 2]], WET = [8, 10, 12], FALL = .84;                         // cat, whale, heart: when each is in the water; it needs .84 s from the hand
const RUSH = [12.0, 12.2, 12.4, 12.6, 12.8, 13.0], MANY = Array.from({ length: 40 }, (_, i) => [[0, 3, 7, 4, 1, 8, 2, 6, 5][i % 9], (i * 3 + 1) % 7]);
const COUNT = (t) => (t < 8 ? 5 : t < 10 ? 6 : t < 12 ? 7 : Math.round(8 + 357 * seg(t, 12.2, 13.9) ** 1.7));
const X = 270, Y0 = 548, R = 184;                                                               // the glass

const ui = $("#ui"), you = el("div", "you abs", TEXT.ask, ui), link = el("div", "you link abs", TEXT.url, ui), they = el("div", "they abs", TEXT.yes, ui);
const wish = TEXT.wishes.map(([w, n]) => el("div", "wish abs", `${w}<b>${n}</b>`, ui)), card = el("div", "card abs", TEXT.what, ui), flag = el("div", "flag abs", "", ui), clock = el("div", "clock abs", "", ui);
const lock = el("div", "lock abs", `<svg viewBox="0 0 104 122"><g id="bow"><path d="M27 60V38a25 25 0 0 1 50 0v22" fill="none" stroke="#170d15" stroke-width="21" stroke-linecap="round"/><path d="M27 60V38a25 25 0 0 1 50 0v22" fill="none" stroke="#fff3e2" stroke-width="10" stroke-linecap="round"/></g><rect x="6" y="52" width="92" height="66" rx="15" fill="#ffc64f" stroke="#170d15" stroke-width="6"/><path d="M12 98q40 14 80 0v8q0 9-9 9H21q-9 0-9-9z" fill="#dd9122"/><circle cx="52" cy="79" r="9.5" fill="#170d15"/><path d="M52 82v17" stroke="#170d15" stroke-width="8" stroke-linecap="round"/></svg>`, ui);
const url = el("div", "addr abs", `<b>${TEXT.url}</b>`, ui); for (const e of ui.children) { e.style.top = "0px"; see(e, false); }

/** What happens to the fish and the paper, once each. */
function fish(t) {
  once("start", t, 0, () => { B.paper(MANY.slice(20, 22)); B.mood("happy"); B.look(-.1, -.5); B.blub(6); });
  [0, .5, 1].forEach((a, i) => once(`first${i}`, t, a, () => { B.hold(...MANY[22 + i]); B.drop(); }));
  once("year", t, 2, () => { B.write([TEXT.me, "2027"]); B.mood("love"); B.hearts(6); }); once("back", t, 3.6, () => { B.mood("happy"); B.look(.2, -.6); }); once("read", t, 4.4, () => B.look(.5, -.9));
  WET.forEach((a, i) => { once(`hear${i}`, t, a - 1.9, () => { B.mood(i === 1 ? "confused" : "happy"); B.look(0, -1); }); once(`hold${i}`, t, a - FALL - .06, () => B.hold(...FOLDS[i])); once(`drop${i}`, t, a - FALL, () => { B.drop(); B.mood("love"); }); });
  once("oma", t, 12.2, () => B.hearts(9)); RUSH.forEach((a, i) => once(`rush${i}`, t, a, () => { B.hold(...MANY[i + 9]); B.drop(); })); once("full", t, 13.86, () => { B.paper(MANY); B.blub(14); B.mood("shock"); });
  once("proud", t, 14.2, () => { B.mood("proud"); B.look(-.1, 0); }); once("blank", t, 15.1, () => { B.mood("blank"); B.talk(true); }); once("hush", t, 15.6, () => B.talk(false)); once("up", t, 16, () => { B.mood("happy"); B.look(.1, -1); }); once("oh", t, 17.5, () => B.mood("shock"));
  once("open", t, 18, () => { B.mood("love"); B.hearts(12); B.blub(12); }); for (let i = 0; i < 15; i++) once(`lift${i}`, t, 18.05 + i * .14, () => B.lift(i % 5));
  once("cheer", t, 19.6, () => B.hearts(8)); once("end", t, 21, () => { B.mood("happy"); B.look(-.1, 0); B.hearts(6); }); once("wink", t, 22.6, () => B.mood("love"));
}

// ------------------------------------------------------------ the sky and the year
const c = $("#year").getContext("2d"), INK = "#170d15", GAY = ["#ffb46a", "#ff8fb0", "#fff3e2", "#a9e6d8", "#c9a6ff", "#ffd95c"]; c.scale(2, 2);
function rocket(x, y, u, i, far) {
  if (u < 0 || u > 1.5) return; const k = u / 1.5, o = 1 - (1 - Math.min(1, k * 1.25)) ** 3; c.lineCap = "round";
  for (let n = 0; n < 18; n++) { const a = (n + (n % 2) * .4) / 18 * 6.283 + i, f = far * (n % 2 ? .62 : 1), from = f * Math.max(.12, o * o * .96), to = f * o, fall = 30 * k * k; if (to - from < 1.5) continue; c.globalAlpha = Math.min(1, (1 - k) * 3); c.beginPath(); c.moveTo(x + Math.cos(a) * from, y + Math.sin(a) * from + fall); c.lineTo(x + Math.cos(a) * to, y + Math.sin(a) * to + fall); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = GAY[(i + (n % 2) * 3) % 6]; c.stroke(); }
  c.globalAlpha = 1;
}
function year(t) {
  c.clearRect(0, 0, 540, 960); c.globalAlpha = .3; c.strokeStyle = INK; c.lineWidth = 2.2; for (const [y, a, b] of [[797, -8, 10], [851, 7, -9], [902, -6, 9], [948, 6, -4]]) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(160, y + a, 350, y + b, 540, y + a / 2); c.stroke(); } c.globalAlpha = 1;      // the grain of the wood
  [[18, 270, 210, 190], [18.95, 96, 236, 130], [19.8, 452, 210, 140], [20.75, 90, 330, 110], [21.65, 462, 336, 116], [22.6, 74, 300, 120], [23.4, 470, 296, 110]].forEach(([a, x, y, far], i) => rocket(x, y, t - a, i, far));
  if (t < 2) return; const n = COUNT(t), here = seg(t, 2, 2.95) * 365, gold = seg(t, 18, 18.2) * (1 - seg(t, 18.2, 19.4)); c.lineCap = "butt";
  for (let i = 0; i < 365 && i < here; i++) { const a = -Math.PI / 2 + (i + .5) / 365 * 6.28319, on = i < n, x = Math.cos(a), y = Math.sin(a), young = clamp((here - i) / 26), far = on ? 232 + gold * 14 : lerp(238, 219, young); if (on) { c.strokeStyle = "rgba(255, 170, 50, .3)"; c.lineWidth = 6; c.beginPath(); c.moveTo(X + x * 205, Y0 + y * 205); c.lineTo(X + x * (far + 2), Y0 + y * (far + 2)); c.stroke(); } c.beginPath(); c.moveTo(X + x * 206, Y0 + y * 206); c.lineTo(X + x * far, Y0 + y * far); c.lineWidth = on ? 2.9 : 1.9; c.strokeStyle = on || young < 1 ? "#ffd95c" : "rgba(255, 243, 226, .6)"; c.stroke(); }
  const show = t >= 8 && t < 14.6; if (see(flag, show)) { const d = new Date(2027, 0, Math.max(1, n)), a = -Math.PI / 2 + (n - .5) / 365 * 6.28319, k = back(seg(t, 8, 8.2), 1.8) * (1 - inn(seg(t, 14.45, 14.6))); flag.textContent = TEXT.date(d.getDate(), d.getMonth()); const w = flag.offsetWidth, h = flag.offsetHeight; put(flag, clamp(X + Math.cos(a) * 236 - w / 2, 8, 532 - w), Y0 + Math.sin(a) * 236 - h / 2, { s: k }); }
}

function talk(t) {
  const pop = (e, a, z, x, y, r = 0) => { if (!see(e, t >= a && t < z)) return; const o = seg(t, z - .14, z); put(e, x, y - inn(o) * 24, { s: back(seg(t, a, a + .2), 1.6), r, o: 1 - o }); };
  pop(you, 4, 5.66, 516 - you.offsetWidth, 92, 1.2); pop(link, 4.36, 5.66, 516 - link.offsetWidth, 172, -.6); pop(they, 4.9, 5.66, 24, 238, -2);
  // a wish: written, folded, held over the water
  wish.forEach((e, i) => { const a = WET[i] - 2.3, z = WET[i] - FALL, again = 19 + i * .5, h = e.offsetHeight; if (t >= a && t < z) { see(e, true); const k = io(seg(t, z - .26, z - .02)); put(e, 62 + (1 - out(seg(t, a, a + .2))) * (i % 2 ? 190 : -190), lerp(Math.max(58, 176 - h / 2), 356 - h / 2, k), { s: lerp(back(seg(t, a, a + .22), 1.4), .1, k), r: lerp(i % 2 ? 2 : -2, 215, k), o: 1 - seg(t, z - .06, z) }); e.style.zIndex = 0; }
    else if (see(e, t >= again && t < 21)) { const k = back(seg(t, again, again + .24), 1.3), o = seg(t, 20.84, 21); put(e, 62 + [-8, 9, 0][i], lerp(330, 88 + i * 34, out(seg(t, again, again + .24))), { s: lerp(.2, 1, k) * (1 - .1 * o), r: [-5, 4, -1.5][i] + (1 - k) * 60, o: 1 - o }); e.style.zIndex = i; } });
  if (see(card, t >= 15.2 && t < 15.98)) { const o = inn(seg(t, 15.88, 15.98)); put(card, 80, 128 - o * 10, { s: lerp(.72, 1, back(seg(t, 15.2, 15.4), 1.6)) * (1 - .2 * o), r: 1.1, o: 1 - o }); }
  if (see(clock, t >= 16 && t < 18.95)) { const n = Math.min(4, Math.floor((t - 16) * 2 + 1e-4)), tick = Math.exp(-((t - 16) % .5) * 14) * (t < 18 ? 1 : 0), o = seg(t, 18.8, 18.95); clock.textContent = n < 4 ? `23:59:5${6 + n}` : "00:00:00"; put(clock, 44, 98 - inn(o) * 30, { s: back(seg(t, 16, 16.2), 1.5) * (1 + .045 * tick + .16 * (t >= 18 ? Math.exp(-(t - 18) * 6) : 0)), r: t >= 18 ? Math.sin((t - 18) * 26) * 3 * Math.exp(-(t - 18) * 5) : 0, o: 1 - o }); }
  if (see(lock, t >= 14.2 && t < 18.5)) { const u = t - 18, k = back(seg(t, 14.2, 14.42), 2.2), o = seg(t, 18.12, 18.45), sh = t > 16 && t < 18 ? Math.sin(t * 60) * 1.4 * seg(t, 16, 18) : 0; put(lock, 218 + sh, 640 + (u > 0 ? 300 * u * u - 130 * u : 0), { s: lerp(1.9, 1, k) * (u > 0 ? 1.12 : 1), r: u > 0 ? u * 90 : 0, o: seg(t, 14.2, 14.26) * (1 - o) }); $("#bow").setAttribute("transform", u > 0 ? `translate(0 ${-20 * out(seg(u, 0, .12))}) rotate(${26 * out(seg(u, 0, .16))} 77 60)` : ""); }
  if (see(url, t >= 21.4)) put(url, 0, 706, { s: lerp(.4, 1, back(seg(t, 21.4, 21.7), 1.9)) * (1 + .03 * (t > 22 ? Math.max(0, 1 - ((t % 1) / .3)) : 0)), o: seg(t, 21.4, 21.45) });
}

function rest(t) {
  $("#dim").style.opacity = (.34 * (seg(t, 14, 14.4) - seg(t, 17.96, 18.02))).toFixed(3);
  const near = .05 * io(seg(t, 14.1, 15)) * (1 - io(seg(t, 17.9, 18.1))) + .03 * io(seg(t, 16, 17.9)) * (1 - seg(t, 17.95, 18.05)), shake = t >= 18 && t < 18.6 ? Math.exp(-(t - 18) * 8) * 9 : 0; $("#tank").style.transform = `translate(${(Math.sin(t * 90) * shake).toFixed(2)}px, 0) scale(${(1 + near).toFixed(4)})`; $("#tank").style.transformOrigin = "50% 65%";
}

const ruler = document.createElement("canvas").getContext("2d"), fit = (text, px, max = 486) => { ruler.font = "900 100px Inter"; if ("letterSpacing" in ruler) ruler.letterSpacing = "-5.5px"; return Math.min(px, max / ruler.measureText(text).width * 100); };
function write() {
  const two = (a, b, [one, other], o = {}) => { const p = fit(one, 90), q = fit(other, 90), y = o.y || 84; say(a, b, y, p, [[one, 0]], { tilt: -1.2 }); say(a + (o.gap ?? .1), b, y + Math.max(76, p * 1.02), q, [[other, 1]], { tilt: -1.2 }); };
  two(-.3, 1.95, TEXT.one, { gap: .3 }); two(2.02, 3.95, TEXT.two, { gap: .2 }); two(12.02, STILL ? 14.4 : 13.98, TEXT.day, { gap: .3 }); if (!STILL) two(14.05, 15.15, TEXT.lock, { gap: .15 }); two(21.02, 99, TEXT.end, { gap: .3 });
}

// ------------------------------------------------------------ every picture
function at(t, near = true) {
  if (!B) { B = bowl($("#bowl"), { fold, small: .86, sign: ["", ""] }); for (let i = 0; i < 100; i++) step(); steps = 0; job && (job = ((f) => (n) => f(n + 1e6))(job)); at.n = -1; }
  const n = Math.floor(t * FPS + 1e-4); while (at.n < n) { at.n += 1; fish(at.n / FPS); step(); }              // no picture is skipped, whoever is looking
  if (!near) return;
  K.beat(t, 2, [2, 12, 18], [[14, 18]]); year(t); talk(t); rest(t); K.wipe();
  burst(X, 330, t - 2.02, 34, 300, 5, 620, 1, 8); burst(X, 520, t - 18.02, 70, 420, 71, 560, 1.3, 11); if (t >= 14.24) ring(270, 700, t - 14.24, "#ffe27a");
  K.g.globalAlpha = 1; words(t, LONG); K.flash(t, [[2, .3, .14], [18, .8, .28]]);                              // never more than one flash in a second: fast flicker can hurt people
}
async function ready() {
  document.documentElement.lang = L; await Promise.all(["900 80px Inter", "860 37px Inter", "840 40px Inter", "700 44px Caveat"].map((f) => document.fonts.load(f, "Aá¿ñç"))); await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  if (!document.fonts.check("700 44px Caveat")) console.warn("the handwriting is missing"); write(); return true;
}
window.film = { at, ready: ready() };
