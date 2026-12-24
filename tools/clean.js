// An answer without the marks an AI writes with: plain words for anywhere, the few marks WhatsApp knows, or real bold and headings for
// an email or a document. What was taken out is counted and named. The words themselves stay as they are.

import { parse } from "../shelf/doc.js";

// ------------------------------------------------------------ what nobody sees: hidden characters, source marks, link endings
const LATIN = "\\u0000-\\u024f", ODD = [
  ["zero-width space", /\u200b/g, ""], ["narrow no-break space", /\u202f/g, " "], ["no-break space", /\u00a0/g, " "], ["thin space", /[\u2000-\u200a\u205f]/g, " "], ["word joiner", /\u2060/g, ""],
  ["byte order mark", /\ufeff/g, ""], ["soft hyphen", /\u00ad/g, ""], ["invisible math sign", /[\u2061-\u2064]/g, ""], ["line separator", /[\u2028\u2029]/g, "\n"], ["private sign", /[\ue000-\uf8ff]/g, ""],
];
/** Two signs hold emoji, Persian and Hindi words together. Between Latin letters they do nothing */
const JOIN = new RegExp(`([${LATIN}])[\\u200c\\u200d]+(?=[${LATIN}]|$)`, "g"), WAYS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, RIGHT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
export function hidden(text) {
  const found = []; let t = text; const add = (name, n) => { if (n) found.push([name, n]); };
  for (const [name, r, to] of ODD) { const n = (t.match(r) || []).length; if (n) { t = t.replace(r, to); add(name, n); } }
  let n = 0; t = t.replace(/(\u{1f3f4}[\u{e0020}-\u{e007f}]+)|[\u{e0000}-\u{e007f}]/gu, (m, flag) => flag || (n++, "")); add("hidden tag letter", n);
  n = 0; t = t.replace(JOIN, (m, a) => (n++, a)); add("zero-width joiner", n);
  if (!RIGHT.test(t)) { n = (t.match(WAYS) || []).length; t = t.replace(WAYS, ""); add("direction mark", n); }
  return { text: t, found };
}
const SOURCES = [/\ue200[\s\S]{0,400}?\ue201/g, /[ \t]?【\d+[^】]{0,60}】/g, /[ \t]?:contentReference\[oaicite:\d+\]\{index=\d+\}/g, /[ \t]?\(?\[oai_citation:\d+‡[^\]]*\](?:\([^)\s]*\))?\)?/g, /\[cite_(?:start|end)\][ \t]?/g, /[ \t]?\[cite: ?[\d, ]+\]/g,
  /[ \t]?\b(?:file|image)?(?:cite|navlist|image_group)(?:turn\d+[a-z]+\d+)+/g, /[ \t]?\bturn\d+(?:search|view|news|file|image|fetch|product|sports|finance|forecast|maps|reddit|academia|calculator|time)\d+\b/g];
const FROM = "utm_source=(?:chatgpt|openai|copilot|perplexity|gemini|claude)(?:\\.(?:com|ai))?", TAIL = [new RegExp(`\\?${FROM}&`, "gi"), new RegExp(`[?&]${FROM}(?=[&#)\\s"'\\]>]|$)`, "gi")];
const strip = (text) => {
  let sources = 0, links = 0, t = text; for (const r of SOURCES) t = t.replace(r, () => (sources++, "")); t = t.replace(TAIL[0], () => (links++, "?")).replace(TAIL[1], () => (links++, "")); const h = hidden(t);
  return { text: h.text, found: h.found, sources, links };
};

