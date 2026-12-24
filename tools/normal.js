// "Are you normal with ChatGPT?" Ten questions, and a city at night in which every lit window is one real person out of the public
// WildChat chats (counted in research/habits). With each answer the people who do it differently turn their light off.
// The answers stay in this page. A link to a friend carries them as two or three letters after the # and nothing else.

import { HOUSE, board, dark, light, off, plan, trees } from "./city.js";
import { HABITS, PEOPLE, SAME } from "./normal-data.js";

// what is asked, what a person who does it hears, and how it is called when two friends differ
const ASK = {
  please: ["say please?", "please", "says please"],
  hello: ["say hello first?", "hello", "says hello"],
  one_word: ["send just one word?", "one-word messages", "sends single words"],
  no_question_mark: ["leave out a question mark?", "no question mark", "skips the question mark"],
  long: ["paste in something really long?", "long pastes", "pastes long things"],
  night: ["write to it after midnight?", "after midnight", "writes after midnight"],
  thanks: ["say thank you?", "thank you", "says thank you"],
  wrong: ["tell it that it’s wrong?", "“that’s wrong”", "tells it that it’s wrong"],
  capitals: ["WRITE IN CAPITALS?", "capitals", "writes in capitals"],
  sorry: ["say sorry to it?", "sorry", "says sorry"],
};
const SMALL = { long: "More than 1,000 letters, a third of a page.", night: "Between midnight and 5 in the morning.", one_word: "Like “more”, “yes” or “shorter”.", wrong: "Any way of saying it counts." };
const YOU = { please: "you say please", hello: "you say hello first", one_word: "you send single words", no_question_mark: "you skip the question mark", long: "you paste in long things", night: "you write to it after midnight", thanks: "you say thank you", wrong: "you tell it that it’s wrong", capitals: "you WRITE IN CAPITALS", sorry: "you say sorry to it" };
const NOT = { please: "you don’t say please", hello: "you don’t say hello", one_word: "you don’t send single words", no_question_mark: "you never forget the question mark", long: "you don’t paste in long things", night: "you leave it alone at night", thanks: "you don’t say thank you", wrong: "you don’t tell it that it’s wrong", capitals: "you don’t shout", sorry: "you don’t say sorry" };
const DO = { please: "say please", hello: "say hello first", one_word: "send single words", no_question_mark: "leave out the question mark", long: "paste in long things", night: "write after midnight", thanks: "say thank you", wrong: "tell it that it’s wrong", capitals: "write in capitals", sorry: "say sorry" };
// the first that fits is yours
const KINDS = [
  ["The Perfect Guest", "please hello thanks", "", "Hello, please, thank you. Somebody raised you well."],
  ["The Angry Boss", "capitals wrong", "", "When it’s wrong, the whole street can hear it."],
  ["The Apologizer", "sorry", "", "You say sorry to a computer. It forgave you long ago."],
  ["The Loud One", "capitals", "", "NO NEED TO SHOUT. IT CAN HEAR YOU."],
  ["The Diplomat", "please thanks", "", "A please going in, a thank you going out."],
  ["The Strict Teacher", "wrong", "", "It got something wrong, and you said so."],
  ["The Midnight Texter", "night one_word", "", "After midnight, one word has to be enough."],
  ["The Deadline Hero", "night long", "", "Something very long, pasted in very late. We’ve all been there."],
  ["The Night Owl", "night", "", "The best questions come after midnight."],
  ["The Friendly Neighbor", "hello", "", "You say hello before you ask. Few people do."],
  ["The Grateful One", "thanks", "", "You said thank you. It noticed, probably."],
  ["The Quiet Charmer", "please", "", "One small please. It counts."],
  ["The Telegram", "one_word no_question_mark", "", "Short. No question mark. Done."],
  ["The One-Word Wonder", "one_word", "", "Why use many words"],
  ["The Copy-Paster", "long", "", "You bring the whole thing. It does the reading."],
  ["The Fast Typer", "no_question_mark", "", "Who has time for a question mark"],
  ["The Straight Talker", "", "", "No hello, no please, no fuss."],
];

