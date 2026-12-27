// A wish delivered by Goldie: who says what when. She learns a message by heart, forgets it after three seconds, and finds the note on her bowl
// (25 December 2026). Three ways to see her: "write" a note, "got" one (it lies in the link, wish-note.js), and "count" down to the new year.
// No AI, nothing is sent to us. What we count: that a note was opened, sent or answered, never a word of it (assets/visits.js).
import { LANG, T } from "../assets/words.js";
import { bowl } from "./goldie-bowl.js";
import { LINK, MOST, OCCASIONS, inSeason, pack, tidy, unpack, yearOf } from "./wish-note.js";

const root = document.querySelector("[data-wish]"), $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)], HERE = location.href.split(/[?#]/)[0], Y = yearOf();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches, b = bowl($("[data-tank]"), { calm, sign: [T("YOU LIVE"), T("HERE")] });
// the same tool on a page of its own (happy-new-year-link): its own headline, what it starts with, where its links lead, and what the button says
const OWN = root.dataset.head?.split("|"), FIRST = +(root.dataset.kindFirst ?? (inSeason() ? 0 : 5)), TO = root.dataset.leads ? new URL(root.dataset.leads, HERE).href : HERE;
let turn = 0, sound = false, ctx = null, o = FIRST, got = null, trying = false, open = false;
const wait = (ms, me) => new Promise((r) => setTimeout(() => r(me === turn), ms));
const mark = (name) => { const x = document.createElement("button"); x.hidden = true; x.type = "button"; x.dataset.do = name; root.append(x); x.click(); x.remove(); };          // for our own count: one more, nothing else

// ------------------------------------------------------------------ sounds, only when somebody wants them
function blip(from, to, s = .1, v = .12, type = "sine", at = 0) {
  if (!sound) return; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); const t = ctx.currentTime + at, w = ctx.createOscillator(), a = ctx.createGain(); w.type = type; w.frequency.setValueAtTime(from, t); w.frequency.exponentialRampToValueAtTime(to, t + s); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + .012); a.gain.exponentialRampToValueAtTime(.0001, t + s); w.connect(a).connect(ctx.destination); w.start(t); w.stop(t + s + .02);
}
const SOUND = { blub: () => { blip(260, 620, .09); blip(320, 760, .08, .09, "sine", .1); }, pop: () => blip(900, 180, .07, .1), lose: () => blip(620, 150, .5, .1), note: () => blip(150, 70, .09, .3, "triangle"), joy: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, f * 1.01, .16, .09, "triangle", i * .09)), say: () => blip(380 + Math.random() * 260, 420 + Math.random() * 260, .035, .035, "triangle"), tick: (n) => blip(440 + n * 30, 450 + n * 30, .12, .14, "triangle"), bang: () => { blip(170, 45, .28, .16, "triangle"); blip(1900, 500, .2, .03, "sawtooth", .03); } };

