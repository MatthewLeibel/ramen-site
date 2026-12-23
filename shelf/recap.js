// RAMen Shelf: "Your AI year", told in a few full-screen cards, then one picture to keep or share (numbers only).

import { h, add, icon, svg, logo, save, note, calm, plural, asset } from "./ui.js";
import { SHELVES, shelfOfKind } from "./faces.js";

const N = (n) => Math.round(n).toLocaleString("en-US");
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const hour = (n) => (n === 0 ? "midnight" : n === 12 ? "noon" : n < 12 ? `${n} in the morning` : n < 18 ? `${n - 12} in the afternoon` : `${n - 12} at night`);
const novels = (w) => { const n = w / 85000; return n >= 1.8 ? `That's ${Math.round(n)} novels.` : n >= 0.8 ? "That's a whole novel." : n >= 0.35 ? "That's half a novel." : null; };
export const madeIn = (things, year) => { const by = {}; for (const x of things) if (!year || new Date((x.t || 0) * 1000).getFullYear() === year) { const k = shelfOfKind(x); by[k] = (by[k] || 0) + 1; } return SHELVES.map((s) => ({ ...s, n: by[s.id] || 0 })).filter((s) => s.n).sort((a, b) => b.n - a.n); };

/** A number that runs up to its value */
function count(n, ms = 1100) {
  const el = h("b.big", N(n));
  if (calm() || n < 10) return el;
  const t0 = performance.now(), step = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = N(n * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
  el.textContent = "0"; requestAnimationFrame(step);
  return el;
}
export function recap(y, made, whose = "Your") {
  const total = made.reduce((n, s) => n + s.n, 0), top = Object.entries(y.apps).sort((a, b) => b[1] - a[1]), peak = y.hours.indexOf(Math.max(...y.hours)), most = Math.max(...y.hours), mm = Math.max(...y.months);
  const [by, bm, bd, bn] = y.busiest;
  const cards = [
    ["#693154", () => [h("p.k", `${whose} ${y.year} with AI`), count(y.asks), h("p.s", "questions asked"), h("div.apps", top.slice(0, 4).map(([a, n]) => h("div", { style: { "--w": `${(100 * n) / top[0][1]}%` } }, h("span", { html: logo(a) }), h("b", a), h("i"), h("em", N(n)))))]],
    ["#12525a", () => [h("p.k", "Typed by hand"), count(y.words), h("p.s", "words"), novels(y.words) && h("p.t", novels(y.words))]],
    ["#24133f", () => [h("p.k", "Day after day"), count(y.days), h("p.s", `days with a question, ${y.streak} of them in a row`), h("div.months", y.months.map((n, i) => h("div", { style: { "--h": `${Math.max(3, (100 * n) / mm)}%` } }, h("i"), h("span", MONTH[i][0])))), h("p.t", `The busiest: ${bd} ${MONTH[bm - 1]}, with ${bn}.`)]],
    ["#0a1630", () => [h("p.k", "The hour for it"), h("b.big.word", hour(peak)), h("div.hours", y.hours.map((n, i) => h(`i${i === peak ? ".on" : ""}`, { style: { "--h": `${Math.max(3, (100 * n) / most)}%` } }))), h("p.t", y.hours.slice(0, 5).reduce((a, b) => a + b, 0) > y.asks * 0.04 ? "And yes, some of them after midnight." : "Nights were for sleeping.")]],
    total ? ["#7a3a20", () => [h("p.k", "What they made"), count(total), h("p.s", "things worth keeping"), h("ul.made", made.slice(0, 6).map((s) => h("li", icon(s.icon), h("b", N(s.n)), s.name.toLowerCase())))]] : null,
    y.short.length ? ["#49133b", () => [h("p.k", "Said most often"), h("b.big.word", `“${y.short[0][0]}”`), h("p.s", `${N(y.short[0][1])} times`), y.short.length > 1 ? h("p.t", `Then ${y.short.slice(1, 4).map(([w, n]) => `“${w}” (${N(n)})`).join(", ")}.`) : null]] : null,
    ["#1b2050", () => { const c = h("canvas", { width: 1080, height: 1350, "aria-label": "The picture to share" }); picture(c, y, made); return [c, h("div.btns", h("button.btn.primary", { type: "button", onclick: () => c.toBlob((b) => save(`My AI year ${y.year}.png`, b, "image/png")) }, "Save the picture"), "share" in navigator && navigator.canShare ? h("button.btn.line", { type: "button", onclick: () => c.toBlob(async (b) => { const files = [new File([b], `My AI year ${y.year}.png`, { type: "image/png" })]; try { if (navigator.canShare({ files })) await navigator.share({ files }); else save(files[0].name, b, "image/png"); } catch { /* they closed the share window */ } }) }, "Share") : null)]; }],
  ].filter(Boolean);
  let i = -1;
  const bars = h("div.bars", cards.map(() => h("i"))), stage = h("div.stage"), box = h("dialog.year", { "aria-label": `${whose} AI year` }, bars, h("button.x", { type: "button", icon: "x", "aria-label": "Close", onclick: () => box.close() }), stage,
    h("button.side.l", { type: "button", icon: "left", "aria-label": "Back", onclick: () => go(-1) }), h("button.side.r", { type: "button", icon: "right", "aria-label": "Next", onclick: () => go(1) }));
  const go = (d) => {
    i = Math.max(0, Math.min(cards.length - 1, i + d));
    const [sky, make] = cards[i];
    box.style.setProperty("--sky", sky); stage.replaceChildren(h("div.slide", make()));
    [...bars.children].forEach((b, k) => b.classList.toggle("on", k <= i));
    box.querySelector(".side.l").disabled = !i; box.querySelector(".side.r").disabled = i === cards.length - 1;
  };
  box.addEventListener("click", (e) => { if (e.target.closest("button, canvas")) return; go(e.clientX < innerWidth * 0.3 ? -1 : 1); });
  box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") go(-1); });
  box.addEventListener("close", () => box.remove());
  box.tabIndex = -1; document.body.append(box); box.showModal(); box.focus(); go(1);
  return { go, box };
}

/** The picture to share: numbers only, never a title or a word from a chat */
export async function picture(c, y, made) {
  const g = c.getContext("2d"), W = c.width, H = c.height;
  const art = new Image(); art.src = asset("assets/v3/article-m.jpg");
  await Promise.all([art.decode().catch(() => {}), document.fonts ? document.fonts.load("900 80px Inter").catch(() => {}) : null]);
  g.fillStyle = "#693154"; g.fillRect(0, 0, W, H);
  if (art.width) g.drawImage(art, 0, H - W, W, W);
  const f = (w, s) => `${w} ${s}px Inter, system-ui, sans-serif`;
  const put = (t, x, yy, font, color, { stroke = 0, align = "left" } = {}) => { g.font = font; g.textAlign = align; g.lineJoin = "round"; if (stroke) { g.strokeStyle = "#070a17"; g.lineWidth = stroke; g.strokeText(t, x, yy + stroke * 0.12); } g.fillStyle = color; g.fillText(t, x, yy); };
  put(`My ${y.year} with AI`, 70, 128, f(850, 52), "#fff3e2");
  const big = N(y.asks); let s = 238; g.font = f(900, s); while (g.measureText(big).width > W - 140) { s -= 6; g.font = f(900, s); }
  put(big, 62, 338, f(900, s), "#ffb46a", { stroke: 22 });
  put("questions asked", 70, 458, f(760, 44), "#fff3e2");
  // a cream sheet with the rest, over the art
  const x0 = 70, y0 = 508, w = W - 140, rows = [[N(y.days), "days"], [`${y.streak}`, "days in a row"], [y.words >= 1e4 ? `${N(y.words / 1000)}k` : N(y.words), "words typed"]];
  const top = made.slice(0, 4), h1 = 210, h2 = top.length ? 96 + top.length * 76 : 0;
  const card = (yy, hh) => { g.fillStyle = "#070a17"; g.beginPath(); g.roundRect(x0, yy + 10, w, hh, 34); g.fill(); g.fillStyle = "#fff6e8"; g.beginPath(); g.roundRect(x0, yy, w, hh, 34); g.fill(); g.lineWidth = 6; g.strokeStyle = "#070a17"; g.stroke(); };
  card(y0, h1);
  rows.forEach(([n, t], k) => { const cx = x0 + (w / 3) * (k + 0.5); put(n, cx, y0 + 108, f(900, 82), "#2b1406", { align: "center" }); put(t, cx, y0 + 160, f(700, 30), "#7a4a22", { align: "center" }); });
  if (top.length) {
    const yy = y0 + h1 + 32, all = made.reduce((n, k) => n + k.n, 0); card(yy, h2);
    put(`My AIs made me ${N(all)} things`, x0 + 44, yy + 66, f(850, 38), "#2b1406");
    const mx = top[0].n;
    top.forEach((k, j) => { const ty = yy + 112 + j * 76; put(N(k.n), x0 + 44, ty + 34, f(900, 40), "#b4520b"); put(k.name, x0 + 170, ty + 33, f(720, 34), "#2b1406"); g.fillStyle = "#f0d9b8"; g.beginPath(); g.roundRect(x0 + 560, ty + 8, 330, 28, 14); g.fill(); g.fillStyle = "#f29a43"; g.beginPath(); g.roundRect(x0 + 560, ty + 8, Math.max(28, (330 * k.n) / mx), 28, 14); g.fill(); });
  }
  g.fillStyle = "rgba(7,10,23,.82)"; g.fillRect(0, H - 92, W, 92);
  put("RAMen Shelf", 70, H - 34, f(850, 36), "#ffb46a"); put("getramenai.com", W - 70, H - 34, f(700, 34), "#fff3e2", { align: "right" });
}
export { svg, note, plural };
