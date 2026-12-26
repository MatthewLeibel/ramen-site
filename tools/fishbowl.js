// The New Year's fishbowl: friends drop a wish into somebody's bowl, folded into a paper animal. Goldie guards them all, and she can't give anything
// away, because she forgets everything after three seconds. At midnight on New Year's Eve the bowl opens (25 December 2026).
// Every wish is one day of the new year: 365 fit in, and the ring round the bowl shows how far the year is covered.
// Who sees what: fishbowl-net.js locks a wish before it leaves the friend's browser; the key is only with the person who made the bowl.
//   the page alone      make a bowl                 #k7m2x9qa          leave a wish in this one (or, on the maker's own device, look at it)
//   #k7m2x9qa.<key>     the maker's private link: it is taken in, and out of the address at once
// Two kinds of bowls, two pages (data-fish): /fishbowl/ for New Year, /birthday/ for the day somebody was born. A New Year's bowl opens at midnight sharp, one
// for a birthday a thousandth of a second later (two, when it was made on the day itself and opens at the end of it): so whoever has the link knows the kind.
import { LANG, T } from "../assets/words.js";
import { bowl } from "./goldie-bowl.js";
import * as net from "./fishbowl-net.js";
import { KINDS, NAMES, PAPER, fold, svgOf } from "./origami.js";
import { BORROW, CAKE, LINK, tidy, yearOf } from "./wish-note.js";

const root = document.querySelector("[data-fish]"), $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)], HERE = location.href.split(/[?#]/)[0], Y = yearOf();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches, DAY = 864e5;
const PARTY = root.dataset.fish === "birthday", kind = (o) => o % 6e4, today = () => new Date().setHours(0, 0, 0, 0); let OPENS = PARTY ? today() + 1 : new Date(Y, 0, 1).getTime();          // when a new bowl would open; on /birthday/ this follows the day somebody picks
const b = bowl($("[data-tank]"), { calm, fold, small: .86, hat: PARTY });
let turn = 0, sound = false, ctx = null, at = null, key = "", me = null, twoTimes = false;          // at: the bowl in front of us { id, n, o, p, c, k }; key: only when it is ours
const wait = (ms, now) => new Promise((r) => setTimeout(() => r(now === turn), ms));
const mark = (name) => { const x = document.createElement("button"); x.hidden = true; x.type = "button"; x.dataset.do = name; root.append(x); x.click(); x.remove(); };          // for our own count: one more, nothing else

// ------------------------------------------------------------------ what this browser keeps: the keys of my bowls, and where I left a wish
const box = (name) => ({ all() { try { return JSON.parse(localStorage.getItem(name)) || {}; } catch { return {}; } }, put(id, x) { try { const a = this.all(); if (x) a[id] = { ...a[id], ...x }; else delete a[id]; localStorage.setItem(name, JSON.stringify(a)); return true; } catch { return false; } } });
const MINE = box("ramen-fishbowls"), LEFT = box("ramen-fishbowl-wishes");
const dot = (t) => t + (LANG === "ja" ? "。" : ".");
const HERE_IS = [...(navigator.languages || []), LANG === "pt" ? "pt-BR" : LANG].find((x) => { try { return x.toLowerCase().startsWith(LANG) && Intl.getCanonicalLocales(x).length; } catch { return false; } });          // January 5 or 5 January, as people write it where they are; some browsers report languages that don't exist
const date = (n, o = at?.o ?? OPENS, year = false) => { const d = new Date(o); d.setDate(d.getDate() + n); const s = new Intl.DateTimeFormat(HERE_IS, { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}) }).format(d); return LANG === "fr" ? s.replace(/^1 /, "1er ") : s; };          // the day of the n-th wish, 0 is the day the bowl opens

// ------------------------------------------------------------------ sounds, only when somebody wants them
function blip(from, to, s = .1, v = .12, type = "sine", when = 0) {
  if (!sound) return; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); const t = ctx.currentTime + when, w = ctx.createOscillator(), a = ctx.createGain(); w.type = type; w.frequency.setValueAtTime(from, t); w.frequency.exponentialRampToValueAtTime(to, t + s); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + s); w.connect(a).connect(ctx.destination); w.start(t); w.stop(t + s + .02);
}
const SOUND = { blub: () => { blip(260, 620, .09); blip(320, 760, .08, .09, "sine", .1); }, pop: () => blip(900, 180, .07, .1), lose: () => blip(620, 150, .5, .1), fold: () => { blip(1400, 900, .03, .05, "triangle"); blip(1700, 1000, .03, .05, "triangle", .07); blip(2000, 1200, .03, .05, "triangle", .14); }, splash: () => { blip(700, 120, .18, .2); blip(300, 700, .1, .1, "sine", .16); blip(380, 820, .09, .08, "sine", .27); }, joy: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, f * 1.01, .16, .09, "triangle", i * .09)), say: () => blip(380 + Math.random() * 260, 420 + Math.random() * 260, .035, .035, "triangle"), bang: () => { blip(170, 45, .28, .16, "triangle"); blip(1900, 500, .2, .03, "sawtooth", .03); } };

// ------------------------------------------------------------------ fireworks over the lake, never more than about one a second
const sky = $("[data-sky]"), c = sky.getContext("2d"), INK = "#170d15", GAY = ["#ffb46a", "#ff8fb0", "#fff3e2", "#a9e6d8", "#c9a6ff", "#ffd95c"];
let rays = [], raf = 0, last = 0, W = 0, H = 0, plan = null;
const any = (list) => list[Math.floor(Math.random() * list.length)], rnd = (x, y) => x + Math.random() * (y - x);
function size() { const r = sky.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; sky.width = Math.round(W * d); sky.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); }
function burst(x, y) { const col = any(GAY), two = any(GAY), n = 16, far = Math.min(W, H) * rnd(.15, .23); for (let i = 0; i < n; i++) rays.push({ x, y, a: (i + (i % 2) * .5) / n * Math.PI * 2, far: far * (i % 2 ? .62 : 1), c: i % 2 ? two : col, age: 0, life: rnd(1, 1.3) }); SOUND.bang(); }
function paint(dt) {
  c.clearRect(0, 0, W, H); c.lineCap = "round";
  for (let i = rays.length; i--;) {
    const p = rays[i]; p.age += dt; const k = p.age / p.life; if (k >= 1) { rays.splice(i, 1); continue; }
    const out = 1 - (1 - Math.min(1, k * 1.25)) ** 3, from = p.far * Math.max(.12, out * out * .96), to = p.far * out, fall = 26 * k * k, x = Math.cos(p.a), y = Math.sin(p.a); if (to - from < 1.5) continue;
    c.globalAlpha = Math.min(1, (1 - k) * 3); c.beginPath(); c.moveTo(p.x + x * from, p.y + y * from + fall); c.lineTo(p.x + x * to, p.y + y * to + fall); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = p.c; c.stroke(); c.globalAlpha = 1;
  }
}
function fly(now) { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (plan) { plan.t += dt; if (plan.t > plan.next) { plan.next += plan.t < 7 ? .85 : 2.2; burst(rnd(W * .08, W * .94), rnd(H * .1, H * .42)); } if (plan.t > 26) plan = null; } paint(dt); raf = rays.length || plan ? requestAnimationFrame(fly) : 0; }
function party() { size(); rays = []; last = 0; plan = null; if (calm) { for (const [x, y] of [[.12, .2], [.47, .34], [.88, .16]]) burst(W * x, H * y); for (const p of rays) p.age = .42; paint(0); return; } plan = { t: 0, next: 0 }; if (!raf) raf = requestAnimationFrame(fly); }
addEventListener("resize", () => { if (raf || calm) size(); });

