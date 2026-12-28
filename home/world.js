// The way through RAMen's world: over the town to the shop on the hill, in at the door, along the shelf, out through the
// round window, down the street where every AI has its stall, past the noodle train, up to the bowl, and home at dawn.
// t counts the scenes: 0 hill, 1 door, 2 shelf, 3 window, 4 street, 5 train, 6 bowl, 7 home. Units: see flight.js.

import { clamp, lerp, smooth } from "./flight.js";
const pen = CanvasRenderingContext2D.prototype; if (!pen.roundRect) pen.roundRect = function (x, y, w, h, r) { const k = Math.min(r, w / 2, h / 2); this.moveTo(x + k, y); this.arcTo(x + w, y, x + w, y + h, k); this.arcTo(x + w, y + h, x, y + h, k); this.arcTo(x, y + h, x, y, k); this.arcTo(x, y, x + w, y, k); this.closePath(); };      // Safari before 16

const INK = "#0b0714", TAU = Math.PI * 2;
const rnd = (seed) => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };

// ------------------------------------------------------------ what code draws
/** Which of the 16 x 16 fields of a drawing with a hole are full, partly painted or empty (see flight.js) */
const holed = (inside) => { let s = ""; const k = (i) => { const r = Math.floor(i / 16), c = i % 16; let n = 0; for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) n += inside((c - .15 + (a * 1.3) / 8) / 16, (r - .15 + (b * 1.3) / 8) / 16) ? 1 : 0; return n === 81 ? 0 : n ? 1 : 2; }; for (let i = 0; i < 256; i += 2) s += (k(i) * 4 + k(i + 1)).toString(16); return s; };
export const DRAWN = {
  glow: { size: [256, 256], draw(c, w, h) { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(255,190,96,1)"); g.addColorStop(.34, "rgba(255,160,70,.5)"); g.addColorStop(.7, "rgba(255,130,60,.14)"); g.addColorStop(.86, "rgba(255,125,60,.05)"); g.addColorStop(1, "rgba(255,120,60,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); } },
  rope: { size: [1024, 200], draw(c, w, h) { c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = i / 60; c.lineTo(x * w, 8 + (h - 24) * (1 - (2 * x - 1) ** 2)); } c.stroke(); } },
  planks: { size: [1024, 1024], repeat: true, full: true, draw(c, w, h) {
    const r = rnd(5), n = 6, col = ["#8a4f2b", "#7d4526", "#95592f", "#814a28", "#8d5230", "#784123"]; c.fillStyle = col[0]; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const y = (i * h) / n, s = r() * w; c.fillStyle = col[i]; c.fillRect(0, y, w, h / n); c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.moveTo(s, y); c.lineTo(s, y + h / n); c.stroke(); c.lineWidth = 3; c.globalAlpha = .5; for (let k = 0; k < 5; k++) { const x = r() * w * .8, yy = y + (.2 + r() * .6) * (h / n); c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 60 + r() * 160, yy); c.stroke(); } c.globalAlpha = 1; } } },
  stones: { size: [1024, 1024], repeat: true, full: true, draw(c, w, h) {
    const r = rnd(11), rows = 9, col = ["#3d3b7a", "#474690", "#35336b", "#514f9c", "#403e80", "#2f2d62"], rh = h / rows; c.fillStyle = "#161233"; c.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) { const cuts = []; let x = r() * 60; const x0 = x; while (x < w + x0 - 60) { cuts.push(x); x += 90 + r() * 80; } for (let i = 0; i < cuts.length; i++) { const a = cuts[i], b = i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + w, f = col[Math.floor(r() * col.length)], g = r() * 10; for (const o of [0, -w]) { c.beginPath(); c.roundRect(a + o + 6, j * rh + 6 + g * .3, b - a - 12, rh - 12 - g * .4, 26 + g); c.fillStyle = f; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.globalAlpha = .35; c.lineWidth = 4; c.strokeStyle = "#8a88d8"; c.beginPath(); c.moveTo(a + o + 30, j * rh + 18); c.lineTo(a + o + Math.max(34, (b - a) * .55), j * rh + 18); c.stroke(); c.globalAlpha = 1; } } } } },
  wall: { size: [1024, 1360], cells: holed((u, v) => Math.hypot(u - .5, ((v - .47) * 1360) / 1024) < .216), draw(c, w, h) {          // plum wall with a round hole: the window
    c.fillStyle = "#4a1d42"; c.fillRect(0, 0, w, h); c.globalAlpha = .5; c.fillStyle = "#3b1636"; for (let i = 0; i < 9; i++) c.fillRect((i * w) / 9 + 20, 0, 6, h); c.globalAlpha = 1;
    for (const [x, y, a, b] of [[0, 0, w, 46], [0, h * .8, w, 34], [0, 0, 40, h], [w - 40, 0, 40, h]]) { c.fillStyle = "#8a4a26"; c.fillRect(x, y, a, b); c.lineWidth = 8; c.strokeStyle = INK; c.strokeRect(x, y, a, b); }
    c.fillStyle = "#6d351f"; c.fillRect(44, h * .8 + 38, w - 88, h * .2); c.lineWidth = 5; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(44 + (i * (w - 88)) / 12, h * .8 + 38); c.lineTo(44 + (i * (w - 88)) / 12, h); c.stroke(); }
    c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(w / 2, h * .47, w * .216, 0, TAU); c.fill(); c.globalCompositeOperation = "source-over"; } },
  noodle: { size: [1024, 256], repeat: true, draw(c, w, h) {
    c.lineCap = "round"; const n = 13; for (let k = 0; k < n; k++) { const y0 = 34 + (k * (h - 68)) / (n - 1), a = 12 + 7 * Math.sin(k * 1.7), p = k * .5, line = () => { c.beginPath(); for (let i = -2; i <= 66; i++) { const x = i / 64; c.lineTo(x * w, y0 + a * Math.sin(x * TAU * 2 + p)); } c.stroke(); };
      c.strokeStyle = INK; c.lineWidth = 25; line(); c.strokeStyle = ["#f6c35b", "#eeb04a", "#fbd27a"][k % 3]; c.lineWidth = 16; line(); } } },
  dark: { size: [8, 8], full: true, draw(c, w, h) { c.fillStyle = "#1a0a1c"; c.fillRect(0, 0, w, h); } },
};
export const AIS = ["Claude", "ChatGPT", "Gemini", "Grok", "Perplexity", "Copilot", "DeepSeek", "Mistral", "Meta AI", "Poe", "Qwen"];
const LOGO = { ChatGPT: "chatgpt", Claude: "claude", Gemini: "gemini", Grok: "grok", Perplexity: "perplexity", Copilot: "copilot", DeepSeek: "deepseek", Mistral: "mistral", "Meta AI": "metaai", Poe: "poe", Qwen: "qwen" };
/** The logos of the AIs on paper signs, one picture with 4 x 3 fields */
export async function signs(url) {
  const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), "image/svg+xml"), pics = [];
  for (const ai of AIS) {
    const s = doc.getElementById(`lg-${LOGO[ai]}`); if (!s) { pics.push(null); continue; }
    const defs = [...doc.querySelectorAll("defs")].map((d) => d.outerHTML).join(""), im = new Image();
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256" viewBox="${s.getAttribute("viewBox") || "0 0 24 24"}" color="#1c1420" fill="${s.getAttribute("fill") || "currentColor"}">${defs}${s.innerHTML}</svg>`)}`;
    pics.push(await im.decode().then(() => im, () => null));
  }
  return { size: [1024, 576], keep: true, draw(c, w, h) {
    AIS.forEach((ai, i) => { const x = (i % 4) * (w / 4), y = Math.floor(i / 4) * (h / 3), W = w / 4, H = h / 3; c.fillStyle = "#fff6e2"; c.beginPath(); c.roundRect(x + 8, y + 8, W - 16, H - 16, 14); c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); if (pics[i]) c.drawImage(pics[i], x + W / 2 - 44, y + 24, 88, 88); c.fillStyle = "#1c1420"; c.font = "850 34px Inter, sans-serif"; c.textAlign = "center"; c.fillText(ai, x + W / 2, y + H - 26, W - 40); });
  } };
}
/** The curtain over the door, with the name on its four panels */
export async function curtain(url) {
  const im = new Image(); im.src = url; await im.decode(); await document.fonts.load("900 200px Inter", "RAMen").catch(() => {});
  const w = im.naturalWidth, h = im.naturalHeight;
  return { size: [w, h], keep: true, draw(c) { c.drawImage(im, 0, 0, w, h); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; ["R", "A", "M", "en"].forEach((l, i) => { c.font = `900 ${h * .33}px Inter, sans-serif`; c.fillStyle = i < 3 ? "#fff3e2" : "#ffb055"; c.fillText(l, w * [.141, .381, .622, .862][i], h * .415); }); } };
}
export const FILES = {
  first: ["hill", "moon", "door", "pines", "tree", "house1", "house2", "hills", "cloud", "swirl", "swell", "sky4", "catback"],
  room: ["shelf1", "shelf2", "shelf3", "ring", "lantern", "tea"],
  street: ["stall1", "stall2", "stall3", "stall4", "stall5", "stall6", "paper3", "cat", "cat1"],
  far: ["train", "rails", "sun", "feast", "fireworks", "band"],
};
export const PAPERS = ["chart", "lisbon", "email", "game", "quiz", "workout", "cake"];

