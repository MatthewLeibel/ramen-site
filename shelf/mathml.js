// A formula's tree (tex.js) as MathML, the web's own way of writing formulas. Word, PowerPoint and OneNote read it from the clipboard
// and make their own equation of it, one that can be changed: a formula alone as plain text, and formulas inside copied HTML
// (learn.microsoft.com/en-us/office/math/mathml, read on 24 December 2026). Their reader wants the namespace on <math>, knows no named signs such
// as &alpha; and takes one line for one formula, so that is what is written here.

import { read } from "./tex.js";

const xml = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/[\x00-\x1f]/g, "");
const LOOKS = { p: "normal", b: "bold", bi: "bold-italic", bb: "double-struck", cal: "script", frak: "fraktur", sf: "sans-serif", tt: "monospace" };
const look = (v) => (LOOKS[v] ? ` mathvariant="${LOOKS[v]}"` : "");
/** Accents: the tree holds the sign that sits on a letter, MathML wants the one that stands alone */
const ALONE = { "\u0302": "^", "\u030c": "\u02c7", "\u0303": "~", "\u0304": "\u00af", "\u203e": "\u00af", "\u20d7": "\u2192", "\u20d6": "\u2190", "\u20e1": "\u2194", "\u0307": "\u02d9", "\u0308": "\u00a8", "\u0306": "\u02d8", "\u0301": "\u00b4", "\u0300": "`", "\u030a": "\u02da", _: "_" };
const ARROWS = { "\u27f6": "\u2192", "\u27f5": "\u2190", "\u27f9": "\u21d2", "\u27f8": "\u21d0", "\u27f7": "\u2194", "\u27fc": "\u21a6" };
const isNumber = (t) => /^\d+(?:[.,]\d+)*$/.test(t), isLetters = (t) => /^\p{L}[\p{L}\p{M}]*$/u.test(t);
const blanks = (t) => t.replace(/^ +| +$| {2,}/g, (s) => "\u00a0".repeat(s.length));

/** One child: several signs in a row are held together */
const one = (n) => { const s = many(n); return s.length === 1 ? s[0] : `<mrow>${s.join("")}</mrow>`; };
/** The parts of a row, each a whole element */
function many(n) {
  if (!n) return [];
  if (n.k !== "row") return [part(n)].filter(Boolean);
  const out = [], all = n.a.flatMap((x) => (x.k === "row" ? x.a : [x]));
  for (let i = 0; i < all.length; i++) {
    const x = all[i], next = all[i + 1];
    // kg, or a word in letters we have no sign for, is one thing and not a row of letters
    if (x.k === "text" || (x.k === "sign" && x.cls === "ord" && x.v === "p" && isLetters(x.t))) {
      let t = x.t, j = i + 1; while (j < all.length && all[j].k === x.k && all[j].v === x.v && (x.k === "text" || (all[j].cls === "ord" && isLetters(all[j].t)))) t += all[j++].t;
      if (j > i + 1) { out.push(part({ ...x, t })); i = j - 1; continue; }
    }
    const s = part(x); if (!s) continue; out.push(s);
    const f = x.k === "script" ? x.a : x; if (f.cls === "op" && next && !/^(?:rel|bin|punct|close)$/.test(next.cls || "") && next.k !== "gap") out.push("<mo>\u2061</mo>");          // sin x: the function takes what follows
  }
  return out;
}
function part(n) {
  switch (n.k) {
    case "row": return `<mrow>${many(n).join("")}</mrow>`;
    case "sign": {
      const t = xml(n.t); if (!t) return "";
      if (n.cls === "ord" || !n.cls) return isNumber(n.t) ? `<mn${n.v && n.v !== "p" ? look(n.v) : ""}>${t}</mn>` : /^[\u2032-\u2034\u2026\u22ef\u22ee\u22f1]+$/.test(n.t) ? `<mo>${t}</mo>` : `<mi${n.v ? look(n.v) : isLetters(n.t) ? "" : look("p")}>${t}</mi>`;
      if (n.cls === "op") return `<mi>${xml(blanks(n.t))}</mi>`;
      return n.mid ? `<mo fence="true">${t}</mo>` : n.cls === "open" || n.cls === "close" ? `<mo stretchy="false">${t}</mo>` : n.cls === "punct" ? `<mo separator="true">${t}</mo>` : `<mo>${t}</mo>`;
    }
    case "text": return `<mtext${look(n.v)}>${xml(blanks(n.t))}</mtext>`;
    case "gap": return n.w > 0 ? `<mspace width="${+n.w.toFixed(3)}em"/>` : "";
    case "frac": return `<mfrac${n.bar ? "" : ' linethickness="0"'}>${one(n.a)}${one(n.b)}</mfrac>`;
    case "root": return n.n ? `<mroot>${one(n.a)}${one(n.n)}</mroot>` : `<msqrt>${many(n.a).join("")}</msqrt>`;
    case "script": {
      const a = n.arrow ? `<mo stretchy="true">${ARROWS[n.a.t] || xml(n.a.t)}</mo>` : one(n.a), [lo, hi, both] = n.lim ? ["munder", "mover", "munderover"] : ["msub", "msup", "msubsup"];
      return n.dn && n.up ? `<${both}>${a}${one(n.dn)}${one(n.up)}</${both}>` : n.dn ? `<${lo}>${a}${one(n.dn)}</${lo}>` : n.up ? `<${hi}>${a}${one(n.up)}</${hi}>` : a;
    }
    case "over": { const s = ALONE[n.c] || n.c, wide = n.wide || /[\u203e\u23de\u23df\u23b4\u23b5\u23dc\u23dd_]/.test(n.c); return n.under ? `<munder accentunder="true">${one(n.a)}<mo stretchy="${!!wide}">${s}</mo></munder>` : `<mover accent="true">${one(n.a)}<mo stretchy="${!!wide}">${s}</mo></mover>`; }
    case "fence": return `<mrow>${n.l ? `<mo fence="true">${xml(n.l)}</mo>` : ""}${many(n.a).join("")}${n.r ? `<mo fence="true">${xml(n.r)}</mo>` : ""}</mrow>`;
    case "grid": {
      const al = n.al.map((a) => ({ l: "left", r: "right" })[a] || "center").join(" "), t = `<mtable${n.lined ? ' displaystyle="true"' : ""} columnalign="${al}"${n.lined ? ' columnspacing="0em"' : ""}>${n.rows.map((r) => `<mtr>${n.al.map((_, k) => `<mtd>${many(r[k]).join("")}</mtd>`).join("")}</mtr>`).join("")}</mtable>`;
      return n.l || n.r ? `<mrow>${n.l ? `<mo fence="true">${xml(n.l)}</mo>` : ""}${t}${n.r ? `<mo fence="true">${xml(n.r)}</mo>` : ""}</mrow>` : t;
    }
    case "box": return `<menclose notation="box">${many(n.a).join("")}</menclose>`;
    case "cut": return `<menclose notation="updiagonalstrike">${many(n.a).join("")}</menclose>`;
    default: return "";
  }
}

/** LaTeX -> MathML on one line. show: it stands on a line of its own */
export const mathOf = (tex, show = false) => { const s = many(read(tex, show)); return `<math xmlns="http://www.w3.org/1998/Math/MathML"${show ? ' display="block"' : ""}>${s.length === 1 ? s[0] : `<mrow>${s.join("")}</mrow>`}</math>`; };
