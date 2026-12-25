// Who said what: a whole chat, as text ("You said:", "ChatGPT said:") or as what a browser copies when somebody clicks into a chat, presses Ctrl A
// and Ctrl C. The page's own parts tell who is talking, and nothing else of the page comes along: no menus, no buttons, no list of chats.
// Used by the page for a chat that got too long (../tools/carry.js) and by Word and PDF (../tools/paper.js).

import { fromHtml, parse, textOf, toMd } from "./doc.js";

// ------------------------------------------------ who said what
const AIS = "(?:the |o )?(?:chat\\s?gpt|claude|gemini|copilot|microsoft copilot|grok|deepseek|perplexity|mistral|le chat|meta ai|kimi|qwen|assistant|ai|bot|model|gpt[-\\w.]*)";
const SAID = "said|says|responded|replied|answered|hat gesagt|sagte|dijo|ha dicho|a dit|disse|ha detto|zei|heeft gezegd|powiedział|şunu dedi|dedi ki|dedi|bilang|berkata|mengatakan|の発言|が言いました";
const I_SAID = "you said|i said|du hast gesagt|du sagtest|(?:tú )?dijiste|has dicho|vous avez dit|tu as dit|você disse|hai detto|je zei|jij zei|powiedziałe[śs]\\(-a[śs]\\)|powiedziałe[śs]|powiedziała[śs]|şunu dedin|dedin ki|(?:anda|kamu) (?:bilang|berkata|mengatakan)|あなたの発言|あなたが言いました";
const ME = new RegExp(`^(?:${I_SAID}|you|me|user|human|prompt|du|ich|tú|yo|vous|moi|você|eu|io|jij|ik|あなた)$`, "i"), ME_COLON = /^(?:tu|ty|ja|sen|ben|anda|kamu|saya|aku|自分|私)$/i, AI = new RegExp(`^${AIS}(?:\\s[\\d.]+\\w*)?(?: ?(?:${SAID}))?$`, "i");
const NOISE = /^(?:copy(?: code)?|edit(?:ed)?|retry|share|upgrade(?: to (?:go|plus|pro))?|get plus|regenerate|read aloud|good response|bad response|thought for .{1,30}|thinking|searched (?:the web|.{1,30} sites?)|sources?|\d+\s?\/\s?\d+|skip to content|new chat|search chats|show (?:more|less|thinking)|(?:chatgpt|claude|gemini|copilot|grok) (?:can|is ai and can|may) make mistakes\b.*|window\.__.*|today|yesterday|\d{1,2}:\d\d(?: [ap]m)?)\.?$/i;
const SURE_ME = new RegExp(`^[\\s#*]*(?:${I_SAID})[\\s*]*(?:[:：]|$)`, "i"), SURE_AI = new RegExp(`^[\\s#*]*(?:the |o )?(?:chat\\s?gpt|claude|gemini|copilot|grok|mistral|deepseek|perplexity|meta ai|qwen) ?(?:${SAID})[\\s*]*(?:[:：]|$)`, "i"), SURE = { test: (l) => SURE_ME.test(l) || SURE_AI.test(l) };
/** ChatGPT's own card over the message box of a full chat, in the words of its eleven languages (OpenAI's help page 20001639, 24 December
 *  2026). It stands at the end of what somebody copied, and it is not part of the chat. */
const FULL = new RegExp(`^(?:${["context window full", "chat memory full", "you[’']ve reached the maximum length for this conversation", "as this conversation gets longer, chatgpt may lose track",
  "ventana de contexto llena", "memoria del chat llena", "janela de contexto cheia", "memória d[ao] (?:conversa|chat) chei[ao]", "fenêtre de contexte pleine", "mémoire d[eu] (?:la conversation|chat) pleine", "kontextfenster voll", "chat-speicher voll",
  "finestra di contesto piena", "memoria della chat piena", "contextvenster vol", "chatgeheugen vol", "okno kontekstu(?: jest)? pełne", "pamięć czatu(?: jest)? pełna", "bağlam kapasitesi dolu", "sohbet belleği dolu", "jendela konteks penuh",
  "memori (?:percakapan|chat) penuh", "コンテキストウィンドウがいっぱい(?:です)?", "チャットのメモリがいっぱい(?:です)?",
  "du hast die maximale länge für diese unterhaltung erreicht", "has alcanzado la longitud máxima para esta conversación", "você atingiu o limite máximo de tamanho desta conversa", "vous avez atteint la longueur maximale pour cette conversation", "hai raggiunto la lunghezza massima per questa conversazione",
  "je hebt de maximale lengte voor dit gesprek bereikt", "osiągnięto maksymalną długość tej rozmowy", "bu sohbet için maksimum uzunluğa ulaştınız", "anda telah mencapai batas panjang maksimum untuk percakapan ini", "この会話の長さが上限に達しました"].join("|")})(?![\\p{L}])`, "iu");
