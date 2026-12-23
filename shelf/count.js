// RAMen Shelf: a year with AI in numbers, counted from the chats while they are read. Only counts come out of here,
// and the short replies counted are from a fixed list, so nothing private can end up in the picture people share.
// Kept apart for each app, so bringing in a second app adds to the first and bringing the same one again replaces it.

const REPLIES = new Set([..."yes no ok okay sure thanks more continue next again shorter longer simpler why how please perfect great nice cool good hi hello hey yep and what wrong".split(" "), "thank you", "go on", "another one", "make it shorter", "make it longer", "try again", "are you sure", "keep going", "do it", "go ahead", "that is wrong"]);
const blank = () => ({ chats: 0, asks: 0, words: 0, by: {}, hours: Array(24).fill(0), short: {}, longest: ["", 0] });
const key = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

export class Year {
  constructor() { this.raw = {}; }           // app -> year -> counts, in plain objects, so the page can keep them
  take(chat) {
    const seen = {}, app = (this.raw[chat.app] = this.raw[chat.app] || {});
    for (const m of chat.messages || []) {
      if (m.who !== "you") continue;
      const t = m.t || chat.created; if (!t) continue;
      const d = new Date(t * 1000), y = d.getFullYear(), c = (app[y] = app[y] || blank()), text = String(m.text || ""), k = key(d);
      seen[y] = (seen[y] || 0) + 1;
      c.asks++; c.hours[d.getHours()]++; c.by[k] = (c.by[k] || 0) + 1;
      c.words += Math.min(400, (text.slice(0, 6000).match(/[\p{L}\p{N}'’-]+/gu) || []).length);   // a pasted wall of text is not typing
      if (text.length < 24) { const s = text.toLowerCase().replace(/[^\p{L}\s']/gu, "").replace(/\s+/g, " ").trim(); if (REPLIES.has(s)) c.short[s] = (c.short[s] || 0) + 1; }
    }
    for (const [y, n] of Object.entries(seen)) { const c = app[y]; c.chats++; if (n > c.longest[1]) c.longest = [chat.title || "", n]; }
  }
}
/** The year to show: this one (in January and February the one that just ended), else the last one with chats */
export function yearOf(raw, now = new Date()) {
  const want = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear(), have = [...new Set(Object.values(raw || {}).flatMap((a) => Object.keys(a).map(Number)))].sort((a, b) => b - a);
  const y = have.includes(want) ? want : have[0];
  if (y === undefined) return null;
  const c = blank(), apps = {};
  for (const [app, years] of Object.entries(raw)) {
    const k = years[y]; if (!k) continue;
    apps[app] = k.asks; c.chats += k.chats; c.asks += k.asks; c.words += k.words;
    k.hours.forEach((n, i) => { c.hours[i] += n; });
    for (const f of ["by", "short"]) for (const [d, n] of Object.entries(k[f])) c[f][d] = (c[f][d] || 0) + n;
    if (k.longest[1] > c.longest[1]) c.longest = k.longest;
  }
  const months = Array(12).fill(0), days = Object.keys(c.by).map(Number).sort((a, b) => a - b);
  let streak = 0, run = 0, last = null, busiest = [y, 1, 1, 0];
  for (const k of days) {
    const d = new Date(Math.floor(k / 10000), (Math.floor(k / 100) % 100) - 1, k % 100), n = c.by[k];
    months[d.getMonth()] += n;
    if (n > busiest[3]) busiest = [d.getFullYear(), d.getMonth() + 1, d.getDate(), n];
    run = last && Math.round((d - last) / 864e5) === 1 ? run + 1 : 1; last = d; streak = Math.max(streak, run);
  }
  return { year: y, chats: c.chats, asks: c.asks, words: c.words, apps, days: days.length, streak, months, busiest, hours: c.hours, short: Object.entries(c.short).sort((a, b) => b[1] - a[1]).slice(0, 5), longest: c.longest };
}
