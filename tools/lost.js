// Somebody asked for an address we don't have. If it is only a letter or two away from one of our pages ("/fishbow", "/Goldie", "/fish-bowl"),
// they typed it by hand: take them there. Anything else stays on this page.
const SAID = { fish: "fishbowl/", goldfish: "goldie/", "new-year": "fishbowl/", newyear: "fishbowl/", wrapped: "chatgpt-wrapped/", recap: "chatgpt-wrapped/", quiz: "normal/", pinata: "dale-dale-dale-pinata/", rosca: "es/rosca/", roscon: "es/rosca/", galette: "fr/galette/", kingcake: "king-cake/", abeto: "abeto-app-new-year/", pricing: "#plans", prices: "#plans", plans: "#plans" };
export const tidy = (path) => path.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\/index\.html$|\.html?$/, "").replace(/^\/+|[/.,;:!?)\]'"”’»]+$/g, "").replace(/[\s_]+/g, "-");
export function far(a, b, most) {                      // how many letters have to change
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
export function nearest(path, pages) {                 // pages: ["fishbowl/", "teams/", "changelog.html", …]
  const want = tidy(path); if (want.length < 4) return "";
  const same = pages.find((page) => tidy(page) === want); if (same) return same;
  if (SAID[want]) return SAID[want];
  const most = want.length < 6 ? 1 : want.length < 12 ? 2 : 3; let best = "", least = most + 1, twice = false;
  for (const page of pages) {
    const name = tidy(page); if (name.length < 4) continue;
    const d = far(want, name, most);
    if (d < least) { least = d; best = page; twice = false; } else if (d === least && d <= most) twice = true;
  }
  if (best && !twice) return best;
  const longer = pages.filter((page) => tidy(page).startsWith(want)).sort((x, y) => x.length - y.length);      // cut off somewhere on the way
  if (longer.length && want.length > 5) return longer[0];
  const shorter = pages.filter((page) => { const name = tidy(page); return name.length > 3 && want.startsWith(name) && want.length - name.length < 4; }).sort((x, y) => y.length - x.length);
  return shorter[0] || "";
}
if (typeof document !== "undefined" && document.currentScript === null && typeof location !== "undefined") {
  let path = location.pathname; try { path = decodeURIComponent(path); } catch (e) { /* as it stands */ }
  fetch("/sitemap.xml").then((r) => r.text()).then((t) => {
    const pages = (t.match(/<loc>[^<]+<\/loc>/g) || []).map((x) => x.replace(/<\/?loc>/g, "").replace(/^https:\/\/getramenai\.com\//, "")).filter(Boolean), to = nearest(path, pages);
    if (to) setTimeout(() => location.replace("/" + to + location.hash), 350);
  }).catch(() => { /* then this page is all there is */ });
}
