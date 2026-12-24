// The city on the page for teams. Every window is a seat: the house in front has exactly a hundred, the towers behind it hold the rest.
// This file only knows where things stand and how they are drawn; seats.js turns the lights on.

const INK = "#070a17", TAU = Math.PI * 2;
const random = (s) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mixed = (list, r) => { for (let i = list.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]]; } return list; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// far, middle, near: the wall, its line, the two kinds of roof, their rims, a dark window
const LAYERS = [
  { wall: ["#4a3483", "#453a86"], line: "#2b1d58", roof: ["#3a2a70", "#36477f"], rim: "#a5678f", dark: "#3c2a72" },
  { wall: ["#302569", "#283567"], line: INK, roof: ["#28255e", "#235161"], rim: "#e0935a", dark: "#211a52" },
  { wall: ["#241d56", "#1f3a57"], line: INK, roof: ["#1c1f4e", "#1f5a62"], rim: "#f2a35c", dark: "#17133f" },
];
const WARM = ["#ffd98f", "#ffc872", "#ffb557", "#ffe7b8", "#ffd07d", "#ffbd62"], COOL = ["#a9e6d8", "#ffa9b4"];
export const HOUSE = 100, MOST = 10000;

/** Where everything stands on a canvas this large (in CSS pixels). low: how much of its foot the clouds of the next part cover.
 * For the page "Are you normal" (normal.js): most: how many windows, second: false for no board on the tower, wide: the width of the
 * board on the house in windows, over: room kept free above the house, phone: the house in the middle on a large canvas too. */
