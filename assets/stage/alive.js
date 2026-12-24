// A drawn scene that is alive. The site's pictures stay as they are; beside each lies a small grey picture that says how far
// away everything in it is and what in it moves (made by research/stage/depth.py). With it one small program looks into the
// drawing like through a window: the near things pass in front of the far ones when the page scrolls, the pointer moves or
// simply time goes by; steam rises, lanterns swing and flicker, sparks fly.
//
//   const a = alive(canvas, { pic, deep, back, at: [.5, 1] })   at: which part of the picture stays when the window cuts it
//   a.dive = 0..1       goes into the picture (the scroll)         a.x, a.y = -1..1   looks aside (the pointer)
//   a.on(true|false)    draws or rests                             a.end()            gives the memory and the canvas back
//   canvas()            a canvas to draw on, best one that was given back                 warm(n)   gets n of them ready beforehand
//
// Without WebGL2 alive() returns null and the still picture under the canvas simply stays.

const VS = `#version 300 es
in vec2 p; out vec2 v; void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v; out vec4 o;
uniform sampler2D pic, deep, back;
uniform vec4 box, cam; uniform vec3 eye; uniform vec4 t; uniform vec2 lod;
// t: seconds, seconds since the start, sparks, how the picture's sides are to each other; cam: aside x, y, dive, the distance that keeps still
float plane(vec2 q, float k) { return texture(deep, vec2(q.x, (clamp(q.y, .003, .997) + k) * .25)).r; }
// where a thing at distance d, seen at q, lies in the drawing
vec2 from(vec2 q, float d) { float s = 1. / (1. - cam.z * (.1 + .9 * d)); return eye.xy + (q - eye.xy - (d - cam.w) * cam.xy) / s; }
float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 look(sampler2D s, vec2 q, float l) { return textureLod(s, clamp(q, .001, .999), l).rgb; }
void main() {
  vec2 q = box.xy + v * box.zw;
  float a = 1., b = 1., h = 1.; vec2 s = q;
  const int N = 18;
  for (int i = 0; i <= N; i++) { b = 1. - float(i) / float(N); s = from(q, b); h = plane(s, 0.); if (h >= b) break; a = b; }
  for (int i = 0; i < 5; i++) { float m = (a + b) * .5; vec2 x = from(q, m); float y = plane(x, 0.); if (y >= m) { b = m; h = y; s = x; } else a = m; }
  float behind = smoothstep(.025, .06, h - b);          // the look passes behind an edge: the painted-over drawing shows there
  // right at an edge the distance runs steeply from near to far, and what is drawn there is only the ink line: pulled apart it would
  // smear. The more the two are pulled apart, the more the painted-over drawing stands in for it
  vec2 e = vec2(1.3 / 1200., 0.), f = vec2(0., 1.3 / 1200. * t.w);
  float steep = max(abs(plane(s + e, 0.) - plane(s - e, 0.)), abs(plane(s + f, 0.) - plane(s - f, 0.)));
  float apart = length(from(q, clamp(b + steep * .5, 0., 1.)) - from(q, clamp(b - steep * .5, 0., 1.)));
  behind = max(behind, smoothstep(.05, .11, steep) * smoothstep(.0004, .0022, apart));
  // what flows and what swings
  float flow = plane(s, 2.), sway = plane(s, 3.), T = t.x;
  vec2 go = vec2(0.);
  if (flow > .004) { vec2 k = s * vec2(t.w, 1.); go += flow * vec2(sin(k.y * 21. + T * 1.25 + sin(k.x * 9. + T * .35) * 1.4) * .0042 + sin(k.y * 47. + T * 2.1) * .0011, cos(k.x * 17. - T * .85 + k.y * 6.) * .0036); }
  if (sway > .004) go.x += sway * .0062 * sin(T * 1.35 + floor(s.x * 9.) * 1.9 + s.y * 3.);
  vec3 c = look(pic, s + go, lod.x);
  if (behind > .001) { vec2 z = q; float d = b; for (int i = 0; i < 3; i++) { z = from(q, d); d = min(b, plane(z, 1.)); } c = mix(c, look(back, z, lod.y), behind); }
  // light: what is warm and brighter than everything around it flickers a little; what is a small bright point twinkles
  vec3 L = vec3(.3, .55, .15); float lum = dot(c, L), wideLum = dot(look(pic, s, lod.x + 6.5), L), nearLum = dot(look(pic, s, lod.x + 3.6), L);
  float warm = smoothstep(.62, .9, c.r) * smoothstep(.14, .4, c.r - c.b) * smoothstep(.1, .28, lum - wideLum), ph = s.x * 11. + s.y * 4.;
  c *= 1. + warm * (.085 * sin(T * 5.3 + ph * 1.7) * sin(T * 3.1 + ph) + .06 * sin(T * 1.7 + ph));
  if (h < .1) c *= 1. + smoothstep(.2, .42, lum - nearLum) * .5 * sin(T * 2.1 + sin(s.x * 61.) * 4. + sin(s.y * 53.) * 4.);
  // sparks, near and far
  if (t.z > .01) for (int i = 0; i < 2; i++) {
    float f = float(i), n = 5. + f * 4.; vec2 g = (v * vec2(t.w * box.z / box.w, 1.) + vec2(cam.x, cam.y) * (1.6 - f * .8)) * n; g.y += T * (.16 + f * .05); vec2 id = floor(g), r = vec2(rnd(id + f * 17.), rnd(id + 5. + f * 9.));
    vec2 at = .5 + .3 * vec2(sin(T * (.4 + r.x) + r.y * 6.), cos(T * (.3 + r.y) + r.x * 6.)); float d2 = length(fract(g) - at);
    float glow = smoothstep(.034 + .022 * r.y, .0, d2) + .26 * smoothstep(.17, .0, d2);
    c = mix(c, vec3(1., .78, .42), clamp(glow * step(.62, r.x) * (.5 + .5 * sin(T * (1.2 + r.y) + r.x * 6.)) * t.z * (.95 - f * .25), 0., 1.));
  }
  o = vec4(c, 1.);
}`;

