// Campaign labels for the homepage and team checkout. No storage or visitor identifier.
// Only forward the marketing labels we use. Never forward the original query string.
// linkedin-story and linkedin-platform (31 Dec 2026): two films, one test, so each says which one it was.
const SOURCE = /^(?:mail-[a-z]{2,12}(?:-name)?|googleads-[a-z0-9-]{1,24}|google|bing|(?:linkedin|meta)(?:-[a-z]{2,12})?|reddit|youtube|email|newsletter|producthunt|partner|facebook|instagram|x|ramen)$/;
const LABEL = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/;

export function campaignLink(search, privacy = {}) {
  const unchanged = href => href;
  if (privacy.doNotTrack === "1" || privacy.globalPrivacyControl) return unchanged;
  const data = new URLSearchParams(search);
  const value = key => {
    const all = data.getAll(key);
    if (all.length !== 1 || all[0].length > 40 || /[0-9]{5}/.test(all[0])) return "";
    const lower = all[0].toLowerCase();
    return LABEL.test(lower) ? lower : "";
  };
  const source = value("utm_source");
  if (!SOURCE.test(source)) return unchanged;
  const labels = new URLSearchParams({ utm_source: source });
  for (const key of ["utm_medium", "utm_campaign"]) {
    const v = value(key);
    if (v) labels.set(key, v);
  }
  return href => {
    const url = new URL(href);
    for (const [key, v] of labels) url.searchParams.set(key, v);
    return url.href;
  };
}

// Keep the source on the path from the homepage to Teams, IT and back.
// A worker imports the same sanitizer, without any browser side effects.
export const orderLink = typeof document === "undefined" ? href => href : campaignLink(location.search, navigator);
if (typeof document !== "undefined" && location.search.includes("utm_source")) {
  for (const a of document.querySelectorAll("a[href]")) {
    if (a.origin === location.origin && ["/teams/", "/teams/for-it/"].includes(a.pathname) && !a.getAttribute("href").startsWith("#")) {
      const href = orderLink(a.href);
      if (href !== a.href) a.href = href;
    }
  }
}
