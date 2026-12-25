// What still counts in a chat: every detail the person gave, each with its newest value, and the to-dos that are still open.
// The rules ("no gold", "under 250 words") are found by Detail Lock's own code (../assets/stage/real/, made from extension-next/core).
// The plain facts (who, when, how much, how many), and a change of one value inside a longer sentence, are found here.
// Checked with research/seo/carry_cases.mjs (chats written for it) and research/seo/chats.py (public ones). No AI.

import { behind } from "../shelf/older.js";
import { emptyLedger, addMessage, active, remove } from "../assets/stage/real/ledger.js";
import { todosOf, clauses, tidy, keywords } from "../assets/stage/real/heuristics.js";

export const one = (s) => String(s || "").replace(/\s+/g, " ").trim();
export const bare = (t) => one(t).toLowerCase().replace(/[’]/g, "'").replace(/[^\p{L}\p{N}$€£%]+/gu, " ").trim();

// ------------------------------------------------ values: a date, a sum, a time, a number of things
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)", LONG = "(?:January|February|March|April|May|June|July|August|September|October|November|December)";
const DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)days?", NUM = "(?:\\d[\\d.,]*\\d|\\d|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)";
const PER = "(?:\\s?(?:(?:a|an|per|each|every)\\s|/\\s?)(?:day|week|month|year|hour|night|person|piece|session)\\b)?";
const NOT_A_THING = "(?:to|in|on|at|of|and|or|more|less|by|from|the|an?|for|is|are|was|were|per|times?|x|but|with|if|so|as|that|which|who|we|i|he|she|it|you|they|not|no|do|does|did|until|till|before|after|o|am|pm|th|st|nd|rd|than|then|only|years? old|year old|let|felt|feels?|would|should|could|might|will|can|seems?|sounds?|looks?|works?)\\b";
const KINDS = [
  ["date", new RegExp(`\\b(?:${DAY},? (?:the )?)?(?:${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?(?!\\d|:)(?:,? \\d{4})?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH}(?: \\d{4})?)\\b|\\b\\d{1,2}[/.]\\d{1,2}[/.]\\d{2,4}\\b`, "gi")],
  ["money", new RegExp(`[$€£¥]\\s?\\d(?:[\\d.,]*\\d)?(?:\\s?(?:k|thousand|million)\\b)?${PER}|\\b\\d[\\d.,]*\\s?(?:k |thousand |million )?(?:euros?|dollars?|pounds?|bucks|usd|eur|gbp|chf|francs?|yen|rupees?|pesos?)\\b${PER}|\\b\\d[\\d.,]*k\\b${PER}`, "gi")],
  ["time", /\b\d{1,2}(?::\d\d)? ?[ap]\.?m\b|\b\d{1,2}:\d\d\b/gi],
  ["count", new RegExp(`\\b${NUM}(?:\\+)?[ -](?!${NOT_A_THING})(\\p{L}+)${PER}|\\b\\d(?:[\\d.,]*\\d)?\\s?(%|percent\\b)`, "giu")],
  ["weekday", new RegExp(`\\b${DAY}\\b`, "gi")],
  ["month", new RegExp(`\\b${LONG}\\b`, "g")],
];
const UNIT = { min: "minute", hr: "hour", h: "hour", m: "meter", metre: "meter", kid: "child", children: "child", people: "person", "%": "percent" };
/** "Rent is $900 from March" → [{ kind: "money", text: "$900", i }, { kind: "month", text: "March", i }] */
export function valuesOf(text) {
  const out = []; let rest = String(text).replace(NUMBERED, (m) => "\u0001".repeat(m.length));      // "step 1" is a name, not a number of things
  for (const [kind, re] of KINDS) rest = rest.replace(re, (m, ...a) => { const i = a.find((x) => typeof x === "number"), w = kind === "count" ? String(a[0] || a[1]).toLowerCase() : "", s = w.replace(/ies$/, "y").replace(/s$/, ""), per = (/(?:\b(?:an?|per|each|every)\s|\/\s?)(day|week|month|year|hour|night|person|piece|session)$/i.exec(m.trim()) || [])[1] || ""; out.push({ kind, unit: UNIT[w] || UNIT[s] || s, per: per.toLowerCase(), text: m.trim(), i }); return "\u0001".repeat(m.length); });
  return out.sort((x, y) => x.i - y.i);
}
const PROPER = behind(String.raw`(?<=[\p{L}\p{N}],? )\p{Lu}\p{Ll}{2,}`, "gu");
const isWhen = (t) => valuesOf(t).some((v) => /date|time|weekday/.test(v.kind)), DATED = new RegExp(`^(?:${MONTH}|${DAY})$`, "i"), namesIn = (t) => [...` ${t}`.matchAll(PROPER)].map((m) => m[0]).filter((n) => !DATED.test(n));