// ------------------------------------------------------------------ what she says
const sayBox = $("[data-say]"), lamps = $("[data-lamps]"), card = $("[data-card]");
const light = (n) => [...lamps.children].forEach((x, i) => x.classList.toggle("on", i < n));
async function talk(text, mood, now, atOnce = calm) {
  b.mood(mood); card.classList.remove("gone"); card.querySelector(".wi-tongue")?.remove(); $("[data-live]").textContent = text; sayBox.textContent = "";
  const seen = document.createElement("span"), rest = document.createElement("span"); rest.className = "gd-rest"; sayBox.append(seen, rest); rest.textContent = text;
  if (atOnce) { seen.textContent = text; rest.textContent = ""; return wait(calm ? 1100 : 200, now); }
  const all = [...text], t0 = performance.now(); let due = 0, n = 0; const when = all.map((ch) => { const x = due; due += ch === "…" ? 430 : /[.!?。！？]/.test(ch) ? 95 : ch > "\u2e80" ? 58 : 23; return x; });
  while (n < all.length) {
    const t = performance.now() - t0, was = n; while (n < all.length && when[n] <= t) n++;
    if (n > was) { seen.textContent = all.slice(0, n).join(""); rest.textContent = all.slice(n).join(""); if (Math.floor(n / 3) > Math.floor(was / 3) && /[\p{L}\d]/u.test(all[n - 1])) SOUND.say(); b.talk(all[n - 1] !== "…"); }
    if (!(await wait(23, now))) return false;
  }
  if (!(await wait(due - when[all.length - 1], now))) return false;
  b.talk(false); return true;
}
/** the three lamps go out, and everything is gone: she swims round and is happy to see you */
async function forget(now, ms = 800) {
  for (let n = 3; n > 0; n--) { light(n); if (!(await wait(ms, now))) return false; } light(0);
  b.talk(false); b.mood("blank"); SOUND.lose(); if (!(await wait(620, now))) return false;
  card.classList.add("gone"); b.blub(9); SOUND.pop(); if (!(await wait(b.round(1.2) * 1000, now))) return false; light(3); return true;
}

// ------------------------------------------------------------------ the parts of the stage
const PARTS = ["make", "write", "pick", "sent", "mine", "read", "over"], part = (name) => $(`[data-${name}]`), no = $("[data-no]"), keeper = document.querySelector("[data-keeper]"), wide = (t) => [...t].reduce((n, x) => n + (x > "\u2e80" ? 1.8 : 1), 0);
function stage(name) { root.classList.remove("busy", ...PARTS); root.classList.add(name); for (const p of PARTS) part(p).hidden = p !== name; $("[data-letter]").hidden = true; no.hidden = true; keeper.hidden = name !== "mine"; $("[data-instead]").hidden = $("[data-over-own]").hidden = false; $("[data-send]").hidden = $("[data-cant]").hidden = $("[data-remember]").hidden = $("[data-yours]").hidden = true; tag(); }
const head = (a, z) => { const h = $("h1"); h.textContent = !z ? a : LANG === "ja" ? a : `${a} `; if (z) { const s = document.createElement("span"); s.className = "shine"; s.textContent = z; h.append(s); } h.classList.toggle("much", wide(a + (z || "")) > 46); };
const oops = (t, field) => { no.textContent = t; no.hidden = false; field?.focus(); };
const away = () => oops(T("That didn’t work. Check your connection and try again."));
const paperOf = (id, i) => ([...String(id)].reduce((n, x) => n + x.charCodeAt(0), 0) + i * 3) % PAPER.length;          // the same wish has the same colour for everybody
const born = (o) => { const d = new Date(o); if (kind(o) === 2) d.setDate(d.getDate() - 1); return new Intl.DateTimeFormat(HERE_IS, { day: "numeric", month: "short" }).format(d).replace(/\./g, "").toLocaleUpperCase(LANG); };
const plate = (x) => [tidy(x.n, 24).split(" ")[0].toLocaleUpperCase(LANG), kind(x.o) ? born(x.o) : String(new Date(x.o).getFullYear())], PLAIN = [T("YOU LIVE"), T("HERE")];          // the wooden sign in the gravel: whose bowl it is
const sheets = (x) => [...x.k].map((k, i) => [parseInt(k, 36) % KINDS, paperOf(x.id, i)]);

/** the year as a ring round the bowl: a stroke for every day, bright as far as wishes go */
function year(n, o = OPENS) {
  if (year.o !== o) calendar(year.o = o); year.n = n; $("[data-lit]").setAttribute("stroke-dasharray", `${Math.min(365, n)} 365`); const f = $("[data-flag]"), here = -Math.PI / 2 + (Math.min(364, n) - .5) / 365 * Math.PI * 2; f.hidden = !n; for (const t of $("[data-months]").children) t.classList.toggle("off", n > 0 && Math.abs(Math.atan2(Math.sin(t.at - here), Math.cos(t.at - here))) < (innerWidth < 761 ? .37 : .27)); if (!n) return;
  f.textContent = date(n - 1, o).replace(/(?: de| d’)? (\p{L}{3})\p{L}*$/u, " $1").replace(/^(\p{L}{3})\p{L}+(?= \d)/u, "$1"); const r = 61; f.style.left = `${50 + r * Math.cos(here)}%`; f.style.top = `${54.7 + r / 1.015 * Math.sin(here)}%`;
}
const months = $("[data-months]");
/** the names of the months, each where its middle lies; the day the bowl opens is on top */
function calendar(o) {
  const d = new Date(o), from = new Date(d.getFullYear(), d.getMonth(), d.getDate()), f = new Intl.DateTimeFormat(LANG, { month: LANG === "ja" ? "numeric" : "short" });
  months.replaceChildren(...Array.from({ length: 12 }, (_, m) => {
    const first = new Date(d.getFullYear(), d.getMonth() + m, 1), mid = Math.round((first - from) / DAY) + new Date(d.getFullYear(), d.getMonth() + m + 1, 0).getDate() / 2, a = -Math.PI / 2 + ((mid + 365) % 365) / 365 * Math.PI * 2, t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.at = a; t.setAttribute("x", (117.5 * Math.cos(a)).toFixed(1)); t.setAttribute("y", (117.5 * Math.sin(a)).toFixed(1)); t.setAttribute("class", Math.sin(a) > .8 ? "low deep" : Math.sin(a) > .5 ? "low" : ""); t.textContent = f.format(first).replace(".", "").slice(0, 4); return t;
  }));
}