const N = PEOPLE, many = (n) => n.toLocaleString("en-US"), bit = (h) => 1 << HABITS.indexOf(h), all = [...SAME];
const share = (h) => all.reduce((n, [m, k]) => n + (m & bit(h) ? k : 0), 0) / N;
/** How many people gave the same answers to the first `done` questions. */
export const like = (mask, done = HABITS.length) => { const f = (1 << done) - 1; return all.reduce((n, [m, k]) => n + ((m & f) === (mask & f) ? k : 0), 0); };
export const kindOf = (mask) => KINDS.find(([, need]) => need.split(" ").filter(Boolean).every((h) => mask & bit(h)));
/** The habit in which you differ from most people, and how few share it. */
export const rarest = (mask) => HABITS.map((h) => { const yes = !!(mask & bit(h)), p = share(h); return { h, yes, p: yes ? p : 1 - p }; }).sort((a, b) => a.p - b.p)[0];
/** Normal is what many do: the part of all people whose own set of answers is more common than yours. */
export const above = (mask) => { const mine = like(mask); return all.reduce((n, [, k]) => n + (k > mine ? k : 0), 0) / N; };
export const verdict = (mask) => { const r = above(mask); return !like(mask) ? "One of a kind." : r < .35 ? "Perfectly normal." : r < .6 ? "Pretty normal." : r < .82 ? "A little unusual." : r < .97 ? "Not very normal." : "Not normal at all."; };
const some = (p) => (p >= .3 ? `${Math.round(p * 100)} in 100` : `1 in ${many(Math.round(1 / p))}`);
const code = (mask) => (mask | 1 << HABITS.length).toString(36), read = (s) => { const n = parseInt(s, 36); return n >> HABITS.length === 1 ? n & (1 << HABITS.length) - 1 : null; };

const root = document.querySelector("[data-make=normal]"), $ = (s) => root.querySelector(s), part = (name) => root.querySelectorAll("[data-part]").forEach((x) => { x.hidden = x.dataset.part !== name; });
const canvas = document.querySelector(".city"), c = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width: 900px) and (orientation: portrait), (max-width: 639px)");      // the same line as in normal.css
const layer = () => { const x = document.createElement("canvas"); return { el: x, c: x.getContext("2d") }; }, base = layer(), lights = layer(), front = layer();
const KEEP = "ramen-normal", kept = () => { try { return localStorage.getItem(KEEP); } catch { return null; } }, sent = new URLSearchParams(location.hash.slice(1)).get("me") || "", again = sent && sent === kept();
const friend = again ? null : read(sent);
let P, order = [], mine = 0, dpr = 1, lit = 0, shown = 0, want = N, raf = 0, last = 0, seen = true, fresh = [], font = "Inter, sans-serif", wide = 0, at = -1, answers = 0, home = false;

