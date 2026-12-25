// Equations as the AIs write them (LaTeX) read into a small tree, and the tree written as Word's own equations or as plain
// signs. paper.js draws the same tree on the page and in a PDF. An unknown command stays readable as its own name.
//
//   { k: "row", a: [] }  { k: "sign", t, cls, v }  { k: "frac", a, b, bar, big }  { k: "root", a, n }  { k: "script", a, dn, up, lim }
//   { k: "over", a, c, under }  { k: "fence", l, r, a }  { k: "grid", rows, al, l, r, tight }  { k: "text", t, v }  { k: "gap", w }  { k: "box", a }
//   cls: ord, op, big, bin, rel, open, close, punct
import { behind } from "./older.js";
const COMMENT = behind(String.raw`(?<!\\)%[^\n]*\n`, "g"), LOOSE = behind(String.raw` (?=[^\p{L}])|(?<=[^\p{L}]) `, "gu", (m, b, a) => /^[^\p{L}]/u.test(a) || /[^\p{L}]$/u.test(b));

const pairs = (s) => { const a = s.trim().split(/\s+/), o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return o; };
const ORD = pairs(`alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ varkappa ϰ lambda λ mu μ nu ν xi ξ omicron ο pi π varpi ϖ rho ρ varrho ϱ
  sigma σ varsigma ς tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ Psi Ψ Omega Ω varGamma Γ varDelta Δ varOmega Ω
  infty ∞ partial ∂ nabla ∇ forall ∀ exists ∃ nexists ∄ emptyset ∅ varnothing ∅ hbar ℏ hslash ℏ ell ℓ Re ℜ Im ℑ wp ℘ aleph ℵ beth ℶ imath ı jmath ȷ angle ∠ measuredangle ∡ sphericalangle ∢ triangle △
  square □ Box □ blacksquare ■ lozenge ◊ Diamond ◇ neg ¬ lnot ¬ top ⊤ bot ⊥ degree ° prime ′ backprime ‵ clubsuit ♣ diamondsuit ♢ heartsuit ♡ spadesuit ♠ sharp ♯ flat ♭ natural ♮ checkmark ✓
  dots … ldots … dotsc … cdots ⋯ dotsb ⋯ dotsm ⋯ dotsi ⋯ vdots ⋮ ddots ⋱ iddots ⋰ therefore ∴ because ∵ S § P ¶ copyright © pounds £ euro € yen ¥ surd √ eth ð mho ℧ Finv Ⅎ complement ∁ bigstar ★ blacktriangle ▲
  AA Å aa å ae æ o ø O Ø l ł ss ß textdegree ° textmu µ celsius ℃ permil ‰ perthousand ‰ slash / backslash \\ textbackslash \\ textdollar $ textpercent % QED ∎ qed ∎`);
const BIN = pairs(`pm ± mp ∓ times × div ÷ cdot ⋅ cdotp ⋅ ast ∗ star ⋆ circ ∘ bullet ∙ oplus ⊕ ominus ⊖ otimes ⊗ oslash ⊘ odot ⊙ cap ∩ cup ∪ uplus ⊎ sqcap ⊓ sqcup ⊔ vee ∨ lor ∨ wedge ∧ land ∧ setminus ∖ smallsetminus ∖
  amalg ⨿ dagger † ddagger ‡ wr ≀ triangleleft ◁ triangleright ▷ ltimes ⋉ rtimes ⋊ diamond ⋄ barwedge ⊼ veebar ⊻ boxplus ⊞ boxminus ⊟ boxtimes ⊠ boxdot ⊡`);
const REL = pairs(`le ≤ leq ≤ leqslant ⩽ leqq ≦ ge ≥ geq ≥ geqslant ⩾ geqq ≧ ne ≠ neq ≠ equiv ≡ nequiv ≢ sim ∼ nsim ≁ simeq ≃ approx ≈ approxeq ≊ thickapprox ≈ cong ≅ ncong ≇ propto ∝ varpropto ∝ ll ≪ gg ≫ lll ⋘ ggg ⋙ prec ≺ succ ≻
  preceq ⪯ succeq ⪰ subset ⊂ supset ⊃ subseteq ⊆ supseteq ⊇ nsubseteq ⊈ nsupseteq ⊉ subsetneq ⊊ supsetneq ⊋ subseteqq ⫅ sqsubseteq ⊑ sqsupseteq ⊒ in ∈ notin ∉ ni ∋ owns ∋ mid ∣ nmid ∤ parallel ∥ nparallel ∦ perp ⟂ vdash ⊢ dashv ⊣
  Vdash ⊩ vDash ⊨ models ⊨ asymp ≍ doteq ≐ doteqdot ≑ bowtie ⋈ nless ≮ ngtr ≯ nleq ≰ ngeq ≱ lesssim ≲ gtrsim ≳ lessgtr ≶ gtrless ≷ lessapprox ⪅ gtrapprox ⪆ coloneqq ≔ colonequals ≔ coloneq ≔ eqqcolon ≕ triangleq ≜ trianglelefteq ⊴ trianglerighteq ⊵
  to → rightarrow → longrightarrow ⟶ gets ← leftarrow ← longleftarrow ⟵ leftrightarrow ↔ longleftrightarrow ⟷ Rightarrow ⇒ implies ⟹ Longrightarrow ⟹ Leftarrow ⇐ impliedby ⟸ Longleftarrow ⟸ Leftrightarrow ⇔ iff ⟺ Longleftrightarrow ⟺
  mapsto ↦ longmapsto ⟼ hookrightarrow ↪ hookleftarrow ↩ rightharpoonup ⇀ rightharpoondown ⇁ leftharpoonup ↼ leftharpoondown ↽ rightleftharpoons ⇌ leftrightharpoons ⇋ rightleftarrows ⇄ leftrightarrows ⇆ uparrow ↑ downarrow ↓ updownarrow ↕
  Uparrow ⇑ Downarrow ⇓ Updownarrow ⇕ nearrow ↗ searrow ↘ swarrow ↙ nwarrow ↖ leadsto ⇝ rightsquigarrow ⇝ twoheadrightarrow ↠ rightarrowtail ↣ circlearrowright ↻ circlearrowleft ↺ nrightarrow ↛ nRightarrow ⇏ nleftarrow ↚ multimap ⊸ upharpoonright ↾ restriction ↾ colon :`);