// ------------------------------------------------------------ where everything stands
// the hill's picture is 3000 x 1615; its door is .0755 wide and .199 high around (.498, .4255)
const HILL = { z: -14, h: 5.32, y: -4.2 }, HW = (HILL.h * 3000) / 1615;
const OPEN = { x: -.002 * HW, y: HILL.y + .0745 * HILL.h, w: .0755 * HW, h: .199 * HILL.h, z: HILL.z + .25 };
const DH = OPEN.h / .6015, DW = (DH * 1360 * 1.09) / 1284;
export const DOOR = { z: OPEN.z, x0: OPEN.x - OPEN.w / 2, x1: OPEN.x + OPEN.w / 2, y0: OPEN.y - OPEN.h / 2, y1: OPEN.y + OPEN.h / 2 };
const FLOOR = DOOR.y0, SH = 3.9, SW = (SH * 2404) / 1539, WALL = -17.6, WIN = { x: SW * 2.5 + 3.05, y: FLOOR + 2.17, r: 1.27 };
export const EYE = FLOOR + 2.02;
/** The four things on the shelf: each takes one step of the way, the camera rests before it, then goes on */
export const STEP = { from: 1.46, len: .33, n: 4, x: (k) => .5 + k * 2.75, at: (k) => STEP.from + k * STEP.len, home: (k) => [STEP.x(k) + [.62, .5, .66, .56][k], EYE + [-.62, .3, -.42, .16][k], WALL + .15] };
const shown = (t) => smooth(STEP.from + .02, STEP.from + .1, t) * (1 - smooth(3.02, 3.14, t));
const title = (t) => smooth(1.2, 1.3, t) * (1 - smooth(1.42, 1.5, t));
const X0 = WIN.x, Y0 = WIN.y, GROUND = Y0 - 1.02, ROW = 3.05, FIRST = -21.6;
const TRAIN = { z: -72, y: Y0 + 3.5 }, FEAST = { z: -100, y: Y0 + 3 }, HOME = { z: -140, y: Y0 - 2 };

