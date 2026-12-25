// A year with AI, served as a bowl of ramen. draw() paints the whole picture for any moment, so the bowl on the page, the
// picture people keep and the short video are one and the same drawing. Nothing in this file sends anything anywhere.

import { T, LANG } from "/assets/words.js";

/** What people ask their AI for, and what it is in the bowl. id = the shelf's own name for it (shelf/faces.js) */
export const TOPPINGS = [
  { id: "recipes", art: "egg", name: T("egg"), what: T("Recipes"), one: "recipe", line: T("Never cooks without a second opinion.") },
  { id: "trips", art: "naruto", name: T("fish cake"), what: T("Trips and plans"), one: "plan", line: T("Always planning the next one.") },
  { id: "tables", art: "corn", name: T("corn"), what: T("Tables"), one: "table", line: T("Everything fits in a table.") },
  { id: "pages", art: "tempura", name: T("tempura"), what: T("Games and pages"), one: "page", line: T("Builds it first, reads the manual later.") },
  { id: "lists", art: "scallion", name: T("scallions"), what: T("Lists and how-to"), one: "list", line: T("One more thing to tick off.") },
  { id: "workouts", art: "chili", name: T("chili"), what: T("Workouts"), one: "workout", line: T("Sweats on schedule.") },
  { id: "emails", art: "nori", name: T("nori"), what: T("Emails and messages"), one: "email", line: T("Never sends the first draft.") },
  { id: "quizzes", art: "mushroom", name: T("mushrooms"), what: T("Study and quizzes"), one: "quiz", many: "quizzes", line: T("Gold star, every time.") },
  { id: "writing", art: "chashu", name: T("pork"), what: T("Writing"), one: "piece of writing", many: "pieces of writing", line: T("Just one more version, please.") },
  { id: "ideas", art: "ginger", name: T("ginger"), what: T("Ideas and posts"), one: "idea", line: T("Never out of ideas.") },
  { id: "pictures", art: "greens", name: T("greens"), what: T("Pictures"), one: "picture", line: T("Sees it before it exists.") },
  { id: "code", art: "menma", name: T("bamboo"), what: T("Code"), one: "piece of code", many: "pieces of code", line: T("It works. Nobody touch it.") },
];
export const topping = (id) => TOPPINGS.find((t) => t.id === id);

/** The broth is the time of day somebody asks most; every one of them has its own sky */
export const BROTHS = [
  { id: "morning", from: 5, to: 11, name: T("Sunrise Shio"), when: "In the morning", line: T("Up before the coffee."), sky: ["#e8648a", "#ffb98a"], disc: "#fff3d6", tint: ["screen", "rgba(120,110,60,.55)"], broth: "#ffd873" },
  { id: "midday", from: 11, to: 17, name: T("Midday Shoyu"), when: "In the afternoon", line: T("Busy at noon."), sky: ["#0f6f86", "#7fd0c4"], disc: "#ffe08a", tint: null, broth: "#ffad10" },
  { id: "evening", from: 17, to: 22, name: T("Sunset Tonkotsu"), when: "In the evening", line: T("Better after dinner."), sky: ["#43164f", "#f0693f"], disc: "#ffb347", tint: ["soft-light", "rgba(255,244,214,.75)"], broth: "#ffcf7d" },
  { id: "night", from: 22, to: 5, name: T("Midnight Miso"), when: "At night", line: T("Best ideas after dark."), sky: ["#0a1030", "#4a2a78"], disc: "#fff3e2", tint: ["multiply", "rgba(255,120,70,.42)"], broth: "#f2762b" },
];
// how the questions of most people fall over the day; the broth is where somebody stands out, not simply where most are
const USUAL = { morning: .2, midday: .38, evening: .28, night: .14 };
export function brothOf(hours) {
  const all = hours.reduce((n, v) => n + v, 0) || 1, inside = (b, h) => (b.from < b.to ? h >= b.from && h < b.to : h >= b.from || h < b.to);
  return BROTHS.map((b) => [b, hours.reduce((n, v, h) => n + (inside(b, h) ? v : 0), 0) / all / USUAL[b.id]]).sort((x, y) => y[1] - x[1])[0][0];
}

