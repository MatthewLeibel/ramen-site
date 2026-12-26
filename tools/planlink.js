// A plan that travels inside a link (getramenai.com/plan/). Everything stands behind the #, the part of an address that a browser keeps
// to itself: no server gets it, ours included, so there is nothing to keep and nothing to delete. After #p= comes one letter for the way
// the words are packed (z: deflate, t: just as they are), then the words in base64url and, only if the sender chose them, .s with the
// first day and .r with how often it comes back.

import { unpacker } from "../shelf/older.js";

export const PLAN = "https://getramenai.com/plan/", LONG = 8000;                // a longer link breaks in too many apps
const CAP = 40000, LINE = 3000;                                                 // a stranger can write a link, too: no browser has to unpack or read more than that
/** Can these words travel in a link? */
export const fits = (text) => text.length <= CAP && text.split("\n").every((l) => l.length <= LINE);
const letters = (b) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), two = (n) => String(n).padStart(2, "0");

/** The words, packed as small as this browser can */
export async function packed(text) {
  const plain = new TextEncoder().encode(text);
  if (globalThis.CompressionStream) try { const b = new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); if (b.length < plain.length) return `z${letters(b)}`; } catch { /* an older browser: just as they are */ }
  return `t${letters(plain)}`;
}
/** The link. start: the first day (a Date), round: how often a plain week or day comes back, "n" for once */
export const linkTo = (p, { start, round } = {}) => `${PLAN}#p=${p}${start ? `.s${start.getFullYear()}${two(start.getMonth() + 1)}${two(start.getDate())}` : ""}${round ? `.r${round}` : ""}`;

/** What a link holds: { text, start, round }. null: no plan, or only a part of one */
export async function fromLink(hash) {
  const m = /^#p=([tz])([\w-]{4,})((?:\.[a-z]\w{1,8})*)/.exec(hash); if (!m) return null;
  try {
    const b = bytes(m[2]); let text = "";
    if (m[1] === "t") { if (b.length > CAP * 4) return null; text = new TextDecoder("utf-8", { fatal: true }).decode(b); }
    else {
      const r = new Blob([b]).stream().pipeThrough(unpacker()).getReader(), all = []; let n = 0;
      for (;;) { const { done, value } = await r.read(); if (done) break; all.push(value); if ((n += value.length) > CAP * 4) { r.cancel().catch(() => {}); return null; } }
      text = new TextDecoder("utf-8", { fatal: true }).decode(await new Blob(all).arrayBuffer());
    }
    const s = /\.s(\d{4})(\d\d)(\d\d)(?!\d)/.exec(m[3]), d = s && new Date(+s[1], s[2] - 1, +s[3]), r = /\.r(\w{1,2})(?!\w)/.exec(m[3]);
    text = text.replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ""); if (!fits(text)) return null;
    return text.trim() ? { text: text.trim(), start: d && d.getMonth() === s[2] - 1 && d.getDate() === +s[3] ? d : null, round: r ? r[1] : null } : null;
  } catch { return null; }
}
