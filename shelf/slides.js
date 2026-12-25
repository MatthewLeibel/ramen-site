// An answer as slides. ChatGPT, Claude and Gemini write a presentation as an outline ("Slide 3: ...", "Speaker notes: ..."), as a
// table, or they just write an answer with headings. doc.js has read it into blocks; this finds the slides in it: what stands on
// each one, what is said (its notes) and which picture the AI had in mind (also a note). Nothing is made up: what is too long for
// a slide stays whole in the notes. deck.js gives the slides their look, pptx.js writes the file.
//
//   { title, how, slides: [slide] }
//   slide: { kind, title, sub, by: [runs], items: [item], paras: [runs], tables, codes, quotes, notes: [text] }
//   item:  { r, lead, rest, kids: [item], n, tick }        lead: the words before the colon, as runs; rest: what follows them

import { textOf } from "./doc.js";
import { read, say } from "./tex.js";

export const said = (tex) => { try { return say(read(tex)); } catch { return tex; } };
export const str = (r) => textOf(r, said).replace(/\s+/g, " ").trim();
const RANK = "slides?|diapositivas?|diapositives?|diapos?|folien?|l[aá]minas?|slajd|slayt|слайд|スライド|幻灯片|投影片|슬라이드";
const SLIDE = new RegExp(`^[\\s\\p{Extended_Pictographic}\\ufe0f*#•(\\[]*(?:${RANK})\\s*(?:#|n[ºo°.]\\s*)?\\s*(\\d{1,3})(?:\\s*(?:[-–—&]|to|and|a|y|bis)\\s*\\d{1,3})?(?:\\s*(?:of|/|de|von|sur)\\s*\\d+)?[)\\]]?\\s*(?:[:：.|]|[-–—]+|\\s|$)\\s*`, "iu");

// ------------------------------------------------------------ the words in front of a colon that say what a line is for
const L = {
  sub: "sub-? ?(?:title|heading|headline)|tagline|subt[ií]tulo|sous-titre|untertitel|sottotitolo|podtytu[lł]|подзаголовок|副标题|サブタイトル",
  title: "(?:slide |main )?(?:title|headline|heading|header)|t[ií]tulo|titre|titel|[uü]berschrift|titolo|tytu[lł]|заголовок|название|标题|タイトル",
  notes: "(?:speaker['’]?s?|speaking|presenter['’]?s?|presentation|slide)?[ -]*(?:notes?|script|narration)|talking points?|voice-?over|what to say|to say|(?:estimated |suggested )?(?:time|timing|duration)|transitions?(?: to next slide)?|(?:notas?|anota[cç][oõ]es)(?: d(?:el?|o|a) (?:orador|oradora|presentador|presentadora|apresentador|apresentadora|palestrante|ponente))?|notes? (?:de l['’]orateur|du pr[eé]sentateur|pour l['’]orateur)|(?:sprecher|redner|vortrags)?notizen|note (?:per|del|dell[’'])\\s?(?:il )?(?:relatore|oratore)|(?:sprekers?|presentator)?notities(?: (?:voor|van) de (?:spreker|presentator))?|notatki(?: (?:dla )?(?:prelegenta|mówcy|prowadzącego))?|(?:konuşmacı|sunum|sunucu) not(?:u|ları)|catatan(?: (?:pembicara|presenter|penyaji))?|(?:発表者|スピーカー)(?:用)?の?(?:ノート|メモ)|заметки(?: докладчика| спикера)?|备注|演讲者备注",
  visual: "(?:suggested |recommended |possible )?(?:visuals?|images?|pictures?|photos?|graphics?|illustrations?|infographics?|imagery)(?:[ /]+(?:and |& )?(?:visuals?|images?|graphics?|aids?|ideas?|suggestions?|elements?|cues?|descriptions?|prompts?|notes?|concepts?))*|(?:design|layout|background|icons?|animations?)(?: (?:suggestions?|ideas?|notes?|tips?|elements?|image|cues?))|animations?|im[aá]gen(?:es|s)?|imagem|elementos? visual(?:es)?|visuel|immagin[ei]|bild(?:er|idee|vorschlag)?|visualisierung|изображени[ея]|визуал[\\p{L}]*|配图",
  body: "(?:slide |on-?(?:slide|screen) |body |main )?(?:contents?|text|copy|body)|(?:key |main |bullet |talking )?(?:points?|bullets?)(?: to (?:cover|include))?|contenido|conte[uú]do|contenuto|puntos? (?:clave|principales?)|punt[oi] principal[ei]|contenu|points? cl[eé]s?|inhalte?|stichpunkte|содержание|текст|основные (?:пункты|моменты)|内容",
  key: "key (?:message|takeaway|insight|idea|line)s?|(?:main )?take-?aways?|(?:main|core|central) (?:message|idea)|bottom line|mensaje clave|idea clave|kernaussage|message cl[eé]",
  aim: "goal|purpose|objective|aim|audience cue|interaction|activity",
  loose: "design|layout|icons?|charts?|diagrams?|background|colou?rs?|style",
};
const OF = "(?:\\s+(?:of|for|de la|de l'|del|de|della|der|du|da|do)\\s+[\\p{L}' ]{2,24})?";
const KINDS = Object.keys(L), LABEL = new RegExp(`^[\\s([*_\\p{Extended_Pictographic}\\ufe0f]*(?:${KINDS.map((k) => `(${L[k]})${/title|sub/.test(k) ? OF : ""}`).join("|")})(?:\\s*\\([^)]{0,40}\\))?\\s*(?:[:：]|\\s[-–—]\\s|$)\\s*`, "iu"), FEW = { aim: 1, loose: 1 };              // FEW: a word like "Design:" or "Goal:" may be content, too. It is a label only when many slides have it
/** { kind, n } when a line begins with such a word; n: how many letters to leave out */
const labelOf = (t) => { const m = LABEL.exec(t); if (!m) return null; const k = KINDS.findIndex((_, i) => m[i + 1] != null); return { kind: KINDS[k], n: m[0].length, alone: m[0].length >= t.length }; };