// ------------------------------------------------------------------ somebody makes a bowl
const NAME = $("[data-name]"), title = document.title;
const SAMPLE = (i) => [[0, 3, 7, 4, 1, 8, 2, 6, 5][i % 9], (i * 3 + 1) % PAPER.length];
/** what the page is about, without a word: one wish after the other falls in, and the year fills up day by day */
async function falling(now) { if (calm) return; for (let i = 5; i < 31; i++) { if (!(await wait(i < 9 ? 1900 : 3400, now))) return; b.hold(...SAMPLE(i)); if (!(await wait(520, now))) return; b.drop(); if (!(await wait(700, now))) return; year(i + 1); } }
async function make(note, name = "") {
  if (!PARTY && Date.now() >= OPENS) return void location.replace(document.querySelector("[data-party]").href);          // New Year is over: from here on it's birthdays
  const now = ++turn; at = null; key = ""; if (location.hash && !part2()) history.replaceState(null, "", HERE); document.title = title; stage("make"); light(3); b.hold(null); b.write(PLAIN); b.paper(Array.from({ length: 5 }, (_, i) => SAMPLE(i))); year(5); falling(now); if (name) NAME.value = name; if (PARTY) others();
  head(PARTY ? T("Friends fill your birthday with wishes.") : T("Friends fill your year with wishes."), T("A goldfish keeps them.")); if (note) oops(note);
  if (!(await wait(calm ? 0 : 500, now)) || !(await talk(T("Oh! Hello! I’m Goldie. I’m very good at keeping secrets."), "proud", now)) || !(await wait(1100, now))) return; if (await speaks(now)) return;
  if (!(await talk(T("Your friends whisper me a wish for you, and three seconds later…"), "happy", now)) || !(await forget(now))) return;
  await talk(T("Oh! Hello! I’m Goldie. I’m very good at keeping secrets."), "proud", now);
}
part("make").addEventListener("submit", async (e) => {
  e.preventDefault(); const n = tidy(NAME.value, 24), go = e.target.querySelector("[type=submit]"); if (!n) return oops(PARTY ? T("Whose birthday is it? Write the name.") : T("Whose bowl is it? Write your name."), NAME); if (LINK.test(n)) return oops(T("Just a name, please."), NAME);
  const gift = PARTY && $("[data-gift]").checked; if (PARTY) { const o = opens(); if (!o) return oops(T("And when is it? Pick the day."), DATE[0]); OPENS = o; year(year.n); }
  if (!net.able()) return oops(T("This browser can’t lock the wishes. Please open the page in Safari, Chrome or Firefox.")); if (go.disabled) return; go.disabled = true; no.hidden = true; ++turn;
  try { const x = await net.newBowl(n, OPENS, LANG); key = x.key; MINE.put(x.id, { key, n, o: OPENS, gift, made: Date.now() }); me = gift ? me : n; mark("bowlmake"); history.replaceState(null, "", `${HERE}#${x.id}`); await mine(x.id, key, true); }
  catch (err) { if (err.why === "many") oops(T("So many bowls! Goldie has no room for a new one just now. Please try again tomorrow.")); else away(); } finally { go.disabled = false; }
});

// ------------------------------------------------------------------ the day, on /birthday/
const DATE = PARTY ? ["d", "m"].map((x) => $(`[data-${x}]`)) : [];
if (PARTY) {
  const [D, M] = DATE, f = new Intl.DateTimeFormat(HERE_IS, { month: "long" }), put = (x, first, list) => x.append(new Option(first, ""), ...list.map((t, i) => new Option(t, String(i + (x === D ? 1 : 0)))));
  put(D, T("Day"), Array.from({ length: 31 }, (_, i) => LANG === "ja" ? `${i + 1}日` : String(i + 1))); put(M, T("Month"), Array.from({ length: 12 }, (_, i) => f.format(new Date(2027, i, 1))));
  if (new Intl.DateTimeFormat(HERE_IS, { day: "numeric", month: "long" }).formatToParts(new Date()).find((x) => x.type === "day" || x.type === "month").type === "month") D.before(M);          // March 14, 14 March
  for (const x of DATE) x.onchange = () => { x.classList.toggle("set", x.value !== ""); no.hidden = true; const o = opens(); if (!o) return; OPENS = o; year(year.n); b.nod(); };          // the ring turns: her year begins on that day
}
/** the next midnight on which that day begins; on the day itself the bowl opens at the end of it */
function opens() {
  const [d, m] = DATE.map((x) => (x.value === "" ? NaN : +x.value)); if (!d || Number.isNaN(m) || new Date(2028, m + 1, 0).getDate() < d) return 0;
  const t = today(), y = new Date(t).getFullYear(), x = new Date(y, m, d); if (x.getTime() === t) return new Date(y, m, d + 1).getTime() + 2; return (x.getTime() > t ? x : new Date(y + 1, m, d)).getTime() + 1;
}
/** the other bowls this browser has the key of */
function others() { const p = $("[data-others]"), all = Object.entries(MINE.all()).filter(([, x]) => kind(x.o) && x.o + 40 * DAY > Date.now()).sort((x, y) => x[1].o - y[1].o).slice(0, 4); p.hidden = !all.length; p.replaceChildren(T("Your bowls:"), ...all.map(([id, x]) => { const a = el("a", x.n); a.href = `#${id}`; return a; })); }

