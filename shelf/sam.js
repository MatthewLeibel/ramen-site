// RAMen Shelf: the shelf of Sam, a photographer with a six-year-old (made up, and so is everything on it). The website's page, RAMen for Chrome and
// the RAMen app show it while the person's own is still empty: every kind of thing is on it, and every one of them works.
import { shelfOf } from "./things.js";
import { SHELVES } from "./faces.js";
import { CHATS, YEAR } from "./sample.js";

export { YEAR };
// Sam's year is told in the numbers of a whole year of chats, not of the 32 on this shelf
export const MADE = [["emails", 148], ["writing", 131], ["tables", 96], ["lists", 74], ["code", 61], ["recipes", 58], ["trips", 23], ["quizzes", 12]].map(([id, n]) => ({ ...SHELVES.find((s) => s.id === id), n }));
/** For cabinet(): title() -> what stands over it, about: the line under that */
export const sam = (title, about) => ({ things: CHATS.flatMap(shelfOf), year: YEAR, made: MADE, tab: "Sam's shelf", name: "Sam's", title, about });
