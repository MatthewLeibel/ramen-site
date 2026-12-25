// The page's clock is ours while a film is made (research/launch/shoot.py puts this into every page before its own code runs).
// Until __clock.hold() everything goes on as always; then time stands still and moves only when __clock.to(ms) is called: timers,
// requestAnimationFrame, performance.now, Date, CSS animations and transitions all follow it. Chance is the same in every run.
(() => {
  const real = { now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window), st: window.setTimeout.bind(window), ct: window.clearTimeout.bind(window), si: window.setInterval.bind(window), ci: window.clearInterval.bind(window), D: Date };
  const START = window.__day || Date.UTC(2026, 11, 28, 16, 0, 0), rafs = new Map(), timers = new Map(), seen = new WeakMap();
  let held = false, now = 0, id = 1 << 20, seed = 20261224;
  Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => (held ? now : real.now());
  window.Date = class extends real.D { constructor(...a) { if (a.length) super(...a); else super(START + (held ? now : 0)); } static now() { return START + (held ? now : 0); } };
  window.requestAnimationFrame = (f) => { if (!held) return real.raf(f); rafs.set(++id, f); return id; };
  window.cancelAnimationFrame = (i) => { if (!rafs.delete(i)) real.caf(i); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!held) return real.st(f, ms, ...a); timers.set(++id, { f, a, at: now + Math.max(0, +ms || 0) }); return id; };
  window.setInterval = (f, ms = 0, ...a) => { if (!held) return real.si(f, ms, ...a); const every = Math.max(4, +ms || 0); timers.set(++id, { f, a, at: now + every, every }); return id; };
  window.clearTimeout = window.clearInterval = (i) => { if (!timers.delete(i)) { real.ct(i); real.ci(i); } };
  // a graphics card made of software: every picture is finished before the next one is asked for, and it is always the sharpest one
  if (window.WebGL2RenderingContext) {
    const G = WebGL2RenderingContext.prototype, more = G.getExtension, wait = G.clientWaitSync;
    G.getExtension = function (n) { return n === "WEBGL_debug_renderer_info" ? null : more.call(this, n); };
    G.clientWaitSync = function (...a) { if (!held) return wait.apply(this, a); this.finish(); return this.ALREADY_SIGNALED; };
  }
  const roots = () => [document, ...(window.__roots || [])];
  function moves() {
    for (const r of roots()) for (const a of r.getAnimations()) {
      if (!seen.has(a)) { seen.set(a, now); a.pause(); }
      const t = (now - seen.get(a)) * Math.abs(a.playbackRate || 1), end = a.effect ? a.effect.getComputedTiming().endTime : Infinity;
      try { if (t >= end) { if (a.playState !== "finished") a.finish(); } else a.currentTime = t; } catch { /* it is gone already */ }
    }
  }
  const settle = () => new Promise((ok) => real.st(ok, 0));
  window.__clock = {
    get now() { return now; }, get held() { return held; }, settle,
    hold() { held = true; now = 0; moves(); },
    async to(ms) {
      for (let n = 0; n < 4000; n++) {
        let k = 0, t = null; for (const [i, x] of timers) if (x.at <= ms && (!t || x.at < t.at)) { k = i; t = x; }
        if (!t) break; now = Math.max(now, t.at); if (t.every) t.at += t.every; else timers.delete(k);
        try { if (typeof t.f === "function") t.f(...t.a); } catch (e) { console.error(e); } await null;
      }
      now = ms; const list = [...rafs.values()]; rafs.clear(); for (const f of list) { try { f(now); } catch (e) { console.error(e); } }
      await settle(); moves();
    },
  };
})();
