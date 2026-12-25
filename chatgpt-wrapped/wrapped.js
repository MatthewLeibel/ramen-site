// ChatGPT Wrapped, served in a bowl: tap it, paste an answer, or count the real chats. All of it happens here in the
// browser; a file of chats is opened by plain code and never sent anywhere.

import { $, h, note, copy, save, calm, plural } from "/shelf/ui.js";
import { T, LANG } from "/assets/words.js";
import { TOPPINGS, BROTHS, FALL, B, topping, arrange, serve, time, dish, steam, toppings, jolted, draw, ready } from "./bowl.js";

const YEAR = 2026, HOME = document.querySelector("link[rel=canonical]").href, MOST = 5;
const bar = $("#make"), canvas = $("#bowl"), layers = [...canvas.children].map((c) => c.getContext("2d")), dishes = [...document.querySelectorAll(".dish")], now = () => performance.now() / 1000;
const brothNow = () => { const t = new Date().getHours(); return BROTHS.find((b) => (b.from < b.to ? t >= b.from && t < b.to : t >= b.from || t < b.to)); };
const SAM = { made: [["code", 5], ["emails", 4], ["tables", 3], ["recipes", 3], ["lists", 2], ["writing", 2], ["trips", 1]], broth: "night" };

// ------------------------------------------------------------ the bowl on the page
/** n: how much of each; order: as they were tapped; seats: where each one sits; mine: no longer the one that is shown at first */
const st = { n: {}, order: [], seats: {}, broth: null, items: [], mine: false, nick: "" };
let since = 0;                       // when something last moved
function look(b) {
  bar.dataset.broth = b.id;
  document.querySelectorAll("[data-sky]").forEach((i) => i.classList.toggle("on", i.dataset.sky === b.id));
  document.querySelectorAll("[data-when]").forEach((i) => i.setAttribute("aria-pressed", String(st.mine && i.dataset.when === b.id)));
}
function call(b, made) {
  const s = serve({ made, broth: b.id }), name = $("#name"), text = `${s.name}|${s.extra}`;
  if (name.dataset.is === text) return s;
  name.dataset.is = text; name.replaceChildren(h("b", s.name), h("span", made.length ? s.extra : T("pick your toppings")));
  name.classList.remove("pop"); void name.offsetWidth; name.classList.add("pop");
  canvas.setAttribute("aria-label", T("A bowl of ramen: {0}, {1}", s.name, s.extra));
  return s;
}
/** Bring the bowl to what st says; from: the dish a topping comes from */
function fill(from, gap = 0) {
  const t = now(), want = arrange(st.order.map((id) => [id, st.n[id] || 0]), MOST, st.seats), key = (i) => i.id + i.k, had = new Map(st.items.filter((i) => i.gone === undefined).map((i) => [key(i), i]));
  let j = 0;
  const items = want.map((i) => { const was = had.get(key(i)); if (was) { had.delete(key(i)); return Object.assign(was, i); } return { ...i, at: t + (gap ? 0.5 + st.order.indexOf(i.id) * gap + i.k * .1 : .1 * j++), fresh: true }; });
  for (const i of had.values()) i.gone = t;
  st.items = [...items, ...st.items.filter((i) => i.gone !== undefined && t - i.gone < .4)].sort((a, b) => a.z - b.z);
  for (const i of items) if (i.fresh) { delete i.fresh; if (from && !calm()) fly(from, i); }
  since = t + (gap ? 6 : 1.4); go();
}
/** A topping flies from its dish into the bowl; the splash waits until it is there. The flying pictures are kept and used
 * again: Safari's engine crashed now and then when they were copied and thrown away for every tap (research/seo/memory.py) */
