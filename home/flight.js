// RAMen's drawn world in depth. Flat drawings stand in space like the pieces of a paper theatre, and the page's scroll
// flies a camera through them. No library: one small program for the drawings, one for the sky, one for the sparks.
//
// Units: at distance 1 the window is 1 high. The camera looks along -z. A piece: { tex, at: [x, y, z], h (height; the
// width follows the drawing) or w, rot: [x, y, z], show: [from, to] on the way, and what moves in it (warp: steam,
// sway: hangs and swings, drift: floats, glow: light, blinks a little) }. "at" and "rot" may be functions of the way.
//
// Made for weak machines too:
//  - only the drawings of the places nearby are held in memory; the rest waits as its small file and comes back in time
//  - every drawing is cut into 16 x 16 fields (cells.js): empty ones are never painted, full ones hide what is behind them
//  - while the page moves on a slow machine the picture gets a little coarser, and sharp again when it rests

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a || 1e-6)); return k * k * (3 - 2 * k); };

/** Smooth way through points [t, ...values] that never swings past them (monotone cubic) */
export function curve(keys) {
  const n = keys.length, m = Math.max(...keys.map((k) => k.length)) - 1, T = keys.map((k) => k[0]), S = [];
  for (let c = 0; c < m; c++) {
    const v = keys.map((k) => k[c + 1] ?? 0), d = [], s = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (T[i + 1] - T[i] || 1e-6));
    for (let i = 1; i < n - 1; i++) s[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (T[i + 1] - T[i - 1])) / ((2 * (T[i + 1] - T[i]) + T[i] - T[i - 1]) / d[i - 1] + (T[i + 1] - T[i] + 2 * (T[i] - T[i - 1])) / d[i]);
    S.push([v, s]);
  }
  return (t) => {
    let i = 0; while (i < n - 2 && t > T[i + 1]) i++;
    const w = T[i + 1] - T[i] || 1e-6, k = clamp((t - T[i]) / w), k2 = k * k, k3 = k2 * k;
    return S.map(([v, s]) => (2 * k3 - 3 * k2 + 1) * v[i] + (k3 - 2 * k2 + k) * w * s[i] + (3 * k2 - 2 * k3) * v[i + 1] + (k3 - k2) * w * s[i + 1]);
  };
}

