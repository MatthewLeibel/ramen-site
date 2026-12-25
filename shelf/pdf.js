// The pages of paper.js as a PDF file: real words that can be marked, searched and copied, links that work, the headings as
// bookmarks, and only the letters that were used put into the file. Made in the browser; nothing is sent.

import { cut } from "./letters.js";
import { picture, wordPicture, WEB } from "./paper.js";

const enc = new TextEncoder(), n2 = (x) => String(Math.round(x * 100) / 100), hex4 = (n) => n.toString(16).padStart(4, "0");
const rgb = (c) => [1, 3, 5].map((i) => n2(parseInt(c.slice(i, i + 2), 16) / 255)).join(" ");
const utf16 = (s) => `<feff${Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join("")}>`;
async function pack(data) {
  if (!globalThis.CompressionStream) return null;
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
}
/** set: what paper() gave; F: the letters it was set in -> the bytes of the file */
export async function pdfOf(set, F, { title = set.title || "Document", made = new Date() } = {}) {
  const objs = [null], parts = [], add = (body) => objs.push(body) - 1, H = set.h, used = {}, pics = new Map();
  const stream = async (data, dict = "") => { const raw = typeof data === "string" ? enc.encode(data) : data, z = await pack(raw), d = z && z.length < raw.length ? z : raw; return { dict: `<< ${dict}${d === z ? "/Filter /FlateDecode " : ""}/Length ${d.length} >>`, data: d }; };
  const cat = add(null), tree = add(null), see = new Map(), runs = [], fontIds = {}, pageIds = set.pages.map(() => add(null));
  // ---- what stands on each page
  const bodies = set.pages.map((p) => {
    let out = "", color = "", font = "";
    const walk = (d) => d.map(([c, ...n]) => (c === "Z" ? "h" : `${n.map((v, i) => n2(i % 2 ? H - v : v)).join(" ")} ${{ M: "m", L: "l", C: "c" }[c]}`)).join(" "), solid = (a) => { if (a == null || a === 1) return ""; const k = n2(a); if (!see.has(k)) see.set(k, see.size); return `/G${see.get(k)} gs `; };
    for (const m of p.marks) {
      if (m.d || m.g) {
        const way = m.d ? walk(m.d) : `${n2(m.x)} ${n2(H - m.y - m.h)} ${n2(m.w)} ${n2(m.h)} re`;
        if (m.g) { runs.push(m.g); out += `q ${solid(m.a)}${way} W n /S${runs.length - 1} sh Q\n`; }
        else if (m.pen) out += `q ${solid(m.a)}${rgb(m.c)} RG ${n2(m.pen)} w 1 J 1 j ${m.dash ? `[${m.dash.map(n2).join(" ")}] 0 d ` : ""}${way} S Q\n`;
        else out += `q ${solid(m.a)}${rgb(m.c)} rg ${way} f Q\n`;
        continue;
      }
      if (m.a != null && m.a !== 1) { out += `q ${solid(m.a)}\n`; color = font = ""; }
      if (m.pic) { const key = `${m.pic}|${m.c}`; if (!pics.has(key)) pics.set(key, { n: pics.size, pic: m.pic, c: m.c }); out += `q ${n2(m.w)} 0 0 ${n2(m.h)} ${n2(m.x)} ${n2(H - m.y - m.h)} cm /P${pics.get(key).n} Do Q\n`; if (m.a != null && m.a !== 1) out += "Q\n"; continue; }
      if (WEB[m.f]) {                                                          // letters that are not ours to put into a file: a sharp picture of the words
        const key = `${m.f}|${m.z}|${m.s}|${m.c}`, im = pics.has(key) ? pics.get(key).im : wordPicture(m, F); if (!pics.has(key)) pics.set(key, { n: pics.size, im }); const b = { x: m.x - m.z * .15, y: m.y - m.z * 1.2, w: im.box.w, h: im.box.h };
        out += `q ${n2(b.w)} 0 0 ${n2(b.h)} ${n2(b.x)} ${n2(H - b.y - b.h)} cm /P${pics.get(key).n} Do Q\n`; if (m.a != null && m.a !== 1) out += "Q\n"; continue;
      }
      const c = rgb(m.c);
      if (m.f) {
        const f = F[m.f], set_ = (used[m.f] = used[m.f] || new Map()); let s = "";
        for (const ch of m.s) { const g = f.gid(ch); set_.set(g, ch); s += hex4(g); }
        if (c !== color) { out += `${c} rg\n`; color = c; }
        const ft = `/F${m.f} ${n2(m.z)} Tf`; out += `BT ${ft === font ? "" : `${ft} `}${m.sx || m.sy ? `${n2(m.sx || 1)} 0 0 ${n2(m.sy || 1)}` : "1 0 0 1"} ${n2(m.x)} ${n2(H - m.y)} Tm <${s}> Tj ET\n`; font = ft;
      } else if (m.x2 != null) out += `q ${c} RG ${n2(m.w)} w 1 J ${n2(m.x)} ${n2(H - m.y)} m ${n2(m.x2)} ${n2(H - m.y2)} l S Q\n`;
      else { if (c !== color) { out += `${c} rg\n`; color = c; } out += `${n2(m.x)} ${n2(H - m.y - m.h)} ${n2(m.w)} ${n2(m.h)} re f\n`; }
      if (m.a != null && m.a !== 1) { out += "Q\n"; color = font = ""; }
    }
    return out;
  });
  // ---- the letters
  for (const [k, map] of Object.entries(used)) {
    const f = F[k], gs = [...map.keys()].sort((a, b) => a - b), name = `${"ABCDEFGHIJKLMNOPQRSTUVWXYZ"[k.charCodeAt(0) % 26]}AMENP+${{ r: "Carlito", b: "Carlito-Bold", i: "Carlito-Italic", bi: "Carlito-BoldItalic", c: "JetBrainsMono", m: "STIXTwoMath", s: "Gelasio-Bold" }[k]}`, w = (g) => Math.round(f.adv(g) * 1000);
    const file = add(await stream(cut(f, gs), `/Length1 ${cut(f, gs).length} `));
    const desc = add(`<< /Type /FontDescriptor /FontName /${name} /Flags ${k === "c" ? 5 : k === "i" || k === "bi" ? 68 : 4} /FontBBox [-300 -400 2000 1200] /ItalicAngle ${k === "i" || k === "bi" ? -8 : 0} /Ascent ${Math.round(f.asc * 1000)} /Descent ${-Math.round(f.desc * 1000)} /CapHeight 640 /StemV ${k === "b" || k === "bi" || k === "s" ? 130 : 80} /FontFile2 ${file} 0 R >>`);
    const cid = add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /DW 500 /W [${gs.map((g) => `${g} [${w(g)}]`).join(" ")}] /CIDToGIDMap /Identity >>`);
    const lines = gs.map((g) => { const s = map.get(g); return `<${hex4(g)}> <${Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join("")}>`; }), blocks = []; for (let i = 0; i < lines.length; i += 100) blocks.push(`${Math.min(100, lines.length - i)} beginbfchar\n${lines.slice(i, i + 100).join("\n")}\nendbfchar`);
    const uni = add(await stream(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n${blocks.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`));
    fontIds[k] = add(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${uni} 0 R >>`);
  }
  // ---- emoji, as small pictures with a clear ground
  for (const p of pics.values()) {
    const im = p.im || picture(p.pic, p.c), d = im.data(), n = im.w * im.h, rgbs = new Uint8Array(n * 3), a = new Uint8Array(n);
    for (let i = 0; i < n; i++) { rgbs[i * 3] = d[i * 4]; rgbs[i * 3 + 1] = d[i * 4 + 1]; rgbs[i * 3 + 2] = d[i * 4 + 2]; a[i] = d[i * 4 + 3]; }
    const mask = add(await stream(a, `/Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceGray /BitsPerComponent 8 `));
    p.id = add(await stream(rgbs, `/Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${mask} 0 R `));
  }
  // ---- colours that run into one another, and what one can see through
  const tint = (c) => `[${rgb(c)}]`, step = (a, b) => `<< /FunctionType 2 /Domain [0 1] /C0 ${tint(a)} /C1 ${tint(b)} /N 1 >>`;
  const shades = runs.map((r) => { const at = r.at, f = at.length === 2 ? step(at[0][1], at[1][1]) : `<< /FunctionType 3 /Domain [0 1] /Functions [${at.slice(1).map((s, i) => step(at[i][1], s[1])).join(" ")}] /Bounds [${at.slice(1, -1).map((s) => n2(s[0])).join(" ")}] /Encode [${at.slice(1).map(() => "0 1").join(" ")}] >>`; return add(`<< /ShadingType ${r.r != null ? 3 : 2} /ColorSpace /DeviceRGB /Extend [true true] /Coords [${(r.r != null ? [r.x, H - r.y, 0, r.x, H - r.y, r.r] : [r.x, H - r.y, r.x2, H - r.y2]).map(n2).join(" ")}] /Function ${f} >>`); });
  const extra = `${see.size ? ` /ExtGState << ${[...see].map(([a, k]) => `/G${k} << /ca ${a} /CA ${a} >>`).join(" ")} >>` : ""}${shades.length ? ` /Shading << ${shades.map((id, k) => `/S${k} ${id} 0 R`).join(" ")} >>` : ""}`;
  const res = add(`<< /Font << ${Object.entries(fontIds).map(([k, id]) => `/F${k} ${id} 0 R`).join(" ")} >>${pics.size ? ` /XObject << ${[...pics.values()].map((p) => `/P${p.n} ${p.id} 0 R`).join(" ")} >>` : ""}${extra} >>`);
  for (let i = 0; i < set.pages.length; i++) {
    const body = add(await stream(bodies[i])), links = set.pages[i].links.filter((l) => l.href).map((l) => add(`<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${n2(l.x)} ${n2(H - l.y - l.h)} ${n2(l.x + l.w)} ${n2(H - l.y)}] /A << /S /URI /URI (${encodeURI(decodeSafe(l.href)).replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7e]/g, "")}) >> >>`));
    objs[pageIds[i]] = `<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${n2(set.w)} ${n2(H)}] /Resources ${res} 0 R /Contents ${body} 0 R${links.length ? ` /Annots [${links.map((k) => `${k} 0 R`).join(" ")}]` : ""} >>`;
  }
  objs[tree] = `<< /Type /Pages /Kids [${pageIds.map((k) => `${k} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  // ---- the headings beside the page, one under the other
  let marks = "";
  if (set.heads.length > 1) {
    const root = add(null), nodes = set.heads.map((h) => ({ ...h, id: add(null), kids: [] })), top = { id: root, kids: [], n: 0 }, stack = [top];
    for (const h of nodes) { while (stack.length > 1 && stack[stack.length - 1].n >= h.n) stack.pop(); h.up = stack[stack.length - 1]; h.up.kids.push(h); stack.push(h); }
    const count = (h) => h.kids.reduce((s, k) => s + 1 + count(k), 0);
    for (const h of nodes) { const at = h.up.kids.indexOf(h), prev = h.up.kids[at - 1], next = h.up.kids[at + 1]; objs[h.id] = `<< /Title ${utf16(h.t.slice(0, 200) || "-")} /Parent ${h.up.id} 0 R${prev ? ` /Prev ${prev.id} 0 R` : ""}${next ? ` /Next ${next.id} 0 R` : ""}${h.kids.length ? ` /First ${h.kids[0].id} 0 R /Last ${h.kids[h.kids.length - 1].id} 0 R /Count ${count(h)}` : ""} /Dest [${pageIds[h.page]} 0 R /XYZ null ${n2(H - h.y + 8)} null] >>`; }
    objs[root] = `<< /Type /Outlines /First ${top.kids[0].id} 0 R /Last ${top.kids[top.kids.length - 1].id} 0 R /Count ${count(top)} >>`; marks = ` /Outlines ${root} 0 R`;
  }
  objs[cat] = `<< /Type /Catalog /Pages ${tree} 0 R${marks} /ViewerPreferences << /DisplayDocTitle true >> >>`;
  const p2 = (n) => String(n).padStart(2, "0"), info = add(`<< /Title ${utf16(title)} /Producer (getramenai.com) /CreationDate (D:${made.getUTCFullYear()}${p2(made.getUTCMonth() + 1)}${p2(made.getUTCDate())}${p2(made.getUTCHours())}${p2(made.getUTCMinutes())}${p2(made.getUTCSeconds())}Z) >>`);
  // ---- all of it one after the other, with the list of where each piece begins
  let at = 0; const put = (d) => { const b = typeof d === "string" ? enc.encode(d) : d; parts.push(b); at += b.length; }, where = [];
  put("%PDF-1.7\n"); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  for (let i = 1; i < objs.length; i++) { where[i] = at; const o = objs[i]; if (typeof o === "string") put(`${i} 0 obj\n${o}\nendobj\n`); else { put(`${i} 0 obj\n${o.dict}\nstream\n`); put(o.data); put("\nendstream\nendobj\n"); } }
  const start = at;
  put(`xref\n0 ${objs.length}\n0000000000 65535 f \n${where.slice(1).map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  const out = new Uint8Array(at); let o = 0; for (const b of parts) { out.set(b, o); o += b.length; } return out;
}
const decodeSafe = (u) => { try { return decodeURI(u); } catch { return u; } };
