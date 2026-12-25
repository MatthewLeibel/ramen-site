// A page or a game an AI wrote, running right here: its HTML, styles and script put together (../shelf/tools.js) and started in a
// frame of its own that can reach nothing of the person's (../shelf/faces.js, the same one the Shelf uses).

import { parse } from "../shelf/doc.js";
import { pageOf } from "../shelf/tools.js";
import { runPage, needsCode } from "../shelf/faces.js";

const REACT = /\bfrom\s+["']react|\buseState\s*\(|\bclassName=|export\s+default\s+function|ReactDOM/;
const OTHER = [[/^\s*(?:import \w+(?:\.\w+)*(?: as \w+)?\s*$|from \w[\w.]* import |def \w+\(.*\):\s*$|print\()/m, "Python"], [/^\s*(?:#include|using namespace|int main\()/m, "C++"], [/^\s*public (?:static )?(?:class|void)\b/m, "Java"], [/^\s*<\?php/m, "PHP"], [/^\s*(?:SELECT|INSERT INTO|CREATE TABLE)\b/im, "SQL"]];

/** A drawing by itself, in the middle and as large as the window lets it be */
const framed = (svg) => `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${((/<title[^>]*>([^<]{1,90})<\/title>/i.exec(svg) || [])[1] || "Drawing").trim()}</title>\n<style>html, body { height: 100%; margin: 0; } body { display: grid; place-items: center; background: #fff; } svg { max-width: 100%; max-height: 100vh; } svg:not([width]):not([height]) { width: 100%; height: 100vh; }</style>\n</head>\n<body>\n${svg.replace(/^\s*<\?xml[^>]*>\s*/, "")}\n</body>\n</html>`;
/** The page in what was pasted: { page, title, none }. whole: it was a file, so it holds nothing but the page */
export function pageIn(text, whole) {
  const t = text.trim(), blocks = !whole && /^\s*```/m.test(t) ? parse(t).blocks.filter((b) => b.k === "code") : [];
  const alone = { lang: /^\s*<svg/i.test(t) ? "svg" : /<[a-z!][^>]*>/i.test(t) ? "html" : "", name: "", text: t.replace(/^[^<]{0,400}?(?=<(?:!doctype|html|svg|style|body|div|canvas|section|main)\b)/i, "") };
  const files = blocks.length ? blocks.map((b) => ({ lang: b.lang || (/^\s*</.test(b.t) ? "html" : ""), name: "", text: b.t })) : [alone];
  const all = files.map((f) => f.text).join("\n"), got = pageOf(files), page = got && /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)?<svg/i.test(got) ? framed(got) : got, other = !page && OTHER.find(([re]) => re.test(all));
  const name = page && (/<title[^>]*>([^<]{1,90})<\/title>/i.exec(page) || /<h1[^>]*>([\s\S]{1,120}?)<\/h1>/i.exec(page));
  if (REACT.test(all) && !/<script[^>]+(?:babel|react)/i.test(all)) return { page: null, title: "", none: "That is React, and a browser cannot run it as it is. Ask for it “as one HTML file without React”, then paste that." };
  const none = page ? "" : other ? `That is ${other[1]}. This page runs web pages and games: HTML, CSS and JavaScript.` : "I found no page in it. Paste the whole code, from <!DOCTYPE html> to </html>.";
  return { page, files, title: name ? name[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "", none };
}

const PARTS = "It loads parts from other websites. If something is missing, they did not answer.", OPENS = "getramenai.com/open", LONG = 200000;

export default ({ root, $, $$, save, copy, say, nameOf, take }) => {
  const win = $(".rn"), stage = $(".rn-view"), name = $(".rn-name"), pick = $(".mk-file input"), shape = root.dataset.view;      // shape: the window is a phone here, until somebody wants a computer
  let shown = null, wide = matchMedia("(min-width: 901px)").matches && root.dataset.view !== "phone", page = "", file = null;      // file: what was opened last, and the words that stand in the box for it
  const fit = () => {
    const f = $("iframe", stage), w = stage.clientWidth, h = stage.clientHeight, big = root.classList.contains("full"); if (!f || !w) return;
    const v = wide ? (big ? w : Math.max(w, 960)) : Math.min(w, 390), k = wide ? w / v : w < 500 ? 1 : Math.min(1, h / 700);          // on a phone it is a phone already
    f.style.cssText = `width:${v}px;height:${Math.ceil(h / k)}px;transform:scale(${k});left:${Math.max(0, (w - v * k) / 2)}px`; stage.classList.toggle("phone", !wide);
  };
  const press = () => { if (shape) root.dataset.view = wide ? "wide" : "phone"; $$("[data-set]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.set === (wide ? "wide" : "phone")))); }; press();
  const start = () => { const f = document.createElement("iframe"); f.setAttribute("sandbox", "allow-scripts allow-modals allow-forms allow-pointer-lock allow-downloads allow-popups allow-popups-to-escape-sandbox"); f.allow = "fullscreen *; web-share *; clipboard-write *; autoplay *; accelerometer *; gyroscope *"; f.title = "The page, running"; f.referrerPolicy = "no-referrer"; stage.replaceChildren(f); fit(); runPage(f, page); };
  const full = (on) => { root.classList.toggle("full", on); document.documentElement.classList.toggle("mk-full", on); fit(); if (on) $(".rn-x").focus(); };
  $(".rn-again").addEventListener("click", () => { if (page) start(); });
  $(".rn-x").addEventListener("click", () => full(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("full")) full(false); });
  /** Files from the button or a drop: one page, or a page with all that belongs to it. On a phone it opens as large as the phone */
  async function files(list) {
    list = [...list]; if (!list.length) return; say("Opening it…"); let g;
    try { g = await (await import("./opener.js")).joined(list); } catch (x) { console.warn(x); g = { none: "That file did not open. Choose it once more, or paste its code." }; }
    if (g.none) return say(g.none); const p = pageIn(g.text, g.page), code = g.text.replace(/\r\n?/g, "\n").trim(), kb = code.length / 1000; if (!p.page) return say(p.none);
    file = { ...p, title: p.title || g.name, text: code.length > LONG ? `<!-- ${g.name}.html is open. Its code (${kb > 950 ? `${(kb / 1000).toFixed(1)} MB` : `${Math.round(kb)} KB`}) is too long to show here. -->` : code };
    file.note = g.missing.length ? `It asks for ${g.missing.join(", ").replace(/, ([^,]*)$/, " and $1")}. Choose ${g.missing.length > 1 ? "them" : "that file"} together with the page.` : g.more ? "It has more than one page. This is the first." : "";
    if (g.missing.length) pics(); await take(file.text, ""); if (matchMedia("(max-width: 900px)").matches) full(true);
  }
  // An iPhone offers its photos first as soon as a picture may be chosen. So a phone is asked for pages and ZIPs, and for pictures only when a page misses some
  const pics = () => { if (pick && !/png/.test(pick.accept)) pick.accept += ",.svg,.png,.jpg,.jpeg,.gif,.webp"; }; if (matchMedia("(pointer: fine)").matches) pics();
  if (pick) { const got = () => { const l = [...pick.files]; pick.value = ""; files(l); }; pick.addEventListener("change", got); if (pick.files.length) got(); }
  return {
    files,
    clip: (text, html) => { const t = text.trim() || new DOMParser().parseFromString(html, "text/html").body.textContent.trim(); return t ? { text: t } : null; },
    async read(text) { const p = file && file.text === text ? file : pageIn(text); return { ...p, pages: 1, note: p.note || (p.page && needsCode({ files: p.files }) ? PARTS : "") }; },
    async draw(h) {
      win.hidden = false; name.textContent = h.title || (h.page ? "The page" : "Nothing to run yet"); if (h.page === shown) return fit();
      shown = h.page; page = h.page || ""; if (!page) return stage.replaceChildren(); start();
    },
    press(b) { wide = b.dataset.set === "wide"; press(); fit(); },
    thing: (h) => ({ kind: "code", lang: "html", title: h.title || "A page", lines: h.page.split("\n").length, files: [{ lang: "html", name: "", text: h.page }] }),
    DO: {
      page(h) { return save(nameOf(h.title || "Page", "html"), h.page, "text/html"); },
      full() { full(true); return null; },
      /** The file and the place where it opens, to a friend: with the phone's own share sheet, or saved to be sent by hand */
      async send(h) {
        const f = new File([h.page], nameOf(h.title || "Page", "html"), { type: "text/html" }), it = { files: [f], text: `Open it here, on any phone: https://${OPENS}/` };
        if (navigator.canShare && navigator.canShare(it)) { try { await navigator.share(it); } catch (x) { if (x.name !== "AbortError") throw x; } return null; }
        save(f.name, h.page, "text/html"); say(`Saved. Send that file, and tell them it opens at ${OPENS} on any phone.`); return null;
      },
      /** The words that make ChatGPT write such a file */
      async ask() { const b = document.querySelector(".op-ask [data-do=ask]"), was = b.textContent; b.textContent = (await copy(document.querySelector(".op-ask pre").textContent)) ? "Copied. Paste it in ChatGPT" : "Mark the text and copy it"; setTimeout(() => { b.textContent = was; }, 3500); return null; },
      async copy(h) { say((await copy(h.page)) ? "Copied: the whole page as one file." : "Your browser did not allow it. Download the page instead."); return null; },
    },
    async piece(got, text) {
      const p = pageIn(text), f = document.createElement("iframe"); got.classList.add("mini-run"); f.setAttribute("sandbox", "allow-scripts"); f.title = ""; f.tabIndex = -1; got.replaceChildren(f); if (p.page) runPage(f, p.page, { small: true });
    },
  };
};
