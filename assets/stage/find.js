// Help: type what you see, and only the answers about it stay. It looks through the words on this page; nothing typed is sent.
const box = document.querySelector(".find input"), list = [...document.querySelectorAll(".topics details")], none = document.querySelector(".topics .none");
const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'"“”]/g, "");
// words people type that the answers say in another way
const ALSO = { login: "sign in", log: "sign", signin: "sign", password: "key", licence: "license", code: "key", cancel: "portal", subscription: "plan", billing: "portal", payment: "portal", invoice: "portal", money: "refund", forgot: "find", forgets: "find", forgotten: "find", lost: "find", missing: "find", remember: "find", remembers: "find", slow: "long", gemini: "connect", offline: "offline", server: "status", error: "connect", failed: "connect", full: "limits", limit: "limits", phone: "phone", unlink: "disconnect", remove: "delete", privacy: "delete", board: "bowl", calendar: "bowl", briefing: "bowl", tools: "tools" };
const SKIP = new Set("a an and are as at be but by can cant did do does doesnt dont for from get has have how i im in is it its me my not of on or ramen says so that the this to was what when where which why will with wont you your".split(" "));
const texts = list.map((d) => ({ d, head: ` ${plain(d.querySelector("summary").textContent)}`, all: ` ${plain(d.textContent).replace(/[^a-z0-9]+/g, " ")} ` }));
const has = (t, w) => t.includes(` ${w}`);
function look() {
  const words = plain(box.value).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !SKIP.has(w));
  const scores = texts.map((t) => words.reduce((n, w) => n + (has(t.head, w) ? 3 : has(t.all, w) ? 2 : ALSO[w] && has(t.all, ALSO[w]) ? 1 : 0), 0));
  const hits = texts.map((t) => words.filter((w) => has(t.all, w) || has(t.head, w) || (ALSO[w] && has(t.all, ALSO[w]))).length), most = Math.max(0, ...hits), top = Math.max(0, ...scores);
  let shown = 0; texts.forEach((t, i) => { const on = !words.length || (most && hits[i] === most); t.d.hidden = !on; if (on) shown++; });
  if (words.length) texts.forEach((t, i) => { if (!t.d.hidden) t.d.open = shown <= 2 || scores[i] === top && scores.filter((s) => s === top).length === 1; }); else for (const t of texts) t.d.open = false;
  none.hidden = shown > 0; light(words);
}
// marks the words where the browser can do it without touching the page
function light(words) {
  if (!window.Highlight || !CSS.highlights) return; CSS.highlights.delete("found"); if (!words.length) return; const spots = [];
  for (const { d } of texts) { if (d.hidden) continue; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = n.data.toLowerCase(); for (const q of words) for (let i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + q.length)) { if (i && /[a-z0-9]/.test(t[i - 1])) continue; const r = new Range(); r.setStart(n, i); r.setEnd(n, i + q.length); spots.push(r); } } }
  CSS.highlights.set("found", new Highlight(...spots));
}
box.addEventListener("input", look); if (box.value) look();