// ------------------------------------------------------------ runs
/** The runs without their first n letters */
export function after(r, n) { const out = []; for (const x of r) { if (n <= 0) { out.push(x); continue; } const len = x.br ? 1 : x.m != null ? said(x.m).length : x.t.length; if (len <= n) { n -= len; continue; } out.push(x.m != null ? x : { ...x, t: x.t.slice(n) }); n = 0; } return trim(out); }
export function before(r, n) { const out = []; for (const x of r) { if (n <= 0) break; const len = x.br ? 1 : x.m != null ? said(x.m).length : x.t.length; out.push(len <= n || x.m != null ? x : { ...x, t: x.t.slice(0, n) }); n -= len; } return trim(out); }
function trim(r) { const o = r.map((x) => ({ ...x })); while (o.length && (o[0].br || (o[0].t != null && !o[0].t.trim()))) o.shift(); while (o.length && (o[o.length - 1].br || (o[o.length - 1].t != null && !o[o.length - 1].t.trim()))) o.pop(); if (o.length && o[0].t != null) o[0].t = o[0].t.trimStart(); if (o.length && o[o.length - 1].t != null) o[o.length - 1].t = o[o.length - 1].t.trimEnd(); return o; }
const lines = (r) => r.reduce((a, x) => (x.br ? a.push([]) : a[a.length - 1].push(x), a), [[]]).map(trim).filter((x) => x.length);
const allBold = (r) => r.length > 0 && r.every((x) => x.b || (x.t != null && !/[\p{L}\p{N}]/u.test(x.t)));
export const thin = (r) => r.map(({ b, ...x }) => x);
/** without the colon behind it */
const bare = (r) => { const t = textOf(r, said), n = t.replace(/\s*[:：]\s*$/, "").length; return thin(n < t.length ? before(r, n) : r); };
const naked = (r) => { const t = textOf(r, said), m = /^\s*[([]\s*([\s\S]*?)\s*[)\]]\s*$/.exec(t); return m && !/[)\]].*[([]/.test(m[1]) ? before(after(r, t.indexOf(m[1])), m[1].length) : r; };
/** A title as it stands on a slide: no number, no sign in front, no colon behind */
const clean = (t) => t.replace(/\s+/g, " ").replace(/^(?:[\p{Extended_Pictographic}\ufe0f\u200d\u20e3]|\d\ufe0f?\u20e3)+\s*/u, "").replace(/^(?:(?:\d{1,2}|[IVX]{1,5}|[A-H])[.)]|[IVX]{1,5}\s*[-–—])\s+/, "").replace(/^["“„«](.*)["”“»]$/, "$1").replace(/\s*[:：]\s*$/, "").trim();
const GENERIC = /^(?:the )?(?:title|cover|opening|front|first)(?: ?(?:slide|page))?$|^(?:titre|titel|titolo|t[ií]tulo|tytu[lł]|заголовок|название|титульный слайд|标题|タイトル)$|^(?:portada|(?:diapositiva de )?t[ií]tulo|titelfolie|titelseite|(?:page|diapositive) de (?:titre|garde))$/i;
const CLOSING = /^(?:thank(?:s| you)\b.*|(?:any )?questions?\b.{0,24}|q ?(?:&|and) ?a\b.*|the end|(?:muchas )?gracias\b.*|preguntas.*|merci\b.*|vielen dank\b.*|danke\b.*|fragen\??|obrigad[oa]\b.*|grazie\b.*|closing(?: slide)?|contact(?: us| information| details)?)[!.…]*$/i;
const CHAT = /^(?:sure|certainly|absolutely|of course|great|okay|ok[,!]|here(?:'s|’s| is| are)|below (?:is|are)|let me know|would you like|feel free|if you(?:'d|’d| would)?(?: \w+)? (?:like|want|need|prefer)|i(?:'ve| have|'d| can| could| hope|’ve|’d)|want me to|do you want|shall i|should i|good luck|this (?:outline|structure|presentation|deck|format|gives|should|template)|these slides|these are (?:just|only)|you can|remember|tips?\b.{0,40}:?$|claro|aqu[ií] tienes|¿|si quieres|voici|souhaite|hier ist|m[oö]chtest)/i;

// ------------------------------------------------------------ one item of a list, with what hangs below it
function item(b) { const r = b.r, t = textOf(r, said); let lead = null, rest = null;
  let k = 0, len = 0; while (k < r.length && r[k].b && !r[k].m) len += r[k++].t.length;
  if (len && len < 90) { const x = t.slice(len), head = t.slice(0, len), m = /^(?:\s*(?:[:：]|[-–—]\s|\.\s)|[ \t]*\n)\s*/.exec(x); if (/[:：.]\s*$/.test(head) || m || !x.trim()) { lead = before(r, head.replace(/\s*[:：.–—-]\s*$/, "").length); rest = after(r, len + (m ? m[0].length : 0)); } }
  if (!lead) { const m = /^([^:：.!?]{2,44}?)\s*(?:[:：]\s+|\s[–—]\s+)(?=\S)/.exec(t); if (m && m[1].trim().split(/\s+/).length <= 6 && !/\d$/.test(m[1].replace(/^.*\b(?:19|20)\d\d$|^.*\b(?:week|day|phase|step|year|month|stage|part|q)\s*\d$/i, "")) && !/https?$/i.test(m[1])) { lead = before(r, m[1].trim().length); rest = after(r, m[0].length); } }
  return { r: allBold(r) ? thin(r) : r, lead: lead && lead.length ? thin(lead) : null, rest: rest || [], kids: [], n: b.n ?? null, tick: b.tick };
}