const BIG = pairs(`sum ∑ prod ∏ coprod ∐ int ∫ iint ∬ iiint ∭ iiiint ⨌ oint ∮ oiint ∯ oiiint ∰ bigcap ⋂ bigcup ⋃ bigoplus ⨁ bigotimes ⨂ bigodot ⨀ bigvee ⋁ bigwedge ⋀ bigsqcup ⨆ biguplus ⨄ intop ∫ smallint ∫`);
const DELIM = pairs(`lbrace { rbrace } lbrack [ rbrack ] langle ⟨ rangle ⟩ lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ lvert | rvert | vert | lVert ‖ rVert ‖ Vert ‖ lgroup ⟮ rgroup ⟯ ulcorner ⌜ urcorner ⌝ llbracket ⟦ rrbracket ⟧ { { } } | ‖ backslash \\ uparrow ↑ downarrow ↓ updownarrow ↕`);
const FN = new Set("sin cos tan cot sec csc sinh cosh tanh coth sech csch arcsin arccos arctan arccot arcsinh arccosh arctanh log ln lg exp det dim ker deg gcd lcm hom arg min max sup inf lim limsup liminf Pr argmin argmax sgn tr Tr rank diag span var Var Cov erf softmax mod injlim projlim plim".split(" "));
const UNDER = new Set("det gcd lcm min max sup inf lim limsup liminf Pr argmin argmax injlim projlim plim softmax".split(" ")), INTEGRAL = /[∫∬∭⨌∮∯∰]/;
const FONTS = { mathrm: "p", mathup: "p", textup: "p", rm: "p", mathnormal: "", mathit: "i", it: "i", mathbf: "b", bf: "b", textbf: "b", boldsymbol: "bi", bm: "bi", pmb: "bi", mathbfit: "bi", symbf: "b", mathbb: "bb", Bbb: "bb", mathbbm: "bb", mathcal: "cal", cal: "cal", mathscr: "cal", mathfrak: "frak", frak: "frak", mathsf: "sf", sf: "sf", mathtt: "tt", tt: "tt" };
const OVER = { hat: "̂", widehat: "̂", check: "̌", widecheck: "̌", tilde: "̃", widetilde: "̃", bar: "̄", overline: "‾", vec: "⃗", overrightarrow: "⃗", overleftarrow: "⃖", overleftrightarrow: "⃡", dot: "̇", ddot: "̈", dddot: "⃛", breve: "̆", acute: "́", grave: "̀", mathring: "̊", overbrace: "⏞", overbracket: "⎴", overparen: "⏜" }, BELOW = { underline: "_", underbar: "_", underbrace: "⏟", underbracket: "⎵", underparen: "⏝", underrightarrow: "⃯" };
const GAP = { ",": 3 / 18, thinspace: 3 / 18, ":": 4 / 18, ">": 4 / 18, medspace: 4 / 18, ";": 5 / 18, thickspace: 5 / 18, " ": 0.25, space: 0.25, nobreakspace: 0.25, enspace: 0.5, enskip: 0.5, quad: 1, qquad: 2, "!": -3 / 18, negthinspace: -3 / 18, "/": 0 };
const NONE = new Set("displaystyle textstyle scriptstyle scriptscriptstyle limits nolimits nonumber notag hline cline toprule midrule bottomrule allowbreak break nobreak noindent centering strut mathstrut protect relax normalsize small large Large left. right. ensuremath mathop mathbin mathrel mathord mathopen mathclose mathpunct mathinner bigl bigr hfill hfil null par smallskip medskip bigskip newline selectfont normalfont unicode".split(" "));
const ASCII = { "+": ["+", "bin"], "-": ["−", "bin"], "−": ["−", "bin"], "*": ["∗", "bin"], "=": ["=", "rel"], "<": ["<", "rel"], ">": [">", "rel"], ":": [":", "rel"], ",": [",", "punct"], ";": [";", "punct"], "!": ["!", "close"], "?": ["?", "close"], "(": ["(", "open"], "[": ["[", "open"], ")": [")", "close"], "]": ["]", "close"], "|": ["|", "ord"], "/": ["/", "ord"], "·": ["⋅", "bin"], "~": ["\u00a0", "gap"] };
const KIND = {};                                                           // a sign typed as itself: ≤, ×, π
for (const [m, c] of [[ORD, "ord"], [BIN, "bin"], [REL, "rel"], [BIG, "big"]]) for (const t of Object.values(m)) KIND[t] = KIND[t] || c;
Object.assign(KIND, { "⟨": "open", "⌊": "open", "⌈": "open", "⟩": "close", "⌋": "close", "⌉": "close", "∣": "rel", "÷": "bin", "×": "bin", "±": "bin" });
const NOT = { "=": "≠", "∈": "∉", "∋": "∌", "⊂": "⊄", "⊃": "⊅", "⊆": "⊈", "⊇": "⊉", "≡": "≢", "∼": "≁", "≃": "≄", "≅": "≇", "≈": "≉", "<": "≮", ">": "≯", "≤": "≰", "≥": "≱", "∣": "∤", "∥": "∦", "∃": "∄", "→": "↛", "⇒": "⇏", "⇔": "⇎", "≺": "⊀", "≻": "⊁" };

