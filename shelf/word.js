// An answer (doc.js) as a Word file that behaves as if it had been written in Word: headings that show up beside the page and
// in a table of contents, lists that go on counting, tables whose first row comes again on the next page, links, boxes to
// tick, equations that can be changed. Sizes and distances are paper.js's, so it looks like the page you saw before saving.
// Made in the browser; nothing is sent, and nothing about us is written into the file.

import { read, omml } from "./tex.js";
import { LOOK, PAGES, pageFor, columns } from "./paper.js";
import { zip } from "./tools.js";

const NS = "http://schemas.openxmlformats.org", W = `${NS}/wordprocessingml/2006/main`, X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const xml = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "");
const tw = (pt) => Math.round(pt * 20), hex = (c) => c.slice(1).toUpperCase();
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, STRONG = /\p{L}/u;

// ------------------------------------------------------------ which language it is in, so the spelling check does not underline every word
const SCRIPT = [[/[\u3040-\u30ff]/, "ja-JP"], [/[\uac00-\ud7af]/, "ko-KR"], [/[\u4e00-\u9fff]/, "zh-CN"], [/[іїєґ]/i, "uk-UA"], [/[\u0400-\u04ff]/, "ru-RU"], [/[\u0590-\u05ff]/, "he-IL"], [/[\u0600-\u06ff]/, "ar-SA"], [/[\u0900-\u097f]/, "hi-IN"], [/[\u0e00-\u0e7f]/, "th-TH"], [/[\u0370-\u03ff]{3}/, "el-GR"]];
const SMALL = {
  "en-US": "the and of to is in that for with are this you it your from can as be on", "es-ES": "el la los las que de en un una para con por es del se su como más pero", "fr-FR": "le la les des est et une un pour dans que qui sur avec vous pas plus du au ce", "de-DE": "der die das und ist ein eine nicht mit für auf den von zu sie im auch dem oder",
  "pt-BR": "o os as que de em um uma para com não é do da no na por mais você como", "it-IT": "il lo gli che di un una per con non è del della sono nel come più si anche", "nl-NL": "de het een en van is dat voor met niet op zijn je aan ook als er bij of", "pl-PL": "i w na nie się z do jest że to jak dla po od czy oraz ale co ich", "sv-SE": "och att det som en på är av för med den till inte om ett har de kan", "da-DK": "og at det er en på af til for med den ikke som der et har de kan", "nb-NO": "og å det er en på av til for med den ikke som et har de kan jeg", "tr-TR": "ve bir bu için ile da de çok daha olarak olan gibi ne en kadar", "id-ID": "dan yang di untuk dengan dari ini itu adalah pada tidak anda ke dalam", "vi-VN": "và là của có cho không với một các được trong bạn khi để", "ro-RO": "și de la în cu pe un o este care pentru nu din mai sau", "cs-CZ": "a je se na v že to s z do jako pro nebo ale by", "fi-FI": "ja on ei se että kun tai mutta ovat myös kuin voi", "hu-HU": "a az és hogy nem egy is van ez meg de vagy ha",
};
export function langOf(text, own = (globalThis.navigator && navigator.language) || "en-US") {
  const t = text.slice(0, 20000), letters = (t.match(/\p{L}/gu) || []).length || 1;
  for (const [re, l] of SCRIPT) if ((t.match(new RegExp(re.source, "giu")) || []).length > letters * (l[0] === "u" ? 0.01 : 0.2)) return own.slice(0, 2) === l.slice(0, 2) && own.length > 3 ? own : l;
  const said = {}; for (const w of t.toLowerCase().match(/\p{L}+/gu) || []) said[w] = (said[w] || 0) + 1;
  let best = null, top = 0; for (const [l, ws] of Object.entries(SMALL)) { const n = ws.split(" ").reduce((s, w) => s + (said[w] || 0), 0); if (n > top) { top = n; best = l; } }
  return !best || top < 3 ? own : own.slice(0, 2) === best.slice(0, 2) && own.length > 3 ? own : best;
}
const ASIA = { ja: "Yu Gothic", ko: "Malgun Gothic", zh: "Microsoft YaHei" };