// ------------------------------------------------------------------ the city: one window for each person, one of them is yours
/** Yours is a window in the middle of the house; the last lights of the others burn around it. */
function people(p) {
  const h = p.house, d = (w) => Math.hypot(w.x + w.w / 2 - h.mid, (w.y - h.tiers[2].y - h.ch * 1.2) * .8), house = p.windows.slice(0, HOUSE).map((w, i) => [i, d(w)]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
  let s = 11; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; }, mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const own = house.shift(), near = mix(house.splice(0, 34)), rest = mix(house), far = mix(p.windows.map((_, i) => i).slice(HOUSE));
  return { own, order: [...near, ...rest, ...far] };
}
const windowsFor = (p, n, list) => (n < HOUSE ? Math.round(n) : Math.min(list.length, HOUSE - 1 + Math.ceil((n - HOUSE + 1) / ((N - HOUSE + 1) / (list.length - HOUSE + 1)))));
function build() {
  const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
  wide = W; dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H))); const low = small.matches; P = plan(W, H, low ? 46 : Math.max(40, Math.min(110, W * .068)), { most: N + 1, second: false, wide: 7.6, over: low || H < 480 ? 34 : Math.max(0, Math.min(56, 820 - H)), phone: low });
  ({ own: mine, order } = people(P));
  for (const x of [{ el: canvas, c }, base, lights, front]) { x.el.width = Math.round(W * dpr); x.el.height = Math.round(H * dpr); x.c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  font = getComputedStyle(document.body).fontFamily; dark(base.c, P); trees(front.c, P); lit = 0; fresh = []; turn(); draw();
}
function turn(now = performance.now()) {
  const to = windowsFor(P, shown, order); fresh = fresh.filter((f) => { if (f.i >= to) return false; if (now - f.at < 240) return true; light(lights.c, P, order[f.i]); return false; });
  for (; lit < to; lit++) { const quick = calm.matches || to - lit > 200; light(lights.c, P, order[lit], !quick); if (!quick) fresh.push({ i: lit, at: now }); }
  for (; lit > to; lit--) off(lights.c, P, order[lit - 1]);
}
const glow = (g, x, y, R, a, rgb = "255, 190, 110") => { const f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, `rgba(${rgb}, ${a})`); f.addColorStop(1, `rgba(${rgb}, 0)`); g.fillStyle = f; g.fillRect(x - R, y - R, R * 2, R * 2); };
/** Your own window: rose, with a small sign on it. */
function own(g, p, i, f, say = "You") {
  const w = p.windows[i], cw = p.house.cw, x = w.x + w.w / 2, y = w.y + w.h / 2; glow(g, x, y, cw * 2.6, .62, "255, 120, 160"); light(g, p, i);
  g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = "#ff9fbd"; g.fillRect(w.x, w.y, w.w, w.h); g.restore(); g.strokeStyle = "#fff"; g.lineWidth = Math.max(1.5, cw * .07); g.strokeRect(w.x, w.y, w.w, w.h);
  const s = Math.max(11, cw * .5); g.font = `850 ${s}px ${f}`; const tw = g.measureText(say).width + s * .9, th = s * 1.5, ty = w.y - th - s * .42; g.fillStyle = "#fff"; g.strokeStyle = "#070a17"; g.lineWidth = Math.max(1.5, s * .14); g.lineJoin = "round";
  g.beginPath(); g.moveTo(x - tw / 2, ty); g.lineTo(x + tw / 2, ty); g.lineTo(x + tw / 2, ty + th); g.lineTo(x + s * .3, ty + th); g.lineTo(x, ty + th + s * .42); g.lineTo(x - s * .3, ty + th); g.lineTo(x - tw / 2, ty + th); g.closePath(); g.stroke(); g.fill(); g.fillStyle = "#b3264f"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(say, x, ty + th * .54);
}
const sign = (n, asked, me) => (n >= N || !asked ? `${many(Math.round(n))} people` : n < .5 ? (me ? "just me" : "just you") : `${many(Math.round(n))} like ${me ? "me" : "you"}`);
function scene(g, p, list, i, n, layers, f) {
  const h = p.house, k = Math.min(1, windowsFor(p, n, list) / HOUSE), x = h.mid, y = h.tiers[1].y, R = h.cw * 13;
  if (k > .02) glow(g, x, y, R, (.2 * k).toFixed(3), "255, 176, 92");
  if (n < 46) for (let j = 0; j < windowsFor(p, n, list); j++) { const w = p.windows[list[j]]; glow(g, w.x + w.w / 2, w.y + w.h / 2, h.cw * 1.9, .4); }
  const me = g !== c; layers(); board(g, p, 0, true, f, sign(n, home || me, me)); if (home || me) own(g, p, i, f, me && n < N ? "Me" : "You");
}
function draw() {
  c.clearRect(0, 0, P.W, P.H); c.drawImage(base.el, 0, 0, P.W, P.H);
  scene(c, P, order, mine, shown, () => c.drawImage(lights.el, 0, 0, P.W, P.H), font); c.drawImage(front.el, 0, 0, P.W, P.H);
}
function step(now) {
  raf = 0; const d = want - shown, ms = Math.min(400, last ? now - last : 16); last = now;
  if (calm.matches || Math.abs(d) < .6) shown = want; else shown += Math.sign(d) * Math.max(ms * .012, Math.abs(d) * (1 - Math.exp(-ms / 260)));
  if ((d > 0 && shown > want) || (d < 0 && shown < want)) shown = want;
  if (P) { turn(now); if (seen) draw(); }
  if (shown !== want || fresh.length) next(); else last = 0;
}
const next = () => { if (!raf) raf = requestAnimationFrame(step); };

