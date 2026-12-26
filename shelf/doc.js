// An answer as a document. ChatGPT, Claude and Gemini write Markdown with LaTeX in it; this reads it (or what the clipboard
// holds as HTML) into plain blocks that the Word, PDF and Google Docs makers share. Nothing is dropped and nothing guessed:
// what is not a mark stays as it was typed. (things.js reads the same text for another purpose: to find a trip or a recipe.)
//
//   block: { k: "h", n, r } { k: "p", r } { k: "li", d, n, tick, list, r } { k: "table", al, head, rows } { k: "code", lang, t }
//          { k: "math", t } { k: "hr" } { k: "who", t, me }       each may carry in (how deep inside a list) and q (quote depth)
//   run:   { t } with b, i, c (code), s (struck), u, up, dn, href;  { m: tex } an equation;  { br: 1 } a new line
import { behind } from "./older.js";
const MONEY_OR_MATH = behind(String.raw`(\x60+)(?:[^\x60\n]|(?!\1)\x60)*?\1|(?<![\\$\w])\$(?!\$)((?:[^$\n\\]|\\.)+?)\$(?!\$)([\s\S]?)`, "g", (m, b) => !!m[1] || !/[\\$\w]$/.test(b)), SENTENCE = behind(String.raw`\n|(?<=[.!?:])\s`, "", (m, b) => m[0] === "\n" || /[.!?:]$/.test(b));

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", deg: "°", times: "×", divide: "÷", plusmn: "±", frac12: "½", frac14: "¼", frac34: "¾", bull: "•", middot: "·", copy: "©", reg: "®", trade: "™", euro: "€", pound: "£", cent: "¢", larr: "←", rarr: "→", uarr: "↑", darr: "↓", le: "≤", ge: "≥", ne: "≠", infin: "∞", asymp: "≈", emsp: " ", ensp: " ", thinsp: " ", check: "✓", eacute: "é", egrave: "è", agrave: "à", uuml: "ü", ouml: "ö", auml: "ä", szlig: "ß", ntilde: "ñ", ccedil: "ç", pi: "π", alpha: "α", beta: "β", delta: "δ", Delta: "Δ", mu: "μ", sigma: "σ", theta: "θ", lambda: "λ", omega: "ω", Omega: "Ω" };
const plain = (s) => s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+\d*);/gi, (m, e) => { if (e[0] !== "#") return ENT[e] ?? m; const n = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 31 && n <= 0x10ffff ? String.fromCodePoint(n) : m; });

