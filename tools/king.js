// The bread of 6 January for a whole group: one link, everybody cuts a slice, and somebody gets the figure (28 December 2026).
// The page is research/stage/pages_king.py, the drawing king-art.js, the server site/worker/king.js. Nobody can see where the figure is before that slice is cut.
//   the page alone      make a bread             #k7m2x9qa      this bread: cut a slice, or see who got what
//   on one screen       in a classroom or a video call: nothing is sent anywhere, the draw is made here
// One page for each kind: /king-cake/ (New Orleans), /es/rosca/ (Mexico, and with a tap or from a Spanish clock the roscón of Spain), /fr/galette/.
// Texts in T() are the king cake's; the Spanish and French words of a page turn them into the rosca and the galette; S() has Spain's own.
import { LANG, T as said } from "../assets/words.js";
import { FIND, KNIFE, cake, piece } from "./king-art.js";
import * as net from "./king-net.js";

const root = document.querySelector("[data-cake]"), KIND = root.dataset.cake, ENGLISH = LANG === "en" && KIND === "rosca";
/** the rosca in English (/virtual-rosca-de-reyes/) has the king cake's sentences with its own words */
const mexican = (t) => ({ "King cake: {0} brings it": "Tamales: {0} brings them", "The next king cake": "Tamales for Candelaria" })[t] || t.replace(/brings the next (?:one|cake)/g, "brings the tamales").replace("bring the next cake", "bring the tamales").replace("The next cake is on you", "The tamales are on you").replace(/\b([Jj])ust cake/g, "$1ust bread").replace(/babies/g, "muñecos").replace(/baby/g, "muñeco").replace("King cake", "Rosca").replace(/(?:king )?cake/g, "rosca");
const T = (text, ...v) => said(ENGLISH ? mexican(text) : text, ...v);
const $ = (q) => root.querySelector(q), HERE = location.href.split(/[?#]/)[0], svg = $("[data-bread]"), big = $("[data-big]");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches, INK = "#170d15";
const PAGE = (x) => (x.k === "rosca" && x.l === "en" ? "/virtual-rosca-de-reyes/" : { king: "/king-cake/", rosca: "/es/rosca/", roscon: "/es/rosca/", galette: "/fr/galette/" }[x.k]), ICON = { king: ["", "baby"], rosca: ["", "doll"], roscon: ["", "bean", "king"], galette: ["", "feve"] };
const SPAIN = (() => { try { return /^(Europe|Africa\/Ceuta|Atlantic\/Canary)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { return false; } })();
let bread = KIND || (LANG === "fr" ? "galette" : LANG === "es" ? (/roscon/.test(location.search + location.hash) || (SPAIN && !/rosca/.test(location.search)) ? "roscon" : "rosca") : "king");
let size = 12, hid = 2, at = null, turn = 0, pick = -1, mineCut = null, busy = false, timer = 0;          // at: the bread in front of us { id, n, k, s, h, c, here }
const S = (text, spain) => (bread === "roscon" ? spain : text), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mark = (name) => { const x = document.createElement("button"); x.hidden = true; x.type = "button"; x.dataset.do = name; root.append(x); x.click(); x.remove(); };          // for our own count: one more, nothing else
const box = (name) => ({ all() { try { return JSON.parse(localStorage.getItem(name)) || {}; } catch { return {}; } }, put(id, x) { try { const a = this.all(); if (x) a[id] = x; else delete a[id]; localStorage.setItem(name, JSON.stringify(a)); } catch { /* a private window */ } } });
const MADE = box("ramen-kings"), CUT = box("ramen-king-cuts"), tidy = (x, most) => [...String(x).replace(/\s+/g, " ").trim()].slice(0, most).join("").trim();
const LINK = /https?:|www\.|[\w-]\.(?:com|net|org|io|app|link|site|online|shop|club|xyz|info|co|ly|gg)\b|\S@\S+\.\S|(?:\d[\s()+-]*){10,}/i;
const names = (l) => { try { return new Intl.ListFormat(LANG, { type: "conjunction" }).format(l); } catch { return l.join(", "); } };

// ------------------------------------------------------------------ the bread on the table
let parts = [];
function bake(kind, n) {
  const c = cake(kind, n); svg.setAttribute("viewBox", c.box); svg.innerHTML = `<defs>${c.defs}</defs>${c.plate}<g data-names></g><g data-slices></g><g data-knife style="display:none"><g transform="rotate(194) translate(12 176)">${KNIFE}</g></g>`; parts = [];
  for (const s of c.slices.slice().sort((x, y) => x.z - y.z)) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "kc-s"); g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.setAttribute("aria-label", S(T("Slice {0}", s.i + 1), `Trozo ${s.i + 1}`)); g.style.setProperty("--x", `${s.out[0].toFixed(1)}px`); g.style.setProperty("--y", `${s.out[1].toFixed(1)}px`); g.innerHTML = s.svg;
    g.addEventListener("click", () => tap(s.i)); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(s.i); } }); $("[data-slices]").append(g); parts[s.i] = { ...s, g };
  }
}
/** the empty places, each with the name of who took it */
function gaps() {
  let t = ""; const taken = new Map((at?.c || []).map((x) => [x[0], x])), px = at?.s > 24 ? 15 : at?.s > 14 ? 19 : 24;
  for (const p of parts) { const x = taken.get(p.i); p.g.classList.toggle("gone", Boolean(x)); p.g.setAttribute("tabindex", x || !root.classList.contains("cut") ? "-1" : "0"); if (!x) continue; const short = [...String(x[1]).split(" ")[0]].slice(0, at.s > 16 ? 6 : 9).join(""), [a, b] = p.spot; t += `${x[2] ? `<g transform="translate(${a.toFixed(1)} ${(b + 6).toFixed(1)}) scale(.42)">${FIND[ICON[bread][x[2]]]}</g>` : ""}<text x="${a.toFixed(1)}" y="${(b + (x[2] ? 26 : 8)).toFixed(1)}" font-size="${px}" class="${x[2] ? "hit" : ""}">${short.replace(/[<&]/g, "")}</text>`; }
  $("[data-names]").innerHTML = t;
}
function choose(i) { pick = i; for (const p of parts) { p.g.classList.toggle("on", p.i === i); p.g.setAttribute("aria-pressed", String(p.i === i)); } $("[data-cut-go]").disabled = i < 0; }