/** Positions depend on the window's shape (L.a = width / height): on a phone everything moves closer to the middle */
export function world(L) {
  const p = [], put = (tex, x, y, z, h, o = {}) => p.push({ tex, at: [x, y, z], h, ...o }), side = (v) => v * lerp(.36, 1, clamp((L.a - .45) / 1.15)), phone = L.a < .8;
  // a long row of the same drawing, every other one turned around, so their edges meet
  const row = (tex, x, y, z, h, ratio, n, o) => { for (let k = -n; k <= n; k++) put(tex, x + k * h * ratio * .998, y, z, h, { ...o, flip: k % 2 !== 0 }); };
  // at distance d from the first place, a spot of the window: sx, sy in parts of its height
  const spot = (sx, sy, z) => [sx * -z, sy * -z, z];
  // ---------------------------------------------- 0: the hill at night
  const A = [-1, 1.04];      // from there on we are inside
  const see = (tex, sx, sy, z, sh, o) => { const [x, y] = spot(sx, sy, z); put(tex, x, y, z, sh * -z, { show: A, ...o }); };
  const rim = L.a / 2;      // half the window; what is cut at its outer side stays outside it, however wide
  see("swirl", -Math.max(side(.62), rim - .5), .33, -30, .5, { warp: [.012, 0, 1, 0], drift: [.5, .1, .09] }); see("swirl", Math.max(side(.66), rim - .46), .36, -31, .46, { flip: true, warp: [.012, 0, 1, 0], drift: [.5, .1, .08], phase: 2 });
  see("moon", 0, phone ? -.005 : .008, -26, phone ? .35 : .375, { warp: [.012, .42, 1, 0], glowing: 1, fog: 0 });
  p.push({ tex: "glow", at: spot(0, 0, -26.4), h: 26, glow: true, alpha: .5, show: A, fog: 0 });
  see("cloud", side(-.66), .02, -22, .13, { drift: [.7, .08, .12], fog: .12 }); see("cloud", side(.7), -.04, -20, .15, { flip: true, drift: [.7, .08, .1], phase: 3, fog: .1 });
  see("hills", side(-.3), -.27, -21, .24, { fog: .25 }); see("hills", side(.62), -.29, -19.5, .24, { flip: true, fog: .2 });
  if (L.a > 1.7) { const next = .24 * 4.67 * .998; see("hills", side(-.3) - next, -.27, -21, .24, { flip: true, fog: .25 }); see("hills", side(.62) + next, -.29, -19.5, .24, { fog: .2 }); }
  p.push({ tex: "hill", at: [0, HILL.y, HILL.z], h: HILL.h, show: [-1, 1], fog: 0 });
  for (const s of [-1, 1]) p.push({ tex: "glow", at: [s * .9 + .07, OPEN.y + .25, HILL.z + .1], h: 1.5, glow: true, alpha: .5, show: [-1, 1], phase: s });
  p.push({ tex: "door", at: [OPEN.x - .0061 * DW, OPEN.y + .1604 * DH, OPEN.z], h: DH, w: DW, show: [-1, 1.4], fog: 0, key: OPEN.z });
  for (const s of [-1, 1]) p.push({ tex: "glow", at: [OPEN.x + s * DW * .4, OPEN.y + .33 * DH, OPEN.z + .02], h: .85, glow: true, alpha: .75, show: [-1, 1.4], phase: s * 3 });
  // the curtain opens when we come
  for (const s of [-1, 1]) p.push({ tex: "noren", part: [s < 0 ? .03 : .5, .05, .47, .95], h: OPEN.h * .44, w: OPEN.w * .52, from: "top", show: [-1, 1.4], fog: 0, sway: .012, phase: s, at: (t) => { const k = smooth(.8, 1.04, t); return [OPEN.x + s * (OPEN.w * .25 + k * OPEN.w * .36), DOOR.y1 + .02, OPEN.z + .03 + k * .05]; }, rot: (t) => { const k = smooth(.8, 1.04, t); return [0, -s * k * 1.0, s * k * .22]; } });
  // the town
  const town = [["house2", -.56, -.3, -12.4, .27], ["house1", -.36, -.37, -11.6, .17], ["tree", -.74, -.36, -11.9, .19], ["house1", .55, -.33, -12, .2, true], ["house2", .78, -.31, -11, .29], ["tree", .37, -.375, -11.8, .15, true], ["house1", -.84, -.43, -8.6, .27], ["house2", .6, -.5, -8.2, .3], ["pines", -.6, -.48, -7.4, .25], ["pines", .85, -.43, -6.6, .38, true]];
  for (const [tex, sx, sy, z, sh, flip] of town) see(tex, side(sx), sy, z, sh * (phone ? .8 : 1), { flip, near: [.2, 1.2] });
  see("house1", side(-.36), -.56, -5.6, .27, { near: [.2, 1], flip: true });
  see("house1", side(.5), -.52, -5.4, .3, { near: [.2, 1] });
  see("catback", side(.54), -.325, -5.35, .16, { near: [.2, 1], fog: 0 });
  see("pines", side(-.92), -.32, -4.4, .6, { near: [.2, 1.1] });
  const bank = Math.max(side(.74), L.a / 2 - .2);      // their outer side is cut: it stays outside the window, however wide
  see("swell", -bank, -.49, -3.4, .28, { near: [.2, 1.2], drift: [.1, .02, .2] }); see("swell", Math.max(side(.88), bank), -.5, -3.2, .28, { flip: true, near: [.2, 1.2], drift: [.1, .02, .17], phase: 2 });
  // sky lanterns
  const r = rnd(3);
  for (let i = 0; i < (phone ? 9 : 16); i++) { const z = -5 - r() * 13, left = i % 2 ? 1 : -1, sx = left * side(.3 + r() * .56), sy = -.2 + r() * .6; if (sy > .14 && Math.abs(sx) < (phone ? .3 : .52)) continue; const [x, y] = spot(sx, sy, z), h = .34 + r() * .3, c = i % 4; p.push({ tex: "sky4", part: [[.0, 0, .235, 1], [.26, 0, .225, 1], [.52, 0, .225, 1], [.775, 0, .225, 1]][c], at: [x, y, z], h, show: A, drift: [.14, .2, .25 + r() * .2], phase: i * 1.7, sway: .04, fog: 0, near: [.2, 1] }, { tex: "glow", at: [x, y - .05, z - .01], h: h * 2.4, glow: true, alpha: .5, show: A, drift: [.14, .2, .25], phase: i * 1.7, near: [.2, 1] }); }
  // what the AIs made: it comes out of the bowl, floats beside it, then flies ahead of us in at the door
  const from = spot(0, phone ? -.02 : .0, -25), up = lerp(.08, .035, clamp((L.a - .46) / .12)), rest = phone ? [[-.2, up, -8.2], [.205, up + .01, -8], [-.2, -.15, -7.4], [.2, -.14, -7.6], [-.13, -.015, -14], [.13, -.0, -14], [.02, .155, -16]] : [[-.36, .02, -8.6], [.37, .03, -8.2], [-.6, -.09, -7.4], [.62, -.1, -7.8], [-.68, .2, -10.5], [.69, .21, -10.8], [-.27, -.15, -11.5]];
  PAPERS.forEach((n, i) => { const [sx, sy, z] = rest[i], home = spot(sx, sy, z), big = phone ? [.17, .17, .16, .16, .085, .085, .07][i] : [.24, .24, .27, .26, .21, .21, .13][i], h = big * -z, at0 = .06 + i * .03;
    p.push({ tex: n, show: [-1, 1.02], fog: 0, paper: true, h: (t) => lerp(h, .42, smooth(at0, at0 + .5, t)),
      at: (t, time) => { const k0 = 1 - Math.pow(1 - clamp((time - (L.t0 || 0) - .2 - i * .16) / 1.7), 3), k = smooth(at0, at0 + .56, t), a = i * 1.3 + time * .35, q = home.map((v, j) => lerp(from[j], v, k0)), swirl = (1 - k0) * 2.2 + Math.sin(k * Math.PI) * .9; return [lerp(q[0] + Math.cos(a) * .12, OPEN.x, k) + Math.cos(a * 1.6 + k * 7) * swirl * .6, lerp(q[1] + Math.sin(a * 1.2) * .1, OPEN.y - .1, k) + Math.sin(a * 1.4 + k * 6) * swirl * .5, lerp(q[2], OPEN.z + .1, k)]; },
      rot: (t, time) => { const k = smooth(at0, at0 + .56, t), a = time * .5 + i * 2; return [Math.sin(a * .7) * .13 + k * 2.4 * Math.sin(i + 1), (i % 2 ? -.34 : .34) + Math.sin(a) * .16 + k * 5, (i % 2 ? .05 : -.06) + Math.sin(a * .8) * .04 + k * .8]; },
      alpha: (t, time) => clamp((time - (L.t0 || 0) - .15 - i * .16) / .4) * (1 - smooth(at0 + .5, at0 + .57, t)) }); });

  // ... and lands on the shelf
  PAPERS.forEach((n, i) => { const [x, y] = [[.95, .06], [-.85, -1.06], [2.35, .06], [-2.3, .08], [2.1, -1.08], [-3.4, -1.04], [3.65, -1.02]][i], a = .63 + i * .03, land = (t) => smooth(a, a + .24, t);
    p.push({ tex: n, in: true, show: [.6, 3.4], fog: 0, paper: true, h: .56, bright: (t) => lerp(1, .5, Math.max(shown(t), title(t) * .85)), blur: (t) => .6 * shown(t), alpha: (t) => smooth(a - .04, a, t),
      at: (t) => { const k = land(t); return [lerp(OPEN.x + Math.sin(i * 2) * .25, x, k), lerp(OPEN.y, EYE + y, k) + Math.sin(k * Math.PI) * .5, lerp(DOOR.z - .7, WALL + .16, k)]; }, rot: (t) => { const k = 1 - land(t); return [k * 3.1 * (i % 2 ? 1 : -1), k * 5, (i % 2 ? .07 : -.08) + k]; } },
      { tex: "glow", in: true, show: [.6, 3.05], fog: 0, glow: true, at: [x, EYE + y, WALL + .17], h: 1.9, phase: i, alpha: (t) => .9 * smooth(a + .2, a + .25, t) * (1 - .75 * smooth(a + .3, a + .6, t)) * lerp(1, .5, Math.max(shown(t), title(t) * .8)) }); });

  // ---------------------------------------------- 1, 2: the shop: a wall of shelves, taller than it can be
  const B = [.2, 3.62], In = { in: true, show: B, fog: 0 }, soft = L.small ? 1 : .68;
  for (const show of [[.2, 1.42], [2.86, 3.05]]) put("dark", X0 / 2, EYE, WALL - .4, 14, { ...In, w: X0 + 24, show });      // between them the sky itself is that dark
  for (let k = -1; k < 3; k++) for (let j = 0; j < 2; j++) put(["shelf1", "shelf2", "shelf3"][(k + 3 + j) % 3], k * SW, FLOOR + SH * (.5 + j), WALL, SH, { ...In, bright: (t) => lerp(.62, 1, smooth(.9, 1.15, t)) * lerp(1, .6, title(t)) * lerp(1, .5, shown(t)), blur: (t) => Math.max(1.2 * title(t), 2.1 * shown(t)) * soft });
  p.push({ tex: "planks", flat: true, at: [X0 / 2, FLOOR, (DOOR.z + WALL) / 2], rot: [-Math.PI / 2, 0, 0], w: X0 + 26, h: DOOR.z - WALL + 2, rep: [12, 1.7], key: WALL + .02, ...In });
  put("wall", X0, EYE + .15 - (.5 - .47) * 7.8, WALL, 7.8, { ...In, key: WALL + .01 }); p[p.length - 1].at[1] = WIN.y - (.5 - .47) * 7.8;
  put("dark", SW * 2.5, EYE, WALL - .03, 14, { ...In, w: .9, show: [2.86, 3.62] });      // the crack between the last shelf and the wall
  if (L.a > 1.9) put("dark", X0 + 6.9, EYE, WALL - .03, 14, { ...In, w: 8, show: [2.86, 3.62] });      // and what lies beyond the wall, in very wide windows
  put("ring", X0, WIN.y, WALL + .04, (WIN.r * 2) / .845, { ...In, key: WALL + .04 });
  for (let i = 0; i < 8; i++) { const x = -1.7 + i * 2.65, z = WALL + .5 + (i % 3) * .22, y = EYE + 1.62 - (i % 2) * .12; put("lantern", x, y, z, 1.3, { ...In, from: "top", sway: .03, phase: i, bright: (t) => lerp(1, phone ? .4 : .62, shown(t)), blur: (t) => 2 * shown(t) }); put("glow", x, y - .72, z - .01, 1.7, { ...In, glow: true, alpha: .5, phase: i }); }
  put("tea", X0 - 2.0, FLOOR + .55, WALL + 1.0, 1.1, { ...In });
  // ---------------------------------------------- 3, 4: the street of the AIs
  const C = [2.9, 5.5], half = lerp(1.18, 1.9, clamp((L.a - .45) / 1.1)), big = lerp(2.25, 2.75, clamp((L.a - .45) / 1.1));
  // the light runs down the street once the first stall was told
  const lit = (z) => (t) => { const k = smooth(0, 1, (t - 3.86) * 2.6 - (FIRST - z) / 16); return lerp(.5, 1, k); }, on = (z) => (t) => smooth(0, 1, (t - 3.86) * 2.6 - (FIRST - z) / 16);
  p.push({ tex: "moon", at: (t) => [X0, Y0 + 5.4 - 22 * smooth(4.42, 4.86, t), -74], h: 17, show: [2.9, 4.62], alpha: (t) => 1 - smooth(4.5, 4.61, t), fog: .05, warp: [.012, .42, 1, 0] });
  row("hills", X0 + 6, Y0 - .1, -58, 5.4, 4.67, L.a > 1.9 ? 2 : 1, { show: C, fog: .28 }); row("hills", X0 - 7, Y0 - 3.6, -56, 5.4, 4.67, L.a > 1.9 ? 2 : 1, { show: C, fog: .1 });
  for (const [x, z, s] of [[-7, -46, 1], [7, -45, 1], [-3.6, -44, .8], [4, -46, .8]]) put(x < 0 ? "house2" : "house1", X0 + x, GROUND + 1.5 * s, z, 3 * s, { show: C, fog: .15, flip: x > 0 });
  p.push({ tex: "stones", flat: true, at: [X0, GROUND, -33], rot: [-Math.PI / 2, 0, 0], w: 15, h: 34, rep: [4.4, 10], key: -52, show: C, fog: .06, bright: (t) => lerp(.62, 1, smooth(3.8, 4.3, t)) });
  const SIGN = { stall1: [.74, .335, .3], stall2: [.595, .178, .4], stall3: [.155, .34, .23], stall4: [.42, .72, .3], stall5: [.69, .36, .28], stall6: [.775, .635, .22] };
  let ai = 0;
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const z = FIRST - i * ROW - (s > 0 ? ROW * .42 : 0), n = `stall${[1, 3, 5, 2, 4, 6, 1, 4, 3, 5, 6, 2][ai]}`, h = big, x = X0 + s * (half + .16 * h), y = GROUND + h / 2 - .04, ratio = { stall1: 1.008, stall2: .989, stall3: 1.017, stall4: .976, stall5: .928, stall6: 1.063 }[n], flip = s > 0;
    put(n, x, y, z, h, { show: C, flip, bright: lit(z) });
    put("glow", x - s * .1, y + .1, z + .02, h * 1.25, { show: C, glow: true, alpha: (t) => .34 * on(z)(t), phase: ai });
    if (ai < AIS.length) { const [u, v, w] = SIGN[n], sx = x + (flip ? .5 - u : u - .5) * h * ratio, sy = y + (.5 - v) * h; put("signs", sx, sy, z + .05, (w * h * 192) / 256, { show: C, part: [(ai % 4) / 4, Math.floor(ai / 4) / 3, .25, 1 / 3], fog: 0, bright: lit(z), rot: [0, 0, (flip ? -1 : 1) * .015] }); }
    ai++;
  }
  for (let i = 0; i < 6; i++) { const z = FIRST + .9 - i * ROW, y = GROUND + big + .22, w = half * 2 + 1.7, d = .62; put("rope", X0, y - d / 2 + .05, z, d, { w, show: C, fog: 0 });
    const n = phone ? 5 : 7; for (let k = 0; k < n; k++) { const u = (k + .5) / n, lx = X0 + (u - .5) * w, ly = y - (d - .07) * (1 - (2 * u - 1) ** 2) - .13, c = (k + i) % 3; put("paper3", lx, ly, z + .02, .34, { part: [[.0, 0, .315, 1], [.345, 0, .315, 1], [.685, 0, .315, 1]][c], show: C, fog: 0, sway: .06, phase: k + i, bright: lit(z), near: [.15, .5] }); put("glow", lx, ly, z + .01, 1, { show: C, glow: true, alpha: (t) => .6 * on(z)(t), phase: k * 2 + i, near: [.15, .5] }); } }
  for (const f of [0, 1]) p.push({ tex: f ? "cat1" : "cat", h: .62, show: [3.2, 4.9], fog: 0, at: (t) => [X0 + lerp(-1.5, 1.3, smooth(3.7, 4.6, t)), GROUND + .3, -30.4], alpha: (t, time) => ((Math.floor(time * 4.2) % 2) === f ? 1 : 0) });
  // ---------------------------------------------- 5: the noodle train
  const D = [4.45, 6.045], TW = 11.5;
  p.push({ tex: "sun", at: (t) => [X0 + side(6.5), TRAIN.y + (phone ? .4 : 4.2) - 24 * (1 - smooth(4.72, 5.1, t)), -112], h: 19, show: [4.73, D[1]], fog: 0 });
  row("hills", X0 + 4, TRAIN.y - 2.4, -106, 10, 4.67, 1, { show: D, fog: .34 }); row("hills", X0 - 12, TRAIN.y - 4.4, -94, 8, 4.67, 1, { show: D, fog: .16 }); row("hills", X0 + 9, TRAIN.y - 6.9, -84, 9.2, 4.67, 1, { show: D, fog: 0 }); row("hills", X0 + 1, TRAIN.y - 6.4, -101, 10, 4.67, 1, { show: D, fog: .26 });
  row("rails", X0, TRAIN.y - 1.62, TRAIN.z - .1, 2.9, 4.7, 2, { show: D, fog: 0 });
  for (const [z, y, h, x] of [[-10, -10.4, 6.4, -5], [-8, -6.2, 6, 3], [1.5, -4.9, 3.6, -4]]) row("band", X0 + x, TRAIN.y + y, TRAIN.z + z, h, 2.83, 3, { show: D, fog: 0, drift: [.4, .06, .15], phase: z });
  const tx = (t) => X0 + lerp(-15, 34, clamp((t - 4.86) / 1.2));
  p.push({ tex: "noodle", mate: "train", at: (t) => [tx(t) - TW * .36 - 30, TRAIN.y + .62, TRAIN.z - .02], h: 1.75, w: 60, rep: [9, 1], show: D, fog: 0 });
  p.push({ tex: "train", at: (t) => [tx(t), TRAIN.y + 1.45, TRAIN.z], w: TW, show: D, fog: 0, warp: [.006, .55, 1, 0] });
  // ---------------------------------------------- 6: the bowl
  const E = [6.045, 7.2];
  p.push({ tex: "glow", at: [X0, FEAST.y, FEAST.z - .4], h: 24, glow: true, alpha: .55, show: E, fog: 0 });
  put("feast", X0 + (phone ? .35 : side(4.1)), FEAST.y + (phone ? -.75 : 1), FEAST.z, phone ? 7.6 : 9.2, { show: E, fog: 0, warp: [.02, .46, 1, 0], drift: [.05, .09, .5] });
  { const h = phone ? 5 : 8.6, w = h * 2.08, d = 23; for (const m of [-1, 1]) put("swirl", X0 + m * (L.a * d / 2 - w / 2 + .6), FEAST.y + 1 + d / 2 - h / 2 + .5, FEAST.z - 9, h, { show: E, flip: m > 0, warp: [.012, 0, 1, 0] }); }
  for (const [x, y, z, h, f] of [[-7, -3.4, 2, 3, 0], [7.4, -3.6, 1, 3.2, 1], [-3.2, -4.4, 4, 2.4, 1], [4.4, -4.6, 5, 2.4, 0]]) put("cloud", X0 + x, FEAST.y + y, FEAST.z + z, h, { show: E, flip: !!f, drift: [.4, .06, .14], phase: x });
  // clouds we fly through between the scenes; on wide windows the train's words stand on the left, so its clouds keep to the right
  for (const [z, x, y, h] of [[-46, -2.4, 1.4, 1.7], [-50, 2.3, 3.4, 1.8], [-55, -1.7, 4.9, 1.5], [-76, phone ? -2.9 : 8.2, 6.4, 2.2], [-79.5, 3.1, 5.6, 2.2], [-83, phone ? -1.6 : 6.4, 4.4, 1.9], [-109, 3.2, 3.2, 2.4], [-112.5, -2.6, 4.6, 2.6], [-116, 1.4, 2.2, 2.2], [-119, -1.8, 1.2, 2]]) put("cloud", X0 + x, Y0 + y, z, h, { show: [4, 8.5], flip: x > 0, near: [.25, 2], fog: 0 });
  // ---------------------------------------------- 7: home, in the morning
  const F = [6.78, 9], hz = HOME.z, H7 = 9.6, inF = (t) => smooth(6.8, 6.9, t), mist = (v) => (t) => lerp(1, v, smooth(6.84, 7.04, t));
  put("sun", X0, HOME.y + 7.6, hz - 26, 13, { show: F, fog: mist(0), alpha: inF });
  row("hills", X0 + 5, HOME.y + .8, hz - 14, 7, 4.67, L.a > 1.9 ? 2 : 1, { show: F, fog: mist(.18), alpha: inF });
  put("hill", X0, HOME.y, hz, H7, { show: F, fog: mist(0), alpha: inF });
  for (const [tex, x, y, z, h, flip] of [["house2", -8.2, -3.1, 2, 3.4], ["house1", -5.6, -3.9, 3, 2.4], ["tree", -10, -3.6, 3, 2.6], ["house1", 8, -3.6, 2, 2.8, 1], ["house2", 10.6, -3.2, 3, 3.6], ["tree", 6, -4, 3, 2.2, 1], ["pines", -7.4, -4.2, 5, 3], ["pines", 8.6, -4.2, 5.4, 3.4, 1]]) put(tex, X0 + side(x), HOME.y + y, hz + z, h, { show: F, flip: !!flip, fog: mist(.04), alpha: inF });
  // the town stands in a sea of clouds
  for (const [z, y, h, x] of [[.6, -4.9, 5.2, 4], [4, -5.5, 4.8, -5], [6.4, -5.6, 4, 2]]) row("band", X0 + x, HOME.y + y, hz + z, h, 2.83, 2, { show: F, fog: mist(0), alpha: inF, drift: [.5, .08, .16], phase: z });
  for (let i = 0; i < 4; i++) p.push({ tex: "fireworks", part: [i * .255, 0, .235, 1], show: F, fog: mist(0), at: [X0 + side([-7.4, 7.2, -4.4, 4.8][i]), HOME.y + [8.6, 8.2, 10.6, 10.9][i], hz - 6], h: (t, time) => 3.4 * Math.min(1, ((time * .32 + i * .27) % 1) * 3.4), alpha: (t, time) => { const k = (time * .32 + i * .27) % 1; return smooth(7.1, 7.5, t) * (1 - smooth(.45, .95, k)); } });
  for (let i = 0; i < (phone ? 10 : 20); i++) { const x = (r() - .5) * side(20), z = hz + 2 + r() * 8, sp = .25 + r() * .3, h = .5 + r() * .5, c = i % 4, o = r() * 9; const at = (t, time) => [X0 + x + Math.sin(time * .3 + i) * .3, HOME.y - 3 + ((time * sp + o) % 13), z]; p.push({ tex: "sky4", part: [[.0, 0, .235, 1], [.26, 0, .225, 1], [.52, 0, .225, 1], [.775, 0, .225, 1]][c], at, h, show: F, fog: mist(0), alpha: (t) => smooth(6.9, 7.3, t) }, { tex: "glow", at: (t, time) => { const a = at(t, time); a[2] -= .01; return a; }, h: h * 2.3, glow: true, alpha: (t) => .45 * smooth(6.9, 7.3, t), show: F, phase: i }); }

  const far = phone ? 1.18 : 1, low = phone ? 3.1 : 2.9;
  return {
    pieces: p, door: DOOR, haze: .012,
    lean: (t) => (t < 1 ? .5 : t < 3.4 ? .16 : .3), stars: (t) => (t < 1.1 ? 1 : t < 3 ? 0 : t < 7 ? 1 - .75 * smooth(6.6, 7.1, t) : .25), sparks: (t) => (t > 1.05 && t < 3.3 ? .8 : 1),
    //      t    x   y   z   yaw pitch roll
    path: [[0, 0, 0, 0], [.3, 0, -.55, -3.6], [.62, 0, -2.1, -9.2], [.86, OPEN.x, OPEN.y - .03, -12.85], [1.02, OPEN.x, OPEN.y, DOOR.z + .1], [1.16, .1, OPEN.y + .3, DOOR.z - .5], [1.34, .3, EYE - .1, WALL + 2.9 * far],
      ...[0, 1, 2, 3].flatMap((k) => [[STEP.at(k) + .05, STEP.x(k), EYE, WALL + 2.35 * far], [STEP.at(k) + .26, STEP.x(k) + .14, EYE, WALL + 2.3 * far]]),
      [2.86, 12.4, EYE, WALL + 2.4 * far], [3, 12.7, EYE, WALL + 2.4 * far], [3.22, X0, WIN.y, WALL + 2.7], [3.4, X0, WIN.y, WALL + 1], [3.52, X0, WIN.y, WALL - .6], [3.7, X0, Y0, -20.1], [4.02, X0, Y0 + .02, -21.4], [4.4, X0, Y0 + .1, -27], [4.62, X0, Y0 + 1.7, -38], [4.8, X0, Y0 + 4.2, -51], [4.98, X0, TRAIN.y + low, TRAIN.z + 10.6 * far], [5.7, X0 + side(1.2), TRAIN.y + low, TRAIN.z + 9.6 * far], [5.9, X0 + side(.9), TRAIN.y + low + 1.4, TRAIN.z + 6, 0, .2], [6.02, X0 + side(.6), TRAIN.y + 4.6, TRAIN.z + 2, 0, .82], [6.06, X0, FEAST.y + 3, FEAST.z + 16, 0, .82], [6.19, X0, FEAST.y + 1.1, FEAST.z + 12.6 * far], [6.7, X0, FEAST.y + .8, FEAST.z + 11 * far], [6.92, X0 + side(1), FEAST.y + 1.8, FEAST.z - 9], [7.1, X0, HOME.y + 4.1, hz + 18], [7.6, X0, HOME.y + 3.3, hz + 14.6 * far], [8, X0, HOME.y + 2.4, hz + 13.6 * far]],
    sky: [[0, "#0a1130", "#13204a", "#2a3470"], [1.1, "#0a1130", "#13204a", "#2a3470"], [1.4, "#1a0a1c", "#1a0a1c", "#1a0a1c"], [2.9, "#1a0a1c", "#1a0a1c", "#1a0a1c"], [3.05, "#1a1150", "#38297e", "#7450ab"], [4.6, "#1a1150", "#38297e", "#7450ab"], [5, "#241655", "#a24f86", "#ff9f6a"], [5.8, "#241655", "#a24f86", "#ff9f6a"], [6.2, "#0b1a38", "#123f4d", "#1f6a70"], [6.76, "#0b1a38", "#123f4d", "#1f6a70"], [7.04, "#33206a", "#b45e92", "#ffb47c"], [8, "#3a2470", "#c2668f", "#ffbf86"]],
  };
}
