// RAMen Shelf: which kind a thing is, and any thing as marked text. Nothing here needs a page, so the shelf's pages use
// it, RAMen for Chrome's background does, and RAMen's own server, when an AI app asks for a thing by its name.

import { pageOf } from "./tools.js";

/** code that is a page of its own can be opened and used, so it stands with the games and pages */
export const kindOf = (x) => { if (x.kind !== "code") return x.kind; if (x.page === undefined) x.page = !!pageOf(x.files); return x.page ? "page" : "code"; };
export const NAMES = { recipe: "Recipe", trip: "Trip", plan: "Plan", "study plan": "Study plan", "meal plan": "Meal plan", table: "Table", page: "Page", checklist: "Checklist", "how-to": "How-to", workout: "Workout", email: "Email", "cover letter": "Cover letter", letter: "Letter", message: "Message", quiz: "Quiz", story: "Story", poem: "Poem", song: "Song", script: "Script", essay: "Text", resume: "Resume", rewrite: "Rewrite", summary: "Summary", translation: "Translation", "names and ideas": "Ideas", "social post": "Posts", "image prompt": "Image prompt", picture: "Picture", code: "Code", command: "Command" };
const AS = { trip: "days", plan: "days", "study plan": "days", "meal plan": "days", email: "mail", "cover letter": "mail", letter: "mail", story: "book", poem: "book", song: "book", script: "book", essay: "text", resume: "text", rewrite: "text", summary: "text", translation: "text", "names and ideas": "ideas", "social post": "message", "image prompt": "art", command: "code" };
/** How it is shown: kinds that look and work alike share one face */
export const faceOf = (x) => { const k = kindOf(x); return AS[k] || k; };

const lines = (list) => list.filter(Boolean).join("\n");
const daysMd = (x) => x.days.map((d) => lines([d.name && `## ${d.name}`, ...d.lines.map((l) => (l.head ? `**${l.text}**` : `- ${l.time ? `**${l.time}:** ` : ""}${l.text}${l.sets ? `: ${l.sets} x ${l.reps || ""}${l.rest ? `, rest ${l.rest} sec` : ""}` : ""}`))])).join("\n\n") + (x.notes && x.notes.length ? `\n\n${x.notes.map((n) => (n.head ? `## ${n.head}` : `- ${n.text}`)).join("\n")}` : "");
export const tableMd = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${head.map((_, k) => r[k] ?? "").join(" | ")} |`)].join("\n");
/** Any thing as marked text: what Copy, Word and Print use, and what an AI app gets when the person asks it for the thing */
export function mdOfThing(x) {
  switch (faceOf(x)) {
    case "recipe": return lines([x.serves && `Serves ${x.serves}${x.time ? `, ${x.time}` : ""}`, "", "## Ingredients", ...x.ingredients.map((i) => `- ${i}`), "", x.steps.length && "## Steps", ...x.steps.map((s, i) => `${i + 1}. ${s}`)]);
    case "days": case "workout": return daysMd(x);
    case "table": return tableMd(x.head, x.rows);
    case "checklist": { let g; return x.items.map((i) => `${i.group !== g ? `${(g = i.group) ? `\n## ${i.group}\n` : ""}` : ""}- [${i.done ? "x" : " "}] ${i.text}`).join("\n"); }
    case "how-to": return x.steps.map((s, i) => `${i + 1}. **${s.text}**${s.more.map((m) => (m.code ? `\n\`\`\`\n${m.code}\n\`\`\`` : `\n   ${m}`)).join("")}`).join("\n");
    case "mail": return lines([x.subject && `**Subject:** ${x.subject}`, x.subject && "", x.body]);
    case "quiz": return x.questions.map((q, i) => lines([`${i + 1}. **${q.q}**`, ...q.options.map((o, k) => `   ${"ABCDEFGH"[k]}. ${o}`), q.answer != null ? `   Answer: ${"ABCDEFGH"[q.answer]}` : q.a && `   ${q.a}`])).join("\n\n");
    case "ideas": return x.items.map((i, k) => `${k + 1}. ${i.text}${i.note ? `: ${i.note}` : ""}`).join("\n");
    case "code": case "page": return x.files.map((f) => `${f.name ? `**${f.name}**\n` : ""}\`\`\`${f.lang}\n${f.text}\n\`\`\``).join("\n\n");
    default: return x.text || x.body || "";
  }
}
