// A document (doc.js) set on pages. The same marks are drawn on the screen (draw) and written into a PDF (pdf.js), so the
// page you see is the page you save. word.js takes its sizes from LOOK, so a Word file looks like it, too.
//
//   mark: { f, z, x, y, s, c, sx, sy }  words    { x, y, w, h, c }  an area    { x, y, x2, y2, w, c }  a line    { pic, x, y, w, h }  a picture
//         { d: [["M", x, y], ["L", x, y], ["C", x1, y1, x2, y2, x, y], ["Z"]], c }  a shape; with `pen` its outline, that wide; `dash`
//         every mark may have `a`, how solid it is (0 to 1), and an area or a shape a `g` in place of c: a run of colours,
//         { x, y, x2, y2, at: [[0, colour], [1, colour]] } from one point to another or { x, y, r, at } outwards from one

import { behind } from "./older.js";
import { read } from "./tex.js";
const AFTER_SIGN = behind(String.raw`(?<=[/\\?&=_.,;:)\]-])(?=[^\s/\\?&=_.,;:)\]-])`), AFTER_DASH = behind(String.raw`(?<=[\p{L}\d][-–—/])(?=\p{L})`, "u");

export const LOOK = {
  z: 11, lead: 1.32, after: 8, margin: 72, ink: "#1d1d1f", soft: "#5f6368", line: "#c9ccd1", shade: "#f1f3f4", code: "#f6f7f8", link: "#0b57d0",
  h: [null, { z: 20, before: 18, after: 7 }, { z: 15, before: 16, after: 5 }, { z: 12.5, before: 13, after: 4 }, { z: 11, before: 11, after: 3 }],
  mono: 9.5, cell: 10, step: 20,
};
export const PAGES = { letter: [612, 792], a4: [595.28, 841.89] };
/** What the country the browser is set to prints on */
export const pageFor = (lang = globalThis.navigator ? navigator.language : "en-US") => (/-(?:US|CA|MX|PH|CL|CO|CR|GT|PA|DO|VE|PR)\b/i.test(lang) || /^en$/i.test(lang) ? "letter" : "a4");

const seg = globalThis.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null, signs = (s) => (seg ? [...seg.segment(s)].map((x) => x.segment) : [...s]);
const PIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\ufe0f/u, SIMPLE = /^[\x20-\x7e\u00a0-\u024f\u0370-\u04ff\u2010-\u2027\u2030-\u205e\u20a0-\u20bf]*$/;

// ------------------------------------------------------------ equations, as TeX sets them: small boxes put together
const AXIS = 0.258, RULE = 0.058, MU = 1 / 18;
const RANGE = { i: [0x1d434, 0x1d44e], b: [0x1d400, 0x1d41a, 0x1d7ce], bi: [0x1d468, 0x1d482, 0x1d7ce], bb: [0x1d538, 0x1d552, 0x1d7d8], cal: [0x1d49c, 0x1d4b6], frak: [0x1d504, 0x1d51e], sf: [0x1d5a0, 0x1d5ba, 0x1d7e2], tt: [0x1d670, 0x1d68a, 0x1d7f6] };
const ODD = { "i:h": "ℎ", "bb:C": "ℂ", "bb:H": "ℍ", "bb:N": "ℕ", "bb:P": "ℙ", "bb:Q": "ℚ", "bb:R": "ℝ", "bb:Z": "ℤ", "cal:B": "ℬ", "cal:E": "ℰ", "cal:F": "ℱ", "cal:H": "ℋ", "cal:I": "ℐ", "cal:L": "ℒ", "cal:M": "ℳ", "cal:R": "ℛ", "cal:e": "ℯ", "cal:g": "ℊ", "cal:o": "ℴ", "frak:C": "ℭ", "frak:H": "ℌ", "frak:I": "ℑ", "frak:R": "ℜ", "frak:Z": "ℨ" };
const GREEK = { i: 0x1d6fc, "": 0x1d6fc, b: 0x1d6c2, bi: 0x1d736 }, GREEKUP = { b: 0x1d6a8, bi: 0x1d71c }, TAIL = "∂ϵϑϰϕϱϖ";
/** The sign of the maths font for a letter in a style: x in italics is a sign of its own */
function face(ch, v = "") {
  const c = ch.codePointAt(0), st = v || "i";
  if (st === "p") return ch;
  if (ODD[`${st}:${ch}`]) return ODD[`${st}:${ch}`];
  const r = RANGE[st];
  if (r && c >= 65 && c <= 90) return String.fromCodePoint(r[0] + c - 65);
  if (r && c >= 97 && c <= 122) return String.fromCodePoint(r[1] + c - 97);
  if (r && r[2] && c >= 48 && c <= 57) return String.fromCodePoint(r[2] + c - 48);
  if (GREEK[v] && c >= 0x3b1 && c <= 0x3c9) return String.fromCodePoint(GREEK[v] + c - 0x3b1);
  if (GREEK[v] && TAIL.includes(ch) && ch !== "∂") return String.fromCodePoint(GREEK[v] + 25 + TAIL.indexOf(ch));
  if (GREEKUP[v] && c >= 0x391 && c <= 0x3a9) return String.fromCodePoint(GREEKUP[v] + c - 0x391);
  return ch;
}
const SPACE = { ord: { op: 3, bin: 4, rel: 5, inner: 3 }, op: { ord: 3, op: 3, rel: 5, inner: 3 }, bin: { ord: 4, op: 4, open: 4, inner: 4 }, rel: { ord: 5, op: 5, open: 5, inner: 5 }, close: { op: 3, bin: 4, rel: 5, inner: 3 }, punct: { ord: 3, op: 3, rel: 3, open: 3, close: 3, punct: 3, inner: 3 }, inner: { ord: 3, op: 3, bin: 4, rel: 5, open: 3, punct: 3, inner: 3 }, open: {} };
const clsOf = (n) => { const c = n.cls || (n.k === "script" ? clsOf(n.a) : n.k === "frac" || n.k === "fence" ? "inner" : "ord"); return c === "big" ? "op" : c; };
const move = (b, x, y) => b.o.map((m) => ({ ...m, x: m.x + x, y: m.y + y, ...(m.x2 != null ? { x2: m.x2 + x, y2: m.y2 + y } : {}) }));

