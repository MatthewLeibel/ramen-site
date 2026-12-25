// One page out of the files somebody chose: the .html with its styles, scripts and pictures put where it asks for them by name, or a
// ZIP with all of them in it. Everything is read here, in this browser; nothing is sent anywhere.

import { unpacker } from "../shelf/older.js";

const TYPES = { css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json", csv: "text/csv", txt: "text/plain", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", mp4: "video/mp4", webm: "video/webm" };
const ASKS = new RegExp(`(["'\`(])([^"'\`()<>\\n]{1,180}?\\.(?:${Object.keys(TYPES).join("|")}))(?:[?#][^"'\`()<>\\n]{0,80})?(?=["'\`)])`, "gi"), MOST = 80e6;
export const extOf = (name) => (/\.([a-z0-9]{1,6})$/i.exec(name) || ["", ""])[1].toLowerCase();
const last = (path) => path.split("/").pop().toLowerCase(), deep = (f) => f.name.split("/").length;

/** The files in a ZIP, null when it is none */
export async function unzip(file) {
  const end = new DataView(await file.slice(Math.max(0, file.size - 65577)).arrayBuffer()); let e = -1;
  for (let i = end.byteLength - 22; i >= 0 && e < 0; i--) if (end.getUint32(i, true) === 0x06054b50) e = i;
  if (e < 0) return null;
  const at = end.getUint32(e + 16, true), cd = new DataView(await file.slice(at, at + end.getUint32(e + 12, true)).arrayBuffer()), list = [];
  for (let p = 0; p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50;) {
    const n = cd.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(cd.buffer, p + 46, n)).replace(/\\/g, "/"), how = cd.getUint16(p + 10, true), packed = cd.getUint32(p + 20, true), size = cd.getUint32(p + 24, true), from = cd.getUint32(p + 42, true);
    if (!/\/$|(?:^|\/)(?:__MACOSX\/|\.)/.test(name)) list.push({ name, size, async blob() {
      const h = new DataView(await file.slice(from, from + 30).arrayBuffer()), s = from + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = file.slice(s, s + packed);
      return how === 8 ? new Response(raw.stream().pipeThrough(unpacker())).blob() : raw;
    } });
    p += 46 + n + cd.getUint16(p + 30, true) + cd.getUint16(p + 32, true);
  }
  return list;
}

/** What is written in a file, in the letters it was saved with */
async function words(f) {
  const b = new Uint8Array(await (await f.blob()).arrayBuffer()), two = b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "";
  if (two) return new TextDecoder(two).decode(b);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { /* an older file */ }
  const says = /charset\s*=\s*["']?([\w-]+)/i.exec(new TextDecoder("windows-1252").decode(b.subarray(0, 2048)));
  try { return new TextDecoder(says && !/utf-?8/i.test(says[1]) ? says[1] : "windows-1252").decode(b); } catch { return new TextDecoder("windows-1252").decode(b); }
}
const asUrl = (blob) => new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/** files: File[] from the button or a drop. { text, name, page, missing, more } or { none } */
export async function joined(files) {
  let all = files.map((f) => ({ name: f.webkitRelativePath || f.name, size: f.size, blob: async () => f }));
  if (all.length === 1 && extOf(all[0].name) === "zip") { const z = await unzip(files[0]).catch(() => null); if (!z || !z.length) return { none: "That ZIP did not open. Unpack it first, then choose the .html file." }; all = z; }
  if (all.reduce((n, f) => n + f.size, 0) > MOST) return { none: "That is more than 80 MB. A phone would not run it." };
  const pages = all.filter((f) => /^x?html?$/.test(extOf(f.name))).sort((a, b) => deep(a) - deep(b) || /^index\./.test(last(b.name)) - /^index\./.test(last(a.name)) || b.size - a.size);
  const main = pages[0] || all.filter((f) => /^(?:txt|md|svg|js|json|css|)$/.test(extOf(f.name))).sort((a, b) => b.size - a.size)[0];
  if (!main) return { none: `${last(all[0].name).length > 40 ? "That file" : all[0].name.split("/").pop()} is not a web page. Choose the one that ends in .html.` };

  // by its whole path, or by its name alone when there is only one like it (a phone knows no folders)
  const find = (ref, base) => {
    let r = ref.trim(); if (/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(r)) return undefined; try { r = decodeURIComponent(r); } catch { /* as it is */ }
    const path = []; for (const s of [...(r[0] === "/" ? [] : base.split("/").slice(0, -1)), ...r.split("/")]) if (s === "..") path.pop(); else if (s && s !== ".") path.push(s);
    const same = all.filter((f) => last(f.name) === last(r)); return all.find((f) => f.name === path.join("/")) || (same.length === 1 ? same[0] : null);
  };
  const made = new Map(), missing = new Set();
  /** The text of a page, a style or a script, every file it names put into it */
  async function filled(t, base, way) {
    const put = new Map();
    for (const m of t.matchAll(ASKS)) {
      const f = find(m[2], base); if (!f) { if (f === null && way.length < 2 && /(?:src|href)\s*=\s*$/i.test(t.slice(Math.max(0, m.index - 12), m.index))) missing.add(last(m[2])); continue; }
      if (way.includes(f) || pages.includes(f)) continue; put.set(m[2], await url(f, way).catch(() => null));
    }
    return put.size ? t.replace(ASKS, (all, q, ref) => (put.get(ref) ? q + put.get(ref) : all)) : t;
  }
  async function url(f, way) {
    if (!made.has(f)) { const x = extOf(f.name), type = TYPES[x] || "application/octet-stream"; made.set(f, await asUrl(new Blob([/^(?:css|m?js|svg)$/.test(x) ? await filled(await words(f), f.name, [...way, f]) : await f.blob()], { type }))); }
    return made.get(f);
  }
  const own = await words(main), text = pages.length ? await filled(own, main.name, [main]) : own;
  return { text, name: main.name.split("/").pop().replace(/\.\w{1,6}$/, ""), page: !!pages.length, missing: [...missing].slice(0, 3), more: pages.length - 1 };
}
