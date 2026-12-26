// RAMen Shelf: what makes a thing work once it is on the shelf. Plain functions, no page and no network, so they run in
// Node too (test_tools.mjs): amounts and units of a recipe, timers in a step, a shopping list from several recipes, a
// plan as calendar events, a table as numbers, Excel and CSV files, any text as a Word file, the blanks of a letter,
// web page code put back together, and HTML (a pasted answer, Gemini's export) turned back into marked text.

import { behind } from "./older.js";
import { blocks, flat } from "./things.js";

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ------------------------------------------------------------ amounts in a recipe
const FRAC = { "¼": 1 / 4, "½": 1 / 2, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8, "⅕": 0.2, "⅖": 0.4, "⅗": 0.6, "⅘": 0.8, "⅙": 1 / 6, "⅚": 5 / 6 };
const F = Object.keys(FRAC).join("");
const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?\\s?[${F}]|\\d+(?:[.,]\\d+)?|[${F}])`;
const UNITS = [
  ["cup", "cups?|tazas?|szklank\\p{L}*", "us", 240, "ml"], ["fl oz", "fl\\.?\\s?oz|fluid ounces?", "us", 30, "ml"], ["lb", "lbs?|pounds?", "us", 454, "g"], ["oz", "oz|ounces?", "us", 28.35, "g"],
  ["tbsp", "tbsps?|tbs|tablespoons?|cucharadas?|esslöffel|EL|łyżk\\p{L}*", "any"], ["tsp", "tsps?|teaspoons?|cucharaditas?|teelöffel|TL|łyżeczk\\p{L}*", "any"],
  ["kg", "kg|kilos?|kilograms?", "metric", 1000, "g"], ["g", "g|gr|grams?|gramos|gramm", "metric", 1, "g"], ["ml", "ml|millilit(?:er|re)s?", "metric", 1, "ml"], ["l", "l|lit(?:er|re)s?|litros?", "metric", 1000, "ml"], ["dl", "dl", "metric", 100, "ml"], ["cl", "cl", "metric", 10, "ml"],
];
const UNIT = UNITS.map((u) => u[1]).join("|");
const AMOUNT = new RegExp(`(${NUM})(?:\\s*(?:-|–|to)\\s*(${NUM}))?(?:[\\s-]?(${UNIT})(?![\\p{L}]))?`, "giu");
const unitOf = (s) => (s ? UNITS.find((u) => new RegExp(`^(?:${u[1]})$`, "iu").test(s)) : null);
export function numOf(s) {
  s = one(s).replace(/(\d),(\d)/, "$1.$2");
  let m;
  if ((m = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s))) return +m[1] + m[2] / m[3];
  if ((m = /^(\d+)\/(\d+)$/.exec(s))) return m[1] / m[2];
  const f = s.slice(-1);
  if (FRAC[f]) return (parseFloat(s) || 0) + FRAC[f];
  return parseFloat(s);
}
const NICE = [[0, ""], [1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"], [1, ""]];
/** 1.5 -> "1½", 333 -> "335" g: how a cook writes it */
export function nice(n, unit) {
  if (unit === "g" || unit === "ml") return String(n >= 100 ? Math.round(n / 5) * 5 : n >= 10 ? Math.round(n) : Math.round(n * 2) / 2);
  if (unit === "kg" || unit === "l") return String(Math.round(n * 100) / 100);
  if (n >= 10) return String(Math.round(n));
  const w = Math.floor(n + 1e-9), r = n - w, c = NICE.reduce((a, b) => (Math.abs(b[0] - r) < Math.abs(a[0] - r) ? b : a));
  const whole = w + (c[0] === 1 ? 1 : 0);
  return `${whole || (c[1] ? "" : n > 0 ? "⅛" : "0")}${c[0] === 1 ? "" : c[1]}`;
}
/** One ingredient for more or fewer people, in cups and pounds ("us"), grams ("metric") or as written (null). */
export function scale(line, times = 1, system = null) {
  if (times === 1 && !system) return line;
  let first = true, k = 0;
  // the size of a can is not an amount: "2 (14 oz) cans" keeps its 14 oz
  const sized = /\(\s*[\d.,\s/–-]+\s*(?:-|–)?\s*(?:oz|ounces?|g|ml|lbs?)\.?\s*\)\s*(?:cans?|tins?|jars?|packages?|packets?|packs?|boxe?s?|bottles?)/iu.exec(line);
  return line.replace(AMOUNT, (all, a, b, u, at) => {
    const unit = unitOf(u), lead = first && !/\p{L}/u.test(line.slice(0, at));
    if (sized && at > sized.index && at < sized.index + sized[0].length) return all;
    if (!unit && !lead) return all;               // "size 2 eggs", "about 3 cm": only a number in front, or one with a unit
    if (!unit && /^\s*(?:%|°|cm|mm|inch|in\b|"|-inch|x\d|minutes?|mins?|hours?)/i.test(line.slice(at + all.length))) return all;
    first = false; k++;
    let lo = numOf(a) * times, hi = b ? numOf(b) * times : null, name = u, to = unit && unit[0];
    if (unit && system && unit[2] !== "any" && unit[2] !== system) {
      const base = lo * unit[3], top = hi && hi * unit[3];
      if (system === "metric") { const big = base >= 1000; to = unit[4] === "g" ? (big ? "kg" : "g") : big ? "l" : "ml"; lo = big ? base / 1000 : base; hi = top && (big ? top / 1000 : top); }
      else if (unit[4] === "g") { const big = base >= 454; to = big ? "lb" : "oz"; lo = base / (big ? 454 : 28.35); hi = top && top / (big ? 454 : 28.35); }
      else { to = base >= 55 ? "cup" : "tbsp"; lo = base / (to === "cup" ? 240 : 15); hi = top && top / (to === "cup" ? 240 : 15); }
      name = to;
    }
    const s = nice(lo, to), e = hi ? nice(hi, to) : null, n = hi || lo;
    if (name && /^(?:cup|cups|lb|lbs)$/i.test(name)) name = `${to}${n > 1 ? "s" : ""}`.replace("lbs", "lb");
    const gap = u ? (/^(?:g|kg|ml|l|dl|cl)$/.test(name) ? " " : " ") : "";
    return `${s}${e && e !== s ? `–${e}` : ""}${u ? gap + name : ""}`;
  });
}
/** Oven heat in the other scale: "350°F" -> "175°C" */
export const heat = (line, system) => (!system ? line : line.replace(/(\d{2,3})\s*(?:°|º|degrees?)\s*(F|C)(?:ahrenheit|elsius)?(?:\s*[(/]\s*\d{2,3}\s*(?:°|º|degrees?)\s*[FC]\s*\)?)?/gi, (all, n, s) => {
  const f = /f/i.test(s);
  return system === "metric" ? (f ? `${Math.round((n - 32) / 1.8 / 5) * 5}°C` : `${n}°C`) : f ? `${n}°F` : `${Math.round((n * 1.8 + 32) / 5) * 5}°F`;
}));
/** The waits in a step, each a timer: [{ at, len, secs, label }] */
export function timersIn(step) {
  const out = [], re = /(?:(\d+(?:[.,]\d+)?|\d*\s?[½¼¾]|an?|half an)(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?)[\s-]*(hours?|hrs?|h|minutes?|mins?|min|seconds?|secs?)\b/gi;
  for (let m; (m = re.exec(step));) {
    const n = /^half/i.test(m[1]) ? 0.5 : /^an?$/i.test(m[1]) ? 1 : numOf(m[1]), u = /^h/i.test(m[3]) ? 3600 : /^m/i.test(m[3]) ? 60 : 1;
    const secs = Math.round(n * u), prev = out[out.length - 1];
    if (!(secs >= 10) || secs > 24 * 3600) continue;
    if (prev && u < 3600 && /^\s*(?:and\s*)?$/.test(step.slice(prev.at + prev.len, m.index)) && prev.unit > u) { prev.secs += secs; prev.len = m.index + m[0].length - prev.at; prev.label = step.slice(prev.at, prev.at + prev.len); continue; }
    out.push({ at: m.index, len: m[0].length, secs, unit: u, label: m[0] });
  }
  return out;
}
export const clock = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
/** One list from several recipes: the same thing in the same unit is added up. [{ name, text }] */
export function shopping(recipes) {
  const by = new Map();
  for (const { ingredients, times = 1, title } of recipes) {
    for (const raw of ingredients) {
      const line = scale(raw, times), m = new RegExp(`^\\W*(${NUM})(?:\\s*(?:-|–|to)\\s*(${NUM}))?(?:[\\s-]?(${UNIT})(?![\\p{L}]))?\\s*`, "iu").exec(line);
      const rest = one((m ? line.slice(m[0].length) : line).replace(/\([^)]*\)/g, " ").replace(/^(?:of|de)\s+/i, "").split(/,| – | - |;/)[0]), unit = m && unitOf(m[3]);
      if (!rest) continue;
      const key = `${rest.toLowerCase().replace(/\b(?:fresh|large|small|medium|chopped|diced|minced|sliced|grated|ground|unsalted|extra virgin|ripe|whole|finely|freshly)\b/g, " ").replace(/(\p{L}{3,}?)(?:es|s)\b/gu, "$1").replace(/\s+/g, " ").trim()}|${unit ? (unit[3] ? unit[4] : unit[0]) : ""}`;
      const n = m ? numOf(m[2] || m[1]) * (unit && unit[3] ? unit[3] : 1) : null, was = by.get(key);
      if (was) { if (n != null && was.n != null) was.n += n; if (!was.from.includes(title)) was.from.push(title); }
      else by.set(key, { name: rest[0].toUpperCase() + rest.slice(1), n, unit: unit ? (unit[3] ? unit[4] : unit[0]) : null, us: unit && unit[2] === "us" ? unit : null, from: [title] });
    }
  }
  return [...by.values()].map((x) => {
    let amount = "";
    if (x.n != null) amount = x.us ? `${nice(x.n / x.us[3], x.us[0])} ${x.us[0]}${x.us[0] === "cup" && x.n / x.us[3] > 1 ? "s" : ""}` : x.unit === "g" && x.n >= 1000 ? `${nice(x.n / 1000, "kg")} kg` : x.unit === "ml" && x.n >= 1000 ? `${nice(x.n / 1000, "l")} l` : `${nice(x.n, x.unit)}${x.unit ? ` ${x.unit}` : ""}`;
    return { name: x.name, amount, from: x.from };
  });
}

// ------------------------------------------------------------ a plan on the calendar
const WD = [["sun", "dom", "son", "dim"], ["mon", "lun", "mon", "segunda"], ["tue", "mar", "die", "terça"], ["wed", "mié", "mit", "mer", "quarta"], ["thu", "jue", "don", "jeu", "giov", "quinta"], ["fri", "vie", "fre", "ven", "sexta"], ["sat", "sáb", "sam", "sabat"]];
/** 0 for Sunday to 6 for Saturday, or -1: the weekday a name starts with */
export const weekdayOf = (s) => { const t = String(s || "").toLowerCase().slice(0, 14); return WD.findIndex((names) => names.some((n) => new RegExp(`(?:^|[^\\p{L}])${n}\\p{L}*`, "u").test(t))); };
const INWEEK = /^\s*,\s*(?:(?:days?|días?|dias?|tage?|jours?|giorn[oi])\s*(\d)(?!\d)|((?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?|lunes|martes|miércoles|jueves|viernes|sábados?|domingos?|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|segunda|terça|quarta|quinta|sexta|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica)(?!\p{L}))/iu;          // after "Week 2": ", Monday" or ", Day 3"
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
const p2 = (n) => String(n).padStart(2, "0"), ymd = (d) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}`;
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const MON = ["jan january januar janv janvier enero ene janeiro gennaio gen januari stycznia styczeń ocak", "feb february februar févr fév février febrero fevereiro fev febbraio februari lutego luty şubat", "mar march märz mrz mars marzo março maart mrt marca marzec mart maret", "apr april avr avril abril abr aprile kwietnia kwiecień nisan", "may mai mayo maio maggio mag mei maja maj mayıs", "jun june juni juin junio junho giugno giu czerwca czerwiec haziran", "jul july juli juil juillet julio julho luglio lug lipca lipiec temmuz", "aug august août agosto ago augustus sierpnia sierpień ağustos agustus", "sep sept september septembre septiembre setembro settembre sett września wrzesień eylül", "oct october oktober okt octobre octubre outubro ottobre ott października październik ekim", "nov november novembre noviembre novembro listopada listopad kasım", "dec december dezember dez déc décembre dic diciembre dezembro dicembre grudnia grudzień aralık desember"].map((l) => l.split(" "));
const M_ = `(${MON.flat().sort((a, b) => b.length - a.length).join("|")})`, NTH = "(\\d{1,2})(?:st|nd|rd|th|er|º|\\.)?", TILL = "(?:\\s*(?:-|–|—|to|bis)\\s*(\\d{1,2})(?:st|nd|rd|th|\\.(?=\\s*\\p{L}))?(?!\\d|:\\d|\\s*(?:am|pm)))?", YEAR = "(?:,?\\s+(?:de\\s+)?(20\\d\\d))?(?![\\p{L}\\d])";
const FRONT = "^[^\\p{L}\\d]*(?:(?:days?|weeks?|tage?|wochen?|días?|dias?|semanas?|jours?|semaines?|giorn[oi]|settiman[ae])\\s*\\d+(?!\\d)(?:\\s*(?:-|–|—|to|&|and|bis|und|a|à|y|e|et)\\s*\\d+(?!\\d))?\\s*[:–—,(-]?\\s*(?:(?:starting|beginning|commencing|from|ab|vom|desde|du|dal)\\s+)?)?(?:(?:sun|mon|tue|wed|thu|fri|sat|dom|lun|mar|mié|jue|vie|sáb|son|die|mit|don|fre|sam|mer|jeu|ven|dim|maa|din|woe|vri|zat|zon|pon|wto|śro|czw|pią|sob|nie|paz|sal|çar|per|cum|sen|sel|rab|kam|jum|sab|min)\\p{L}*\\.?\\s*[,(]?\\s*)?(?:the\\s+|den\\s+|le\\s+|el\\s+)?";
const REAL = [[`(20\\d\\d)-(\\d\\d)-(\\d\\d)`, (m) => [+m[1], m[2] - 1, +m[3]]], [`${M_}\\.?\\s+${NTH}${TILL}${YEAR}(?!\\s*(?:km|kg|%|am\\b|pm\\b|x\\b|miles?\\b))`, (m) => [+m[4] || 0, m[1], +m[2], +m[3]]], [`${NTH}${TILL}\\s+(?:de\\s+|of\\s+)?${M_}\\b\\.?${YEAR}`, (m) => [+m[4] || 0, m[3], +m[1], +m[2]]], ["(\\d{1,2})\\.(\\d{1,2})\\.(20\\d\\d|\\d\\d)?(?!\\d)", (m) => [m[3] ? +m[3] % 100 + 2000 : 0, m[2] - 1, +m[1]]], ["(\\d{1,2})-(\\d{1,2})-(20\\d\\d)(?!\\d)", (m, us) => [+m[3], (us || +m[2] > 12) && +m[1] <= 12 ? m[1] - 1 : m[2] - 1, (us || +m[2] > 12) && +m[1] <= 12 ? +m[2] : +m[1]]], ["(?:(20\\d\\d)\\s*年\\s*)?(\\d{1,2})\\s*月\\s*(\\d{1,2})\\s*日", (m) => [+m[1] || 0, m[2] - 1, +m[3]]], ["(\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d|\\d\\d))?(?![\\d/])", (m, us) => [m[3] ? +m[3] % 100 + 2000 : 0, (us || +m[2] > 12) && +m[1] <= 12 ? m[1] - 1 : m[2] - 1, (us || +m[2] > 12) && +m[1] <= 12 ? +m[2] : +m[1]]]].map(([re, f]) => [new RegExp(FRONT + re, "iu"), f]);
// "Dec 28 – Jan 3" and "from December 21, 2026 until January 1, 2027"; "Week 1 (January 4)" is the week that begins that day
const ONTO = /^\s*(?:(?:-|–|—)\s*|(?:to|until|till|through|thru|bis(?:\s+zum)?|al?|hasta(?:\s+el)?|até|au)\s+)(?=[\p{L}\d])/iu, SEVEN = new RegExp(`^[^\\p{L}\\d]*(?:(weeks?|wochen?|semanas?|semaines?|settiman[ae])|days?|tage?|d[ií]as?|jours?|giorn[oi])\\s*(\\d+)(?!\\d)(?:\\s*(?:-|–|—|to|&|and|bis|und|a|à|y|e|et)\\s*(\\d+)(?!\\d|\\s*(?:de\\s+|of\\s+)?${M_}))?[^\\p{L}\\d]*(?:(?:starting|beginning|commencing|from|ab|vom|desde|du|dal)\\s+)?(?:(?:the|den|le|el)\\s+)?(?:${M_}(?!\\p{L})|\\d)`, "iu");
/** The date a day's name begins with: "Monday, January 5", "Day 2 (3 May)", "2027-01-12", "Jan 5-9", "Dec 28 – Jan 3". Without a year the one
 * that is next, seen from near. -> { from: Date, days, end } (end: where the date ends in the name; far: it ends in another date) or null */