export function equation(tex, z, show, F, ink = LOOK.ink) {
  const f = F.m, blank = () => ({ w: 0, a: 0, d: 0, o: [] });
  /** Signs of one font in a row; y counts down from the line they stand on */
  function put(s, size, font = f, k = font.key) {
    let w = 0, a = 0, d = 0, o = [], rest = "";
    const flush = () => { if (rest) { o.push({ f: k, z: size, x: w - font.width(rest) * size, y: 0, s: rest, c: ink }); rest = ""; } };
    for (const ch of s) {
      const g = font.gid(ch);
      if (!g && font === f && F.r.gid(ch)) { flush(); o.push({ f: "r", z: size, x: w, y: 0, s: ch, c: ink }); w += F.r.width(ch) * size; a = Math.max(a, 0.7 * size); continue; }
      const b = font.box(g); rest += ch; w += font.adv(g) * size; a = Math.max(a, b[3] * size); d = Math.max(d, -b[1] * size);
    }
    flush();
    return { w, a, d, o };
  }
  /** One sign drawn taller (or wider) than it is, its middle on the axis */
  function tall(ch, size, h, mid = AXIS * size) {
    const g = f.gid(ch); if (!g) return put(ch, size);
    const b = f.box(g), own = (b[3] - b[1]) * size, sy = Math.max(1, h / own), k = Math.min(1.35, 1 + (sy - 1) * 0.12), high = own * sy, y = high / 2 - mid + b[1] * size * sy;
    return { w: f.adv(g) * size * k, a: high / 2 + mid, d: Math.max(0, high / 2 - mid), o: [{ f: "m", z: size, x: 0, y, s: ch, c: ink, sx: k, sy }] };
  }
  const SMALL = [1, 1, 0.71, 0.55];
  /** lv: 0 on a line of its own, 1 in the text, 2 and 3 in scripts */
  function lay(n, lv, base = z) {
    if (!n) return blank();
    const s = base * SMALL[Math.min(3, lv)], down = (x, l = Math.min(3, Math.max(2, lv + 1))) => lay(x, l, base);
    switch (n.k) {
      case "row": {
        let x = 0, a = 0, d = 0, o = [], prev = null;
        const kids = n.a.filter((k) => k), cl = kids.map(clsOf);
        kids.forEach((k, i) => { if (cl[i] !== "bin") return; const p = kids[i - 1] && (kids[i - 1].k === "gap" ? cl[i - 2] : cl[i - 1]), q = cl[i + 1]; if (!p || /^(?:bin|op|rel|open|punct)$/.test(p) || !q || /^(?:rel|close|punct)$/.test(q)) cl[i] = "ord"; });
        kids.forEach((k, i) => {
          if (k.k === "gap") { x += k.w * s; return; }
          const b = lay(k, lv, base), sp = prev ? (SPACE[prev] || {})[cl[i]] || 0 : 0; x += (lv > 1 && sp !== 3 ? 0 : lv > 1 && cl[i] !== "op" && prev !== "op" ? 0 : sp) * MU * s;
          o.push(...move(b, x, 0)); x += b.w; a = Math.max(a, b.a); d = Math.max(d, b.d); prev = cl[i];
        });
        return { w: x, a, d, o };
      }
      case "gap": return { w: n.w * s, a: 0, d: 0, o: [] };
      case "text": return put(n.t.replace(/ /g, "\u00a0"), s, n.v === "b" ? F.b : n.v === "i" ? F.i : f);
      case "sign": {
        if (n.tall) return tall(n.t, s, n.tall * base);
        if (n.cls === "big") {
          const int = /[∫∬∭⨌∮∯∰]/.test(n.t), g = f.gid(n.t); if (!g) return put(n.t, s);
          const b = f.box(g), own = (b[3] - b[1]) * s, k = (lv ? (int ? 1.25 : 1.05) : int ? 2.1 : 1.4) * s / own, size = s * Math.max(1, k), h = (b[3] - b[1]) * size, y = h / 2 - AXIS * s + b[1] * size;
          return { w: f.adv(g) * size, a: h / 2 + AXIS * s, d: h / 2 - AXIS * s, o: [{ f: "m", z: size, x: 0, y, s: n.t, c: ink }], lean: int ? 0.18 * size : 0 };
        }
        if (n.cls === "op") return put(n.t.replace(/ /g, "\u2009"), s);
        return put([...n.t].map((c) => face(c, n.v)).join(""), s);
      }
      case "frac": {
        const inside = lv || !show ? Math.max(1, lv) + (n.big ? 0 : 1) : 1, l = lv === 0 || n.big ? 1 : inside, up = lay(n.a, l, lv === 0 || n.big ? base : base * (lv === 1 ? 1.06 : 1)), dn = lay(n.b, l, lv === 0 || n.big ? base : base * (lv === 1 ? 1.06 : 1));
        const r = n.bar ? RULE * s : 0, gap = (lv === 0 || n.big ? 0.2 : 0.11) * s + (n.bar ? 0 : 0.06 * s), w = Math.max(up.w, dn.w) + (n.bar ? 0.16 * s : 0), ax = AXIS * s, side = n.bar ? 0.08 * s : 0;
        const yu = -(ax + r / 2 + gap + up.d), yd = -ax + r / 2 + gap + Math.max(dn.a, 0.55 * s);
        return { w: w + 2 * side, a: -yu + up.a, d: yd + dn.d, o: [...move(up, side + (w - up.w) / 2, yu), ...move(dn, side + (w - dn.w) / 2, yd), ...(n.bar ? [{ x: side, y: -ax - r / 2, w, h: r, c: ink }] : [])] };
      }
      case "root": {
        const b = lay(n.a, lv, base), r = RULE * s, gap = (lv ? 0.08 : 0.13) * s, h = Math.max(b.a + b.d, 0.75 * s) + gap + r, g = f.gid("√"), k = f.box(g), own = (k[3] - k[1]) * s, sy = Math.max(0.9, (h + 0.02 * s) / own), top = Math.max(b.a, 0.72 * s) + gap + r;
        const sw = Math.min(1.25, Math.max(1, 1 + (sy - 1) * 0.15)), left = k[2] * s * sw, deg = n.n ? lay(n.n, 3, base) : null, push = deg ? Math.max(0, deg.w - left * 0.52) : 0;
        return { w: push + left + b.w + 0.08 * s, a: top + 0.04 * s, d: Math.max(b.d, h - top), o: [{ f: "m", z: s, x: push, y: -top + k[3] * s * sy, s: "√", c: ink, sx: sw, sy }, { x: push + left - 0.02 * s, y: -top, w: b.w + 0.1 * s, h: r, c: ink }, ...(deg ? move(deg, Math.max(0, left * 0.52 - deg.w), -top + h * 0.45) : []), ...move(b, push + left + 0.03 * s, 0)] };
      }
      case "script": {
        const b = lay(n.a, n.arrow ? Math.max(1, lv) : lv, base), up = n.up ? down(n.up) : null, dn = n.dn ? down(n.dn) : null, small = z * SMALL[Math.min(3, Math.max(2, lv + 1))];
        if (n.lim && (lv === 0 || n.arrow || n.a.k === "over" || (n.a.cls !== "big" && n.a.cls !== "op"))) {
          let arrow = b; if (n.arrow) { const need = Math.max(up ? up.w : 0, dn ? dn.w : 0) + 0.7 * s, k = Math.max(1, need / b.w); arrow = { ...b, w: b.w * k, o: b.o.map((m) => ({ ...m, sx: k })) }; }
          const w = Math.max(arrow.w, up ? up.w : 0, dn ? dn.w : 0), o = move(arrow, (w - arrow.w) / 2, 0); let a = arrow.a, d = arrow.d;
          if (up) { const y = -(arrow.a + 0.14 * s + up.d); o.push(...move(up, (w - up.w) / 2 + (arrow.lean || 0), y)); a = -y + up.a; }
          if (dn) { const y = arrow.d + 0.16 * s + Math.max(dn.a, 0.6 * small); o.push(...move(dn, (w - dn.w) / 2 - (arrow.lean || 0), y)); d = y + dn.d; }
          return { w, a, d, o };
        }
        const one = n.a.k === "sign" && !n.a.tall && n.a.cls !== "big", o = [...b.o]; let a = b.a, d = b.d, w = b.w, yu = 0, yd = 0;
        if (up) yu = Math.max((lv ? 0.35 : 0.4) * s, one ? 0 : b.a - 0.26 * s, up.d + 0.24 * s);
        if (dn) yd = Math.max((up ? 0.21 : 0.16) * s, one ? 0 : b.d + 0.12 * s, dn.a - 0.38 * s);
        if (up && dn) { const free = yu - up.d - (dn.a - yd); if (free < 0.14 * s) { const m = 0.14 * s - free; yu += m * 0.6; yd += m * 0.4; } }
        const it = n.a.k === "sign" && n.a.cls === "ord" && !n.a.v && /[A-Zfdlk]/.test(n.a.t) ? 0.05 * s : 0.02 * s, lean = b.lean || 0;
        if (up) { o.push(...move(up, b.w + it + lean * 0.3, -yu)); a = Math.max(a, yu + up.a); w = Math.max(w, b.w + it + lean * 0.3 + up.w); }
        if (dn) { o.push(...move(dn, b.w + 0.01 * s - lean, yd)); d = Math.max(d, yd + dn.d); w = Math.max(w, b.w - lean + dn.w); }
        return { w: w + 0.04 * s, a, d, o };
      }
      case "over": {
        const b = lay(n.a, lv, base), r = RULE * s, g = f.gid(n.c);
        if (n.c === "‾") return { ...b, a: b.a + 0.12 * s + r, o: [...b.o, { x: 0, y: -b.a - 0.12 * s, w: b.w, h: r, c: ink }] };
        if (n.c === "_") return { ...b, d: b.d + 0.12 * s + r, o: [...b.o, { x: 0, y: b.d + 0.1 * s, w: b.w, h: r, c: ink }] };
        if (!g) return n.under ? { ...b, d: b.d + 0.2 * s, o: [...b.o, { x: 0, y: b.d + 0.12 * s, w: b.w, h: r, c: ink }] } : { ...b, a: b.a + 0.2 * s, o: [...b.o, { x: 0, y: -b.a - 0.14 * s, w: b.w, h: r, c: ink }] };
        const k = f.box(g), kw = (k[2] - k[0]) * s, kh = (k[3] - k[1]) * s, sx = n.wide ? Math.max(1, (b.w * (/[⏞⏟⎴⎵⏜⏝⃗⃖⃡]/.test(n.c) ? 1 : 0.92)) / kw) : 1, x = (b.w - kw * sx) / 2 - k[0] * s * sx + (n.wide ? 0 : 0.05 * s), gap = 0.07 * s;
        const top = Math.max(b.a, 0.44 * s);
        return n.under ? { ...b, d: b.d + gap + kh, o: [...b.o, { f: "m", z: s, x, y: b.d + gap + k[3] * s, s: n.c, c: ink, sx, sy: 1 }] } : { ...b, a: top + gap + kh, o: [...b.o, { f: "m", z: s, x, y: -(top + gap) + k[1] * s, s: n.c, c: ink, sx, sy: 1 }] };
      }
      case "fence": {
        const kids = n.a.k === "row" ? n.a.a : [n.a], inside = kids.some((x) => x.mid) ? null : lay(n.a, lv, base), probe = inside || lay({ k: "row", a: kids.filter((x) => !x.mid) }, lv, base), ax = AXIS * s, half = Math.max(probe.a - ax, probe.d + ax, 0.42 * s), h = half * 2 * (half > 0.8 * s ? 0.97 : 1) + 0.06 * s;
        const b = inside || lay({ k: "row", a: kids.map((x) => (x.mid ? { ...x, tall: h / base } : x)) }, lv, base), l = n.l ? tall(n.l, s, h) : { ...blank(), w: 0.08 * s }, r = n.r ? tall(n.r, s, h) : { ...blank(), w: 0.08 * s };
        return { w: l.w + b.w + r.w, a: Math.max(l.a, b.a, r.a), d: Math.max(l.d, b.d, r.d), o: [...l.o, ...move(b, l.w, 0), ...move(r, l.w + b.w, 0)] };
      }
      case "grid": {
        const size = n.tight ? base * 0.75 : base, l = n.tight ? 1 : n.lined || n.al.length === 1 ? (lv === 0 ? 0 : lv) : Math.max(1, lv), z2 = size * SMALL[Math.min(3, l)], cells = n.rows.map((r) => n.al.map((_, k) => lay(r[k], l, size)));
        const wide = n.al.map((_, k) => Math.max(0, ...cells.map((r) => r[k].w))), gap = (k) => (k === n.al.length - 1 ? 0 : n.lined ? (k % 2 ? 1.6 * z2 : 0.28 * z2) : n.tight ? 0.4 * z2 : 1 * z2), rows = cells.map((r) => [Math.max(0.72 * z2, ...r.map((c) => c.a)), Math.max(0.26 * z2, ...r.map((c) => c.d))]), between = (n.tight ? 0.1 : n.lined ? 0.42 : 0.3) * z2;
        const h = rows.reduce((t, r) => t + r[0] + r[1], 0) + between * (rows.length - 1), top = h / 2 + AXIS * s, o = []; let y = -top;
        cells.forEach((r, i) => { y += rows[i][0]; let x = 0; r.forEach((c, k) => { o.push(...move(c, x + (n.al[k] === "l" ? 0 : n.al[k] === "r" ? wide[k] - c.w : (wide[k] - c.w) / 2), y)); x += wide[k] + gap(k); }); y += rows[i][1] + between; });
        const g = { w: wide.reduce((t, x, k) => t + x + gap(k), 0), a: top, d: h - top, o };
        if (n.l == null && n.r == null) return g;
        const L = n.l ? tall(n.l, s, h + 0.1 * s) : blank(), R = n.r ? tall(n.r, s, h + 0.1 * s) : blank(), pad = 0.14 * s;
        return { w: L.w + g.w + R.w + pad * (n.l ? 1 : 0) + pad * (n.r ? 1 : 0), a: Math.max(L.a, g.a), d: Math.max(L.d, g.d), o: [...L.o, ...move(g, L.w + (n.l ? pad : 0), 0), ...move(R, L.w + g.w + (n.l ? pad : 0) + (n.r ? pad : 0), 0)] };
      }
      case "box": { const b = lay(n.a, lv, base), p = 0.32 * s, r = RULE * s, w = b.w + 2 * p, a = b.a + p, d = b.d + p; return { w, a, d, o: [...move(b, p, 0), { x: 0, y: -a, w, h: r, c: ink }, { x: 0, y: d - r, w, h: r, c: ink }, { x: 0, y: -a, w: r, h: a + d, c: ink }, { x: w - r, y: -a, w: r, h: a + d, c: ink }] }; }
      case "cut": { const b = lay(n.a, lv, base); return { ...b, o: [...b.o, { x: 0, y: b.d, x2: b.w, y2: -b.a, w: RULE * s, c: ink }] }; }
      default: return blank();
    }
  }
  const tree = typeof tex === "string" ? read(tex, show) : tex;
  return { ...lay(tree, show ? 0 : 1), tree, lay: (n) => lay(n, show ? 0 : 1) };
}

