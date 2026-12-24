// The things to try on RAMen's pages. Each lives in demos/<name>.js and starts when its place comes near the window. Where RAMen
// has the real thing in plain code (Detail Lock's list and checker, the memory's lookup), the page runs that very code: real/ holds
// exact copies, made by research/stage/build.py. Nothing typed here is saved or sent.

export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false)); return e;
};
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** moves things from where they were to where they are now, on a little arc, one after another */
export function hop(els, change, { still, gap = 45, up = 26 } = {}) {
  const was = new Map([...els].map((e) => [e, e.getBoundingClientRect()])); change(); if (still) return; let i = 0;
  for (const [e, a] of was) {
    if (!e.isConnected || !a.width) continue; const b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) < 2 || !b.width) continue; const d = Math.hypot(dx, dy);
    e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx * .5}px, ${dy * .5 - Math.min(up, 8 + d / 9)}px) rotate(${Math.max(-6, Math.min(6, -dx / 40))}deg) scale(1.05)`, offset: .42 }, { transform: "none" }], { duration: Math.min(900, 480 + d / 2), delay: i++ * gap, easing: "cubic-bezier(.2, 1.3, .35, 1)", fill: "backwards" });
  }
}
export const icon = (d, w = 20) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", w); s.setAttribute("height", w); s.setAttribute("aria-hidden", "true"); s.innerHTML = `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`; return s; };
export const ICON = { check: "M5 12.5l4.5 4.5L19 7.5", flag: "M6 21V4h11l-2 4 2 4H6", pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7", back: "M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2", send: "M12 19V5M6 11l6-6 6 6", play: "M8 5l11 7-11 7z", again: "M4 12a8 8 0 1 0 3-6.2M4 4v5h5" };
/** a button that looks like the page's other buttons, smaller */
export const small = (text, onclick, more = {}) => h("button", { type: "button", class: `d-b ${more.main ? "main" : ""}`, onclick, ...("pressed" in more ? { "aria-pressed": String(more.pressed) } : {}) }, more.icon ? icon(more.icon, 18) : null, text);

const code = (el) => import(`./demos/${el.dataset.demo}.js`);
export const fetch = (els) => Promise.all([...els].map(code));
export async function start(el, opt) { const m = await code(el); await m.default(el, opt); el.classList.add("begun"); }