// ------------------------------------------------------------------ what flies through the room: fireworks, paper, hearts
const sky = $("[data-sky]"), c = sky.getContext("2d"), INK = "#170d15", GAY = ["#ffb46a", "#ff8fb0", "#fff3e2", "#a9e6d8", "#c9a6ff", "#ffd95c"];
let bits = [], raf = 0, last = 0, W = 0, H = 0, plan = null;
const any = (list) => list[Math.floor(Math.random() * list.length)], rnd = (x, y) => x + Math.random() * (y - x);
function size() { const r = sky.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; sky.width = Math.round(W * d); sky.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); }
function burst(x, y, k = 1) { const col = any(GAY), two = any(GAY), n = 18, far = Math.max(96, Math.min(W, H) * .15) * rnd(1, 1.5) * k; for (let i = 0; i < n; i++) bits.push({ ray: 1, x, y, a: (i + (i % 2) * .5) / n * Math.PI * 2, far: far * (i % 2 ? .62 : 1), c: i % 2 ? two : col, age: 0, life: rnd(1.3, 1.7) }); SOUND.bang(); }
function paper(n) { for (let i = 0; i < n; i++) bits.push({ x: rnd(0, W), y: rnd(-H * .5, -10), vx: rnd(-26, 26), vy: rnd(90, 190), a: rnd(0, 6), va: rnd(-5, 5), r: rnd(6, 11), c: any(GAY), age: 0, life: 9, bit: 1 }); }
function float(kind, n) { for (let i = 0; i < n; i++) bits.push({ x: rnd(W * .04, W * .96), y: H + rnd(10, H * .5), vx: 0, vy: -rnd(70, 150), p: rnd(0, 6), r: kind === "hearts" ? rnd(11, 24) : rnd(7, 18), c: any(["#ff6f91", "#ff9fbd", "#ffb46a"]), age: 0, life: 9, [kind]: 1 }); }
function paint(dt) {
  c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = "round";
  for (let i = bits.length; i--;) {
    const p = bits[i]; p.age += dt; const k = p.age / p.life; if (k >= 1 || p.y > H + 60 || (p.vy < 0 && p.y < -60)) { bits.splice(i, 1); continue; }
    if (p.ray) { const out = 1 - (1 - Math.min(1, k * 1.25)) ** 3, from = p.far * Math.max(.12, out * out * .96), to = p.far * out, fall = 26 * k * k, cx = Math.cos(p.a), sy = Math.sin(p.a); if (to - from < 1.5) continue; c.globalAlpha = Math.min(1, (1 - k) * 3); c.beginPath(); c.moveTo(p.x + cx * from, p.y + sy * from + fall); c.lineTo(p.x + cx * to, p.y + sy * to + fall); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = p.c; c.stroke(); c.globalAlpha = 1; continue; }
    p.x += (p.vx + Math.sin(p.age * 3 + (p.p || p.a)) * 22) * dt; p.y += p.vy * dt; c.save(); c.translate(p.x, p.y); c.lineWidth = 2.5; c.strokeStyle = INK; c.fillStyle = p.c;
    if (p.bit) { p.a += p.va * dt; c.rotate(p.a); c.scale(1, .35 + .65 * Math.abs(Math.cos(p.a * 1.7))); c.beginPath(); c.rect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); c.fill(); c.stroke(); }
    else if (p.hearts) { c.scale(p.r, p.r); c.beginPath(); c.moveTo(0, .9); c.bezierCurveTo(-1.5, -.1, -.9, -1.2, 0, -.45); c.bezierCurveTo(.9, -1.2, 1.5, -.1, 0, .9); c.fill(); c.lineWidth = 2.5 / p.r; c.stroke(); }
    else { c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fillStyle = "rgba(214, 250, 242, .3)"; c.fill(); c.stroke(); c.beginPath(); c.arc(-p.r * .3, -p.r * .3, p.r * .22, 0, 7); c.fillStyle = "#fff"; c.fill(); }
    c.restore();
  }
}
function fly(now) { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (plan) { plan.t += dt; if (plan.t > plan.next) { plan.next += plan.t < 7 ? .85 : 2.2; burst(rnd(W * .08, W * .94), rnd(H * .12, H * .5)); } if (plan.t > 26) plan = null; } paint(dt); raf = bits.length || plan ? requestAnimationFrame(fly) : 0; }          // never more than about one a second
function party(kind) {
  size(); bits = []; plan = null; last = 0;
  if (calm) { if (kind === "fire") { for (const [x, y] of [[.12, .2], [.47, .34], [.88, .16]]) burst(W * x, H * y); for (const p of bits) p.age = .42; paint(0); } return; }
  if (kind === "fire") plan = { t: 0, next: 0 }; else if (kind === "paper") paper(W < 760 ? 60 : 120); else float(kind, W < 760 ? 22 : 40);
  if (!raf) raf = requestAnimationFrame(fly);
}
const still = () => { bits = []; plan = null; paint(0); };
addEventListener("resize", () => { if (raf || calm) size(); });