// ------------------------------------------------------------ the pictures
const ART = ["bowl", "steam", "swell", "swirl", ...TOPPINGS.map((t) => t.art)], pics = {};
export const base = new URL("art/", import.meta.url).href;
/** The bowl's own copies of the drawings, decoded once. (Drawing the page's <img> pictures while the browser was still decoding
 * them made Safari's engine crash now and then: research/seo/memory.py) */
const load = async (n) => {
  const url = `${base}${n}.webp`;
  try { const b = await createImageBitmap(await (await fetch(url)).blob()); return { pic: b, w: b.width, h: b.height }; } catch { /* an older browser: a picture of its own */ }
  const i = new Image(); i.src = `${url}?bowl`; try { await i.decode(); } catch { return null; }
  return { pic: i, w: i.naturalWidth, h: i.naturalHeight };
};
export const ready = (names = ART) => Promise.all(names.map(async (n) => { pics[n] = pics[n] || (await load(n)); }));

// ------------------------------------------------------------ where things lie (in the pixels of the bowl's own picture)
export const B = { w: 1289, h: 951, cx: 645, cy: 293, rx: 583, ry: 239 };
const SLOTS = { back: [655, 118, 0], backR: [925, 150, 1], backL: [392, 128, 1], mid: [640, 262, 2], right: [985, 292, 3], left: [300, 318, 4], front: [588, 440, 5], frontR: [858, 424, 6],
  farR: [1092, 236, 2], farL: [196, 246, 2], frontL: [396, 436, 5], midR: [806, 236, 1] };    // the last row only when the others are taken
const LIKES = {
  egg: ["left", "frontR", "right"], naruto: ["left", "right", "mid"], corn: ["front", "mid", "frontR"], tempura: ["backL", "back", "backR"], scallion: ["mid", "front", "frontR"], chili: ["mid", "front", "back"],
  nori: ["backR", "backL", "back"], mushroom: ["right", "left", "mid"], chashu: ["right", "left", "mid"], ginger: ["front", "mid", "frontR"], greens: ["back", "backL", "backR"], menma: ["frontR", "right", "front"],
};
const SIZE = { egg: 262, naruto: 236, corn: 292, tempura: 262, scallion: 300, chili: 280, nori: 262, mushroom: 292, chashu: 296, ginger: 262, greens: 330, menma: 300 };
// up to three of a kind: x, y, turn of each beside the first
const MORE = { egg: [[0, 0, 0], [142, 84, .1], [18, -118, -.16]], naruto: [[0, 0, 0], [128, 66, .2], [30, -104, -.2]], corn: [[0, 0, 0], [-150, -20, .05], [128, 14, -.06]], tempura: [[0, 0, -.1], [112, 22, .1], [-104, 40, -.3]], scallion: [[0, 0, 0], [-120, 62, .1], [120, 48, -.12]], chili: [[0, 0, 0], [-108, 44, .4], [112, 40, -.3]],
  nori: [[0, 0, -.2], [104, 24, -.02], [196, 74, .14]], mushroom: [[0, 0, 0], [-46, 104, .2], [-70, -84, -.14]], chashu: [[0, 0, 0], [-112, -72, -.1], [-18, 112, .1]], ginger: [[0, 0, 0], [-122, -22, .5], [118, 20, -.4]], greens: [[0, 0, 0], [-138, 32, -.2], [120, 40, .24]], menma: [[0, 0, 0], [40, -84, .1], [-90, 62, -.08]] };