// ------------------------------------------------------------ words into lines
// Letters our fonts do not have are set in the browser's own (only where F.w is given: the slides). Some join or change their shape:
// such a word is set as one. Chinese and Japanese may break after every sign, but no line begins with a comma or a small letter.
const RIGHT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, JOINED = /[\u0590-\u08ff\u0900-\u109f\u1780-\u18af\ufb1d-\ufdff\ufe70-\ufefc]/, NO_BLANKS = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/;
const HAN = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}", CLOSE = "、。，．！？：；）」』】〕〉》…‥・ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ％", OPEN = "（「『【〔〈《", SIGNS = new RegExp(`[${OPEN}]*[${HAN}ー々〆〇][${CLOSE}]*|[${OPEN}]+|[^${HAN}${OPEN}]+`, "gu"), IS_HAN = new RegExp(`[${HAN}]`, "u");
const pieces = (t) => (IS_HAN.test(t) ? t.match(SIGNS) || [t] : NO_BLANKS.test(t) && globalThis.Intl && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(t)].map((x) => x.segment) : null);
/** From left to right as it is seen: words of a line that runs to the left, where a name or a year keeps its own order */
const seen = (row) => { const out = []; let own = []; const turn = () => { let i = 0, j = own.length; while (i < j && own[i].gap) i++; while (j > i && own[j - 1].gap) j--; out.push(...own.slice(0, i), ...own.slice(i, j).reverse(), ...own.slice(j)); own = []; }; for (const t of [...row].reverse()) { if (!t.gap && t.o.some((m) => m.s && RIGHT.test(m.s))) { turn(); out.push(t); } else own.push(t); } turn(); return out; };
const toLeft = (list) => { let r = 0, l = 0; for (const t of list) for (const m of t.o || []) if (m.s) { r += (m.s.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length; l += (m.s.match(/[A-Za-z\u00c0-\u024f\u0370-\u052f]/g) || []).length; } return r > l; };
const fontOf = (r) => (r.c ? "c" : r.b && r.i ? "bi" : r.b ? "b" : r.i ? "i" : "r");
/** Words as marks that stand side by side: { w, a, d, o, gap } gap: a blank, where a line may end */
function atoms(runs, z, F, on = {}) {
  const out = [];
  for (const r of runs) {
    if (r.br) { out.push({ br: 1 }); continue; }
    const c = on.c || (r.href ? LOOK.link : LOOK.ink), k = fontOf(on.b ? { ...r, b: 1 } : r), size = z * (r.c ? 0.9 : 1) * (r.up || r.dn ? 0.68 : 1), dy = r.up ? -0.36 * z : r.dn ? 0.14 * z : 0;
    if (r.m != null) { for (const b of broken(r.m, z, F, c)) out.push({ ...b, tex: 1, join: b.join, eq: r.m, of: r }); continue; }
    for (const part of r.t.split(/( +|\n)/)) {
      if (!part) continue;
      if (part === "\n") { out.push({ br: 1 }); continue; }
      if (/^ +$/.test(part)) { const w = F[k].width(" ") * size * part.length; out.push({ gap: 1, w, a: 0, d: 0, o: [], href: r.href, under: r.u || r.href, bg: r.c, s: r.s, c, z: size }); continue; }
      // a long address or path may be broken after its marks
      const own = F.w && !SIMPLE.test(part) ? pieces(part) : null; let nth = 0;
      for (const word of own || (part.length > 28 ? part.split(AFTER_SIGN) : part.split(AFTER_DASH))) {
        const o = []; let w = 0, s = "", now = k;
        const flush = () => { if (s) { o.push({ f: now, z: size, x: w - F[now].width(s) * size, y: dy, s, c }); s = ""; } };
        if (SIMPLE.test(word) && [...word].every((x) => F[k].gid(x))) { s = word; w = F[k].width(word) * size; }
        else if (F.w && JOINED.test(word)) { now = /b/.test(k) ? "wb" : "w"; s = word; w = F[now].width(word) * size; }
        else for (const ch of signs(word)) {
          const can = F.w && !PIC.test(ch) && /^[\p{L}\p{M}\p{N}\p{P}]+$/u.test(ch) && ![k, "r", "m"].some((q) => F[q] && [...ch.normalize("NFC")].every((x) => F[q].gid(x))) ? (/b/.test(k) ? "wb" : "w") : [...ch].length === 1 && !PIC.test(ch) || /^[\p{L}\p{N}]\p{M}+$/u.test(ch) ? [k, "r", "m"].find((q) => F[q] && [...ch.normalize("NFC")].every((x) => F[q].gid(x))) : [...ch].length <= 2 && /^[✓✔✗✘☐☑☒★☆→←↑↓↔•●○■□▪▫◆◇©®™]\ufe0e?$/u.test(ch) ? ["r", "m"].find((q) => F[q] && F[q].gid(ch[0])) : null;
          if (can) { const t = [...ch.normalize("NFC")].filter((x) => x !== "\ufe0e" && x !== "\ufe0f").join(""); if (can !== now) { flush(); now = can; } s += t; w += F[can].width(t) * size; }
          else { flush(); const e = size * 1.24; o.push({ pic: ch, x: w + size * 0.02, y: dy - size * 0.98, w: e, h: e, c }); w += e + size * 0.04; }
        }
        flush();
        out.push({ w, a: 0.75 * size - dy, d: 0.25 * size + dy, o, href: r.href, under: r.u || r.href, bg: r.c, s: r.s, c, z: size, ...(own && nth++ ? { join: 1 } : {}) });
      }
    }
  }
  return out;
}
/** An equation inside a line may be broken after = and + */
function broken(tex, z, F, c) {
  const e = equation(tex, z, false, F, c), n = e.tree;
  if (n.k !== "row" || e.w < 60) return [e];
  const parts = [[]]; n.a.forEach((x, k) => { parts[parts.length - 1].push(x); if (/^(?:rel|bin)$/.test(clsOf(x)) && k && k < n.a.length - 1 && parts[parts.length - 1].length > 1) parts.push([]); });
  if (parts.length < 2) return [e];
  return parts.map((p, k) => { const last = p[p.length - 1], t = /^(?:rel|bin)$/.test(clsOf(last)), body = t ? p.slice(0, -1) : p, b = e.lay({ k: "row", a: [...body, ...(t ? [last, { k: "sign", t: "", cls: "ord" }] : [])] }); return { ...b, join: k > 0 }; });
}
/** Lines no wider than `wide`: [{ w, a, d, o, links }] */
function flow(list, wide, z, first = 0) {
  const lines = []; let row = [], x = first; const left = !!WIDTH.w && toLeft(list); if (left) lines.left = true;
  const close = (last) => {
    while (row.length && row[row.length - 1].gap) x -= row.pop().w;
    let at = lines.length ? 0 : first, a = 0.75 * z, d = 0.25 * z, o = [], links = [], deco = null;
    const end = () => { if (deco) { const y = deco.under ? 0.11 * z : 0; if (deco.under) o.push({ x: deco.x, y, w: at - deco.x, h: 0.055 * z, c: deco.c }); if (deco.s) o.push({ x: deco.x, y: -0.27 * z, w: at - deco.x, h: 0.055 * z, c: deco.c }); if (deco.bg) o.unshift({ x: deco.x - 1.6, y: -0.8 * z, w: at - deco.x + 3.2, h: 1.06 * z, c: LOOK.shade }); if (deco.href) links.push({ x: deco.x, y: -0.8 * z, w: at - deco.x, h: 1.1 * z, href: deco.href }); deco = null; } };
    if (left) row = seen(row);
    for (const t of row) {
      const same = deco && deco.href === t.href && !deco.under === !t.under && !deco.bg === !t.bg && !deco.s === !t.s && deco.c === t.c;
      if (!same) { end(); if (t.href || t.under || t.bg || t.s) deco = { x: at, href: t.href, under: t.under, bg: t.bg, s: t.s, c: t.c }; }
      if (t.eq != null) links.push({ x: at, y: -t.a, w: t.w, h: t.a + t.d, eq: t.eq, of: t.of });                // where a formula stands: it can be clicked there
      o.push(...move(t, at, 0)); a = Math.max(a, t.a); d = Math.max(d, t.d); at += t.w;
    }
    end();
    // signs that stand side by side are one word again
    if (WIDTH.w) for (let i = o.length - 1; i > 0; i--) { const p = o[i - 1], q = o[i]; if (/^wb?$/.test(q.f || "") && p.f === q.f && p.z === q.z && p.y === q.y && p.c === q.c && !JOINED.test(p.s + q.s) && Math.abs(p.x + WIDTH[p.f](p.s) * p.z - q.x) < .05) { p.s += q.s; o.splice(i, 1); } }
    lines.push({ w: at, a, d, o, links, last }); row = []; x = 0;
  };
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (t.br) { close(true); continue; }
    if (t.gap) { if (row.length) { row.push(t); x += t.w; } continue; }
    // what belongs together (a word and its comma) stays together
    let j = i, w = 0; while (j < list.length && !list[j].gap && !list[j].br && !(j > i && list[j].join)) w += list[j++].w;
    if (x + w > wide + 0.01 && row.length) close(false);
    if (w <= wide - x + 0.01) { for (; i < j; i++) { row.push(list[i]); x += list[i].w; } i--; continue; }
    for (; i < j; i++) {                                                   // longer than a whole line: broken where it has to be
      const u = list[i];
      if (x + u.w <= wide + 0.01) { row.push(u); x += u.w; continue; }
      if (row.length && u.w <= wide) { close(false); row.push(u); x += u.w; continue; }
      if (u.tex || !u.o.some((m) => m.s && m.s.length > 1)) { if (row.length) close(false); const k = Math.min(1, wide / u.w); row.push(k < 1 ? shrink(u, k) : u); x += u.w * k; continue; }
      for (const m of u.o) { const cs = m.pic ? [m] : [...m.s]; for (const ch of cs) { const one = m.pic ? { ...u, w: m.w, o: [{ ...m, x: 0 }] } : { ...u, w: 0, o: [{ ...m, x: 0, s: ch }] }; if (!m.pic) one.w = WIDTH[m.f](ch) * m.z; if (x + one.w > wide + 0.01 && row.length) close(false); const p = row[row.length - 1]; if (p && p.run === u && !m.pic && p.o.length && p.o[p.o.length - 1].f === m.f) { p.o[p.o.length - 1] = { ...p.o[p.o.length - 1], s: p.o[p.o.length - 1].s + ch }; p.w += one.w; } else row.push({ ...one, run: u }); x += one.w; } }
    }
    i--;
  }
  if (row.length || !lines.length) close(true); else if (lines.length) lines[lines.length - 1].last = true;
  return lines;
}
const WIDTH = {};
/** Words in lines, for other things set in the same letters (slides): [{ w, a, d, o, links, last }], y counts from the line they stand on */
export function linesOf(runs, z, wide, F, on) { for (const k of Object.keys(F)) WIDTH[k] = F[k].width; return flow(atoms(runs, z, F, on), wide, z); }
const shrink = (b, k) => ({ ...b, w: b.w * k, a: b.a * k, d: b.d * k, o: b.o.map((m) => ({ ...m, x: m.x * k, y: m.y * k, ...(m.z ? { z: m.z * k } : { w: m.w * k, ...(m.h != null ? { h: m.h * k } : {}) }), ...(m.x2 != null ? { x2: m.x2 * k, y2: m.y2 * k } : {}) })) });