// ------------------------------------------------------------ the blocks of one slide -> what is what
function fill(s, blocks, loose) {
  let mode = "body", depth = -1; const stack = [];                          // depth: how deep the label stood, when it was an item itself
  const put = (kind, r, it) => {
    const t = str(r); if (!t) return;
    if (kind === "title") { if (!s.named) { s.title = clean(t); s.named = true; } else if (!s.sub) s.sub = r; else s.paras.push(r); }
    else if (kind === "sub") { if (!s.sub) s.sub = r; else s.by.push(r); }
    else if (kind === "notes") s.notes.push(t);
    else if (kind === "key") { if (s.key) s.items.push(item({ r, n: null })); else s.key = r; }
    else if (kind === "visual") s.pictures.push(t);
    else if (it) { while (stack.length && stack[stack.length - 1].d >= it.d) stack.pop(); const x = item({ ...it, r }), up = stack[stack.length - 1]; if (it.pair && words(str(x.rest)) > 26) { s.notes.push(`${str(x.lead)}${/[?!.？！。]$/.test(str(x.lead)) ? "" : ":"} ${str(x.rest)}`); const p = str(x.rest), f = sentence(p); if (f.length < p.length) { x.rest = before(x.rest, textOf(x.rest, said).indexOf(f) + f.length); x.r = [...x.lead.map((q) => ({ ...q, b: 1 })), /[?!.？！。]$/.test(str(x.lead)) ? { br: 1 } : { t: ": " }, ...x.rest]; } } (up ? up.x.kids : s.items).push(x); stack.push({ d: it.d, x }); }
    else s.paras.push(r);
  };
  for (const b of blocks) {
    if (b.k === "hr") { mode = "body"; depth = -1; continue; }
    if (b.k === "table") { (mode === "notes" ? s.extra : s.tables).push(b); continue; }
    if (b.k === "code") { s.codes.push(b); continue; }
    if (b.k === "math") { s.paras.push([{ m: b.t, show: 1 }]); continue; }
    if (!b.r) continue;
    const li = b.k === "li", all = li ? [b.r] : lines(b.r);
    if (b.q && mode === "body") { s.quotes.push(...all.map((r) => naked(r))); continue; }
    for (let r of all) {
      if (/^\s*[*_]*[([]/.test(textOf(r))) r = naked(r);
      const t = textOf(r, said), l = labelOf(t), use = l && (!FEW[l.kind] || loose.has(l.kind)) && !(l.alone && !/[:：]\s*$/.test(t) && b.k !== "h" && !allBold(r)) ? l : null;
      if (use) {
        const kind = { loose: "visual", aim: "notes" }[use.kind] || use.kind, r2 = after(r, use.n); depth = li ? b.d : -1;
        // "Title: The future of energy", once. A list of titles is content.
        if ((kind === "title" || kind === "sub") && !r2.length) { mode = kind; continue; }
        if (r2.length) put(kind, r2, kind === "body" && li ? b : null);
        mode = kind === "title" || kind === "sub" || (kind === "key" && r2.length) ? "body" : kind; if (mode === "body") stack.length = 0; continue;
      }
      if (li && depth >= 0 && b.d <= depth) { mode = "body"; depth = -1; }
      if (b.k === "h") { mode = "body"; depth = -1; const x = item({ r, n: null }); x.lead = thin(r); x.rest = []; s.items.push(x); stack.length = 0; stack.push({ d: -1, x }); continue; }
      // a line in bold above a list is the name of that list, and so is a short line that ends in a colon
      const next = blocks[blocks.indexOf(b) + 1];
      if (!li && mode === "body" && t.length < 90 && next && ((allBold(r) && /^(?:li|p)$/.test(next.k)) || (/[:：]\s*$/.test(t) && next.k === "li"))) { const x = item({ r, n: null }); x.lead = bare(r); x.rest = []; s.items.push(x); stack.length = 0; stack.push({ d: -1, x }); continue; }
      if (!li && mode === "body" && stack.length && stack[0].d === -1) { stack[0].x.kids.push(item({ r, n: null })); continue; }
      if (mode === "title" || mode === "sub") { put(mode, r, null); mode = "body"; continue; }
      put(mode, r, li ? { ...b, d: mode === "body" && depth >= 0 ? b.d - depth - 1 : b.d } : null);
    }
  }
  // one list with a name above it: the name leads in
  if (s.items.length === 1 && s.items[0].kids.length > 1 && !s.items[0].rest.length && s.items[0].lead && !s.paras.length) { s.intro = s.items[0].lead; s.items = s.items[0].kids; if (s.title && norm(str(s.intro)) === norm(s.title)) s.intro = null; }
  return s;
}
const norm = (t) => (t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const blank = (title = "") => ({ kind: "", title, sub: null, by: [], items: [], paras: [], key: null, tables: [], extra: [], codes: [], quotes: [], notes: [], pictures: [] });

// ------------------------------------------------------------ where a slide begins
/** A line that begins a slide, or says what follows it, stands for itself even when the AI left no empty line in front of it */
function apart(blocks) {
  const out = [];
  for (const b of blocks) {
    if (!b.r || b.k === "h" || !b.r.some((x) => x.br)) { out.push(b); continue; }
    let now = null;
    lines(b.r).forEach((r, i) => {
      const t = textOf(r, said), own = i && t.length < 170 && (SLIDE.test(t) || (b.k === "li" && (LABEL.test(t) || (allBold(r) && t.length < 80))));
      if (!now || own) { now = i ? { k: "p", in: b.in, q: b.q, r } : { ...b, r }; out.push(now); } else now.r = [...now.r, { br: 1 }, ...r];
    });
  }
  return out;
}
/** "a. ..., b. ..." and "1.1 ..., 1.2 ..." below a point are its points, although Markdown does not know them */
const SUB = /^(?:([a-zа-яё])[.)]|(\d{1,2})\.(\d{1,2})\.?)\s+(?=\S)/iu;
function sublists(blocks) {
  const all = blocks.flatMap((b) => (!b.r || b.q || !/^(?:p|li)$/.test(b.k) ? [{ b }] : lines(b.r).map((r, i) => { const m = SUB.exec(textOf(r, said)); return { b, r, i, m: m && { n: m[0].length, of: m[1] ? "a" : m[2], at: m[1] ? m[1].toLowerCase().codePointAt(0) : +m[3] } }; })));
  const next = (x, y) => !!x && !!y && !!x.m && !!y.m && x.m.of === y.m.of && y.m.at === x.m.at + 1, on = all.map((x, i) => next(all[i - 1], x) || next(x, all[i + 1])); if (!on.some(Boolean)) return blocks;
  const out = []; let deep = 0, now = null;
  all.forEach((x, i) => {
    if (!x.r) { out.push(x.b); now = null; if (x.b.k === "h") deep = 0; return; }
    if (on[i]) { if (x.b.k === "li" && !x.i) deep = x.b.d; now = { k: "li", d: x.b.k === "li" && x.i ? x.b.d + 1 : deep, n: null, r: after(x.r, x.m.n) }; out.push(now); return; }
    if (!x.i || !now) { now = { ...x.b, r: x.r }; out.push(now); deep = x.b.k === "li" ? x.b.d + 1 : /[:：]\s*$/.test(textOf(x.r, said)) || x.b.in ? deep : 0; } else now.r = [...now.r, { br: 1 }, ...x.r];
  });
  return out;
}
/** "1. What size?" and then a paragraph, twice or more: the paragraph belongs to its point */
function pairs(blocks) {
  const own = (i) => { const a = blocks[i], b = blocks[i + 1]; return !!a && !!b && a.k === "li" && !a.d && b.k === "p" && !b.q && words(textOf(a.r, said)) <= 14 && !item(a).rest.length && !LABEL.test(textOf(b.r, said)) && !CHAT.test(lineOf(b)) && !allBold(b.r) && (words(textOf(b.r, said)) > 12 || /[.!?。…)]\s*$/.test(textOf(b.r, said))) && ![a, b].some((x) => SLIDE.test(lineOf(x)) || NAMED.test(lineOf(x)) || SUB.test(lineOf(x))) && !/[:：]\s*$/.test(textOf(b.r, said)); };
  const at = blocks.map((_, i) => own(i)); if (at.filter(Boolean).length < 2) return blocks;
  const near = (i, by) => { for (let k = i + by; blocks[k] && Math.abs(k - i) < 7; k += by) { if (blocks[k].k === "h") return false; if (blocks[k].k === "li" && !blocks[k].d) return at[k]; } return false; }, out = [];
  for (let i = 0; i < blocks.length; i++) { const b = blocks[i]; if (!at[i] || !(near(i, 1) || near(i, -1))) { out.push(b); continue; } const t = textOf(b.r, said), ask = /[?!.？！。]\s*$/.test(t); out.push({ ...b, pair: 1, r: [...(ask ? b.r : bare(b.r)).map((x) => ({ ...x, b: 1 })), ask ? { br: 1 } : { t: ": " }, ...blocks[i + 1].r] }); i++; }
  return out;
}
const lineOf = (b) => (b.r ? textOf(b.r, said).split("\n")[0].trim() : "");
/** "Slide Title: ..." without a number begins a slide, too */
const NAMED = /^[\s*_#]*(?:slide (?:title|heading|headline)|t[ií]tulo de la diapositiva|titre de la diapositive|folientitel|titolo della slide|заголовок слайда)\s*(?:\d+\s*)?[:：]\s*/iu;
/** Written as slides: "Slide 1: ..." as a heading, in bold, as a line or as the item of a list */
function bySlides(blocks) {
  const starts = (re) => blocks.map((b, i) => (b.r && !b.q && (b.k !== "li" || !b.d) && re.test(lineOf(b)) ? i : -1)).filter((i) => i >= 0 && lineOf(blocks[i]).length < 170);
  let at = starts(SLIDE); const all = blocks.map((b, i) => (b.r && !b.q && (b.k !== "li" || !b.d) && SLIDE.test(lineOf(b)) ? i : -1)).filter((i) => i >= 0), no = all.map((i) => +SLIDE.exec(lineOf(blocks[i]))[1]);
  if (all.length > at.length && all.length > 2 && no.every((n, i) => !i || (n > no[i - 1] && n < no[i - 1] + 6))) at = all;
  if (at.length === 1 && (at[0] + 1 < blocks.length || lines(blocks[at[0]].r).length > 1) && blocks.slice(0, at[0]).every((b) => b.k === "hr" || (b.k === "p" && lineOf(b).length < 170))) { /* only one, and the answer begins with it */ }
  else if (at.length < 2) { at = starts(NAMED); if (!at.length) return null; return { top: blocks.slice(0, at[0]), out: at.map((i, k) => { const l = lines(blocks[i].r); return { title: clean(str(after(l[0], NAMED.exec(textOf(l[0], said))[0].length))), body: [...l.slice(1).map((r) => ({ k: "p", r })), ...blocks.slice(i + 1, at[k + 1] ?? blocks.length)] }; }) }; }
  const out = []; let top = blocks.slice(0, at[0]);
  at.forEach((i, k) => {
    const b = blocks[i], li = b.k === "li", first = lines(b.r), head = after(first[0], SLIDE.exec(textOf(first[0], said))[0].length), rest = first.slice(1).map((r) => ({ k: "p", r }));
    let body = [...rest, ...blocks.slice(i + 1, at[k + 1] ?? blocks.length)]; if (li) body = body.map((x) => (x.k === "li" ? { ...x, d: Math.max(0, x.d - 1) } : x));
    // the name of the slide ends where a stroke, a colon or a full stop stands
    const cut = str(head).length > 100 && /^.{3,90}?(?:\s+[-–—]\s+|[:：]\s+|[.!?]\s+)(?=\S)/.exec(textOf(head, said)); if (cut) body = [{ k: "p", r: after(head, cut[0].length) }, ...body];
    out.push({ title: clean(cut ? str(before(head, cut[0].length)).replace(/\s*[-–—:：.]\s*$/, "") : str(head)), body, no: +SLIDE.exec(textOf(first[0], said))[1] });
  });
  // the AI goes through the slides a second time: that is what is said on them
  const again = out.findIndex((s, i) => i > 1 && s.no <= out[0].no && out.slice(i).every((x) => out.slice(0, i).some((y) => y.no === x.no)));
  if (again > 0) for (const s of out.splice(again)) { const to = out.find((x) => x.no === s.no); to.body.push({ k: "p", r: [{ t: "Notes:" }] }, ...s.body.filter((b) => b.r).map((b) => ({ k: "p", r: b.r }))); }
  // what the AI says after its last slide is no part of it
  const last = out[out.length - 1]; let cut = last.body.length; const hr = last.body.findIndex((b) => b.k === "hr");
  if (hr >= 0) cut = hr; else { const c = last.body.findIndex((b, i) => i > 0 && b.k === "p" && !b.q && CHAT.test(lineOf(b))); if (c > 0) cut = c; } last.body = last.body.slice(0, cut);
  return { top, out };
}
/** Written as a table: a column for the slide, others for its title, its text and its notes */
function byTable(blocks) {
  const t = blocks.find((b) => b.k === "table" && b.rows.length > 1 && b.head.some((h) => new RegExp(`^(?:${RANK})\\b|^#$`, "iu").test(str(h))) && b.head.length > 1); if (!t) return null;
  const names = t.head.map(str), is = (k, re) => re.test(names[k]), num = names.findIndex((n) => new RegExp(`^(?:${RANK})\\b|^#$`, "iu").test(n));
  let ti = names.findIndex((n, k) => k !== num && /title|heading|topic|headline|t[ií]tulo|titre|titel|thema/i.test(n)); const numbers = t.rows.every((r) => /^\D{0,8}\d+\D{0,3}$/.test(str(r[num] || []))); if (ti < 0) ti = numbers ? names.findIndex((_, k) => k !== num) : num;
  const out = t.rows.filter((r) => r.some((c) => c.length)).map((r) => {
    const head = str(r[ti] || []).replace(SLIDE, ""), body = [];
    r.forEach((c, k) => { if (k === ti || k === num || !c.length) return;
      const kind = is(k, new RegExp(`^(?:${L.notes})`, "iu")) || is(k, /notes|script|say|talk/i) ? "notes" : is(k, new RegExp(`^(?:${L.visual})`, "iu")) || is(k, /visual|image|design|graphic/i) ? "visual" : "body";
      if (kind !== "body") { body.push({ k: "p", r: [{ t: kind === "notes" ? "Notes: " : "Visual: " }, ...lines(c).flatMap((x, i) => (i ? [{ t: " " }, ...x] : x))] }); return; }
      const parts = lines(c).flatMap((x) => { const s = str(x); return /[•;]\s/.test(s) && !/[•]/.test(s.slice(0, 1)) ? s.split(/\s*[•;]\s+/).map((v) => [{ t: v }]) : s.split(/\s*•\s*/).filter(Boolean).length > 1 ? s.split(/\s*•\s*/).filter(Boolean).map((v) => [{ t: v }]) : [x]; });
      for (const p of parts) body.unshift({ k: parts.length > 1 ? "li" : "p", d: 0, r: after(p, (/^\s*[-•–]\s*/.exec(textOf(p)) || [""])[0].length) }); });
    // unshift turned the points round: they go back into their order, in front of the notes
    const text = body.filter((b) => !/^(?:Notes|Visual): /.test(textOf(b.r))).reverse(), more = body.filter((b) => /^(?:Notes|Visual): /.test(textOf(b.r)));
    return { title: clean(head), body: [...text, ...more] };
  });
  return out.length > 1 ? { top: blocks.slice(0, blocks.indexOf(t)), out } : null;
}
/** Any other answer: a slide for every heading; without headings a slide for every item that has more below it */
function byHeadings(blocks) {
  // a short line all in bold, with something below it, is a heading that was not marked as one
  const one = (b) => b.k === "p" && !b.q && !b.in && b.r && lines(b.r).length === 1 && str(b.r).length < 90, general = (t) => { const l = labelOf(t); return l && l.alone && l.kind === "body"; };
  let b2 = blocks.map((b, i) => { const n = blocks[i + 1]; return one(b) && allBold(b.r) && n && n.k !== "h" && n.k !== "hr" && !general(str(b.r)) ? { k: "h", n: 7, r: thin(b.r) } : b; });
  // "II. Properties", "Strengths:": a short plain line right above a list, twice or more, or numbered in Roman
  const again = (t) => b2.filter((x) => one(x) && str(x.r) === t).length > 1;
  const plain = b2.map((b, i) => { const n = b2[i + 1], t = one(b) ? str(b.r) : ""; return !!t && !!n && /^(?:li|p|table)$/.test(n.k) && !general(t) && !CHAT.test(t) && (/^(?:[IVX]{1,5}|[A-H])[.)]\s+\S/.test(t) || (n.k === "li" && !/[.!?;,…]$/.test(t)) || (n.k === "p" && !one(n) && /[^\d\s][:：]$/.test(t) && words(t) <= 10 && (words(t) > 1 || t.length > 4) && !again(t))); });
  if (plain.filter(Boolean).length > 1 && b2.filter((b) => b.k === "h").length < 2) b2 = b2.map((b, i) => (plain[i] ? { k: "h", n: 8, r: bare(b.r) } : b));
  const hs = b2.filter((b) => b.k === "h"), levels = [...new Set(hs.map((h) => h.n))].sort((a, b) => a - b);
  const lists = hs.slice(1), short = (b) => b.k === "li" && !b.d && words(str(b.r)) <= 14;
  if (hs.length >= 3 && hs.length <= 4 && hs[0] !== undefined && hs[0].n < 7 && lists.every((h) => h.n >= 7 && words(str(h.r)) <= 5) && lists.every((h, i) => { const a = b2.indexOf(h), z = lists[i + 1] ? b2.indexOf(lists[i + 1]) : b2.length, in_ = b2.slice(a + 1, z); return in_.length > 0 && in_.length <= 6 && in_.every(short); }) && b2.slice(0, b2.indexOf(lists[0])).filter((b) => b.r && b !== hs[0] && !CHAT.test(lineOf(b))).length < 2) {
    const i0 = b2.indexOf(hs[0]); return { top: b2.slice(0, i0), name: hs[0], out: [{ title: clean(str(hs[0].r)), body: blocks.slice(i0 + 1) }] };
  }
  if (hs.length >= 2) {
    const first = b2.findIndex((b) => b.k === "h"), one = levels.length > 1 && hs.filter((h) => h.n === levels[0]).length === 1 && b2[first].n === levels[0];
    let from = 0, name = null, top = b2.slice(0, first); if (one) { name = b2[first]; from = first + 1; const next = b2.findIndex((b, i) => i > first && b.k === "h"); top = [...top, ...b2.slice(from, next)]; from = next; } else from = first;
    const rest = b2.slice(from), out = []; let up = null;
    for (const b of rest) if (b.k === "h") { out.push({ title: clean(str(b.r)), n: b.n, body: [] }); } else if (out.length) out[out.length - 1].body.push(b);
    // a heading that only holds other headings opens a part of the talk
    const min = Math.min(...out.map((s) => s.n)); out.forEach((s, i) => { s.section = !s.body.some((b) => b.k !== "hr") && out[i + 1] && out[i + 1].n > s.n; if (s.n === min) up = s.title; else s.part = up; });
    const last = out[out.length - 1]; if (last && last.body.length > 1) { const c = last.body.findIndex((b, i) => i > 0 && b.k === "p" && CHAT.test(lineOf(b)) && last.body.slice(i).every((x) => x.k === "p" || x.k === "hr")); if (c > 0) last.body = last.body.slice(0, c); }
    return { top, name, out };
  }
  // a numbered list whose items each say a lot under a name of their own: "1. Introduction: Begin with ..."
  const long = b2.filter((b) => b.k === "li" && !b.d && b.n != null), told = long.map((b) => item(b));
  if (long.length >= 4 && b2.filter((b) => b.k === "li").length === long.length && told.every((x) => x.lead) && told.reduce((n, x) => n + words(str(x.rest)), 0) > 13 * long.length) { const i0 = b2.indexOf(long[0]), i1 = b2.indexOf(long[long.length - 1]); return { top: b2.slice(0, i0), name: hs[0], out: told.map((x) => ({ title: clean(str(x.lead)), body: x.rest.length ? [{ k: "p", r: x.rest }] : [] })), after: b2.slice(i1 + 1) }; }
  const tops = b2.filter((b) => b.k === "li" && !b.d), kids = tops.filter((b) => { const i = b2.indexOf(b); return b2[i + 1] && b2[i + 1].k === "li" && b2[i + 1].d > 0; });
  if (tops.length >= 3 && kids.length >= tops.length * .6) {
    const i0 = b2.indexOf(tops[0]), out = []; for (const b of b2.slice(i0)) { if (b.k === "li" && !b.d) { const x = item(b); out.push({ title: clean(str(x.lead || x.r)), body: x.lead && x.rest.length ? [{ k: "p", r: x.rest }] : [] }); } else if (b.k === "p" && out.length && CHAT.test(lineOf(b))) break; else if (out.length) out[out.length - 1].body.push(b.k === "li" ? { ...b, d: b.d - 1 } : b); }
    return { top: b2.slice(0, i0), name: hs[0], out };
  }
  // one answer without parts: its lists, tables and paragraphs, each under the answer's own name
  const h = hs[0], body = b2.filter((b) => b !== h), runs = []; for (const b of body) { if (b.k === "p" && CHAT.test(lineOf(b)) && (b === body[0] || b === body[body.length - 1])) continue; const last = runs[runs.length - 1], kind = b.k === "li" ? "li" : b.k; if (last && last.kind === kind && (kind === "li" || kind === "p")) last.body.push(b); else if (last && last.kind === "p" && kind === "li" && last.body.length === 1 && /[:：]\s*$/.test(lineOf(last.body[0]))) { last.title = clean(lineOf(last.body[0])); last.kind = "li"; last.body = [b]; } else if (last && last.kind === "p" && kind === "li" && last.body.length > 1 && /[:：]\s*$/.test(lineOf(last.body[last.body.length - 1]))) { const q = last.body.pop(), t = lineOf(q), up = last.body.length === 1 && one(last.body[0]) && /[:：]\s*$/.test(lineOf(last.body[0])) && !CHAT.test(lineOf(last.body[0])) ? clean(lineOf(last.body[0])) : ""; if (up) runs.pop(); runs.push(up ? { kind, title: up, body: [q, b] } : words(t) <= 12 && !/[.!?]\s/.test(t) ? { kind, title: clean(t), body: [b] } : { kind, title: "", body: [q, b] }); } else runs.push({ kind, title: "", body: [b] }); }
  const real = runs.filter((x) => x.kind !== "hr"), lead = real.length === 2 && real[0].kind === "p" && real[0].body.length === 1 && real[1].kind === "li" && words(str(real[0].body[0].r || [])) <= 26;
  if (h && lead) return { top: [], name: h, out: [{ title: clean(str(h.r)), body: [...real[0].body, ...real[1].body] }] };
  if (h && real.length === 1 && !real[0].title) real[0].title = clean(str(h.r));
  return { top: [], name: h, out: real };
}

// ------------------------------------------------------------ what kind of slide it is
// what may stand right behind a number and belongs to it: "27 days", "384,400 km"
const UNIT = "km\\/h|k?m|cm|mm|kg|mg|g|mi|ft|lbs?|oz|ml|[KMGT]B|[kMG]W(?:h)?|mph|days?|weeks?|months?|years?|hours?|hrs?|minutes?|mins?|seconds?|secs?|miles?|met(?:er|re)s?|kilomet(?:er|re)s?|feet|degrees?|tons?|tonnes?|lit(?:er|re)s?|pounds?|euros?|dollars?|Tage?|Wochen?|Monate?|Jahre?|Stunden?|Minuten?|Euro|d[ií]as?|semanas?|mes(?:es)?|años?|horas?|minutos?|jours?|semaines?|mois|ans?|heures?|dni|tygodni|lat|godzin|minut|дн(?:я|ей)|недел[ьи]|месяц(?:а|ев)|лет|год(?:а)?|час(?:а|ов)|минут[ы]?";
const NUM = "(?:\\d{1,3}\\/\\d{1,3}(?![\\d/])|(?:[$€£¥₹]\\s?)?[+\\-−~≈<>]?\\d[\\d.,]*(?:\\s?(?:[-–]|to)\\s?\\d[\\d.,]*)?\\s?(?:%|‰|°[CF]?|x\\b|×|[kKmMbB]n?\\b|(?:million|billion|trillion|percent|Mio|Mrd|millones|millions?)\\b)?\\+?)";
const STAT = new RegExp(`^((?:about|around|over|nearly|almost|more than|less than|up to|only|roughly)\\s+)?(${NUM}(?:\\s?(?:${UNIT}))?)(?=$|[\\s,.;:)–-])`, "i"), YEAR = /^(?:1[5-9]|20)\d\d$/;
const DATE = /^(?:(?:early|mid|late|since|by|until)[- ])?(?:(?:1[0-9]|20)\d\ds?(?:\s*(?:[-–—/]|to)\s*(?:\d{2,4}s?|present|today|now))?|\d{1,4}\s?(?:BC|AD|BCE|CE)|Q[1-4](?:[\s/]+(?:20)?\d\d)?|(?:weeks?|days?|months?|years?|hours?|minutes?)\s+\d+(?:\s*[-–—]\s*\d+)?|(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.?(?:\s+\d{1,2})?(?:,?\s+\d{4})?|\d{1,2}(?::\d\d)?\s?(?:am|pm)(?:\s*[-–—]\s*\d{1,2}(?::\d\d)?\s?(?:am|pm))?)$/i;
const words = (t) => (t.match(/[\p{L}\p{N}]+/gu) || []).length;
/** The big number of an item and the words that go with it */
export function stat(x) {
  if (x.kids.length) return null; const t = str(x.r), all = x.lead ? [str(x.lead), str(x.rest)] : null;
  if (all && all[1] && new RegExp(`^${NUM}$`, "i").test(all[1]) && !YEAR.test(all[1])) return { big: all[1], text: all[0] };
  const m = STAT.exec(t); if (!m || YEAR.test(m[2].trim()) || /^\d+[.)]\s/.test(t) || (/^\d{1,2}$/.test(m[2].trim()) && words(t) > 6)) return null;
  let text = t.slice(m[0].length).replace(/^\s*[:：,–—-]\s*/, "").trim(); if (!text) return null; return { big: (m[1] && /more|over/i.test(m[1]) ? `${m[2]}+` : m[2]).trim(), text };
}
function kindOf(s, i, n, later) {
  const it = s.items, t = s.title;
  if (s.tables.length) return "table"; if (s.codes.length) return "code";
  if (CLOSING.test(t) && i === n - 1 && it.length < 6) return "closing";
  if (s.quotes.length && !it.length && !s.paras.length) return "quote";
  if (!it.length && !s.paras.length) return s.sub ? "title" : "section";
  if (it.length >= 2 && !s.paras.length) {
    if (it.length <= 4 && it.every(stat)) return "stats";
    if (it.length >= 3 && it.length <= 7 && it.every((x) => x.lead && DATE.test(str(x.lead)))) return "timeline";
    if (it.length <= 4 && it.every((x) => x.kids.length)) return "columns";
    if (i < 4 && it.every((x) => !x.kids.length && words(str(x.r)) < 14) && (/^(?:agenda|(?:presentation |talk )?outline|table of contents|contents|what we(?:'ll| will) (?:cover|talk about)|temario|[ií]ndice|sommaire|plan|inhalt(?:sverzeichnis)?|gliederung|содержание|план(?: презентации)?|spis treści)$/i.test(t) || it.filter((x) => later.some((y) => y && (norm(str(x.lead || x.r)) === y || (y.length > 6 && norm(str(x.r)).includes(y))))).length > it.length / 2)) return "agenda";
    if (it.length <= 6 && it.every((x) => x.n != null) && it.every((x) => !x.kids.length) && it.some((x) => x.lead)) return "steps";
    if (it.length <= 6 && /\b(?:steps?|process|phases?|stages?|how (?:it|to)|workflow|roadmap|cycle)\b/i.test(t) && it.every((x) => !x.kids.length && words(str(x.r)) < 26)) return "steps";
    if (it.length <= 6 && it.filter((x) => x.lead && (x.rest.length || x.kids.length)).length >= it.length - (it.length > 3 ? 1 : 0)) return "cards";
  }
  return it.length ? "bullets" : "text";
}
const sentence = (t) => (t.match(/^[\s\S]{12,220}?[.!?](?=\s|$)/) || [t])[0].trim();

/** The name of the talk out of what the AI says before it begins: "Here's an outline for a presentation on the history of tea:" */
function namedIn(top) {
  for (const b of top) if (b.r) for (const r of lines(b.r)) { const t = textOf(r, said), l = labelOf(t); if (l && l.kind === "title" && !l.alone) return clean(str(after(r, l.n))); }
  const t = top.filter((b) => b.r && b.k !== "h").map((b) => str(b.r)).join("\n"), now = /\b(?:today|in this (?:talk|presentation|session)),?\s+(?:we|i)(?:['’]ll| will| are going to|['’]re going to| am going to|['’]m going to| would like to|['’]d like to)?\s+(?:be\s+)?(?:talk(?:ing)?|speak(?:ing)?|discuss(?:ing)?|learn(?:ing)?|look(?:ing)?|explor(?:e|ing))\s+(?:(?:to you |with you )?(?:about|at|into)\s+)?([^.:;,\n]{4,80})(?=[.:;,\n]|$)/i.exec(t); if (now && words(now[1]) <= 12 && !/^(?:you|your|it|this|that|how we)\b/i.test(now[1])) { const s = clean(now[1]); return s[0].toUpperCase() + s.slice(1); }
  if (!/present|slide|power ?point|deck|outline|diapo|folien|vortrag|apresenta|слайд|презент|slajd|prezent/i.test(t)) return "";
  const q = /[“"«„]([^”"»“\n]{6,110})[”"»“]/.exec(t) || /\*([^*\n]{6,110})\*/.exec(t); if (q) return clean(q[1]);
  const m = /(?:presentation|slides?|deck|outline|power ?point)\b[^.:\n]{0,40}?\b(?:on|about|covering|titled|called|regarding|for)\s+(?:the topic of\s+|a presentation (?:on|about)\s+|your (?:presentation|talk) (?:on|about)\s+)?([^.:\n]{4,110})(?:[.:\n]|$)/i.exec(t) || /(?:presentaci[oó]n|apresenta[cç][aã]o|pr[eé]sentation|presentazione|diapositivas?)\b[^.:\n]{0,30}?\b(?:sobre|sur|su|acerca de|a propos de|del?)\s+([^.:\n]{4,110})(?:[.:\n]|$)/i.exec(t) || /(?:Pr[aä]sentation|Vortrag|Folien)\b[^.:\n]{0,30}?\b(?:[uü]ber|zum Thema|zu)\s+([^.:\n]{4,110})(?:[.:\n]|$)/i.exec(t) || /на тему\s+([^.:\n]{4,110})(?:[.:\n]|$)/i.exec(t);
  const s = m ? clean(m[1].replace(/\s*(?:,|\bthat\b|\bwhich\b|\bwith\b|\bbased on\b|\busing\b).*$/i, "")) : ""; return s && !/^(?:you|your|it|this|that|each|the (?:topic|presentation|following|slides?))\b/i.test(s) && words(s) <= 14 ? s[0].toUpperCase() + s.slice(1) : "";
}
/** A short line that stands above everything: "Why bees matter" */
function lineAlone(top) {
  const b = top.find((x) => x.r && x.k === "p" && !x.q); if (!b || top.filter((x) => x.r).indexOf(b) > 0) return ""; const l = lines(b.r); if (l.length > 1 && top.filter((x) => x.r).length < 2 && l.length > 2) return "";
  const t = clean(str(l[0])); return t && /^[\p{Lu}\p{Lo}\p{N}"“„«¿¡]/u.test(t) && !/[={}();]/.test(t) && t.length <= 80 && words(t) <= 12 && !CHAT.test(t) && !/[.!:：;,…]$/.test(str(l[0])) && !labelOf(textOf(l[0], said)) ? t : "";
}
const HELLO = /^(?:good (?:day|morning|evening|afternoon)|hello|hi|hey|dear|welcome|ladies|greetings|здравствуйте|добр(?:ый|ое|ого)|уважаемые|приветствую|привет|buen[oa]s|hola|bonjour|guten|hallo|ol[aá]|bom dia|boa (?:tarde|noite)|buongiorno|dzień dobry|szanowni)(?![\p{L}\p{N}])/iu;
const INTRO = /^(?:introduc|intro\b|overview|agenda|outline|welcome|background|einleitung|einf[uü]hrung|введение|wprowadzenie|objectives?|contents?|table of|summary|sommaire|[ií]ndice|temario|aperçu|gi[oớ]i thi)/i;
// "First slide:" is a number, not a name
const NTH = /^(?:(?:the )?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|final|next)\s+slide|slide\s+(?:one|two|three|four|five|six|seven|eight|nine|ten)|(?:перв|втор|трет|четв[её]рт|пят|шест|седьм|восьм|девят|десят|последн|следующ)\p{L}*\s+слайд|(?:erste|zweite|dritte|vierte|f[uü]nfte|sechste|siebte|achte|neunte|zehnte|letzte|n[aä]chste)\s+folie|(?:primer|segund|tercer|cuart|quint|sext|s[eé]ptim|octav|noven|d[eé]cim|[uú]ltim)\p{L}*\s+diapositiva|(?:premi[eè]re|deuxi[eè]me|seconde|troisi[eè]me|quatri[eè]me|cinqui[eè]me|sixi[eè]me|septi[eè]me|huiti[eè]me|neuvi[eè]me|dixi[eè]me|derni[eè]re)\s+diapositive|(?:primeir|segund|terceir|quart|quint|sext|s[eé]tim|oitav|non|d[eé]cim|[uú]ltim)o\s+slide)$/iu;
/** What doc.js has read -> slides */
export function slidesOf(doc) {
  const blocks = pairs(sublists(apart(doc.blocks.filter((b) => b.k !== "who")))), found = bySlides(blocks), table = !found && byTable(blocks), got = found || table || byHeadings(blocks);
  const outline = !found && !table && got.out.length > 1 && GENERIC.test(got.out[0].title), how = found || outline ? "slides" : table ? "table" : got.out.length > 1 ? "headings" : "text";       // "1. Title slide  2. Causes ..." is written as slides, too
  // "Design:" on two slides or more is a word of the outline, on one it is content
  const loose = new Set(), seen = {}; if (how === "slides") for (const s of got.out) { const here = new Set(); for (const b of s.body) if (b.r) for (const r of lines(b.r)) { const l = labelOf(textOf(r, said)); if (l && FEW[l.kind]) here.add(l.kind); } for (const k of here) seen[k] = (seen[k] || 0) + 1; } for (const k in seen) if (seen[k] > 1 && seen[k] > got.out.length * .3) loose.add(k);
  let slides = got.out.map((g) => { const s = fill(blank(NTH.test(g.title) ? "" : g.title), g.body, loose); s.section = g.section; s.part = g.part; if (!s.title && !(s.bare = how !== "slides" && plainList(s))) nameIt(s); return s; }).filter((s) => s.title || s.items.length || s.paras.length || s.tables.length || s.codes.length || s.quotes.length);
  if (!slides.length) return { title: doc.title || "", how, slides: [] };
  const head = (got.top || []).find((b) => b.k === "h") || got.name, topTitle = head ? clean(str(head.r)).replace(/^(?:power ?point |slide )?(?:presentation|deck|outline|slides?|pr[eé]sentation|presentaci[oó]n|pr[aä]sentation)(?: outline| title| on)?\s*[:–—-]\s*/i, "").replace(/\s*[(–—:-]*\s*(?:power ?point )?(?:presentation|slide deck|slides?)(?: outline)?\)?$/i, "") : namedIn(got.top || []) || (how === "slides" ? namedIn(got.out[0].body.slice(0, 3)) : "") || lineAlone(got.top || []);
  // ---- the first slide is the cover
  const one = slides[0], cover = how === "slides" || table ? GENERIC.test(one.title) || one.named || (!!one.sub) || ((slides.length > 1 || !one.items.length) && !INTRO.test(one.title) && !one.tables.length && one.items.length + one.paras.length <= 3 && [...one.items.map((x) => (x.kids.length ? [{ t: "x ".repeat(20) }] : x.r)), ...one.paras].every((r) => words(str(r)) < 9)) || (one.items.length + one.paras.length <= 4 && one.items.every((x) => !x.kids.length && words(str(x.r)) < 16) && /^(?:title|cover|welcome)\b/i.test(one.title) && !one.tables.length) || (!one.items.length && one.paras.length <= 3 && one.paras.every((p) => words(str(p)) < 16) && !INTRO.test(one.title)) : false;
  if (cover) {
    if (GENERIC.test(one.title) || /^(?:title|cover)\b.{0,12}$/i.test(one.title)) { const x = one.items.shift() || null; if (x) one.title = clean(str(x.r)); else if (one.paras.length) { const p = one.paras.shift(), t = clean(str(p)); if (words(t) <= 18) one.title = t; else { one.title = namedIn([{ k: "p", r: [{ t: str(p) }] }]) || topTitle || clean(sentence(t)).split(/\s+/).slice(0, 14).join(" "); one.notes.unshift(str(p)); } } else one.title = topTitle || "Presentation"; }
    for (const x of one.items) { if (!one.sub && !BYLINE.test(str(x.r))) one.sub = x.r; else one.by.push(x.r); } for (const p of one.paras) { if (!one.sub && !BYLINE.test(str(p))) one.sub = p; else one.by.push(p); }
    one.by = one.by.map((r) => { const m = /^\s*(?:presenter|presented by|name|author|speaker|by|date|vortragende[r]?|ponente|autor[a]?)\s*[:：]\s*/i.exec(textOf(r, said)); return m && m[0].length < textOf(r, said).length ? thin(after(r, m[0].length)) : r; });
    if (one.sub && str(one.sub).length > 150) { one.notes.unshift(str(one.sub)); one.sub = null; }
    one.items = []; one.paras = []; one.kind = "title";
  } else {
    const t = topTitle || (how === "text" ? clean(doc.title) : ""), same = (r) => { const x = textOf(r, said), l = labelOf(x); return norm(str(l && l.kind === "title" ? after(r, l.n) : r)) === norm(t); }, intro = (got.top || []).filter((b) => b.r && b.k === "p" && !CHAT.test(lineOf(b))).flatMap((b) => lines(b.r)).filter((r) => !t || !same(r)), c = blank(t); c.kind = "title";
    const say = intro.findIndex((r) => !HELLO.test(str(r)) && !(t && norm(str(r)).includes(norm(t)))); if (say >= 0 && say < 2 && str(intro[say]).length <= 120) c.sub = intro.splice(say, 1)[0]; c.notes.push(...intro.map(str));
    if (t && slides.length > 1) slides.unshift(c); else { if (!one.title && !one.bare) one.title = t; one.notes.unshift(...(c.sub ? [str(c.sub)] : []), ...c.notes); }
  }
  if (got.after) slides[slides.length - 1].notes.push(...got.after.filter((b) => b.r && !CHAT.test(lineOf(b))).map((b) => str(b.r)));
  // ---- a long paragraph is said, not shown: its first sentence stands on the slide, all of it in the notes
  for (const s of slides) {
    if (s.sub && s.kind !== "title") { s.paras.unshift(s.sub); s.sub = null; }
    const long = s.paras.filter((p) => words(str(p)) > 34); if (long.length || s.paras.reduce((n, p) => n + words(str(p)), 0) > 70) { s.notes.unshift(...s.paras.map(str)); s.paras = s.paras.map((p) => { const t = str(p), f = sentence(t); return f.length < t.length ? before(p, textOf(p, said).indexOf(f) < 0 ? f.length : textOf(p, said).indexOf(f) + f.length) : p; }); if (s.items.length || s.paras.length > 3) s.paras = s.paras.slice(0, s.items.length ? 1 : 3); }
    if (s.items.length && s.paras.length === 1 && words(str(s.paras[0])) <= 26) { s.intro = s.paras[0]; s.paras = []; } else if (s.items.length && s.paras.length) { s.notes.unshift(...s.paras.map(str)); s.intro = words(str(s.paras[0])) <= 26 ? s.paras[0] : null; s.paras = []; }
    s.notes = [...new Set(s.notes)]; if (s.pictures.length) s.notes.push(...s.pictures.map((p) => `Picture idea: ${p}`));
  }
  slides.forEach((s, i) => { if (!s.kind) s.kind = kindOf(s, i, slides.length, slides.slice(i + 1).map((x) => norm(x.title))); });
  const name = (slides[0].kind === "title" ? slides[0].title : "") || topTitle || (slides.find((s) => s.title && !INTRO.test(s.title) && !GENERIC.test(s.title)) || slides[0]).title || "Presentation";
  return { title: name, how, slides, named: slides[0].kind === "title" };
}
/** A list whose first line says as much as the others has no name: its first line is no title */
const plainList = (s) => { const n = s.items.map((x) => words(str(x.r))); return n.length > 1 && !s.paras.length && s.items.every((x) => !x.kids.length) && !/[:：]\s*$/.test(str(s.items[0].r)) && n.slice(1).reduce((a, b) => a + b, 0) / (n.length - 1) < 1.6 * n[0]; };
/** A slide without a name takes its first short line for one, when there is more below it */
function nameIt(s) {
  if (s.intro) { s.title = clean(str(s.intro)); s.intro = null; return; }
  const f = s.items[0], n = s.items.length + s.paras.length + s.tables.length;
  if (s.paras.length && n > 1 && (words(str(s.paras[0])) <= 9 || (s.items.length && words(str(s.paras[0])) <= 18 && !/[.!…;,]\s*$/.test(str(s.paras[0]))))) s.title = clean(str(s.paras.shift()));
  else if (f && n > 1 && !f.kids.length && !f.lead && words(str(f.r)) <= 7) { s.title = clean(str(f.r)); s.items.shift(); }
  else if (n === 1 && f && f.lead) { s.title = clean(str(f.lead)); s.items = f.kids; if (f.rest.length) s.paras.push(f.rest); }
}
const BYLINE = /^\W*(?:\[|<|(?:your|my|the presenter(?:'s|’s)?|team|student)(?: full)? (?:name|title|company|organi[sz]ation|school|team|class|position|role|department|logo)s?\b|presenter|presented|by\b|name\b|date\b|author|speaker|company|organi[sz]ation|course|class|school|university|logo|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d|\d{1,2}[./]\d|(?:de|par|von|por)\b)/i;
