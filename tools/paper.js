// The answer as a page, for Word, PDF and Google Docs: read by ../shelf/doc.js, set by ../shelf/paper.js, written into a file by
// ../shelf/word.js or pdf.js. What you see is what is saved. On the pages for Word (data-eqs) every formula on the paper can be clicked: it is
// copied the way Word reads formulas (../shelf/mathml.js), and one paste makes Word's own equation of it.
// A script our own letters do not have (Japanese, Arabic, ...) is set by the browser, its formulas, too: they can be clicked just the same.

import { parse } from "../shelf/doc.js";
import { paper, draw, missing, needs, pageFor } from "../shelf/paper.js";
import { letters } from "../shelf/letters.js";
import { mathOf } from "../shelf/mathml.js";
import { say as aloud } from "../shelf/tex.js";
import { chatIn, docOfChat, talkOf, written } from "../shelf/chat.js";
import { T } from "../assets/words.js";

/** Does this browser set formulas itself? (Safari and Firefox for many years, Chrome since 2023) */
let sets = null; const setsMath = () => {
  if (sets != null) return sets; const d = document.createElement("div"); d.style.cssText = "position:absolute;left:0;top:0;visibility:hidden"; d.innerHTML = '<math><mspace height="23px" width="77px"></mspace></math>'; document.body.append(d);
  const b = d.firstChild.firstChild.getBoundingClientRect(); d.replaceWith(); sets = Math.abs(b.height - 23) < 2 && Math.abs(b.width - 77) < 2; return sets;
};
const quoted = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export default ({ root, $, $$, inside, say, save, copy, nameOf, again, paste }) => {
  const canvas = $("canvas"), rich = $(".mk-html"), word = "eqs" in root.dataset, eqs = word ? inside.appendChild(Object.assign(document.createElement("div"), { className: "mk-eqs" })) : null; let size = pageFor(), numbers = true;
  /** One click, and the formula is in the clipboard as Word's own equation */
  const take = async (b, tex, show) => {
    const ok = await copy(mathOf(tex, show)); say(ok ? T("Copied. Click into your Word document and press {0}.", paste) : T("Your browser did not allow it. Use the Word file instead."));
    if (ok) { $$(".did", inside).forEach((x) => x.classList.toggle("did", false)); b.classList.add("did"); setTimeout(() => b.classList.toggle("did", false), 1800); }
  };
  /** The same in a text the browser sets */
  let mine = []; const click = (tex, show) => { mine.push([tex, show]); return `<button type="button" class="eq" data-did="${quoted(T("Copied"))}" title="${quoted(T("Copy this formula for Word"))}" aria-label="${quoted(`${T("Copy this formula for Word")}: ${aloud(tex)}`)}">${mathOf(tex, show)}</button>`; };
  if (word) rich.addEventListener("click", (e) => { const b = e.target.closest(".eq"), at = b ? $$(".eq", rich).indexOf(b) : -1; if (at >= 0) take(b, ...mine[at]); });
  /** A button over each formula of the page in view; one that runs over two lines is still one button */
  const spots = (set, at) => {
    eqs.replaceChildren(); if (!set) return; const all = new Map(), of = (v, whole) => `${((v / whole) * 100).toFixed(2)}%`;
    for (const l of set.pages[at].links) {
      if (l.eq == null) continue; if (!all.has(l.of)) all.set(l.of, { l, at: [] }); const g = all.get(l.of), p = g.at[g.at.length - 1];
      if (p && Math.abs(p.y + p.h / 2 - l.y - l.h / 2) < 7 && l.x - p.x - p.w < 6) { const y = Math.min(p.y, l.y); p.h = Math.max(p.y + p.h, l.y + l.h) - y; p.y = y; p.w = l.x + l.w - p.x; } else g.at.push({ x: l.x, y: l.y, w: l.w, h: l.h });
    }
    for (const { l, at: boxes } of all.values()) {
      const b = document.createElement("button"); b.type = "button"; b.title = T("Copy this formula for Word"); b.setAttribute("aria-label", `${b.title}: ${aloud(l.eq)}`);
      for (const q of boxes) { const i = document.createElement("i"), px = l.show ? 9 : 2.5, py = l.show ? 5 : 2; i.style.cssText = `left:${of(q.x - px, set.w)};top:${of(q.y - py, set.h)};width:${of(q.w + 2 * px, set.w)};height:${of(q.h + 2 * py, set.h)}`; i.dataset.did = T("Copied"); b.append(i); }
      b.addEventListener("click", () => take(b, l.eq, !!l.show)); eqs.append(b);
    }
  };
  // a whole chat (../shelf/chat.js): who is talking stands over each part, and the questions can be left out
  let asked = true; const row = $(".mk-set"), asks = row && row.appendChild(Object.assign(document.createElement("button"), { type: "button", hidden: true, textContent: T("Your questions") })); if (asks) asks.dataset.set = "asked";
  const press = () => { $$("[data-set]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === "numbers" ? numbers : b.dataset.set === "asked" ? asked : b.dataset.set === size))); }; press();
  return {
    async chat(text, html) { const c = chatIn(text, html); return c && { text: written(c, T("You said:"), T("{0} said:", c.app)) }; },
    async read(text, next, held) {
      const same = held && held.text === text && held.asked === asked, talk = same ? held.talk : talkOf(text), doc = same ? held.doc : talk ? docOfChat(talk, { you: T("You"), asked }) : next && next.doc ? next.doc : parse(text); if (asks) asks.hidden = !talk; let F = null; try { F = await letters(needs(doc)); } catch (x) { console.warn(x); }
      const other = !F || missing(doc, F) > .02, set = other ? null : paper(doc, F, { size, numbers }); return { doc, F, set, other, talk, asked, note: talk ? T("A whole chat with {0}: {1} answers.", talk.app, talk.turns.filter((t) => !t.me).length) : "", title: doc.title, pages: set ? set.pages.length : 1 };          // other: a script our own letters do not have
    },
    async draw({ doc, set, other }, at) {
      if (eqs) spots(other ? null : set, at);
      if (other) { const { htmlOf } = await import("../shelf/rich.js"); mine = []; rich.innerHTML = htmlOf(doc, setsMath() ? { math: word ? click : mathOf } : {}); } else rich.replaceChildren();
      rich.hidden = !other; canvas.hidden = other; inside.style.aspectRatio = size === "a4" ? "595.28 / 841.89" : "612 / 792"; if (!set) return;
      draw(set.pages[at], set.w, set.h, canvas, Math.min(3, (inside.clientWidth / set.w) * Math.min(2.5, Math.max(1.5, devicePixelRatio || 1)))); canvas.setAttribute("aria-label", `${T("Page {0} of {1} of the file", at + 1, set.pages.length)}${doc.title ? `: ${doc.title}` : ""}`);
    },
    press(b) { if (b.dataset.set === "numbers") numbers = !numbers; else if (b.dataset.set === "asked") asked = !asked; else size = b.dataset.set; press(); again(); },
    DO: {
      async word(h) { const { docx, DOCX } = await import("../shelf/word.js"); return save(nameOf(h.doc.title, "docx"), docx(h.doc, { F: h.F, size, numbers: numbers && (!h.set || h.set.pages.length > 1) }), DOCX); },
      async pdf(h) {
        if (h.other) { const { print } = await import("../shelf/ui.js"), { htmlOf } = await import("../shelf/rich.js"), first = h.doc.blocks[0]; print(h.doc.title || T("Answer"), htmlOf(first && first.k === "h" ? { ...h.doc, blocks: h.doc.blocks.slice(1) } : h.doc, setsMath() ? { math: mathOf } : {})); say(T("Choose “Save as PDF” in the window that opened.")); return null; }
        const { pdfOf } = await import("../shelf/pdf.js"); return save(nameOf(h.doc.title, "pdf"), await pdfOf(h.set, h.F, { title: h.doc.title || T("Answer") }), "application/pdf");
      },
      async copy(h) { const { htmlOf } = await import("../shelf/rich.js"); say((await copy(h.text, htmlOf(h.doc, word ? { math: mathOf } : {}))) ? root.dataset.copied || T("Copied. Paste it into Google Docs, Word, an email or your notes.") : T("Your browser did not allow it. Use the Word file instead.")); return null; },
    },
    async piece(got, text) {
      const talk = talkOf(text), doc = talk ? docOfChat(talk, { you: T("You"), head: false }) : parse(text), F = await letters(needs(doc));
      if (missing(doc, F) > 0 && setsMath()) { const { htmlOf } = await import("../shelf/rich.js"); got.innerHTML = `<div class="bit-set${doc.blocks.every((b) => b.k === "math") ? "" : " bit-words"}">${htmlOf(doc, { math: mathOf })}</div>`; return; }
      const c = $("canvas", got) || got.appendChild(document.createElement("canvas")), wide = got.clientWidth - parseFloat(getComputedStyle(got).paddingLeft) * 2, k = Math.min(1.35, Math.max(1, wide / 250)), set = paper(doc, F, { size: [wide / k, 4000], numbers: false, margin: 1.5 }), high = set.end + 3;
      draw({ marks: set.pages[0].marks }, set.w, high, c, k * Math.min(3, Math.max(2, devicePixelRatio || 1))); c.style.height = `${high * k}px`;
    },
  };
};
