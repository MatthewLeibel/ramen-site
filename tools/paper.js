// The answer as a page, for Word, PDF and Google Docs: read by ../shelf/doc.js, set by ../shelf/paper.js, written into a file by
// ../shelf/word.js or pdf.js. What you see is what is saved.

import { parse } from "../shelf/doc.js";
import { paper, draw, missing, needs, pageFor } from "../shelf/paper.js";
import { letters } from "../shelf/letters.js";

export default ({ root, $, $$, inside, say, save, copy, nameOf, again }) => {
  const canvas = $("canvas"), rich = $(".mk-html"); let size = pageFor(), numbers = true;
  const press = () => { $$("[data-set]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === "numbers" ? numbers : b.dataset.set === size))); }; press();
  return {
    async read(text, next, held) {
      const doc = held && held.text === text ? held.doc : next ? next.doc : parse(text); let F = null; try { F = await letters(needs(doc)); } catch (x) { console.warn(x); }
      const other = !F || missing(doc, F) > .02, set = other ? null : paper(doc, F, { size, numbers }); return { doc, F, set, other, title: doc.title, pages: set ? set.pages.length : 1 };          // other: a script our own letters do not have
    },
    async draw({ doc, set, other }, at) {
      if (other) { const { htmlOf } = await import("../shelf/rich.js"); rich.innerHTML = htmlOf(doc); } else rich.replaceChildren();
      rich.hidden = !other; canvas.hidden = other; inside.style.aspectRatio = size === "a4" ? "595.28 / 841.89" : "612 / 792"; if (!set) return;
      draw(set.pages[at], set.w, set.h, canvas, Math.min(3, (inside.clientWidth / set.w) * Math.min(2.5, Math.max(1.5, devicePixelRatio || 1)))); canvas.setAttribute("aria-label", `Page ${at + 1} of ${set.pages.length} of the file${doc.title ? `: ${doc.title}` : ""}`);
    },
    press(b) { if (b.dataset.set === "numbers") numbers = !numbers; else size = b.dataset.set; press(); again(); },
    DO: {
      async word(h) { const { docx, DOCX } = await import("../shelf/word.js"); return save(nameOf(h.doc.title, "docx"), docx(h.doc, { F: h.F, size, numbers: numbers && (!h.set || h.set.pages.length > 1) }), DOCX); },
      async pdf(h) {
        if (h.other) { const { print } = await import("../shelf/ui.js"), { htmlOf } = await import("../shelf/rich.js"), first = h.doc.blocks[0]; print(h.doc.title || "Answer", htmlOf(first && first.k === "h" ? { ...h.doc, blocks: h.doc.blocks.slice(1) } : h.doc)); say("Choose “Save as PDF” in the window that opened."); return null; }
        const { pdfOf } = await import("../shelf/pdf.js"); return save(nameOf(h.doc.title, "pdf"), await pdfOf(h.set, h.F, { title: h.doc.title || "Answer" }), "application/pdf");
      },
      async copy(h) { const { htmlOf } = await import("../shelf/rich.js"); say((await copy(h.text, htmlOf(h.doc))) ? root.dataset.copied || "Copied. Paste it into Google Docs, Word, an email or your notes." : "Your browser did not allow it. Use the Word file instead."); return null; },
    },
    async piece(got, text) {
      const c = $("canvas", got) || got.appendChild(document.createElement("canvas")), doc = parse(text), F = await letters(needs(doc)), wide = got.clientWidth - parseFloat(getComputedStyle(got).paddingLeft) * 2, k = Math.min(1.35, Math.max(1, wide / 250)), set = paper(doc, F, { size: [wide / k, 4000], numbers: false, margin: 1.5 }), high = set.end + 3;
      draw({ marks: set.pages[0].marks }, set.w, high, c, k * Math.min(3, Math.max(2, devicePixelRatio || 1))); c.style.height = `${high * k}px`;
    },
  };
};