// ------------------------------------------------------------------ what she says
const sayBox = $("[data-say]"), lamps = $("[data-lamps]"), card = $("[data-card]");
const light = (n) => [...lamps.children].forEach((x, i) => x.classList.toggle("on", i < n));
async function talk(text, mood, me, atOnce = calm) {
  b.mood(mood); card.classList.remove("gone", "big"); card.querySelector(".wi-tongue")?.remove(); $("[data-live]").textContent = text; sayBox.textContent = "";
  const seen = document.createElement("span"), rest = document.createElement("span"); rest.className = "gd-rest"; sayBox.append(seen, rest); rest.textContent = text;
  if (atOnce) { seen.textContent = text; rest.textContent = ""; return wait(calm ? 1100 : 200, me); }
  const all = [...text], t0 = performance.now(); let due = 0, n = 0; const when = all.map((ch) => { const at = due; due += ch === "…" ? 430 : /[.!?。！？]/.test(ch) ? 95 : ch > "\u2e80" ? 58 : 23; return at; });          // by the clock, so a slow machine doesn't slow her down
  while (n < all.length) {
    const t = performance.now() - t0, was = n; while (n < all.length && when[n] <= t) n++;
    if (n > was) { seen.textContent = all.slice(0, n).join(""); rest.textContent = all.slice(n).join(""); if (Math.floor(n / 3) > Math.floor(was / 3) && /[\p{L}\d]/u.test(all[n - 1])) SOUND.say(); b.talk(all[n - 1] !== "…"); }
    if (!(await wait(23, me))) return false;
  }
  if (!(await wait(due - when[all.length - 1], me))) return false;
  b.talk(false); return true;
}
/** the three lamps go out, one a second */
async function fade(me, from = 3, ms = 1000) { for (let n = from; n > 0; n--) { light(n); if (!(await wait(ms, me))) return false; } light(0); return true; }
/** … and everything is gone: she swims round and is happy to see you */
async function gone(me) {
  b.talk(false); b.mood("blank"); SOUND.lose(); if (!(await wait(620, me))) return false;
  card.classList.add("gone"); b.blub(9); SOUND.pop(); const s = b.round(1.2); if (!(await wait(s * 1000, me))) return false; light(3); return true;
}

// ------------------------------------------------------------------ the note: small on the glass, large in the hand
const note = $("[data-note]"), letter = $("[data-letter]"), wide = (t) => [...t].reduce((n, x) => n + (x > "\u2e80" ? 1.8 : 1), 0);          // a Japanese letter takes the room of two
function fill(box, w) { box.querySelector("[data-n-to]").textContent = w.to ? T("For {0}", w.to) : T("For you"); box.querySelector("[data-n-text]").textContent = w.text; const f = box.querySelector("[data-n-from]"); f.textContent = w.from; f.hidden = !w.from; box.classList.toggle("long", wide(w.text) > 74); }
function stage(name) {          // write | ready | got | count
  root.classList.remove("write", "ready", "got", "count", "read", "over"); root.classList.add(name); open = false; letter.hidden = true; $("[data-form]").hidden = name !== "write"; $("[data-ready]").hidden = name !== "ready"; $("[data-end]").hidden = true; $("[data-shout]").hidden = true;
}
const head = (a, z) => { const h = $("h1"); h.textContent = LANG === "ja" ? a : `${a} `; const s = document.createElement("span"); s.className = "shine"; s.textContent = z; h.append(s); h.classList.toggle("much", wide(a + z) > 46); h.style.setProperty("--len", wide(a + z)); };

