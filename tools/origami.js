// Nine folded paper animals (and things), drawn with lines like every picture of this site (25 December 2026). Flat faces, one to three shades of one
// sheet. For the canvas of Goldie's bowl: fold(c, kind, paper, size), round the point 0 0; for a button: svgOf(kind, paper).
import { T } from "../assets/words.js";
const INK = "#170d15";
export const PAPER = [["#ffb9a6", "#ff8070", "#d8504b"], ["#ffe699", "#ffc64f", "#dd9122"], ["#ffcbe0", "#ff93bf", "#d25a92"], ["#c3f5df", "#69d2ad", "#2d9b7d"], ["#c6e6ff", "#7bbcf7", "#4381d2"], ["#e0d1ff", "#ae90f4", "#7757c9"], ["#fffaf0", "#f4e0c5", "#d0af89"]];
const STEM = ["#8fdc8a", "#4fb566", "#2f8a5c"];

const star = () => { const out = [], p = (i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .43 : .98; return [r * Math.cos(a), r * Math.sin(a) + .04]; }; for (let i = 0; i < 10; i++) out.push([i % 2 ? 2 : i % 4 ? 1 : 0, [0, .04], p(i), p(i + 1)]); return out; };
const twice = (faces) => faces.flatMap(([s, ...p]) => [[s, ...p], [Math.min(2, s + 1), ...p.map(([x, y]) => [-x, y])]]);          // the other half, a shade darker
/** faces: [shade, point, point, …]; "stem" faces are green; eyes: [x, y, r] */
const FOLDS = [
  { f: [[2, [-.98, -.14], [-.45, .14], [.45, .14], [.98, -.14], [0, .02]], ...[[0, [-.45, .14], [0, -.78], [0, .14]], [1, [0, .14], [0, -.78], [.45, .14]]], [0, [-.98, -.14], [-.45, .14], [0, .14], [0, .64], [-.55, .64]], [1, [.98, -.14], [.45, .14], [0, .14], [0, .64], [.55, .64]]] },          // boat
  { f: [[2, [-.12, .16], [-.98, -.62], [-.34, .34]], [1, [.1, .2], [.7, -.66], [.34, .3]], [2, [.7, -.66], [.99, -.34], [.58, -.48]], [1, [-.14, .14], [.3, -.96], [.36, .2]], [0, [-.38, .16], [-.36, -.9], [.24, .18]], [0, [-.4, .16], [0, .68], [0, .18]], [1, [0, .18], [0, .68], [.38, .2]]] },          // crane
  { f: star() },
  { f: [[0, [0, -.36], [-.44, -.76], [-.94, -.44], [-.94, .02], [0, .24]], [1, [-.94, .02], [0, .86], [0, .24]], [1, [0, -.36], [.44, -.76], [.94, -.44], [.94, .02], [0, .24]], [2, [.94, .02], [0, .86], [0, .24]]] },          // heart
  { f: [...twice([[0, [0, -.12], [-.92, -.8], [-1, -.06]], [1, [0, -.12], [-1, -.06], [-.3, .24]], [1, [0, .04], [-.76, .3], [-.44, .84]]]), [2, [-.07, -.46], [.07, -.46], [.05, .54], [-.05, .54]]] },          // butterfly
  { f: [[0, [-1, -.1], [1, -.62], [-.22, .22]], [2, [-.22, .22], [1, -.62], [-.12, .74]], [1, [.1, .4], [1, -.62], [.52, .72]]] },          // plane
  { f: [[0, [-.98, .2], [-.6, -.38], [.12, -.46], [0, .12]], [1, [0, .12], [.12, -.46], [.66, .06]], [2, [-.98, .2], [0, .12], [.66, .06], [.32, .46], [-.54, .5]], [0, [.66, .06], [.56, -.5], [.84, -.24]], [1, [.66, .06], [1, -.42], [.84, -.24]]], eyes: [[-.56, .02, .07]] },          // whale
  { f: [["stem1", [-.055, .08], [.055, .08], [.055, .92], [-.055, .92]], ["stem0", [.05, .86], [.54, .16], [.4, .74]], ["stem2", [-.05, .9], [-.5, .3], [-.36, .82]], [2, [0, -.96], [.3, -.6], [0, -.3], [-.3, -.6]], [0, [-.52, -.88], [0, -.36], [0, .14], [-.46, -.02]], [1, [.52, -.88], [0, -.36], [0, .14], [.46, -.02]]] },          // tulip
  { f: twice([[1, [-.78, -.22], [-.8, -.94], [-.3, -.46]], [0, [0, -.46], [-.3, -.46], [-.78, -.22], [-.52, .5], [0, .82]]]), eyes: [[-.32, .02, .085], [.32, .02, .085]], nose: [[0, .24], [-.09, .13], [.09, .13]] },          // cat
];
export const KINDS = FOLDS.length;
/** as Goldie names them: "Look, a paper boat!" */
export const NAMES = [T("a paper boat"), T("a paper crane"), T("a paper star"), T("a paper heart"), T("a paper butterfly"), T("a paper plane"), T("a paper whale"), T("a paper tulip"), T("a paper cat")];
const shade = (s, paper) => (typeof s === "string" ? STEM[+s[s.length - 1]] : PAPER[paper % PAPER.length][s]);

export function fold(c, kind, paper, size, line = .085) {
  const x = FOLDS[kind % KINDS]; c.save(); c.scale(size, size); c.lineJoin = c.lineCap = "round"; c.strokeStyle = INK;
  const path = (p) => { c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); };
  c.lineWidth = line * 2; for (const [, ...p] of x.f) { path(p); c.stroke(); }          // the outline round the whole, then the faces with thin folds
  for (const [s, ...p] of x.f) { path(p); c.fillStyle = shade(s, paper); c.fill(); c.lineWidth = line * .55; c.stroke(); }
  c.fillStyle = INK; for (const [a, b, r] of x.eyes || []) { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); } if (x.nose) { path(x.nose); c.fill(); } c.restore();
}
export function svgOf(kind, paper) {
  const x = FOLDS[kind % KINDS], pts = (p) => p.map(([a, b]) => `${+a.toFixed(3)},${+b.toFixed(3)}`).join(" ");
  return `<svg viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true" stroke="${INK}" stroke-linejoin="round"><g stroke-width=".18">${x.f.map(([, ...p]) => `<polygon points="${pts(p)}"/>`).join("")}</g><g stroke-width=".05">${x.f.map(([s, ...p]) => `<polygon points="${pts(p)}" fill="${shade(s, paper)}"/>`).join("")}</g><g fill="${INK}" stroke="none">${(x.eyes || []).map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join("")}${x.nose ? `<polygon points="${pts(x.nose)}"/>` : ""}</g></svg>`;
}
