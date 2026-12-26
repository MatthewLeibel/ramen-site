// The free tools on RAMen's site: a box to paste an answer in, beside it what becomes of it, and the file. This is the part all of
// them share. What a tool reads, shows and saves stands in its own file beside this one: paper.js (Word, PDF, Google Docs), grid.js
// (Excel), slides.js (PowerPoint), plan.js (calendar), cards.js (Anki), run.js (pages and games), carry.js (a chat that got too long),
// move.js (what an AI remembers about you), clean.js (the words without the marks). Everything happens in this browser; nothing that is pasted
// is sent anywhere.

import { T } from "../assets/words.js";
const root = document.querySelector("[data-make]"), $ = (s, el = root) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), touch = matchMedia("(hover: none)").matches;
const box = $("textarea"), label = $(".mk-top label"), sheet = $(".sheet"), inside = $(".mk-in"), raw = $(".mk-raw"), beam = $(".beam"), still = $(".mk-still"), note = $(".mk-note"), pager = $(".mk-pager");
const example = box.value, code = root.dataset.make === "run", once = (f) => { let p; return () => (p ||= f()); };
let mine = false, held = null, next = null, at = 0, run = 0, part = null, done = false;                  // held: what was read from the box; next: what was pasted, already read; at: the page, card or month in view
/** The tool's own part: read(text, next, held) -> { title, pages, none }, draw(held, at), DO: what its buttons do, piece(el, text), press(button) */
const tool = once(async () => (part = (await import(`./${root.dataset.make}.js`)).default({ root, $, $$, inside, calm, touch, say, save, copy, nameOf, again: () => make(false), turn, keep, take, put, add: () => fromClipboard(box.value), paste: mac ? "⌘V" : T("Ctrl+V"), mine: () => mine, text: () => box.value })));

// ------------------------------------------------------------ the page
/** Reads the box and shows it anew. sweep: the light passes over it */
async function make(sweep) {
  const me = ++run, text = box.value; if (sweep) show(text);
  const t = await tool(), h = await t.read(text, next && next.text === text ? next : null, held); if (me !== run) return held;
  held = h; h.text = text; at = sweep ? 0 : Math.max(0, Math.min(at, (h.pages || 1) - 1)); await t.draw(h, at); if (me !== run) return held;
  still.hidden = true; root.classList.toggle("none", !!h.none); pages(); tell(mine && !h.none ? h.tells : null); if (mine) say(text.trim() && h.none ? h.none : h.note || ""); if (sweep) light(); return held;
}
function pages() {
  const n = (held && held.pages) || 1; sheet.dataset.pages = Math.min(3, n); pager.hidden = n < 2 || root.dataset.pager === "off"; $("[data-at]").textContent = T("{0} of {1}", at + 1, n); $("[data-turn='-1']").disabled = !at; $("[data-turn='1']").disabled = at === n - 1;
}
/** The same thing once more, with what is painted on it: for turning a page and for the file on its way */
function twin(el) { const c = el.cloneNode(true), b = $$("canvas", c); $$("canvas", el).forEach((x, i) => { b[i].width = x.width; b[i].height = x.height; if (x.width && x.height) b[i].getContext("2d").drawImage(x, 0, 0); }); $$("iframe, .mk-raw", c).forEach((x) => x.remove()); c.setAttribute("aria-hidden", "true"); c.inert = true; return c; }
function turn(by) {
  const n = (held && held.pages) || 1, to = Math.max(0, Math.min(n - 1, at + by)); if (to === at) return;
  const ghost = calm ? null : twin(inside); at = to; tool().then((t) => { t.draw(held, at); pages(); }); if (!ghost) return;
  ghost.classList.add("ghost"); inside.after(ghost); ghost.animate(root.dataset.make === "slides" ? [{ opacity: 1 }, { opacity: 0 }] : by > 0 ? [{ transform: "none" }, { transform: "translate(-34%, 3%) rotate(-9deg)", opacity: 0 }] : [{ transform: "none" }, { transform: "scale(.95)", opacity: 0 }], { duration: 420, easing: "cubic-bezier(.4, 0, .6, 1)" }).finished.finally(() => ghost.remove());
}

