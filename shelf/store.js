// RAMen Shelf: where the things are kept in this browser (its own database, one row for each thing). The website's page,
// the RAMen app and RAMen for Chrome (its pages and its background) all use this file. A thing taken off the shelf leaves
// a small mark behind, so it stays off when the same chats come in again and on the other devices too.
// A row: the thing itself, u (when it last changed, ms), gone (taken off), and d: 1 not sent to the person's RAMen yet,
// 0 it is there, 2 it is too big for it and stays in this browser.

const NAME = "ramen-shelf";
let opening = null;
function base() {
  if (!opening) {
    opening = new Promise((ok, no) => {
      const r = indexedDB.open(NAME, 2);
      r.onupgradeneeded = (e) => {
        const db = r.result, t = r.transaction;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
        const rows = db.createObjectStore("things", { keyPath: "id" });
        rows.createIndex("d", "d");
        // the first version kept the whole shelf in one piece
        if (e.oldVersion === 1) { const kv = t.objectStore("kv"), q = kv.get("mine"); q.onsuccess = () => { const m = q.result; if (!m) return; for (const x of m.things || []) rows.put({ ...x, u: Date.now(), d: 1 }); for (const id of m.gone || []) rows.put({ id, gone: 1, u: Date.now(), d: 1 }); kv.put(m.raw || {}, "raw"); kv.put(m.chats || 0, "chats"); kv.delete("mine"); }; }
      };
      r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); opening = null; }; db.onclose = () => { opening = null; }; ok(db); };
      r.onerror = () => no(r.error);
      r.onblocked = () => no(new Error("Close the other tabs with your shelf, then try again."));
    });
    opening.catch(() => { opening = null; });
  }
  return opening;
}
/** One piece of work on the database: fn gets the two stores; what it returns (a request, or a box { value }) comes back */
async function work(mode, fn) {
  const db = await base();
  return new Promise((ok, no) => {
    const t = db.transaction(["things", "kv"], mode), out = fn(t.objectStore("things"), t.objectStore("kv"));
    t.oncomplete = () => ok(out instanceof IDBRequest ? out.result : out && out.value);
    t.onerror = t.onabort = () => no(t.error || new Error("This browser would not keep it."));
  });
}
/** Every row in turn: fn gets it and its cursor */
const each = (s, fn) => { const q = s.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return; fn(c.value, c); c.continue(); }; };
const byNew = (a, b) => (b.t || 0) - (a.t || 0);
/** thumb is an address that lasts as long as the page, words and page are worked out again when needed */
const bare = ({ words, thumb, page, alone, ...x }) => x;
/** When a row changes now: always after its last change, also on a computer whose clock is behind */
const after = (was, now = Date.now()) => Math.max(now, ((was && was.u) || 0) + 1);

/** Everything on the shelf, the newest first */
export const all = async () => (await work("readonly", (s) => s.getAll())).filter((x) => !x.gone && x.kind !== "~").sort(byNew);
/** What belongs to no single thing (the shopping list, the person's name for letters): rows of their own, so they go
 * where the shelf goes */
export const mark = (id, v) => work("readwrite", (s) => { const q = s.get(`~${id}`); q.onsuccess = () => s.put({ id: `~${id}`, kind: "~", mine: v, u: after(q.result), d: 1 }); });
export const marks = async () => Object.fromEntries((await work("readonly", (s) => s.getAll(IDBKeyRange.bound("~", "~\uffff")))).filter((x) => !x.gone).map((x) => [x.id.slice(1), x.mine]));
export const row = (id) => work("readonly", (s) => s.get(id));
/** Which of these are on the shelf */
export async function has(ids) {
  const box = { value: {} };
  await work("readonly", (s) => { for (const id of ids) { const r = s.get(id); r.onsuccess = () => { box.value[id] = !!(r.result && !r.result.gone); }; } });
  return box.value;
}
/** What came in from the same chat before (oldest first), so a new version of a thing can take the old one's place */
export const ofChat = async (app, chatId) => (await work("readonly", (s) => s.getAll(IDBKeyRange.bound(`${app}|${chatId}|`, `${app}|${chatId}|\uffff`)))).filter((x) => !x.gone).sort((a, b) => (a.turn || 0) - (b.turn || 0) || (a.t || 0) - (b.t || 0));

/** Things that came in (from chats, an answer, a paste). One already there keeps the name and the ticks the person gave it;
 * one they took off stays off, unless again says they asked for it by hand. over: the ids whose place a new version took.
 * -> { added: [the things that are new], same: how many were there already, off: how many stay off } */