export function realDate(name, near = new Date()) {
  const t = String(name || "").replace(/\s+/g, " "); let us = true; try { us = /-US$|^en$/i.test(navigator.language || "en-US"); } catch { /* no browser */ }
  for (const [k, [re, f]] of REAL.entries()) {
    const m = re.exec(t); if (!m) continue; let [y, mo, d, to] = f(m, us); if (typeof mo === "string") mo = MON.findIndex((l) => l.includes(mo.toLowerCase())); if (mo < 0 || mo > 11 || d < 1 || d > 31) continue;
    if (!y) { y = near.getFullYear(); const gap = (new Date(y, mo, d) - near) / 864e5; if (gap < -90) y++; else if (gap > 275) y--; }
    const from = new Date(y, mo, d); if (from.getMonth() !== mo) continue; const end = m[0].length, same = to > d && to <= 31, on = !same && ONTO.exec(t.slice(end)), last = on && realDate(t.slice(end + on[0].length), from), gap = last && last.days === 1 && !last.week && (last.by === k || (last.by + k === 3)) ? Math.round((last.from - from) / 864e5) : 0;
    if (gap > 0 && gap < 300) return { from, days: gap + 1, end: end + on[0].length + last.end, far: true, by: k };
    const w = same ? null : SEVEN.exec(t), week = !!(w && w[1]); return { from, days: same ? to - d + 1 : w ? (week ? 7 : 1) * Math.max(1, (w[3] || w[2]) - w[2] + 1) : 1, end, by: k, ...(week ? { week } : {}) };
  }
  return null;
}
/** When each day of a plan falls, counted from its first day: [{ from: Date, days }]. Days with a date of their own keep the
 * distance between those dates. */