// ------------------------------------------------------------ the light that turns marks into the thing itself
const MARK = code ? /<\/?[a-z!][\w-]*|\/?>|[{};]/gi : /(^#{1,6} |\*\*|^\s*\|?[\s|:-]*-{3,}[\s|:-]*\|?$|\||^\s*[-*] \[[ x]\] |^\s*[-*] |^\s*\d+\. |`+|\\[[\]()]|\$\$|\\(?:frac|sqrt|left|right|cdot|times|sum|int|text)\b|[{}^_]|^(?:Q|A): )/gm;
function show(text) {
  raw.replaceChildren(); let last = 0; const part = text.split("\n").slice(0, 70).join("\n").slice(0, 4200);
  for (const m of part.matchAll(MARK)) { if (m.index > last) raw.append(part.slice(last, m.index)); const b = document.createElement("b"); b.textContent = m[0]; raw.append(b); last = m.index + m[0].length; }
  raw.append(part.slice(last)); raw.hidden = false; raw.getAnimations().forEach((a) => a.cancel());
}
function light() {
  if (calm) { raw.hidden = true; return; }
  const high = inside.clientHeight, long = 1150, ease = "cubic-bezier(.45, .05, .5, .95)", r0 = inside.getBoundingClientRect(), loose = document.createElement("div"); loose.className = "loose"; loose.setAttribute("aria-hidden", "true");
  // the marks the light knocks out of the words: they fly off, in the order it reaches them
  const marks = $$("b", raw).filter((b) => b.textContent.trim()), some = marks.length > 64 ? marks.filter((_, i) => i % Math.ceil(marks.length / 64) === 0) : marks;
  for (const b of some) {
    const r = b.getBoundingClientRect(), y = r.top - r0.top; if (y > high || !r.width) continue; const i = document.createElement("i"); i.textContent = b.textContent.trim().slice(0, 7); i.style.cssText = `left:${r.left - r0.left}px;top:${y}px`; loose.append(i);
    const side = Math.random() < .5 ? -1 : 1, away = 40 + Math.random() * 120; i.animate([{ transform: "none", opacity: 0 }, { transform: "scale(1.35)", opacity: 1, offset: .08 }, { transform: `translate(${side * away}px, ${-60 - Math.random() * 90}px) rotate(${side * (90 + Math.random() * 220)}deg) scale(.7)`, opacity: 0 }], { delay: (y / high) * long * .92, duration: 760, easing: "cubic-bezier(.2, .7, .4, 1)", fill: "both" });
  }
  sheet.append(loose); beam.hidden = false;
  raw.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }], { duration: long, easing: ease, fill: "forwards" });
  beam.animate([{ transform: "translateY(0)", opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: 1, offset: .92 }, { transform: `translateY(${high}px)`, opacity: 0 }], { duration: long, easing: ease }).finished.catch(() => {}).finally(() => { beam.hidden = true; raw.hidden = true; });
  setTimeout(() => loose.remove(), long + 900);
}

