// RAMen Shelf: how each thing looks standing on its shelf. A recipe looks like a recipe card, a trip like its days, a
// table like a table, a story like a book, a web page like the page itself. Every word from a chat goes through esc().

import { esc, columnsOf, valueOf, isTotal, pageOf, htmlOf } from "./tools.js";
import { flat } from "./things.js";
import { svg, logo, day } from "./ui.js";
import { kindOf, faceOf, NAMES } from "./kinds.js";

export { kindOf, faceOf, NAMES };

/** The shelves, in their order, and the kinds that stand on each */
export const SHELVES = [
  { id: "tables", name: "Tables", icon: "table", kinds: ["table"] },
  { id: "trips", name: "Trips and plans", icon: "pin", kinds: ["trip", "plan", "study plan", "meal plan"] },
  { id: "emails", name: "Emails and messages", icon: "mail", kinds: ["email", "cover letter", "letter", "message"] },
  { id: "pages", name: "Games and pages", icon: "page", kinds: ["page"] },
  { id: "lists", name: "Lists and how-to", icon: "list", kinds: ["checklist", "how-to"] },
  { id: "quizzes", name: "Quizzes", icon: "quiz", kinds: ["quiz"] },
  { id: "workouts", name: "Workouts", icon: "gym", kinds: ["workout"] },
  { id: "recipes", name: "Recipes", icon: "pot", kinds: ["recipe"] },
  { id: "writing", name: "Writing", icon: "book", kinds: ["story", "poem", "song", "script", "essay", "resume", "rewrite", "summary", "translation"] },
  { id: "ideas", name: "Ideas and posts", icon: "bulb", kinds: ["names and ideas", "social post", "image prompt"] },
  { id: "pictures", name: "Pictures", icon: "photo", kinds: ["picture"] },
  { id: "code", name: "Code", icon: "code", kinds: ["code", "command"] },
];
const ON = Object.fromEntries(SHELVES.flatMap((s) => s.kinds.map((k) => [k, s.id])));
export const shelfOfKind = (x) => ON[kindOf(x)] || "writing";