// ------------------------------------------------------------------ somebody got a note
const short = (name) => wide(name) <= 14, tell = (to) => (to ? T("{0}, a goldfish has a message for you.", to) : T("A goldfish has a message for you."));
async function deliver(w) {
  const me = ++turn; got = w; stage("got"); still(); fill(note, w); fill(letter, w); note.classList.add("shut"); note.disabled = false; light(3);
  head(w.to ? T("{0}, a goldfish", w.to) : T("A goldfish"), T("has a message for you."));
  if (!(await wait(calm ? 200 : 700, me)) || !(await talk(w.to ? T("Oh! Hello! I’m Goldie. I have a message for {0}!", w.to) : T("Oh! Hello! I’m Goldie. I have a message for you!"), "happy", me)) || !(await wait(500, me))) return;
  if (!(await talk(T("I learned it by heart. It goes…"), "proud", me)) || !(await wait(250, me))) return;
  b.mood("confused"); b.look(-.5, -.7); if (!(await fade(me, 3, 800)) || !(await gone(me))) return;
  if (!(await talk(T("Oh! Hello! I’m Goldie. Are you new here?"), "happy", me)) || !(await wait(650, me))) return;
  b.look(.8, .35); if (!(await talk(T("Wait. There’s a note on my bowl."), "confused", me)) || !(await wait(350, me))) return;
  b.mood("read"); if (!(await wait(calm ? 200 : 1000, me))) return; unfold();
}
async function unfold() {
  if (open || !got) return; open = true; const me = ++turn, w = got, x = OCCASIONS[w.o]; b.talk(false); note.disabled = true; root.classList.add("read"); letter.hidden = false; light(3); SOUND.note(); if (!trying) mark("wishopen");
  head("", x.cheer(w.to)); party(x.party); SOUND.joy(); b.hearts(7); b.look(.3, 0);          // now the greeting itself stands on top, with the name
  const heardIt = talk(w.to ? T("It’s for {0}! That’s you!", w.to) : T("It’s for you!"), "love", me); fit(w); if (!(await heardIt)) return;
  if (!(await wait(calm ? 400 : 1900, me))) return; finish(w);
  if (!(await fade(me)) || !(await gone(me))) return;
  await talk(x.after, "happy", me);
}
function finish(w) { buttons(w); root.classList.add("over"); $("[data-end]").hidden = false; }
function buttons(w) { $("[data-end-t]").hidden = trying; $("[data-back]").textContent = trying ? root.dataset.go || T("Send Goldie") : w.from && short(w.from) ? T("Send one back to {0}", w.from) : T("Send one back"); $("[data-next]").textContent = trying ? T("Change it") : T("Send one to a friend"); }
/** a long letter gets smaller letters, until it and the buttons under it have room on the screen */
function fit(w) {
  const end = $("[data-end]"), at = (q) => { let y = 0; for (let e = q; e && e !== root; e = e.offsetParent) y += e.offsetTop; return y; };          // where things lie, whatever is still flying in
  const full = () => at(end) + end.offsetHeight > root.clientHeight - 8 || at(letter) < at(card) + card.offsetHeight + 14;
  buttons(w); letter.style.fontSize = ""; end.style.visibility = "hidden"; end.hidden = false;
  for (let i = 0, px = parseFloat(getComputedStyle(letter).fontSize); i < 12 && px > 13 && full(); i++) letter.style.fontSize = `${px *= .94}px`;
  end.hidden = true; end.style.visibility = "";
}
$("[data-back]").onclick = () => { if (trying) return void send(got); mark("wishback"); write({ o: got.o, to: got.from, from: got.to }); };
$("[data-next]").onclick = () => { if (trying) return void write({ ...got }); mark("wishnext"); write({ o: got.o, to: "", from: got.to }); };
note.onclick = () => { if (root.classList.contains("got")) unfold(); };

// ------------------------------------------------------------------ she speaks more than one language: whoever has another one first in the browser is told so, once
const SPEAKS = { en: ["I speak English, too.", "In English"], de: ["Ich kann auch Deutsch.", "Auf Deutsch"], es: ["También hablo español.", "En español"], pt: ["Eu também falo português.", "Em português"], fr: ["Je parle aussi français.", "En français"], it: ["Parlo anche italiano.", "In italiano"], nl: ["Ik spreek ook Nederlands.", "In het Nederlands"], pl: ["Mówię też po polsku.", "Po polsku"], tr: ["Türkçe de biliyorum.", "Türkçe"], id: ["Aku juga bisa bahasa Indonesia.", "Bahasa Indonesia"], ja: ["日本語も話せます。", "日本語で"] };
let other = null; for (const x of navigator.languages?.length ? navigator.languages : [navigator.language || "en"]) {
  const k = x.slice(0, 2).toLowerCase(), l = SPEAKS[k] && document.querySelector(`link[rel="alternate"][hreflang^="${k}"]`); if (k === LANG) break; if (!l) continue;
  other = { say: SPEAKS[k][0], go: SPEAKS[k][1], k, url: new URL(l.href).pathname }; break;
}

