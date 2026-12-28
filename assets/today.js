// One line at the foot of our English pages on the day RAMen is on Product Hunt (28 December 2026). a11y.js loads it on that
// day only; add ?today to any address to see it earlier. It keeps nothing in the browser. Take both out after the launch.
(function () {
  if (!/^en/i.test(document.documentElement.lang || 'en') || /producthunt/i.test(document.referrer + location.search)) return;   // who comes from there knows
  function put() {
    if (document.querySelector('[data-cake]')) return;          // the king cake has its buttons there
    var s = document.createElement('style'), d = document.createElement('aside');
    s.textContent = '.today{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:3px 16px;' +
      'padding:12px 56px calc(12px + env(safe-area-inset-bottom,0px)) 20px;background:#1d1322;color:#fff6e6;border-top:2.5px solid #f0912f;font:600 16px/1.4 Inter,system-ui,sans-serif;text-align:left}' +
      '.today a{color:#ffb055;font-weight:750;text-decoration:underline;text-underline-offset:3px}.today a:hover{color:#ffd9a8}' +
      '.today button{position:absolute;right:6px;top:50%;width:44px;height:44px;margin-top:-22px;border:0;background:none;color:#fff6e6;font:400 26px/1 system-ui,sans-serif;cursor:pointer}' +
      '.today a:focus-visible,.today button:focus-visible{outline:3px solid #ffb055;outline-offset:2px}@media (max-width:760px){.today{display:block;padding:11px 52px calc(11px + env(safe-area-inset-bottom,0px)) 16px;font-size:15px}.today a{margin-left:7px;white-space:nowrap}.today i{display:none}}' +
      '.today i{font-style:normal}@media print{.today{display:none}}';
    d.className = 'today'; d.setAttribute('aria-label', 'Today');
    d.innerHTML = '<span>RAMen is live on Product Hunt today<i>: one memory for all your AIs, faster long chats</i>.</span>' +
      '<a href="https://www.producthunt.com/posts/ramen-4" data-do="hunt">See the launch</a><button type="button" aria-label="Close">×</button>';
    d.querySelector('button').addEventListener('click', function () { d.remove(); });
    document.head.appendChild(s); document.body.appendChild(d);
  }
  if (document.body) put(); else document.addEventListener('DOMContentLoaded', put);
})();
