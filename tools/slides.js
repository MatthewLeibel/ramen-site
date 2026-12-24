// An answer as slides, for PowerPoint, Google Slides and Keynote, or as a PDF: ../shelf/slides.js finds the slides in it, deck.js
// gives them one of six looks, pptx.js writes the file. What you see is what is saved. On the page they run on a screen under the
// open sky; "Present" fills the whole screen with them.

import { parse } from "../shelf/doc.js";
import { draw, needs, missing, webFonts } from "../shelf/paper.js";
import { letters } from "../shelf/letters.js";
import { slidesOf } from "../shelf/slides.js";
import { deck, pagesOf, marksOf, hex, LOOKS, W, H } from "../shelf/deck.js";

/** Our letters, and the browser's own for words in a script ours do not have (Japanese, Arabic, Hindi) */
let own = null; const fonts = async (doc) => { const f = await letters([...new Set([...needs(doc), "r", "b", "s"])]); return missing(doc, f) ? { ...f, ...(own = own || webFonts()) } : f; };
const dots = (el) => (el.clientWidth / W) * Math.min(2.5, Math.max(1.5, devicePixelRatio || 1));

export default ({ root, $, $$, inside, calm, save, say, nameOf, again, turn, mine }) => {
  const canvas = $("canvas", inside), screen = $(".sheet"), said = $(".sl-n"), posters = $$(".looks button", root);
  let look = "night", papers = "", set = null, at = 0, F = null, talk = null, showing = false;
  const press = () => posters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === look))); press();
  /** The light of the screen has the colour of its slides */
  const glow = () => { const n = parseInt(hex(LOOKS[look], "bg").slice(1), 16); screen.style.setProperty("--glow", [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * .5 + 128)).join(", ")); };
  const paint = () => { if (!set) return; const p = set.pages[at]; if (p) draw(p, W, H, canvas, Math.min(3, dots(inside))); canvas.hidden = false; };
  /** The cover of this talk in each of the looks, small */
  const hang = () => {
    const one = talk.slides[0]; if (!one) return; const key = `${talk.title}|${one.title}|${one.sub ? JSON.stringify(one.sub) : ""}|${one.items.length}|${posters[0].clientWidth}`; if (key === papers) return; papers = key;
    for (const b of posters) { const d = deck({ ...talk, slides: [one] }, F, b.dataset.set), c = $("canvas", b); draw(marksOf(d.slides[0], F, LOOKS[b.dataset.set]), W, H, c, Math.max(.2, dots(c))); }
  };

  // ------------------------------------------------------------ the example runs by itself, once, until somebody takes over
  let film = 0, left = 0; const stop = () => { clearTimeout(film); left = 0; };
  const roll = () => {
    clearTimeout(film); if (!left) return;
    film = setTimeout(() => {
      if (!left || mine() || showing) return stop(); const r = screen.getBoundingClientRect(); if (document.hidden || r.bottom < 80 || r.top > innerHeight - 80) return roll();
      left--; turn(at + 1 < set.pages.length ? 1 : -at); roll();
    }, 3600);
  };
  for (const n of ["pointerdown", "keydown", "paste"]) root.addEventListener(n, stop);

  // ------------------------------------------------------------ on the whole screen
  const go = (by) => { stop(); turn(by); }, html = document.documentElement, whole = () => document.fullscreenElement || document.webkitFullscreenElement;
  const full = (on) => {
    if (on === showing) return; showing = on; stop(); root.classList.toggle("full", on); html.classList.toggle("mk-full", on);
    if (on) { const f = screen.requestFullscreen || screen.webkitRequestFullscreen; try { if (f) Promise.resolve(f.call(screen)).catch(() => {}); } catch { /* an iPhone gives the whole screen to films only: the slides then fill the window */ } inside.focus(); }
    else if (whole()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    requestAnimationFrame(paint);
  };
  for (const n of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(n, () => { if (whole()) setTimeout(paint, 60); else full(false); });
  $(".sl-x").addEventListener("click", (e) => { e.stopPropagation(); full(false); });
  inside.addEventListener("click", (e) => { const r = inside.getBoundingClientRect(); go(e.clientX - r.left < r.width * .22 ? -1 : 1); });
  {
    let x = null, y = 0;
    inside.addEventListener("touchstart", (e) => { x = e.touches.length === 1 ? e.touches[0].clientX : null; y = e.touches[0].clientY; }, { passive: true });
    inside.addEventListener("touchend", (e) => { if (x === null) return; const t = e.changedTouches[0], dx = t.clientX - x; x = null; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(t.clientY - y) * 1.4) { e.preventDefault(); go(dx < 0 ? 1 : -1); } });
  }
  const KEYS = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, " ": 1, Enter: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1, Backspace: -1, Home: -999, End: 999 };
  document.addEventListener("keydown", (e) => {
    if ((!showing && document.activeElement !== inside) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && showing) return full(false);
    const by = KEYS[e.key]; if (!by || (e.target.closest && e.target.closest(".sl-x")) || (!showing && /^(?:ArrowDown|ArrowUp|Backspace)$/.test(e.key))) return; e.preventDefault(); go(by);
  });

  const none = "There is nothing in it for a slide. Paste an outline, or any answer with a few points.";
  return {
    async read(text, next, held) {
      const old = held && held.text === text, doc = old ? held.doc : next ? next.doc : parse(text), words = old ? held.talk : slidesOf(doc), f = await fonts(doc), d = deck(words, f, look), pages = pagesOf(d, f);
      return { doc, talk: words, d, set: pages, F: f, title: words.title, pages: Math.max(1, pages.pages.length), none: pages.pages.length ? "" : none };
    },
    async draw(h, n) {
      const first = !set, s = h.d.slides[n], notes = s ? s.notes.join(" ").replace(/\s+/g, " ").trim() : ""; set = h.set; F = h.F; talk = h.talk; at = n; glow(); paint(); hang();
      inside.setAttribute("aria-label", s ? `Slide ${n + 1} of ${h.pages}${s.title ? `: ${s.title}` : ""}` : "No slide yet"); if (said) { const tip = !notes && !n && s && !h.talk.named && mine() ? "Write the name of your talk on the first line, and it gets a title slide." : "", b = document.createElement("b"); b.textContent = tip ? "Tip" : "Your notes"; said.classList.toggle("off", !notes && !tip); if (notes || tip) said.replaceChildren(b, notes || tip); }
      if (first && !calm && !mine() && h.pages > 1) { left = h.pages; setTimeout(roll, 1400); }
    },
    press(b) { stop(); look = b.dataset.set; press(); again(); },
    thing: (h) => ({ kind: "essay", text: h.text }),
    DO: {
      async pptx(h) {
        const { pptx, PPTX } = await import("../shelf/pptx.js"), c = document.createElement("canvas"); draw(h.set.pages[0], W, H, c, 256 / W);
        const small = await new Promise((r) => c.toBlob(r, "image/jpeg", .82)), en = (h.text.match(/\b(?:the|and|of|to|is|for|with|that|are)\b/gi) || []).length > h.text.split(/\s+/).length * .04;
        return save(nameOf(h.title || "Slides", "pptx"), pptx(h.d, { lang: en ? "en-US" : navigator.language || "en-US", thumb: small ? new Uint8Array(await small.arrayBuffer()) : null }), PPTX);
      },
      async pdf(h) { const { pdfOf } = await import("../shelf/pdf.js"); return save(nameOf(h.title || "Slides", "pdf"), await pdfOf(h.set, h.F, { title: h.title || "Slides" }), "application/pdf"); },
      show() { full(true); return null; },
    },
    /** One slide out of a few lines, each time in another look */
    async piece(got, text) {
      const bit = got.parentElement, id = bit.dataset.look || Object.keys(LOOKS)[$$("[data-bit]").indexOf(bit) % 6], doc = parse(text), f = await fonts(doc), d = deck(slidesOf(doc), f, id), s = d.slides.find((x) => x.lay !== "cover") || d.slides[0];
      const c = $("canvas", got) || got.appendChild(document.createElement("canvas")); got.classList.add("mini-sl"); if (s) draw(marksOf(s, f, LOOKS[id]), W, H, c, dots(got));
      if (s && s.notes.length && !$("em", got)) { const n = document.createElement("em"), b = document.createElement("b"); b.textContent = "Your notes"; n.append(b, s.notes.join(" ")); got.append(n); }
    },
  };
};