// ------------------------------------------------------------------ somebody writes one
const F = { to: $("[data-to]"), from: $("[data-from]"), text: $("[data-text]") }, no = $("[data-no]"); let heard = "", twice = false, asked = false, later = 0;
const usual = () => OCCASIONS.map((x) => x.text(Y));
const written = () => ({ o, to: tidy(F.to.value, MOST.to), from: tidy(F.from.value, MOST.from), text: tidy(F.text.value, MOST.text) || OCCASIONS[o].text(Y) });
function pin() { fill(note, written()); no.hidden = true; }
function pick(i, keep) {
  if (!keep && (!F.text.value.trim() || usual().includes(F.text.value.trim()))) F.text.value = OCCASIONS[i].text(Y);
  o = i; $$("[data-kind]").forEach((x, k) => x.setAttribute("aria-pressed", String(k === i))); head(...(OWN && !i ? OWN : OCCASIONS[i].h)); pin();
}
function write(w) {
  const me = ++turn; trying = false; got = null; if (location.hash) history.replaceState(null, "", HERE); stage("write"); still(); note.classList.remove("shut"); note.disabled = true; document.title = title;
  F.to.value = w.to || ""; F.from.value = w.from || ""; F.text.value = w.text || OCCASIONS[w.o].text(Y); pick(w.o, true); light(3); hello(me);
  if (!touch && (w.from || w.to)) (w.to ? F.text : F.to).focus({ preventScroll: true });
}
async function hello(me) {
  if (!(await wait(calm ? 0 : 450, me)) || !(await talk(heard ? T("Oh! Hello! I’m Goldie. Who is it for?") : T("Oh! Hello! I’m Goldie. I deliver messages. Who is it for?"), "happy", me)) || !other || !(await wait(1700, me))) return;
  const { say, go, k, url } = other; other = null; if (!(await talk(say, "proud", me))) return;
  const a = document.createElement("a"); a.className = "wi-tongue"; a.href = url; a.lang = a.hreflang = k; a.dataset.do = "language"; a.textContent = go; card.append(a);
}
async function hear() {
  const n = tidy(F.to.value, MOST.to); if (!n || n === heard || !root.classList.contains("write")) return; heard = n; const me = ++turn; light(3); b.look(.8, .4);
  if (!(await talk(T("{0}! Got it. I’ll never forget that.", n), "love", me)) || twice) return; if (!(await wait(700, me)) || !(await fade(me, 3, 800))) return; twice = true; if (!(await gone(me))) return;
  if (!(await talk(T("Oh! Hello! Who is it for?"), "happy", me)) || !(await wait(500, me))) return; b.look(.8, .35); b.mood("read"); if (!(await wait(900, me))) return; await talk(T("Ah. {0}. It’s on the note.", n), "proud", me);
}
for (const f of Object.values(F)) f.addEventListener("input", () => { pin(); if (f === F.to) { clearTimeout(later); later = setTimeout(hear, 1000); } });
F.text.addEventListener("focus", () => { if (usual().includes(F.text.value.trim())) F.text.select(); }); F.text.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); F.text.blur(); } });
$$("[data-kind]").forEach((x, i) => { x.onclick = () => { pick(i); SOUND.blub(); b.nod(); }; });
const oops = (t, field) => { no.textContent = t; no.hidden = false; field?.focus(); }, refuse = () => oops(T("Goldie can’t carry links, email addresses or phone numbers. Take it out, and she’ll go."), F.text);

// ------------------------------------------------------------------ and sends it
async function send(w) {
  if (LINK.test(`${w.to} ${w.from} ${w.text}`)) { if (trying) write(w); return refuse(); }
  if (!w.from && !asked && !trying) { asked = true; return oops(T("Who is it from? Goldie will have forgotten when they ask."), F.from); }
  const url = `${TO}#${pack(w)}`, line = said(w); mark("wishsend");
  if (touch && navigator.share && !OWN) { try { await navigator.share({ text: line, url }); return ready(w, url, line, "gone"); } catch (e) { if (e?.name === "AbortError") return; } }
  let copied = ""; try { await navigator.clipboard.writeText(`${line} ${url}`); copied = "copied"; } catch { /* then they copy it by hand */ }
  ready(w, url, line, copied);
}
const said = (w) => (OWN ? `${OCCASIONS[w.o].cheer(w.to)} ${T("A goldfish has a message for you.")}` : tell(w.to));          // what stands before the link in the chat
async function ready(w, url, line, how) {
  const me = ++turn, to = w.to; got = w; trying = false; stage("ready"); still(); fill(note, w); note.classList.remove("shut"); note.disabled = true; light(3);
  $("[data-r-h]").textContent = how === "gone" ? (to ? T("Goldie is on her way to {0}.", to) : T("Goldie is on her way.")) : how ? (to ? T("Copied. Now paste it into a message to {0}.", to) : T("Copied. Now paste it into a message.")) : to ? T("This link takes Goldie to {0}.", to) : T("This link takes Goldie to your friend.");
  $("[data-link]").value = url; $("[data-wa]").href = `${LANG === "ja" ? "https://line.me/R/share" : "https://wa.me/"}?text=${encodeURIComponent(`${line} ${url}`)}`; $("[data-mail]").href = `mailto:?subject=${encodeURIComponent(line)}&body=${encodeURIComponent(`${line}\n\n${url}`)}`;
  if (!(await talk(T("I’m on my way!"), "proud", me)) || !(await wait(300, me)) || !(await fade(me, 3, 800)) || !(await gone(me))) return; await talk(T("Oh! Hello! Where was I going?"), "confused", me);
}
$("[data-form]").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(later); send(written()); });
$("[data-try]").onclick = () => { const w = written(); if (LINK.test(`${w.to} ${w.from} ${w.text}`)) return refuse(); clearTimeout(later); trying = true; deliver(w); up(); };
$("[data-copy]").onclick = async (e) => { const x = e.currentTarget, l = $("[data-link]"), w = got; try { await navigator.clipboard.writeText(`${said(w)} ${l.value}`); x.textContent = T("Copied"); } catch { l.focus(); l.select(); x.textContent = T("Press copy"); } setTimeout(() => { x.textContent = T("Copy the link"); }, 2200); };
if (LANG === "ja") { $("[data-wa]").textContent = "LINE"; $("[data-wa]").dataset.do = "line"; }          // in Japan people write to each other with LINE
$("[data-link]").onfocus = (e) => e.currentTarget.select(); $("[data-more]").onclick = () => write({ o: got.o, to: "", from: got.from, text: got.text });

