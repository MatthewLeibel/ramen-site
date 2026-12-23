// RAMen Shelf: an answer pasted by hand becomes the thing it is. The same rules as for whole chats (things.js), with
// two more chances for text that lost its marks on the way (a table from a spreadsheet, steps, a bare list, a web page).

import { thingsIn, blocks, flat } from "./things.js";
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
/** Text (and what the clipboard holds as HTML) -> the things in it */
export function fromPaste(text, html, now = Date.now()) {
  const page = pageIn(text), marked = /^\s*(?:#{1,6}\s|\|.+\|\s*$|```)/m.test(text) || /\*\*[^*\n]+\*\*/.test(text), rich = html && /<(?:table|ul|ol|h[1-6]|pre|strong|b)\b/i.test(html);
  let md = !marked && rich ? mdOf(html) : text.replace(/\r/g, "");
  if (!marked && !rich) { const rows = md.split("\n").filter((l) => l.trim()).map((l) => l.split("\t")); if (rows.length > 2 && rows[0].length > 1 && rows.every((r) => r.length === rows[0].length)) md = [rows[0], rows[0].map(() => "---"), ...rows.slice(1)].map((r) => `| ${r.join(" | ")} |`).join("\n"); }
  let got = page ? [page] : thingsIn("", md, "", true);
  if (!got.length) {
    const items = blocks(md).filter((b) => b.type === "item" && !b.deep), nums = items.filter((b) => b.n).length;
    if (nums >= 3) got = thingsIn("how to do it, step by step", md, "", true).filter((x) => x.kind === "how-to");
    if (!got.length && items.length >= 3) got = thingsIn("a checklist", md, "", true).filter((x) => x.kind === "checklist");
    if (!got.length && md.trim().length > 60) got = [{ kind: "essay", text: md.trim() }];          // a few words are no thing yet
  }
  const t = Math.floor(now / 1000);
  return got.map((x, k) => ({ ...x, app: "Pasted", chat: "", t, ask: "", title: nameOf(x, md), id: `Pasted|${t}-${Math.random().toString(36).slice(2, 7)}|${k}` }));
}