// ------------------------------------------------------------------ a friend leaves a wish
const TEXT = $("[data-text]"), FROM = $("[data-from]"), IDEAS = { year: BORROW(Y).flatMap(([, t]) => t), party: CAKE }, ideas = () => IDEAS[kind(at.o) ? "party" : "year"]; let animal = 0, idea = Math.floor(Math.random() * 24), tint = 0;
const theirs = () => LEFT.all()[at.id]?.length || 0, please = () => (kind(at.o) ? head(T("Leave {0} a", at.n), T("birthday wish.")) : head(T("Leave {0} a wish", at.n), T("for {0}.", Y)));
async function guest(x, again) {
  const now = ++turn; at = x; key = ""; const n = x.n; document.title = kind(x.o) ? T("Leave {0} a birthday wish", n) : T("Leave {0} a wish for {1}", n, Y); b.hold(null); b.write(plate(x)); b.paper(sheets(x)); year(x.c, x.o); light(3); fillKinds();
  if (net.now() >= x.o || x.c >= 365) return over(x.c >= 365 && net.now() < x.o);
  stage("write"); please(); TEXT.placeholder = T("What do you wish {0}?", n); $("[data-day]").textContent = T("Every wish is one day of {0}’s year. Yours will be {1}.", n, date(x.c)); if (!FROM.value && me) FROM.value = me;
  if (again) { await talk(T("Oh! Hello! A wish for {0}? How lovely! You’re the first!", n), "happy", now); return; }
  if (!(await wait(calm ? 0 : 500, now)) || !(await talk(T("Psst! A wish for {0}? Tell me. I’ve never given away a secret.", n), "happy", now)) || !(await wait(900, now))) return; if (await speaks(now)) return;
  if (!(await talk(T("At least I don’t remember one."), "confused", now)) || !(await wait(1200, now)) || document.activeElement === TEXT) return; await forget(now); if (now === turn) talk(T("Psst! A wish for {0}? Tell me. I’ve never given away a secret.", n), "happy", now);
}
$("[data-idea]").onclick = () => { idea = (idea + 1) % ideas().length; TEXT.value = ideas()[idea]; no.hidden = true; b.nod(); };
TEXT.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); FROM.focus(); } });
part("write").addEventListener("submit", async (e) => {
  e.preventDefault(); const t = tidy(TEXT.value, 160), f = tidy(FROM.value, 24); if (!t) return oops(T("The sheet is still empty. Write something, or take an idea."), TEXT); if (LINK.test(`${t} ${f}`)) return oops(T("Goldie can’t carry links, email addresses or phone numbers. Take it out, and she’ll go."), TEXT); if (!f) return oops(T("Who is it from? Goldie will have forgotten when they ask."), FROM);
  mark("bowlfold"); document.activeElement?.blur(); const now = ++turn; me = f; tint = paperOf(at.id, at.c); choose(Math.floor(Math.random() * KINDS)); stage("pick"); head(T("What shall it be,"), T("your wish?")); light(3); SOUND.fold();
  await talk(T("That’s beautiful! I’ll keep it to myself. Shall we fold it?"), "love", now);
});
function fillKinds() { const to = $("[data-kinds]"); tint = paperOf(at.id, at.c); to.replaceChildren(...NAMES.map((n, i) => { const x = document.createElement("button"); x.type = "button"; x.innerHTML = svgOf(i, tint); x.setAttribute("aria-label", n); x.onclick = () => { choose(i); SOUND.fold(); }; return x; })); }
function choose(i) { animal = i; $$("[data-kinds] button").forEach((x, k) => x.setAttribute("aria-pressed", String(k === i))); b.hold(i, tint); b.look(-.1, -1); }
$("[data-change]").onclick = () => { ++turn; b.hold(null); stage("write"); please(); light(3); };
$("[data-drop]").onclick = async (e) => {
  const go = e.currentTarget; if (go.disabled) return; go.disabled = true; no.hidden = true; const now = ++turn, day = at.c, text = tidy(TEXT.value, 160), from = tidy(FROM.value, 24);
  const way = net.leave(at.id, at.p, { from, text, k: animal }).then((x) => x, (err) => err); b.drop(); setTimeout(SOUND.splash, calm ? 0 : 420); b.mood("shock"); await wait(calm ? 100 : 900, now); const x = await way; go.disabled = false;
  if (x instanceof Error) { if (x.why === "open" || x.why === "full") return void over(x.why === "full"); if (x.why === "none") return void make(T("This bowl isn’t there any more. Would you like one of your own?")); b.paper(sheets(at)); b.hold(animal, tint); mark("bowlfail"); return away(); }
  mark("bowlwish"); at.k += animal.toString(36); at.c = x.c; LEFT.put(at.id, { length: theirs() + 1, n: at.n }); year(at.c, at.o); TEXT.value = ""; const mineDay = date(Math.max(day, x.c - 1));
  stage("sent"); head(T("Your wish is for"), dot(mineDay)); $("[data-sent-t]").textContent = kind(at.o) ? T("It’s locked now. {0} can read it when the bowl opens, on {1}.", at.n, date(0)) : T("It’s locked now. {0} can read it when the bowl opens, at midnight on New Year’s Eve.", at.n); $("[data-own]").textContent = MINE.all()[newest()] ? T("Go to my bowl") : T("Make my own bowl"); b.hearts(5); SOUND.joy();
  if (!(await talk(T("What a wish! I’ll tell {0} right a…", at.n), "love", now)) || !(await forget(now, 500))) return; b.look(-.6, -.2); await talk(T("Oh! Hello! Look, {0}! Where did that come from?", NAMES[animal]), "shock", now);
};
$("[data-own]").onclick = () => { const id = newest(); mark("bowlown"); if (id) { location.hash = id; return; } make("", me || ""); up(); if (!touch) NAME.focus({ preventScroll: true }); };
$("[data-again]").onclick = () => { guest(at, true); if (!touch) TEXT.focus({ preventScroll: true }); };
/** too late, or too full: there are other ways to say it */
function over(full) { const now = ++turn; stage("over"); b.hold(null); head(full ? T("365 wishes! {0}’s year", at.n) : T("{0}’s bowl", at.n), full ? T("is full.") : T("is already open.")); talk(full ? T("Not one more! I can hardly turn round in here.") : kind(at.o) ? T("Oh! Hello! Did you bring cake?") : T("Oh! Hello! Did you hear the fireworks, too?"), "proud", now); $("[data-yours]").hidden = Boolean(full); }
$("[data-instead]").onclick = () => { try { localStorage.setItem("ramen-wish-for", JSON.stringify({ to: at?.n || "", from: me || "", o: at && kind(at.o) ? 1 : 0, t: Date.now() })); } catch { /* then they type the name */ } };
$("[data-over-own]").onclick = () => make("", me || "");