const wide = () => matchMedia("(min-width: 561px)").matches;

// ------------------------------------------------------------ the graphics card
// To set up a drawing surface with its program costs a small graphics card 70 ms. So the next one is made ready while the visitor still
// looks at the opening, and one that a scene has given back goes to the next scene.
const LOOK = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: !navigator.webdriver }, spare = [];
const picture = (gl, unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, unit === 1 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
function outfit(c) {
  const gl = c.getContext("webgl2", LOOK); if (!gl) return null;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, VS)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  const u = (n) => gl.getUniformLocation(p, n), U = Object.fromEntries(["box", "cam", "eye", "t", "lod"].map((n) => [n, u(n)])); ["pic", "deep", "back"].forEach((n, i) => gl.uniform1i(u(n), i));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  // the card finishes the program only with its first picture: that one is a single dot
  c.width = c.height = 1; gl.viewport(0, 0, 1, 1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const dots = [0, 1, 2].map((i) => { const t = picture(gl, i); gl.texStorage2D(gl.TEXTURE_2D, 1, i === 1 ? gl.R8 : gl.RGBA8, 1, 1); return t; }); gl.uniform4f(U.box, 0, 0, 1, 1); gl.uniform4f(U.cam, .01, .01, .1, .32); gl.uniform4f(U.t, 1, 1, 1, 1.6); gl.drawArrays(gl.TRIANGLES, 0, 3); for (const t of dots) gl.deleteTexture(t); gl.flush();
  const kit = c.kit = { c, gl, U, lost: null, dead: false }; c.addEventListener("webglcontextlost", () => { kit.dead = true; if (kit.lost) kit.lost(); }); return kit;
}
export const canvas = () => { while (spare.length) { const k = spare.pop(); if (!k.dead) return k.c; } return document.createElement("canvas"); };
export function warm(n = 1) { let ok = true; for (let i = 0; i < n && ok; i++) { const k = outfit(document.createElement("canvas")); if (k) spare.unshift(k); else ok = false; } return ok; }

// One piece of work at a time, each with a picture of its own, and the next only when the card is done: so a new scene never stops the scroll
let line = Promise.resolve(); const tick = () => new Promise((r) => { if (document.hidden) setTimeout(r, 50); else requestAnimationFrame(r); });
const turn = (gl, work) => { const mine = line.then(async () => { await tick(); if (work() === false) return; const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; s && i < 60 && gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED; i++) await tick(); gl.deleteSync(s); }); line = mine.catch(() => {}); return mine; };

// How sharp this card manages the pictures: learned once, for all scenes of the page. Small built-in ones begin a little coarser.
let fine = 0, rose = false, sure = false;
const guess = (gl) => { const i = gl.getExtension("WEBGL_debug_renderer_info"), n = i ? String(gl.getParameter(i.UNMASKED_RENDERER_WEBGL)) : ""; return /intel|mali|swiftshader|llvmpipe|basic render/i.test(n) && !/arc/i.test(n) ? .8 : 1; };

