// Counts this visit for RAMen: which page was opened, from which site, on a phone or a computer, whether anything was done on it at all
// (programs open pages, too), and which button was pressed.
// No cookies, nothing kept in your browser, nothing about you, and never a word of what you paste. A browser that asks not to be
// counted (Do Not Track, Global Privacy Control) is not counted. What arrives is added up by day: https://getramenai.com/privacy.html#our-website
(function () {
  var n = navigator, at = "https://ramen-visits.matthewsleibel.workers.dev/", me = document.currentScript, page = (me && me.dataset.page) || location.pathname, from = "", mark = "", did = false;
  if (!/^(www\.)?getramenai\.com$/.test(location.hostname) || n.webdriver || n.doNotTrack === "1" || n.globalPrivacyControl || !n.sendBeacon) return;
  function tell(x) { x.p = page; try { n.sendBeacon(at, JSON.stringify(x)); } catch (e) { /* then this one is not counted */ } }
  function open() {
    try { from = document.referrer ? new URL(document.referrer).hostname : ""; mark = new URLSearchParams(location.search).get("utm_source") || ""; } catch (e) { /* unknown is "direct" */ }
    tell({ f: from, u: mark, w: window.innerWidth < 760 ? 1 : 0, m: page === location.pathname ? undefined : location.pathname });          // m: the address that does not exist, so we can repair the link
  }
  if (document.prerendering) document.addEventListener("prerenderingchange", open, { once: true }); else open();
  function real(e) { if (!did && e.isTrusted) { did = true; tell({ r: 1, f: from, u: mark }); } }
  ["pointermove", "pointerdown", "touchstart", "wheel", "keydown"].forEach(function (k) { addEventListener(k, real, { passive: true, capture: true }); });
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("a[href], button") : null, to = b ? b.getAttribute("href") || "" : "", act = "";
    if (!b) return;
    if (to.indexOf("https://buy.polar.sh/") === 0) act = to === window.FREE_CHECKOUT ? "free" : to === window.LIFETIME_CHECKOUT ? "lifetime" : to === window.TEAM_CHECKOUT ? "team" : "trial";
    else if (to.indexOf("https://chromewebstore.google.com/") === 0) act = "chrome";
    else if (b.dataset.do) act = b.dataset.do;                                             // the buttons of the tools: copy, word, pdf …
    else if ("cal" in b.dataset) act = "calendar"; else if ("share" in b.dataset || b.id === "share") act = "share"; else if ("save" in b.dataset || b.id === "save") act = "save";
    if (/^[a-z]{2,12}$/.test(act)) tell({ a: act, u: mark || undefined });                                        // u: which of our own ads or links brought this visit, if any
  }, true);
})();