/** How wide the columns of a table are, for a table as wide as the page */
export function columns(b, wide, z, F, pad = 6) {
  const all = [b.head, ...b.rows], n = b.al.length, low = Array(n).fill(18), high = Array(n).fill(18);
  all.forEach((r, i) => r.forEach((c, k) => {
    let w = 0, word = 0, line = 0;
    for (const t of atoms(c, z, F, i ? {} : { b: 1 })) { if (t.br) { high[k] = Math.max(high[k], line); line = 0; word = 0; continue; } line += t.w; if (t.gap) word = 0; else { word = t.join ? t.w : word + t.w; w = Math.max(w, word); } }
    high[k] = Math.max(high[k], line); low[k] = Math.max(low[k], Math.min(w, wide * 0.5));
  }));
  const room = wide - n * 2 * pad, sum = (a) => a.reduce((s, x) => s + x, 0), lo = sum(low), hi = sum(high);
  let w;
  if (hi <= room) { const more = room - hi; w = high.map((x) => x + (more * Math.sqrt(x)) / sum(high.map(Math.sqrt))); }
  else if (lo <= room) { const t = (room - lo) / (hi - lo); w = low.map((x, k) => x + (high[k] - x) * t); }
  else w = low.map((x) => (x * room) / lo);
  return { w: w.map((x) => x + 2 * pad), tight: lo > room ? room / lo : 1 };
}

