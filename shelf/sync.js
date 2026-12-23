// RAMen Shelf: this browser's shelf and the person's own RAMen (RAMen Pro), brought together. What changed here goes
// there, what changed on their other devices comes here. send(body) asks their RAMen and gives its answer, or
// { off: "why not" }: RAMen for Chrome asks over its connection, the RAMen app over its own (/api/shelf). The other side
// of this is online/worker/src/shelf.js.
import * as store from "./store.js";

let going = null;
/** -> { state, got, n, stuck }: state "ok", "free" (RAMen Free: the shelf stays in this browser) or "off" (not now; text
 * says why); got: how many things changed here; n: how many there are; stuck: how many did not fit into RAMen */
export const sync = (send) => (going = going || go(send).catch((e) => ({ state: "off", text: String((e && e.message) || e), got: 0 }))
  .then(async (r) => ({ ...r, ...(await store.count().catch(() => ({}))) })).finally(() => { going = null; }));

async function go(send) {
  let s = (await store.get("sync")) || {}, got = 0;
  for (let i = 0; i < 500; i++) {
    const rows = s.id ? await store.unsent() : [], r = await send({ id: s.id || "", gen: s.gen || "", since: s.since || 0, rows });
    if (!r || r.off !== undefined) return { state: "off", text: (r && r.off) || "", got };
    if (r.free && !r.start && !r.rows) return { state: "free", got };
    if (r.start) {
      // another RAMen account: what the last one has already leaves this browser; what no account has yet comes along
      if (s.id && s.id !== r.id) got += await store.leave();
      // the person deleted everything in their RAMen: what is from before that goes here too
      else if (s.id && r.wiped > (s.wiped || 0)) got += await store.forget(r.wiped);
      // from the beginning: everything here is offered, everything there is asked for
      s = { id: r.id, gen: r.gen, wiped: r.wiped || 0, since: 0 };
      await store.resend(); await store.set("sync", s);
      continue;
    }
    got += await store.take(r.rows);
    // on RAMen Free now, with a shelf from before: it still comes here, what is new stays here
    if (!r.free) await store.sent(rows, (r.refused || []).map((x) => x.id), r.now);
    if (!r.free && r.room && rows.some((x) => x.gone)) await store.again();
    s = { id: s.id, gen: s.gen, wiped: s.wiped, since: r.seq };
    await store.set("sync", s);
    if (r.free && !r.more) return { state: "free", got };
    if (!r.more && !(await store.unsent(1)).length) break;
  }
  return { state: "ok", got };
}
