// Slides (slides.js) in a look: where everything stands, how large the words are, which shapes go with them. The result is one list
// of objects for each slide. marksOf() turns it into what paper.js draws and pdf.js writes; pptx.js writes the same objects as
// PowerPoint's own text boxes, shapes and tables, so the file is what was seen and every part of it can be changed.
//
//   object: { s: "rect" | "round" | "oval" | "path" | "text" | "line" | "table" | "group", x, y, w, h, fill, line, ps, ph, ... }
//   para:   { r: [runs], z, b, c, al, lead, before, bul: { k, c, n }, ind, f: "head" | "mono" }
// A colour is a name of the look ("ink", "a1", ...), so a file can be given other colours in PowerPoint.

import { linesOf, LOOK } from "./paper.js";
import { str, said, stat, thin } from "./slides.js";

export const W = 960, H = 540;
const M = 60, TOP = 138, END = 484;

// ------------------------------------------------------------ the looks
export const LOOKS = {
  night: { name: "Night", dark: true, c: { bg: "#0f1330", ink: "#ffffff", soft: "#a9b0d8", card: "#1b2150", a1: "#ffa24a", a2: "#ff7391", a3: "#55d6c8", a4: "#9a8cff", a5: "#ffd36b", a6: "#62b0ff", on: "#0f1330" }, say: ["a1", "a3", "a2", "a4", "a5", "a6"], round: 16 },
  paper: { name: "Paper", serif: true, c: { bg: "#faf4e8", ink: "#2b2421", soft: "#695d51", card: "#f1e7d3", a1: "#c24d2c", a2: "#2c6b70", a3: "#e3a42f", a4: "#6b7a3a", a5: "#8a4760", a6: "#355a8f", on: "#faf4e8" }, say: ["a1", "a2", "a4", "a5", "a6", "a1"], round: 4 },
  office: { name: "Office", c: { bg: "#ffffff", ink: "#13203f", soft: "#556482", card: "#eff4fc", a1: "#1d5cff", a2: "#00969c", a3: "#ff8a1c", a4: "#7447f5", a5: "#de3578", a6: "#1f9d61", on: "#ffffff" }, say: ["a1", "a2", "a4", "a5", "a6", "a1"], round: 10 },
  garden: { name: "Garden", c: { bg: "#f8f8ee", ink: "#1d3a2d", soft: "#51675a", card: "#e7eed9", a1: "#2b7651", a2: "#cf6428", a3: "#e2b030", a4: "#7ea84b", a5: "#35808f", a6: "#a04f77", on: "#f8f8ee" }, say: ["a1", "a2", "a5", "a6", "a1", "a2"], round: 22 },
  bright: { name: "Bright", c: { bg: "#ffffff", ink: "#28185c", soft: "#675c92", card: "#fff3c9", a1: "#6a3df0", a2: "#f2484f", a3: "#ffc526", a4: "#0ea57c", a5: "#ff8cc3", a6: "#2387f0", on: "#ffffff" }, say: ["a1", "a2", "a4", "a6", "a1", "a2"], round: 24 },
  poster: { name: "Poster", c: { bg: "#ffffff", ink: "#111111", soft: "#5c5c5c", card: "#f1f1ee", a1: "#e4301d", a2: "#111111", a3: "#b9b9b4", a4: "#7d1a10", a5: "#4a4a4a", a6: "#e4301d", on: "#ffffff" }, say: ["a1", "a2", "a1", "a2", "a1", "a2"], round: 0 },
};
export const hex = (L, c) => (c[0] === "#" ? c : L.c[c]);