// ------------------------------------------------------------ what comes in
/** Marked text wins over the clipboard's HTML; without marks the HTML is read and becomes marked text */
async function clip(text, html) { const e = await import("../shelf/doc.js"), plain = e.better(text, html) === "text", doc = plain ? e.parse(text) : e.fromHtml(html); return doc.blocks.length ? { text: plain ? text.trim() : e.toMd(doc).trim(), doc } : null; }
function own(on) { if (root.classList.contains("came")) guest(""); mine = on; root.classList.toggle("mine", on); label.textContent = label.dataset[on ? "mine" : "sample"]; const b = $("[data-do=paste]"); b.textContent = on ? T("Clear") : T("Paste"); b.dataset.now = on ? "clear" : "paste"; }
/** Something that came in a link (plan.js): its words stay folded away, under their name, until somebody wants to change them */
function guest(name) {
  root.classList.toggle("came", !!name); if (part && part.came) part.came(!!name); if (!name) { if (location.hash.startsWith("#p=")) history.replaceState(null, "", location.pathname + location.search); return; }
  label.textContent = name; const b = $("[data-do=paste]"); b.textContent = "Change it"; b.dataset.now = "open";
}
/** true: the link held something, and it stands in the box now */
async function arrive() {
  const t = await tool(), text = t.open ? await t.open(location.hash) : ""; if (!text) { own(false); say("This link is not complete. Open the whole of it, or ask for it once more."); return false; }
  box.value = text; next = null; own(true); await make(false); if (held.none) return true; guest(held.title === "My plan" ? "Your plan" : held.title); return true;
}
/** was: the chat that is in the box; one more piece of it finds its place there (pieces.js) */
async function take(text, html, was) {
  const t = await tool(), got = (t.chat && (await t.chat(text, html, was))) || (await (t.clip || clip)(text, html)); if (!got) return say(T("There were no words in it. Copy the answer again, then paste it here."));
  box.value = got.text; next = got; own(true); box.scrollTop = 0; say(""); await make(true); next = null;
}
/** Other words for the box, and what becomes of them */
function put(text) { box.value = text; next = null; own(true); box.scrollTop = 0; return make(true); }
async function fromClipboard(was) {
  try {
    let text = "", html = "";
    if (navigator.clipboard.read) for (const it of await navigator.clipboard.read()) { if (it.types.includes("text/plain")) text = await (await it.getType("text/plain")).text(); if (it.types.includes("text/html")) html = await (await it.getType("text/html")).text(); }
    else text = await navigator.clipboard.readText();
    if (!text.trim() && !html.trim()) return say(T("Your clipboard is empty. Copy an answer first."));
    await take(text, html, was);
  } catch { box.focus(); if (was) box.setSelectionRange(box.value.length, box.value.length); else box.select(); say(touch ? T("Hold your finger on the box, then tap Paste.") : T("Press {0} to paste.", mac ? "⌘V" : T("Ctrl+V"))); }
}
document.addEventListener("paste", (e) => {
  const t = e.target; if (t !== box && t.closest && t.closest("input, textarea, [contenteditable]")) return;
  const text = e.clipboardData.getData("text/plain"), html = e.clipboardData.getData("text/html"), full = mine && box.value.trim() ? box.value : "", over = t === box && box.selectionStart === 0 && box.selectionEnd === box.value.length, all = t !== box || !full || over;
  // a chat on a chat: one more piece of it, wherever the cursor stands. Any other words go where the cursor is
  if ((!text.trim() && !html.trim()) || (!all && !(part && part.talks && part.talks(text, html) && part.talks(full)))) return; e.preventDefault(); take(text, html, over ? "" : full); if (t !== box) root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
});
let wait = 0;
box.addEventListener("input", () => { if (!mine && box.value !== example) own(true); say(""); clearTimeout(wait); wait = setTimeout(() => make(false), 260); });
box.addEventListener("focus", () => { tool(); if (!mine) requestAnimationFrame(() => box.select()); });
for (const n of ["dragover", "dragleave", "drop"]) root.addEventListener(n, async (e) => {
  if (n === "dragover" && ![...e.dataTransfer.types].some((t) => /Files|text/.test(t))) return; e.preventDefault(); root.classList.toggle("over", n === "dragover"); if (n !== "drop") return;
  const all = [...e.dataTransfer.files], f = all[0]; if (!f) return take(e.dataTransfer.getData("text/plain"), e.dataTransfer.getData("text/html"));
  if (code || /\.(?:zip|json|html?)$/i.test(f.name)) { const t = await tool(); if (t.files) return t.files(all); }
  if ((!/\.(?:md|markdown|txt|html?|text|csv|tsv|svg)$/i.test(f.name) && !/^text\//.test(f.type)) || f.size > 4e6) return say(T("That is not a text file. Paste the answer, or drop a .txt or .md file.")); const t = await f.text(), web = !code && /\.html?$/i.test(f.name); take(web ? "" : t, web ? t : "");
});

// ------------------------------------------------------------ what goes out
function nameOf(title, ext) { return `${[...(title || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim()].slice(0, 70).join("").replace(/^[.\s]+|[.\s]+$/g, "") || T("Answer")}.${ext}`; }
function say(text, more) { note.replaceChildren(text); if (more) note.append(" ", more); note.classList.toggle("on", !!text); note.classList.toggle("long", note.textContent.length > 90); }
/** What the page knows about a chat somebody pasted, [text, what follows it], stands where the line under the headline was: there everybody sees it */
const intro = $(".mk-say > p:not(.mk-note)"); let told = null;
function tell(what) {
  if (!intro) return; if (!told) { if (!what) return; told = document.createElement("p"); told.className = "mk-told"; told.setAttribute("role", "status"); intro.after(told); }
  told.replaceChildren(...(what ? [what[0], " ", what[1]] : [])); told.hidden = !what; intro.hidden = !!what;
}
function save(name, data, type) { done = true; const a = document.createElement("a"), cal = type === "text/calendar" && /iP(hone|ad|od)/.test(navigator.userAgent); a.href = cal ? `data:text/calendar;charset=utf-8,${encodeURIComponent(data)}` : URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); if (!cal) setTimeout(() => URL.revokeObjectURL(a.href), 30000); return name; }          // an iPhone opens its calendar for such an address
/** Safari lets a page fill the clipboard only in the very moment of the click. So the place is taken then, and the words may follow. */
const COPIES = { copy: /^(?:run|carry)$/.test(root.dataset.make) ? "text" : "html", sheets: "html", quizlet: "text", list: "text", ask: "text", claude: "text", gemini: "text", chatgpt: "text", send: "text" }; let place = null;
function reserve(kind) {
  leave(); if (!kind || typeof ClipboardItem === "undefined" || !navigator.clipboard || !navigator.clipboard.write) return;
  let give, drop; const words = new Promise((yes, no) => { give = yes; drop = no; }), as = (type, i) => { const p = words.then((w) => new Blob([w[i]], { type })); p.catch(() => {}); return p; };
  try { place = { give, drop, done: navigator.clipboard.write([new ClipboardItem({ "text/plain": as("text/plain", 0), ...(kind === "html" ? { "text/html": as("text/html", 1) } : {}) })]).then(() => true, () => false) }; } catch { drop(); }
}
function leave() { if (place) { place.drop(new Error("nothing to copy")); place = null; } }
/** Text, and the same with its looks, to the clipboard. false: the browser did not allow it */
async function copy(text, html) { const ok = await toClip(text, html); if (ok) done = true; return ok; }
async function toClip(text, html) {
  if (place) { const p = place; place = null; p.give([text, html]); if (await p.done) return true; }
  try { if (html) await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]); else await navigator.clipboard.writeText(text); return true; }
  catch {
    const d = document.createElement(html ? "div" : "pre"); if (html) d.innerHTML = html; else d.textContent = text; d.style.cssText = "position:fixed;left:-9999px;top:0;background:#fff;color:#000"; document.body.append(d);
    const s = getSelection(), g = document.createRange(); g.selectNodeContents(d); s.removeAllRanges(); s.addRange(g); const ok = document.execCommand("copy"); s.removeAllRanges(); d.remove(); return ok;
  }
}
/** The page flies to where the browser puts its downloads */
function off() {
  if (calm) return; const r = inside.getBoundingClientRect(), c = twin(inside); c.classList.add("flown"); c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.append(c);
  const to = touch ? [innerWidth / 2 - r.left - r.width / 2, innerHeight - r.top - r.height / 2] : [innerWidth - 90 - r.left - r.width / 2, 10 - r.top - r.height / 2];
  c.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${to[0] * .45}px, ${to[1] * .45 - 40}px) rotate(5deg) scale(.42)`, opacity: 1, offset: .55 }, { transform: `translate(${to[0]}px, ${to[1]}px) rotate(12deg) scale(.05)`, opacity: .2 }], { duration: 760, easing: "cubic-bezier(.5, 0, .5, 1)" }).finished.finally(() => c.remove());
}
const shelf = () => { const b = document.createElement("button"); b.type = "button"; b.className = "mk-link"; b.textContent = T("Keep it on your shelf, too"); b.addEventListener("click", () => { b.disabled = true; keep(); }); return b; };
/** On the person's shelf, in this browser */
async function keep() {
    try {
      const [{ fromPaste }, store, t] = await Promise.all([import("../shelf/paste.js"), import("../shelf/store.js"), tool()]), now = Math.floor(Date.now() / 1000), found = fromPaste(box.value, "");
      // too little for the shelf to know what it is: then it is what this page made of it
      const things = found.length ? found : [{ app: "Pasted", chat: "", t: now, ask: "", id: `Pasted|${now}-${Math.random().toString(36).slice(2, 7)}|0`, title: (held && held.title) || "Pasted", ...((t.thing && t.thing(held)) || { kind: "essay", text: box.value.trim() }) }]; await store.put(things); const a = document.createElement("a"); a.href = root.dataset.shelf; a.textContent = T("Open your shelf"); say(T("It is on your shelf, in this browser."), a); }
    catch (x) { console.warn(x); say(T("This browser did not let us keep it. A private window often does not.")); }
}
/** The first time a button did its work on somebody's own words: what RAMen does about it next time (next.js) */
function offer() { if (offered || root.dataset.quiet) return; offered = true; setTimeout(() => import("./next.js").then((n) => n.default(root.dataset.make, calm)).catch(() => {}), 1300); }
let offered = false;
const FREE = ["ask"];                                                 // these buttons need nothing in the box
async function go(b, kind) {
  const free = FREE.includes(kind); if (b.classList.contains("busy")) return; if (!free && !box.value.trim()) { box.focus(); return say(T("Paste an answer first.")); }
  b.classList.add("busy"); done = false;
  try { clearTimeout(wait); const t = await tool(), h = free || (held && held.text === box.value) ? held : await make(false); if (!free && h.none) return say(h.none); const name = await t.DO[kind](h, at); if (name) { off(); say(T("Saved {0}.", name), mine ? shelf() : null); } if (done && mine && !free) offer(); }
  catch (x) { console.error(x); say(T("That did not work. Please try once more, or write to support@getramenai.com.")); } finally { b.classList.remove("busy"); leave(); }
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-do], [data-turn], [data-set]"); if (!b) return;
  if (b.dataset.turn) return turn(+b.dataset.turn);
  if (b.dataset.do === "paste") { if (b.dataset.now === "open") { own(true); return box.focus(); } if (b.dataset.now !== "clear") return fromClipboard(); box.value = ""; own(true); box.focus(); say(""); b.textContent = T("Paste"); b.dataset.now = "paste"; return make(false); }
  if ((box.value.trim() || FREE.includes(b.dataset.do)) && !(b.dataset.do === "send" && touch && navigator.share)) reserve((b.dataset.do === "copy" && root.dataset.copy) || COPIES[b.dataset.do]);
  const t = await tool(); if ("set" in b.dataset) return t.press(b); if (t.DO[b.dataset.do]) go(b, b.dataset.do);
});

// ------------------------------------------------------------ the small pieces further down: what an AI writes above, what the same machine makes of it below
const bits = $$("[data-bit]"), piece = async (el) => { const t = await tool(); await t.piece($(".got", el), $("pre", el).textContent.trim()); el.classList.add("set"); };
if (bits.length) { const io = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting) { io.unobserve(x.target); piece(x.target).catch(console.warn); } }, { rootMargin: "500px 0px" }); bits.forEach((b) => io.observe(b)); let w = innerWidth, t = 0; addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(() => bits.filter((b) => b.classList.contains("set")).forEach(piece), 200); }); }

// ------------------------------------------------------------ the start: the example turns into what it is
// or what was pasted on the page with all the tools (all.js), handed over inside this browser
{ let brought = ""; try { brought = sessionStorage.getItem("ramen-answer") || ""; sessionStorage.removeItem("ramen-answer"); } catch { /* no storage, no answer */ } if (brought && root.dataset.make !== "all") { box.value = brought; own(true); } else own(false); }
{
  let t = 0; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(async () => { if (held) (await tool()).draw(held, at); }, 180); });
  const linked = () => root.dataset.make === "plan" && "came" in root.dataset && /^#p=/.test(location.hash), first = linked();
  const begin = async () => { try { if (first && (await arrive())) return; await make(!calm && !mine && scrollY < innerHeight); } catch (e) { console.warn(e); } };
  if (calm || first) raw.hidden = true; else show(box.value);
  addEventListener("hashchange", () => { if (linked()) arrive().catch(console.warn); });
  if (document.readyState === "complete") begin(); else addEventListener("load", () => setTimeout(begin, 250));
}
window.ramenMake = { make, take, get held() { return held; }, get at() { return at; } };                                                                   // for the tests
