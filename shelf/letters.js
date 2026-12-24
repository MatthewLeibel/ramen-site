// The letters a PDF (and the page you see before you save it) is set in: open fonts beside this file (paper/), read here so
// the width of every line is known. Carlito has the widths of Calibri, so a Word file breaks its lines at the same places;
// Gelasio (serif) has those of Georgia.

const FILES = { r: "text", b: "bold", i: "italic", bi: "bolditalic", c: "mono", m: "math", s: "serif" }, BASE = new URL("paper/", import.meta.url).href, had = {};
async function bytes(name) {
  const res = await fetch(`${BASE}${name}.ttf.gz`); if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const raw = new Uint8Array(await res.arrayBuffer());
  if (raw[0] !== 0x1f || raw[1] !== 0x8b) return raw;                      // a server that has unpacked it already
  return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
/** The fonts asked for, read and (in a browser) ready to draw with as "paper-r", "paper-b", ... */
export async function letters(names = ["r", "b", "i", "bi", "c"]) {
  await Promise.all(names.map((n) => (had[n] = had[n] || bytes(FILES[n]).then(async (b) => { const f = font(b, n); if (globalThis.FontFace && globalThis.document) { const face = new FontFace(`paper-${n}`, b); document.fonts.add(await face.load()); } return f; }))));
  const out = {}; for (const n of names) out[n] = await had[n]; return out;
}

/** A TrueType font: which sign has which glyph, how wide it is, where its ink is */
export function font(data, key = "r") {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength), T = {}, n = v.getUint16(4);
  for (let k = 0; k < n; k++) { const at = 12 + k * 16; T[String.fromCharCode(...data.subarray(at, at + 4))] = [v.getUint32(at + 8), v.getUint32(at + 12)]; }
  const em = v.getUint16(T.head[0] + 18), long = v.getInt16(T.head[0] + 50), hn = v.getUint16(T.hhea[0] + 34), count = v.getUint16(T.maxp[0] + 4), map = new Map();
  const cm = T.cmap[0], subs = v.getUint16(cm + 2); let best = null;
  for (let k = 0; k < subs; k++) { const at = cm + v.getUint32(cm + 8 + k * 8), f = v.getUint16(at); if (f === 12) best = [12, at]; else if (f === 4 && !(best && best[0] === 12)) best = [4, at]; }
  if (best[0] === 12) { const g = v.getUint32(best[1] + 12); for (let k = 0; k < g; k++) { const at = best[1] + 16 + k * 12, a = v.getUint32(at), z = v.getUint32(at + 4), s = v.getUint32(at + 8); for (let c = a; c <= z; c++) map.set(c, s + c - a); } }
  else {
    const at = best[1], sc = v.getUint16(at + 6) / 2, ends = at + 14, starts = ends + sc * 2 + 2, deltas = starts + sc * 2, ranges = deltas + sc * 2;
    for (let k = 0; k < sc; k++) for (let c = v.getUint16(starts + k * 2), z = v.getUint16(ends + k * 2), d = v.getInt16(deltas + k * 2), r = v.getUint16(ranges + k * 2), a = c; c <= z && c !== 0xffff; c++) { const g = r ? v.getUint16(ranges + k * 2 + r + (c - a) * 2) : c; if (g) map.set(c, r ? (g + d) & 0xffff : (c + d) & 0xffff); }
  }
  const loca = (g) => T.loca[0] + (long ? g * 4 : g * 2), at = (g) => (long ? v.getUint32(loca(g)) : v.getUint16(loca(g)) * 2);
  const self = {
    key, em, data, T, long, count, map,
    asc: v.getInt16(T.hhea[0] + 4) / em, desc: -v.getInt16(T.hhea[0] + 6) / em,
    gid: (c) => map.get(typeof c === "number" ? c : c.codePointAt(0)) || 0,
    adv: (g) => v.getUint16(T.hmtx[0] + Math.min(g, hn - 1) * 4) / em,
    /** left, bottom, right, top of its ink, in ems */
    box: (g) => { const a = at(g), z = at(g + 1); if (a === z) return [0, 0, 0, 0]; const o = T.glyf[0] + a; return [v.getInt16(o + 2) / em, v.getInt16(o + 4) / em, v.getInt16(o + 6) / em, v.getInt16(o + 8) / em]; },
    glyph: (g) => { const a = at(g), z = at(g + 1); return a === z ? new Uint8Array(0) : data.subarray(T.glyf[0] + a, T.glyf[0] + z); },
    width: (s) => { let w = 0; for (const c of s) w += self.adv(self.gid(c)); return w; },
  };
  return self;
}

/** The same font with only the glyphs that were used, for putting into a PDF. The numbers of the glyphs stay. */
export function cut(f, used) {
  const all = new Set([0, ...used]);
  for (const g of all) {                                                   // a glyph made of others (é = e + ´) brings them along
    const d = f.glyph(g); if (d.length < 10) continue;
    const v = new DataView(d.buffer, d.byteOffset, d.length); if (v.getInt16(0) >= 0) continue;
    for (let o = 10, more = true; more && o + 4 <= d.length;) { const fl = v.getUint16(o); all.add(v.getUint16(o + 2)); o += 4 + (fl & 1 ? 4 : 2) + (fl & 8 ? 2 : fl & 0x40 ? 4 : fl & 0x80 ? 8 : 0); more = !!(fl & 0x20); }
  }
  const top = Math.max(...all) + 1, loca = new DataView(new ArrayBuffer((f.count + 1) * 4)), parts = []; let at = 0;
  for (let g = 0; g < f.count; g++) { loca.setUint32(g * 4, at); if (g < top && all.has(g)) { const d = f.glyph(g), n = (d.length + 3) & ~3, p = new Uint8Array(n); p.set(d); parts.push(p); at += n; } }
  loca.setUint32(f.count * 4, at);
  const glyf = new Uint8Array(at); let o = 0; for (const p of parts) { glyf.set(p, o); o += p.length; }
  const head = f.data.slice(f.T.head[0], f.T.head[0] + f.T.head[1]); new DataView(head.buffer).setInt16(50, 1);
  const keep = { glyf, head, loca: new Uint8Array(loca.buffer) };
  for (const t of ["cmap", "cvt ", "fpgm", "hhea", "hmtx", "maxp", "prep"]) if (f.T[t] && t !== "cmap") keep[t] = f.data.subarray(f.T[t][0], f.T[t][0] + f.T[t][1]);
  const names = Object.keys(keep).sort(), n = names.length, size = names.reduce((s, t) => s + ((keep[t].length + 3) & ~3), 12 + n * 16), out = new Uint8Array(size), v = new DataView(out.buffer), p2 = 2 ** Math.floor(Math.log2(n));
  v.setUint32(0, 0x00010000); v.setUint16(4, n); v.setUint16(6, p2 * 16); v.setUint16(8, Math.log2(p2)); v.setUint16(10, n * 16 - p2 * 16);
  let pos = 12 + n * 16;
  names.forEach((t, k) => {
    const d = keep[t], h = 12 + k * 16; let sum = 0; out.set(d, pos);
    for (let i = pos; i < pos + ((d.length + 3) & ~3); i += 4) sum = (sum + v.getUint32(i)) >>> 0;
    for (let i = 0; i < 4; i++) out[h + i] = t.charCodeAt(i);
    v.setUint32(h + 4, sum); v.setUint32(h + 8, pos); v.setUint32(h + 12, d.length); pos += (d.length + 3) & ~3;
  });
  return out;
}
