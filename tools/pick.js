// Which AI memory is best for you: tap what matters, and the apps that have all of it come first, cheapest first. The facts stand in the
// page itself (research/stage/pages_best.py); this only sorts them and shows the ones that were asked for.

const root = document.querySelector("[data-make=pick]"), list = root.querySelector(".pk-list"), say = root.querySelector("[data-say]"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const apps = [...list.children].map((el) => ({ el, name: el.querySelector(".who b").textContent, year: +el.dataset.year, cost: el.querySelector(".cost b"), up: (w) => +el.getAttribute(`data-up-${w}`) || 0, facts: Object.fromEntries([...el.querySelectorAll("[data-w]")].map((li) => [li.dataset.w, li])) }));
const wants = [...root.querySelectorAll("[data-want]")], at = (el) => el.getBoundingClientRect().top;

/** The apps in their order for these wishes: first those that have all of it, then the ones that miss least; cheapest first in both.
    Where a wish is only in a larger plan, that plan's price counts. */
export function order(chosen) {
  return apps.map((a) => ({ a, year: Math.max(a.year, ...chosen.map(a.up)), miss: chosen.filter((w) => !a.facts[w].classList.contains("yes")) })).sort((x, y) => x.miss.length - y.miss.length || x.year - y.year);
}
const words = (n, all, first) => (n === all ? `All ${["", "", "two", "three", "four", "five", "six"][all]} have it` : n > 1 ? `${n} of ${all} have it all` : n === 1 ? `It is ${first}` : `None has it all. ${first} comes closest`);

function show() {
  const chosen = wants.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.want), sorted = order(chosen), fit = sorted.filter((x) => !x.miss.length), was = new Map(apps.map((a) => [a.el, at(a.el)]));
  root.classList.toggle("picking", chosen.length > 0);
  for (const { a, year, miss } of sorted) {
    a.cost.textContent = `$${year}`;
    a.el.classList.toggle("off", miss.length > 0);
    // one that has it all shows how; one that does not shows only what is missing
    for (const [w, li] of Object.entries(a.facts)) li.hidden = !(chosen.includes(w) && (miss.length ? miss.includes(w) : true));
  }
  list.append(...sorted.map((x) => x.a.el));
  say.textContent = chosen.length ? words(fit.length, apps.length, sorted[0].a.name) : "Five to choose from";
  if (calm.matches) return;
  for (const [i, { a: { el } }] of sorted.entries()) {
    const d = was.get(el) - at(el); if (Math.abs(d) < 2) continue;
    el.classList.toggle("lift", d > 0); el.getAnimations().forEach((x) => x.cancel());
    el.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 560, delay: i * 22, easing: "cubic-bezier(.2, 1.25, .3, 1)", fill: "backwards" }).finished.then(() => el.classList.remove("lift"), () => {});
  }
}
wants.forEach((b) => b.addEventListener("click", () => { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); show(); }));
// a page that comes back with the browser's Back button keeps what was tapped
addEventListener("pageshow", (e) => { if (e.persisted) show(); });
window.ramenPick = { order, show };
