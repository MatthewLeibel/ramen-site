// Questions and answers, words and their meanings, or a table of two columns as flash cards: to turn over here, for Anki (a text
// file its Import reads; ../shelf/tools.js writes it), for Quizlet and as CSV.

import { behind } from "../shelf/older.js";
import { ankiOf, csvOf, realDate } from "../shelf/tools.js";
import { quizOf } from "../shelf/things.js";
const MARKS = behind(String.raw`\*\*|__|(?<![\p{L}\d\\])[*_](?=\S)|(?<=\S)[*_](?![\p{L}\d])`, "gu", (m, b, a) => m[0].length > 1 || (/^\S/.test(a) && !/[\p{L}\d\\]$/u.test(b)) || (/\S$/.test(b) && !/^[\p{L}\d]/u.test(a)));

const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), GAP = /(?:\\?_){3,}/g, TWO = /(^|[\s([{“"'])(?:\\?_){2}(?=$|[\s)\]}.,;:!?”"'])/g, bare = (s) => one(s.replace(/___(?=\S)([^_\n]+)___/g, "$1").replace(GAP, "\u0002").replace(TWO, "$1\u0002").replace(MARKS, "").replace(/\u0002/g, "___").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/<br\s*\/?>/gi, " "));
const Q = /^(?:(?:flash\s*)?card\s*\d+\s*[:.)–-]*\s*)?(?:q(?:uestion)?|front|p(?:regunta)?|f(?:rage)?|d(?:omanda)?|question|term|prompt|вопрос|frente|vorderseite|recto)\s*\d*\s*[:：.)]\s*(.+)$/i, A = /^(?:a(?:nswer|ntwort)?|back|r(?:espuesta|éponse|isposta|esposta)?|definition|meaning|ответ|reverso|rückseite|verso)\s*\d*\s*[:：.)]\s*(.*)$/i, WHY = /^(?:why|explanation|because|note|hint|tip|example|extra)\s*[:：]\s*(.+)$/i;
const cells = (l) => l.trim().replace(/^\||\|$/g, "").replace(/\\\|/g, "\\\u0001").split("|").map((c) => bare(c.replace(/\u0001/g, "|")).replace(/\\\|/g, "|")), rule = (l) => /^[\s|:-]*-{2,}[\s|:-]*$/.test(l) && /\|/.test(l);
const NAME = /^(?:q(?:uestion)?s?|a(?:nswer)?s?|term|definition|word|meaning|front|back|translation|answer|english|spanish|french|german|italian|japanese|concept|explanation|#|no\.?|\d+)$/i;

const SEPS = { tab: "\t", semicolon: ";", comma: ",", pipe: "|", colon: ":", space: " " };
/** Rows of a text with one separator; a field in quotes may hold the separator, a line break and "" for a quote */
function rowsOf(text, sep) {
  const rows = [[""]]; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], r = rows[rows.length - 1], k = r.length - 1;
    if (q) { if (c !== '"') r[k] += c; else if (text[i + 1] === '"') { r[k] += '"'; i++; } else q = false; }
    else if (c === '"' && !r[k].trim()) { r[k] = ""; q = true; }
    else if (c === sep) r.push("");
    else if (c === "\n") rows.push([""]);
    else r[k] += c;
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}
/** The copy button on a code block takes the text without its marks, so a list with separators has to show by itself that it is one:
 * fields in quotes, a first line like "Front,Back", a question mark before every separator, or short words with no space after it.
 * Whatever stands above and below it stays out. */
function loose(text) {
  const all = text.split("\n"); let best = null;
  for (const [c, name] of [[",", "Comma"], [";", "Semicolon"], ["|", "Pipe"]]) {
    const line = new RegExp(`^(?:\\s*(?:"(?:[^"]|"")*"|[^"${c}]*)\\s*(?:[${c}]|$))+$`), asks = new RegExp(`^\\s*"?[^${c}]*[?？]"?\\s*[${c}]\\s*\\S`), tight = new RegExp(`[${c}]\\S`), gap = new RegExp(`[${c}](?:\\s|$)`);
    const n = all.map((l) => (!l.trim() ? -1 : /^\s*\|/.test(l) || !line.test(l) ? 0 : (rowsOf(l, c)[0] || []).length));
    for (let i = 0; i < all.length; i++) {
      if (n[i] < 2 || n[i] > 6) continue; let j = i; for (let k = i + 1; k < all.length && (n[k] === n[i] || n[k] < 0); k++) if (n[k] === n[i]) j = k;
      const l = all.slice(i, j + 1).filter((x) => x.trim()), f = l.map((x) => rowsOf(x, c)[0]); i = j;
      const shows = l.some((x) => /"/.test(x)) || f[0].every((x) => /\p{L}/u.test(x) && NAME.test(x.trim())) || l.every((x) => asks.test(x)) || (l.length > 2 && l.every((x) => tight.test(x) && !gap.test(x) && !/[.!?:]\s*$/.test(x) && x.length < 120) && f.filter((r) => /\p{L}/u.test(r[0])).length > l.length / 2);
      if (l.length > 1 && shows && (!best || l.length > best.n)) best = { n: l.length, t: `#separator:${name}\n${l.join("\n")}` };
    }
  }
  return best ? [[best.t, true, true]] : null;
}
/** What an AI writes for "make me an Anki file": Anki's own first lines (#separator:Pipe ...), or lines that all hold the same
 * separator, or sentences with {{c1::gaps}}. Tags are left out; what stands after a <br> on the back goes under the answer. */
function ankiFile(text) {
  const all = [...text.matchAll(/^[ \t]*(`{3,}|~{3,})[ \t]*([\w+#.-]*)[^\n]*\n([\s\S]*?)\n[ \t]*\1/gm)], blocks = all.filter((m) => !m[2] || /^(?:te?xt|text|plain(?:text)?|csv|tsv|anki|markdown|md)$/i.test(m[2])).map((m) => [m[3], true, /^(?:csv|tsv|anki)$/i.test(m[2])]), out = []; if (all.length && !blocks.length) return { cards: [], title: "" }; let title = "";
  const found = !blocks.length && !/^[ \t]*#(?:separator|deck)\s*:|\t|\{\{c\d+::/im.test(text) && loose(text);
  for (const [t, fenced, csv] of blocks.length ? blocks : found || [[text, false, false]]) {
    const head = {}, body = t.split("\n").filter((l) => { const m = /^#\s*(separator|html|deck|columns|tags column|deck column|notetype column|guid column|notetype|tags)\s*:\s*(.*)$/i.exec(l.trim()); if (m) head[m[1].toLowerCase()] = m[2].trim(); return !m; }).join("\n").trim();
    if (!body) continue; if (head.deck) title = title || head.deck.split("::").pop();
    const lines = body.split("\n").filter((l) => l.trim()), cloze = lines.filter((l) => /\{\{c\d+::/.test(l)).length;
    let sep = head.separator ? SEPS[head.separator.toLowerCase()] || head.separator[0] : "";
    if (!sep && !cloze && lines.length > 1) for (const [c, sure] of [["\t", true], [";", fenced], ["|", fenced], [",", fenced]]) {
      const n = rowsOf(body, c).map((r) => r.length), most = n[0];
      if (!sure || most < 2 || most > 6 || n.some((x) => x !== most) || (/^\s*\|/.test(lines[0]) && c === "|") || rowsOf(body, c).some((r) => r.some((x) => (x.match(/[([{]/g) || []).length !== (x.match(/[)\]}]/g) || []).length))) continue;
      if (c === "," && !csv && !/"\s*,\s*"/.test(body) && !rowsOf(lines[0], c)[0].every((x) => NAME.test(x.trim()))) { if (most > 2 || lines.some((l) => /[.!?]\s*$/.test(l))) continue; }
      sep = c; break;
    }
    if (cloze && cloze >= lines.length / 2) {
      for (const r of sep ? rowsOf(body, sep) : lines.map((l) => [l.replace(/^\s*(?:[-*+•]|\d{1,3}[.)])\s+/, "")])) {
        const said = []; const q = bare(r[0].replace(/\{\{c\d+::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g, (m, w, hint) => { said.push(w); return hint ? `___ (${hint})` : "___"; })); if (said.length) out.push({ q, a: bare(said.join(", ")), why: "", options: [] });
      }
      continue;
    }
    if (!sep) continue;
    const drop = ["tags column", "deck column", "notetype column", "guid column"].map((k) => +head[k] - 1).filter((k) => k >= 0); let rows = rowsOf(body, sep), cols = head.columns ? rowsOf(head.columns, sep)[0] : null;
    if (!cols && rows.length > 1 && rows[0].length > 1 && rows[0].every((c) => NAME.test(c.trim()) || /^(?:tags?|example|notes?|hint|extra|pronunciation)$/i.test(c.trim()))) { cols = rows[0]; rows = rows.slice(1); }
    if (cols) cols.forEach((c, k) => { if (/^(?:tags?|deck|guid)$/i.test(c.trim())) drop.push(k); });
    for (const r of rows) {
      const f = r.filter((_, k) => !drop.includes(k)), [a, ...more] = String(f[1] ?? "").split(/(?:<br\s*\/?>\s*)+|\n+/i).map((c) => bare(c.replace(/<\/?(?:b|i|u|em|strong|div|span|p)\b[^>]*>/gi, ""))).filter(Boolean), rest = f.slice(2).map(bare).filter(Boolean);
      const q = bare(String(f[0] ?? "").replace(/<\/?(?:b|i|u|em|strong|div|span|p)\b[^>]*>/gi, "")); if (q && a) out.push({ q, a, why: [...more, ...rest].join(" · "), options: [] });
    }
  }
  return { cards: out.length > 1 || /^[ \t]*#separator:/im.test(text) ? out : [], title: bare(title), found: !!found };
}

/** Every way a list of cards is written, tried in this order; the one that finds the most cards wins (an earlier one when equal) */
export function cardsIn(text) {
  const L = text.replace(/\r/g, "").split("\n"), sets = []; let title = "";
  for (const l of L) { const h = /^\s{0,3}#{1,3}\s+(.+?)\s*#*$/.exec(l) || /^\s*\*\*([^*]{4,60})\*\*\s*$/.exec(l); if (h) { const t = bare(h[1]).replace(/[:：]$/, ""); if (!Q.test(t) && !/^(?:flash\s*)?cards?\s*\d*$/i.test(t) && !/\?$/.test(t)) { title = t; break; } if (/^\s{0,3}#/.test(l) === false) break; } }
  title = title.replace(/\s*[:–—-]\s*(?:\d+\s+)?(?:flash\s*cards?|quiz|cards)\s*$/i, "").replace(/^(?:\d+\s+)?flash\s*cards?\s*(?:[:–—-]|on|about|for)\s*/i, "") || title;
  const file = ankiFile(text.replace(/\r/g, "")), whole = () => ({ title: (file.title || (/^#\s*\w+(?: column)?:/i.test(title) ? "" : title)).slice(0, 80) || "Flash cards", sure: true, questions: file.cards });
  if (file.cards.length && !file.found) return whole();
  // Q: and A:
  { const c = []; let cur = null, side = ""; for (const l of L) { const t = bare(l.replace(/^\s*(?:[-*+•>]|\d{1,3}[.)])\s+/, "").replace(/^\s*#+\s+/, "").replace(/^\s*(?:\d{1,3}[.)])\s+/, "")); if (!t) continue; const q = Q.exec(t), a = !q && A.exec(t), w = !q && !a && cur && cur.a && WHY.exec(t); if (q) { const two = /^(.+?)\s+(?:A|Answer|Back)\s*[:：]\s*(.+)$/.exec(q[1]); cur = { q: two ? two[1] : q[1], a: two ? two[2] : "", options: [] }; c.push(cur); side = two ? "a" : "q"; } else if (a && cur && !cur.a) { cur.a = a[1]; side = "a"; } else if (w) cur.why = w[1]; else if (cur && /^(?:---+|\*\*\*+|(?:flash\s*)?card\s*\d+.*)$/i.test(t)) side = ""; else if (cur && side && !/^#+/.test(l.trim())) cur[side] = one(`${cur[side]} ${t}`); else side = ""; } sets.push(c.filter((x) => x.q && x.a)); }
  // a quiz with its choices, also when the key stands in one line below
  {
    let c = quizOf(text).map((x) => ({ ...x })); const key = /(?:^|\n)[^\n]*\b(?:answers?(?:\s*key)?|solutions?|respuestas|lösungen|réponses|key)\b\W*([\s\S]*)$/i.exec(text), got = key ? [...key[1].matchAll(/(\d{1,3})\s*[.):–-]*\s*\(?\*{0,2}([A-Ha-h])\b/g)] : [];
    for (const m of got) { const x = c[m[1] - 1], k = m[2].toUpperCase().charCodeAt(0) - 65; if (x && x.options.length > k && x.answer == null) x.answer = k; } c = c.filter((x) => (x.options.length ? x.answer != null : x.a)); sets.push(c);
  }
  // a table: the first column in front, the rest behind
  { const c = []; for (let i = 0; i < L.length; i++) if (/\|/.test(L[i]) && L[i + 1] && rule(L[i + 1])) { let head = cells(L[i]), j = i + 2; const skip = /^(?:#|no\.?|nr\.?|\d+)?$/i.test(head[0]) && head.length > 2 ? 1 : 0; head = head.slice(skip); for (; j < L.length && /\|/.test(L[j]) && L[j].trim(); j++) { const r = cells(L[j]).slice(skip), back = r.slice(1).map((x, k) => [x, head[k + 1]]).filter(([x]) => x && !/^[-–—]$/.test(x)); if (r[0] && back.length) c.push({ q: r[0], a: back.length === 1 ? back[0][0] : back.map(([x, h], k) => (k && h && !NAME.test(h) ? `${h}: ${x}` : x)).join(" · "), options: [] }); } i = j - 1; } sets.push(c); }
  // a bold or numbered question with the answer under it
  { const c = []; let cur = null; for (const l of L) { if (!l.trim()) continue; const n = /^\s*(?:#{1,6}\s+)?(?:\d{1,3}[.)]\s+)?(?:\*\*)?(?:\d{1,3}[.)]\s*)?(.+?[?？])(?:\*\*)?\s*(.*)$/.exec(l), t = bare(l.replace(/^\s*(?:[-*+•>]|\d{1,3}[.)])\s+/, "")); if (n && !/^\s*[-*+•]\s/.test(l) && bare(n[1]).length > 5) { cur = { q: bare(n[1]), a: bare(n[2]).replace(/^(?:answer|a)\s*[:：]\s*|^[-–—:]\s*/i, ""), options: [] }; c.push(cur); } else if (/^\s*#/.test(l)) cur = null; else if (cur && cur.a.length < 600) cur.a = one(`${cur.a} ${t.replace(/^(?:answer|a)\s*[:：]\s*/i, "")}`); } sets.push(c.filter((x) => x.a)); }
  // "Osmosis: water moving through a membrane"
  { const c = []; for (const l of L) { const said = bare(l.replace(/^\s*(?:[-*+•]|\d{1,3}[.)])\s+/, "")); if (/^\s*#/.test(l) || Q.test(said) || A.test(said) || WHY.test(said)) continue; const li = /^\s*(?:[-*+•]|\d{1,3}[.)])\s+(.+)$/.exec(l), lead = /^\s*(?:[-*+•]\s+|\d{1,3}[.)]\s+)?\*\*(.+?)\*\*\s*[:：–—=-]*\s*(.+)$/.exec(l) || /^\s*(?:[-*+•]\s+|\d{1,3}[.)]\s+)(.{1,70}?)\s*(?:[:：=]\s+|\s[–—-]\s+|\s→\s*)(.+)$/.exec(l) || (!/[.!]\s+\p{Lu}/u.test(l) && /^\s*([^\s:：][^:：.]{0,48}?)\s*(?:[:：=]\s+|\s[–—]\s+|\t+)(\S.*)$/.exec(l)); if (!lead && !li) continue; if (lead) { const q = bare(lead[1]).replace(/[:：]$/, ""), a = bare(lead[2]).replace(/^[:：–—-]\s*/, ""); if (q && a) c.push({ q, a, options: [] }); } } sets.push(c.length > 2 ? c : []); }
  // a table of dates or numbers is a plan or a sum when the answer has something better to learn in it
  if (sets[2].filter((x) => realDate(x.q) || /^[\s$€£¥\d.,:%–-]+$/.test(x.q)).length > sets[2].length / 2 && sets.some((s, i) => i !== 2 && s.length > 2)) sets[2] = [];
  const best = sets.reduce((a, b) => (b.length > a.length * (a.length > 1 ? 1.34 : 1) ? b : a), []); if (file.cards.length && file.cards.length >= best.length) return whole(); return { title: title.slice(0, 80) || "Flash cards", sure: sets.indexOf(best) >= 0 && sets.indexOf(best) < 4, questions: best.map((x) => ({ why: "", ...x, a: x.a || "", options: x.options || [] })) };
}
const back = (x) => (x.options.length ? x.options[x.answer] : x.a), front = (x) => [x.q, ...x.options.map((o, k) => `${"ABCDEFGH"[k]}. ${o}`)].join("\n");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), size = (t) => (t.length > 220 ? " xs" : t.length > 110 ? " s" : t.length > 48 ? " m" : "");

export default ({ $, inside, save, copy, say, nameOf, calm }) => {
  const el = $(".fc"), over = (on) => { el.classList.toggle("over", on); $(".fc-a").setAttribute("aria-hidden", String(!on)); $(".fc-q").setAttribute("aria-hidden", String(on)); };
  let shown = "", timer = 0; const flip = () => { clearTimeout(timer); over(!el.classList.contains("over")); };
  el.addEventListener("click", flip); el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  return {
    async read(text) { const c = cardsIn(text); return { ...c, pages: c.questions.length || 1, none: c.questions.length ? "" : "I found no cards in it. It can read “Q: … A: …”, a table with two columns, a quiz with its answers, or lines like “Osmosis: water moving through a membrane”." }; },
    async draw(h, at) {
      const x = h.questions[at] || { q: "Your first card", a: "Its answer", options: [] }, q = x.q, a = back(x), id = `${at}|${q}|${a}`; el.hidden = false; if (id === shown) return; shown = id; over(false);
      $(".fc-q").innerHTML = `<p class="big${size(q)}" dir="auto">${esc(q)}</p>${x.options.length ? `<ol>${x.options.map((o) => `<li dir="auto">${esc(o)}</li>`).join("")}</ol>` : ""}`; $(".fc-a").innerHTML = `<p class="ask" dir="auto">${esc(q.length > 170 ? `${q.slice(0, 160).replace(/\s+\S*$/, "")} …` : q)}</p><p class="big${size(a)}" dir="auto">${esc(a)}</p>${x.why ? `<p class="why" dir="auto">${esc(x.why)}</p>` : ""}`;
      clearTimeout(timer); if (!at && !calm && h.questions.length) timer = setTimeout(() => { if (shown === id && !el.matches(":hover")) { over(true); timer = setTimeout(() => shown === id && over(false), 2600); } }, 2600);          // the first card shows by itself that it has a back
    },
    press() {},
    thing: (h) => ({ kind: "quiz", title: h.title, questions: h.questions }),
    DO: {
      anki(h) { return save(nameOf(h.title, "txt"), ankiOf(h), "text/plain;charset=utf-8"); },
      async quizlet(h) { const t = (s) => s.replace(/[\t\n]+/g, " / "); say((await copy(h.questions.map((x) => `${t(front(x))}\t${t(back(x))}`).join("\n"))) ? `Copied ${h.questions.length} cards. In Quizlet, make a set and choose Import.` : "Your browser did not allow it. Take the CSV file instead."); return null; },
      csv(h) { return save(nameOf(h.title, "csv"), `\ufeff${csvOf(["Front", "Back"], h.questions.map((x) => [front(x), [back(x), x.why].filter(Boolean).join("\n")]))}`, "text/csv"); },
    },
    async piece(got, text) { const c = cardsIn(text).questions; got.classList.add("mini"); got.innerHTML = c.slice(0, 2).map((x) => `<div><p dir="auto">${esc(x.q)}</p><p dir="auto">${esc(back(x))}</p></div>`).join(""); },
  };
};