/** Where every topping goes. want = [[id, how much]] in the order they pick a seat; seats: { id: seat }, kept from the time before */
export function arrange(want, most = Math.max(1, ...want.map((w) => w[1])), seats = {}) {
  const out = [];
  for (const [id, n] of want) {
    if (!n) continue;
    const { art } = topping(id), taken = new Set(Object.values(seats)), at = seats[id] || (seats[id] = [...LIKES[art], ...Object.keys(SLOTS)].find((s) => !taken.has(s))), [x, y, z] = SLOTS[at], r = n / most;
    const many = r > .62 ? 3 : r > .26 ? 2 : 1;
    MORE[art].slice(0, many).forEach(([dx, dy, turn], k) => {
      const away = x > B.cx && !["nori", "mushroom", "chashu"].includes(art) ? -1 : 1;     // on the right side the others stand further in
      out.push({ id, art, k, x: x + dx * away, y: y + dy, z: z * 1000 + y + dy, turn: turn * away, size: SIZE[art] * (k ? .94 : 1), slot: at });
    });
  }
  return out.sort((a, b) => a.z - b.z);
}

// ------------------------------------------------------------ moving
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out3 = (t) => 1 - (1 - t) ** 3, back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export const FALL = .42;
/** Where a topping is, `t` seconds after it was let go: falls, lands flat, springs up */
function drop(t) {
  if (t < 0) return null;
  if (t < FALL) { const k = t / FALL; return { up: 1 - k * k, sx: .96, sy: 1.05, spin: 1 - k }; }
  const s = t - FALL, e = Math.exp(-s * 9) * Math.cos(s * 26);
  return { up: 0, sx: 1 + .16 * e, sy: 1 - .24 * e, spin: 0 };
}
const jolt = (t) => (t < 0 || t > .7 ? 0 : Math.exp(-t * 8) * Math.sin(t * 34));
const seeded = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** The bowl alone, its middle at 0,0 and w wide, in three layers, so that a page draws again only what moves.
 * s: { broth, items: [{..., at}] }, t: seconds; cut: how much of the steam has no room above */
const inBowl = (g, w, paint) => { const k = w / B.w; g.save(); g.scale(k, k); g.translate(-B.cx, -B.h / 2); paint(); g.restore(); };
export const jolted = (s, t) => { const n = s.items.reduce((m, i) => m + jolt(t - i.at - FALL), 0); return [1 + .012 * n, 1 - .02 * n]; };
export const dish = (g, w, s) => inBowl(g, w, () => {
  if (pics.bowl) g.drawImage(pics.bowl.pic, 0, 0, B.w, B.h);
  if (!s.broth.tint) return;
  g.beginPath(); g.ellipse(B.cx, B.cy, B.rx, B.ry, 0, 0, 7); g.clip(); g.globalCompositeOperation = s.broth.tint[0]; g.fillStyle = s.broth.tint[1]; g.fillRect(40, 40, 1210, 510);
});
export const steam = (g, w, t, grown = 1, cut = 0) => inBowl(g, w, () => smoke(g, t, grown, cut));
export const toppings = (g, w, s, t) => inBowl(g, w, () => {
  // they end at the front edge of the bowl, and may stand out over the back of it
  g.save(); g.beginPath(); g.moveTo(-3000, -9000); g.lineTo(4300, -9000); g.lineTo(4300, B.cy); g.lineTo(B.cx + B.rx, B.cy); g.ellipse(B.cx, B.cy, B.rx, B.ry, 0, 0, Math.PI); g.lineTo(-3000, B.cy); g.closePath(); g.clip();
  for (const i of s.items) {
    const d = drop(t - i.at), p = pics[i.art], gone = i.gone === undefined ? 0 : clamp((t - i.gone) / .34); if (!d || !p || gone >= 1 || (i.flown && t - i.at < FALL)) continue;
    const h = (i.size * p.h) / p.w, foot = i.y + h / 2;
    g.save(); g.translate(i.x, foot - (d.up + gone * gone) * (1500 + 260 * seeded(i.x)));
    g.rotate(i.turn + d.spin * (seeded(i.y) - .5) * 5); g.scale(d.sx, d.sy);
    g.drawImage(p.pic, -i.size / 2, -h, i.size, h); g.restore();
  }
  for (const i of s.items) splash(g, i, t - i.at - FALL, s.broth.broth);
  g.restore();
});
const bowl = (g, w, s, t) => { const [x, y] = jolted(s, t); g.save(); g.scale(x, y); dish(g, w, s); steam(g, w, t, clamp((t - (s.steam || 0)) / 1.6)); toppings(g, w, s, t); g.restore(); };
function splash(g, i, t, color) {
  if (t < 0 || t > .62) return;
  g.fillStyle = color; g.strokeStyle = "#0b0a12"; g.lineWidth = 7;
  for (let n = 0; n < 7; n++) {
    const r = seeded(i.x * 3.1 + i.y + n * 17.3), a = -Math.PI * (.12 + .76 * ((n + r) / 7)), v = 620 + 520 * r, x = i.x + Math.cos(a) * v * t, y = i.y + 40 + Math.sin(a) * v * t + 1900 * t * t, z = (13 + 15 * r) * (1 - t * .9);
    g.beginPath(); g.ellipse(x, y, z, z * 1.25, 0, 0, 7); g.fill(); g.stroke();
  }
}
/** The steam, swaying: its picture drawn in strips, the higher the wider they move, and it thins out on its way up. The
 * strips lie on whole pixels, so there is no seam between them */