// ------------------------------------------------------------------ ten seconds are a lot for somebody who has three
const TEN = [T("Ten!"), T("Nine!"), T("Eight!"), T("Seven!"), T("Six!"), T("Five!"), T("Four!"), T("Three!"), T("Two!"), T("One!")];
const LOST = [T("Oh! Hello! I’m Goldie. Why is everybody shouting?"), T("Oh! Hello! Is this a party? What are we counting?"), T("Oh! Hello! You look excited. Did I miss something?")];
const WRONG = [[T("Goodnight!"), T("Goodnight! That was a short year.")], [T("Sheep!"), T("One sheep! Two sheep! Three sheep!")], [T("Nothing!"), T("Phew. I thought I had forgotten something.")]];
const shout = $("[data-shout]");
async function countdown(from = 0) {
  const me = ++turn; stage("count"); if (!from) still(); trying = false; got = null; note.disabled = true; head(T("Goldie counts down"), T("to {0}.", Y)); light(3);
  if (!from) { mark("wishcount"); if (!(await wait(calm ? 100 : 600, me)) || !(await talk(T("A countdown? Easy. I’ll do it alone."), "proud", me)) || !(await wait(700, me))) return; }
  for (let n = from; n < Math.min(from + 3, 10); n++) { b.mood("love"); b.talk(true); b.nod(); sayBox.textContent = TEN[n]; $("[data-live]").textContent = TEN[n]; card.classList.remove("gone"); card.classList.add("big"); SOUND.tick(n); light(3 - (n - from)); if (!(await wait(420, me))) return; b.talk(false); if (!(await wait(580, me))) return; }
  if (from + 3 >= 10) { light(3); party("fire"); SOUND.joy(); b.hearts(9); if (!(await talk(T("Happy {0}!", Y), "love", me)) || !(await wait(300, me))) return; finish2(); if (!(await fade(me, 3, 1500)) || !(await gone(me))) return; return void talk(T("Oh! Hello! What’s that noise?"), "shock", me); }
  light(0); if (!(await gone(me))) return; lost(from / 3, me);
}
async function lost(k, me) {
  if (!(await talk(LOST[k], "confused", me))) return; b.look(.7, .5); shout.textContent = "";
  const list = [[TEN[k * 3 + 3], () => countdown(k * 3 + 3)], [WRONG[k][0], async () => { const now = ++turn; shout.hidden = true; light(3); b.nod(); if (!(await talk(WRONG[k][1], "happy", now)) || !(await wait(400, now)) || !(await fade(now, 3, 600)) || !(await gone(now))) return; lost(k, now); }]];
  for (const [t, go] of k % 2 ? list.reverse() : list) { const x = document.createElement("button"); x.type = "button"; x.className = "btn primary"; x.textContent = t; x.onclick = go; shout.append(x); } shout.hidden = false;
}
function finish2() { root.classList.add("over"); const end = $("[data-end]"); end.hidden = false; $("[data-end-t]").hidden = true; $("[data-back]").hidden = true; $("[data-next]").hidden = true; $("[data-c-wish]").hidden = false; $("[data-c-again]").hidden = false; $("[data-c-share]").hidden = false; }
const counted = () => { $("[data-back]").hidden = false; $("[data-next]").hidden = false; for (const q of ["[data-c-wish]", "[data-c-again]", "[data-c-share]"]) $(q).hidden = true; };
$("[data-c-wish]").onclick = () => { counted(); write({ o: 0 }); }; $("[data-c-again]").onclick = () => { counted(); countdown(); };
$("[data-c-share]").onclick = async (e) => {
  const x = e.currentTarget, text = T("I helped a goldfish count down to {0}. It took a while.", Y), url = `${HERE}#count`;
  try { if (touch && navigator.share) { await navigator.share({ text, url }); return; } await navigator.clipboard.writeText(`${text} ${url}`); x.textContent = T("Link copied"); } catch (err) { if (err?.name === "AbortError") return; x.textContent = HERE.replace(/^https?:\/\/|\/$/g, ""); } setTimeout(() => { x.textContent = T("Share"); }, 2200);
};

