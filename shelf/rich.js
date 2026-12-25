// An answer (doc.js) as formatted words for the clipboard and for the printer: pasted into Google Docs, Word, Gmail, Outlook or
// Notion it has real headings, lists, tables and links there, in the look of the document it is pasted into. Only signs of
// the text itself come from outside, and all of them are written safely.

import { read, say } from "./tex.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const MONO = "font-family:Consolas,Menlo,'Courier New',monospace", CELL = "border:1px solid #c9ccd1;padding:5px 9px;vertical-align:top";
const math = (t) => esc(say(read(t, false)).replace(/\s+/g, " ").trim());
/** Does it run from the right? The first letter of it that has a direction says so (Arabic, Hebrew, Persian, Urdu) */
const LETTER = /\p{L}/u, RIGHT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/; const turned = (rs) => { for (const r of rs || []) for (const c of r.t || "") if (LETTER.test(c)) return RIGHT.test(c); return false; };
/** The words of a line. own.math(tex, show): somebody else writes the formulas (mathml.js, for Word) */
export function inline(runs, own = {}) {
  return (runs || []).map((r) => {
    if (r.br) return "<br>";
    if (r.m != null) return own.math ? own.math(r.m, false) : `<i>${math(r.m)}</i>`;
    let s = esc(r.t).replace(/\n/g, "<br>"); if (!s) return "";
    if (r.c) s = `<code style="${MONO}">${s}</code>`;
    if (r.i) s = `<i>${s}</i>`; if (r.b) s = `<b>${s}</b>`; if (r.s) s = `<s>${s}</s>`; if (r.u) s = `<u>${s}</u>`; if (r.up) s = `<sup>${s}</sup>`; if (r.dn) s = `<sub>${s}</sub>`;
    return r.href && /^(?:https?:\/\/|mailto:|tel:)/i.test(r.href) ? `<a href="${esc(r.href)}">${s}</a>` : s;      // nothing that could run
  }).join("");
}
/** The whole answer. Lists stand inside each other as they should, and what belongs to a point of a list stays in it */
export function htmlOf(doc, own = {}) {
  const open = []; let out = "", q = 0;                                     // open: the lists that are open now, the outer one first
  const shut = (n) => { while (open.length > n) out += `</li></${open.pop().tag}>`; };
  const quote = (n) => { if (n === q) return; shut(0); while (q > n) { out += "</blockquote>"; q--; } while (q < n) { out += '<blockquote style="margin:0 0 8px;padding:2px 0 2px 14px;border-left:3px solid #c9ccd1;color:#5f6368">'; q++; } };
  for (const b of doc.blocks) {
    quote(b.q || 0);
    if (b.k === "li") {
      const tag = b.n != null ? "ol" : "ul", d = Math.min(b.d, open.length); shut(d + 1);
      if (open.length === d + 1 && (open[d].tag !== tag || open[d].list !== b.list)) shut(d);
      if (open.length === d + 1) out += "</li>"; else { open.push({ tag, list: b.list }); out += `<${tag}${turned(b.r) ? ' dir="rtl"' : ""}${tag === "ol" && b.n !== 1 ? ` start="${b.n}"` : ""}${b.tick != null ? ' style="list-style:none;padding-inline-start:4px"' : ""}>`; }
      out += `<li dir="auto">${b.tick != null ? (b.tick ? "☑ " : "☐ ") : ""}${inline(b.r, own)}`; continue;
    }
    shut(b.in || 0);
    if (b.k === "h") out += `<h${Math.min(6, b.n)} dir="auto">${inline(b.r, own)}</h${Math.min(6, b.n)}>`;
    else if (b.k === "p") out += `<p dir="auto">${inline(b.r, own)}</p>`;
    else if (b.k === "who") out += `<p><b>${esc(b.t)}</b></p>`;
    else if (b.k === "math") out += own.math ? `<p style="text-align:center">${own.math(b.t, true)}</p>` : `<p style="text-align:center"><i>${math(b.t)}</i></p>`;
    else if (b.k === "code") out += `<p style="${MONO};font-size:10pt;background:#f6f7f8;padding:8px 10px">${b.t.split("\n").map((l) => esc(l).replace(/\t/g, "    ").replace(/^ +| {2,}/g, (s) => "\u00a0".repeat(s.length))).join("<br>")}</p>`;
    else if (b.k === "hr") out += "<hr>";
    else if (b.k === "table") {
      const rtl = turned([...b.head, ...b.rows.flat()].flat()), row = (r, tag) => `<tr>${r.map((c, k) => `<${tag} dir="auto" style="${CELL}${b.al[k] ? `;text-align:${b.al[k] === "r" ? "right" : "center"}` : tag === "th" ? `;text-align:${rtl ? "right" : "left"}` : ""}${tag === "th" ? ";background:#f1f3f4" : ""}">${inline(c, own)}</${tag}>`).join("")}</tr>`;
      out += `<table${rtl ? ' dir="rtl"' : ""} style="border-collapse:collapse">${b.head.some((c) => c.length) ? `<thead>${row(b.head, "th")}</thead>` : ""}<tbody>${b.rows.map((r) => row(r, "td")).join("")}</tbody></table>`;
    }
  }
  quote(0); shut(0); return out;
}