const flying = new Set(), spare = {};
function fly(dish, i) {
  const img = $("img", dish), a = img.getBoundingClientRect(), c = canvas.getBoundingClientRect(), k = size.bw / B.w, w = i.size * k, x = c.left + size.w / 2 + (i.x - B.cx) * k - w / 2, y = c.top + size.y + (i.y - B.h / 2) * k - (w * a.height) / a.width / 2;
  if (c.bottom < 90 || !a.width) return;                                      // the bowl is out of sight: it drops in by itself
  const g = (spare[i.art] || []).pop() || document.body.appendChild(Object.assign(img.cloneNode(), { className: "ghost" })); g.style.visibility = "visible"; g.style.width = `${a.width}px`; g.style.height = `${a.height}px`; g.style.transform = `translate(${a.left}px, ${a.top}px)`;
  i.flown = true; flying.add({ g, i, a, x, y, end: w / a.width, top: Math.min(a.top, y) - 110, side: i.k % 2 ? -1 : 1 }); if (flying.size === 1) requestAnimationFrame(flight);
}
function flight() {
  const t = now();
  for (const f of flying) {
    const v = Math.max(0, (t - f.i.at) / FALL); if (v >= 1) { f.g.style.visibility = "hidden"; (spare[f.i.art] = spare[f.i.art] || []).push(f.g); flying.delete(f); continue; }
    const q = (from, over, to) => (1 - v) ** 2 * from + 2 * v * (1 - v) * over + v * v * to;                 // one bow over the counter
    f.g.style.transform = `translate(${q(f.a.left, (f.a.left + f.x) / 2, f.x)}px, ${q(f.a.top, f.top, f.y)}px) scale(${1 + (f.end - 1) * v}) rotate(${f.side * 26 * Math.sin(v * Math.PI) + f.i.turn * 57.3 * v}deg)`;
  }
  if (flying.size) requestAnimationFrame(flight);
}
const size = { w: 0, h: 0, bw: 0, y: 0 };
function fit() {
  const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return;
  Object.assign(size, { w: r.width, h: r.height, d }); size.bw = Math.min(r.width * .94, r.height * 1.02, 600); size.y = r.height - size.bw * .369 - 2; size.cut = Math.min(.5, Math.max(0, 1 - (size.y / (size.bw / B.w) - B.h / 2 + 262) / 820));
  for (const g of layers) { g.canvas.width = Math.round(r.width * d); g.canvas.height = Math.round(r.height * d); }
  canvas.style.transformOrigin = `50% ${size.y + size.bw * .36}px`; size.dish = ""; since = Math.max(since, now() + .1); go();
}
/** Three layers: the bowl is drawn once, the toppings only while something moves, the steam all the time. Thirty pictures a
 * second are enough, and at sixty Safari's engine crashed now and then (research/seo/memory.py) */
const PACE = 1 / 31;
let going = false, seen = true, last = 0, moved = true;
const layer = (g, paint) => { g.setTransform(size.d, 0, 0, size.d, 0, 0); g.clearRect(0, 0, size.w, size.h); g.translate(size.w / 2, size.y); paint(g); };
function frame() {
  going = false; if (!seen || document.hidden || !size.w) return;
  const t = now(); if (t - last < PACE) return go();
  last = t; const busy = t < since, s = { broth: st.broth, items: st.items }, at = calm() ? Math.max(t, since) + 9 : t;
  if (size.dish !== st.broth.id) { size.dish = st.broth.id; layer(layers[0], (g) => dish(g, size.bw, s)); }
  if (busy || moved) { const [x, y] = calm() ? [1, 1] : jolted(s, t); canvas.style.transform = busy ? `scale(${x}, ${y})` : ""; layer(layers[2], (g) => toppings(g, size.bw, s, at)); moved = busy; }
  layer(layers[1], (g) => steam(g, size.bw, calm() ? 1.4 : t, 1, size.cut));
  if (!calm() || busy || moved) go();
}
function go() { if (!going) { going = true; requestAnimationFrame(frame); } }

function mine() {                   // the first tap takes the shown bowl away
  if (st.mine) return;
  Object.assign(st, { mine: true, n: {}, order: [], seats: {}, broth: brothNow(), nick: "" });
  if (location.hash.startsWith("#b=")) history.replaceState(null, "", location.pathname);
  look(st.broth); fill();
}
const made = () => st.order.filter((id) => st.n[id]).map((id) => [id, st.n[id]]);
function count(d) { const n = st.mine ? st.n[d.dataset.id] || 0 : 0; d.dataset.n = n; d.setAttribute("aria-label", `${$("b", d).textContent}: ${n ? T("{0} of {1}", n, MOST) : T("none yet")}`); }
for (const d of dishes) d.addEventListener("click", () => {
  mine(); const id = d.dataset.id;
  st.n[id] = ((st.n[id] || 0) + 1) % (MOST + 1); if (!st.order.includes(id)) st.order.push(id);
  const n = st.n[id], had = st.items.length;
  dishes.forEach(count); fill(n ? d : null); if (n && st.items.length === had) hop(id);
  call(st.broth, made());
});
/** Already as many as fit: the ones that lie there jump once */
const hop = (id) => { const t = now(); st.items.forEach((i) => { if (i.id === id && i.gone === undefined) { i.at = t - FALL; } }); since = t + 1; go(); };
document.addEventListener("click", (e) => {
  const w = e.target.closest("[data-when]"), s = e.target.closest("[data-serve]");
  if (w) { mine(); st.broth = BROTHS.find((b) => b.id === w.dataset.when); look(st.broth); call(st.broth, made()); since = now() + .6; go(); }
  if (s) { const list = made(); if (list.length || !st.mine) return st.mine ? table({ made: list, broth: st.broth.id, order: list }) : table({ ...SAM, sam: true }); const el = $("#dishes"); el.classList.remove("look"); void el.offsetWidth; el.classList.add("look"); note(T("Tap a topping or two first.")); el.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); }
});

