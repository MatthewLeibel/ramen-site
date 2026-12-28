// The bread of 6 January, drawn in code so that every slice can really be cut out: rosca (Mexico), roscon (Spain), galette (France), king (New Orleans).
// Pure functions that give back SVG text: they run in the page (king.js) and in Node (the picture for WhatsApp, the tests). 28 December 2026.
//   cake(kind, n) → { box, defs, plate, slices: [{ i, mid, z, out: [x, y], svg, spot: [x, y] }] }      z: draw small ones first, spot: where a name fits in the gap
//   piece(kind, n, i) → one slice alone, seen from the front, for the big moment            FIND[what] → what was inside
const INK = "#170d15", TAU = Math.PI * 2, K = .64;                                // K: how far we look down on the table
const f = (x) => String(Math.round(x * 10) / 10), pts = (list) => list.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("");
/** the same bread looks the same for everybody: chance with a seed */
const dice = (seed) => { let t = seed * 2654435761 >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

const FORM = {
  rosca: { R: 236, r: 100, wide: 1.13, tall: 46, dome: 30, wave: .012, crust: ["#8f4617", "#c8772c", "#eba548", "#ffd083", "#efab50", "#c4722a", "#8f4617"] },
  roscon: { R: 236, r: 92, wide: 1.06, tall: 48, dome: 32, wave: .014, crust: ["#96501d", "#cc8136", "#efb05a", "#ffdc99", "#f3b660", "#cb7d33", "#96501d"] },
  king: { R: 236, r: 100, wide: 1.13, tall: 46, dome: 30, wave: .012, crust: ["#8a4a1e", "#c07a36", "#e2a556", "#f5cd8a", "#e6ab5c", "#bd7532", "#8a4a1e"] },
  galette: { R: 236, r: 0, wide: 1.1, tall: 30, dome: 26, wave: .008, crust: ["#ffd58a", "#f9c56e", "#f3b355", "#eba445", "#dd8f36", "#c37327", "#94521b"] },
};
export const BREADS = Object.keys(FORM);
const edge = (F, r, a) => r * (r > F.r + 1 ? 1 + F.wave * Math.sin(5 * a + 1) + F.wave * .7 * Math.sin(11 * a + 2.2) : 1 + F.wave * 1.5 * Math.sin(4 * a));
/** a place on the bread: how far out, which way; up: on its round top, or on the table */
const at = (F, r, a, up = 1) => { const q = edge(F, r, a), m = F.r ? (F.R + F.r) / 2 : 0, h = F.r ? (F.R - F.r) / 2 : F.R; return [Math.cos(a) * q * F.wide, Math.sin(a) * q * K - (up ? F.dome * Math.max(0, 1 - ((r - m) / h) ** 2) : 0)]; };
const low = (F, r, a) => { const [x, y] = at(F, r, a, 0); return [x, y + F.tall]; };
const steps = (a, z, d = .045) => { const n = Math.max(2, Math.ceil(Math.abs(z - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (z - a) * i / n); };
const arc = (F, r, a, z, up = 1) => steps(a, z).map((t) => at(F, r, t, up));
const ray = (F, a, from, to) => steps(from, to, 16).slice(1, -1).map((r) => at(F, r, a));                          // over the round top, not straight through it
const shape = (F, r0, r1, a, z) => `${pts([...arc(F, r1, a, z), ...ray(F, z, r1, r0), ...arc(F, r0, z, a), ...ray(F, a, r0, r1)])}Z`;

// ------------------------------------------------------------------ what lies on it
const line = (d, w, c, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
/** a strip of candied fruit, flat, from the inside to the outside */
function strip(F, a, r0, r1, h, c, light, dark) {
  const sh = Math.cos(a) > 0 ? -1 : 1;
  return `<path d="${shape(F, r0, r1, a - h, a + h)}" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + line(pts(steps(r0 + 7, r1 - 7, 14).map((r) => at(F, r, a - sh * h * .55))), 4, dark, ' opacity=".6"') + line(pts(steps(r0 + 9, r1 - 16, 14).map((r) => at(F, r, a + sh * h * .5))), 4, light, ' opacity=".9"');
}
/** a patch of sugar paste, with the grooves of a shell */
function paste(F, a, z, r0, r1, c, dark) {
  let s = `<path d="${shape(F, r0, r1, a, z)}" fill="${c}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>`; const n = Math.max(2, Math.round((z - a) / .075));
  for (let i = 1; i < n; i++) { const t = a + (z - a) * i / n; s += line(pts(steps(r0 + 9, r1 - 9, 16).map((r) => at(F, r, t + .03 * Math.sin((r - r0) / (r1 - r0) * Math.PI)))), 3, dark, ' opacity=".8"'); }
  return s;
}
const cherry = (F, r, a, s = 13, c = "#d5213f") => { const [x, y] = at(F, r, a); return `<ellipse cx="${f(x)}" cy="${f(y + s * .5)}" rx="${f(s * 1.05)}" ry="${f(s * .5)}" fill="#6b2d0c" opacity=".45"/><circle cx="${f(x)}" cy="${f(y - s * .28)}" r="${f(s)}" fill="${c}" stroke="${INK}" stroke-width="3.4"/><path d="M${f(x - s * .5)} ${f(y - s * .55)}q${f(s * .16)} ${f(-s * .36)} ${f(s * .5)} ${f(-s * .36)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`; };
/** a slice of candied orange */
function orange(F, r, a, s = 25) {
  const [x, y] = at(F, r, a); let t = `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${s}" ry="${f(s * .74)}" fill="#f28a1d" stroke="${INK}" stroke-width="3.4"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * .78)}" ry="${f(s * .56)}" fill="#ffc15c"/>`;
  for (let i = 0; i < 7; i++) { const q = a + i / 7 * TAU; t += `<path d="M${f(x)} ${f(y)}L${f(x + Math.cos(q) * s * .74)} ${f(y + Math.sin(q) * s * .53)}" stroke="#fff0c9" stroke-width="2.6" stroke-linecap="round"/>`; } return t;
}
const grains = (F, d, a, z, n, c = "#fff", r0 = .16, r1 = .84, s = 2.1) => Array.from({ length: n }, () => { const [x, y] = at(F, F.r + (F.R - F.r) * (r0 + d() * (r1 - r0)), a + (z - a) * (.06 + d() * .88)), k = s * (.7 + d() * .7); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(k)}" fill="${c}"/>`; }).join("");

const TOP = {
  /** Mexico: strips of red, green and orange, sugar paste in between */
  rosca(F, d, a, z, k0) {
    let s = grains(F, d, a, z, Math.round((z - a) * 22), "#fff6e0"); const n = Math.max(1, Math.round((z - a) / .3)), w = (z - a) / n, C = [["#e23a48", "#ffb3b4", "#a81c30"], ["#3fa35b", "#b6ecc0", "#1f7040"], ["#f5951f", "#ffe3b0", "#c4640c"]];
    for (let i = 0; i < n; i++) { const m = a + w * (i + .5), k = k0 + i; if (k % 2) { const h = Math.min(.125, w * .37); s += paste(F, m - h, m + h, F.r + 22, F.R - 20, k % 4 === 1 ? "#fff0cf" : "#ffc4c9", k % 4 === 1 ? "#dba75c" : "#de7f8a"); } else s += strip(F, m, F.r + 19, F.R - 18, Math.min(.075, w * .27), ...C[(k / 2) % 3]); }
    return s;
  },
  /** Spain: orange, cherries, green angelica, almonds and lumps of sugar */
  roscon(F, d, a, z, k0) {
    let s = grains(F, d, a, z, Math.round((z - a) * 34), "#fff", .1, .9, 3); const n = Math.max(1, Math.round((z - a) / .27)), w = (z - a) / n, mid = (F.R + F.r) / 2;
    for (let i = 0; i < n; i++) {
      const m = a + w * (i + .5), k = (k0 + i) % 4, small = Math.min(1, w / .24);
      if (k === 0) s += orange(F, mid + 4, m, 27 * small); else if (k === 1) s += cherry(F, mid + 34, m - w * .1, 13 * small) + cherry(F, mid - 30, m + w * .14, 12 * small, "#3fa35b"); else if (k === 2) s += strip(F, m, mid - 42, mid + 44, .06 * small, "#3fa35b", "#b6ecc0", "#1f7040"); else s += cherry(F, mid - 6, m, 15 * small);
      for (let j = 0; j < 2; j++) { const [x, y] = at(F, F.r + (F.R - F.r) * (.16 + d() * .68), a + w * (i + (j ? .96 : .06))); if (i || j) s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="10" ry="4.6" transform="rotate(${Math.round(d() * 180)} ${f(x)} ${f(y)})" fill="#ffe9c0" stroke="#8a4a1e" stroke-width="2.4"/>`; }
    }
    return s;
  },
  /** New Orleans: sugar in purple, green and gold */
  king(F, d, a, z, k0) {
    let s = ""; const n = Math.max(1, Math.round((z - a) / .34)), w = (z - a) / n, C = [["#7c3fb8", "#a874db", "#5b2a8f"], ["#2f9e5a", "#6fd092", "#1c7540"], ["#f4b62e", "#ffdd86", "#cf8d10"]];
    s += `<path d="${shape(F, F.r + 15, F.R - 13, a, z)}" fill="#fffaf0" stroke="${INK}" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) { const m = a + w * (i + .5), [c, l, q] = C[(k0 + i) % 3], h = w * .47; s += `<path d="${shape(F, F.r + 22, F.R - 21, m - h, m + h)}" fill="${c}"/>` + grains(F, d, m - h, m + h, Math.round(h * 90), l, .2, .8, 2.3) + grains(F, d, m - h, m + h, Math.round(h * 50), q, .2, .8, 2.1) + grains(F, d, m - h, m + h, Math.round(h * 26), "#fff", .2, .8, 1.7); }
    return s;
  },
  /** France: puff pastry, with the sun scored into it */
  galette(F, d, a, z) {
    let s = ""; const all = 26, turn = .95, lies = (t) => { const q = ((t - a) % TAU + TAU) % TAU; return q <= z - a; };
    for (let i = 0; i < all; i++) {
      let run = []; const put = () => { if (run.length > 1) s += line(pts(run), 5, "#a35a1c", ' opacity=".85"') + line(pts(run.map(([x, y]) => [x - 3, y - 3.2])), 2, "#ffe7b0", ' opacity=".7"'); run = []; };
      for (const r of steps(10, F.R - 17, 9)) { const t = i / all * TAU + turn * (r / F.R) ** 1.25; if (lies(t)) run.push(at(F, r, t)); else put(); } put();
    }
    return s + `<path d="${pts(arc(F, F.R - 14, a, z))}" fill="none" stroke="#a35a1c" stroke-width="4" opacity=".6"/>`;
  },
};

// ------------------------------------------------------------------ one slice, with its walls
const side = (F, a) => { const rr = steps(F.r + (F.r ? 0 : 1), F.R, 16), top = rr.map((r) => at(F, r, a)); return `${pts([...top, ...rr.map((r) => low(F, r, a)).reverse()])}Z`; };
function slice(kind, d, a, z, k0, id) {
  const F = FORM[kind], g = (n) => `url(#${id}${n})`, out = arc(F, F.R, a, z, 0), under = steps(z, a).map((t) => low(F, F.R, t)); let s = "";
  if (F.r) s += `<path d="${pts([...arc(F, F.r, a, z, 0), ...steps(z, a).map((t) => low(F, F.r, t))])}Z" fill="#8d4a1a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<path d="${pts([...out, ...under])}Z" fill="${g("w")}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
  for (const t of [a, z]) {                                                                                        // the crumb, seen where it is cut
    if ((t === z ? Math.cos(t) : -Math.cos(t)) < .02) continue;                                                      // this side looks away from us
    s += `<path d="${side(F, t)}" fill="${kind === "galette" ? "#ffe0a0" : "#ffe6b3"}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
    const c = dice(Math.round(t * 1000) + 7), rr = steps(F.r + (F.R - F.r) * .1, F.r + (F.R - F.r) * .9, 11);
    if (kind === "galette") s += line(pts(steps(20, F.R - 16, 14).map((r) => { const [x, y] = low(F, r, t); return [x, y - F.tall * .5 - 3]; })), 8, "#e8b64a") + line(pts(steps(20, F.R - 16, 14).map((r) => { const [x, y] = low(F, r, t); return [x, y - F.tall * .5 - 5]; })), 2.4, "#fff3cf");
    else s += rr.map((r) => { const [x, y] = low(F, r, t); return `<circle cx="${f(x + c() * 4)}" cy="${f(y - 9 - c() * (F.tall - 16))}" r="${f(1.6 + c() * 2.6)}" fill="#e9bd78"/>`; }).join("");
  }
  const top = shape(F, F.r + .01, F.R, a, z);
  s += `<path d="${top}" fill="${g("c")}"/><path d="${top}" fill="${g("l")}"/>`;
  s += line(pts(arc(F, F.R, a, z)), 5, INK) + (F.r ? line(pts(arc(F, F.r, a, z)), 5, INK) : "");
  for (const t of [a, z]) s += line(pts(steps(F.r + 2, F.R - 2, 16).map((r) => at(F, r, t))), 3, "#6e3410", ' opacity=".7"');
  return s + TOP[kind](F, d, a + .012, z - .012, k0);
}
function paints(kind, id) {
  const F = FORM[kind], R = F.R * 1.02, q = F.r / R, stop = F.crust.map((c, i) => `<stop offset="${f((q + (1 - q) * i / (F.crust.length - 1)) * 100)}%" stop-color="${c}"/>`).join("");
  return `<radialGradient id="${id}c" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${f(R)}" gradientTransform="translate(0 ${f(-F.dome * .5)}) scale(${F.wide} ${K})">${stop}</radialGradient>`
    + `<linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="-180" y1="-170" x2="150" y2="170"><stop offset="0" stop-color="#fff4cf" stop-opacity=".5"/><stop offset=".45" stop-color="#fff4cf" stop-opacity="0"/><stop offset="1" stop-color="#5a2408" stop-opacity=".34"/></linearGradient>`
    + `<linearGradient id="${id}w" gradientUnits="userSpaceOnUse" x1="0" y1="${f(F.R * K * .2)}" x2="0" y2="${f(F.R * K + F.tall)}"><stop offset="0" stop-color="#a65a20"/><stop offset=".7" stop-color="#c47a33"/><stop offset="1" stop-color="#7d3d12"/></linearGradient>`;
}

/** the whole bread in n slices. The first cut lies behind, a little to the right, so that no cut stands straight */
export function cake(kind, n, id = "kc") {
  const F = FORM[kind], from = -Math.PI / 2 + .12, step = TAU / n, slices = [], mid = F.r ? (F.R + F.r) / 2 : F.R * .62, per = Math.max(1, Math.round(step / (kind === "rosca" ? .3 : kind === "roscon" ? .27 : .34)));
  for (let i = 0; i < n; i++) {
    const a = from + i * step, z = a + step, m = a + step / 2, d = dice(i * 31 + 5);
    slices.push({ i, mid: m, a, z, svg: slice(kind, d, a, z, i * per, id), out: [Math.cos(m) * 74 * F.wide, Math.sin(m) * 74 * K], spot: [Math.cos(m) * mid * F.wide, Math.sin(m) * mid * K + F.tall], order: Math.sin(m) });
  }
  slices.slice().sort((x, y) => x.order - y.order).forEach((x, z) => { x.z = z; });
  const rx = F.R * F.wide + 46, ry = F.R * K + 34, cy = F.tall - 4, lace = Array.from({ length: 44 }, (_, i) => { const t = i / 44 * TAU; return `<ellipse cx="${f(Math.cos(t) * (rx - 12))}" cy="${f(cy + Math.sin(t) * (ry - 9))}" rx="17" ry="12"/>`; }).join("");
  const plate = `<ellipse cx="6" cy="${f(cy + 26)}" rx="${f(rx + 14)}" ry="${f(ry + 10)}" fill="#0b0618" opacity=".42"/><g fill="#fff3e2" stroke="${INK}" stroke-width="9">${lace}</g><g fill="#fff3e2">${lace}</g><ellipse cx="0" cy="${f(cy)}" rx="${f(rx - 12)}" ry="${f(ry - 9)}" fill="#fff3e2"/><ellipse cx="0" cy="${f(cy)}" rx="${f(rx - 30)}" ry="${f(ry - 23)}" fill="none" stroke="#f0912f" stroke-width="4" opacity=".55"/>`
    + `<ellipse cx="4" cy="${f(F.tall + 8)}" rx="${f(F.R * F.wide + 6)}" ry="${f(F.R * K + 5)}" fill="#c9a27a" opacity=".45"/>`;
  return { box: [f(-rx - 26), f(-F.R * K - F.dome - 34), f(rx * 2 + 52), f(F.R * K * 2 + F.dome + F.tall + 96)].join(" "), defs: paints(kind, id), plate, slices };
}
/** one slice alone, its crumb to the front; at: the middle of the crumb, there it hides */
export function piece(kind, n, i, id = "kp") {
  const F = FORM[kind], step = Math.max(.36, Math.min(.72, TAU / n)), per = Math.max(1, Math.round(step / .3)), m = .5 - step / 2;
  return { defs: paints(kind, id), svg: slice(kind, dice(i * 31 + 5), m - step / 2, m + step / 2, i * per, id), at: (([x, y]) => [x, y + F.tall * .42])(at(F, F.r ? (F.R + F.r) / 2 : F.R * .62, m + step / 2, 0)) };
}

// ------------------------------------------------------------------ what was inside, each about 120 wide and 150 high, standing on (0, 0)
const O = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const doll = (skin, cheek) => `<g ${O} fill="${skin}"><path d="M-17-34c-6 10-9 24-6 33 2 5 15 5 17 0l6-17 6 17c2 5 15 5 17 0 3-9 0-23-6-33z"/><path d="M-22-72c-13-3-24-13-31-24-3-5-12-1-11 6 3 17 17 31 36 36zM22-72c13-3 24-13 31-24 3-5 12-1 11 6-3 17-17 31-36 36z"/><path d="M-24-76c-4 14-4 34 1 43 4 6 42 6 46 0 5-9 5-29 1-43z"/><circle cx="0" cy="-104" r="34"/></g><path d="M-9-138c3-9 13-9 14-2 1 5-6 6-7 2" fill="none" ${O.replace('"5"', '"4"')}/><path d="M-19-106q6-7 12 0M7-106q6-7 12 0M-9-93q9 9 18 0" fill="none" ${O.replace('"5"', '"4"')}/><circle cx="-23" cy="-95" r="5.5" fill="${cheek}"/><circle cx="23" cy="-95" r="5.5" fill="${cheek}"/><path d="M0-52v.5" ${O}/>`;
export const FIND = {
  doll: doll("#fffaf0", "#ffb3b4"),
  baby: doll("#ffc2cf", "#ff8fa8"),
  bean: `<g ${O}><path d="M-58-46c-2-30 26-46 54-42 12 2 18 8 30 6 24-4 38 16 34 40C55-10 24 2-8-1c-28-3-48-19-50-45z" fill="#c08347"/><path d="M-12-88c8 9 24 9 34 5" fill="none" stroke-width="9"/><path d="M-44-50c2-14 12-22 24-23" fill="none" stroke="#f0c88e" stroke-width="7"/><path d="M-14-30q12 12 26 1" fill="none"/><path d="M-22-46v.5M22-47v.5" stroke-width="10"/></g>`,
  king: `<g ${O}><path d="M-34 0c-4-24 2-52 12-66h44c10 14 16 42 12 66z" fill="#d5213f"/><path d="M-12-66h24L8 0H-8z" fill="#fff3e2"/><circle cx="0" cy="-84" r="27" fill="#ffd9b8"/><path d="M-26-84c0 28 12 40 26 40s26-12 26-40c-8 10-18 8-26 4-8 4-18 6-26-4z" fill="#fff3e2"/><path d="M-30-104l4-34 14 16 12-24 12 24 14-16 4 34z" fill="#ffc83d"/><path d="M-10-88v.5M10-88v.5" stroke-width="7"/></g>`,
  feve: `<g ${O}><path d="M30-52c22-26 38-22 40-14 2 7-10 14-12 18 4 5 12 12 9 18-4 8-22 4-37-14z" fill="#ff8f3d"/><path d="M-46-44c0-30 26-46 50-40 22 6 32 22 32 38S20-6-6-6c-24 0-40-16-40-38z" fill="#ffa94d"/><path d="M-6-82c2-18 20-24 30-14 6 6 2 16-2 22z" fill="#ff8f3d"/><circle cx="-20" cy="-52" r="10" fill="#fff"/><path d="M-19-51v.5" stroke-width="9"/><path d="M-36-30q8 7 16 1" fill="none" stroke-width="4"/></g><path d="M-34-62c4-8 12-14 20-15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>`,
  crown: `<g ${O}><path d="M-60 0l-10-66 34 26L0-86l36 46 34-26L60 0z" fill="#ffc83d"/><path d="M-60 0h120v-16H-57z" fill="#f0912f"/><circle cx="-70" cy="-70" r="8" fill="#fff3e2"/><circle cx="0" cy="-90" r="9" fill="#fff3e2"/><circle cx="70" cy="-70" r="8" fill="#fff3e2"/></g>`,
};
export const KNIFE = `<g ${O}><path d="M-10 0h20l3 58c1 12-27 12-26 0z" fill="#8d4d2b"/><path d="M-13 0h26l-2-150c-10-14-20-22-23-26-4 60-3 120-1 176z" fill="#e8edf4"/><path d="M-4-20c0-44-1-80-2-112" fill="none" stroke="#fff" stroke-width="5"/></g>`;
