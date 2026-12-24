// What an AI wrote on the left, what RAMen's Shelf makes of it on the right: the shelf's own code (site/shelf/) and its own look, kept
// to itself in a shadow root so that neither page's styles touch the other's.
import { h, small, wait } from "../demos.js";

const at = (p) => new URL(`../../../shelf/${p}`, import.meta.url).href;
const SHOW = [["A table", "December budget", "December budget"], ["A trip", "4 days in Lisbon", "4 Days in Lisbon with a 6-Year-Old"], ["An email", "Wedding photo quote", "Your wedding on September 12"], ["A quiz", "Portuguese quiz", "Portuguese quiz"], ["A game", "Memory game for Ella", "Ella's Memory Game"]];

export default async function (el, { still }) {
  const [V, things, sample, ui, T] = await Promise.all(["views", "things", "sample", "ui", "tools"].map((n) => import(at(`${n}.js`))));
  const ans = h("div", { class: "h-ans" }), got = h("div", { class: "h-got" }), root = got.attachShadow({ mode: "open" });
  const css = h("link", { rel: "stylesheet", href: at("shelf.css") }), sheet = h("div", { class: "sheet", open: true, style: "width:100%;height:100%;max-height:none;margin:0;border:0;border-radius:0;box-shadow:none" });
  root.append(css, h("style", {}, ".sheet{visibility:hidden}.sheet.on{visibility:visible}.s-foot{flex-wrap:nowrap;overflow:hidden}.s-foot .b{flex:none}.s-body{scrollbar-width:thin}iframe.run{height:100%;min-height:330px}h2,h3{text-shadow:none}.full{margin-left:auto}"), sheet);
  // only the buttons that fit beside each other are shown here (the shelf itself lets them wrap)
  const fit = () => { const f = sheet.querySelector(".s-foot"); if (!f) return; const all = [...f.children]; for (const b of all) b.style.display = ""; const end = f.getBoundingClientRect().right - 13; for (const b of all.slice(1)) if (b.getBoundingClientRect().right > end) b.style.display = "none"; };
  css.addEventListener("load", () => { sheet.classList.add("on"); fit(); }); if ("ResizeObserver" in window) new ResizeObserver(fit).observe(got);
  const known = new Map();
  function pick(i, move) {
    const [, chat, title] = SHOW[i];
    if (!known.has(i)) { const c = sample.CHATS.find((y) => y.title === chat); known.set(i, { c, x: things.shelfOf(c).find((y) => y.title === title) }); }
    const { c, x } = known.get(i), text = c.messages.find((m) => m.who === "ai").text, code = text.indexOf("```"), day = ui.day(x.t);
    [...bar.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    const top = h("div", { class: "h-who" }); top.innerHTML = `${ui.logo(x.app)}<span></span><small></small>`; top.children[1].textContent = `${x.app} wrote`; top.children[2].textContent = day;
    const said = h("div"); if (code >= 0 && code < 400) said.append(h("pre", {}, text.slice(text.indexOf("\n", code) + 1, code + 1700))); else said.innerHTML = T.htmlOf(text);
    ans.replaceChildren(top, said);
    const { body, foot } = V.inside(x); body.classList.add("s-body"); foot.classList.add("s-foot");
    sheet.replaceChildren(body, foot); fit();
    if (i === 0) { const b = [...body.querySelectorAll("button")].find((y) => y.textContent.trim() === "Chart"); if (b) b.click(); }
    if (move && !still) sheet.animate([{ transform: "translateX(-46px) rotate(-2deg) scale(.97)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2, 1.3, .35, 1)" });
  }
  const bar = h("div", { class: "h-bar", role: "group", "aria-label": "Things an AI made" }, SHOW.map(([name], i) => small(name, () => { touched = true; pick(i, true); }, { pressed: false })));
  let touched = false;
  el.replaceChildren(h("div", { class: "d-things" }, bar, ans, got)); pick(0);
  if (still) return;
  const io = new IntersectionObserver(async (e) => { if (!e.some((x) => x.isIntersecting)) return; io.disconnect(); for (const i of [1, 2, 3, 0]) { await wait(3400); if (touched) return; pick(i, true); } }, { threshold: .6 }); io.observe(el);
  got.addEventListener("pointerdown", () => { touched = true; }); got.addEventListener("focusin", () => { touched = true; });
}