export async function put(list, { again = false, over = [], now = Date.now() } = {}) {
  const box = { value: { added: [], same: 0, off: 0 } };
  await work("readwrite", (s) => {
    for (const x of list) {
      const q = s.get(x.id);
      q.onsuccess = () => {
        const was = q.result, out = box.value;
        if (was && was.gone && !again) { out.off++; return; }
        const y = { ...bare(x), u: after(was, now), d: 1 };
        if (was && !was.gone) {
          if (was.named) { y.title = was.title; y.named = true; }
          if (was.mine) y.mine = was.mine;
          if (was.t && (!y.t || was.t < y.t)) y.t = was.t;
          if ((was.older || []).length > (y.older || []).length) y.older = was.older;
          const same = (a) => JSON.stringify([a.title, a.t, a.chat, a.older ? a.older.length : 0, a.blob ? 1 : 0]);
          if (same(was) === same(y)) { out.same++; return; }
          out.same++;
        } else out.added.push(y);
        s.put(y);
      };
    }
    for (const id of over) { const q = s.get(id); q.onsuccess = () => { if (q.result && !q.result.gone) s.put({ id, gone: 1, u: after(q.result, now), d: 1 }); }; }
  });
  return box.value;
}
/** A change to one thing on the shelf (its name, what the person did with it). -> the row, or null when it is not there */
export async function change(id, patch) {
  const box = { value: null };
  await work("readwrite", (s) => { const q = s.get(id); q.onsuccess = () => { if (q.result && !q.result.gone) s.put((box.value = { ...q.result, ...patch, u: after(q.result), d: 1 })); }; });
  return box.value;
}
/** Taken off the shelf. -> the rows as they were, for Undo (back puts them there again) */
export async function off(ids) {
  const box = { value: [] };
  await work("readwrite", (s) => { for (const id of ids) { const q = s.get(id); q.onsuccess = () => { if (q.result && !q.result.gone) { box.value.push(q.result); s.put({ id, gone: 1, u: after(q.result), d: 1 }); } }; } });
  return box.value;
}
export const back = (rows) => work("readwrite", (s) => { for (const x of rows) { const q = s.get(x.id); q.onsuccess = () => s.put({ ...x, u: after(q.result), d: 1 }); } });

export const get = (k) => work("readonly", (_, kv) => kv.get(k));
export const set = (k, v) => work("readwrite", (_, kv) => { kv.put(v, k); });

// ------------------------------------------------------------ the person's RAMen (Pro): what to send, what came back
// (sync.js uses these)
/** Rows that changed here and were not sent yet, at most n of them and about max characters. A picture stays here. */
export async function unsent(n = 200, max = 900000) {
  const box = { value: [] }; let size = 0;
  await work("readonly", (s) => { const q = s.index("d").openCursor(IDBKeyRange.only(1)); q.onsuccess = () => { const c = q.result; if (!c || box.value.length >= n || size > max) return; const { d, blob, ...x } = c.value; if (!blob) { size += JSON.stringify(x).length; box.value.push(x); } c.continue(); }; });
  return box.value;
}
/** These went through, as they were when they were sent (one changed since then is sent again). refused: the ids it could
 * not take: they stay in this browser. now: RAMen's clock; this computer's may be ahead, and then its changes would win
 * over later ones made elsewhere */
export const sent = (rows, refused = [], now = 0) => work("readwrite", (s) => { const no = new Set(refused), top = now ? now + 60000 : Infinity; for (const x of rows) { const q = s.get(x.id); q.onsuccess = () => { const r = q.result; if (r && r.u === x.u) s.put({ ...r, u: Math.min(r.u, top), d: no.has(x.id) ? 2 : 0 }); }; } });
/** Rows from the person's RAMen: the later change of the two holds, and of two at the same moment the one RAMen has.
 * -> how many changed here */
export async function take(rows) {
  const box = { value: 0 };
  await work("readwrite", (s) => { for (const x of rows) { const q = s.get(x.id); q.onsuccess = () => { const was = q.result; if (was && ((was.u || 0) > (x.u || 0) || (was.u === x.u && !was.d))) return; box.value++; s.put({ ...(was && was.blob && !x.gone ? { blob: was.blob } : {}), ...x, d: 0 }); }; } });
  return box.value;
}
/** Everything here waits to be sent (the first time, or their RAMen's copy was lost) */
export const resend = () => work("readwrite", (s) => each(s, (x, c) => { if (x.d !== 1) c.update({ ...x, d: 1 }); }));
/** What did not fit before is tried again (something was taken off) */
export const again = () => work("readwrite", (s) => each(s, (x, c) => { if (x.d === 2) c.update({ ...x, d: 1 }); }));
/** The person deleted everything in their RAMen: what is from before that goes here too. -> how many */
export async function forget(before) {
  const box = { value: 0 };
  await work("readwrite", (s) => each(s, (x, c) => { if ((x.u || 0) <= before) { box.value++; c.delete(); } }));
  return box.value;
}
/** Another RAMen account now: what the last one has already goes from this browser. -> how many */
export async function leave() {
  const box = { value: 0 };
  await work("readwrite", (s) => each(s, (x, c) => { if (!x.d) { box.value++; c.delete(); } }));
  return box.value;
}
/** Signed out of the RAMen app: what their RAMen has goes from this browser, with the numbers of their year and the mark
 * of whose shelf it is. What only this browser has stays. */
export async function signedOut() { if (await leave()) for (const k of ["sync", "raw", "chats"]) await set(k, null); }
/** The whole shelf, to bring it along from one page to another (carry.js): the rows with the marks, no pictures */
export const rows = async () => (await work("readonly", (s) => s.getAll())).filter((x) => !x.gone && !x.blob).map(({ d, ...x }) => bare(x));
/** Rows brought along from another page: new here, or changed later than here. They wait to be sent, like anything new.
 * -> the ids of the things that are new here */
export async function bring(list) {
  const box = { value: [] };
  await work("readwrite", (s) => { for (const x of list) { const q = s.get(x.id); q.onsuccess = () => { const was = q.result; if (was && (was.u || 0) >= (x.u || 0)) return; if ((!was || was.gone) && x.kind !== "~") box.value.push(x.id); s.put({ ...bare(x), u: Math.min(x.u || 0, Date.now()) || Date.now(), d: 1 }); }; } });
  return box.value;
}
/** How many things there are, and how many of them could not go to the person's RAMen */
export async function count() {
  const box = { value: { n: 0, stuck: 0 } };
  await work("readonly", (s) => each(s, (x) => { if (x.gone || x.kind === "~") return; box.value.n++; if (x.d === 2) box.value.stuck++; }));
  return box.value;
}