const N = 16;
const VS = `#version 300 es
in vec2 p; uniform mat4 m; uniform vec4 part; uniform float deep; out vec2 v; out vec2 q;
void main(){ q = p; v = part.xy + vec2(p.x, 1. - p.y) * part.zw; gl_Position = m * vec4(p - .5, 0., 1.); gl_Position.z = deep * gl_Position.w; }`;
// a: alpha, fog, bright, blur - b: glow, a paper's edge, a paper from behind, a full field
const FS = `#version 300 es
precision highp float;
in vec2 v; in vec2 q; out vec4 o;
uniform sampler2D tex; uniform float time; uniform vec3 top, mid, low; uniform vec2 sk, rep; uniform vec4 a, b, warp, part;
void main(){
  vec2 u = v;
  if (warp.x > 0.) {                      // steam and clouds: the further from the bowl, the more it wanders
    vec3 rim = smoothstep(0., .09, vec3(q.x, 1. - q.x, 1. - q.y));      // the drawing's own edge stays where it is, or it would be cut there
    float k = smoothstep(warp.y, warp.z, q.y) * warp.x * rim.x * rim.y * rim.z;
    u.x += k * (sin(q.y * 9. - time * 1.1 + q.x * 4.) + .5 * sin(q.y * 17. + time * .7));
    u.y += k * .6 * (sin(q.x * 8. + time * .9 + q.y * 3.));
  }
  vec4 c = texture(tex, u * rep, a.w);
  if (warp.x > 0.) { vec2 e = min(u - part.xy, part.xy + part.zw - u); c *= smoothstep(0., .004, min(e.x, e.y)); }
  if (b.z > .5) { vec2 e = min(q, 1. - q); c.rgb = mix(vec3(.05, .03, .08), vec3(.95, .89, .78), smoothstep(.006, .010, min(e.x, e.y))) * c.a; }   // a paper from behind
  if (b.w > .5) c = vec4(c.rgb / max(c.a, .01), 1.);
  else if (b.y > .5) { vec2 e = min(q, 1. - q) / (fwidth(q) * 1.3); c *= clamp(min(e.x, e.y), 0., 1.); }      // a paper's edge stays smooth while it turns
  if (a.y > 0.) { float y = gl_FragCoord.y * sk.x + sk.y; vec3 s = mix(low, mid, smoothstep(0., .45, y)); s = mix(s, top, smoothstep(.4, 1., y)); c.rgb = mix(c.rgb, s * c.a, a.y); }
  c.rgb *= a.z;
  c *= a.x;
  if (b.x > .5) c.a = 0.;                 // light adds up
  o = c;
}`;
const SKY = `#version 300 es
precision highp float;
in vec2 q; out vec4 o; uniform vec3 top, mid, low; uniform float lift;
void main(){ float y = q.y + lift; vec3 c = mix(low, mid, smoothstep(0., .45, y)); o = vec4(mix(c, top, smoothstep(.4, 1., y)), 1.); }`;
// stars: round dots like in the drawings, some of them blink; they go round when the camera moves on
const STAR_VS = `#version 300 es
in vec4 a; uniform vec4 s; uniform vec3 cam; out vec4 c; out float r;
void main(){
  float near = a.z > .72 ? 1. : .6, y = fract(a.y - cam.y * .012 * near); vec2 at = vec2(fract(a.x - cam.x * .012 * near), y);
  gl_Position = vec4(at * 2. - 1., .994, 1.); r = near * (.0014 + .0038 * pow(a.w, 4.)) * s.w; gl_PointSize = 2. * r + 3.;
  float blink = .62 + .38 * sin(s.x * (1.6 + 2. * a.w) + a.z * 90.);
  c = vec4(a.w > .75 ? vec3(1., .72, .84) : a.w > .5 ? vec3(1., .85, .6) : vec3(1., .96, .9), blink * s.y * smoothstep(.1, .5, y + s.z));
}`;
const STAR_FS = `#version 300 es
precision highp float; in vec4 c; in float r; out vec4 o;
void main(){ float d = length(gl_PointCoord - .5) * (2. * r + 3.); float k = clamp(r + 1. - d, 0., 1.) * c.a; o = vec4(c.rgb * k, k); }`;
// a light adds up on what is there
const LIGHT = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D tex; uniform float power; void main(){ o = vec4(texture(tex, v).rgb * power, 0.); }`;
const SPARK_VS = `#version 300 es
in vec4 a; uniform vec3 cam, box, wind; uniform vec4 s; uniform float asp; out vec3 c; out float al;
void main(){
  vec3 p = mod(a.xyz * box + wind * s.x + vec3(sin(s.x * .5 + a.w * 40.), cos(s.x * .4 + a.w * 70.), 0.) * .12 - cam, box) - box * .5;
  p.z -= box.z * .5; float d = -p.z;
  gl_Position = vec4(p.x * 2. / asp, p.y * 2., d * .98 - .02, d);
  gl_PointSize = clamp(s.y * (.006 + .012 * a.w * a.w) / d, 0., s.y * .05);
  c = a.w > .66 ? vec3(1., .78, .42) : a.w > .33 ? vec3(1., .93, .8) : vec3(.98, .66, .78);
  al = smoothstep(.12, .6, d) * smoothstep(box.z, box.z * .55, d) * (.55 + .45 * sin(s.x * 2. + a.w * 60.)) * s.z;
}`;
const SPARK_FS = `#version 300 es
precision highp float; in vec3 c; in float al; out vec4 o;
void main(){ float r = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., .0, r); float a = (smoothstep(.34, .28, r) + k * k * .45) * al; o = vec4(c * a, 0.); }`;

const COPY = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D tex; uniform vec2 part2; void main(){ o = vec4(texture(tex, q * part2).rgb, 1.); }`;