export function datesOf(days, start) {
  let next = 0, first = null;
  return days.map((d, i) => {
    const real = realDate(d.name, start); if (real && first) { const off = Math.round((real.from - first.from) / 864e5) + first.off; next = off + real.days; return { from: addDays(start, off), days: real.days }; }
    const t = String(d.name || "").toLowerCase(), num = (s) => WORDS[s] || Number(s);
    const w = /\b(?:week|weeks|semanas?|wochen?|semaines?|settiman[ae]|tydzień|неделя)\s*(\d+|one|two|three)(?:\s*(?:-|–|to|&|and)\s*(\d+))?/.exec(t), day = !w && /\b(?:days?|día|tag|jour|dzień|день|giorno|dia)\s*(\d+|one|two|three|four|five|six|seven)(?:\s*(?:-|–|to|&|and)\s*(\d+))?/.exec(t);
    const e = /\bweek-?ends?\s*(\d+|one|two|three)/.exec(t);
    let off, len = 1;
    if (e) { off = ((6 - start.getDay() + 7) % 7) + (num(e[1]) - 1) * 7; len = 2; }          // its Saturday and Sunday
    else if (w) {
      off = (num(w[1]) - 1) * 7; len = w[2] ? (num(w[2]) - num(w[1]) + 1) * 7 : 7; const one = !w[2] && INWEEK.exec(t.slice(w.index + w[0].length));
      if (one) { off += one[1] ? num(one[1]) - 1 : (weekdayOf(one[2]) - addDays(start, off).getDay() + 7) % 7; len = 1; }          // that day of that week
    }
    else if (day) { off = num(day[1]) - 1; if (day[2]) len = Math.max(1, num(day[2]) - num(day[1]) + 1); }
    else {
      const k = weekdayOf(t);
      off = k >= 0 ? next + ((k - addDays(start, next).getDay() + 7) % 7) : next;
    }
    if (real && !first) { off = i ? Math.max(next, Math.round((real.from - start) / 864e5)) : 0; len = real.days; first = { from: real.from, off }; }
    next = off + len;
    return { from: addDays(start, off), days: len };
  });
}
const hm = (s, pm) => { const m = /(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i.exec(s || ""); if (!m) return null; let h = +m[1]; const half = m[3] || pm; if (half) { if (/p/i.test(half) && h < 12) h += 12; if (/a/i.test(half) && h === 12) h = 0; } return h < 24 ? [h, +(m[2] || 0), m[3]] : null; };
/** "9:00–10:30 AM" -> { from: [9, 0], to: [10, 30] }; null for "Morning" */
export function hoursOf(time) {
  const m = /^\s*(\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?)\s*(?:(?:-|–|—|to)\s*(\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?))?\s*$/i.exec(time || "");
  if (!m || !(/:|[ap]\.?m/i.test(time))) return null;
  const to = m[2] ? hm(m[2]) : null, from = hm(m[1], to && to[2]);
  return from ? { from: from.slice(0, 2), to: to && to.slice(0, 2) } : null;
}
const fold = (l) => { const out = []; let s = l; while (new TextEncoder().encode(s).length > 73) { let n = Math.min(s.length, 73); while (new TextEncoder().encode(s.slice(0, n)).length > 73) n--; if (/[\ud800-\udbff]/.test(s[n - 1])) n--; out.push(s.slice(0, n)); s = ` ${s.slice(n)}`; } out.push(s); return out.join("\r\n"); };
const ics = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const TWO = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
/** "Every Friday" as calendars write it. rep: { f: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY", n: every n-th, on: weekdays, nth: the first (1) to the last (-1)
 * of them in a month, date: a day of the month }; until: the last day */
export const ruleOf = ({ rep, until, at }) => `RRULE:FREQ=${rep.f}${rep.n > 1 ? `;INTERVAL=${rep.n}` : ""}${rep.nth ? `;BYDAY=${rep.nth}${TWO[rep.on[0]]}` : rep.on ? `;BYDAY=${rep.on.map((k) => TWO[k]).join(",")}` : ""}${rep.date ? `;BYMONTHDAY=${rep.date}` : ""}${until ? `;UNTIL=${ymd(until)}${at ? "T235959" : ""}` : ""}`;
/** A calendar file: [{ from: Date, days }] for whole days, [{ from: Date, at: [h, m], to: [h, m] }] for hours, each with name and about, and rep if it comes again */
export function icsFile(title, events, stamp = new Date()) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RAMen//Shelf//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${ics(title)}`], z = `${stamp.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`, own = Math.abs([...title].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), first = events.length ? ymd(events[0].from) : "";
  events.forEach((e, n) => {
    const day = ymd(e.from), end = e.at && (e.to || [e.at[0] + 1, e.at[1]]), over = end && (end[0] > 23 || end[0] * 60 + end[1] <= e.at[0] * 60 + e.at[1]);
    L.push("BEGIN:VEVENT", `UID:${first}-${n}-${own}@getramenai.com`, `DTSTAMP:${z}`, ...(e.at ? [`DTSTART:${day}T${p2(e.at[0])}${p2(e.at[1])}00`, `DTEND:${over ? ymd(addDays(e.from, 1)) : day}T${p2(end[0] % 24)}${p2(end[1])}00`] : [`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${ymd(addDays(e.from, e.days || 1))}`]), ...(e.rep ? [ruleOf(e)] : []), `SUMMARY:${ics(e.name)}`, ...(e.about ? [`DESCRIPTION:${ics(e.about)}`] : []), ...(e.at ? [] : ["TRANSP:TRANSPARENT"]), "END:VEVENT");
  });
  return `${[...L, "END:VCALENDAR"].map(fold).join("\r\n")}\r\n`;
}
/** The plan as a calendar file: a whole-day event for each day with its lines inside, and one for each line that has
 * an hour of its own. */