// ------------------------------------------------------------------ my own bowl
const newest = () => Object.entries(MINE.all()).filter(([, x]) => x.o + 40 * DAY > Date.now() && Boolean(kind(x.o)) === PARTY).sort((x, y) => y[1].made - x[1].made)[0]?.[0] || "", gift = () => Boolean(at && MINE.all()[at.id]?.gift);          // gift: made for somebody else, as a surprise
const link = () => `${HERE}#${at.id}`, secret = () => `${link()}.${key}`, line = () => gift() ? T("Psst! It’s a surprise for {0}. Leave a birthday wish in the fishbowl! It opens on {1}.", at.n, date(0)) : kind(at.o) ? T("Leave me a birthday wish in my fishbowl! Every wish is one day of my year ahead, and it opens on {0}.", date(0)) : T("Fill my {0}! Leave a wish in my fishbowl. Every wish is one day of my year, and at midnight on New Year’s Eve it opens.", Y);
let seen = 0, clock = 0, looked = 0;
async function mine(id, k, fresh) {
  const now = ++turn; key = k; looked = Date.now(); let x; try { x = { ...(await net.mine(id, k)), id }; } catch (err) { if (now !== turn) return; if (err.why === "none") { MINE.put(id, null); return void make(T("This bowl isn’t there any more. Would you like one of your own?")); } if (err.why === "key") return void start(id); at ||= { id, n: MINE.all()[id]?.n || "", o: MINE.all()[id]?.o || OPENS, c: 0, k: "" }; stage("mine"); return away(); }
  if (now !== turn) return; at = x; at.k = x.wishes.map((w) => w.k.toString(36)).join(""); at.c = x.wishes.length; const kept = MINE.all()[id] || {}; if (!kept.gift) me = x.n; seen = kept.c || 0; MINE.put(id, { key: k, n: x.n, o: x.o, c: at.c, made: kept.made || Date.now() }); document.title = T("{0}’s fishbowl", x.n); b.hold(null); b.write(plate(x)); b.paper(sheets(at));
  if (net.now() >= x.o) return void opened(now); stage("mine"); light(3); year(at.c, x.o); tick(); keep();
  if (at.c) head(kept.gift ? T("{0}’s year is covered", x.n) : kind(x.o) ? T("Your year is covered") : T("Your {0} is covered", Y), T("until {0}.", date(at.c - 1))); else head(kept.gift ? T("{0}’s bowl is ready.", x.n) : T("Your bowl is ready."), T("Now it needs wishes.")); $("[data-story]").hidden = Boolean(kept.gift); $("[data-link]").value = link(); $("[data-save]").hidden = Boolean(kept.saved);
  if (!(await wait(calm ? 0 : 500, now))) return; if (!at.c) return void (fresh ? talk(kept.gift ? T("So this is my new home! Send your friends over. I won’t tell you a word.") : T("So this is my new home! One link is enough for everybody. Drop it in a group chat!"), "happy", now) : talk(T("Oh! Hello! Nobody was here. Or I forgot. Send the link again, to be sure."), "confused", now));
  const w = x.wishes[x.wishes.length - 1]; if (!(await talk(T("{0} was here and told me a wish for you! It goes…", w.from), "proud", now)) || !(await wait(300, now))) return; b.mood("confused"); b.look(-.5, -.7); if (!(await forget(now))) return;
  await talk(kind(x.o) ? T("Oh! Hello! Look at all this paper! Is it New Year?") : T("Oh! Hello! Look at all this paper! Is it your birthday?"), "happy", now);
}
function tick() {
  clearInterval(clock); const el = $("[data-clock]"), show = () => { const s = Math.max(0, Math.round((at.o - net.now()) / 1000)), d = Math.floor(s / 86400), p = (n) => String(n).padStart(2, "0"); el.textContent = (d ? `${d === 1 ? T("1 day,") : T("{0} days,", d)} ` : "") + `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; if (!s) { clearInterval(clock); setTimeout(() => mine(at.id, key), Math.random() * 1500); } }; show(); clock = setInterval(() => { if (root.classList.contains("mine")) show(); else clearInterval(clock); }, 1000);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && root.classList.contains("mine") && Date.now() - looked > 30000) mine(at.id, key); });
const told = (x, t, was = x.dataset.was ||= x.textContent) => { x.textContent = t; clearTimeout(x.later); x.later = setTimeout(() => { x.textContent = was; }, 2400); };
const copy = async (x, text) => { try { await navigator.clipboard.writeText(text); told(x, T("Copied")); return true; } catch { over2(T("Copy it from here:"), text); return false; } };
const send = async (x, text, url) => { if (touch && navigator.share) { try { await navigator.share({ text, url }); return true; } catch (e) { if (e?.name === "AbortError") return false; } } return copy(x, `${text} ${url}`); };
const askKey = () => { const k = MINE.all()[at.id]; if (k?.saved || k?.asked || !veil.hidden) return; MINE.put(at.id, { asked: true }); setTimeout(() => { if (root.classList.contains("mine") && veil.hidden) keyBox(); }, 1500); };
const more = () => { if (!gift()) talk(T("Who else? The same link works for everybody: family, friends, colleagues."), "happy", ++turn); };          // a surprise is better not in a group chat
$("[data-share]").onclick = async (e) => { mark("bowlshare"); if (await send(e.currentTarget, line(), link())) { askKey(); more(); } }; $("[data-copy]").onclick = async (e) => { if (await copy(e.currentTarget, link())) { askKey(); more(); } }; $("[data-link]").onfocus = (e) => e.currentTarget.select();
$("[data-story]").onclick = async (e) => { const x = e.currentTarget; if (x.disabled) return; const was = x.textContent, copied = Promise.resolve(navigator.clipboard?.writeText(link())).then(() => Boolean(navigator.clipboard), () => false); x.disabled = true; x.textContent = T("One moment…"); try { await story(copied); } finally { x.disabled = false; x.textContent = was; } }; $("[data-save]").onclick = () => keyBox();

// ------------------------------------------------------------------ a sheet over the page: the picture for a story, the key
const veil = document.querySelector("[data-veil]"), inner = veil.querySelector("[data-veil-in]");
const shut = () => { veil.hidden = true; inner.replaceChildren(); document.documentElement.classList.remove("fb-still"); };
veil.addEventListener("click", (e) => { if (e.target === veil || e.target.closest("[data-shut]")) shut(); }); addEventListener("keydown", (e) => { if (e.key === "Escape" && !veil.hidden) shut(); });
const el = (name, text, cls, on) => { const x = document.createElement(name); if (text) x.textContent = text; if (cls) x.className = cls; if (name === "button") { x.type = "button"; x.onclick = on; } return x; };
function cover(h, p, ...more) { inner.replaceChildren(el("h2", h), ...(p ? [el("p", p)] : []), ...more); veil.hidden = false; document.documentElement.classList.add("fb-still"); inner.querySelector("button, input")?.focus({ preventScroll: true }); }
function over2(h, text) { const i = el("input"); i.type = "text"; i.readOnly = true; i.value = text; i.onfocus = () => i.select(); cover(h, "", i); }
const saved = () => { MINE.put(at.id, { saved: true }); $("[data-save]").hidden = true; keep(); };
function keyBox() {
  const row = el("div"), inside = /Instagram|FBA[NV]|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|\bLine\//i.test(navigator.userAgent); row.append(
    ...(inside ? [] : [el("button", T("Put it in my calendar"), "btn primary", () => { ics(); saved(); })]),
    el("button", T("Send it to myself"), inside ? "btn primary" : "btn line", async (e) => { if (await send(e.currentTarget, T("The key to my fishbowl. Only for me!"), secret())) saved(); }),
    el("button", T("Copy the key"), "btn line", async (e) => { if (await copy(e.currentTarget, secret())) saved(); }));
  if (gift()) return cover(T("The key to {0}’s bowl", at.n), T("With this private link the bowl opens on any phone or computer. Send it to {0} on the birthday. Whoever has it can read the wishes. Without it nobody can, not even we.", at.n), row);
  cover(T("The key to your bowl"), T("Only this browser can open your bowl. Save the key, a private link, and it opens on any phone or computer. Keep it to yourself: whoever has it can read your wishes. Without it nobody can, not even we."), row);
}
/** an appointment at midnight, with the private link in it */
function ics() {
  const d = new Date(at.o), p = (n) => String(n).padStart(2, "0"), s = (x) => `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`, clean = (t) => t.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"), cut = (l) => { let o = "", n = 0; for (const ch of l) { const m = new TextEncoder().encode(ch).length; if (n + m > 73) { o += "\r\n "; n = 1; } o += ch; n += m; } return o; };
  const what = gift() ? T("Send {0} the key to the fishbowl", at.n) : T("Open my fishbowl"), note = gift() ? T("The key to the bowl:") : T("My key, only for me:"), t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//getramenai.com//fishbowl//EN", "BEGIN:VEVENT", `UID:${at.id}@getramenai.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${s(d)}`, `DTEND:${s(new Date(at.o + 9e5))}`, `SUMMARY:${clean(what)}`, `DESCRIPTION:${clean(`${note} ${secret()}`)}`, `URL:${secret()}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${clean(what)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(cut).join("\r\n");
  const a = document.createElement("a"); a.href = /iP(hone|ad|od)/.test(navigator.userAgent) ? `data:text/calendar;charset=utf-8,${encodeURIComponent(t)}` : URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = "goldie.ics"; document.body.append(a); a.click(); a.remove(); if (a.href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}

/** the picture for a story: 1080 x 1920, the upper and the lower edge left free for what the app puts there */
async function story(copied) {
  const S = document.createElement("canvas"), g = S.getContext("2d", { willReadFrequently: true }), font = (w, px) => `${w} ${px}px Inter, system-ui, sans-serif`; S.width = 1080; S.height = 1920;
  const pic = new Image(); pic.src = root.dataset.night; await pic.decode().catch(() => null); await document.fonts?.load(font(900, 90)).catch(() => null);
  if (pic.naturalWidth) { const k = 1700 / pic.naturalHeight; g.drawImage(pic, 540 - pic.naturalWidth * k / 2, 0, pic.naturalWidth * k, 1700); } else { g.fillStyle = "#1d1e58"; g.fillRect(0, 0, 1080, 1920); }
  const plank = (y, h, col) => { g.fillStyle = col; g.fillRect(-10, y, 1100, h); g.lineWidth = 7; g.strokeStyle = INK; g.strokeRect(-10, y, 1100, h); }; plank(1262, 66, "#d08a4c"); plank(1328, 610, "#8d4d2b"); g.lineWidth = 4; g.globalAlpha = .35; for (const y of [1440, 1540, 1640, 1740, 1840]) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y - 14, 700, y + 18, 1080, y - 6); g.stroke(); } g.globalAlpha = 1;
  const X = 540, Y0 = 948, R = 342; for (let i = 0; i < 365; i++) { const a = -Math.PI / 2 + (i + .5) / 365 * Math.PI * 2, on = i < at.c, x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(X + x * (R + 60), Y0 + y * (R + 60)); g.lineTo(X + x * (R + (on ? 92 : 80)), Y0 + y * (R + (on ? 92 : 80))); g.lineWidth = on ? 5 : 3; g.strokeStyle = on ? "#ffd95c" : "rgba(255, 243, 226, .55)"; g.stroke(); }
  const t = document.createElement("canvas"); t.style.cssText = `position:fixed;left:-3000px;top:0;width:${R * 2 / .92}px;height:${R * 2 / .92 * 1.015}px`; document.body.append(t); const b2 = bowl(t, { still: true, sign: plate(at), fold, small: .86, hat: kind(at.o) > 0 }); b2.paper(sheets(at)); b2.mood("proud"); g.drawImage(t, X - R / .92, Y0 - R / .92 * 1.11, R * 2 / .92, R * 2 / .92 * 1.015); t.remove();
  const write = (text, y, px, w, col, least = 40, most = 1) => { let lines = []; for (; px > least; px -= 4) { g.font = font(w, px); lines = [""]; for (const word of LANG === "ja" ? [...text] : text.split(" ")) { const n = lines[lines.length - 1], more = LANG === "ja" ? n + word : n ? `${n} ${word}` : word; if (g.measureText(more).width > 930 && n) lines.push(word); else lines[lines.length - 1] = more; } if (lines.length <= most) break; } g.textAlign = "center"; g.lineJoin = "round"; for (const l of lines) { g.lineWidth = px * .19; g.strokeStyle = "#0a0b2c"; g.strokeText(l, X, y); g.fillStyle = col; g.fillText(l, X, y); y += px * 1.04; } return y; };
  const bd = kind(at.o) > 0, last = bd ? T("My bowl opens on {0}.", date(0)) : T("My bowl opens at midnight on New Year’s Eve."), y = write(bd ? T("Leave me a") : T("Leave me a wish"), 356, 124, 900, "#ffffff"); write(bd ? T("birthday wish.") : T("for {0}.", new Date(at.o).getFullYear()), y, 124, 900, "#ffc46b");
  write(last, 1412, 58, 800, "#fff3e2", 36, 2); g.lineCap = "round"; for (const [w, col] of [[22, INK], [11, "#ffd95c"]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(540, 1530); g.lineTo(540, 1606); g.moveTo(508, 1576); g.lineTo(540, 1610); g.lineTo(572, 1576); g.stroke(); }
  const blob = await new Promise((r) => S.toBlob(r, "image/jpeg", .92)), file = new File([blob], "goldie.jpg", { type: "image/jpeg" }), url = URL.createObjectURL(blob);
  const img = el("img"); img.src = url; img.alt = last; const row = el("div"), can = touch && navigator.canShare?.({ files: [file] });
  if (can) row.append(el("button", T("Share the picture"), "btn primary", async () => { try { await navigator.share({ files: [file] }); } catch { /* closed again */ } }));
  const a = el("a", T("Save the picture"), can ? "btn line" : "btn primary"); a.href = url; a.download = "goldie.jpg"; row.append(a, el("button", T("Copy the link"), "btn line", (e) => copy(e.currentTarget, link()))); mark("bowlstory");
  cover(T("For your story"), `${T("Put the link sticker under the arrow, so your friends can tap it.")} ${await copied ? T("The link to your bowl is copied already.") : T("Copy the link first.")}`, img, row);
}

// ------------------------------------------------------------------ who was here, for the maker, further down the page
function keep() {
  keeper.hidden = false; const list = keeper.querySelector("[data-list]"), sure = keeper.querySelector("[data-empty]"); keeper.querySelector("[data-list-h]").textContent = at.c ? (at.c === 1 ? T("One wish is in your bowl.") : T("{0} wishes are in your bowl.", at.c)) : T("No wishes yet."); keeper.querySelector("[data-key]").hidden = false; sure.textContent = T("Empty the bowl"); sure.dataset.sure = "";
  list.replaceChildren(...at.wishes.map((w, i) => { const li = el("li"), s = el("span"); s.innerHTML = svgOf(w.k % KINDS, paperOf(at.id, i)); const t = el("b", w.from), d = el("small", date(i)), x = el("button", T("Throw it out"), "", async () => { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = T("Really?"); return; } x.disabled = true; try { await net.out(at.id, key, w.i); mine(at.id, key); } catch { x.disabled = false; away(); } }); li.append(s, t, d, x); return li; }));
}
keeper.querySelector("[data-key]").onclick = keyBox; { const x = keeper.querySelector("[data-another]"); if (x) x.onclick = () => { make(); up(); if (!touch) NAME.focus({ preventScroll: true }); }; }
keeper.querySelector("[data-empty]").onclick = async (e) => { const x = e.currentTarget; if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = T("Really? All wishes are gone then, for good."); return; } try { await net.empty(at.id, key); MINE.put(at.id, null); make(T("The bowl is empty, and its link doesn’t work any more.")); up(); } catch { away(); } };
/** a name on the paper somebody taps */
const flag = $("[data-tag]"); function tag(i = -1, x = 0, y = 0) { if (i < 0 || !at?.wishes?.[i]) { flag.hidden = true; return; } flag.textContent = at.wishes[i].from; flag.hidden = false; flag.style.left = `${x * 100}%`; flag.style.top = `${y * 100}%`; clearTimeout(flag.later); flag.later = setTimeout(() => { flag.hidden = true; }, 2600); }
$("[data-tank]").addEventListener("click", (e) => { const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, i = b.which(x, y); SOUND.blub(); if (i >= 0 && root.classList.contains("mine")) return tag(at.wishes.length > 40 ? at.wishes.length - 40 + i : i, x, y); b.blub(6); b.nod(); });

