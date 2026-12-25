// "Limit reached?" (research/stage/pages_limit.py): the clock that says when an AI is back and puts it into the calendar, and the tower of paper that
// grows with a chat, because the AI reads all of it again for every answer. No server and no AI: the browser's own clock and a little arithmetic.

import { T, LANG } from "../assets/words.js";

const MIN = 6e4, HOUR = 36e5, DAY = 864e5, two = (n) => String(n).padStart(2, "0");
const clock = (d) => d.toLocaleTimeString(LANG === "en" ? undefined : LANG, { hour: "numeric", minute: "2-digit" }), weekday = (d) => d.toLocaleDateString(LANG, { weekday: "long" });
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** The day's date with the clock at "18:40", n days from now */
const on = (now, time, n = 0) => { const [h, m] = time.split(":").map(Number); return new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, h, m); };
/** When it is back. "back": the notice shows the time (and maybe the day). "began": the first message, and the limit lasts so many hours from there. */
export function backAt({ mode, time, day = 0, hours = 5 }, now = new Date()) {
  if (mode !== "began") return { at: on(now, time, day), over: on(now, time, day) <= now };
  let from = on(now, time); if (from > now) from = on(now, time, -1); const at = new Date(+from + hours * HOUR); return { at, from, over: at <= now };
}
/** 2 h 20 min; 3 days 4 h */
export function span(ms) {
  const m = Math.max(0, Math.ceil(ms / MIN)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d > 1 ? T("{0} days {1} h", d, h) : d ? T("1 day {0} h", h) : h ? T("{0} h {1} min", h, m % 60) : T("{0} min", m);
}
/** The sentence under it: at 6:40 PM; tomorrow at 9:00 AM; on Thursday at 9:00 AM */
export function said(ai, at, now = new Date()) {
  const n = Math.round((midnight(at) - midnight(now)) / DAY); return n < 1 ? T("{0} is back at {1}.", ai, clock(at)) : n < 2 ? T("{0} is back tomorrow at {1}.", ai, clock(at)) : T("{0} is back on {1} at {2}.", ai, weekday(at), clock(at));
}
const zulu = (d) => d.toISOString().replace(/[-:]|\.\d+/g, ""), local = (d) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`, safe = (s) => s.replace(/([\\;,])/g, "\\$1");
/** One entry of ten minutes that rings when it begins; every week at the same hour, if that is what the limit does */
export function ics(ai, url, at, weekly = false, stamp = new Date()) {
  const when = weekly ? local : zulu, name = safe(T("{0} is back", ai));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RAMen//Limit//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${+at}-${ai.toLowerCase()}@getramenai.com`, `DTSTAMP:${zulu(stamp)}`, `DTSTART:${when(at)}`, `DTEND:${when(new Date(+at + 10 * MIN))}`,
    ...(weekly ? ["RRULE:FREQ=WEEKLY"] : []), `SUMMARY:${name}`, `DESCRIPTION:${safe(url)}`, `URL:${url}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${name}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
export const google = (ai, url, at, weekly = false) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(T("{0} is back", ai))}&dates=${zulu(at)}/${zulu(new Date(+at + 10 * MIN))}&details=${encodeURIComponent(url)}${weekly ? "&recur=RRULE:FREQ%3DWEEKLY" : ""}`;

// ------------------------------------------------ the clock
const CX = 200, CY = 238, turn = (d) => ((d.getHours() % 12) + d.getMinutes() / 60 + d.getSeconds() / 3600) * 30, spot = (deg, r) => [CX + r * Math.sin(deg * Math.PI / 180), CY - r * Math.cos(deg * Math.PI / 180)].map((x) => x.toFixed(1));
const arc = (a, b, r) => { let d = (((b - a) % 360) + 360) % 360; return `M${spot(a, r).join(" ")}A${r} ${r} 0 ${d > 180 ? 1 : 0} 1 ${spot(a + d, r).join(" ")}`; };
function bell(ctx, t) { for (const [f, v] of [[784, .22], [1176, .11], [1960, .05]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.7); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.8); } }

