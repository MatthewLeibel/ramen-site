// RAMen Shelf: small helpers for the page (elements, icons, notes at the foot, copying, files, printing, timers).

import "./older.js";
export const $ = (s, el = document) => el.querySelector(s);
/** An element: h("button.btn", { onclick, icon: "copy" }, "Copy"). Text is always set as text, never as HTML. */
export function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split("."), el = document.createElement(tag || "div");
  if (cls.length) el.className = cls.join(" ");
  if (props && (typeof props !== "object" || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "icon") el.append(icon(v));
    else if (k === "html") el.innerHTML = v;            // only for text that tools.js htmlOf has made safe
    else if (k === "style" && typeof v === "object") for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== "list" && k !== "form") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  add(el, kids);
  return el;
}
export const add = (el, kids) => { for (const k of [kids].flat(9)) if (k != null && k !== false) el.append(k); return el; };

const P = {
  pot: '<path d="M4.5 10h15v5.5a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4z"/><path d="M3 12h1.5M19.5 12H21M9 7.2c-.8-1 .8-1.8 0-2.9M12.5 7.2c-.8-1 .8-1.8 0-2.9M16 7.2c-.8-1 .8-1.8 0-2.9"/>',
  pin: '<path d="M12 20.5s6.5-5.6 6.5-10.6a6.5 6.5 0 0 0-13 0c0 5 6.5 10.6 6.5 10.6z"/><circle cx="12" cy="9.8" r="2.4"/>',
  gym: '<path d="M8.5 12h7M6.5 7.5v9M4 9.5v5M17.5 7.5v9M20 9.5v5"/>',
  list: '<path d="M10 7h9M10 12h9M10 17h9"/><path d="M4.5 7l1.2 1.2L7.8 6M4.5 12l1.2 1.2 2.1-2.2M4.5 17l1.2 1.2 2.1-2.2"/>',
  table: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M4 14.5h16M10 5v14"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.2"/><path d="M4.5 7.5l7.5 5.6 7.5-5.6"/>',
  page: '<rect x="3.5" y="5" width="17" height="14" rx="2.2"/><path d="M3.5 9h17M6.3 7h.01M8.8 7h.01"/><path d="M10.5 12l3.8 2.2-3.8 2.2z"/>',
  quiz: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.9c-.7.3-1 .8-1 1.6M12 16.7h.01"/>',
  book: '<path d="M12 6.5c-2-1.4-4.6-1.8-7.5-1.5v13c2.9-.3 5.5.1 7.5 1.5 2-1.4 4.6-1.8 7.5-1.5V5c-2.9-.3-5.5.1-7.5 1.5z"/><path d="M12 6.5v13"/>',
  bulb: '<path d="M9.5 17.5h5M10.3 20.5h3.4"/><path d="M12 3.5a5.8 5.8 0 0 0-3.4 10.5c.6.5.9 1.2.9 2v1.5h5V16c0-.8.3-1.5.9-2A5.8 5.8 0 0 0 12 3.5z"/>',
  code: '<path d="M8.5 7.5 4 12l4.5 4.5M15.5 7.5 20 12l-4.5 4.5M13.5 5.5l-3 13"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><circle cx="9" cy="10.2" r="1.7"/><path d="M4.5 17.5l4.8-4.6 3.4 3.2 2.6-2.4 4.2 3.8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  paste: '<rect x="5.5" y="5.5" width="13" height="15" rx="2"/><path d="M9 5.5v-1a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1zM9 11h6M9 14.5h4"/>',
  up: '<path d="M12 15.5V4.5M7.5 8.5 12 4l4.5 4.5M5 15.5v3A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-3"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', left: '<path d="M14.5 6.5 9 12l5.5 5.5"/>', right: '<path d="M9.5 6.5 15 12l-5.5 5.5"/>',
  play: '<path d="M8.5 5.5v13l10-6.5z"/>', pause: '<path d="M9 6v12M15 6v12"/>', plus: '<path d="M12 5.5v13M5.5 12h13"/>', minus: '<path d="M5.5 12h13"/>',
  sound: '<path d="M5 10v4h3l4.5 3.5v-11L8 10z"/><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7.5a7 7 0 0 1 0 9"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  down: '<path d="M12 4.5v11M7.5 11.5 12 16l4.5-4.5M5 19.5h14"/>',
  print: '<path d="M7.5 9V4.5h9V9M7.5 16.5H6a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-1.5"/><rect x="7.5" y="13.5" width="9" height="6.5" rx="1"/>',
  doc: '<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"/><path d="M13.5 3.5V8H18M8.5 12.5h6.5M8.5 16h4.5"/>',
  cart: '<path d="M3.5 5h2.2l2 10h9.8l2-7H6.3"/><circle cx="9" cy="18.7" r="1.2"/><circle cx="16.5" cy="18.7" r="1.2"/>',
  star: '<path d="M12 4.3l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 9.8l5.2-.7z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7 13.5h2M11 13.5h2M15 13.5h2M7 16.5h2M11 16.5h2"/>',
  year: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H5v1.5a3 3 0 0 0 3 3M16 6h3v1.5a3 3 0 0 1-3 3M12 13.5V17M8.5 20h7M9.5 17h5"/>',
  open: '<path d="M13.5 4.5h6v6M19.5 4.5l-8 8M17.5 13.5v4a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h4"/>', again: '<path d="M5 12a7 7 0 0 1 12-4.9L19.5 9.5M19 12a7 7 0 0 1-12 4.9L4.5 14.5"/><path d="M19.5 5v4.5H15M4.5 19v-4.5H9"/>',
  tick: '<path d="M5.5 12.5l4 4 9-9.5"/>', shelf: '<path d="M4 4.5v15M20 4.5v15M4 11h16M4 18h16"/><path d="M7 11V7h3v4M12 11V6h2.5v5M8 18v-4h5v4M15.5 18v-3.5"/>',
  pen: '<path d="M4.5 19.5l1-4.2L15.8 5a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.7 18.5z"/><path d="M14 6.8l3.2 3.2"/>', bin: '<path d="M5 7h14M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M7 7l.8 11.5A1.5 1.5 0 0 0 9.3 20h5.4a1.5 1.5 0 0 0 1.5-1.5L17 7M10.3 11v5M13.7 11v5"/>',
  week: '<path d="M3.5 12h17a8.5 8.5 0 0 1-5.2 7.8H8.7A8.5 8.5 0 0 1 3.5 12z"/><path d="M8.5 8.8c-.8-1 .8-1.9 0-3M12 8.8c-.8-1 .8-1.9 0-3M15.5 8.8c-.8-1 .8-1.9 0-3"/>',
  keep: '<path d="M7 4.5h10a1 1 0 0 1 1 1v14l-6-4.2-6 4.2v-14a1 1 0 0 1 1-1z"/>',
  spark: '<path d="M12 4.5c.6 3.9 1.6 6.9 7.5 7.5-5.9.6-6.9 3.6-7.5 7.5-.6-3.9-1.6-6.9-7.5-7.5 5.9-.6 6.9-3.6 7.5-7.5z"/>',
};
export const svg = (name) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;
export const icon = (name) => { const t = document.createElement("template"); t.innerHTML = svg(name); return t.content.firstChild; };
const LOGO = { ChatGPT: "chatgpt", Claude: "claude", Gemini: "gemini", "Open WebUI": "openwebui", "LM Studio": "lmstudio", Grok: "grok", Perplexity: "perplexity", Copilot: "copilot", DeepSeek: "deepseek" };
/** Where the site's own pictures are; a copy of the page packed into one file carries them inside (research/shelf/onefile.mjs) */
const INSIDE = globalThis.RAMEN_FILES || null, BASE = globalThis.RAMEN_ASSETS || "../assets/";      // the add-on and the app keep them beside this file
export const asset = (path) => (INSIDE ? INSIDE[path] || "" : new URL(BASE + path.replace(/^assets\//, ""), import.meta.url).href);
const SPRITE = INSIDE ? "" : asset("assets/logos/works.svg");
export const logo = (app) => (LOGO[app] ? `<svg class="lg" aria-hidden="true"><use href="${SPRITE}#lg-${LOGO[app]}"/></svg>` : svg("spark"));
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const day = (t, more = {}) => (t ? new Date(t * 1000).toLocaleDateString(undefined, { day: "numeric", month: "short", ...more }) : "");
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** A short note at the foot of the page */
let noteTimer = 0;
export function note(text, act) {
  let el = $("#note");
  if (!el) document.body.append((el = h("div", { id: "note", role: "status" })));
  const host = document.querySelector("dialog[open]") || document.body;
  if (el.parentNode !== host) host.append(el);           // over an open sheet too
  // over the buttons and the timers of what is open, never on them
  const under = host === document.body ? [] : [host.querySelector(".cook .cook-foot") || host.querySelector(":scope > .s-foot"), host.querySelector("#timers")];
  el.style.bottom = under.length ? `${under.reduce((n, x) => n + (x ? x.offsetHeight : 0), 0) + 14}px` : "";
  el.replaceChildren(text, ...(act ? [h("button", { onclick: act[1] }, act[0])] : []));
  el.classList.add("on");
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => el.classList.remove("on"), act ? 6000 : 2600);
}
export async function copy(text, html, said = "Copied") {
  try {
    if (html && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]);
    else await navigator.clipboard.writeText(text);
  } catch {
    const t = h("textarea", { value: text, style: { position: "fixed", opacity: "0" } });
    (document.querySelector("dialog[open]") || document.body).append(t); t.select();
    try { document.execCommand("copy"); } catch { /* nothing else to try */ }
    t.remove();
  }
  note(said);
}
export function save(name, data, type = "application/octet-stream") {
  const a = h("a", { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  note(`Saved ${name}`);
}
/** A clean page for the printer (or "Save as PDF") */
export function print(title, html) {
  const f = h("iframe", { style: { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" }, title: "Print" });
  document.body.append(f);
  const d = f.contentDocument, st = d.createElement("style"), w = d.createElement("div");
  st.textContent = "body{font:12.5pt/1.55 Georgia,serif;color:#111;max-width:680px;margin:0 auto}h1{font:700 22pt/1.15 system-ui,sans-serif;margin:0 0 14pt}h4{font:700 13pt/1.3 system-ui,sans-serif;margin:16pt 0 4pt}table{border-collapse:collapse;width:100%;font:10.5pt/1.4 system-ui,sans-serif}th,td{border:1px solid #bbb;padding:5px 8px;text-align:left;vertical-align:top}th{background:#f3ece2}pre{white-space:pre-wrap;font:9.5pt/1.45 monospace}li{margin:3pt 0}li.deep{margin-left:22px}.two{display:grid;grid-template-columns:1fr 1.7fr;gap:24px}";
  d.title = title; d.head.append(st);
  const h1 = d.createElement("h1"); h1.textContent = title; w.innerHTML = html; d.body.append(h1, w);
  f.contentWindow.focus(); f.contentWindow.print();
  setTimeout(() => f.remove(), 60000);
}

/** What the person did with a thing (ticks, weights, dates, the shopping list). It is kept in this browser; for a thing on
 * the shelf it is also told to whoever keeps the shelf (state.tell), so it goes where the thing goes. */
const KEY = "ramen-shelf:", held = new Map();
let told = null;
export const state = {
  get(id) {
    if (held.has(id)) return held.get(id);
    let v = {}; try { v = JSON.parse(localStorage.getItem(KEY + id)) || {}; } catch { /* no storage here */ }
    held.set(id, v); return v;
  },
  set(id, v) {
    const was = this.get(id), now = { ...was, ...v };
    if (JSON.stringify(was) === JSON.stringify(now)) return;
    held.set(id, now);
    try { localStorage.setItem(KEY + id, JSON.stringify(now)); } catch { /* private mode or full: it lasts as long as the page */ }
    if (told) told(id, now);
  },
  /** what came with the thing itself (another device, another tab) */
  load(id, v) { if (v) held.set(id, { ...v }); },
  tell(fn) { told = fn; },
};

// ------------------------------------------------------------ timers that go on while you look at something else
import { clock } from "./tools.js";
const running = [];
let tock = null, shown = "", made = 0;
/** Four times a second, also in a tab that is not in front (tick.js); -> how to end it */
function tick(fn) {
  let every = 0, w = null;
  const plain = () => { if (!every) every = setInterval(fn, 250); };
  try { w = new Worker(new URL("tick.js", import.meta.url)); w.onmessage = fn; w.onerror = plain; } catch { plain(); }
  return () => { clearInterval(every); if (w) w.terminate(); };
}
function bell() {
  try {
    const c = new AudioContext(), t = c.currentTime;
    [0, 0.22, 0.44].forEach((d, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = [880, 1108, 1318][i]; o.connect(g).connect(c.destination); g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6); o.start(t + d); o.stop(t + d + 0.65); });
    setTimeout(() => c.close(), 1600);
  } catch { /* no sound here */ }
}
const stop = (t) => { const at = running.indexOf(t); if (at >= 0) running.splice(at, 1); draw(); };
/** One timer's button, made once: it only counts on, so a slow press is never lost under it */
function face(t) {
  t.left = h("b");
  return h("div.timer", h("button.t-open", { type: "button", icon: "clock", title: t.from ? "Open it again" : "", onclick: () => { if (t.rang) stop(t); if (t.from) dispatchEvent(new CustomEvent("shelf-timer", { detail: t.from })); } }, t.left, h("span", t.name)),
    h("button.t-stop", { type: "button", icon: "x", "aria-label": `Stop the timer: ${t.name}`, title: "Stop", onclick: () => stop(t) }));
}
function draw() {
  let bar = $("#timers");
  if (!bar) bar = h("div", { id: "timers", "aria-label": "Timers" });
  const foot = document.querySelector("dialog[open] .cook-foot") || document.querySelector("dialog.sheet[open] > .s-foot"), host = foot ? foot.parentNode : document.querySelector("dialog[open]") || document.body;
  if (bar.parentNode !== host) { if (foot) foot.before(bar); else host.append(bar); }
  const now = Date.now();
  for (const t of running) if (!t.rang && t.end <= now) { t.rang = true; bell(); t.done && t.done(); }
  for (const t of running) { t.el = t.el || face(t); t.el.classList.toggle("rang", !!t.rang); const left = t.rang ? "Done" : clock((t.end - now) / 1000); if (t.left.textContent !== left) t.left.textContent = left; }
  if (bar.childElementCount !== running.length || running.some((t, i) => bar.children[i] !== t.el)) bar.replaceChildren(...running.map((t) => t.el));
  bar.classList.toggle("on", running.length > 0);
  const mark = running.map((t) => `${t.k}${t.rang ? "!" : ""}`).join();
  if (mark !== shown) { shown = mark; dispatchEvent(new CustomEvent("shelf-timers", { detail: timers() })); }
  if (tock && (!running.length || running.every((t) => t.rang))) { tock(); tock = null; }
}
/** from: the id of the thing it belongs to; a press on the timer asks for that thing again (event "shelf-timer") */
export function timer(name, secs, { only, done, from } = {}) {
  if (only) for (let i = running.length - 1; i >= 0; i--) if (running[i].only === only) running.splice(i, 1);
  running.push({ k: ++made, name, end: Date.now() + secs * 1000, only, done, from });
  if (!tock) tock = tick(draw);
  draw();
}
export const redrawTimers = () => running.length && draw();
/** The running timers, for a page that draws them itself: { k, name, end, rang, from } */
export const timers = () => running.map((t) => ({ k: t.k, name: t.name, end: t.end, rang: !!t.rang, from: t.from }));
export const stopTimer = (k) => { const t = running.find((x) => x.k === k); if (t) stop(t); };
