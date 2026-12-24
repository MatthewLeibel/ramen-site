// The export viewer: the ZIP or JSON file that ChatGPT, Claude, Gemini and others give out, read right here in the browser. Every chat in one
// list, to search by word and by month, to read, and to save as PDF, Word or Markdown, one or all that were found. Nothing is sent anywhere
// and nothing is kept: close the page and it is gone.

import { readExports } from "../shelf/importer.js";
import { parse } from "../shelf/doc.js";
import { htmlOf } from "../shelf/rich.js";
import { mdOf, chatMd, fileName, zip } from "../shelf/tools.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ","), many = (n, w) => `${num(n)} ${w}${n === 1 ? "" : "s"}`;

// ------------------------------------------------------------ when
export const dayOf = (t) => { const d = new Date(t * 1000); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const monthOf = (t) => { const d = new Date(t * 1000); return d.getFullYear() * 12 + d.getMonth(); }, monthName = (m) => `${MONTHS[m % 12]} ${Math.floor(m / 12)}`;
/** The months somebody wrote in this chat: a chat that went on from March to May stands in all of them */
export const monthsIn = (c) => { const s = new Set(); for (const m of c.messages) if (m.t) s.add(monthOf(m.t)); if (!s.size) s.add(monthOf(c.updated || c.created)); return s; };
/** [{ m, n }] from the first month to the last, empty ones too */
export function months(chats) {
  const by = new Map(); for (const c of chats) for (const m of c.when) by.set(m, (by.get(m) || 0) + 1); if (!by.size) return [];
  const all = [...by.keys()], lo = Math.min(...all), hi = Math.max(...all), out = []; for (let m = Math.max(lo, hi - 143); m <= hi; m++) out.push({ m, n: by.get(m) || 0 }); return out;
}

// ------------------------------------------------------------ search: every word has to be in the chat, "words in quotes" stand together, accents do not matter
const LIKE = { a: "aàáâãäåāăą", c: "cçćč", d: "dđď", e: "eèéêëēęě", g: "gğ", i: "iìíîïīı", l: "lł", n: "nñńň", o: "oòóôõöøōő", r: "rř", s: "sśšş", t: "tţť", u: "uùúûüūůű", y: "yýÿ", z: "zźżž" };
export function terms(q) {
  const out = []; for (const m of String(q || "").matchAll(/"([^"]+)"?|([^\s"]+)/g)) {
    const w = one(m[1] || m[2]).normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase(); if (!w) continue;
    out.push(new RegExp([...w].map((c) => (LIKE[c] ? `[${LIKE[c]}]` : c === " " ? "\\s+" : c.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&"))).join(""), "giu"));
  } return out.slice(0, 8);
}
const hit = (re, s) => { re.lastIndex = 0; return re.exec(s); };
/** Where the words stand in a chat: { i: which message, at, n }, i -1 when only the title has them; null when one is missing */
export function find(c, ts) {
  let first = null;
  for (const re of ts) {
    let ok = !!hit(re, c.title); for (let i = 0; i < c.messages.length && !(ok && first); i++) { const m = hit(re, c.messages[i].text); if (m) { ok = true; if (!first) first = { i, at: m.index, n: m[0].length }; } }
    if (!ok) return null;
  } return first || { i: -1, at: 0, n: 0 };
}
const bare = (s) => one(s.replace(/```\w*|[*_`#|>~]+|^\s*[-+]\s+/gm, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
/** The words around a hit, or how the chat begins */
export function around(c, h) {
  if (h && h.i >= 0) { const t = c.messages[h.i].text, a = Math.max(0, h.at - 34); let s = t.slice(a, h.at + h.n + 90); if (a) s = s.replace(/^\S*\s/, ""); return (a ? "…" : "") + bare(s); }
  const you = c.messages.find((m) => m.who === "you"); return bare((you ? you.text : "").slice(0, 200)).slice(0, 130);
}

// ------------------------------------------------------------ a chat as a document, for the files
export const span = (c) => { const a = dayOf(c.created), b = dayOf(c.updated || c.created); return a === b ? a : `${a} to ${b}`; };
export function docOf(c) {
  const blocks = [{ k: "h", n: 1, r: [{ t: c.title }] }, { k: "p", r: [{ t: `${c.app}, ${span(c)}`, i: 1 }] }];
  for (const m of c.messages) {
    const me = m.who === "you"; blocks.push({ k: "who", t: me ? "You" : c.app, me });
    if (me) for (const p of m.text.split(/\n{2,}/)) blocks.push({ k: "p", q: 1, r: p.split("\n").flatMap((l, i) => (i ? [{ br: 1 }, { t: l }] : [{ t: l }])) });
    else for (const b of parse(m.text).blocks) blocks.push(b.k === "h" ? { ...b, n: Math.min(4, b.n + 1) } : b);
  } return { title: c.title, blocks };
}
export const mdFile = (c) => chatMd({ title: c.title, app: c.app, turns: c.messages.map((m) => ({ mine: m.who === "you", md: m.text })) }).replace(/^(# .*)\n/, `$1\n\n*${c.app}, ${span(c)}*\n`);
/** "2026-03-14 Four days in Lisbon.pdf", and never the same name twice */
export function nameIn(c, ext, used) {
  const d = new Date((c.updated || c.created) * 1000), two = (n) => String(n).padStart(2, "0"), full = fileName(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${c.title}`, ext); let n = full;
  for (let k = 2; used.has(n.toLowerCase()); k++) n = full.replace(/(\.\w+)$/, ` (${k})$1`); used.add(n.toLowerCase()); return n;
}
let web = null;
/** The file itself: { data, ext }. A chat in letters our PDF fonts do not have (Japanese, Arabic, Hindi) comes as a Word file instead */
export async function fileOf(c, as) {
  if (as === "md") return { data: new TextEncoder().encode(mdFile(c)), ext: "md" };
  const doc = docOf(c), { letters } = await import("../shelf/letters.js"), { paper, needs, missing, webFonts, pageFor } = await import("../shelf/paper.js"), size = pageFor(), F = await letters([...new Set([...needs(doc), "r", "b"])]), other = missing(doc, F);
  if (as === "word" || other > .2) { const { docx } = await import("../shelf/word.js"); return { data: docx(doc, { F, size, numbers: true }), ext: "docx", other: as !== "word" }; }
  const { pdfOf } = await import("../shelf/pdf.js"), G = other ? { ...F, ...(web = web || webFonts()) } : F; return { data: await pdfOf(paper(doc, G, { size }), G, { title: c.title }), ext: "pdf" };
}

// ------------------------------------------------------------ the files a person drops: also a whole unzipped folder
async function filesOf(dt) {
  const got = [], walk = async (e, depth) => {
    if (e.isFile) got.push(await new Promise((ok, no) => e.file(ok, no)));
    else if (e.isDirectory && depth < 4) { const r = e.createReader(); for (;;) { const some = await new Promise((ok, no) => r.readEntries(ok, no)); if (!some.length) break; for (const x of some) await walk(x, depth + 1); } }
  }, roots = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (roots.some((r) => r.isDirectory)) { for (const r of roots) await walk(r, 0).catch(() => {}); return got.filter((f) => /\.(zip|jsonl?|html?)$/i.test(f.name)); } return [...(dt.files || [])];
}

// ------------------------------------------------------------ on the page
export function start(root, sample) {
  const $ = (s, o = root) => o.querySelector(s), $$ = (s, o = root) => [...o.querySelectorAll(s)], list = $(".vw-list"), pane = $(".vw-read"), body = $(".vw-talk"), box = $(".vw-find input"), chart = $(".vw-when"), told = $(".vw-told"), foot = $(".vw-foot"), bar = $(".vw-go");
  let all = [], shown = [], ts = [], app = "", month = null, open = -1, mine = false, turn = 0, stop = null, drawn = 0, hits = [], hitAt = 0, busy = false;
  const say = (html, bad) => { told.innerHTML = html; told.classList.toggle("bad", !!bad); }, rest = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  const apps = () => { const by = new Map(); for (const c of all) by.set(c.app, (by.get(c.app) || 0) + 1); return [...by].sort((a, b) => b[1] - a[1]); };

  // ---- the months, as a little skyline; a finger can slide over it
  let line = [], over = null;
  const spanOf = () => (line.length ? `${monthName(line[0].m)} to ${monthName(line[line.length - 1].m)}` : "");
  function skyline() {
    line = months(app ? all.filter((c) => c.app === app) : all); const top = Math.max(1, ...line.map((x) => x.n));
    $(".vw-bars").innerHTML = line.map((x) => `<i data-m="${x.m}"${x.m === month ? ' class="on"' : ""}><b style="height:${x.n ? Math.max(9, (x.n / top) * 100).toFixed(1) : 0}%"></b>${x.m % 12 === 0 || x.m === line[0].m ? `<u>${line.length > 30 && x.m % 12 ? "" : x.m % 12 ? "" : Math.floor(x.m / 12)}</u>` : ""}</i>`).join("");
    chart.style.setProperty("--n", line.length); chart.hidden = line.length < 2; chart.setAttribute("aria-valuemin", 0); chart.setAttribute("aria-valuemax", line.length); label();
  }
  function label(m = over ?? month) {
    const x = line.find((y) => y.m === m); $(".vw-m").textContent = x ? `${monthName(x.m)}, ${many(x.n, "chat")}` : spanOf(); $(".vw-all").hidden = month == null; chart.setAttribute("aria-valuenow", month == null ? 0 : line.findIndex((y) => y.m === month) + 1); chart.setAttribute("aria-valuetext", month == null ? "All months" : monthName(month));
    $$(".vw-bars i").forEach((i) => { i.classList.toggle("on", +i.dataset.m === month); i.classList.toggle("over", +i.dataset.m === over); });
  }
  const under = (e) => { const r = $(".vw-bars").getBoundingClientRect(), k = Math.min(line.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * line.length))); return line[k] ? line[k].m : null; };
  const pick = (m) => { month = m; over = null; label(); look(); };
  chart.addEventListener("pointermove", (e) => { over = under(e); label(); }); chart.addEventListener("pointerleave", () => { over = null; label(); });
  chart.addEventListener("pointerup", (e) => { const m = under(e); pick(m === month ? null : m); });
  chart.addEventListener("keydown", (e) => { const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], k = line.findIndex((x) => x.m === month); if (step) { e.preventDefault(); const n = month == null ? (step > 0 ? 0 : line.length - 1) : k + step; pick(line[n] ? line[n].m : null); } else if (e.key === "Escape") pick(null); });
  $(".vw-all").addEventListener("click", () => pick(null));

  // ---- the list
  const lit = (s) => { let h = esc(s); for (const re of ts) h = h.replace(new RegExp(`(?![^<]*>|[^&\\s]{1,6};)${re.source}`, "giu"), (m) => `<mark>${m}</mark>`); return h; };
  const short = (c) => { const d = new Date((c.updated || c.created) * 1000); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };
  function more(n = 80) {
    const from = drawn, two = apps().length > 1; let html = "", was = from ? monthOf(shown[from - 1].c.updated) : null;
    for (; drawn < Math.min(shown.length, from + n); drawn++) {
      const { c, h } = shown[drawn], m = monthOf(c.updated); if (m !== was && month == null) html += `<h3>${monthName(m)}</h3>`; was = m;
      html += `<button type="button" class="vw-row" data-k="${drawn}"><b>${lit(c.title)}</b><span>${two ? `${esc(c.app)}, ` : ""}${short(c)}</span><small>${lit(around(c, h))}</small></button>`;
    } list.insertAdjacentHTML("beforeend", html); mark();
  }
  const mark = () => $$(".vw-row", list).forEach((r) => r.setAttribute("aria-current", String(shown[r.dataset.k] && shown[r.dataset.k].c === all[open])));
  list.addEventListener("scroll", () => { if (drawn < shown.length && list.scrollTop + list.clientHeight > list.scrollHeight - 500) more(); }, { passive: true });
  list.addEventListener("click", (e) => { const r = e.target.closest(".vw-row"); if (r) { const s = shown[r.dataset.k]; read(all.indexOf(s.c), s.h); root.classList.add("reading"); } });
  list.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], r = d && e.target.closest(".vw-row"); if (!r) return; e.preventDefault(); const rows = $$(".vw-row", list), to = rows[rows.indexOf(r) + d]; if (to) { to.focus(); if (innerWidth > 900) to.click(); } });

  /** Looks through all the chats, a few milliseconds at a time, so the page never stands still */
  async function look() {
    const me = ++turn, got = [], q = ts.length; let t = performance.now();
    for (let i = 0; i < all.length; i++) {
      const c = all[i]; if ((app && c.app !== app) || (month != null && !c.when.has(month))) continue; const h = q ? find(c, ts) : null; if (!q || h) got.push({ c, h });
      if (performance.now() - t > 11) { await rest(); if (me !== turn) return; t = performance.now(); }
    }
    shown = got; drawn = 0; list.replaceChildren(); list.scrollTop = 0; more();
    if (!shown.length) list.innerHTML = `<p class="vw-none">${all.length ? "Nothing with these words. Try fewer, or another month." : ""}</p>`;
    summary(); const at = shown.findIndex((s) => s.c === all[open]);
    if (q && shown.length && at < 0 && innerWidth > 900) read(all.indexOf(shown[0].c), shown[0].h); else if (at >= 0 && q) paint(shown[at].h); else if (!q) paint(null);
  }
  function summary() {
    const n = shown.length, part = n !== all.length; $(".vw-n").innerHTML = n ? `<b>${part ? `${num(n)} of ${num(all.length)}` : many(n, "chat")}</b>` : ""; $(".vw-save span").textContent = n === 1 ? "Save it as" : part ? `Save these ${num(n)} as` : `Save all ${num(n)} as`; foot.hidden = !all.length; $$(".vw-save button").forEach((b) => { b.disabled = !n || busy; });
  }

  // ---- one chat
  function read(k, h) {
    open = k; const c = all[k]; if (!c) { pane.hidden = true; return; } pane.hidden = false; mark();
    $(".vw-t").textContent = c.title; $(".vw-w").textContent = `${c.app}, ${span(c)}, ${many(c.messages.length, "message")}`; body.replaceChildren(); body.dataset.to = 0; body.scrollTop = 0; paint(h);
  }
  function turns(upto) {
    const c = all[open]; let k = +body.dataset.to; const frag = document.createDocumentFragment();
    for (; k < Math.min(c.messages.length, upto); k++) {
      const m = c.messages[k], el = document.createElement("div"); el.className = m.who === "you" ? "vw-me" : "vw-ai"; el.dataset.k = k;
      if (m.who === "you") { const p = document.createElement("div"); p.dir = "auto"; p.textContent = m.text; el.append(p); if (m.text.length > 1400) { el.classList.add("long"); const b = document.createElement("button"); b.type = "button"; b.textContent = "Show all of it"; b.className = "vw-more"; el.append(b); } }
      else { el.innerHTML = htmlOf(parse(m.text)); $$("a", el).forEach((a) => { a.target = "_blank"; a.rel = "noopener noreferrer nofollow"; }); $$("table", el).forEach((t) => { const w = document.createElement("div"); w.className = "vw-wide"; w.tabIndex = 0; t.replaceWith(w); w.append(t); }); }
      frag.append(el); light(el);
    } body.append(frag); body.dataset.to = k;
  }
  body.addEventListener("scroll", () => { const c = all[open]; if (c && +body.dataset.to < c.messages.length && body.scrollTop + body.clientHeight > body.scrollHeight - 900) turns(+body.dataset.to + 16); }, { passive: true });
  body.addEventListener("click", (e) => { const b = e.target.closest(".vw-more"); if (b) { b.parentElement.classList.remove("long"); b.remove(); } });
  /** Puts a mark on the words that were looked for */
  function light(el) {
    if (!ts.length) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest("mark, button")) nodes.push(w.currentNode);
    for (const n of nodes) { const spots = []; for (const re of ts) { re.lastIndex = 0; let m; while ((m = re.exec(n.data)) && m[0]) spots.push([m.index, m.index + m[0].length]); } if (!spots.length) continue;
      spots.sort((a, b) => a[0] - b[0]); const f = document.createDocumentFragment(); let at = 0; for (const [a, b] of spots) { if (a < at) continue; f.append(n.data.slice(at, a)); const k = document.createElement("mark"); k.textContent = n.data.slice(a, b); f.append(k); at = b; } f.append(n.data.slice(at)); n.replaceWith(f); }
  }
  function paint(h) {
    const c = all[open]; if (!c) return; const far = ts.length ? c.messages.reduce((n, m, i) => (ts.some((re) => hit(re, m.text)) ? i : n), -1) : -1;
    const to = Math.min(c.messages.length, Math.max(14, Math.min(400, far + 3))); body.replaceChildren(); body.dataset.to = 0; turns(to); hits = $$("mark", body); hitAt = 0; const nav = $(".vw-hits"); nav.hidden = !hits.length; if (hits.length) go(0, h); else body.scrollTop = 0;
  }
  function go(n) { hits.forEach((m) => m.classList.remove("at")); hitAt = (n + hits.length) % hits.length; const m = hits[hitAt]; if (!m) return; m.classList.add("at"); const l = m.closest(".long"); if (l) { l.classList.remove("long"); const b = $(".vw-more", l); if (b) b.remove(); } $(".vw-hits span").textContent = `${hitAt + 1} of ${num(hits.length)}`; const r = m.getBoundingClientRect(), p = body.getBoundingClientRect(); body.scrollTop += r.top - p.top - body.clientHeight * .3; }
  $(".vw-hits").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) go(hitAt + +b.dataset.go); });
  $(".vw-back").addEventListener("click", () => { root.classList.remove("reading"); const r = $('.vw-row[aria-current="true"]', list); if (r) r.focus({ preventScroll: true }); });

  // ---- saving
  const give = (name, data, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(Array.isArray(data) ? data : [data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  const TYPE = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", md: "text/markdown", zip: "application/zip" }, WHAT = { pdf: "PDF", word: "Word", md: "Markdown" };
  async function saveOne(as) {
    const c = all[open]; if (!c || busy) return; const f = await fileOf(c, as), name = fileName(c.title, f.ext); give(name, f.data, TYPE[f.ext]);
    say(f.other ? `Saved ${esc(name)}. Our PDF letters do not cover this script, so it is a Word file.` : `Saved ${esc(name)}`); return name;
  }
  async function saveMany(as) {
    if (busy || !shown.length) return; if (shown.length === 1) { read(all.indexOf(shown[0].c)); return saveOne(as); }
    busy = true; stop = new AbortController(); const chats = shown.map((s) => s.c), PART = 800, parts = Math.ceil(chats.length / PART), names = []; let word = 0; summary(); root.classList.add("busy");
    try {
      for (let p = 0; p < parts; p++) {
        const used = new Set(), files = {}; for (let i = p * PART; i < Math.min(chats.length, (p + 1) * PART); i++) {
          if (stop.signal.aborted) throw new DOMException("", "AbortError"); const f = await fileOf(chats[i], as); if (f.other) word++; files[nameIn(chats[i], f.ext, used)] = f.data;
          if (i % 4 === 0) { bar.style.setProperty("--p", (i / chats.length).toFixed(3)); say(`Making ${num(i + 1)} of ${num(chats.length)}. <button type="button" class="vw-link" data-stop>Stop</button>`); await rest(); }
        }
        const name = `${mine ? "My chats" : "Example chats"}${month != null ? `, ${monthName(month)}` : ""} (${WHAT[as]})${parts > 1 ? ` ${p + 1} of ${parts}` : ""}.zip`; give(name, zip(files), TYPE.zip); names.push(name); if (p < parts - 1) await new Promise((r) => setTimeout(r, 900));
      } say(`Saved ${many(chats.length, "chat")} in ${names.length === 1 ? esc(names[0]) : `${names.length} ZIP files`}.${word ? ` ${many(word, "chat")} in another script came as Word.` : ""}`);
    } catch (e) { say(e.name === "AbortError" ? "Stopped. Nothing was saved." : "That did not work. Try fewer chats at once, for example one month.", e.name !== "AbortError"); if (e.name !== "AbortError") console.warn(e); }
    busy = false; root.classList.remove("busy"); summary();
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-save], [data-one], [data-stop], [data-copy], [data-app], [data-sample]"); if (!b) return;
    if (b.dataset.save) saveMany(b.dataset.save); else if (b.dataset.one) saveOne(b.dataset.one).catch((x) => { console.warn(x); say("That did not work.", true); }); else if ("stop" in b.dataset) stop && stop.abort();
    else if ("copy" in b.dataset) { const c = all[open]; navigator.clipboard.writeText(mdFile(c)).then(() => say("Copied the whole chat."), () => say("Your browser did not allow it. Save it as Markdown instead.", true)); }
    else if ("app" in b.dataset) { app = b.dataset.app; tabs(); skyline(); if (month != null && !line.some((x) => x.m === month)) month = null; label(); look(); }
    else if ("sample" in b.dataset) fill(sample, false);
  });
  const tabs = () => { const a = apps(), t = $(".vw-apps"); t.hidden = a.length < 2; t.innerHTML = [["", all.length], ...a].map(([n, k]) => `<button type="button" data-app="${esc(n)}" aria-pressed="${n === app}">${n ? esc(n) : "All"} <i>${num(k)}</i></button>`).join(""); };

  // ---- the box to search in
  let wait = 0; box.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(() => { ts = terms(box.value); look(); }, 130); });
  box.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.value) { box.value = ""; ts = []; look(); } else if (e.key === "ArrowDown") { const r = $(".vw-row", list); if (r) { e.preventDefault(); r.focus(); } } });

  // ---- the files
  function fill(chats, own) {
    all = chats.map((c) => ({ ...c, updated: c.updated || c.created, when: monthsIn(c) })).sort((a, b) => b.updated - a.updated); mine = own; app = ""; month = null; box.value = ""; ts = []; root.classList.toggle("mine", own); root.classList.remove("reading"); tabs(); skyline(); open = -1; look(); const want = own ? 0 : all.findIndex((c) => c.title === root.dataset.first); read(Math.max(0, want));
  }
  async function take(files) {
    files = [...files]; if (!files.length || busy) return; busy = true; stop = new AbortController(); root.classList.add("busy"); bar.style.setProperty("--p", 0); say(`Reading ${files.length === 1 ? esc(files[0].name) : many(files.length, "file")}…`); const got = []; let seen = 0;
    try {
      const r = await readExports(files, { whole: true, made: { html: mdOf }, signal: stop.signal, onChat: (c) => { got.push(c); }, onProgress: ({ done, total }) => { bar.style.setProperty("--p", total ? (done / total).toFixed(3) : 0); if (got.length !== seen) { seen = got.length; say(`Reading, ${many(seen, "chat")} so far. <button type="button" class="vw-link" data-stop>Stop</button>`); } } });
      busy = false; if (got.length) { fill(got, true); say(`${many(got.length, "chat")}, ${spanOf() || dayOf(got[0].updated)}. They are only on this page, and gone when you close it.${r.problems.length ? ` <span>${esc(r.problems.slice(0, 2).join(" "))}</span>` : ""}`); root.dispatchEvent(new CustomEvent("filled")); }
      else say(`${esc(r.problems[0] || "There are no chats in this file.")} <a href="#get">Which file is the right one?</a>`, true);
    } catch (e) { busy = false; say(e.name === "AbortError" ? "Stopped." : "This file could not be read. Is it the whole ZIP from the email?", e.name !== "AbortError"); if (e.name !== "AbortError") console.warn(e); }
    root.classList.remove("busy"); summary();
  }
  $$('input[type="file"]').forEach((f) => f.addEventListener("change", () => { take(f.files); f.value = ""; }));
  let deep = 0; const isFile = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  document.addEventListener("dragenter", (e) => { if (isFile(e)) { deep++; root.classList.add("over"); } }); document.addEventListener("dragleave", (e) => { if (isFile(e) && --deep <= 0) { deep = 0; root.classList.remove("over"); } });
  document.addEventListener("dragover", (e) => { if (isFile(e)) e.preventDefault(); }); document.addEventListener("drop", async (e) => { if (!isFile(e)) return; e.preventDefault(); deep = 0; root.classList.remove("over"); take(await filesOf(e.dataTransfer)); });

  fill(sample, false); return { take, look, get all() { return all; }, get shown() { return shown; }, get busy() { return busy; }, saveOne, saveMany };
}

if (globalThis.document) { const root = document.querySelector("[data-viewer]"); if (root) import("../shelf/sample.js").then(({ CHATS }) => { window.ramenViewer = start(root, CHATS); root.classList.add("ready"); }); }
