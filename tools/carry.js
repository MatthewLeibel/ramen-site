// A chat that got too long, as one short page for a new one: what it is about, every detail that still counts (the newest wording of
// each), what is still open, and the last answer. The details are found by details.js, in this browser, without an AI.

import { behind } from "../shelf/older.js";
import { clauses, ownWords } from "../assets/stage/real/heuristics.js";
import { detailsOf, covered, split, one } from "./details.js";
import { parse } from "../shelf/doc.js";
import { htmlOf } from "../shelf/rich.js";
const GOAL_END = behind(String.raw`([.!?]|(?<=\w{4}):)\s.*$`, "", (m, b) => m[1] !== ":" || /\w{4}$/.test(b));

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const words = (s) => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*|[\u3040-\u30ff\u4e00-\u9fff]/gu) || []).length, cut = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);
// ------------------------------------------------ who said what
const AIS = "(?:the |o )?(?:chat\\s?gpt|claude|gemini|copilot|microsoft copilot|grok|deepseek|perplexity|mistral|le chat|meta ai|kimi|qwen|assistant|ai|bot|model|gpt[-\\w.]*)";
const ME = /^(?:you said|you|me|user|human|i said|prompt|du hast gesagt|du|ich|dijiste|has dicho|tú|yo|vous avez dit|tu as dit|vous|moi|você disse|você|eu|hai detto|io|je zei|jij zei|jij|ik)$/i, AI = new RegExp(`^${AIS}(?:\\s[\\d.]+\\w*)?(?: (?:said|says|responded|replied|answered|hat gesagt|sagte|dijo|ha dicho|a dit|disse|ha detto|zei|heeft gezegd))?$`, "i");
const NOISE = /^(?:copy(?: code)?|edit(?:ed)?|retry|share|regenerate|read aloud|good response|bad response|thought for .{1,30}|thinking|searched (?:the web|.{1,30} sites?)|sources?|\d+\s?\/\s?\d+|skip to content|new chat|search chats|show (?:more|less|thinking)|(?:chatgpt|claude|gemini|copilot|grok) (?:can|is ai and can|may) make mistakes\b.*|window\.__.*|today|yesterday|\d{1,2}:\d\d(?: [ap]m)?)\.?$/i;
const SURE = /^[\s#*]*(?:you|chatgpt|claude|gemini|copilot|grok)(?: (?:said|responded|replied))\b[\s*]*(?::|$)/i;
/** The messages of a chat that was copied as text: [{ me, text }]. Empty when nothing says who is talking */
export function turnsOf(text) {
  const out = [], L = text.replace(/\r/g, "").replace(/[\u200b\ufeff]/g, "").split("\n"); let fence = false;
  // the page's own headings ("You said:", "ChatGPT said:") are sure; with them, a "User:" inside a message is only a word in it
  const sure = L.some((l) => SURE.test(l) && /you/i.test(l)) && L.some((l) => SURE.test(l) && !/you/i.test(l));
  for (const l of L) {
    if (/^\s*(?:```|~~~)/.test(l)) fence = !fence; if (sure && SURE.test(l)) fence = false;
    const m = fence || (sure && !SURE.test(l)) ? null : /^[\s#>*_[\]-]*(\p{L}[\p{L}\p{N} .\-]{0,30}?)[\s*_\]]*(?:[:：][\s*_]*(.*))?$/u.exec(l), who = m && (m[2] != null || !/[.]$/.test(l)) ? (ME.test(m[1]) ? "me" : AI.test(m[1]) ? "ai" : "") : "";
    if (who) { const last = out[out.length - 1]; if (!last || last.me !== (who === "me") || last.text.trim()) out.push({ me: who === "me", text: m[2] ? `${m[2]}\n` : "" }); continue; }
    if (out.length && (fence || !NOISE.test(l.trim()))) out[out.length - 1].text += `${l}\n`;
  }
  const merged = []; for (const t of out) { t.text = t.text.trim(); const two = /^(.+?)(?:…|\.\.\.)?\n\s*([^\n]+)/.exec(t.text); if (two && two[1].length > 3 && two[2].startsWith(two[1])) t.text = t.text.slice(t.text.indexOf(two[2], two[1].length)).trim(); if (!t.text) continue; const last = merged[merged.length - 1]; if (last && last.me === t.me) last.text += `\n\n${t.text}`; else merged.push(t); }
  return merged.some((t) => t.me) ? merged : [];
}
// ------------------------------------------------ what counts in it
const SMALL = /^(?:ok(?:ay)?|thanks?|thank you|great|perfect|nice|cool|awesome|love it|yes|yep|yeah|no|nope|sure|got it|good|continue|go on|keep going|go ahead|more|next|please|hi|hello|hey|makes sense|so much|a lot|very much|that|this|is|looks|works|for|me|[\s.,!:)-])+$/i;
const CODE = /[;{}]\s*$|^\s*[<}.#/@]|=>|\w\([^)]*\)\s*[;{:]?\s*$|\w\s?[-+*/]?=\s?\S|^\s*(?:import|from|def|class|return|const|let|var|function|public|private)\b/;
const REDO = /^\W*(?:(?:hi|hello|hey|ok|okay|now|so|and|then|can you|could you|would you|will you|please|pls|plz|help me(?: to)?|i want you to|i need you to)[\s,]+)*(?:re-?writ|re-?phras|re-?word|re-?structur|paraphras|modify|improv|polish|proof-?read|correct|fix|edit|shorten|summari|summary|translat|simplif|check|review|revis|explain|analy|answer|solv|convert|humani|format|grammar|was this|is this|what is wrong)/i, FIRST = /\b(?:i|i['’]m|i['’]ve|i['’]d|i['’]ll|my|me|mine|we|we['’]re|we['’]ve|our|us)\b/i, ORDER = /^\W*(?:make|keep|use|don['’]?t|do not|no|not|never|always|only|avoid|write|it should|the (?:tone|style|text|title)|please|also|max|at most|under|add|leave|without|in )\b/i;
/** The person's own words without what they pasted: code, a long quote, a mail after a colon, the text that is to be corrected, an article */
function own(text) {
  let t = text.replace(/(?:```|~~~)[\s\S]*?(?:```|~~~|$)/g, "\n").replace(/["“][^"“”]{160,}["”]/g, " "), L = t.split("\n"); if (L.filter((l) => CODE.test(l)).length > 2) L = L.filter((l) => !CODE.test(l));
  const n = words(L.join("\n")), head = L.find((l) => l.trim()) || "";
  if (n > 60 && REDO.test(head)) L = [cut((/^.{12,}?(?:[:：]|[.!?](?=\s))/.exec(head) || [head])[0], 260), ...L.slice(L.indexOf(head) + 1).filter((l) => words(l) < 26 && ORDER.test(l))];
  else if (n > 80) L = L.filter((l, i) => words(l) < 36 || FIRST.test(l) || !i);
  return ownWords(L.join("\n"));
}
const english = (t) => { const w = t.toLowerCase().match(/\p{L}+/gu) || []; return w.filter((x) => /^(?:the|and|to|of|is|it|for|my|in|that|you|a|i|we|with|on|be|this|not|me)$/.test(x)).length > w.length * .14; };
/** A piece of work: a long text, a table, or a good stretch of code */
const isWork = (t) => words(t) > 260 || (t.match(/^\s*\|.*\|\s*$/gm) || []).length > 5 || (t.match(/```[\s\S]*?```/g) || []).some((c) => c.split("\n").length > 14);
const plain = (t) => t.replace(/,? please(?=[.!]?$)/i, "");
/** turns → { title, goal, items: [{ text, was }], open, said, draft, next, before, messages } */
export function handOver(turns, title = "") {
  const mine = turns.filter((t) => t.me), ai = turns.filter((t) => !t.me).reverse(), last = turns[turns.length - 1], start = mine.find((t) => !SMALL.test(one(t.text))) || mine[0];
  // (the rules know English; in other languages the person's own words carry it all)
  const found = detailsOf(english(mine.map((t) => t.text).join(" ").slice(0, 20000)) ? mine.map((t) => own(t.text)) : []), items = found.items.map((i) => ({ text: plain(i.text), was: i.was }));
  const goal = one(own(start ? start.text : "")) || one(start ? start.text : ""), next = last && last.me && last !== start ? cut(one(last.text), 1500) : "", draft = (ai.slice(0, 4).find((t) => words(t.text) > 40) || ai[0] || {}).text || "", work = isWork(draft) ? "" : (ai.slice(0, 14).find((t) => t.text !== draft && isWork(t.text)) || {}).text || "";
  // the person's own words, in order: they are few beside the AI's, and nothing is lost with them
  const said = []; let room = 9000; for (const t of [...mine].reverse()) { if (t === start || (next && t === last)) continue; const x = cut(clauses(split(own(t.text))).filter((c) => !covered(plain(c), found) && !SMALL.test(one(c))).map(one).join(" "), 420); if (words(x) < 2) continue; if ((room -= x.length) < 0) break; said.unshift(x); }
  return { title: title || cut(goal.replace(GOAL_END, "").replace(/[.!:]$/, ""), 70), goal: cut(goal, 600), items, open: found.open, said, work, draft, next, before: turns.reduce((k, t) => k + words(t.text), 0), messages: turns.length };
}
/** The page as the text for the new chat; off: what the person crossed out */
export function textFor(h, { off = new Set(), draft = true, said = true } = {}) {
  const parts = ["I'm continuing a chat that got too long. Here is everything that matters from it, in one place."], left = (list, k) => list.filter((_, i) => !off.has(`${k}${i}`)), items = left(h.items, "d"), open = left(h.open, "o"), mine = said ? left(h.said, "m") : [], long = (t) => (t.length > 12000 ? `${t.slice(0, 12000).replace(/\s+\S*$/, "")}\n[…]` : t);
  if (h.goal) parts.push(`How it started: ${h.goal}`); if (items.length) parts.push(`Every detail to keep (if something else here says otherwise, these hold):\n${items.map((x, i) => `${i + 1}. ${x.text}`).join("\n")}`); if (open.length) parts.push(`Still to do:\n${open.map((x) => `- ${x}`).join("\n")}`);
  if (mine.length) parts.push(`What else I said along the way, oldest first:\n${mine.map((x) => `- ${x}`).join("\n")}`); if (draft && h.work) parts.push(`The last big piece of work in the old chat:\n"""\n${long(h.work)}\n"""`); if (draft && h.draft) parts.push(`Your last answer in the old chat:\n"""\n${long(h.draft)}\n"""`);
  parts.push(h.next ? `Now: ${h.next}\n\nFollow every detail above in your answer.` : "Follow every detail above in your answers. What I need next:"); return parts.join("\n\n");
}
const transcript = (c) => c.messages.map((m) => `${m.who === "you" ? "You said:" : "ChatGPT said:"}\n${m.text}`).join("\n\n"), nice = (n) => n.toLocaleString("en-US");

export default ({ root, $, touch, save, copy, say, nameOf, take }) => {
  const page = $(".cy"), many = $("[data-set=export]"), on = { draft: true, said: true }; let off = new Set(), held = null, title = "", shown = null;
  const text = () => textFor(held, { off, ...on }), count = () => { const b = $(".cy-n", page); const n = words(text()); if (b) b.innerHTML = n < held.before ? `<b>${nice(held.before)}</b> words <i></i> <b>${nice(n)}</b>` : `<b>${nice(n)}</b> words`; };
  const flag = () => { for (const k in on) { $(`[data-set=${k}]`).setAttribute("aria-pressed", String(on[k])); page.classList.toggle(`no-${k}`, !on[k]); } }; flag();
  page.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k, was = off.has(k); if (was) off.delete(k); else off.add(k); b.setAttribute("aria-pressed", String(was)); count(); });
  // ---------------------------------------- a chat out of the export
  const input = document.createElement("input"); input.type = "file"; input.multiple = true; input.accept = ".zip,.json,.html"; input.hidden = true; root.append(input); many.addEventListener("click", () => input.click());
  input.addEventListener("change", () => { files([...input.files]); input.value = ""; });
  async function files(list) {
    say("Reading your chats…"); const chats = []; const { readExports } = await import("../shelf/importer.js");
    let res; try { res = await readExports(list, { onChat: (c) => { chats.push(c); }, onProgress: ({ done, total }) => say(`Reading your chats… ${Math.round((done / Math.max(1, total)) * 100)}%`) }); } catch (x) { console.warn(x); }
    if (!chats.length) return say((res && res.problems && res.problems[0]) || "I found no chats in it. Drop the ZIP file as you got it from ChatGPT, Claude or Gemini."); say("");
    chats.sort((a, b) => b.updated - a.updated); const rows = chats.map((c) => ({ c, n: c.messages.reduce((n, m) => n + m.text.length, 0) })); page.hidden = false;
    page.innerHTML = `<div class="cy-pick"><label for="cy-find">Which chat?</label><input id="cy-find" type="search" placeholder="Search ${nice(chats.length)} chats" autocomplete="off"><div class="cy-list" tabindex="0"></div></div>`; const list$ = $(".cy-list", page), find = $("#cy-find", page);
    const draw = () => { const q = find.value.trim().toLowerCase(), some = rows.filter(({ c }) => !q || c.title.toLowerCase().includes(q) || c.messages.some((m) => m.who === "you" && m.text.toLowerCase().includes(q))).slice(0, 80); list$.replaceChildren(...some.map(({ c, n }) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = `<b>${esc(c.title)}</b><span>${new Date(c.updated * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · about ${nice(Math.max(10, Math.round(n / 5.6 / 10) * 10))} words</span>`; b.addEventListener("click", () => { title = c.title; shown = null; take(transcript(c), ""); }); return b; })); if (!some.length) list$.textContent = "No chat with these words."; };
    find.addEventListener("input", draw); draw(); shown = "pick"; if (touch) page.scrollIntoView({ block: "center", behavior: "smooth" }); else find.focus({ preventScroll: true });
  }
  return {
    files,
    clip: async (t, html) => { if (turnsOf(t).length || !html) return t.trim() ? { text: t.trim() } : null; const e = await import("../shelf/doc.js"), md = e.toMd(e.fromHtml(html)).trim(); return { text: turnsOf(md).length ? md : t.trim() || md }; },
    read(t) {
      const turns = turnsOf(t), name = title; title = ""; if (!turns.length) return { title: "", pages: 1, none: t.trim() ? "I cannot see who said what. In your browser, click into the chat, press Ctrl A (⌘A on a Mac), then copy. Or write “You:” and “ChatGPT:” over the messages." : "" };
      return { ...handOver(turns, name), pages: 1, none: "" };
    },
    draw(h) {
      if (h.none || !h.goal) { if (shown !== "pick") page.hidden = true; return; } if (shown === h) return; shown = held = h; off = new Set(); page.hidden = false;
      const li = (k, x) => `<li><button type="button" data-k="${k}" aria-pressed="true"><i></i><span>${esc(x.text || x)}${x.was ? ` <s>${esc(cut(x.was, 60))}</s>` : ""}</span></button></li>`;
      const about = h.goal.startsWith(h.title) ? h.goal.slice(h.title.length).replace(/^[.!?…\s]+/, "") : h.goal;                          // the title is often the first sentence itself
      page.innerHTML = `<div class="cy-in"><h3>${esc(h.title)}</h3>${about ? `<p>${esc(cut(about, 260))}</p>` : ""}${h.items.length ? `<h4>Every detail that counts</h4><ul>${h.items.map((x, i) => li(`d${i}`, x)).join("")}</ul>` : ""}${h.open.length ? `<h4>Still to do</h4><ul class="todo">${h.open.map((x, i) => li(`o${i}`, x)).join("")}</ul>` : ""}${h.said.length ? `<div class="cy-m"><h4>What else you said</h4><ul>${h.said.map((x, i) => li(`m${i}`, cut(x, 170))).join("")}</ul></div>` : ""}${[["The last piece of work", h.work], ["The last answer", h.draft]].map(([n, t]) => (t ? `<div class="cy-d"><h4>${n}</h4><div class="mk-html">${htmlOf(parse(cut(t, 2400)))}</div></div>` : "")).join("")}</div><div class="cy-n" aria-live="polite"></div>`;
      count();
    },
    piece(el, t) { const h = handOver([{ me: true, text: "x" }, ...t.split("\n").filter(Boolean).map((l) => ({ me: true, text: l }))]); el.innerHTML = `<div class="cy bit-cy"><ul>${h.items.slice(0, 4).map((x) => `<li><i></i><span>${esc(x.text)}${x.was ? ` <s>${esc(cut(x.was, 46))}</s>` : ""}</span></li>`).join("")}${h.open.slice(0, 3).map((x) => `<li class="t"><i></i><span>${esc(x)}</span></li>`).join("")}</ul></div>`; },
    press(b) { const k = b.dataset.set; if (!(k in on)) return; on[k] = !on[k]; flag(); if (held) count(); },
    thing: (h) => ({ kind: "essay", title: h.title, text: text() }),
    DO: {
      async copy() {
        if (!(await copy(text()))) return say("Your browser did not allow it. Save it as a file instead."); const go = document.createElement("span"); go.className = "mk-go";
        for (const [n, to] of [["ChatGPT", "https://chatgpt.com/"], ["Claude", "https://claude.ai/new"], ["Gemini", "https://gemini.google.com/app"]]) { const a = document.createElement("a"); a.href = to; a.target = "_blank"; a.rel = "noopener"; a.textContent = n; go.append(a, " "); } say("Copied. Paste it into a new chat in", go);
      },
      file(h) { return save(nameOf(h.title, "md"), text(), "text/markdown;charset=utf-8"); },
    },
  };
};
