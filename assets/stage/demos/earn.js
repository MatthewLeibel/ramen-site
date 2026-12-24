// What an affiliate earns: half of the $39.50 a buyer pays with their code, about $19 a sale (affiliates.html, the terms).
import { h } from "../demos.js";
export default function (el) {
  const n = h("output", { class: "a-n" }), s = h("input", { type: "range", min: 1, max: 100, value: 12, "aria-label": "People who buy with your code in a month" }), t = h("p", { class: "a-t" });
  const show = () => { const k = Number(s.value); n.textContent = `$${(k * 19).toLocaleString("en-US")}`; t.replaceChildren(k === 1 ? "for 1 person who buys with your code" : `for ${k} people who buy with your code`); s.style.setProperty("--k", (k - 1) / 99); };
  s.addEventListener("input", show); el.replaceChildren(h("div", { class: "d-earn" }, h("p", { class: "a-l", text: "You get about" }), n, t, s, h("small", { text: "They pay $39.50 for RAMen Lifetime, not $79. Half of that is yours, about $19 a sale." }))); show();
}