// ------------------------------------------------------------------ hands
const up = () => scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
$("[data-sound]").onclick = (e) => { sound = !sound; e.currentTarget.setAttribute("aria-pressed", String(sound)); if (sound) SOUND.blub(); };
$("[data-tank]").addEventListener("click", () => { b.blub(6); SOUND.blub(); b.nod(); });
if (!touch) root.addEventListener("pointermove", (e) => { if (root.classList.contains("write") && document.activeElement?.closest?.("[data-form]")) return; const r = $("[data-tank]").getBoundingClientRect(); b.look((e.clientX - r.left - r.width * .55) / (r.width * .7), (e.clientY - r.top - r.height * .5) / (r.height * .7)); }, { passive: true });
const tabs = [...document.querySelectorAll("[data-tab]")], groups = [...document.querySelectorAll(".wi-notes > div")]; tabs.forEach((x, i) => { x.onclick = () => { tabs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === i))); groups.forEach((g, k) => g.classList.toggle("on", k === i)); }; });
for (const x of document.querySelectorAll("[data-borrow]")) x.onclick = () => { const back = { to: F.to.value, from: F.from.value }; counted(); if (!root.classList.contains("write")) write({ o: 0, ...back }); F.text.value = x.textContent.trim(); pick(0, true); $$("[data-ready-made]").forEach((y) => y.setAttribute("aria-pressed", "false")); up(); b.nod(); setTimeout(() => (F.to.value ? F.from : F.to).focus({ preventScroll: true }), calm ? 0 : 600); };
// chips with wishes behind them: one tap puts one on the note, the next tap the one after it
const chips = $$("[data-ready-made]"); for (const x of chips) { const all = JSON.parse(x.dataset.readyMade); let n = 0; x.onclick = () => { F.text.value = all[n++ % all.length]; pin(); b.nod(); SOUND.blub(); mark("borrow"); chips.forEach((y) => y.setAttribute("aria-pressed", String(y === x))); }; }
for (const x of document.querySelectorAll("[data-count]")) x.onclick = () => { counted(); countdown(); up(); };

const title = document.title;
function start() {
  const w = unpack(location.hash); counted();
  if (w && !w.broken) { document.title = tell(w.to).replace(/[.。]$/, ""); trying = false; return void deliver(w); }
  if (location.hash === "#count") return void countdown();
  let sent = null; try { sent = JSON.parse(localStorage.getItem("ramen-wish-for")); localStorage.removeItem("ramen-wish-for"); } catch { /* nobody sent them here */ }          // from the fishbowl: whom to thank
  write(sent && Date.now() - sent.t < 36e5 ? { o: [0, 1, 2].includes(sent.o) ? sent.o : 0, to: tidy(sent.to || "", MOST.to), from: tidy(sent.from || "", MOST.from) } : { o: FIRST }); if (w) oops(T("This link is not complete, a piece at the end is missing. Please ask for it once more."));
}
addEventListener("hashchange", () => { if (/^#(?:\d|count)/.test(location.hash)) { start(); up(); } });
root.classList.add("ready-to-go"); start();
window.ramenWish = { b, start, write, deliver, unfold, countdown, party, pick, send, get turn() { return turn; }, get got() { return got; }, code: (w) => pack(w) };          // for our own tests
