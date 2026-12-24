// The same long chat opened again, in real time: read from the start, or brought back from disk. Both times are RAMen's own
// measurement on a Mac mini M2 Pro with Qwen3 4B (how-it-works.html#results).
import { h, icon, ICON, small } from "../demos.js";

const TOKENS = 69864, SLOW = 12.7 * 60, FAST = 3.7;
export default function (el, { still }) {
  const lane = (name, cls) => { const bar = h("i"), n = h("b"), t = h("small"); return { bar, n, t, el: h("div", { class: `r-lane ${cls}` }, h("div", { class: "r-top" }, h("span", { text: name }), n), h("div", { class: "r-bar" }, bar), t) }; };
  const a = lane("Reading it all again", "slow"), b = lane("With RAMen", "fast"); let raf = 0, t0 = 0, speed = 1, at = 0, last = 0;
  const clock = (s) => (s < 60 ? `${s.toFixed(1)} s` : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, "0")} s`);
  const show = (s) => { const k = Math.min(1, s / SLOW), f = Math.min(1, s / FAST); a.bar.style.setProperty("--k", k); b.bar.style.setProperty("--k", f); a.n.textContent = clock(Math.min(s, SLOW)); b.n.textContent = clock(Math.min(s, FAST)); a.t.textContent = k >= 1 ? "Ready." : s ? `${Math.round(k * TOKENS).toLocaleString("en-US")} of ${TOKENS.toLocaleString("en-US")} tokens read` : "Every word, from the first one"; b.t.textContent = f >= 1 ? "Ready. Go on writing." : s ? "Bringing it back from disk" : "Kept on your disk, brought back"; b.el.classList.toggle("done", f >= 1); a.el.classList.toggle("done", k >= 1); };
  const step = (n) => { at += ((n - last) / 1000) * speed; last = n; show(at); if (at > FAST) skip.hidden = speed > 1; if (at < SLOW) raf = requestAnimationFrame(step); else { raf = 0; go.lastChild.textContent = "Again"; skip.hidden = true; } };
  const run = () => { cancelAnimationFrame(raf); at = 0; speed = 1; last = performance.now(); skip.hidden = true; go.lastChild.textContent = "Start over"; show(0); raf = requestAnimationFrame(step); };
  const go = small("Open the chat", run, { main: true, icon: ICON.play }), skip = small("Skip the wait", () => { speed = 90; skip.hidden = true; }); skip.hidden = true;
  el.replaceChildren(h("div", { class: "d-race" }, h("p", { class: "r-what" }, h("b", { text: "A 70,000-token chat, opened again" }), " on a Mac mini M2 Pro. In real time."), b.el, a.el, h("div", { class: "d-row" }, go, skip))); show(0);
  if (!still) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); setTimeout(() => { if (!raf && !at) run(); }, 700); } }, { threshold: .8 }); io.observe(el); }
}