// ------------------------------------------------------------ equations are taken out whole before anything else is read
const ENV = "equation|align|aligned|alignat|gather|gathered|multline|eqnarray|split|cases|array|[pbvBV]?matrix";
const TEXY = /\\[a-zA-Z]+|[\^_]|[=<>+]|(?:^|[^\w])[a-zA-Z](?:[^\w]|$)/;
/** Dollars around something that is an equation, not two prices: the rules pandoc uses, and a look at what is inside */
const dollars = (t, after) => !/\u0001/.test(t) && !/^[^([]*\)/.test(t) && !/^\s|\s$/.test(t) && !/^\d/.test(after || "") && !/^[\d.,]+\s+(?:and|to|or|y|und|et|a|per)\b/i.test(t) && (TEXY.test(t) || /^[-+]?[\d.,]+%?$|^[[(\]][-\d.,\s]+[\])[]$/.test(t)) && !/\p{L}{3,}\s+\p{L}{3,}\s+\p{L}{3,}/u.test(t.replace(/\\(?:text\w*|mathrm|mbox|operatorname)\s*\{[^}]*\}/g, ""));
const NOTE = /^[\p{L}\s,.'’-]*\p{Ll}{4}[\p{L}\s,.'’-]*$/u;                 // \(see below\): brackets with a backslash before them, no equation
function hold(text, kept) {
  const put = (t, show) => `\u0001${kept.push({ t: t.trim(), show }) - 1}\u0002`;
  // an equation over several lines keeps its place in the list or the quote it stands in
  const block = (m, pad, t) => { const lead = /^[ \t>]*/.exec(pad || "")[0]; return t.trim() ? `${lead}${put(t.replace(/\n[ \t]*>[ \t]?/g, "\n"), true)}` : m; };
  return text
    .replace(/(`+)(?:[^`\n]|(?!\1)`)*?\1|(^[ \t>]*)?\\\[([\s\S]+?)\\\]|(^[ \t>]*)?\$\$([\s\S]+?)\$\$|\\\(([\s\S]+?)\\\)/gm, (m, tick, p1, a, p2, b, c) => {
      if (tick) return m;
      if (c != null) return /\n\s*\n/.test(c) || NOTE.test(c) ? m : put(c, false);
      if (b != null && !TEXY.test(b) && !/^[\s\d.,%+-]+$/.test(b)) return m;  // $$dir in a shell line
      return /\n\s*\n\s*\n/.test(a ?? b) ? m : block(m, p1 ?? p2, a ?? b);
    })
    .replace(new RegExp(`(^[ \\t>]*)\\\\begin\\{(${ENV})\\*?\\}[\\s\\S]+?\\\\end\\{\\2\\*?\\}`, "gm"), (m, pad) => block(m, pad, m.slice(pad.length)))
    // copied without their backslashes: "[ \frac{a}{b} ]" on lines of its own
    .replace(/(^[ \t>]*)\[[ \t]*\n([\s\S]{2,1200}?)\n[ \t>]*\][ \t]*$/gm, (m, pad, t) => (/\\[a-z]|[\^_=]/i.test(t) && !/\n\s*\n/.test(t) ? block(m, pad, t) : m))
    .replace(/(^[ \t>]*)\[ (.*\\[a-zA-Z]+.*) \][ \t]*$/gm, (m, pad, t) => block(m, pad, t))
    .replace(MONEY_OR_MATH, (m, tick, t, after, at, all) => (tick || t == null || !dollars(t, after) || (/(?:^|[^\\])\|/.test(t) && /^[ \t>]*\|/.test(all.slice(all.lastIndexOf("\n", at) + 1))) ? m : `${put(t, false)}${after}`));
}

// ------------------------------------------------------------ inside a line
const URL_ = /https?:\/\/[^\s<>"'`\u0001\u0002]+/, TAG = /<(\/?)(br|b|strong|i|em|u|ins|s|del|strike|sub|sup|mark|kbd|code|span|small|font|center|a|p|div)\b([^>]*)>/i;
const INLINE = new RegExp([
  /\\([\\`*_{}[\]()#+\-.!|~>$<&"'])/, /\u0001(\d+)\u0002/, /(`+)([\s\S]*?[^`])\3(?!`)|(``)/, /(!?)\[((?:[^[\]\\]|\\.|\[[^[\]]*\])*)\]\((<[^>\n]*>|(?:[^\s()<>]|\([^\s()]*\))*)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/,
  /\[((?:[^[\]\\]|\\.)+)\]\[([^\]\n]*)\]/, /<(https?:[^>\s]+|(?:mailto:)?[\w.+-]+@[\w-]+\.[\w.]+)>/, new RegExp(`(${URL_.source})`), new RegExp(`(${TAG.source})`, "i"), /_{4,}|\*{4,}(?![^\s.,;:!?)\]|*])/, /(\*{1,3}|_{1,3}|~~)/,
].map((r) => r.source).join("|"), "gi");
const word = (c) => !!c && /[\p{L}\p{N}]/u.test(c), blank = (c) => !c || /\s/.test(c);
/** Where the emphasis that opens at `at` ends; -1 when it is no emphasis (5 * 3, snake_case) */
function closing(s, at, mark) {
  const c = mark[0], n = mark.length;
  if (blank(s[at + n]) || (c === "_" && word(s[at - 1]))) return -1;
  if (c === "_" && /^[)\]}\/.,;:!?%|–-]+(?:[_\s]|$)/.test(s.slice(at + n, at + n + 4))) return -1;             // "Date: ___/___/____", "Phone: (___) ___-____": blanks to fill in, but _.json_ is slanted
  // 4*247 + 2*1078 and 2**3 are sums, not italics; **H**yper**T**ext is meant
  const times = c === "*" && /[A-Za-z0-9)\]]/.test(s[at - 1] || "") && /[A-Za-z0-9(]/.test(s[at + n]);
  for (let j = at + n + 1; j <= s.length - n; j++) {
    if (s[j] === "\\") { j++; continue; }
    if (s[j] === "`") { const e = s.indexOf("`", j + 1); if (e > 0) j = e; continue; }
    if (s[j] !== c || blank(s[j - 1])) { if (c === "_" && s[j] === c) while (s[j + 1] === c) j++; continue; }
    let e = j; while (s[e] === c) e++;
    const run = e - j; if (c === "_" && run > 3) { j = e - 1; continue; }
    // "**bold *and italic***": the outer pair takes the last ones; a shorter run inside belongs to something else
    if (run >= n && (c !== "_" || !word(s[e])) && !(n === 1 && run === 2)) return times && !(/^[A-Za-z]+$/.test(s.slice(at + n, e - n)) && (n > 1 || e - at > 4) && !/\d/.test(s[at - 1])) ? -1 : e - n;
    j = e - 1;
  }
  return -1;
}
function line(s, kept, refs, on = {}) {
  const out = [], push = (t, more) => { if (!t) return; const last = out[out.length - 1], a = { ...on, ...more }; if (last && last.t != null && !more && Object.keys(a).every((k) => a[k] === last[k]) && Object.keys(last).length === Object.keys(a).length + 1) last.t += t; else out.push({ t, ...a }); };
  const style = { ...on };
  let at = 0;
  INLINE.lastIndex = 0;
  for (let m; (m = INLINE.exec(s));) {
    const text = s.slice(at, m.index); let end = m.index + m[0].length;
    const go = (t, more) => { const a = { ...style, ...more }; if (t) out.push({ t, ...a }); };
    if (text) go(plain(text));
    if (m[1] != null) go(/(?:^|\s|[("'`])[A-Za-z]:(?:\\[^\s\\]*)*$/.test(s.slice(0, m.index)) ? `\\${m[1]}` : m[1]);      // C:\Users\[name] keeps its strokes
    else if (m[2] != null) { const e = kept[+m[2]]; if (e) out.push({ m: e.t, ...(e.show ? { show: 1 } : {}), ...style }); }
    else if (m[4] != null) go(m[4].replace(/^ (.*[^ ].*) $/, "$1"), { c: 1 });
    else if (m[5] != null) go(m[5]);
    else if (m[8] != null) {                                              // [words](address), ![picture](address)
      const href = m[8].replace(/^<|>$/g, "").trim(), ok = /^(?:https?:|mailto:|tel:)/i.test(href), t = m[7];
      if (m[6]) go(plain(t) || "Picture", ok ? { href } : {});
      else out.push(...(ok ? inner(t, kept, refs, { ...style, href }) : [...inner(t, kept, refs, style)]));
    } else if (m[9] != null) {                                            // [words][1], with the address at the foot
      const href = refs[(m[10] || m[9]).toLowerCase()];
      if (href) out.push(...inner(m[9], kept, refs, { ...style, href })); else { go("["); end = m.index + 1; }
    } else if (m[11] != null) go(m[11].replace(/^mailto:/i, ""), { href: m[11].includes(":") ? m[11] : `mailto:${m[11]}` });
    else if (m[12] != null) { const u = m[12].replace(/[.,;:!?'"*_~]+$/, (x) => x), cut = /^(.*?)([.,;:!?'"*_~]*)$/s.exec(u), open = (cut[1].match(/\(/g) || []).length < (cut[1].match(/\)/g) || []).length && cut[1].endsWith(")") ? cut[1].slice(0, -1) : cut[1]; go(open, { href: open }); end = m.index + open.length; }
    else if (m[13] != null) {
      const tag = m[15].toLowerCase(), shut = m[14] === "/", set = { b: "b", strong: "b", i: "i", em: "i", u: "u", ins: "u", s: "s", del: "s", strike: "s", sub: "dn", sup: "up", code: "c", kbd: "c" }[tag];
      if (tag === "br") out.push({ br: 1 });
      else if (tag === "a") { const h = /href\s*=\s*["']?(https?:[^"'\s>]+)/i.exec(m[16] || ""); if (shut) delete style.href; else if (h) style.href = h[1]; }
      else if (set) { if (shut) delete style[set]; else style[set] = 1; }
    } else if (m[17] != null) {
      const mark = m[17], n = closing(s, m.index, mark);
      if (n < 0) go(mark);
      else {
        const add = mark === "~~" ? { s: 1 } : mark.length === 3 ? { b: 1, i: 1 } : mark.length === 2 ? { b: 1 } : { i: 1 };
        out.push(...inner(s.slice(m.index + mark.length, n), kept, refs, { ...style, ...add }));
        end = n + mark.length;
      }
    } else go(m[0]);                                                      // a line to write on, a hidden password
    at = end; INLINE.lastIndex = end;
  }
  push(plain(s.slice(at)), style === on ? null : style);
  return out;
}
/** The same for the words inside a mark: the regular expression keeps its place, so it is put back after */
function inner(s, kept, refs, on) { const was = INLINE.lastIndex, r = line(s, kept, refs, on); INLINE.lastIndex = was; return r; }
/** Neighbours that look the same become one run; blanks at the ends go */
function tidy(runs) {
  const out = [], same = (a, b) => ["b", "i", "c", "s", "u", "up", "dn", "href"].every((k) => (a[k] || "") === (b[k] || ""));
  for (const r of runs) { const last = out[out.length - 1]; if (r.t != null && last && last.t != null && same(last, r)) last.t += r.t; else if (r.t !== "") out.push({ ...r }); }
  while (out.length && (out[0].br || (out[0].t != null && !out[0].t.trim()))) out.shift();
  while (out.length && (out[out.length - 1].br || (out[out.length - 1].t != null && !out[out.length - 1].t.trim()))) out.pop();
  if (out.length && out[0].t != null) out[0].t = out[0].t.replace(/^[ \t\n]+/, "");
  if (out.length && out[out.length - 1].t != null) out[out.length - 1].t = out[out.length - 1].t.replace(/[ \t\n]+$/, "");
  return out;
}
export const textOf = (runs, say = (m) => m) => (runs || []).map((r) => (r.br ? "\n" : r.m != null ? say(r.m) : r.t)).join("");

// ------------------------------------------------------------ line by line
const FENCE = /^([ \t]*)(`{3,}(?=[^`]*$)|~{3,})\s*([^\s`]*)\s*(.*)$/, HEAD = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/, ITEM = /^([ \t]*)(?:([-*+•·▪◦–‣○●])|(\d{1,9})([.)]))[ \t]+(.*)$/, TICK = /^\[([ xX])\][ \t]+/, BOX = /^([ \t]*)([☐☑□☒✅])[ \t]+(\S.*)$/;
const SEP = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/, RULE = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,}|[⸻—]{1,3})[ \t]*$/;
const wide = (s) => { let n = 0; for (const c of s) n += c === "\t" ? 4 - (n % 4) : 1; return n; };
/** A row of a table: a bar inside code or behind a backslash is no border */
function cells(l) {
  const s = l.trim().replace(/^\|/, "").replace(/(^|[^\\])\|$/, "$1"), out = [""]; let code = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === "\\" && s[i + 1] === "|") { out[out.length - 1] += "|"; i++; } else if (c === "`") { code = !code && s.indexOf("`", i + 1) > 0; out[out.length - 1] += c; } else if (c === "|" && !code) out.push(""); else out[out.length - 1] += c; }
  return out.map((x) => x.trim());
}
/** Marked text -> { title, blocks }. The title is the first heading when the answer opens with one. */
export function parse(md) {
  let text = String(md || "").replace(/\r\n?/g, "\n").replace(/[\u200b\u2060\ufeff]/g, "")
    .replace(/\ue200(?:cite|filecite|navlist|image_group)?[\s\S]{0,400}?\ue201/g, "").replace(/【\d+[^】]{0,60}】/g, "").replace(/:contentReference\[oaicite:\d+\]\{index=\d+\}/g, "").replace(/\[cite_(?:start|end)\][ \t]?|[ \t]?\[cite: ?[\d, ]+\]/g, "").replace(/^[ \t]*Export to Sheets[ \t]*$/gm, "").replace(/[\u0001\u0002]/g, "");
  // the whole answer handed over inside one code block, as "here is the document"
  const all = /^\s*(`{3,})(?:markdown|md)\s*\n([\s\S]*)\n\1\s*$/i.exec(text); if (all) text = all[2];
  const kept = [], refs = {}, parts = [], L0 = text.split("\n");
  for (let i = 0, from = 0, fence = null; i <= L0.length; i++) {          // code keeps every sign: equations are only looked for outside it
    const f = i < L0.length ? FENCE.exec(L0[i].replace(/^[ \t>]+/, "")) : null;
    if (i === L0.length) { parts.push([L0.slice(from).join("\n"), !!fence]); break; }
    if (!fence && f) { if (i > from) parts.push([L0.slice(from, i).join("\n"), false]); fence = f[2]; from = i; }
    else if (fence && f && f[2].startsWith(fence) && !f[3]) { parts.push([L0.slice(from, i + 1).join("\n"), true]); fence = null; from = i + 1; }
  }
  const L = parts.map(([t, code]) => (code ? t : hold(t, kept))).join("\n").split("\n").filter((l) => { const r = /^ {0,3}\[([^\]\n]+)\]:[ \t]*<?(https?:\/\/[^\s>]+)>?/.exec(l); if (r) refs[r[1].toLowerCase()] = r[2]; return !r; });
  const out = []; let lists = 0;
  const runs = (s) => tidy(line(s, kept, refs));
  (function read(L, base) {
    const stack = [];                                                      // the lists we are in: { col, ol, id }
    let open = null, gap = false;                                          // the paragraph or item that a plain line goes on
    const put = (b) => { const e = { ...base, ...b }; if (!e.q) delete e.q; if (!e.in) delete e.in; out.push(e); return e; };
    const end = () => { if (open) { open.r = runs(open.raw.join("\n")).flatMap((r) => (r.t != null && r.t.includes("\n") && !r.c ? r.t.split("\n").flatMap((t, k) => [...(k ? [{ br: 1 }] : []), ...(t ? [{ ...r, t: k ? t.replace(/^ +/, "") : t }] : [])]) : [r])); if (open.r[0] && open.r.length === 1 && open.r[0].show && open.k === "p") { open.k = "math"; open.t = open.r[0].m; delete open.r; } else if (!open.r.length && open.k === "p") out.splice(out.indexOf(open), 1); delete open.raw; open = null; } };
    const deep = (col) => { while (stack.length && col < stack[stack.length - 1].text) stack.pop(); return (base.in || 0) + stack.length; };
    for (let i = 0; i < L.length; i++) {
      const l = L[i], s = l.trim(), col = wide(/^[ \t]*/.exec(l)[0]);
      if (!s) { gap = true; if (open && open.k === "p") end(); continue; }
      const f = FENCE.exec(l);
      if (f) {
        end(); const body = []; let j = i + 1;
        while (j < L.length && !(L[j].trim().startsWith(f[2]) && /^[`~]+$/.test(L[j].trim()))) body.push(L[j++]);
        const cut = new RegExp(`^[ \\t]{0,${f[1].length}}`);
        put({ k: "code", lang: f[3].toLowerCase(), t: body.map((x) => x.replace(cut, "")).join("\n").replace(/\s+$/, ""), in: deep(col) }); i = j; gap = false; continue;
      }
      if (s[0] === ">") {
        end(); const body = []; let j = i;
        while (j < L.length && (/^\s*>/.test(L[j]) || (L[j].trim() && body.length && body[body.length - 1].trim() && !ITEM.test(L[j]) && !HEAD.test(L[j]) && !FENCE.test(L[j])))) body.push(L[j++].replace(/^\s*>[ \t]?/, ""));
        read(body, { q: (base.q || 0) + 1, in: deep(col) }); i = j - 1; gap = false; continue;
      }
      if (l.includes("|") && i + 1 < L.length && SEP.test(L[i + 1]) && L[i + 1].includes("-") && (L[i + 1].includes("|") || /^\s*\|/.test(l))) {
        const head = cells(l), al = cells(L[i + 1]).map((c) => (/^:-+:$/.test(c) ? "c" : /-:$/.test(c) ? "r" : ""));
        if (al.length >= head.length - 1) {
          end(); const rows = []; let j = i + 2;
          while (j < L.length && L[j].trim() && L[j].includes("|")) rows.push(cells(L[j++]));
          const n = Math.max(head.length, ...rows.map((r) => r.length)), row = (r) => Array.from({ length: n }, (_, k) => runs(r[k] || ""));
          put({ k: "table", al: Array.from({ length: n }, (_, k) => al[k] || ""), head: row(head), rows: rows.map(row), in: deep(col) }); i = j - 1; gap = false; continue;
        }
      }
      if (RULE.test(l) && !(open && open.k === "li" && !gap && /^[-–]/.test(s) && s.length < 3)) { end(); stack.length = 0; put({ k: "hr" }); gap = false; continue; }
      const h = HEAD.exec(l);
      if (h) { end(); stack.length = 0; const r = runs(h[2]); if (r.length) put({ k: "h", n: h[1].length, r: r.every((x) => x.b || !(x.t || "").trim()) ? r.map(({ b, ...x }) => x) : r }); gap = false; continue; }
      const it = ITEM.exec(l), box = !it && BOX.exec(l);
      if (it || box) {
        end();
        const ol = !!(it && it[3]), n = ol ? +it[3] : null, t = it ? it[5] : box[3], tick = it ? TICK.exec(t) : /[☑☒✅]/.test(box[2]) ? ["", "x"] : ["", " "];
        while (stack.length && col < stack[stack.length - 1].col) stack.pop();
        let top = stack[stack.length - 1];
        if (!top || col >= top.col + 2) stack.push((top = { col, ol, id: ++lists, text: col + 2 }));
        else if (top.ol !== ol) { Object.assign(top, { ol, id: ++lists }); }
        else if (ol && n === 1 && gap) top.id = ++lists;                   // counts from one again: a list of its own
        top.text = Math.min(col + (it ? wide(l.slice(it[1].length, l.length - it[5].length)) : 2), col + 5);
        open = put({ k: "li", d: (base.in || 0) + stack.length - 1, n, list: top.id, ...(tick ? { tick: /x/i.test(tick[1]) } : {}), raw: [it && tick ? t.replace(TICK, "") : t] });
        delete open.in; gap = false; continue;
      }
      if (/^={3,}$/.test(s) && open && open.k === "p" && open.raw.length === 1) { open.k = "h"; open.n = 1; end(); continue; }
      if (open && !gap) { open.raw.push(open.raw.length && /(?: {2}|\\)$/.test(open.raw[open.raw.length - 1]) ? ((open.raw[open.raw.length - 1] = open.raw[open.raw.length - 1].replace(/(?: +|\\)$/, "")), s) : s); continue; }
      end();
      const at = stack.length && col >= 2 ? deep(col) : ((stack.length = 0), base.in || 0);
      open = put({ k: "p", raw: [l.replace(/^[ \t]+/, "")], in: at }); gap = false;
    }
    end();
  })(L, {});
  return finish(out);
}
/** The headings begin at the first level whatever the AI began with; the name of the document is the heading it opens with */
function finish(blocks) {
  const used = [...new Set(blocks.filter((b) => b.k === "h").map((b) => b.n))].sort((a, b) => a - b), first = blocks.find((b) => b.k !== "hr");
  while (blocks.length && blocks[blocks.length - 1].k === "hr") blocks.pop();
  for (const b of blocks) if (b.k === "h") b.n = used.indexOf(b.n) + 1;
  // "1. 1. 1." counts on, as every reader of marked text shows it
  const seen = {}; for (const b of blocks) if (b.k === "li" && b.n != null) (seen[b.list] = seen[b.list] || []).push(b);
  for (const l of Object.values(seen)) if (l.length > 1 && l.every((b) => b.n === l[0].n)) l.forEach((b, k) => { b.n += k; });
  const h = blocks.find((b) => b.k === "h"), at = blocks.indexOf(h), said = first && first.r ? textOf(first.r).split(SENTENCE)[0] : "";
  const name = h && (at < 4 || h.n === 1) ? textOf(h.r) : said;
  return { title: name.replace(/\s+/g, " ").replace(/^(?:\d+[.)]|[^\p{L}\p{N}"'“‘«„「『(¿¡]+)\s*/u, "").replace(/[:.]$/, "").trim().slice(0, 90), blocks };
}
/** Is there anything in it that only an AI's marks would bring? */
export const marked = (t) => /^\s*(?:#{1,6}\s+\S|\|.+\|\s*$|`{3}|[-*]\s+\S|\d+\.\s+\S)/m.test(t) || /\*\*[^*\n]+\*\*|\\[([][\s\S]+?\\[)\]]|\$\$[\s\S]+?\$\$/.test(t);

// ------------------------------------------------------------ what the clipboard holds as HTML (an answer marked by hand and copied)
const texOf = (el) => { const a = el.querySelector('annotation[encoding="application/x-tex"]'); if (a) return a.textContent; const d = el.getAttribute("data-math") || el.getAttribute("data-tex") || el.getAttribute("alttext") || (el.querySelector("[data-math]") || el.querySelector("math[alttext]") || { getAttribute: () => "" }).getAttribute("data-math"); return d || ""; };
/** The page is only read, never put on the screen: DOMParser runs nothing and loads nothing */
export function fromHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html"), out = []; let lists = 0;
  const SKIP = /^(?:SCRIPT|STYLE|SVG|BUTTON|NOSCRIPT|TEMPLATE|HEAD|TITLE|META|LINK|TEXTAREA|SELECT|IFRAME|VIDEO|AUDIO|CANVAS|SOURCES?-[A-Z-]+)$/i, BLOCK = /^(?:P|DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|ASIDE|FIGURE|FIGCAPTION|ADDRESS|DL|DT|DD|DETAILS|SUMMARY|CENTER|FORM|FIELDSET)$/i;
  const math = (el) => el.matches(".katex, .katex-display, .math-inline, .math-block, .MathJax, mjx-container, math, [data-math]");
  const code = (el) => { let t = ""; (function go(n) { for (const c of n.childNodes) { if (c.nodeType === 3) t += c.data; else if (c.nodeType === 1 && !SKIP.test(c.tagName)) { if (c.tagName === "BR") t += "\n"; else { const line = /^(?:DIV|P)$/.test(c.tagName) || c.classList.contains("cm-line"); if (line && t && !t.endsWith("\n")) t += "\n"; go(c); if (line && !t.endsWith("\n")) t += "\n"; } } } })(el); return t.replace(/^\n+|\s+$/g, ""); };
  function runs(node, on, to) {                                            // the words of a line
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { const t = c.data.replace(/[ \t\r\n]+/g, " "); if (t) to.push({ t, ...on }); continue; }
      if (c.nodeType !== 1 || SKIP.test(c.tagName)) continue;
      if (math(c)) { const t = texOf(c); if (t) to.push({ m: t.trim(), ...on, ...(c.matches(".katex-display, .math-block, [display=block], [display=true]") ? { show: 1 } : {}) }); else if (c.textContent.trim()) to.push({ t: c.textContent.trim(), ...on }); continue; }
      if (c.getAttribute("aria-hidden") === "true" && !c.textContent.trim()) continue;
      const g = c.tagName, st = c.style || {}, a = { ...on };
      if (g === "BR") { to.push({ br: 1 }); continue; }
      if (g === "IMG") { const alt = c.getAttribute("alt"); if (alt) to.push({ t: alt, ...on }); continue; }
      if (g === "INPUT") continue;
      if (/^(?:B|STRONG)$/.test(g) && st.fontWeight !== "normal" && st.fontWeight !== "400") a.b = 1; else if (g === "SPAN" && /^(?:bold|[6-9]00)$/.test(st.fontWeight || "")) a.b = 1;
      if (/^(?:I|EM|CITE)$/.test(g) || (g === "SPAN" && st.fontStyle === "italic")) a.i = 1;
      if (/^(?:CODE|KBD|SAMP|TT)$/.test(g)) a.c = 1;
      if (/^(?:S|DEL|STRIKE)$/.test(g)) a.s = 1;
      if (/^(?:U|INS)$/.test(g)) a.u = 1;
      if (g === "SUB") a.dn = 1; if (g === "SUP") a.up = 1;
      if (g === "A" && /^(?:https?:|mailto:)/i.test(c.getAttribute("href") || "")) a.href = c.getAttribute("href");
      if (to.length && BLOCK.test(g) && !to[to.length - 1].br) to.push({ br: 1 });
      runs(c, a, to);
    }
    return to;
  }
  const lineOf = (el) => tidy(runs(el, {}, []));
  (function walk(node, where) {
    let loose = null;                                                      // words that stand between blocks
    const flush = () => { if (loose) { const r = tidy(loose); if (r.length === 1 && r[0].show) out.push({ k: "math", t: r[0].m, ...where }); else if (r.length) out.push({ k: "p", r, ...where }); loose = null; } };
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { if (c.data.trim() || (loose && loose.length)) (loose = loose || []).push({ t: c.data.replace(/\s+/g, " ") }); continue; }
      if (c.nodeType !== 1 || SKIP.test(c.tagName)) continue;
      const g = c.tagName;
      if (math(c)) { const t = texOf(c); if (t && c.matches(".katex-display, .math-block, [display=block], [display=true]")) { flush(); out.push({ k: "math", t: t.trim(), ...where }); } else if (t) (loose = loose || []).push({ m: t.trim() }); else if (c.textContent.trim()) (loose = loose || []).push({ t: c.textContent }); continue; }
      if (/^H[1-6]$/.test(g)) { flush(); const r = lineOf(c); if (r.length) out.push({ k: "h", n: +g[1], r: r.map(({ b, ...x }) => x), ...where }); }
      else if (g === "PRE") { flush(); const k = c.querySelector("code") || c, l = /(?:language-|lang-)([\w+#-]+)/.exec(`${k.className} ${c.className}`), t = code(c.querySelector("code, .cm-content") || c); if (t) out.push({ k: "code", lang: l ? l[1].toLowerCase() : "", t, ...where }); }
      else if (g === "UL" || g === "OL") {
        flush(); const id = ++lists, d = where.in || 0; let n = +(c.getAttribute("start") || 1);
        for (const li of c.children) {
          if (/^(?:UL|OL)$/.test(li.tagName)) { walk({ childNodes: [li] }, { ...where, in: d + 1 }); continue; }      // a list put straight into a list
          if (li.tagName !== "LI") continue;
          const own = [], rest = []; let done = false;
          for (const x of li.childNodes) { const block = x.nodeType === 1 && (/^(?:UL|OL|PRE|TABLE|BLOCKQUOTE)$/.test(x.tagName) || (x.querySelector && x.querySelector("ul,ol,pre,table")) || (own.length && BLOCK.test(x.tagName)) || (x.matches && x.matches(".katex-display, .math-block"))); if (block || done) { done = true; rest.push(x); } else if (x.nodeType !== 3 || x.data.trim() || own.length) own.push(x); }
          const tick = li.querySelector(":scope > input[type=checkbox], :scope > p > input[type=checkbox], :scope > label > input[type=checkbox]"), b = { k: "li", d, n: g === "OL" ? n++ : null, list: id, r: tidy(runs({ childNodes: own }, {}, [])), ...(where.q ? { q: where.q } : {}) };
          if (tick) b.tick = tick.hasAttribute("checked");
          out.push(b); if (rest.length) walk({ childNodes: rest }, { ...where, in: d + 1 });
        }
      } else if (g === "TABLE") {
        flush(); const rows = [...c.rows].map((r) => [...r.cells]).filter((r) => r.length); if (!rows.length) continue;
        const n = Math.max(...rows.map((r) => r.length)), at = (r) => Array.from({ length: n }, (_, k) => (r[k] ? lineOf(r[k]) : [])), headed = rows[0].some((x) => x.tagName === "TH") || rows.length > 1;
        const al = Array.from({ length: n }, (_, k) => ({ right: "r", center: "c" })[(rows[1] || rows[0])[k] && ((rows[1] || rows[0])[k].style.textAlign || (rows[1] || rows[0])[k].getAttribute("align"))] || "");
        out.push({ k: "table", al, head: headed ? at(rows[0]) : at([]), rows: rows.slice(headed ? 1 : 0).map(at), ...where });
      } else if (g === "BLOCKQUOTE") { flush(); walk(c, { ...where, q: (where.q || 0) + 1 }); }
      else if (g === "HR") { flush(); out.push({ k: "hr" }); }
      else if (BLOCK.test(g) || c.querySelector("p,div,ul,ol,pre,table,h1,h2,h3,h4,h5,h6,blockquote,.katex-display,.math-block")) { flush(); walk(c, where); }
      else { loose = loose || []; runs({ childNodes: [c] }, {}, loose); }
    }
    flush();
  })(doc.body, {});
  return finish(out);
}
export const rich = (html) => /<(?:table|ul|ol|h[1-6]|pre|strong|b|em|code|a|blockquote)\b/i.test(html || "") || /katex|data-math/.test(html || "");

/** Which of the two a clipboard holds says more. The copy button under an answer gives marked text (**bold**, | a table |): that says it all. An
 * answer marked by hand and copied has lost its marks, but the clipboard holds it a second time with its looks */
export const better = (text, html) => (/\*\*[^*\n]+\*\*|^\s{0,3}#{1,6} \S|^\s*\|.+\|\s*$|^\s*`{3}|\\[([][\s\S]+?\\[)\]]|\$\$[\s\S]+?\$\$/m.test(text || "") || !rich(html) ? "text" : "html");

// ------------------------------------------------------------ back to marked text, so a person can go on writing in it
// a backslash only where the words would be taken for marks
const guard = (t) => { const r = line(t, [], {}); return r.length === 1 && r[0].t === t && Object.keys(r[0]).length === 1 ? t : t.replace(/([\\`*_~[\]])/g, "\\$1"); };
const start = (s) => s.replace(/^(#{1,6}|[>+-])(?=\s)/, "\\$1").replace(/^(\d+)([.)])(?=\s)/, "$1\\$2");
export function mdOf(runs, cell) {
  return (runs || []).map((r) => {
    if (r.br) return cell ? "<br>" : "\n";
    if (r.m != null) return r.show ? `$$${r.m}$$` : `\\(${r.m}\\)`;
    if (r.c) return `\`${r.t}\``;
    const [, a, t, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(r.t); if (!t) return r.t;
    let s = r.href && r.href === t ? t : guard(t); if (cell) s = s.replace(/\|/g, "\\|");
    if (r.i) s = `*${s}*`; if (r.b) s = `**${s}**`; if (r.s) s = `~~${s}~~`; if (r.u) s = `<u>${s}</u>`; if (r.up) s = `<sup>${s}</sup>`; if (r.dn) s = `<sub>${s}</sub>`;
    if (r.href && r.href !== t) s = `[${s}](${r.href})`;
    return a + s + z;
  }).join("");
}
export function toMd(doc) {
  const out = []; let last = null;
  for (const b of doc.blocks) {
    const pad = "   ".repeat(b.in || 0), q = "> ".repeat(b.q || 0), put = (s) => out.push(s.split("\n").map((l) => `${q}${l ? pad : ""}${l}`.trimEnd()).join("\n"));
    if (last && !(b.k === "li" && last.k === "li" && (b.q || 0) === (last.q || 0) && (b.list === last.list || b.d !== last.d || b.d))) out.push(q.trimEnd() && (last.q || 0) === (b.q || 0) ? q.trimEnd() : "");
    if (b.k === "h") put(`${"#".repeat(Math.min(6, b.n))} ${mdOf(b.r)}`);
    else if (b.k === "p") put(start(mdOf(b.r)));
    else if (b.k === "li") { const own = "   ".repeat(b.d); out.push(`${q}${own}${b.n != null ? `${b.n}.` : "-"} ${b.tick != null ? `[${b.tick ? "x" : " "}] ` : ""}${mdOf(b.r).replace(/\n/g, `\n${q}${own}   `)}`); }
    else if (b.k === "table") put([b.head, b.al.map((a) => ({ c: ":---:", r: "---:" })[a] || "---"), ...b.rows].map((r, i) => `| ${r.map((c) => (i === 1 ? c : mdOf(c, true))).join(" | ")} |`).join("\n"));
    else if (b.k === "code") put(`\`\`\`${b.lang || ""}\n${b.t}\n\`\`\``);
    else if (b.k === "math") put(`\\[\n${b.t}\n\\]`);
    else if (b.k === "hr") put("---");
    last = b;
  }
  return `${out.join("\n").trim()}\n`;
}