const mul = (a, b, o = new Float32Array(16)) => { for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3]; return o; };
const turn = (x, y, z) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return new Float32Array([c * e, b * d * e + a * f, -a * d * e + b * f, 0, -c * f, -b * d * f + a * e, a * d * f + b * e, 0, d, -b * c, a * c, 0, 0, 0, 0, 1]); };
const NONE = [0, 0, 0], WHOLE = [0, 0, 1, 1], STILL = [0, 0, 1, 0], ONCE = [1, 1];

export function flight(canvas, world, { small = false, cells = {}, onframe, onlost } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !navigator.webdriver });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const piece = program(VS, FS), sky = program(VS, SKY), copy = program(VS, COPY), light = program(VS, LIGHT), spark = program(SPARK_VS, SPARK_FS), star = program(STAR_VS, STAR_FS);
  // one sheet of 17 x 17 points for every drawing; which of its fields are painted is each drawing's own list
  const sheet = gl.createVertexArray(), SPARKS = small ? 70 : 150, STARS = 320;
  gl.bindVertexArray(sheet); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: (N + 1) * (N + 1) * 2 }, (_, i) => (i & 1 ? 1 - Math.floor((i >> 1) / (N + 1)) / N : ((i >> 1) % (N + 1)) / N)), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const list = (full, part) => { const ix = gl.createBuffer(); gl.bindVertexArray(sheet); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ix); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([...full, ...part]), gl.STATIC_DRAW); return { ix, full: full.length, all: full.length + part.length }; };
  const point = (r, c) => r * (N + 1) + c, box = (r, c, n) => [point(r, c), point(r + n, c), point(r, c + n), point(r, c + n), point(r + n, c), point(r + n, c + n)];
  const open = list([], box(0, 0, N)), filled = list(box(0, 0, N), []), disc = list([], Array.from({ length: N * N }, (_, i) => [Math.floor(i / N), i % N]).filter(([r, c]) => Math.hypot(Math.max(0, Math.abs(r + .5 - N / 2) - .5), Math.max(0, Math.abs(c + .5 - N / 2) - .5)) < N / 2).flatMap(([r, c]) => box(r, c, 1)));
  const fields = (code) => { const full = [], part = []; for (let i = 0; i < N * N; i++) { const k = (parseInt(code[i >> 1], 16) >> (i & 1 ? 0 : 2)) & 3; if (k) (k > 1 ? full : part).push(...box(Math.floor(i / N), i % N, 1)); } return list(full, part); };