// ------------------------------------------------------------ the picture
const box = $("#poster"), pic = $("#picture"), AIS = ["ChatGPT", "Claude", "Gemini", "AI"], WITH = { ChatGPT: T("with ChatGPT"), Claude: T("with Claude"), Gemini: T("with Gemini"), AI: T("with AI") };
let on = null;                       // what is on the table
/** d: { made, broth or hours, order, facts, exact, nick, whose, keep, sam } */
function table(d) {
  const b = serve({ ...d, order: d.order && d.order.length ? d.order : undefined }); if (!d.exact) b.items = arrange(d.order || b.made, MOST); time(b);
  on = { ...d, bowl: b, whose: d.whose || (d.sam ? "AI" : (on && on.whose) || "ChatGPT") };
  $("#p-name").textContent = `${b.name}, ${b.extra}`; $("#p-line").textContent = d.sam ? T("This one is Sam's, a baker who asks for everything. Close it and tap in your own.") : b.line;
  pic.setAttribute("aria-label", `${title(on)}: ${b.name}, ${b.extra}. ${b.made.map(([id, n]) => `${topping(id).what} ${d.exact ? n : T("{0} of {1}", n, MOST)}`).join(", ")}`);
  $("#whose").replaceChildren(...(d.exact || d.sam ? [] : AIS.map((a) => h("button", { type: "button", "aria-pressed": String(on.whose === a), onclick: (e) => { on.whose = a; began = Math.min(began, now() - on.bowl.done - 2); play(began); [...e.target.parentNode.children].forEach((x) => x.setAttribute("aria-pressed", String(x === e.target))); } }, a === "AI" ? T("All of them") : a))));
  $("#whose").hidden = !!(d.exact || d.sam);
  $("#keep").replaceChildren(...(d.keep ? d.keep() : [h("b", T("Everything in this bowl still exists.")), T("The tables, trips and recipes are somewhere in your old chats. RAMen finds them and makes them work."), " ", h("a.btn.line.sm", { href: "/shelf/" }, T("Open my shelf"))]));
  if (!box.open) { box.showModal(); box.focus(); }
  box.scrollTop = 0; play();
}
const title = (d) => { const who = WITH[d.whose] || T("with {0}", d.whose); return d.sam ? T("Sam's {0} {1}", YEAR, WITH.AI) : d.nick ? T("{0}'s {1} {2}", d.nick, d.year || YEAR, who) : T("My {0} {1}", d.year || YEAR, who); };
const scene = (d) => ({ title: title(d), bowl: d.bowl, facts: d.facts, exact: d.exact });
let began = 0, playing = 0;
function play(from = now()) {
  cancelAnimationFrame(playing); began = from; const g = pic.getContext("2d"), still = calm();
  let drawn = -1; const step = () => { if (!box.open) return; const t = now() - began, over = still || t > on.bowl.done + 15; if (over || t - drawn > PACE) { drawn = t; draw(g, pic.width, pic.height, scene(on), still ? Infinity : t); } if (!over) playing = requestAnimationFrame(step); };       // after a while the steam rests
  step();
}
const paint = async (w = 1080, hh = 1350) => { const c = h("canvas", { width: w, height: hh }); draw(c.getContext("2d"), w, hh, scene(on), Infinity); return new Promise((ok) => c.toBlob(ok, "image/png")); };
const name = (ext) => `${title(on)}.${ext}`;
const link = () => `${HOME}#b=${TOPPINGS.map((t) => { const m = on.bowl.made.find((x) => x[0] === t.id), top = on.exact ? on.bowl.made[0][1] : MOST; return m ? Math.max(1, Math.round((m[1] / top) * MOST)) : 0; }).join("")}${BROTHS.indexOf(on.bowl.broth)}`;
$("#save").addEventListener("click", async () => save(name("png"), await paint(), "image/png"));
$("#link").addEventListener("click", () => copy(link(), "", T("Link copied. It shows your bowl, nothing else.")));
$("#share").addEventListener("click", async () => {
  const files = [new File([await paint()], name("png"), { type: "image/png" })], text = T("{0}: {1}, {2}. Make yours: {3}", title(on), on.bowl.name, on.bowl.extra, HOME);
  try { await navigator.share(navigator.canShare && navigator.canShare({ files }) ? { files, text } : { text }); } catch { /* they closed the share window */ }
});
$("#share").hidden = !navigator.share;
$("#shut").addEventListener("click", () => box.close());
box.addEventListener("close", () => cancelAnimationFrame(playing));