// ------------------------------------------------------------ small helpers
const T = (t, more) => ({ r: typeof t === "string" ? [{ t }] : t, ...more }), rect = (x, y, w, h, fill, more) => ({ s: "rect", x, y, w, h, fill, ...more }), oval = (cx, cy, r, fill, more) => ({ s: "oval", x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill, ...more });
const ring = (cx, cy, r, c, w = 1, a = 1) => oval(cx, cy, r, null, { line: { c, w, a } }), path = (d, fill, more) => { const p = d.flatMap(([, ...n]) => n), xs = p.filter((_, i) => i % 2 === 0), ys = p.filter((_, i) => i % 2); const x = Math.min(...xs), y = Math.min(...ys); return { s: "path", x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, d, fill, ...more }; };
const poly = (pts, fill, more) => path([...pts.map((p, i) => [i ? "L" : "M", ...p]), ["Z"]], fill, more), group = (name, kids) => ({ s: "group", name, kids });
const K = 0.5523;
/** A quarter of a disc: its corner at x, y; sx and sy say to which side it opens */
const quarter = (x, y, r, sx, sy, fill, more) => path([["M", x, y], ["L", x + sx * r, y], ["C", x + sx * r, y + sy * K * r, x + sx * K * r, y + sy * r, x, y + sy * r], ["Z"]], fill, more);
/** Half a disc on a straight side; side: where its belly points, "u" "d" "l" "r" */
const half = (cx, cy, r, side, fill, more) => { const v = side === "u" || side === "d", k = side === "u" || side === "l" ? -1 : 1, p = (a, b) => (v ? [cx + a * r, cy + k * b * r] : [cx + k * b * r, cy + a * r]); return path([["M", ...p(-1, 0)], ["C", ...p(-1, K), ...p(-K, 1), ...p(0, 1)], ["C", ...p(K, 1), ...p(1, K), ...p(1, 0)], ["Z"]], fill, more); };
/** A leaf from its stem (x, y), `long` in the direction `a` (degrees, 0 to the right, 90 up) */
const leaf = (x, y, long, wide, a, fill, more) => { const u = (a * Math.PI) / 180, p = (l, s) => [x + Math.cos(u) * l * long - Math.sin(u) * s * wide, y - Math.sin(u) * l * long - Math.cos(u) * s * wide]; return path([["M", x, y], ["C", ...p(.22, .62), ...p(.7, .62), ...p(1, 0)], ["C", ...p(.7, -.62), ...p(.22, -.62), x, y], ["Z"]], fill, more); };
const dice = (seed) => { let s = (seed * 7919 + 104729) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
/** The words of a run without what a slide cannot show: an equation in plain signs, no line breaks at the ends */
const calm = (r) => r.map((x) => (x.m != null ? { t: said(x.m), i: 1 } : x));
const bold = (r) => r.map((x) => ({ ...x, b: 1 }));

// ------------------------------------------------------------ the art of each look. at: "cover" (the right side of the first slide), "side"
// (a strip at the right of a list), "foot" (the bottom of a coloured panel, 330 wide), "end" (the last slide); n makes each one different
const ART = {
  night(at, n) {
    const r = dice(n + 3), sun = (x, y, z) => [ring(x, y, z * 1.32, "ink", 1.2, .16), ring(x, y, z * 1.68, "ink", 1.2, .1), oval(x, y, z, { g: [[0, "a5"], [.45, "a1"], [1, "a2"]], ang: 60 })], moon = (x, y, z, c) => oval(x, y, z, c), stars = (x0, y0, w, h, k) => Array.from({ length: k }, () => oval(x0 + r() * w, y0 + r() * h, .9 + r() * 1.5, "ink", { a: .25 + r() * .5 }));
    if (at === "cover" || at === "end") { const x = 748, y = at === "end" ? 300 : 262; return [...stars(470, 20, 470, 500, 26), ...sun(x, y, 170), oval(x + 96, y + 96, 128, "a4", { a: .82 }), moon(x - 224, y - 44, 11, "a3"), moon(x + 60, y - 214, 7, "a5"), oval(x - 130, y + 150, 34, "a3", { a: .95 })]; }
    if (at === "side") { const k = n % 3; return [...stars(690, 10, 260, 520, 12), ...(k === 0 ? [...sun(960, 270, 150), moon(772, 118, 10, "a3"), moon(752, 420, 20, "a4")] : k === 1 ? [...sun(900, 520, 150), moon(724, 402, 16, "a3"), moon(900, 190, 34, "a4")] : [...sun(930, 40, 140), oval(850, 420, 62, "a4", { a: .85 }), moon(770, 360, 12, "a3")])]; }
    return [oval(330 - 60, 540 - 30, 120, "on", { a: .1 }), oval(90, 520, 60, "on", { a: .12 }), ring(270, 510, 160, "on", 1.4, .22), oval(150, 430, 9, "on", { a: .5 })];
  },
  paper(at, n) {
    const r = dice(n + 11), set = ["a1", "a2", "a3", "a4", "ink"], tile = (x, y, z, k, last) => {
      const bg = pick(r, ["card", "a3", "a2", "a1", "card", "a4"].filter((c) => c !== last)), c = pick(r, set.filter((q) => q !== bg && !(bg !== "card" && q === "ink"))), light = bg === "card" ? c : pick(r, ["card", ...set.filter((q) => q !== bg && q !== "ink").slice(0, 1)]), out = [rect(x, y, z + .4, z + .4, bg)];
      const turn = [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]][Math.floor(r() * 4)];
      if (k === 0) out.push(quarter(x + turn[0] * z, y + turn[1] * z, z, turn[2], turn[3], light));
      else if (k === 1) out.push(half(x + z / 2, y + (turn[1] ? z : 0), z / 2, turn[1] ? "u" : "d", light), half(x + z / 2, y + z / 2 * (turn[1] ? 1 : 1), z / 2, turn[1] ? "u" : "d", light, { a: .45 }));
      else if (k === 2) out.push(oval(x + z / 2, y + z / 2, z * .34, light));
      else if (k === 3) out.push(path([["M", x, y], ["C", x + K * z, y, x + z, y + (1 - K) * z, x + z, y + z], ["C", x + (1 - K) * z, y + z, x, y + K * z, x, y], ["Z"]], light));
      else if (k === 4) for (let i = 0; i < 3; i++) out.push(rect(x + z * (.14 + i * .27), y + z * .14, z * .16, z * .72, light));
      else out.push(quarter(x, y, z, 1, 1, light), quarter(x, y, z * .55, 1, 1, bg));
      return [out, bg];
    }, wall = (x0, y0, z, cols, rows) => { let last = ""; const o = []; let was = -1; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { let k = Math.floor(r() * 6); if (k === was) k = (k + 1) % 6; was = k; const [t, bg] = tile(x0 + i * z, y0 + j * z, z, k, last); last = bg; o.push(...t); } return o; };
    if (at === "cover" || at === "end") return wall(555, 0, 135, 3, 4);
    if (at === "side") return wall(780, 0, 90, 2, 6);
    return wall(0, 474, 66, 5, 1);
  },
  office(at, n) {
    const bar = (x, w, fill, more) => poly([[x + 150, 0], [x + 150 + w, 0], [x + w, 540], [x, 540]], fill, more);
    if (at === "cover" || at === "end") return [poly([[640, 0], [960, 0], [960, 540], [490, 540]], { g: [[0, "a1"], [1, "a4"]], ang: 65 }), poly([[760, 0], [960, 0], [960, 540], [610, 540]], "ink", { a: .16 }), poly([[880, 0], [960, 0], [960, 540], [730, 540]], "ink", { a: .16 }), poly([[596, 0], [614, 0], [464, 540], [446, 540]], "a2"), poly([[572, 0], [579, 0], [429, 540], [422, 540]], "a3"), ...[0, 1, 2, 3, 4].map((i) => ({ s: "line", x: 700 + i * 52, y: 180 + i * 8, x2: 660 + i * 52, y2: 324 + i * 8, c: "on", w: 2, a: .35 }))];
    if (at === "side") { const k = n % 3; return k === 0 ? [bar(742, 200, { g: [[0, "a1"], [1, "a4"]], ang: 65 }), poly([[1092, 0], [1092, 540], [942, 540]], "a1"), bar(712, 14, "a2"), poly([[960, 0], [960, 540], [820, 540], [955, 54]], "ink", { a: .14 })].filter((o) => o.x < 960) : k === 1 ? [poly([[960, 120], [960, 540], [720, 540]], { g: [[0, "a1"], [1, "a4"]], ang: 65 }), poly([[960, 84], [960, 104], [711, 540], [700, 540]], "a2")] : [poly([[760, 0], [960, 0], [960, 360]], { g: [[0, "a4"], [1, "a1"]], ang: 65 }), poly([[730, 0], [746, 0], [960, 385], [960, 414]], "a3")]; }
    return [poly([[330, 330], [330, 540], [150, 540]], "on", { a: .14 }), poly([[330, 292], [330, 312], [135, 540], [118, 540]], "on", { a: .5 })];
  },
  garden(at, n) {
    const plant = (x, y, k, flip = 1) => [{ s: "path", ...stem(x, y, k, flip) }, ...[[.16, 62, 58], [.3, 128, 66], [.46, 50, 74], [.6, 134, 70], [.76, 58, 62], [.88, 122, 48], [1, 88, 62]].map(([t, a, l], i) => { const [px, py] = along(x, y, k, flip, t); return leaf(px, py, l * k, l * .52 * k, flip > 0 ? a : 180 - a, i % 3 === 0 ? "a1" : i % 3 === 1 ? "a4" : "a5"); })];
    if (at === "cover" || at === "end") return [oval(756, 214, 132, "a3"), oval(756, 214, 168, "a3", { a: .18 }), path([["M", 470, 540], ["C", 560, 436, 700, 418, 960, 452], ["L", 960, 540], ["Z"]], "a4"), path([["M", 610, 540], ["C", 720, 470, 830, 462, 960, 490], ["L", 960, 540], ["Z"]], "a1"), ...plant(690, 470, 1.35), ...plant(838, 484, 1.05, -1), ...plant(908, 494, .7)];
    if (at === "side") { const k = n % 3; return k === 0 ? [oval(900, 90, 74, "a3"), path([["M", 700, 540], ["C", 780, 474, 860, 462, 960, 476], ["L", 960, 540], ["Z"]], "a4"), ...plant(856, 486, 1.12)] : k === 1 ? [oval(960, 270, 150, "a3", { a: .9 }), ...plant(842, 548, 1.3, -1)] : [path([["M", 730, 540], ["C", 800, 440, 880, 420, 960, 430], ["L", 960, 540], ["Z"]], "a1"), ...plant(800, 500, .82), ...plant(894, 452, 1.02, -1)]; }
    return [leaf(330, 560, 190, 84, 128, "on", { a: .18 }), leaf(330, 560, 200, 84, 160, "on", { a: .12 }), leaf(330, 560, 180, 84, 98, "on", { a: .14 })];
  },
  bright(at, n) {
    const dots = (x, y, k, c) => Array.from({ length: 16 }, (_, i) => oval(x + (i % 4) * 15 * k, y + Math.floor(i / 4) * 15 * k, 2.9 * k, c)), wave = (x, y, k, c) => path([["M", x, y], ...[0, 1, 2, 3].map((i) => ["C", x + (i * 44 + 14) * k, y - 34 * k * (i % 2 ? -1 : 1), x + (i * 44 + 30) * k, y - 34 * k * (i % 2 ? -1 : 1), x + (i + 1) * 44 * k, y])], null, { line: { c, w: 9 * k } });
    if (at === "cover" || at === "end") return [oval(850, 120, 190, "a1"), half(748, 540, 128, "u", "a2"), oval(620, 330, 58, "a4"), ring(862, 418, 52, "ink", 14), ...dots(690, 246, 1.15, "ink"), wave(746, 118, 1.05, "a3"), oval(556, 84, 17, "a2")];
    if (at === "side") { const k = n % 3; return k === 0 ? [half(960, 270, 150, "l", "a1"), oval(792, 92, 32, "a3"), ...dots(866, 440, 1, "a2"), ring(758, 432, 24, "a4", 9)] : k === 1 ? [quarter(960, 540, 210, -1, -1, "a2"), oval(898, 128, 60, "a3"), wave(744, 266, .9, "a1"), oval(738, 470, 13, "a4")] : [quarter(960, 0, 220, -1, 1, "a3"), half(860, 540, 82, "u", "a1"), ring(904, 334, 28, "a2", 10), ...dots(744, 300, 1, "a4")]; }
    return [half(250, 540, 86, "u", "a3"), oval(92, 492, 24, "a2"), ...dots(150, 404, .9, "on")];
  },
  poster(at, n) {
    if (at === "cover" || at === "end") return [oval(748, 292, 186, "a1"), rect(748, 0, 212, 292, "ink"), quarter(748, 292, 186, 1, -1, "on"), rect(0, 520, 960, 20, "ink")];
    if (at === "side") { const k = n % 3; return k === 0 ? [quarter(960, 540, 230, -1, -1, "a1"), rect(940, 0, 20, 310, "ink")] : k === 1 ? [half(960, 270, 170, "l", "ink"), oval(818, 270, 42, "a1")] : [rect(790, 0, 170, 170, "ink"), quarter(790, 170, 170, 1, 1, "a1"), quarter(960, 0, 170, -1, 1, "on")]; }
    return [quarter(330, 540, 150, -1, -1, "ink"), oval(74, 492, 24, "ink")];
  },
};
const along = (x, y, k, flip, t) => { const p = [[x, y], [x + 26 * k * flip, y - 90 * k], [x - 24 * k * flip, y - 170 * k], [x + 6 * k * flip, y - 262 * k]], u = 1 - t, q = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((i) => p.reduce((s, v, j) => s + v[i] * q[j], 0)); };
const stem = (x, y, k, flip) => { const { s, ...o } = path([["M", x, y], ["C", x + 26 * k * flip, y - 90 * k, x - 24 * k * flip, y - 170 * k, x + 6 * k * flip, y - 262 * k]], null, { line: { c: "a1", w: 3.4 * k } }); return o; };

