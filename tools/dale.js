// The page about the piñata Dale Dale Dale (research/stage/pages_dale.py): the hour it breaks, on the clock of whoever reads. The cards are export.js.
import { LANG, T } from "../assets/words.js";

const AT = Date.UTC(2027, 0, 1, 2), $ = (s) => document.querySelector(s);           // 31 December, 8 pm in Mexico City
const where = (() => { try { return navigator.language.startsWith(LANG) ? new Intl.DateTimeFormat(navigator.language).resolvedOptions().locale : LANG; } catch { return LANG; } })();
const say = (o) => new Intl.DateTimeFormat(where, o).format(AT), many = (n, unit) => new Intl.NumberFormat(where, { style: "unit", unit, unitDisplay: "long" }).format(n);

function tell() {
  const left = AT - Date.now(), m = Math.ceil(left / 6e4), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  $("[data-da-when]").textContent = T("On {0} at {1}.", say({ day: "numeric", month: "long" }), say({ hour: "numeric", minute: "2-digit" })).replace(/\.\.$/, ".");             // "9:00 p.m." brings its own dot
  $("[data-da-left]").textContent = left <= 0 ? T("You can break it now.") : T("That’s on your clock. Still {0} to go.", d ? T("{0} and {1}", many(d, "day"), many(h, "hour")) : h ? T("{0} and {1}", many(h, "hour"), many(m % 60, "minute")) : many(m, "minute"));
}
try { tell(); setInterval(tell, 2e4); } catch { /* an old browser: the hour of Mexico City stays */ }

// the appointment: a file on an iPhone or a Mac, Google's calendar elsewhere; inside Instagram and TikTok neither opens
const me = navigator.userAgent, inside = /Instagram|FBA[NV]|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|\bLine\//i.test(me), button = $("[data-da-cal]"), z = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");
if (!inside && Date.now() < AT) button.hidden = false;
button.onclick = () => {
  const name = T("Break my piñata"), a = document.createElement("a");
  if (/iP(hone|ad|od)|Macintosh/.test(me)) {
    const t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//getramenai.com//pinata//EN", "BEGIN:VEVENT", "UID:pinata-2026@getramenai.com", `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(AT)}`, `DTEND:${z(AT + 9e5)}`, `SUMMARY:${name}`, "URL:https://daledaledale.app/", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${name}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    a.href = /iP(hone|ad|od)/.test(me) ? `data:text/calendar;charset=utf-8,${encodeURIComponent(t)}` : URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = "pinata.ics";
  } else { a.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(name)}&dates=${z(AT)}/${z(AT + 9e5)}&details=${encodeURIComponent("https://daledaledale.app/")}`; a.target = "_blank"; a.rel = "noopener"; }
  document.body.append(a); a.click(); a.remove(); if (a.href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
};