// ------------------------------------------------------------ as a short video, filmed from the same drawing
const FILM = typeof MediaRecorder === "function" && HTMLCanvasElement.prototype.captureStream ? ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4"].find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) : "";
$("#film").hidden = !FILM;
$("#film").addEventListener("click", async (e) => {
  const b = e.currentTarget, c = h("canvas", { width: 720, height: 1280 }), g = c.getContext("2d"), d = scene(on), long = d.bowl.done + 3, was = b.textContent, parts = [];
  b.disabled = true; draw(g, 720, 1280, d, 0);
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: FILM, videoBitsPerSecond: 7e6 }), t0 = now();
  rec.ondataavailable = (x) => { if (x.data.size) parts.push(x.data); };
  const done = new Promise((ok) => { rec.onstop = ok; }); rec.start(500);
  let drawn = -1; const step = () => { const t = now() - t0; if (t - drawn > PACE || t >= long) { drawn = t; draw(g, 720, 1280, d, Math.min(t, long)); } b.textContent = T("Filming, {0} s", Math.max(0, Math.ceil(long - t))); if (t < long && box.open) requestAnimationFrame(step); else rec.stop(); };
  step(); await done; b.disabled = false; b.textContent = was;
  if (parts.length && box.open) save(name("mp4"), new Blob(parts, { type: "video/mp4" }), "video/mp4");
});

// ------------------------------------------------------------ the prompt and its answer
$("#copy").addEventListener("click", () => copy($("#ask").textContent, "", T("Copied. Now paste it into ChatGPT.")));
// the twelve lines of the prompt in their order, and the times of the day as other languages say them
const ORDER = $("#ask").textContent.split("\n").map((l) => (TOPPINGS.find((t) => t.what === l.replace(/\s*:\s*$/, "").trim()) || {}).id).filter(Boolean);
const TIMES = [["night", /night|nacht|madrugada|medianoche|nuit|notte|\bnoc|gece|larut|tengah malam|夜|밤/], ["evening", /evening|abend|noche|noite|soir|sera|avond|wiecz|akşam|malam|夕|저녁/], ["morning", /morning|morgen|vormittag|mañana|manhã|matin|mattin|ochtend|\brano|sabah|pagi|朝|午前|아침|오전/], ["midday", /noon|midday|mittag|tarde|mediod|midi|pomeriggio|mezzogiorno|middag|południ|öğle|siang|sore|昼|午後|오후/]];
/** Which of the four times in the brackets of the prompt was said: "mattina, pomeriggio, sera o notte" -> the third is the evening */
function slot(four, said) {
  const v = said.toLowerCase().replace(/[^\p{L}\p{N}]+$/u, "").trim(), parts = (four || "").toLowerCase().split(/\s*[,、]\s*/), last = parts[parts.length - 1]; if (!v || parts.length < 3 || parts.length > 4) return "";
  let i = parts.indexOf(v); if (i < 0) i = last.endsWith(` ${v}`) ? 3 : parts.length === 3 && last.startsWith(`${v} `) ? 2 : -1; return ["morning", "midday", "evening", "night"][i] || "";
}
/** Reads the list back, whatever the AI put round it. A list in another language than this page is read by its order.
 * -> { made, broth, nick } or null */
