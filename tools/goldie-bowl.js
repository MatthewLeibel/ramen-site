// Goldie and her bowl, drawn with lines like every picture of this site (25 December 2026).
//   const b = bowl(canvas, { calm })     calm: no swimming about, for people who asked for less movement
//   b.mood(name)     happy love proud confused shock sad read blank          b.talk(true|false)      the mouth moves
//   b.round()        she swims once round the bowl, seconds until she is back    b.look(x, y)   -1..1, where her eyes go
//   b.feed()  b.blub(n)  b.hearts()  b.nod()                                 b.at()   where her mouth is, as parts of the canvas
// The New Year's bowl has paper in it (origami.js, handed in as { fold }, so the other pages don't load it):
//   b.paper([[kind, colour], …])   that much floats in the water     b.hold(kind, colour)   one waits above the rim, hold(null) takes it away
//   b.drop()   it falls in, with a splash                            b.lift(i)   one comes up and out     b.which(x, y)   the paper under a finger, or -1
const INK = "#170d15", TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (k) => k * k * (3 - 2 * k);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** a soft closed line through points */
function round(c, p) {
  const n = p.length; c.beginPath(); c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], d = p[(i + 1) % n], e = p[(i + 2) % n]; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); }
  c.closePath();
}

// ---------------------------------------------------------------- the fish: a body one unit long to each side, seen from any side between right, front and left
const SIDE = [[1, .06], [.8, -.42], [.36, -.77], [-.28, -.68], [-.86, -.25], [-.9, .13], [-.38, .68], [.26, .84], [.78, .5]];
const FRONT = [[.7, .06], [.56, -.44], [.24, -.78], [-.24, -.78], [-.56, -.44], [-.7, .06], [-.5, .6], [0, .84], [.5, .6]];
const LOBES = [[[-.8, -.17], [-1.34, -.66], [-2.02, -1.05], [-2.06, -.6], [-1.74, -.26], [-1.42, -.03], [-.84, .01]], [[-.8, .09], [-1.28, .52], [-1.9, 1.08], [-2.02, .66], [-1.72, .28], [-1.42, .02], [-.84, -.02]]];