const dotted = (pr, n, seed) => { const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: n * 4 }, (_, i) => ((Math.sin(i * 127.1 + seed) * 43758.5453) % 1 + 1) % 1), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr.p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0); return va; };
  const dots = dotted(spark, SPARKS, 311.7), stars = dotted(star, STARS, 74.3);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LESS); gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(piece.p); gl.uniform1i(piece.u.tex, 0); for (const p of [copy, light]) { gl.useProgram(p.p); gl.uniform1i(p.u.tex, 0); }
  const film = gl.createTexture(), deepBuf = gl.createRenderbuffer(), room = gl.createFramebuffer();      // the picture is made here first, at any size up to the window's

  // ------------------------------------------------ drawings
  const files = {}, textures = {}, waiting = [], LEAD = .6;
  const upload = (name, src) => {
    const f = files[name], t = gl.createTexture(), w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; f.busy = false; if (!w || !h) return; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); if (src.close) src.close();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const wrap = f.o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (f.o.repeat && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (textures[name]) gl.deleteTexture(textures[name].t);
    f.cut ||= f.o.full ? filled : f.o.cells || cells[name] ? fields(f.o.cells || cells[name]) : open;
    textures[name] = { t, w, h, at: performance.now(), cut: f.cut };
  };
  /** A drawing from a file, or one that code draws: draw(ctx, w, h). Its file is fetched now; it is unpacked when the way comes near */
  const load = (name, o) => {
    const f = files[name] = { o, busy: false, blob: null, near: spans(name) };
    if (o.draw) { f.blob = o; return Promise.resolve(); }
    return fetch(o.src).then((r) => { if (!r.ok) throw new Error(`${o.src} ${r.status}`); return r.blob(); }).then((b) => { f.blob = b; }).catch((e) => { console.error(e); f.bad = true; });
  };
  const unpack = (name, f) => {
    f.busy = true;
    if (f.o.draw) { const c = document.createElement("canvas"); [c.width, c.height] = f.o.size.map((v) => Math.max(1, Math.round(v * (f.o.keep ? 1 : small ? .5 : .75)))); const x = c.getContext("2d"); x.scale(c.width / f.o.size[0], c.height / f.o.size[1]); f.o.draw(x, f.o.size[0], f.o.size[1]); waiting.push([name, c]); return; }
    const plain = () => { const im = new Image(), url = URL.createObjectURL(f.blob); im.src = url; return im.decode().then(() => im).finally(() => URL.revokeObjectURL(url)); };
    (typeof createImageBitmap === "function" ? createImageBitmap(f.blob, { premultiplyAlpha: "premultiply" }).catch(plain) : plain()).then((im) => waiting.push([name, im]), () => { f.bad = true; });
  };
  const wants = (f, v) => f.near.some(([a, b]) => v > a - LEAD && v < b + LEAD);
  const tidy = (now) => {
    for (const name in files) {
      const f = files[name]; if (!f.blob || f.bad || f.busy) continue; const w = wants(f, t) || wants(f, goal);
      if (w) { f.gone = 0; if (!textures[name]) unpack(name, f); } else if (textures[name]) { f.gone ||= now; if (now - f.gone > 900) { gl.deleteTexture(textures[name].t); delete textures[name]; } }
    }
  };
  /** Where on the way a drawing is needed */
  const spans = (name) => { const all = pieces.filter((s) => s.tex === name).map((s) => s.show || [-9, 99]).sort((a, b) => a[0] - b[0]), out = []; for (const [a, b] of all) { const l = out[out.length - 1]; if (l && a < l[1] + 2 * LEAD) l[1] = Math.max(l[1], b); else out.push([a, b]); } return out; };
  const ready = (names) => names.every((n) => textures[n] || (files[n] && files[n].bad) || (files[n] && files[n].blob && !wants(files[n], t)));

  // ------------------------------------------------ the way: the page's scroll -> t
  const L = { a: 1.6, k: 1, small, w: 0, h: 0 };
  let marks = [], t = 0, goal = 0, W = 0, H = 0, px = 0, py = 0, mx = 0, my = 0, last = 0, moved = 0, path = null, colors = null, pieces = [], live = true, fine = 1, most = 1, pace = 16, frames = 0, raised = 0, poor = 0, ticks = 0, tried = 0, fixed = false, went = false, scrolled = -1e4;
  const measure = () => {
    marks = [];
    for (const el of document.querySelectorAll("[data-t]")) { const r = el.getBoundingClientRect(), y = r.top + scrollY, [a, b] = el.dataset.t.split(",").map(Number); marks.push([y, a]); if (b != null && r.height > L.h + 2) marks.push([y + r.height - L.h, b]); }
    marks.sort((a, b) => a[0] - b[0]);
  };
  const tOf = (y) => { if (!marks.length) return 0; if (y <= marks[0][0]) return marks[0][1]; for (let i = 1; i < marks.length; i++) if (y <= marks[i][0]) return lerp(marks[i - 1][1], marks[i][1], (y - marks[i - 1][0]) / (marks[i][0] - marks[i - 1][0] || 1)); return marks[marks.length - 1][1]; };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const real = devicePixelRatio || 1, dpr = Math.min(real, small ? 2 : 1.75, Math.max(Math.sqrt((small ? 1.7e6 : 2.4e6) / (w * h)), Math.min(real, 1, Math.sqrt(3.7e6 / (w * h)))));
    if (w !== L.w || h !== L.h || canvas.width !== Math.round(w * dpr)) {
      L.w = w; L.h = h; L.a = w / h; L.k = clamp(L.a / 1.6, .42, 1.15); W = canvas.width = Math.round(w * dpr); H = canvas.height = Math.round(h * dpr);
      made = false;
      const o = world(L); path = curve(o.path); colors = curve(o.sky.map(([t, ...c]) => [t, ...c.flatMap((x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255))])); pieces = o.pieces; L.sky = o; for (const n in files) files[n].near = spans(n);
    }
    measure(); goal = tOf(scrollY);
  };
  // on slow machines the picture is made smaller first and then drawn onto the page
  let made = false;
  const makeRoom = () => {
    made = true; gl.bindTexture(gl.TEXTURE_2D, film); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, deepBuf); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, room); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, film, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deepBuf);
  };
  const val = (v, time) => (typeof v === "function" ? v(t, time, L) : v);
  // a value goes to the graphics card only when it changed
  const kept = {}, four = (n, x, y, z, w) => { const k = kept[n] ||= [NaN, 0, 0, 0]; if (k[0] === x && k[1] === y && k[2] === z && k[3] === w) return; k[0] = x; k[1] = y; k[2] = z; k[3] = w; gl.uniform4f(piece.u[n], x, y, z, w); };
  const pool = [], MOVE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), SIZE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), M1 = new Float32Array(16), M2 = new Float32Array(16), WIDE = new Float32Array([2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  let drawn = 0;
  function draw(now) {
    const time = now / 1000, cam = path(t), c = colors(t), [x, y, z, yaw = 0, pitch = 0, roll = 0] = cam, vw = Math.max(2, Math.round(W * fine)), vh = Math.max(2, Math.round(H * fine));
    const soft = 1 - .94 ** (drawn ? Math.min(6, (now - drawn) / 16.7) : 1); drawn = now; px += (mx - px) * soft; py += (my - py) * soft;
    const depth = L.sky.lean ? L.sky.lean(t) : .12, cx = x + px * depth + Math.sin(time * .31) * .012, cy = y - py * depth * .7 + Math.cos(time * .27) * .01;
    const P = new Float32Array([2 / L.a, 0, 0, 0, 0, 2, 0, 0, 0, 0, -1.00002, -1, 0, 0, -.02, 0]), PV = mul(P, mul(turn(-pitch, -yaw, -roll), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -cx, -cy, -z, 1])));
    // which drawings stand in the window now, and how
    let n = 0; const door = L.sky.door;
    for (const s of pieces) {
      if (s.show && (t < s.show[0] || t > s.show[1])) continue;
      const tx = textures[s.tex], mate = s.mate ? textures[s.mate] : tx; if (!tx || !mate || (api.skip && api.skip(s))) continue;   // mate: a drawing it never shows without
      const a = val(s.at, time), d = z - a[2]; if (!s.flat && d < .06) continue;
      let al = val(s.alpha, time) ?? 1; if (s.near) al *= smooth(s.near[0], s.near[1], d); al *= clamp((now - Math.max(tx.at, mate.at)) / 350);
      const ph = s.phase || 0; if (s.glow) al *= .86 + .14 * Math.sin(time * 5 + ph * 9) * Math.sin(time * 3.1 + ph);
      if (al < (s.glow ? .04 : .004)) continue;
      const part = s.part || WHOLE, ratio = (tx.w * part[2]) / (tx.h * part[3]); let h = val(s.h, time), w = val(s.w, time); if (h == null) h = w / ratio; if (w == null) w = h * ratio; if (s.glow) { w *= .74; h *= .74; }
      let [X, Y, Z] = a, [rx, ry, rz] = val(s.rot, time) || NONE;
      if (s.drift) { X += Math.sin(time * s.drift[2] + ph) * s.drift[0]; Y += Math.cos(time * s.drift[2] * .8 + ph * 1.7) * s.drift[1]; }
      if (s.sway) rz += Math.sin(time * 1.1 + ph) * s.sway;
      if (!s.flat && !ry && !rx) { if ((Math.abs(X - cx) - w * .75) / d > L.a * .6 + .2) continue; if (Math.abs(pitch) < .01 && (Math.abs(Y - cy) - h * (s.from ? 1.2 : .75)) / d > .7) continue; }
      let key = s.key != null ? z - s.key : d; const inside = !!(s.in && door && z > door.z); if (inside) key = z - door.z - .009 + .008 * (d / (d + 10));
      const o = pool[n++] ||= { m: new Float32Array(16) };
      MOVE[12] = X; MOVE[13] = Y; MOVE[14] = Z; SIZE[0] = w * (s.flip ? -1 : 1); SIZE[5] = h; SIZE[13] = s.from === "top" ? -.5 * h : s.from === "foot" ? .5 * h : 0;      // hangs from its top edge or stands on its foot
      mul(PV, mul(mul(MOVE, turn(rx, ry, rz), M1), SIZE, M2), o.m);
      o.key = key; o.s = s; o.tx = tx; o.inside = inside; o.part = part; o.al = al; o.fog = s.fog != null ? val(s.fog, time) : clamp((1 - Math.exp(-Math.max(0, d - 2) * (L.sky.haze || .02))) * .8); o.bright = val(s.bright, time) ?? 1; o.blur = val(s.blur, time) || 0; o.back = s.paper && Math.cos(rx) * Math.cos(ry) < 0 ? 1 : 0;
      o.cut = s.part ? open : tx.cut; o.solid = !s.glow && al > .997 && o.cut.full > 0 && (s.flat || (Math.min(w, h) / d) * vh > 150);
    }
    const seen = pool.slice(0, n).sort((a, b) => b.key - a.key);
    let hole = null;
    if (door && z > door.z) { const d = z - door.z, at = (X, Y) => [(.5 + (X - cx) / d / L.a) * vw, (.5 + (Y - cy) / d) * vh], [x0, y0] = at(door.x0, door.y0), [x1, y1] = at(door.x1, door.y1); hole = [Math.round(x0), Math.round(y0), Math.max(0, Math.round(x1 - x0)), Math.max(0, Math.round(y1 - y0))]; }
    const direct = vw === W; if (!direct && !made) makeRoom(); gl.bindFramebuffer(gl.FRAMEBUFFER, direct ? null : room); gl.viewport(0, 0, vw, vh); gl.disable(gl.SCISSOR_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindVertexArray(sheet); gl.useProgram(piece.p); gl.uniform1f(piece.u.time, time); gl.uniform3f(piece.u.top, c[0], c[1], c[2]); gl.uniform3f(piece.u.mid, c[3], c[4], c[5]); gl.uniform3f(piece.u.low, c[6], c[7], c[8]); gl.uniform2f(piece.u.sk, 1 / vh, (cy + pitch * 30) * .012);
    let cut = false;
    const paint = (o, i, full) => {
      const s = o.s, k = o.cut, from = full ? 0 : o.solid ? k.full : 0, many = full ? k.full : k.all - from; if (!many) return;
      if (o.inside !== cut) { cut = o.inside; if (cut) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...hole); } else gl.disable(gl.SCISSOR_TEST); }
      const warp = s.warp || STILL, rep = s.rep || ONCE;
      gl.bindTexture(gl.TEXTURE_2D, o.tx.t); gl.uniformMatrix4fv(piece.u.m, false, o.m); gl.uniform1f(piece.u.deep, .98 - (1.96 * (i + 1)) / (n + 1));
      four("part", ...o.part); four("a", o.al, o.fog, o.bright, o.blur); four("b", s.glow ? 1 : 0, s.paper ? 1 : 0, o.back, full ? 1 : 0); four("warp", ...warp); gl.uniform2f(piece.u.rep, rep[0], rep[1]);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, k.ix); gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_SHORT, from * 2);
    };
    const shine = (o, i) => {
      if (o.inside !== cut) { cut = o.inside; if (cut) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...hole); } else gl.disable(gl.SCISSOR_TEST); }
      gl.bindTexture(gl.TEXTURE_2D, o.tx.t); gl.uniformMatrix4fv(light.u.m, false, o.m); gl.uniform1f(light.u.deep, .98 - (1.96 * (i + 1)) / (n + 1)); gl.uniform4f(light.u.part, 0, 0, 1, 1); gl.uniform1f(light.u.power, o.al * o.bright);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, disc.ix); gl.drawElements(gl.TRIANGLES, disc.all, gl.UNSIGNED_SHORT, 0);
    };
    // full fields first, near ones before far ones: they keep everything behind them from being painted at all
    for (let i = n - 1; i >= 0; i--) if (seen[i].solid) paint(seen[i], i, true);
    gl.disable(gl.SCISSOR_TEST); cut = false;
    // the sky, where nothing stands in front of it
    gl.useProgram(sky.p); gl.depthMask(false); gl.uniformMatrix4fv(sky.u.m, false, WIDE); gl.uniform1f(sky.u.deep, .995); gl.uniform4f(sky.u.part, 0, 0, 1, 1); gl.uniform1f(sky.u.lift, (cy + pitch * 30) * .012);
    gl.uniform3f(sky.u.top, c[0], c[1], c[2]); gl.uniform3f(sky.u.mid, c[3], c[4], c[5]); gl.uniform3f(sky.u.low, c[6], c[7], c[8]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, open.ix); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.BLEND); const bright = L.sky.stars ? L.sky.stars(t) : 1;
    if (bright > .01) { gl.useProgram(star.p); gl.bindVertexArray(stars); gl.uniform4f(star.u.s, time, bright, (cy + pitch * 30) * .012, vh); gl.uniform3f(star.u.cam, cx, cy + pitch * 30, z); gl.drawArrays(gl.POINTS, 0, Math.min(STARS, Math.round((small ? 170 : 150) * L.a))); gl.bindVertexArray(sheet); }
    // then everything with holes, soft edges or light, far ones first
    let lit = null; const use = (p) => { if (lit !== p) { lit = p; gl.useProgram(p.p); } };
    for (let i = 0; i < n; i++) if (seen[i].s.glow) { use(light); shine(seen[i], i); } else { use(piece); paint(seen[i], i, false); }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST);
    const sp = L.sky.sparks ? L.sky.sparks(t) : 1;
    if (sp > .01) {
      gl.useProgram(spark.p); gl.bindVertexArray(dots); gl.uniform3f(spark.u.cam, cx, cy, z); gl.uniform3f(spark.u.box, 9 * Math.max(1, L.a), 8, 14); gl.uniform3f(spark.u.wind, .05, .16, 0);
      gl.uniform4f(spark.u.s, time, vh, sp, 0); gl.uniform1f(spark.u.asp, L.a); gl.drawArrays(gl.POINTS, 0, SPARKS); gl.bindVertexArray(sheet);
    }
    if (direct) return;
    // onto the page
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(copy.p); gl.bindTexture(gl.TEXTURE_2D, film); gl.uniformMatrix4fv(copy.u.m, false, WIDE); gl.uniform1f(copy.u.deep, 0); gl.uniform4f(copy.u.part, 0, 0, 1, 1); gl.uniform2f(copy.u.part2, vw / W, vh / H); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, open.ix); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }
  let sync = null;
  function frame(now) {
    if (!live) return; requestAnimationFrame(frame);
    // the graphics card gets a new picture only when it has finished the last one, so a slow one is never buried in work
    if (sync) { if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(sync); sync = null; }
    const dt = Math.min(.1, (now - last) / 1000 || .016), rests = now - moved > 1500;
    const goes = now - scrolled < 180, real = now - last;
    if ((rests || (!goes && most < .8)) && dt < .03) return;            // nobody scrolls: half the frames are enough for the steam; after a minute it rests too
    if (now - moved > 60000 && !api.busy && !waiting.length) return;
    last = now;
    t += (goal - t) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - t) < 1e-5) t = goal;
    if (!(ticks++ % (api.busy ? 2 : 10))) tidy(now);
    let busy = false; if (waiting.length) { busy = true; const a = performance.now(), room = api.busy ? 24 : 4; do upload(...waiting.shift()); while (waiting.length && performance.now() - a < room); }
    // too slow while it moves: coarser; quick again: finer
    if (goes && went && !busy && !api.busy && real < 160) adapt(now, real); went = goes;
    const want = goes ? most : 1; fine = Math.abs(want - fine) < .02 ? want : fine + (want - fine) * (want < fine ? .6 : .22);
    if (!api.busy) { draw(now); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
    if (onframe) onframe(t, now, api);
  }
  // Too slow while it moves: coarser; quick again: finer. The first step is a test: if fewer dots do not help, the machine is
  // busy with something else or only shows 30 pictures a second, and the picture stays sharp.
  const adapt = (now, real) => {
    pace = pace * .9 + real * .1; if (++frames < 16 || fixed) return;
    if (tried) { if (frames < 26) return; if (pace > tried * .9) { most = 1; fixed = true; } tried = 0; frames = 0; return; }
    if (pace > 23 && most > .5) { if (most === 1 && !raised) { tried = pace; most = .7; } else most = Math.max(.5, most * .84); frames = 0; raised = now; }
    else if (pace < 18.5 && most < 1 && now - raised > 3000) { most = Math.min(1, most * 1.1); frames = 0; raised = now; }
    else if (pace > 85 && ++poor > 60 && onlost) { live = false; onlost(); }
  };
  const wake = () => { if (!live) { live = true; last = performance.now(); requestAnimationFrame(frame); } };
  const now = () => performance.now();
  const api = {
    busy: true, load, ready, resize, measure, textures, files, L, get pieces() { return pieces; }, get t() { return t; }, get fine() { return fine; }, get most() { return most; }, tOf, near: (n) => { const f = { near: spans(n) }; return wants(f, t) || wants(f, goal); },
    /** How much of the graphics memory the drawings take now, in MB */
    get weight() { let s = (W * H * 6) / 1e6; for (const n in textures) s += (textures[n].w * textures[n].h * 4 * 1.333) / 1e6; return s; },
    /** Where a point of the world stands in the window: [x, y, how big 1 unit is] in px */
    where: (X, Y, Z) => { const [x, y, z] = path(t), d = Math.max(.01, z - Z); return [(.5 + (X - x) / d / L.a) * L.w, (.5 - (Y - y) / d) * L.h, L.h / d]; },
    jump: (v) => { goal = v; t = v; },
    /** One picture of the place t, as sharp as it gets (for tests and still pictures). Resolves when its drawings are there */
    still: async (v) => { goal = t = v; for (let i = 0; i < 600; i++) { tidy(now()); while (waiting.length) upload(...waiting.shift()); if (Object.entries(files).every(([k, f]) => f.bad || (f.blob && (!wants(f, t) || textures[k])))) break; await new Promise((r) => setTimeout(r, 20)); } for (const k in textures) textures[k].at = -1e4; fine = 1; draw(now()); },
    /** The same with everything that goes with it, the words and the things (for the film: research/home/film.py) */
    step: async (v) => { await api.still(v); if (onframe) onframe(t, now(), api); },
    draw: () => draw(now()), stop: () => { live = false; }, wake,
  };
  addEventListener("scroll", () => { goal = tOf(scrollY); moved = scrolled = now(); }, { passive: true });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / L.w - .5; my = e.clientY / L.h - .5; moved = now(); } }, { passive: true });
  let rs = 0; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if (small && canvas.clientWidth === L.w && Math.abs(canvas.clientHeight - L.h) < 140) measure(); else resize(); moved = now(); }, 120); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) live = false; else if (!api.over) wake(); });
  canvas.addEventListener("webglcontextlost", () => { live = false; if (onlost) onlost(); });
  resize(); t = goal; requestAnimationFrame(frame);
  return api;
}