export function alive(canvas, { pic, deep, back, at = [.5, 1], eye = [.5, .62], still = .32, sparks = 1, most = 1.6, ready, failed } = {}) {
  const kit = canvas.kit || outfit(canvas); if (!kit || kit.dead) return null; const { gl, U } = kit; fine ||= guess(gl);
  const api = { dive: 0, x: 0, y: 0, ready: false, get fine() { return fine; } };
  let W = 0, H = 0, pw = 1, ph = 1, bw = 1, run = false, raf = 0, t0 = 0, x = 0, y = 0, dive = 0, miss = 0, seen = 0, gone = false, was = 0, moved = 0, sync = null, sent = 0, ticks = 0; const mine = [];
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false;
    const k = Math.min(devicePixelRatio || 1, most, Math.max(1, Math.sqrt(2.3e6 / (w * h)))) * fine, a = Math.round(w * k), b = Math.round(h * k);
    if (a !== W || b !== H) { W = canvas.width = a; H = canvas.height = b; gl.viewport(0, 0, W, H); }
    return true;
  };
  function draw(now) {
    if (!size()) return;
    const T = now / 1000, over = 1.05, r = Math.max(W / pw, H / ph) * over, bwid = W / r / pw, bhei = H / r / ph;      // like object-fit: cover, a little larger, so its edges never show
    const f = was ? Math.min(6, (now - was) / 16.7) : 1, soft = 1 - .93 ** f; was = now; x += (api.x - x) * soft; y += (api.y - y) * soft; dive += (api.dive - dive) * (1 - .84 ** f);      // the same on a screen with 60 or 120 pictures a second
    const bx = (1 - bwid) * at[0], by = (1 - bhei) * at[1], k = Math.min(1, 1.1 * bwid);      // on a phone, where little of the width shows, it moves less
    gl.uniform4f(U.box, bx, by, bwid, bhei);
    gl.uniform4f(U.cam, (x * .026 + Math.sin(T * .27) * .011) * k, (y * .016 + Math.cos(T * .21) * .006 + (api.lift || 0)) * 1.0, dive, still);
    gl.uniform3f(U.eye, bx + bwid * eye[0], by + bhei * eye[1], 0); gl.uniform4f(U.t, T % 3600, T - t0, sparks, pw / ph);
    gl.uniform2f(U.lod, Math.max(0, Math.log2(1 / r)), Math.max(0, Math.log2(bw / pw / r)));
    gl.drawArrays(gl.TRIANGLES, 0, 3); sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); sent = now; ticks = 0;
  }
  const frame = (now) => {
    raf = 0; if (!run || gone) return; raf = requestAnimationFrame(frame);
    // the graphics card gets a new picture only when it has finished the last one. When it is often not done by the next turn, the
    // pictures become coarser; when it always is, they become finer again, once
    if (sync) {
      ticks++; if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(sync); sync = null;
      miss = miss * .92 + (ticks > 1 && now - sent > 20 ? .08 : 0); seen++;
      if (seen > 20 && miss > .3 && fine > .45) { fine = Math.max(.45, fine * .82); sure = rose; seen = miss = 0; }
      else if (seen > 150 && miss < .03 && fine < 1 && !sure) { fine = Math.min(1, fine * 1.12); rose = true; seen = miss = 0; }
    }
    // nothing moves but the steam: half the pictures are enough; after a minute it rests, until something moves again
    if (!moved || Math.abs(api.dive - dive) + Math.abs(api.x - x) + Math.abs(api.y - y) > .002) moved = now;
    if (now - moved > 60000 || (now - moved > 1500 && now - was < 30)) return;
    draw(now);
  };
  api.on = (v) => { if (v === run || gone) return; run = v; if (v && api.ready) raf ||= requestAnimationFrame(frame); };
  api.end = () => {
    if (gone) return; gone = true; run = false; cancelAnimationFrame(raf); canvas.classList.remove("on"); kit.lost = null; if (kit.dead) return;
    if (sync) gl.deleteSync(sync); sync = null; for (const t of mine) gl.deleteTexture(t); canvas.width = canvas.height = 1; gl.flush();
    if (spare.length < 3) spare.push(kit); else { const l = gl.getExtension("WEBGL_lose_context"); if (l) l.loseContext(); }
  };
  api.draw = () => draw(performance.now());
  kit.lost = () => { gone = true; canvas.classList.remove("on"); if (failed) failed(); };
  const load = async (unit, url) => {
    const grey = unit === 1, blob = await (await fetch(url)).blob(), im = await createImageBitmap(blob, grey ? { colorSpaceConversion: "none" } : undefined);
    await turn(gl, () => {
      if (gone) return false; const w = im.width, h = im.height; mine.push(picture(gl, unit)); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, grey ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
      gl.texStorage2D(gl.TEXTURE_2D, grey ? 1 : Math.floor(Math.log2(Math.max(w, h))) + 1, grey ? gl.R8 : gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, im); if (!grey) gl.generateMipmap(gl.TEXTURE_2D);
      if (unit === 0) { pw = w; ph = h; } if (unit === 2) bw = w;
    });
    if (im.close) im.close();
  };
  Promise.all([load(0, pic), load(1, deep), load(2, back)]).then(() => {
    if (gone) return; api.ready = true; t0 = performance.now() / 1000; draw(performance.now()); canvas.classList.add("on"); if (ready) ready(); if (run) raf ||= requestAnimationFrame(frame);
  }).catch((e) => { console.warn("the picture stays still:", e); if (failed && !gone) failed(); });
  return api;
}
export { wide };