export function plan(W, H, low = 60, { most = MOST, second = true, wide = 5.6, over = 0, phone = W < 760 } = {}) {
  const r = random(23), u = phone ? 1 : clamp(W / 1440, .8, 1.5), ground = H;
  // the house: three floors of 8 windows, three of 10, three of 12, and a ground floor of 12 where the door takes two
  const cw = Math.min(phone ? W * .0585 : 35 * u, (H * .93 - low - over) / 17.5), ch = cw * 1.08, mid = W * (phone ? .43 : .7), house = { cw, ch, tiers: [], windows: [], mid };
  let y = ground - low - cw * .18;
  for (const [cols, rows] of [[12, 1], [12, 3], [10, 3], [8, 3]]) {
    const w = cols * cw + cw * .9, h = rows * ch + cw * .34, x = mid - w / 2;
    house.tiers.push({ x, y: y - h, w, h, cols, rows });
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (rows === 1 && (i === 5 || i === 6)) continue;                       // the door
      house.windows.push({ x: x + cw * .45 + i * cw + cw * .13, y: y - h + cw * .17 + j * ch + ch * .1, w: cw * .74, h: ch * .78, kind: r() * 7 | 0, tone: r(), front: true });
    }
    y -= h + (rows === 1 ? cw * .5 : cw * .82);
  }
  house.top = y;                                                              // where the last roof begins; it is 2 windows high
  house.sign = { x: mid, y: y - cw * 1.62, w: cw * wide, h: cw * 1.75, foot: y - cw * .9, text: "$1.99 a seat" };

  // the towers: low on the left, where the words stand, high around the house
  const tall = (x) => (phone ? .74 + .26 * Math.sin((x / W) * Math.PI) : .23 + .77 * smooth((x / W - .43) / .17)), towers = [];
  const put = (z, x, w, h) => towers.push(tower(z, x, w, h, ground, r));
  for (let x = -30 * u; x < W + 30 * u;) { const w = (58 + r() * 48) * (phone ? .62 : u); put(0, x, w, H * (.6 + r() * .33) * tall(x + w / 2)); x += w * (.96 + r() * .3); }
  for (let x = -50 * u; x < W + 40 * u;) { const w = (74 + r() * 60) * (phone ? .6 : u); put(1, x, w, H * (.36 + r() * .3) * tall(x + w / 2)); x += w * (1.08 + r() * .46); }
  // one tower carries the second price
  const lw = phone ? W * (second ? .3 : .2) : 148 * u, lx = phone ? W * .845 - lw / 2 : W * .925 - lw / 2, mark = tower(1, lx, lw, H * (phone ? .74 : .7), ground, r); towers.push(mark);
  for (let x = -40 * u; x < W + 40 * u;) { const w = (66 + r() * 52) * (phone ? .62 : u); put(2, x, w, H * (.17 + r() * .15) * (.55 + .45 * tall(x + w / 2))); x += w * (1.2 + r() * .7); }
  const sw = phone ? W * .33 : 178 * u, sign = { x: Math.min(lx + lw / 2, W - sw / 2 - 8), y: mark.peak - sw * .17, w: sw, h: sw * .3, foot: mark.peak + 5, text: "$1.00 a seat" };

  // small windows for all the towers: as large as they can be with enough of them in sight
  const boxes = towers.flatMap((t, i) => t.boxes.map((b) => ({ ...b, i }))), front = [...house.tiers.map((t) => ({ x: t.x - cw * .7, y: t.y - cw * .95, w: t.w + cw * 1.4, h: t.h + cw })), { x: mid - cw * 4.6, y: house.top - cw * 2.2, w: cw * 9.2, h: cw * 2.3 }, { x: mid - cw * 7.7, y: ground - low - cw * .5, w: cw * 15.4, h: low + cw }];
  const signs = (second ? [house.sign, sign] : [house.sign]).map((s) => ({ x: s.x - s.w / 2, y: s.y - s.h / 2, w: s.w, h: s.h })), need = most - HOUSE;
  const hidden = (a, i) => { for (const b of front) if (cut(a, b)) return true; for (const b of signs) if (cut(a, b)) return true; for (const b of boxes) if (b.i > i && cut(a, b)) return true; return a.y + a.h > ground - low * .8 || a.x < 1 || a.x + a.w > W - 1; };
  const all = (s) => towers.map((t, i) => cells(t, s).filter((a) => !hidden(a, i)));
  let a = phone ? 3.3 : 4.5 * u, b = 13; for (let i = 0; i < 11; i++) { const s = (a + b) / 2; if (all(s).reduce((n, l) => n + l.length, 0) >= need) a = s; else b = s; }
  // the tower with the second price lights up first, then the ones beside the house; one of which little is seen comes with the last
  const lists = all(a), size = a, order = towers.map((t, i) => ({ i, d: Math.abs(t.x + t.w / 2 - mid) / W - t.z * .07 + (lists[i].length < 60 ? .3 : 0) - (t === mark ? 9 : 0) })).sort((p, q) => p.d - q.d);
  const far = order.flatMap(({ i }) => mixed(lists[i], r).map((w) => ({ ...w, z: towers[i].z, tone: r() })));
  // on a small screen there are fewer windows than people: then each of them stands for a few
  const each = Math.max(1, need / far.length), windows = [...mixed(house.windows, r), ...far.slice(0, need)];
  return { W, H, u, low, phone, house, towers, mark, sign, size, windows, each, seen: far.length };
}
const cut = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** One tower: up to three storeys that get narrower, each under its own roof. boxes: what it hides of the towers behind it. */
function tower(z, x, w, h, ground, r) {
  const n = h > w * 3.1 ? 3 : h > w * 1.7 ? 2 : 1, kind = r() < .36 ? 1 : 0, roof = w * .2, parts = [], boxes = []; let y = ground, left = h - w * .34;
  for (let k = 0; k < n; k++) {
    const pw = w * (1 - k * .17), part = k === n - 1 ? left : left * (n - k === 3 ? .44 : .56), px = x + (w - pw) / 2;
    parts.push({ x: px, y: y - part, w: pw, h: part }); boxes.push({ x: px, y: y - part, w: pw, h: part }); y -= part; left -= part;
    boxes.push({ x: px - w * .07, y: y - roof * .75, w: pw + w * .14, h: roof * .8 });
  }
  const last = parts[n - 1]; boxes.push({ x: last.x, y: y - w * .34, w: last.w, h: w * .34 });
  return { z, x, w, h, kind, parts, boxes, roof, peak: y - w * .34 };
}
/** The windows of a tower, s wide each with the wall around them. */
function cells(t, s) {
  const out = [], sy = s * 1.27;
  t.parts.forEach((p, k) => {
    const cols = Math.floor((p.w - s * 1.1) / s), top = p.y + (k === t.parts.length - 1 ? s * .7 : t.roof * .34 + s * .5), rows = Math.floor((p.y + p.h - top - s * .3 - (k ? t.roof * .62 : 0)) / sy), x0 = p.x + (p.w - cols * s) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ x: x0 + i * s + s * .2, y: top + j * sy, w: s * .6, h: sy * .64 });
  });
  return out;
}