// ------------------------------------------------------------ only when the person asks for it: emoji, long dashes, curly quotes
const EMOJI = /(?:\p{Regional_Indicator}{2}|[0-9#*]\ufe0f?\u20e3|\p{Extended_Pictographic}(?:[\ufe0f\u{e0020}-\u{e007f}]|\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic})*)/gu;
const calm = (t, on) => {
  if (on.emoji) t = t.replace(EMOJI, (m) => (/^[0-9#*]/.test(m) ? m[0] : /^[©®™‼⁉↔-↪]$/.test(m) ? m : "")).replace(/ {2,}/g, " ");
  if (on.dash) t = t.replace(/(\d)\s*[–—]\s*(?=\d)/g, "$1-").replace(/\s*—\s*/g, " - ").replace(/\s–\s/g, " - ").replace(/–/g, "-");
  if (on.quote) t = t.replace(/[“”„‟]/g, '"').replace(/[‘’‚‛]/g, "'"); return t;
};
const soft = (doc, on) => {
  const run = (rs) => (rs || []).map((r) => (r.t == null ? r : { ...r, t: r.c || (r.href && r.href === r.t) ? r.t : calm(r.t.replace(/\u0003/g, ""), on) })), edge = (rs) => { const l = run(rs), a = l.find((r) => r.br || r.m != null || (r.t || "").trim()); for (const r of l) { if (r === a) { if (on.emoji && r.t && !r.c) r.t = r.t.trimStart(); break; } if (r.t != null) r.t = ""; } return l; };
  return { ...doc, blocks: doc.blocks.map((b) => (b.k === "table" ? { ...b, head: b.head.map(edge), rows: b.rows.map((r) => r.map(edge)) } : b.r ? { ...b, r: edge(b.r) } : b)) };
};

// ------------------------------------------------------------ the words
const UP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻", n: "ⁿ" }, DOWN = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉" };
const small = (t, m, or) => ([...t].every((c) => m[c]) ? [...t].map((c) => m[c]).join("") : or + t), same = (a, b) => a.replace(/^(?:https?:\/\/|mailto:)?(?:www\.)?|\/$/g, "") === b.replace(/^(?:https?:\/\/|mailto:)?(?:www\.)?|\/$/g, "");
function line(runs, said, chat) {
  let out = ""; const word = /[\p{L}\p{N}]/u, first = (r) => (r ? (r.br ? "\n" : r.m != null ? "x" : r.t || "")[0] || "" : "");
  (runs || []).forEach((r, i) => {
    if (r.br) { out += "\n"; return; } if (r.m != null) { out += said(r.m); return; } if (r.c) { out += chat ? `\`${r.t}\`` : r.t; return; }
    let t = r.up ? small(r.t, UP, "^") : r.dn ? small(r.t, DOWN, "") : r.t; if (r.href) t = same(t.trim(), r.href) ? t : `${t} (${r.href.replace(/^mailto:/, "")})`;
    const [, a, w, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(t), sign = !chat || !w ? "" : r.b ? "*" : r.i ? "_" : r.s ? "~" : "";
    out += sign && !(!a && word.test(out.slice(-1))) && !(!z && word.test(first(runs[i + 1]))) ? a + w.split("\n").map((x) => (x.trim() ? x.replace(/^(\s*)(.*?)(\s*)$/, `$1${sign}$2${sign}$3`) : x)).join("\n") + z : t;
  });
  return out.replace(/[^\S\n]{2,}/g, " ").replace(/ +$/gm, "");
}
/** The document as plain words. to: "plain" for anywhere, "chat" with the marks WhatsApp reads; gap: what stands between the cells of a table */
export function wordsOf(doc, to = "plain", said = (m) => m, gap = " – ") {
  const chat = to === "chat", out = [], tops = doc.blocks.filter((b) => b.k === "h" && b.n === 1).length; let last = null;
  for (const b of doc.blocks) {
    const near = last && ((b.k === "li" && last.k === "li") || (last.k === "h" && (last.n > 1 || tops > 1))); if (last && !near) out.push("");
    const put = (s) => { if (s.trim()) out.push(chat && b.q ? s.split("\n").map((l) => `> ${l}`).join("\n") : s); };
    if (b.k === "h") put(chat ? line([{ t: line(b.r, said), b: 1 }], said, true) : line(b.r, said));
    else if (b.k === "p") put(line(b.r, said, chat));
    else if (b.k === "li") { const pad = "  ".repeat(b.d || 0), mark = b.tick != null ? (b.tick ? "☑ " : "☐ ") : b.n != null ? `${b.n}. ` : chat ? "- " : "• "; put(pad + mark + line(b.r, said, chat).replace(/\n/g, `\n${pad}${" ".repeat(mark.length)}`)); }
    else if (b.k === "table") {
      const two = b.head.length === 2 && !b.rows.some((r) => /:./.test(line(r[0], said))), row = (r, top) => { const c = r.map((x) => line(x, said).replace(/\n/g, " ").trim()).filter(Boolean); if (chat && c.length) c[0] = top ? c[0] : `*${c[0]}*`; return two && c.length === 2 ? `${c[0].replace(/:(\*?)$/, "$1")}: ${c[1]}` : c.join(gap); };
      put([...(b.head.some((c) => line(c, said).trim()) ? [row(b.head, true)] : []), ...b.rows.map((r) => row(r))].filter(Boolean).join("\n"));
    } else if (b.k === "code") put(chat ? `\`\`\`\n${b.t}\n\`\`\`` : b.t);
    else if (b.k === "math") put(said(b.t));
    last = b;
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
// a green tick somebody wrote before a line is theirs: the reader would make a box to tick of it
const TICKED = /^([ \t]*)(?=[☐☑□☒✅][ \t])/gm;
/** Everything in one: text in, clean words out, and what went: [[how many, what]] */
export function clean(text, { to = "plain", on = {}, said } = {}) {
  const s = strip(String(text || "")), doc = soft(parse(s.text.replace(TICKED, "$1\u0003")), on), out = wordsOf(doc, to, said, on.dash ? " - " : undefined), count = (t, r) => (t.match(r) || []).length, gone = [], more = (n, one, many) => { if (n > 0) gone.push([n, n === 1 ? one : many]); };
  const less = (r) => count(s.text, r) - count(out, r), hids = s.found.reduce((n, x) => n + x[1], 0);
  more(less(/\*/g), "star", "stars"); more(less(/#/g), "hash", "hashes"); more(less(/\|/g), "table stroke", "table strokes"); more(less(/`/g), "backtick", "backticks"); more(less(/_/g), "underscore", "underscores"); more(less(/~/g), "tilde", "tildes"); more(less(/\\/g), "backslash", "backslashes");
  more(doc.blocks.filter((b) => b.k === "hr").length, "dividing line", "dividing lines"); more(hids, "hidden character", "hidden characters"); more(s.sources, "source mark", "source marks"); more(s.links, "link ending", "link endings");
  if (on.emoji) more(less(EMOJI), "emoji", "emojis"); if (on.dash) more(less(/[–—]/g), "long dash", "long dashes"); if (on.quote) more(less(/[“”„‟‘’‚‛]/g), "curly quote", "curly quotes");
  return { doc, out, gone, found: s.found };
}

// ------------------------------------------------------------ on the page
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), listed = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const names = (found) => found.map(([n, k]) => (k === 1 ? n : `${k} times ${n}`)), told = (gone) => listed(gone.map(([n, w]) => `<b>${n}</b> ${w}`));
let formulas = null;
/** Formulas are read aloud by the same reader the other tools use; it only comes when there is one */
const reader = async (text) => { if (!/\\[([]|\$/.test(text)) return undefined; formulas ||= await import("../shelf/tex.js"); return (m) => { try { return formulas.say(formulas.read(m)); } catch { return m; } }; };

export default ({ root, $, $$, save, copy, say, nameOf, again }) => {
  const page = $(".cl"), words = $(".cl-t"), rich = $(".cl-h"), bar = $(".cy-n", page), on = { emoji: false, dash: false, quote: false }; let to = "plain";
  const press = () => { $$("[data-set]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set in on ? on[b.dataset.set] : b.dataset.set === to))); root.dataset.copy = to === "rich" ? "html" : "text"; }; press();
  const html = async (h) => (await import("../shelf/rich.js")).htmlOf(h.doc);
  return {
    async read(text) { const h = clean(text, { to: to === "chat" ? "chat" : "plain", on, said: await reader(text) }); return { ...h, title: h.doc.title, pages: 1 }; },
    async draw(h) {
      page.hidden = !h.out; if (!h.out) return; const as = to === "rich"; if (as) rich.innerHTML = await html(h); rich.hidden = !as; words.hidden = as; words.textContent = h.out;
      bar.innerHTML = h.gone.length ? `<span>Taken out: ${told(h.gone)}</span>${h.found.length ? `<small>Hidden: ${esc(listed(names(h.found)))}</small>` : ""}` : "<span>Nothing to take out. It was clean already.</span>";
    },
    async piece(el, t) {
      const box = el.closest("[data-bit]"), as = box.dataset.to || "plain", h = clean(t, { to: as === "chat" ? "chat" : "plain", said: await reader(t) }), p = document.createElement("div"); p.className = "cl-bit";
      if (as === "rich") p.innerHTML = await html(h); else p.textContent = h.out; el.replaceChildren(p); if (h.found.length) { const s = document.createElement("small"); s.textContent = `Found: ${listed(names(h.found))}`; el.append(s); }
    },
    press(b) { const k = b.dataset.set; if (k in on) on[k] = !on[k]; else to = k; press(); again(); },
    DO: {
      async copy(h) {
        const ok = to === "rich" ? await copy(h.out, await html(h)) : await copy(h.out);
        say(ok ? (to === "rich" ? "Copied, with its bold and its headings and without a grey background. Paste it into your email or document." : to === "chat" ? "Copied. Paste it into WhatsApp: what stands between two stars turns bold there." : "Copied. Paste it wherever you like.") : "Your browser did not allow it. Save it as a text file instead."); return null;
      },
      file(h) { return save(nameOf(h.title, "txt"), h.out, "text/plain;charset=utf-8"); },
    },
  };
};
