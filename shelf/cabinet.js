// RAMen Shelf: the cabinet with one shelf for each kind of thing, the search, the box to paste an answer in, and
// bringing in the chats an AI app exports. The website's page, RAMen for Chrome and the RAMen app all show this one.

import { $, h, add, icon, logo, note, calm, plural, state } from "./ui.js";
import { SHELVES, card, shelfOfKind, faceOf, kindOf, runPage } from "./faces.js";
import { open, sheet, closeSheet, mdOfThing, openCart, cartList } from "./views.js";
import { fromPaste } from "./paste.js";
import { pageOf } from "./tools.js";
import { yearOf } from "./count.js";
import { recap, madeIn } from "./recap.js";
import * as store from "./store.js";

const WIDE = { recipe: 200, days: 216, workout: 216, table: 264, checklist: 200, "how-to": 212, mail: 240, message: 228, quiz: 208, book: 158, text: 192, ideas: 200, art: 200, code: 256, page: 292, picture: 196 };
const AT_ONCE = 24;                          // cards put on a shelf at a time; the rest come as it is moved along
const EXPORTS = [
  ["ChatGPT", "https://chatgpt.com/#settings/DataControls", "Press Export data. The email can take a few days, and its link works for one day."],
  ["Claude", "https://claude.ai/settings/data-privacy-controls", "Press Export data. The email usually comes within minutes."],
  ["Gemini", "https://takeout.google.com/", "Pick only My Activity, then Gemini Apps, and JSON as the format."],
];
const I = (d) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
/** The parts the shelf works with (the website has them in its page already, so they are there at once) */
export const PARTS = `<div class="top" id="shelf-top">
      <div>
        <div id="whose"></div>
        <h2 id="title"></h2>
        <p id="about"></p>
      </div>
      <label class="pastebox" id="paste-box">
        <b>${I('<rect x="5.5" y="5.5" width="13" height="15" rx="2"/><path d="M9 5.5v-1a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1zM9 11h6M9 14.5h4"/>')}Paste anything an AI made you</b>
        <textarea id="paste" placeholder="A recipe, a table, a plan, an email, some code" spellcheck="false"></textarea>
        <button class="b main" type="button" id="paste-go" hidden>Make it work</button>
      </label>
    </div>
    <div class="bar1">
      <label class="search grow">${I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>')}<input id="find" type="search" placeholder="Search everything" aria-label="Search everything" autocomplete="off"></label>
      <div id="apps" role="group" aria-label="App"></div>
      <button class="q" type="button" id="cart" hidden>${I('<path d="M3.5 5h2.2l2 10h9.8l2-7H6.3"/><circle cx="9" cy="18.7" r="1.2"/><circle cx="16.5" cy="18.7" r="1.2"/>')}Shopping list <b></b></button>
      <button class="q" type="button" id="year">${I('<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H5v1.5a3 3 0 0 0 3 3M16 6h3v1.5a3 3 0 0 1-3 3M12 13.5V17M8.5 20h7M9.5 17h5"/>')}The year in numbers</button>
      <button class="btn primary" type="button" data-do="bring">Bring in my chats</button>
    </div>
    <div class="room">
      <nav id="side" aria-label="Shelves"></nav>
      <div id="cabinet" aria-live="off"></div>
    </div>`;

/**
 * Puts the shelf to work in the page. o:
 *   sample   a full shelf to look at while the person's own is empty: { things, year, made, tab, name, title, about }
 *   about    (n, chats) -> the line under "Your shelf" (text, or a list of text and elements)
 *   files    () -> what happens with a file of chats that is brought in, when it is not only read here
 *   week     () -> how a plan goes into the person's week (views.js), or null when it can't from here
 *   empty    what an empty shelf says (an array of elements)
 *   changed  called after the person changed something here (the add-on and the app then send it on)
 */
