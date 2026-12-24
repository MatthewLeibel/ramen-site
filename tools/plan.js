// A plan, a trip, a timetable or a list of dates as a calendar: every day on its date, every line with an hour at that hour.
// The file is the kind every calendar opens (.ics; ../shelf/tools.js writes it).

import { behind } from "../shelf/older.js";
import { datesOf, realDate, addDays, hoursOf, icsFile } from "../shelf/tools.js";
import { fromPaste } from "../shelf/paste.js";
const MARKS = behind(String.raw`\*\*|__|(?<![\p{L}\d])[*_](?=\S)|(?<=\S)[*_](?![\p{L}\d])|\x60`, "gu", (m, b, a) => m[0].length > 1 || m[0] === "\x60" || (/^\S/.test(a) && !/[\p{L}\d]$/u.test(b)) || (/\S$/.test(b) && !/^[\p{L}\d]/u.test(a)));
const OCLOCK = behind(String.raw`(?<![:\d])(\d{1,2})\s*(?:uhr|h)\b`, "gi"), TILL = behind(String.raw`until|bis|à|(?<=\d\s)a(?=\s\d)`, "gi", (m, b) => !/^a$/i.test(m[0]) || /\d\s$/.test(b));

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), bare = (s) => one(s.replace(MARKS, "").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/^<br\s*\/?>|<br\s*\/?>$/gi, ""));
const WEEKDAY = "(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?|lunes|martes|miércoles|jueves|viernes|sábados?|domingos?|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|segunda|terça|quarta|quinta|sexta|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica";
const DAY = new RegExp(`^(?:(?:days?|weeks?|week-?ends?|días?|dias?|semanas?|tage?|wochen?|jours?|semaines?|giorn[oi]|settiman[ae])\\s*(?:\\d+|one|two|three|four|five|six|seven)(?:\\s*(?:-|–|to|&|and)\\s*\\d+)?|(?:${WEEKDAY})(?![\\p{L}]))`, "iu");
const isDay = (t) => DAY.test(t) || !!realDate(t);
/** "Day 2 (Jan 6): Belém" -> ["Day 2 (Jan 6)", "Belém"] */
function halves(t) {
  const m = /^(.{2,46}?)(?:\s*[:：]\s+|\s+[–—-]\s+|\s*\|\s*)(\S.*)$/.exec(t); if (m && isDay(m[1]) && !/\d$/.test(m[1] + m[2][0]) ) return [m[1], m[2]];
  const d = DAY.exec(t); return m && isDay(m[1]) ? [m[1], m[2]] : d && !realDate(t) && t.length > d[0].length + 1 && /^[\s,(]/.test(t.slice(d[0].length)) ? [d[0], t.slice(d[0].length).replace(/^[\s,]+/, "")] : [t.replace(/[:：]$/, ""), ""];
}
const HOUR = "\\d{1,2}(?::\\d{2}|\\.\\d{2}(?=\\s*(?:uhr|-|–)))?\\s*(?:[ap]\\.?m\\.?|uhr|h(?=\\s|$))?", SPAN = `${HOUR}(?:\\s*(?:-|–|—|to|until|bis|à|a)\\s*${HOUR})?`;
const clock = (s) => { const h = hoursOf(s.replace(/(\d)\.(\d{2})/g, "$1:$2").replace(OCLOCK, "$1:00").replace(/\s*uhr\b/gi, "").replace(TILL, "-")); return h && h.from[0] < 24 && h.from[1] < 60 ? h : null; };
/** A line of a day: its hour, if it names one at its start, in brackets or after "at", and its words */
export function lineOf(t) {
  t = bare(t); let m = new RegExp(`^(?:at\\s+|from\\s+)?(${SPAN})\\s*(?:[:–—|,-]\\s*)?(?=\\S)(.+)$`, "i").exec(t), h = m && clock(m[1].trim()); if (h) return { ...h, time: m[1].trim(), text: m[2].replace(/^[:–—|-]\s*/, "") };
  m = new RegExp(`\\s*(?:[(\\[]\\s*(${SPAN})\\s*[)\\]]|[,:–—-]?\\s*(?:\\bat|\\bfrom|@|\\bum|\\bvon|\\ba las|\\bà)\\s+(${SPAN})(?![\\d:/%]|\\s*(?:minutes?|mins?|hours?|people|x\\b)))`, "i").exec(t); h = m && clock((m[1] || m[2]).trim()); if (h && t.length > m[0].length) return { ...h, time: (m[1] || m[2]).trim(), text: one(t.slice(0, m.index) + t.slice(m.index + m[0].length)).replace(/\s*[:,–—-]$/, "") };
  m = new RegExp(`^(.*\\S)\\s*[,:–—-]?\\s+(${SPAN})$`, "i").exec(t); h = m && !/\b(?:by|until|till|before|bis)$/i.test(m[1]) && clock(m[2].trim()); if (h) return { ...h, time: m[2].trim(), text: m[1].replace(/\s*[:,–—-]$/, "") };
  return { text: t };
}
const cells = (l) => l.trim().replace(/^\||\|$/g, "").replace(/\\\|/g, "\\\u0001").split("|").map((c) => bare(c.replace(/\u0001/g, "|"))), rule = (l) => /^[\s|:-]*-{2,}[\s|:-]*$/.test(l) && /\|/.test(l);
/** A table: a column with the days, or a timetable with a column for each day */
function fromTable(head, rows) {
  const named = head.map((h, k) => k && (isDay(h) || false)), days = [];
  if (named.filter(Boolean).length >= 2) { head.forEach((h, k) => { if (!named[k]) return; const lines = rows.filter((r) => r[k] && !/^[-–—]$/.test(r[k])).map((r) => { const at = clock(r[0]); return at ? { ...at, time: r[0], text: r[k] } : lineOf(`${r[0] ? `${r[0]}: ` : ""}${r[k]}`); }); days.push({ name: h, title: "", lines }); }); return days; }
  let col = head.findIndex((h) => /^(?:day|date|when|week(?:day)?|tag|datum|wann|woche|día|fecha|cuándo|semana|jour|date|semaine|giorno|data|dia)\b/i.test(h)); if (col < 0 || rows.filter((r) => isDay(r[col])).length < rows.length * .5) col = head.findIndex((_, k) => rows.length && rows.filter((r) => isDay(r[k] || "") || /^\d{1,2}$/.test(r[k] || "") && /^(?:day|week)/i.test(head[k])).length >= rows.length * .6); if (col < 0) return [];
  const hour = head.findIndex((h, k) => k !== col && (/^(?:time|hours?|start|uhrzeit|zeit|hora|heure|orario|ora)\b/i.test(h) || rows.filter((r) => clock(r[k] || "")).length >= rows.length * .6)), rest = head.map((_, k) => k).filter((k) => k !== col && k !== hour);
  for (const r of rows) {
    const name = /^\d{1,2}$/.test(r[col]) ? `${/^week/i.test(head[col]) ? "Week" : "Day"} ${r[col]}` : r[col], words = rest.map((k) => r[k]).filter((c) => c && !/^[-–—]$/.test(c)); if (name && (!days.length || days[days.length - 1].name !== name)) days.push({ name, title: "", lines: [] });
    if (!days.length || !words.length) continue; const at = hour >= 0 && clock(r[hour] || ""), text = words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : ""); days[days.length - 1].lines.push(at ? { ...at, time: r[hour], text } : { ...lineOf(text) });
  }
  return days;
}
/** The plan in it: { title, days: [{ name, title, lines: [{ from, to, time, text, head }] }] } */
export function planIn(text) {
  const L = text.replace(/\r/g, "").split("\n"), out = []; let title = "", cur = null, level = 0, fence = false; const loose = [];
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; if (/^\s*```/.test(l)) { fence = !fence; continue; } if (!l.trim() || fence || /^\s*(?:---+|\*\*\*+)\s*$/.test(l)) continue;
    if (/\|/.test(l) && L[i + 1] && rule(L[i + 1])) { const rows = []; let j = i + 2; while (j < L.length && /\|/.test(L[j]) && L[j].trim()) rows.push(cells(L[j++])); const got = fromTable(cells(l), rows); if (got.length) { out.push(...got); cur = null; } else if (cur) rows.forEach((r) => cur.lines.push(lineOf(r.filter(Boolean).join(", ")))); i = j - 1; continue; }
    const h = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/.exec(l), li = /^(\s*)(?:[-*+•▪◦–]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(l), whole = !h && !li && /^\s*(?:\*\*|__)(.+?)(?:\*\*|__)\s*:?\s*$/.exec(l), t = bare(h ? h[2] : li ? li[2] : l).replace(/^[^\p{L}\d(]+(?=[\p{L}\d(])/u, ""); if (!t) continue;
    const tail = (h || whole) && !isDay(t) && /^(.{2,70}?)\s*[(–—:-]\s*([^()]{3,30}?)\)?$/u.exec(t), after = tail && isDay(tail[2]) && !/\s\S+\s\S+\s/.test(tail[2]);          // "Push day (Monday)"
    const day = after || (t.length < 160 && isDay(t) && !(li && li[1].length > 1)), [name, rest] = after ? [tail[2], tail[1]] : day ? halves(t) : [];
    if (day && (h || whole || name.length < 47)) { cur = { name, title: rest, lines: [], li: !!li }; level = h ? h[1].length : 7; out.push(cur); continue; }
    if (h || whole) { if (!title && !out.length) title = t.replace(/[:：]$/, ""); if (cur && (whole || h[1].length > level) && !/^(?:notes?|tips?|remember|important|budget|packing|what to|things to)/i.test(t)) cur.lines.push({ head: true, text: t.replace(/[:：]$/, "") }); else cur = null; if (!cur) loose.push({ head: true, text: t.replace(/[:：]$/, "") }); continue; }
    if (cur && cur.li && !li) { cur = null; } const x = lineOf(t); if (cur) cur.lines.push(x); else { if (!title && !li && !out.length && !x.from && t.length < 60 && !/[.!?:]$/.test(t)) title = t; loose.push(x); }
  }
  // a name with words after it and nothing under it: the words are what happens that day
  for (const d of out) if (d.title && !d.lines.length) { d.lines.push(lineOf(d.title)); d.title = ""; } else if (!d.title && /^\(.+\)$/.test(d.name)) d.name = d.name.slice(1, -1);
  let days = out.filter((d) => d.lines.length || d.title || out.length > 1);
  if (!days.length) {          //  the day stands after the words: "Dentist on January 5 at 3 pm", "Team call: Monday, 10:00"
    const found = [];
    for (const l of L) {
      const t = bare(l.replace(/^\s*(?:[-*+•]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?|^\s*#+\s+/, "")); if (t.length > 200) continue;
      for (const m of t.matchAll(/\s*(?:[:–—,(]|\s-|\b(?:on|am|le|el|il)\b)\s+?(?=[\p{L}\d])|\s*\((?=[\p{L}\d])/giu)) {
        const rest = t.slice(m.index + m[0].length), real = realDate(rest), d = real ? null : DAY.exec(rest), n = real ? real.end : d ? d[0].length : 0; if (!n || !m.index || /\?|[.!]\s+\p{Lu}/u.test(t)) continue;
        found.push({ name: rest.slice(0, n).trim(), title: "", lines: [lineOf(one(`${t.slice(0, m.index)} ${rest.slice(n).replace(/^[\s,)–—-]+/, "").replace(/^([^()]*)\)$/, "$1")}`))] }); break;
      }
    }
    if (found.length > 1 || (found.length && loose.filter((x) => x.from).length < 2)) days = found;
    if (days.length === 1 && title && days[0].lines[0].text.startsWith(title)) title = "";
  }
  if (!days.length && loose.filter((x) => x.from).length > 1) days = [{ name: "", title: "", lines: loose.filter((x) => x.head || x.from || !/[.!]$/.test(x.text)) }];          // one day with its hours
  if (!days.length) { const x = fromPaste(text, "").find((x) => x.days); if (x) { days = x.days.map((d) => ({ name: d.name || "", title: "", lines: d.lines.map((l) => (l.head ? l : { ...(hoursOf(l.time) || {}), time: l.time, text: l.text + (l.sets ? `, ${l.sets} x ${l.reps || ""}` : "") })) })); title = title || x.title; } }
  if (days.length > 1 && days.every((d) => realDate(d.name))) days.sort((a, b) => realDate(a.name).from - realDate(b.name).from);
  if (days.length === 1 && !days[0].lines.length) days = [];
  return { title: title.slice(0, 80) || (days.length > 1 ? "My plan" : days.length && days[0].lines.length === 1 ? days[0].lines[0].text.slice(0, 80) : "My day"), days };
}
/** The first day when the plan does not name one: the next Monday for weeks, that weekday, else the next Saturday */
export function firstDay(days, now = new Date()) {
  const name = (days[0] || {}).name || "", real = realDate(name, now); if (real) return real.from; const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()); if (!name) return addDays(today, 1);
  if (/^(?:week|semana|woche|semaine|settimana)s?\b/i.test(name)) return addDays(today, (8 - today.getDay()) % 7 || 7); if (/^\p{L}+\s*(?:\d|one)/iu.test(name)) return addDays(today, (6 - today.getDay() + 7) % 7 || 7);
  for (let i = 1; i < 8; i++) if (datesOf([{ name }], addDays(today, i))[0].from.getTime() === addDays(today, i).getTime()) return addDays(today, i); return addDays(today, 1);
}
/** What goes into the calendar: a line for each day that has something without an hour, and one for each hour */
export function eventsOf({ title, days }, start) {
  const when = datesOf(days, start);
  return days.flatMap((d, i) => {
    const w = when[i], free = d.lines.filter((l) => !l.head && (!l.from || w.days > 1)), hours = w.days > 1 ? [] : d.lines.filter((l) => l.from), about = d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n");
    const whole = d.title ? { ...w, name: d.title, about } : free.length === 1 ? { ...w, name: free[0].text } : free.length || !d.lines.length ? { ...w, name: days.length > 1 && d.name && !realDate(d.name) ? `${title}: ${d.name}` : title, about } : null;
    return [...(whole ? [whole] : []), ...hours.map((l) => ({ from: w.from, at: l.from, to: l.to, name: l.text }))];
  });
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), key = (d) => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(), p2 = (n) => String(n).padStart(2, "0"), iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const say12 = (() => { try { return /[ap]/i.test(new Date(2027, 0, 1, 15).toLocaleTimeString([], { hour: "numeric" })); } catch { return false; } })(), hm = ([h, m]) => (say12 ? `${h % 12 || 12}${m ? `:${p2(m)}` : ""}${h < 12 ? "a" : "p"}` : `${h}:${p2(m)}`);
const firstOfWeek = (() => { try { const l = new Intl.Locale(navigator.language), i = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; return i.firstDay % 7; } catch { return /-(?:US|CA|MX|BR|JP|IN|AU)$/i.test((typeof navigator === "undefined" ? "" : navigator.language) || "") ? 0 : 1; } })();

export default ({ $, inside, calm, save, copy, say, nameOf, turn }) => {
  const el = $(".pl"), input = $("[data-start]"), day = (o) => new Date(2027, 1, o + firstOfWeek).toLocaleDateString(undefined, { weekday: "short" }); let start = null, moved = false, picked = 0, last = null, shown = null;
  input.addEventListener("change", () => { const [y, m, d] = input.value.split("-").map(Number); if (!y) return; start = new Date(y, m - 1, d); moved = true; if (last) { set(last); shown(last, 0); } });
  const months = (h) => { const a = h.when[0].from, z = h.when[h.when.length - 1], b = addDays(z.from, z.days - 1); return Math.min(24, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1); };
  function set(h) { h.when = h.days.length ? datesOf(h.days, start) : [{ from: start, days: 1 }]; h.events = h.days.length ? eventsOf(h, start) : []; h.pages = months(h); picked = 0; }
  /** One day: marked in the month, and on top of the list below it */
  function pick(i, now) {
    picked = i; for (const c of el.querySelectorAll(".d[data-i]")) c.classList.toggle("sel", c.dataset.i.split(" ").includes(String(i)));
    const list = $(".pl-day", el), one = $(`[data-d="${i}"]`, el); if (one) list.scrollTo({ top: i ? one.offsetTop - list.offsetTop : 0, behavior: now || calm ? "auto" : "smooth" });
  }
  const tool = {
    async read(text, next, held) {
      const p = planIn(text); if (!held || held.text !== text) moved = moved && !!held && held.days.length === p.days.length && !p.days.some((d) => realDate(d.name)); if (!moved || !start) start = firstDay(p.days); input.value = iso(start);
      const h = { ...p, none: p.days.length ? "" : "I found no days in it. It can read “Day 1”, “Monday”, “January 5” or lines like “9:00 Dentist”." }; set(h); last = h; return h;
    },
    async draw(h, at) {
      const a = h.when[0].from, m = new Date(a.getFullYear(), a.getMonth() + at, 1), lead = (m.getDay() - firstOfWeek + 7) % 7, first = addDays(m, -lead), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), rows = Math.ceil((lead + n) / 7), on = new Map(); el.hidden = false;
      h.when.forEach((w, i) => { for (let k = 0; k < w.days; k++) { const q = key(addDays(w.from, k)); if (!on.has(q)) on.set(q, []); on.get(q).push([i, k, w.days]); } });
      if (!h.when[picked] || h.when[picked].from.getMonth() !== m.getMonth()) picked = Math.max(0, h.when.findIndex((w) => w.from >= m || addDays(w.from, w.days - 1) >= m));
      const cell = (q) => {
        const d = addDays(first, q), all = on.get(key(d)) || [], ev = h.events.filter((e) => key(e.from) === key(d) && e.at).slice(0, 3), strips = all.map(([i, k, len]) => { const e = h.events.find((x) => !x.at && key(x.from) === key(h.when[i].from) && x.days === len); return e ? `<u class="${k ? "go" : ""}${k < len - 1 ? " on" : ""}">${k && q % 7 ? "&nbsp;" : esc(e.name.replace(`${h.title}: `, ""))}</u>` : ""; }).join("");
        return `<${all.length ? "button type=\"button\"" : "div"} class="d${d.getMonth() === m.getMonth() ? "" : " out"}${all.length ? " has" : ""}"${all.length ? ` data-i="${all.map(([i]) => i).join(" ")}"` : ""}><i>${d.getDate()}</i>${strips}${ev.map((e) => `<s><b>${hm(e.at)}</b> ${esc(e.name)}</s>`).join("")}</${all.length ? "button" : "div"}>`;
      };
      const held = el.contains(document.activeElement) && document.activeElement.dataset.go, short = { weekday: "short", day: "numeric", month: "short" }, list = h.days.map((d, i) => {
        const w = h.when[i], title = d.title || (realDate(d.name) ? "" : d.name);
        return `<section data-d="${i}"><h4>${esc(w.from.toLocaleDateString(undefined, short))}${w.days > 1 ? ` – ${esc(addDays(w.from, w.days - 1).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}` : ""}${title ? `<span dir="auto">${esc(title)}</span>` : ""}</h4><ul>${d.lines.map((l) => (l.head ? `<li class="sub">${esc(l.text)}</li>` : `<li dir="auto">${l.time ? `<time>${esc(l.time)}</time>` : ""}<span>${esc(l.text)}</span></li>`)).join("")}</ul></section>`;
      });
      el.innerHTML = `<div class="pl-top"><b>${esc(m.toLocaleDateString(undefined, { month: "long", year: "numeric" }))}</b>${h.pages > 1 ? `<span><button type="button" data-go="-1" aria-label="Month before"${at ? "" : " disabled"}>‹</button><button type="button" data-go="1" aria-label="Next month"${at < h.pages - 1 ? "" : " disabled"}>›</button></span>` : ""}</div><div class="pl-week">${Array.from({ length: 7 }, (_, k) => `<span>${esc(day(k))}</span>`).join("")}</div><div class="pl-grid" style="--rows:${rows}">${Array.from({ length: rows * 7 }, (_, q) => cell(q)).join("")}</div><div class="pl-day" tabindex="0" role="region" aria-label="All days">${list.join("")}</div>`;
      pick(picked, true); if (held) ($(`[data-go="${held}"]:enabled`, el) || $("[data-go]:enabled", el) || el).focus({ preventScroll: true });
      shown = (x, i) => { tool.draw(x, i); };
    },
    press() {},
    thing: (h) => ({ kind: "plan", title: h.title, days: h.days.map((d) => ({ name: [d.name, d.title].filter(Boolean).join(": "), lines: d.lines.map(({ time, text, head }) => ({ time: time || "", text, ...(head ? { head } : {}) })) })) }),
    DO: {
      ics(h) { return save(nameOf(h.title, "ics"), icsFile(h.title, h.events), "text/calendar"); },
      google(h) {
        const a = h.when[0].from, z = h.when[h.when.length - 1], e = h.events, whole = e.length !== 1 || !e[0].at, ymd = (d) => iso(d).replace(/-/g, ""), t = ([H, M]) => `T${p2(H)}${p2(M)}00`, f = e[0], to = f && f.at && (f.to || [Math.min(23, f.at[0] + 1), f.at[1]]);
        const about = h.days.map((d, i) => `${h.when[i].from.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}${d.title ? `: ${d.title}` : ""}\n${d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n")}`).join("\n\n").slice(0, 1500);
        const u = new URL("https://calendar.google.com/calendar/render"); u.searchParams.set("action", "TEMPLATE"); u.searchParams.set("text", whole ? h.title : f.name); u.searchParams.set("dates", whole ? `${ymd(a)}/${ymd(addDays(z.from, z.days))}` : `${ymd(f.from)}${t(f.at)}/${ymd(f.from)}${t(to)}`); u.searchParams.set("details", about); window.open(u, "_blank", "noopener"); say("Google Calendar opened with the whole plan as one entry. For one entry each, take the file."); return null;
      },
      async list(h) { const t = h.days.map((d, i) => `${h.when[i].from.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}${h.when[i].days > 1 ? ` – ${addDays(h.when[i].from, h.when[i].days - 1).toLocaleDateString(undefined, { day: "numeric", month: "long" })}` : ""}${d.title ? `: ${d.title}` : ""}\n${d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n")}`).join("\n\n"); say((await copy(`${h.title}\n\n${t}`)) ? "Copied, with the real dates in it." : "Your browser did not allow it."); return null; },
    },
    async piece(got, text) {
      const p = planIn(text), start = firstDay(p.days, new Date(2027, 0, 1)), when = datesOf(p.days, start), e = eventsOf(p, start).slice(0, 3), clock = ([h, m]) => new Date(2027, 0, 1, h, m).toLocaleTimeString(undefined, m ? { hour: "numeric", minute: "2-digit" } : { hour: "numeric" }); got.classList.add("leaves"); if (!when.length) return;
      got.innerHTML = e.map((x) => `<div><time><i>${esc(x.from.toLocaleDateString(undefined, { month: "short" }))}</i><b>${x.from.getDate()}</b></time><p dir="auto">${esc(x.name)}<small>${x.at ? esc(`${clock(x.at)}${x.to ? ` – ${clock(x.to)}` : ""}`) : x.days > 1 ? `${x.days} days` : esc(x.from.toLocaleDateString(undefined, { weekday: "long" }))}</small></p></div>`).join("");
    },
  };
  el.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"), d = e.target.closest("[data-i]"); if (g) turn(+g.dataset.go); else if (d) pick(+d.dataset.i.split(" ")[0]); });
  return tool;
};