/** The share of the letters that the page's own fonts cannot write (Japanese, Arabic, Hindi): then the browser has to print it */
const LATIN = /[\0-\u03ff\u1f00-\u2fff\u{1d400}-\u{1d7ff}]+/gu;      // what the maths font has: Latin, Greek, signs
export function missing(doc, F) {
  let all = 0, no = 0;
  const count = (rs) => { for (const r of rs || []) for (const c of r.t || (r.m && r.m.replace(LATIN, "")) || "") if (/\p{L}/u.test(c)) { all++; if (!F.r.gid(c)) no++; } };       // words inside a formula count, too
  for (const b of doc.blocks) { if (b.r) count(b.r); if (b.k === "math") count([{ m: b.t }]); if (b.k === "code") count([{ t: b.t }]); if (b.k === "table") [b.head, ...b.rows].forEach((r) => r.forEach(count)); }
  return all ? no / all : 0;
}
/** Has it equations, or signs only the maths font has? Then that font is loaded, too */
export const wantsMath = (doc) => { const at = (rs) => (rs || []).some((r) => r.m != null || /[\u2190-\u23ff\u2500-\u27bf\u2100-\u214f]/.test(r.t || "")); return doc.blocks.some((b) => b.k === "math" || (b.r && at(b.r)) || b.tick != null || (b.k === "table" && [b.head, ...b.rows].some((r) => r.some(at)))); };

