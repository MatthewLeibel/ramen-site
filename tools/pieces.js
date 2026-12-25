// A whole chat in the box, and one more piece of it. ChatGPT keeps only the messages near the screen on its page, so Ctrl A gets a part of a long
// chat, and nothing tells. This page tells: how many messages there are, with which one it begins and with which it ends. And a second part finds its
// place by itself (../shelf/chat.js, join). Used by paper.js (Word, PDF, Google Docs) and carry.js (a chat that got too long).

import { chatIn, join, pieces, talkOf, together, written } from "../shelf/chat.js";
import { LANG, T } from "../assets/words.js";

const text = (turns, app) => written({ turns }, T("You said:"), T("{0} said:", app));
/** Is this a chat, with who said what? */
export const talks = (plain, html) => !!chatIn(plain, html);
/** What was pasted. was: the chat that is in the box already. { text } and, with one: grew (how many messages it brought), or apart (it does not touch
 *  the other: how both would look, with the new one in front and behind). null: no chat */
export function piece(plain, html, was) {
  const c = chatIn(plain, html); if (!c) return null; const old = was ? talkOf(was) : null, both = old && join(old.turns, c.turns);
  if (both) return { text: text(both.turns, old.app), grew: both.grew };
  return { text: text(c.turns, c.app), apart: old ? [text(together([...pieces(c.turns), ...pieces(old.turns)]), old.app), text(together([...pieces(old.turns), ...pieces(c.turns)]), old.app)] : null };
}
/** The first words of a message */
const begin = (t) => {
  const n = LANG === "ja" ? 16 : 34, l = t.text.split("\n").map((x) => x.replace(/^[\s#>*+_|-]+|[*_`|]+/g, "").replace(/\s+/g, " ").trim()).find((x) => /[\p{L}\p{N}]/u.test(x)) || ""; return l.length > n ? `${l.slice(0, n).replace(LANG === "ja" ? /$^/ : /\s+\S*$/, "")}…` : l;
};
const button = (name, f) => { const b = document.createElement("button"); b.type = "button"; b.className = "mk-link"; b.textContent = name; b.addEventListener("click", f); return b; };
/** What stands under the headline then, as [text, what follows it]. next: what piece() said about the last one; put: writes a text into the box; add: pastes one more piece */
export function tells(turns, next, { put, add }) {
  const list = pieces(turns), all = list.flat(), n = all.length, here = T("{0} messages, from “{1}” to “{2}”.", n, begin(all[0]), begin(all[n - 1])), more = document.createElement("span");
  if (next && next.apart) { more.append(button(T("Put it in front"), () => put(next.apart[0])), " ", button(T("Put it behind"), () => put(next.apart[1]))); return [`${here} ${T("It does not touch the chat you had here before. Does it belong to it?")}`, more]; }
  more.append(button(T("Add another part"), add)); const hole = list.length > 1 ? T("A part in the middle is missing.") : !all[0].me ? T("The beginning is missing.") : T("Is something missing?");
  return [`${next && next.grew ? `${T("Joined.")} ` : next && next.grew === 0 ? `${T("Nothing new in this part.")} ` : ""}${here} ${hole} ${T("Scroll to it in your chat, copy again, and paste it here, too. The parts join by themselves.")}`, more];
}
