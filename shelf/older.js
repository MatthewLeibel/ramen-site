// What Safari did not have before version 16.4 (an iPhone 7 stays on 15 for good): patterns that look back, and unpacking. A browser
// that has them gets its own; an older one gets the same answers made by hand. Without this the shelf would not even start there.

const forced = () => globalThis.__older === true;                          // the tests walk the old way in a new browser
const able = (() => { try { return new RegExp("(?<=a)b").test("ab"); } catch { return false; } })();

/** A box with round corners on a canvas (Safari has it since 16) */
const pen = globalThis.CanvasRenderingContext2D && globalThis.CanvasRenderingContext2D.prototype;
if (pen && !pen.roundRect) pen.roundRect = function (x, y, w, h, r = 0) { const k = Math.min(r, w / 2, h / 2); this.moveTo(x + k, y); this.arcTo(x + w, y, x + w, y + h, k); this.arcTo(x + w, y + h, x, y + h, k); this.arcTo(x, y + h, x, y, k); this.arcTo(x, y, x + w, y, k); this.closePath(); };

/** The parts of a pattern that look back, and the pattern without them */
function apart(src) {
  let plain = "", i = 0; const looks = [];
  const end = (k) => { let deep = 0, box = false; for (; k < src.length; k++) { const c = src[k]; if (c === "\\") { k++; continue; } if (box) { if (c === "]") box = false; } else if (c === "[") box = true; else if (c === "(") deep++; else if (c === ")" && !--deep) return k; } return k; };
  while (i < src.length) {
    if (src[i] === "\\") { plain += src.slice(i, i + 2); i += 2; continue; }
    if (src[i] === "[") { let k = i + 1; while (k < src.length && src[k] !== "]") k += src[k] === "\\" ? 2 : 1; plain += src.slice(i, k + 1); i = k + 1; continue; }
    const m = /^\(\?<([=!])/.exec(src.slice(i, i + 4)); if (m) { const k = end(i); looks.push([m[1], src.slice(i + 4, k)]); i = k + 1; continue; }
    plain += src[i++];
  }
  return { plain, looks };
}
/** A RegExp that finds with the plain pattern and then asks ok(match, the text before it, the text after it) */
class Behind extends RegExp {
  constructor(src, flags, ok) { super(src, flags); this.ok = ok || src.ok; }
  exec(text) {
    const s = String(text), keeps = this.global || this.sticky; this.walk ||= new RegExp(this.source, this.flags.replace(/[gy]/g, "") + (this.sticky ? "y" : "g")); const w = this.walk; w.lastIndex = keeps ? this.lastIndex : 0;
    for (;;) {
      const m = w.exec(s); if (m && this.ok(m, s.slice(0, m.index), s.slice(m.index + m[0].length))) { if (keeps) this.lastIndex = m.index + m[0].length; return m; }
      if (!m || this.sticky) { if (keeps) this.lastIndex = 0; return null; } w.lastIndex = m.index + 1;
    }
  }
}
/** new RegExp(src, flags) for a pattern that looks back. ok: needed only when its branches look back in different ways */
export function behind(src, flags = "", ok) {
  if (able && !forced()) return new RegExp(src, flags);
  const { plain, looks } = apart(src); if (!looks.length) return new RegExp(src, flags);
  if (!ok) { const [how, what] = looks[0], at = new RegExp(`(?:${what})$`, flags.replace(/[gy]/g, "")); ok = (m, before) => at.test(before) === (how === "="); }
  return new Behind(plain, flags, ok);
}
/** The same as a class: new Pattern(src, flags) */
export const Pattern = able && !forced() ? RegExp : function (src, flags) { return behind(src instanceof RegExp ? src.source : src, flags ?? (src instanceof RegExp ? src.flags : "")); };

/** new DecompressionStream("deflate-raw"), or one that waits for all of the packed bytes and then unpacks them a piece at a time */
export function unpacker() {
  if (globalThis.DecompressionStream && !forced()) return new DecompressionStream("deflate-raw");
  const got = []; let next = null, ready, broke; const all = new Promise((yes, no) => { ready = yes; broke = no; }); all.catch(() => {});
  return {
    writable: new WritableStream({ write(c) { got.push(c); }, close() { const b = new Uint8Array(got.reduce((n, c) => n + c.byteLength, 0)); let at = 0; for (const c of got) { b.set(c, at); at += c.byteLength; } got.length = 0; ready(b); }, abort(why) { broke(why || new Error("stopped")); } }),
    readable: new ReadableStream({ async pull(out) { if (!next) { const [{ pieces }, b] = await Promise.all([import("./inflate.js"), all]); next = pieces(b); } const p = next(); if (p) out.enqueue(p); else out.close(); } }),
  };
}
export async function gunzip(raw) {
  if (globalThis.DecompressionStream && !forced()) return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return (await import("./inflate.js")).gunzip(raw);
}