/** doc: what doc.js gave; F: the letters (letters.js), used to share a table's width among its columns -> the bytes of a .docx */
export function docx(doc, { F = null, size = pageFor(), numbers = false, made = new Date(), lang = null } = {}) {
  const [PW, PH] = PAGES[size], M = LOOK.margin, wide = PW - 2 * M, links = [], linkIds = new Map(), nums = [], listIds = new Map();
  const all = doc.blocks.map((b) => [b.r, ...(b.k === "table" ? [b.head, ...b.rows].flat() : [])].flat().map((r) => (r && r.t) || "").join(" ") + (b.k === "who" ? b.t : "")).join("\n"), speak = lang || langOf(all);
  const link = (href) => { let u; try { u = new URL(href).href; } catch { return null; } if (u.length > 2000) return null; if (!linkIds.has(u)) { links.push(u); linkIds.set(u, `rId${100 + links.length}`); } return linkIds.get(u); };

  // ---- words
  const rpr = (r, on) => {
    const cs = RTL.test(r.t || ""), f = on.bold ? { ...r, b: 1 } : r;
    return [r.c ? '<w:rStyle w:val="CodeinText"/>' : r.href ? '<w:rStyle w:val="Hyperlink"/>' : "", f.b ? "<w:b/><w:bCs/>" : "", r.i ? "<w:i/><w:iCs/>" : "", r.s ? "<w:strike/>" : "", on.color && !r.href ? `<w:color w:val="${on.color}"/>` : "", on.z || (r.c && on.cz) ? `<w:sz w:val="${r.c ? on.cz : on.z}"/><w:szCs w:val="${r.c ? on.cz : on.z}"/>` : "", r.u && !r.href ? '<w:u w:val="single"/>' : "", r.up ? '<w:vertAlign w:val="superscript"/>' : r.dn ? '<w:vertAlign w:val="subscript"/>' : "", cs ? "<w:rtl/>" : ""].join("");
  };
  const text = (t) => t.split(/(\t|\n)/).map((s) => (s === "\t" ? "<w:tab/>" : s === "\n" ? "<w:br/>" : s ? `<w:t xml:space="preserve">${xml(s)}</w:t>` : "")).join("");
  // a word of another script inside a line is a run of its own, so it reads in its own direction
  const parts = (r) => (RTL.test(r.t) && /[A-Za-z]/.test(r.t) ? r.t.split(/((?:[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc][\s\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc،؛؟.,!?()\d-]*)+)/).filter(Boolean).map((t) => ({ ...r, t })) : [r]);
  const run = (r, on = {}) => { if (r.br) return "<w:r><w:br/></w:r>"; if (r.m != null) return `<m:oMath>${omml(read(r.m, false)) || "<m:r><m:t> </m:t></m:r>"}</m:oMath>`; return parts(r).map((p) => { const pr = rpr(p, on); return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ""}${text(p.t)}</w:r>`; }).join(""); };
  function runs(rs, on) {
    let out = "", i = 0;
    while (i < rs.length) {
      const h = rs[i].href, id = h && link(h);
      if (!h || !id) { out += run(h ? { ...rs[i], href: null } : rs[i], on); i++; continue; }
      let s = ""; while (i < rs.length && rs[i].href === h) s += run(rs[i++], on);
      out += `<w:hyperlink r:id="${id}" w:history="1">${s}</w:hyperlink>`;
    }
    return out;
  }
  const turned = (rs) => { for (const r of rs || []) for (const c of r.t || "") if (STRONG.test(c)) return RTL.test(c); return false; };
  /** A paragraph; the parts of its settings stand in the order Word asks for */
  const p = (inner, { style = "", next = false, whole = false, num = null, bdr = "", shd = "", tabs = "", rtl = false, before = null, after = null, line = null, ind = null, jc = "" } = {}) => {
    const gap = [before != null ? ` w:before="${tw(before)}"` : "", after != null ? ` w:after="${tw(after)}"` : "", line != null ? ` w:line="${line}" w:lineRule="auto"` : ""].join("");
    const pr = [style ? `<w:pStyle w:val="${style}"/>` : "", next ? "<w:keepNext/>" : "", whole ? "<w:keepLines/>" : "", num ? `<w:numPr><w:ilvl w:val="${num[1]}"/><w:numId w:val="${num[0]}"/></w:numPr>` : "", bdr, shd, tabs, rtl ? "<w:bidi/>" : "", gap ? `<w:spacing${gap}/>` : "", ind ? `<w:ind${ind}/>` : "", jc ? `<w:jc w:val="${jc}"/>` : ""].join("");
    return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ""}${inner}</w:p>`;
  };

  // ---- lists: every list has a number of its own, so it counts from where it should
  const numOf = (b) => {
    const lv = Math.min(8, b.d), key = b.list, was = listIds.get(key);
    if (b.n == null) { if (was) return [was.id, lv]; nums.push({ id: nums.length + 1, abs: 0 }); listIds.set(key, { id: nums.length }); return [nums.length, lv]; }
    if (was && was.n + 1 === b.n) { was.n = b.n; return [was.id, lv]; }
    nums.push({ id: nums.length + 1, abs: 1, lv, start: b.n }); listIds.set(key, { id: nums.length, n: b.n }); return [nums.length, lv];
  };
  const step = LOOK.step, box = (on) => `<w:sdt><w:sdtPr><w14:checkbox><w14:checked w14:val="${on ? 1 : 0}"/><w14:checkedState w14:val="2612" w14:font="MS Gothic"/><w14:uncheckedState w14:val="2610" w14:font="MS Gothic"/></w14:checkbox></w:sdtPr><w:sdtContent><w:r><w:rPr><w:rFonts w:ascii="MS Gothic" w:eastAsia="MS Gothic" w:hAnsi="MS Gothic" w:hint="eastAsia"/></w:rPr><w:t>${on ? "☒" : "☐"}</w:t></w:r></w:sdtContent></w:sdt>`;
  const side = (n, more = "") => `<w:pBdr>${["top", "left", "bottom", "right"].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="${n}" w:color="${more}"/>`).join("")}</w:pBdr>`;

  function table(b, room, left, inside) {
    const n = b.al.length, z = LOOK.cell, fit = F ? columns(b, room, z, F) : { w: Array(n).fill(room / n), tight: 1 }, s = Math.max(7, z * Math.max(0.72, Math.min(1, fit.tight))), half = Math.round(s * 2), headed = b.head.some((c) => c.length);
    const rtl = turned([...b.head, ...b.rows.flat()].flat()), cell = (c, k, head) => `<w:tc><w:tcPr><w:tcW w:w="${tw(fit.w[k])}" w:type="dxa"/>${head ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(LOOK.shade)}"/>` : ""}</w:tcPr>${p(runs(c, { ...(half !== tw(z) / 10 ? { z: half } : {}), cz: Math.round(s * 1.8), bold: head }), { style: "TableText", next: head, rtl: turned(c), jc: { r: "right", c: "center" }[b.al[k]] || "" })}</w:tc>`;
    const row = (r, head) => `<w:tr><w:trPr><w:cantSplit/>${head ? "<w:tblHeader/>" : ""}</w:trPr>${r.map((c, k) => cell(c, k, head)).join("")}</w:tr>`;
    return `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/>${rtl ? "<w:bidiVisual/>" : ""}<w:tblW w:w="${tw(fit.w.reduce((a, x) => a + x, 0))}" w:type="dxa"/>${left ? `<w:tblInd w:w="${tw(left)}" w:type="dxa"/>` : ""}<w:tblLayout w:type="fixed"/><w:tblLook w:val="0420" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>${fit.w.map((x) => `<w:gridCol w:w="${tw(x)}"/>`).join("")}</w:tblGrid>${headed ? row(b.head, true) : ""}${b.rows.map((r) => row(r, false)).join("")}</w:tbl>${inside === "last" ? p("", { style: "TableText" }) : ""}`;
  }
  /** Blocks one after the other; room: how wide the place is, base: the quote depth we are already in */
  function put(bs, room, base) {
    let out = "";
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i], after = bs[i + 1], q = (b.q || 0) - base, on = base || q ? { color: hex(LOOK.soft) } : {}, left = (b.in || 0) * step;
      if (q > 0) {                                                         // a quote: words alone have Word's own style for it, anything more stands beside a bar
        let j = i; while (j < bs.length && (bs[j].q || 0) > base) j++;
        const part = bs.slice(i, j);
        if (!base && part.every((x) => x.k === "p" && x.q === 1 && !x.in)) part.forEach((x, k) => { out += p(runs(x.r), { style: "Quote", rtl: turned(x.r), ...(k === part.length - 1 ? {} : { after: 4 }) }); });
        else {
          const x = 16, w = room - left - x; out += `<w:tbl><w:tblPr><w:tblW w:w="${tw(w)}" w:type="dxa"/>${`<w:tblInd w:w="${tw(left + 1)}" w:type="dxa"/>`}<w:tblBorders><w:left w:val="single" w:sz="18" w:space="0" w:color="${hex(LOOK.line)}"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${tw(x)}" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000" w:firstRow="0" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="0"/></w:tblPr><w:tblGrid><w:gridCol w:w="${tw(w)}"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="${tw(w)}" w:type="dxa"/></w:tcPr>${put(part, w - x, base + 1)}</w:tc></w:tr></w:tbl>${p("", { style: "Gap" })}`;
        }
        i = j - 1; continue;
      }
      if (b.k === "h") out += p(runs(b.r, {}), { style: `Heading${Math.min(6, b.n)}`, rtl: turned(b.r), ...(i || base ? {} : { before: 0 }) });
      else if (b.k === "p") { const intro = /[:：]$/.test((b.r[b.r.length - 1] || {}).t || "") && after && /^(?:li|table|code|math)$/.test(after.k); out += p(runs(b.r, on), { next: intro, rtl: turned(b.r), ...(left ? { ind: ` w:left="${tw(left)}"` } : {}) }); }
      else if (b.k === "li") {
        const last = !(after && after.k === "li" && (after.q || 0) === (b.q || 0)), rtl = turned(b.r), more = { style: "ListParagraph", rtl, ...(last ? { after: LOOK.after } : {}) };
        if (b.tick != null) out += p(`${box(b.tick)}<w:r><w:tab/></w:r>${runs(b.r, on)}`, { ...more, tabs: `<w:tabs><w:tab w:val="left" w:pos="${tw((b.d + 1) * step)}"/></w:tabs>`, ind: ` w:left="${tw((b.d + 1) * step)}" w:hanging="${tw(step)}"` });
        else out += p(runs(b.r, on), { ...more, num: numOf(b) });
      } else if (b.k === "code") {
        const n = b.t.split("\n").length; out += p(`<w:r>${text(b.t.replace(/\t/g, "    "))}</w:r>`, { style: "Code", whole: n < 40, ...(left ? { ind: ` w:left="${tw(left + 9)}" w:right="${tw(9)}"` } : {}) });
      } else if (b.k === "math") out += p(`<m:oMathPara><m:oMathParaPr><m:jc m:val="center"/></m:oMathParaPr><m:oMath>${omml(read(b.t, true)) || "<m:r><m:t> </m:t></m:r>"}</m:oMath></m:oMathPara>`, { ...(left ? { ind: ` w:left="${tw(left)}"` } : {}) });
      else if (b.k === "table") { out += table(b, room - left, left, base && i === bs.length - 1 ? "last" : ""); if (!(base && i === bs.length - 1)) out += p("", { style: "Gap" }); }
      else if (b.k === "hr") out += p("", { style: "Gap", bdr: `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="${hex(LOOK.line)}"/></w:pBdr>`, after: LOOK.after + 4 });
      else if (b.k === "who") out += p(`<w:r><w:t xml:space="preserve">${xml(b.t)}</w:t></w:r>`, { style: "Who" });
    }
    return out || p("");
  }
  const body = put(doc.blocks, wide, 0);

  // ---- the parts around it
  const asia = ASIA[speak.slice(0, 2)] || "Yu Gothic", spoken = `<w:lang w:val="${/^(?:ja|ko|zh|ar|he)/.test(speak) ? "en-US" : xml(speak)}" w:eastAsia="${/^(?:ja|ko|zh)/.test(speak) ? xml(speak) : "ja-JP"}" w:bidi="${/^(?:ar|he)/.test(speak) ? xml(speak) : "ar-SA"}"/>`;
  const st = (id, name, { type = "paragraph", base = "Normal", next = "", pri = "", q = true, ppr = "", rpr = "", own = false } = {}) => `<w:style w:type="${type}"${own ? ' w:customStyle="1"' : ""} w:styleId="${id}"><w:name w:val="${name}"/>${base ? `<w:basedOn w:val="${base}"/>` : ""}${next ? `<w:next w:val="${next}"/>` : ""}${pri ? `<w:uiPriority w:val="${pri}"/>` : ""}${q ? "<w:qFormat/>" : ""}${ppr ? `<w:pPr>${ppr}</w:pPr>` : ""}${rpr ? `<w:rPr>${rpr}</w:rPr>` : ""}</w:style>`;
  const sz = (z) => `<w:sz w:val="${Math.round(z * 2)}"/><w:szCs w:val="${Math.round(z * 2)}"/>`, mono = '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>';
  const heads = [1, 2, 3, 4, 5, 6].map((n) => { const h = LOOK.h[Math.min(4, n)]; return st(`Heading${n}`, `heading ${n}`, { next: "Normal", pri: "9", ppr: `<w:keepNext/><w:keepLines/><w:spacing w:before="${tw(h.before - LOOK.after)}" w:after="${tw(h.after)}" w:line="240" w:lineRule="auto"/><w:outlineLvl w:val="${n - 1}"/>`, rpr: `<w:b/><w:bCs/>${n > 4 ? "<w:i/><w:iCs/>" : ""}${sz(h.z)}` }); }).join("");
  const styles = `${X}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="${asia}" w:cs="${/^(?:ar|he)/.test(speak) ? "Arial" : "Calibri"}"/><w:color w:val="${hex(LOOK.ink)}"/>${sz(LOOK.z)}${spoken}</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="${tw(LOOK.after)}" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/><w:unhideWhenUsed/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style><w:style w:type="numbering" w:default="1" w:styleId="NoList"><w:name w:val="No List"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/></w:style>'
    + heads + st("ListParagraph", "List Paragraph", { pri: "34", ppr: `<w:spacing w:after="${tw(3)}"/><w:ind w:left="${tw(step)}"/>` })
    + st("Quote", "Quote", { next: "Normal", pri: "29", ppr: `<w:pBdr><w:left w:val="single" w:sz="18" w:space="12" w:color="${hex(LOOK.line)}"/></w:pBdr><w:ind w:left="${tw(15)}"/>`, rpr: `<w:color w:val="${hex(LOOK.soft)}"/>` })
    + st("Code", "Code", { own: true, ppr: `${side(8, hex(LOOK.code))}<w:shd w:val="clear" w:color="auto" w:fill="${hex(LOOK.code)}"/><w:spacing w:before="${tw(1)}" w:after="${tw(LOOK.after + 3)}" w:line="276" w:lineRule="auto"/><w:ind w:left="${tw(9)}" w:right="${tw(9)}"/>`, rpr: `${mono}<w:noProof/>${sz(LOOK.mono)}` })
    + st("TableText", "Table Text", { own: true, ppr: '<w:spacing w:after="0" w:line="252" w:lineRule="auto"/>', rpr: sz(LOOK.cell) })
    + st("Gap", "Gap", { own: true, q: false, ppr: '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', rpr: sz(6) })
    + st("Who", "Who", { own: true, next: "Normal", ppr: '<w:keepNext/><w:spacing w:before="320" w:after="60"/>', rpr: `<w:b/><w:bCs/><w:color w:val="${hex(LOOK.soft)}"/>${sz(10)}` })
    + st("Footer", "footer", { q: false, pri: "99", ppr: '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', rpr: `<w:color w:val="${hex(LOOK.soft)}"/>${sz(9)}` })
    + st("Hyperlink", "Hyperlink", { type: "character", base: "DefaultParagraphFont", pri: "99", q: false, rpr: `<w:color w:val="${hex(LOOK.link)}"/><w:u w:val="single"/>` })
    + st("CodeinText", "Code in Text", { type: "character", base: "DefaultParagraphFont", own: true, rpr: `${mono}<w:noProof/>${sz(LOOK.z * 0.9)}<w:shd w:val="clear" w:color="auto" w:fill="${hex(LOOK.shade)}"/>` })
    + `<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:basedOn w:val="TableNormal"/><w:uiPriority w:val="39"/><w:tblPr><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="${hex(LOOK.line)}"/>`).join("")}</w:tblBorders><w:tblCellMar><w:top w:w="${tw(4)}" w:type="dxa"/><w:left w:w="${tw(6)}" w:type="dxa"/><w:bottom w:w="${tw(4)}" w:type="dxa"/><w:right w:w="${tw(6)}" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
  const lvl = (k, fmt, t, jc, hang, more = "") => `<w:lvl w:ilvl="${k}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${t}"/><w:lvlJc w:val="${jc}"/><w:pPr><w:ind w:left="${tw((k + 1) * step)}" w:hanging="${tw(hang)}"/></w:pPr>${more}</w:lvl>`, NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const numbering = `${X}<w:numbering xmlns:w="${W}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${NINE.map((k) => lvl(k, "bullet", ["•", "o", "▪"][k % 3], "left", 13, `<w:rPr><w:rFonts w:ascii="${["Calibri", "Courier New", "Calibri"][k % 3]}" w:hAnsi="${["Calibri", "Courier New", "Calibri"][k % 3]}" w:cs="${["Calibri", "Courier New", "Calibri"][k % 3]}" w:hint="default"/></w:rPr>`)).join("")}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="multilevel"/>${NINE.map((k) => lvl(k, "decimal", `%${k + 1}.`, "right", 6)).join("")}</w:abstractNum>${nums.map((n) => `<w:num w:numId="${n.id}"><w:abstractNumId w:val="${n.abs}"/>${n.abs ? `<w:lvlOverride w:ilvl="${n.lv}"><w:startOverride w:val="${n.start}"/></w:lvlOverride>` : ""}</w:num>`).join("")}</w:numbering>`;
  const when = `${made.toISOString().slice(0, 19)}Z`, T = "application/vnd.openxmlformats-officedocument.wordprocessingml", rel = (id, kind, to, out) => `<Relationship Id="${id}" Type="${NS}/officeDocument/2006/relationships/${kind}" Target="${xml(to)}"${out ? ' TargetMode="External"' : ""}/>`;
  const settings = `${X}<w:settings xmlns:w="${W}" xmlns:m="${NS}/officeDocument/2006/math"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/><w:compatSetting w:name="overrideTableStyleFontSizeAndJustification" w:uri="http://schemas.microsoft.com/office/word" w:val="1"/><w:compatSetting w:name="enableOpenTypeFeatures" w:uri="http://schemas.microsoft.com/office/word" w:val="1"/><w:compatSetting w:name="doNotFlipMirrorIndents" w:uri="http://schemas.microsoft.com/office/word" w:val="1"/></w:compat><m:mathPr><m:mathFont m:val="Cambria Math"/><m:brkBin m:val="before"/><m:brkBinSub m:val="--"/><m:smallFrac m:val="0"/><m:dispDef/><m:lMargin m:val="0"/><m:rMargin m:val="0"/><m:defJc m:val="centerGroup"/><m:wrapIndent m:val="1440"/><m:intLim m:val="subSup"/><m:naryLim m:val="undOvr"/></m:mathPr><w:themeFontLang w:val="${xml(speak)}"/><w:decimalSymbol w:val="."/><w:listSeparator w:val=","/></w:settings>`;
  const files = {
    "[Content_Types].xml": `${X}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${T}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${T}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${T}.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="${T}.settings+xml"/>${numbers ? `<Override PartName="/word/footer1.xml" ContentType="${T}.footer+xml"/>` : ""}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": `${X}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${NS}/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    "docProps/core.xml": `${X}<cp:coreProperties xmlns:cp="${NS}/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(doc.title || "")}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${when}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${when}</dcterms:modified></cp:coreProperties>`,
    "word/_rels/document.xml.rels": `${X}<Relationships xmlns="${NS}/package/2006/relationships">${rel("rId1", "styles", "styles.xml")}${rel("rId2", "numbering", "numbering.xml")}${rel("rId3", "settings", "settings.xml")}${numbers ? rel("rId4", "footer", "footer1.xml") : ""}${links.map((u, i) => rel(`rId${101 + i}`, "hyperlink", u, true)).join("")}</Relationships>`,
    "word/styles.xml": styles, "word/numbering.xml": numbering, "word/settings.xml": settings,
    "word/document.xml": `${X}<w:document xmlns:w="${W}" xmlns:r="${NS}/officeDocument/2006/relationships" xmlns:m="${NS}/officeDocument/2006/math" xmlns:mc="${NS}/markup-compatibility/2006" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" mc:Ignorable="w14"><w:body>${body}<w:sectPr>${numbers ? '<w:footerReference w:type="default" r:id="rId4"/>' : ""}<w:pgSz w:w="${tw(PW)}" w:h="${tw(PH)}"/><w:pgMar w:top="${tw(M)}" w:right="${tw(M)}" w:bottom="${tw(M)}" w:left="${tw(M)}" w:header="708" w:footer="600" w:gutter="0"/><w:cols w:space="720"/></w:sectPr></w:body></w:document>`,
  };
  if (numbers) files["word/footer1.xml"] = `${X}<w:ftr xmlns:w="${W}"><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  return zip(files);
}
export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