// ------------------------------------------------------------------ the parts of the stage
const PARTS = ["make", "mine", "cut", "got", "over"], no = $("[data-no]"), list = document.querySelector("[data-list]"), H1 = $("h1"), first = H1.innerHTML, LEAD = $("[data-lead]"), lead0 = LEAD.innerHTML, title = document.title;
/** the buttons that name the bread, in Spain's words when it is a roscón */
const SAYS = [["[data-mycut]", "Partir mi trozo"], ["[data-mine] [data-new]", "Hacer otro roscón"], ["[data-got] [data-new]", "Hacer mi propio roscón"], ["[data-over] [data-new]", "Hacer otro roscón"]].map(([q, es]) => ({ b: $(q), es, was: $(q).textContent }));
function stage(name) { for (const x of SAYS) x.b.textContent = S(x.was, x.es); root.classList.remove("busy", ...PARTS); root.classList.add(name); for (const p of PARTS) $(`[data-${p}]`).hidden = p !== name; no.hidden = true; }
const wide = (t) => [...t].length;
/** "de el trabajo" is "del trabajo", and a family has its article */
const smooth = (t) => (LANG === "es" ? t.replace(/\bde el (?=\S)/gi, "del ").replace(/\bde (?=(?:familia|oficina)\b)/gi, "de la ") : t);
function head(a, z, lead) { a = smooth(a); H1.replaceChildren(z ? `${a} ` : a); if (z) { const s = document.createElement("span"); s.className = "shine"; s.textContent = z; H1.append(s); } H1.classList.toggle("much", wide(a + (z || "")) > 44); if (lead !== undefined) LEAD.textContent = lead; }
const oops = (t, field) => { no.textContent = t; no.hidden = false; if (field) { field.focus(); field.closest(".kc-f")?.animate?.([0, -7, 6, -4, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320); } };
const away = () => oops(T("That didn’t work. Check your connection and try again."));
const hits = (what = 1) => at.c.filter((x) => x[2] === what), left = () => at.s - at.c.length, still = () => at.h - hits().length, all = () => !left() || (!still() && (bread !== "roscon" || hits(2).length));
/** where the figure is, in one line */
function inside() { const n = still(); if (bread === "roscon") { const k = !hits(2).length; return n && k ? "El haba y el rey siguen dentro." : n ? "El haba sigue dentro." : k ? "El rey sigue dentro." : "Ya han salido el haba y el rey."; } return n > 1 ? T("{0} babies are still in there.", n) : n ? T("The baby is still in there.") : at.h > 1 ? T("All the babies are out.") : T("The baby is out."); }
const count = () => S(T("{0} of {1} slices are cut.", at.c.length, at.s), `${at.c.length} de ${at.s} trozos repartidos.`);
function tell() {
  const s = $("[data-state]"); s.hidden = !at; if (!at) { list.hidden = true; return; } s.textContent = at.c.length ? `${count()} ${inside()}` : inside(); gaps(); list.hidden = !at.c.length;
  list.querySelector("[data-who]").replaceChildren(...at.c.map(([i, w, g]) => { const li = document.createElement("li"), b = document.createElement("b"), t = document.createElement("span"); b.textContent = w || S(T("Slice {0}", i + 1), `Trozo ${i + 1}`); t.textContent = g === 2 ? "el rey" : g ? S(T("the baby"), "el haba") : S(T("just cake"), "nada"); if (g) { li.className = "hit"; const p = document.createElement("i"); p.innerHTML = `<svg viewBox="-90 -150 180 160" aria-hidden="true">${FIND[ICON[bread][g]]}</svg>`; li.append(p); } li.append(b, t); return li; }));
  const gone = list.querySelector("[data-gone]"); gone.hidden = at.here || !MADE.all()[at.id];
}

// ------------------------------------------------------------------ somebody makes a bread
const NAME = $("[data-name]"), WHO = $("[data-w]");
const usual = (s) => (bread === "rosca" ? Math.max(1, Math.min(5, Math.round(s / 6))) : 1);
function sizes(s, h) { size = Math.max(4, Math.min(40, s)); hid = Math.max(1, Math.min(h ?? usual(size), 6, size - 2)); $("[data-n]").textContent = size; $("[data-h]").textContent = hid; $("[data-hs]").hidden = bread !== "rosca"; root.classList.toggle("two", bread === "rosca"); bake(bread, size); gaps(); }
let slow = 0; const step = (d) => { const s = Math.max(4, Math.min(40, size + d)); if (s === size) return; size = s; hid = usual(s); $("[data-n]").textContent = s; $("[data-h]").textContent = hid; clearTimeout(slow); slow = setTimeout(() => sizes(size, hid), 120); };
$("[data-less]").onclick = () => step(size > 16 ? -2 : -1); $("[data-more]").onclick = () => step(size >= 16 ? 2 : 1); $("[data-hless]").onclick = () => sizes(size, hid - 1); $("[data-hmore]").onclick = () => sizes(size, hid + 1);
/** Spain or Mexico: other bread, other words */
function swap(kind) { bread = kind; const b = $("[data-swap]"); if (b) { b.hidden = LANG !== "es"; b.textContent = bread === "roscon" ? "¿Rosca con muñeco? Cámbiala aquí." : "¿Roscón de España, con haba y rey? Cámbialo aquí."; } if (bread === "roscon") { head("Roscón de Reyes virtual.", "Aquí nadie se traga el haba.", "Manda un enlace al grupo. Cada uno parte su trozo: a quien le toque el haba, paga el roscón, y a quien le toque el rey, se lleva la corona."); $("[data-make] [type=submit]").textContent = "Hacer el roscón"; $("[data-nl]").textContent = "Trozos"; } else { H1.innerHTML = first; LEAD.innerHTML = lead0; $("[data-make] [type=submit]").textContent = $("[data-make] [type=submit]").dataset.was; $("[data-nl]").textContent = $("[data-nl]").dataset.was; } }
for (const x of [$("[data-make] [type=submit]"), $("[data-nl]")]) x.dataset.was = x.textContent;
if ($("[data-swap]")) $("[data-swap]").onclick = () => { swap(bread === "roscon" ? "rosca" : "roscon"); sizes(size); };
function make(note) { ++turn; at = null; mineCut = null; if (location.hash) history.replaceState(null, "", HERE); document.title = title; stage("make"); swap(bread); sizes(size); tell(); choose(-1); if (note) oops(note); }
const nameBread = () => { const n = tidy(NAME.value, 28); if (!n) { oops(S(T("Who is the cake for? Write a name."), "¿De quién es el roscón? Escribe un nombre."), NAME); return ""; } if (LINK.test(n)) { oops(T("Just a name, please."), NAME); return ""; } return n; };
$("[data-make]").addEventListener("submit", async (e) => {
  e.preventDefault(); const n = nameBread(), go = e.target.querySelector("[type=submit]"); if (!n || go.disabled) return; go.disabled = true; no.hidden = true;
  try { const x = await net.bake({ n, l: LANG, k: bread, s: size, h: hid }); MADE.put(x.id, { a: x.a, n, k: bread, t: Date.now() }); mark("kingmake"); history.replaceState(null, "", `${HERE}#${x.id}`); at = { id: x.id, n, k: bread, s: size, h: hid, c: [] }; mine(); }
  catch (err) { if (err.why === "many") oops(S(T("So many cakes today! There’s no room for a new one right now. You can still cut one on this screen."), "¡Cuántos roscones hoy! Ahora no cabe ni uno más. Pero puedes partirlo en esta pantalla.")); else away(); } finally { go.disabled = false; }
});
$("[data-here]").onclick = () => { mark("kinghere"); const h = Array(size).fill(0), free = h.map((_, i) => i), any = (n) => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] % n; }; for (let j = 0; j < hid + (bread === "roscon" ? 1 : 0); j++) h[free.splice(any(free.length), 1)[0]] = j < hid ? 1 : 2; at = { id: "", n: tidy(NAME.value, 28), k: bread, s: size, h: hid, c: [], here: h }; cutting(); };