function hang(el) {
  const $ = (s) => el.querySelector(s), ai = el.dataset.ai, url = el.dataset.url, hours = +el.dataset.began || 0, time = $("[data-time]"), day = $("[data-day]"), week = $("[data-week]"), how = [...el.querySelectorAll("[data-how]")], ring = $("[data-ring]"), note = $(".ck-note");
  let mode = "back", ctx = null, rang = 0, title = "";
  const now0 = new Date(), first = new Date(Math.ceil((+now0 + 2 * HOUR) / (15 * MIN)) * 15 * MIN);
  for (let n = 0; n < 8; n++) { const o = document.createElement("option"); o.value = n; o.textContent = n > 6 ? T("next {0}", weekday(on(now0, "12:00", n))) : n > 1 ? weekday(on(now0, "12:00", n)) : n ? T("tomorrow") : T("today"); day.append(o); }
  const set = (d) => { time.value = `${two(d.getHours())}:${two(d.getMinutes())}`; day.value = String(Math.max(0, Math.round((midnight(d) - midnight(new Date())) / DAY))); };
  set(first);
  const get = () => backAt({ mode, time: time.value || "12:00", day: +day.value, hours });
  function draw() {
    const now = new Date(), { at, from, over } = get(), left = at - now, a = turn(now);
    $(".h").setAttribute("transform", `rotate(${a.toFixed(2)} ${CX} ${CY})`); $(".m").setAttribute("transform", `rotate(${((now.getMinutes() + now.getSeconds() / 60) * 6).toFixed(2)} ${CX} ${CY})`);
    const far = left > 11.9 * HOUR; $(".go").setAttribute("d", over ? "" : far ? arc(a, a + 359.9, 84) : arc(a, turn(at), 84)); $(".was").setAttribute("d", from && !over ? arc(turn(from), a, 84) : ""); el.classList.toggle("far", far); el.classList.toggle("over", over);
    const [x, y] = spot(turn(mode === "began" && from ? from : at), 84); $(".grip").setAttribute("transform", `translate(${x} ${y})`);
    const big = over ? T("Now") : span(left), sub = over ? (mode === "began" ? T("These {0} hours are over. If {1} still says no, your week is used up.", hours, ai) : T("{0} is back. Go on.", ai)) : said(ai, at, now);
    if ($(".ck-big").textContent !== big) $(".ck-big").textContent = big; if ($(".ck-when").textContent !== sub) $(".ck-when").textContent = sub;
    $("[data-google]").href = google(ai, url, at, week && week.checked && mode === "back");
    if (over && ctx && !rang) { rang = 1; for (let i = 0; i < 6; i++) bell(ctx, ctx.currentTime + .1 + i * 1.5); title = document.title; document.title = T("{0} is back", ai); ring.setAttribute("aria-pressed", "false"); note.textContent = ""; }
  }
  const later = () => { rang = 0; if (mode === "back" && !+day.value && on(new Date(), time.value || "12:00") <= new Date()) day.value = "1"; draw(); };
  time.addEventListener("input", later); day.addEventListener("change", () => { rang = 0; draw(); }); if (week) week.addEventListener("change", draw);
  for (const b of how) b.addEventListener("click", () => {
    if (mode === b.dataset.how) return; mode = b.dataset.how; for (const x of how) x.setAttribute("aria-pressed", String(x === b)); const began = mode === "began"; el.classList.toggle("began", began); $("[data-ask]").textContent = began ? T("My first message:") : T("It’s back:"); day.hidden = began; if (week) week.closest("label").hidden = began;
    if (began) { const d = new Date(Math.floor((Date.now() - 1.5 * HOUR) / (15 * MIN)) * 15 * MIN); time.value = `${two(d.getHours())}:${two(d.getMinutes())}`; } else set(new Date(Math.ceil((Date.now() + 2 * HOUR) / (15 * MIN)) * 15 * MIN)); rang = 0; draw();
  });
  $("[data-cal]").addEventListener("click", () => { const { at } = get(), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics(ai, url, at, !!week && week.checked && mode === "back")], { type: "text/calendar;charset=utf-8" })); a.download = `${ai}.ics`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); note.textContent = T("Saved. Open the file, and your calendar takes it."); });
  ring.addEventListener("click", () => {
    const on = ring.getAttribute("aria-pressed") !== "true"; ring.setAttribute("aria-pressed", String(on)); rang = 0; if (!on) { ctx = null; note.textContent = ""; return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); ctx.resume(); bell(ctx, ctx.currentTime + .02); note.textContent = T("It rings like this. Keep the page open."); draw();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (title) { document.title = title; title = ""; } draw(); } });
  // the bell on the dial can be taken and moved: up to twelve hours on (or back, for the first message)
  const face = $(".ck-face"), move = (e) => {
    const r = face.getBoundingClientRect(), k = 400 / r.width, x = (e.clientX - r.left) * k - CX, y = (e.clientY - r.top) * k - CY, half = Math.round(((((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360) * 2) / 5) * 5 % 720, now = new Date(), d = on(now, `${two(Math.floor(half / 60))}:${two(half % 60)}`);
    if (mode === "began") { while (d > now) d.setTime(+d - 12 * HOUR); while (now - d > 12 * HOUR) d.setTime(+d + 12 * HOUR); time.value = `${two(d.getHours())}:${two(d.getMinutes())}`; } else { while (d <= now) d.setTime(+d + 12 * HOUR); set(d); } rang = 0; draw();
  };
  const grip = $(".grip"); grip.addEventListener("pointerdown", (e) => { e.preventDefault(); grip.setPointerCapture(e.pointerId); el.classList.add("held"); const up = () => { el.classList.remove("held"); grip.removeEventListener("pointermove", move); }; grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up, { once: true }); grip.addEventListener("pointercancel", up, { once: true }); });
  draw(); setInterval(() => { if (!document.hidden || ctx) draw(); }, 1000); el.classList.add("runs"); el.ramenClock = { get, draw };
}

