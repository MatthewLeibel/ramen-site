// What an AI remembers about a person, ready for another one: the answer is cut into single facts, sorted, doubles and small talk go,
// and what looks private gets a lock. The person crosses out what stays home. All in this browser, without an AI.
import { behind } from "../shelf/older.js";
const SENTENCES = behind(String.raw`(?<=[.!?])\s+(?=[\p{Lu}"“])`, "u");

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), one = (s) => String(s || "").replace(/\s+/g, " ").trim(), bare = (s) => one(s).normalize("NFC").replace(/’/g, "'").toLowerCase();

// Signs, currency, punctuation, dates and headings can all change a fact.
// Only fold a description into its expansion when it adds a simple "with ..."
// qualifier. A suffix like "next week" or ".50" must get a separate line.
function expands(short, long) {
  return short.length > 11 && long.startsWith(short + " with ") &&
    !/[\d$£€¥%]|\b(?:not|no|instead|except|until|unless|only|never)\b/u.test(long);
}
/** What to ask the AI you come from */
export const ASK = "I want to take what you know about me to another AI. List everything you have stored in your memory about me, and everything you have learned about me in our chats. Write one fact on each line, starting with a dash, and put them under these headings: How I like my answers, About me, Work, People, Projects and plans, Interests. Keep my own words where you can. If you know when you saved something, put the date in brackets at the end. Leave nothing out, and do not add anything that is not there. Put all of it in one code block.";
// ------------------------------------------------ what looks private, and why
const LOCKS = [
  ["contact", /[\w.+-]+@[\w-]+\.\w{2,}|(?:\+|\b00)\d[\d\s().-]{7,}\d|\b(?:phone|mobile|telephone) (?:number|no\.?)?|\b\d{1,5}[a-z]?\s+(?:[\p{Lu}][\p{L}.'-]+\s+){1,3}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Court|Close|Way|Boulevard|Blvd)\b|\b(?:home )?address\b/u],
  ["papers", /\b(?:passport|social security|ssn|iban|account number|credit card|licen[cs]e number|national insurance|tax id|passwords?|pin code)\b/i],
  ["health", /\b(?:allerg\w*|diagnos\w*|medicat\w*|medicines?|antidepress\w*|in therapy|therapy sessions?|(?:his|her|their|my) therapist|anxiety|depress\w*|adhd|autis\w*|diabet\w*|asthma|pregnan\w*|surgery|blood pressure|migraines?|chronic|illness|disease|disorder|insulin|cancer|miscarriage|ivf|symptoms?|injur\w*|disab\w*)\b/i],
  ["money", /\b(?:salary|earns?|income|debts?|mortgage|sav(?:es?|ing) (?:up )?[$€£¥]?\s?\d[\d,.]*|savings|net worth|loans?|owes?|bankrupt\w*)\b/i],
  ["child", /\b(?:sons?|daughters?|child(?:ren)?|kids?|toddler|baby|stepson|stepdaughter)\b/i],
  ["personal", /\b(?:born (?:on|in)|birthday|date of birth|religio\w*|christian|catholic|muslim|jewish|hindu|buddhist|atheist|votes?|politic\w*|republican|democrat|gay|lesbian|bisexual|trans(?:gender)?|queer|divorc\w*|affair|arrest\w*|lawsuit|visa status|immigration)\b/i],
  // what somebody told a therapist, a teacher or a freelancer: about one client, patient or student, or a list of them
  ["someone else", /\bpatients\b|\b(?:[Mm]y|[Oo]ur|[Oo]ne|[Aa]nother) (?:client|patient|student|pupil|customer)\b(?!\s+(?:loans?|visa|id|card|discount|days|years|life|work|emails?|service|support|base)\b)|\b[Cc]lients? (?:include|includes|such as)\b|\b(?:[Cc]lient|[Pp]atient|[Ss]tudent|[Pp]upil|[Cc]ustomer)(?:'s|’s)? (?:named|called|who|whose|of mine|is|was|has|had)\b|\b(?:[Cc]lient|[Pp]atient|[Pp]upil) \p{Lu}[\p{L}.]|\b(?:[Cc]lient|[Pp]atient|[Ss]tudent)s?['’]? (?:names?|lists?|files?|notes?|records?|cases?)\b/u],
];
export const lockOf = (t) => (LOCKS.find(([, r]) => r.test(t)) || [""])[0];
// ------------------------------------------------ where a fact belongs when the AI gave no headings
const SORTS = [
  ["How you like your answers", /\b(?:prefers?|likes?|wants?|dislikes?|hates?|asked|asks|always|never|no|avoid|keep|use|include|don['’]t|do not)\b.*\b(?:answers?|repl(?:y|ies)|responses?|tone|format\w*|bullets?|bullet points|explanations?|emojis?|units?|language|wording|summar\w+|dashes|jargon|sources|times)\b/i],
  ["Projects and plans", /\b(?:plan(?:s|ning)?|building|learning|training for|working on|goal|trip|travel\w*|wedding|moving|writing a|looking for|sav(?:es?|ing)|wants to|preparing|studying|renovat\w*|launch\w*|project)\b/i],
  ["People", /\b(?:wife|husband|partner|girlfriend|boyfriend|sons?|daughters?|kids?|child(?:ren)?|mother|father|mom|mum|dad|parents?|brother|sister|friends?|grandm\w+|grandf\w+|dog|cat|named|called)\b/i],
  ["Work", /\b(?:works?|working (?:as|at|for)|job|company|business|team|clients?|customers?|manag\w+|engineer|teacher|developer|designer|nurse|founder|freelanc\w*|office|startup|career|colleagues?|practice|shop|studio|runs a|owns a)\b/i],
  ["Interests", /\b(?:enjoys?|loves?|likes?|fan of|hobb\w+|plays?|reads?|collects?|watch\w*|interested in|favou?rite)\b/i],
];
const sortOf = (t) => (SORTS.find(([, r]) => r.test(t)) || ["About you"])[0], TALK = /^(?:here(?:['’]s| is| are)\b|sure\b|of course\b|certainly\b|absolutely\b|let me know\b|is there\b|would you\b|do you\b|if you(?:['’]d)?\b|want me\b|this is (?:everything|all)\b|that(?:['’]s| is) (?:everything|all)\b|i (?:remember|have (?:stored|saved)|currently|don['’]t|do not|can|cannot|can['’]t)\b|these are\b|below\b|note:|based on\b|i['’](?:ve|m)\b|feel free\b|everything i\b|what (?:i|you|chatgpt|claude|gemini) knows?\b)/i;
const HEAD = /^\s*(?:#{1,6}\s+(.+?)|\*\*([^*]{2,60}?):?\*\*:?|(\p{Lu}[^.:!?]{2,44}):)\s*#*$/u, DATE = /^\s*\[?\(?((?:\d{4}-\d{2}(?:-\d{2})?|\d{1,2}[./]\d{1,2}[./]\d{2,4}|unknown|no date|n\/a|date unknown))\)?\]?\s*(?:[-–—:|]\s*)/i, TAIL = /\s*[[(](?:saved |added |since |on )?((?:\d{4}(?:-\d{2}(?:-\d{2})?)?|\d{1,2}[./]\d{1,2}[./]\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w* (?:\d{1,2}, )?\d{4}|unknown|no date|date unknown))[\])]\.?\s*$/i;
// a plain sentence is a fact only when it speaks about someone: "You live in Leeds", "Prefers short answers"
const HI = /^(?:great|okay|ok|got it|done|copy|hello|hi|hey|thanks|thank you|you['’]re welcome|no problem|sorry|good (?:morning|day|evening)|you can (?:copy|paste)|just (?:copy|paste))\b/i, OF = /\b(?:you|your|yours|i|i['’]m|my|we|our|he|she|his|her|they|their|user)\b|^\p{L}{3,}s\b/iu, PLAIN = /\b(?:the|an?|is|are|and|of|to|that|this|any|without)\b/i, isOf = (s) => /\s/.test(s) && !HI.test(s) && (OF.test(s) || !PLAIN.test(s));
/** text → [{ text, date, group, lock }] */
export function factsIn(text) {
  const out = []; let group = ""; const L = text.replace(/\r/g, "").replace(/^\s*(?:```|~~~)\w*\s*$/gm, "").split("\n");
  const add = (t, date) => {
    t = one(t.replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|\s)[*_](\S[^*_]*\S)[*_](?=\s|[.,;:]|$)/g, "$1$2").replace(/`([^`]+)`/g, "$1").replace(/^"(.+)"$/, "$1")); const tail = TAIL.exec(t); if (tail) { t = t.slice(0, tail.index); date ||= tail[1]; } if (/unknown|no date|n\/a/i.test(date || "")) date = "";
    if (t.length < 3 || !/\p{L}{2}/u.test(t) || /^(?:none|nothing(?: stored| saved)?|n\/a|no (?:information|data|entries)\b.*)\.?$/i.test(t)) return; t = t[0].toUpperCase() + t.slice(1).replace(/\.$/, "");
    const b = bare(t), twin = out.find(x => x.date === (date || "") && x.group === group &&
      (x.b === b || expands(b, x.b) || expands(x.b, b)));
    if (twin) { if (b.length > twin.b.length) Object.assign(twin, { text: t, b, lock: lockOf(t) }); return; }
    out.push({ text: t, b, date: date || "", group, lock: lockOf(t) });
  };
  for (const l of L) {
    if (!l.trim() || /^\s*(?:-{3,}|\*{3,}|_{3,}|={3,})\s*$/.test(l)) continue;
    const h = HEAD.exec(l); if (h && !DATE.test(l)) { const n = one(h[1] || h[2] || h[3]).replace(/\*\*/g, "").replace(/^\d+[.)]\s*/, "").replace(/:$/, ""); if (!TALK.test(n)) group = n; continue; }
    const li = /^\s*(?:[-*•–]|\d{1,3}[.)])\s+(.*)$/.exec(l); let t = li ? li[1] : l, date = ""; const d = DATE.exec(t); if (d) { date = d[1]; t = t.slice(d[0].length); }
    if (li || d) { if (!/[?]\s*$/.test(t) && !(TALK.test(t) && /:\s*$/.test(t))) add(t, date); continue; }
    // plain sentences: one fact each, without the AI's own talk
    for (const s of l.split(SENTENCES)) if (!TALK.test(s.trim()) && !/[?:]\s*$/.test(s) && isOf(s.trim())) add(s, "");
  }
  const own = out.some((x) => x.group); for (const x of out) { x.group = own ? x.group || "About you" : sortOf(x.text); delete x.b; }
  const order = own ? [...new Set(out.map((x) => x.group))] : [...SORTS.map((x) => x[0]).slice(0, 1), "About you", ...SORTS.map((x) => x[0]).slice(1)];
  return out.map((x, i) => [x, i]).sort((a, b) => order.indexOf(a[0].group) - order.indexOf(b[0].group) || a[1] - b[1]).map((x) => x[0]);
}
/** The facts as one text for the other AI */
export function textFor(facts, to) {
  const L = [to === "chatgpt" ? "Please remember these facts about me. “The user” and “you” both mean me." : "These are facts about me, saved by another AI. “The user” and “you” both mean me."]; let g = null;
  for (const x of facts) { if (x.group !== g) { g = x.group; L.push("", `## ${g}`); } L.push(`- ${x.text}${x.date ? ` (${x.date})` : ""}`); } return L.join("\n");
}
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>';
const row = (x, i) => `<li${x.lock ? ' class="locked"' : ""}><button type="button" data-k="${i}" aria-pressed="true"><i></i><span>${esc(x.text)}</span>${x.lock ? `<em>${LOCK}${x.lock}</em>` : ""}</button></li>`;
const groups = (facts, row) => { const g = [...new Set(facts.map((x) => x.group))]; return g.map((n) => `<h4>${esc(n)}</h4><ul>${facts.map((x, i) => (x.group === n ? row(x, i) : "")).join("")}</ul>`).join(""); };

export default ({ root, $, save, copy, say, nameOf }) => {
  const page = $(".cy"), priv = $("[data-set=priv]"); let off = new Set(), out = false, held = null;
  const kept = () => held.facts.filter((x, i) => !off.has(i) && !(out && x.lock));
  const count = () => { const n = kept().length, p = held.facts.filter((x) => x.lock).length, b = $(".cy-n", page); if (b) b.innerHTML = `<b>${n}</b> ${n === 1 ? "thing goes" : "things go"} along${p ? ` <u>${LOCK}<b>${p}</b> ${p === 1 ? "looks" : "look"} private</u>` : ""}`; };
  const flag = () => { priv.setAttribute("aria-pressed", String(out)); page.classList.toggle("no-priv", out); }; flag();
  page.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const k = +b.dataset.k, was = off.has(k); if (was) off.delete(k); else off.add(k); b.setAttribute("aria-pressed", String(was)); count(); });
  const link = (n, to) => { const s = document.createElement("span"), a = document.createElement("a"); s.className = "mk-go"; a.href = to; a.target = "_blank"; a.rel = "noopener"; a.textContent = n; s.append(a); return s; };
  const give = async (to, where, n, url) => { const f = kept(); if (!f.length) return say("Everything is crossed out. Tap a line to take it along."); say(...((await copy(textFor(f, to))) ? [`Copied. ${where}`, link(n, url)] : ["Your browser did not allow it. Save it as a file instead."])); };
  return {
    // its answer in a box of code comes with the marks it was written in; the clipboard's plain text has them all
    clip: async (t, html) => (t.trim() ? { text: t.trim() } : html ? { text: (await import("../shelf/doc.js").then((d) => d.toMd(d.fromHtml(html)))).trim() } : null),
    read(t) { const facts = factsIn(t); return { title: "What my AI knows about me", facts, pages: 1, none: t.trim() && !facts.length ? "I found no facts in it. Copy the question, ask the AI you come from, and paste its answer here." : "" }; },
    draw(h) { if (!h.facts.length) { page.hidden = true; return; } if (held === h) return; held = h; off = new Set(); page.hidden = false; page.innerHTML = `<div class="cy-in"><h3>What it knows about me</h3>${groups(h.facts, row)}</div><div class="cy-n" aria-live="polite"></div>`; count(); },
    piece(el, t) { const f = factsIn(t).map((x) => ({ ...x, group: "" })); el.innerHTML = `<div class="cy bit-cy"><ul>${f.slice(0, 4).map((x) => `<li${x.lock ? ' class="locked"' : ""}><i></i><span>${esc(x.text)}</span>${x.lock ? `<em>${LOCK}${x.lock}</em>` : ""}</li>`).join("")}</ul></div>`; },
    press(b) { if (b.dataset.set !== "priv") return; out = !out; flag(); if (held) count(); },
    thing: (h) => ({ kind: "essay", title: h.title, text: textFor(kept(), "") }),
    DO: {
      async ask() { say(...((await copy(ASK)) ? ["Copied. Paste it into the AI you come from, then bring its answer back here.", link("Open ChatGPT", "https://chatgpt.com/")] : ["Your browser did not allow it. The question also stands further down on this page."])); },
      claude: () => give("claude", "In Claude open Settings, then Your Claude, choose Import and paste it.", "Open Claude", "https://claude.ai/"),
      gemini: () => give("gemini", "In Gemini open Settings, choose Import memory to Gemini and paste it.", "Open Gemini", "https://gemini.google.com/app"),
      chatgpt: () => give("chatgpt", "Paste it into a new chat in ChatGPT.", "Open ChatGPT", "https://chatgpt.com/"),
      file(h) { return save(nameOf(h.title, "md"), textFor(kept(), ""), "text/markdown;charset=utf-8"); },
    },
  };
};