export function cabinet(root, o = {}) {
  if (!root.querySelector("#cabinet")) root.innerHTML = PARTS;
  const S = o.sample || null, st = { mine: [], raw: {}, chats: 0, sample: !!S, app: "", find: "", only: "" };
  const all = () => (st.sample ? S.things : st.mine), byId = (id) => all().find((x) => x.id === id);
  const words = (x) => (x.words = x.words || `${x.title} ${x.chat} ${x.ask || ""} ${kindOf(x)} ${x.kind === "picture" ? "" : mdOfThing(x)}`.toLowerCase());
  const shown = () => { const q = st.find.toLowerCase().split(/\s+/).filter(Boolean); return all().filter((x) => (!st.app || x.app === st.app) && (!q.length || q.every((w) => words(x).includes(w)))); };
  const lost = () => note("This browser would not keep that, so it lasts until you close the page.");
  const did = () => { if (o.changed) o.changed(); };
  const thumbs = new Map(), pictures = (list) => { for (const x of list) if (x.blob) { if (!thumbs.has(x.id)) thumbs.set(x.id, URL.createObjectURL(x.blob)); x.thumb = thumbs.get(x.id); } return list.filter((x) => x.kind !== "picture" || x.thumb); };

  // ---------------------------------------------------------- what is on it
  async function load() {
    const [mine, marks, raw, chats] = await Promise.all([store.all(), store.marks(), store.get("raw"), store.get("chats")]);
    st.mine = pictures(mine); st.raw = raw || {}; st.chats = chats || 0;
    for (const x of mine) if (x.mine) state.load(x.id, x.mine);
    for (const [id, v] of Object.entries(marks)) state.load(id, v);
    if (!st.mine.length && S) st.sample = true;
  }
  /** what the person ticks, weighs and dates goes with the thing it belongs to */
  let writing = 0; const later = new Map();
  state.tell((id, v) => {
    if (id === "cart") head();
    later.set(id, v); clearTimeout(writing);
    writing = setTimeout(async () => {
      const list = [...later]; later.clear();
      for (const [k, m] of list) { if (/^(?:cart|cart-done|me)$/.test(k)) await store.mark(k, m).catch(() => {}); else { const x = st.mine.find((y) => y.id === k); if (x) { x.mine = m; await store.change(k, { mine: m }).catch(() => {}); } } }
      did();
    }, 400);
  });
  /** New things land on it */
  async function land(things, more = {}) {
    try {
      const r = await store.put(things, more);
      await load(); st.sample = false; draw(); did();
      return r;
    } catch { lost(); const have = new Set(st.mine.map((x) => x.id)); st.mine = [...pictures(things.filter((x) => !have.has(x.id))), ...st.mine]; st.sample = false; draw(); return { added: things, same: 0, off: 0 }; }
  }

  // ---------------------------------------------------------- the boards
  const box = $("#cabinet"), side = $("#side");
  const watch = "IntersectionObserver" in window ? new IntersectionObserver((seen) => { for (const e of seen) { const f = e.target; if (e.isIntersecting) { if (!f.dataset.on) { const x = byId(f.dataset.page); if (x) { f.dataset.on = "1"; runPage(f, pageOf(x.files), { small: true, kept: (x.mine || {}).store }); } } } else if (f.dataset.on) { delete f.dataset.on; f.removeAttribute("srcdoc"); f.src = "about:blank"; } } }, { rootMargin: "200px" }) : null;
  const wake = (el) => { if (watch) el.querySelectorAll("iframe[data-page]").forEach((f) => watch.observe(f)); };
  function put(cards, list) {
    let n = 0;
    const more = () => { if (n >= list.length) return; const t = document.createElement("template"); t.innerHTML = list.slice(n, n + AT_ONCE).map(card).join(""); n += AT_ONCE; cards.append(t.content); wake(cards); };
    more();
    return more;
  }
  function board(s, list) {
    const cards = h("div.cards", { tabIndex: -1 }), more = put(cards, list), step = (d) => cards.scrollBy({ left: d * cards.clientWidth * 0.8, behavior: calm() ? "auto" : "smooth" });
    const back = h("button.go.l", { type: "button", icon: "left", "aria-label": `Back on ${s.name}`, onclick: () => step(-1) }), on = h("button.go.r", { type: "button", icon: "right", "aria-label": `Along ${s.name}`, onclick: () => step(1) });
    const ends = () => { back.hidden = cards.scrollLeft < 8; on.hidden = cards.scrollLeft + cards.clientWidth > cards.scrollWidth - 8; };
    cards.addEventListener("scroll", () => { if (cards.scrollLeft + cards.clientWidth * 2 > cards.scrollWidth) more(); ends(); }, { passive: true });
    requestAnimationFrame(ends);
    return h("section.board", { "data-shelf": s.id, "aria-label": s.name, style: { "--n": String(need(s, list)) } }, h("div.b-head", h("h3", icon(s.icon), s.name), h("span", list.length.toLocaleString()), list.length > 3 ? h("button", { type: "button", onclick: () => only(s.id) }, "See all") : null), cards, back, on);
  }
  const need = (s, list) => Math.round(list.slice(0, 12).reduce((n, x) => n + (WIDE[faceOf(x)] || 200) + 22, 26));
  /** Every shelf in its order; two that are small enough share one row of the cabinet, with a post between them */
  function rows(full) {
    const room = box.clientWidth - 38, out = [], left = [...full];
    while (left.length) {
      const [s, l] = left.shift(), mine = need(s, l), k = innerWidth < 1021 || mine > room * 0.62 ? -1 : left.findIndex(([s2, l2]) => mine + need(s2, l2) + 24 <= room);
      if (k < 0) out.push(board(s, l)); else { const [[s2, l2]] = left.splice(k, 1); out.push(h("div.pair", board(s, l), board(s2, l2))); }
    }
    return out;
  }
  /** One shelf in full: as many boards as it takes */
  function whole(s, list) {
    const out = h("div.whole"), room = () => box.clientWidth - (innerWidth < 700 ? 40 : 76);
    let i = 0, big = 1;
    const small = innerWidth < 700 ? 0.8 : 1, gap = innerWidth < 700 ? 14 : 22;
    const next = (n) => {
      for (let r = 0; r < n && i < list.length; r++) {
        const line = [], full = room(); let w = 0;
        while (i < list.length) { const c = (WIDE[faceOf(list[i])] || 200) * small; if (line.length && w + c + gap * line.length > full) break; line.push(list[i]); w += c; i++; }
        if (i < list.length) big = Math.min(1.3, (full - gap * (line.length - 1)) / w);          // the cards grow a little, so every full row reaches both sides
        const cards = h("div.cards", { html: line.map(card).join(""), style: { "--z": (small * big).toFixed(3) } }); wake(cards); out.append(h("section.board.plain", cards));
      }
      if (i < list.length) foot.observe(end); else end.remove();
    };
    const end = h("div.end"), foot = new IntersectionObserver((e) => { if (e.some((k) => k.isIntersecting)) { foot.disconnect(); next(4); } }, { rootMargin: "600px" });
    next(5);
    return [h("div.w-head", h("button.b", { type: "button", icon: "left", onclick: () => only("") }, "All shelves"), h("h3", icon(s.icon), s.name), h("span", list.length.toLocaleString())), out, end];
  }
  /** The page moves to the shelf. A closing window gives the focus back to the button that opened it, and Safari stops there: the focus goes along, and the way starts a moment later. */
  function toShelf() { const top = $("#shelf-top"); top.tabIndex = -1; top.focus({ preventScroll: true }); setTimeout(() => top.scrollIntoView({ behavior: calm() ? "auto" : "smooth" }), 30); }
  function only(id) { st.only = id; draw(); const top = $("#shelf-top"); if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: calm() ? "auto" : "smooth" }); }

  function draw() {
    const list = shown(), groups = SHELVES.map((s) => [s, []]), at = new Map(groups.map((g) => [g[0].id, g[1]]));
    for (const x of list) at.get(shelfOfKind(x)).push(x);
    const full = groups.filter(([, l]) => l.length);
    if (watch) watch.disconnect();
    const one = st.only && full.find(([s]) => s.id === st.only);
    const none = () => h("div.none", ...(st.find || st.app ? [h("b", st.find ? `Nothing with “${st.find}” in it.` : "Nothing from here yet."), h("button.b", { type: "button", onclick: () => { Object.assign(st, { find: "", app: "" }); $("#find").value = ""; draw(); } }, "Show everything")] : o.empty ? o.empty() : [h("b", "This shelf is still empty."), h("p", "Paste an answer above, or bring in your chats.")]));
    box.replaceChildren(...(one ? whole(...one) : full.length ? rows(full) : [none()]));
    side.replaceChildren(...[h("button", { type: "button", "aria-pressed": String(!one), onclick: () => only("") }, icon("shelf"), h("span", "Everything"), h("em", list.length.toLocaleString())), ...full.map(([s, l]) => h("button", { type: "button", "aria-pressed": String(!!one && one[0].id === s.id), onclick: () => only(st.only === s.id ? "" : s.id) }, icon(s.icon), h("span", s.name), h("em", l.length.toLocaleString())))]);
    apps(); head();
  }
  function apps() {
    const have = [...new Set(all().map((x) => x.app))], el = $("#apps");
    el.hidden = have.length < 2;
    el.replaceChildren(...[["", "All"], ...have.map((a) => [a, a])].map(([a, name]) => h("button", { type: "button", "aria-pressed": String(st.app === a), title: name, onclick: () => { st.app = a; draw(); } }, a ? h("i", { html: logo(a) }) : null, h("span", name))));
  }
  function head() {
    const own = st.mine.length > 0, n = cartList().length;
    $("#whose").replaceChildren(...(own && S ? [h("div.seg.dark", { role: "group", "aria-label": "Whose shelf" }, ...[[false, "My shelf"], [true, S.tab]].map(([s, t]) => h("button", { type: "button", "aria-pressed": String(st.sample === s), onclick: () => { Object.assign(st, { sample: s, only: "", app: "", find: "" }); $("#find").value = ""; draw(); } }, t)))] : []));
    $("#title").replaceChildren(...(st.sample ? S.title() : ["Your shelf. ", own ? h("span.shine", `${plural(st.mine.length, "thing")}.`) : ""]));
    $("#about").replaceChildren(...[st.sample ? S.about : o.about ? o.about(st.mine.length, st.chats) : st.chats ? `Found in ${plural(st.chats, "chat")}, and kept in this browser only.` : "Kept in this browser only. Paste another one, or bring in all your chats."].flat().filter(Boolean));
    $("#cart").hidden = !n; $("#cart b").textContent = n;
    $("#year").hidden = !(st.sample || yearOf(st.raw));
  }
  box.addEventListener("click", (e) => { const c = e.target.closest("[data-id]"); if (c) { const x = byId(c.dataset.id); if (x) show(x); } });
  const own = (x) => (st.sample ? null : {
    rename: async (name) => { x.title = name; x.named = true; delete x.words; draw(); await store.change(x.id, { title: name, named: true }).catch(lost); did(); },
    remove: async () => {
      const was = await store.off([x.id]).catch(() => null); if (!was) return lost();
      st.mine = st.mine.filter((y) => y !== x); if (!st.mine.length && S) st.sample = true; draw(); did();
      note(`“${x.title}” is off your shelf`, ["Undo", async () => { await store.back(was); await load(); st.sample = false; draw(); did(); }]);
    },
  });
  const show = (x, goOn) => open(x, { redraw: head, icon: (SHELVES.find((s) => s.id === shelfOfKind(x)) || {}).icon, own: own(x), goOn, week: !st.sample && o.week ? o.week() : null });
  addEventListener("shelf-timer", (e) => { const x = document.querySelector("dialog[open]") ? null : [...st.mine, ...(S ? S.things : [])].find((y) => y.id === e.detail); if (x) show(x, true); });

  let typing = 0, wide = innerWidth;
  $("#find").addEventListener("input", (e) => { clearTimeout(typing); typing = setTimeout(() => { st.find = e.target.value.trim(); draw(); }, 120); });
  addEventListener("keydown", (e) => { if (e.key === "/" && !/^(?:input|textarea|select)$/i.test(document.activeElement.tagName) && !document.querySelector("dialog[open]")) { e.preventDefault(); $("#find").focus(); } });
  addEventListener("resize", () => { if (Math.abs(innerWidth - wide) > 40) { wide = innerWidth; draw(); } });
  $("#cart").addEventListener("click", () => openCart(head));
  $("#year").addEventListener("click", () => { if (st.sample) return recap(S.year, S.made, S.name); const y = yearOf(st.raw); recap(y, madeIn(st.mine, y.year), "Your"); });

  // ---------------------------------------------------------- paste an answer, get the thing
  const text = $("#paste"), go = $("#paste-go");
  async function taken(words, html) {
    const got = words.trim().length < 12 ? [] : fromPaste(words, html);
    if (!got.length) { note("Paste a whole answer: a recipe, a table, a plan, an email, some code."); return; }
    if (st.sample) Object.assign(st, { only: "", app: "", find: "" });
    text.value = ""; go.hidden = true;
    await land(got);
    const x = byId(got.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a)).id);
    if (x) show(x);
  }
  text.addEventListener("paste", (e) => { const d = e.clipboardData, words = d.getData("text/plain"), html = d.getData("text/html"); if (words.length < 12) return; e.preventDefault(); taken(words, html); });
  text.addEventListener("input", () => { go.hidden = text.value.trim().length < 12; });
  go.addEventListener("click", () => taken(text.value, ""));

  // ---------------------------------------------------------- bring in all the chats
  function bring(files) {
    sheet({ title: "Bring in your chats", from: (o.files && o.files()) || "The file is read here on your own computer. It is never sent anywhere.", icon: "up" }, (body, foot) => {
      if (files && files.length) return reading(body, foot, [...files]);
      const start = (list) => { if (list.length) { body.replaceChildren(); foot.replaceChildren(); reading(body, foot, [...list]); } };
      const pick = h("input", { type: "file", multiple: true, accept: ".zip,.json,.jsonl,application/zip,application/json", onchange: (e) => start(e.target.files) });
      add(body, [h("label.drop", icon("up"), h("b", "Drop the file here"), h("span", "or press to choose it"), pick),
        h("h3.ask3", "Don't have it yet? Ask for it here:"),
        h("div.from3", EXPORTS.map(([app, url, how]) => h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, h("i", { html: logo(app) }), h("span", h("b", app), how), icon("open")))),
        h("p.quiet", "They email you a file. Open the email, save the file, and drop it above. Open WebUI, LM Studio and Jan files work too.")]);
      if (st.mine.length) add(foot, h("button.b", { type: "button", icon: "x", onclick: clear }, "Empty my shelf"));
    });
  }
  async function clear() {
    const was = await store.off(st.mine.map((x) => x.id)).catch(() => null), raw = st.raw, chats = st.chats;
    if (!was) return lost();
    await Promise.all([store.set("raw", {}), store.set("chats", 0)]);
    Object.assign(st, { mine: [], raw: {}, chats: 0, sample: !!S, only: "", app: "", find: "" }); closeSheet(); draw(); did();
    note("Your shelf is empty now.", ["Undo", async () => { await store.back(was); await Promise.all([store.set("raw", raw), store.set("chats", chats)]); await load(); st.sample = false; draw(); did(); }]);
  }
  function reading(body, foot, files) {
    const found = new Map(), counts = {}, big = h("b.big", "0"), said = h("p", "Reading…"), bar = h("div.progress", h("i")), grid = h("ul.made"), stop = h("button.b", { type: "button", icon: "x" }, "Stop");
    add(body, h("div.reading", big, said, bar, grid)); add(foot, stop);
    let worker = null, over = false;
    const kill = new AbortController(), cells = new Map();
    const tell = (m) => {
      for (const x of m.things) { found.set(x.id, x); const s = shelfOfKind(x); counts[s] = (counts[s] || 0) + 1; }
      big.textContent = found.size.toLocaleString();
      said.textContent = `${found.size === 1 ? "thing" : "things"} found in ${plural(m.chats, "chat")}`;
      bar.firstChild.style.width = `${m.total ? (100 * m.done) / m.total : 0}%`;
      for (const s of SHELVES) if (counts[s.id]) { if (!cells.has(s.id)) { const b = h("b"); cells.set(s.id, b); grid.append(h("li", icon(s.icon), b, s.name)); } cells.get(s.id).textContent = counts[s.id].toLocaleString(); }
    };
    const end = async (r) => {
      over = true; if (worker) worker.terminate();
      if (!r.chats) { bar.hidden = true; big.textContent = ""; said.textContent = "No chats in there."; add(body, h("div.trouble", (r.problems.length ? r.problems : ["Is it the file the app emailed you? It is usually a .zip."]).map((p) => h("p", p)))); foot.replaceChildren(h("button.b.main", { type: "button", onclick: () => bring() }, "Try another file")); return; }
      foot.replaceChildren();
      const raw = { ...st.raw, ...r.year }, chats = st.chats + r.chats;
      await Promise.all([store.set("raw", raw), store.set("chats", chats)]).catch(() => {});
      Object.assign(st, { raw, chats, only: "", app: "", find: "" });
      await land([...found.values()]);
      bar.hidden = true;
      if (r.problems.length) add(body, h("div.trouble", r.problems.map((p) => h("p", p))));
      const y = yearOf(st.raw);
      add(foot, [h("button.b.main", { type: "button", icon: "shelf", onclick: () => { closeSheet(); toShelf(); } }, "Open my shelf"), y ? h("button.b", { type: "button", icon: "year", onclick: () => { closeSheet(); recap(y, madeIn(st.mine, y.year)); } }, `My ${y.year} with AI`) : null].filter(Boolean));
    };
    const failed = (why) => { over = true; if (worker) worker.terminate(); if (why === "stopped") return bring(); said.textContent = "That file could not be read."; add(body, h("div.trouble", h("p", why))); foot.replaceChildren(h("button.b.main", { type: "button", onclick: () => bring() }, "Try another file")); };
    const here = async () => { try { const { read } = await import("./reader.js"); await end(await read(files, tell, kill.signal)); } catch (e) { failed(e.name === "AbortError" ? "stopped" : e.message); } };
    stop.addEventListener("click", () => { if (over) return; if (worker) { worker.terminate(); failed("stopped"); } else kill.abort(); });
    if (globalThis.RAMEN_FILES) { here(); return; }        // packed into one file: there is no second file to run in the background
    try {
      worker = new Worker(new URL("./reader.js", import.meta.url), { type: "module" });
      let heard = false;
      worker.onmessage = ({ data }) => { heard = true; if (data.end) end(data.end); else if (data.failed) failed(data.failed); else tell(data); };
      worker.onerror = () => { if (heard) return failed("Something went wrong while reading it."); worker.terminate(); worker = null; here(); };   // a browser without module workers reads it on the page
      worker.postMessage({ files });
    } catch { worker = null; here(); }
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (!b) return; e.preventDefault(); if (b.dataset.do === "bring") bring(); if (b.dataset.do === "paste") { $("#paste-box").scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); text.focus({ preventScroll: true }); } if (b.dataset.do === "year") $("#year").click(); });
  // a file dropped anywhere on the page
  let over = 0;
  addEventListener("dragenter", (e) => { if ([...(e.dataTransfer || {}).types || []].includes("Files")) { over++; document.body.classList.add("dropping"); } });
  addEventListener("dragleave", () => { if (--over <= 0) { over = 0; document.body.classList.remove("dropping"); } });
  addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
  addEventListener("drop", (e) => { over = 0; document.body.classList.remove("dropping"); if (e.dataTransfer.files.length) { e.preventDefault(); bring(e.dataTransfer.files); } });

  // ---------------------------------------------------------- start
  const ready = load().catch(() => {}).then(() => {
    if (st.mine.length) st.sample = false;
    draw();
    const m = /^#open=(.+)$/.exec(location.hash), q = m && decodeURIComponent(m[1]), x = q && (byId(q) || all().find((y) => y.title.toLowerCase().includes(q.toLowerCase())));
    if (x) show(x);
  });
  return { st, bring, ready, show, land, head,
    /** something changed outside this page (another tab, another device): show it, keeping what is open open */
    async refresh() { const had = st.mine.length; await load(); if (st.mine.length && !had) st.sample = false; draw(); } };
}