// ------------------------------------------------------------------------------------------------ drawing
/** A roof with eaves that turn up: from y (its lower edge) h upwards, o further out than the wall on both sides. */
function roof(c, x, y, w, h, o, fill, rim, line, lw, tiles) {
  c.beginPath(); c.moveTo(x - o, y - h * .3); c.quadraticCurveTo(x + w * .02, y - h * .34, x + w * .15, y - h); c.lineTo(x + w * .85, y - h); c.quadraticCurveTo(x + w * .98, y - h * .34, x + w + o, y - h * .3);
  c.quadraticCurveTo(x + w + o * .1, y, x + w * .88, y); c.lineTo(x + w * .12, y); c.quadraticCurveTo(x - o * .1, y, x - o, y - h * .3); c.closePath(); c.fillStyle = fill; c.fill();
  if (tiles) {
    c.strokeStyle = line; c.lineWidth = Math.max(.6, lw * .42); c.globalAlpha = .55; c.beginPath();
    for (let i = 1; i < tiles; i++) { const k = i / tiles; c.moveTo(x + w * (.15 + .7 * k), y - h); c.quadraticCurveTo(x + w * (.06 + .88 * k), y - h * .4, x - o * .45 + (w + o * .9) * k, y - h * .06); }
    c.stroke(); c.globalAlpha = 1;
  }
  c.strokeStyle = rim; c.lineWidth = lw * 1.15; c.beginPath(); c.moveTo(x - o * .82, y - h * .22); c.quadraticCurveTo(x - o * .02, y - lw * .9, x + w * .12, y - lw * .9); c.lineTo(x + w * .88, y - lw * .9); c.quadraticCurveTo(x + w + o * .02, y - lw * .9, x + w + o * .82, y - h * .22); c.stroke();
  c.strokeStyle = line; c.lineWidth = lw; c.beginPath(); c.moveTo(x - o, y - h * .3); c.quadraticCurveTo(x + w * .02, y - h * .34, x + w * .15, y - h); c.lineTo(x + w * .85, y - h); c.quadraticCurveTo(x + w * .98, y - h * .34, x + w + o, y - h * .3);
  c.quadraticCurveTo(x + w + o * .1, y, x + w * .88, y); c.lineTo(x + w * .12, y); c.quadraticCurveTo(x - o * .1, y, x - o, y - h * .3); c.closePath(); c.stroke();
}
const box = (c, x, y, w, h, fill, line, lw) => { c.fillStyle = fill; c.fillRect(x, y, w, h); if (line) { c.strokeStyle = line; c.lineWidth = lw; c.strokeRect(x, y, w, h); } };

/** The whole city with every light off. */
export function dark(c, P) {
  c.lineJoin = c.lineCap = "round";
  const at = new Map(); P.windows.slice(HOUSE).forEach((w) => at.set(w, 1));
  P.towers.forEach((t) => {
    const L = LAYERS[t.z], lw = (t.z ? 2.1 : 1.3) * P.u;
    t.parts.forEach((p, k) => {
      box(c, p.x, p.y, p.w, p.h, L.wall[t.kind], L.line, lw);
      c.fillStyle = "rgba(7, 10, 23, .2)"; c.fillRect(p.x + p.w * .84, p.y, p.w * .16, p.h);
      if (k < t.parts.length - 1) roof(c, t.parts[k + 1].x, p.y + t.roof * .12, t.parts[k + 1].w, t.roof * .72, t.w * .13, L.roof[t.kind], L.rim, L.line, lw, t.z ? Math.round(t.w / (13 * P.u)) : 0);
    });
    const p = t.parts[t.parts.length - 1]; roof(c, p.x, p.y + t.roof * .12, p.w, t.w * .4, t.w * .1, L.roof[t.kind], L.rim, L.line, lw, t.z ? Math.round(t.w / (13 * P.u)) : 0);
    c.fillStyle = L.dark; for (const w of cells(t, P.size)) if (w.y + w.h < P.H) c.fillRect(w.x, w.y, w.w, w.h);
  });
  house(c, P);
}

