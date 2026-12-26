// What stands on a note that Goldie delivers, and how it fits into a link. The whole message lies behind the # of the address: it goes from one
// person to the other and never to us, because browsers don't send that part to anybody (25 December 2026).
//   pack({ o, to, from, text })  → "0k2ifxg4yik…"       unpack("#0k2ifxg4yik…") → { o, to, from, text } | { broken: true } | null (no note in it)
// Only small letters and digits, so no messenger can break the link; two letters in it tell whether something is missing at the end.

import { T } from "../assets/words.js";

export const MOST = { to: 24, from: 24, text: 160 };
export const yearOf = (d = new Date()) => d.getFullYear() + (d.getMonth() > 5 ? 1 : 0);          // the year people wish each other now
export const inSeason = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 10) || (d.getMonth() === 0 && d.getDate() <= 6);

/** n is "Anna" or "" */
export const OCCASIONS = [
  { key: "year", name: T("New Year"), h: [T("Send a New Year’s wish"), T("by goldfish.")], text: (y) => T("Happy New Year! May {0} be a year to remember.", y), cheer: (n) => (n ? T("Happy New Year, {0}!", n) : T("Happy New Year!")), after: T("Oh! Hello! What a nice note! Which year is it?"), party: "fire" },
  { key: "birthday", name: T("Birthday"), h: [T("Send a birthday wish"), T("by goldfish.")], text: () => T("Happy birthday! Have a day to remember."), cheer: (n) => (n ? T("Happy birthday, {0}!", n) : T("Happy birthday!")), after: T("Oh! Hello! Is that cake? Is it my birthday?"), party: "paper" },
  { key: "thanks", name: T("Thank you"), h: [T("Say thank you"), T("by goldfish.")], text: () => T("Thank you! I won’t forget that."), cheer: (n) => (n ? T("Thank you, {0}!", n) : T("Thank you!")), after: T("Oh! Hello! Thank you! For what?"), party: "hearts" },
  { key: "sorry", name: T("Sorry"), h: [T("Say sorry"), T("by goldfish.")], text: () => T("Sorry, I forgot. I’m no better than a goldfish."), cheer: (n) => (n ? T("Sorry, {0}!", n) : T("Sorry!")), after: T("Oh! Hello! I’m so sorry! What did I do?"), party: "drops" },
  { key: "love", name: T("Love"), h: [T("Send your love"), T("by goldfish.")], text: () => T("I love you. Every three seconds, all over again."), cheer: (n) => (n ? T("Somebody loves you, {0}!", n) : T("Somebody loves you!")), after: T("Oh! Hello! I love you too! Who are you?"), party: "hearts" },
  { key: "hello", name: T("Hello"), h: [T("Say hello"), T("by goldfish.")], text: () => T("I was just thinking of you."), cheer: (n) => (n ? T("Hello, {0}!", n) : T("Hello!")), after: T("Oh! Hello! Did I say that already?"), party: "paper" },
];

const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;          // signs nobody sees; some turn the writing round
export const tidy = (t, most) => [...String(t ?? "").normalize("NFC").replace(HIDDEN, " ").replace(/\s+/g, " ").trim()].slice(0, most).join("").trim();
/** links, mail addresses and phone numbers: she carries wishes, nothing people could be fooled with */
export const LINK = /https?:|www\.|[\w-]\.(?:com|net|org|io|ru|cn|xyz|top|info|co|ly|gg|app|link|site|online|shop|club|live|pro|biz)\b|\S@\S+\.\S|(?:\d[\s()+-]*){10,}/;

const ABC = "abcdefghijklmnopqrstuvwxyz234567";
function letters(u) {
  let out = "", v = 0, n = 0;
  for (const b of u) { v = (v << 8) | b; n += 8; while (n >= 5) { out += ABC[(v >>> (n - 5)) & 31]; n -= 5; } v &= (1 << n) - 1; }
  return n ? out + ABC[(v << (5 - n)) & 31] : out;
}
function bytes(s) {
  const out = []; let v = 0, n = 0;
  for (const c of s) { v = (v << 5) | ABC.indexOf(c); n += 5; if (n >= 8) { out.push((v >>> (n - 8)) & 255); n -= 8; } v &= (1 << n) - 1; }
  return new Uint8Array(out);
}
const sum = (u) => { let h = 7; for (const b of u) h = (h * 31 + b) % 1021; return ABC[h >> 5] + ABC[h & 31]; };