function smoke(g, t, grown, cut) {
  const p = pics.steam; if (!p || grown <= 0) return;
  const W = 640, H = (W * p.h) / p.w, m = g.getTransform(), y0 = m.d * (262 - H) + m.f, hh = m.d * H, n = Math.min(120, Math.round(hh / 4)), was = g.globalAlpha, at = (k) => Math.round(y0 + (hh * k) / n);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let k = Math.floor(n * (1 - out3(grown))); k < n; k++) {
    const up = 1 - (k + .5) / n, x = Math.sin(t * 1.15 + up * 5.2) * 30 * up + Math.sin(t * .7 + up * 2.2) * 18 * up, a = at(k), b = at(k + 1), fade = clamp((1 - up - cut - .04) / .5);
    if (b <= a || b < 0 || fade <= 0) continue;
    g.globalAlpha = was * fade; g.drawImage(p.pic, 0, ((a - y0) / hh) * p.h, p.w, ((b - a) / hh) * p.h, m.a * (318 + x) + m.e, a, m.a * W, b - a);
  }
  g.restore();
}

// ------------------------------------------------------------ the room round it
export const INK = "#0b0a12", CREAM = "#fff3e2", GOLD = "#ffb46a";
const font = (w, s) => `${w} ${s}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`;
/** Words with a thick dark line round them, made smaller until they fit */
export function words(g, text, x, y, size, { fill = CREAM, stroke = 0, weight = 900, wide = 1e9, align = "center" } = {}) {
  g.font = font(weight, size); const need = g.measureText(text).width; if (need > wide) { size *= wide / need; g.font = font(weight, size); }
  g.textAlign = align; g.lineJoin = "round"; g.miterLimit = 2;
  if (stroke) { g.strokeStyle = INK; g.lineWidth = stroke; g.strokeText(text, x, y); g.strokeText(text, x, y + stroke * .32); }
  g.fillStyle = fill; g.fillText(text, x, y);
  return size;
}
export function sky(g, W, H, b, t, { disc = [.5, .42, .36], ground = .8 } = {}) {
  const u = Math.min(W, H * .8) / 1080, f = g.createLinearGradient(0, 0, 0, H * ground); f.addColorStop(0, b.sky[0]); f.addColorStop(1, b.sky[1]);
  g.fillStyle = f; g.fillRect(0, 0, W, H);
  if (b.id === "night") for (let i = 0; i < 70; i++) { const x = seeded(i + 1) * W, y = seeded(i * 3.7 + 2) * H * .6, r = (1.2 + 2.6 * seeded(i * 9.1)) * u; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * .9 + i)); g.fillStyle = "#fff3e2"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  const [dx, dy, dr] = disc, r = dr * W; g.fillStyle = b.disc; g.beginPath(); g.arc(dx * W, dy * H, r, 0, 7); g.fill(); g.lineWidth = 9 * u; g.strokeStyle = INK; g.stroke();
  // the clouds come in from both sides and lie on the counter; their cut ends are outside the picture
  const puff = (n, w, x, up, sink, sway) => { const p = pics[n]; if (!p) return; const h = (w * p.h) / p.w; g.save(); g.translate(x, ground * H - h * (.5 - sink)); g.scale(x ? -1 : 1, up); g.drawImage(p.pic, (-14 + Math.sin(t * .35 + sway) * 10) * u, -h / 2, w, h); g.restore(); };
  puff("swirl", 520 * u, 0, -1, 0, 0); puff("swell", 540 * u, W, 1, .05, 4);
}
export function counter(g, W, y, H) {
  const u = W / 1080; g.fillStyle = "#8a4526"; g.fillRect(0, y, W, H - y); g.fillStyle = "#b8683a"; g.fillRect(0, y, W, 34 * u); g.fillStyle = INK; g.fillRect(0, y - 5 * u, W, 9 * u); g.fillRect(0, y + 32 * u, W, 7 * u);
  g.strokeStyle = "rgba(11,10,18,.28)"; g.lineWidth = 5 * u; for (const [a, b, c] of [[.04, .3, 90], [.62, .93, 120], [.2, .52, 190], [.7, .82, 240]]) if (y + c * u < H) { g.beginPath(); g.moveTo(a * W, y + c * u); g.lineTo(b * W, y + c * u); g.stroke(); }
}

