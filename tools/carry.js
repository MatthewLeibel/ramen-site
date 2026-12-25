// A chat that got too long, as one short page for a new one: what it is about, every detail that still counts (the newest wording of
// each), what is still open, and the last answer. The details are found by details.js (English) and facts.js (other languages), in this
// browser, without an AI.

import { behind } from "../shelf/older.js";
import { clauses, ownWords } from "../assets/stage/real/heuristics.js";
import { detailsOf, covered, split, one } from "./details.js";
import { factsOf, sentences } from "./facts.js";
import { LANG, T } from "../assets/words.js";
import { parse } from "../shelf/doc.js";
import { htmlOf } from "../shelf/rich.js";
const GOAL_END = behind(String.raw`([.!?]|(?<=\w{4}):)\s.*$`, "", (m, b) => m[1] !== ":" || /\w{4}$/.test(b));

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Japanese and Chinese have no spaces between words: two letters count as one word there
const KANJI = /[\u3040-\u30ff\u3400-\u9fff]/g;
const words = (s) => { const x = String(s); return (x.replace(KANJI, " ").match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) || []).length + Math.round((x.match(KANJI) || []).length / 2); }, cut = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S{0,60}$/, "")}…` : s);
/* What the page shows: words, on the Japanese page letters. */
const size = (s) => (LANG === "ja" ? String(s).replace(/\s+/g, "").length : words(s));
// ------------------------------------------------ who said what
const AIS = "(?:the |o )?(?:chat\\s?gpt|claude|gemini|copilot|microsoft copilot|grok|deepseek|perplexity|mistral|le chat|meta ai|kimi|qwen|assistant|ai|bot|model|gpt[-\\w.]*)";
const SAID = "said|says|responded|replied|answered|hat gesagt|sagte|dijo|ha dicho|a dit|disse|ha detto|zei|heeft gezegd|powiedział|şunu dedi|dedi ki|dedi|bilang|berkata|mengatakan|の発言|が言いました";
const I_SAID = "you said|i said|du hast gesagt|du sagtest|(?:tú )?dijiste|has dicho|vous avez dit|tu as dit|você disse|hai detto|je zei|jij zei|powiedziałe[śs]\\(-a[śs]\\)|powiedziałe[śs]|powiedziała[śs]|şunu dedin|dedin ki|(?:anda|kamu) (?:bilang|berkata|mengatakan)|あなたの発言|あなたが言いました";
const ME = new RegExp(`^(?:${I_SAID}|you|me|user|human|prompt|du|ich|tú|yo|vous|moi|você|eu|io|jij|ik|あなた)$`, "i"), ME_COLON = /^(?:tu|ty|ja|sen|ben|anda|kamu|saya|aku|自分|私)$/i, AI = new RegExp(`^${AIS}(?:\\s[\\d.]+\\w*)?(?: ?(?:${SAID}))?$`, "i");
const NOISE = /^(?:copy(?: code)?|edit(?:ed)?|retry|share|upgrade(?: to (?:go|plus|pro))?|get plus|regenerate|read aloud|good response|bad response|thought for .{1,30}|thinking|searched (?:the web|.{1,30} sites?)|sources?|\d+\s?\/\s?\d+|skip to content|new chat|search chats|show (?:more|less|thinking)|(?:chatgpt|claude|gemini|copilot|grok) (?:can|is ai and can|may) make mistakes\b.*|window\.__.*|today|yesterday|\d{1,2}:\d\d(?: [ap]m)?)\.?$/i;
const SURE_ME = new RegExp(`^[\\s#*]*(?:${I_SAID})[\\s*]*(?:[:：]|$)`, "i"), SURE_AI = new RegExp(`^[\\s#*]*(?:the |o )?(?:chat\\s?gpt|claude|gemini|copilot|grok) ?(?:${SAID})[\\s*]*(?:[:：]|$)`, "i"), SURE = { test: (l) => SURE_ME.test(l) || SURE_AI.test(l) };
/** ChatGPT's own card over the message box of a full chat, in the words of its eleven languages (OpenAI's help page 20001639, 24 December
 *  2026). It stands at the end of what somebody copied, and it is not part of the chat. */
const FULL = new RegExp(`^(?:${["context window full", "chat memory full", "you[’']ve reached the maximum length for this conversation", "as this conversation gets longer, chatgpt may lose track",
  "ventana de contexto llena", "memoria del chat llena", "janela de contexto cheia", "memória d[ao] (?:conversa|chat) chei[ao]", "fenêtre de contexte pleine", "mémoire d[eu] (?:la conversation|chat) pleine", "kontextfenster voll", "chat-speicher voll",
  "finestra di contesto piena", "memoria della chat piena", "contextvenster vol", "chatgeheugen vol", "okno kontekstu(?: jest)? pełne", "pamięć czatu(?: jest)? pełna", "bağlam kapasitesi dolu", "sohbet belleği dolu", "jendela konteks penuh",
  "memori (?:percakapan|chat) penuh", "コンテキストウィンドウがいっぱい(?:です)?", "チャットのメモリがいっぱい(?:です)?",
  "du hast die maximale länge für diese unterhaltung erreicht", "has alcanzado la longitud máxima para esta conversación", "você atingiu o limite máximo de tamanho desta conversa", "vous avez atteint la longueur maximale pour cette conversation", "hai raggiunto la lunghezza massima per questa conversazione",
  "je hebt de maximale lengte voor dit gesprek bereikt", "osiągnięto maksymalną długość tej rozmowy", "bu sohbet için maksimum uzunluğa ulaştınız", "anda telah mencapai batas panjang maksimum untuk percakapan ini", "この会話の長さが上限に達しました"].join("|")})(?![\\p{L}])`, "iu");
/** The messages of a chat that was copied as text: [{ me, text }]. Empty when nothing says who is talking */
export function turnsOf(text) {
  const out = [], L = text.replace(/\r/g, "").replace(/[\u200b\ufeff]/g, "").split("\n"); let fence = false;
  // the page's own headings ("You said:", "ChatGPT said:") are sure; with them, a "User:" inside a message is only a word in it
  const sure = L.some((l) => SURE_ME.test(l)) && L.some((l) => SURE_AI.test(l));
  const card = L.findIndex((l, i) => i > L.length - 16 && FULL.test(l.trim())); if (card > 1 && L.slice(card).join("").length < 1200 && !L.slice(card).some((l) => SURE.test(l))) L.length = card;
  for (const l of L) {
    if (/^\s*(?:```|~~~)/.test(l)) fence = !fence; if (sure && SURE.test(l)) fence = false;
    const m = fence || (sure && !SURE.test(l)) ? null : /^[\s#>*_[\]-]*(\p{L}[\p{L}\p{N} .()\-]{0,30}?)[\s*_\]]*(?:[:：][\s*_]*(.*))?$/u.exec(l), who = m && (m[2] != null || !/[.]$/.test(l)) ? (ME.test(m[1]) || (m[2] != null && ME_COLON.test(m[1])) ? "me" : AI.test(m[1]) ? "ai" : "") : "";
    if (who) { const last = out[out.length - 1]; if (!last || last.me !== (who === "me") || last.text.trim()) out.push({ me: who === "me", text: m[2] ? `${m[2]}\n` : "" }); continue; }
    if (out.length && (fence || !NOISE.test(l.trim()))) out[out.length - 1].text += `${l}\n`;
  }
  const merged = []; for (const t of out) { t.text = t.text.trim(); const two = /^(.+?)(?:…|\.\.\.)?\n\s*([^\n]+)/.exec(t.text); if (two && two[1].length > 3 && two[2].startsWith(two[1])) t.text = t.text.slice(t.text.indexOf(two[2], two[1].length)).trim(); if (!t.text) continue; const last = merged[merged.length - 1]; if (last && last.me === t.me) last.text += `\n\n${t.text}`; else merged.push(t); }
  return merged.some((t) => t.me) ? merged : [];
}
// ------------------------------------------------ what counts in it
const SMALL = /^(?:ok(?:ay)?|thanks?|thank you|great|perfect|nice|cool|awesome|love it|yes|yep|yeah|no|nope|sure|got it|good|continue|go on|keep going|go ahead|more|next|please|hi|hello|hey|makes sense|so much|a lot|very much|that|this|is|looks|works|for|me|[\s.,!:)-])+$/i;
const CODE = /[;{}]\s*$|^\s*[<}.#/@]|=>|\w\([^)]*\)\s*[;{:]?\s*$|\w\s?[-+*/]?=\s?\S|^\s*(?:import|from|def|class|return|const|let|var|function|public|private)\b|^\s*File ".*line \d+|^\s*at \S+.*:\d+|^\s*(?:-+>\s*)?\d{1,4}\s{2,}\S|^\s*Traceback\b|^\s*(?:\w+\.)*\w*(?:Error|Exception|Warning)\b:|^\s*[\w./-]+\.(?:js|ts|py|java|go|rs|c|cpp|rb|php):\d+/;
const REDO = /^\W*(?:(?:hi|hello|hey|ok|okay|now|so|and|then|can you|could you|would you|will you|please|pls|plz|help me(?: to)?|i want you to|i need you to)[\s,]+)*(?:re-?writ|re-?phras|re-?word|re-?structur|paraphras|modify|improv|polish|proof-?read|correct|fix|edit|shorten|summari|summary|translat|simplif|check|review|revis|explain|analy|answer|solv|convert|humani|format|grammar|was this|is this|what is wrong)/i, FIRST = /\b(?:i|i['’]m|i['’]ve|i['’]d|i['’]ll|my|me|mine|we|we['’]re|we['’]ve|our|us)\b/i, ORDER = /^\W*(?:make|keep|use|don['’]?t|do not|no|not|never|always|only|avoid|write|it should|the (?:tone|style|text|title)|please|also|max|at most|under|add|leave|without|in )\b/i;
/** The person's own words without what they pasted: code, a long quote, a mail after a colon, the text that is to be corrected, an article */
function own(text) {
  let t = text.replace(/(?:```|~~~)[\s\S]*?(?:```|~~~|$)/g, "\n").replace(/["“][^"“”]{160,}["”]/g, " "), L = t.split("\n"); if (L.filter((l) => CODE.test(l)).length > 2) L = L.filter((l) => !CODE.test(l));
  const n = words(L.join("\n")), head = L.find((l) => l.trim()) || "";
  if (n > 60 && REDO.test(head)) L = [cut((/^.{12,}?(?:[:：]|[.!?](?=\s))/.exec(head) || [head])[0], 260), ...L.slice(L.indexOf(head) + 1).filter((l) => words(l) < 26 && ORDER.test(l))];
  else if (n > 80) L = L.filter((l, i) => words(l) < 36 || FIRST.test(l) || !i);
  return ownWords(L.join("\n"));
}
/** The same for other languages: without code, long quotes and pasted pages */
const ownAny = (text) => { let L = text.replace(/(?:```|~~~)[\s\S]*?(?:```|~~~|$)/g, "\n").replace(/["“„«][^"“”„«»]{160,}["”»]/g, " ").split("\n"); if (L.filter((l) => CODE.test(l)).length > 2) L = L.filter((l) => !CODE.test(l)); const long = (l) => words(l) > 60 || l.length > 420; return (words(L.join("\n")) > 160 ? L.filter((l, i) => !i || !long(l)) : L).join("\n"); };
const OTHERS = /^(?:der|die|das|und|ist|ich|nicht|ein|eine|zu|mit|für|auf|wir|el|la|de|los|las|un|una|que|es|con|para|por|mi|se|del|os|um|uma|é|com|não|do|da|em|meu|le|les|des|une|est|et|je|pas|pour|avec|dans|du|nous|il|lo|gli|che|è|per|non|di|della|sono|het|een|en|van|ik|niet|met|voor|op|nie|się|na|jest|że|bir|ve|bu|için|çok|ile|yang|dan|untuk|ini|itu|saya|aku|tidak)$/;
/** English, also when it is short and has few of the small words: "Step 1 needs 4 boards." */
const english = (t) => { const w = t.toLowerCase().match(/\p{L}+/gu) || [], en = w.filter((x) => /^(?:the|and|to|of|is|it|for|my|in|that|you|a|i|we|with|on|be|this|not|me)$/.test(x)).length; return en > w.length * .14 || (en >= w.filter((x) => OTHERS.test(x)).length && (t.match(/[^\x00-\x7f]/g) || []).filter((c) => /\p{L}/u.test(c)).length < w.join("").length * .03); };
/** A piece of work: a long text, a table, or a good stretch of code */
const isWork = (t) => words(t) > 260 || (t.match(/^\s*\|.*\|\s*$/gm) || []).length > 5 || (t.match(/```[\s\S]*?```/g) || []).some((c) => c.split("\n").length > 14);
const plain = (t) => t.replace(/,? please(?=[.!]?$)/i, "");
/** turns → { title, goal, items: [{ text, was }], open, said, draft, next, before, messages } */
export function handOver(turns, title = "") {
  const mine = turns.filter((t) => t.me), ai = turns.filter((t) => !t.me).reverse(), last = turns[turns.length - 1], start = mine.find((t) => !SMALL.test(one(t.text))) || mine[0];
  // details.js knows English; for the other languages there are the plainer signs of facts.js
  const en = english(mine.map((t) => t.text).join(" ").slice(0, 20000)), found = en ? detailsOf(mine.map((t) => own(t.text))) : factsOf(mine.map((t) => ownAny(t.text))), items = en ? found.items.map((i) => ({ text: plain(i.text), was: i.was })) : found.items.map((x) => ({ text: cut(x, 300) }));
  const goal = one((en ? own : ownAny)(start ? start.text : "")) || one(start ? start.text : ""), next = last && last.me && last !== start ? cut(one(last.text), 1500) : "", draft = (ai.slice(0, 4).find((t) => words(t.text) > 40) || ai[0] || {}).text || "", work = isWork(draft) ? "" : (ai.slice(0, 14).find((t) => t.text !== draft && isWork(t.text)) || {}).text || "";
  // the person's own words, in order: they are few beside the AI's, and nothing is lost with them
  const said = []; let room = 9000; if (!en) { for (const x of [...found.rest].reverse()) { if ((room -= x.length) < 0) break; if (!goal.includes(x)) said.unshift(cut(x, 420)); } } else for (const t of [...mine].reverse()) { if (t === start || (next && t === last)) continue; const x = cut(clauses(split(own(t.text))).filter((c) => !covered(plain(c), found) && !SMALL.test(one(c))).map(one).join(" "), 420); if (words(x) < 2) continue; if ((room -= x.length) < 0) break; said.unshift(x); }
  return { title: title || cut((en ? goal.replace(GOAL_END, "") : (sentences(goal)[0] || goal)).replace(/[.!:。]$/, ""), 70), goal: cut(goal, 600), en, items, open: found.open, said, work, draft, next, before: turns.reduce((k, t) => k + size(t.text), 0), messages: turns.length };
}
/** The page as the text for the new chat; off: what the person crossed out */
export function textFor(h, { off = new Set(), draft = true, said = true } = {}) {
  const parts = [T("I'm continuing a chat that got too long. Here is everything that matters from it, in one place.")], left = (list, k) => list.filter((_, i) => !off.has(`${k}${i}`)), items = left(h.items, "d"), open = left(h.open, "o"), mine = said ? left(h.said, "m") : [], long = (t) => (t.length > 12000 ? `${t.slice(0, 12000).replace(/\s+\S*$/, "")}\n[…]` : t);
  if (h.goal) parts.push(`${T("How it started:")} ${h.goal}`); if (items.length) parts.push(`${h.en === false ? T("Every detail to keep, oldest first (where two disagree, the later one holds):") : T("Every detail to keep (if something else here says otherwise, these hold):")}\n${items.map((x, i) => `${i + 1}. ${x.text}`).join("\n")}`); if (open.length) parts.push(`${T("Still to do:")}\n${open.map((x) => `- ${x}`).join("\n")}`);
  if (mine.length) parts.push(`${T("What else I said along the way, oldest first:")}\n${mine.map((x) => `- ${x}`).join("\n")}`); if (draft && h.work) parts.push(`${T("The last big piece of work in the old chat:")}\n"""\n${long(h.work)}\n"""`); if (draft && h.draft) parts.push(`${T("Your last answer in the old chat:")}\n"""\n${long(h.draft)}\n"""`);
  parts.push(h.next ? `${T("Now:")} ${h.next}\n\n${T("Follow every detail above in your answer.")}` : T("Follow every detail above in your answers. What I need next:")); return parts.join("\n\n");
}
const transcript = (c) => c.messages.map((m) => `${m.who === "you" ? "You said:" : "ChatGPT said:"}\n${m.text}`).join("\n\n"), nice = (n) => n.toLocaleString(LANG);

export default ({ root, $, touch, save, copy, say, nameOf, take }) => {
  const page = $(".cy"), many = $("[data-set=export]"), on = { draft: true, said: true }; let off = new Set(), held = null, title = "", shown = null;
  const text = () => textFor(held, { off, ...on }), count = () => { const b = $(".cy-n", page); const n = size(text()); if (b) b.innerHTML = n < held.before ? `<b>${nice(held.before)}</b> ${T("words")} <i></i> <b>${nice(n)}</b>` : `<b>${nice(n)}</b> ${T("words")}`; };
  const flag = () => { for (const k in on) { $(`[data-set=${k}]`).setAttribute("aria-pressed", String(on[k])); page.classList.toggle(`no-${k}`, !on[k]); } }; flag();
  page.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k, was = off.has(k); if (was) off.delete(k); else off.add(k); b.setAttribute("aria-pressed", String(was)); count(); });
  // ---------------------------------------- a chat out of the export
  const input = document.createElement("input"); input.type = "file"; input.multiple = true; input.accept = ".zip,.json,.html"; input.hidden = true; root.append(input); many.addEventListener("click", () => input.click());
  input.addEventListener("change", () => { files([...input.files]); input.value = ""; });
  async function files(list) {
    say(T("Reading your chats…")); const chats = []; const { readExports } = await import("../shelf/importer.js");
    let res; try { res = await readExports(list, { onChat: (c) => { chats.push(c); }, onProgress: ({ done, total }) => say(`${T("Reading your chats…")} ${Math.round((done / Math.max(1, total)) * 100)}%`) }); } catch (x) { console.warn(x); }
    if (!chats.length) return say((LANG === "en" && res && res.problems && res.problems[0]) || T("I found no chats in it. Drop the ZIP file as you got it from ChatGPT, Claude or Gemini.")); say("");
    chats.sort((a, b) => b.updated - a.updated); const rows = chats.map((c) => ({ c, n: c.messages.reduce((n, m) => n + m.text.length, 0) })); page.hidden = false;
    page.innerHTML = `<div class="cy-pick"><label for="cy-find">${T("Which chat?")}</label><input id="cy-find" type="search" placeholder="${esc(T("Search {0} chats", nice(chats.length)))}" autocomplete="off"><div class="cy-list" tabindex="0"></div></div>`; const list$ = $(".cy-list", page), find = $("#cy-find", page);
    const draw = () => { const q = find.value.trim().toLowerCase(), some = rows.filter(({ c }) => !q || c.title.toLowerCase().includes(q) || c.messages.some((m) => m.who === "you" && m.text.toLowerCase().includes(q))).slice(0, 80); list$.replaceChildren(...some.map(({ c, n }) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<b>${esc(c.title)}</b><span>${new Date(c.updated * 1000).toLocaleDateString(LANG, { month: "short", day: "numeric", year: "numeric" })} · ${T("about {0} words", nice(Math.max(10, Math.round(n / (LANG === "ja" ? 1 : 5.6) / 10) * 10)))}</span>`; b.addEventListener("click", () => { title = c.title; shown = null; take(transcript(c), ""); }); return b; })); if (!some.length) list$.textContent = T("No chat with these words."); };
    find.addEventListener("input", draw); draw(); shown = "pick"; if (touch) page.scrollIntoView({ block: "center", behavior: "smooth" }); else find.focus({ preventScroll: true });
  }
  return {
    files,
    clip: async (t, html) => { if (turnsOf(t).length || !html) return t.trim() ? { text: t.trim() } : null; const e = await import("../shelf/doc.js"), md = e.toMd(e.fromHtml(html)).trim(); return { text: turnsOf(md).length ? md : t.trim() || md }; },
    read(t) {
      const turns = turnsOf(t), name = title; title = ""; if (!turns.length) return { title: "", pages: 1, none: t.trim() ? T("I cannot see who said what. In your browser, click into the chat, press Ctrl A (⌘A on a Mac), then copy. Or write “You:” and “ChatGPT:” over the messages.") : "" };
      return { ...handOver(turns, name), pages: 1, none: "" };
    },
    draw(h) {
      if (h.none || !h.goal) { if (shown !== "pick") page.hidden = true; return; } if (shown === h) return; shown = held = h; off = new Set(); page.hidden = false;
      const whole = (s) => esc(s).replace(/(\d) (?=\d{3}(?!\d)|€|zł|TL\b|h\b)|([€$]|Rp) (?=\d)/g, "$1$2\u00a0");                          // "15 000 €" stays on one line
      const li = (k, x) => `<li><button type="button" data-k="${k}" aria-pressed="true"><i></i><span>${whole(x.text || x)}${x.was ? ` <s>${esc(cut(x.was, 60))}</s>` : ""}</span></button></li>`;
      const about = h.goal.startsWith(h.title) ? h.goal.slice(h.title.length).replace(/^[.!?…。！？、\s]+/, "") : h.goal;                          // the title is often the first sentence itself
      page.innerHTML = `<div class="cy-in"><h3>${whole(h.title)}</h3>${about ? `<p>${whole(cut(about, 260))}</p>` : ""}${h.items.length ? `<h4>${T("Every detail that counts")}</h4><ul>${h.items.map((x, i) => li(`d${i}`, x)).join("")}</ul>` : ""}${h.open.length ? `<h4>${T("Still to do")}</h4><ul class="todo">${h.open.map((x, i) => li(`o${i}`, x)).join("")}</ul>` : ""}${h.said.length ? `<div class="cy-m"><h4>${T("What else you said")}</h4><ul>${h.said.map((x, i) => li(`m${i}`, cut(x, 170))).join("")}</ul></div>` : ""}${[[T("The last piece of work"), h.work], [T("The last answer"), h.draft]].map(([n, t]) => (t ? `<div class="cy-d"><h4>${n}</h4><div class="mk-html">${htmlOf(parse(cut(t, 2400)))}</div></div>` : "")).join("")}</div><div class="cy-n" aria-live="polite"></div>`;
      count();
    },
    piece(el, t) { const h = handOver([{ me: true, text: "x" }, ...t.split("\n").filter(Boolean).map((l) => ({ me: true, text: l }))]); el.innerHTML = `<div class="cy bit-cy"><ul>${h.items.slice(0, 4).map((x) => `<li><i></i><span>${esc(x.text)}${x.was ? ` <s>${esc(cut(x.was, 46))}</s>` : ""}</span></li>`).join("")}${h.open.slice(0, 3).map((x) => `<li class="t"><i></i><span>${esc(x)}</span></li>`).join("")}</ul></div>`; },
    press(b) { const k = b.dataset.set; if (!(k in on)) return; on[k] = !on[k]; flag(); if (held) count(); },
    thing: (h) => ({ kind: "essay", title: h.title, text: text() }),
    DO: {
      async copy() {
        if (!(await copy(text()))) return say(T("Your browser did not allow it. Save it as a file instead.")); const go = document.createElement("span"); go.className = "mk-go";
        for (const [n, to] of [["ChatGPT", "https://chatgpt.com/"], ["Claude", "https://claude.ai/new"], ["Gemini", "https://gemini.google.com/app"]]) { const a = document.createElement("a"); a.href = to; a.target = "_blank"; a.rel = "noopener"; a.textContent = n; go.append(a, " "); } say(T("Copied. Paste it into a new chat in"), go);
      },
      file(h) { return save(nameOf(h.title, "md"), text(), "text/markdown;charset=utf-8"); },
    },
  };
};
