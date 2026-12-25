// node shift.cjs <base> <times> <still|flat> <page> …: what moves while a page loads on a slow phone, and a picture at the end
const p = require("puppeteer-core"), fs = require("fs"); const [base, times, mode, ...pages] = process.argv.slice(2);
(async () => {
  const b = await p.launch({ executablePath: process.env.CHROME_PATH, headless: "new", args: ["--no-sandbox"] }); fs.mkdirSync("out", { recursive: true });
  for (const u of pages) for (const big of [false, true]) for (let i = 0; i < +times; i++) {
    const g = await (await b.createBrowserContext()).newPage(); await g.setViewport(big ? { width: 1366, height: 768 } : { width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    if (mode === "still") await g.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    const c = await g.createCDPSession(); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const errs = []; g.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    await g.evaluateOnNewDocument(() => { window.__s = []; const name = (n) => { if (!n) return "gone"; const e = n.nodeType === 1 ? n : n.parentElement; if (!e) return n.nodeName; let s = ""; for (let x = e, k = 0; x && k < 4; x = x.parentElement, k++) s = `${x.tagName.toLowerCase()}${x.id ? "#" + x.id : ""}${x.className && x.className.baseVal === undefined ? "." + String(x.className).trim().split(/\s+/).join(".") : ""}` + (s ? " > " + s : ""); return s; }; const r = (q) => `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push([Math.round(e.startTime), +e.value.toFixed(3), (e.sources || []).slice(0, 3).map((s) => `${name(s.node)} [${r(s.previousRect)} -> ${r(s.currentRect)}]`)]); }).observe({ type: "layout-shift", buffered: true }); });
    await g.goto(base + u, { waitUntil: "load", timeout: 90000 }); await new Promise((r) => setTimeout(r, 3500));
    const s = await g.evaluate(() => ({ s: window.__s.filter((x) => x[1] > 0.01), c: document.documentElement.className, h: (document.querySelector(".leg") || document.body).offsetHeight, m: !!window.ramenStage }));
    console.log("SH", mode, u, big ? "wide" : "phone", i, "sum", s.s.reduce((a, x) => a + x[1], 0).toFixed(3), "|", s.c, "| first part", s.h, errs.join(" ; ")); for (const x of s.s) { console.log("   #", x[0], x[1]); for (const y of x[2]) console.log("     ", y.slice(0, 330)); }
    if (!i) { const n = `out/${mode}_${u.replace(/\W+/g, "_")}_${big ? "w" : "p"}`; await g.screenshot({ path: n + "_a.jpg", type: "jpeg", quality: 60 }); const H = await g.evaluate(() => innerHeight); for (const k of [.7, 1.4]) { await g.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), H * k); await new Promise((r) => setTimeout(r, 1200)); await g.screenshot({ path: `${n}_${k}.jpg`, type: "jpeg", quality: 60 }); } }
    await g.close();
  }
  await b.close();
})();
