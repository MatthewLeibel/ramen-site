const p = require("puppeteer-core");
(async () => {
  const b = await p.launch({ executablePath: process.env.CHROME_PATH, headless: "new", args: ["--no-sandbox"] });
  for (const u of process.argv.slice(3)) for (let i = 0; i < +process.argv[2]; i++) {
    const g = await (await b.createBrowserContext()).newPage(); await g.setViewport({ width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    const c = await g.createCDPSession(); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await g.evaluateOnNewDocument(() => { window.__s = []; const name = (n) => { if (!n) return "gone"; const e = n.nodeType === 1 ? n : n.parentElement; if (!e) return n.nodeName; let s = ""; for (let x = e, k = 0; x && k < 4; x = x.parentElement, k++) s = `${x.tagName.toLowerCase()}${x.id ? "#" + x.id : ""}${x.className && x.className.baseVal === undefined ? "." + String(x.className).trim().split(/\s+/).join(".") : ""}` + (s ? " > " + s : ""); return s; }; const r = (q) => `${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)}`;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push([Math.round(e.startTime), +e.value.toFixed(3), e.hadRecentInput, Math.round(scrollY), document.documentElement.className + " | " + document.body.className, (e.sources || []).slice(0, 5).map((s) => `${name(s.node)} [${r(s.previousRect)} -> ${r(s.currentRect)}]`)]); }).observe({ type: "layout-shift", buffered: true }); });
    await g.goto("https://getramenai.com" + u, { waitUntil: "load", timeout: 60000 }); await new Promise((r) => setTimeout(r, 4500));
    const s = await g.evaluate(() => window.__s.filter((x) => x[1] > 0.004)); console.log("SH", u, i, s.length ? "" : "quiet"); for (const x of s) { console.log("   #", x.slice(0, 5).join(" ")); for (const y of x[5]) console.log("     ", y.slice(0, 380)); }
    await g.close();
  }
  await b.close();
})();