// ------------------------------------------------ the tower: one sheet for each question with its answer
export const WORDS = 300, PAGE = 600;
function pile(el) {
  const $ = (s) => el.querySelector(s), range = $("input"), sheets = [...el.querySelectorAll(".tw-a .sh")], nice = (n) => n.toLocaleString(LANG); let mine = false, run = 0;
  const draw = (n) => { sheets.forEach((s, i) => s.classList.toggle("on", i < n - 1)); el.style.setProperty("--n", n - 1); $("[data-no]").textContent = n; $("[data-a]").textContent = nice((n - 1) * WORDS); range.style.setProperty("--at", `${((n - range.min) / (range.max - range.min)) * 100}%`); };
  range.addEventListener("input", () => { mine = true; cancelAnimationFrame(run); draw(+range.value); }); draw(+range.value);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  // the first time somebody sees it, the chat grows by itself
  const to = +range.value, eye = new IntersectionObserver(([x]) => { if (!x.isIntersecting || mine) return; eye.disconnect(); const t0 = performance.now(), step = (t) => { if (mine) return; const k = Math.min(1, (t - t0) / 2600), n = Math.round(3 + (to - 3) * k * k * (3 - 2 * k)); if (+range.value !== n) { range.value = n; draw(n); } if (k < 1) run = requestAnimationFrame(step); }; run = requestAnimationFrame(step); }, { threshold: .45 }); eye.observe(el);
}

if (typeof document !== "undefined") { for (const el of document.querySelectorAll(".ck")) hang(el); for (const el of document.querySelectorAll(".tw")) pile(el); }
