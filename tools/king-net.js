// The way to the server of the breads (site/worker/king.js). 28 December 2026.
//   bake({ n, l, k, s, h }) → { id, a }        look(id) → { n, l, k, s, h, c: [[slice, who, what], …] }
//   cut(id, i, who, word) → { i, g, … }        gone(id, a)          word(): a person's own word, made here; the server keeps only its print
const AT = "https://ramen-king.matthewsleibel.workers.dev";
export const word = () => { const u = crypto.getRandomValues(new Uint8Array(24)); let s = ""; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_"); };
async function ask(path, body, again = 1, patient = 4) {
  let r; try { r = await fetch(AT + path, body ? { method: "POST", body: JSON.stringify(body) } : {}); } catch { if (again) { await new Promise((f) => setTimeout(f, 900)); return ask(path, body, again - 1, patient); } throw Object.assign(new Error("away"), { why: "away" }); }
  const x = await r.json().catch(() => ({ error: "away" }));
  if (x.error === "busy" && patient) { await new Promise((f) => setTimeout(f, 1200 + Math.random() * 3000)); return ask(path, body, again, patient - 1); }          // an office can share one address: nothing has been kept yet, so asking again is safe
  if (x.error) throw Object.assign(new Error(x.error), { why: x.error, bread: x }); return x;
}
export async function bake(x) { const a = word(); return { ...(await ask("/new", { ...x, a }, 0)), a }; }
export const look = (id) => ask(`/c/${id}`);
export const cut = (id, i, w, t) => ask(`/c/${id}/cut`, { i, w, t }, 2);          // with the same word the same slice comes back, so asking again is safe
export const gone = (id, a) => ask(`/c/${id}/gone`, { a });
