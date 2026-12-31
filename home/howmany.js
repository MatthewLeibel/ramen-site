// "Start free trial" on the homepage asks one thing first: how many people? For one it opens the payment page of RAMen Pro, for more than one
// that of RAMen for teams with exactly those seats in it (site/worker/seats.js). The card is the one of the teams page (site/tools/seats.js), in a window.
// Why: on 30 December 2026 the first person who came from our emails to companies pressed the button and landed on the payment page for a single person.
// The button of the plan card "Pro" stays as it is: who presses that one has chosen. Without JavaScript the general buttons go to the plan comparison.

const TRIAL = "https://buy.polar.sh/polar_cl_4XjWpI4B9lwVYviQ8ZYekEpPg0b4Ri4q6ptbb24iJTG", SEATS = typeof TEAM_SEATS === "string" ? TEAM_SEATS : "", TEAMS = new URL("teams/", document.baseURI).href;
import { MAX, MOST, STOPS, many, dollars, price, place, seatCount, clearOrder, entryHint, trialTerms } from "../tools/seat-count.js";
import { orderLink } from "../tools/campaign.js";
export { price };
for (const a of document.querySelectorAll('a[href^="https://buy.polar.sh/"]')) {
  if (a.href === TRIAL) a.href = orderLink(TRIAL);
}
let d = null, n = 1, $ = null;

function card() {
  d = document.createElement("dialog"); d.className = "hm"; d.setAttribute("aria-labelledby", "hm-q"); $ = (s) => d.querySelector(s);
  d.innerHTML = `<div class="hm-in"><button class="hm-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>
    <div class="hm-top"><label id="hm-q" for="hm-n">How many people?</label><input id="hm-n" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="go" aria-describedby="hm-help"></div>
    <input class="hm-slide" type="range" min="0" max="${STOPS.length - 1}" step="1" aria-label="How many people">
    <p class="hm-cost"><b></b> <span>a month</span></p><p class="hm-how" id="hm-help" role="status"></p>
    <a class="btn primary"></a><p class="hm-fine" aria-live="polite"></p><a class="hm-more">What a team gets</a></div>`;
  document.body.append(d); const box = $("#hm-n"), slide = $(".hm-slide");
  slide.addEventListener("input", () => set(STOPS[+slide.value], slide));
  // a press on the box picks the whole number, so 40 typed is 40 and not 401. A mouse would drop the selection again when it is let go: that press is ours
  let mouse = false; box.addEventListener("pointerdown", (e) => { mouse = e.pointerType === "mouse"; }); box.addEventListener("mousedown", (e) => { if (mouse) { e.preventDefault(); box.focus(); box.select(); } });
  for (const k of ["focus", "click"]) box.addEventListener(k, () => { box.select(); setTimeout(() => { if (document.activeElement === box && box.selectionStart === box.selectionEnd) box.select(); }); });
  box.addEventListener("input", () => {
    const value = seatCount(box.value);
    if (value) return set(value, box);
    n = 0;
    clearOrder(box, slide, $(".btn"));
    $(".hm-cost b").textContent = "";
    $(".hm-cost span").hidden = true;
    $(".hm-how").textContent = entryHint;
    $(".hm-fine").textContent = "";
    $(".hm-more").href = orderLink(TEAMS);
  });
  box.addEventListener("blur", () => { if (n) box.value = many(n); });
  $(".btn").addEventListener("click", e => { if (!n) { e.preventDefault(); box.focus(); } });
  box.addEventListener("keydown", (e) => { const by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (by) { e.preventDefault(); set(n + by); } else if (e.key === "Enter") { e.preventDefault(); if (n) $(".btn").click(); } });
  $(".hm-x").addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); });          // a click beside the card
  // the page behind stays where it is; a card higher than the window can be moved
  const still = (e) => { if (d.scrollHeight <= d.clientHeight + 1 && !e.target.closest(".hm-slide")) e.preventDefault(); }; d.addEventListener("wheel", still, { passive: false }); d.addEventListener("touchmove", still, { passive: false });
}
function set(x, from) {
  n = Math.max(1, Math.min(MAX, Math.round(x) || 1)); const box = $("#hm-n"), slide = $(".hm-slide"), go = $(".btn"), cost = dollars(price(n)), seats = `${many(n)} seats`;
  box.removeAttribute("aria-invalid"); go.removeAttribute("aria-disabled"); $(".hm-cost span").hidden = false;
  if (from !== box) box.value = many(n); if (from !== slide) slide.value = String(Math.round(place(n))); slide.style.setProperty("--k", (place(n) / (STOPS.length - 1)).toFixed(4)); slide.setAttribute("aria-valuetext", `${many(n)} ${n === 1 ? "person" : "people"}, ${cost} a month`);
  $(".hm-cost b").textContent = cost; $(".hm-how").textContent = n === 1 ? "Just you" : n <= 100 ? `${n} people at $1.99 each` : `100 people at $1.99, ${many(n - 100)} at $1.00`;
  const pay = n === 1 || (SEATS && n <= MOST); go.textContent = n === 1 ? "Start free trial" : pay ? `Try ${seats} free` : `Ask for ${seats}`; go.href = orderLink(n === 1 ? TRIAL : pay ? SEATS + n : `${TEAMS}?seats=${n}`); if (n > 1 && pay) go.dataset.do = "team"; else delete go.dataset.do;          // our count of presses (assets/visits.js)
  $(".hm-fine").textContent = pay ? trialTerms(n) : n > MOST ? "For more than 10,000 seats, request a quote by email." : "Continue to the team page to confirm your order."; $(".hm-more").href = orderLink(n > 1 ? `${TEAMS}?seats=${n}` : TEAMS);
}
function open(e) {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const menu = document.getElementById("menu"); if (menu && menu.open) menu.close(); if (!d) card(); set(n || 1); d.showModal();
  if (matchMedia("(hover: hover)").matches) $("#hm-n").focus(); else $(".btn").focus({ preventScroll: true });          // a phone's keyboard stays away until somebody taps the number
}
if (typeof HTMLDialogElement === "function" && "showModal" in HTMLDialogElement.prototype) for (const b of document.querySelectorAll("[data-howmany]")) { b.href = "#plans"; b.dataset.do = "howmany"; b.setAttribute("aria-haspopup", "dialog"); b.addEventListener("click", open); }