// ------------------------------------------------------------------ the questions
const fact = $("[data-fact]"), ask = $("[data-q]");
function question(i) {
  at = i; const h = HABITS[i]; part("ask"); document.body.classList.add("nq-on"); $("[data-no]").textContent = i + 1; ask.textContent = ASK[h][0]; ask.classList.toggle("long", ASK[h][0].length > 16);
  $("[data-small]").textContent = SMALL[h] || ""; $("[data-back]").hidden = !i; root.querySelectorAll("[data-dots] i").forEach((d, k) => { d.className = k < i ? "done" : k === i ? "on" : ""; });
  want = i ? like(answers, i) : N; dusk(.5 + i * .04); next();
}
const dusk = (k) => canvas.parentElement.style.setProperty("--late", k);
function answer(yes) {
  if (at < 0 || at >= HABITS.length) return;
  const h = HABITS[at], p = Math.round(share(h) * 100); answers = yes ? answers | 1 << at : answers & ~(1 << at);
  fact.textContent = yes ? `${p} in 100 ${DO[h]} too.` : `${100 - p} in 100 don’t ${DO[h]} either.`;
  if (at + 1 < HABITS.length) question(at + 1); else finish();
}
function finish(quiet = false) {
  document.body.classList.remove("nq-on"); at = HABITS.length; const n = like(answers), [name, , , line] = kindOf(answers), rare = rarest(answers); part("end"); want = n; dusk(.92); next();
  $("[data-verdict]").textContent = verdict(answers); $("[data-n]").textContent = n ? `${many(n)} ${n === 1 ? "person" : "people"}` : "Nobody"; $("[data-rest]").textContent = n ? `out of ${many(N)} ${n === 1 ? "talks" : "talk"} to ChatGPT exactly like you.` : `out of ${many(N)} people talks to ChatGPT exactly like you.`;
  $("[data-kind]").textContent = name; $("[data-line]").textContent = line; $("[data-rare]").textContent = `Your rarest habit: ${(rare.yes ? YOU : NOT)[rare.h]}. ${rare.p < .5 ? "Only " : ""}${some(rare.p)} people ${rare.yes ? "do" : "can say that"}.`;
  document.querySelectorAll(".hab tr[data-h]").forEach((row) => {
    const yes = !!(answers & bit(row.dataset.h)), was = row.querySelector("em"), em = was || row.querySelector("th").appendChild(document.createElement("em"));
    em.className = yes ? "yes" : ""; em.textContent = (yes ? "you do" : "you don’t") + (friend === null ? "" : friend & bit(row.dataset.h) ? ", your friend does" : ", your friend doesn’t"); row.classList.toggle("me", yes);
  });
  const two = $("[data-friend]"); two.hidden = friend === null;
  if (friend !== null) { const diff = HABITS.filter((h) => (friend ^ answers) & bit(h)); two.innerHTML = diff.length ? `<b>You and your friend: ${10 - diff.length} of 10 the same.</b> Only one of you ${ASK[diff[0]][2]}.` : "<b>You and your friend gave the same ten answers.</b> Who copied whom?"; }
  try { localStorage.setItem(KEEP, code(answers)); } catch { /* then a reload asks again */ }
  history.replaceState(null, "", `#me=${code(answers)}`); if (quiet) return;
  $("[data-verdict]").focus({ preventScroll: true });
  if (small.matches && scrollY < 60) setTimeout(() => { if (at === HABITS.length && scrollY < 60) scrollTo({ top: canvas.clientHeight * .46, behavior: calm.matches ? "auto" : "smooth" }); }, calm.matches ? 0 : 1500);
}
root.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if ("start" in b.dataset) { answers = 0; fact.textContent = ""; home = true; question(0); ask.focus({ preventScroll: true }); }
  else if ("a" in b.dataset) answer(b.dataset.a === "1"); else if ("back" in b.dataset) { fact.textContent = ""; question(at - 1); }
  else if ("again" in b.dataset) { answers = 0; fact.textContent = ""; history.replaceState(null, "", location.pathname); question(0); scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); }
  else if ("share" in b.dataset) send(b); else if ("save" in b.dataset) save(); else if ("copy" in b.dataset) copy(b);
});
addEventListener("keydown", (e) => { if (at < 0 || at >= HABITS.length || e.metaKey || e.ctrlKey || e.altKey || /^(?:input|textarea|select)$/i.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === "y") answer(true); else if (k === "n") answer(false); });