// ------------------------------------------------------------ words in a box
const HIGH = { b: [0.952, 0.269], s: [0.917, 0.219], c: [0.9, 0.3] };              // above and below the line, as PowerPoint counts them for Calibri, Georgia, Consolas
/** The letters of a heading: the look's own, or the plain ones when it has a sign the serif cannot write */
const headOf = (r, F, L) => (L.serif && F.s && [...textish(r)].every((c) => c === " " || c === "\n" || F.s.gid(c)) ? "s" : "b"), textish = (r) => r.map((x) => x.t || "").join("");
/** -> { h, marks } the words of an object, from its own top left */
function words(o, F, L) {
  const [l = 0, t = 0, r = 0, b = 0] = o.in || [], wide = (o.w - l - r) * .985, marks = [], links = []; let y = 0, alone = 0;
  o.ps.forEach((p, i) => {
    const k = p.f === "head" ? headOf(p.r, F, L) : p.f === "mono" ? "c" : "b", F2 = k === "s" ? { ...F, b: F.s, bi: F.s, i: F.s, r: F.s } : F, [A, D] = HIGH[k], z = p.z, pct = p.lead || 1, c = hex(L, p.c || "ink"), ind = p.ind || 0;
    const rs = calm(p.r).map((x) => (p.f === "mono" ? { t: (x.t || "").replace(/ /g, "\u00a0"), c: 1 } : x)), ls = linesOf(rs, p.f === "mono" ? z / .9 : z, wide - ind, F2, { c, b: p.b || p.f === "head" });
    if (i) y += p.before || 0;
    if (ls.length > 1 && ls[ls.length - 1].w < (wide - ind) * .17 && ls[ls.length - 1].o.length === 1) alone++;
    ls.forEach((ln, j) => {
      const base = y + (A - (1 - pct) * (A + D)) * z, back = ls.left && p.al !== "c", far = o.w - r - ind, x = back ? far - ln.w : l + ind + (p.al === "c" ? (wide - ind - ln.w) / 2 : p.al === "r" ? wide - ind - ln.w : 0);
      if (!j && p.bul) { const hang = p.hang || p.ind; marks.push(...bullet(p, back ? far + 2 * hang - z * (p.bul.k === "num" ? .95 : p.bul.k === "tick" || p.bul.k === "box" ? .62 : p.bul.k === "dash" ? .42 : .34) : l + ind, base, F, L)); }
      for (const m of ln.o) { if (p.f === "mono" && m.c === LOOK.shade) continue; const e = { ...m, x: m.x + x, y: m.y + base }; if (m.x2 != null) { e.x2 += x; e.y2 += base; } if (m.c === LOOK.shade) { e.c = hex(L, "ink"); e.a = .09; } if (k === "s" && /^(?:b|bi|i|r)$/.test(m.f || "")) e.f = "s"; if (p.a != null) e.a = p.a; marks.push(e); }
      links.push(...ln.links.map((q) => ({ ...q, x: q.x + x, y: q.y + base }))); y += (A + D) * pct * z;
    });
  });
  return { h: y + t + b, alone, marks: marks.map((m) => down(m, t)), links: links.map((q) => ({ ...q, y: q.y + t })) };
}
const down = (m, dy, dx = 0) => ({ ...m, ...(m.d ? { d: m.d.map(([c, ...n]) => [c, ...n.map((v, i) => v + (i % 2 ? dy : dx))]) } : { x: m.x + dx, y: m.y + dy, ...(m.x2 != null ? { x2: m.x2 + dx, y2: m.y2 + dy } : {}) }), ...(m.g ? { g: { ...m.g, x: m.g.x + dx, y: m.g.y + dy, ...(m.g.x2 != null ? { x2: m.g.x2 + dx, y2: m.g.y2 + dy } : {}) } } : {}) });
const circle = (cx, cy, rx, ry = rx) => [["M", cx + rx, cy], ["C", cx + rx, cy + K * ry, cx + K * rx, cy + ry, cx, cy + ry], ["C", cx - K * rx, cy + ry, cx - rx, cy + K * ry, cx - rx, cy], ["C", cx - rx, cy - K * ry, cx - K * rx, cy - ry, cx, cy - ry], ["C", cx + K * rx, cy - ry, cx + rx, cy - K * ry, cx + rx, cy], ["Z"]];
function bullet(p, x, base, F, L) {
  const { k, n } = p.bul, z = p.z, c = hex(L, p.bul.c || "a1"), hang = p.hang || p.ind;
  if (k === "num") return [{ f: p.b || (p.r[0] && p.r[0].b) ? "b" : "r", z, x: x - hang, y: base, s: `${n}.`, c }];
  if (k === "tick" || k === "box") { const s = z * .62, bx = x - hang, by = base - s * 1.06, w = z * .07; return [{ x: bx, y: by, w: s, h: w, c }, { x: bx, y: by + s - w, w: s, h: w, c }, { x: bx, y: by, w, h: s, c }, { x: bx + s - w, y: by, w, h: s, c }, ...(k === "tick" ? [{ x: bx + s * .24, y: by + s * .52, x2: bx + s * .44, y2: by + s * .73, w: w * 1.3, c }, { x: bx + s * .44, y: by + s * .73, x2: bx + s * .8, y2: by + s * .28, w: w * 1.3, c }] : [])]; }
  if (k === "dash") return [{ x: x - hang, y: base - z * .3, w: z * .42, h: z * .075, c }];
  return [{ d: circle(x - hang + z * .17, base - z * .3, z * .165), c }];
}
/** The largest size, from most down to least, at which `make(z)` is no higher than h */
function fit(make, w, h, most, least, F, L, step = 1) { let z = most, o; for (; ; z -= step) {
    o = words({ w, ps: make(z) }, F, L); if (o.h > h + .5 && z - step >= least) continue;
    if (o.alone && o.h <= h + .5) for (let q = z - step / 2, best = o.alone; q >= Math.max(least, z * .86); q -= step / 2) { const c = words({ w, ps: make(q) }, F, L); if (c.alone < best) { best = c.alone; o = c; z = q; if (!best) break; } }
    return { z, h: o.h, ps: make(z), over: o.h > h + .5 };
  } }
const wideOf = (r, z, F, b) => Math.max(...linesOf(calm(r), z, 1e6, F, { c: "#000000", b }).map((l) => l.w));

// ------------------------------------------------------------ the parts of a slide
/** Items as paragraphs of a real list, three levels deep */
function listed(items, z, o = {}, d = 0, out = []) {
  items.forEach((x) => {
    const size = z * [1, .86, .8][d], ind = z * [1.05, 1.95, 2.75][d];
    out.push({ r: x.r, z: Math.round(size * 4) / 4, c: o.c || "ink", lead: .95, before: z * (d ? .24 : o.air ?? .56), ind, hang: z * [1.05, .8, .7][d], lv: d, bul: x.tick != null ? { k: x.tick ? "tick" : "box", c: o.b || "a1" } : x.n != null ? { k: "num", n: x.n, c: o.b || "a1" } : { k: d === 1 ? "dash" : "dot", c: d ? o.b2 || "soft" : o.b || "a1" } });
    if (x.kids.length) listed(x.kids, z, o, Math.min(2, d + 1), out);
  });
  return out;
}
const flat = (items) => items.reduce((n, x) => n + 1 + flat(x.kids), 0);
/** A heading as large as fits, and how wide its box is so that two lines are about as long as one another */
function titled(t, F, L, { w = W - 2 * M, most = 34, h = 74, c = "ink", least = 22 } = {}) {
  const make = (z) => [T(t, { z, f: "head", c, lead: .94 })], f = fit(make, w, h, most, least, F, L, 2), high = (x) => words({ w: x, ps: f.ps }, F, L).h; f.w = w;
  if (f.h > f.z * 1.5) { let a = w * .5, b = w; while (b - a > 6) { const m = (a + b) / 2; if (high(m) > f.h + .5) a = m; else b = m; } f.w = Math.min(w, b * 1.03 + 5); }
  return f;
}
/** How wide a box may be at least with no more lines than it has: its lines are then about as long as one another */
function even(ps, w, F, L) { const high = (x) => words({ w: x, ps }, F, L).h, h = high(w); if (h < ps[0].z * 1.7) return w; let a = w * .5, b = w; while (b - a > 5) { const m = (a + b) / 2; if (high(m) > h + .5) a = m; else b = m; } return Math.min(w, b + 6); }
/** Where a block h high begins between two lines: a little above the middle */
const mid = (h, y0, y1, k = .42) => y0 + Math.max(0, y1 - y0 - h) * k;
function top(s, F, L) {
  const f = titled(s.title, F, L, s.over ? { h: 60 } : {}), out = [{ s: "text", ph: "title", name: "Title", x: M, y: 34, w: W - 2 * M, h: 78, v: "b", in: [0, 0, W - 2 * M - f.w, 0], ps: f.ps }];
  if (s.over) out.unshift({ s: "text", name: "Part", x: M, y: 112 - f.h - 21, w: W - 2 * M, h: 18, v: "t", ps: [T(s.over, { z: 13, b: 1, c: L.say[0] })] });
  return out;
}
/** A line that leads in, right under the title */
const leadIn = (s, F, L) => (s.intro ? [{ s: "text", name: "Lead", x: M, y: TOP - 8, w: W - 2 * M, h: 30, v: "t", ps: fit((z) => [T(s.intro, { z, c: "soft" })], W - 2 * M, 30, 20, 12, F, L).ps }] : []);
/** The line to remember, at the foot of a slide */
function keyed(s, F, L) { if (!s.key) return []; const f = fit((z) => [T(bold(s.key), { z, c: "ink", lead: .95 })], W - 2 * M - 48, 46, 19, 12, F, L); return [{ s: "round", r: Math.min(12, L.round), name: "Key message", x: M, y: 432, w: W - 2 * M, h: 56, fill: "a1", a: .15, v: "m", in: [24, 4, 24, 4], ps: f.ps }]; }
const floorOf = (s) => (s.key ? 416 : END);

