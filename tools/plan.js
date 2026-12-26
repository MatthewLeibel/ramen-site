// A plan, a trip, a timetable or a list of dates as a calendar: every day on its date, every line with an hour at that hour.
// The file is the kind every calendar opens (.ics; ../shelf/tools.js writes it).

import { behind } from "../shelf/older.js";
import { datesOf, realDate, addDays, hoursOf, icsFile, weekdayOf, ruleOf } from "../shelf/tools.js";
import { fromPaste } from "../shelf/paste.js";
const MARKS = behind(String.raw`\*\*|__|(?<![\p{L}\d])[*_](?=\S)|(?<=\S)[*_](?![\p{L}\d])|\x60`, "gu", (m, b, a) => m[0].length > 1 || m[0] === "\x60" || (/^\S/.test(a) && !/[\p{L}\d]$/u.test(b)) || (/\S$/.test(b) && !/^[\p{L}\d]/u.test(a)));
const OCLOCK = behind(String.raw`(?<![:\d])(\d{1,2})\s*(?:uhr|h)\b`, "gi"), TILL = behind(String.raw`until|bis|à|(?<=\d\s)a(?=\s\d)`, "gi", (m, b) => !/^a$/i.test(m[0]) || /\d\s$/.test(b));

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), bare = (s) => one(s.replace(MARKS, "").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/^<br\s*\/?>|<br\s*\/?>$/gi, ""));
const WEEKDAY = "(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?s?|lunes|martes|miércoles|jueves|viernes|sábados?|domingos?|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|segunda|terça|quarta|quinta|sexta|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica";
const DAY = new RegExp(`^(?:(?:days?|weeks?|week-?ends?|months?|días?|dias?|semanas?|mes(?:es)?|mês|tage?|wochen?|monate?|jours?|semaines?|mois|giorn[oi]|settiman[ae]|mes[ei])\\s*(?:\\d+|one|two|three|four|five|six|seven)(?:\\s*(?:-|–|to|&|and)\\s*\\d+)?|(?:${WEEKDAY})(?![\\p{L}]))`, "iu");
// a stretch of months, by number or by name: "Month 2", "Months 1-3 (January to March)", "January", "March 2027", "April–June"
const COUNT = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], much = (s) => COUNT.indexOf(s.toLowerCase()) + 1 || +s, TO = "\\s*(?:-|–|—|/|to|&|and|bis|und|à|et|y|e|a)\\s*";
const NTHMONTH = new RegExp(`^(?:months?|mes(?:es)?|mês|monate?|mois|mes[ei])\\s*(\\d{1,2}|${COUNT.join("|")})(?:${TO}(\\d{1,2}))?(?![\\p{L}\\d])`, "iu"), MNAME = "(\\p{L}{3,10})\\.?(?:\\s+(?:de\\s+)?(20\\d\\d))?", STOP = "(?=\\s*(?:$|[:：(]|\\s[–—-]\\s))", TWOMONTHS = new RegExp(`^${MNAME}${TO}${MNAME}${STOP}`, "iu"), ONEMONTH = new RegExp(`^${MNAME}${STOP}`, "iu");
const PART = /^(?:phase|stage|part|block|quarter|q|fase|etapa|bloque|bloco|teil|quartal|étape|trimestre)\s*\d{1,2}(?:,?\s+(?:of\s+)?20\d\d)?\s*\(([^()]{3,40})\)(?=\s*(?:$|[:：]|\s[–—-]\s))/iu;          // "Phase 1 (Weeks 1-4): Foundations", "Q1 (January–March)"
const ORD = ["first", "1st", "second", "2nd", "third", "3rd", "fourth", "4th"], QNAME = `(?:(?:q|quarter|quartal|trimestre)\\s?([1-4])|(${ORD.join("|")})\\s+quarter)(?:,?\\s+(?:of\\s+)?(20\\d\\d))?(?:\\s+(?:goals?|plan|milestones?|targets?|focus|objectives?|priorities|ziele|metas|objetivos|objectifs))?`, QUARTER = new RegExp(`^${QNAME}${STOP}`, "iu");
let NEAR = new Date(), byName = false, byQuarter = false;          // the day it is read; names of months count where a text has two of them: a lone "November: the first round" is a headline
/** -> { no, from, len }: which month of the plan it is or its first day in the calendar, and how many months; null for anything else */
function monthOf(t, near = NEAR, sure = byName) {
  const part = PART.exec(t); if (part) { const y = !/20\d\d/.test(part[1]) && /(20\d\d)\s*\(/.exec(part[0]); return monthOf(part[1].trim() + (y ? ` ${y[1]}` : ""), near, true); }
  const k = byQuarter && QUARTER.exec(t); if (k) { const q = +k[1] || (ORD.indexOf(k[2].toLowerCase()) >> 1) + 1, y = +k[3] || near.getFullYear(), at = (y) => new Date(y, q * 3 - 3, 1); return { no: 0, from: !k[3] && new Date(y, q * 3, 1) <= near ? at(y + 1) : at(y), len: 3 }; }
  let m = NTHMONTH.exec(t); if (m) { const no = much(m[1]), by = /\(([^()]+)\)/.exec(t), named = by && monthOf(by[1].trim(), near, true); return { no, from: named && !named.no ? named.from : null, len: named && !named.no ? named.len : m[2] ? Math.max(1, m[2] - no + 1) : 1 }; }
  if (!sure) return null; const first = (name, year, from) => realDate(`1 ${name}${year ? ` ${year}` : ""}`, from); m = TWOMONTHS.exec(t);
  if (m) { const a = first(m[1], m[2] || m[4], near), b = a && first(m[3], m[4], a.from); if (b) return { no: 0, from: a.from, len: m[4] ? Math.max(1, apart(a.from, b.from) + 1) : (b.from.getMonth() - a.from.getMonth() + 12) % 12 + 1 }; }
  m = ONEMONTH.exec(t); const a = m && first(m[1], m[2], near); return a ? { no: 0, from: a.from, len: 1 } : null;
}
// days inside weeks: "Week 1 Monday", "Mon/Wed/Fri", "Monday to Friday", "Weekend", "Day 1 (Monday)", and weekdays under a heading "Weeks 1–2: Go further"
const WEEKN = `(?:weeks?|semanas?|wochen?|semaines?|settiman[ae])\\s*(\\d{1,2}|${COUNT.join("|")})`, WEND = "(?:weekdays|week-?ends?|wochenende|fin(?:es)? de semana|fi(?:m|ns) de semana|fine settimana)", DAYN = "(?:days?|días?|dias?|tage?|jours?|giorn[oi])\\s*\\d{1,2}", ONE = `(?:(?:${WEEKDAY})(?:-feira)?(?:\\s+(?:morning|afternoon|evening|night)s?)?|${WEND}|${DAYN})(?![\\p{L}\\d])`;
const AND = "\\s*(?:,\\s*(?:(?:and|y|e|und|et)\\s+)?|/|&|\\+)\\s*|\\s+(?:and|y|e|und|et)\\s+", UPTO = "\\s*[–—-]\\s*|\\s+(?:to|through|thru|bis|à|au|a|al)\\s+", ENDS = "(?=\\s*(?:$|[:：(|]|[–—-]\\s))";
const WEEKHEAD = new RegExp(`^${WEEKN}(?:${TO}(\\d{1,2}|${COUNT.join("|")}))?(?:\\s*\\(([^()]+)\\))?$`, "iu"), LISTED = new RegExp(`^(?:(${WEEKN}),\\s*)?(${ONE}(?:(?:${AND}|${UPTO})${ONE})*)${ENDS}`, "iu"), BOTH = new RegExp(`^(${DAYN})\\s*\\((${WEEKDAY})(?:-feira)?\\)${ENDS}`, "iu"), ENDED = new RegExp(`^${WEND}${ENDS}`, "iu");
const WEEKFIRST = new RegExp(`^(${WEEKN})\\s*(?:[,:|/·–—-]\\s*|\\(\\s*)?(${ONE})\\)?`, "iu"), DAYFIRST = new RegExp(`^(${ONE})\\s*(?:[,|/·–—-]\\s*|\\(\\s*|of\\s+)?(${WEEKN})(?!\\d)\\)?${ENDS}`, "iu"), NUMBERED = new RegExp(`^(${DAYN})\\s*(?:[,:|/·–—-]\\s*)((?:${WEEKDAY})(?:-feira)?(?!\\p{L}))${ENDS}`, "iu");
const SWAPPED = new RegExp(`^((?:${WEEKDAY})(?:-feira)?(?!\\p{L}))\\s*(?:[,|/·–—-]\\s*|\\(\\s*)(${DAYN})\\)?${ENDS}`, "iu"), NAMED = new RegExp(`^((?:post|beitrag|publicación|session|sesión|workout|training|entreno|lesson|class|e-?mail|video|reel|story)\\s*#?\\d{1,2})\\s*(?:[–—:,|-]\\s*|\\(\\s*)((?:${WEEKDAY})(?:-feira)?(?!\\p{L}))\\)?${ENDS}\\s*[:：–—|-]?\\s*(.*)$`, "iu");
/** "Week 1 – Monday: Tip", "Monday (Week 1): Tip" -> "Week 1, Monday: Tip"; "Day 1 – Monday: Push", "Monday – Day 1: Push" -> "Day 1 (Monday): Push"; "Post 1 – Monday: Hello" -> "Monday: Hello" */
const joined = (t) => { const own = t && withDate(t); if (own) return own; const n = t && NAMED.exec(t); if (n) return `${n[2]}: ${n[3] || n[1]}`; const s = t && SWAPPED.exec(t); if (s) return `${s[2]} (${s[1]})${t.slice(s[0].length)}`; return ofWeek(t); }, ofWeek = (t) => { let m = WEEKFIRST.exec(t); if (m) return `${m[1]}, ${m[3]}${t.slice(m[0].length)}`; m = DAYFIRST.exec(t); if (m) return `${m[2]}, ${m[1]}${t.slice(m[0].length)}`; m = NUMBERED.exec(t); return m ? `${m[1]} (${m[2]})${t.slice(m[0].length)}` : t; };
const COUNTED = [`(?:${TO}\\d{1,2}(?!\\d))?`, ""].map((to) => new RegExp(`^((?:${WEEKN}|${DAYN})${to}|${QNAME}|(?:phase|stage|part|block|fase|etapa|bloque|bloco|teil|étape)\\s*\\d{1,2})\\s*(?:[:：,|]\\s*|[–—-]\\s+|\\s)(?=[\\p{L}\\d])`, "iu")), SMALL = new RegExp(`^(?:${WEEKN}|${DAYN})`, "iu");
/** "Week 1: January 4–10", "Day 2 – Tuesday, January 5: Old town", "Weeks 1–2: Go further (January 4–17)", "Q1: January–March" -> "Week 1 (January 4–10)", "Day 2 (Tuesday,
 * January 5): Old town", "Weeks 1–2 (January 4–17): Go further", "Q1 (January–March)"; "" for anything else */
function withDate(t, k = 0) {
  const m = COUNTED[k].exec(t); if (!m) return ""; m[1] = m[1].replace(new RegExp(`\\s(${COUNT.join("|")})$`, "iu"), (_, w) => ` ${much(w)}`); const tail = t.slice(m[0].length), end = (s) => { const d = realDate(s, NEAR); if (d) return Math.abs(d.from.getFullYear() - NEAR.getFullYear()) < 3 ? d.end : 0; const q = !SMALL.test(m[1]) && (TWOMONTHS.exec(s) || ONEMONTH.exec(s)); return q && monthOf(q[0], NEAR, true) ? q[0].length : 0; };
  let n = end(tail); if (n && /^\s*(?:$|[:：|,]|[–—-]\s)/.test(tail.slice(n))) { const rest = one(tail.slice(n).replace(/^\s*(?:[:：|,]|[–—-](?=\s))?\s*/, "")); return `${m[1]} (${one(tail.slice(0, n))})${rest ? `: ${rest}` : ""}`; }
  const b = /^([^()]+?)\s*\(([^()]{3,40})\)\s*[:：]?$/u.exec(tail); n = b ? end(b[2].trim()) : 0; return n && n >= b[2].trim().length ? `${m[1]} (${b[2].trim()}): ${b[1].replace(/\s*[:：–—-]$/, "")}` : k ? "" : withDate(t, 1);          // "Day 10 – 12 March" is no range of days
}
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
// what comes again: "Every Friday", "Daily", "Weekly on Sunday", "Mondays and Thursdays", "First Sunday of every month"
const ANYDAY = `(?:${WEEKDAY})(?:-feira)?s?(?!\\p{L})`, DAYLIST = `${ANYDAY}(?:(?:${AND}|${UPTO})${ANYDAY})*`, EACH = "(?:every|each|jede[nrs]?|cada|tod[oa]s?(?:\\s+(?:los|las|os|as))?|chaque|tou(?:s|tes)\\s+les|ogni)", NTHS = ["first", "second", "third", "fourth"], OTHER = `(?:(other|second|2nd|zweiten?|${COUNT.slice(1).join("|")}|\\d{1,2})\\s+)?`;
const NTHOF = ["first|1st|primer[oa]?|erste[nrs]?|premi(?:er|ère)|prim[oa]|primeir[oa]", "second[oa]?|2nd|segund[oa]|zweite[nrs]?|deuxième", "third|3rd|tercer[oa]?|dritte[nrs]?|troisième|terz[oa]|terceir[oa]", "fourth|4th|cuart[oa]|vierte[nrs]?|quatrième|quart[oa]", "last|últim[oa]|letzte[nrs]?|derni(?:er|ère)|ultim[oa]"], nthOf = (s) => { const k = NTHOF.findIndex((w) => new RegExp(`^(?:${w})$`, "iu").test(s)); return k === 4 ? -1 : k + 1; };
const PARTDAY = "(?:\\s+(?:morning|afternoon|evening|night|noon|matin|après-midi|soir|sera|mattina|pomeriggio|(?:por|en)\\s+la\\s+(?:mañana|tarde|noche)|(?:à|de)\\s+(?:noite|tarde|manhã))s?(?!\\p{L}))?";
const NTHDAY = new RegExp(`^(?:(?:on|the|every|each|jede[nrs]?|am|el|le|la|il|o|a|no|na)\\s+)*(${NTHOF.join("|")})\\s+(${ANYDAY})\\s+(?:(?:of|in)\\s+(?:every|each|the|a)\\s+month|im\\s+monat|del?\\s+(?:cada\\s+)?mes|(?:du|de\\s+chaque)\\s+mois|(?:del|di\\s+ogni)\\s+mese|(?:do|de\\s+cada)\\s+mês)(?!\\p{L})`, "iu"), MONTHDAY = [/^(?:(?:every|each)\s+month|monthly)\s*[,(–—-]?\s*(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\)?/i, /^(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\s+of\s+(?:every|each)\s+month/i];
const WEEKLYON = new RegExp(`^(?:${EACH}\\s+(?:week|woche|semana|semaine|settimana)|weekly|wöchentlich|semanal(?:mente)?|(?:once|twice|(?:\\d|two|three|four|five|six)\\s*(?:x|×|times)?)\\s*(?:a|per|/)\\s*week)\\s*[,:(–—-]?\\s*(?:on\\s+|am\\s+)?(${DAYLIST})${PARTDAY}\\)?`, "iu"), EACHDAY = new RegExp(`^${EACH}\\s+${OTHER}(${DAYLIST})${PARTDAY}`, "iu"), PLURAL = /^(?:on\s+)?((?:mon|tues|wednes|thurs|fri|satur|sun)days(?:(?:\s*(?:,|&|\/|\+)\s*(?:and\s+)?|\s+and\s+)(?:mon|tues|wednes|thurs|fri|satur|sun)days)*)(?!\p{L})/iu;
const PARTS_OF = /^(?:on\s+)?(weekdays?|week-?ends?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)(\s+(?:mornings|afternoons|evenings|nights))?(?!\p{L})/iu, ALLWEEK = [1, 2, 3, 4, 5], UNITS = [["DAILY", 1, null, "day|morning|afternoon|evening|night|noon|tag|morgen|abend|nacht|día|mañana|tarde|noche|jour|matin|soir|nuit|giorno|mattina|sera|notte|dia|manhã|noite"], ["WEEKLY", 1, ALLWEEK, "week-?day|work-?\\s?day|school\\s?day"], ["WEEKLY", 1, [6, 0], "week-?end"], ["WEEKLY", 1, null, "week|woche|semana|semaine|settimana"], ["MONTHLY", 1, null, "month|monat|mes|mês|mois|mese"], ["MONTHLY", 3, null, "quarter|quartal|trimestre"], ["YEARLY", 1, null, "year|jahr|año|année|an|anno|ano"]].map(([f, n, on, w]) => [f, n, on, new RegExp(`^${EACH}\\s+${OTHER}(?:${w})(?:s|en?)?(?!\\p{L})`, "iu")]);
const ADVERBS = [["DAILY", 1, "daily|nightly|täglich|diari(?:o|amente)|quotidien(?:nement)?|quotidiano|giornaliero"], ["WEEKLY", 1, "weekly|wöchentlich|semanal(?:mente)?|hebdomadaire|settimanale"], ["WEEKLY", 2, "bi-?weekly|fortnightly"], ["MONTHLY", 1, "monthly|monatlich|mensual(?:mente)?|mensuel(?:lement)?|mensile|mensal(?:mente)?"], ["MONTHLY", 3, "quarterly|seasonal(?:ly)?|vierteljährlich|trimestral(?:mente)?|trimestriel"], ["YEARLY", 1, "yearly|annual(?:ly)?|jährlich|anual(?:mente)?"]].map(([f, n, w]) => [f, n, new RegExp(`^(?:${w})(?!\\p{L})`, "iu")]);
const JOBS = /^\s+(?:tasks?|chores?|habits?|check-?ins?|check-?lists?|clean(?:ing|-?up)?|maintenance|jobs?|duties|rituals?|to-?dos?|actions?|practice|aufgaben|tareas|tâches|attività|tarefas)(?!\p{L})/iu, AFTER = /^\s*(?:$|[:：()|,;.]|[–—-]\s|(?:at|from|@|um|a\s+las?|à|alle|às)\s*\d|\d{1,2}(?::\d\d|\s*[ap]\.?m))/iu;
const WHENCE = /^\s*(?:$|[^\p{L}\s]|(?:after|before|at|in|on|during|with|until|by|when|while|around|first|nach|vor|um|am|beim?|después|antes|al?|con|en|après|avant|dopo|prima|às|ao|depois)(?!\p{L}))/iu, wdays = (list) => [...new Set(daysIn(list.replace(/(di)s(?!\p{L})/gu, "$1")).flatMap((x) => Array.from({ length: x.span || 1 }, (_, k) => (weekdayOf(x.day) + k) % 7)))];
const SINCE = [/^[\s,(]*(?:from|ab|vom|desde(?:\s+el)?|du|dal)\s+(?=[\p{L}\d])/iu, /(?:^|[\s,(])+(?:starting|beginning|à\s+partir\s+du|a\s+partir\s+del?|empezando\s+el)\s+(?:(?:on|from|the)\s+)*(?=[\p{L}\d])/iu], UNTIL = /(?:^|[\s,(])+(until|till|through|thru|bis(?:\s+zum)?|hasta(?:\s+el)?|jusqu['’]au|fino\s+al|até)\s+(?=[\p{L}\d])/iu;
/** What follows "Every Tuesday": "at 6 PM until March 30: class" -> { rest: "at 6 PM: class", until }; "from January 9 to April 24", "starting January 10"; null without such a date */
function bounds(s) {
  let rest = s, since = null, until = null; const out = (m, n) => { rest = rest.slice(0, m.index) + rest.slice(m.index + m[0].length + n).replace(/^\s*\)/, ""); };
  for (const re of SINCE) { const m = !since && re.exec(rest), d = m && realDate(rest.slice(m.index + m[0].length), NEAR); if (d) { since = d.from; if (d.days > 1) until = addDays(d.from, d.days - 1); out(m, d.end); } }
  const m = !until && UNTIL.exec(rest); if (m) { const tail = rest.slice(m.index + m[0].length), q = dated(`by ${tail}`, true), w = q ? null : /^(\p{L}{3,10})(?:\s+(20\d\d))?(?![\p{L}\d])/u.exec(tail), a = w && monthOf(w[0], NEAR, true); if (q) { until = addDays(q.fix.from, q.fix.days - 1); out(m, q.name.length - 3); } else if (a && a.from) { until = addDays(/^thr/i.test(m[1]) ? addMonths(a.from, 1) : a.from, -1); out(m, w[0].length); } }          // "until June" ends with May, "through June" with June
  return since || until ? { rest, since, until } : null;
}
/** "Every Friday: check-in" -> { say: "Every Friday", rest: "check-in", rep: { f: "WEEKLY", n: 1, on: [5] } }; null for what happens once. head: it stands over a list
 * ("Weekly tasks"); sure: words may follow without a colon ("Every Friday review the week") */
function everyOf(t, { head = false, sure = false, any = false } = {}) {
  const got = (m, rep, free) => { const cut = t.slice(m[0].length), b = bounds(cut), rest = b ? b.rest : cut; return b || (any || free ? /^(?![\p{L}\d])/u : AFTER).test(cut) ? { ...(b && b.since ? { since: b.since } : {}), ...(b && b.until ? { until: b.until } : {}), cut: rest, say: one(m[0].replace(/[\s:：,(–—-]+$/, "")), rest: one(rest.replace(/^\s*(?:[:：|,;]|[–—-](?=\s))?\s*/, "")).replace(/^\(([^()]+)\)\s*[:：–—-]?\s*(\S.*)$/, "$2 ($1)"), rep: { n: 1, ...rep } } : null; };
  let m = NTHDAY.exec(t); if (m) return got(m, { f: "MONTHLY", nth: nthOf(m[1]), on: [weekdayOf(m[2])] }, true);
  m = MONTHDAY[0].exec(t) || MONTHDAY[1].exec(t); if (m && +m[1] < 32) return got(m, { f: "MONTHLY", date: +m[1] }, true);
  m = /^(?:on\s+)?(?:the\s+|every\s+|each\s+)?last\s+day\s+of\s+(?:the|each|every)\s+month(?!\p{L})/iu.exec(t); if (m) return got(m, { f: "MONTHLY", date: -1 }, true);
  m = WEEKLYON.exec(t); if (m) return got(m, { f: "WEEKLY", on: wdays(m[1]) }, true);
  const by = (s) => (!s ? 1 : much(s) || 2); m = EACHDAY.exec(t); if (m) return got(m, { f: "WEEKLY", n: by(m[1]), on: wdays(m[2]) }, sure || head);
  m = PLURAL.exec(t); if (m) return got(m, { f: "WEEKLY", on: wdays(m[1]) }, head); m = PARTS_OF.exec(t); if (m && (m[2] || (!withEnds && /s$/i.test(m[1])))) return got(m, { f: "WEEKLY", on: /^weekday/i.test(m[1]) ? ALLWEEK : /^week/i.test(m[1]) ? [6, 0] : [weekdayOf(m[1])] }, head);
  for (const [f, n, on, re] of UNITS) { m = re.exec(t); if (m) return got(m, { f, n: n * by(m[1]), ...(on ? { on } : {}) }, head); }
  for (const [f, n, re] of ADVERBS) { m = re.exec(t); if (!m) continue; const job = head && JOBS.exec(t.slice(m[0].length)); if (any && !WHENCE.test(t.slice(m[0].length))) return null; return got(job ? [m[0] + job[0]] : m, { f, n }, false); }
  return null;
}
const monday = (d) => addDays(d, -((d.getDay() + 6) % 7)), daysTo = (a, b) => Math.round((b - a) / 864e5);
/** Does something that comes again fall on this day? from: its first day */
function falls(rep, d, from) {
  if (d < from) return false; const months = (d.getFullYear() - from.getFullYear()) * 12 + d.getMonth() - from.getMonth();
  if (rep.f === "DAILY") return daysTo(from, d) % rep.n === 0;
  if (rep.f === "WEEKLY") return (rep.on || [from.getDay()]).includes(d.getDay()) && (daysTo(monday(from), monday(d)) / 7) % rep.n === 0;
  if (rep.f === "YEARLY") return d.getDate() === from.getDate() && months % 12 === 0;
  if (months % rep.n) return false; if (!rep.nth) return rep.date === -1 ? addDays(d, 1).getDate() === 1 : d.getDate() === (rep.date || from.getDate());
  return d.getDay() === rep.on[0] && (rep.nth > 0 ? Math.ceil(d.getDate() / 7) === rep.nth : addDays(d, 7).getMonth() !== d.getMonth());
}
/** Every entry on its own day. own: the name its date is counted with; span: how many days it lasts; starts: the weekday the plan's weeks begin on, where it says "Day 1 (Saturday)" */
const BOTHDAY = new RegExp(`^${DAYN.replace("\\d{1,2}", "(\\d{1,2})")}\\s*\\(((?:${WEEKDAY})(?:-feira)?)\\)$`, "iu");
function inWeeks(out) {
  const kid = (d, from = 0, to = 0) => { if (!d || realDate(d.name)) return null; const b = from ? BOTHDAY.exec(d.name) : null; if (b) return [{ day: b[2], say: d.name, span: 0, w: 0, no: +b[1], zero: (weekdayOf(b[2]) - (b[1] - 1) % 7 + 7) % 7 }]; const m = LISTED.exec(d.name), w = m && m[1] ? much(m[2]) : 0; return m && m[0] === d.name && (!w || (w >= from && w <= to)) ? daysIn(m[3]).map((x) => ({ ...x, w })) : null; }, nth = (d) => +(/\d+/.exec(d.day) || [0])[0], all = [], first = [];
  let weeks = false, split = false, last = 0;
  const five = (d, days) => (d.lines.length && d.lines.every((l) => l.from || l.head) && d.lines.some((l) => l.from && !l.head) ? days.flatMap((x) => (x.span > 1 ? Array.from({ length: x.span }, (_, k) => ({ ...x, day: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][(weekdayOf(x.day) + k) % 7], span: 0 })) : [x])) : days);
  const put = (d, week, days, label) => { for (const x of five(d, days)) { all.push({ ...d, lines: d.lines.slice(), name: label ? `${label}, ${x.say || x.day}` : x.say || x.day, own: week ? `Week ${week}, ${x.day}` : x.day, span: x.span, week, ...(x.zero >= 0 ? { starts: x.zero } : {}) }); first.push(x.day); } };
  for (let i = 0; i < out.length; i++) {
    const d = out[i], h = WEEKHEAD.exec((PART.exec(d.name) || [0, d.name])[1].trim()), one = LISTED.exec(d.name), both = BOTH.exec(d.name);
    if (one && one[0] === d.name && one[1]) { weeks = true; put(d, much(one[2]), daysIn(one[3]), one[1]); continue; }          // "Week 1, Monday"
    if (both && both[0] === d.name) { all.push({ ...d, own: both[2] }); first.push(both[2]); continue; }
    const from = h ? much(h[1]) : 0, to = h && h[2] ? much(h[2]) : from, kids = []; if (h) for (let j = i + 1; inside(out[j], d) && kid(out[j], from, to); j++) kids.push([out[j], kid(out[j], from, to)]);
    if (to > from && kids.some(([, k]) => k[0].no > 7)) { const at = kids.map(([, k]) => Math.ceil(k[0].no / 7)); if (at.every((w) => w >= from && w <= to)) kids.forEach(([, k], x) => { k[0].w = at[x]; }); }          // "Weeks 1-2": Day 1 (Monday) to Day 14 (Sunday)
    const dated = h && realDate(h[3] || ""), n = kids.length && nth(kids[0][1][0]);          // days that go on counting (Week 2: Day 8) keep their numbers
    if (kids.length && to - from < 13 && to >= from && !(n > 7 || (n && from > 1 && n === last + 1))) {
      weeks = true; const intro = [...(d.title ? [{ text: d.title }] : []), ...d.lines.filter((l) => !l.from)].map((l) => ({ ...l, head: true }));
      for (let w = from; w <= to; w++) kids.forEach(([k, days], q) => { if (days[0].w && days[0].w !== w) return; const at = all.length; put(k, w, days, d.name.replace(/\s*\(.*$/, "").replace(/(\s*)(\d{1,2})\s*(?:-|–|—|to|&|and|bis|und|à|et|y|e|a)\s*\d{1,2}$/iu, (_, s) => `${s}${w}`).replace(/^weeks/i, (x) => x.slice(0, -1))); if (dated) for (const x of all.slice(at)) { const day = addDays(dated.from, 7 * (w - from) + (/\d/.test(x.own.slice(7)) ? nth({ day: x.own.slice(7) }) - 1 : (weekdayOf(x.own.replace(/^Week \d+, /, "")) - dated.from.getDay() + 7) % 7)); x.own = iso(day); x.week = 0; } if (!q && w === from) all[at].lines.unshift(...intro); });
      last = nth(kids[kids.length - 1][1].slice(-1)[0]); i += kids.length; continue;
    }
    if (kids.length && n && from === to && !dated) { const intro = [...(d.title ? [{ text: d.title }] : []), ...d.lines.filter((l) => !l.from)].map((l) => ({ ...l, head: true })); kids.forEach(([k, days], q) => { const at = all.length; put(k, 0, days); if (!q) all[at].lines.unshift(...intro); }); last = nth(kids[kids.length - 1][1].slice(-1)[0]); i += kids.length; continue; }
    const own = kid(d); if (own) { last = nth(own[own.length - 1]); if (own.length > 1 || own[0].span) split = true; put(d, 0, own); } else { all.push(d); first.push(""); }
  }
  if (!weeks && split && all.every((d) => d.own) && !first.some((x) => /\d/.test(x)) && new Set(first.map(weekdayOf)).size === first.length) for (const d of all) { d.own = `Week 1, ${d.own}`; d.week = 1; }          // one week: "Mon/Wed/Fri: strength", "Tue/Thu: cardio"
  const zero = all.length && all[0].starts >= 0 ? all[0].starts : weekdayOf(first[0]) === 0 ? 0 : 1, place = (d) => (d.week ? d.week * 7 + (/\d/.test(d.own.replace(/^Week \d+, /, "")) ? nth({ day: d.own.replace(/^Week \d+, /, "") }) - 1 : (weekdayOf(d.own.replace(/^Week \d+, /, "")) - zero + 7) % 7) : -1);
  return all.every((d) => d.week) ? all.map((d, i) => [d, i]).sort((a, b) => place(a[0]) - place(b[0]) || a[1] - b[1]).map(([d]) => d) : all;
}
const onMonday = (d) => addDays(d, (8 - d.getDay()) % 7), addMonths = (d, n) => { const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0); return new Date(last.getFullYear(), last.getMonth(), Math.min(d.getDate(), last.getDate())); }, apart = (a, b) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(), daysFrom = (a, b) => Math.round((b - a) / 864e5);
// weeks and days named by their date: "Week of January 4", "First week of January", "By January 31", "By the end of June"
const OFWEEK = /^(?:(?:the\s+)?week\s+(?:of|commencing|beginning|starting|from)|w\/[cs]|woche\s+(?:vom|ab)|semana\s+del?|semaine\s+du|settimana\s+del)\s+/iu, NTHWEEK = /^(?:the\s+)?(first|1st|second|2nd|third|3rd|fourth|4th|last)\s+(?:full\s+)?week\s+(?:of|in)\s+(\p{L}{3,10})(?:\s+(20\d\d))?(?![\p{L}\d])/iu;
const LIMIT = /^(?:by|due(?:\s+(?:by|on))?|deadline|no\s+later\s+than|bis(?:\s+zum)?|para\s+el|antes\s+del|avant\s+le|entro\s+il|até)\s*:?\s+(?:the\s+)?/iu, ENDOF = /^(?:end\s+of\s+|ende\s+|fin(?:ales)?\s+de\s+|fin\s+|fine\s+(?:di\s+)?)(\p{L}{3,10}|q[1-4])(?:\s+(20\d\d))?(?![\p{L}\d])/iu;
/** -> { name, rest, fix: { from, days } }: a name like these, what follows it, and the days it means; null for anything else. sure: words may follow without a colon */
function dated(t, sure) {
  const made = (n, from, days) => ((sure ? /^(?:$|[\s:：,;(|)–—-])/ : /^\s*(?:$|[:：,(|)]|[–—-]\s)/).test(t.slice(n)) ? { name: one(t.slice(0, n)), rest: one(t.slice(n).replace(/^\s*(?:[:：,|]|[–—-](?=\s))?\s*/, "")), fix: { from, days } } : null), month = (a, y) => (monthOf(one(`${a} ${y || ""}`), NEAR, true) || {}).from;
  let m = OFWEEK.exec(t), d = m && realDate(t.slice(m[0].length), NEAR); if (d) return made(m[0].length + d.end, d.from, d.days > 1 ? d.days : 7);
  m = NTHWEEK.exec(t); let a = m && month(m[2], m[3]); if (a) return made(m[0].length, /^last/i.test(m[1]) ? monday(addDays(addMonths(a, 1), -1)) : addDays(onMonday(a), 7 * Math.max(0, NTHS.indexOf(m[1].toLowerCase()), (parseInt(m[1], 10) || 1) - 1)), 7);
  const by = LIMIT.exec(t), n = by ? by[0].length : 0; d = by && realDate(t.slice(n), NEAR); if (d) return made(n + d.end, addDays(d.from, d.days - 1), 1);
  m = ENDOF.exec(t.slice(n)); if (!m) return null; const q = /^q([1-4])$/i.exec(m[1]); if (q) { a = new Date(+(m[2] || NEAR.getFullYear()), q[1] * 3, 0); if (!m[2] && a < NEAR) a = new Date(NEAR.getFullYear() + 1, q[1] * 3, 0); return made(n + m[0].length, a, 1); }
  a = month(m[1], m[2]); return a ? made(n + m[0].length, addDays(addMonths(a, 1), -1), 1) : null;
}
/** Does the day d stand below the heading m? deep: how far in it stands, sec: the part of the text */
const inside = (d, m) => !!d && d.sec === m.sec && (d.deep > m.deep || (d.deep === m.deep && !(d.deep < 7)));
/** More than a day: weeks, months, phases, "January 4-10" */
const isWide = (d) => !!d && !d.rep && (d.fix ? d.fix.days > 4 : WEEKHEAD.test(d.name) || PART.test(d.name) || !!monthOf(d.name) || (realDate(d.name) || {}).days > 4 || /^\p{L}+\s*\d+\s*(?:-|–|to)\s*\d+$/iu.test(d.name));
const onlyWeekdays = (name) => { const m = LISTED.exec(name); return !!m && m[0] === name && !m[1] && !/\d/.test(name); };
const isDay = (t) => DAY.test(t) || (withEnds && ENDED.test(t)) || !!realDate(t) || !!monthOf(t) || !!inPart(t), inPart = (t) => { const p = PART.exec(t), x = p && p[1].trim(); return x && (DAY.test(x) || realDate(x, NEAR)) ? x : ""; };
/** When each day of the plan falls: what datesOf says, and months as real months of the calendar */
function whenOf(days, start) {
  if (days.some((d) => d.same)) { const list = whenOf(days.filter((d) => !d.same), start); let k = -1; return days.map((d) => list[d.same ? k : ++k]); }
  if (days.some((d) => d.rep || d.fix)) return withTurns(days, start);
  const spans = (list, d) => list.map((w, i) => (d[i].span ? { ...w, days: d[i].span } : w)); if (!days.some((d) => d.month || d.in)) return spans(datesOf(days.map((d) => ({ name: d.own || d.name })), start), days); const zero = days.map((d) => d.month || d.in).find((m) => m && m.from), first = days.find((d) => d.month || d.in), one = (first.month || first.in).first || first.month || first.in, top = days[0], lead = top.month || top.in ? null : top.since ? onMonday(top.since) : (realDate(top.own || top.name, NEAR) || {}).from, base = (m) => (m.from && lead ? addDays(m.from, daysFrom(lead, start)) : m.week ? addDays(start, m.week * 7) : addMonths(start, m.from && zero ? apart(one.from || zero.from, m.from) : m.no - (one.no || 1))), out = [];
  for (let i = 0; i < days.length;) {
    const d = days[i]; if (d.month) { const from = base(d.month); out.push({ from, days: d.month.week && !d.month.from ? d.month.len * 28 : daysFrom(from, addMonths(from, d.month.len)) }); i++; continue; }
    let j = i; while (j < days.length && !days[j].month && days[j].in === d.in) j++; const group = days.slice(i, j).map((x) => ({ name: x.own || x.name }));
    out.push(...datesOf(group, d.in ? (d.in.from ? (new RegExp(`^${WEEKN}`, "iu").test(group[0].name) ? onMonday(base(d.in)) : base(d.in)) : addDays(start, d.in.week * 7)) : start)); i = j;
  }
  return out;
}
/** The same for a plan with days that have their own date (fix) or come again (rep): those stand beside the order of the others. What comes again begins and
 * ends with the plan, or with the week or month it stands under (over); without a plan around it it has no end */
const goalsOnly = (days) => days.some((d) => d.rep && !d.over && !d.since) && days.some((d) => d.fix) && days.every((d) => d.rep || (d.fix && d.fix.days === 1 && LIMIT.test(d.name)));          // habits and deadlines: the start moves the habits
function withTurns(days, start) {
  const free = goalsOnly(days), seq = days.filter((d) => !d.rep && !d.fix), plain = seq.length ? whenOf(seq, start) : [], early = free ? [] : days.filter((d) => d.fix).map((d) => +d.fix.from), top = seq[0], own = top ? (top.month || top.in || {}).from || (realDate(top.own || top.name, NEAR) || {}).from : early.length ? new Date(Math.min(...early)) : null, move = own ? daysFrom(own, start) : 0; let k = 0;
  const when = days.map((d) => (d.rep ? null : d.fix ? { from: addDays(d.fix.from, move), days: d.fix.days } : plain[k++])), got = when.filter(Boolean), last = got.length ? new Date(Math.max(...got.map((w) => +addDays(w.from, w.days - 1)))) : null, one = got.length ? new Date(Math.min(...got.map((w) => +w.from))) : start;
  const wide = days.some((d) => isWide(d) || d.month || d.week > 1), week = !wide && seq.length > 1 && seq.every((d) => onlyWeekdays(d.name)), ends = wide || week || seq.some((d) => /^\p{L}+\s*\d/u.test(d.own || d.name) && !realDate(d.name)) || (last && daysFrom(one, last) > 27), tomorrow = addDays(NEAR, 1), a0 = free ? start : got.length && !wide && !week && one > tomorrow && !seq.some((d) => /^\p{L}+\s*\d/u.test(d.own || d.name) && !realDate(d.name)) ? tomorrow : one, z0 = !ends ? null : week ? addDays(monday(last), 6) : last;
  const box = (d) => { const i = days.findIndex((x) => !x.rep && x.id === d.id); if (i >= 0) return when[i]; const n = (PART.exec(d.name) || [0, d.name])[1].trim(); return d.fix ? { from: addDays(d.fix.from, move), days: d.fix.days } : WEEKHEAD.test(n) ? datesOf([{ name: n.replace(/\s*\(.*$/, "") }], start)[0] : null; };
  return days.map((d, i) => {
    if (when[i]) return when[i]; const b = d.over && box(d.over), a = b ? b.from : d.since || a0, rep = { ...d.rep }, far = rep.f === "MONTHLY" || rep.f === "YEARLY"; let z = b ? addDays(b.from, b.days - 1) : d.until || z0; if (!b && !d.until && z && far && daysFrom(a, z) < 28 * rep.n) z = null;
    if (rep.f === "WEEKLY" && !rep.on) rep.on = [wide && !b ? 0 : a.getDay()]; if (rep.f === "MONTHLY" && !rep.on && !rep.date && wide) rep.date = -1;          // "Weekly review" in a plan of weeks: at the end of each
    let from = rep.date === -1 ? addMonths(new Date(a.getFullYear(), a.getMonth(), 1), rep.n - 1) : a; for (let q = 0; q < 400 && !falls({ ...rep, n: 1 }, from, a); q++) from = addDays(from, 1);
    if (z && from > z) return { from: a, days: 1 }; let more = !z; for (let d = addDays(from, 1), q = 0; !more && d <= z && q < 800; d = addDays(d, 1), q++) more = falls(rep, d, from);
    return more ? { from, days: 1, rep, until: z } : { from, days: 1 };
  });
}
/** "Day 2 (Jan 6): Belém" -> ["Day 2 (Jan 6)", "Belém"] */
function halves(t) {
  const far = realDate(t, NEAR); if (far && far.far && !/\(/.test(t.slice(0, far.end))) return [t.slice(0, far.end), t.slice(far.end).replace(/^\s*(?:[:：|,]|[–—-](?=\s))?\s*/, "")];
  const w = LISTED.exec(t) || BOTH.exec(t); if (w && (/^\p{L}+\s*\S+,|\(/u.test(w[0]) || daysIn(w[0]).length > 1 || (daysIn(w[0])[0] || {}).span)) return [w[0], t.slice(w[0].length).replace(/^\s*(?:[:：|]|[–—-](?=\s))?\s*/, "")];
  const open = /^([^()]{2,30}\([^()]{1,40}\))\s*(?:[:：|]\s*|[–—-]\s+)?(.*)$/.exec(t); if (open && isDay(open[1]) && /\s[–—-]\s/.test(open[1])) return [open[1], open[2]];
  const m = /^(.{2,46}?)(?:\s*[:：]\s+|\s+[–—-]\s+|\s*\|\s*)(\S.*)$/.exec(t); if (m && isDay(m[1]) && !/\d$/.test(m[1] + m[2][0]) ) return [m[1], m[2]];
  const d = DAY.exec(t); return m && isDay(m[1]) ? [m[1], m[2]] : d && !realDate(t) && t.length > d[0].length + 1 && /^[\s,(]/.test(t.slice(d[0].length)) ? [d[0], t.slice(d[0].length).replace(/^[\s,]+/, "")] : [t.replace(/[:：]$/, ""), ""];
}
const HOUR = "\\d{1,2}(?::\\d{2}|\\.\\d{2}(?=\\s*(?:uhr|-|–)))?\\s*(?:[ap]\\.?m\\.?|uhr|h(?=\\s|$))?", TIMED = "(?:\\d{1,2}(?::\\d{2}|\\.\\d{2}(?=\\s*uhr))(?!\\d)\\s*(?:[ap]\\.?m\\.?(?!\\p{L})|uhr|h(?!\\p{L}))?|\\d{1,2}\\s*(?:[ap]\\.?m\\.?(?!\\p{L})|uhr|h(?!\\p{L})))", SPAN = `${HOUR}(?:\\s*(?:-|–|—|to|until|bis|à|a)\\s*${TIMED})?`, WHEN = "(?:at|from|um|ab|von|a\\s+las?|à|dès|alle|às)\\s+";          // TIMED: a clock without a doubt ("9:00", "9 AM", "9 Uhr")
const clock = (s) => { const h = hoursOf(s.replace(/(\d)\.(\d{2})/g, "$1:$2").replace(OCLOCK, "$1:00").replace(/\s*uhr\b/gi, "").replace(TILL, "-")); return h && h.from[0] < 24 && h.from[1] < 60 ? h : null; };
const LONG = /^(?:about|around|approx\.?|ca\.?|~|≈)?\s*(\d+(?:[.,]\d+)?|½)(?:\s*(?:-|–|—|to|bis|a)\s*(\d+(?:[.,]\d+)?))?\s*(?:-\s*)?(h(?:ours?|rs?)?|std|stunden?|horas?|heures?|or[ae]|min(?:ut[eo]s?|uten?|s)?|minut[oi]|dk|saat)\.?(?:\s*(?:and\s+)?(\d{1,2})\s*min\w*)?$/iu;
/** "20 minutes" -> 20, "1.5 hours" -> 90, "15–20 min" -> 20; 0 for anything else */
const lasts = (s) => { const m = LONG.exec(one(s)), n = m && (m[1] === "½" ? .5 : +(m[2] || m[1]).replace(",", ".")); return m ? Math.round(n * (/^(?:h|std|stu|or|saat)/i.test(m[3]) ? 60 : 1)) + (+m[4] || 0) : 0; }, plus = ([h, m], n) => { const t = h * 60 + m + n; return n > 0 && n < 1440 ? [Math.floor(t / 60) % 24, t % 60] : null; };
const HOWLONG = /(?:\(\s*|\s[–—-]\s+|,\s+)([^(),]{2,26}?)\s*\)?$/u;
/** A line of a day: its hour, if it names one at its start, in brackets or after "at", and its words */
export function lineOf(t) { const l = hourAt(t), m = l.from && !l.to && l.text && HOWLONG.exec(l.text), n = m ? lasts(m[1]) : 0, to = n && plus(l.from, n); return to ? { ...l, to } : l; }
const STARTS = new RegExp(`^(?:${WHEN})?(${SPAN})\\s*(?:[:：–—|,-]\\s*)?(?=\\S)(.+)$`, "iu");
function hourAt(t) {
  t = bare(t); let m = STARTS.exec(t), h = m && clock(m[1].trim()); if (h) return { ...h, time: m[1].trim(), text: m[2].replace(/^[:–—|-]\s*/, "") };
  m = new RegExp(`\\s*(?:[(\\[]\\s*(${SPAN})\\s*[)\\]]|[,:–—-]?\\s*(?:\\bat|\\bfrom|@|\\bum|\\bvon|\\ba las|\\bà)\\s+(${SPAN})(?![\\d:/%]|\\s*(?:minutes?|mins?|hours?|people|x\\b)))`, "i").exec(t); h = m && clock((m[1] || m[2]).trim()); if (h && t.length > m[0].length) return { ...h, time: (m[1] || m[2]).trim(), text: one(t.slice(0, m.index) + t.slice(m.index + m[0].length)).replace(/\s*[:,–—-]$/, "") };
  m = new RegExp(`^(.*\\S)\\s*[,:–—-]?\\s+(${SPAN})$`, "i").exec(t); h = m && !/\b(?:by|until|till|before|bis)$/i.test(m[1]) && clock(m[2].trim()); if (h) return { ...h, time: m[2].trim(), text: m[1].replace(/\s*[:,–—-]$/, "") };
  m = MIDDLE.exec(t); h = m && clock(m[2].trim()); if (h) return { ...h, time: m[2].trim(), text: one(`${m[1]}${/^\s*[,;|)–—-]/.test(m[3]) ? "" : " "}${m[3].trim()}`) };
  return { text: t };
}
// a clock alone or from-to, and lists of them
const SOME = `(?:\\d{1,2}\\s*(?:-|–|—|to)\\s*)?${TIMED}(?:\\s*(?:-|–|—|to|until|bis)\\s*${TIMED})?`, TIMES = `${SOME}(?:\\s*(?:[,;|·/&+]|\\b(?:and|y|e|und|et)\\b)+\\s*${SOME})+`;
const MIDDLE = new RegExp(`^([^:;.]*\\p{L}[^:;.]*?)\\s*(?:,|\\s[–—|-])\\s*(${SOME})(?=\\s*(?:[,;|)–—-]|(?:at|in|@|with|bei|im|en|con|chez|au)\\b))(.*)$`, "iu");          // "Midterm, 9:00-10:30 AM, Room 204", "Dinner, 7 PM at Luigi's"
const MANYFIRST = new RegExp(`^(?:at\\s+)?(${TIMES})\\s*(?:[:–—-]\\s*|(?=\\p{L}))(\\S.*)$`, "iu"), MANYLAST = new RegExp(`^(.*?\\p{L}.*?)\\s*(?:[:：(–—-]\\s*|(?:\\s|^)(?:at|um|a\\s+las?|à|alle|às)\\s+|@\\s*)(${TIMES})\\)?(?:\\s*(,.+|\\s(?:with|before|after|mit|vor|nach|con|antes|después|avec|avant|après|prima|dopo)\\s.+))?$`, "iu"), NEXTONE = new RegExp(`\\s*(?:[;,|·]|\\s/|\\.(?=\\s)|\\b(?:then|and|dann|und|luego|y|puis|et|poi|e)\\b)+\\s*(?=${SOME}\\s*(?:[:–—|-]\\s*)?\\p{L})`, "iu");
/** A line with more than one hour: "7:00 AM walk, 8:30 PM read" is two, "8 AM, 2 PM and 8 PM: take medicine" is three; any other line is one */
export function linesOf(t) {
  const rows = bare(t).split(/\s*<br\s*\/?>\s*|(?:^|\s+)•\s+/i).filter(Boolean); if (rows.length > 1) return rows.flatMap((r) => linesOf(r.replace(/^[-*]\s+/, ""))); t = rows[0] || ""; if (SAYS.test(t) || TAGS.test(t)) return [lineOf(t)];
  const m = MANYFIRST.exec(t), z = !m && MANYLAST.exec(t), list = (m || z) && (m ? m[1] : z[2]).match(new RegExp(SOME, "giu")).map((x) => ({ ...clock(x.trim()), time: x.trim(), text: m ? m[2] : one(`${z[1].replace(/\s*[:：,–—-]$/, "")}${z[3] ? `${z[3][0] === "," ? "" : " "}${z[3].trim()}` : ""}`) })); if (list && list.length > 1 && list.every((x) => x.from)) return list;
  const first = STARTS.exec(t), cuts = (first && clock(first[1].trim()) ? t.split(NEXTONE) : t.split(/\s*[;,|·]\s+|\s+(?:and|und|y|et|e)\s+/iu)), got = cuts.length > 1 ? cuts.map(lineOf) : [];
  return got.length && got.every((x) => x.from && x.text && !/^(?:open|closed?|doors|last entry|ends?|arriv|latest|until|till)/i.test(x.text)) ? got : [lineOf(t)];
}
const ATEND = new RegExp(`^(.*?\\S)\\s*(?:[,@(|]|\\s[–—-])?\\s*(?:(?:at|from|um|von|ab|a\\s+las?|à|alle|às)\\s+)?(${SPAN})\\s*\\)?$`, "iu");
/** "Monday, 9:00 AM" -> ["Monday", { from, to, time }]; a name without an hour stays as it is */
function hourIn(name) { const m = ATEND.exec(name), h = m && clock(m[2].trim()), day = h && m[1].replace(/[\s,(@|–—-]+$/, ""); return day && isDay(day) ? [day, { ...h, time: m[2].trim() }] : [name, null]; }
const cells = (l) => l.trim().replace(/^\||\|$/g, "").replace(/\\\|/g, "\\\u0001").split("|").map((c) => bare(c.replace(/\u0001/g, "|"))), rule = (l) => /^[\s|:-]*-{2,}[\s|:-]*$/.test(l) && /\|/.test(l);
const MEAL = /^(?:breakfast|brunch|lunch|dinner|supper|snacks?|desayuno|almuerzo|comida|cena|merienda|fr[üu]hstück|mittag|abend|petit|déjeuner|dîner|café|almoço|jantar|colazione|pranzo|morning|midday|noon|afternoon|evening|night|mañana|tarde|noche|vormittag|nachmittag|matin|après|soir|manhã|noite|mattina|pomeriggio|sera)/i;
const flat = (s) => one(s.replace(/\s*(?:(?:<br\s*\/?>|•)\s*(?:[-*]\s+)?)+/gi, ", ").replace(/([,;:])\s*,/g, "$1").replace(/^[,\s]+|[,\s]+$/g, "")), TICK = /^(?:[✓✔✅☑☐☒●○■□xX]|\[[ xX]?\]|yes|ja|sí|oui|sim)$/u;
/** A cell like "Daily", "Every night in bed", "Mon, Wed, Fri after work", "7:00 AM daily" -> { say, rep, rest, hour } */
function turnOf(c) {
  const at = lineOf(c), t = at.from ? at.text : one(c); let e = everyOf(t, { sure: true, any: true }); if (!e) { const m = new RegExp(`^(?:on\\s+)?(${DAYLIST}|${WEND}(?!\\p{L}))`, "iu").exec(t); if (m) e = { say: one(m[0]), rep: { f: "WEEKLY", n: 1, on: wdays(m[1]) }, rest: one(t.slice(m[0].length)), plain: true }; }
  return e ? { ...e, rest: e.rest.replace(/^[\s,:;(–—-]+|\)$/g, ""), hour: at.from ? { from: at.from, to: at.to, time: at.time } : null } : null;
}
/** A table: a column with the days, one that says how often, or a timetable with a column for each day */
function fromTable(head, rows) {
  rows = rows.map((r) => r.map((c, k) => { const n = /^\d{1,2}\s*(?:\(|[:–—-]\s)/.test(c) && /^(?:(?:week|woche|semana|semaine|settimana|kw)|(?:day|tag|día|dia|jour|giorno))(?!\p{L})/iu.exec(head[k] || ""); return n && realDate(`Week ${c}`, NEAR) ? joined(`${/^[wsk]/i.test(n[0]) ? "Week" : "Day"} ${c}`) : c; }));
  rows = rows.map((r) => { const m = LIMITED.exec(r[0] || ""), d = m && !m[3] && dated(m[2]); return d && !d.rest ? [m[2], ...r.slice(1).map((c, k) => (k || !c ? c : `${m[1]}: ${c}`))] : r; });          // "Q1 (by March 31)"
  const habit = head.some((h) => /^(?:habits?|routines?|gewohnheit|hábitos?|habitude|abitudine)(?!\p{L})/iu.test(h)), often = rows.length && head.filter((h, k) => k && isDay(h)).length < 2 ? head.findIndex((h, k) => { const got = rows.map((r) => turnOf(r[k] || "")); return got.filter(Boolean).length >= rows.length * .5 && (habit || got.some((g) => g && !g.plain) || /^(?:how\s+often|frequency|frecuencia|häufigkeit|fréquence|frequenza|frequência|repeats?)(?!\p{L})/iu.test(h)); }) : -1;
  if (often >= 0) {
    const out = [], hour = head.findIndex((h, k) => k !== often && rows.filter((r) => clock(r[k] || "")).length >= rows.length * .5), rest = head.map((_, k) => k).filter((k) => k !== often && k !== hour);
    for (const r of rows) {
      const e = turnOf(r[often] || ""), own = rest.filter((k) => r[k] && !/^[-–—]$/.test(r[k])); if (!e || !own.length) continue; const notes = [...(e.rest ? [e.rest] : []), ...own.slice(1).map((k) => (/^(?:details?|notes?|description|what|tasks?|notas?|detalles?|notiz(?:en)?)(?!\p{L})/iu.test(head[k]) || !head[k] ? "" : `${head[k].replace(/[\s:?]+$/, "")}: `) + flat(r[k]))];
      const at = e.hour || (hour >= 0 && clock(r[hour] || "") ? { ...clock(r[hour]), time: r[hour] } : null), text = flat(r[own[0]]), key = JSON.stringify(e.rep); let d = out.find((x) => x.key === key); if (!d) out.push(d = { name: e.say, title: "", rep: e.rep, key, all: [] }); d.all.push([at ? { ...at, text } : lineOf(text), notes]);
    }
    for (const d of out) d.lines = d.all.length > 1 ? d.all.map(([l, n]) => ({ ...l, text: l.text + (n.length ? ` (${n.join("; ")})` : "") })) : [d.all[0][0], ...d.all[0][1].map((x) => ({ head: true, text: x }))];
    return out;
  }
  const named = head.map((h, k) => k && (isDay(h) || false)), days = [];
  const grid = head.map((h, k) => (k && (new RegExp(`(?:^|\\s)((?:${WEEKDAY})(?:-feira)?)$`, "iu").exec(h) || [])[1]) || ""), nos = rows.map((r) => { const m = new RegExp(`^${WEEKN}`, "iu").exec(r[0] || "") || (/^(?:week|semana|woche|semaine|settimana)/iu.test(head[0]) && /^(\d{1,2})$/.exec(r[0] || "")); return m ? much(m[1]) : 0; });
  if (grid.filter(Boolean).length >= 2 && rows.length && nos.every(Boolean)) { rows.forEach((r, i) => head.forEach((_, k) => { if (grid[k] && r[k] && !/^[-–—]$/.test(r[k])) days.push({ name: `Week ${nos[i]}, ${grid[k]}`, title: "", lines: linesOf(r[k]) }); })); return days; }          // a row for each week, a column for each weekday
  if (habit && named.filter(Boolean).length >= 5 && rows.every((r) => head.every((_, k) => !named[k] || !r[k] || TICK.test(r[k]) || /^[-–—]$/.test(r[k])))) return rows.map((r) => { const all = head.map((_, k) => k).filter((k) => named[k]), on = all.filter((k) => TICK.test(r[k] || "")), k = on.length ? on : all; return { name: k.length === 7 ? "Every day" : k.map((q) => head[q]).join(", "), title: "", rep: k.length === 7 ? { f: "DAILY", n: 1 } : { f: "WEEKLY", n: 1, on: wdays(k.map((q) => head[q]).join(", ")) }, lines: r[0] ? [lineOf(flat(r[0]))] : [] }; }).filter((d) => d.lines.length);
  if (named.filter(Boolean).length >= 2) { head.forEach((h, k) => { if (!named[k]) return; const lines = rows.filter((r) => r[k] && !/^[-–—]$/.test(r[k])).flatMap((r) => { const at = clock(r[0]); return at ? [{ ...at, time: r[0], text: flat(r[k]) }] : TICK.test(r[k]) ? [lineOf(r[0])] : !r[0] ? linesOf(r[k]) : [lineOf(`${r[0]}: ${flat(r[k])}`)]; }); days.push({ name: h, title: "", lines, ...(habit ? { habit } : {}) }); }); return days; }
  const weekish = (h) => /^(?:week|semana|woche|semaine|settimana|kw)(?![\p{L}])/iu.test(h), weekOf = (c, h) => { const m = new RegExp(`^${WEEKN}`, "iu").exec(c) || (weekish(h) && /^(\d{1,2})$/.exec(c)); return m ? much(m[1]) : 0; };
  let col = head.findIndex((h) => /^(?:day|date|when|week(?:day)?|month|tag|datum|wann|woche|monat|día|fecha|cuándo|semana|mes|jour|date|semaine|mois|giorno|data|mese|dia|mês)(?![\p{L}])/iu.test(h)); if (col < 0 || rows.filter((r) => isDay(r[col]) || dated(r[col] || "")).length < rows.length * .5) col = head.findIndex((_, k) => rows.length && rows.filter((r) => isDay(r[k] || "") || dated(r[k] || "") || /^\d{1,2}$/.test(r[k] || "") && /^(?:day|week|month|tag|woche|monat|día|dia|semana|mes|mês|jour|semaine|mois|giorno|settimana)/i.test(head[k])).length >= rows.length * .6); if (col < 0) return [];
  const share = (k, f) => rows.length && rows.filter((r) => f(r[k] || "")).length >= rows.length * .6; let wcol = head.findIndex((h, k) => share(k, (c) => weekOf(c, h))), dcol = -1;          // a column for the week and one for the day
  if (wcol >= 0) { dcol = head.findIndex((_, k) => k !== wcol && share(k, (c) => realDate(c))); if (dcol < 0) dcol = head.findIndex((h, k) => k !== wcol && share(k, (c) => LISTED.test(c) || (/^(?:day|tag|día|dia|jour|giorno)/iu.test(h) && /^[1-7]$/.test(c)))); if (dcol >= 0) col = dcol; } if (dcol < 0) wcol = -1; let week = 0, count = -1;
  if (dcol < 0 && rows.every((r) => /^(?:(?:day|tag|d[ií]a|jour|giorno)\s*)?\d{1,3}$/iu.test(r[col] || ""))) { const k = head.findIndex((h, k) => k !== col && /^(?:dates?|days?|when|weekday|datum|tag|fecha|data|jour|giorno|d[ií]a)(?!\p{L})/iu.test(h) && share(k, (c) => { const d = realDate(c, NEAR); return d && d.end >= c.trim().length; })); if (k >= 0) { count = col; col = k; } }          // "Day | Date | Task": the number only counts
  const hour = head.findIndex((h, k) => k !== wcol && k !== col && (/^(?:time|hours?|start|uhrzeit|zeit|hora|heure|orario|ora)\b/i.test(h) || rows.filter((r) => clock(r[k] || "")).length >= rows.length * .6)), rest = head.map((_, k) => k).filter((k) => k !== col && k !== hour && k !== wcol && k !== count); if (rest.length > 1 && rows.length > 1 && rows.every((r) => /^(?:#|no\.?|nr\.?|post|beitrag|publicación)?\s*\d{0,3}\.?$/i.test(r[rest[0]] || ""))) rest.shift();          // "Post #: 1, 2, 3" names nothing
  const sole = (c) => { const d = realDate(c || "", NEAR); return d && !d.far && d.end >= c.trim().length ? d : null; }, label = (h) => h.replace(/\s*\([^()]*\)|[\s:]+$/g, ""), dates = wcol < 0 ? rest.filter((k) => share(k, (c) => sole(c) && (!/^\s*\d{1,2}[/.]\d{1,2}\s*$/.test(c) || /date|day|deadline|due|remind|renew|start|end|expir|deliver|datum|termin|frist|fecha|data|échéance|scadenza/i.test(head[k])))) : [], till = /^(?:start|begin|from|kick|open|check-?in|depart|von|ab|beginn|anfang|desde|inicio|début|du|inizio|dal|início)/iu.test(head[col]) ? dates.find((k) => /^(?:end|finish|to$|until|due|deadline|complet|target|clos|check-?out|return|bis|ende|hasta|fin|jusqu|al$|término|até)/iu.test(head[k])) : undefined, more = dates.filter((k) => k !== till);
  if (dates.length) {          // "Task | Start | End" lasts from the one to the other; "Renewal date | Reminder" are two entries
    const own = rest.filter((k) => !dates.includes(k)), plain = /^(?:days?|dates?|when|tag|datum|wann|fechas?|d[ií]as?|cuándo|data|quando|jour|quand|giorno)$/iu.test(label(head[col])); if (!own.length) return [];
    for (const r of rows) {
      const has = own.filter((k) => r[k] && !/^[-–—]$/.test(r[k])); if (!has.length) continue; const a = sole(r[col]), z = till == null ? null : sole(r[till]), at = hour >= 0 && clock(r[hour] || ""), w = flat(r[has[0]]);
      if (a) days.push({ name: z && z.from > a.from ? `${r[col]} – ${r[till]}` : r[col], title: "", lines: [{ ...(at ? { ...at, time: r[hour] } : {}), text: more.length && !plain ? `${label(head[col])}: ${w}` : w }, ...has.slice(1).map((k) => ({ head: true, text: `${label(head[k])}: ${flat(r[k])}` }))] });
      for (const k of more) if (sole(r[k])) days.push({ name: r[k], title: "", lines: [{ text: `${label(head[k])}: ${w}` }] });
    }
    return days;
  }
  const dur = hour >= 0 && rest.length ? rest.find((k) => share(k, lasts)) : undefined, hourOf = (r) => { const c = clock(r[hour] || ""), to = c && !c.to && dur != null && plus(c.from, lasts(r[dur] || "")); return to ? { ...c, to } : c; }; if (dur != null) rest.splice(rest.indexOf(dur), 1);
  if (dur != null && rest.every((k) => /^(?:backup|plan b|fallback|alternative|notes?|comments?|tips?|if|why|reason)(?!\p{L})/iu.test(head[k]))) {          // a time and how long, but not what: that is the plan's own name
    for (const r of rows) { const c = hourOf(r), name = joined(r[col] || ""); if (!c || !isDay(name)) continue; days.push({ name, title: "", lines: [{ ...c, time: r[hour], text: "" }, ...rest.filter((k) => r[k] && !/^[-–—]$/.test(r[k])).map((k) => ({ head: true, text: `${label(head[k])}: ${flat(r[k])}` }))] }); }
    return days;
  }
  const full = (r) => rest.filter((k) => r[k] && !/^[-–—]$/.test(r[k]));
  const named2 = rest.length > 3 || rest.filter((k) => MEAL.test(head[k])).length > 1 || rows.some((r) => { const w = full(r).map((k) => r[k].toLowerCase()); return new Set(w).size < w.length; });          // "Works | Works": without the names of the columns nobody knows who; then in every row
  const task = rest.length > 3 && new Set(rows.map((r) => r[col])).size === rows.length && /^(?:tasks?|to-?dos?|topics?|activit(?:y|ies)|work-?outs?|focus|theme|what|lessons?|goals?|exercises?|subjects?|chapters?|skills?|titles?|projects?|prompts?|challenges?|actions?|sessions?|readings?|aufgaben?|themen?|thema|schwerpunkt|tareas?|temas?|actividad(?:es)?|tâches?|sujets?|activités?|thème|compit[oi]|argoment[oi]|attività|tarefas?|atividades?)(?!\p{L})/iu.test(head[rest[0]]);          // "Task | Tool | Time | What to save": the task names the entry
  const long = task || rest.length > 1 && (rows.some((r) => full(r).some((k) => r[k].length > 60)) || rest.some((k) => /^(?:caption|copy|hashtags?|texto|leyenda|legenda|beschreibung|légende|didascalia)/iu.test(head[k])));          // captions: the first column names the entry, a short second one too
  const two = !task && rest.length > 2 && !/^(?:caption|copy|text|hashtags?|cta|call|link|notes?|texto|leyenda|legenda|beschreibung|légende|didascalia|notiz)/iu.test(head[rest[1]]) && rows.every((r) => (r[rest[0]] || "").length + (r[rest[1]] || "").length < 76 && (r[rest[1]] || "").length <= 48);
  const twins = rest.length > 1 && rest.every((k) => { const a = /^(\p{L}+)\s*#?\s*\d+/u.exec(head[k]), b = /^(\p{L}+)\s*#?\s*\d+/u.exec(head[rest[0]]); return a && b && a[1].toLowerCase() === b[1].toLowerCase(); });          // "Goal 1 | Goal 2 | Goal 3": side by side, none explains another
  for (const r of rows) {
    const fx = dated(r[col] || "");
    if (twins && r[col] && full(r).length) { const w = full(r).map((k) => flat(r[k])); days.push({ name: fx ? fx.name : /^\d{1,2}$/.test(r[col]) ? `${/^(?:mo|mes|mês)/i.test(head[col]) ? "Month" : /^(?:day|tag|d[ií]a|jour|giorno)/i.test(head[col]) ? "Day" : "Week"} ${r[col]}` : joined(r[col]), ...(fx ? { fix: fx.fix } : {}), title: w.join(" · "), lines: w.length > 1 ? full(r).map((k, i) => ({ head: true, text: `${head[k].replace(/[\s:]+$/, "")}: ${w[i]}` })) : [] }); continue; }
    if (fx) { days.push({ name: fx.name, fix: fx.fix, title: "", lines: full(r).length > 1 ? [lineOf(`${flat(r[full(r)[0]])} (${full(r).slice(1).map((k) => flat(r[k])).join(", ")})`)] : full(r).flatMap((k) => linesOf(r[k])) }); continue; }
    const name = /^\d{1,2}$/.test(r[col]) ? `${/^(?:week|woche|sem|settimana)/i.test(head[col]) ? "Week" : /^(?:mo|mes|mês)/i.test(head[col]) ? "Month" : "Day"} ${r[col]}` : joined(r[col]), words = full(r).map((k) => (full(r).length > 1 || long ? flat(r[k]) : r[k])); if (wcol >= 0) week = weekOf(r[wcol] || "", head[wcol]) || week;
    const own = wcol >= 0 && week && name && !realDate(name) ? `Week ${week}, ${name}` : "", said = words.map((c, i) => [head[full(r)[i]], c]), at0 = hour >= 0 && hourOf(r);
    if (long && name && words.length && words[0].length <= (task ? 140 : 60)) {          // a post with its caption: what it is becomes the entry, the rest its description
      const title = two && words.length > 1 && full(r)[1] === rest[1] ? `${words[0]}: ${words[1]}` : words[0], lines = said.slice(title === words[0] ? 1 : 2).map(([h, c]) => ({ text: h ? `${h.replace(/[\s?:]+$/, "")}: ${c}` : c })), prev = days[days.length - 1], key = own || name, same = prev && prev.name === key && !own && !realDate(name) ? { same: true } : {};
      days.push(at0 ? { ...same, name: key, title: "", lines: [{ ...at0, time: r[hour], text: title }, ...lines.map((l) => ({ ...l, head: true }))] } : { ...same, name: key, title, lines }); continue;
    }
    if (own) { if (words.length) days.push({ name: own, title: "", lines: [at0 ? { ...at0, time: r[hour], text: words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : "") } : lineOf(words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : ""))] }); continue; }
    if (name && (!days.length || days[days.length - 1].name !== name)) days.push({ name, title: "", lines: [] });
    const at = hour >= 0 && hourOf(r); if (days.length && !words.length && at) days[days.length - 1].lines.push({ ...at, time: r[hour], text: /^(?:time|hours?|start|uhrzeit|zeit|hora|heure|orario|ora)\b/i.test(head[hour]) ? "" : head[hour] });          // "Shift: 7:00 AM - 3:00 PM"
    if (!days.length || !words.length) continue; const text = named2 ? full(r).map((k) => (head[k] ? `${head[k].replace(/[\s?:]+$/, "")}: ${flat(r[k])}` : flat(r[k]))).join(", ") : words[0] + (words.length > 1 ? ` (${words.slice(1).join(", ")})` : ""); days[days.length - 1].lines.push(...(at ? [{ ...at, time: r[hour], text: flat(text) }] : words.length > 1 || named2 ? [lineOf(text)] : linesOf(text)));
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
// a heading over what comes again week after week; a number alone after "Daily:" is an amount, nothing to do; what ends a day although it is bold
const ROUND = /^(?:(?:your|my|our|the|a|simple|suggested|recommended|core|key|ongoing)\s+)*(?:(?:weekly|daily|recurring|regular|repeating)\s+)*(?:habits?|routines?|rhythms?|rituals?|check-?ins?|(?:recurring|repeating|regular|ongoing)\s+\p{L}+)(?!\p{L})/iu;
const OFFER = /^(?:want me to|would you like|do you want|if you(?:'d|’d| would)? (?:like|want)|let me know|shall i|should i|i can also|tell me (?:if|your|which)|¿?(?:quieres que|te gustaría)|soll ich|möchtest du|veux-tu|souhaites-tu|vuoi che|quer que|gostaria)(?!\p{L})/iu, PARTS = /^(?:(?:early\s+|late\s+)?(?:morning|afternoon|evening)s?|night|midday|noon|mañana|tarde|noche|morgens?|mittags?|abends?|matin|après-midi|soir|mattina|pomeriggio|sera|manhã|noite)(?:\s+routine)?$/iu, ONDAY = new RegExp(`^(?:on|am|el|le|il)\\s+(?=(?:${ANYDAY}|[\\p{L}.]{0,12}\\s?\\d)[^:：]{0,24}(?:[:：]|\\s[–—-]\\s|$))`, "iu");
const AMOUNT = /^[\p{Sc}~≈<>]*\s*\d[\d.,\s–-]*(?:[\p{Sc}%]|usd|eur|gbp|k|[kmgt]b|k?cal(?:ories)?|hours?|hrs?|h|min(?:ute)?s?|x|times)?\.?$/iu, APART = /^(?:notes?|tips?|remember|important|budget|packing|what to|things to|next steps?|how to|if you)/i;
const MILESTONE = /^((?:\p{L}+\s+)?(?:milestones?|goals?|checkpoints?|deadlines?|targets?|meilensteine?|ziele?|metas?|hitos?|objetivos?|objectifs?|jalons?)(?:\s+\d+)?)\s*[:：–—-]\s*(.+?)[\s,(–—-]+((?:by|before|bis|no\s+later\s+than|due|para\s+el|antes\s+del)\s+.+?)[.)!]*$/iu, AGAIN = /(?:^|[\s,(–—-])(?=(?:every|each|daily|nightly|weekly|biweekly|monthly|quarterly|yearly|(?:once|twice)\s+a\s+week|(?:\d|two|three|four|five|six)\s*(?:x|×|times)\s*(?:a|per|\/)\s*week|on\s+(?:the\s+)?(?:first|second|third|fourth|last|\d(?:st|nd|rd|th))|(?:the\s+)?(?:first|second|third|fourth|last|\d(?:st|nd|rd|th))\s+(?:mon|tues|wednes|thurs|fri|satur|sun)day\s+(?:of|in)\s+(?:every|each|the|a)|(?:on\s+)?(?:mon|tues|wednes|thurs|fri|satur|sun)days|cada|todos\s+los|todas\s+las|jede[nrs]?|täglich|wöchentlich|chaque|tous\s+les|ogni)(?!\p{L}))/giu;
/** "Walk 20 minutes every Monday" -> what everyOf finds at its end, and the words before it as rest */
function tailOf(t) {
  for (const m of t.matchAll(AGAIN)) { const at = m.index + m[0].length, before = t.slice(0, m.index).replace(/[\s,:(–—-]+$/, ""); if (!before || /[.!?]\s|\?|^(?:if|when|while|because|he|she|it|they|we|you|there|this|that|these|those|which|who|what|how|why)\s/i.test(before)) continue; const e = everyOf(t.slice(at)), more = e && e.rest.replace(/^[\s,)]+|[\s.)]+$/g, ""); if (e && (!more || /^(?:at|from|um|a\s+las?|à|alle|às|@)?\s*\d/i.test(more))) return { ...e, rest: more ? `${before} ${/^\d/.test(more) ? "at " : ""}${more}` : before }; }
  return null;
}
const nameOf = (t, head) => { const m = head && /^\d{1,2}[.)]\s+(?=\p{L})/u.exec(t); return m && !realDate(t, NEAR) ? t.slice(m[0].length) : t; };
// "Friday check-in (10 minutes)", "Sunday reset": every week, by its name
const RITE = new RegExp(`^(${WEEKDAY})\\s+(?:(?:morning|afternoon|evening|night)\\s+)?(?:(?:weekly|money|budget|life|plan|planning|progress|team|family|goal)\\s+)?(?:check-?ins?|reviews?|resets?|reflections?|planning|rituals?|retro(?:spective)?s?|catch-?ups?|sync|stand-?ups?)(?!\\p{L})`, "iu");
/** "Weekly check-in (every Friday, 10 minutes)" -> Every Friday, "Weekly check-in (10 minutes)"; null for any other heading */
function rhythmIn(t) {
  const m = /^([^()]{2,60}?)\s*\(([^()]{4,50})\)\s*[:：]?$/u.exec(t), e = m && everyOf(m[2], { sure: true }); if (e && (e.rep.on || e.rep.date)) return { ...e, rest: e.rest ? (lasts(e.rest) ? `${m[1]} (${e.rest})` : `${m[1]}${/^\d/.test(e.rest) ? " at" : ""} ${e.rest}`) : m[1], cut: ":" };
  const r = RITE.exec(t); return r && !/[:：]\s*\S/.test(t) ? { say: `Every ${r[1]}`, rep: { f: "WEEKLY", n: 1, on: [weekdayOf(r[1])] }, rest: t.replace(/[:：]$/, ""), cut: ":" } : null;
}
const WHENLINE = /^(?:when|schedule|day(?:\s*(?:&|and)\s*time)?|date(?:\s*(?:&|and)\s*time)?|best time|frequency|how often|cadence|timing|wann|cuándo|quand|quando)\s*[:：]\s*(\S.*)$/iu;
// "Q1 checkpoint (by March 31): $750 saved"
const LIMITED = /^([^()]{2,60}?)\s*\(((?:by|before|due|until|no\s+later\s+than|bis|antes\s+del?|avant\s+le|entro\s+il)\s+[^()]{3,30})\)\s*[:：–—-]?\s*(.*)$/iu;
/** Dates without a year in the order they stand: after December comes January. A list that lies behind us altogether, or a single day of a loose list, means the next year */
function inYears(days, now) {
  const has = (n) => /(?:^|\D)20\d\d(?!\d)|\d[./]\d{1,2}[./]\d\d(?!\d)/.test(n), all = days.filter((d) => !d.rep && !d.month && !d.in).map((d) => { const n = d.own || d.name, x = d.fix || realDate(n, now); return x ? { d, from: x.from, days: x.days, year: has(n) } : null; }).filter(Boolean), free = all.filter((x) => !x.year);
  if (all.length < 2 || !free.length || all.length < days.filter((d) => !d.rep).length * .5) return; const on = (x) => x.from.getMonth() * 100 + x.from.getDate(), later = (d, n) => new Date(d.getFullYear() + n, d.getMonth(), d.getDate()), turns = all.filter((x, i) => i && on(x) < on(all[i - 1])), over = (x) => { const a = all[all.indexOf(x) - 1].from, b = new Date(a.getFullYear() + 1, x.from.getMonth(), x.from.getDate()); return daysFrom(a, b) <= 62 && !(x.from >= now && x.from < all[0].from); };          // December 28, January 3
  if (turns.length > 1 || (turns.length && !over(turns[0]))) { let was = null, n = 0; all.forEach((x, i) => { if (!i || turns.includes(x)) { was = null; n = all.slice(i + 1).findIndex((y) => turns.includes(y)) + 1 || all.length - i; } if (!x.year && addDays(x.from, x.days + 31) <= now) x.to = later(x.from, 1); if (!x.year && was && n > 2 && (x.to || x.from) < was) x.to = later(x.from, 1); was = x.to || x.from; }); }          // March, June, September, December of two goals
  else { let was = null; for (const x of all) { x.to = x.from; if (!x.year && was) { while (x.to < was) x.to = later(x.to, 1); while (later(x.to, -1) >= was) x.to = later(x.to, -1); } was = x.to; } if (free.length === all.length && was < addDays(now, -31)) for (const x of all) x.to = later(x.to, 1); }
  for (const x of free) if (x.to && +x.to !== +x.from) { if (x.d.fix) x.d.fix = { ...x.d.fix, from: x.to }; else { x.d.own = iso(x.to); if (x.days > 1) x.d.span = x.days; } }
}
/** The words after a day's name are what happens that day, and an hour in the name is when */
function settle(d) {
  const same = d.title.replace(/^\(|\)?\s*[:：]?$/g, ""); if (same && onlyWeekdays(d.name) && onlyWeekdays(same)) d.title = "";          // "Weekdays (Mon–Fri):"
  if (/^\([^()]+\)$/.test(d.title)) d.title = d.title.slice(1, -1); post(d);
  if (d.hour && !d.hour.to) { const m = HOWLONG.exec(d.title), n = m ? lasts(m[1]) : 0; if (n) d.hour = { ...d.hour, to: plus(d.hour.from, n) }; }
  if (d.hour) { const free = d.lines.filter((l) => !l.from && !l.head), all = free.map((l) => l.text).join(", "), text = d.title || (all.length < 70 ? all : free[0].text); if (text || !d.lines.length) { d.lines = [{ ...d.hour, text }, ...d.lines.filter((l) => l.from || l.head || d.title || free.length > 1).map((l) => (l.from ? l : { ...l, head: true }))]; d.title = ""; } }
  else if (d.title && !d.lines.length) { d.lines.push(...linesOf(d.title)); d.title = ""; }
  else if (d.title && !isWide(d) && !d.lines.some((l) => l.from)) { const x = lineOf(d.title); if (x.from) { d.lines = [x, ...d.lines.map((l) => ({ ...l, head: true }))]; d.title = ""; } }
  else if (!d.title && /^\(.+\)$/.test(d.name)) d.name = d.name.slice(1, -1);
  const top = d.lines[0], length = top && top.from && !top.to && d.lines.slice(1).map((l) => /^(?:how long|duration|length|time needed|dauer|duraci[oó]n|durée|durata|duração)\s*[:：]\s*(.+)$/iu.exec(l.text)).find(Boolean), n = length && lasts(length[1]); if (n) d.lines[0] = { ...top, to: plus(top.from, n) };
  if (d.rep && d.rep.f === "MONTHLY" && !d.rep.on && !d.rep.date && d.lines.length === 1) { const m = /\s*[,(–—-]?\s*\b(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)\)?$/i.exec(d.lines[0].text); if (m && +m[1] < 32) { d.rep = { ...d.rep, date: +m[1] }; d.lines[0].text = d.lines[0].text.slice(0, m.index); } }          // "Monthly: pay the rent on the 1st"
}
const SHORTENED = /(?:^|[\s(])(?:Dr|Mr|Mrs|Ms|St|Prof|No|Nr|vs|approx|ca|min|max|incl|etc|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|[\p{L}]|[ap]\.m|e\.g|i\.e|z\.\s?B|bzw|Sr|Sra|p\.\s?ej)$/iu;
/** Its first sentence, and what comes after it; without an early end of a sentence a beginning of it, and all of it once more */
function firstOf(t) {
  for (const m of t.matchAll(/[.!?](?=["”»)]?\s+[\p{Lu}\d"“«(¿¡])/gu)) { if (m.index > 118) break; if (m.index > 3 && !SHORTENED.test(t.slice(0, m.index))) return [t.slice(0, m.index + (m[0] === "." ? 0 : 1)), t.slice(m.index + 1).trim()]; }
  const cut = t.slice(0, 92), at = Math.max(...[", ", "; ", ": ", " – ", " — ", " ("].map((s) => cut.lastIndexOf(s))); return [at > 18 ? cut.slice(0, at) : `${cut.slice(0, 88).replace(/\s+\S*$/, "")}…`, t];
}
/** A long line of a plan ("Day 1: three or four sentences") as two: the day with its first sentence, and the rest below it. A line that only begins like a day
 * ("Monday was a long day for all of us") stays one */
function opened(l) {
  const dot = /^(\s*(?:(?:[-*+•▪◦–]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?)?)(\*\*|__)([^*_]{3,60}?)\.\2(\s+\S)/.exec(l); if (dot && isDay(bare(dot[3])) && !halves(bare(dot[3]))[1]) l = `${dot[1]}**${dot[3]}:**${l.slice(dot[0].length - dot[4].length)}`;          // "**Friday 1 January.** A character wakes up"
  const m = l.length < 160 || /^\s*[|#>]/.test(l) ? null : /^(\s*)((?:[-*+•▪◦–]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?)?(\S.*)$/.exec(l), t = m && bare(m[3]).replace(/^[^\p{L}\d(]+/u, ""); if (!m || t.length < 160) return [l];
  const isName = (s) => { if (isDay(s) && !halves(s)[1]) return true; const e = everyOf(s, { sure: true }); if (e) return !e.rest; const d = dated(s); return !!d && !d.rest; }, two = (s) => { const x = /^(.{2,60}?)(?:\s*[:：]\s+|\s+[–—-]\s+)(\S.*)$/u.exec(s); return x && isName(x[1].trim()) ? [x[1].trim(), x[2]] : null; };
  const b = /^[^\p{L}\d*_]*(\*\*|__)(.{2,150}?)\1\s*(.*)$/u.exec(m[3]), strong = b && bare(b[2]).replace(/[:：.]$/, "").trim(), after = b && bare(b[3]).replace(/^[:：–—-]\s*/, ""), own = b && after ? two(bare(b[2])) || (isName(strong) ? [strong, ""] : null) : null, x = own || two(t); if (!x) return [l];
  const [head, rest] = own && own[1] ? [own[1].replace(/\.$/, ""), after] : firstOf(own ? after : x[1]); return [`${m[1]}${m[2] || ""}**${x[0]}:** ${head}`, `${m[1]}    - ${rest}`];
}
/** The plan in it: { title, days: [{ name, title, lines: [{ from, to, time, text, head }], fix, rep }], again }. fix: a day with its own date; rep: it comes again; again: this
 * week or day says of itself that it does */
export function planIn(text, now = new Date()) {
  NEAR = new Date(now.getFullYear(), now.getMonth(), now.getDate()); const clean = (l) => bare(l.replace(/^\s*(?:#{1,6}|[-*+•]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?/, "")).replace(/^[^\p{L}\d(]+/u, "");
  byName = byQuarter = withEnds = true; const L = text.replace(/\r/g, "").split("\n").flatMap(opened), out = []; let title = "", headline = "", cur = null, level = 0, fence = false, sec = 0, box = null, round = null; const loose = [];
  const names = L.flatMap((l) => (/\|/.test(l) ? cells(l) : [clean(l)])).filter((c) => c && c.length < 160); byQuarter = names.filter((c) => QUARTER.test(c) && !/\?$/.test(c)).length > 1 && !/^\W*a\s?1\s*[:.)]/im.test(text); byName = L.flatMap((l) => (/\|/.test(l) ? cells(l) : [bare(l.replace(/^\s*(?:#{1,6}|[-*+•]|\d{1,3}[.)])\s+/, ""))])).filter((c) => c && c.length < 160 && monthOf(c, NEAR, true)).length > 1;
  withEnds = L.some((l) => DAY.test(bare(l.replace(/^\s*(?:#{1,6}|[-*+•]|\d{1,3}[.)])\s+/, "")).replace(/^[^\p{L}\d(]+/u, ""))) || (/^\W*weekdays\b/im.test(text) && /^\W*week-?ends?\b/im.test(text));
  const add = (d, deep) => { const p = inPart(d.name || ""), x = { title: "", lines: [], li: false, ...(p && realDate(p, NEAR) ? { own: p } : {}), ...d, deep, sec, id: out.length }; out.push(x); return x; }, more = (i) => L.slice(i + 1).some((l) => { const c = clean(l); return c && c.length < 160 && isDay(c) && isWide({ name: halves(c)[0] }); });
  const tails = new Set(), item = (l) => /^(\s*)(?:[-*+•▪◦–]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(l);          // a list where most lines end with it: "Water the plants every Sunday"
  for (let i = 0, from = 0; i <= L.length; i++) {
    if (i < L.length && (item(L[i]) || /^\s+\S/.test(L[i]) || !L[i].trim())) continue; const its = []; for (let j = from; j < i; j++) { const m = item(L[j]); if (m) its.push([j, m[1].length, bare(m[2])]); } from = i + 1;
    const own = its.filter((x) => x[1] === Math.min(...its.map((y) => y[1])) && x[2].length < 160), first = own.filter((x) => everyOf(x[2], { sure: true })), hit = own.filter((x) => !first.includes(x) && !isDay(x[2]) && tailOf(x[2])); if (hit.length && hit.length + first.length > 1 && (hit.length + first.length) * 2 >= own.length) for (const x of hit) tails.add(x[0]);
  }
  for (let i = 0; i < L.length; i++) {
    const l = L[i]; if (/^\s*```/.test(l)) { fence = !fence; continue; } if (!l.trim() || fence || /^\s*(?:---+|\*\*\*+)\s*$/.test(l)) continue;
    if (/\|/.test(l) && L[i + 1] && rule(L[i + 1])) { const rows = []; let j = i + 2; while (j < L.length && /\|/.test(L[j]) && L[j].trim()) rows.push(cells(L[j++])); const got = fromTable(cells(l), rows); const at = got.length ? -1 : cells(l).findIndex((_, k) => rows.length && rows.filter((r) => clock(r[k] || "")).length >= rows.length * .6); if (got.length) { got.forEach((d) => add(d, 99)); cur = null; } else if (at >= 0) { const long = cells(l).findIndex((_, k) => k !== at && rows.filter((r) => lasts(r[k] || "")).length >= rows.length * .6); (cur ? cur.lines : loose).push(...rows.map((r) => { const w = r.filter((c, k) => k !== at && k !== long && c && !/^[-–—]$/.test(c)).map(flat), c = clock(r[at] || ""), to = c && !c.to && long >= 0 && plus(c.from, lasts(r[long] || "")); return { ...c, ...(c ? { time: r[at] } : {}), ...(to ? { to } : {}), text: (w[0] || "") + (w.length > 1 ? ` (${w.slice(1).join(", ")})` : "") }; }).filter((x) => x.text)); } else if (cur) rows.forEach((r) => cur.lines.push(lineOf(flat(r.filter(Boolean).join(", "))))); i = j - 1; continue; }
    const h = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/.exec(l), li = /^(\s*)(?:[-*+•▪◦–]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(l), whole = !h && !li && /^\s*(?:\*\*|__)(.+?)(?:\*\*|__)\s*:?\s*$/.exec(l), t0 = joined(nameOf(bare(h ? h[2] : li ? li[2] : l).replace(/^[^\p{L}\d(\p{Sc}#@"“„«'‘¿¡]+(?=[\p{L}\d(\p{Sc}#@"“„«'‘¿¡])/u, ""), h || whole)).replace(ONDAY, ""); if (!t0) continue; const wl = !h && WHENLINE.exec(t0), t = wl && headline && (everyOf(wl[1], { sure: true }) || isDay(wl[1])) ? `${wl[1].replace(/[.:]$/, "")}: ${headline}` : t0;
    const big = !!(h || whole), deep = h ? h[1].length : whole ? 7 : li ? 8 + Math.min(8, li[1].replace(/\t/g, "  ").length) / 9 : 7.5, kid = li && li[1].length > 1; if (box && deep <= box.deep) box = null; if (big && round && deep <= round.deep) round = null;
    // what comes again, and weeks and deadlines with their date; not inside the list of a single day
    if (big && !isDay(t) && t.length < 80 && !everyOf(t, { head: true })) headline = t.replace(/[:：]$/, "");
    const free = t.length < 200 && !(li && cur && !cur.rep && !isWide(cur) && deep > cur.deep); const rite = free && big ? rhythmIn(t) : null; if (rite) headline = rite.rest; let e = rite || (free ? everyOf(t, { head: big, sure: !!li }) : null); if (e && !big && (AMOUNT.test(e.rest) || (!li && !/^\s*(?:\([^()]*\)\s*)?(?:,\s*(?=\d))?(?:[:：]|[–—-]\s|(?:(?:at|from|um|von|a\s+las?|de|à|alle|às)\s+)?\d{1,2}(?::\d\d|\s*[ap]\.?m|\s*(?:-|–|to|bis|a)\s*\d))/iu.test(e.cut)))) e = null;
    if (!e && free && li && (round || (tails.has(i) && !box)) && !isDay(t)) e = tailOf(t);
    if (!e && free && big && !isDay(t)) { const x = tailOf(t); if (x && x.rep.on && !/\s(?:for|to|of|on|in|at|the|an?|and|or|with)$/i.test(x.rest)) e = { ...x, cut: ":" }; }          // "Money date (30 minutes), first Sunday of the month"
    if (e) {
      let rest = e.rest, hour = null; const { until = null, since = null } = e;
      const only = rest.replace(/^(?:at|from|um|von|a\s+las?|à|alle|às|@)\s+/i, "").replace(/[:：]$/, ""); if (clock(only)) { hour = { ...clock(only), time: only }; rest = ""; } const note = /^\(([^()]+)\)$/.exec(rest) || (big && AMOUNT.test(rest) ? [0, rest] : null);
      if (cur && (!rest || (cur.title && rest.endsWith(cur.title))) && !big && !cur.lines.length && cur.title && cur === out[out.length - 1] && deep > cur.deep && e.rep.on && (cur.rep ? (cur.rep.on || []).join() === e.rep.on.join() : onlyWeekdays(cur.name) && wdays(cur.name).join() === e.rep.on.join())) { rest = rest || (cur.rep ? cur.title : `${cur.name} ${cur.title}`); out.pop(); }
      cur = add({ name: note ? `${e.say} (${note[1]})` : e.say, title: note ? "" : rest, rep: e.rep, li: !!li, over: box && deep > box.deep && (li || more(i)) ? box : null, ...(until ? { until } : {}), ...(since ? { since } : {}), ...(hour ? { hour } : {}) }, deep); if (big) { level = h ? deep : 7; round = { deep, n: e.rep.f === "WEEKLY" ? e.rep.n : 1 }; } continue;
    }
    const lim = t.length < 200 && LIMITED.exec(t), by = lim && dated(lim[2]), goal = t.length < 200 && MILESTONE.exec(t), due = goal && dated(goal[3]), fx = by && !by.rest ? { ...by, rest: lim[3] ? `${lim[1]}: ${lim[3]}` : lim[1] } : due && !due.rest ? { ...due, rest: `${goal[1]}: ${goal[2]}` } : free ? dated(t, !!li) : null;
    if (fx) { const x = add({ name: fx.name, title: fx.rest, fix: fx.fix, li: !!li, sup: headline }, deep); if (cur && !cur.li && !big && deep > cur.deep && !fx.name.startsWith("Week") && (isWide(cur) || goal)) { cur.lines.push(lineOf(t)); continue; } cur = x; level = h ? deep : 7; if (isWide(x)) box = x; continue; }
    const tail = big && !isDay(t) && /^(.{2,70}?)\s*[(–—:-]\s*([^()]{3,30}?)\)?$/u.exec(t), after = tail && isDay(tail[2]) && !/\s\S+\s\S+\s/.test(tail[2]);          // "Push day (Monday)"
    const day = after || (t.length < 160 && isDay(t) && (!kid || (box && box.li && deep > box.deep && onlyWeekdays(halves(t)[0])))); let [name, rest] = after ? [tail[2], tail[1]] : day ? halves(t) : [], hour = null;
    if (day) { [name, hour] = hourIn(name); if (!hour && rest && clock(rest)) { hour = { ...clock(rest), time: rest }; rest = ""; } }
    if (day && (big || name.length < 47 || LISTED.test(name))) {
      cur = add({ name, title: rest, li: !!li, ...(hour ? { hour } : {}) }, deep); level = h ? deep : 7; if (isWide(cur)) box = cur;
      if (round && deep > round.deep && onlyWeekdays(name)) { cur.rep = { f: "WEEKLY", n: round.n, on: wdays(name) }; cur.round = true; } continue;
    }
    const plain = t.replace(/[:：]$/, ""); if (!big && !li && OFFER.test(t)) { cur = null; continue; }
    if (big) {
      if (!title && !out.length && !PARTS.test(plain)) title = plain; if (ROUND.test(plain) && !(box && deep > box.deep && more(i))) { round = { deep, n: 1 }; cur = null; sec++; loose.push({ head: true, text: plain }); continue; }
      if (cur && !cur.li && (whole || deep > level) && !APART.test(t)) cur.lines.push({ head: true, text: plain }); else { cur = null; sec++; } if (!cur) loose.push({ head: true, text: plain }); continue;
    }
    if (cur && cur.li && (!li || (cur.rep && deep <= cur.deep))) cur = null; const xs = linesOf(t); for (const x of xs) if (x.from) x.raw = xs.length > 1 ? `${x.time} ${x.text}` : t; if (cur) cur.lines.push(...xs); else { if (!title && !li && !out.length && !xs[0].from && t.length < 60 && !/[.!?:]$/.test(t)) title = t; loose.push(...xs); }
  }
  const goals = out.filter((d) => d.fix && d.sup), twin = goals.some((d) => goals.some((x) => x.sup !== d.sup && +x.fix.from === +d.fix.from)); if (twin) for (const d of goals) { const s = d.sup.replace(/^(?:goal|ziel|meta|objetivo|objectif|obiettivo|priority)\s*#?\d*\s*[:：–—-]\s*/iu, "").replace(/\s*\([^()]*\)$/, ""), w = d.title.replace(new RegExp(`^${QNAME}\\s*[:：–—-]\\s*`, "iu"), ""); if (s && w && !w.toLowerCase().includes(s.toLowerCase())) d.title = `${s}: ${w}`; }          // "Q1 (by March 31): $300" under "Goal 2: Save $1,200"
  out.forEach(settle);
  // where each stands: weekdays under a dated week on its dates, under a month or in a part of their own again and again
  const spots = out.filter((d) => d.fix).map((d) => +d.fix.from), wides = Math.max(out.filter(isWide).length, spots.length > 2 && (Math.max(...spots) - Math.min(...spots)) / 864e5 > 60 ? 2 : 0); let top = null, again = "";
  for (let i = 0; i < out.length; i++) {
    const d = out[i]; if (isWide(d)) { top = d; d.kids = 0; continue; } if (d.rep || d.fix || !onlyWeekdays(d.name)) continue; const under = top && inside(d, top), list = daysIn(d.name), own = under && !WEEKHEAD.test(top.name) && !monthOf(top.name) && realDate(top.own || top.name, NEAR), long = own && own.days > 7, f = under && !long && (top.fix || (own && own.days > 1 ? own : null)); if (long) top.fix = { from: own.from, days: own.days };
    if (f) { const at = (x) => ({ from: addDays(f.from, (weekdayOf(x.day) - f.from.getDay() + 7) % 7), days: x.span || 1 }); if (!top.kids++) d.lines.unshift(...[...(top.title ? [{ text: top.title }] : []), ...top.lines.filter((l) => !l.from)].map((l) => ({ ...l, head: true }))); d.fix = at(list[0]); out.splice(i + 1, 0, ...list.slice(1).map((x, k) => ({ ...d, lines: d.lines.filter((l) => !l.head), id: `${d.id}.${k}`, fix: at(x) }))); i += list.length - 1; }
    else if ((under && (long || monthOf(top.name))) || (!under && wides > 1 && !d.habit)) { d.rep = { f: "WEEKLY", n: 1, on: wdays(d.name) }; if (under) { d.over = top; top.holds = true; } }
  }
  if (out.filter((d) => !d.rep && !d.fix && monthOf(d.name)).length > 1) { let m = null; for (const d of out) { const a = d.rep || d.fix ? null : monthOf(d.name); if (a) { m = a.from ? { d, from: a.from, to: addMonths(a.from, a.len) } : null; continue; } const r = m && !d.rep && !d.fix && !WEEKHEAD.test(d.name) ? realDate(d.own || d.name, NEAR) : null; if (r && (!inside(d, m.d) || r.from < m.from || r.from >= m.to)) d.fix = { from: r.from, days: r.days }; } }          // a first week of January by day below a table of months
  let days = out.filter((d) => !d.rep && !d.fix); const beside = out.filter((d) => (d.rep || d.fix) && !d.kids && (d.title || d.lines.length)); if (!days.length && beside.length && beside.every((d) => d.round)) { days = beside.splice(0); for (const d of days) delete d.rep; again = "week"; } if (days.some((d) => d.habit)) again = "week";
  if (days.some((d) => monthOf(d.name)) && (days.filter((d) => monthOf(d.name)).length > 1 || NTHMONTH.test(days[0].name))) {
    let over = null, week = 0, since = null, one = null; const counts = days.some((d, i) => i && new RegExp(`^${WEEKN}`, "iu").test(d.name) && !realDate(d.name)), has = (d, m) => d && !monthOf(d.name) && inside(d, m), nth = (d) => +(/\d+/.exec(d.name) || [0])[0], restart = days.filter((d, i) => i && monthOf(days[i - 1].name) && has(d, days[i - 1])).filter((d) => /^\p{L}+\s*1\b/u.test(d.name) || !nth(d)).length > 1;
    for (let i = 0; i < days.length; i++) {
      const d = days[i], m = monthOf(d.name); if (m && /20\d\d/.test(d.name)) m.sure = true; if (!m) { if (over && restart && inside(d, over.head)) { d.in = over.at; d.own = d.name; d.name = `${over.name}, ${d.name}`; } continue; }
      m.first = one = one || { no: m.no, from: m.from }; if (!has(days[i + 1], d)) { d.month = counts && !m.from ? { ...m, week } : m; week += 4 * m.len; over = null; continue; } let n = 0; for (let j = i + 1; has(days[j], d); j++) n = Math.max(n, /^(?:week|semana|woche|semaine|settimana)/i.test(days[j].name) ? nth(days[j]) : 0);
      over = { name: d.name.replace(/\s*\(.*$/, ""), at: { ...m, week }, head: d }; week += Math.max(4, n); d.gone = true; since = since || m.from; if (d.lines.length || d.title) days[i + 1].lines.unshift(...[...(d.title ? [{ text: d.title }] : []), ...d.lines.filter((l) => !l.from)].map((l) => ({ ...l, head: true })));
    }
    for (let i = days.length; i--;) if (days[i].gone) days.splice(i, 1);
    let was = null; for (const m of new Set(days.map((d) => d.month || d.in))) if (m && m.from && !m.sure) { while (was && m.from < was) m.from = addMonths(m.from, 12); was = m.from; }          // October after September is the one that comes next
    for (const d of beside) if (d.over && d.over.month && d.over.month.from) d.over.fix = { from: d.over.month.from, days: daysFrom(d.over.month.from, addMonths(d.over.month.from, d.over.month.len)) };
    days = days.filter((d) => !(d.holds && d.fix && !d.title && !d.lines.length)); for (const d of days) if (d.holds) delete d.fix; if (since && days[0] && !days[0].in && !days[0].month && /^\p{L}+\s*(?:1|one)\b/iu.test(days[0].name)) days[0].since = since;
  }
  if (!days.some((d) => d.month || d.in || monthOf(d.name))) days = inWeeks(days);
  const wd = (d) => (d.rep || d.fix || d.month || d.in || d.week || d.span || !onlyWeekdays(d.name) ? -1 : weekdayOf(d.own || d.name)), kinds = new Set(days.map(wd)).size; days.forEach((d, i) => { if (i && wd(d) >= 0 && wd(d) === wd(days[i - 1]) && (kinds > 1 || partOf(d) || partOf(days[i - 1]))) d.same = true; });          // "Saturday morning", "Saturday evening"
  days = [...days.filter((d) => !d.kids && (d.lines.length || d.title || (days.length > 1 && !beside.some((x) => x.over && x.over.id === d.id)))), ...beside];
  if (days.length && days.every((d) => d.rep) && loose.some((x) => x.from)) { const own = [], other = days.find((d) => JSON.stringify(d.rep) === '{"n":1,"f":"DAILY"}' && !d.over && !d.title); loose.forEach((x, i) => { if (x.from || (x.head && loose.slice(i + 1).find((y) => y.from || y.head) && !loose.slice(i + 1).find((y) => y.from || y.head).head)) own.push(x); }); if (other) other.lines.unshift(...own); else days.unshift({ name: "Every day", title: "", rep: { f: "DAILY", n: 1 }, lines: own, id: -1 }); }
  if (days.length === 1 && days[0].rep && !days[0].lines.some((l) => l.from) && L.filter((l) => l.trim()).length > 3 + days[0].lines.length) days = [];          // one "Every day: ..." in a long text is no plan
  if (!days.length) {          //  the day stands after the words: "Dentist on January 5 at 3 pm", "Team call: Monday, 10:00", "Read 10 pages every night", "BIO 101: Mon/Wed 9:00–10:15 AM, Room 204"
    let found = [], sup = ""; const spare = [], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], both = (a, b) => { const rest = b.replace(/^[\s,;:：)–—-]+/, ""), c = clock(rest), l = lineOf(rest); return c ? [{ ...c, time: rest, text: a }] : l.from && STARTS.test(rest) ? [{ ...l, text: `${a}, ${l.text}` }] : linesOf(one(`${a}${/^\s*[,;]/.test(b) ? "," : ""} ${rest}`)); };
    for (const l of L) {
      const up = /^\s*#{1,6}\s+(.+)$/.exec(l) || /^\s*(?:\d{1,3}[.)]\s+)?(?:\*\*|__)([^*_]{2,60}?)[:：]?(?:\*\*|__)[:：]?\s*$/.exec(l) || /^\d{1,3}[.)]\s+(?:\*\*|__)([^*_]{2,60}?)[:：]?(?:\*\*|__)/.exec(l) || /^[-*+•]\s+(?:\*\*|__)([^*_]{2,60}?)[:：]?(?:\*\*|__)[:：]?\s*$/.exec(l); if (up) sup = bare(up[1]);
      const t = bare(l.replace(/^\s*(?:[-*+•]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?|^\s*#+\s+/, "")); if (t.length > 200 || /^\s*\|/.test(l)) continue; const e = t.length < 160 && tailOf(t), was = found.length; if (e && (e.rep.on || !/^\s*#{1,6}\s/.test(l))) { found.push({ name: e.say, title: "", rep: e.rep, lines: linesOf(e.rest), ...(e.since ? { since: e.since } : {}), ...(e.until ? { until: e.until } : {}) }); continue; }
      for (const m of t.matchAll(/(?:\s*[–—:-])?\s+(renews?|expires?|ends?|starts?|begins?|opens?|closes?|departs?|arrives?|is\s+due)\s+(?=[\p{L}\d])|\s*(?:[:–—,(]|\s-|\b(?:on|am|le|el|il)\b)\s+?(?=[\p{L}\d])|\s*\((?=[\p{L}\d])/giu)) {
        const rest = t.slice(m.index + m[0].length), real = realDate(rest), many = real ? null : new RegExp(`^${DAYLIST}`, "iu").exec(rest), d = real ? null : DAY.exec(rest), n = real ? real.end : many ? many[0].length : d ? d[0].length : 0; if (!n || !m.index || /\?|[.!]\s+\p{Lu}/u.test(t)) continue;
        if (many && wdays(many[0]).length > 1) { const x = both(t.slice(0, m.index), rest.slice(n)); for (const k of wdays(many[0])) found.push({ name: WEEK[k], title: "", lines: x.map((y) => ({ ...y })) }); break; }
        found.push({ name: rest.slice(0, n).trim(), title: "", over: null, sup, lines: [lineOf(one(`${t.slice(0, m.index).replace(m[1] ? /\s*[–—:-]$/ : /$^/, "")}${m[1] ? ` ${m[1]}` : ""} ${rest.slice(n).replace(/^[\s,)–—-]+/, "").replace(/^([^()]*)\)$/, "$1")}`))] }); break;
      }
      if (found.length === was) spare.push(...linesOf(t).filter((x) => x.from));
    }
    const words = (d) => (d.lines[0] || {}).text || "", twice = found.some((d, i) => d.sup && found.some((x, j) => j < i && x.sup && x.sup !== d.sup && words(x) === words(d))); if (twice) for (const d of found) if (d.sup && words(d) && !words(d).startsWith(d.sup)) d.lines[0].text = `${d.sup}: ${words(d)}`; for (const d of found) { delete d.sup; delete d.over; }
    if (found.length > 2 && found.every((d) => onlyWeekdays(d.name)) && found.some((d, i) => i && (weekdayOf(d.name) + 6) % 7 <= (weekdayOf(found[i - 1].name) + 6) % 7)) found = [1, 2, 3, 4, 5, 6, 0].map((k) => ({ name: WEEK[k], title: "", lines: found.filter((d) => wdays(d.name).includes(k)).flatMap((d) => d.lines).sort((a, b) => (a.from ? a.from[0] * 60 + a.from[1] : -1) - (b.from ? b.from[0] * 60 + b.from[1] : -1)) })).filter((d) => d.lines.length);
    if (spare.length && found.length && found.every((d) => d.rep)) found.unshift({ name: "Every day", title: "", rep: { f: "DAILY", n: 1 }, lines: spare });
    if (found.length > 1 || (found.length && loose.filter((x) => x.from).length < 2 && (!found[0].rep || found[0].lines[0].from || L.filter((l) => l.trim()).length < 4))) days = found;
    if (days.length === 1 && title && days[0].lines[0].text.startsWith(title)) title = ""; if (days === found && title && found.some((d) => words(d) && title.startsWith(words(d).split(/ \(|, /)[0]) && title.length < words(d).length + 24 && realDate(title.slice(words(d).split(/ \(|, /)[0].length).replace(/^[\s:–—(,-]+(?:on\s+)?/, ""), NEAR))) title = "";
  }
  if (!days.length && loose.filter((x) => x.from).length > 1) days = [{ name: "", title: "", lines: loose.filter((x) => x.head || x.from || !/[.!:]$/.test(x.text)) }];          // one day with its hours
  if (!days.length) { const x = fromPaste(text, "").find((x) => x.days); if (x) { days = x.days.map((d) => ({ name: d.name || "", title: "", lines: d.lines.map((l) => (l.head ? l : { ...(hoursOf(l.time) || {}), time: l.time, text: l.text + (l.sets ? `, ${l.sets} x ${l.reps || ""}` : "") })) })); title = title || x.title; } }
  if (!/birthday|geburtstag|cumplea|anniversaire|compleann|anivers/i.test(text)) inYears(days, NEAR); if (days.length > 1 && days.every((d) => !d.rep && !d.fix && realDate(d.name))) { const on = (d) => +realDate(d.own || d.name, NEAR).from; days.sort((a, b) => on(a) - on(b)); }
  if (days.length === 1 && !days[0].lines.length) days = []; const about = [title, ...L.filter((l) => l.trim()).slice(0, 2).map(bare)].join(" ").slice(0, 300);
  if (!again && days.length > 1 && days.every((d) => !d.rep && !d.fix && !(d.week > 1) && onlyWeekdays(d.name)) && days.some((d) => /^(?:weekdays|week-?ends)$/i.test(d.name))) again = "week";
  if (!again && days.length && days.every((d) => !d.rep && !d.fix && (!d.name || onlyWeekdays(d.name))) && !/(?:^|[^\p{L}])(?:meals?|menu|dinners?|trip|travel|itinerary|vacation|holiday|next week|this week)(?!\p{L})/iu.test(about) && /(?:^|[^\p{L}])(?:weekly|daily|routine|habits?|timetable|semester|term|class(?:es)?|every (?:week|day)|each (?:week|day))(?!\p{L})/iu.test(about)) again = days[0].name ? "week" : "day";
  const year = +(/(?:^|\D)(20\d\d)(?!\d)/.exec(title) || [0, 0])[1]; if (year === NEAR.getFullYear() + 1) for (const d of days) if (d.rep && !d.over && !d.since) d.begin = new Date(year, 0, 1);          // "My 2027 plan"
  return { title: title.slice(0, 80) || (days.length > 1 ? "My plan" : days.length && days[0].title ? days[0].title.slice(0, 80) : days.length && days[0].lines.length === 1 ? days[0].lines[0].text.slice(0, 80) : days.length && days[0].rep ? ((days[0].lines.find((l) => l.from && l.text) || {}).text || days[0].name).slice(0, 80) : "My day"), days, again };
}
/** The first day when the plan does not name one: the next Monday for weeks, that weekday, else the next Saturday */
export function firstDay(days, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), top = days.find((d) => !d.rep && !d.fix) || {}, whole = top.own || top.name || "", name = (PART.exec(whole) || [0, whole])[1].trim(), real = realDate(name, now); if (real) return real.from; if (top.since && onMonday(top.since) >= today) return onMonday(top.since);
  const begin = (days.find((d) => d.begin) || {}).begin; if (goalsOnly(days)) return begin || addDays(today, 1);
  if (!name) { if (begin && days.every((d) => d.rep)) return begin; const own = top.lines ? [] : days.map((d) => d.fix || (d.over || {}).fix).filter(Boolean).map((f) => +f.from); return own.length ? new Date(Math.min(...own)) : addDays(today, 1); }
  const by = (top.month || top.in || {}).from; if (by) return by; if (top.month) return today.getDate() === 1 ? today : new Date(today.getFullYear(), today.getMonth() + 1, 1);
  if (top.starts >= 0) return addDays(today, (top.starts - today.getDay() + 7) % 7 || 7); if (/^week 1, (?:sun|dom|son|dim)/i.test(name)) return addDays(today, 7 - today.getDay()); if (/^(?:week|semana|woche|semaine|settimana)s?\b/i.test(name)) return addDays(today, (8 - today.getDay()) % 7 || 7); if (/^\p{L}+\s*(?:\d|one)/iu.test(name)) return addDays(today, (6 - today.getDay() + 7) % 7 || 7);
  for (let i = 1; i < 8; i++) if (datesOf([{ name }], addDays(today, i))[0].from.getTime() === addDays(today, i).getTime()) return addDays(today, i); return addDays(today, 1);
}
/** "Saturday morning" -> "Morning"; a day whose title is only that, too */
const partOf = (d) => { const m = /\s(morning|afternoon|evening|night)s?$/i.exec(d.name || ""), s = m ? m[1] : PARTS.test(d.title || "") ? d.title : ""; return s && s[0].toUpperCase() + s.slice(1); };
/** What goes into the calendar: a line for each day that has something without an hour, and one for each hour */
export function eventsOf({ title, days }, start, when = whenOf(days, start)) {
  const brief = (days.length > 1 || (days.length && title === days[0].name)) && days.every((d) => d.title || d.lines.reduce((n, l) => n + (l.head || l.from ? 0 : l.text.length + 2), 0) <= 92);
  return days.flatMap((d, i) => {
    const w = when[i], free = d.lines.filter((l) => !l.head && (!l.from || w.days > 1)), hours = w.days > 1 ? [] : d.lines.filter((l) => l.from), about = d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n");
    const own = !(d.fix || realDate(d.name)), all = free.map((l) => l.text).join(", "), told = title === "My plan" || title.length > 44 || (brief && all.length <= 90) || !own, short = (s) => (s.length > 90 ? `${s.slice(0, 88).replace(/[,;\s]+\S*$/, "")}…` : s), turn = w.rep ? { rep: w.rep, until: w.until } : {}, part = d.rep ? "" : partOf(d), pre = part ? `${part}: ` : "", whole = d.title && !(part && all) ? { ...w, name: d.title, about } : free.length === 1 ? { ...w, name: pre + (free[0].time ? `${free[0].text}, ${free[0].time}` : free[0].text), ...(d.lines.some((l) => l.head) && !hours.length ? { about: d.lines.filter((l) => l.head).map((l) => l.text).join("\n") } : {}) } : free.length || !d.lines.length ? { ...w, name: days.length > 1 && d.name && own ? (told && all ? short(onlyWeekdays(d.name) ? pre + all : `${d.name}: ${all}`) : `${title}: ${d.name}`) : told && all ? short(all) : title, about } : null;
    return [...(whole ? [{ ...whole, i }] : []), ...hours.map((l) => ({ from: w.from, at: l.from, to: l.to, name: l.text || title, i, ...turn, ...(hours.length === 1 && d.lines[0] === l && d.lines.length > 1 && d.lines.slice(1).every((x) => x.head) ? { about: d.lines.slice(1).map((x) => x.text).join("\n") } : {}) }))];
  });
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), key = (d) => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(), p2 = (n) => String(n).padStart(2, "0"), iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const say12 = (() => { try { return /[ap]/i.test(new Date(2027, 0, 1, 15).toLocaleTimeString([], { hour: "numeric" })); } catch { return false; } })(), hm = ([h, m]) => (say12 ? `${h % 12 || 12}${m ? `:${p2(m)}` : ""}${h < 12 ? "a" : "p"}` : `${h}:${p2(m)}`);
const firstOfWeek = (() => { try { const l = new Intl.Locale(navigator.language), i = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; return i.firstDay % 7; } catch { return /-(?:US|CA|MX|BR|JP|IN|AU)$/i.test((typeof navigator === "undefined" ? "" : navigator.language) || "") ? 0 : 1; } })();

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], nthSay = (n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
/** Do real dates stand in the plan? Then it opens on them, for everybody */
export const onDates = (days) => days.some((d) => d.since || (!d.rep && !!(d.fix || (d.in || {}).from || (d.month || {}).from || realDate(d.own || d.name, NEAR))));
/** What comes again, in words: "Every Friday", "Monday to Friday", "First Sunday of the month" */
export function sayOf({ rep, from }) {
  const n = rep.n, each = (one) => (n === 2 ? `Every other ${one}` : n > 2 ? `Every ${nthSay(n)} ${one}` : `Every ${one}`), on = [...(rep.on || [from.getDay()])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  if (rep.f === "DAILY") return each("day"); if (rep.f === "YEARLY") return each("year"); if (rep.nth) return `${["First", "Second", "Third", "Fourth"][rep.nth - 1] || "Last"} ${NAMES[on[0]]} of the month`;
  if (rep.f === "MONTHLY") return n === 3 ? "Every three months" : rep.date === -1 ? "Last day of the month" : `${each("month")}, on the ${nthSay(rep.date || from.getDate())}`;
  return on.length === 7 && n < 2 ? "Every day" : on.join() === "1,2,3,4,5" && n < 2 ? "Monday to Friday" : on.length === 1 ? each(NAMES[on[0]]) : `${n === 2 ? "Every other" : "Every"} ${on.map((k) => NAMES[k].slice(0, 3)).join(", ")}`;
}
/** Can the whole of it come again? A plain week or a plain day can; a trip, weeks one after the other and real dates can't */
const roundOf = (days) => (!days.length || days.some((d) => d.rep || d.fix || d.month || d.in || d.week > 1 || realDate(d.name)) ? "" : days.length === 1 && !days[0].name ? "day" : days.every((d) => onlyWeekdays(d.name)) && new Set(days.map((d) => d.own || d.name)).size === days.length ? "week" : "");
const AGAINS = { week: [["", "Once"], ["0", "Every week"], ["4", "For 4 weeks"], ["8", "For 8 weeks"], ["12", "For 12 weeks"]], day: [["", "Once"], ["d", "Every day"], ["5", "Monday to Friday"], ["w", "Every week"]] };

export default ({ root, $, inside, calm, touch, save, copy, say, nameOf, turn }) => {
  const again = $("[data-again]"), often = $("[data-again] select"); let kind = "", turns = "", chosen = false;
  const el = $(".pl"), input = $("[data-start]"), day = (o) => new Date(2027, 1, o + firstOfWeek).toLocaleDateString(undefined, { weekday: "short" }); let start = null, moved = false, picked = 0, last = null, shown = null, sent = null;          // sent: what came in a link
  input.addEventListener("change", () => { const [y, m, d] = input.value.split("-").map(Number); if (!y) return; start = new Date(y, m - 1, d); moved = true; if (last) { set(last); shown(last, 0); } });
  if (often) often.addEventListener("change", () => { turns = often.value; chosen = true; if (last) { set(last); shown(last, 0); } });
  const lastOf = (h, more) => new Date(Math.max(...h.when.map((w) => +(w.rep ? w.until || addDays(w.from, more) : addDays(w.from, w.days - 1))))), grid = (m) => addDays(m, -((m.getDay() - firstOfWeek + 7) % 7)), months = (h) => { const a = h.base, b = lastOf(h, 62); return Math.max(1, Math.min(24, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1)); };          // what has no end shows about three months
  /** The month it opens on. A plan from December 28 stands in January's first row already */
  const baseOf = (h) => { const a = h.when[0].from, next = new Date(a.getFullYear(), a.getMonth() + 1, 1); return a >= grid(next) && lastOf(h, 62) >= next ? next : new Date(a.getFullYear(), a.getMonth(), 1); };
  /** A plain week or day again and again, the way the person chose */
  function rounds(days, when) {
    if (!kind || !turns) return [days, when]; const first = new Date(Math.min(...when.map((w) => +w.from))), until = +turns > 0 && kind === "week" ? addDays(first, 7 * turns - 1) : null, all = [], at = [], text = (d) => JSON.stringify([d.id, d.title, d.lines]);
    days.forEach((d, i) => {
      const w = when[i], on = kind === "day" ? (turns === "5" ? [1, 2, 3, 4, 5] : [w.from.getDay()]) : Array.from({ length: w.days }, (_, k) => (w.from.getDay() + k) % 7), k = kind === "week" && d.id != null ? all.findIndex((x) => text(x) === text(d)) : -1; if (k >= 0) { at[k].rep.on.push(...on); return; }          // "Weekdays" with hours are five days, and one line here
      let from = w.from; while (!on.includes(from.getDay())) from = addDays(from, 1); all.push(d); at.push({ ...w, from, days: 1, rep: turns === "d" ? { f: "DAILY", n: 1 } : { f: "WEEKLY", n: 1, on }, until });
    });
    return [all, at];
  }
  function set(h) {
    h.src = h.src || h.days; [h.days, h.when] = h.src.length ? rounds(h.src, whenOf(h.src, start)) : [h.src, [{ from: start, days: 1 }]];
    if (h.days.some((d, i) => d.week || d.fix || h.when[i].rep)) { const by = h.when.map((_, i) => i).sort((a, b) => h.when[a].from - h.when[b].from || !!h.when[a].rep - !!h.when[b].rep || a - b); h.days = by.map((i) => h.days[i]); h.when = by.map((i) => h.when[i]); }
    h.events = h.days.length ? eventsOf(h, start, h.when) : []; h.base = baseOf(h); h.pages = months(h); picked = 0;
  }
  const dm = { day: "numeric", month: "short" }, spanOf = (w) => (w.until ? `${w.from.toLocaleDateString(undefined, dm)} – ${w.until.toLocaleDateString(undefined, w.until.getFullYear() === w.from.getFullYear() ? dm : { ...dm, year: "numeric" })}` : `from ${w.from.toLocaleDateString(undefined, dm)}`);
  /** One day: marked in the month, and on top of the list below it */
  function pick(i, now) {
    picked = i; for (const c of el.querySelectorAll(".d[data-i]")) c.classList.toggle("sel", c.dataset.i.split(" ").includes(String(i)));
    const list = $(".pl-day", el), one = $(`[data-d="${i}"]`, el); if (one) list.scrollTo({ top: i ? one.offsetTop - list.offsetTop : 0, behavior: now || calm ? "auto" : "smooth" });
  }
  const words = $(".mk-say h1"), line = $(".mk-say > p:not(.mk-note)"), were = words && [words.innerHTML, line.textContent];
  const tool = {
    /** A plan that came in a link (planlink.js): its words, or nothing */
    async open(hash) { const { fromLink } = await import("./planlink.js"), x = await fromLink(hash); if (!x) return ""; sent = x; return x.text; },
    /** Then this page is for the one who got it: its headline, and the calendar button first */
    came(on) {
      const row = $(".btns"), send = $("[data-do=send]"), ics = $("[data-do=ics]"), [a, b, c] = root.dataset.came.split("|"); words.replaceChildren(); if (!on) [words.innerHTML, line.textContent] = were;
      else { for (const [i, w] of [a, b].entries()) { const s = document.createElement("span"); s.textContent = w; if (i) s.className = "shine"; words.append(s); } line.textContent = c; }
      ics.className = on ? "btn primary" : "btn line"; send.className = on ? "btn line" : "btn primary"; row.prepend(on ? ics : send); if (on) { const x = document.createElement("button"); x.hidden = true; x.type = "button"; x.dataset.do = "plancame"; root.append(x); x.click(); x.remove(); }          // for our own count: one more, nothing else
    },
    async read(text, next, held) {
      const p = planIn(text); if (!held || held.text !== text) moved = moved && !!held && held.src.length === p.days.length && !p.days.some((d) => d.fix || realDate(d.name)); if (sent) { moved = !!sent.start && sent.start >= new Date(new Date().setHours(0, 0, 0, 0)); if (moved) start = sent.start; } if (!moved || !start) start = firstDay(p.days); input.value = iso(start);
      if (often) { const k = roundOf(p.days); if (k !== kind) { chosen = false; kind = k; often.innerHTML = (AGAINS[k] || []).map(([v, w]) => `<option value="${v}">${w}</option>`).join(""); } if (!chosen) turns = !k || !p.again ? "" : k === "week" ? "0" : "d"; if (k && sent && sent.round) { const r = sent.round === "n" ? "" : sent.round; if (AGAINS[k].some(([v]) => v === r)) { turns = r; chosen = true; } } if (k) often.value = turns; again.hidden = !k; } sent = null;
      const h = { ...p, none: p.days.length ? "" : "I found no days in it. It can read “Day 1”, “Monday”, “January 5”, “Every Friday” or lines like “9:00 Dentist”." }; set(h); last = h; return h;
    },
    async draw(h, at) {
      const m = new Date(h.base.getFullYear(), h.base.getMonth() + at, 1), first = grid(m), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), rows = Math.ceil(((m.getDay() - firstOfWeek + 7) % 7 + n) / 7), on = new Map(); el.hidden = false;
      const room = Math.max(1, Math.floor(((el.clientHeight * .47 || 290) / rows - 20) / 17.5)), seldom = (w) => (!w.rep ? 0 : w.rep.f === "DAILY" || (w.rep.on || []).length > 4 ? 2 : 1), was = h.when[picked];          // room: how many lines a day has under its number
      const put = (w, i, from) => { for (let k = 0; k < w.days; k++) { const q = key(addDays(from, k)); if (!on.has(q)) on.set(q, []); on.get(q).push([i, k, w.days]); } };
      h.when.forEach((w, i) => { if (!w.rep) put(w, i, w.from); else for (let q = 1 - w.days; q < rows * 7; q++) { const d = addDays(first, q); if ((!w.until || d <= w.until) && falls(w.rep, d, w.from)) put(w, i, d); } }); for (const x of on.values()) x.sort((a, b) => b[2] - a[2] || seldom(h.when[a[0]]) - seldom(h.when[b[0]]) || a[0] - b[0]);          // the long ones on top, so that a strip runs through; what comes every day last
      if (!was || !(was.rep ? was.from < addDays(first, rows * 7) && (!was.until || was.until >= m) : was.from.getMonth() === m.getMonth() || (!at && !picked))) picked = Math.max(0, h.when.findIndex((w) => w.from >= m || (w.rep ? w.until || m : addDays(w.from, w.days - 1)) >= m));
      const cell = (q) => {
        const d = addDays(first, q), all = on.get(key(d)) || [], things = all.flatMap(([i, k, len]) => h.events.filter((e) => e.i === i && (!e.at || !k)).map((e) => ({ o: len > 1 ? -1 : seldom(h.when[i]), t: e.at ? e.at[0] * 60 + e.at[1] : -1, say: e.at ? `<s><b>${hm(e.at)}</b> ${esc(e.name)}</s>` : `<u class="${k ? "go" : ""}${k < len - 1 ? " on" : ""}">${k && q % 7 ? "&nbsp;" : esc(e.name.replace(`${h.title}: `, ""))}</u>` }))).sort((a, b) => a.o - b.o || a.t - b.t), more = things.length - room;
        return `<${all.length ? "button type=\"button\"" : "div"} class="d${d.getMonth() === m.getMonth() ? "" : " out"}${all.length ? " has" : ""}"${all.length ? ` data-i="${all.map(([i]) => i).join(" ")}"` : ""}><i>${d.getDate()}${more > 0 ? `<em>+${more}</em>` : ""}</i>${things.slice(0, room).map((x) => x.say).join("")}</${all.length ? "button" : "div"}>`;
      };
      const held = el.contains(document.activeElement) && document.activeElement.dataset.go, short = { weekday: "short", day: "numeric", month: "short" }, list = h.days.map((d, i) => {
        const w = h.when[i], title = d.title || (realDate(d.name) || (weekdayOf(d.name) >= 0 && /^\p{L}+(?:-feira)?$/u.test(d.name)) ? "" : d.name);          // "Mon, Dec 28" says Monday already
        if (w.rep) return `<section data-d="${i}"><h4>${esc(sayOf(w))}<span>${esc(spanOf(w))}</span></h4><ul>${d.title ? `<li class="sub" dir="auto">${esc(d.title)}</li>` : ""}${d.lines.map((l) => (l.head ? `<li class="sub">${esc(l.text)}</li>` : `<li dir="auto">${l.time ? `<time>${esc(l.time)}</time>` : ""}<span>${esc(l.text)}</span></li>`)).join("")}</ul></section>`;
        return `<section data-d="${i}"><h4>${esc(w.from.toLocaleDateString(undefined, short))}${w.days > 1 ? ` – ${esc(addDays(w.from, w.days - 1).toLocaleDateString(undefined, { day: "numeric", month: "short" }))}` : ""}${title ? `<span dir="auto">${esc(title)}</span>` : ""}</h4><ul>${d.lines.map((l) => (l.head ? `<li class="sub">${esc(l.text)}</li>` : `<li dir="auto">${l.time ? `<time>${esc(l.time)}</time>` : ""}<span>${esc(l.text)}</span></li>`)).join("")}</ul></section>`;
      });
      el.innerHTML = `<div class="pl-top"><b>${esc(m.toLocaleDateString(undefined, { month: "long", year: "numeric" }))}</b>${h.pages > 1 ? `<span><button type="button" data-go="-1" aria-label="Month before"${at ? "" : " disabled"}>‹</button><button type="button" data-go="1" aria-label="Next month"${at < h.pages - 1 ? "" : " disabled"}>›</button></span>` : ""}</div><div class="pl-week">${Array.from({ length: 7 }, (_, k) => `<span>${esc(day(k))}</span>`).join("")}</div><div class="pl-grid" style="--rows:${rows}">${Array.from({ length: rows * 7 }, (_, q) => cell(q)).join("")}</div><div class="pl-day" tabindex="0" role="region" aria-label="All days">${list.join("")}</div>`;
      pick(picked, true); if (held) ($(`[data-go="${held}"]:enabled`, el) || $("[data-go]:enabled", el) || el).focus({ preventScroll: true });
      shown = (x, i) => { tool.draw(x, i); };
    },
    press() {},
    thing: (h) => ({ kind: "plan", title: h.title, days: h.days.map((d, i) => ({ name: [h.when[i].rep ? sayOf(h.when[i]) : d.name, d.title].filter(Boolean).join(": "), lines: d.lines.map(({ time, text, head }) => ({ time: time || "", text, ...(head ? { head } : {}) })) })) }),
    DO: {
      ics(h) {
        const me = navigator.userAgent, name = save(nameOf(h.title, "ics"), icsFile(h.title, h.events), "text/calendar"), next = /Instagram|FBA[NV]|FB_IAB|Snapchat|musical_ly|Bytedance|TikTok|\bLine\//i.test(me) ? "Nothing happened? This app’s own browser can’t save files. Open the page in Safari or Chrome, or take “Google, one entry”."
          : /iP(hone|ad|od)/.test(me) ? "Your iPhone asks if it should add the days. If it only saves a file, open this page in Safari." : /Android/.test(me) ? "Saved. Open the file and your calendar asks if it should add the days. If yours can’t, take “Google, one entry”."
            : root.dataset.came ? `Saved ${name}. Open it and your calendar asks if it should add the days. In Google Calendar: Settings, then Import.` : ""; if (!next) return name; say(next); return null;
      },
      /** The plan as a link: on a phone to somebody at once, on a computer into the clipboard */
      async send(h) {
        const { packed, linkTo, fits, LONG } = await import("./planlink.js"), url = fits(h.text) ? linkTo(await packed(h.text), { start: moved ? start : null, round: chosen ? turns || "n" : null }) : ""; if (!url || url.length > LONG) { say("That is too much for one link. Save the file and send that."); return null; }
        const day = !moved && onDates(h.src) ? "Whoever opens it can put it in their own calendar." : moved ? `It starts on ${start.toLocaleDateString(undefined, { day: "numeric", month: "long" })} for everybody who opens it.` : "Whoever opens it picks their own first day.", look = document.createElement("a"); look.href = url; look.target = "_blank"; look.textContent = "See it the way they do"; 
        if (touch && navigator.share) { try { await navigator.share({ title: h.title, text: h.title, url }); say(day, look); return null; } catch (e) { if (e && e.name === "AbortError") return null; } }
        say(...((await copy(url)) ? [`Link copied. ${day}`, look] : ["Your browser did not allow it. This is the link:", look])); return null;
      },
      google(h) {
        const a = h.when[0].from, z = lastOf(h, 0), e = h.events, whole = e.length !== 1 || !e[0].at, one_ = e.length === 1 && e[0].rep, ymd = (d) => iso(d).replace(/-/g, ""), t = ([H, M]) => `T${p2(H)}${p2(M)}00`, f = e[0], to = f && f.at && (f.to || [Math.min(23, f.at[0] + 1), f.at[1]]);
        const about = h.days.map((d, i) => `${h.when[i].rep ? `${sayOf(h.when[i])} (${spanOf(h.when[i])})` : h.when[i].from.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}${d.title ? `: ${d.title}` : ""}\n${d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n")}`).join("\n\n").slice(0, 1500);
        const u = new URL("https://calendar.google.com/calendar/render"); u.searchParams.set("action", "TEMPLATE"); u.searchParams.set("text", whole && !one_ ? h.title : f.name); if (one_) u.searchParams.set("recur", ruleOf(f)); u.searchParams.set("dates", whole ? `${ymd(a)}/${ymd(one_ ? addDays(a, f.days) : addDays(z, 1))}` : `${ymd(f.from)}${t(f.at)}/${ymd(f.from)}${t(to)}`); u.searchParams.set("details", about); window.open(u, "_blank", "noopener"); say(one_ ? "Google Calendar opened with it. It comes again by itself." : "Google Calendar opened with the whole plan as one entry. For one entry each, take the file."); return null;
      },
      async list(h) { const t = h.days.map((d, i) => `${h.when[i].rep ? `${sayOf(h.when[i])} (${spanOf(h.when[i])})` : h.when[i].from.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}${h.when[i].days > 1 && !h.when[i].rep ? ` – ${addDays(h.when[i].from, h.when[i].days - 1).toLocaleDateString(undefined, { day: "numeric", month: "long" })}` : ""}${d.title ? `: ${d.title}` : ""}\n${d.lines.map((l) => (l.head ? l.text : `- ${l.time ? `${l.time} ` : ""}${l.text}`)).join("\n")}`).join("\n\n"); say((await copy(`${h.title}\n\n${t}`)) ? "Copied, with the real dates in it." : "Your browser did not allow it."); return null; },
    },
    async piece(got, text) {
      const p = planIn(text), start = firstDay(p.days, new Date(2027, 0, 1)), when = whenOf(p.days, start), e = eventsOf(p, start).sort((a, b) => a.from - b.from).slice(0, 3), clock = ([h, m]) => new Date(2027, 0, 1, h, m).toLocaleTimeString(undefined, m ? { hour: "numeric", minute: "2-digit" } : { hour: "numeric" }); got.classList.add("leaves"); if (!when.length) return;
      got.innerHTML = e.map((x) => `<div><time><i>${esc(x.from.toLocaleDateString(undefined, { month: "short" }))}</i><b>${x.from.getDate()}</b></time><p dir="auto">${esc(x.name)}<small>${x.rep ? esc(`${sayOf(x)}${x.at ? `, ${clock(x.at)}` : ""}`) : x.at ? esc(`${clock(x.at)}${x.to ? ` – ${clock(x.to)}` : ""}`) : x.days > 1 ? `${x.days} days` : esc(x.from.toLocaleDateString(undefined, { weekday: "long" }))}</small></p></div>`).join("");
    },
  };
  el.addEventListener("click", (e) => { const g = e.target.closest("[data-go]"), d = e.target.closest("[data-i]"); if (g) turn(+g.dataset.go); else if (d) pick(+d.dataset.i.split(" ")[0]); });
  return tool;
};