// ------------------------------------------------------------ the picture to keep, and every moment before it
export const STEP = .5;
/** What a bowl says about somebody. made: [[id, amount]]; hours: 24 counts, or broth: its id */
export function serve({ made, hours, broth, order }) {
  const b = broth ? BROTHS.find((x) => x.id === broth) : brothOf(hours), sorted = [...made].filter((m) => m[1] > 0).sort((a, c) => c[1] - a[1]), top = sorted.length ? topping(sorted[0][0]) : null;
  return { broth: b, made: sorted, name: b.name, extra: top ? T("extra {0}", top.name) : T("plain"), line: `${b.line}${top ? ` ${top.line}` : ""}`, items: arrange(order || sorted) };
}
/** Lets the toppings go one after the other, the smallest amount first; -> when the last one lies */
export function time(bowlful, from = .9) {
  const last = bowlful.made.map((m) => m[0]).reverse(); let end = from;
  for (const i of bowlful.items) { i.at = from + last.indexOf(i.id) * STEP + i.k * .13; end = Math.max(end, i.at + FALL); }
  bowlful.steam = .2; bowlful.done = end + .25;
  return bowlful.done;
}
const N = (n) => Math.round(n).toLocaleString(LANG === "en" ? "en-US" : LANG);
/** The whole picture. d: { title, bowl: serve(), facts: [[number, words]], exact: numbers instead of dots, nick }, t: seconds (Infinity = finished) */
export function draw(g, W, H, d, t) {
  const s = d.bowl, u = W / 1080, tall = H / W > 1.5, end = !Number.isFinite(t), at = end ? s.done + 30 : t, clock = end ? 1.4 : t;
  if (end) s.items.forEach((i) => { i.was = i.at; i.at = -9; });
  const top = tall ? 210 * u : 0, by = (tall ? 905 : d.facts ? 612 : 640) * u, bw = (tall ? 1000 : d.facts ? 800 : 850) * u, floor = by + bw * .27;
  g.save(); sky(g, W, H, s.broth, clock, { disc: [.5, (by - 120 * u) / H, tall ? .43 : .385], ground: floor / H }); counter(g, W, floor, H);
  // the bowl comes down to the counter at the start
  const come = end ? 1 : clamp(t / .5), y = by - (1 - out3(come)) * 1300 * u;
  g.fillStyle = "rgba(11,10,18,.35)"; g.beginPath(); g.ellipse(W / 2, by + bw * .355, bw * .3 * come, bw * .035 * come, 0, 0, 7); g.fill();
  g.translate(W / 2, y); bowl(g, bw, { ...s, steam: end ? -9 : .55 }, end ? clock : t); g.translate(-W / 2, -y);
  const pop = (from, x, yy, paint) => { const k = clamp((at - from) / .34); if (k <= 0) return; g.save(); g.translate(x, yy); g.scale(back(k), back(k)); g.globalAlpha = clamp(k * 3); paint(); g.restore(); };
  words(g, d.title, W / 2, top + 92 * u, 46 * u, { stroke: 12 * u, weight: 850, wide: W * .86 });
  pop(s.done, W / 2, top + 200 * u, () => words(g, s.name, 0, 0, 122 * u, { fill: GOLD, stroke: 30 * u, wide: W * .9 }));
  pop(s.done + .18, W / 2, top + 278 * u, () => words(g, s.extra, 0, 0, 62 * u, { stroke: 18 * u, weight: 850, wide: W * .86 }));
  // the order slip
  const rows = s.made.slice(0, 6), many = Math.ceil(rows.length / 2), slip = { x: 60 * u, w: W - 120 * u, h: (d.facts ? 132 : 26) * u + many * 74 * u + 18 * u }, sy = (tall ? floor + 120 * u : H - 86 * u - slip.h);
  const k = end ? 1 : clamp((t - .7) / .4);
  if (k > 0) {
    g.save(); g.translate(0, (1 - out3(k)) * 700 * u);
    g.fillStyle = INK; g.beginPath(); g.roundRect(slip.x, sy + 10 * u, slip.w, slip.h, 30 * u); g.fill(); g.fillStyle = "#fff6e8"; g.beginPath(); g.roundRect(slip.x, sy, slip.w, slip.h, 30 * u); g.fill(); g.lineWidth = 6 * u; g.strokeStyle = INK; g.stroke();
    if (d.facts) d.facts.slice(0, 3).forEach(([n, what], j) => { const x = slip.x + (slip.w / 3) * (j + .5), run = end ? 1 : out3(clamp((t - 1) / Math.max(1, s.done - 1))); words(g, N(n * run), x, sy + 72 * u, 62 * u, { fill: "#b4520b", weight: 900 }); words(g, what, x, sy + 108 * u, 26 * u, { fill: "#6b4526", weight: 700 }); });
    const y0 = sy + (d.facts ? 132 : 26) * u;
    if (d.facts) { g.strokeStyle = "#e6cda6"; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(slip.x + 34 * u, y0 - 4 * u); g.lineTo(slip.x + slip.w - 34 * u, y0 - 4 * u); g.stroke(); }
    rows.forEach(([id, n], j) => {
      const first = Math.min(...s.items.filter((i) => i.id === id).map((i) => i.at)), show = end ? 1 : clamp((t - first - FALL) / .25), tp = topping(id), p = pics[tp.art], x = slip.x + 34 * u + (j % 2) * (slip.w / 2 - 12 * u), yy = y0 + Math.floor(j / 2) * 74 * u + 10 * u;
      g.globalAlpha = .18 + .82 * show;
      if (p) { const m = 60 * u, z = m / Math.max(p.w, p.h); g.drawImage(p.pic, x + (m - p.w * z) / 2, yy + (m - p.h * z) / 2, p.w * z, p.h * z); }
      if (d.exact) { const text = N(n); g.font = font(900, 36 * u); const w = g.measureText(text).width; words(g, text, x + 76 * u, yy + 43 * u, 36 * u, { fill: "#b4520b", align: "left" }); words(g, tp.what, x + 88 * u + w, yy + 42 * u, 29 * u, { fill: "#2b1406", weight: 700, align: "left", wide: slip.w / 2 - 128 * u - w }); }
      else { words(g, tp.what, x + 76 * u, yy + 28 * u, 29 * u, { fill: "#2b1406", weight: 750, align: "left", wide: slip.w / 2 - 130 * u }); for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(x + 86 * u + q * 30 * u, yy + 49 * u, 9 * u, 0, 7); g.fillStyle = q < n ? "#f08a24" : "#ecd9ba"; g.fill(); } }
      g.globalAlpha = 1;
    });
    g.restore();
  }
  const fy = tall ? sy + slip.h + 84 * u : H - 26 * u;
  words(g, T("getramenai.com/chatgpt-wrapped"), W / 2, fy, 32 * u, { stroke: 9 * u, weight: 800 });
  g.restore();
  if (end) s.items.forEach((i) => { i.at = i.was; });
}