/** The fonts (letters.js) a document needs, so that no other one is fetched */
export function needs(doc) {
  const f = new Set(["r"]), at = (rs, bold) => { for (const r of rs || []) f.add(r.m != null ? "m" : fontOf(bold ? { ...r, b: 1 } : r)); };
  for (const b of doc.blocks) { if (b.r) at(b.r, b.k === "h"); if (b.k === "code") f.add("c"); if (b.k === "who") f.add("b"); if (b.k === "table") [b.head, ...b.rows].forEach((r, i) => r.forEach((c) => at(c, !i))); }
  if (wantsMath(doc)) f.add("m"); return [...f];
}

// ------------------------------------------------------------ the pages
/** -> { w, h, end, pages: [{ marks, links }], heads: [{ t, n, page, y }] }. links: { x, y, w, h } with href, or with eq (a formula in LaTeX), of (which one) and show. size: letter, a4 or [wide, high]; end: where the last page's words stop */
export function paper(doc, F, { size = pageFor(), numbers = true, margin = LOOK.margin } = {}) {
  const [W, H] = PAGES[size] || size, M = margin, wide = W - 2 * M, bars = [], heads = []; for (const k of Object.keys(F)) WIDTH[k] = F[k].width;
  /** A strip of the page: h high, drawn from its own top left; before: air above it, but not at the top of a page */
  const bar = (b) => { bars.push({ h: 0, before: 0, o: [], links: [], ...b }); return bars[bars.length - 1]; };
  const strip = (l, x, lead, z, more = {}) => { const extra = Math.max(0, l.a - 0.75 * z) + Math.max(0, l.d - 0.25 * z), h = lead + extra + (extra ? 2 : 0), base = (lead - z) / 2 + 0.75 * z + Math.max(0, l.a - 0.75 * z) + (extra ? 1 : 0); return bar({ h, o: move(l, x, base), links: l.links.map((k) => ({ ...k, x: k.x + x, y: k.y + base })), ...more }); };
  const lines = (ls, x, lead, z, before, tie) => ls.forEach((l, i) => strip(l, x, lead, z, { before: i ? 0 : before, keep: tie || (ls.length > 1 && i === 0) || (ls.length > 2 && i === ls.length - 2) }));
  let space = 0, was = null;                                                // the air the last block asks for under it
  doc.blocks.forEach((b, at) => {
    const q = (b.q || 0) * 16, x0 = M + q + (b.in || 0) * LOOK.step, w = wide - q - (b.in || 0) * LOOK.step, from = bars.length, near = was && was.k === "li" && b.k === "li";
    const z = LOOK.z, lead = z * LOOK.lead;
    if (b.k === "h") {
      const s = LOOK.h[Math.min(4, b.n)], ls = flow(atoms(b.r, s.z, F, { b: 1 }), w, s.z);
      heads.push({ t: b.r.map((r) => r.t || "").join("").trim(), n: b.n, bar: bars.length });
      lines(ls, x0, s.z * 1.22, s.z, Math.max(space, was ? s.before : 0), true); space = s.after;
    } else if (b.k === "p") {
      const ls = flow(atoms(b.r, z, F, b.q ? { c: LOOK.soft } : {}), w, z), lead_in = /[:：]$/.test((b.r[b.r.length - 1] || {}).t || "") && doc.blocks[at + 1] && /^(?:li|table|code|math)$/.test(doc.blocks[at + 1].k);
      lines(ls, x0, lead, z, space, false); if (lead_in && bars.length) bars[bars.length - 1].keep = true; space = LOOK.after;
    } else if (b.k === "li") {
      const x = M + q + b.d * LOOK.step, pad = Math.max(LOOK.step, b.n != null ? F.r.width(`${b.n}.`) * z + 7 : 0), ls = flow(atoms(b.r, z, F, b.q ? { c: LOOK.soft } : {}), wide - q - b.d * LOOK.step - pad, z), i = bars.length;
      lines(ls, x + pad, lead, z, near && was.list !== b.list && !b.d && !was.d ? LOOK.after : near ? 3 : space, false);
      const y = (lead - z) / 2 + 0.75 * z + Math.max(0, ls[0].a - 0.75 * z) + (Math.max(0, ls[0].a - 0.75 * z) + Math.max(0, ls[0].d - 0.25 * z) ? 1 : 0);
      if (b.tick != null) { const s = 8.4, bx = x + 2, by = y - 8; bars[i].o.push({ x: bx, y: by, w: s, h: 0.8, c: LOOK.ink }, { x: bx, y: by + s, w: s + 0.8, h: 0.8, c: LOOK.ink }, { x: bx, y: by, w: 0.8, h: s, c: LOOK.ink }, { x: bx + s, y: by, w: 0.8, h: s, c: LOOK.ink }); if (b.tick) bars[i].o.push({ x: bx + 2, y: by + 4.6, x2: bx + 3.9, y2: by + 6.6, w: 1.2, c: LOOK.ink }, { x: bx + 3.7, y: by + 6.6, x2: bx + 7.2, y2: by + 2.2, w: 1.2, c: LOOK.ink }); }
      else if (b.n != null) { const t = `${b.n}.`; bars[i].o.push({ f: "r", z, x: x + pad - 6 - F.r.width(t) * z, y, s: t, c: LOOK.ink }); }
      else if (b.d % 3 === 0) bars[i].o.push({ f: "r", z: z * 1.05, x: x + pad - 13, y: y + 0.2, s: "•", c: LOOK.ink });
      else if (b.d % 3 === 1) bars[i].o.push({ x: x + pad - 12, y: y - 4.4, w: 3.8, h: 0.8, c: LOOK.ink }, { x: x + pad - 12, y: y - 1.4, w: 3.8, h: 0.8, c: LOOK.ink }, { x: x + pad - 12, y: y - 4.4, w: 0.8, h: 3.4, c: LOOK.ink }, { x: x + pad - 8.8, y: y - 4.4, w: 0.8, h: 3.8, c: LOOK.ink });
      else bars[i].o.push({ x: x + pad - 11.6, y: y - 4.2, w: 3.2, h: 3.2, c: LOOK.ink });
      space = LOOK.after;
    } else if (b.k === "code") {
      const s = LOOK.mono, one = F.c.width("0") * s, n = Math.max(8, Math.floor((w - 20) / one)), text = b.t.replace(/\t/g, "    ").split("\n").flatMap((l) => { const out = [], long = (a) => a.reduce((t, x) => t + (F.c.gid(x) ? 1 : 2.1), 0); let c = [...l]; const ind = Math.min(/^ */.exec(l)[0].length + 2, Math.floor(n / 2)); while (long(c) > n) { let most = 0, sum = 0; while (most < c.length && (sum += F.c.gid(c[most]) ? 1 : 2.1) <= n) most++; most = Math.max(most, ind + 1); let cut = most; for (let k = most; k > most * 0.6; k--) if (/[\s,;(){}[\]]/.test(c[k - 1])) { cut = k; break; } out.push(c.slice(0, cut).join("")); c = [..." ".repeat(ind), ...c.slice(cut)]; } out.push(c.join("")); return out; });
      text.forEach((l, i) => { const h = s * 1.42, top = i ? 0 : 8, end = i === text.length - 1 ? 8 : 0, o = [{ x: x0, y: 0, w, h: h + top + end + (end ? 0 : 0.4), c: LOOK.code }]; const put = atoms([{ t: l.replace(/ /g, "\u00a0"), c: 1 }], s / 0.9, F); let x = x0 + 10; for (const a of put) { o.push(...move(a, x, top + s)); x += a.w; } bar({ h: h + top + end, before: i ? 0 : space + 1, o, keep: (i === 0 && text.length > 1) || i === text.length - 2 }); });
      space = LOOK.after + 3;
    } else if (b.k === "math") {
      let e = equation(b.t, z * 1.05, true, F); const all = [];
      if (e.w > w && e.tree.k === "row") {                                  // too wide for the page: broken before = and +
        let part = [], width = 0;
        for (const n of e.tree.a) { const t = e.lay({ k: "row", a: [...part, n] }).w; if (t > w - (all.length ? 24 : 0) && part.length) { let k = part.length; while (k > 1 && !/^(?:rel|bin)$/.test(clsOf(part[k - 1]))) k--; if (k > 1) { all.push(part.slice(0, k - 1)); part = part.slice(k - 1); } else { all.push(part); part = []; } } part.push(n); width = t; }
        all.push(part);
      }
      const ls = all.length > 1 ? all.map((p) => e.lay({ k: "row", a: p })) : [e];
      ls.forEach((l, i) => { const k = Math.min(1, w / l.w), m = k < 1 ? shrink(l, k) : l, x = all.length > 1 ? x0 + (i ? 24 : 0) : x0 + (w - m.w) / 2; bar({ h: m.a + m.d + 6, before: i ? 0 : space + 1, o: move(m, x, m.a + 3), links: [{ x, y: 3, w: m.w, h: m.a + m.d, eq: b.t, of: b, show: true }], keep: i < ls.length - 1 }); });
      space = LOOK.after + 2;
    } else if (b.k === "table") {
      const tz = LOOK.cell, fit = columns(b, w, tz, F), s = tz * Math.max(0.72, Math.min(1, fit.tight)), cw = fit.w, pad = 6, tl = s * 1.3, all = [b.head, ...b.rows], id = at, headed = b.head.some((c) => c.length);
      all.forEach((r, i) => {
        if (!i && !headed) return;
        const cells = r.map((c, k) => flow(atoms(c, s, F, i ? {} : { b: 1 }), cw[k] - 2 * pad, s)), tall = (ls) => ls.reduce((t, l) => t + tl + Math.max(0, l.a - 0.75 * s) + Math.max(0, l.d - 0.25 * s), 0), h = Math.max(...cells.map(tall)) + 8.5, o = [], links = [];
        if (!i) o.push({ x: x0, y: 0, w: cw.reduce((t, x) => t + x, 0), h, c: LOOK.shade });
        let x = x0;
        cells.forEach((ls, k) => { let y = 4.2; for (const l of ls) { const up = Math.max(0, l.a - 0.75 * s), base = y + up + (tl - s) / 2 + 0.75 * s, lx = x + pad + (b.al[k] === "r" ? cw[k] - 2 * pad - l.w : b.al[k] === "c" ? (cw[k] - 2 * pad - l.w) / 2 : 0); o.push(...move(l, lx, base)); links.push(...l.links.map((q2) => ({ ...q2, x: q2.x + lx, y: q2.y + base }))); y += tl + up + Math.max(0, l.d - 0.25 * s); } o.push({ x, y: 0, w: 0.6, h, c: LOOK.line }); x += cw[k]; });
        o.push({ x, y: 0, w: 0.6, h: h + 0.6, c: LOOK.line }, { x: x0, y: 0, w: x - x0, h: 0.6, c: LOOK.line }, { x: x0, y: h, w: x - x0 + 0.6, h: 0.6, c: LOOK.line });
        bar({ h, before: i === (headed ? 0 : 1) ? space + 2 : 0, o, links, table: id, head: !i, keep: !i || (i === 1 && all.length > 2 && !headed) || i === all.length - 2 });
      });
      space = LOOK.after + 4;
    } else if (b.k === "hr") { bar({ h: 1, before: space + 5, o: [{ x: M, y: 0, w: wide, h: 0.8, c: LOOK.line }], thin: true }); space = LOOK.after + 6; }
    else if (b.k === "who") { strip(flow(atoms([{ t: b.t, b: 1 }], 10, F, { c: LOOK.soft }), w, 10)[0], x0, 14, 10, { before: was ? 16 : 0, keep: true }); space = 3; }
    if (b.q) for (let k = from; k < bars.length; k++) for (let n = 0; n < b.q; n++) bars[k].quote = Math.max(bars[k].quote || 0, n + 1);
    was = b;
  });
  // ---- onto the pages
  const pages = [], top = M, foot = H - M; let page = null, y = 0, headBar = null, lastQuote = 0;
  const fresh = () => { page = { marks: [], links: [] }; pages.push(page); y = top; };
  const place = (b, gap) => {
    y += gap;
    for (let n = 0; n < Math.min(b.quote || 0, 6); n++) page.marks.push({ x: M + n * 16 + 1, y: y - (gap && lastQuote > n ? gap : 0), w: 2.2, h: b.h + (gap && lastQuote > n ? gap : 0), c: LOOK.line });
    page.marks.push(...b.o.map((m) => ({ ...m, y: m.y + y, ...(m.y2 != null ? { y2: m.y2 + y } : {}) }))); page.links.push(...b.links.map((l) => ({ ...l, y: l.y + y })));
    b.at = [pages.length - 1, y]; y += b.h; lastQuote = b.quote || 0;
  };
  fresh();
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i], gap = y === top ? 0 : b.before; if (b.head) headBar = b;
    let need = gap + b.h; for (let k = i; bars[k].keep && bars[k + 1] && k < i + 6; k++) need += bars[k + 1].before + Math.min(bars[k + 1].h, 200);
    if (y + need > foot + 0.5 && y > top && (need < foot - top || y + gap + b.h > foot + 0.5)) {
      if (b.thin) { lastQuote = 0; continue; }                               // a line between two pages is not needed
      fresh(); lastQuote = 0; if (b.table != null && headBar && headBar.table === b.table && !b.head) place(headBar, 0);
      place(b, 0);
    } else place(b, gap);
  }
  const end = y;
  if (numbers && pages.length > 1) pages.forEach((p, k) => { const t = String(k + 1); p.marks.push({ f: "r", z: 9, x: (W - F.r.width(t) * 9) / 2, y: H - M / 2, s: t, c: LOOK.soft }); });
  return { w: W, h: H, end, pages, title: doc.title, heads: heads.map((h) => ({ t: h.t, n: h.n, page: bars[h.bar].at ? bars[h.bar].at[0] : 0, y: bars[h.bar].at ? bars[h.bar].at[1] : 0 })) };
}

