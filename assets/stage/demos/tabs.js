// Several ways to do the same thing, one at a time: <div data-demo="tabs"><div data-tab="Cursor">…</div>…</div>. Without scripts they
// simply stand under each other.
import { h } from "../demos.js";
let count = 0;
export default function (el) {
  const parts = [...el.querySelectorAll(":scope > [data-tab]")], id = `t${++count}`;
  const bar = h("div", { class: "t-bar", role: "tablist", "aria-label": el.dataset.name || "Choose" }, parts.map((p, i) => { p.id = `${id}p${i}`; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", `${id}b${i}`); return h("button", { type: "button", role: "tab", id: `${id}b${i}`, "aria-controls": p.id, onclick: () => pick(i), onkeydown: (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); const k = (i + d + parts.length) % parts.length; pick(k); bar.children[k].focus(); } } }, p.dataset.tab); }));
  const pick = (i) => { parts.forEach((p, k) => { p.hidden = k !== i; }); [...bar.children].forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; }); };
  el.prepend(bar); pick(innerWidth < 700 && el.dataset.small ? Math.max(0, parts.findIndex((p) => p.dataset.tab === el.dataset.small)) : 0);
}