// ------------------------------------------------------------------ the link for the group
const link = () => `${HERE}#${at.id}`;
const invite = () => smooth(S(T("The king cake for {0} is ready. Take your slice! Whoever gets the baby brings the next one.", at.n), `Ya está el roscón de ${at.n}. ¡Coge tu trozo! A quien le toque el haba, lo paga.`));
const news = () => {
  const g = mineCut?.g, more = left() && still() ? S(T("{0} slices left, and the baby is still in there. Who’s next?", left()), `Quedan ${left()} trozos y el haba sigue dentro. ¿Quién va?`) : "";
  if (all()) return S(T("King cake for {0}: {1} got the baby and brings the next one.", at.n, names(hits().map((x) => x[1]))), `Roscón de ${at.n}: el haba le ha tocado a ${names(hits().map((x) => x[1]))}. ¡Paga!`);
  if (!mineCut) return invite(); return `${g === 2 ? `Me ha tocado el rey en el roscón de ${at.n}.` : g ? S(T("I got the baby in the king cake for {0}!", at.n), `¡Me ha tocado el haba en el roscón de ${at.n}!`) : S(T("Just cake for me in the king cake for {0}.", at.n), `Me he librado en el roscón de ${at.n}.`)} ${more}`.trim();
};
const told = (x, text) => { x.dataset.was ||= x.textContent; x.textContent = text; clearTimeout(x.timer); x.timer = setTimeout(() => { x.textContent = x.dataset.was; }, 1800); };
async function copy(x, text) { try { await navigator.clipboard.writeText(text); told(x, T("Copied")); } catch { const i = $("[data-link]"); i.hidden = false; i.value = text; i.focus(); i.select(); } }
/** the big button: WhatsApp where the groups are there; in English the phone's own way to share, or a copy */
async function send(e) { mark("kingshare"); if (LANG !== "en") return; e.preventDefault(); const x = e.currentTarget, text = `${smooth(news())} ${link()}`; if (touch && navigator.share) { try { await navigator.share({ text }); return; } catch (err) { if (err?.name === "AbortError") return; } } copy(x, text); }
const chat = (text) => `https://wa.me/?text=${encodeURIComponent(`${smooth(text)} ${link()}`)}`;
function mine() {
  ++turn; bread = at.k; stage("mine"); document.title = at.n; head(S(T("The king cake for {0}", at.n), `El roscón de ${at.n}`), S(T("is ready."), "está listo."), S(T("Send the link to the group. Everybody takes one slice, you too."), "Manda el enlace al grupo. Cada uno coge un trozo, tú también."));
  $("[data-mine] [data-wa]").href = chat(invite()); $("[data-link]").value = link(); tell(); follow();
}
for (const b of root.querySelectorAll("[data-wa]")) b.onclick = send; for (const b of root.querySelectorAll("[data-copy]")) b.onclick = (e) => { mark("kingcopy"); copy(e.currentTarget, link()); };
$("[data-link]").onfocus = (e) => e.currentTarget.select(); $("[data-mycut]").onclick = () => cutting();