const row = (a) => (a.length === 1 ? a[0] : { k: "row", a }), sign = (t, cls = "ord", v) => (v ? { k: "sign", t, cls, v } : { k: "sign", t, cls });
/** Chemistry, \ce{2H2 + O2 -> 2H2O}: numbers after a letter go down, charges go up */
function chem(s) {
  let out = "", low = false;
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i); let m;
    if ((m = /^(<=>|<->|->|<-|=)(?:\[([^\]]*)\])?(?:\[([^\]]*)\])?/.exec(rest))) { const a = { "->": "xrightarrow", "<-": "xleftarrow" }[m[1]]; out += m[2] && a ? `\\${a}${m[3] ? `[${chem(m[3])}]` : ""}{${chem(m[2])}}` : ` ${{ "<=>": "\\rightleftharpoons", "<->": "\\leftrightarrow", "->": "\\rightarrow", "<-": "\\leftarrow", "=": "=" }[m[1]]} `; low = false; }
    else if ((m = /^\^(?:\{([^}]*)\}|(\d*[+-]|\d+))/.exec(rest))) { out += `^{${m[1] ?? m[2]}}`; low = false; }
    else if ((m = /^_(?:\{([^}]*)\}|(\d+|\w))/.exec(rest))) { out += `_{${m[1] ?? m[2]}}`; low = false; }
    else if ((m = /^(?:v|\^)(?=\s|$)/.exec(rest)) && /(?:^|\s)$/.test(s.slice(0, i))) { out += m[0] === "v" ? "\\downarrow " : "\\uparrow "; low = false; }
    else if ((m = /^\((s|l|g|aq)\)/.exec(rest))) { out += `\\,\\mathrm{(${m[1]})}`; low = false; }
    else if (low && (m = /^\d+/.exec(rest))) { out += `_{${m[0]}}`; }
    else if ((m = /^[+-](?=$|\s|[)\]])/.exec(rest)) && low) { out += `^{${m[0]}}`; low = false; }
    else if ((m = /^[A-Za-z]+/.exec(rest))) { out += `\\mathrm{${m[0]}}`; low = true; }
    else if ((m = /^\\[A-Za-z]+/.exec(rest))) { out += `${m[0]} `; low = true; }
    else if ((m = /^\s+/.exec(rest))) { out += " "; low = false; }
    else { m = [rest[0]]; out += m[0] === "*" || m[0] === "." ? " \\cdot " : m[0]; low = /[)\]}]/.test(m[0]); }
    i += m[0].length;
  }
  return out;
}

