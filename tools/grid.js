// The tables of an answer as a spreadsheet, for Excel, Google Sheets and CSV: every table is a sheet of its own, numbers are numbers,
// and a total that adds up stays one (../shelf/tools.js writes the file).

import { parse, textOf } from "../shelf/doc.js";
import { xlsxOf, csvOf, written, addsUp, isTotal, valueOf, readDots, dotsIn } from "../shelf/tools.js";
import { LANG, T } from "../assets/words.js";

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const letter = (k) => { let s = ""; for (k++; k; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + ((k - 1) % 26)) + s; return s; };
const CODES = /\b(?:phone|tel|telephone|mobile|zip|postal|postcode|plz|codes?|ids?|isbn|sku|ean|serial|account|iban|version)\b|telefon|t[ée]l[ée][fp]h?on|postleitzahl|c[óo]digo|codice|電話|番号/i;
/** Lines of a CSV file: commas or semicolons, with quotes where they are needed */
function csv(text) {
  const rows = (sep) => { const out = [[]]; let c = "", q = false; for (let i = 0; i < text.length; i++) { const x = text[i]; if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { out[out.length - 1].push(c); c = ""; } else if (x === "\n") { out[out.length - 1].push(c); c = ""; out.push([]); } else if (x !== "\r") c += x; } out[out.length - 1].push(c); return out.filter((r) => r.some((v) => v.trim())); };
  for (const sep of ["\t", ";", ","]) { const r = rows(sep), n = r[0] ? r[0].length : 0; if (n > 1 && r.length > 1 && r.every((x) => x.length === n) && (sep !== "," || r.length > 2 || n > 2)) return r.map((x) => x.map(one)); }
  return null;
}
/** A line above a table as its name: "Here is the budget for the move:" is "Budget for the move", and "Here is your file:" is no name */
const named = (t) => { const n = t.replace(/[:：]$/, "").replace(/^(?:sure|of course|certainly|absolutely|okay|ok|great|got it)\b[!,.:\s–—-]*/i, "").replace(/^(?:here(?:['’]s| is| are)?|below(?: is| are)?|this is|these are)\b\s*(?:the |your |an? |some )?\s*/i, "").trim(); return /^(?:the |your |a |new |full |updated |simple |same )*(?:file|table|csv|data|spreadsheet|sheet|list|overview|breakdown|summary|answer|result|it|one)?s?$/i.test(n) || n.length < 3 ? "" : n[0].toUpperCase() + n.slice(1); };
/** The language of the text, as far as numbers need it: the page's own, or on an English page the one its small words and letters show */
const speaks = (t) => (LANG !== "en" ? LANG : /[ßäöü]|\b(?:und|der|die|das|für)\b/i.test(t) ? "de" : /[ñ¿¡]|\b(?:el|los|las|para|por)\b/i.test(t) ? "es" : /[ãõ]|\b(?:não|para|com)\b/i.test(t) ? "pt" : /\b(?:il|gli|della|per)\b/i.test(t) ? "it" : /\b(?:het|een|voor|van)\b/i.test(t) ? "nl" : /[ğışİ]/.test(t) ? "tr" : /\b(?:yang|dan|untuk)\b/i.test(t) ? "id" : "en");
/** Every table in it: [{ title, head, rows }]. Without one, lines like "Rent: $1,850" make one of two columns */
export function tablesIn(text, doc = parse(text)) {
  const out = []; let over = "";
  for (const b of doc.blocks) {
    if (b.k === "h") over = one(textOf(b.r)); else if (b.k === "p") { const t = one(textOf(b.r)); if (t.length < 90 && (/[:：]$/.test(t) || (b.r.length === 1 && b.r[0].b))) over = named(t) || over; }
    else if (b.k === "table") { const cell = (c) => String(textOf(c) ?? "").replace(/[ \t]+/g, " ").trim(), head = b.head.map(cell), rows = b.rows.map((r) => r.map(cell)); if (head.some(Boolean) || rows.length) out.push({ title: over || (out.length ? "" : doc.title) || "", head, rows }); over = ""; }
    else if (b.k === "code" && !out.length && /^(?:csv|tsv|)$/i.test(b.lang || "")) { const r = csv(b.t); if (r) out.push({ title: over, head: r[0], rows: r.slice(1) }); }
  }
  if (!out.length) { const r = csv(text.trim()); if (r) out.push({ title: "", head: r[0], rows: r.slice(1) }); }
  if (!out.length) {
    let set = [], name = ""; const put = () => { if (set.length > 2) { const sums = set.filter((r) => valueOf(r[1]) != null).length > set.length / 2; out.push({ title: name, head: [T("What"), sums ? T("How much") : T("What it says")], rows: set, loose: !sums }); } set = []; };          // loose: lines of words, made into a table only here
    for (const b of doc.blocks) { const m = (b.k === "li" || b.k === "p") && /^([^:：]{1,60}?)\s*[:：]\s+(\S.*)$/.exec(one(textOf(b.r))); if (m) set.push([m[1], m[2]]); else { put(); if (b.k === "h") name = one(textOf(b.r)); else if (b.k === "p") { const t = one(textOf(b.r)); if (t.length < 60 && !/[.!?]$/.test(t)) name = named(t) || name; } } } put();
  }
  // 1.450 in it: a thousand and more, or less than two?
  const cells = out.flatMap((t) => t.rows.flat()).join("\n"); readDots(/(?:^|[^\d.,])[1-9]\d{0,2}[.,]\d{3}(?![\d.,])/m.test(cells) && dotsIn(cells, speaks(text)));
  const used = new Set(); out.forEach((t, i) => { let s = t.title.slice(0, 60) || (out.length > 1 ? T("Table {0}", i + 1) : T("Table")); while (used.has(s.toLowerCase())) s = `${t.title.slice(0, 50) || T("Table")} ${i + 1}`; used.add(s.toLowerCase()); t.title = s; });
  return out;
}
/** What Excel makes of each cell: { kind: "n" | "", formula } */
const cellOf = (t, r, k) => { const c = t.rows[r][k], n = CODES.test(one(t.head[k])) ? null : written(c); return { n: !!n && !/[<>±]/.test(n.about), formula: n && r === t.rows.length - 1 && addsUp(t.rows, k) ? `=SUM(${letter(k)}2:${letter(k)}${r + 1})` : "" }; };
function grid(t, wide, high) {
  const cols = Math.max(t.head.length, wide), all = Math.max(t.rows.length + 1, high), right = t.head.map((h, k) => !CODES.test(one(h)) && t.rows.filter((r) => written(r[k])).length > t.rows.length / 2);
  const row = (i) => `<tr><th scope="row">${i + 1}</th>${Array.from({ length: cols }, (_, k) => {
    if (!i) return `<td${k < t.head.length ? ` class="h${right[k] ? " n" : ""}" data-c="${letter(k)}1" data-v="${esc(t.head[k])}"` : ""}>${esc(t.head[k] ?? "")}</td>`;
    if (i > t.rows.length || k >= t.head.length) return "<td></td>"; const c = t.rows[i - 1][k] ?? "", x = cellOf(t, i - 1, k);
    return `<td class="${x.n ? "n" : ""}${isTotal(t.rows[i - 1]) ? " t" : ""}" data-c="${letter(k)}${i + 1}" data-v="${esc(x.formula || (x.n && valueOf(c) != null ? (/%\s*$/.test(c) ? one(c) : String(valueOf(c))) : c))}">${esc(c)}</td>`;
  }).join("")}</tr>`;
  return `<table><thead><tr><th></th>${Array.from({ length: cols }, (_, k) => `<th scope="col">${letter(k)}</th>`).join("")}</tr></thead><tbody>${Array.from({ length: all }, (_, i) => row(i)).join("")}</tbody></table>`;
}
const sumOf = (t) => { for (let k = 0; k < t.head.length; k++) if (addsUp(t.rows, k)) return `${letter(k)}${t.rows.length + 1}`; return null; };

export default ({ $, $$, inside, save, copy, say, nameOf, turn }) => {
  const el = $(".gr"), bar = $(".gr-bar"), view = $(".gr-view"), tabs = $(".gr-tabs"); let at = 0;
  const pick = (td) => { $$(".on", view).forEach((x) => x.classList.remove("on")); if (!td) { bar.innerHTML = "<b></b><span></span>"; return; } td.classList.add("on"); bar.firstChild.textContent = td.dataset.c; bar.lastChild.textContent = td.dataset.v; };
  view.addEventListener("click", (e) => { const td = e.target.closest("td[data-c]"); if (td) pick(td); });
  const MD = /[*_`]{1,3}/g;
  return {
    async read(text, next) { const tables = tablesIn(text, next ? next.doc : undefined); return { tables, title: (tables[0] || {}).title, pages: tables.length || 1, none: tables.length ? "" : T("I found no table in it. Paste an answer that has one, or a list like “Rent: $1,850”.") }; },
    async draw({ tables }, i) {
      at = i; const t = tables[i] || { title: T("Table"), head: [], rows: [] }, high = Math.ceil(inside.clientHeight / 27); el.hidden = false; view.innerHTML = grid(t, 5, high); view.scrollTop = view.scrollLeft = 0;
      tabs.replaceChildren(...(tables.length ? tables : [t]).map((x, k) => { const b = document.createElement("button"); b.type = "button"; b.textContent = x.title; b.setAttribute("aria-pressed", String(k === i)); b.addEventListener("click", () => turn(k - at)); return b; }));
      const s = sumOf(t); pick($$("td[data-c]", view).find((td) => td.dataset.c === (s || "A1")));
    },
    press() {},
    thing: (h) => ({ kind: "table", ...h.tables[0] }),
    DO: {
      excel(h) { const [t, ...more] = h.tables; return save(nameOf(h.title === T("Table") ? "" : h.title, "xlsx"), xlsxOf(t.title, t.head, t.rows, more), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"); },
      csv(h, i) { const t = h.tables[i]; return save(nameOf(t.title === T("Table") ? "" : t.title, "csv"), `\ufeff${csvOf(t.head, t.rows)}`, "text/csv"); },
      async sheets(h, i) {
        const t = h.tables[i], g = [t.head, ...t.rows], plain = (c) => String(c ?? "").replace(/[\t\n]+/g, " ").replace(MD, "");
        say((await copy(g.map((r) => r.map(plain).join("\t")).join("\n"), `<table>${g.map((r, k) => `<tr>${r.map((c) => (k ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}</table>`)) ? (h.tables.length > 1 ? T("Copied “{0}”. Click a cell in Google Sheets and paste.", t.title) : T("Copied. Click a cell in Google Sheets and paste.")) : T("Your browser did not allow it. Use the Excel file instead.")); return null;
      },
    },
    async piece(got, text) {
      const t = tablesIn(text), all = t.length > 1; got.classList.add("gr"); got.innerHTML = `<div class="gr-view">${grid(t[0], t[0].head.length, 0)}</div>${all ? `<div class="gr-tabs">${t.map((x, i) => `<button type="button" tabindex="-1" aria-pressed="${!i}">${esc(x.title)}</button>`).join("")}</div>` : ""}`;
      const s = sumOf(t[0]); if (s) { const td = [...got.querySelectorAll("td[data-c]")].find((x) => x.dataset.c === s); td.classList.add("on"); got.insertAdjacentHTML("afterbegin", `<div class="gr-bar"><b>${s}</b><span>${td.dataset.v}</span></div>`); }
    },
  };
};
