// "ChatGPT's file won't download" (/chatgpt-download-not-working/): the paper of paper.js, and from the same words a sheet for Excel (grid.js)
// and slides for PowerPoint (../shelf/slides.js), one click each. The first button copies a sentence that gets the words of the lost
// file out of the AI once more; if a dead link was pasted, the sentence names that file. Nothing that is pasted leaves the browser.

import paper from "./paper.js";
import { tablesIn } from "./grid.js";
import { LANG, T } from "../assets/words.js";

/** ChatGPT's links to files on a computer of its own, sandbox:/mnt/data/plan.pdf: no browser can go there */
const DEAD = /(?:sandbox:)?\/mnt\/data\/[^\s()<>"'\]|]+/g;
export const filesIn = (text) => [...new Set((text.match(DEAD) || []).map((x) => { const n = x.split("/").pop().replace(/[.,;:!?]+$/, ""); try { return decodeURIComponent(n); } catch { return n; } }).filter((n) => /\.[a-z0-9]{2,5}$/i.test(n)))];
/** Only the message with the link, not the words of the file */
export const onlyLink = (text, doc) => filesIn(text).length > 0 && !doc.blocks.some((b) => b.k === "table" || b.k === "math") && doc.blocks.filter((b) => b.k === "h").length < 2 && text.replace(/!?\[[^\]]*\]\([^)]*\)/g, "").replace(DEAD, "").trim().length < 500;
/** What to ask the AI for */
export const askFor = (files) => (files.length ? T("Please write everything that’s in {0} here in the chat, word for word: all headings, lists and tables as normal text. No link, no file, no summary.", files.join(", ")) : T("Please write everything that’s in that file here in the chat, word for word: all headings, lists and tables as normal text. No link, no file, no summary."));

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", SPOKEN = { en: "en-US", pt: "pt-BR", ja: "ja-JP" };
export default (kit) => {
  const own = paper(kit), { say, save, copy, nameOf } = kit;
  return {
    ...own,
    async read(text, next, held) { const h = await own.read(text, next, held); if (onlyLink(text, h.doc)) h.none = T("That’s only the link. Press the first button and paste what ChatGPT writes back."); return h; },
    DO: {
      ...own.DO,
      async ask() { say((await copy(askFor(kit.mine() ? filesIn(kit.text()) : []))) ? T("Copied. Paste it into the same chat, then bring the answer back here.") : T("Your browser did not allow it. The sentence also stands further down on this page.")); return null; },
      async excel(h) {
        const t = tablesIn(h.text, h.doc); if (!t.length) { say(T("There is no table in it. Take the PDF or the Word file.")); return null; }
        const { xlsxOf } = await import("../shelf/tools.js"), [one, ...more] = t; return save(nameOf(h.doc.title || one.title, "xlsx"), xlsxOf(one.title, one.head, one.rows, more), XLSX);
      },
      async slides(h) {
        const [{ slidesOf }, { deck, pagesOf, W, H }, { pptx, PPTX }, { letters }, { draw, needs, missing, webFonts }] = await Promise.all([import("../shelf/slides.js"), import("../shelf/deck.js"), import("../shelf/pptx.js"), import("../shelf/letters.js"), import("../shelf/paper.js")]);
        const f = await letters([...new Set([...needs(h.doc), "r", "b", "s"])]), F = missing(h.doc, f) ? { ...f, ...webFonts() } : f, talk = slidesOf(h.doc), d = deck(talk, F, "office"), set = pagesOf(d, F); if (!set.pages.length) { say(T("There is nothing in it for a slide. Take the PDF or the Word file.")); return null; }
        const c = document.createElement("canvas"); draw(set.pages[0], W, H, c, 256 / W); const small = await new Promise((r) => c.toBlob(r, "image/jpeg", .82));
        return save(nameOf(talk.title || h.doc.title || T("Slides"), "pptx"), pptx(d, { lang: SPOKEN[LANG] || `${LANG}-${LANG.toUpperCase()}`, thumb: small ? new Uint8Array(await small.arrayBuffer()) : null }), PPTX);
      },
    },
  };
};