// ------------------------------------------------------------ on the screen
const pics = new Map();
/** A sign our letters do not have (an emoji, a letter of another script), drawn by the browser: { w, h, data } */
export function picture(ch, c = LOOK.ink, px = 96) {
  const key = `${ch}|${c}`; if (pics.has(key)) return pics.get(key);
  const v = document.createElement("canvas"); v.width = v.height = px; const g = v.getContext("2d", { willReadFrequently: true });
  g.font = `${px * 0.79}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif`; g.textAlign = "center"; g.fillStyle = c;
  const m = g.measureText(ch), up = m.actualBoundingBoxAscent || px * 0.7, dn = m.actualBoundingBoxDescent || 0; g.fillText(ch, px / 2, PIC.test(ch) ? (px + up - dn) / 2 : px * 0.79);
  const p = { canvas: v, w: px, h: px, data: () => g.getImageData(0, 0, px, px).data }; pics.set(key, p); return p;
}
/** One page on a canvas; k: how many dots a point is */
const run = (g, r) => { const s = r.r != null ? g.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.r) : g.createLinearGradient(r.x, r.y, r.x2, r.y2); for (const [t, c] of r.at) s.addColorStop(t, c); return s; };
const walk = (g, d) => { g.beginPath(); for (const [c, ...n] of d) c === "M" ? g.moveTo(...n) : c === "L" ? g.lineTo(...n) : c === "C" ? g.bezierCurveTo(...n) : g.closePath(); };
/** The browser's own letters, for scripts ours do not have */
export const WEB = { w: `400 1px Calibri, Carlito, "Segoe UI", system-ui, sans-serif`, wb: `700 1px Calibri, Carlito, "Segoe UI", system-ui, sans-serif` };
const web = (g, m) => { g.font = WEB[m.f].replace("1px", `${m.z}px`); if ("direction" in g) g.direction = RIGHT.test(m.s) ? "rtl" : "ltr"; g.textAlign = "left"; };
/** How wide words are in the browser's own letters, as letters.js says it of ours */
export function webFonts() {
  const g = document.createElement("canvas").getContext("2d"), one = (f) => { const known = new Map(); return { gid: () => 1, width: (s) => { let w = known.get(s); if (w == null) { web(g, { f, z: 100, s }); if ("fontKerning" in g) g.fontKerning = "none"; w = g.measureText(s).width / 100; known.set(s, w); } return w; } }; };
  return { w: one("w"), wb: one("wb") };
}
/** Such words as a picture, for a PDF: { w, h, data, box } */
export function wordPicture(m, F, k = 4) {
  const wide = F[m.f].width(m.s) * m.z + m.z * .3, high = m.z * 1.7, c = document.createElement("canvas"); c.width = Math.ceil(wide * k); c.height = Math.ceil(high * k); const g = c.getContext("2d", { willReadFrequently: true });
  g.scale(k, k); if ("fontKerning" in g) g.fontKerning = "none"; web(g, m); g.textBaseline = "alphabetic"; g.fillStyle = m.c; g.fillText(m.s, m.z * .15, m.z * 1.2);
  return { w: c.width, h: c.height, data: () => g.getImageData(0, 0, c.width, c.height).data, box: { x: m.x - m.z * .15, y: m.y - m.z * 1.2, w: c.width / k, h: c.height / k } };
}
export function draw(page, W, H, canvas, k = 2) {
  canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
  const g = canvas.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); if ("fontKerning" in g) g.fontKerning = "none"; if ("textRendering" in g) g.textRendering = "geometricPrecision";      // letters where they belong, not on whole dots
  g.textBaseline = "alphabetic";
  for (const m of page.marks) {
    g.globalAlpha = m.a ?? 1;
    if (m.d) { walk(g, m.d); if (m.pen) { g.strokeStyle = m.c; g.lineWidth = m.pen; g.lineCap = g.lineJoin = "round"; g.setLineDash(m.dash || []); g.stroke(); g.setLineDash([]); } else { g.fillStyle = m.g ? run(g, m.g) : m.c; g.fill(); } continue; }
    if (m.g) { g.fillStyle = run(g, m.g); g.fillRect(m.x, m.y, m.w, m.h); continue; }
    if (m.pic) { g.drawImage(picture(m.pic, m.c).canvas, m.x, m.y, m.w, m.h); continue; }
    g.fillStyle = m.c;
    if (WEB[m.f]) { web(g, m); g.fillText(m.s, m.x, m.y); continue; }
    if (m.f) { g.font = `${m.z}px "paper-${m.f}"`; g.textAlign = "left"; if (("direction" in g)) g.direction = "ltr"; if (m.sx || m.sy) { g.save(); g.translate(m.x, m.y); g.scale(m.sx || 1, m.sy || 1); g.fillText(m.s, 0, 0); g.restore(); } else g.fillText(m.s, m.x, m.y); }
    else if (m.x2 != null) { g.strokeStyle = m.c; g.lineWidth = m.w; g.lineCap = "round"; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x2, m.y2); g.stroke(); }
    else g.fillRect(m.x, m.y, m.w, m.h);
  }
}