// ------------------------------------------------------------------ midnight: the bowl opens, one wish after the other, or one a day
const letter = $("[data-letter]"), days = () => Math.floor((net.now() - at.o) / DAY) + 1; let n = 0, all = false;
async function opened(now) {
  const k = MINE.all()[at.id] || {}; n = Math.min(k.read || 0, at.c); stage("read"); keeper.hidden = true; light(3); part("read").hidden = true; year(at.c, at.o); b.paper(sheets(at).slice(n)); all = !k.daily;
  if (k.gift && !k.here) return void pass(now); const cheer = kind(at.o) ? T("Happy birthday, {0}!", at.n) : T("Happy New Year, {0}!", at.n);
  if (!at.c) { head(cheer); party(); await talk(kind(at.o) ? T("Oh! Hello! Nobody left a wish? Then this one is from me: happy birthday!") : T("Oh! Hello! Nobody left a wish? Then this one is from me: a happy new year!"), "love", now); return void done(true); }
  if (n >= at.c) return void done(false, true);
  if (!n) { head(cheer, at.c === 1 ? T("One wish for you.") : T("{0} wishes for you.", at.c)); party(); SOUND.joy(); mark("bowlopen"); if (!(await wait(calm ? 100 : 700, now)) || !(await talk(T("Oh! Hello! What’s that noise? And who put paper in my water?"), "shock", now)) || !(await wait(700, now))) return; return void next(); }
  if (k.daily && n >= days()) return void tomorrow(now); head(k.daily ? T("Your wish for today.") : at.c - n === 1 ? T("One wish is still folded.") : T("{0} wishes are still folded.", at.c - n)); next();
}
/** the day has come, and the bowl is a present: whoever made it hands over the key */
function pass(now) {
  const x = $("[data-cant]"); part("over").hidden = false; $("[data-over-own]").hidden = true; present(); x.hidden = false; x.textContent = T("Open it here"); head(T("It’s {0}’s birthday!", at.n), T("Send the key.")); party();
  x.onclick = () => { MINE.put(at.id, { here: true }); opened(++turn); }; talk(T("Oh! Hello! It’s not for me? Then who is it for?"), "confused", now);
}
/** the button that sends the key to whom the bowl is for */
function present() { const g = $("[data-send]"); $("[data-instead]").hidden = true; g.hidden = false; g.textContent = T("Send {0} the key", at.n); g.onclick = (e) => send(e.currentTarget, T("Happy birthday, {0}! Your friends filled a fishbowl for you. This is the key:", at.n), secret()); }
const LINES = [T("It has writing on it! Read it to me!"), T("Did I know about this?"), T("Oh! Hello! Is that for me?"), T("How nice! Who put that in here?"), T("Read it again! I wasn’t listening.")];
async function next() {
  if (n >= at.c) return void done(); const now = ++turn, w = at.wishes[n], i = n; part("read").hidden = true; letter.hidden = true; b.talk(false); b.mood("read"); const up2 = b.lift(0); SOUND.blub(); if (!(await wait(calm ? 50 : up2 * 700, now))) return;
  n++; MINE.put(at.id, { read: n }); const bad = LINK.test(`${w.text} ${w.from}`); $("[data-l-day]").textContent = date(i, at.o, true); $("[data-l-text]").textContent = bad ? T("There was a link in this one. Goldie took it out.") : tidy(w.text, 160); $("[data-l-from]").textContent = tidy(w.from, 24);
  letter.classList.toggle("long", wide(w.text) > 74); letter.hidden = false; letter.style.animation = "none"; void letter.offsetWidth; letter.style.animation = ""; SOUND.fold(); $("[data-next]").textContent = n < at.c ? T("The next one") : T("That was the last one"); $("[data-daily]").hidden = n >= at.c || !all; $("[data-thank]").textContent = T("Thank {0}", tidy(w.from, 24)); $("[data-left]").textContent = T("{0} of {1}", n, at.c); part("read").hidden = false;
  const said = talk(LINES[i % LINES.length], ["happy", "love", "shock", "confused", "proud"][i % 5], now); fit(); if (await said) b.hearts(3);
}
/** a long letter gets smaller letters, until it and the buttons under it have room on the screen */
function fit() { const end = part("read"), y = (q) => { let t = 0; for (let e = q; e && e !== root; e = e.offsetParent) t += e.offsetTop; return t; }, full = () => y(end) + end.offsetHeight > root.clientHeight - 8 || y(letter) < y(card) + card.offsetHeight + 14 || y(letter) + letter.offsetHeight > y(end) - 6; letter.style.fontSize = letter.style.top = ""; if (getComputedStyle(letter).position === "absolute") letter.style.top = `${y(card) + card.offsetHeight + 24}px`; for (let i = 0, px = parseFloat(getComputedStyle(letter).fontSize); i < 12 && px > 13 && full(); i++) letter.style.fontSize = `${px *= .94}px`; }
$("[data-next]").onclick = () => { if (!all && n >= days()) return void tomorrow(++turn); next(); };
$("[data-thank]").onclick = () => { const w = at.wishes[n - 1]; mark("bowlthank"); try { localStorage.setItem("ramen-wish-for", JSON.stringify({ to: tidy(w.from, 24), from: at.n, o: 2, t: Date.now() })); } catch { /* then they type the name */ } location.href = $("[data-instead]").href; };
$("[data-daily]").onclick = () => { all = false; MINE.put(at.id, { daily: true }); tomorrow(++turn); };
function tomorrow(now) { stage("read"); part("read").hidden = true; const o = part("over"); head(T("The next one is for"), dot(date(n))); o.hidden = false; $("[data-instead]").hidden = true; $("[data-over-own]").hidden = true; const x = $("[data-cant]"); x.hidden = false; x.textContent = T("I can’t wait"); x.onclick = () => { all = true; MINE.put(at.id, { daily: false }); stage("read"); next(); }; talk(T("One a day! I’d never manage that. I’d forget to forget."), "proud", now); }
function done(none, again) { ++turn; letter.hidden = true; const o = part("over"); part("read").hidden = true; o.hidden = false; $("[data-over-own]").hidden = true; $("[data-remember]").hidden = false; if (gift()) present(); if (!none) { head(at.c === 1 ? T("One wish, one good day.") : T("{0} wishes, {0} good days.", at.c)); const x = $("[data-cant]"); x.hidden = false; x.textContent = T("Read them again"); x.onclick = () => { n = 0; all = true; MINE.put(at.id, { read: 0, daily: false }); b.paper(sheets(at)); stage("read"); next(); }; talk(again ? T("Oh! Hello! Did we have a party in here?") : T("I’ve forgotten every single one. Good that somebody wrote them down!"), "love", turn); } }