const panelled = (s) => (s.over ? [{ s: "text", name: "Part", x: 40, y: 44, w: 250, h: 18, v: "t", ps: [T(s.over, { z: 13, b: 1, c: "on" })] }] : []);
const LAY = {
  title(s, F, L, n) {
    const wide = L === LOOKS.poster ? 600 : L === LOOKS.office ? 440 : 456, f = titled(s.title, F, L, { w: wide, h: 236, most: L === LOOKS.poster ? 66 : 60, least: 26 }), sub = s.sub ? fit((z) => [T(s.sub, { z, c: "soft", lead: 1 })], 410, 88, 23, 13, F, L) : null, by = s.by.slice(0, 4), yellow = L === LOOKS.bright;
    const y0 = 270 - (f.h + (sub ? 18 + sub.h : 0)) / 2 - (by.length ? 12 : 0), ty = Math.max(48, L === LOOKS.poster ? 60 : y0);
    return { lay: "cover", bg: yellow ? "a3" : null, o: [group("Art", ART[idOf(L)](s.kind === "closing" ? "end" : "cover", n)),
      { s: "text", ph: "ctrTitle", name: "Title", x: M, y: ty, w: f.w, h: f.h + 4, v: "t", ps: f.ps },
      ...(sub ? [{ s: "text", ph: "subTitle", name: "Subtitle", x: M, y: ty + f.h + 18, w: even(sub.ps, 410, F, L), h: sub.h + 4, v: "t", ps: sub.ps.map((p) => ({ ...p, c: yellow ? "ink" : "soft" })) }] : []),
      ...(by.length ? [{ s: "text", name: "Name and date", x: M, y: 478 - (by.length - 1) * 17, w: 400, h: 20 + (by.length - 1) * 18, v: "b", ps: by.map((r) => T(r, { z: 14, c: yellow ? "ink" : "soft", before: 1 })) }] : [])] };
  },
  section(s, F, L, n, part) {
    const f = titled(partOf(s.title), F, L, { w: 640, h: 220, most: 54, least: 28, c: "on" });
    return { lay: "section", bg: "a1", o: [{ s: "text", name: "Number", x: M, y: 96, w: 200, h: 74, v: "b", ps: [T(String(part).padStart(2, "0"), { z: 40, b: 1, c: "on" })] }, { s: "text", ph: "title", name: "Title", x: M, y: 184, w: f.w, h: f.h + 6, v: "t", ps: f.ps }, group("Art", ART[idOf(L)]("foot", n).map((o) => shift(o, 630, 0)))] };
  },
  list(s, F, L, n) {
    const lines = flat(s.items), most = lines <= 3 ? 30 : lines === 4 ? 28 : 26, wide = W - 2 * M, y1 = floorOf(s), lead = s.intro ? fit((z) => [T(s.intro, { z, c: "soft", lead: 1 })], wide, 52, 20, 14, F, L) : null, y0 = TOP + (lead ? lead.h + 12 : 0), h = y1 - y0, items = s.items, own = Math.max(...items.map((x) => wideOf(x.r, 24, F)));
    const intro = (w) => (lead ? [{ s: "text", name: "Lead", x: M, y: TOP - 4, w, h: lead.h + 4, v: "t", ps: lead.ps }] : []);
    // short lines leave room for something to look at
    if (!s.key && n % 3 !== 1 && own < 1000 && flat(items) <= 8) { const f = fit((z) => listed(items, z), 580, h, most, 18, F, L); if (!f.over) return { lay: "list", o: [group("Art", ART[idOf(L)]("side", n)), ...narrow(top(s, F, L), s, F, L, 600), ...(lead ? [{ s: "text", name: "Lead", x: M, y: TOP - 4, w: 580, h: lead.h + 4, v: "t", ps: fit((z) => [T(s.intro, { z, c: "soft", lead: 1 })], 580, lead.h + 4, 20, 12, F, L).ps }] : []), { s: "text", ph: "body", name: "List", x: M, y: y0, w: 580, h, v: "t", ps: f.ps }] }; }
    if (!s.key && !lead && s.title.length < 64 && flat(items) <= 7) { const f = fit((z) => listed(items, z), 510, 408, Math.min(most, 28), 17, F, L); if (!f.over) { const t = titled(s.title, F, L, { w: 250, h: 250, most: 36, least: 22, c: "on" }); return { lay: "side", o: [rect(0, 0, 330, H, "a1", { name: "Panel" }), group("Art", ART[idOf(L)]("foot", n)), ...panelled(s), { s: "text", ph: "title", name: "Title", x: 40, y: 66, w: 250, h: 270, v: "t", ps: t.ps }, { s: "text", ph: "body", name: "List", x: 390, y: 66, w: 510, h: 408, v: "m", ps: f.ps }] }; } }
    const f = fit((z) => listed(items, z), wide, h, most, 15, F, L); if (!f.over) return { lay: "list", o: [...top(s, F, L), ...intro(wide), { s: "text", ph: "body", name: "List", x: M, y: y0, w: wide, h, v: "t", ps: f.ps }, ...keyed(s, F, L)] };
    // two lists side by side, then two slides
    if (items.length > 3) { const cut = halfWay(items), a = items.slice(0, cut), b = items.slice(cut), w = (wide - 44) / 2, z = Math.min(fit((q) => listed(a, q), w, h, 20, 13, F, L).z, fit((q) => listed(b, q), w, h, 20, 13, F, L).z), ok = [a, b].every((x) => words({ w, ps: listed(x, z) }, F, L).h <= h + 1); if (ok && z >= 15) return { lay: "two", o: [...top(s, F, L), ...intro(wide), { s: "text", ph: "body", name: "List", x: M, y: y0, w, h, v: "t", ps: listed(a, z) }, { s: "text", ph: "body2", name: "List 2", x: M + w + 44, y: y0, w, h, v: "t", ps: listed(b, z) }, ...keyed(s, F, L)] }; }
    return null;
  },
  /** A box for each item: two to six of them */
  cards(s, F, L, n, part, o = {}) {
    const it = s.items, k = it.length, cols = o.cols || (k === 4 ? 2 : k > 4 ? 3 : k), rows = Math.ceil(k / cols), gap = 20, y0 = TOP + (s.intro ? 34 : 4), y1 = floorOf(s), w = (W - 2 * M - gap * (cols - 1)) / cols, hMax = (y1 - y0 - gap * (rows - 1)) / rows, pad = 22, num = o.num || it.every((x) => x.n != null) || /\b(?:two|three|four|five|six|[2-6])\b/i.test(s.title);
    const head = (x) => x.lead || (x.kids.length ? x.r : null), text = (x) => (x.lead ? x.rest : x.kids.length ? [] : x.r), emo = it.map((x) => /^\s*(\p{Extended_Pictographic}(?:\ufe0f|\u200d\p{Extended_Pictographic}|[\u{1f3fb}-\u{1f3ff}])*)\s*/u.exec(str(x.r))), icons = emo.every(Boolean), off = (r, e) => (e && r[0] && r[0].t ? [{ ...r[0], t: r[0].t.replace(/^\s*[\p{Extended_Pictographic}\ufe0f\u200d\u{1f3fb}-\u{1f3ff}]+\s*/u, "") }, ...r.slice(1)].filter((q) => q.t !== "") : r);
    const make = (x, i) => (z) => { const h = head(x), t = text(x), ps = [], c = L.say[i % 6]; if (num || icons) ps.push(T(icons ? emo[i][1] : String(x.n ?? i + 1), { z: Math.round(z * 1.7), b: 1, c, f: icons ? null : "head", lead: .9 })); if (h) ps.push(T(thin(off(h, emo[i])), { z: Math.min(25, Math.round(z * 1.22 * 2) / 2), f: "head", c: num && !icons ? "ink" : c, lead: .95, before: ps.length ? (icons ? 11 : 4) : 0 })); if (t.length) ps.push(T(h ? t : off(t, emo[i]), { z, c: h ? "soft" : "ink", lead: 1, before: ps.length ? 6 : 0 })); if (x.kids.length) ps.push(...listed(x.kids, z, { b: c, air: .3 })); return ps; };
    const z = Math.min(...it.map((x, i) => fit(make(x, i), w - 2 * pad, hMax - 2 * pad, rows > 1 ? 20 : 23, 11.5, F, L, .5).z)), high = Math.max(...it.map((x, i) => words({ w: w - 2 * pad, ps: make(x, i)(z) }, F, L).h)) + 2 * pad; if (high > hMax + 1) return null;
    const h = Math.min(hMax, Math.max(high + 6, rows > 1 ? 126 : 210)), y2 = mid(h * rows + gap * (rows - 1), y0, y1), last = k % cols;
    return { lay: "only", o: [...top(s, F, L), ...leadIn(s, F, L),
      ...it.map((x, i) => { const row = Math.floor(i / cols), alone = last && row === rows - 1, w2 = alone ? (W - 2 * M - gap * (last - 1)) / last : w; return { s: "round", r: L.round, name: `Card ${i + 1}`, x: M + (i % cols) * (w2 + gap), y: y2 + row * (h + gap), w: w2, h, fill: "card", in: [pad, pad, pad, pad - 6], v: "t", ps: make(x, i)(z) }; }), ...keyed(s, F, L)] };
  },
  /** One after the other, on a line */
  steps(s, F, L, n, part) {
    const it = s.items, k = it.length, long = Math.max(...it.map((x) => str(x.r).length)); if (k > 5 || (k > 3 && long > 150) || it.some((x) => x.kids.length)) return LAY.cards(s, F, L, n, part, { num: 1 });
    const gap = 28, w = (W - 2 * M - gap * (k - 1)) / k, r = k > 4 ? 27 : 31, y0 = TOP + (s.intro ? 34 : 4), y1 = floorOf(s), room = y1 - y0 - 2 * r - 20, make = (x) => (z) => (x.lead ? [T(thin(x.lead), { z: Math.min(25, Math.round(z * 1.18 * 2) / 2), f: "head", lead: .95 }), ...(x.rest.length ? [T(x.rest, { z, c: "soft", before: 6 })] : [])] : [T(x.r, { z: z + 1, lead: 1 })]), z = Math.min(...it.map((x) => fit(make(x), w, room, 21, 12, F, L, .5).z)), high = Math.max(...it.map((x) => words({ w, ps: make(x)(z) }, F, L).h)); if (high > room + 1) return LAY.cards(s, F, L, n, part, { num: 1 });
    const y = mid(high + 2 * r + 20, y0, y1) + r;
    return { lay: "only", o: [...top(s, F, L), ...leadIn(s, F, L), { s: "line", name: "Line", x: M + r, y, x2: M + (k - 1) * (w + gap) + r, y2: y, c: "a1", w: 3, a: .35 },
      ...it.map((x, i) => group(`Step ${i + 1}`, [{ s: "oval", name: "Number", x: M + i * (w + gap), y: y - r, w: 2 * r, h: 2 * r, fill: "a1", v: "m", ps: [T(String(x.n ?? i + 1), { z: Math.round(r * .88), b: 1, c: "on", al: "c" })] }, { s: "text", name: "Words", x: M + i * (w + gap), y: y + r + 20, w, h: high + 6, v: "t", ps: make(x)(z) }])), ...keyed(s, F, L)] };
  },
  stats(s, F, L) {
    const all = s.items.map(stat), k = all.length, gap = 48, full = W - 2 * M - gap * (k - 1), long = all.map((x) => wideOf([{ t: x.big }], 100, headF(F, L), 1) / 100), sum = (v) => v.reduce((p, q) => p + q, 0);
    // each number takes the room it needs, and what is left over makes the columns as equal as can be
    let big = k <= 2 ? 120 : k === 3 ? 92 : 74; const need = (z) => long.map((v) => Math.max(Math.min(158, full / k), (v * z) / .975 + 4)); while (big > 24 && sum(need(big)) > full) big -= 2;
    // four long ones stand two by two
    if (k === 4 && big < 52) {
      const cw = (W - 2 * M - gap) / 2, y0 = TOP + (s.intro ? 30 : 0), ch = (floorOf(s) - y0 - 24) / 2; let z = 66; while (z > 26 && (Math.max(...long) * z) / .975 + 4 > cw) z -= 2;
      const nh = z * 1.16, q = Math.min(...all.map((x) => fit((v) => [T(x.text, { z: v, c: "soft" })], cw, ch - nh - 6, 23, 12, F, L).z)), high = nh + 6 + Math.max(...all.map((x) => words({ w: cw, ps: [T(x.text, { z: q })] }, F, L).h)) + 4, step = Math.min(ch + 24, high + 44), y = mid(high + step, y0, floorOf(s), .4);
      return { lay: "only", o: [...top(s, F, L), ...leadIn(s, F, L), ...all.map((x, i) => { const px = M + (i % 2) * (cw + gap), py = y + Math.floor(i / 2) * step; return group(`Number ${i + 1}`, [...(i % 2 ? [{ s: "line", x: px - gap / 2, y: py + 12, x2: px - gap / 2, y2: py + high, c: "ink", w: 1.2, a: .16 }] : []), { s: "text", name: "Number", x: px, y: py, w: cw, h: nh, v: "b", ps: [T(x.big, { z, f: "head", c: L.say[i % 6], lead: .9 })] }, { s: "text", name: "Words", x: px, y: py + nh + 6, w: even([T(x.text, { z: q })], cw, F, L), h: high - nh - 6, v: "t", ps: [T(x.text, { z: q, c: "soft" })] }]); }), ...keyed(s, F, L)] };
    }
    const own = need(big); let open = own.map((_, i) => i), each = full / k; for (;;) { const wide = open.filter((i) => own[i] > each + .5); if (!wide.length) break; open = open.filter((i) => !wide.includes(i)); each = (full - sum(own.filter((_, i) => !open.includes(i)))) / Math.max(1, open.length); }
    const w = own.map((v, i) => (open.includes(i) ? each : v)), x0 = w.map((_, i) => M + sum(w.slice(0, i)) + gap * i), tz = Math.min(...all.map((x, i) => fit((z) => [T(x.text, { z, c: "soft" })], w[i], 128, 25, 13, F, L).z)), bh = big * 1.16, th = Math.max(...all.map((x, i) => words({ w: w[i], ps: [T(x.text, { z: tz })] }, F, L).h)) + 4, y = mid(bh + 8 + th, TOP + (s.intro ? 30 : 0), floorOf(s), .4);
    return { lay: "only", o: [...top(s, F, L), ...leadIn(s, F, L), ...all.map((x, i) => group(`Number ${i + 1}`, [...(i ? [{ s: "line", x: x0[i] - gap / 2, y: y + 14, x2: x0[i] - gap / 2, y2: y + bh + 8 + th, c: "ink", w: 1.2, a: .16 }] : []), { s: "text", name: "Number", x: x0[i], y, w: w[i], h: bh, v: "b", ps: [T(x.big, { z: big, f: "head", c: L.say[i % 6], lead: .9 })] }, { s: "text", name: "Words", x: x0[i], y: y + bh + 8, w: even([T(x.text, { z: tz })], w[i], F, L), h: th, v: "t", ps: [T(x.text, { z: tz, c: "soft" })] }])), ...keyed(s, F, L)] };
  },
  timeline(s, F, L) {
    const it = s.items, k = it.length, zig = k > 5, gap = 20, half_ = Math.ceil(k / 2), w = zig ? (W - 2 * M - gap * (half_ - 1)) / half_ - 10 : (W - 2 * M - gap * (k - 1)) / k, step = zig ? (W - 2 * M - w) / (k - 1) : w + gap, y0 = TOP + 4, y1 = floorOf(s), make = (x) => (z) => [...(x.rest.length ? [T(x.rest, { z, c: "soft" })] : []), ...(x.kids.length ? listed(x.kids, z, { c: "soft", air: .25 }) : [])];
    const dz = Math.min(27, ...it.map((x) => { let q = 27; while (q > 13 && wideOf(thin(x.lead), q, headF(F, L), 1) > w) q -= 1; return q; })), dh = dz * 1.25, room = zig ? (y1 - y0) / 2 - 24 - dh : y1 - y0 - 34 - dh, z = Math.min(...it.map((x) => (make(x)(12).length ? fit(make(x), w, room, 21, 11.5, F, L, .5).z : 21))), tall = it.map((x) => { const ps = make(x)(z); return ps.length ? words({ w, ps }, F, L).h : 0; }), high = Math.max(...tall); if (high > room + 1) return null;
    const y = zig ? (y0 + y1) / 2 : mid(34 + dh + high, y0, y1) + 10;
    return { lay: "only", o: [...top(s, F, L), { s: "line", name: "Line", x: M, y, x2: W - M, y2: y, c: "a1", w: 3, a: .4 }, ...it.map((x, i) => { const x0 = M + i * step, up = zig && i % 2 === 0, ps = make(x)(z), h = tall[i]; return group(str(x.lead), [oval(x0 + 10, y, 10, L.say[i % 6], { name: "Dot" }), { s: "text", name: "Date", x: x0, y: up ? y - 22 - h - dh : y + 22, w: w + 6, h: dh, v: "t", ps: [T(thin(x.lead), { z: dz, f: "head", c: L.say[i % 6] })] }, ...(ps.length ? [{ s: "text", name: "Words", x: x0, y: up ? y - 20 - h : y + 24 + dh, w, h: h + 4, v: "t", ps }] : [])]); }), ...keyed(s, F, L)] };
  },
  /** Lists beside one another: for and against, before and after */
  columns(s, F, L) {
    const it = s.items, k = it.length, cols = k === 4 ? 2 : k, rows = Math.ceil(k / cols), gap = 20, w = (W - 2 * M - gap * (cols - 1)) / cols, y0 = TOP + 2, h = (floorOf(s) - y0 - gap * (rows - 1)) / rows, pad = 22, bad = /^(?:cons?|against|disadvantages?|weakness(?:es)?|risks?|threats?|challenges?|don'?ts?|before|problems?|costs?|myths?|desventajas|contras?|nachteile|inconv[eé]nients)\b/i;
    const tone = it.map((x, i) => (bad.test(str(x.lead || x.r)) ? "a2" : L.say[i % 6] === "a2" ? "a1" : L.say[i % 6])); tone.forEach((c, i) => { if (i && tone.indexOf(c) < i && k < 5) tone[i] = L.say.find((q) => !tone.includes(q)) || c; });
    const body = (x) => (x.lead && x.rest.length ? [{ r: x.rest, kids: [], lead: null, rest: [] }, ...x.kids] : x.kids), hh = 50, room = h - hh - pad * 1.5, z = Math.min(...it.map((x) => fit((q) => listed(body(x), q, { air: .42 }), w - 2 * pad, room, 25, 11.5, F, L, .5).z)); if (it.some((x) => words({ w: w - 2 * pad, ps: listed(body(x), z, { air: .42 }) }, F, L).h > room + 1)) return null;
    const need = Math.max(...it.map((x) => words({ w: w - 2 * pad, ps: listed(body(x), z, { air: .42 }) }, F, L).h)) + hh + pad * 1.7, h2 = rows > 1 ? h : Math.min(h, Math.max(need, 250)), y2 = rows > 1 ? y0 : mid(h2, y0, floorOf(s), .3);
    return { lay: "only", o: [...top(s, F, L), ...it.map((x, i) => { const x0 = M + (i % cols) * (w + gap), y = y2 + Math.floor(i / cols) * (h + gap), c = tone[i], t = thin(x.lead || x.r); let hz = 24; while (hz > 12 && wideOf(t, hz, headF(F, L), 1) > w - 2 * pad) hz--; return group(str(t), [{ s: "round", r: L.round, name: "Panel", x: x0, y, w, h: h2, fill: "card" }, { s: "round", r: Math.min(L.round, 14), name: "Heading", x: x0, y, w, h: hh, fill: c, v: "m", in: [pad, 2, pad, 2], ps: [T(t, { z: hz, f: "head", c: "on" })] }, { s: "text", name: "Points", x: x0 + pad, y: y + hh + pad * .7, w: w - 2 * pad, h: h2 - hh - pad, v: "t", ps: listed(body(x), z, { b: c, air: .42 }) }]); }), ...keyed(s, F, L)] };
  },
  /** A table of numbers with one name for each: bars, or columns when the names are years or months */
  chart(s, F, L) {
    const c = numbersOf(s.tables[0]); if (!c) return null;
    const plain = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), k = c.sers.length, n = c.cats.length, what = k === 1 && !/^(?:series \d|values?|amounts?|numbers?|counts?|totals?|wert|zahl|valor(?:es)?|valeur)$/i.test(c.sers[0].name) && !plain(s.title).includes(plain(c.sers[0].name)) ? c.sers[0].name : "", said = (x, y) => (what ? [{ s: "text", name: "Unit", x, y, w: W - M - x, h: 24, v: "t", ps: [T(what, { z: 17, c: "soft" })] }] : []), y0 = TOP + (k > 1 ? 34 : what ? 34 : 6), y1 = floorOf(s), max = Math.max(...c.sers.flatMap((r) => r.vals)), tone = c.sers.map((_, i) => L.say[i % 6]);
    if (c.time) { const z = n > 8 ? 13 : 16, h = Math.min(y1 - y0, 340); return { lay: "only", o: [...top(s, F, L), ...said(M, TOP - 2), { s: "chart", name: "Chart", dir: "col", x: M, y: k > 1 ? TOP : y0, w: W - 2 * M, h: h + (k > 1 ? y0 - TOP : 0), plot: { x: M, y: y0 + z * 1.7, w: W - 2 * M, h: h - z * 3.6 }, cats: c.cats, sers: c.sers, tone, z, max, code: c.code, gap: .6 }, ...keyed(s, F, L)] }; }
    const z = n > 6 ? 16 : 19, wide = Math.min(330, Math.max(...c.cats.map((t) => wideOf([{ t }], z, F))) + 18), end = Math.max(...c.sers.flatMap((r) => r.shown).map((t) => wideOf([{ t }], z, F, 1))) + 14, high = Math.min(y1 - y0, n * (k > 1 ? 24 * k + 16 : 62)), y = mid(high, y0, y1, .3);
    return { lay: "only", o: [...top(s, F, L), ...said(M + wide, y - 31), { s: "chart", name: "Chart", dir: "bar", x: M, y: k > 1 ? TOP : y, w: W - 2 * M, h: k > 1 ? y + high - TOP : high, plot: { x: M + wide, y, w: W - 2 * M - wide - end, h: high }, cats: c.cats, sers: c.sers, tone, z, max, code: c.code, gap: .5 }, ...keyed(s, F, L)] };
  },
  table(s, F, L) {
    const t = s.tables[0], y0 = TOP + 4, room = floorOf(s) - y0, wide = W - 2 * M, n = t.al.length, right = t.al.map((a, k) => a === "r" || (k > 0 && t.rows.filter((r) => /^[\s$€£¥+\-−~≈<>]*\d[\d.,\s]*\s*(?:%|[a-zA-Z€$£°/]{0,8})$/.test(str(r[k] || []))).length > t.rows.length * .6)), px = 12;
    let z = t.rows.length > 7 ? 18 : 21, cols, rows; const cell = (r, i, k, q) => [T(r.length ? r : [{ t: "" }], { z: q, b: !i || !k, c: i ? (k ? "ink" : "ink") : "on", al: right[k] ? "r" : t.al[k] === "c" ? "c" : "l", lead: .98 })];
    const all = [t.head, ...t.rows].map((r) => Array.from({ length: n }, (_, k) => calm(r[k] || [])));
    for (; ; z--) {
      const want = Array.from({ length: n }, (_, k) => Math.max(34, ...all.map((r, i) => (r[k].length ? wideOf(r[k], z, F, !i || !k) : 0))) + 2 * px + 2), least = Array.from({ length: n }, (_, k) => Math.max(34, ...all.map((r, i) => Math.max(0, ...str(r[k]).split(/\s+/).map((v) => wideOf([{ t: v }], z, F, !i || !k))))) + 2 * px + 2), sum = (a) => a.reduce((x, y) => x + y, 0);
      if (sum(want) <= wide) { const more = Math.min(wide - sum(want), wide); cols = want.map((x) => x + (more * x) / sum(want)); } else if (sum(least) <= wide) { const f = (wide - sum(least)) / (sum(want) - sum(least)); cols = least.map((x, k) => x + (want[k] - x) * f); } else cols = least.map((x) => (x * wide) / sum(least));
      rows = all.map((r, i) => Math.max(...r.map((c, k) => words({ w: cols[k] - 2 * px, ps: cell(c, i, k, z) }, F, L).h)) + (z > 13 ? 16 : 9)); if (sum(rows) <= room || z <= 11) break;
    }
    // a long table goes on over the next slide, with its head once more
    const parts = [[]]; let high = rows[0]; for (let i = 1; i < rows.length; i++) { if (high + rows[i] > room && parts[parts.length - 1].length) { parts.push([]); high = rows[0]; } parts[parts.length - 1].push(i); high += rows[i]; }
    return parts.map((p, q) => { const own = [0, ...p], free = Math.max(0, Math.min(room - own.reduce((a, i) => a + rows[i], 0), own.length * 16)) / own.length; return { lay: "only", of: parts.length > 1 ? [q + 1, parts.length] : null, o: [...top({ ...s, over: parts.length > 1 ? `${q + 1} / ${parts.length}` : s.over }, F, L), { s: "table", name: "Table", x: M, y: y0, w: wide, cols, px, rows: own.map((i) => ({ h: rows[i] + free, cells: all[i].map((c, k) => ({ ps: cell(c, i, k, z), fill: i ? null : "a1", b: i ? .4 : 0 })) })) }, ...keyed(s, F, L)] }; });
  },
  quote(s, F, L, n) {
    const q = [...s.quotes], last = q.length > 1 && /^\s*[-–—]/.test(str(q[q.length - 1])) ? q.pop() : null, own = s.title && !/^(?:.{0,12}\b)?(?:quote|zitat|cita|citation)\b/i.test(s.title), f = fit((z) => q.map((r, i) => T(r, { z, ...(L.serif ? { f: "head" } : { i: 1 }), c: "ink", lead: 1.02, before: i ? z * .5 : 0 })), 590, 270, 44, 18, F, L), y = Math.max(136, mid(f.h + 46, 118, 486, .5)), who = last ? str(last).replace(/^\s*[-–—]\s*/, "") : own ? s.title : "";
    return { lay: "quote", o: [group("Art", ART[idOf(L)]("side", n)), { s: "text", name: "Mark", x: M - 8, y: y - 104, w: 130, h: 130, v: "t", ps: [T("“", { z: 170, f: "head", c: "a1", lead: .8 })] }, { s: "text", ph: "body", name: "Quote", x: M, y, w: f.ps.length > 1 ? 590 : even(f.ps, 590, F, L), h: f.h + 4, v: "t", ps: f.ps }, { s: "text", ph: "title", name: "Title", x: M, y: y + f.h + 20, w: 590, h: 30, v: "t", ps: [T(who || " ", { z: 20, f: "head", c: "a1" })] }] };
  },
  text(s, F, L, n) {
    const ps = s.paras.length ? s.paras : [[{ t: " " }]], one = ps.length === 1, y1 = floorOf(s), len = ps.reduce((k, p) => k + str(p).length, 0), say = (z) => ps.map((r) => T(r, { z, lead: 1.04, before: z * .7 })), most = one && len < 64 ? 44 : one ? 34 : 28;
    // words without a title are the slide: large, in the middle, beside a picture
    if (!s.title && !s.key && len < 460) { const f = fit(say, 580, 388, most, 19, F, L), y = mid(f.h, 92, 472, .46); if (!f.over) return { lay: "list", o: [group("Art", ART[idOf(L)]("side", n)), rect(M, y - 27, 56, 5, "a1", { name: "Art" }), { s: "text", ph: one && len < 140 ? "title" : "body", name: "Text", x: M, y, w: one ? even(f.ps, 580, F, L) : 580, h: f.h + 4, v: "t", ps: f.ps }] }; }
    // a few words: beside a coloured panel or beside a picture, one after the other
    if (!s.key && s.title && s.title.length < 60 && len < 330 && n % 2) { const f = fit(say, 510, 390, most, 19, F, L), t = titled(s.title, F, L, { w: 250, h: 250, most: 36, least: 20, c: "on" }); if (!f.over) return { lay: "side", o: [rect(0, 0, 330, H, L.say[1], { name: "Panel" }), group("Art", ART[idOf(L)]("foot", n)), ...panelled(s), { s: "text", ph: "title", name: "Title", x: 40, y: 66, w: 250, h: 270, v: "t", ps: t.ps }, { s: "text", ph: "body", name: "Text", x: 390, y: 66, w: one ? even(f.ps, 510, F, L) : 510, h: 408, v: "m", ps: f.ps }] }; }
    if (!s.key && s.title && len < 420) { const f = fit(say, 580, y1 - TOP - 8, Math.min(most, one && len < 64 ? 40 : 32), 19, F, L); if (!f.over) return { lay: "list", o: [group("Art", ART[idOf(L)]("side", n)), ...narrow(top(s, F, L), s, F, L, 600), { s: "text", ph: "body", name: "Text", x: M, y: TOP + 4, w: one ? even(f.ps, 580, F, L) : 580, h: y1 - TOP - 4, v: "t", ps: f.ps }] }; }
    const y0 = s.title ? TOP + 4 : 90, f = fit(say, W - 2 * M, y1 - y0, 28, 14, F, L); if (f.over) return null;
    return { lay: "list", o: [...(s.title ? top(s, F, L) : []), { s: "text", ph: "body", name: "Text", x: M, y: y0, w: W - 2 * M, h: y1 - y0, v: "t", ps: f.ps }, ...keyed(s, F, L)] };
  },
  code(s, F, L) {
    const c = s.codes[0], ls = c.t.replace(/\t/g, "    ").split("\n"), long = Math.max(...ls.map((l) => l.length), 24), room = floorOf(s) - TOP - 36, wide = W - 2 * M - 48; let z = Math.min(17, wide / (long * .6)); z = Math.max(10, Math.min(z, room / (Math.min(ls.length, 26) * 1.2 * 1.02))); const most = Math.floor(room / (z * 1.2 * 1.02)), cutAt = Math.floor(wide / (z * .6)), show = ls.flatMap((l) => (l.length <= cutAt ? [l] : [l.slice(0, cutAt), ...(l.slice(cutAt).match(new RegExp(`.{1,${cutAt - 2}}`, "g")) || []).map((x) => `  ${x}`)])), parts = []; for (let i = 0; i < show.length; i += most) parts.push(show.slice(i, i + most));
    return parts.slice(0, 6).map((p, q) => ({ lay: "only", o: [...top({ ...s, title: s.title || c.lang || "Code", over: parts.length > 1 ? `${q + 1} / ${parts.length}` : s.over }, F, L), { s: "round", r: Math.min(14, L.round + 4), name: "Code", x: M, y: TOP + 2, w: W - 2 * M, h: Math.min(room + 36, p.length * z * 1.2 * 1.02 + 38), fill: L.dark ? "card" : "ink", v: "t", in: [24, 18, 24, 18], ps: p.map((l) => T(l || " ", { z: Math.round(z * 2) / 2, f: "mono", c: L.dark ? "ink" : "bg", lead: 1.02 })) }, ...keyed(s, F, L)] }));
  },
  agenda(s, F, L, n) {
    const it = s.items.map((x, i) => ({ ...x, n: x.n ?? i + 1 })), two = it.length > 6, cut = Math.ceil(it.length / 2), sets = two ? [it.slice(0, cut), it.slice(cut)] : [it], w = two ? (W - 2 * M - 50) / 2 : 580, h = END - TOP, z = Math.min(...sets.map((x) => fit((q) => listed(x, q, { air: .72 }), w, h, 28, 14, F, L).z)); if (sets.some((x) => words({ w, ps: listed(x, z, { air: .72 }) }, F, L).h > h + 1)) return null;
    return { lay: two ? "two" : "list", o: [...(two ? [] : [group("Art", ART[idOf(L)]("side", n))]), ...(two ? top(s, F, L) : narrow(top(s, F, L), s, F, L, 600)), ...sets.map((x, i) => ({ s: "text", ph: i ? "body2" : "body", name: `List${i ? " 2" : ""}`, x: M + i * (w + 50), y: TOP + 2, w, h, v: "t", ps: listed(x, z, { air: .72, b: "a1" }) }))] };
  },
  closing(s, F, L, n) {
    const more = [...s.items.map((x) => x.r), ...s.paras]; return LAY.title({ ...s, sub: more[0] || null, by: more.slice(1), kind: "closing" }, F, L, n);
  },
};
const partOf = (t) => { const m = /^(?:part|chapter|section|module|unit|teil|kapitel|parte|cap[ií]tulo|partie|chapitre|часть|раздел)\s+(?:\d+|[ivx]+|one|two|three|four|five|six|seven|eins|zwei|drei|uno|dos|tres|une?|deux|trois)\s*[:.–—-]\s*(?=\S)/iu.exec(t || ""); return m ? t[m[0].length].toUpperCase() + t.slice(m[0].length + 1) : t; };
const headF = (F, L) => (L.serif && F.s ? { ...F, b: F.s, bi: F.s } : F), idOf = (L) => Object.keys(LOOKS).find((k) => LOOKS[k] === L);
/** The title beside a picture is not as wide */
const narrow = (o, s, F, L, w) => o.map((x) => { if (x.ph !== "title") return { ...x, w }; const f = titled(s.title, F, L, { w }); return { ...x, w, in: [0, 0, w - f.w, 0], ps: f.ps }; });
const shift = (o, dx, dy) => ({ ...o, x: o.x + dx, y: o.y + dy, ...(o.x2 != null ? { x2: o.x2 + dx, y2: o.y2 + dy } : {}), ...(o.d ? { d: o.d.map(([c, ...n]) => [c, ...n.map((v, i) => v + (i % 2 ? dy : dx))]) } : {}), ...(o.kids ? { kids: o.kids.map((k) => shift(k, dx, dy)) } : {}) });
const TIME = /^(?:(?:1[5-9]|20)\d\d(?:\s*[-–/]\s*\d{2,4})?|(?:Q[1-4]|H[12])(?:[\s/'’]*(?:20)?\d\d)?|(?:jan|feb|mar|apr|may|mai|june?|july?|aug|sept?|oct|okt|nov|dec|dez)[a-z]*\.?(?:\s+\d{2,4})?|(?:week|day|month|year|woche|monat|jahr)\s*\d+|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)$/i;
/** The numbers of a table that is nothing but names and numbers of one sort: { cats, sers: [{ name, vals, shown }], code, time } or null */
function numbersOf(t) {
  const head = t.head.map(str), rows = t.rows.map((r) => r.map(str)), n = head.length; if (n < 2 || n > 4 || rows.length < 3 || rows.length > 12) return null;
  if (/^(?:measure|metric|kpi|indicator|figure|statistic|factor|criteri|feature|aspect|attribute|parameter|propert|spec|kennzahl|merkmal|kriteri|indicador|m[eé]trica|caracter[ií]stica|indicateur|crit[eè]re|показател)/i.test(head[0]) || rows.some((r) => /\((?:[a-zA-Z%$€£°/ .]{1,14})\)\s*$/.test(r[0]) || /\b(?:per|rate|rating|average|avg|ratio)\b/i.test(r[0]))) return null;
  if (rows.some((r) => !r[0]) || new Set(rows.map((r) => r[0])).size < rows.length || rows.some((r) => r[0].length > 44)) return null;
  const body = /^(?:total|sum|average|summe|gesamt|durchschnitt|totale?|media|moyenne|promedio)\b/i.test(rows[rows.length - 1][0]) ? rows.slice(0, -1) : rows; if (body.length < 3) return null;
  const get = (x) => { const m = /^(~|≈|about )?\s*([$€£¥₹]?)\s?(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?)\s?(%|°[CF]?|[kKMB]\b|bn|million|billion|[a-zA-Zµ/²³]{1,8}|€)?$/.exec(x || ""); return m ? { v: +m[3].replace(/,/g, ""), unit: `${m[2]}|${m[4] || ""}`, pre: m[2], post: m[4] || "", dec: (m[3].split(".")[1] || "").length, group: m[3].includes(",") } : null; };
  const g = body.map((r) => Array.from({ length: n - 1 }, (_, k) => get(r[k + 1]))); if (g.some((r) => r.some((x) => !x || x.v < 0))) return null;
  const all = g.flat(), unit = all[0].unit; if (all.some((x) => x.unit !== unit) || CODED.test(head.slice(1).join(" "))) return null;
  // columns of very different sizes, or numbers that say which one it is and not how much, are no chart
  const tops = head.slice(1).map((_, k) => Math.max(...g.map((r) => r[k].v))); if (Math.min(...tops) <= 0 || Math.max(...tops) / Math.min(...tops) > 12 || (n > 2 && /%|percent/i.test(head.slice(1).join(" ")) && unit === "|" && head.slice(1).some((h) => !/%|percent/i.test(h)))) return null;
  if (n > 2 && unit === "|" && head.slice(1).some((h) => /[$€£]|\((?:hours?|h|min|kg|km|m|usd|eur|days?)\)/i.test(h)) && new Set(head.slice(1).map((h) => (/\(([^)]*)\)/.exec(h) || [])[1])).size > 1) return null;
  const { pre, post } = all[0], dec = Math.min(2, Math.max(...all.map((x) => x.dec))), group = all.some((x) => x.group) || all.some((x) => x.v >= 10000), q = (x) => (x ? `"${x}"` : ""), sp = post && /\d\s/.test(rows[0][1]) ? " " : "";
  const say = (v) => `${pre}${group ? v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)}${sp}${post}`;
  return { cats: body.map((r) => r[0]), time: body.every((r) => TIME.test(r[0])), code: `${q(pre)}${group ? "#,##0" : "0"}${dec ? `.${"0".repeat(dec)}` : ""}${q(sp + post)}`, sers: head.slice(1).map((name, k) => ({ name: name || `Series ${k + 1}`, vals: g.map((r) => r[k].v), shown: g.map((r) => say(r[k].v)) })) };
}
const CODED = /\b(?:year|phone|zip|code|id|no\.?|number of the|rank|place|page|version|price range)\b/i;
/** Where a list is cut so that both halves are about as long */
function halfWay(items) { const n = items.map((x) => str(x.r).length / 40 + 1 + flat(x.kids) * 1.1), all = n.reduce((a, b) => a + b, 0); let s = 0; for (let i = 0; i < n.length; i++) { s += n[i]; if (s >= all / 2) return Math.max(1, Math.min(items.length - 1, s - all / 2 > n[i] / 2 ? i : i + 1)); } return Math.ceil(items.length / 2); }

/** Slides and a look -> { look, slides: [{ lay, bg, o, title, notes }] } */
export function deck(talk, F, look = "night", { charts = true } = {}) {
  const L = LOOKS[look] || LOOKS.night, out = []; let lists = 0, part = 0;
  const put = (s, r) => { for (const x of [].concat(r)) out.push({ ...x, bg: x.bg || "bg", title: s.title, notes: s.notes }); };
  const tables = (s) => { for (const t of s.tables.slice(1)) { const one = { ...s, tables: [t], key: null, notes: [] }; put(s, (charts && LAY.chart(one, F, L)) || LAY.table(one, F, L)); } };
  const place = (s, deep = 0) => {
    const kind = LAY[s.kind] ? s.kind : "list"; if (kind === "section") part++;
    if (s.kind === "table") { put(s, (charts && LAY.chart(s, F, L)) || LAY.table(s, F, L)); tables(s); if (s.items.length) place({ ...s, kind: "bullets", tables: [], intro: null, key: null, notes: [] }); return; }
    if (s.kind === "code") { if (s.items.length) place({ ...s, kind: "bullets", codes: [], key: null }); for (const c of s.codes) put(s, LAY.code({ ...s, codes: [c] }, F, L)); return; }
    const r = LAY[kind](s, F, L, /^(?:list|agenda|text)$/.test(kind) ? lists++ : out.length, part) || (kind !== "list" && s.items.length ? LAY.list(s, F, L, lists++) : null); if (r) return put(s, r);
    // too much for one slide: as many as it takes, the same title on each
    const a = s.items.length > 1 ? s.items : s.items.length && s.items[0].kids.length > 1 ? s.items[0].kids : null, two = a ? [a.slice(0, halfWay(a)), a.slice(halfWay(a))] : null;
    if (two && deep < 5) return two.forEach((it, i) => place({ ...s, kind: "bullets", items: it, over: s.over, key: i ? s.key : null, notes: i ? [] : s.notes, intro: i ? null : s.intro }, deep + 1));
    if (s.paras.length > 1 && deep < 5) { const c = Math.ceil(s.paras.length / 2); return [s.paras.slice(0, c), s.paras.slice(c)].forEach((p, i) => place({ ...s, paras: p, notes: i ? [] : s.notes }, deep + 1)); }
    // one single thing longer than a slide: as large as it goes
    const all = [...s.items.map((x) => x.r), ...s.paras], f = fit((z) => all.map((q) => T(q, { z, before: 6 })), W - 2 * M, END - TOP, 16, 8, F, L); put(s, { lay: "list", o: [...top(s, F, L), { s: "text", ph: "body", name: "Text", x: M, y: TOP, w: W - 2 * M, h: END - TOP, v: "t", ps: f.ps }] });
  };
  talk.slides.forEach((s) => place({ ...s, over: s.part && s.part !== s.title ? partOf(s.part) : null }));
  return { look: idOf(L), title: talk.title, slides: out };
}

// ------------------------------------------------------------ objects -> marks, for the screen and for a PDF
/** Where the number of the slide stands: at the left, where no picture ever is, or beside the panel */
export const NUMBER = (lay) => ({ x: lay === "side" ? W - M - 60 : M, y: 503, w: 60, h: 16, v: "m" });
const round = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); const k = r * (1 - K); return r < .3 ? [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]] : [["M", x + r, y], ["L", x + w - r, y], ["C", x + w - k, y, x + w, y + k, x + w, y + r], ["L", x + w, y + h - r], ["C", x + w, y + h - k, x + w - k, y + h, x + w - r, y + h], ["L", x + r, y + h], ["C", x + k, y + h, x, y + h - k, x, y + h - r], ["L", x, y + r], ["C", x, y + k, x + k, y, x + r, y], ["Z"]]; };
/** The two ends of a run of colours at an angle, as PowerPoint measures it */
const across = (x, y, w, h, ang) => { const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), l = (Math.abs(w * c) + Math.abs(h * s)) / 2; return { x: x + w / 2 - c * l, y: y + h / 2 - s * l, x2: x + w / 2 + c * l, y2: y + h / 2 + s * l }; };
export function marksOf(slide, F, L, number) {
  const marks = [], links = [], text = (o) => { const t = words(o, F, L), dy = o.v === "m" ? (o.h - t.h) / 2 : o.v === "b" ? o.h - t.h : 0; marks.push(...t.marks.map((m) => down(m, o.y + dy, o.x))); links.push(...t.links.map((q) => ({ ...q, x: q.x + o.x, y: q.y + o.y + dy }))); };
  const shape = (o, d) => { const a = o.a != null ? { a: o.a } : {}; if (o.fill && o.fill.g) marks.push({ d, g: { ...across(o.x, o.y, o.w, o.h, o.fill.ang), at: o.fill.g.map(([t, c]) => [t, hex(L, c)]) }, ...a }); else if (o.fill) marks.push({ d, c: hex(L, o.fill), ...a }); if (o.line) marks.push({ d, pen: o.line.w, c: hex(L, o.line.c), ...(o.line.a != null && o.line.a !== 1 ? { a: o.line.a } : {}) }); };
  /** A chart as PowerPoint will draw it from the same numbers */
  const drawn = (o) => {
    const { plot: p, cats, sers, z } = o, k = sers.length, n = cats.length, bar = o.dir === "bar", band = (bar ? p.h : p.w) / n, thick = band / (k + o.gap), lh = z * 1.221, base = (h) => (h - lh) / 2;
    if (k > 1) { const names = sers.map((s) => wideOf([{ t: s.name }], 14, F)), all = names.reduce((a, b) => a + b + 34, -22); let x = W / 2 - all / 2; sers.forEach((s, i) => { marks.push({ x, y: TOP + 7, w: 9, h: 9, c: hex(L, o.tone[i]) }); text({ x: x + 14, y: TOP + 2, w: names[i] + 20, h: 20, v: "t", ps: [T(s.name, { z: 14, c: "soft" })] }); x += names[i] + 34; }); }
    cats.forEach((c, i) => {
      if (bar) text({ x: o.x, y: p.y + i * band, w: p.x - o.x - 10, h: band, v: "m", ps: [T(c, { z, c: "ink", al: "r" })] }); else text({ x: p.x + i * band - 4, y: p.y + p.h + z * .45, w: band + 8, h: lh * 1.2, v: "t", ps: [T(c, { z, c: "soft", al: "c" })] });
      sers.forEach((s, j) => { const len = (s.vals[i] / o.max) * (bar ? p.w : p.h), at = i * band + thick * (o.gap / 2 + j); if (bar) { marks.push({ x: p.x, y: p.y + at, w: len, h: thick, c: hex(L, o.tone[j]) }); text({ x: p.x + len + 6, y: p.y + at, w: 200, h: thick, v: "m", ps: [T(s.shown[i], { z: k > 1 ? z * .84 : z, b: 1, c: "ink" })] }); } else { marks.push({ x: p.x + at, y: p.y + p.h - len, w: thick, h: len, c: hex(L, o.tone[j]) }); text({ x: p.x + at - 30, y: p.y + p.h - len - lh - 2, w: thick + 60, h: lh, v: "b", ps: [T(s.shown[i], { z: k > 1 ? z * .84 : z, b: 1, c: "ink", al: "c" })] }); } });
    });
  };
  const walk = (o) => {
    if (o.s === "group") return o.kids.forEach(walk);
    if (o.s === "line") return marks.push({ x: o.x, y: o.y, x2: o.x2, y2: o.y2, w: o.w, c: hex(L, o.c), ...(o.a != null ? { a: o.a } : {}) });
    if (o.s === "chart") return drawn(o);
    if (o.s === "table") { let y = o.y; o.rows.forEach((r) => { let x = o.x; r.cells.forEach((c, k) => { const w = o.cols[k]; if (c.fill) marks.push({ x, y, w: w + (k < r.cells.length - 1 ? .5 : 0), h: r.h, c: hex(L, c.fill) }); if (c.b) marks.push({ x, y: y + r.h - 1, w, h: 1, c: hex(L, "soft"), a: c.b }); text({ x, y, w, h: r.h, in: [o.px, 0, o.px, 0], v: "m", ps: c.ps }); x += w; }); y += r.h; }); return; }
    if (o.s === "rect") shape(o, round(o.x, o.y, o.w, o.h, 0)); else if (o.s === "round") shape(o, round(o.x, o.y, o.w, o.h, o.r)); else if (o.s === "oval") shape(o, circle(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2)); else if (o.s === "path") shape(o, o.d);
    if (o.ps) text(o);
  };
  marks.push({ x: 0, y: 0, w: W, h: H, c: hex(L, slide.bg) }); slide.o.forEach(walk);
  if (number && !/^(?:cover|section)$/.test(slide.lay)) text({ ...NUMBER(slide.lay), ps: [T(String(number), { z: 11, c: "soft", al: slide.lay === "side" ? "r" : "l" })] });
  return { marks, links };
}
/** All of it as pdf.js wants it */
export const pagesOf = (d, F) => { const L = LOOKS[d.look]; return { w: W, h: H, title: d.title, heads: d.slides.map((s, i) => ({ t: s.title || `${i + 1}`, n: 1, page: i, y: 0 })), pages: d.slides.map((s, i) => marksOf(s, F, L, i + 1)) }; };