// ------------------------------------------------ sentences with two things in them
const WHO = "(?:the|my|our|your|his|her|their|we|i|it|he|she|they|that|this|there)", IS = "(?:'s|’s|'re|’re|'m|’m| (?:is|are|was|were|am|has|have|had|costs?|got|goes|needs?|can|will|should|must|wants?|starts?|lives?|works?|takes?))\\b", up = (w) => `. ${w[0].toUpperCase()}${w.slice(1)}`;
const PRON = /,\s+(?:and |but )?((?:I|we|he|she|they|it)(?:['’]\p{L}+)? [\p{L}\p{N}$€£])/gu, LOW = behind(String.raw`(?<!\b(?:e\.g|i\.e|etc|vs|approx|incl|ca|bzw|z\.b|st|dr|mr|mrs|no|nr|vol|min|max))([.!?])\s+(\p{Ll})`, "giu"), SPLICE = new RegExp(`,\\s+(?:and |but )?((?:${WHO}|${WHO} [\\p{L}-]+|\\p{Lu}[\\p{L}]+|[\\p{L}-]{4,})${IS})`, "giu"), JOIN = new RegExp(`\\s+(?:and|but)\\s+((?:i|we|he|she|they|it|the [\\p{L}-]+|my [\\p{L}-]+|our [\\p{L}-]+)${IS})`, "giu"), VERB = /\b(?:is|are|was|were|am|has|have|had|can|will|want|need|live|work|run|go|going|earn|pay|costs?|met|started?|play|plan|planning)\b|'(?:s|re|m|ve|ll)\b|^\s*(?:make|keep|use|write|put|take|move|let|change|skip|add|show|start|stop|try|give)\b/i;
/** One thing in each sentence: "Her birthday is May 9 and I can spend $300." → "Her birthday is May 9. I can spend $300." */
export const split = (t) => String(t).replace(LOW, (_, a, b) => `${a} ${b.toUpperCase()}`).replace(/(?:[^.!?\n]|[.](?=\S))+[.!?]*/g, (s) => {
  if (/^\s*(?:when|if|since|because|as|while|after|before|although|though|once|unless|until|whenever|what|how|why|where|who|which|do|does|is|are|can|could|would|should)\b/i.test(s)) return s;
  const two = (m, w, i) => (VERB.test(s.slice(0, i)) && s.slice(0, i).trim().split(/\s+/).length > 2 && !/\b(?:that|if|because|when|since|so)\s*$/i.test(s.slice(0, i)) ? up(w) : m);
  return s.replace(PRON, (m, w, i) => (s.slice(0, i).trim().split(/\s+/).length > 2 ? up(w) : m)).replace(SPLICE, two).replace(JOIN, two);
});

// ------------------------------------------------ to-dos
const DO = "book|buy|order|confirm|find|send|call|email|text|pick up|schedule|hire|get|finish|pay|sign|print|ask|reserve|arrange|organi[sz]e|decide|choose|pick|set up|follow up|reply|return|collect|write|draft|make|plan|rent|cancel|renew|fix|pack|submit|register|invite|tell|check|update|clean|prepare|paint|sell|test|install|build|create|add|remove|upload|record|translate|measure|apply|design|compare|talk to|bring|move|read|learn|study|practice|wash|repair|replace|file|scan|edit|review|publish|post|launch|deploy|hang|cut|sort|research|contact|visit|download|export|import|finali[sz]e|drill|dig|plant|water|mow|assemble|mount|charge|fill|empty|feed|walk|drive|train|rehearse|memori[sz]e|solve|answer|open|close|start|stop|turn|switch|change|exchange|swap|sew|iron|vacuum|throw|recycle|donate|give|lend|borrow|transfer|claim|negotiate|present|deliver|ship|label|merge|debug|document|back up|sync|reset|subscribe|unsubscribe|sign up|log|glue|sand|varnish|frame|wrap|knit|shoot|film|edit|cut|mix|print out|proofread|format|cite|outline";
const ANDS = new RegExp(`(?:,? and |, )(?=(?:${DO})\\b)`, "i"), FIRST = new RegExp(`^(?:${DO})\\b`, "i"), START = /^(?:(?:i|we)(?:'ve|’ve|'ll|’ll)?\s+(?:still\s+|also\s+|really\s+)?(?:need|have|got|gotta)\s+to|(?:i|we)\s+(?:still\s+)?must|remind me to|don['’]?t let me forget to|note to self:?|to-?do:?)\s+/i;
/** "I still need to rent chairs and write the invitations" → two */
const todos = (t) => {
  const known = todosOf(t), more = clauses(t).map((c) => tidy(one(c)).replace(/[.!]+$/, "")).filter((c) => START.test(c) && FIRST.test(c.replace(START, ""))).map((c) => c.replace(START, ""));
  return [...known, ...more.filter((m) => !known.some((k) => bare(m).includes(bare(k)) || bare(k).includes(bare(m))))].flatMap((x) => x.split(ANDS)).map((x) => one(x)).filter((x) => x.length > 3).map((x) => x[0].toUpperCase() + x.slice(1));
};
const PAST = "(?:\\p{L}{2,}ed|written|wrote|sent|bought|paid|made|done|did|built|set|found|chosen|chose|sold|hung|cut|taken|took|brought|told|drawn|got|gotten|ready|finished|complete|settled|sorted|out|live|online|in place)";
const FINISHED = new RegExp(`\\b(?:is|are|was|were|has been|have been|got)\\s+(?:now |already |all |finally |both )?${PAST}\\b|\\b(?:i|we|he|she|they)(?:'ve|’ve| have| has)?\\s+(?:now |already |just |finally )?${PAST}\\b|\\bworks?(?: now| fine| again)\\b|:\\s*done\\b|\\bdone with\\b|^(?:done|booked|ordered|sent|paid)\\b`, "iu"), OPEN = /\?\s*$|\b(?:not|isn't|aren't|haven't|hasn't|didn't|still|yet|need|must|have to|should|will|tomorrow|later)\b|n’t\b/i;
const stems = (t) => keywords(t.replace(/[’]/g, "'")).map((w) => w.replace(/(?:'s|s)$/, "").replace(/^(\p{L}{3,}?)(?:ing|ed)$/u, "$1"));
/** The open to-dos a message says are done: "The skip is booked." */
const finished = (text, open) => { const out = []; for (const raw of clauses(text)) { const c = one(raw); if (!FINISHED.test(c) || OPEN.test(c)) continue; const k = new Set(stems(c)); for (const t of open) if (!out.includes(t) && stems(t.replace(FIRST, "")).some((w) => k.has(w))) out.push(t); } return out; };

// ------------------------------------------------ plain facts
const NAMED = /^(?:[Tt]he|[Mm]y|[Oo]ur|[Hh]is|[Hh]er|[Tt]heir|[Ii]ts) [\p{L}' -]{2,40}? (?:is|are)(?: called| named)? \p{Lu}\p{L}+/u, RULE = /^(?:nothing|never|always|only|no|none|don['’]?t|do not|avoid|skip|leave out|without|stop)\b/i, ASKING = /^(?:give|make|write|create|show|tell|explain|list|draw|find|suggest|generate|add|continue|let['’]?s|can you|could you|would you|please|what|how|why|when|which|who|where|is|are|do|does)\b/i;
function factsOf(text) {
  const out = []; let name = "";
  for (const raw of clauses(text)) {
    const c = tidy(one(raw).replace(/^(?:change of plans?|new plan|correction|sorry|actually|wait|no)[:,.]\s+|^actually\s+/i, "")), named = namesIn(c).pop();
    if (c.length < 240 && !/\?\W*$/.test(c)) { const t = name && /^(?:he|she|they|it)\b/i.test(c) ? `${name}: ${c[0].toLowerCase()}${c.slice(1)}` : c; out.push({ text: t, fact: RULE.test(c) || NAMED.test(c) || (!ASKING.test(c) && valuesOf(c).length > 0) }); }
    if (named) name = named;
  }
  return out;
}

// ------------------------------------------------ a newer word for an older one
const MARK = /\b(?:now|moved|pushed|postponed|delayed|changed?|switch(?:ed)?|actually|rather|instead|after all|from now on|goes? (?:up|down)|went (?:up|down)|rose|raised|lowered|extended|new (?:date|budget|price|deadline|time|plan|number|size|limit))\b|^(?:make (?:it|that|them)|let['’]?s (?:make|do|say|go with|take|change))\b/i, FROM = /\b(?:instead of|rather than|not) (?:the |on |at |from |in )?(.{2,40}?)(?=[,.;:!]|$| any ?more| let['’]?s | we | i | make | take | please)/i, SAYS = new RegExp(`^(?:(?:it|that|this)(?:['’]?s| is| was| will be)|there(?:['’]?s| is| are| will be)|we(?:['’]re| are| will be)|make it|budget|deadline)(?: only| just| about| now| actually)* (?:[$€£]|${NUM})`, "i");
const ABOUT = { money: /\b(?:money|budget|spend|afford|limit|max(?:imum)?|price|total)\b/i, date: /\b(?:date|deadline|due)\b/i, weekday: /\b(?:day|deadline|due)\b/i };
const FILL = new Set("now moved pushed postponed delayed change changed switch switched actually rather instead after goes went rose raised lowered extended make do does did say take let lets go with want have has had get got more give gave can could will would should must new time still only about around exactly maybe not it be was were been they she he us me them there here this that these those".split(" ")), STRICT = /\b(?:no|not|never|only|always|must|don['’]?t|without|except)\b/i;
/** The words a line is about, without its values and without words like "now" */
const topic = (t) => { let s = String(t); for (const v of valuesOf(s).reverse()) s = `${s.slice(0, v.i)} ${s.slice(v.i + v.text.length)}`; return [...new Set(stems(s).filter((w) => !FILL.has(w) && !/^\d+$/.test(w)))]; };
const NUMBERED = /\b(step|chapter|room|day|week|part|page|phase|level|lesson|unit|question|task|table|group|class|team|grade|section|floor|scene|episode|season|version|option|round|slide|module|stage|year|act|verse|exercise|problem|figure|player|car|house|lot|gate|row|box|stop|item|number|no\.) #?(\d{1,3})\b(?![.,:]\d| ?%)/giu, OPENS = new RegExp(`^(?:(?:on|every|each|for|by|in|the|next|this) )*(${DAY}|${LONG})\\b`, "i");
const HEAD = /^(?:(?:the|my|our|a|an|new|working|final|current|first|its|his|her|their) )*(title|name|topic|theme|colou?rs?|place|location|venue|city|motto|slogan|font|style|tone|goal|destination|address|domain|model|language|format|genre|setting|plan)(?:\s+(?:is|are|will be|should be)\b|:)/i, head = (t) => (HEAD.exec(one(t)) || [])[1]?.toLowerCase().replace(/s$/, "") || "";
const subject = (t) => (/^(?:the |my |our |a |an )?(.{2,40}?)\s+(?:is|are|was|costs?|has|have|should be|will be|starts?|ends?)\b/i.exec(one(t)) || [])[1]?.toLowerCase() || "", labels = (t) => [...String(t).matchAll(/\b(\p{L}{3,}) (\d{1,3})\b(?![.,]?\d| ?(?:%|\p{L}))/gu), ...String(t).matchAll(NUMBERED)].map((m) => [m[1].toLowerCase(), m[2]]).filter(([w]) => !DATED.test(w)), opens = (t) => (OPENS.exec(one(t)) || [])[1]?.toLowerCase().replace(/s$/, "") || "",
  otherOne = (a, b) => labels(a).some(([w, n]) => labels(b).some(([v, k]) => w === v && n !== k)) || !!(opens(a) && opens(b) && opens(a) !== opens(b) && valuesOf(a).length > 1 && valuesOf(b).length > 1);      // "Monday 12 people" and "Tuesday 9 people" are two facts
/** What an older line holds besides the value that changed */
const rich = (line, v, about) => valuesOf(line.text).length > 1 || STRICT.test(line.text.replace(/^\W*(?:no|not)\b/i, "")) || topic(line.text).filter((w) => !about.includes(w)).length > 2;
const distance = (t, v, about) => Math.min(999, ...[...t.toLowerCase().matchAll(/[\p{L}\p{N}'’-]+/gu)].filter((m) => about.includes(stems(m[0])[0])).map((m) => (m.index < v.i ? v.i - m.index - m[0].length : m.index - v.i - v.text.length)));
const SWAP = /(?:^|[^\p{L}\d$€£.,:/-])(\d[\d.,]*\d|\d)(?![\d:/%]|\s?[ap]m\b)[^.!?\d]{0,60}?\b(?:not|instead of|rather than) (?:the )?(\d[\d.,]*\d|\d)(?![\d:/%]|[.,]\d|\s?[ap]m\b)/iu;
/** "It's 64 now, not 80": the number alone, when exactly one older line counts 80 of something ("page 2, not 3" counts nothing) */
const swapped = (c, back) => { const m = SWAP.exec(c); if (!m || labels(c).some(([, n]) => n === m[1])) return null; const hits = back.flatMap((x) => valuesOf(x.text).filter((o) => o.kind === "count" && o.text.startsWith(m[2]) && !/[\d.,]/.test(o.text[m[2].length] || "")).map((o) => ({ x, o }))); return hits.length === 1 && !valuesOf(c).some((v) => v.unit && v.unit === hits[0].o.unit) ? { ...hits[0], now: m[1] + hits[0].o.text.slice(m[2].length) } : null; };
/** A clause that changes something said before. Returns true when nothing of it is left to be listed */
function change(c, older, put, around = "") {
  const from = FROM.exec(c), was = from && bare(from[1]), mark = !!from || MARK.test(c) || SAYS.test(c) || MARK.test(around), mine = valuesOf(c).filter((v) => !(was && was.includes(bare(v.text)))), about = /\b(?:moved|changed|pushed|postponed|switched|extended|delayed) (?:it|that|this|them|everything)\b/i.test(c) ? [] : topic(from ? c.replace(from[0], "") : SAYS.test(c) ? c.split(/,\s/)[0] : c), back = [...older].reverse(); let used = 0, whole = null;
  const n = swapped(c, back); if (n) { const { x, o } = n; x.was = x.some ? `${x.was}, ${o.text}` : o.text; x.some = true; x.text = `${x.text.slice(0, o.i)}${n.now}${x.text.slice(o.i + o.text.length)}`; return about.length < 2 && !STRICT.test(c.replace(from ? from[0] : "", "")); }
  for (const v of mine) {
    const near = back.filter((x) => !otherOne(x.text, c)).flatMap((x) => valuesOf(x.text).filter((o) => o.kind === v.kind && o.unit === v.unit).map((o) => ({ x, o, n: topic(x.text).filter((w) => about.includes(w)).length + (o.per === v.per ? .5 : 0), far: distance(x.text, o, about) })));
    if (near.some(({ x, o, n }) => bare(o.text) === bare(v.text) && n >= about.length)) { used++; continue; }                          // said before, just so
    const some = near.filter(({ o }) => bare(o.text) !== bare(v.text)), told = was && some.find(({ o }) => was.includes(bare(o.text)) || bare(o.text).includes(was)), best = [...some].sort((a, b) => b.n - a.n || a.far - b.far)[0];
    const alone = (l) => (l.length && l.every(({ o }) => bare(o.text) === bare(l[0].o.text)) ? l[0] : null), general = ABOUT[v.kind];
    const hit = told || (mark ? (about.length ? (best && best.n >= 1 && best) || (general && general.test(c) && alone(some)) : alone(some) || alone(some.filter(({ o }) => o.per === v.per))) : some.find(({ x }) => subject(c) && subject(x.text) === subject(c)));
    if (!hit) continue; const { x, o } = hit;
    if (!rich(x, o, about) && about.length) { whole = x; used++; continue; }                                                             // the newer sentence says all of it
    x.was = x.some ? `${x.was}, ${o.text}` : o.text; x.some = true; x.text = `${x.text.slice(0, o.i)}${v.text}${x.text.slice(o.i + o.text.length)}`; used++;
  }
  if (whole) { put(whole); return false; }
  const h = !mine.length && head(c), same = h && back.find((x) => head(x.text) === h); if (same && (mark || /^(?:the |our |my )?new\b/i.test(c) || subject(c) === subject(same.text))) { put(same); return false; }
  if (!mine.length && was) { const old = back.find((x) => bare(x.text).includes(was) && topic(x.text).filter((w) => about.includes(w) && !was.includes(w)).length); if (old && !rich(old, null, [...about, ...was.split(" ")])) { put(old); return false; } }     // "sage green, not white"
  return !!used && used === mine.length && !STRICT.test((from ? c.replace(from[0], "") : c).replace(/^(?:it|that)['’]?s only/i, "")) && about.filter((w) => !older.some((x) => topic(x.text).includes(w))).length < 3;
}

/** The person's own messages, oldest first → { items: [{ text, was }], open, todo, told: what is in one of the lines already } */
export function detailsOf(messages) {
  const led = emptyLedger(), told = [], place = new WeakMap(); let facts = [], open = [], todo = [], n = 0;
  for (const raw of messages) {
    const first = !n++, at = (x, t) => { const i = low.indexOf(bare(t).slice(0, 40)); place.set(x, n * 1e5 + (i < 0 ? 9e4 : i)); return x; }, after = (x, old) => { place.set(x, place.get(old) ?? n * 1e5); };
    const text = split(raw), low = bare(text), around = raw.length < 200 ? raw : "", old = [...active(led), ...facts], had = new Set(active(led).map((i) => i.id)); addMessage(led, text);
    const drop = (x) => { if (facts.includes(x)) facts = facts.filter((f) => f !== x); else remove(led, x.id); }, gone = new Set(active(led).filter((i) => !had.has(i.id) && i.was).map((i) => led.items.find((x) => x.replacedBy === i.id))), alive = () => { const now = [...active(led), ...facts]; return old.filter((x) => now.includes(x) || gone.has(x)); };
    for (const i of active(led)) if (!had.has(i.id)) {
      at(i, i.text); const from = i.was && led.items.find((x) => x.replacedBy === i.id); if (from) { after(i, from); gone.delete(from); }
      if (i.was && otherOne(i.text, i.was)) { const x = { text: from ? from.text : i.was, was: (from && from.was) || "", some: !!(from && from.some) }; after(x, i); at(i, i.text); facts.push(x); old.push(x); i.was = ""; }      // step 1 and step 2: both stay
      if (i.was) {                                                       // the ledger took an older line away: what else was in it stays, with what this very message changed in it already
        const x = { text: from ? from.text : i.was, was: (from && from.was) || "", some: !!(from && from.some) }, first = x.text, keep = () => { after(x, i); at(i, i.text); facts.push(x); old.push(x); i.was = ""; }, a = topic(i.text), b = topic(i.was); if (a.length && b.length && !b.some((w) => a.includes(w)) && !MARK.test(raw)) { keep(); continue; } if (!rich(x, null, a)) { if (first !== i.was) keep(); continue; } const done = change(i.text, [x], () => {}, around); if (x.text === first && first === i.was) continue; keep(); if (done) { told.push(i.text); remove(led, i.id); }
      } else if (change(i.text, alive(), (x) => { i.was = x.text; after(i, x); drop(x); }, around)) { told.push(i.text); remove(led, i.id); }
    }
    const done = finished(text, open); open = open.filter((x) => !done.includes(x)); for (const x of first && !/\bstill\b/i.test(text) ? [] : todos(text)) if (!todo.includes(x)) { todo.push(x); open.push(x); }
    if (!first) for (const i of active(led)) if (!had.has(i.id) && (todos(i.text).length || (finished(i.text, todo).length && !valuesOf(i.text).length))) remove(led, i.id);                                                         // it stands with the to-dos
    for (const { text: f, fact } of factsOf(text)) {
      const b = bare(f), now = [...active(led), ...facts]; if (now.some((x) => bare(x.text).includes(b) || b.includes(bare(x.text))) || told.some((t) => bare(t) === b) || (!first && todos(f).length) || (todo.length && finished(f, todo).length && !isWhen(f))) continue;
      const line = at({ text: f, was: "" }, f); const gone = change(f, old.filter((x) => now.includes(x)), (x) => { line.was = x.text; after(line, x); drop(x); }, around); if (gone) { told.push(f); continue; } if (fact || line.was) facts.push(line);
    }
  }
  const items = [...active(led), ...facts.slice(-60)].sort((a, b) => (place.get(a) || 0) - (place.get(b) || 0)).map(({ text, was }) => ({ text, was: was || "" }));
  return { items, open, todo, told };
}
/** Says nothing that is not in a line or a to-do already */
export function covered(c, { items, todo, told }) {
  const b = bare(c.replace(/^(?:change of plans?|new plan|correction)[:,.]\s+/i, "")), t = tidy(one(c)); return !b || [...items.flatMap((i) => [i.text, i.was]), ...told].map(bare).filter(Boolean).some((x) => x.includes(b) || b.includes(x)) || finished(t, todo).length > 0 || todos(t).length > 0;
}