// ------------------------------------------------------------------ she speaks more than one language: whoever has another one first in the browser is told so, once
const SPEAKS = { en: ["I speak English, too.", "In English"], de: ["Ich kann auch Deutsch.", "Auf Deutsch"], es: ["También hablo español.", "En español"], pt: ["Eu também falo português.", "Em português"], fr: ["Je parle aussi français.", "En français"], it: ["Parlo anche italiano.", "In italiano"], nl: ["Ik spreek ook Nederlands.", "In het Nederlands"], pl: ["Mówię też po polsku.", "Po polsku"], tr: ["Türkçe de biliyorum.", "Türkçe"], id: ["Aku juga bisa bahasa Indonesia.", "Bahasa Indonesia"], ja: ["日本語も話せます。", "日本語で"] };
let other = null; for (const x of navigator.languages?.length ? navigator.languages : [navigator.language || "en"]) { const k = x.slice(0, 2).toLowerCase(), l = SPEAKS[k] && document.querySelector(`link[rel="alternate"][hreflang^="${k}"]`); if (k === LANG) break; if (!l) continue; other = { say: SPEAKS[k][0], go: SPEAKS[k][1], k, url: new URL(l.href).pathname }; break; }
async function speaks(now) { if (!other) return false; const { say, go, k, url } = other; other = null; if (!(await talk(say, "proud", now))) return true; const a = document.createElement("a"); a.className = "wi-tongue"; a.href = url + location.hash; a.lang = a.hreflang = k; a.dataset.do = "language"; a.textContent = go; card.append(a); return !(await wait(6000, now)); }

