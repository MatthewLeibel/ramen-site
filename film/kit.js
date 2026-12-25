// What every film needs: moving things, big words, a finger that taps, sparks, a flash. A film says where and when.
export const WIDE = innerWidth > innerHeight, W = WIDE ? 960 : 540, H = WIDE ? 540 : 960;
document.documentElement.classList.toggle("wide", WIDE);
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const el = (tag, cls = "", html = "", into = null) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (into) into.append(e); return e; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const out = (k) => 1 - (1 - k) ** 3, inn = (k) => k ** 3, io = (k) => (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), back = (k, s = 1.7) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2);
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Puts a thing at x, y. o: z (depth), rx, ry, r (turns), s (size), o (see-through), blur */
export const put = (e, x, y, o = {}) => {
  e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) ${o.z != null ? `perspective(1000px) translateZ(${o.z.toFixed(1)}px) ` : ""}rotateX(${(o.rx || 0).toFixed(2)}deg) rotateY(${(o.ry || 0).toFixed(2)}deg) rotateZ(${(o.r || 0).toFixed(2)}deg) scale(${(o.s ?? 1).toFixed(4)})`;
  if (o.o != null) e.style.opacity = clamp(o.o).toFixed(3); if (o.blur != null) e.style.filter = o.blur > .25 ? `blur(${o.blur.toFixed(1)}px)` : "none";
};
export const see = (e, on) => { if (e.on !== on) { e.on = on; e.style.visibility = on ? "visible" : "hidden"; } return on; };
export const view = (e, on) => { if (e.on !== on) { e.on = on; e.style.display = on ? "" : "none"; } return on; };
const done = new Set(); export const once = (name, t, at, f) => { if (t >= at && !done.has(name)) { done.add(name); f(); } };

// ------------------------------------------------------------ the words. say(from, to, top, size, [["word", 1 = in colour]], { tilt, sub })
const WORDS = [];
export function say(a, b, top, px, html, o = {}) {
  const e = el("div", `w3${o.sub ? " sub" : ""}${o.cls ? ` ${o.cls}` : ""}`, html.map(([w, sh], i) => `<span data-t="${w}"${sh ? ` class="${sh === "or" ? "or" : "sh"}"` : ""}${o.tight && i < 2 ? ` style="${i ? "padding-left:0;margin-left:-.055em" : "padding-right:0"}"` : ""}>${w}</span>`).join(o.tight ? "" : " "), $("#words"));
  e.style.top = `${top}px`; e.style.fontSize = `${px}px`; Object.assign(e, { a, b, tilt: o.tilt || 0, sub: o.sub, wait: o.wait || 0 }); WORDS.push(e); return e;
}
export function words(t, long, { dx = 0, dy = 0, s = 1 } = {}) {
  for (const e of WORDS) {
    if (!see(e, t >= e.a && t < e.b)) continue; const k = seg(t, e.a, e.a + (e.sub ? .16 : .2)), o = e.b >= long ? 0 : seg(t, e.b - .1, e.b), life = 1 + .022 * seg(t, e.a, Math.min(long, e.b));
    put(e, dx, dy + (e.sub ? (1 - out(k)) * 16 : 0) - o * 26, { s: (e.sub ? 1 : lerp(1.7, 1, back(k, 1.25))) * life * s, r: e.tilt, o: seg(k, 0, .3) * (1 - o) });
  }
}

// ------------------------------------------------------------ the finger. TAPS: { at, where: () => [x, y], from }
export const mid = (e, f) => { const r = e.getBoundingClientRect(); if (f) { const q = f.getBoundingClientRect(), k = q.width / f.clientWidth; return [q.left + (r.left + r.width / 2) * k, q.top + (r.top + r.height / 2) * k]; } return [r.left + r.width / 2, r.top + r.height / 2]; };
export function finger(t, taps) {
  const dot = $("#dot"); let o = 0;
  taps.forEach((p, i) => {
    if (t < p.at - .3 || t > p.at + .3) return; if (t <= p.at + .001 || !p.pos) { try { p.pos = p.where(); } catch { p.pos = null; } } if (!p.pos) return;
    const last = taps[i - 1], near = last && last.pos && p.at - last.at < .85 && !p.fresh, from = near ? last.pos : [p.pos[0] + 120, p.pos[1] + 190], k = io(seg(t, p.at - .3, p.at - .04)), d = Math.exp(-(((t - p.at) / .06) ** 2)), q = (near ? 1 : seg(t, p.at - .3, p.at - .2)) * (1 - seg(t, p.at + .1, p.at + .3));
    if (q >= o) { o = q; put(dot, lerp(from[0], p.pos[0], k), lerp(from[1], p.pos[1], k), { s: 1 - d * .28, o: q }); }
  });
  if (!o) dot.style.opacity = 0;
}

// ------------------------------------------------------------ sparks, on one canvas over everything
export const g = $("#fx") ? Object.assign($("#fx"), { width: W * 2, height: H * 2 }).getContext("2d") : null; if (g) g.scale(2, 2);
export const COL = ["#ffd08a", "#ff9fc4", "#8fe3cf", "#fff3e2", "#ffb04f", "#b9b5ff"];
export const star = (x, y, r, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); };
export function burst(x, y, u, n, far, seed, fall = 520, life = .8, sz = 7) {
  if (u < 0 || u > life) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(seed + i) * 6.283, v = far * (.45 + rnd(seed + i + 50) * .75), k = 1 - Math.exp(-u * 5), px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + fall * u * u * .5;
    if (i % 3 === 0) star(px, py, sz * 1.7 * (1 - u / life), COL[i % 6], 1); else { g.globalAlpha = 1 - (u / life) ** 3; g.fillStyle = COL[i % 6]; g.save(); g.translate(px, py); g.rotate(a + u * (6 + 9 * rnd(seed + i + 7))); g.fillRect(-sz / 2, -sz / 3.4, sz, sz / 1.7); g.restore(); }
  }
}
export const ring = (x, y, u, c = "#fff") => { if (u < 0 || u > .42) return; const k = out(u / .42); g.globalAlpha = 1 - k; g.strokeStyle = c; g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.arc(x, y, 26 + 62 * k, 0, 6.283); g.stroke(); };
export const wipe = () => g.clearRect(0, 0, W, H);

// ------------------------------------------------------------ light and drum. hits: [[second, brightness, how long]]
export const flash = (t, hits) => { $("#flash").style.opacity = hits.reduce((m, [at, a, d]) => (t >= at && t < at + d ? Math.max(m, a * (1 - (t - at) / d)) : m), 0); };
/** The whole picture breathes with the drum, a little */
export const beat = (t, from, hits, quiet = []) => { const on = t >= from && !quiet.some(([a, b]) => t >= a && t < b), big = t % 2 < .5 ? 1.5 : 1, hard = hits.reduce((m, a) => Math.max(m, t >= a ? Math.exp(-(t - a) * 9) : 0), 0); $("#stage").style.transform = `scale(${(1 + (on ? .0085 * big * Math.exp(-(t % .5) * 13) : 0) + hard * .03).toFixed(5)})`; };