function fish(c, f, t, line) {
  const co = Math.cos(f.yaw), k = Math.abs(co), s = Math.sin(f.yaw), dir = co >= 0 ? 1 : -1, X = (u, w = 0) => u * k - w * s, P = (u, v, w = 0) => [X(u, w), v];
  c.save(); c.translate(f.x, f.y); c.scale(f.size, f.size); c.rotate(f.tilt * dir); c.scale(dir, 1); c.lineJoin = c.lineCap = "round"; c.lineWidth = line; c.strokeStyle = INK;
  const stroke = (w = 1, a = 1, col = INK) => { c.globalAlpha = a; c.lineWidth = line * w; c.strokeStyle = col; c.stroke(); c.globalAlpha = 1; c.lineWidth = line; c.strokeStyle = INK; };
  const ph = t * f.beat;

  // the tail: two veils of two lobes each
  for (const side of [-1, 1]) for (const [n, L] of LOBES.entries()) {
    const q = L.map(([u, v], i) => { const far = clamp((-u - .8) / 1.25), w = side * .55 * far, wave = Math.sin(ph - far * 2.7 + n * .5 + side * .35); return [X(u * (side < 0 ? .95 : 1), w) + wave * .05 * far, v * (side < 0 ? .93 : 1) + wave * .17 * far + (1 - k) * -.12 * far]; });
    round(c, q); const g = c.createLinearGradient(X(-.8), 0, X(-2, side * .55), n ? .6 : -.6); g.addColorStop(0, side < 0 ? "#d9601a" : "#f07a22"); g.addColorStop(.45, side < 0 ? "#f39a4a" : "#ffb25c"); g.addColorStop(1, side < 0 ? "#f7cf9d" : "#ffe6bf"); c.fillStyle = g; c.fill(); stroke();
    for (const i of [2, 3, 4]) { const m = [lerp(q[0][0], q[6][0], .5), lerp(q[0][1], q[6][1], .5)]; c.beginPath(); c.moveTo(lerp(m[0], q[i][0], .22), lerp(m[1], q[i][1], .22)); c.quadraticCurveTo(lerp(m[0], q[i][0], .5) + .03, lerp(m[1], q[i][1], .5) + (n ? .07 : -.07), lerp(m[0], q[i][0], .86), lerp(m[1], q[i][1], .86)); stroke(.6, .5, "#a53d0d"); }
  }
  // the fin on her back, the small one under the tail
  const fin = [[.44, -.62], [.34, -1.06], [.02, -1.3], [-.34, -1.18], [-.66, -.94], [-.56, -.5]].map(([u, v], i) => { const up = i > 0 && i < 5 ? 1 : 0, w = Math.sin(ph * .8 - i * .8); return [u * Math.max(k, .2) + up * w * .035, v + up * w * .035]; });
  round(c, fin); const fg = c.createLinearGradient(0, -1.3, 0, -.6); fg.addColorStop(0, "#ffd79c"); fg.addColorStop(1, "#ee7420"); c.fillStyle = fg; c.fill(); stroke();
  for (const i of [1, 2, 3, 4]) { c.beginPath(); c.moveTo(fin[i][0] * .92 + .02, fin[i][1] * .93); c.lineTo(lerp(fin[0][0], fin[5][0], i / 5), -.64); stroke(.6, .45, "#a53d0d"); }
  round(c, [P(-.3, .6), P(-.46, 1), P(-.74, 1.06 + .05 * Math.sin(ph)), P(-.66, .56)]); c.fillStyle = "#ffb767"; c.fill(); stroke();

  const paddle = (w) => {                                               // a fin at her side
    const a = lerp(1.12, -.62, f.arms) + (.2 + .16 * f.arms) * Math.sin(ph * 1.25 + (w > 0 ? 0 : 1.1)), dw = Math.cos(a), dv = Math.sin(a), Q = (u, l, b) => P(u, .46 + dv * l + dw * b, w * (.5 + dw * l - dv * b));
    const q = [Q(.16, .02, -.1), Q(-.04, .34, -.17), Q(-.22, .68, -.12), Q(-.3, .76, .09), Q(-.14, .52, .2), Q(.06, .1, .15)];
    round(c, q); const g = c.createLinearGradient(...q[0], ...q[3]); g.addColorStop(0, "#f58127"); g.addColorStop(1, "#ffdca8"); c.fillStyle = g; c.fill(); stroke();
    for (const i of [2, 3, 4]) { c.beginPath(); c.moveTo(lerp(q[0][0], q[i][0], .3), lerp(q[0][1], q[i][1], .3)); c.lineTo(lerp(q[0][0], q[i][0], .82), lerp(q[0][1], q[i][1], .82)); stroke(.55, .45, "#a53d0d"); }
  };
  const near = (u, w) => u * s + w * k >= -.02;
  for (const w of [-1, 1]) if (!near(.16, w * .56)) paddle(w);

  // the body
  const body = SIDE.map((p, i) => [lerp(FRONT[i][0], p[0], ease(k)), lerp(FRONT[i][1], p[1], k)]);
  round(c, body); const g = c.createRadialGradient(-.12 * k - .1 * dir * (1 - k), -.35, .1, 0, 0, 1.25); g.addColorStop(0, "#ffab45"); g.addColorStop(.5, "#f98a26"); g.addColorStop(1, "#dd5a14"); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.fillStyle = "rgba(255,238,205,.86)"; c.beginPath(); c.ellipse(.1 * k, .82, .8 * k + .46 * s, .46, 0, 0, TAU); c.fill();
  c.fillStyle = "rgba(226,62,24,.92)"; round(c, [[.62 * k + .36 * s, -.52], [.48 * k + .2 * s, -.86], [.02 * k - .2 * s, -.9], [-.1 * k - .4 * s, -.62], [.08 * k - .16 * s, -.45], [.34 * k + .08 * s, -.42]]); c.fill();
  if (k > .25) { c.lineWidth = line * .55; c.strokeStyle = "#b9480f"; c.globalAlpha = clamp((k - .25) * 1.6) * .6; for (let r = 0; r < 5; r++) for (let j = 0; j < 5; j++) { const u = -.72 + j * .2 + (r % 2) * .1, v = -.38 + r * .19; if (u > .14) continue; c.beginPath(); c.ellipse(X(u, .6), v, .11 * lerp(.6, 1, k), .11, 0, -.9, 1.15); c.stroke(); } c.globalAlpha = 1; }
  c.strokeStyle = "rgba(120,36,8,.55)"; c.lineWidth = line * .8; if (k > .2) { c.beginPath(); c.moveTo(X(.24, .66), -.24); c.quadraticCurveTo(X(.06, .7), .06, X(.2, .66), .38); c.stroke(); }
  c.strokeStyle = "rgba(255,247,226,.85)"; c.lineWidth = line * 1.5; c.beginPath(); c.moveTo(-.44 * k - .3 * s, -.5 + .06 * k); c.quadraticCurveTo(-.22 * k - .2 * s, -.66, .02 * k - .02 * s, -.68); c.stroke();
  c.restore(); round(c, body); stroke(1.12);
  for (const w of [-1, 1]) if (near(.16, w * .56)) paddle(w);

  // the face
  for (const w of [-1, 1]) {
    const nz = .45 * s + .89 * w * k, see = clamp((nz + .08) / .42); if (see <= 0) continue;
    const ex = X(.56, w * .47), ey = -.1, r = .285 * f.eye, rx = r * lerp(.45, 1, see), bl = f.blink, sad = f.brow;
    c.fillStyle = "rgba(255,92,110,.42)"; c.beginPath(); c.ellipse(ex - w * s * .1 + .02 * k, .29, .15 * lerp(.4, 1, see), .085, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(ex, ey, rx, r, 0, 0, TAU); c.fillStyle = "#fffdf6"; c.fill(); c.save(); c.clip();
    const lx = f.lx * dir, px = ex + lx * rx * .34 + .05 * k + f.drift * w * .1, py = ey + f.ly * r * .3, pr = r * f.pupil;
    c.fillStyle = "#1b0f16"; c.beginPath(); c.ellipse(px, py, pr * lerp(.7, 1, see), pr, 0, 0, TAU); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(px - pr * .3 * dir, py - pr * .36, pr * .32, pr * .34, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(px + pr * .34 * dir, py + pr * .36, pr * .15, 0, TAU); c.fill();
    if (bl > .02) { c.fillStyle = "#ee7a24"; c.beginPath(); c.rect(ex - r * 1.2, ey - r * 1.2, r * 2.4, r * 2.3 * bl); c.fill(); c.lineWidth = line; c.beginPath(); c.moveTo(ex - r * 1.1, ey - r * 1.2 + r * 2.3 * bl); c.quadraticCurveTo(ex, ey - r * 1.2 + r * 2.3 * bl + r * .3, ex + r * 1.1, ey - r * 1.2 + r * 2.3 * bl); c.stroke(); }
    c.restore(); c.beginPath(); c.ellipse(ex, ey, rx, r, 0, 0, TAU); stroke(1); c.restore();
    c.beginPath(); const by = ey - r * 1.32 - f.lift * .1, tl = (w > 0 ? 1 : -1) * sad * .1; c.moveTo(ex - rx * .55, by + tl + .015); c.quadraticCurveTo(ex, by - .07 + Math.abs(sad) * .04, ex + rx * .55, by - tl + .015); if (see > .6) stroke(1.15);
  }
  if (f.hat) {                                                          // a paper hat, for birthdays
    c.save(); c.translate(X(.3, .05), -.7); c.rotate(.1 * k + .05 * Math.sin(ph * .5)); const cone = () => { c.beginPath(); c.moveTo(-.33, .02); c.quadraticCurveTo(0, .17, .33, .02); c.lineTo(.02, -.8); c.closePath(); }; cone(); c.fillStyle = "#ff8fb0"; c.fill(); c.save(); c.clip(); c.fillStyle = "#fff3e2"; for (const y of [-.02, -.32, -.6]) { c.beginPath(); c.moveTo(-.5, y - .1); c.lineTo(.5, y + .1); c.lineTo(.5, y + .22); c.lineTo(-.5, y + .02); c.fill(); } c.restore(); cone(); stroke(1.05);
    c.beginPath(); c.arc(.02, -.83, .1, 0, TAU); c.fillStyle = "#ffd95c"; c.fill(); stroke(1); c.restore();
  }
  const mx = X(.93) + (k > .8 ? .01 : 0), my = .27, o = f.open; c.save(); c.translate(mx, my);
  if (o > .04) { c.beginPath(); c.ellipse(0, .02, .085 + .035 * o, .03 + .13 * o, 0, 0, TAU); c.fillStyle = "#6d1626"; c.fill(); stroke(1.05); c.save(); c.clip(); c.fillStyle = "#ff7d8a"; c.beginPath(); c.ellipse(0, .03 + .13 * o, .08, .06, 0, 0, TAU); c.fill(); c.restore(); }
  else if (f.smile >= 0) { c.beginPath(); const w = .13 + f.smile * .05; c.moveTo(-w * lerp(1, .8, k), -.02); c.quadraticCurveTo(0, .05 + .1 * f.smile, w * lerp(1, .3, k), -.02); stroke(1.15); }
  else { c.beginPath(); c.moveTo(-.1, .05); c.quadraticCurveTo(0, -.05, .1 * lerp(1, .5, k), .05); stroke(1.15); }
  c.restore(); c.restore();
}

const MOODS = { happy: { smile: .7, pupil: .64, lift: .3, brow: 0, eye: 1, arms: 0 }, love: { smile: 1, pupil: .78, lift: .7, brow: 0, eye: 1.05, arms: .35 }, proud: { smile: .9, pupil: .6, lift: .55, brow: -.35, eye: .98, arms: .12 }, confused: { smile: .1, pupil: .5, lift: .5, brow: .8, eye: 1, arms: .1 }, shock: { smile: -1, pupil: .36, lift: 1.4, brow: 0, eye: 1.16, arms: .75 },
  sad: { smile: -1, pupil: .7, lift: .2, brow: 1.1, eye: .97, arms: 0 }, read: { smile: .3, pupil: .56, lift: .5, brow: 0, eye: 1, arms: 0 }, blank: { smile: .15, pupil: .3, lift: 1, brow: 0, eye: 1.08, arms: 0, drift: 1 } };

/** forty places in the water, one after the other as far from the rest as can be; the first ones leave her face free */
const PLACES = (() => {
  const all = [], out = [[-.4, -.27], [.68, -.2]]; for (let y = -.33; y <= .56; y += .045) for (let x = -.8; x <= .8; x += .045) if (Math.hypot(x, y) < .82) all.push([x, y]);
  const face = ([x, y]) => ((x - .16) / .5) ** 2 + ((y - .02) / .4) ** 2 < 1, post = ([x, y]) => x < -.13 && x > -.84 && y > -.1 && y < .5;          // where she swims, where the sign stands
  while (out.length < 40) { let best = null, far = -1; for (const p of all) { if (post(p) || (out.length < 13 && face(p))) continue; let d = 9; for (const q of out) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); if (d > far) { far = d; best = p; } } out.push(best); }
  return out.map((p) => ({ x: p[0], y: p[1], back: face(p) }));
})();

export function bowl(canvas, { calm = false, still = false, sign = ["YOU LIVE", "HERE"], fold = null, small = 1, hat = false } = {}) {
  const c = canvas.getContext("2d"); let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1, on = true, raf = 0, last = 0, T = 0;
  const f = { x: 0, y: 0, yaw: 1.12, tilt: 0, size: 1, beat: 3.2, blink: 0, open: 0, lx: .3, ly: 0, drift: 0, hat, ...MOODS.happy }, want = { ...MOODS.happy, drift: 0, lx: .3, ly: 0 };
  let talk = false, trip = null, next = 2.4, hop = 0, eat = 0, shown = "happy";
  const bubbles = [], flakes = [], hearts = []; let sheets = [], held = null, ring = null;
  const stones = Array.from({ length: 74 }, () => { const y = rnd(); return { x: (rnd() * 2 - 1), y, r: .042 + rnd() * .034, c: ["#ffd9a0", "#ff9fbd", "#f29a43", "#fff3e2", "#a9e6d8", "#c98bdc", "#8f6bd1"][Math.floor(rnd() * 7)], a: rnd() }; }).sort((a, b) => a.y - b.y);

  function size() {
    const b = canvas.getBoundingClientRect(); if (!b.width) return; dpr = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height;
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    R = Math.min(W * .46, H / 2.12); cx = W / 2; cy = H - R * 1.0;
  }
  const home = () => ({ x: .19, y: .01, yaw: 1.1 });

  function water() {
    const top = cy - .47 * R, rx = .883 * R; c.save(); shape(); c.clip();
    let g = c.createLinearGradient(0, top, 0, cy + .9 * R); g.addColorStop(0, "#a4eade"); g.addColorStop(.42, "#58bfc0"); g.addColorStop(1, "#22707f"); c.fillStyle = g; c.fillRect(cx - R, top, 2 * R, 2 * R);
    g = c.createRadialGradient(cx - .1 * R, cy - .15 * R, .1 * R, cx, cy, R); g.addColorStop(0, "rgba(240,255,250,.5)"); g.addColorStop(.6, "rgba(200,250,245,.08)"); g.addColorStop(1, "rgba(8,40,60,.34)"); c.fillStyle = g; c.fillRect(cx - R, top, 2 * R, 2 * R);
    c.fillStyle = "rgba(255,255,255,.09)"; for (let i = 0; i < 3; i++) { const x = cx + (-.62 + i * .44 + .05 * Math.sin(T * .4 + i)) * R; c.beginPath(); c.moveTo(x, top); c.lineTo(x + .2 * R, top); c.lineTo(x + (.55 + i * .05) * R, cy + .8 * R); c.lineTo(x + .16 * R, cy + .8 * R); c.fill(); }
    // plants, the sign, the stones
    for (const [x, h, w, col, l] of [[-.8, .78, .1, "#2f8a5c", .3], [-.7, 1.02, .1, "#49a863", 0], [.7, .92, .1, "#2f8a5c", .8], [.8, .66, .09, "#5cbd6f", .4]]) { const bx = cx + x * R, by = cy + .7 * R, sw = Math.sin(T * .9 + l * 5) * .08 * R, hh = h * R; round(c, [[bx - w * .5 * R, by], [bx - w * .75 * R + sw * .3, by - hh * .4], [bx + sw, by - hh], [bx + w * .75 * R + sw * .3, by - hh * .45], [bx + w * .5 * R, by]]); c.fillStyle = col; c.fill(); c.lineWidth = R * .013; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + sw * .3, by - hh * .5, bx + sw * .9, by - hh * .86); c.lineWidth = R * .008; c.globalAlpha = .5; c.stroke(); c.globalAlpha = 1; }
    c.save(); c.translate(cx - .53 * R, cy + .24 * R); c.lineWidth = R * .015; c.strokeStyle = INK; c.lineJoin = "round"; c.fillStyle = "#8a4a25"; c.beginPath(); c.rect(-.03 * R, 0, .06 * R, .56 * R); c.fill(); c.stroke(); c.rotate(-.075); c.fillStyle = "#d58a45"; c.beginPath(); c.roundRect ? c.roundRect(-.27 * R, -.17 * R, .54 * R, .31 * R, .03 * R) : c.rect(-.27 * R, -.17 * R, .54 * R, .31 * R); c.fill(); c.stroke();
    c.strokeStyle = "rgba(90,40,14,.4)"; c.lineWidth = R * .007; for (const y of [-.1, .02, .085]) { c.beginPath(); c.moveTo(-.24 * R, y * R); c.quadraticCurveTo(0, (y + .02) * R, .24 * R, y * R); c.stroke(); } c.fillStyle = "#2b1406"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${.115 * R}px Inter, system-ui, sans-serif`; const long = Math.max(...sign.map((x) => c.measureText(x).width)); if (long > .48 * R) c.font = `900 ${.115 * R * .48 * R / long}px Inter, system-ui, sans-serif`; c.fillText(sign[0], 0, -.072 * R); c.fillText(sign[1], 0, .056 * R); c.restore();
    const gy = cy + .62 * R; c.fillStyle = "#6a3d63"; c.beginPath(); c.ellipse(cx, gy + .28 * R, .86 * R, .3 * R, 0, 0, TAU); c.fill(); c.lineWidth = R * .009; c.strokeStyle = INK;
    for (const s of stones) { const y = gy + s.y * .27 * R, half = Math.sqrt(Math.max(0, 1 - ((y - cy) / R) ** 2)); c.beginPath(); c.ellipse(cx + s.x * half * R * .98, y, s.r * R, s.r * R * .74, s.a, 0, TAU); c.fillStyle = s.c; c.fill(); c.stroke(); }
    c.restore();
  }
  // paper: how large it is depends on how much there is
  const big = () => R * (sheets.length < 7 ? .165 : sheets.length < 15 ? .142 : sheets.length < 27 ? .12 : .1);
  function sheet(p, s) { c.save(); c.translate(cx + p.x * R, cy + p.y * R); c.rotate(p.a); fold(c, p.k, p.c, s * p.s); c.restore(); }
  /** the glass: a ball, cut open above and flat below */
  function shape() { const a = Math.asin(.8), b = Math.asin(.9); c.beginPath(); c.arc(cx, cy, R, -a, b); c.lineTo(cx - Math.cos(b) * R, cy + .9 * R); c.arc(cx, cy, R, Math.PI - b, Math.PI + a); c.closePath(); }
  const drop = (b) => { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fillStyle = "rgba(255,255,255,.24)"; c.fill(); c.lineWidth = Math.max(1.4, R * .008); c.strokeStyle = "rgba(15,40,52,.75)"; c.stroke(); c.beginPath(); c.arc(b.x - b.r * .3, b.y - b.r * .3, b.r * .22, 0, TAU); c.fillStyle = "#fff"; c.fill(); };

  function draw() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const ink = R * .017;
    // on the counter: its shadow and the light that falls through
    let g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(38,12,8,.62)"); g.addColorStop(.7, "rgba(38,12,8,.36)"); g.addColorStop(1, "rgba(38,12,8,0)"); c.save(); c.translate(cx, cy + .92 * R); c.scale(.98 * R, .1 * R); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
    shape(); c.fillStyle = "rgba(196,240,236,.16)"; c.fill();
    const ry = -.8 * R, rim = (rx, r2, a, b) => { c.beginPath(); c.ellipse(cx, cy + ry, rx * R, r2 * R, 0, a, b); };
    rim(.63, .115, Math.PI, TAU); c.lineWidth = ink * .7; c.strokeStyle = INK; c.stroke();
    water();
    c.save(); shape(); c.clip(); for (const b of bubbles) if (b.back) drop(b);
    const top = cy - .47 * R; c.beginPath(); c.ellipse(cx, top, .883 * R, .085 * R, 0, 0, TAU); g = c.createLinearGradient(0, top - .09 * R, 0, top + .09 * R); g.addColorStop(0, "rgba(120,205,205,.75)"); g.addColorStop(1, "rgba(214,250,242,.9)"); c.fillStyle = g; c.fill(); c.lineWidth = ink * .55; c.strokeStyle = "rgba(20,60,72,.8)"; c.stroke(); c.restore();
    c.save(); shape(); c.clip(); if (sheets.length) { const s = big(); for (const p of sheets) if (p.wet && p.back) sheet(p, s); } fish(c, { ...f, x: cx + f.x * R, y: cy + f.y * R, size: R * .385 * small, open: f.open }, T, .05); if (sheets.length) { const s = big(); for (const p of sheets) if (p.wet && !p.back) sheet(p, s); } for (const b of bubbles) if (!b.back) drop(b);
    if (ring) { const k = ring.t; c.beginPath(); c.ellipse(cx + ring.x * R, top, (.1 + .5 * k) * R, (.012 + .05 * k) * R, 0, 0, TAU); c.globalAlpha = 1 - k; c.lineWidth = R * .02; c.strokeStyle = "#fff"; c.stroke(); c.globalAlpha = 1; }
    c.restore();
    for (const p of flakes) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.strokeStyle = INK; c.lineWidth = ink * .5; c.beginPath(); c.rect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); c.fill(); c.stroke(); c.restore(); }
    for (const h of hearts) { if (h.age <= 0) continue; const s = h.r * (h.age < .2 ? h.age / .2 : 1); c.save(); c.globalAlpha = clamp((h.life - h.age) * 2); c.translate(h.x, h.y); c.scale(s, s); c.beginPath(); c.moveTo(0, .9); c.bezierCurveTo(-1.5, -.1, -.9, -1.2, 0, -.45); c.bezierCurveTo(.9, -1.2, 1.5, -.1, 0, .9); c.fillStyle = "#ff6f91"; c.fill(); c.lineWidth = .24; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); c.restore(); }
    // the glass in front of it all
    c.lineCap = c.lineJoin = "round"; c.strokeStyle = "rgba(255,255,255,.62)"; c.lineWidth = R * .034; c.beginPath(); c.arc(cx, cy, R * .91, Math.PI * .86, Math.PI * 1.17); c.stroke(); c.lineWidth = R * .02; c.beginPath(); c.arc(cx, cy, R * .91, Math.PI * .775, Math.PI * .82); c.stroke();
    c.fillStyle = "rgba(255,255,255,.26)"; c.save(); c.translate(cx + .56 * R, cy - .34 * R); c.rotate(.5); for (const [x, y] of [[0, 0], [.125, 0], [0, .16], [.125, .16]]) { c.beginPath(); c.moveTo(x * R, y * R + .02 * R); c.quadraticCurveTo((x + .05) * R, y * R - .005 * R, (x + .105) * R, y * R + .02 * R); c.lineTo((x + .105) * R, (y + .135) * R); c.lineTo(x * R, (y + .135) * R); c.fill(); } c.restore();
    const a = Math.asin(.8), b = Math.asin(.9); c.beginPath(); c.arc(cx, cy, R, -a, b); c.lineTo(cx - Math.cos(b) * R, cy + .9 * R); c.arc(cx, cy, R, Math.PI - b, Math.PI + a); c.lineWidth = ink * 1.25; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.ellipse(cx, cy + ry, .665 * R, .14 * R, 0, 0, TAU); c.ellipse(cx, cy + ry, .6 * R, .1 * R, 0, 0, TAU, true); c.fillStyle = "rgba(225,250,246,.5)"; c.fill("evenodd"); rim(.6, .1, 0, TAU); c.lineWidth = ink * .7; c.stroke(); rim(.665, .14, 0, TAU); c.lineWidth = ink * 1.1; c.stroke(); rim(.635, .12, Math.PI * .62, Math.PI * .86); c.strokeStyle = "#fff"; c.lineWidth = ink * .9; c.stroke();
    if (fold) { for (const p of sheets) if (!p.wet) sheet(p, big()); if (held) sheet(held, R * .2); }
  }

  const go = (o, k, to, sp, dt) => { o[k] += (to - o[k]) * (1 - Math.exp(-sp * dt)); };
  function step(dt) {
    T += dt; for (const k of ["smile", "pupil", "lift", "brow", "eye", "arms", "drift"]) go(f, k, want[k] ?? 0, 11, dt);
    const reading = shown === "read"; go(f, "lx", reading ? Math.sin(T * 9) * .7 : want.lx, 9, dt); go(f, "ly", reading ? -.15 : want.ly, 9, dt);
    if ((next -= dt) < 0) { f.blink = 1; next = 1.8 + Math.random() * 3.4; } else f.blink = Math.max(0, f.blink - dt * 7);
    if (shown === "blank" || shown === "shock") f.blink = 0;
    go(f, "open", eat > 0 ? .5 + .5 * Math.sin(T * 16) : talk ? .5 + .5 * Math.sin(T * 21) * Math.sin(T * 7.3) : shown === "shock" ? .8 : 0, 22, dt); eat = Math.max(0, eat - dt);
    const h = home();
    if (trip) {                                                          // once round: away, along the back, and there you are
      trip.t += dt / trip.s; const k = clamp(trip.t), a = k * TAU; f.x = h.x - .3 * (1 - Math.cos(a)) + .1 * Math.sin(a * .5) * (k < .5 ? 1 : -1) * 0; f.y = h.y + .1 * Math.sin(a); f.yaw = k < .5 ? lerp(h.yaw, 2.9, ease(clamp(k * 3.4))) : lerp(2.9, k > .97 ? h.yaw : .25, ease(clamp((k - .5) * 4.2))); if (k > .72) f.yaw = lerp(.25, h.yaw, ease(clamp((k - .72) / .28))); f.tilt = .1 * Math.sin(a); f.beat = 9; if (trip.t >= 1) trip = null;
    } else if (!calm) { hop = Math.max(0, hop - dt * 1.6); go(f, "x", h.x + .05 * Math.sin(T * .7), 3, dt); go(f, "y", h.y + .035 * Math.sin(T * 1.25) - Math.sin(hop * Math.PI) * .16, 6, dt); go(f, "yaw", h.yaw + .1 * Math.sin(T * .5) - want.lx * .16, 3, dt); go(f, "tilt", .035 * Math.sin(T * 1.1) + (shown === "confused" ? .16 : 0), 4, dt); go(f, "beat", 3.4 + (shown === "love" ? 2.6 : 0) + (shown === "shock" ? 5 : 0), 2, dt); }
    else { f.x = h.x; f.y = h.y; f.yaw = h.yaw; }
    if (!calm && Math.random() < dt * .55) puff(1, cx + (Math.random() * 1.3 - .65) * R, cy + .66 * R, true);
    const top = cy - .47 * R; for (let i = bubbles.length; i--;) { const b = bubbles[i]; b.age += dt; b.y -= b.v * R * dt; b.x += Math.sin(b.age * 4 + b.p) * R * .0016; if (b.y < top + b.r * .4) bubbles.splice(i, 1); }
    for (let i = flakes.length; i--;) { const p = flakes[i]; p.age += dt; if (p.y < top) { p.v += 1.6 * dt; p.y += p.v * R * dt; } else { p.v = .13; p.y += p.v * R * dt; p.x += Math.sin(p.age * 3 + p.a) * R * .002; } p.a += dt; const mouth = m(); if (p.y > top && (Math.hypot(p.x - mouth.x, p.y - mouth.y) < .2 * R || p.age > 3.2)) { flakes.splice(i, 1); eat = .5; } else if (p.y > top + .05 * R) { p.x = lerp(p.x, mouth.x, 1 - Math.exp(-2.4 * dt)); p.y = lerp(p.y, mouth.y, 1 - Math.exp(-1.6 * dt)); } }
    for (let i = sheets.length; i--;) {
      const p = sheets[i]; if (p.up) { p.v -= 1.5 * dt; p.y += p.v * dt; p.a += dt * 2.2; if (p.y < -.6) p.wet = false; if (p.y < -1.3) sheets.splice(i, 1); continue; }
      if (!p.wet) { p.v += 4.2 * dt; p.y += p.v * dt; p.a += dt * 3; if (p.y > -.47) { p.wet = true; p.v = .55; ring = { x: p.x, t: 0 }; puff(9, cx + p.x * R, cy - .4 * R); f.arms = .6; } continue; }
      const h = PLACES[p.at], go2 = 1 - Math.exp(-(p.v > .05 ? 1.6 : 3) * dt); p.v *= Math.exp(-2 * dt); p.x += (h.x + (calm ? 0 : .026 * Math.sin(T * .55 + p.p)) - p.x) * go2; p.y += (h.y + (calm ? 0 : .03 * Math.sin(T * .8 + p.p * 1.7)) - p.y) * go2; p.a += ((calm ? .1 * Math.sin(p.p) : .2 * Math.sin(T * .6 + p.p)) - p.a) * go2; p.s += (1 - p.s) * go2 * 2;
    }
    if (held) { go(held, "s", 1, 9, dt); held.y = -1.02 + (calm ? 0 : .018 * Math.sin(T * 2.6)); held.a = calm ? 0 : .09 * Math.sin(T * 1.7); } if (ring && (ring.t += dt * 1.5) >= 1) ring = null;
    for (let i = hearts.length; i--;) { const h2 = hearts[i]; h2.age += dt; if (h2.age <= 0) continue; h2.y -= .34 * R * dt; h2.x += Math.sin(h2.age * 5 + h2.p) * R * .003; if (h2.age > h2.life) hearts.splice(i, 1); }
  }
  const m = () => { const co = Math.cos(f.yaw); return { x: cx + (f.x + .93 * co * .385) * R, y: cy + (f.y + .27 * .385) * R }; };
  function puff(n, x, y, back = false) { for (let i = 0; i < n && bubbles.length < 46; i++) bubbles.push({ x: x + (Math.random() - .5) * R * .08, y: y + (Math.random() - .5) * R * .06, r: R * (.014 + Math.random() * (back ? .018 : .03)), v: .3 + Math.random() * .3, p: Math.random() * 6, age: 0, back }); }
  function frame(now) { raf = 0; if (!on) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (R) { step(dt); draw(); } raf = requestAnimationFrame(frame); }
  function wake(v = true) { on = v; last = 0; if (on && !raf && !still) raf = requestAnimationFrame(frame); }

  size(); new ResizeObserver(() => { size(); if (!raf) { step(0); draw(); } }).observe(canvas);
  if (still) { step(0); draw(); document.fonts?.ready?.then(draw); } else wake();
  document.addEventListener("visibilitychange", () => wake(!document.hidden));
  new IntersectionObserver(([e]) => wake(e.isIntersecting && !document.hidden)).observe(canvas);

  const settle = () => { if (still) { for (const k in want) f[k] = want[k]; f.open = talk ? .7 : 0; draw(); } };
  return {
    mood(name) { shown = name; Object.assign(want, { drift: 0 }, MOODS[name] || MOODS.happy); settle(); }, talk(v) { if (v && !talk && !calm) puff(2, m().x, m().y); talk = v; settle(); },
    look(x, y) { want.lx = clamp(x, -1, 1); want.ly = clamp(y, -1, 1); }, round(s = 1.25) { if (calm || still) return .25; trip = { t: 0, s }; return s; },
    blub(n = 5) { puff(n, m().x, m().y); }, hearts(n = 6) { if (!still) for (let i = 0; i < n; i++) hearts.push({ x: cx + (f.x + (Math.random() * .9 - .45)) * R, y: cy + (f.y - .3 - Math.random() * .2) * R, r: R * (.04 + Math.random() * .035), p: Math.random() * 6, age: -i * .12, life: 1.5 + Math.random() * .6 }); hop = 1; }, nod() { hop = 1; },
    feed() { for (let i = 0; i < 7; i++) flakes.push({ x: cx + (Math.random() * .7 - .3) * R, y: cy - (1.05 + Math.random() * .16) * R, r: R * (.018 + Math.random() * .014), a: Math.random() * 3, v: .1, age: -i * .05, c: ["#ff9fbd", "#ffc872", "#a9e6d8", "#f07a22"][i % 4] }); }, at() { const p = m(); return { x: p.x / W, y: p.y / H }; }, wake, time: () => T,
    paper(list) { sheets = list.slice(-40).map(([k, col], i) => ({ k, c: col, at: i % 40, x: PLACES[i % 40].x, y: PLACES[i % 40].y, back: PLACES[i % 40].back, a: .2 * Math.sin(i * 2.1), p: i * 1.9, v: 0, s: 1, wet: true })); if (still || calm) draw(); },
    write(two) { sign = two; if (still || calm) draw(); },          // what stands on the wooden sign: two short lines
    hold(k, col) { held = k === null ? null : { k, c: col, x: .04, y: -1.02, a: 0, s: held ? .55 : .1 }; if (still) draw(); },
    drop() { if (!held) return 0; const used = new Set(sheets.map((p) => p.at)); let at = 0; while (used.has(at) && at < 39) at++; sheets.push({ ...held, at, back: PLACES[at].back, p: Math.random() * 6, v: -1.1, s: 1.3, wet: false }); held = null; return calm ? .2 : 1; },
    lift(i = 0) { const p = sheets[i]; if (!p) return 0; if (calm || still) { sheets.splice(i, 1); draw(); return .1; } p.up = true; p.v = 0; p.back = false; puff(6, cx + p.x * R, cy + p.y * R); return 1.1; },
    which(x, y) { const X = (x * W - cx) / R, Y = (y * H - cy) / R; let best = -1, near = .17; sheets.forEach((p, i) => { const d = Math.hypot(p.x - X, p.y - Y); if (p.wet && d < near) { near = d; best = i; } }); return best; },
  };
}