export function icsOf(title, days, start, stamp = new Date()) {
  const when = datesOf(days, start);
  return icsFile(title, days.flatMap((d, i) => {
    const w = when[i], name = one(d.name || title);
    return [{ ...w, name: name === title ? title : `${title}: ${name}`, about: d.lines.map((l) => (l.head ? `${l.text}` : `- ${l.time ? `${l.time}: ` : ""}${l.text}${l.sets ? `, ${l.sets} x ${l.reps || ""}` : ""}`)).join("\n") },
      ...d.lines.flatMap((l) => { const h = !l.head && w.days === 1 && hoursOf(l.time); return h ? [{ from: w.from, at: h.from, to: h.to, name: l.text }] : []; })];
  }), stamp);
}

/** A plan as to-dos for the person's week (RAMen Bowl), each on its real date: one for each day of a trip, a workout or a
 * meal plan with what is on it; one for each step of any other plan (one for each day or week of it when there are more
 * than 50). left: the ids ("day.line") that are done already. -> [{ text, due }] */
export function planTasks(x, start, left = new Set()) {
  const when = datesOf(x.days, start), ymd2 = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const by = (i) => ymd2(addDays(when[i].from, when[i].days - 1)), say = (l) => one(`${l.time ? `${l.time} ` : ""}${l.text}${l.sets ? ` ${l.sets} × ${l.reps || ""}` : ""}`);
  const own = (name) => one(name).replace(/^(?:day|week-?end|week|tag|semaine|semana|jour|día|dia|woche)\s*\d+(?:\s*[-–]\s*\d+)?\s*[:–—-]?\s*/i, "").replace(/^\((.+)\)$/, "$1");
  const open = x.days.map((d, i) => { let k = 0; return d.lines.filter((l) => !l.head && !left.has(`${i}.${k++}`)); });
  const whole = /^(?:trip|workout|meal plan)$/.test(x.kind) || open.reduce((n, l) => n + l.length, 0) > 50;
  return x.days.flatMap((d, i) => {
    if (!open[i].length) return [];
    if (!whole) return open[i].map((l) => ({ text: say(l), due: by(i) }));
    const name = own(d.name) || one(d.name) || one(x.title), what = open[i].map(say).join(", ");
    return [{ text: `${name}: ${what.length > 220 ? `${what.slice(0, 218).replace(/[,\s]+\S*$/, "")}…` : what}`, due: by(i) }];
  }).slice(0, 60);
}

// ------------------------------------------------------------ a table as numbers
const CASH = "[$€£¥₹₽₩₺₪₫฿₴₦円元원]|usd|eur|gbp|cad|aud|chf|inr|[a-z]{1,3}\\$|kr|zł|pln|tl|rp\\.?|idr|brl|mxn|jpy", TIMES = { k: 1e3, bn: 1e9, M: 1e6, B: 1e9 };
const WRITTEN = new RegExp(`^([~≈<>±]?)\\s*([-+−]?)\\s*((?:${CASH})?)\\s*([-−]?)\\s*(\\d[\\d.,\\s'’]*|[.,]\\d+)(\\s*)(k|m|bn|b|%|${CASH}|(?:[a-zµ°]{1,7}(?:\\/[a-z]{1,6})?))?\\.?$`, "i");
// the ways to write a number: 1250, 1,250.50, 12,50,000 (India), 1.250,50, 1 250,50, 3.5, 3,5. Anything else with digits and
// dots (24.12.2026, 1.2.3, a phone number, 02139) is not a number
const WAYS = [[/^(?:0|[1-9]\d{0,14})$/, (d) => d], [/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/, (d) => d.replace(/,/g, "")], [/^[1-9]\d?(?:,\d{2})+,\d{3}(?:\.\d+)?$/, (d) => d.replace(/,/g, "")],
  [/^[1-9]\d{0,2}(?:(?:\.\d{3})+,\d+|(?:\.\d{3}){2,})$/, (d) => d.replace(/\./g, "").replace(",", ".")], [/^[1-9]\d{0,2}(?:[\s'’]\d{3})+(?:[.,]\d+)?$/, (d) => d.replace(/[\s'’]/g, "").replace(",", ".")], [/^(?:0|[1-9]\d{0,14})?[.,]\d{1,14}$/, (d) => d.replace(",", ".")]];