/** LaTeX -> the tree. show: it stands on a line of its own. odd (optional array) collects commands it does not know */
export function read(tex, show = false, odd = null) {
  let s = String(tex || "").replace(COMMENT, "\n").replace(/\\(?:label|tag\*?|ref|eqref|cite)\{([^{}]*)\}/g, (m, t) => (m.startsWith("\\tag") ? `\\qquad\\text{(${t})}` : "")).replace(/(\d)\{,\}(?=\d)/g, "$1,").trim(), i = 0;       // 9{,}81: the decimal comma, one number
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const raw = () => { ws(); if (s[i] !== "{") { const m = /^(?:\\[a-zA-Z]+|\\.|[\s\S])/.exec(s.slice(i)); if (!m) return ""; i += m[0].length; return m[0]; } let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === "\\") { j++; continue; } if (s[j] === "{") d++; else if (s[j] === "}" && !--d) break; } const t = s.slice(i + 1, j); i = j + 1; return t; };
  const opt = () => { ws(); if (s[i] !== "[") return null; let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === "\\") { j++; continue; } if (s[j] === "{") d++; else if (s[j] === "}") d--; else if (s[j] === "]" && !d) break; } if (j >= s.length) return null; const t = s.slice(i + 1, j); i = j + 1; return t; };
  const sub = (t, v) => { const was = [s, i]; s = t; i = 0; const n = many(v, () => false); [s, i] = was; return n; };
  /** What a command takes: a group, or the one sign after it */
  const arg = (v) => { ws(); if (s[i] === "{") return sub(raw(), v); if (/\d/.test(s[i] || "")) return sign(s[i++], "ord", v && v !== "i" ? v : "p"); const a = atom(v); return a || row([]); };
  const delim = () => { ws(); const m = /^\\([a-zA-Z]+|.)|^[\s\S]/.exec(s.slice(i)); if (!m) return ""; i += m[0].length; if (m[1] != null) return DELIM[m[1]] ?? REL[m[1]] ?? ""; return m[0] === "." ? "" : { "<": "⟨", ">": "⟩" }[m[0]] || m[0]; };
  const at = (t) => { ws(); return s.startsWith(t, i); }, cmd = (w) => { ws(); return s.startsWith(`\\${w}`, i) && !/[a-zA-Z]/.test(s[i + w.length + 1] || ""); };
  const words = (t) => plainText(t);

  /** Signs until `stop` says so, each with what hangs on it */
  function many(v, stop) {
    const a = [];
    for (;;) {
      ws(); if (i >= s.length || stop()) break;
      if (s[i] === "}") { i++; continue; }
      const back = i, m = /^\\(over|atop|choose|displaystyle|bf|it|rm|sf|tt|cal|color)(?![a-zA-Z])/.exec(s.slice(i));
      if (m && /over|atop|choose/.test(m[1])) { i += m[0].length; const b = many(v, stop), f = { k: "frac", a: row(a.splice(0)), b, bar: m[1] === "over" }; a.push(m[1] === "choose" ? { k: "fence", l: "(", r: ")", a: f } : f); break; }
      if (m && FONTS[m[1]] != null) { i += m[0].length; a.push(many(FONTS[m[1]], stop)); break; }
      const n = atom(v);
      if (n) a.push(scripts(n, v)); else if (i === back) i++;
    }
    return row(a.filter(Boolean));
  }
  function scripts(n, v) {
    let up = null, dn = null, lim = n.cls === "big" ? !INTEGRAL.test(n.t) : !!n.under, ticks = 0;
    for (;;) {
      ws();
      if (cmd("limits")) { i += 7; lim = true; continue; }
      if (cmd("nolimits")) { i += 9; lim = false; continue; }
      if (s[i] === "'" || s[i] === "′") { ticks++; i++; continue; }
      if (s[i] === "^" && !up) { i++; up = arg(v); continue; }
      if (s[i] === "_" && !dn) { i++; dn = arg(v); continue; }
      break;
    }
    if (ticks) { const p = sign(["", "′", "″", "‴"][ticks] || "′".repeat(ticks)); up = up ? row([p, up]) : p; }
    return up || dn ? { k: "script", a: n, up, dn, lim: lim && (n.cls === "big" || n.cls === "op" || n.k === "over" || !!n.lim) } : n;
  }
  function atom(v) {
    ws(); const c = s[i];
    if (c == null || c === "&") return null;
    if (c === "{") { const n = sub(raw(), v); return n.k === "sign" && /^(?:punct|bin|rel|open|close)$/.test(n.cls) ? { ...n, cls: "ord" } : n; }
    if (c === "^" || c === "_") return row([]);                             // a script on nothing: \{\}^{14}C
    if (c === "\\") return command(v);
    const num = /^\d+(?:[.,]\d+)*/.exec(s.slice(i)); if (num) { i += num[0].length; return sign(num[0], "ord", v && v !== "i" ? v : "p"); }
    const ch = String.fromCodePoint(s.codePointAt(i)); i += ch.length;
    if (ASCII[ch]) { const [t, cls] = ASCII[ch]; return cls === "gap" ? { k: "gap", w: 0.25 } : sign(t, cls); }
    if (KIND[ch]) return sign(ch, KIND[ch], v);
    if (/[a-zA-Z]/.test(ch)) return sign(ch, "ord", v);
    return /\p{L}/u.test(ch) && !/[\u0370-\u03ff]/.test(ch) ? { k: "text", t: ch } : sign(ch, "ord", v);
  }
  function command(v) {
    const m = /^\\([a-zA-Z]+\*?|[\s\S]|$)/.exec(s.slice(i)), w = m[1].replace(/\*$/, ""); i += m[0].length;
    if (ORD[w] != null) return sign(ORD[w], "ord", v);
    if (BIN[w]) return sign(BIN[w], "bin"); if (REL[w]) return sign(REL[w], w === "colon" ? "punct" : "rel"); if (BIG[w]) return sign(BIG[w], "big");
    if (FN.has(w) && w !== "mod") return { k: "sign", t: { limsup: "lim sup", liminf: "lim inf", argmin: "arg min", argmax: "arg max", injlim: "inj lim", projlim: "proj lim" }[w] || w, cls: "op", v: "p", ...(UNDER.has(w) ? { under: 1 } : {}) };
    if (GAP[w] != null) return GAP[w] ? { k: "gap", w: GAP[w] } : null;
    if (FONTS[w] != null && !/^text/.test(w)) return arg(FONTS[w]);
    if (/^(?:text\w*|mbox|hbox|emph)$/.test(w)) { const t = words(raw()); return t ? { k: "text", t, ...(w === "textbf" ? { v: "b" } : /^(?:textit|emph)$/.test(w) ? { v: "i" } : w === "texttt" ? { v: "tt" } : {}) } : null; }
    if (w === "operatorname") { const lim = m[1].endsWith("*"); return { k: "sign", t: words(raw()).replace(/\\[,;: ]/g, " "), cls: "op", v: "p", ...(lim ? { under: 1 } : {}) }; }
    if (/^[dtc]?frac$/.test(w)) { const a = arg(v), b = arg(v); return { k: "frac", a, b, bar: true, ...(w === "dfrac" || w === "cfrac" ? { big: 1 } : {}) }; }
    if (w === "sfrac" || w === "nicefrac") { const a = arg(v), b = arg(v); return row([a, sign("/"), b]); }
    if (/^[dt]?binom$/.test(w)) { const a = arg(v), b = arg(v); return { k: "fence", l: "(", r: ")", a: { k: "frac", a, b, bar: false } }; }
    if (w === "genfrac") { const l = words(raw()), r = words(raw()), bar = words(raw()); raw(); const a = arg(v), b = arg(v), f = { k: "frac", a, b, bar: !/^0/.test(bar) }; return l || r ? { k: "fence", l, r, a: f } : f; }
    if (w === "sqrt") { const n = opt(); return { k: "root", a: arg(v), n: n ? sub(n, v) : null }; }
    if (OVER[w]) return scriptless({ k: "over", a: arg(v), c: OVER[w], wide: /^wide|^over/.test(w) ? 1 : 0, ...(w === "overbrace" ? { lim: 1 } : {}) });
    if (BELOW[w]) return scriptless({ k: "over", a: arg(v), c: BELOW[w], under: 1, wide: 1, ...(w === "underbrace" ? { lim: 1 } : {}) });
    if (w === "overset" || w === "stackrel" || w === "underset") { const x = arg(v), a = arg(v); return { k: "script", a, ...(w === "underset" ? { dn: x } : { up: x }), lim: true, cls: a.cls || "ord" }; }
    if (/^x(?:right|left|leftright|Right|Left|mapsto|hookright)?arrow$/.test(w) || w === "xmapsto") { const b = opt(), up = arg(v); return { k: "script", a: sign({ xleftarrow: "⟵", xRightarrow: "⟹", xLeftarrow: "⟸", xleftrightarrow: "⟷", xmapsto: "⟼" }[w] || "⟶", "rel"), up, ...(b ? { dn: sub(b, v) } : {}), lim: true, arrow: 1, cls: "rel" }; }
    if (w === "left") {
      const l = delim(), parts = []; let r = "";
      for (;;) { const p = many(v, () => cmd("right") || cmd("middle")); parts.push(p); if (cmd("middle")) { i += 7; parts.push({ k: "sign", t: delim(), cls: "rel", mid: 1 }); continue; } if (cmd("right")) { i += 6; r = delim(); } break; }
      return { k: "fence", l, r, a: row(parts) };
    }
    if (w === "right" || w === "middle") { delim(); return null; }
    const big = /^(big|Big|bigg|Bigg)(l|r|m)?$/.exec(w); if (big) { const t = delim(); return t ? { k: "sign", t, cls: { l: "open", r: "close", m: "rel" }[big[2]] || "ord", tall: { big: 1.2, Big: 1.8, bigg: 2.4, Bigg: 3 }[big[1]] } : null; }
    if (w === "begin") return grid(v);
    if (w === "end") { raw(); return null; }
    if (w === "substack") { const rows = lines(raw(), v); return { k: "grid", rows, al: ["c"], tight: 1 }; }
    if (w === "not") { const a = atom(v); return a && a.t && NOT[a.t] ? sign(NOT[a.t], "rel") : a; }
    if (w === "boxed" || w === "fbox" || w === "colorbox" || w === "fcolorbox") { if (/color/.test(w)) raw(); if (w === "fcolorbox") raw(); return { k: "box", a: arg(v) }; }
    if (/^[bx]?cancel$/.test(w) || w === "sout") return { k: "cut", a: arg(v) };
    if (w === "cancelto") { const to = arg(v), a = arg(v); return { k: "script", a: { k: "cut", a }, up: to }; }
    if (w === "textcolor" || w === "color") { opt(); raw(); ws(); return w === "textcolor" || s[i] === "{" ? arg(v) : null; }
    if (w === "ce" || w === "cee") return sub(chem(raw()), "p");
    if (w === "pu" || w === "SI" || w === "si" || w === "qty" || w === "unit" || w === "num") { const a = words(raw()); ws(); const b = (w === "SI" || w === "qty") && s[i] === "{" ? words(raw()) : ""; return { k: "text", t: [a, b].filter(Boolean).join("\u00a0") }; }
    if (w === "pmod") return row([{ k: "gap", w: 1 }, sign("("), sign("mod", "op", "p"), { k: "gap", w: 1 / 3 }, arg(v), sign(")")]);
    if (w === "bmod" || w === "mod") return row([{ k: "gap", w: 0.25 }, sign("mod", "ord", "p"), { k: "gap", w: 0.25 }]);
    if (/^(?:ph|hph|vph)antom$/.test(w)) { const a = arg(v); return w === "vphantom" ? null : { k: "gap", w: say(a).length * 0.45 }; }
    if (/^(?:hspace|vspace|kern|mkern|hskip|mskip|rule|raisebox|resizebox|scalebox)$/.test(w)) { const t = /^\s*\{/.test(s.slice(i)) ? raw() : (/^\s*-?[\d.]+\s*[a-z]{2}/.exec(s.slice(i)) || [""])[0]; if (t && !s.slice(i - t.length - 1).startsWith("{")) i += /^\s*\{/.test(s.slice(i)) ? 0 : t.length; const n = parseFloat(t); return w === "vspace" || !n ? null : { k: "gap", w: Math.max(-0.3, Math.min(3, /em|cm/.test(t) ? n : n / 14)) }; }
    if (w === "href" || w === "url") { raw(); return w === "href" ? { k: "text", t: words(raw()) } : null; }
    if (/^math(?:op|bin|rel|ord|open|close|punct|inner)$/.test(w)) { const a = arg(v); return w === "mathop" ? { ...a, cls: "op", under: 1 } : a; }
    if (NONE.has(w)) return null;
    if (DELIM[w]) return sign(DELIM[w], /^(?:l|\{|u?l)/.test(w) && w !== "lgroup" ? "open" : /^(?:r|\}|ur)/.test(w) ? "close" : "ord");
    if (w === "\\" || w === "cr" || w === "tabularnewline") { opt(); return { k: "gap", w: 1 }; }
    if (/^[%$#&_]$/.test(w)) return sign(w, "ord", "p");
    if (/^["'`^~=.uvHtcdbr]$/.test(w)) return arg(v);                       // an accent for plain text
    if (odd) odd.push(w);
    return { k: "text", t: w };
  }
  const scriptless = (n) => n;
  /** Rows at \\ and cells at &, not looking inside groups and inner tables */
  function lines(t, v) {
    const out = [[""]]; let d = 0, e = 0;
    for (let j = 0; j < t.length; j++) {
      const r = t.slice(j), b = /^\\(begin|end)\{/.exec(r);
      if (b) { e += b[1] === "begin" ? 1 : -1; out[out.length - 1][out[out.length - 1].length - 1] += b[0]; j += b[0].length - 1; d++; continue; }
      if (!d && !e && /^\\\\(?:\s*\[[^\]]*\])?/.test(r)) { const x = /^\\\\\*?(?:\s*\[-?[\d.]+\s*[a-z]*\])?/.exec(r)[0]; out.push([""]); j += x.length - 1; continue; }
      if (r[0] === "\\") { out[out.length - 1][out[out.length - 1].length - 1] += r.slice(0, 2); j++; continue; }
      if (r[0] === "{") d++; else if (r[0] === "}") d--;
      if (r[0] === "&" && !d && !e) out[out.length - 1].push(""); else out[out.length - 1][out[out.length - 1].length - 1] += r[0];
    }
    return out.map((r) => r.map((c) => c.replace(/\\(?:hline|midrule|toprule|bottomrule)(?![a-zA-Z])/g, ""))).filter((r, k, a) => r.some((c) => c.trim()) || (k && k < a.length - 1)).map((r) => r.map((c) => sub(c, v)));
  }
  function grid(v) {
    const name = raw().replace(/\*$/, ""), from = i; let d = 1, j = i;
    const re = /\\(begin|end)\{([a-zA-Z]+)\*?\}/g; re.lastIndex = i;
    for (let m; (m = re.exec(s));) { d += m[1] === "begin" ? 1 : -1; if (!d) { j = m.index; i = re.lastIndex; break; } }
    if (d) { j = s.length; i = s.length; }
    let t = s.slice(from, j), al = null;
    if (/^(?:array|tabular|alignat|alignedat|darray|subarray)$/.test(name)) { const m = /^\s*(?:\[[^\]]*\])?\s*\{((?:[^{}]|\{[^}]*\})*)\}/.exec(t); if (m) { t = t.slice(m[0].length); al = m[1].replace(/[|@!><]\s*(?:\{[^}]*\})?|\{[^}]*\}|\s/g, "").split("").filter((c) => /[lcr]/.test(c)); } }
    if (/^(?:equation|displaymath|math|gather|gathered|multline)$/.test(name) && !/\\\\/.test(t.replace(/\\begin\{[\s\S]*?\\end\{[^}]*\}/g, ""))) return sub(t, v);
    const rows = lines(t, v), n = Math.max(1, ...rows.map((r) => r.length)), l = { pmatrix: "(", bmatrix: "[", Bmatrix: "{", vmatrix: "|", Vmatrix: "‖", cases: "{", dcases: "{" }[name], r = { pmatrix: ")", bmatrix: "]", Bmatrix: "}", vmatrix: "|", Vmatrix: "‖", rcases: "}" }[name];
    const lined = /^(?:align|aligned|alignat|alignedat|split|eqnarray|flalign)$/.test(name), kase = /cases$/.test(name);
    return { k: "grid", rows, al: Array.from({ length: n }, (_, k) => (al && al.length ? al[k] || "c" : lined ? (k % 2 ? "l" : "r") : kase ? "l" : "c")), ...(l || r ? { l: l || "", r: r || "" } : {}), ...(lined ? { lined: 1 } : {}), ...(name === "smallmatrix" ? { tight: 1 } : {}) };
  }
  // a displayed equation of several lines without any environment
  if (show && /\\\\/.test(s) && !/\\begin/.test(s)) { const rows = lines(s, ""), n = Math.max(...rows.map((r) => r.length)); return { k: "grid", rows, al: Array.from({ length: n }, (_, k) => (n === 1 ? "c" : k % 2 ? "l" : "r")), ...(n > 1 ? { lined: 1 } : {}) }; }
  return many("", () => false);
}
/** The words of a \text{…}: its few marks undone */
const plainText = (t) => t.replace(/\$([^$]*)\$/g, "$1").replace(/\\(?:text\w*|mathrm|mathbf|emph|mbox)\{([^{}]*)\}/g, "$1").replace(/\\([%$#&_{}])/g, "$1").replace(/\\[,;: ]|~/g, " ").replace(/\\([a-zA-Z]+)\s?/g, (m, w) => ORD[w] ?? BIN[w] ?? REL[w] ?? "").replace(/[{}]/g, "").replace(/\s+/g, " ");

// ------------------------------------------------------------ as plain signs: x² + y² = z²
const UP = pairs("0 ⁰ 1 ¹ 2 ² 3 ³ 4 ⁴ 5 ⁵ 6 ⁶ 7 ⁷ 8 ⁸ 9 ⁹ + ⁺ − ⁻ - ⁻ = ⁼ ( ⁽ ) ⁾ n ⁿ i ⁱ a ᵃ b ᵇ c ᶜ d ᵈ e ᵉ f ᶠ g ᵍ h ʰ j ʲ k ᵏ l ˡ m ᵐ o ᵒ p ᵖ r ʳ s ˢ t ᵗ u ᵘ v ᵛ w ʷ x ˣ y ʸ z ᶻ T ᵀ ′ ′ ″ ″ ∗ * * * ° ° ∘ °"), DN = pairs("0 ₀ 1 ₁ 2 ₂ 3 ₃ 4 ₄ 5 ₅ 6 ₆ 7 ₇ 8 ₈ 9 ₉ + ₊ − ₋ - ₋ = ₌ ( ₍ ) ₎ a ₐ e ₑ h ₕ i ᵢ j ⱼ k ₖ l ₗ m ₘ n ₙ o ₒ p ₚ r ᵣ s ₛ t ₜ u ᵤ v ᵥ x ₓ");
const BB = pairs("R ℝ N ℕ Z ℤ Q ℚ C ℂ P ℙ H ℍ E 𝔼 F 𝔽 1 𝟙");
const small = (t, m, mark) => { const c = [...t]; return c.length && c.every((x) => m[x]) ? c.map((x) => m[x]).join("") : c.length === 1 ? `${mark}${t}` : `${mark}(${t})`; };
const one = (t) => (/^[\p{L}\p{N}\p{M}.,′″²³¹⁰-⁹₀-₉ₐ-ₜ∞ℏ∂Δ]+$/u.test(t) || /^[\p{L}\p{N}]+\([^()]*\)$/u.test(t) || /^[(|⌊⌈‖√][^()]*[)|⌋⌉‖]?$/.test(t) ? t : `(${t})`);
export function say(n) {
  if (!n) return "";
  if (typeof n === "string") return say(read(n));
  switch (n.k) {
    case "row": return n.a.map((x, k) => { const t = say(x), p = n.a[k - 1], unary = x.cls === "bin" && (!p || /^(?:bin|rel|open|punct|op)$/.test(p.cls || "")); return p && p.k === "frac" && /^[\p{L}\p{N}(√]/u.test(t) ? ` ${t}` : x.cls === "rel" || (x.cls === "bin" && !unary) ? ` ${t} ` : x.cls === "punct" ? `${t} ` : (x.cls === "op" || (x.a && x.a.cls === "op")) ? `${k && !/[\s(]$/.test(say(p)) ? " " : ""}${t}${n.a[k + 1] && !/^[(\s]/.test(say(n.a[k + 1])) ? " " : ""}` : t; }).join("").replace(/ {2,}/g, " ").trim();
    case "sign": return n.v === "bb" ? [...n.t].map((c) => BB[c] || c).join("") : n.t;
    case "text": return n.t; case "gap": return n.w > 0.2 ? " " : ""; case "box": case "cut": return say(n.a);
    case "frac": return n.bar ? `${one(say(n.a))}/${one(say(n.b))}` : `${say(n.a)} over ${say(n.b)}`;
    case "root": { const d = n.n ? say(n.n) : ""; return `${{ 3: "∛", 4: "∜" }[d] || (d ? `${small(d, UP, "")}√` : "√")}${/^[\p{L}\p{N}]$|^\d+$/u.test(say(n.a)) ? say(n.a) : `(${say(n.a)})`}`; }
    case "script": {
      const a = say(n.a), tight = (x) => say(x).replace(LOOSE, "");
      if (n.arrow) return ` ${{ "⟶": "→", "⟵": "←" }[n.a.t] || n.a.t}[${[n.up, n.dn].filter(Boolean).map(say).join(", ")}] `;
      if (n.a.k === "over" && /[⏞⏟⎴⎵]/.test(n.a.c)) return `${a} (${say(n.up || n.dn)})`;
      return `${a}${n.dn ? small(tight(n.dn), DN, "_") : ""}${n.up ? small(tight(n.up), UP, "^") : ""}${n.a.cls === "big" ? " " : ""}`;
    }
    case "over": { const a = say(n.a); return /[\u0300-\u036f\u20d0-\u20ff]/.test(n.c) && [...a].length === 1 ? `${a}${n.c}`.normalize("NFC") : a; }
    case "fence": return `${n.l}${n.a.k === "frac" && !n.a.bar ? `${say(n.a.a)} choose ${say(n.a.b)}` : say(n.a)}${n.r}`;
    case "grid": return `${n.l ?? ""}${n.rows.map((r) => r.map(say).join(n.lined ? " " : ", ").trim()).join("; ")}${n.r ?? ""}`;
    default: return "";
  }
}

// ------------------------------------------------------------ as Word's own equations (they can be changed there)
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
const STY = { "": "", i: "", p: '<m:sty m:val="p"/>', b: '<m:sty m:val="b"/>', bi: '<m:sty m:val="bi"/>', bb: '<m:scr m:val="double-struck"/><m:sty m:val="p"/>', cal: '<m:scr m:val="script"/><m:sty m:val="p"/>', frak: '<m:scr m:val="fraktur"/><m:sty m:val="p"/>', sf: '<m:scr m:val="sans-serif"/><m:sty m:val="p"/>', tt: '<m:scr m:val="monospace"/><m:sty m:val="p"/>' };
const FACE = (v) => `<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>${/b/.test(v) && v !== "bb" ? "<w:b/>" : ""}${v === "" || v === "i" || v === "bi" ? "<w:i/>" : ""}</w:rPr>`;
const mr = (t, v = "p") => `<m:r><m:rPr>${STY[v] ?? ""}</m:rPr>${FACE(v)}<m:t xml:space="preserve">${xml(t)}</m:t></m:r>`;
const words = (t, v = "") => `<m:r><m:rPr><m:nor/></m:rPr><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>${v === "b" ? "<w:b/>" : v === "i" ? "<w:i/>" : ""}</w:rPr><m:t xml:space="preserve">${xml(t)}</m:t></m:r>`;
const e = (n, tag = "e") => `<m:${tag}>${omml(n) || mr("\u200b")}</m:${tag}>`;
const letterish = (n) => n.k === "sign" && n.cls === "ord" && /^\p{L}+$/u.test(n.t);
export function omml(n) {
  if (!n) return "";
  switch (n.k) {
    case "row": {                                                          // a sum or an integral takes what follows it, up to the next sign of its own
      let out = "";
      for (let k = 0; k < n.a.length; k++) {
        const x = n.a[k], core = x.k === "script" ? x.a : x;
        if (core.cls === "big") {
          let j = k + 1; while (j < n.a.length && !/^(?:rel|punct|close)$/.test(n.a[j].cls || "") && !(n.a[j].cls === "bin" && !/[⋅×∗]/.test(n.a[j].t) && !INTEGRAL.test(core.t)) && !(j > k + 1 && INTEGRAL.test((n.a[j].a || n.a[j]).t || ""))) j++;
          const body = n.a.slice(k + 1, j).filter((y) => y.k !== "gap" || y.w > 0);
          if (body.length) { out += `<m:nary><m:naryPr><m:chr m:val="${core.t}"/><m:limLoc m:val="${x.lim ? "undOvr" : "subSup"}"/>${x.dn ? "" : '<m:subHide m:val="1"/>'}${x.up ? "" : '<m:supHide m:val="1"/>'}</m:naryPr>${x.dn ? e(x.dn, "sub") : "<m:sub/>"}${x.up ? e(x.up, "sup") : "<m:sup/>"}${e({ k: "row", a: body })}</m:nary>`; k = j - 1; continue; }
        }
        out += omml(x);
      }
      return out;
    }
    case "sign": return n.cls === "op" ? mr(n.t, "p") : letterish(n) ? mr(n.t, n.v || "") : mr(n.t, n.v && n.v !== "i" ? n.v : /[\u0370-\u03ff]/.test(n.t) ? "" : "p");
    case "text": return words(n.t, n.v); case "gap": return n.w > 0.05 ? words(n.w >= 1 ? "\u2003".repeat(Math.round(n.w)) : n.w >= 0.4 ? "\u2002" : n.w > 0.2 ? "\u2005" : "\u2009") : "";
    case "frac": return `<m:f><m:fPr><m:type m:val="${n.bar ? "bar" : "noBar"}"/></m:fPr>${e(n.a, "num")}${e(n.b, "den")}</m:f>`;
    case "root": return `<m:rad><m:radPr>${n.n ? "" : '<m:degHide m:val="1"/>'}</m:radPr>${n.n ? e(n.n, "deg") : "<m:deg/>"}${e(n.a)}</m:rad>`;
    case "script": {
      if (n.lim) { let a = omml(n.a); if (n.dn) a = `<m:limLow><m:e>${a}</m:e>${e(n.dn, "lim")}</m:limLow>`; if (n.up) a = `<m:limUpp><m:e>${a}</m:e>${e(n.up, "lim")}</m:limUpp>`; return a; }
      return n.up && n.dn ? `<m:sSubSup>${e(n.a)}${e(n.dn, "sub")}${e(n.up, "sup")}</m:sSubSup>` : n.up ? `<m:sSup>${e(n.a)}${e(n.up, "sup")}</m:sSup>` : `<m:sSub>${e(n.a)}${e(n.dn, "sub")}</m:sSub>`;
    }
    case "over": {
      if (n.c === "‾" || n.c === "_") return `<m:bar><m:barPr><m:pos m:val="${n.under ? "bot" : "top"}"/></m:barPr>${e(n.a)}</m:bar>`;
      if (/[⏞⏟⎴⎵⏜⏝]/.test(n.c)) return `<m:groupChr><m:groupChrPr><m:chr m:val="${n.c}"/><m:pos m:val="${n.under ? "bot" : "top"}"/><m:vertJc m:val="${n.under ? "top" : "bot"}"/></m:groupChrPr>${e(n.a)}</m:groupChr>`;
      return `<m:acc><m:accPr><m:chr m:val="${n.c}"/></m:accPr>${e(n.a)}</m:acc>`;
    }
    case "fence": { const mid = n.a.k === "row" && n.a.a.some((x) => x.mid), parts = mid ? n.a.a.reduce((p, x) => (x.mid ? [...p, []] : [...p.slice(0, -1), [...p[p.length - 1], x]]), [[]]) : [[n.a]]; return `<m:d><m:dPr><m:begChr m:val="${xml(n.l)}"/>${mid ? `<m:sepChr m:val="${xml(n.a.a.find((x) => x.mid).t)}"/>` : ""}<m:endChr m:val="${xml(n.r)}"/></m:dPr>${parts.map((p) => e({ k: "row", a: p })).join("")}</m:d>`; }
    case "grid": {
      const cols = n.al.length, m = `<m:m><m:mPr>${n.lined ? '<m:cGpRule m:val="3"/><m:cGp m:val="0"/>' : ""}<m:mcs>${n.al.map((a) => `<m:mc><m:mcPr><m:count m:val="1"/><m:mcJc m:val="${{ l: "left", r: "right" }[a] || "center"}"/></m:mcPr></m:mc>`).join("")}</m:mcs></m:mPr>${n.rows.map((r) => `<m:mr>${Array.from({ length: cols }, (_, k) => e(n.lined && r[k] && r[k].a && r[k].a[0] && /^(?:rel|bin)$/.test(r[k].a[0].cls || "") ? { k: "row", a: [{ k: "text", t: "\u2005" }, ...r[k].a] } : r[k])).join("")}</m:mr>`).join("")}</m:m>`;
      return n.l != null || n.r != null ? `<m:d><m:dPr><m:begChr m:val="${xml(n.l || "")}"/><m:endChr m:val="${xml(n.r || "")}"/></m:dPr><m:e>${m}</m:e></m:d>` : m;
    }
    case "box": return `<m:borderBox>${e(n.a)}</m:borderBox>`;
    case "cut": return `<m:borderBox><m:borderBoxPr><m:hideTop m:val="1"/><m:hideBot m:val="1"/><m:hideLeft m:val="1"/><m:hideRight m:val="1"/><m:strikeBLTR m:val="1"/></m:borderBoxPr>${e(n.a)}</m:borderBox>`;
    default: return "";
  }
}
