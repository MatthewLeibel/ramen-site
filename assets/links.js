// Links that change in one place, for every page that loads this file.
//
// ADD_TO_CHROME: the RAMen add-on's page in the Chrome Web Store (live since 13 November 2026, version 1.3.1). The
// pages also carry this address and the words "Add to Chrome" in their own HTML; set it back to null only if the
// listing is ever taken down (then each button falls back to its own address). While it is set, on every page:
//   a[data-add-to-chrome]   goes straight to the store, and takes the words in its data-live-text ("Add to Chrome")
//   [data-store-soon]       the "waiting for the store" notes and the email form hide themselves
//   [data-store-live]       what only makes sense once it is in the store (hidden until then) shows itself
var ADD_TO_CHROME = "https://chromewebstore.google.com/detail/ramen/lckfcnjgdfgkodanlilfgjkgelffgcii";

// FREE_CHECKOUT and LIFETIME_CHECKOUT: the Polar checkout links of RAMen Free ($0) and RAMen Lifetime ($79, with the
// FOUNDER discount: $49 for the first 500). Until each is set, its plan card and anything marked for it stay hidden
// ([data-free-live], [data-lifetime-live]) and its stand-in shows ([data-free-soon]); once set, a[data-free-checkout]
// and a[data-lifetime-checkout] go there and the stand-ins hide.
var FREE_CHECKOUT = "https://buy.polar.sh/polar_cl_9WtKPgfsBxdyODMrkx1xznSBPyWk3K04zS5o23JaDou";
var LIFETIME_CHECKOUT = "https://buy.polar.sh/polar_cl_Tr6ojzoANKCKNl3t1Z7qBbv7w1qErG1IGDLOV0gkWAG";

(function () {
  [[FREE_CHECKOUT, 'free'], [LIFETIME_CHECKOUT, 'lifetime']].forEach(function (p) {
    if (!p[0]) return;
    document.querySelectorAll('a[data-' + p[1] + '-checkout]').forEach(function (a) { a.href = p[0]; });
    document.querySelectorAll('[data-' + p[1] + '-live]').forEach(function (el) { el.hidden = false; });
    document.querySelectorAll('[data-' + p[1] + '-soon]').forEach(function (el) { el.hidden = true; });
  });
})();

// TEAM_CHECKOUT: Polar's checkout link of RAMen for teams (seats: $1.99 a month each for the first 100, $1.00 for each above), live since
// 29 December 2026. When it is empty, the button on /teams/ writes an email to support@getramenai.com instead (site/tools/seats.js).
var TEAM_CHECKOUT = "https://buy.polar.sh/polar_cl_2msqPpSvMq9X1E03KrvD8RQxf5QK8oDnKj6Xu1NxZJa";
// TEAM_SEATS: the same payment page with the number of seats already in it: this address and the number (site/worker/seats.js). When it is
// empty, the button opens TEAM_CHECKOUT, where every buyer starts at one seat.
var TEAM_SEATS = "https://ramen-seats.matthewsleibel.workers.dev/";

// SHELF_ADDON: the add-on in the Chrome Web Store has RAMen Shelf in it (version 1.6.0 or newer). Until then what needs
// it stays hidden ([data-shelf-addon-live]) and its stand-in shows ([data-shelf-addon-soon]).
var SHELF_ADDON = false;
(function () {
  if (!SHELF_ADDON) return;
  document.querySelectorAll('[data-shelf-addon-live]').forEach(function (el) { el.hidden = false; });
  document.querySelectorAll('[data-shelf-addon-soon]').forEach(function (el) { el.hidden = true; });
})();

(function () {
  if (!ADD_TO_CHROME) return;
  document.querySelectorAll('a[data-add-to-chrome]').forEach(function (a) {
    a.href = ADD_TO_CHROME;
    a.rel = 'noopener';
    if (a.hasAttribute('data-live-text')) a.textContent = a.getAttribute('data-live-text');
  });
  document.querySelectorAll('[data-store-soon]').forEach(function (el) { el.hidden = true; });
  document.querySelectorAll('[data-store-live]').forEach(function (el) { el.hidden = false; });
})();
