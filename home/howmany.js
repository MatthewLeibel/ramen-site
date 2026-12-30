// "Start free trial" on the homepage asks one thing first: how many people? For one it opens the payment page of RAMen Pro, for more than one
// that of RAMen for teams with exactly those seats in it (site/worker/seats.js). The card is the one of the teams page (site/tools/seats.js), in a window.
// Why: on 30 December 2026 the first person who came from our emails to companies pressed the button and landed on the payment page for a single person.
// The button of the plan card "Pro" stays as it is: who presses that one has chosen. Without this file every button leads to the trial for one, as before.

const TRIAL = "https://buy.polar.sh/polar_cl_4XjWpI4B9lwVYviQ8ZYekEpPg0b4Ri4q6ptbb24iJTG", SEATS = typeof TEAM_SEATS === "string" ? TEAM_SEATS : "", TEAMS = new URL("teams/", document.baseURI).href;
const MOST = 10000, MAX = 100000;          // so many Polar takes in one order; more go by email, the teams page says how
const STOPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000];
export const price = (n) => (Math.min(n, 100) * 199 + Math.max(0, n - 100) * 100) / 100;          // the same sums as on the teams page
const many = (n) => n.toLocaleString("en-US"), dollars = (x) => "$" + x.toLocaleString("en-US", { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
const place = (n) => { for (let i = 1; i < STOPS.length; i++) if (n <= STOPS[i]) return i - 1 + (Math.log(n) - Math.log(STOPS[i - 1])) / (Math.log(STOPS[i]) - Math.log(STOPS[i - 1])); return STOPS.length - 1; };
let d = null, n = 1, $ = null;

function card() {
  d = document.createElement("dialog"); d.className = "hm"; d.setAttribute("aria-labelledby", "hm-q"); $ = (s) => d.querySelector(s);
  d.innerHTML = `<div class="hm-in"><button class="hm-x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>
    <div class="hm-top"><label id="hm-q" for="hm-n">How many people?</label><input id="hm-n" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="go" maxlength="7"></div>
    <input class="hm-slide" type="range" min="0" max="${STOPS.length - 1}" step="1" aria-label="How many people">
    <p class="hm-cost"><b></b> <span>a month</span></p><p class="hm-how"></p>
    <a class="btn primary"></a><p class="hm-fine" aria-live="polite"></p><a class="hm-more">What a team gets</a></div>`;
  document.body.append(d); const box = $("#hm-n"), slide = $(".hm-slide");
  slide.addEventListener("input", () => set(STOPS[+slide.value], slide)); 
  // a press on the box picks the whole number, so 40 typed is 40 and not 401. A mouse would drop the selection again when it is let go: that press is ours
  let mouse = false; box.addEventListener("pointerdown", (e) => { mouse = e.pointerType === "mouse"; }); box.addEventListener("mousedown", (e) => { if (mouse) { e.preventDefault(); box.focus(); box.select(); } });
  for (const k of ["focus", "click"]) box.addEventListener(k, () => { box.select(); setTimeout(() => { if (document.activeElement === box && box.selectionStart === box.selectionEnd) box.select(); }); });
  box.addEventListener("input", () => { const x = parseInt(box.value.replace(/\D/g, ""), 10); if (x) set(x, box); }); box.addEventListener("blur", () => { box.value = many(n); });
  box.addEventListener("keydown", (e) => { const by = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (by) { e.preventDefault(); set(n + by); } else if (e.key === "Enter") { e.preventDefault(); $(".btn").click(); } });
  $(".hm-x").addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); });          // a click beside the card
  // the page behind stays where it is; a card higher than the window can be moved
  const still = (e) => { if (d.scrollHeight <= d.clientHeight + 1 && !e.target.closest(".hm-slide")) e.preventDefault(); }; d.addEventListener("wheel", still, { passive: false }); d.addEventListener("touchmove", still, { passive: false });
}
function set(x, from) {
  n = Math.max(1, Math.min(MAX, Math.round(x) || 1)); const box = $("#hm-n"), slide = $(".hm-slide"), go = $(".btn"), cost = dollars(price(n)), seats = `${many(n)} seats`;
  if (from !== box) box.value = many(n); if (from !== slide) slide.value = String(Math.round(place(n))); slide.style.setProperty("--k", (place(n) / (STOPS.length - 1)).toFixed(4)); slide.setAttribute("aria-valuetext", `${many(n)} ${n === 1 ? "person" : "people"}, ${cost} a month`);
  $(".hm-cost b").textContent = cost; $(".hm-how").textContent = n === 1 ? "Just you" : n <= 100 ? `${n} people at $1.99 each` : `100 people at $1.99, ${many(n - 100)} at $1.00`;
  const pay = n === 1 || (SEATS && n <= MOST); go.textContent = n === 1 ? "Start free trial" : pay ? `Try ${seats} free` : `Ask for ${seats}`; go.href = n === 1 ? TRIAL : pay ? SEATS + n : `${TEAMS}?seats=${n}`; if (n > 1 && pay) go.dataset.do = "team"; else delete go.dataset.do;          // our count of presses (assets/visits.js)
  $(".hm-fine").textContent = pay ? `You pay $0 today. After 14 days it’s ${cost} a month. Cancel before that and it costs nothing.` : "So many go by email. The next page writes it for you."; $(".hm-more").href = n > 1 ? `${TEAMS}?seats=${n}` : TEAMS;
}
function open(e) {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const menu = document.getElementById("menu"); if (menu && menu.open) menu.close(); if (!d) card(); set(n); d.showModal();
  if (matchMedia("(hover: hover)").matches) $("#hm-n").focus(); else $(".btn").focus({ preventScroll: true });          // a phone's keyboard stays away until somebody taps the number
}
if (typeof HTMLDialogElement === "function" && "showModal" in HTMLDialogElement.prototype) for (const b of document.querySelectorAll("[data-howmany]")) { b.href = "#plans"; b.dataset.do = "howmany"; b.setAttribute("aria-haspopup", "dialog"); b.addEventListener("click", open); }
