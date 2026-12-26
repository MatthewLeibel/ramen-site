// A plan, a trip, a timetable or a list of dates as a calendar: every day on its date, every line with an hour at that hour.
// The file is the kind every calendar opens (.ics; ../shelf/tools.js writes it).

import { behind } from "../shelf/older.js";
import { datesOf, realDate, addDays, hoursOf, icsFile, weekdayOf } from "../shelf/tools.js";
import { fromPaste } from "../shelf/paste.js";
const MARKS = behind(String.raw`\*\*|__|(?<![\p{L}\d])[*_](?=\S)|(?<=\S)[*_](?![\p{L}\d])|\x60`, "gu", (m, b, a) => m[0].length > 1 || m[0] === "\x60" || (/^\S/.test(a) && !/[\p{L}\d]$/u.test(b)) || (/\S$/.test(b) && !/^[\p{L}\d]/u.test(a)));
const OCLOCK = behind(String.raw`(?<![:\d])(\d{1,2})\s*(?:uhr|h)\b`, "gi"), TILL = behind(String.raw`until|bis|à|(?<=\d\s)a(?=\s\d)`, "gi", (m, b) => !/^a$/i.test(m[0]) || /\d\s$/.test(b));

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), bare = (s) => one(s.replace(MARKS, "").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/^<br\s*\/?>|<br\s*\/?>$/gi, ""));
const WEEKDAY = "(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?|lunes|martes|miércoles|jueves|viernes|sábados?|domingos?|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|segunda|terça|quarta|quinta|sexta|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica";
const DAY = new RegExp(`^(?:(?:days?|weeks?|week-?ends?|months?|días?|dias?|semanas?|mes(?:es)?|mês|tage?|wochen?|monate?|jours?|semaines?|mois|giorn[oi]|settiman[ae]|mes[ei])\\s*(?:\\d+|one|two|three|four|five|six|seven)(?:\\s*(?:-|–|to|&|and)\\s*\\d+)?|(?:${WEEKDAY})(?![\\p{L}]))`, "iu");
// a stretch of months, by number or by name: "Month 2", "Months 1-3 (January to March)", "January", "March 2027", "April–June"
const COUNT = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], much = (s) => COUNT.indexOf(s.toLowerCase()) + 1 || +s, TO = "\\s*(?:-|–|—|/|to|&|and|bis|und|à|et|y|e|a)\\s*";
const NTHMONTH = new RegExp(`^(?:months?|mes(?:es)?|mês|monate?|mois|mes[ei])\\s*(\\d{1,2}|${COUNT.join("|")})(?:${TO}(\\d{1,2}))?(?![\\p{L}\\d])`, "iu"), MNAME = "(\\p{L}{3,10})\\.?(?:\\s+(?:de\\s+)?(20\\d\\d))?", STOP = "(?=\\s*(?:$|[:：(]|\\s[–—-]\\s))", TWOMONTHS = new RegExp(`^${MNAME}${TO}${MNAME}${STOP}`, "iu"), ONEMONTH = new RegExp(`^${MNAME}${STOP}`, "iu");
const PART = /^(?:phase|stage|part|block|quarter|q|fase|etapa|bloque|bloco|teil|quartal|étape|trimestre)\s*\d{1,2}\s*\(([^()]{3,40})\)(?=\s*(?:$|[:：]|\s[–—-]\s))/iu;          // "Phase 1 (Weeks 1-4): Foundations", "Q1 (January–March)"
let byName = false;          // names of months count where a text has two of them: a lone "November: the first round" is a headline
/** -> { no, from, len }: which month of the plan it is or its first day in the calendar, and how many months; null for anything else */
function monthOf(t, near = new Date(), sure = byName) {
  const part = PART.exec(t); if (part) return monthOf(part[1].trim(), near, true);
  let m = NTHMONTH.exec(t); if (m) { const no = much(m[1]), by = /\(([^()]+)\)/.exec(t), named = by && monthOf(by[1].trim(), near, true); return { no, from: named && !named.no ? named.from : null, len: named && !named.no ? named.len : m[2] ? Math.max(1, m[2] - no + 1) : 1 }; }
  if (!sure) return null; const first = (name, year, from) => realDate(`1 ${name}${year ? ` ${year}` : ""}`, from); m = TWOMONTHS.exec(t);
  if (m) { const a = first(m[1], m[2] || m[4], near), b = a && first(m[3], m[4], a.from); if (b) return { no: 0, from: a.from, len: m[4] ? Math.max(1, apart(a.from, b.from) + 1) : (b.from.getMonth() - a.from.getMonth() + 12) % 12 + 1 }; }
  m = ONEMONTH.exec(t); const a = m && first(m[1], m[2], near); return a ? { no: 0, from: a.from, len: 1 } : null;
}
// days inside weeks: "Week 1 Monday", "Mon/Wed/Fri", "Monday to Friday", "Weekend", "Day 1 (Monday)", and weekdays under a heading "Weeks 1–2: Go further"
const WEEKN = `(?:weeks?|semanas?|wochen?|semaines?|settiman[ae])\\s*(\\d{1,2}|${COUNT.join("|")})`, WEND = "(?:weekdays|week-?ends?|wochenende|fin(?:es)? de semana|fi(?:m|ns) de semana|fine settimana)", DAYN = "(?:days?|días?|dias?|tage?|jours?|giorn[oi])\\s*\\d{1,2}", ONE = `(?:(?:${WEEKDAY})(?:-feira)?|${WEND}|${DAYN})(?![\\p{L}\\d])`;
const AND = "\\s*(?:,\\s*(?:(?:and|y|e|und|et)\\s+)?|/|&|\\+)\\s*|\\s+(?:and|y|e|und|et)\\s+", UPTO = "\\s*[–—-]\\s*|\\s+(?:to|through|thru|bis|à|au|a|al)\\s+", ENDS = "(?=\\s*(?:$|[:：(|]|[–—-]\\s))";
const WEEKHEAD = new RegExp(`^${WEEKN}(?:${TO}(\\d{1,2}|${COUNT.join("|")}))?(?:\\s*\\(([^()]+)\\))?$`, "iu"), LISTED = new RegExp(`^(?:(${WEEKN}),\\s*)?(${ONE}(?:(?:${AND}|${UPTO})${ONE})*)${ENDS}`, "iu"), BOTH = new RegExp(`^(${DAYN})\\s*\\((${WEEKDAY})(?:-feira)?\\)${ENDS}`, "iu"), ENDED = new RegExp(`^${WEND}${ENDS}`, "iu");
const WEEKFIRST = new RegExp(`^(${WEEKN})\\s*(?:[,:|/·–—-]\\s*|\\(\\s*)?(${ONE})\\)?`, "iu"), DAYFIRST = new RegExp(`^(${ONE})\\s*(?:[,|/·–—-]\\s*|\\(\\s*|of\\s+)?(${WEEKN})(?!\\d)\\)?${ENDS}`, "iu"), NUMBERED = new RegExp(`^(${DAYN})\\s*(?:[,:|/·–—-]\\s*)((?:${WEEKDAY})(?:-feira)?(?!\\p{L}))${ENDS}`, "iu");
const SWAPPED = new RegExp(`^((?:${WEEKDAY})(?:-feira)?(?!\\p{L}))\\s*(?:[,|/·–—-]\\s*|\\(\\s*)(${DAYN})\\)?${ENDS}`, "iu"), NAMED = new RegExp(`^((?:post|beitrag|publicación|session|sesión|workout|training|entreno|lesson|class|e-?mail|video|reel|story)\\s*#?\\d{1,2})\\s*(?:[–—:,|-]\\s*|\\(\\s*)((?:${WEEKDAY})(?:-feira)?(?!\\p{L}))\\)?${ENDS}\\s*[:：–—|-]?\\s*(.*)$`, "iu");
/** "Week 1 – Monday: Tip", "Monday (Week 1): Tip" -> "Week 1, Monday: Tip"; "Day 1 – Monday: Push", "Monday – Day 1: Push" -> "Day 1 (Monday): Push"; "Post 1 – Monday: Hello" -> "Monday: Hello" */
const joined = (t) => { const n = t && NAMED.exec(t); if (n) return `${n[2]}: ${n[3] || n[1]}`; const s = t && SWAPPED.exec(t); if (s) return `${s[2]} (${s[1]})${t.slice(s[0].length)}`; return ofWeek(t); }, ofWeek = (t) => { let m = WEEKFIRST.exec(t); if (m) return `${m[1]}, ${m[3]}${t.slice(m[0].length)}`; m = DAYFIRST.exec(t); if (m) return `${m[2]}, ${m[1]}${t.slice(m[0].length)}`; m = NUMBERED.exec(t); return m ? `${m[1]} (${m[2]})${t.slice(m[0].length)}` : t; };
let withEnds = false;          // "Weekend: rest" is a day where the text has weekdays or weeks, too
/** "Mon, Wed & Fri" -> three of them, "Monday to Friday" -> Monday and five days, "Weekend" -> Saturday and two days: [{ day, span }] */
function daysIn(list) {
  const out = [], found = [...list.matchAll(new RegExp(ONE, "giu"))], gaps = found.map((m, i) => (i ? list.slice(found[i - 1].index + found[i - 1][0].length, m.index) : "")), three = found.length > 2 && gaps.slice(1).every((g) => /^\s*[–—-]\s*$/.test(g));          // "Mon-Wed-Fri" is three days
  found.forEach((m, i) => {
    const last = out[out.length - 1], to = i && !three && new RegExp(`^(?:${UPTO})$`, "iu").test(gaps[i]) && !/\d/.test(m[0] + last.day) && weekdayOf(m[0]) >= 0 && weekdayOf(last.day) >= 0;
    if (to) { last.span = (weekdayOf(m[0]) - weekdayOf(last.day) + 7) % 7 + 1; last.say = list.slice(last.at, m.index + m[0].length); }
    else out.push(/^weekdays/i.test(m[0]) ? { day: "Monday", say: m[0], span: 5 } : new RegExp(`^${WEND}`, "iu").test(m[0]) ? { day: "Saturday", say: m[0], span: 2 } : { day: m[0], span: 0, at: m.index });
  });
  return out;
}
/** Every entry on its own day. own: the name its date is counted with; span: how many days it lasts */
function inWeeks(out) {
  const kid = (d, from = 0, to = 0) => { if (!d || realDate(d.name)) return null; const m = LISTED.exec(d.name), w = m && m[1] ? much(m[2]) : 0; return m && m[0] === d.name && (!w || (w >= from && w <= to)) ? daysIn(m[3]).map((x) => ({ ...x, w })) : null; }, nth = (d) => +(/\d+/.exec(d.day) || [0])[0], all = [], first = [];
  let weeks = false, split = false, last = 0;
  const put = (d, week, days, label) => { for (const x of days) { all.push({ ...d, lines: d.lines.slice(), name: label ? `${label}, ${x.say || x.day}` : x.say || x.day, own: week ? `Week ${week}, ${x.day}` : x.day, span: x.span, week }); first.push(x.day); } };
  for (let i = 0; i < out.length; i++) {
    const d = out[i], h = WEEKHEAD.exec(d.name), one = LISTED.exec(d.name), both = BOTH.exec(d.name);
    if (one && one[0] === d.name && one[1]) { weeks = true; put(d, much(one[2]), daysIn(one[3]), one[1]); continue; }          // "Week 1, Monday"
    if (both && both[0] === d.name) { all.push({ ...d, own: both[2] }); first.push(both[2]); continue; }
    const from = h ? much(h[1]) : 0, to = h && h[2] ? much(h[2]) : from, kids = []; if (h) for (let j = i + 1; kid(out[j], from, to); j++) kids.push([out[j], kid(out[j], from, to)]);
    const dated = h && realDate(h[3] || ""), n = kids.length && nth(kids[0][1][0]);          // days that go on counting (Week 2: Day 8) keep their numbers
    if (kids.length && to - from < 13 && to >= from && !(n > 7 || (n && from > 1 && n === last + 1) || (dated && to > from))) {
      weeks = true; const intro = [...(d.title ? [{ text: d.title }] : []), ...d.lines.filter((l) => !l.from)].map((l) => ({ ...l, head: true }));
      for (let w = from; w <= to; w++) kids.forEach(([k, days], q) => { if (days[0].w && days[0].w !== w) return; const at = all.length; put(k, w, days, d.name.replace(/\s*\(.*$/, "").replace(/(\s*)(\d{1,2})\s*(?:-|–|—|to|&|and|bis|und|à|et|y|e|a)\s*\d{1,2}$/iu, (_, s) => `${s}${w}`).replace(/^weeks/i, (x) => x.slice(0, -1))); if (dated) for (const x of all.slice(at)) { const day = addDays(dated.from, /\d/.test(x.own.slice(7)) ? nth({ day: x.own.slice(7) }) - 1 : (weekdayOf(x.own.replace(/^Week \d+, /, "")) - dated.from.getDay() + 7) % 7); x.own = iso(day); x.week = 0; } if (!q && w === from) all[at].lines.unshift(...intro); });
      last = nth(kids[kids.length - 1][1].slice(-1)[0]); i += kids.length; continue;
    }
    if (kids.length && n && from === to && !dated) { const intro = [...(d.title ? [{ text: d.title }] : []), ...d.lines.filter((l) => !l.from)].map((l) => ({ ...l, head: true })); kids.forEach(([k, days], q) => { const at = all.length; put(k, 0, days); if (!q) all[at].lines.unshift(...intro); }); last = nth(kids[kids.length - 1][1].slice(-1)[0]); i += kids.length; continue; }
    const own = kid(d); if (own) { last = nth(own[own.length - 1]); if (own.length > 1 || own[0].span) split = true; put(d, 0, own); } else { all.push(d); first.push(""); }
  }
  if (!weeks && split && all.every((d) => d.own) && !first.some((x) => /\d/.test(x)) && new Set(first.map(weekdayOf)).size === first.length) for (const d of all) { d.own = `Week 1, ${d.own}`; d.week = 1; }          // one week: "Mon/Wed/Fri: strength", "Tue/Thu: cardio"
  const zero = weekdayOf(first[0]) === 0 ? 0 : 1, place = (d) => (d.week ? d.week * 7 + (/\d/.test(d.own.replace(/^Week \d+, /, "")) ? nth({ day: d.own.replace(/^Week \d+, /, "") }) - 1 : (weekdayOf(d.own.replace(/^Week \d+, /, "")) - zero + 7) % 7) : -1);
  return all.every((d) => d.week) ? all.map((d, i) => [d, i]).sort((a, b) => place(a[0]) - place(b[0]) || a[1] - b[1]).map(([d]) => d) : all;
}
const addMonths = (d, n) => { const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0); return new Date(last.getFullYear(), last.getMonth(), Math.min(d.getDate(), last.getDate())); }, apart = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(), daysFrom = (a, b) => Math.round((b - a) / 864e5);
const isDay = (t) => DAY.test(t) || (withEnds && ENDED.test(t)) || !!realDate(t) || !!monthOf(t) || !!(PART.exec(t) && DAY.test(PART.exec(t)[1].trim()));
/** When each day of the plan falls: what datesOf says, and months as real months of the calendar */
function whenOf(days, start) {
  if (days.some((d) => d.same)) { const list = whenOf(days.filter((d) => !d.same), start); let k = -1; return days.map((d) => list[d.same ? k : ++k]); }
  const spans = (list, d) => list.map((w, i) => (d[i].span ? { ...w, days: d[i].span } : w)); if (!days.some((d) => d.month || d.in)) return spans(datesOf(days.map((d) => ({ name: d.own || d.name })), start), days); const zero = days.map((d) => d.month || d.in).find((m) => m && m.from), first = days.find((d) => d.month || d.in), base = (m) => addMonths(start, m.from && zero ? apart((first.month || first.in).from || zero.from, m.from) : m.no - ((first.month || first.in).no || 1)), out = [];
  for (let i = 0; i < days.length;) {
    const d = days[i]; if (d.month) { const from = base(d.month); out.push({ from, days: daysFrom(from, addMonths(from, d.month.len)) }); i++; continue; }
    let j = i; while (j < days.length && !days[j].month && days[j].in === d.in) j++; const group = days.slice(i, j).map((x) => ({ name: x.own || x.name }));
    out.push(...datesOf(group, d.in ? (d.in.from ? base(d.in) : addDays(start, d.in.week * 7)) : start)); i = j;
  }
  return out;
}
/** "Day 2 (Jan 6): Belém" -> ["Day 2 (Jan 6)", "Belém"] */
function halves(t) {
  const w = LISTED.exec(t) || BOTH.exec(t); if (w && (/^\p{L}+\s*\S+,|\(/u.test(w[0]) || daysIn(w[0]).length > 1 || (daysIn(w[0])[0] || {}).span)) return [w[0], t.slice(w[0].length).replace(/^\s*(?:[:：|]|[–—-](?=\s))?\s*/, "")];
  const open = /^([^()]{2,30}\([^()]{1,40}\))\s*(?:[:：|]\s*|[–—-]\s+)?(.*)$/.exec(t); if (open && isDay(open[1]) && /\s[–—-]\s/.test(open[1])) return [open[1], open[2]];
  const m = /^(.{2,46}?)(?:\s*[:：]\s+|\s+[–—-]\s+|\s*\|\s*)(\S.*)$/.exec(t); if (m && isDay(m[1]) && !/\d$/.test(m[1] + m[2][0]) ) return [m[1], m[2]];
  const d = DAY.exec(t); return m && isDay(m[1]) ? [m[1], m[2]] : d && !realDate(t) && t.length > d[0].length + 1 && /^[\s,(]/.test(t.slice(d[0].length)) ? [d[0], t.slice(d[0].length).replace(/^[\s,]+/, "")] : [t.replace(/[:：]$/, ""), ""];
}
const HOUR = "\\d{1,2}(?::\\d{2}|\\.\\d{2}(?=\\s*(?:uhr|-|–)))?\\s*(?:[ap]\\.?m\\.?|uhr|h(?=\\s|$))?", SPAN = `${HOUR}(?:\\s*(?:-|–|—|to|until|bis|à|a)\\s*${HOUR})?`;
const clock = (s) => { const h = hoursOf(s.replace(/(\d)\.(\d{2})/g, "$1:$2").replace(OCLOCK, "$1:00").replace(/\s*uhr\b/gi, "").replace(TILL, "-")); return h && h.from[0] < 24 && h.from[1] < 60 ? h : null; };
/** A line of a day: its hour, if it names one at its start, in brackets or after "at", and its words */
const STARTS = new RegExp(`^(?:at\\s+|from\\s+)?(${SPAN})\\s*(?:[:–—|,-]\\s*)?(?=\\S)(.+)$`, "i");
export function lineOf(t) {
  t = bare(t); let m = STARTS.exec(t), h = m && clock(m[1].trim()); if (h) return { ...h, time: m[1].trim(), text: m[2].replace(/^[:–—|-]\s*/, "") };
  m = new RegExp(`\\s*(?:[(\\[]\\s*(${SPAN})\\s*[)\\]]|[,:–—-]?\\s*(?:\\bat|\\bfrom|@|\\bum|\\bvon|\\ba las|\\bà)\\s+(${SPAN})(?![\\d:/%]|\\s*(?:minutes?|mins?|hours?|people|x\\b)))`, "i").exec(t); h = m && clock((m[1] || m[2]).trim()); if (h && t.length > m[0].length) return { ...h, time: (m[1] || m[2]).trim(), text: one(t.slice(0, m.index) + t.slice(m.index + m[0].length)).replace(/\s*[:,–—-]$/, "") };
  m = new RegExp(`^(.*\\S)\\s*[,:–—-]?\\s+(${SPAN})$`, "i").exec(t); h = m && !/\b(?:by|until|till|before|bis)$/i.test(m[1]) && clock(m[2].trim()); if (h) return { ...h, time: m[2].trim(), text: m[1].replace(/\s*[:,–—-]$/, "") };
  return { text: t };
}
const cells = (l) => l.trim().replace(/^\||\|$/g, "").replace(/\\\|/g, "\\\u0001").split("|").map((c) => bare(c.replace(/\u0001/g, "|"))), rule = (l) => /^[\s|:-]*-{2,}[\s|:-]*$/.test(l) && /\|/.test(l);
const MEAL = /^(?:breakfast|brunch|lunch|dinner|supper|snacks?|desayuno|almuerzo|comida|cena|merienda|fr[üu]hstück|mittag|abend|petit|déjeuner|dîner|café|almoço|jantar|colazione|pranzo|morning|midday|noon|afternoon|evening|night|mañana|tarde|noche|vormittag|nachmittag|matin|après|soir|manhã|noite|mattina|pomeriggio|sera)/i;
/** A table: a column with the days, or a timetable with a column for each day */
function fromTable(head, rows) {
  const named = head.map((h, k) => k && (isDay(h) || false)), days = [];
  const grid = head.map((h, k) => (k && (new RegExp(`(?:^|\\s)((?:${WEEKDAY})(?:-feira)?)$`, "iu").exec(h) || [])[1]) || ""), nos = rows.map((r) => { const m = new RegExp(`^${WEEKN}`, "iu").exec(r[0] || "") || (/^(?:week|semana|woche|semaine|settimana)/iu.test(head[0]) && /^(\d{1,2})$/.exec(r[0] || "")); return m ? much(m[1]) : 0; });
  if (grid.filter(Boolean).length >= 2 && rows.length && nos.every(Boolean)) { rows.forEach((r, i) => head.forEach((_, k) => { if (grid[k] && r[k] && !/^[-–—]$/.test(r[k])) days.push({ name: `Week ${nos[i]}, ${grid[k]}`, title: "", lines: [lineOf(r[k])] }); })); return days; }          // a row for each week, a column for each weekday
  if (named.filter(Boolean).length >= 2) { head.forEach((h, k) => { if (!named[k]) return; const lines = rows.filter((r) => r[k] && !/^[-–—]$/.test(r[k])).map((r) => { const at = clock(r[0]); return at ? { ...at, time: r[0], text: r[k] } : lineOf(`${r[0] ? `${r[0]}: ` : ""}${r[k]}`); }); days.push({ name: h, title: "", lines }); }); return days; }
  const weekish = (h) => /^(?:week|semana|woche|semaine|settimana|kw)(?![\p{L}])/iu.test(h), weekOf = (c, h) => { const m = new RegExp(`^${WEEKN}`, "iu").exec(c) || (weekish(h) && /^(\d{1,2})$/.exec(c)); return m ? much(m[1]) : 0; };
  let col = head.findIndex((h) => /^(?:day|date|when|week(?:day)?|month|tag|datum|wann|woche|monat|día|fecha|cuándo|semana|mes|jour|date|semaine|mois|giorno|data|mese|dia|mês)(?![\p{L}])/iu.test(h)); if (col < 0 || rows.filter((r) => isDay(r[col])).length < rows.length * .5) col = head.findIndex((_, k) => rows.length && rows.filter((r) => isDay(r[k] || "") || /^\d{1,2}$/.test(r[k] || "") && /^(?:day|week|month|tag|woche|monat|día|dia|semana|mes|mês|jour|semaine|mois|giorno|settimana)/i.test(head[k])).length >= rows.length * .6); if (col < 0) return [];
  const share = (k, f) => rows.length && rows.filter((r) => f(r[k] || "")).length >= rows.length * .6; let wcol = head.findIndex((h, k) => share(k, (c) => weekOf(c, h))), dcol = -1;          // a column for the week and one for the day
  if (wcol >= 0) { dcol = head.findIndex((_, k) => k !== wcol && share(k, (c) => realDate(c))); if (dcol < 0) dcol = head.findIndex((h, k) => k !== wcol && share(k, (c) => LISTED.test(c) || (/^(?:day|tag|día|dia|jour|giorno)/iu.test(h) && /^[1-7]$/.test(c)))); if (dcol >= 0) col = dcol; } if (dcol < 0) wcol = -1; let week = 0;
  const hour = head.findIndex((h, k) => k !== wcol && k !== col && (/^(?:time|hours?|start|uhrzeit|zeit|hora|heure|orario|ora)\b/i.test(h) || rows.filter((r) => clock(r[k] || "")).length >= rows.length * .6)), rest = head.map((_, k) => k).filter((k) => k !== col && k !== hour && k !== wcol); if (rest.length > 1 && rows.length > 1 && rows.every((r) => /^(?:#|no\.?|nr\.?|post|beitrag|publicación)?\s*\d{0,3}\.?$/i.test(r[rest[0]] || ""))) rest.shift();          // "Post #: 1, 2, 3" names nothing
  const full = (r) => rest.filter((k) => r[k] && !/^[-–—]$/.test(r[k]));
  const named2 = rest.length > 3 || rest.filter((k) => MEAL.test(head[k])).length > 1 || rows.some((r) => { const w = full(r).map((k) => r[k].toLowerCase()); return new Set(w).size < w.length; });          // "Works | Works": without the names of the columns nobody knows who; then in every row
  const long = rest.length > 1 && (rows.some((r) => full(r).some((k) => r[k].length > 60)) || rest.some((k) => /^(?:caption|copy|hashtags?|texto|leyenda|legenda|beschreibung|légende|didascalia)/iu.test(head[k])));          // captions: the first column names the entry, a short second one too
  const two = rest.length > 2 && !/^(?:caption|copy|text|hashtags?|cta|call|link|notes?|texto|leyenda|legenda|beschreibung|légende|didascalia|notiz)/iu.test(head[rest[1]]) && rows.every((r) => (r[rest[0]] || "").length + (r[rest[1]] || "").length < 76 && (r[rest[1]] || "").length <= 48);
  for (const r of rows) {
    const name = /^\d{1,2}$/.test(r[col]) ? `${/^(?:week|woche|sem|settimana)/i.test(head[col]) ? "Week" : /^(?:mo|mes|mês)/i.test(head[col]) ? "Month" : "Day"} ${r[col]}` : joined(r[col]), words = full(r).map((k) => r[k]); if (wcol >= 0) week = weekOf(r[wcol] || "", head[wcol]) || week;
    const own = wcol >= 0 && week && name && !realDate(name) ? `Week ${week}, ${name}` : "", said = words.map((c, i) => [head[full(r)[i]], c]), at0 = hour >= 0 && clock(r[hour] || "");
    if (long && name && words.length && words[0].length <= 60) {          // a post with its caption: what it is becomes the entry, the rest its description
      const title = two && words.length > 1 && full(r)[1] === rest[1] ? `${words[0]}: ${words[1]}` : words[0], lines = said.slice(title === words[0] ? 1 : 2).map(([h, c]) => ({ text: h ? `${h.replace(/[\s?:]+$/, "")}: ${c}` : c })), prev = days[days.length - 1], key = own || name, same = prev && prev.name === key && !own && !realDate(name) ? { same: true } : {};
      days.push(at0 ? { ...same, name: key, title: "", lines: [{ ...at0, time: r[hour], text: title }, ...lines.map((l) => ({ ...l, head: true }))] } : { ...same, name: key, title, lines }); continue;
    }
    if (own) { if (words.length) days.push({ name: own, title: "", lines: [at0 ? { ...at0, time: r[hour], text: words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : "") } : lineOf(words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : ""))] }); continue; }
    if (name && (!days.length || days[days.length - 1].name !== name)) days.push({ name, title: "", lines: [] });
    if (!days.length || !words.length) continue; const at = hour >= 0 && clock(r[hour] || ""), text = named2 ? full(r).map((k) => (head[k] ? `${head[k].replace(/[\s?:]+$/, "")}: ${r[k]}` : r[k])).join(", ") : words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : ""); days[days.length - 1].lines.push(at ? { ...at, time: r[hour], text } : { ...lineOf(text) });
  }
  return days;
}
const SAYS = /^(?:captions?|(?:post\s+)?copy|hashtags?|leyenda|legenda|légende|bildtext|didascalia)(?![\p{L}])/iu, TAGS = /(?:^|\s)#\p{L}[\p{L}\d_]{2,}/u, POSTAT = /^(?:(?:best|posting|post|suggested|recommended|ideal)\s+)*time(?:\s+to\s+post)?\s*[:：]\s*(.+)$/i;
/** A post for social media: "open from 9 to 5" in its caption is no appointment, "Best time: 9 AM" is when it goes out */
function post(d) {
  const raw = d.lines.map((l) => l.raw || l.text); if (!raw.some((x) => SAYS.test(x) || TAGS.test(x))) return; const at = raw.map((x) => { const m = POSTAT.exec(x); return m && clock(m[1].replace(/\s*\(.*$/, "").trim()); }), k = at.findIndex(Boolean);
  d.lines = d.lines.map((l) => (l.from && l.raw && !(STARTS.exec(l.raw) && clock(STARTS.exec(l.raw)[1].trim())) ? { text: l.raw } : l)); if (k < 0 || !d.title) return;
  const time = POSTAT.exec(raw[k])[1]; d.lines.splice(k, 1); d.lines = [{ ...at[k], time, text: d.title }, ...d.lines.map((l) => ({ ...l, head: true }))]; d.title = "";
}
/** The plan in it: { title, days: [{ name, title, lines: [{ from, to, time, text, head }] }] } */
export function planIn(text) {
  const L = text.replace(/\r/g, "").split("\n"), out = []; let title = "", cur = null, level = 0, fence = false; const loose = [];
  byName = L.flatMap((l) => (/\|/.test(l) ? cells(l) : [bare(l.replace(/^\s*(?:#{1,6}|[-*+•]|\d{1,3}[.)])\s+/, ""))])).filter((c) => c && c.length < 160 && monthOf(c, new Date(), true)).length > 1;
  withEnds = L.some((l) => DAY.test(bare(l.replace(/^\s*(?:#{1,6}|[-*+•]|\d{1,3}[.)])\s+/, "")).replace(/^[^\p{L}\d(]+/u, ""))) || (/^\W*weekdays\b/im.test(text) && /^\W*week-?ends?\b/im.test(text));
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; if (/^\s*```/.test(l)) { fence = !fence; continue; } if (!l.trim() || fence || /^\s*(?:---+|\*\*\*+)\s*$/.test(l)) continue;
    if (/\|/.test(l) && L[i + 1] && rule(L[i + 1])) { const rows = []; let j = i + 2; while (j < L.length && /\|/.test(L[j]) && L[j].trim()) rows.push(cells(L[j++])); const got = fromTable(cells(l), rows); if (got.length) { out.push(...got); cur = null; } else if (cur) rows.forEach((r) => cur.lines.push(lineOf(r.filter(Boolean).join(", ")))); i = j - 1; continue; }
    const h = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/.exec(l), li = /^(\s*)(?:[-*+•▪◦–]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(l), whole = !h && !li && /^\s*(?:\*\*|__)(.+?)(?:\*\*|__)\s*:?\s*$/.exec(l), t = joined(bare(h ? h[2] : li ? li[2] : l).replace(/^[^\p{L}\d(\p{Sc}#@"“„«'‘¿¡]+(?=[\p{L}\d(\p{Sc}#@"“„«'‘¿¡])/u, "")); if (!t) continue;
    const tail = (h || whole) && !isDay(t) && /^(.{2,70}?)\s*[(–—:-]\s*([^()]{3,30}?)\)?$/u.exec(t), after = tail && isDay(tail[2]) && !/\s\S+\s\S+\s/.test(tail[2]);          // "Push day (Monday)"
    const day = after || (t.length < 160 && isDay(t) && !(li && li[1].length > 1)), [name, rest] = after ? [tail[2], tail[1]] : day ? halves(t) : [];
    if (day && (h || whole || name.length < 47 || LISTED.test(name))) { cur = { name, title: rest, lines: [], li: !!li }; level = h ? h[1].length : 7; out.push(cur); continue; }
    if (h || whole) { if (!title && !out.length) title = t.replace(/[:：]$/, ""); if (cur && (whole || h[1].length > level) && !/^(?:notes?|tips?|remember|important|budget|packing|what to|things to)/i.test(t)) cur.lines.push({ head: true, text: t.replace(/[:：]$/, "") }); else cur = null; if (!cur) loose.push({ head: true, text: t.replace(/[:：]$/, "") }); continue; }
    if (cur && cur.li && !li) { cur = null; } const x = lineOf(t); if (x.from) x.raw = t; if (cur) cur.lines.push(x); else { if (!title && !li && !out.length && !x.from && t.length < 60 && !/[.!?:]$/.test(t)) title = t; loose.push(x); }
  }
  // a name with words after it and nothing under it: the words are what happens that day
  for (const d of out) { if (/^\([^()]+\)$/.test(d.title)) d.title = d.title.slice(1, -1); post(d); }
  for (const d of out) if (d.title && !d.lines.length) { d.lines.push(lineOf(d.title)); d.title = ""; } else if (!d.title && /^\(.+\)$/.test(d.name)) d.name = d.name.slice(1, -1);
  if (out.some((d) => monthOf(d.name)) && (out.filter((d) => monthOf(d.name)).length > 1 || NTHMONTH.test(out[0].name))) {
    let over = null, week = 0; const has = (d) => d && !monthOf(d.name), nth = (d) => +(/\d+/.exec(d.name) || [0])[0], again = out.filter((d, i) => i && monthOf(out[i - 1].name) && has(d)).filter((d) => /^\p{L}+\s*1\b/u.test(d.name) || !nth(d)).length > 1;
    for (let i = 0; i < out.length; i++) {
      const d = out[i], m = monthOf(d.name); if (!m) { if (over && again) { d.in = over.at; d.own = d.name; d.name = `${over.name}, ${d.name}`; } continue; }
      if (!has(out[i + 1])) { d.month = m; over = null; continue; } let n = 0; for (let j = i + 1; has(out[j]); j++) n = Math.max(n, /^(?:week|semana|woche|semaine|settimana)/i.test(out[j].name) ? nth(out[j]) : 0);
      over = { name: d.name.replace(/\s*\(.*$/, ""), at: { ...m, week } }; week += Math.max(4, n); d.gone = true; if (d.lines.length) out[i + 1].lines.unshift(...d.lines.filter((l) => !l.from).map((l) => ({ ...l, head: true })));
    }
    for (let i = out.length; i--;) if (out[i].gone) out.splice(i, 1);
    let was = null; for (const m of new Set(out.map((d) => d.month || d.in))) if (m && m.from) { while (was && m.from < was) m.from = addMonths(m.from, 12); was = m.from; }          // October after September is the one that comes next
  }
  if (!out.some((d) => d.month || d.in || monthOf(d.name))) out.splice(0, out.length, ...inWeeks(out));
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
  if (!days.length && loose.filter((x) => x.from).length > 1) days = [{ name: "", title: "", lines: loose.filter((x) => x.head || x.from || !/[.!:]$/.test(x.text)) }];          // one day with its hours
  if (!days.length) { const x = fromPaste(text, "").find((x) => x.days); if (x) { days = x.days.map((d) => ({ name: d.name || "", title: "", lines: d.lines.map((l) => (l.head ? l : { ...(hoursOf(l.time) || {}), time: l.time, text: l.text + (l.sets ? `, ${l.sets} x ${l.reps || ""}` : "") })) })); title = title || x.title; } }
  if (days.length > 1 && days.every((d) => realDate(d.name))) days.sort((a, b) => realDate(a.name).from - realDate(b.name).from);
  if (days.length === 1 && !days[0].lines.length) days = [];
  return { title: title.slice(0, 80) || (days.length > 1 ? "My plan" : days.length && days[0].lines.length === 1 ? days[0].lines[0].text.slice(0, 80) : "My day"), days };
}
/** The first day when the plan does not name one: the next Monday for weeks, that weekday, else the next Saturday */
export function firstDay(days, now = new Date()) {
  const top = days[0] || {}, whole = top.own || top.name || "", name = (PART.exec(whole) || [0, whole])[1].trim(), real = realDate(name, now); if (real) return real.from; const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()); if (!name) return addDays(today, 1);
  const by = (top.month || top.in || {}).from; if (by) return by; if (top.month) return today.getDate() === 1 ? today : new Date(today.getFullYear(), today.getMonth() + 1, 1);
  if (/^week 1, (?:sun|dom|son|dim)/i.test(name)) return addDays(today, 7 - today.getDay()); if (/^(?:week|semana|woche|semaine|settimana)s?\b/i.test(name)) return addDays(today, (8 - today.getDay()) % 7 || 7); if (/^\p{L}+\s*(?:\d|one)/iu.test(name)) return addDays(today, (6 - today.getDay() + 7) % 7 || 7);
  for (let i = 1; i < 8; i++) if (datesOf([{ name }], addDays(today, i))[0].from.getTime() === addDays(today, i).getTime()) return addDays(today, i); return addDays(today, 1);
}
/** What goes into the calendar: a line for each day that has something without an hour, and one for each hour */
export function eventsOf({ title, days }, start) {
  const when = whenOf(days, start);
  return days.flatMap((d, i) => {
    const w = when[i], free = d.lines.filter((l) => !l.head && (!l.from || w.days > 1)), hours = w.days > 1 ? [] : d.lines.filter((l) => l.from), about = d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n");
    const whole = d.title ? { ...w, name: d.title, about } : free.length === 1 ? { ...w, name: free[0].time ? `${free[0].text}, ${free[0].time}` : free[0].text } : free.length || !d.lines.length ? { ...w, name: days.length > 1 && d.name && !realDate(d.name) ? `${title}: ${d.name}` : title, about } : null;
    return [...(whole ? [whole] : []), ...hours.map((l) => ({ from: w.from, at: l.from, to: l.to, name: l.text, ...(hours.length === 1 && d.lines[0] === l && d.lines.length > 1 && d.lines.slice(1).every((x) => x.head) ? { about: d.lines.slice(1).map((x) => x.text).join("\n") } : {}) }))];
  });
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), key = (d) => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(), p2 = (n) => String(n).padStart(2, "0"), iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const say12 = (() => { try { return /[ap]/i.test(new Date(2027, 0, 1, 15).toLocaleTimeString([], { hour: "numeric" })); } catch { return false; } })(), hm = ([h, m]) => (say12 ? `${h % 12 || 12}${m ? `:${p2(m)}` : ""}${h < 12 ? "a" : "p"}` : `${h}:${p2(m)}`);
const firstOfWeek = (() => { try { const l = new Intl.Locale(navigator.language), i = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; return i.firstDay % 7; } catch { return /-(?:US|CA|MX|BR|JP|IN|AU)$/i.test((typeof navigator === "undefined" ? "" : navigator.language) || "") ? 0 : 1; } })();

export default ({ $, inside, calm, save, copy, say, nameOf, turn }) => {
  const el = $(".pl"), input = $("[data-start]"), day = (o) => new Date(2027, 1, o + firstOfWeek).toLocaleDateString(undefined, { weekday: "short" }); let start = null, moved = false, picked = 0, last = null, shown = null;
  input.addEventListener("change", () => { const [y, m, d] = input.value.split("-").map(Number); if (!y) return; start = new Date(y, m - 1, d); moved = true; if (last) { set(last); shown(last, 0); } });
  const months = (h) => { const a = h.when[0].from, z = h.when[h.when.length - 1], b = addDays(z.from, z.days - 1); return Math.min(24, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1); };
  function set(h) { h.when = h.days.length ? whenOf(h.days, start) : [{ from: start, days: 1 }]; if (h.days.some((d) => d.week)) { const by = h.when.map((_, i) => i).sort((a, b) => h.when[a].from - h.when[b].from || a - b); h.days = by.map((i) => h.days[i]); h.when = by.map((i) => h.when[i]); } h.events = h.days.length ? eventsOf(h, start) : []; h.pages = months(h); picked = 0; }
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
        const w = h.when[i], title = d.title || (realDate(d.name) || (weekdayOf(d.name) >= 0 && /^\p{L}+(?:-feira)?$/u.test(d.name)) ? "" : d.name);          // "Mon, Dec 28" says Monday already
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
      const p = planIn(text), start = firstDay(p.days, new Date(2027, 0, 1)), when = whenOf(p.days, start), e = eventsOf(p, start).slice(0, 3), clock = ([h, m]) => new Date(2027, 0, 1, h, m).toLocaleTimeString(undefined, m ? { hour: "numeric", minute: "2-digit" } : { hour: "numeric" }); got.classList.add("leaves"); if (!when.length) return;
      got.innerHTML = e.map((x) => `<div><time><i>${esc(x.from.toLocaleDateString(undefined, { month: "short" }))}</i><b>${x.from.getDate()}</b></time><p dir="auto">${esc(x.name)}<small>${x.at ? esc(`${clock(x.at)}${x.to ? ` – ${clock(x.to)}` : ""}`) : x.days > 1 ? `${x.days} days` : esc(x.from.toLocaleDateString(undefined, { weekday: "long" }))}</small></p></div>`).join("");
    },
  };
  el.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"), d = e.target.closest("[data-i]"); if (g) turn(+g.dataset.go); else if (d) pick(+d.dataset.i.split(" ")[0]); });
  return tool;
};
