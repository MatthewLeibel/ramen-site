// RAMen Shelf: an answer pasted by hand becomes the thing it is. The same rules as for whole chats (things.js), with
// two more chances for text that lost its marks on the way (a table from a spreadsheet, steps, a bare list, a web page).

import { thingsIn, blocks, flat, ING, METHOD, QTY } from "./things.js";
import { mdOf } from "./tools.js";

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 2).replace(/\s+\S*$/, "")}…` : s);
const and = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const TALK = /^(?:sure|here(?:'s|’s| is| are)|of course|absolutely|great|certainly|okay|ok|yes|no problem|got it)\b/i, PART = /^(?:ingredients?|instructions?|directions?|steps?|method|notes?|tips?|overview|summary|day \d+|week \d+)\b/i;
/** The first line of its own that says something */
const first = (md) => cut((md.split("\n").map((s) => flat(s.replace(/^#{1,6}\s+|^\s*(?:[-*•]|\d+[.)])\s+/g, ""))).find((s) => s && !/^[|`<]|^[\s|:-]+$/.test(s) && !TALK.test(s)) || "Pasted").replace(/[:.]$/, ""), 64);
const WEEK = /^(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/i;

function nameOf(x, md) {
  if (x.title && !/^(?:how to do it|do it, step by step|a? ?checklist|next)\b/i.test(x.title)) return x.title;
  const head = (md.match(/^\s*#{1,6}\s+.+$/gm) || []).map((l) => flat(l.replace(/^\s*#+\s+/, ""))).find((l) => l && !PART.test(l) && !WEEK.test(l));
  if (head) return cut(head.replace(/[:.]$/, ""), 64);
  if (x.kind === "table") { const h = x.head.map((s) => s.trim()).filter(Boolean); return cap(cut(h.length > 3 ? `${h.slice(0, 3).join(", ")} and ${h.length - 3} more` : and(h), 60)) || "Table"; }
  if (x.items && x.items.length) { const h = x.items.slice(0, 3).map((i) => cut(i.text.split(/[:,(]| [-–] /)[0].trim(), 22)); return cap(x.items.length > 3 ? `${h.join(", ")} and ${x.items.length - 3} more` : and(h)); }
  if (x.days) return x.kind === "workout" ? "Workout" : x.days.length > 1 ? (WEEK.test(x.days[0].name) ? "The week" : `${x.days.length}-${/^week/i.test(x.days[0].name) ? "week" : "day"} plan`) : "Plan for the day";
  if (x.questions) return `${x.questions.length} questions`;
  return first(md);
}
/** A web page pasted as it is */
function pageIn(text) {
  const t = text.trim().replace(/^```\w*\n|\n```$/g, "");
  if (!/^(?:<!--[\s\S]*?-->\s*)?(?:<!doctype html|<html[\s>])/i.test(t)) return null;
  const name = /<title[^>]*>([^<]{2,90})<\/title>/i.exec(t) || /<h1[^>]*>([\s\S]{2,120}?)<\/h1>/i.exec(t);
  return { kind: "code", lang: "html", lines: t.split("\n").length, files: [{ lang: "html", name: "", text: t }], title: cut(name ? flat(name[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ")) : "A page", 64) };
}
// ------------------------------------------------ text that lost its marks: copied in a phone's app, sent on in a messenger
const LI = /^\s*(?:[-*•·▪◦–‣○●]|\d{1,3}[.)、])\s+\S/, AFTER = /^(?:(?:chef['’]s |cooking |helpful |pro |quick |extra |optional |some )?(?:notes?|tips?|variations?|storage|storing|nutrition(?:al)?|serving|serve with|substitut\w+|enjoy|why |equipment|optional|additional|make[- ]ahead|leftovers?|prep(?:aration)? time|cook(?:ing)? time|total time|let me know|feel free|would you like|if you(?:['’]d)? (?:like|want)))\b/i;
const FOR = /^(?:for (?:the|serving|garnish\w*)|(?:the )?(?:sauce|toppings?|dough|filling|marinade|garnish|dressing|crust|glaze|frosting|icing|batter|broth|spice mix)s?)\b/i;
const FIELD = /^(?:subject|asunto|betreff|objet|oggetto|to|from|cc|date|re|dear|hi|hello|serves|servings?|yields?|makes|time|(?:prep|cook|total|bake)\w* time|difficulty|duration)\b|^[^:：]{2,24}[:：]\s*[\d~]/i;
/** A line that stands over the ones below it: short, no full stop, not itself a line of a list, no "Serves: 4" */
const over = (l, name) => { const s = l.trim(); return s.length > 1 && s.length <= (name ? 100 : 70) && s.split(/\s+/).length <= (name ? 14 : 10) && !LI.test(l) && !/[.!?,;…]["”'’)]*$/.test(s) && (name ? !FIELD.test(s) : !/^[^:：]{2,24}[:：]\s*\S/.test(s)) && /\p{L}/u.test(s) && !TALK.test(s); };
/** The marks an answer had before somebody copied it as plain words: a heading over each list, dashes before the
 * ingredients and numbers before the steps when even those are gone. */
export function remark(md) {
  const L = md.split("\n"), out = [], next = (i) => { let j = i + 1; while (j < L.length && !L[j].trim()) j++; return L[j] || ""; };
  let part = null, n = 0, begun = false;
  for (let i = 0; i < L.length; i++) {
    const l = L[i], s = l.trim(), bare = s.replace(/[:：]$/, "").trim();
    if (!s) { out.push(l); continue; }
    if (!LI.test(l) && bare.length <= 48 && (ING.test(bare) || METHOD.test(bare)) && !QTY.test(` ${bare}`) && !/[.!?]$/.test(bare)) {
      part = ING.test(bare) ? "ing" : "do"; n = 0; begun = true; out.push("", `## ${bare}`);
      continue;
    }
    if (part && !LI.test(l) && (AFTER.test(s) && s.length <= 60 || (part === "ing" && FOR.test(s) && !QTY.test(` ${s}`)))) {
      if (part === "ing" && FOR.test(s)) out.push(`**${bare}**`); else { part = null; out.push("", over(bare) ? `## ${bare}` : s); }
      continue;
    }
    if (part && !LI.test(l)) {
      // a heading of its own ends the list, a line of it goes on
      if (over(bare) && LI.test(next(i)) && !(part === "ing" && QTY.test(` ${s}`))) out.push(`**${bare}**`);
      else out.push(part === "ing" ? `- ${s}` : `${++n}. ${s}`);
      continue;
    }
    if (!begun && over(bare, true)) { begun = true; if (next(i)) { out.push(`# ${bare}`); continue; } }
    begun = true;
    out.push(over(bare) && LI.test(next(i)) ? `## ${bare}` : l);
  }
  return out.join("\n");
}
/** The things in it. Nobody's question comes with a paste, so what its first lines say it is (a trip, a workout, a week of
 * meals, a routine) counts as the question. */
const PLANS = new Set(["trip", "plan", "workout", "meal plan", "study plan"]);
function read(md) {
  const got = thingsIn("", md, "", true), says = md.split("\n").map((s) => flat(s.replace(/^\s*#{1,6}\s+/, ""))).filter(Boolean).slice(0, 3).join(" ").slice(0, 320);
  if (got.length && !got.some((x) => PLANS.has(x.kind))) return got;
  const plan = thingsIn(says, md, "", true).find((x) => PLANS.has(x.kind));
  return plan ? [{ ...plan, title: (got.find((x) => PLANS.has(x.kind)) || {}).title || "" }, ...got.filter((x) => !PLANS.has(x.kind))] : got;
}
/** Text (and what the clipboard holds as HTML) -> the things in it */
export function fromPaste(text, html, now = Date.now()) {
  const page = pageIn(text), marked = /^\s*(?:#{1,6}\s|\|.+\|\s*$|```)/m.test(text) || /\*\*[^*\n]+\*\*/.test(text), rich = html && /<(?:table|ul|ol|h[1-6]|pre|strong|b)\b/i.test(html);
  let md = !marked && rich ? mdOf(html) : text.replace(/\r/g, "");
  if (!marked && !rich) {
    const rows = md.split("\n").filter((l) => l.trim()).map((l) => l.split("\t")), sheet = rows.length > 2 && rows[0].length > 1 && rows.every((r) => r.length === rows[0].length && !LI.test(r.join("\t")));
    if (sheet) md = [rows[0], rows[0].map(() => "---"), ...rows.slice(1)].map((r) => `| ${r.join(" | ")} |`).join("\n");
    else if (!thingsIn("", md, "", true).some((x) => x.kind === "email" || x.kind === "quiz")) md = remark(md);      // those two read well as they are
  }
  let got = page ? [page] : read(md);
  if (!got.length) {
    const items = blocks(md).filter((b) => b.type === "item" && !b.deep), nums = items.filter((b) => b.n).length;
    if (nums >= 3) got = thingsIn("how to do it, step by step", md, "", true).filter((x) => x.kind === "how-to");
    if (!got.length && items.length >= 3 && items.reduce((n, b) => n + b.text.length, 0) / items.length < 110) {      // a short list is a list, too
      let group = null; const list = [];
      for (const b of blocks(md)) { if (b.type === "head" && b.level > 1) group = b.text; else if (b.type === "item") list.push({ text: flat(b.text), done: false, group }); }
      got = [{ kind: "checklist", sure: "words", items: list }];
    }
    if (!got.length && md.trim().length > 60) got = [{ kind: "essay", text: (marked || rich ? md : text.replace(/\r/g, "")).trim() }];          // a few words are no thing yet
  }
  const t = Math.floor(now / 1000);
  return got.map((x, k) => ({ ...x, app: "Pasted", chat: "", t, ask: "", title: nameOf(x, md), id: `Pasted|${t}-${Math.random().toString(36).slice(2, 7)}|${k}` }));
}