const short = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };
const plain = (md) => flat(String(md || "").replace(/^#{1,6}\s+/gm, "").replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "").replace(/\n+/g, " "));
export const dayName = (n) => String(n || "").replace(/^((?:days?|week-?ends?|weeks?|phase|month|stage)\s*\d+(?:\s*(?:-|–|to|&|and)\s*\d+)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\s*[:–—-]\s*/i, "$1\u0001").split("\u0001");
const hue = (s, n) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % n;
/** Code with a little color: words, text, numbers and remarks */
export function paint(code, max = 1e5) {
  const re = /(\/\/[^\n]*|#(?!\w{3,8}\b)[^\n]*|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(function|const|let|var|return|if|else|for|while|import|from|export|class|def|try|except|finally|async|await|new|in|not|and|or|with|as|lambda|public|private|static|void|int|string|select|where|insert|into|update|delete|create|table|join|on|group|order|by|SELECT|FROM|WHERE|INSERT|INTO|UPDATE|JOIN|GROUP|ORDER|BY|None|True|False|null|true|false)\b|\b(\d+(?:\.\d+)?)\b|(<\/?[a-zA-Z][\w-]*)/g;
  let out = "", at = 0; code = code.slice(0, max);
  for (const m of code.matchAll(re)) { out += esc(code.slice(at, m.index)) + `<i class="${m[1] ? "r" : m[2] ? "s" : m[3] ? "k" : m[4] ? "n" : "t"}">${esc(m[0])}</i>`; at = m.index + m[0].length; }
  return out + esc(code.slice(at));
}
/** What a page loads from the internet: code (scripts, frames; without them it does not work) and looks. Letters from
 * Google's fonts do not count: without them the page only looks a little plainer. */
const OUT = String.raw`\s*["']?\s*(?:https?:)?\/\/`;
const CODE_OUT = new RegExp(`<(?:script|iframe|embed)\\b[^>]*\\bsrc\\s*=${OUT}|\\b(?:from|import)\\s*\\(?\\s*["']https?:`, "i"), LOOK_OUT = new RegExp(`<link\\b[^>]*\\bhref\\s*=${OUT}(?!fonts\\.)|@import\\s+(?:url\\()?${OUT}(?!fonts\\.)`, "i");
export const needsCode = (x) => { if (x.codeOut === undefined) x.codeOut = CODE_OUT.test(pageOf(x.files) || ""); return x.codeOut; };
/** A page shown small on its shelf runs with no way out to the internet; one that loads parts from elsewhere is drawn
 * as a window with its name instead, and runs once it is opened */
export const alone = (x) => { if (x.alone === undefined) x.alone = !needsCode(x) && !LOOK_OUT.test(pageOf(x.files) || ""); return x.alone; };
const GUARD = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:">`;
const atTop = (html, t) => (/<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + t) : /<html[^>]*>/i.test(html) ? html.replace(/<html[^>]*>/i, (m) => m + t) : t + html);
export const guarded = (html) => atTop(html, GUARD);
/** A to-do list or a game an AI made keeps its things in the browser's storage. In its box it has none, so it gets one of
 * its own here: what it saves is handed to the shelf (the message below) and is there again the next time it runs. */
const STORE = (kept) => `<script>(()=>{const make=(d,t)=>{let w=0;const has=(k)=>Object.prototype.hasOwnProperty.call(d,k),tell=()=>{if(!t)return;clearTimeout(w);w=setTimeout(()=>parent.postMessage({ramenKeeps:d},"*"),250)},api={getItem:(k)=>has(k=String(k))?d[k]:null,setItem:(k,v)=>{d[String(k)]=String(v);tell()},removeItem:(k)=>{delete d[String(k)];tell()},clear:()=>{for(const k of Object.keys(d))delete d[k];tell()},key:(i)=>Object.keys(d)[i]??null};return new Proxy({},{get:(_,k)=>k==="length"?Object.keys(d).length:k in api?api[k]:has(k)?d[k]:undefined,set:(_,k,v)=>(api.setItem(k,v),true),has:(_,k)=>k in api||has(k),deleteProperty:(_,k)=>(api.removeItem(k),true),ownKeys:()=>Object.keys(d),getOwnPropertyDescriptor:(_,k)=>has(k)?{value:d[k],enumerable:true,configurable:true,writable:true}:undefined})};for(const[n,d,t]of[["localStorage",${JSON.stringify(kept || {}).replace(/</g, "\\u003c")},1],["sessionStorage",{},0]])try{Object.defineProperty(window,n,{value:make(d,t),configurable:true})}catch{}})()</script>`;
const keepers = new Map();
if (globalThis.addEventListener && globalThis.document) addEventListener("message", (e) => {
  const keep = keepers.get(e.source), d = e.data && e.data.ramenKeeps;
  if (!keep || !d || typeof d !== "object") return;
  const own = Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v === "string"));
  if (JSON.stringify(own).length < 300000) keep(own);
});
/** Runs a page an AI made, in a box of its own that can reach nothing of the person's. The website puts the page straight
 * in the frame; RAMen for Chrome and the RAMen app may not run such code in their own pages, so there a page made for it
 * (run.html, globalThis.RAMEN_RUN) gets the words handed over.
 *   small: as it stands on the shelf, without the internet · kept: what it saved before · keep(d): it saved something */
let runs = 0;
export const RUN = globalThis.RAMEN_RUN || "";
export function runPage(frame, html, { small, kept, keep } = {}) {
  let page = /\b(?:local|session)Storage\b/.test(html) ? atTop(html, STORE(kept)) : html;
  if (small) page = guarded(page);
  const mine = () => { if (keep && frame.contentWindow) keepers.set(frame.contentWindow, keep); };
  if (!RUN) { frame.srcdoc = page; mine(); return; }
  frame.onload = () => { frame.onload = null; mine(); frame.contentWindow.postMessage({ run: page }, "*"); };
  frame.src = `${RUN}?${++runs}`;
}

const FACE = {
  recipe: (x) => `<b class="t">${esc(short(x.title, 54))}</b><small>${[x.serves && (x.unit ? `Makes ${esc(short(`${x.serves} ${x.unit}`, 16))}` : `Serves ${esc(short(x.serves, 6))}`), x.time && esc(short(x.time, 18))].filter(Boolean).join(" · ") || `${x.ingredients.length} ingredients`}</small><ul>${x.ingredients.slice(0, 6).map((i) => `<li>${esc(short(i, 40))}</li>`).join("")}</ul>`,
  days: (x) => {
    const named = x.days.filter((d) => d.name), first = (d) => (d.lines.find((l) => !l.head) || {}).text || "", few = named.length <= 4;
    // one day without a name shows its hours; a few days show what each begins with
    const li = named.length ? named.slice(0, 5).map((d) => { const [a, b] = dayName(d.name); return `<li><b>${esc(short(a, b ? 12 : 26))}</b> ${esc(short(b || first(d), 30))}${few && b && first(d) ? `<small>${esc(short(first(d), 34))}</small>` : ""}</li>`; })
      : (x.days[0] || { lines: [] }).lines.filter((l) => !l.head).slice(0, 6).map((l) => `<li><b>${esc(short(l.time || "", 8))}</b> ${esc(short(l.text, 30))}</li>`);
    return `<b class="t">${esc(short(x.title, 54))}</b><ol class="way">${li.join("")}</ol>`;
  },
  workout: (x) => { const l = x.days.flatMap((d) => d.lines).filter((l) => l.sets); return l.length < 3 ? FACE.days(x) : `<b class="t">${esc(short(x.title, 46))}</b><table>${l.slice(0, 6).map((r) => `<tr><td>${esc(short(r.text, 22))}</td><td>${r.sets}${r.reps ? ` × ${esc(short(r.reps, 6))}` : ""}</td></tr>`).join("")}</table>`; },
  table: (x) => { const c = columnsOf(x.head, x.rows.filter((r) => !isTotal(r))), k = x.head.map((_, i) => i).slice(0, 3); return `<b class="t">${esc(short(x.title, 46))}</b><table><tr>${k.map((i) => `<th${c[i].num ? ' class="n"' : ""}>${esc(short(x.head[i], 11))}</th>`).join("")}</tr>${x.rows.slice(0, 5).map((r) => `<tr>${k.map((i) => `<td${c[i].num ? ' class="n"' : ""}>${esc(short(r[i], i ? 11 : 15))}</td>`).join("")}</tr>`).join("")}</table>`; },
  checklist: (x) => `<b class="t">${esc(short(x.title, 46))}</b><ul class="ticks">${x.items.slice(0, 6).map((i) => `<li${i.done ? ' class="on"' : ""}>${esc(short(i.text, 38))}</li>`).join("")}</ul>`,
  "how-to": (x) => `<b class="t">${esc(short(x.title, 46))}</b><ol class="nums">${x.steps.slice(0, 5).map((s) => `<li>${esc(short(s.text, 44))}</li>`).join("")}</ol>`,
  mail: (x) => `<span class="flap" aria-hidden="true"></span><b class="t">${esc(short(x.subject || x.title, 50))}</b><p>${esc(short(plain(x.body), 190))}</p>`,
  message: (x) => `<b class="t">${esc(short(x.title, 46))}</b><p class="say"><span>${esc(short(plain(x.variants ? x.variants[0].text : x.text), 190))}</span></p>`,
  quiz: (x) => { const q = x.questions[0] || { q: "", options: [] }; return `<b class="t">${esc(short(x.title, 40))}</b><small>${x.questions.length} questions</small><p class="q">${esc(short(q.q, 62))}</p>${q.options.length ? `<ul class="abc">${q.options.slice(0, 4).map((o) => `<li>${esc(short(o, 24))}</li>`).join("")}</ul>` : `<p class="back">${esc(short(q.a, 110))}</p>`}`; },
  book: (x) => `<span class="cover c${hue(x.title, 5)}"><b>${esc(short(x.title, 60))}</b><i aria-hidden="true">${svg("spark")}</i><small>${esc(NAMES[x.kind])}</small></span>`,
  text: (x) => `<b class="t">${esc(short(x.title, 50))}</b><p>${esc(short(plain(x.text), 230))}</p>`,
  ideas: (x) => `<b class="t">${esc(short(x.title, 40))}</b><ul class="big">${x.items.slice(0, 6).map((i) => `<li>${esc(short(i.text, 24))}</li>`).join("")}</ul>`,
  art: (x) => `<b class="t">${esc(short(x.title, 40))}</b><p class="frame">${esc(short(plain(x.text), 150))}</p>`,
  code: (x) => { const f = [...x.files].sort((a, b) => b.text.length - a.text.length)[0]; return `<b class="t">${esc(short(x.title, 40))}</b><small>${esc(f.name || x.lang)}</small><pre${f.text.includes("\n") ? "" : ' class="one"'}>${paint(f.text.split("\n").slice(0, 13).map((l, _, all) => l.slice(0, all.length > 1 ? 60 : 240)).join("\n"))}</pre>`; },
  page: (x) => `<span class="screen">${alone(x) ? `<iframe sandbox="allow-scripts" tabindex="-1" aria-hidden="true" title="" data-page="${esc(x.id)}"></iframe>` : `<i>${svg("page")}</i>`}</span><b class="t">${esc(short(x.title, 40))}</b>`,
  picture: (x) => `<img src="${esc(x.thumb)}" alt="${esc(short(x.title, 80))}" loading="lazy">`,
};
/** The thing as it stands on the shelf (HTML, everything from the chat escaped) */
export function card(x) {
  const f = faceOf(x), n = x.older ? x.older.length + 1 : 0;
  return `<button type="button" class="thing f-${f} k-${kindOf(x).replace(/\s+/g, "-")}" data-id="${esc(x.id)}" aria-label="${esc(`${NAMES[kindOf(x)]}: ${x.title}`)}"><span class="face" dir="auto">${FACE[f](x)}</span><span class="by">${logo(x.app)}<span>${esc(day(x.t))}</span>${n > 1 ? `<em>${n} versions</em>` : ""}</span></button>`;
}
export { valueOf, htmlOf };