/** The notice of a used-up limit (Claude's in the words of its help page 12466728, ChatGPT's as people quote it), at the end of a chat, too */
const LIMIT = /^\W*(?:you[’']ve (?:hit|reached) (?:your|our|the) (?:[\p{L}\d'’-]+ ){0,5}limit\b|(?:5|five)-hour limit (?:reached|resets)\b|approaching (?:session|weekly|usage) limit\b|you[’']ve used \d{1,3}% of your\b|(?:usage |weekly |daily |message |(?:file )?upload )?limit reached\b|capabilities reduced until\b).{0,150}$/iu;
const LIMIT_X = new RegExp("^[^\\p{L}\\d]*(?:" + ["(?:du hast|sie haben) .{0,70}(?:limit|höchstgrenze)\\b.{0,60}(?:erreicht|aufgebraucht)", "(?:[\\p{L}\\d]+-)*\\p{L}*limit (?:wurde )?erreicht", "has (?:alcanzado|llegado a).{0,60}l[ií]mite", "l[ií]mite .{0,50}alcanzado",
  "você (?:atingiu|chegou ao).{0,60}limite", "limite .{0,50}atingido", "(?:vous avez|tu as) atteint .{0,60}limite", "limite .{0,50}atteinte", "hai raggiunto .{0,60}limite", "limite .{0,50}raggiunto", "je hebt .{0,60}limiet\\b.{0,50}bereikt", "(?:[\\p{L}\\d]+-)*\\p{L}*limiet (?:is )?bereikt",
  "osiągni[eę]to .{0,60}limit", "osiągn[ąę]ł[ea][śs] .{0,60}limit", "limit .{0,50}(?:osiągnięty|wyczerpany|wykorzystany)", ".{0,60}(?:limit|sınır)\\p{L}* (?:ulaştı|ulaşıldı|doldu)", "(?:anda|kamu) (?:telah |sudah )?mencapai .{0,50}(?:batas|limit)", "(?:batas|limit) .{0,50}(?:tercapai|habis)", ".{0,60}(?:上限|制限)に達しました"].join("|") + ").{0,150}$", "iu");
const LIMITED = { test: (l) => LIMIT.test(l) || LIMIT_X.test(l) };
/** The messages of a chat that was copied as text: [{ me, text }]. Empty when nothing says who is talking */
export function turnsOf(text) {
  const out = [], L = text.replace(/\r/g, "").replace(/[\u200b\ufeff]/g, "").split("\n"); let fence = false;
  // the page's own headings ("You said:", "ChatGPT said:") are sure; with them, a "User:" inside a message is only a word in it
  const sure = L.some((l) => SURE_ME.test(l)) && L.some((l) => SURE_AI.test(l));
  const card = L.findIndex((l, i) => i > L.length - 16 && (FULL.test(l.trim()) || LIMITED.test(l.trim()))); if (card > 1 && L.slice(card).join("").length < 1200 && !L.slice(card).some((l) => SURE.test(l))) L.length = card;
  for (const l of L) {
    if (/^\s*(?:```|~~~)/.test(l)) fence = !fence; if (sure && SURE.test(l)) fence = false;
    const m = fence || (sure && !SURE.test(l)) ? null : /^[\s#>*_[\]-]*(\p{L}[\p{L}\p{N} .()\-]{0,30}?)[\s*_\]]*(?:[:：][\s*_]*(.*))?$/u.exec(l), who = m && (m[2] != null || !/[.]$/.test(l)) ? (ME.test(m[1]) || (m[2] != null && ME_COLON.test(m[1])) ? "me" : AI.test(m[1]) ? "ai" : "") : "";
    if (who) { const last = out[out.length - 1]; if (!last || last.me !== (who === "me") || last.text.trim()) out.push({ me: who === "me", text: m[2] ? `${m[2]}\n` : "" }); continue; }
    if (out.length && (fence || !NOISE.test(l.trim()))) out[out.length - 1].text += `${l}\n`;
  }
  const merged = []; for (const t of out) { t.text = t.text.trim(); const two = /^(.+?)(?:…|\.\.\.)?\n\s*([^\n]+)/.exec(t.text); if (two && two[1].length > 3 && two[2].startsWith(two[1])) t.text = t.text.slice(t.text.indexOf(two[2], two[1].length)).trim(); if (!t.text) continue; const last = merged[merged.length - 1]; if (last && last.me === t.me) last.text += `\n\n${t.text}`; else merged.push(t); }
  return merged.some((t) => t.me) ? merged : [];
}

// ------------------------------------------------ a whole chat from the clipboard
/** Where each chat page keeps what the person wrote and what the AI wrote: the parts RAMen's add-on goes by (extension-next/content.js). The
 *  first line of a list that finds something counts. */
const PAGES = [
  ["Gemini", ["user-query"], ["model-response message-content", "response-container message-content", "model-response", "response-container"]],
  ["Grok", ['[data-testid="user-message"]'], ['[data-testid="assistant-message"]']],
  ["Claude", ['[data-testid="user-message"]'], ["[data-is-streaming]", ".font-claude-response", ".font-claude-message"]],
  ["Mistral", ['[data-message-author-role="user"]'], ['[data-message-author-role="assistant"] [data-message-part-type="answer"]']],
  ["ChatGPT", ['[data-user-message-bubble="true"]', '[data-content-search-unit-key$=":user"]', '[data-chatgpt-search-unit-key$=":user"]', '[data-message-author-role="user"]', '[data-message-role="user"]'],
    ['[data-content-search-unit-key$=":assistant"]', '[data-chatgpt-search-unit-key$=":assistant"]', '[data-message-author-role="assistant"]', '[data-message-role="assistant"]']],
  ["Copilot", ['[data-testid="chatOutput"]'], ['[data-testid="copilot-message-reply-div"]']],
  ["Perplexity", ['[class*="group/user-bubble"]'], ['[class*="group/partition"] .prose', "div.prose"]],
  ["DeepSeek", [".ds-message:not(:has(.ds-assistant-message-main-content))"], [".ds-assistant-message-main-content", ".ds-markdown"]],
  ["Meta AI", ['[class*="group/user-message"]'], [".markdown-content"]],
  ["Qwen", [".chat-user-message"], [".response-message-content"]],
];
const HIDDEN = /^(?:SCRIPT|STYLE|SVG|BUTTON|NOSCRIPT|TEMPLATE|IMG|TEXTAREA|SELECT|IFRAME|VIDEO|AUDIO|CANVAS)$/i, LINE = /^(?:P|DIV|LI|UL|OL|H[1-6]|PRE|SECTION|BLOCKQUOTE|TR|TABLE)$/i;
/** Does this part keep its line breaks? Browsers write the looks of a page into what they copy, each in its own words */
const keeps = (e) => /white-space(?:-collapse)?:\s*(?:pre|preserve|break-spaces)/i.test(e.getAttribute("style") || "") || /\bwhitespace-(?:pre|break-spaces)/.test(e.getAttribute("class") || "");
/** What a person typed, with the line breaks as they typed them */
function typed(node) {
  let t = ""; (function go(n, keep) {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { t += keep ? c.data : c.data.replace(/\s+/g, " "); continue; }
      if (c.nodeType !== 1 || HIDDEN.test(c.tagName)) continue; if (c.tagName === "BR") { t += "\n"; continue; }
      const line = LINE.test(c.tagName); if (line && t && !/\n$/.test(t)) t += "\n"; go(c, keep || keeps(c)); if (line && !/\n$/.test(t)) t += c.tagName === "P" && !/query-text-line/.test(c.getAttribute("class") || "") ? "\n\n" : "\n";
    }
  })(node, keeps(node));
  return t.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}
/** Lines only a screen reader hears ("You said", "Claude responded: ..."), the time over a message, and the row of buttons under an answer */
const HEARD = new RegExp(`^(?:(you|${I_SAID})|(?:chat\\s?gpt|claude|gemini|copilot|grok|perplexity|deepseek)(?: ?(?:${SAID}))?)(?:\\s*[:：](.*))?$`, "i");
const OVER = /^(?:\d{1,2}:\d\d(?: ?[ap]m)?|(?:thought|reasoned|worked) for .{1,30}|show thinking|thinking)$/i;
const UNDER = /^(?:copy|edit|retry|share|good response|bad response|show thinking|sources?|listen|export to sheets|\d{1,2}:\d\d(?: ?[ap]m)?|today|yesterday)$/i;
/** Is this first line the page's, not the person's? "You said: the price was 10" stays when the message goes on differently */
const heard = (line, rest, me) => { const m = HEARD.exec(line.trim()); return !!m && (!me || !!m[1]) && (!(m[2] || "").trim() || !me || rest.trim().startsWith(m[2].trim().slice(0, 24))); };
/** { app, turns: [{ me, text }] } from the HTML of a copied chat page. null: no chat page */
export function chatOf(html) {
  if (!/user|message|response|prose|chatOutput/i.test(html || "")) return null; let d; try { d = new DOMParser().parseFromString(html, "text/html"); } catch { return null; }
  const pick = (list) => { for (const s of list) { let all; try { all = [...d.querySelectorAll(s)]; } catch { continue; } all = all.filter((e) => !all.some((x) => x !== e && x.contains(e))); if (all.length) return all; } return []; };
  for (const [app, mine, its] of PAGES) {
    const me = pick(mine), ai = pick(its); if (!me.length || !ai.length) continue;
    const all = [...me.map((e) => ({ e, me: true })), ...ai.map((e) => ({ e, me: false }))].sort((a, b) => (a.e.compareDocumentPosition(b.e) & 4 ? -1 : 1)), turns = [];
    for (const { e, me: who } of all) {
      let text; if (who) {
        const L = typed(e).split("\n"), gone = (l) => !l.trim(); while (L.length && (gone(L[0]) || (L.length > 1 && OVER.test(L[0].trim())) || heard(L[0], L.slice(1).join("\n"), true))) L.shift();
        while (L.length && (gone(L[L.length - 1]) || (L.length > 1 && UNDER.test(L[L.length - 1].trim())))) L.pop(); text = L.join("\n");
      } else {
        const own = [...e.querySelectorAll("[data-perf-reply-text]")], doc = fromHtml((own.length ? own : [e]).map((x) => x.innerHTML).join("\n")), b = doc.blocks, say = (x) => (x && x.r ? textOf(x.r).trim() : "");
        while (b.length > 1 && b[0].r && (heard(say(b[0]), "", false) || OVER.test(say(b[0])))) b.shift(); while (b.length > 1 && b[b.length - 1].k === "p" && UNDER.test(say(b[b.length - 1]))) b.pop(); text = toMd({ ...doc, blocks: b }).trim();
      }
      if (!text) continue; const last = turns[turns.length - 1]; if (last && last.me === who) last.text += `\n\n${text}`; else turns.push({ me: who, text });
    }
    // ChatGPT keeps only the messages near the screen on its page, and says so where the list goes on
    if (turns.some((t) => t.me) && turns.some((t) => !t.me)) return { app, turns, below: !!d.querySelector('[data-virtualized-turns-below="true"]') };
  }
  return null;
}
/** What the clipboard holds: its HTML knows the parts, its text only the page's own lines. The one with more of the chat wins */
export function chatIn(text, html) { const c = chatOf(html), t = talkOf(text || ""); return c && t && t.turns.length > c.turns.length + 1 ? t : c || t; }

// ------------------------------------------------ a long chat in pieces
/** ChatGPT takes the messages far from the screen off its page (since 2026), other AIs load them while somebody scrolls. So Ctrl A gets a piece
 *  of a long chat, and the pieces are put together here: where the same messages stand in both, there they belong. GAP: here a piece is missing */
export const GAP = "[… …]"; const HOLE = /\n*^[ \t]*\[… ?…\][ \t]*$\n*/m;
const key = (t) => t.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Every word of x stands in y, in this order, and y has only a few more: the address of a link, "Copy code" */
const within = (x, y) => { const X = x.split(" "), Y = y.split(" "); if (X.length < 8 || Y.length > X.length * 1.4 + 8) return false; let i = 0; for (const w of Y) if (w === X[i]) i++; return i === X.length; };
/** The same message: word for word, or cut off at the edge of what was copied, or with a few words more in one of the two */
const alike = (a, b) => {
  if (a.me !== b.me) return false; const x = a.k.length < b.k.length ? a.k : b.k, y = x === a.k ? b.k : a.k; if (x === y) return true;
  return x.length > 24 && (y.startsWith(x) || y.endsWith(x) || (x.slice(0, 9) === y.slice(0, 9) && within(x, y)));
};
/** Two pieces as one. null: they do not touch. A "yes" that stands in both is no proof, a sentence is, and so are three short ones in a row */
function touch(a, b) {
  const A = a.map((t) => ({ me: t.me, k: key(t) })), B = b.map((t) => ({ me: t.me, k: key(t) })); let best = null;
  for (let d = 1 - B.length; d < A.length; d++) {
    let sure = 0, n = 0, ok = true; for (let i = Math.max(0, d); i < Math.min(A.length, d + B.length); i++) { if (!alike(A[i], B[i - d])) { ok = false; break; } n++; sure += Math.min(200, A[i].k.length, B[i - d].k.length); }
    if (ok && (sure > 23 || n > 2) && (!best || sure > best.sure)) best = { d, sure };
  }
  if (!best) return null; const { d } = best, out = [];
  for (let i = Math.min(0, d); i < Math.max(A.length, d + B.length); i++) { const x = a[i], y = b[i - d]; out.push(x && y ? (y.text.length > x.text.length ? y : x) : x || y); }
  return out;
}
/** The pieces of a chat: its messages, cut where one is missing */
export function pieces(turns) {
  const out = [[]]; for (const t of turns) t.text.split(HOLE).forEach((text, i) => { if (i) out.push([]); if (text.trim()) out[out.length - 1].push({ ...t, text: text.trim() }); }); return out.filter((p) => p.length);
}
/** Pieces that do not touch, in this order, with the mark between them */
export const together = (list) => list.flatMap((p, i) => (i < list.length - 1 ? [...p.slice(0, -1), { ...p[p.length - 1], text: `${p[p.length - 1].text}\n\n${GAP}` }] : p));
/** One more piece for a chat: { turns, grew }, or null when it touches none of them. grew: how many messages are new */
export function join(turns, more) {
  const was = pieces(turns), count = (list) => list.reduce((n, p) => n + p.length, 0), rest = []; let piece = pieces(more).flat(), at = -1;
  for (const p of was) { const both = touch(p, piece); if (!both) { rest.push(p); continue; } piece = both; if (at < 0) at = rest.length; }
  if (at < 0) return null; rest.splice(at, 0, piece); return { turns: together(rest), grew: count(rest) - count(was) };
}

/** The chat as text again: the words stand in the box, and the page beside it is made from them */
export const written = (c, mine, its) => c.turns.map((t) => `${t.me ? mine : its}\n${t.text}`).join("\n\n");
/** A text in which a chat page's own lines say who is talking. Anything else ("User:" in a story) is an answer like any other */
export function talkOf(text) {
  const L = text.split("\n"), its = L.find((l) => SURE_AI.test(l)); if (!its || !L.some((l) => SURE_ME.test(l))) return null;
  const turns = turnsOf(text), low = its.toLowerCase(); if (turns.length < 2 || !turns.some((t) => !t.me)) return null;
  return { app: PAGES.map((p) => p[0]).find((n) => low.includes(n.toLowerCase())) || "ChatGPT", turns };
}
/** The chat as a document: a line that says who, what was asked set apart, and the answer as it is. asked: false leaves the questions out */
export function docOfChat(c, { you = "You", asked = true, head = true } = {}) {
  const first = (c.turns.find((t) => t.me) || c.turns[0]).text.split("\n").find((l) => l.trim()) || "", one = (/^.{8,}?[.?!。？！](?=\s|$)/u.exec(first) || [first])[0].replace(/[.。:：]$/, "").trim(), title = one.length > 78 ? `${one.slice(0, 78).replace(/\s+\S{0,40}$/, "")}…` : one;
  const blocks = head ? [{ k: "h", n: 1, r: [{ t: title }] }] : [];
  for (const t of c.turns) {
    if (t.me && !asked) continue; if (asked) blocks.push({ k: "who", t: t.me ? you : c.app, me: t.me });
    if (t.me) for (const p of t.text.split(/\n{2,}/)) blocks.push({ k: "p", q: 1, r: p.split("\n").flatMap((l, i) => (i ? [{ br: 1 }, { t: l }] : [{ t: l }])) });
    else { for (const b of parse(t.text).blocks) blocks.push(b.k === "h" ? { ...b, n: Math.min(4, b.n + 1) } : b); if (!asked && t !== c.turns[c.turns.length - 1]) blocks.push({ k: "hr" }); }
  }
  return { title, blocks };
}