// ------------------------------------------------------------------ hands, and where we begin
const up = () => scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
$("[data-sound]").onclick = (e) => { sound = !sound; e.currentTarget.setAttribute("aria-pressed", String(sound)); if (sound) SOUND.blub(); };
if (!touch) root.addEventListener("pointermove", (e) => { if (root.classList.contains("pick") || document.activeElement?.closest?.("form")) return; const r = $("[data-tank]").getBoundingClientRect(); b.look((e.clientX - r.left - r.width * .55) / (r.width * .7), (e.clientY - r.top - r.height * .5) / (r.height * .7)); }, { passive: true });
for (const x of document.querySelectorAll("[data-up]")) x.addEventListener("click", () => { up(); setTimeout(() => (root.classList.contains("make") ? NAME : null)?.focus({ preventScroll: true }), calm ? 0 : 600); });
const part2 = () => location.hash.length > 1 && !/^#[\w-]{8}\b/.test(location.hash) && document.getElementById(location.hash.slice(1));          // #how is a place on this page, not a bowl
async function start(only) {
  const place = !only && part2(), hash = place ? "" : location.hash, m = /^#([a-hjkmnp-z2-9]{8})(?:\.([\w-]{43}))?$/.exec(only ? `#${only}` : hash), id = m?.[1] || (hash ? "" : newest()); ++turn; shut();
  if (m?.[2]) { MINE.put(id, { key: m[2], saved: true }); history.replaceState(null, "", `${HERE}#${id}`); }          // the private link: the key goes in here, and out of the address
  if (!id) return void make(hash.length > 1 ? T("This link is not complete, a piece at the end is missing. Please ask for it once more.") : "");
  const k = !only && (m?.[2] || MINE.all()[id]?.key); if (k) return void mine(id, k); root.classList.add("busy");
  try { const x = await net.look(id); mark("bowlvisit"); await guest({ ...x, id }); } catch (err) { root.classList.remove("busy"); if (err.why === "none") return void make(T("This bowl isn’t there any more. Would you like one of your own?")); make(""); if (!only) { history.replaceState(null, "", `${HERE}#${id}`); away(); } }
}
addEventListener("hashchange", () => { if (part2()) return; start(); up(); });
root.classList.add("ready-to-go"); start();
window.ramenFish = { b, net, start, make, mine, guest, next, story, stage, party, keyBox, year, plate, hush: () => ++turn, get at() { return at; }, get key() { return key; }, get turn() { return turn; } };          // for our own tests