// ------------------------------------------------------------------ to a friend
const link = () => `https://getramenai.com/normal/#me=${code(answers)}`;
/** Your ten answers as ten windows, lit or dark: this travels in any message. */
const windows = () => HABITS.map((h) => (answers & bit(h) ? "\u{1F7E7}" : "\u2B1B")).join("");
const lead = (n) => `${!n ? "Not one" : n === 1 ? "Only one" : n > 400 ? many(n) : `Only ${many(n)}`} of ${many(N)} people`, verb = (n) => (n > 1 ? "talk" : "talks");
const words = () => { const n = like(answers); return `I’m ${kindOf(answers)[0]}. ${lead(n)} ${verb(n)} to ChatGPT like me.\n${windows()}\nAre you normal?`; };
/** The picture to share: the dark city, the few lights that are left, and yours. */
export function picture(mask = answers, W = 1080, H = 1350, start = false) {
  const el = document.createElement("canvas"); el.width = W; el.height = H; const g = el.getContext("2d"), f = font, sky = g.createLinearGradient(0, 0, 0, H); [[0, "#0b0f2c"], [.34, "#2a1d5c"], [.62, "#7a3566"], [.84, "#e07a52"], [1, "#f4a35c"]].forEach(([k, v]) => sky.addColorStop(k, v)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  let s = 7; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; }; for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(255, 244, 220, ${(.25 + r() * .7).toFixed(2)})`; const d = 1 + r() * 2.4; g.beginPath(); g.arc(r() * W, r() * H * .5, d, 0, 7); g.fill(); }
  const top = Math.round(H * (W > H ? 0 : .4)), k = W > H ? 1 : W / 420, p = plan(W / k, (H - top) / k, W > H ? 10 : 12, { most: N + 1, second: false, wide: 7.6, phone: W <= H }), { own: i, order: list } = people(p), n = start ? N : like(mask);
  g.save(); g.translate(0, top); g.scale(k, k); dark(g, p);
  scene(g, p, list, i, n, () => { for (let j = 0; j < windowsFor(p, n, list); j++) light(g, p, list[j]); }, f); trees(g, p); g.restore();
  const put = (t, x, y, size, color, weight = 900, max = W - 128, line = size * .13, align = "left") => { g.textAlign = align; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.font = `${weight} ${size}px ${f}`; if ("letterSpacing" in g) g.letterSpacing = `${-size * .045}px`; while (g.measureText(t).width > max) { size -= 2; g.font = `${weight} ${size}px ${f}`; } g.strokeStyle = "#070a17"; g.lineWidth = line * 2; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y); if ("letterSpacing" in g) g.letterSpacing = "0px"; return size; };
  if (start) { put("Are you normal", 56, 196, 104, "#fff3e2", 900, W * .55); put("with ChatGPT?", 56, 300, 104, "#ffb46a", 900, W * .55); put(`Ten questions. ${many(N)} real people.`, 60, 372, 36, "#fff3e2", 720, W * .5, 4); put("getramenai.com/normal", 60, 424, 30, "#ffd9a6", 720, W * .5, 4); }
  else { put("Are you normal with ChatGPT?", 64, 118, 40, "#ffd9a6", 780, W - 128, 4); put(kindOf(mask)[0], 60, 238, 122, "#ffb46a"); put(lead(n), 64, 340, 66, "#fff3e2", 860); put(`${verb(n)} to ChatGPT like me.`, 64, 418, 66, "#fff3e2", 860); g.fillStyle = "rgba(7, 10, 23, .84)"; g.fillRect(0, H - 86, W, 86); put("getramenai.com/normal", W / 2, H - 30, 38, "#ffb46a", 820, W, 0, "center"); }
  return el;
}
const png = () => new Promise((ok) => picture().toBlob(ok, "image/png")), NAME = "Am I normal with ChatGPT.png";
async function save() { const a = document.createElement("a"), u = URL.createObjectURL(await png()); a.href = u; a.download = NAME; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); }
async function copy(b) { const t = `${words()} ${link()}`; try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement("textarea"); x.value = t; document.body.append(x); x.select(); document.execCommand("copy"); x.remove(); } const was = b.textContent; b.textContent = "Copied"; setTimeout(() => { b.textContent = was; }, 1600); }
async function send(b) {
  const files = [new File([await png()], NAME, { type: "image/png" })], text = words(), url = link();
  try { if (navigator.canShare && navigator.canShare({ files, text, url })) await navigator.share({ files, text, url }); else if (navigator.share) await navigator.share({ text, url }); else await copy(b); } catch { /* they closed the share window */ }
}
root.querySelectorAll("[data-to]").forEach((a) => a.addEventListener("click", () => { const t = encodeURIComponent(words()), u = encodeURIComponent(link()); a.href = a.dataset.to === "x" ? `https://x.com/intent/post?text=${t}&url=${u}` : a.dataset.to === "whatsapp" ? `https://wa.me/?text=${t}%20${u}` : a.dataset.to === "facebook" ? `https://www.facebook.com/sharer/sharer.php?u=${u}` : `https://www.linkedin.com/sharing/share-offsite/?url=${u}`; }));

// ------------------------------------------------------------------ the start: the lights come on
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && P) draw(); }).observe(canvas);
let wait = 0; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { if (P && canvas.clientWidth === wide && Math.abs(canvas.clientHeight - P.H) < 60) return; build(); }, P ? 160 : 0); }).observe(canvas);
if (friend !== null) { dusk(.42); $("[data-hint]").hidden = false; $("[data-start]").textContent = "Find out how alike you are"; }
if (again) { answers = read(sent); home = true; finish(true); }
build(); next(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => P && draw());
window.ramenNormal = { like, kindOf, rarest, verdict, above, picture, words, code, read, KINDS, get now() { return { want, shown, lit, at, answers, windows: order.length }; } };
