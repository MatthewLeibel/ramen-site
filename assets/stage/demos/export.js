// The way to the file with all your chats, click by click, in ChatGPT, Claude and Gemini: a drawn window where a pointer goes from
// one button to the next. The names on the buttons are the real ones; everything else is only sketched. Checked 23 December 2026:
// help.openai.com/en/articles/7260999, privacy.claude.com and support.google.com/accounts/answer/3024190.
import { h, icon } from "../demos.js";

const SPRITE = new URL("../../logos/works.svg", import.meta.url).href, OPEN = "M13.5 4.5h6v6M19.5 4.5l-8 8M17.5 13.5v4a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h4";
const sk = (w) => `<i class="x-sk" style="--w:${w}%"></i>`, row = (a, b = "") => `<div class="x-row">${a}${b}</div>`, at = (k, words, cls = "x-key") => `<b class="${cls}" data-k="${k}"><u>${k}</u>${words}</b>`;
const settings = (menu, asks, press, sure) => `<div class="x-side">${sk(72)}${sk(54)}${sk(66)}${sk(46)}<div class="x-pop">${at(1, "Settings")}${sk(48)}</div><span class="x-me">Your name</span></div>
  <div class="x-win"><div class="x-head">Settings<s></s></div><div class="x-nav">${sk(52)}${sk(70)}${at(2, menu)}${sk(60)}${sk(44)}</div><div class="x-pane">${row(sk(46), "<s></s>")}${row(sk(58), "<s></s>")}${row("<span>Export data</span>", at(3, press, "x-key x-btn"))}${row(sk(40), "<s></s>")}</div></div>
  ${sure ? `<div class="x-sure"><span>${sure[0]}</span>${at(4, sure[1], "x-key x-btn")}</div>` : `<div class="x-mail"><em></em><span data-k="4"><u>4</u>Your data is ready</span></div>`}`;
const APPS = [
  { key: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/#settings/DataControls", go: "Open it in ChatGPT", note: "The email can take a few days, and its link works for one day.", draw: settings("Data controls", 0, "Export", ["Request data export?", "Confirm export"]),
    steps: ["Press your name, then Settings.", "Open Data controls.", "Next to Export data, press Export.", "Confirm, and wait for the email."] },
  { key: "claude", name: "Claude", url: "https://claude.ai/settings/data-privacy-controls", go: "Open it in Claude", note: "The email usually comes within minutes.", draw: settings("Privacy", 0, "Export data", null),
    steps: ["Press your name, then Settings.", "Open Privacy.", "Press Export data.", "Open the email and save the file."] },
  { key: "gemini", name: "Gemini", url: "https://takeout.google.com/", go: "Open Google Takeout", note: "Google writes to you when the file is ready.", draw: `<div class="x-take"><div class="x-head">Google Takeout</div>${row(sk(38), at(1, "Deselect all"))}${row(sk(30), "<q></q>")}
  <div class="x-row x-on"><b class="x-key" data-k="2"><u>2</u>My Activity</b><q class="y"></q><p>${at(3, "Gemini Apps", "x-key x-btn")}<span class="x-btn y">JSON</span></p></div>${row(sk(44), "<q></q>")}<div class="x-end">${at(4, "Create export", "x-key x-btn")}</div></div>`,
    steps: ["In Google Takeout, press Deselect all.", "Tick My Activity.", "In it, pick only Gemini Apps, and JSON as the format.", "Press Next step, then Create export."] },
];

export default function (el, { still }) {
  let app = 0, k = 0, held = still, clock = 0, seen = false;
  const tabs = h("div", { class: "x-tabs", role: "group", "aria-label": "Where are your chats?" }, APPS.map((a, i) => { const b = h("button", { type: "button", class: "d-b", onclick: () => { app = i; k = 0; held = still; put(); play(); } }); b.innerHTML = `<svg class="lg" aria-hidden="true"><use href="${SPRITE}#lg-${a.key}"/></svg>${a.name}`; return b; }));
  const list = h("ol", { class: "x-steps" }), scene = h("div", { class: "x-scene", "aria-hidden": "true" }), hand = h("span", { class: "x-hand" }); hand.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 2.5l14 11.2-6.4.9 3.7 6.7-3 1.6-3.6-6.8L5 20.7z" fill="#fff" stroke="#0b0714" stroke-width="2" stroke-linejoin="round"/></svg>';
  const go = h("a", { class: "d-b main", target: "_blank", rel: "noopener noreferrer" }), note = h("p", { class: "x-note" });
  el.replaceChildren(h("div", { class: "d-export" }, tabs, h("div", { class: "x-grid" }, h("div", { class: "x-say" }, list, h("div", { class: "x-foot" }, go, note)), scene)));
  function put() {
    const a = APPS[app]; [...tabs.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === app)));
    list.replaceChildren(...a.steps.map((s, i) => h("li", {}, h("button", { type: "button", onclick: () => { held = true; clearTimeout(clock); k = i; show(); } }, h("b", { text: i + 1 }), h("span", { text: s })))));
    scene.className = `x-scene x-${a.key}`; scene.innerHTML = a.draw; scene.append(hand); go.href = a.url; go.replaceChildren(a.go, icon(OPEN, 17)); note.textContent = a.note; show(true);
  }
  function show(jump) {
    scene.dataset.at = k + 1; [...list.children].forEach((li, i) => { li.classList.toggle("on", i === k); li.firstChild.setAttribute("aria-current", i === k ? "step" : "false"); });
    for (const t of scene.querySelectorAll("[data-k]")) t.classList.toggle("here", Number(t.dataset.k) === k + 1);
    const t = scene.querySelector(`[data-k="${k + 1}"]`); if (!t) return;
    const move = () => { const a = scene.getBoundingClientRect(), b = t.getBoundingClientRect(); hand.style.transform = `translate(${(b.left - a.left + b.width * .72).toFixed(0)}px, ${(b.top - a.top + b.height * .55).toFixed(0)}px)`; };
    hand.style.transition = jump ? "none" : ""; if (jump) { move(); requestAnimationFrame(move); } else setTimeout(move, 60);
    hand.classList.remove("press"); if (!still) { void hand.offsetWidth; hand.classList.add("press"); }
  }
  function play() { clearTimeout(clock); if (held || !seen) return; clock = setTimeout(() => { k = (k + 1) % 4; show(); play(); }, k === 3 ? 3200 : 2100); }
  new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; if (seen) play(); else clearTimeout(clock); }, { threshold: .3 }).observe(el);
  addEventListener("resize", () => show(true)); put();
}
