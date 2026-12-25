// "Export your chats from any AI" (research/stage/pages_export.py): one tap on an AI shows its steps. The address keeps the choice
// (/export-ai-chats/#claude), so the table and other pages can point at one of them.
const box = document.querySelector("[data-export]"), tags = [...box.querySelectorAll("[data-ai]")], cards = [...box.querySelectorAll("[data-card]")];

function show(key, by) {
  const card = cards.find((c) => c.id === key);
  if (!card) return false;
  for (const t of tags) t.setAttribute("aria-pressed", String(t.dataset.ai === key));
  for (const c of cards) { c.hidden = c !== card; c.classList.toggle("came", c === card && by === "tap"); }
  return true;
}
box.querySelector(".pk-want").addEventListener("click", (e) => {
  const t = e.target.closest("[data-ai]");
  if (!t) return;
  show(t.dataset.ai, "tap");
  history.replaceState(null, "", "#" + t.dataset.ai);
  // on a phone the steps stand under the names: show that something came
  const card = document.getElementById(t.dataset.ai), top = card.getBoundingClientRect().top;
  if (top > innerHeight - 160) card.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
});
function fromAddress() {
  const key = decodeURIComponent(location.hash.slice(1));
  if (show(key)) requestAnimationFrame(() => document.getElementById(key).scrollIntoView({ block: innerWidth > 900 ? "center" : "start" }));
}
addEventListener("hashchange", fromAddress);
fromAddress();
window.ramenExport = { show };
