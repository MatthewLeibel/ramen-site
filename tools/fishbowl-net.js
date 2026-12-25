// The locks of a New Year's fishbowl, and the way to its server (site/worker/fishbowl.js). 25 December 2026.
// Who makes a bowl gets a pair of keys, made in the browser: the open one goes to the server, the secret one stays (and is the private link).
// A friend's wish is locked with the open one, so on the server nobody can read it: not we, not anybody who gets at the storage.
//   newBowl(name, opens, lang) → { id, key }      look(id) → { n, o, c, k, p, now }      leave(bowl, { from, text, k }) → { c }
//   mine(id, key) → { n, o, c, now, wishes: [{ i, k, at, from, text? }] }                out(id, key, i)      empty(id, key)
// Used: P-256 ECDH, SHA-256 and AES-GCM, all built into the browser. A new half key for every wish, so no two are locked alike.
const AT = "https://ramen-fishbowl.matthewsleibel.workers.dev", C = globalThis.crypto?.subtle, EC = { name: "ECDH", namedCurve: "P-256" };
export const able = () => Boolean(C);
export const b64 = (u) => { let s = ""; for (const b of new Uint8Array(u)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const raw = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const half = async (k) => { const j = await C.exportKey("jwk", k); return j.x + j.y; }, jwk = (p) => ({ kty: "EC", crv: "P-256", x: p.slice(0, 43), y: p.slice(43), ext: true });
const text8 = (s) => new TextEncoder().encode(s);

/** the lock both sides come to: the friend with a half key of the moment, the maker with the secret key */
async function lockOf(secret, open, e, p) {
  const bits = new Uint8Array(await C.deriveBits({ name: "ECDH", public: open }, secret, 256)), all = new Uint8Array(32 + 172 + 13); all.set(text8("ramen-fishbowl")  .slice(0, 13)); all.set(bits, 13); all.set(text8(e + p), 45);
  return C.importKey("raw", await C.digest("SHA-256", all), "AES-GCM", false, ["encrypt", "decrypt"]);
}
const iv = (n) => { const u = new Uint8Array(12); u[11] = n; return u; };                         // 1: who it is from, 2: what it says; the key is used for this one wish only

export async function lock(p, from, text) {
  const pair = await C.generateKey(EC, true, ["deriveBits"]), e = await half(pair.publicKey), k = await lockOf(pair.privateKey, await C.importKey("jwk", jwk(p), EC, true, []), e, p);
  const put = async (n, t) => b64(await C.encrypt({ name: "AES-GCM", iv: iv(n) }, k, text8(t))); return { e, w: await put(1, from), m: await put(2, text) };
}
export async function unlock(key, p, x) {
  const k = await lockOf(await C.importKey("jwk", { ...jwk(p), d: key }, EC, false, ["deriveBits"]), await C.importKey("jwk", jwk(x.e), EC, true, []), x.e, p);
  const take = async (n, s) => new TextDecoder().decode(await C.decrypt({ name: "AES-GCM", iv: iv(n) }, k, raw(s))); return { from: await take(1, x.w), text: x.m === undefined ? undefined : await take(2, x.m) };
}
/** the word that shows the server who made the bowl, made from the key; what it keeps is only the print of this word */
export const wordOf = async (key) => b64(await C.digest("SHA-256", text8(`ramen-fishbowl word ${key}`)));

async function ask(path, body, again = 1, patient = 4) {
  let r; try { r = await fetch(AT + path, body ? { method: "POST", body: JSON.stringify(body) } : {}); } catch (e) { if (again) { await new Promise((f) => setTimeout(f, 900)); return ask(path, body, again - 1, patient); } throw Object.assign(new Error("away"), { why: "away" }); }
  const x = await r.json().catch(() => ({ error: "away" })); if (x.now) shift = x.now - Date.now();
  if (x.error === "busy" && patient) { await new Promise((f) => setTimeout(f, 1200 + Math.random() * 3000)); return ask(path, body, again, patient - 1); }      // a whole town can share one address on its phones: at midnight they all ask at once. Nothing has been kept yet, so asking again is safe
  if (x.error) throw Object.assign(new Error(x.error), { why: x.error, bowl: x }); return x;
}
let shift = 0; export const now = () => Date.now() + shift;                                      // the server's clock counts: some phones are wrong by hours

export async function newBowl(n, o, l) {
  const pair = await C.generateKey(EC, true, ["deriveBits"]), key = (await C.exportKey("jwk", pair.privateKey)).d, p = await half(pair.publicKey), a = b64(await C.digest("SHA-256", text8(await wordOf(key))));
  const { id } = await ask("/new", { n, o, l, p, a }, 0); return { id, key };
}
export const look = (id) => ask(`/b/${id}`);
export const leave = async (id, p, { from, text, k }) => ask(`/b/${id}/wish`, { k, ...(await lock(p, from, text)) }, 0);
export async function mine(id, key) {
  const x = await ask(`/b/${id}/mine`, { a: await wordOf(key) }), wishes = [];
  for (const w of x.w) { let t = null; try { t = await unlock(key, x.p, w); } catch { /* somebody sent something that isn't locked right: leave it out */ } if (t) wishes.push({ i: w.i, k: w.k, at: w.at, ...t }); }
  return { ...x, w: undefined, wishes };
}
export const out = async (id, key, i) => ask(`/b/${id}/out`, { a: await wordOf(key), i });
export const empty = async (id, key) => ask(`/b/${id}/empty`, { a: await wordOf(key) });