// ------------------------------------------------------------------ a slice
function cutting(again) {
  ++turn; bread = at.k; stage("cut"); big.hidden = true; mineCut = null; choose(-1); if (again) WHO.value = ""; else if (!WHO.value) { try { WHO.value = localStorage.getItem("ramen-king-me") || ""; } catch { /* a private window */ } }
  if (at.here) { head(S(T("Who’s first?"), "¿Quién empieza?"), S(T("Tap a slice."), "Toca un trozo."), S(T("Write a name if you like, tap a slice and cut it. Then it’s the next one’s turn."), "Si quieres, escribe un nombre. Toca un trozo y pártelo. Luego le toca al siguiente.")); if (at.c.length) head(S(T("Who’s next?"), "¿Quién va ahora?"), S(T("Tap a slice."), "Toca un trozo.")); }
  else { document.title = at.n; head(S(T("The king cake for {0}.", at.n), `El roscón de ${at.n}.`), S(T("Take your slice."), "Coge tu trozo."), S(T("Write your name, tap a slice and cut it. Whoever gets the baby brings the next cake."), "Escribe tu nombre, toca un trozo y pártelo. A quien le toque el haba, paga el roscón.")); follow(); }
  tell(); $("[data-bread]").setAttribute("aria-hidden", "false");
}
function tap(i) {
  if (busy) return; if (root.classList.contains("make")) { for (const p of parts) if (p.i === i) p.g.animate?.([{ transform: "none" }, { transform: `translate(${p.out[0] * .2}px, ${p.out[1] * .2 - 5}px)` }, { transform: "none" }], 420); return void NAME.focus({ preventScroll: true }); }
  if (root.classList.contains("mine")) cutting(); if (!root.classList.contains("cut") || at.c.some((x) => x[0] === i)) return; no.hidden = true; if (pick === i && (WHO.value.trim() || at.here)) return void go(); choose(i); if (!WHO.value.trim() && !at.here && !touch) WHO.focus({ preventScroll: true });
}
$("[data-cut]").addEventListener("submit", (e) => { e.preventDefault(); go(); });
async function go() {
  if (busy) return; const w = tidy(WHO.value, 20), i = pick; if (!w && !at.here) return oops(T("First your name, so nobody can deny it later."), WHO); if (LINK.test(w)) return oops(T("Just a name, please."), WHO); if (i < 0) return oops(S(T("Now tap the slice you want."), "Ahora toca el trozo que quieras."));
  busy = true; no.hidden = true; document.activeElement?.blur?.(); ++turn; const word = net.word(); try { localStorage.setItem("ramen-king-me", at.here ? "" : w); } catch { /* a private window */ }
  const way = at.here ? Promise.resolve({ i, g: at.here[i] }) : net.cut(at.id, i, w, word).then((x) => x, (err) => err), p = parts[i]; root.classList.add("cutting"); await knife(p); const x = await way;
  if (x instanceof Error) {
    root.classList.remove("cutting"); busy = false; p.g.getAnimations?.().forEach((a) => a.cancel()); if (x.why === "taken") { at = { ...at, ...x.bread, id: at.id }; choose(-1); tell(); const who = at.c.find((c) => c[0] === i)?.[1] || ""; if (!left()) return over(); return oops(S(T("Too late: {0} just took that slice. Pick another one.", who), `Demasiado tarde: ese trozo ya es de ${who}. Elige otro.`)); }
    if (x.why === "none") return make(T("This cake isn’t there any more. Would you like to make a new one?")); choose(-1); return away();
  }
  mark(at.here ? "kingcuthere" : "kingcut"); if (at.here) at.c = [...at.c, [i, w, x.g]]; else { at = { ...at, ...x, id: at.id }; CUT.put(at.id, [...(CUT.all()[at.id] || []), { i: x.i, w, g: x.g }]); }
  mineCut = { i: x.i, w, g: x.g }; head(S(T("What’s inside?"), "¿Qué hay dentro?"), "", ""); await reveal(x.i, x.g, () => { root.classList.remove("cutting"); busy = false; choose(-1); got(); });
}
/** two cuts, and the slice comes out */
async function knife(p) {
  if (calm) { p.g.classList.add("gone"); return; } const k = $("[data-knife]"), c = cake(bread, at.s).slices[p.i], R = 248, r = bread === "galette" ? 6 : 88, on = (q, a) => [Math.cos(a) * q * 1.12, Math.sin(a) * q * .64 - 16]; k.style.display = "";
  for (const a of [c.a, c.z]) { const [x, y] = on(R, a), [v, u] = on(r, a), f = (dx, dy, rot = 0) => ({ transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` }); await k.animate([f(x, y - 90, 14), f(x, y, 4), f((x + v) / 2, (y + u) / 2 + 9, -6), f(v, u, -14), f(v, u - 80, 0)], { duration: 520, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => 0); }
  k.style.display = "none"; k.getAnimations().forEach((a) => a.cancel()); await p.g.animate([{ transform: "translate(calc(var(--x) * .3), calc(var(--y) * .3 - 7px))" }, { transform: "translate(var(--x), var(--y))" }], { duration: 380, easing: "cubic-bezier(.3, 1.4, .5, 1)", fill: "forwards" }).finished.catch(() => 0);
}
/** the slice, big, from the side of the crumb: is something in it? then(): the words change when it shows */
async function reveal(i, g, then) {
  const s = piece(bread, at.s, i), [x, y] = s.at, what = ICON[bread][g]; big.innerHTML = `<svg viewBox="${x - 150} ${y - 175} 300 285" aria-hidden="true"><defs>${s.defs}</defs><g class="kc-slice">${s.svg}</g>${g ? `<g transform="translate(${x} ${y + 30})"><g class="kc-find">${FIND[what]}</g></g>` : `<g class="kc-crumbs">${Array.from({ length: 9 }, (_, k) => `<circle cx="${x + Math.cos(k * .7) * 14}" cy="${y + Math.sin(k * .7) * 8}" r="${3 + k % 3 * 2}" style="--dx:${(Math.cos(k * .7) * (50 + k * 6)).toFixed(0)}px;--dy:${(30 + k % 4 * 14)}px"/>`).join("")}</g>`}</svg>`;
  big.className = `kc-big${g ? " hit" : ""}`; big.hidden = false; gaps(); if (!calm) await wait(1500); big.classList.add("open"); then(); const mine = turn; if (g && !calm) party(); await wait(g ? 2300 : 1350); if (mine !== turn) return; big.classList.add("out"); await wait(320); if (mine === turn) big.hidden = true;
}

/** paper bits for whoever got it */
function party() {
  const c = $("[data-sky]"), g = c.getContext("2d"), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, b = root.querySelector(".kc-cake").getBoundingClientRect(), q = root.getBoundingClientRect(), X = b.left - q.left + b.width / 2, Y = b.top - q.top + b.height * .4, C = ["#ffb46a", "#ff8fb0", "#fff3e2", "#a9e6d8", "#c9a6ff", "#ffd95c"]; c.width = W * d; c.height = H * d; g.scale(d, d);
  const bits = Array.from({ length: 90 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.5, v = 330 + Math.random() * 520; return { x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, w: 7 + Math.random() * 7, c: C[i % 6], s: (Math.random() - .5) * 12 }; }); let last = performance.now(), t = 0;
  requestAnimationFrame(function fly(now) { const dt = Math.min(.04, (now - last) / 1000); last = now; t += dt; g.clearRect(0, 0, W, H); for (const p of bits) { p.vy += 900 * dt; p.vx *= 1 - 1.3 * dt; p.vy *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.s * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.r * 1.7)); g.fillStyle = p.c; g.strokeStyle = INK; g.lineWidth = 1.6; g.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); g.strokeRect(-p.w / 2, -p.w / 3, p.w, p.w * .66); g.restore(); } if (t < 3.4) requestAnimationFrame(fly); else g.clearRect(0, 0, W, H); });
}

// ------------------------------------------------------------------ what somebody got
function got() {
  stage("got"); const g = mineCut.g, w = mineCut.w; if (g) mark("kingbaby");
  if (g === 2) head("¡Te ha tocado el rey!", "La corona es tuya.", `${w ? `${w}, hoy` : "Hoy"} mandas tú. Y el haba, que la pague otro.`);
  else if (g) head(S(w && at.here ? T("{0} got the baby!", w) : T("You got the baby!"), w && at.here ? `¡El haba es de ${w}!` : "¡Te ha tocado el haba!"), S(T("The next cake is on you."), "Pagas el roscón."), S(T("It’s written down here, so there’s no hiding it."), "Aquí queda apuntado: no vale tragársela."));
  else head(S(T("Just cake."), "Ni haba ni rey."), S(T("You’re safe."), "Te has librado."), at.here || !still() ? "" : S(T("And the baby is still in there. Who’s next?"), "Y el haba sigue dentro. ¿Quién va?"));
  const other = $("[data-other]"); other.textContent = at.here ? S(T("Next one, please"), "El siguiente") : S(T("Somebody else on this phone"), "Otra persona en este móvil"); other.hidden = !left(); other.className = at.here ? "btn primary" : "btn line"; $("[data-got] [data-wa]").hidden = $("[data-story]").hidden = Boolean(at.here); if (!at.here) $("[data-got] [data-wa]").href = chat(news());
  $("[data-live]").textContent = `${H1.textContent} ${LEAD.textContent}`; if (all()) return over(true); tell(); if (!at.here) follow();
}
$("[data-other]").onclick = () => { cutting(true); if (!touch) WHO.focus({ preventScroll: true }); };
/** everything is out: who brings the next one. keep: whoever just cut reads what they got */
function over(keep) {
  stage("over"); if (!keep) { const h = hits().map((x) => x[1]).filter(Boolean); if (h.length) head(names(h), S(h.length > 1 ? T("bring the next cake.") : T("brings the next cake."), h.length > 1 ? "pagan el roscón." : "paga el roscón."), S(T("The baby is out, and it’s written down here."), "El haba ya ha salido, y aquí queda apuntado.")); else head(hits().length ? S(T("The baby is out."), "El haba ya ha salido.") : S(T("The cake is gone."), "Ya no queda roscón."), "", ""); }
  $("[data-over] [data-wa]").hidden = Boolean(at.here); if (!at.here) $("[data-over] [data-wa]").href = chat(news()); $("[data-cal]").hidden = !["rosca", "king"].includes(bread) || !hits().length; tell();
}
for (const b of root.querySelectorAll("[data-new]")) b.onclick = () => { mark("kingown"); NAME.value = ""; make(); if (!touch) NAME.focus({ preventScroll: true }); };

// ------------------------------------------------------------------ the others cut, too: look every few seconds while somebody watches
function follow() {
  clearInterval(timer); let n = 0; const now = turn; timer = setInterval(async () => {
    if (now !== turn || !at || at.here || !left() || ++n > 150) return clearInterval(timer); if (document.hidden || busy || (n > 20 && n % 3)) return;
    let x; try { x = await net.look(at.id); } catch (e) { if (e.why === "none") { clearInterval(timer); make(T("This cake isn’t there any more. Would you like to make a new one?")); } return; } if (now !== turn || busy || x.c.length <= at.c.length) return;
    const fresh = x.c.slice(at.c.length); at = { ...at, c: x.c }; if (fresh.some((f) => f[0] === pick)) choose(-1); tell(); const [, w, g] = fresh.at(-1); $("[data-state]").textContent = `${g === 2 ? `¡El rey es de ${w}!` : g ? S(T("{0} got the baby!", w), `¡El haba es de ${w}!`) : S(T("{0} got just cake.", w), `${w} se ha librado.`)} ${inside()}`; $("[data-state]").animate?.([{ transform: "scale(1.05)" }, { transform: "none" }], 400);
    if (all() && root.classList.contains("got")) over(true); else if (!left() || (all() && root.classList.contains("mine"))) over();          // whoever has cut keeps their own headline
  }, 5000);
}

// ------------------------------------------------------------------ the second of February, or a week from now
$("[data-cal]").onclick = () => {
  mark("kingcal"); const d = bread === "rosca" ? new Date(new Date().getFullYear() + (new Date().getMonth() > 1 ? 1 : 0), 1, 2) : new Date(Date.now() + 7 * 864e5), p = (n) => String(n).padStart(2, "0"), s = (x) => `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}`, z = new Date(d); z.setDate(z.getDate() + 1); const who = names(hits().map((x) => x[1]).filter(Boolean)), name = who ? T("King cake: {0} brings it", who) : T("The next king cake"), me = navigator.userAgent, a = document.createElement("a");
  if (/iP(hone|ad|od)|Macintosh/.test(me)) { const t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//getramenai.com//king//EN", "BEGIN:VEVENT", `UID:${at.id || "here"}@getramenai.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${s(d)}`, `DTEND;VALUE=DATE:${s(z)}`, `SUMMARY:${name.replace(/[\\;,]/g, "\\$&")}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:RAMen", "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n"); a.href = /iP(hone|ad|od)/.test(me) ? `data:text/calendar;charset=utf-8,${encodeURIComponent(t)}` : URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = "6-january.ics"; }
  else { a.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(name)}&dates=${s(d)}/${s(z)}${at.id ? `&details=${encodeURIComponent(link())}` : ""}`; a.target = "_blank"; a.rel = "noopener"; } document.body.append(a); a.click(); a.remove(); if (a.href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
};
list.querySelector("[data-gone]").onclick = async (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.dataset.was = b.textContent; b.textContent = S(T("Really? The cake goes for everybody."), "¿Seguro? El roscón desaparece para todos."); setTimeout(() => { delete b.dataset.sure; b.textContent = b.dataset.was; }, 4000); return; } try { await net.gone(at.id, MADE.all()[at.id].a); MADE.put(at.id, null); make(); } catch { away(); } };

// ------------------------------------------------------------------ the picture for a story: 1080 x 1920, both edges left free for what the app puts there
$("[data-story]").onclick = async (e) => {
  const b = e.currentTarget; if (b.disabled) return; const was = b.textContent; b.disabled = true; b.textContent = T("One moment…"); navigator.clipboard?.writeText(link()).catch(() => 0);
  try {
    const V = document.createElement("canvas"), g = V.getContext("2d"), font = (w, px) => `${w} ${px}px Inter, system-ui, sans-serif`; V.width = 1080; V.height = 1920; const load = async (src) => { const i = new Image(); i.src = src; await i.decode().catch(() => 0); return i; }; await document.fonts?.load(font(900, 90)).catch(() => 0);
    const pic = await load(root.dataset.night), k = 1500 / (pic.naturalHeight || 1); g.fillStyle = "#1d1e58"; g.fillRect(0, 0, 1080, 1920); if (pic.naturalWidth) g.drawImage(pic, 540 - pic.naturalWidth * k / 2, 0, pic.naturalWidth * k, 1500); g.fillStyle = "#c98448"; g.fillRect(0, 930, 1080, 990); g.fillStyle = INK; g.fillRect(0, 924, 1080, 8); g.fillStyle = "#8d4d2b"; g.fillRect(0, 1480, 1080, 440); g.fillRect(0, 1474, 1080, 6);
    const [bx, by, bw, bh] = svg.getAttribute("viewBox").split(" ").map(Number), copyOf = svg.cloneNode(true); copyOf.querySelectorAll(".gone, [data-knife], [data-names]").forEach((x) => x.remove());          /* a story is public: nobody else's name in it */ copyOf.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copyOf.setAttribute("width", bw * 2); copyOf.setAttribute("height", bh * 2); copyOf.removeAttribute("class");
    const cakePic = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copyOf))}`), cw = 1010, ch = cw * bh / bw; g.drawImage(cakePic, 35, 1180 - ch / 2, cw, ch); if (mineCut?.g) { const f = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-90 -150 180 160" width="720" height="640">${FIND[ICON[bread][mineCut.g]]}</svg>`)}`); g.drawImage(f, 540 - 190, 760, 380, 338); }
    const write = (text, y, px, w, col, most = 2) => { let lines = []; for (; px > 34; px -= 4) { g.font = font(w, px); lines = [""]; for (const x of text.split(" ")) { const n = lines[lines.length - 1], m = n ? `${n} ${x}` : x; if (g.measureText(m).width > 940 && n) lines.push(x); else lines[lines.length - 1] = m; } if (lines.length <= most && lines.every((l) => g.measureText(l).width <= 960)) break; } g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = px * .2; g.strokeStyle = INK; g.fillStyle = col; for (const l of lines) { g.strokeText(l, 540, y); g.fillText(l, 540, y); y += px * 1.05; } return y; };
    const q = mineCut?.g, y = write(q === 2 ? "¡Me ha tocado el rey!" : q ? S(T("I got the baby!"), "¡Me ha tocado el haba!") : mineCut ? S(T("Just cake for me."), "Me he librado.") : S(T("Take your slice!"), "¡Coge tu trozo!"), 340, 112, 900, "#ffffff"); write(S(T("Who’s next?"), "¿Quién va?"), y + 6, 112, 900, "#ffc46b"); write(S(T("Tap and take your slice"), "Toca y coge tu trozo"), 1590, 58, 800, "#fff3e2", 1); g.lineCap = "round"; for (const [w, col] of [[22, INK], [11, "#ffd95c"]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(540, 1625); g.lineTo(540, 1690); g.moveTo(508, 1660); g.lineTo(540, 1694); g.lineTo(572, 1660); g.stroke(); }
    const blob = await new Promise((r) => V.toBlob(r, "image/jpeg", .92)), file = new File([blob], "6-january.jpg", { type: "image/jpeg" }); mark("kingstory"); if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (x) { if (x?.name === "AbortError") return; } } const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  } finally { b.disabled = false; b.textContent = was; }
};

// ------------------------------------------------------------------ which bread is it?
async function start() {
  const id = /^#([a-hjkmnp-z2-9]{8})$/.exec(location.hash)?.[1]; if (!id) return make(); if (at?.id === id) return;
  try {
    const x = await net.look(id); if (PAGE(x) && !new RegExp(`${PAGE(x)}(index\\.html)?$`).test(location.pathname) && /getramenai\.com$/.test(location.hostname)) return void location.replace(`${PAGE(x)}#${id}`); at = { ...x, id }; bread = x.k; bake(bread, x.s); mark("kingvisit"); const had = CUT.all()[id]; mineCut = had?.at(-1) || null;
    if (had && !all()) return got(); if (all()) return over(); if (MADE.all()[id]) return mine(); cutting();
  } catch (err) { root.classList.remove("busy"); if (err.why === "none") return make(T("This cake isn’t there any more. Would you like to make a new one?")); make(); away(); }
}
addEventListener("hashchange", start); for (const b of document.querySelectorAll("[data-up]")) b.onclick = () => { if (at) make(); if (b.dataset.up === "here") return void ($("[data-here]").click(), scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" })); scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); if (!touch) NAME.focus({ preventScroll: true }); };
start(); window.ramenKing = { net, start, make, mine, cutting, got, over, go, tap, sizes, swap, reveal, party, get at() { return at; }, set at(x) { at = x; }, get bread() { return bread; }, get busy() { return busy; } };          // for our own tests