let dots = false;
/** 1.450 is a thousand and more in German, Spanish or Italian, and less than two in English. on: read it the first way */
export const readDots = (on) => { dots = !!on; };
/** Which of the two a table means: its other numbers say it (12,50 or 12.50), else the language it is written in */
export function dotsIn(text, lang = "en") {
  const n = (re) => (text.match(re) || []).length, half = (c) => n(new RegExp(`(?:^|[^\\d.,])\\d+${c}\\d{1,2}(?![\\d.,])(?!\\s*(?:uhr|h\\b|[ap]\\.?m))`, "gim"));
  const comma = n(/\d\.\d{3},\d/g) + half(","), point = n(/\d,\d{3}\.\d/g) + half("\\.");
  return comma !== point ? comma > point : /^(?:de|es(?!-(?:MX|US|GT|HN|NI|SV|DO|PR|PA))|pt|fr|it|nl|pl|tr|id|da|nb|no|sv|fi|cs|sk|ro|hu|el|hr|sl|bg|uk|ru|vi)\b/i.test(lang);
}
/** A number as it is written: { v, dec, group, pre, post, times }, or null for words, dates, codes and phone numbers */
export function written(c) {
  const as = one(c).replace(/^\((.+)\)$/, "-$1"), s = as.replace(/^([~≈<>±]?\s*[-+−]?)\s*%\s*(\d[\d.,]*|[.,]\d+)$/, "$1$2%"), m = WRITTEN.exec(s);          // %15 is how Turkish writes 15%
  if (!m || (/^\+/.test(m[2]) && /\s\d/.test(m[5]) && !m[7])) return null;          // +1 555 123 456
  let d = m[5].trim(); const way = WAYS.find(([re]) => re.test(d)), tail = m[7] || "", cash = new RegExp(`^(?:${CASH})$`, "i");
  if (!way) return null;
  // with a currency three figures after the one dot are thousands: 1.250 €
  d = /^[1-9]\d{0,2}\.\d{3}$/.test(d) && (dots || m[3] || cash.test(tail)) ? d.replace(".", "") : dots && /^[1-9]\d{0,2},\d{3}$/.test(d) ? d.replace(",", ".") : way[1](d);
  const times = TIMES[/^(?:k|bn)$/i.test(tail) ? tail.toLowerCase() : tail] || 1, n = parseFloat(d) * times;
  return isFinite(n) ? { v: m[2] === "-" || m[2] === "−" || m[4] ? -n : n, dec: (d.split(".")[1] || "").length, group: /\d[,.\s'’]\d{3}(?!\d)/.test(m[5]) && !/^0?[.,]/.test(m[5]) && parseFloat(d) >= 1000, about: m[1], pre: m[3], post: (/\s$/.test(m[5]) && tail ? " " : "") + tail, times, front: s !== as, gap: !!m[3] && /^\s/.test(s.slice(s.indexOf(m[3]) + m[3].length)) } : null;
}
/** "$1,250.50" -> 1250.5, "45%" -> 45, "1.250,50 €" -> 1250.5; null for words */
export const valueOf = (c) => { const n = written(c); return n ? n.v : null; };
/** What each column is: { num, sign, unit, sum, avg }; a column of numbers when most of its filled cells are */
export function columnsOf(head, rows) {
  return head.map((h, k) => {
    const c = rows.map((r) => one(r[k])).filter((x) => x && !/^(?:-|–|—|n\/a|none|tbd)$/i.test(x)), v = c.map(valueOf), ok = v.filter((x) => x != null), year = /^(?:year|jahr|año|année|#|no\.?|id|day|week)$/i.test(one(h));
    const num = c.length >= 2 && ok.length >= c.length * 0.7 && !year;
    const sign = (/[$€£¥₹₽₩]/.exec(c.find((x) => /[$€£¥₹₽₩]/.test(x)) || "") || [""])[0], pct = c.filter((x) => /%\s*$/.test(x)).length > c.length / 2;
    const sum = ok.reduce((a, b) => a + b, 0);
    return { num, sign, pct, sum, avg: ok.length ? sum / ok.length : 0, max: Math.max(...ok, 0), min: Math.min(...ok, 0) };
  });
}
export const money = (n, c = {}) => { const a = Math.abs(n), s = a.toLocaleString("en-US", { maximumFractionDigits: a >= 1000 && a % 1 === 0 ? 0 : 2, minimumFractionDigits: c.sign && a % 1 ? 2 : 0 }); return `${n < 0 ? "-" : ""}${c.sign || ""}${s}${c.pct ? "%" : ""}`; };
export const isTotal = (r) => /^\W*(?:grand |sub)?totals?\b|^\W*(?:sum|average|avg)\b|^[^\p{L}\d]*(?:(?:zwischen|gesamt)?summe|gesamt(?:kosten|betrag|preis)?|insgesamt|durchschnitt|promedio|soma|somme|sous-total|(?:sub)?totale|somma|(?:sub)?totaal|gemiddelde|razem|suma|łącznie|ogółem|(?:ara |genel )?toplam|ortalama|jumlah|rata-rata)(?![\p{L}\d])|^[^\p{L}\d]*(?:合計|総計|小計|平均|計$)/iu.test(one(r[0]));
export const csvOf = (head, rows) => [head, ...rows].map((r) => r.map((c) => (/[",\n\r]/.test(c ?? "") ? `"${String(c).replace(/"/g, '""')}"` : String(c ?? ""))).join(",")).join("\r\n");

/** A quiz or flashcards as a file that Anki reads (File, Import): a deck with the thing's name, a card for each question
 * whose answer is known, its choices under it. "" when no answer is known. */
export function ankiOf(x) {
  const web = (s) => one(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), cell = (c) => (/["\t\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  const cards = x.questions.filter((q) => (q.options.length ? q.answer != null : q.a)).map((q) => [
    [web(q.q), ...q.options.map((o, k) => `${"ABCDEFGH"[k]}. ${web(o)}`)].join("<br>"),
    [web(q.options.length ? q.options[q.answer] : q.a), ...(q.why ? [web(q.why)] : [])].join("<br>")].map(cell).join("\t"));
  return cards.length ? `${["#separator:tab", "#html:true", `#deck:${one(x.title).replace(/:+/g, ":")}`, "#columns:Front\tBack", ...cards].join("\n")}\n` : "";
}

// ------------------------------------------------------------ files: a ZIP writer, Excel and Word
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** { "name": text or bytes } -> the bytes of a ZIP (stored, not packed) */
export function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const n = enc.encode(name), d = typeof data === "string" ? enc.encode(data) : data, h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), sum = crc(d);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true); h.setUint32(14, sum, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x21, true); c.setUint32(16, sum, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, at, true);
    parts.push(new Uint8Array(h.buffer), n, d); dir.push(new Uint8Array(c.buffer), n);
    at += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)), k = Object.keys(files).length;
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, k, true); e.setUint16(10, k, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let o = 0; for (const b of all) { out.set(b, o); o += b.length; }
  return out;
}
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', xml = (s) => esc(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
const col = (k) => { let s = ""; for (k++; k; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + ((k - 1) % 26)) + s; return s; };
const sheet = (s) => one(s).replace(/[[\]:*?/\\]/g, " ").slice(0, 30) || "Table";
/** The last row is a total and really is the sum of the rows above it: in Excel it stays one when a number is changed */
export const addsUp = (rows, k) => { const up = rows.slice(0, -1), last = rows[rows.length - 1]; if (up.length < 2 || !isTotal(last) || up.some(isTotal)) return false; const n = written(last[k]), v = up.map((r) => written(r[k])); return !!n && !n.about && v.every((x) => x && !x.about && (x.pre || x.post) === (n.pre || n.post)) && !/%$/.test(n.post) && Math.abs(v.reduce((a, x) => a + x.v, 0) - n.v) < 0.005; };
/** An Excel file: the header in bold and kept in view, numbers as numbers, columns wide enough to read. more: further
 * tables ({ title, head, rows }), each on a sheet of its own */
export function xlsxOf(title, head, rows, more = []) {
  const all = [{ title, head, rows }, ...more], NS = "http://schemas.openxmlformats.org", used = new Set();
  // a number keeps the look it was written with ($6,400, 3.7 kW, ~$1.2M, 45%) and is still a number to count with
  const looks = [], look = (n, cents) => {
    const q = (s) => (s ? `"${s.replace(/["\\]/g, "")}"` : ""), dec = Math.max(n.dec, cents && n.times === 1 ? 2 : 0), pct = /^\s*%$/.test(n.post), cash = n.pre || new RegExp(`^\\s?(?:${CASH})$`, "i").test(n.post);
    const code = `${n.front ? "%" : ""}${q(n.about + (n.pre && (n.gap || /[a-z]$/i.test(n.pre)) ? `${n.pre} ` : n.pre))}${n.group || cash ? "#,##0" : "0"}${dec ? `.${"0".repeat(Math.min(dec, 8))}` : ""}${{ 1e3: ",", 1e6: ",,", 1e9: ",,," }[n.times] || ""}${pct ? (n.front ? "" : "%") : q(n.post)}`;
    if (code === "0" && Math.abs(n.v) < 1e11) return 0;          // a plain number; a longer one would show as 1.2E+11
    if (!looks.includes(code)) looks.push(code);
    return looks.indexOf(code) + 3;
  };
  const CODES = /(?:^|[^\p{L}])(?:phone|tel|telephone|mobile|zip|postal|postcode|plz|codes?|ids?|isbn|sku|ean|serial|account|iban|version|tel[eé]f[oó]n[oe]?|t[ée]l[ée]phone|telefoon|telepon|handy|handynummer|m[oó]vil|celular|cellulare|kom[oó]rka|cep|postleitzahl|kod|kody|kodu|kode|c[oó]digo|codice|kontonummer)(?![\p{L}])|電話|郵便番号|口座番号/iu;
  const kinds = (t) => t.head.map((h, k) => { const c = t.rows.map((r) => written(r[k])).filter(Boolean); const codes = CODES.test(one(h)) || (/^(?:CAP|CP|C\.\s?P\.?)$/.test(one(h)) && t.rows.every((r) => /^\d{5}$/.test(one(r[k])))); return { codes, right: !codes && c.length > t.rows.length / 2, cents: c.some((n) => n.dec === 2 && (n.pre || /[^\s\w%]/.test(n.post))) }; });
  const cell = (c, r, k, h, kind, sums) => { const n = h || kind.codes ? null : written(c), ref = `${col(k)}${r}`; if (n && !/[<>±]/.test(n.about)) { const s = look(n, kind.cents && (n.pre || /[^\s\w%]/.test(n.post))); return `<c r="${ref}"${s ? ` s="${s}"` : ""}>${sums ? `<f>SUM(${col(k)}2:${col(k)}${r - 1})</f>` : ""}<v>${/%$/.test(n.post) ? Number((n.v / 100).toPrecision(15)) : n.v}</v></c>`; } return `<c r="${ref}" t="inlineStr"${h ? ` s="${kind.right ? 2 : 1}"` : ""}><is><t xml:space="preserve">${xml(c ?? "")}</t></is></c>`; };
  const adds = (t, k) => addsUp(t.rows, k);
  const page = (t) => { const g = [t.head, ...t.rows], what = kinds(t), wide = t.head.map((_, k) => Math.min(60, Math.max(9, ...g.map((r) => String(r[k] ?? "").length + 2)))); return `${X}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${wide.map((w, k) => `<col min="${k + 1}" max="${k + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${g.map((r, i) => `<row r="${i + 1}">${t.head.map((_, k) => cell(r[k], i + 1, k, i === 0, what[k], i === g.length - 1 && adds(t, k))).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:${col(t.head.length - 1)}${g.length}"/><pageSetup orientation="${wide.reduce((a, b) => a + b, 0) > 95 ? "landscape" : "portrait"}" fitToHeight="0"/></worksheet>`; };
  // Excel wants every sheet's name to be its own, 31 letters at most
  const name = (t) => { let s = sheet(t.title), n = 1; while (used.has(s.toLowerCase())) s = `${sheet(t.title).slice(0, 26)} ${++n}`; used.add(s.toLowerCase()); return s; };
  const ids = all.map((_, i) => i + 1), pages = Object.fromEntries(all.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, page(t)]));
  return zip({
    "[Content_Types].xml": `${X}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${ids.map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `${X}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${X}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>${all.map((t, i) => `<sheet name="${xml(name(t))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${X}<Relationships xmlns="${NS}/package/2006/relationships">${ids.map((i) => `<Relationship Id="rId${i}" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i}.xml"/>`).join("")}<Relationship Id="rId${ids.length + 1}" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${X}<styleSheet xmlns="${NS}/spreadsheetml/2006/main">${looks.length ? `<numFmts count="${looks.length}">${looks.map((c, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xml(c)}"/>`).join("")}</numFmts>` : ""}<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDE8D0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" applyFont="1"/></cellStyleXfs><cellXfs count="${looks.length + 3}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="right"/></xf>${looks.map((_, i) => `<xf numFmtId="${164 + i}" fontId="0" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/>`).join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ...pages,
  });
}
/** Bold, italic and code inside one line, as [{ t, b, i, c, href }] */
export function runs(s) {
  const out = [], re = behind(String.raw`\*\*(.+?)\*\*|__(.+?)__|\x60([^\x60]+)\x60|\[([^\]]+)\]\((https?:[^)\s]+)[^)]*\)|(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])|(?<![\w_])_([^_\s][^_]*?)_(?![\w_])`, "g", (m, b) => (m[6] != null ? !/[\w*]$/.test(b) : m[7] == null || !/\w$/.test(b)));
  let at = 0;
  for (let m; (m = re.exec(s));) {
    if (m.index > at) out.push({ t: s.slice(at, m.index) });
    out.push(m[1] || m[2] ? { t: m[1] || m[2], b: 1 } : m[3] ? { t: m[3], c: 1 } : m[4] ? { t: m[4], href: m[5] } : { t: m[6] || m[7], i: 1 });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push({ t: s.slice(at) });
  return out;
}
const lineText = (b) => String(b.raw ?? b.text ?? "").replace(/^\s*(?:#{1,6}\s+|[-*•·▪◦–]\s+|\d{1,3}[.)]\s+)/, "").replace(/^\s*(?:(?:[-*•]|\d+[.)])\s*)?(?:\[[ xX]?\]|[☐☑□▢])\s*/u, "").trim();
/** Any marked text as a Word file. parts: a whole chat instead, [{ who, mine, md }]: each turn under the name of who said
 * it, the person's own words in a box */
export function docxOf(title, md, parts = null) {
  const r = (x, more = "") => `<w:r><w:rPr>${x.b ? "<w:b/>" : ""}${x.i ? "<w:i/>" : ""}${x.c ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="20"/>' : ""}${more}</w:rPr><w:t xml:space="preserve">${xml(x.t)}</w:t></w:r>`;
  const BOX = `<w:pBdr>${["top", "left", "bottom", "right"].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="6" w:color="F3E3CC"/>`).join("")}</w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="FBF3E6"/>`;
  const para = (s, style = "", ind = 0, lead = "", box = "") => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${box}${ind ? `<w:ind w:left="${ind}" w:hanging="${lead ? 320 : 0}"/>` : ""}</w:pPr>${lead ? `<w:r><w:t xml:space="preserve">${xml(lead)}</w:t></w:r><w:r><w:tab/></w:r>` : ""}${runs(s).map((x) => r(x)).join("")}</w:p>`;
  const b = parts ? [] : blocks(md), body = [], first = b[0];
  if (title && !(first && first.type === "head" && flat(first.text) === title)) body.push(para(title, "Title"));
  const put = (x) => {
    if (x.type === "head") body.push(para(lineText(x).replace(/^\*\*(.*?)\*\*:?\s*$/, "$1"), x.level <= 2 && !parts ? "Heading1" : "Heading2"));
    else if (x.type === "item") body.push(para(lineText(x), "", x.deep ? 1000 : 500, x.n ? `${x.n}.` : "•"));
    else if (x.type === "check") body.push(para(lineText(x), "", 500, x.done ? "☑" : "☐"));
    else if (x.type === "text") body.push(para(x.text));
    else if (x.type === "code") for (const l of x.text.split("\n")) body.push(`<w:p><w:pPr><w:spacing w:after="0"/></w:pPr>${r({ t: l, c: 1 })}</w:p>`);
    else if (x.type === "table") body.push(`<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((k) => `<w:${k} w:val="single" w:sz="4" w:color="CCB9A0"/>`).join("")}</w:tblBorders></w:tblPr><w:tblGrid>${x.head.map(() => `<w:gridCol w:w="${Math.floor(9640 / x.head.length)}"/>`).join("")}</w:tblGrid>${[x.head, ...x.rows].map((row, i) => `<w:tr>${x.head.map((_, k) => `<w:tc><w:tcPr>${i ? "" : '<w:shd w:val="clear" w:fill="FDE8D0"/>'}</w:tcPr><w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${r({ t: row[k] ?? "", b: !i })}</w:p></w:tc>`).join("")}</w:tr>`).join("")}</w:tbl><w:p/>`);
  };
  b.forEach(put);
  for (const p of parts || []) {
    body.push(para(p.who, "Who"));
    if (p.mine) for (const l of String(p.md).split("\n").filter((s) => s.trim())) body.push(para(l.trim(), "", 0, "", BOX));
    else blocks(p.md).forEach(put);
  }
  const st = (id, name, size, more = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/>${more}</w:pPr><w:rPr><w:b/><w:sz w:val="${size}"/></w:rPr></w:style>`;
  return zip({
    "[Content_Types].xml": `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`,
    "_rels/.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/_rels/document.xml.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "word/styles.xml": `${X}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="23"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${st("Title", "Title", 44)}${st("Heading1", "heading 1", 32)}${st("Heading2", "heading 2", 26)}<w:style w:type="paragraph" w:styleId="Who"><w:name w:val="Who"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="100"/></w:pPr><w:rPr><w:b/><w:color w:val="9C4F12"/><w:sz w:val="21"/></w:rPr></w:style></w:styles>`,
    "word/document.xml": `${X}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join("")}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300"/></w:sectPr></w:body></w:document>`,
  });
}

/** A whole chat as Markdown: { title, app, turns: [{ mine, md }] } */
export const chatMd = (c) => `# ${one(c.title)}\n\n${c.turns.map((t) => `**${t.mine ? "You" : c.app}**\n\n${(t.mine ? String(t.md).split("\n").map((l) => `> ${l}`.trimEnd()).join("\n") : String(t.md)).trim()}`).join("\n\n---\n\n")}\n`;

// ------------------------------------------------------------ marked text on the page, safely
const inline = (s) => runs(s).map((x) => { const t = esc(x.t); return x.b ? `<b>${t}</b>` : x.i ? `<i>${t}</i>` : x.c ? `<code>${t}</code>` : x.href ? `<a href="${esc(x.href)}" target="_blank" rel="noopener noreferrer nofollow">${t}</a>` : t; }).join("");
/** Marked text as HTML; everything in it is escaped first, so an answer can never run anything on the page */
export function htmlOf(md) {
  let out = "", list = null;
  const close = () => { if (list) { out += `</${list}>`; list = null; } };
  for (const b of blocks(md)) {
    if (b.type === "item") { const t = b.n ? "ol" : "ul"; if (list !== t) { close(); list = t; out += t === "ol" ? `<ol start="${b.n}">` : "<ul>"; } out += `<li${b.deep ? ' class="deep"' : ""}>${inline(lineText(b))}</li>`; continue; }
    close();
    if (b.type === "head") out += `<h4>${inline(lineText(b).replace(/^\*\*(.*?)\*\*:?\s*$/, "$1"))}</h4>`;
    else if (b.type === "text") out += /^>\s?/.test(b.text) ? `<blockquote>${inline(b.text.replace(/^>\s?/, ""))}</blockquote>` : `<p>${inline(b.text)}</p>`;
    else if (b.type === "check") out += `<p class="tick">${b.done ? "☑" : "☐"} ${inline(lineText(b))}</p>`;
    else if (b.type === "code") out += `<pre><code>${esc(b.text)}</code></pre>`;
    else if (b.type === "table") out += `<div class="tw"><table><tr>${b.head.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${b.rows.map((r) => `<tr>${b.head.map((_, k) => `<td>${esc(r[k] ?? "")}</td>`).join("")}</tr>`).join("")}</table></div>`;
    else if (b.type === "rule") out += "<hr>";
  }
  close();
  return out;
}

// ------------------------------------------------------------ letters, code
/** What a letter leaves for the person to fill in: "[Your Name]", "{date}", "<company>" */
export const blanksOf = (t) => [...new Set([...String(t || "").matchAll(/\[([^\][\n]{2,48})\](?!\()|\{([A-Za-z][^{}\n]{1,40})\}|<([A-Z][\w ]{1,30})>/g)].map((m) => m[0]))].filter((x) => !/^\[(?:x|\d+)\]$/i.test(x)).slice(0, 14);
export const fill = (t, values) => Object.entries(values).reduce((s, [k, v]) => (v ? s.split(k).join(v) : s), String(t || ""));
/** The web page a code answer makes, its styles and script put back in; null when there is none */
export function pageOf(files) {
  const is = (re) => files.filter((f) => re.test(f.lang || "") || re.test((f.name || "").split(".").pop() || ""));
  const svg = is(/^svg$/i)[0];
  const html = files.filter((f) => /^html?$/i.test(f.lang || "") || /\.html?$/i.test(f.name || "") || /<!doctype html|<html[\s>]|<body[\s>]/i.test(f.text)).sort((a, b) => b.text.length - a.text.length)[0];
  if (!html) return svg ? svg.text : null;
  let t = html.text;
  const css = is(/^css$/i).map((f) => f.text).join("\n"), js = is(/^(?:js|javascript|mjs)$/i).filter((f) => !/\brequire\(|from ["']react|process\.env|module\.exports/.test(f.text)).map((f) => f.text).join("\n");
  if (css && !/<style[\s>]/i.test(t)) t = /<\/head>/i.test(t) ? t.replace(/<\/head>/i, () => `<style>${css}</style></head>`) : `<style>${css}</style>${t}`;
  if (js && !/<script(?![^>]*\bsrc=)[^>]*>[^<]{40,}/i.test(t)) t = /<\/body>/i.test(t) ? t.replace(/<\/body>/i, () => `<script>${js.replace(/<\/script/gi, "<\\/script")}</script></body>`) : `${t}<script>${js.replace(/<\/script/gi, "<\\/script")}</script>`;
  return t;
}
const EXT = { javascript: "js", js: "js", jsx: "jsx", typescript: "ts", ts: "ts", tsx: "tsx", python: "py", py: "py", html: "html", css: "css", sql: "sql", bash: "sh", sh: "sh", shell: "sh", powershell: "ps1", json: "json", yaml: "yml", yml: "yml", cpp: "cpp", "c++": "cpp", c: "c", csharp: "cs", cs: "cs", java: "java", php: "php", go: "go", rust: "rs", r: "R", vba: "bas", lua: "lua", kotlin: "kt", swift: "swift", dart: "dart", ruby: "rb", latex: "tex", tex: "tex", svg: "svg", xml: "xml", markdown: "md", md: "md", csv: "csv" };
export const extOf = (lang) => EXT[String(lang || "").toLowerCase()] || "txt";
export const fileName = (title, ext) => `${[...one(title).replace(/[^\p{L}\p{N}\p{M} _'’&,()+.-]+/gu, " ").replace(/\s+/g, " ")].slice(0, 60).join("").replace(/^[.\s]+|[.\s]+$/g, "") || "From RAMen Shelf"}.${ext}`;

// ------------------------------------------------------------ HTML back to marked text
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", deg: "°", times: "×", frac12: "½", frac14: "¼", frac34: "¾", eacute: "é", bull: "•" };
const text = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => { if (e[0] !== "#") return ENT[e.toLowerCase()] ?? m; const n = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m; });
/** Headings, lists, tables, bold and code blocks come back as marks, so a pasted answer (or Gemini's export, which is
 * HTML) reads like the answer it was. Works on the text alone: nothing in it is ever run. */
export function mdOf(html) {
  let out = "", pre = 0, skip = 0, row = null, cell = null, rows = 0;
  const lists = [], add = (s) => { if (cell != null) cell += s; else out += s; }, nl = (n = 1) => { if (cell != null) { if (cell && !/\s$/.test(cell)) cell += " "; return; } const have = /\n*$/.exec(out)[0].length; if (out) out += "\n".repeat(Math.max(0, n - have)); };
  for (const m of String(html || "").replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z][a-z0-9-]*)([^>]*)>|([^<]+|<)/gi)) {
    if (m[4] != null) { if (skip) continue; const s = text(m[4]); if (pre) add(s); else { const t = s.replace(/[ \t\r\n]+/g, " "); if (t !== " " || (cell ?? out).match(/\S$/)) add((cell ?? out).match(/(?:^|\s)$/) ? t.replace(/^ /, "") : t); } continue; }
    const end = !!m[1], tag = m[2].toLowerCase();
    if (/^(?:script|style|svg|button|head|title|template)$/.test(tag)) { skip = Math.max(0, skip + (end ? -1 : /\/\s*$/.test(m[3]) ? 0 : 1)); continue; }
    if (skip) continue;
    if (/^h[1-6]$/.test(tag)) { nl(2); if (!end) add(`${"#".repeat(+tag[1])} `); }
    else if (tag === "strong" || tag === "b") { if (!pre && !(m[3] || "").includes("font-weight:normal")) { if (end) { const s = cell ?? out, t = s.replace(/\s+$/, ""), sp = s.length - t.length; if (/\*\*$/.test(t)) { if (cell != null) cell = t.slice(0, -2); else out = t.slice(0, -2); } else { if (cell != null) cell = `${t}**${sp ? " " : ""}`; else out = `${t}**${sp ? " " : ""}`; } } else add("**"); } }
    else if (tag === "input") { if (!end && /type=["']?checkbox/i.test(m[3])) add(/\bchecked\b/i.test(m[3]) ? "[x] " : "[ ] "); }
    else if (tag === "br") pre ? add("\n") : cell != null ? add("<br>") : nl(1);          // a line break in a cell is written as the AIs write it
    else if (tag === "pre") { nl(2); if (end) { pre = 0; out = out.replace(/\n*$/, "\n```\n\n"); } else { pre = 1; const l = /(?:language-|lang[=:-]["']?)([\w+#-]+)/i.exec(m[3]); out += `\`\`\`${l ? l[1] : ""}\n`; } }
    else if (tag === "code") { if (!pre) add("`"); else if (!end) { const l = /language-([\w+#-]+)/i.exec(m[3]); if (l && /```\n?$/.test(out)) out = out.replace(/```\n?$/, `\`\`\`${l[1]}\n`); } }
    else if (tag === "ul" || tag === "ol") { if (end) { lists.pop(); if (!lists.length) nl(2); } else { lists.push({ ol: tag === "ol", n: +((/start=["']?(\d+)/i.exec(m[3]) || [])[1] || 1) }); nl(1); } }
    else if (tag === "li") { if (!end) { const l = lists[lists.length - 1] || { ol: false }; nl(1); add(`${"  ".repeat(Math.max(0, lists.length - 1))}${l.ol ? `${l.n++}. ` : "- "}`); } }
    else if (tag === "table") { if (end) nl(2); else { nl(2); rows = 0; } }
    else if (tag === "tr") { if (!end) row = []; else if (row) { if (row.length) { out += `| ${row.join(" | ")} |\n`; if (++rows === 1) out += `|${row.map(() => "---").join("|")}|\n`; } row = null; } }
    else if (tag === "td" || tag === "th") { if (!end) cell = ""; else if (row) { row.push(one(cell).replace(/\|/g, "\\|")); cell = null; } }
    else if (tag === "hr") { nl(2); out += "---\n\n"; }
    else if (tag === "p" || tag === "div" || tag === "blockquote" || tag === "section" || tag === "article") { if (!(lists.length && /(?:^|\n)\s*(?:-|\d+\.) $/.test(out))) nl(lists.length ? 1 : tag === "p" || tag === "blockquote" ? 2 : 1); }
  }
  return out.replace(/\n{3,}/g, "\n\n").replace(/[ \t]+\n/g, "\n").replace(/\*\*([ \t]*)\*\*/g, "$1").trim();
}