/** the text every occasion starts with is not written out: "=27" is New Year's text for 2027, "=" that of the others */
export function pack({ o = 0, to = "", from = "", text = "" }, now = new Date()) {
  const y = yearOf(now), mine = tidy(text, MOST.text), usual = !mine || mine === OCCASIONS[o].text(y);
  const u = new TextEncoder().encode([tidy(to, MOST.to), tidy(from, MOST.from), usual ? (o ? "=" : `=${y % 100}`) : mine].join("\n"));
  return `${o}${sum(u)}${letters(u)}`;
}

export function unpack(hash) {
  const m = /^#?(\d)([a-z2-7]*)$/.exec(String(hash || "").toLowerCase()); if (!m) return null;
  const o = +m[1], u = bytes(m[2].slice(2)); if (o >= OCCASIONS.length || m[2].length < 4 || sum(u) !== m[2].slice(0, 2)) return { broken: true };
  let part; try { part = new TextDecoder("utf-8", { fatal: true }).decode(u).split("\n"); } catch { return { broken: true }; }
  if (part.length !== 3) return { broken: true };
  const to = tidy(part[0], MOST.to), from = tidy(part[1], MOST.from), y = /^=\d\d$/.test(part[2]) ? 2000 + +part[2].slice(1) : 0, usual = OCCASIONS[o].text(y || yearOf());
  const text = part[2] === "=" || y ? usual : tidy(part[2], MOST.text);
  return { o, to: LINK.test(to) ? "" : to, from: LINK.test(from) ? "" : from, text: !text || LINK.test(text) ? usual : text };          // made by hand to fool somebody: she only brings the usual text
}

/** For whom a wish is meant, and one that fits. Tapped, it goes on the bowl. */
export const BORROW = (y = yearOf()) => [
  [T("Funny"), [T("Happy New Year! My resolutions for {0} are the ones from {1}. They’re as good as new.", y, y - 1), T("Happy New Year! I don’t make resolutions any more. I kept that one for three seconds."), T("Happy New Year! It’s {0}, and I’ll keep writing {1} until March.", y, y - 1), T("Happy New Year! May your coffee be strong and your Mondays short.")]],
  [T("Friends"), [T("Happy New Year! I forget a lot of things, but never you."), T("Happy New Year! In {0} we finally do what we wanted to do in {1}.", y, y - 1), T("Happy New Year! May your battery always be full."), T("Happy New Year! Let’s see each other more in {0}, and our phones less.", y)]],
  [T("Family"), [T("Happy New Year! I don’t say it often enough: I’m glad we’re family."), T("Happy New Year! Thank you for everything, all year long."), T("Happy New Year! I miss you. See you soon in {0}.", y), T("Happy New Year! Save me a chair and something good to eat.")]],
  [T("Colleagues"), [T("Happy New Year! May {0} have fewer meetings.", y), T("Happy New Year! It’s good to work with you."), T("Happy New Year! I have already forgotten my password."), T("Happy New Year! I’ll answer your email from {0} very soon.", y - 1)]],
  [T("Customers"), [T("Happy New Year! Thank you for your trust. We’re glad you’re with us."), T("Thank you for a good year together. We look forward to {0}.", y), T("Happy New Year from all of us! It’s a pleasure to work for you."), T("Happy New Year! We wish you good health, good ideas and good luck in {0}.", y)]],
  [T("Short"), [T("Happy New Year! Stay just the way you are."), T("All the best for {0}!", y), T("Happy New Year! I’m glad you exist."), T("To {0}, and to us!", y)]],
];

/** the same for a birthday; they go into a birthday fishbowl */
export const CAKE = [T("Happy birthday! I forgot how old you are. That’s my present."), T("Happy birthday! I’m glad you were born."), T("Happy birthday! May your cake be big and your to-do list short."), T("Happy birthday! I forget a lot of things, but never you."), T("Happy birthday! You’re not getting older, only better at forgetting."), T("Happy birthday! Let’s see each other more this year, and our phones less."), T("Happy birthday! Save me a piece of cake."), T("Happy birthday! Stay just the way you are.")];