export function heard(text) {
  const flat = text.normalize("NFKC").replace(/^\s*\|\s*([^|\n]+?)\s*:?\s*\|\s*([^|\n]*?)\s*\|?\s*$/gm, "$1: $2").replace(/[*_`#>|]/g, " "), got = []; let more = [], b = "";          // a row of a table reads like a line
  for (const t of TOPPINGS) { const w = t.what.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(new RegExp(` ${T("and")} `, "g"), `\\s*(?:${T("and")}|&)\\s*`), m = new RegExp(`(?:^|\\n)[^\\n\\p{L}]*${w}[^\\n\\d]{0,14}([0-5])(?!\\d)`, "iu").exec(flat); if (m) got.push([t.id, +m[1]]); }
  if (got.length < 6) {
    const lines = flat.split("\n"), hits = lines.map((l, i) => { const m = /^[^\p{L}\d]*(?:\d{1,2}[.)]\s*)?\p{L}[^\d:]{0,60}[:\s]\s*([0-5])(?:\s*\/\s*5)?[\s.]*$/u.exec(l); return m && [i, +m[1]]; }).filter(Boolean);
    if (hits.length === ORDER.length) { got.splice(0, got.length, ...hits.map(([, n], k) => [ORDER[k], n])); more = lines.slice(hits[hits.length - 1][0] + 1).map((l) => /^[^(:]*(?:\(([^)]*)\))?[^:]*:\s*(\S.*)$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]); b = more[0] ? slot(more[0][0], more[0][1]) : ""; }
  }
  const says = (label) => new RegExp(`${label}(?:[^\\n(:]*\\([^)\\n]*\\))?[^\\n:?)]*[:?)]\\s*([^\\n]+)`, "i").exec(flat), when = more[0] || says(T("When I ask most")), nick = more[1] || says(T("nickname")), w = when ? when[1].toLowerCase() : "", is = (words) => new RegExp(words).test(w);
  b = b || (is(T("night|midnight")) ? "night" : is(T("evening")) ? "evening" : is(T("afternoon|midday|noon")) ? "midday" : is(T("morning")) ? "morning" : (TIMES.find((x) => x[1].test(w)) || [""])[0]);
  return got.some((g) => g[1]) ? { made: got.filter((g) => g[1]).sort((a, c) => c[1] - a[1]), broth: b || brothNow().id, nick: nick ? nick[1].replace(/["“”.\[\]]/g, "").replace(/\s+/g, " ").trim().slice(0, 28) : "" } : null;
}
let typed = 0;
$("#answer").addEventListener("input", (e) => {
  clearTimeout(typed); typed = setTimeout(() => {
    const text = e.target.value.trim(), got = text && heard(text); $("#heard").textContent = "";
    if (got) { pour(got); table({ ...got, order: got.made }); } else if (text.length > 60) $("#heard").textContent = T("There are no numbers in this one. Send the prompt again and paste the whole list.");
  }, 350);
});
/** Puts a ready bowl on the page too */
function pour(d) {
  Object.assign(st, { mine: true, n: Object.fromEntries(d.made), order: d.made.map((m) => m[0]), seats: {}, broth: BROTHS.find((b) => b.id === d.broth) });
  look(st.broth); fill(); dishes.forEach(count); call(st.broth, made());
}

// ------------------------------------------------------------ the real numbers
const drop = $("#drop"), file = $("#file"), reading = $("#reading");
let stop = null;
const looks = (href) => document.querySelector(`link[href="${href}"]`) || new Promise((r) => { const l = h("link", { rel: "stylesheet", href }); l.onload = l.onerror = r; document.head.append(l); });
async function read(files) {
  const [{ yearOf }, { madeIn, recap }, { put, get, set }] = await Promise.all([...["count", "recap", "store"].map((n) => import(`/shelf/${n}.js`)), looks(new URL("year.css", import.meta.url).href)]);
  const things = new Map(), kill = new AbortController(); let worker = null;
  document.querySelectorAll(".trouble").forEach((x) => x.remove()); drop.hidden = true; reading.hidden = false; $(".big", reading).textContent = "0"; $("p", reading).textContent = T("Reading"); $("i", reading).style.width = "0";
  const tell = (m) => { for (const x of m.things) things.set(x.id, x); $(".big", reading).textContent = m.chats.toLocaleString(); $("p", reading).textContent = T("{0} counted, {1} found in them", m.chats === 1 ? T("chat") : T("chats"), plural(things.size, T("thing"), T("things"))); $("i", reading).style.width = `${m.total ? (100 * m.done) / m.total : 0}%`; };
  const over = (why) => { if (worker) worker.terminate(); stop = null; drop.hidden = false; reading.hidden = true; file.value = ""; if (why) reading.after(h("p.trouble", { role: "alert" }, why)); };
  const end = async (r) => {
    over(); if (!r.chats) return over((LANG === "en" && r.problems[0]) || T("There are no chats in this file. It is the .zip the app emailed you, as it is."));
    const y = yearOf(r.year), list = [...things.values()]; if (!y) return over(T("The chats in this file have no dates, so there is no year to count."));
    const kinds = madeIn(list, y.year).map((s) => [s.id, s.n]), apps = Object.keys(y.apps);
    if (!kinds.length) kinds.push(["writing", 1]);
    table({ made: kinds, hours: y.hours, exact: true, year: y.year, whose: apps.length === 1 ? apps[0] : "AI", facts: [[y.asks, T("questions")], [y.days, y.days === 1 ? T("day") : T("days")], [y.streak, T("days in a row")]],
      keep: () => [h("b", list.length === 1 ? T("1 thing your AI made you is in this file.") : T("{0} things your AI made you are in this file.", list.length.toLocaleString())), T("Put them on your shelf: cook them, open them in Excel, put them in your calendar. They stay in this browser."), " ",
        h("button.btn.line.sm", { type: "button", onclick: async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = T("Sorting"); try { await put(list); await Promise.all([set("raw", { ...(await get("raw")), ...r.year }), set("chats", ((await get("chats")) || 0) + r.chats)]); location.href = "/shelf/#shelf"; } catch { b.disabled = false; b.textContent = T("Put them on my shelf"); note(T("This browser would not keep them. A private window cannot.")); } } }, T("Put them on my shelf")), " ",
        ...(LANG === "en" ? [h("button.btn.line.sm", { type: "button", onclick: () => recap(y, madeIn(list, y.year), "Your") }, "More numbers")] : [])] });       // those slides speak English only
  };
  const here = async () => { try { const m = await import("/shelf/reader.js"); await end(await m.read(files, tell, kill.signal)); } catch (e) { over(e.name === "AbortError" ? "" : T("This file could not be read.")); } };
  stop = () => { kill.abort(); over(); };
  try {
    worker = new Worker("/shelf/reader.js", { type: "module" }); let spoke = false;
    worker.onmessage = ({ data }) => { spoke = true; if (data.end) end(data.end); else if (data.failed) over(data.failed === "stopped" ? "" : LANG === "en" ? data.failed : T("This file could not be read.")); else tell(data); };
    worker.onerror = () => { if (spoke) return over(T("Something went wrong while reading it.")); worker.terminate(); worker = null; here(); };
    worker.postMessage({ files });
  } catch { worker = null; here(); }
}
file.addEventListener("change", () => { if (file.files.length) read([...file.files]); });
$("#stop").addEventListener("click", () => stop && stop());
for (const n of ["dragover", "dragenter"]) addEventListener(n, (e) => { if ([...((e.dataTransfer || {}).types || [])].includes("Files")) { e.preventDefault(); drop.classList.add("over"); } });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) drop.classList.remove("over"); });
addEventListener("drop", (e) => { const f = [...((e.dataTransfer || {}).files || [])]; if (!f.length) return; e.preventDefault(); drop.classList.remove("over"); if (box.open) box.close(); $("#exact").scrollIntoView(); read(f); });

// ------------------------------------------------------------ the start: Sam's bowl, or the one a friend sent (its link says how much of what, and nothing else)
const sent = /^#b=([0-5]{12})([0-3])$/.exec(location.hash), friend = sent && TOPPINGS.map((t, i) => [t.id, +sent[1][i]]).filter((m) => m[1]).sort((x, y) => y[1] - x[1]);
{
  const first = friend && friend.length ? { made: friend, broth: BROTHS[sent[2]].id } : SAM;
  Object.assign(st, { n: Object.fromEntries(first.made), order: first.made.map((m) => m[0]), broth: BROTHS.find((b) => b.id === first.broth) });
  look(st.broth); dishes.forEach(count); call(st.broth, first.made); if (first !== SAM) $("#hint").replaceChildren(T("A friend sent you this bowl."), " ", h("span", T("Tap a topping to make yours.")));
  await ready(); fit(); fill(null, calm() ? 0 : .32); if (calm()) st.items.forEach((i) => { i.at = -9; });
}
addEventListener("resize", fit);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(canvas);
document.addEventListener("visibilitychange", () => go());
globalThis.ramenBowl = { st, table, heard, link: () => link(), get on() { return on; } };          // for the page's tests
document.body.dataset.ready = "1";