function house(c, P) {
  const { cw, tiers, windows, mid, top } = P.house, lw = Math.max(1.7, cw * .085), teal = "#22666a", rim = "#f2a35c", wall = "#6a3a5b";
  // the terrace it stands on, with steps up to the door
  const y0 = tiers[0].y + tiers[0].h, half = tiers[0].w / 2; c.beginPath(); c.moveTo(mid - half - cw * .5, y0); c.lineTo(mid + half + cw * .5, y0); c.lineTo(mid + half + cw * 1.3, P.H + lw * 2); c.lineTo(mid - half - cw * 1.3, P.H + lw * 2); c.closePath();
  c.fillStyle = "#33204f"; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); c.strokeStyle = rim; c.lineWidth = lw * .9; c.beginPath(); c.moveTo(mid - half - cw * .5, y0 + lw * 1.6); c.lineTo(mid + half + cw * .5, y0 + lw * 1.6); c.stroke();
  for (let i = 0; i < 4; i++) box(c, mid - cw * (1.05 + i * .2), y0 + i * cw * .3 + lw, cw * (2.1 + i * .4), cw * .3, i % 2 ? "#a8674f" : "#c17a58", INK, lw * .8);
  tiers.forEach((t, k) => {
    box(c, t.x, t.y, t.w, t.h, k ? wall : "#4d2847", INK, lw);
    c.fillStyle = "rgba(20, 8, 34, .28)"; c.fillRect(t.x, t.y, t.w, cw * .3); c.fillRect(t.x + t.w - cw * .42, t.y, cw * .42, t.h);
    c.strokeStyle = "#8d5166"; c.lineWidth = lw * .8; c.beginPath(); for (let j = 1; j < t.rows; j++) { const y = t.y + cw * .17 + j * P.house.ch; c.moveTo(t.x + lw, y); c.lineTo(t.x + t.w - lw, y); } c.stroke();
    if (k) { const o = cw * (k === 1 ? .7 : .62), low = tiers[k - 1]; roof(c, t.x + cw * .1, low.y + cw * .1, t.w - cw * .2, k === 1 ? cw * .62 : cw * .94, (low.w - t.w) / 2 + o, teal, rim, INK, lw, t.cols + 2); }
  });
  const last = tiers[tiers.length - 1]; roof(c, last.x, last.y + cw * .12, last.w, cw * 2.05, cw * .95, teal, rim, INK, lw * 1.1, 13);
  box(c, last.x + last.w * .13, last.y - cw * 2.12, last.w * .74, cw * .34, "#2b7a79", INK, lw);                                   // the ridge
  for (const w of windows) { box(c, w.x, w.y, w.w, w.h, "#2a1840", INK, lw * .9); c.strokeStyle = "rgba(141, 81, 102, .55)"; c.lineWidth = lw * .5; c.beginPath(); c.moveTo(w.x + w.w / 2, w.y); c.lineTo(w.x + w.w / 2, w.y + w.h); c.stroke(); }
  // the door is open, with a light over it
  const g = tiers[0], dw = cw * 1.7, dh = g.h * .86, dx = mid - dw / 2, dy = g.y + g.h - dh; box(c, dx, dy, dw, dh, "#ffcf7d", INK, lw); c.fillStyle = "#ffe9bf"; c.fillRect(dx + dw * .3, dy + lw, dw * .4, dh - lw);
  for (const s of [-1, 1]) { const x = mid + s * cw * 1.18; c.beginPath(); c.ellipse(x, g.y + cw * .42, cw * .2, cw * .26, 0, 0, TAU); c.fillStyle = "#ff9a4d"; c.fill(); c.strokeStyle = INK; c.lineWidth = lw * .8; c.stroke(); }
}

/** One pine, as they stand in RAMen's pictures. */
function pine(c, x, y, h, fill, lw) {
  const w = h * .5; c.beginPath(); c.moveTo(x, y - h);
  for (const [k, a] of [[.38, .3], [.68, .42], [1, .52]]) { c.quadraticCurveTo(x + w * a * .5, y - h * (1 - k) - h * .06, x + w * a, y - h * (1 - k)); c.lineTo(x + w * a * .56, y - h * (1 - k) - h * .015); }
  for (const [k, a] of [[1, .52], [.68, .42], [.38, .3]]) { c.lineTo(x - w * a * .56, y - h * (1 - k) - h * .015); c.lineTo(x - w * a, y - h * (1 - k)); c.quadraticCurveTo(x - w * a * .5, y - h * (1 - k) - h * .06, x - w * a * (k > .5 ? .34 : 0), y - h * (1 - k) - h * .3); }
  c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
}
export function trees(c, P) {
  const r = random(5), { cw, tiers, mid } = P.house, g = tiers[0], y = P.H - P.low * .1, lw = Math.max(1.5, cw * .075), spots = [[-.62, 2.9], [-.72, 2.1], [.61, 3.2], [.72, 2.3], [.53, 1.7], [-.54, 1.6]];
  c.lineJoin = c.lineCap = "round"; for (const [k, h] of spots) pine(c, mid + g.w * k, y, cw * h + P.low * .8, r() < .5 ? "#1f5a62" : "#1b4458", lw);
}

