// RAMen Shelf: a thing opened. Each kind works as what it is: a recipe scales and cooks step by step, a trip gets its
// dates and goes into the calendar, a table sorts, adds up and becomes Excel, a quiz is taken, a workout counts its
// sets and rests, a letter asks for its blanks, a page runs. What the person does with it stays in this browser.

import { h, add, note, copy, save, print, state, timer, redrawTimers, icon, svg, day, plural, calm } from "./ui.js";
import * as T from "./tools.js";
import { flat } from "./things.js";
import { kindOf, faceOf, NAMES, tableMd, mdOfThing } from "./kinds.js";
import { dayName, paint, runPage, RUN, needsCode } from "./faces.js";

export { mdOfThing };

const seg = (label, options, now, pick) => {
  const el = h("div.seg", { role: "group", "aria-label": label });
  const draw = (v) => el.replaceChildren(...options.map(([k, name]) => h("button", { type: "button", "aria-pressed": String(k === v), onclick: () => { draw(k); pick(k); } }, name)));
  draw(now);
  return el;
};
const btn = (name, ic, onclick, main) => h(`button.b${main ? ".main" : ""}`, { type: "button", icon: ic, onclick }, name);
const word = (x, md) => btn("Word", "doc", () => save(T.fileName(x.title, "docx"), T.docxOf(x.title, md ? md() : mdOfThing(x)), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
const paper = (x, md) => btn("Print or PDF", "print", () => print(x.title, T.htmlOf(md ? md() : mdOfThing(x))));
const copyBtn = (x, md, main) => btn("Copy", "copy", () => { const m = md ? md() : mdOfThing(x); copy(m.replace(/\*\*/g, "").replace(/^#+ /gm, ""), `<h3>${T.esc(x.title)}</h3>${T.htmlOf(m)}`); }, main);

/** Into the person's week (RAMen Bowl, RAMen Pro), when the page can: week = { put(title, tasks) -> { n } | { free } |
 * { off: why }, see(), plans() }. as() is what it goes in as (its first day, or how long a list is): in the week like
 * that, the button opens the week; changed since, it moves there. b.said() after such a change. */
let week = null;
function weekBtn(x, tasks, as) {
  if (!week) return null;
  const to = week, b = h("button.b", { type: "button", onclick: async () => {
    if (state.get(x.id).week === as()) return to.see();
    const list = tasks(); if (!list.length) return note("Everything in it is done already.");
    b.disabled = true; const r = await to.put(x.title, list).catch(() => null); b.disabled = false;
    if (r && r.n) { state.set(x.id, { week: as() }); b.said(); note(`${plural(r.n, "to-do")} in your week`, ["Open my week", to.see]); }
    else if (r && r.free) note("Your week is part of RAMen Pro.", to.plans ? ["See RAMen Pro", to.plans] : undefined);
    else note((r && r.off) || "RAMen could not do that right now. Try again in a moment.");
  } });
  b.said = () => { const was = state.get(x.id).week, on = was === as(); b.replaceChildren(icon(on ? "tick" : "week"), on ? "In my week" : was ? "Move it in my week" : "Put it in my week"); };
  b.said(); return b;
}

// ------------------------------------------------------------ recipe
const cart = { get: () => state.get("cart").list || [], set: (list) => state.set("cart", { list }) };
export const cartList = () => cart.get();
export const emptyCart = () => cart.set([]);
function recipe(x, body, foot, redraw) {
  const st = state.get(x.id), base = parseInt(x.serves, 10) || null, sizes = base ? null : [0.5, 1, 2, 3];
  let n = st.n || base || 1, system = st.system || null, done = new Set(st.done || []);
  const times = () => (base ? n / base : n), left = h("ul.ings"), steps = h("ol.steps"), count = h("b"), show = (l) => T.scale(l, times(), system);
  const draw = () => {
    state.set(x.id, { n, system, done: [...done] });
    count.textContent = base ? (x.unit ? `${n} ${many(x.unit, n)}` : `${n} ${n === 1 ? "person" : "people"}`) : `${T.nice(n)}× the recipe`;
    left.replaceChildren(...x.ingredients.map((l, i) => h("li", h(`button.tick${done.has(i) ? ".on" : ""}`, { type: "button", "aria-pressed": String(done.has(i)), onclick: () => { done.has(i) ? done.delete(i) : done.add(i); draw(); } }, h("span", { dir: "auto" }, show(l))))));
    steps.replaceChildren(...x.steps.map((s) => h("li", { dir: "auto" }, withTimers(T.heat(s, system), x.title))));
  };
  const step = (d) => { if (base) n = Math.max(1, Math.min(200, n + d)); else n = sizes[Math.max(0, Math.min(sizes.length - 1, sizes.indexOf(n) + d))] || 1; draw(); };
  add(body, h("div.tools", h("div.stepper", h("button", { type: "button", icon: "minus", "aria-label": "Fewer", onclick: () => step(-1) }), count, h("button", { type: "button", icon: "plus", "aria-label": "More", onclick: () => step(1) })), x.time && h("span.quiet.took", { icon: "clock" }, ` ${x.time}`), seg("Units", [["", "As written"], ["metric", "Grams"], ["us", "Cups"]], system || "", (v) => { system = v || null; draw(); })));
  add(body, h("div.two", h("section", h("h3", "Ingredients"), left), x.steps.length ? h("section", h("h3", "Steps"), steps) : null));
  draw();
  const inCart = () => cart.get().some((c) => c.id === x.id);
  const shop = btn("", "cart", () => { const c = cart.get().filter((k) => k.id !== x.id); if (!inCart()) c.push({ id: x.id, title: x.title, ingredients: x.ingredients, times: times() }); cart.set(c); label(); note(inCart() ? "Added to your shopping list" : "Taken off your shopping list", ["See the list", () => openCart(redraw)]); });
  const label = () => shop.replaceChildren(icon("cart"), inCart() ? "On your shopping list" : "Add to shopping list");
  label();
  body.goOn = () => cook(x, show, (s) => T.heat(s, system), () => begin());
  const start = btn("", "pot", body.goOn, true), begin = () => start.replaceChildren(icon("pot"), stood.has(x.id) ? "Go on cooking" : "Start cooking");
  if (x.steps.length) { begin(); add(foot, start); }
  const md = () => mdOfThing({ ...x, serves: base ? n : x.serves, ingredients: x.ingredients.map(show), steps: x.steps.map((s) => T.heat(s, system)) });
  add(foot, [shop, copyBtn(x, md), word(x, md), paper(x, md)]);
}
const many = (w, n) => (n === 1 ? w.replace(/(?:loaves|leaves)$/, (m) => m.slice(0, -3) + "f").replace(/([^s])s$/, "$1") : /s$/.test(w) ? w : /(?:loaf|leaf)$/.test(w) ? `${w.slice(0, -1)}ves` : `${w}s`);
/** "simmer for 20 minutes" with the time as a button that starts a timer */
function withTimers(s, name) {
  const out = []; let at = 0;
  for (const t of T.timersIn(s)) { out.push(s.slice(at, t.at), h("button.time", { type: "button", title: "Start a timer", onclick: () => timer(name, t.secs, { from: showing }) }, t.label)); at = t.at + t.len; }
  out.push(s.slice(at));
  return out;
}
/** Where the cook stood when they left: the button then says "Go on cooking", and a press on a running clock goes on from there */
const stood = new Map();
function cook(x, show, heat, after) {
  const box = h("div.cook"), host = document.querySelector("dialog[open]");
  if (!host) { if (!stood.has(x.id)) stood.set(x.id, -1); open(x, { icon: "pot", goOn: true }); return; }      // it stands in a page (inside): cooking gets the whole screen
  if (host.querySelector(".cook")) return;
  let i = stood.has(x.id) ? Math.min(stood.get(x.id), x.steps.length - 1) : -1, lock = null, over = false;
  const close = () => { over = true; stood.delete(x.id); leave(box); box.remove(); if (lock) lock.release().catch(() => {}); removeEventListener("keydown", key, true); redrawTimers(); after(); };
  const pause = () => { if (over) return; close(); if (i >= 0) { stood.set(x.id, i); after(); } };          // left before the end: the step is remembered
  for (const e of ["shut", "close"]) host.addEventListener(e, pause, { once: true });
  if (navigator.wakeLock) navigator.wakeLock.request("screen").then((l) => { lock = l; if (over) l.release().catch(() => {}); }).catch(() => { /* the screen may go dark here */ });
  const go = (d) => { i += d; if (i >= x.steps.length) { close(); note("Enjoy it!"); return; } i = Math.max(-1, i); draw(); };
  const key = (e) => { if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); pause(); } };
  const draw = () => {
    const s = i >= 0 ? heat(x.steps[i]) : null;
    // what this step uses, from the ingredients' own words
    const uses = s ? x.ingredients.filter((l) => flat(l).toLowerCase().replace(/\([^)]*\)/g, "").split(/[^\p{L}]+/u).some((w) => w.length > 3 && !/^(?:cups?|tbsp|tsp|large|small|medium|chopped|minced|grated|fresh|into|pieces|cloves?|taste|soft|warm|dried)$/.test(w) && s.toLowerCase().includes(w.replace(/s$/, "")))).map(show) : [];
    leave(box);
    box.replaceChildren(h("div.cook-top", h("span", i < 0 ? "Get these ready" : `Step ${i + 1} of ${x.steps.length}`), h("button.x", { type: "button", icon: "x", "aria-label": "Back to the recipe", onclick: pause })),
      h("div.cook-in", i < 0 ? h("ul.ready", x.ingredients.map((l) => h("li", show(l)))) : [h("p.now", { dir: "auto" }, withTimers(s, x.title)), uses.length ? h("p.uses", uses.join("  ·  ")) : null]),
      h("div.cook-foot", h("button.b", { type: "button", icon: "left", disabled: i < 0, onclick: () => go(-1) }, "Back"), h("div.dots", x.steps.map((_, k) => h(`i${k <= i ? ".on" : ""}`))), h("button.b.main", { type: "button", onclick: () => go(1) }, i < 0 ? "Start" : i === x.steps.length - 1 ? "Done" : "Next", icon("right"))));
    box.querySelector(".cook-foot .main").focus(); redrawTimers();
  };
  const said = host.querySelector("#note"); if (said) said.classList.remove("on");
  host.append(box); addEventListener("keydown", key, true); draw();
}
/** The shopping list of every recipe added to it */
export function openCart(redraw) {
  const list = cart.get();
  const st = state.get("cart-done"), done = new Set(st.done || []);
  sheet({ title: "Shopping list", from: list.length ? list.map((r) => r.title).join(", ") : "Nothing on it yet", icon: "cart" }, (body, foot) => {
    const items = T.shopping(list), ul = h("ul.ings.shop"), text = () => items.map((i) => `${i.name}${i.amount ? `: ${i.amount}` : ""}`).join("\n");
    const draw = () => ul.replaceChildren(...items.map((i) => h("li", h(`button.tick${done.has(i.name) ? ".on" : ""}`, { type: "button", onclick: () => { done.has(i.name) ? done.delete(i.name) : done.add(i.name); state.set("cart-done", { done: [...done] }); draw(); } }, h("span", h("b", i.name), i.amount ? ` ${i.amount}` : "", i.from.length > 1 ? h("small", ` for ${i.from.length} recipes`) : "")))));
    draw();
    add(body, items.length ? ul : h("p.quiet", "Open a recipe and press Add to shopping list. Two recipes that both need eggs become one line."));
    if (items.length) add(foot, [btn("Copy", "copy", () => copy(text()), true), btn("Print or PDF", "print", () => print("Shopping list", `<ul>${items.map((i) => `<li>${T.esc(i.name)}${i.amount ? `: ${T.esc(i.amount)}` : ""}</li>`).join("")}</ul>`)), btn("Empty the list", "x", () => { cart.set([]); state.set("cart-done", { done: [] }); closeSheet(); redraw && redraw(); })]);
  });
}

// ------------------------------------------------------------ trips and plans, workouts
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const soon = (x) => { const d = new Date(), real = T.realDate((x.days[0] || {}).name); if (real) return real.from; if (/^(?:mon|lun)/i.test((x.days[0] || {}).name || "") || /^weeks?\b/i.test((x.days[0] || {}).name || "")) d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); else d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return d; };
function startPicker(x, onpick) {
  const st = state.get(x.id), input = h("input", { type: "date", value: st.start || iso(soon(x)), "aria-label": "First day" });
  const date = () => { const [y, m, d] = (input.value || iso(soon(x))).split("-").map(Number); return new Date(y, m - 1, d); };
  input.addEventListener("change", () => { state.set(x.id, { start: input.value }); onpick(); });
  return [h("label.when", h("span", "Starts on"), input), date];
}
const spell = (w) => { const f = { weekday: "short", day: "numeric", month: "short" }; return w.days > 1 ? `${w.from.toLocaleDateString(undefined, { day: "numeric", month: "short" })} to ${T.addDays(w.from, w.days - 1).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : w.from.toLocaleDateString(undefined, f); };
const calBtn = (x, date, main) => btn("Add to my calendar", "cal", () => { save(T.fileName(x.title, "ics"), T.icsOf(x.title, x.days, date()), "text/calendar"); note("Open the file and your calendar adds it"); }, main);
function days(x, body, foot) {
  const st = state.get(x.id), done = new Set(st.done || []), list = h("ol.days"), trip = kindOf(x) === "trip";
  const [pick, date] = startPicker(x, () => { draw(); if (inWeek) inWeek.said(); });
  const map = (t) => h("a.map", { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.split(/,| for | with | before | to pick/)[0]} ${placeOf(x)}`.trim())}`, target: "_blank", rel: "noopener noreferrer", title: "Show on a map", icon: "pin" });
  const draw = () => {
    const when = T.datesOf(x.days, date());
    list.replaceChildren(...x.days.map((d, i) => {
      const [a, b] = dayName(d.name), all = d.lines.filter((l) => !l.head).length;
      let k = 0;
      const items = d.lines.map((l) => {
        if (l.head) return h("li.sub", l.text);
        const id = `${i}.${k++}`;
        return h("li", h(`button.tick${done.has(id) ? ".on" : ""}`, { type: "button", onclick: () => { done.has(id) ? done.delete(id) : done.add(id); state.set(x.id, { done: [...done] }); draw(); } }, h("span", { dir: "auto" }, l.time ? h("em", l.time) : null, l.text)), trip && /\p{Lu}/u.test(l.text.slice(1)) ? map(l.text) : null);
      });
      const got = [...done].filter((s) => s.startsWith(`${i}.`)).length;
      return h(`li.day${all && got === all ? ".over" : ""}`, h("div.d-head", h("b", { dir: "auto" }, a || x.title), b ? h("span", { dir: "auto" }, b) : null, h("time", spell(when[i]))), h("ul", items));
    }));
  };
  add(body, h("div.tools", pick)); add(body, list); draw();
  if (x.notes && x.notes.length) add(body, h("div.notes", x.notes.map((n) => (n.head ? h("h3", { dir: "auto" }, n.head) : h("p", { dir: "auto" }, n.text)))));
  const inWeek = weekBtn(x, () => T.planTasks(x, date(), done), () => iso(date()));
  add(foot, [calBtn(x, date, true), inWeek, copyBtn(x), word(x), paper(x)]);
}
/** Where a trip goes, from its name: "4 Days in Lisbon with a 6-Year-Old" -> "Lisbon" */
const placeOf = (x) => { const m = /\b(?:in|to|of|around)\s+((?:\p{Lu}[\p{L}'’-]+[ ,]*){1,3})/u.exec(x.title) || /\b(?:in|to|around)\s+((?:\p{Lu}[\p{L}'’-]+[ ,]*){1,3})/u.exec(x.ask || ""); return m ? m[1].replace(/[ ,]+$/, "") : ""; };
function workout(x, body, foot, redraw) {
  if (!x.days.some((d) => d.lines.some((l) => l.sets))) return days(x, body, foot);
  const st = state.get(x.id), logs = st.logs || [];
  let at = Math.min(st.at || 0, x.days.length - 1), sets = { ...(st.sets || {}) }, kg = { ...(st.kg || {}) }, unit = st.unit || (/^en-US/i.test(navigator.language) ? "lb" : "kg");
  const tabs = h("div.tabs", { role: "tablist" }), list = h("ol.moves"), foots = h("p.quiet");
  const keep = () => state.set(x.id, { at, sets, kg, unit, logs });
  const draw = () => {
    const d = x.days[at];
    tabs.replaceChildren(...x.days.map((y, i) => { const [a, b] = dayName(y.name); return h("button", { type: "button", role: "tab", "aria-selected": String(i === at), onclick: () => { at = i; keep(); draw(); } }, h("b", a || `Day ${i + 1}`), b ? h("span", b) : null); }));
    list.replaceChildren(...d.lines.map((l, k) => {
      if (l.head) return h("li.sub", l.text);
      const id = `${at}.${k}`, done = sets[id] || 0, last = logs.filter((g) => g.day === at && g.kg && g.kg[id]).pop();
      return h(`li${l.sets && done >= l.sets ? ".over" : ""}`, h("div.m-name", h("b", { dir: "auto" }, l.text), h("span", l.sets ? `${l.sets} × ${l.reps || ""}${l.rest ? `, rest ${l.rest >= 120 && l.rest % 60 === 0 ? `${l.rest / 60} min` : `${l.rest} s`}` : ""}` : l.time || "")),
        l.sets ? h("div.sets", Array.from({ length: Math.min(12, l.sets) }, (_, i) => h(`button${i < done ? ".on" : ""}`, { type: "button", "aria-label": `Set ${i + 1}`, "aria-pressed": String(i < done), onclick: () => { sets[id] = i < done ? i : i + 1; keep(); if (sets[id] > done && sets[id] < l.sets && l.rest) timer(`Rest, then ${l.text}`, l.rest, { only: "rest", from: x.id }); draw(); } }, i < done ? icon("tick") : String(i + 1))),
          h("label.kg", h("input", { type: "number", inputMode: "decimal", min: "0", step: "0.5", value: kg[id] ?? "", placeholder: last ? String(last.kg[id]) : "", "aria-label": `Weight for ${l.text}`, onchange: (e) => { kg[id] = e.target.value; keep(); } }), h("span", unit))) : null);
    }));
    const all = d.lines.reduce((n, l) => n + (l.sets || 0), 0), got = d.lines.reduce((n, l, k) => n + Math.min(l.sets || 0, sets[`${at}.${k}`] || 0), 0);
    foots.textContent = `${got} of ${all} sets done${logs.length ? `. Finished ${plural(logs.length, "time")}, last on ${day(logs[logs.length - 1].t)}` : ""}`;
    end.classList.toggle("main", got === all);
  };
  const end = btn("Finish this day", "tick", () => {
    const mine = Object.fromEntries(Object.entries(kg).filter(([k, v]) => v && k.startsWith(`${at}.`)));
    logs.push({ t: Math.floor(Date.now() / 1000), day: at, kg: mine });
    for (const k of Object.keys(sets)) if (k.startsWith(`${at}.`)) delete sets[k];
    at = (at + 1) % x.days.length; keep(); draw(); note("Well done. Your weights are kept for next time.");
  });
  add(body, h("div.tools", tabs, seg("Weights in", [["kg", "kg"], ["lb", "lb"]], unit, (v) => { unit = v; keep(); draw(); }))); add(body, [list, foots]); draw();
  if (x.notes && x.notes.length) add(body, h("div.notes", x.notes.map((n) => (n.head ? h("h3", n.head) : h("p", n.text)))));
  const [pick, date] = startPicker(x, () => { if (inWeek) inWeek.said(); }), inWeek = weekBtn(x, () => T.planTasks(x, date()), () => iso(date()));
  add(foot, [end, calBtn(x, date), inWeek, copyBtn(x), paper(x)]); add(body, h("div.tools.low", pick));
}

// ------------------------------------------------------------ table
function table(x, body, foot) {
  const st = state.get(x.id), totals = x.rows.filter(T.isTotal), rows = x.rows.filter((r) => !T.isTotal(r)), cols = T.columnsOf(x.head, rows), nums = cols.map((c, k) => (c.num ? k : -1)).filter((k) => k >= 0);
  let sort = st.sort || null, find = "", view = "table", by = nums[st.by || 0] ?? nums[0], adds = { ...(st.adds || {}) };
  const ADDS = ["total", "average", "highest", "lowest"], addOf = (k) => adds[k] ?? (cols[k].pct ? 1 : 0);
  const sum = (r, k) => { const v = r.map((y) => T.valueOf(y[k])).filter((y) => y != null), t = v.reduce((a, b) => a + b, 0); return v.length ? T.money([t, t / v.length, Math.max(...v), Math.min(...v)][addOf(k)], cols[k]) : ""; };
  const box = h("div.tw"), shown = () => { let r = rows.filter((y) => !find || y.join(" ").toLowerCase().includes(find)); if (sort) { const [k, d] = sort; r = [...r].sort((a, b) => { const p = cols[k].num ? (T.valueOf(a[k]) ?? -Infinity) - (T.valueOf(b[k]) ?? -Infinity) : String(a[k] ?? "").localeCompare(String(b[k] ?? ""), undefined, { numeric: true }); return d * p; }); } return r; };
  const draw = () => {
    const r = shown();
    if (view === "chart") {
      const lab = cols.findIndex((c) => !c.num), v = r.map((y) => ({ n: y[lab < 0 ? 0 : lab], v: T.valueOf(y[by]) })).filter((y) => y.v != null), top = Math.max(...v.map((y) => Math.abs(y.v)), 1e-9);
      box.replaceChildren(h("div.chart", v.map((y) => h("div.bar", h("span", { dir: "auto" }, y.n), h("i", h("u", { style: { width: `${Math.max(1, (Math.abs(y.v) / top) * 100)}%` } })), h("b", T.money(y.v, cols[by]))))));
      return;
    }
    const full = r.length === rows.length;
    box.replaceChildren(h("table", h("thead", h("tr", x.head.map((t, k) => h(`th${cols[k].num ? ".n" : ""}`, { "aria-sort": sort && sort[0] === k ? (sort[1] > 0 ? "ascending" : "descending") : "none" }, h("button", { type: "button", onclick: () => { sort = sort && sort[0] === k ? (sort[1] < 0 ? null : [k, -1]) : [k, 1]; if (sort && cols[k].num && sort[1] === 1 && !(st.sort && st.sort[0] === k)) sort = [k, -1]; st.sort = sort; state.set(x.id, { sort }); draw(); } }, t || " ", sort && sort[0] === k ? h("i", sort[1] > 0 ? "↑" : "↓") : null))))),
      h("tbody", r.map((y) => h("tr", x.head.map((_, k) => h(`td${cols[k].num ? ".n" : ""}`, { dir: "auto" }, y[k] ?? ""))))),
      nums.length ? h("tfoot", h("tr", x.head.map((_, k) => h(`td${cols[k].num ? ".n" : ""}`, cols[k].num ? h("button", { type: "button", title: "Press for the average, the highest and the lowest", onclick: () => { adds[k] = (addOf(k) + 1) % 4; state.set(x.id, { adds }); draw(); } }, h("small", ADDS[addOf(k)]), sum(r, k)) : k === 0 ? (full && totals.length ? "" : `${r.length} rows`) : "")))) : null));
  };
  add(body, h("div.tools", rows.length > 5 ? h("label.find", { icon: "search" }, h("input", { type: "search", placeholder: "Find in this table", oninput: (e) => { find = e.target.value.trim().toLowerCase(); draw(); } })) : null,
    nums.length ? seg("Show as", [["table", "Table"], ["chart", "Chart"]], view, (v) => { view = v; pick.hidden = v !== "chart" || nums.length < 2; draw(); }) : null));
  const pick = h("select", { "aria-label": "Numbers to draw", hidden: true, onchange: (e) => { by = Number(e.target.value); state.set(x.id, { by: nums.indexOf(by) }); draw(); } }, nums.map((k) => h("option", { value: k, selected: k === by }, x.head[k])));
  body.lastChild.append(pick); add(body, box); draw();
  const all = () => [...shown(), ...(find ? [] : totals)], html = () => `<table border="1"><tr>${x.head.map((c) => `<th>${T.esc(c)}</th>`).join("")}</tr>${all().map((r) => `<tr>${x.head.map((_, k) => `<td>${T.esc(r[k] ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
  add(foot, [btn("Excel", "down", () => save(T.fileName(x.title, "xlsx"), T.xlsxOf(x.title, x.head, all()), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"), true),
    btn("Copy for Sheets", "copy", () => copy([x.head, ...all()].map((r) => r.join("\t")).join("\n"), html(), "Copied. Paste it into Sheets or Excel.")), btn("CSV", "down", () => save(T.fileName(x.title, "csv"), `\ufeff${T.csvOf(x.head, all())}`, "text/csv")), word(x, () => tableMd(x.head, all())), paper(x, () => tableMd(x.head, all()))]);
}

// ------------------------------------------------------------ lists and how-to
function checklist(x, body, foot) {
  const st = state.get(x.id);
  let on = new Set(st.on || x.items.map((i, k) => (i.done ? k : -1)).filter((k) => k >= 0)), extra = st.extra || [];
  const list = h("div.groups"), bar = h("div.progress", h("i")), said = h("span.quiet"), all = () => [...x.items, ...extra.map((t) => ({ text: t, group: "Added by you" }))];
  const draw = () => {
    state.set(x.id, { on: [...on], extra });
    const items = all(), groups = new Map();
    items.forEach((i, k) => groups.set(i.group || "", [...(groups.get(i.group || "") || []), [i, k]]));
    list.replaceChildren(...[...groups].map(([g, its]) => h("section", g ? h("h3", { dir: "auto" }, g) : null, h("ul.ings", its.map(([i, k]) => h("li", h(`button.tick${on.has(k) ? ".on" : ""}`, { type: "button", "aria-pressed": String(on.has(k)), onclick: () => { on.has(k) ? on.delete(k) : on.add(k); draw(); } }, h("span", { dir: "auto" }, i.text))))))));
    bar.firstChild.style.width = `${(100 * on.size) / Math.max(1, items.length)}%`; said.textContent = `${on.size} of ${items.length}`;
  };
  const add1 = h("input", { placeholder: "Add something", "aria-label": "Add something", onkeydown: (e) => { if (e.key === "Enter" && e.target.value.trim()) { extra.push(e.target.value.trim()); e.target.value = ""; draw(); if (inWeek) inWeek.said(); } } });
  add(body, h("div.tools", bar, said)); add(body, [list, h("label.addone", { icon: "plus" }, add1)]); draw();
  const md = () => { let g; return all().map((i, k) => `${i.group !== g ? `${(g = i.group) ? `\n## ${g}\n` : ""}` : ""}- [${on.has(k) ? "x" : " "}] ${i.text}`).join("\n"); };
  const inWeek = weekBtn(x, () => all().filter((_, k) => !on.has(k)).slice(0, 60).map((i) => ({ text: i.text })), () => String(all().length));
  add(foot, [copyBtn(x, md, true), inWeek, btn("Untick all", "again", () => { on = new Set(); draw(); }), word(x, md), paper(x, md)]);
}
function howto(x, body, foot) {
  const st = state.get(x.id), on = new Set(st.on || []), list = h("ol.walk");
  const draw = () => { state.set(x.id, { on: [...on] }); const next = x.steps.findIndex((_, k) => !on.has(k)); list.replaceChildren(...x.steps.map((s, k) => h(`li${on.has(k) ? ".on" : ""}${k === next ? ".next" : ""}`, h("button.num", { type: "button", "aria-pressed": String(on.has(k)), "aria-label": `Step ${k + 1} done`, onclick: () => { on.has(k) ? on.delete(k) : on.add(k); draw(); } }, on.has(k) ? icon("tick") : String(k + 1)), h("div", h("b", { dir: "auto" }, withTimers(s.text, x.title)), s.more.map((m) => (m.code ? h("pre", m.code) : h("p", { dir: "auto" }, withTimers(m, x.title)))))))); };
  add(body, list); draw();
  add(foot, [copyBtn(x, null, true), btn("Start over", "again", () => { on.clear(); draw(); }), word(x), paper(x)]);
}

// ------------------------------------------------------------ letters
function mail(x, body, foot) {
  const full = `${x.subject || ""}\n${x.body}`, blanks = T.blanksOf(full), st = state.get(x.id), me = state.get("me"), v = {};
  for (const b of blanks) v[b] = (st.v || {})[b] || (/\byour (?:full )?name\b|^\[name\]$/i.test(b) && /your/i.test(b) ? me.name : /\b(?:your )?(?:phone|email)\b/i.test(b) ? me[/phone/i.test(b) ? "phone" : "email"] : "") || "";
  const subj = h("p.subject"), text = h("div.letter", { dir: "auto" }), out = (t) => T.fill(t, v);
  const mark = (t) => { const parts = []; let at = 0; const re = new RegExp(blanks.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "$^", "g"); for (const m of t.matchAll(re)) { parts.push(t.slice(at, m.index), h(v[m[0]] ? "mark.ok" : "mark", v[m[0]] || m[0])); at = m.index + m[0].length; } parts.push(t.slice(at)); return parts; };
  const draw = () => { state.set(x.id, { v }); if (x.subject) subj.replaceChildren(h("span", "Subject"), h("b", mark(x.subject))); text.replaceChildren(...x.body.split(/\n\s*\n/).map((p) => h("p", p.split("\n").flatMap((l, i) => [i ? h("br") : null, ...mark(flat(l))])))); };
  if (blanks.length) add(body, h("div.blanks", h("h3", "Fill in the blanks"), h("div", blanks.map((b) => h("label", h("span", b.replace(/^[[{<]|[\]}>]$/g, "")), h("input", { value: v[b], oninput: (e) => { v[b] = e.target.value; if (/your (?:full )?name/i.test(b)) state.set("me", { name: v[b] }); if (/phone/i.test(b)) state.set("me", { phone: v[b] }); draw(); } }))))));
  add(body, h("div.sheetpaper", x.subject ? subj : null, text)); draw();
  const words = () => out(x.body).split("\n").map(flat).join("\n");
  // a mail program takes an address of about 2,000 signs: a longer email is copied whole, to paste into the open mail
  const send = h(`a.b${x.kind === "email" ? ".main" : ""}`, { href: "mailto:", icon: "mail", onclick: () => {
    const subject = `mailto:?subject=${encodeURIComponent(out(x.subject || x.title))}`, all = `${subject}&body=${encodeURIComponent(words().replace(/\n/g, "\r\n"))}`, fits = all.length <= 2000;
    send.href = fits ? all : subject; if (!fits) copy(words(), null, "The email is copied. Paste it into your mail.");
  } }, "Open in my mail"), copyIt = btn("Copy", "copy", () => copy(words()), x.kind !== "email");
  add(foot, [...(x.kind === "email" ? [send, copyIt] : [copyIt, send]), x.subject ? btn("Copy subject", "copy", () => copy(out(x.subject))) : null, word(x, () => out(mdOfThing(x))), paper(x, () => out(mdOfThing(x)))].filter(Boolean));
}

// ------------------------------------------------------------ writing, posts, ideas
let voice = null;
function text(x, body, foot) {
  const book = faceOf(x) === "book", page = h(`article.read${book ? ".book" : ""}`, { dir: "auto", html: T.htmlOf(x.text || "") }), n = flat((x.text || "").replace(/\n/g, " ")).split(" ").length;
  add(body, h("p.quiet.meta", `${n.toLocaleString()} words${n > 180 ? `, ${Math.max(1, Math.round(n / 220))} min to read` : ""}`)); add(body, page);
  const say = btn("Read it to me", "sound", () => {
    if (voice) { speechSynthesis.cancel(); voice = null; say.replaceChildren(icon("sound"), "Read it to me"); return; }
    voice = new SpeechSynthesisUtterance(flat((x.text || "").replace(/^#+\s*/gm, "").replace(/\n+/g, ". ").replace(/\.\s*\./g, ".")));
    voice.rate = 0.95; voice.onend = () => { voice = null; say.replaceChildren(icon("sound"), "Read it to me"); };
    speechSynthesis.speak(voice); say.replaceChildren(icon("pause"), "Stop reading");
  });
  add(foot, [copyBtn(x, null, !book), "speechSynthesis" in window && n > 25 ? say : null, word(x), paper(x)].filter(Boolean));
  if (kindOf(x) === "image prompt") foot.prepend(h("a.b.main", { href: `https://chatgpt.com/?q=${encodeURIComponent(x.text.slice(0, 1500))}`, target: "_blank", rel: "noopener noreferrer", icon: "open" }, "Make it in ChatGPT"));
}
const LIMIT = [["X", 280], ["Instagram", 2200], ["LinkedIn", 3000]];
function posts(x, body, foot) {
  const all = x.variants || [{ name: null, text: x.text }];
  add(body, h("div.posts", all.map((p, i) => { const t = flat(p.text.replace(/\n+/g, "\n")), len = [...t].length; return h("section", p.name ? h("h3", p.name) : null, h("div.post", { dir: "auto", html: T.htmlOf(p.text) }), h("div.row", h("span.quiet", `${len} characters${kindOf(x) === "social post" ? (len <= 280 ? ", fits everywhere" : `, too long for ${LIMIT.filter(([, m]) => len > m).map(([k]) => k).join(" and ")}`) : ""}`), btn("Copy", "copy", () => copy(p.text.replace(/\*\*/g, "")), !i))); })));
  add(foot, [word(x), paper(x)]);
}
function ideas(x, body, foot) {
  const st = state.get(x.id), kept = new Set(st.kept || []), box = h("div.groups");
  const draw = () => { state.set(x.id, { kept: [...kept] }); const groups = new Map(); x.items.forEach((i, k) => groups.set(i.group || "", [...(groups.get(i.group || "") || []), [i, k]])); box.replaceChildren(...[...groups].map(([g, its]) => h("section", g ? h("h3", g) : null, h("ul.stars", its.map(([i, k]) => h("li", h(`button${kept.has(k) ? ".on" : ""}`, { type: "button", "aria-pressed": String(kept.has(k)), icon: "star", onclick: () => { kept.has(k) ? kept.delete(k) : kept.add(k); draw(); } }, h("span", { dir: "auto" }, h("b", i.text), i.note ? h("small", i.note) : null)))))))); some.replaceChildren(icon("copy"), kept.size ? `Copy my ${kept.size === 1 ? "favorite" : `${kept.size} favorites`}` : "Copy all"); };
  const some = btn("Copy all", "copy", () => copy(x.items.filter((_, k) => !kept.size || kept.has(k)).map((i) => i.text).join("\n")), true);
  add(body, [h("p.quiet.meta", "Tap the ones you like."), box]); draw();
  add(foot, [some, word(x), paper(x)]);
}

// ------------------------------------------------------------ quiz
function quiz(x, body, foot) {
  const st = state.get(x.id), Q = x.questions, known = Q.some((q) => q.answer != null), cards = Q.every((q) => !q.options.length);
  let i = 0, right = 0, answers = [], turned = false;
  const box = h("div.quiz"), next = () => { i++; turned = false; draw(); };
  const again = (only) => { i = 0; right = 0; answers = []; order = only || Q.map((_, k) => k); draw(); };
  let order = Q.map((_, k) => k);
  const draw = () => {
    const q = Q[order[i]];
    if (!q) {
      const wrong = order.filter((k, n) => Q[k].answer != null && answers[n] !== Q[k].answer), full = order.length === Q.length;
      if (known && full && !(st.best >= right)) state.set(x.id, { best: (st.best = right) });
      box.replaceChildren(h("div.score", known ? h("b", `${right} of ${order.length}`) : h("b", "Done"), h("p", known ? (wrong.length ? "Not bad. The ones you missed:" : "Every single one. Well done.") : "You went through them all."), known && wrong.length ? h("ul", wrong.map((k) => h("li", h("span", Q[k].q), h("b", Q[k].options[Q[k].answer])))) : null, h("div.row", wrong.length && known ? btn("Practice those", "again", () => again(wrong), true) : null, btn("Start again", "again", () => again(), !wrong.length)), st.best && known ? h("p.quiet", `Your best: ${st.best} of ${Q.length}`) : null));
      return;
    }
    const picked = answers[i];
    box.replaceChildren(...[h("div.q-top", h("span.quiet", `${i + 1} of ${order.length}`), h("div.progress", h("i", { style: { width: `${(100 * i) / order.length}%` } }))), h("h3.ask", { dir: "auto" }, q.q),
      q.options.length ? h("div.opts", q.options.map((o, k) => h(`button${picked != null ? (k === q.answer ? ".right" : k === picked ? (q.answer != null ? ".wrong" : ".pick") : "") : ""}`, { type: "button", dir: "auto", disabled: picked != null, onclick: () => { answers[i] = k; if (k === q.answer) right++; draw(); } }, h("i", "ABCDEFGH"[k]), o)))
        : h("button.flip", { type: "button", onclick: () => { turned = !turned; draw(); } }, turned ? h("b", q.a) : h("span.quiet", "Tap to see the answer")),
      picked != null || turned ? h("div.after", q.why ? h("p", { dir: "auto" }, q.why) : null, btn(i === order.length - 1 ? "See how I did" : "Next", "right", next, true)) : null].filter(Boolean));
    if (picked != null) box.querySelector(".after .b").focus();
  };
  add(body, box); draw();
  const anki = T.ankiOf(x);
  add(foot, [anki ? btn("Anki cards", "down", () => { save(T.fileName(x.title, "txt"), anki, "text/plain;charset=utf-8"); note("In Anki, press File, then Import"); }) : null, copyBtn(x), word(x), paper(x)]);
  if (!cards && known) foot.append(h("span.quiet", st.best ? `Your best: ${st.best} of ${Q.length}` : ""));
}

// ------------------------------------------------------------ pages and code
function code(x, body, foot) {
  const page = T.pageOf(x.files), files = x.files;
  let f = files.reduce((a, b) => (b.text.length > a.text.length ? b : a));
  const pre = h("pre.code"), tabs = h("div.tabs.small", { role: "tablist" });
  const draw = () => { pre.innerHTML = paint(f.text); tabs.replaceChildren(...(files.length > 1 ? files.map((g, k) => h("button", { type: "button", role: "tab", "aria-selected": String(g === f), onclick: () => { f = g; draw(); } }, h("b", g.name || `${T.extOf(g.lang) === "txt" ? "Part" : T.extOf(g.lang).toUpperCase()} ${k + 1}`)) ) : [])); };
  const name = (g) => (g.name ? g.name.split("/").pop() : T.fileName(x.title, T.extOf(g.lang)));
  if (page) {
    const frame = h("iframe.run", { sandbox: "allow-scripts allow-modals allow-forms", title: x.title, referrerPolicy: "no-referrer" }), codeBox = h("div.codebox", { hidden: true }, tabs, pre);
    // the add-on may not load a page's scripts from the internet: such a page is saved and opened from there
    const here = !RUN || !needsCode(x), st = () => state.get(x.id).store || {}, saves = /\blocalStorage\b/.test(page);
    const run = () => runPage(frame, page, { kept: st(), keep: (d) => { state.set(x.id, { store: d }); fresh.hidden = !Object.keys(d).length; } });
    const fresh = h("button.quiet.linkish", { type: "button", icon: "bin", title: "Forget what this page saved and begin again", hidden: !saves || !Object.keys(st()).length, onclick: () => { const was = st(); state.set(x.id, { store: {} }); fresh.hidden = true; run(); note("It starts from nothing again", ["Undo", () => { state.set(x.id, { store: was }); fresh.hidden = false; run(); }]); } }, "Start over");
    if (here) { requestAnimationFrame(run); add(body, h("div.tools", seg("Show", [["run", "Use it"], ["code", "Code"]], "run", (v) => { frame.hidden = v !== "run"; codeBox.hidden = v === "run"; }), h("button.quiet.linkish", { type: "button", icon: "again", onclick: run }, "Restart"), fresh, saves ? h("span.quiet.meta", "What you do in it is kept.") : null)); }
    else { frame.hidden = true; codeBox.hidden = false; add(body, h("p.quiet.meta", "This page loads parts from the internet. Save it, then open the file: it runs in your browser.")); }
    add(body, [frame, codeBox]);
    add(foot, [btn("Save the page", "down", () => save(T.fileName(x.title, "html"), page, "text/html"), true), btn("Copy the code", "copy", () => copy(f.text))]);
  } else {
    add(body, [tabs, pre]);
    add(foot, [btn("Copy", "copy", () => copy(f.text), true), btn("Save the file", "down", () => save(name(f), f.text, "text/plain")), files.length > 1 ? btn("Save all", "down", () => save(T.fileName(x.title, "zip"), T.zip(Object.fromEntries(files.map((g, k) => [name(g) + (files.some((o, j) => j < k && name(o) === name(g)) ? `.${k + 1}` : ""), g.text]))), "application/zip")) : null].filter(Boolean));
  }
  draw();
}
const picture = (x, body, foot) => { add(body, h("img.pic", { src: x.thumb, alt: x.title })); add(foot, btn("Copy its name", "copy", () => copy(x.title))); };

const VIEW = { recipe, days, workout, table, checklist, "how-to": howto, mail, message: posts, quiz, book: text, text, ideas, art: text, code, page: code, picture };

// ------------------------------------------------------------ the sheet
let box = null;
const leave = (el) => { for (const id of ["#timers", "#note"]) { const x = el.querySelector(id); if (x) document.body.append(x); } };
export function closeSheet() { if (box) box.shut(); }
export function sheet({ title, from, icon: ic, extra }, fill) {
  if (box) { leave(box); box.remove(); }
  const body = h("div.s-body"), foot = h("div.s-foot");
  box = h("dialog.sheet", { "aria-label": title }, h("div.s-top", h("span.s-ic", { icon: ic }), h("div.s-name", h("h2", { dir: "auto" }, title), h("p.quiet", from)), extra, h("button.x", { type: "button", icon: "x", "aria-label": "Close", onclick: () => closeSheet() })), body, foot);
  const mine = box; let over = false;
  // everything that goes with closing happens at once: the browser's own "close" can come a moment later
  const end = () => { if (over) return; over = true; if (voice) { speechSynthesis.cancel(); voice = null; } leave(mine); mine.remove(); if (box === mine) box = null; redrawTimers(); if (location.hash.startsWith("#open=")) history.replaceState(null, "", location.pathname + location.search); dispatchEvent(new Event("shelf-closed")); };
  mine.shut = () => { mine.close(); mine.dispatchEvent(new Event("shut")); end(); };
  mine.addEventListener("click", (e) => { if (e.target === mine) mine.shut(); });
  mine.addEventListener("cancel", (e) => { if (e.target === mine && e.cancelable) { e.preventDefault(); mine.shut(); } });
  mine.addEventListener("close", end);
  mine.tabIndex = -1; document.body.append(mine); fill(body, foot); mine.showModal(); mine.focus(); redrawTimers();
  if (!calm()) mine.animate([{ transform: "translateY(26px) scale(.985)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
  return mine;
}
function rename(s, x, done) {
  const name = s.querySelector(".s-name h2"), pen = s.querySelector(".pen"), box = h("input.name", { value: x.title, maxLength: 120, "aria-label": "Its name" });
  let over = false;
  const end = (keep) => { if (over) return; over = true; const v = box.value.replace(/\s+/g, " ").trim(); if (keep && v && v !== x.title) done(v); name.textContent = x.title; box.replaceWith(name); pen.hidden = false; };
  box.addEventListener("keydown", (e) => { if (e.key === "Enter") end(true); else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); } });
  box.addEventListener("blur", () => end(true));
  name.replaceWith(box); pen.hidden = true; box.focus(); box.select();
}
const SITES = { ChatGPT: (id) => (/^[0-9a-f-]{30,}$/i.test(id) ? `https://chatgpt.com/c/${id}` : null), Claude: (id) => (/^[0-9a-f-]{30,}$/i.test(id) ? `https://claude.ai/chat/${id}` : null) };
/** Open a thing from the shelf; its earlier versions are one press away. own: { rename(name), remove() } for a thing on the
 * person's shelf; keep: { press() -> does it stay, see() } for one that is not on it yet (see: pressed once it is);
 * week: where a plan goes from here (weekBtn above) */
let showing = null;
export function open(x, { redraw, icon: ic, at = 0, own, keep, goOn, week: to } = {}) {
  week = to || null;
  const all = [x, ...(x.older || [])], y = at ? { ...all[at], older: undefined } : x, chatId = String(x.id).split("|")[1], url = SITES[x.app] && SITES[x.app](chatId);
  const go = (k) => open(x, { redraw, icon: ic, at: k, own, keep, week: to });
  const versions = all.length > 1 ? h("div.vers", h("button", { type: "button", icon: "left", "aria-label": "Older", disabled: at === all.length - 1, onclick: () => go(at + 1) }), h("span", at ? `Version ${all.length - at} of ${all.length}` : `Latest of ${all.length}`), h("button", { type: "button", icon: "right", "aria-label": "Newer", disabled: !at, onclick: () => go(at - 1) })) : null;
  const from = [`${x.app === "Pasted" ? "Pasted on" : `From ${x.app},`} ${day(y.t, { year: "numeric" })}. `, url ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, "Open the chat") : x.chat && x.chat !== x.title ? `Chat: ${x.chat}` : ""];
  showing = x.id;
  const s = sheet({ title: y.title, from, icon: ic, extra: versions }, (body, foot) => VIEW[faceOf(y)](y, body, foot, redraw));
  s.classList.add(`v-${faceOf(y)}`);
  if (own && !at) {
    s.querySelector(".s-name h2").after(h("button.pen", { type: "button", icon: "pen", "aria-label": "Rename", title: "Rename", onclick: () => rename(s, x, own.rename) }));
    s.querySelector(":scope > .s-foot").append(h("button.b.off", { type: "button", icon: "bin", onclick: () => { s.shut(); own.remove(); } }, "Take off the shelf"));
  } else if (keep && !at) {
    const b = h("button.b.keep", { type: "button", icon: "keep", onclick: async () => { if (b.classList.contains("on")) { if (keep.see) keep.see(); return; } b.disabled = true; const ok = await keep.press(); b.disabled = false; if (ok) { b.classList.add("on"); b.replaceChildren(icon("tick"), "On my shelf"); } } }, "Keep on my shelf");
    s.querySelector(":scope > .s-foot").append(b);
  }
  if (goOn && stood.has(x.id)) s.querySelector(":scope > .s-body").goOn();
  return s;
}
/** The thing without its dialog, working, to stand in a page (the website's home page) */
export function inside(x) { const body = h("div.s-body"), foot = h("div.s-foot"); VIEW[faceOf(x)](x, body, foot, () => {}); return { body, foot }; }
export { NAMES, svg };
