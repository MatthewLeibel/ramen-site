// RAMen Shelf, the website's page: the shelf itself (cabinet.js) with Sam's things on it until the person brings in their
// own, what each kind of thing does, and the year in one picture. Everything runs here in the browser.

import { $, h, icon, plural } from "./ui.js";
import { SHELVES } from "./faces.js";
import { cabinet } from "./cabinet.js";
import { sam, YEAR, MADE } from "./sam.js";
import { picture } from "./recap.js";
import { carry } from "./carry.js";
import * as store from "./store.js";

/** On in RAMen (Pro), with everything that is on this page's shelf */
const along = () => carry(async () => ({ rows: await store.rows(), chats: await store.get("chats"), raw: await store.get("raw") }));
export const shelf = cabinet($("#shelf .wrap"), {
  about: (n, chats) => [`${chats ? `Found in ${plural(chats, "chat")}, and kept` : "Kept"} in this browser only. `, h("button.link", { type: "button", onclick: along }, "Have it on every device")],
  sample: sam(() => ["Press anything. ", h("span.shine", "It works.")],
    "This is the shelf of Sam, a baker who asks ChatGPT, Claude and Gemini for everything. Cook the lemon cake, play Ella's game, put Lisbon in a calendar."),
});

const DOES = [["recipes", "Recipes", "Cook for two or for twenty, in cups or grams. One shopping list for all of them."], ["trips", "Trips and plans", "Pick the first day and the whole plan is in your calendar. Every stop opens on a map."], ["tables", "Tables", "Sort them, add them up, see the chart. Open them in Excel or Sheets."], ["pages", "Games and pages", "They run right there, on the shelf."],
  ["emails", "Emails", "Fill in the blanks once and send it from your own mail."], ["workouts", "Workouts", "Tick your sets, rest on the clock. Your weights are there next time."], ["quizzes", "Quizzes", "Take them, then practice only what you missed."], ["writing", "Writing", "Read it like a book, or have it read to you. Take it to Word."]];
$("#does-list").replaceChildren(...DOES.map(([id, name, text]) => h("div", icon(SHELVES.find((s) => s.id === id).icon), h("h3", name), h("p", text))));
// someone with things on their shelf takes them along into the trial
const trial = $("#trial"); if (trial) trial.addEventListener("click", (e) => { if (shelf.st.mine.length) { e.preventDefault(); along(); } });
const share = $("#share-card"); if (share) picture(share, YEAR, MADE);
globalThis.ramenShelf = shelf;          // for the page's tests