/** Window i with its light on. fresh: it has just come on. */
export function light(c, P, i, fresh = false) {
  const w = P.windows[i]; if (!w) return;
  if (!w.front) { c.fillStyle = fresh ? "#fffdf0" : w.tone > .965 ? COOL[w.tone > .985 ? 1 : 0] : WARM[(w.tone * 97 | 0) % WARM.length]; c.fillRect(w.x, w.y, w.w, w.h); return; }
  const m = Math.max(1, P.house.cw * .045), x = w.x + m, y = w.y + m, W = w.w - m * 2, H = w.h - m * 2, tone = fresh ? "#fffbe6" : WARM[(w.tone * 97 | 0) % WARM.length];
  c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.fillStyle = tone; c.fillRect(x, y, W, H);
  if (!fresh) {
    c.fillStyle = "rgba(255, 250, 226, .75)"; c.beginPath(); c.arc(x + W * .5, y + H * .3, W * .42, 0, TAU); c.fill(); c.fillStyle = "#9a4f2b";
    const body = (cx, s = 1) => { c.beginPath(); c.arc(cx, y + H * .5, W * .15 * s, 0, TAU); c.fill(); c.beginPath(); c.ellipse(cx, y + H * 1.02, W * .29 * s, H * .37 * s, 0, 0, TAU); c.fill(); };
    if (w.kind === 0) body(x + W * .5);
    else if (w.kind === 1) { body(x + W * .36, .92); c.fillStyle = "#5a2a3f"; c.fillRect(x + W * .58, y + H * .66, W * .32, H * .24); }                      // at a screen
    else if (w.kind === 2) { c.fillStyle = "#2f7a63"; for (const [a, b, s] of [[.34, .62, .14], [.5, .5, .16], [.66, .62, .14]]) { c.beginPath(); c.ellipse(x + W * a, y + H * b, W * s, H * .17, 0, 0, TAU); c.fill(); } c.fillStyle = "#9a4f2b"; c.fillRect(x + W * .34, y + H * .74, W * .32, H * .26); }   // a plant
    else if (w.kind === 3) { c.fillStyle = "#e8825a"; c.fillRect(x, y, W * .24, H); c.fillRect(x + W * .76, y, W * .24, H); }                               // curtains
    else if (w.kind === 4) { c.fillRect(x + W * .47, y, W * .06, H * .2); c.beginPath(); c.moveTo(x + W * .3, y + H * .42); c.lineTo(x + W * .4, y + H * .18); c.lineTo(x + W * .6, y + H * .18); c.lineTo(x + W * .7, y + H * .42); c.closePath(); c.fill(); }   // a lamp
    else if (w.kind === 5) { body(x + W * .32, .8); body(x + W * .7, .8); }                                                                               // two of them
  }
  c.restore();
}
export function off(c, P, i) { const w = P.windows[i]; if (w) c.clearRect(w.x - .5, w.y - .5, w.w + 1, w.h + 1); }

/** A price (or another text) on its board, lit or not. */
export function board(c, P, which, on, font = "sans-serif", text = "") {
  const s = which ? P.sign : P.house.sign, lw = Math.max(2, s.h * .06), x = s.x - s.w / 2, y = s.y - s.h / 2;
  c.strokeStyle = INK; c.lineWidth = lw * 1.7; c.beginPath(); for (const k of [-.3, .3]) { c.moveTo(s.x + s.w * k, s.y); c.lineTo(s.x + s.w * k, s.foot); } c.stroke();
  if (on) { const R = Math.min(s.w * .86, s.y - 1), g = c.createRadialGradient(s.x, s.y, s.h * .2, s.x, s.y, R); g.addColorStop(0, "rgba(255, 178, 92, .5)"); g.addColorStop(.5, "rgba(255, 150, 90, .2)"); g.addColorStop(1, "rgba(255, 150, 90, 0)"); c.fillStyle = g; c.fillRect(s.x - R, s.y - R, R * 2, R * 2); }
  const R = s.h * .17; c.beginPath(); c.moveTo(x + R, y); c.lineTo(x + s.w - R, y); c.quadraticCurveTo(x + s.w, y, x + s.w, y + R); c.lineTo(x + s.w, y + s.h - R); c.quadraticCurveTo(x + s.w, y + s.h, x + s.w - R, y + s.h); c.lineTo(x + R, y + s.h); c.quadraticCurveTo(x, y + s.h, x, y + s.h - R); c.lineTo(x, y + R); c.quadraticCurveTo(x, y, x + R, y); c.closePath();
  c.fillStyle = on ? "#ffe3ae" : "#2a2258"; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke();
  c.strokeStyle = on ? "#f0803c" : "#463b7c"; c.lineWidth = lw * .55; c.strokeRect(x + s.h * .11, y + s.h * .11, s.w - s.h * .22, s.h * .78);
  c.font = `860 ${s.h * .5}px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; if ("letterSpacing" in c) c.letterSpacing = `${-s.h * .022}px`; c.fillStyle = on ? "#5c1f10" : "#6f64ab"; c.fillText(text || s.text, s.x, s.y + s.h * .035); if ("letterSpacing" in c) c.letterSpacing = "0px";
}
