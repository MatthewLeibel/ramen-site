// RAMen Shelf: the shelf on the website (free, in one browser) comes along when the person goes on in RAMen, so nobody
// brings in their chats twice. The website opens the RAMen page, that one says it is there, and the rows go from window
// to window inside this browser: nothing passes through a server, and each side only listens to the other's address.

export const SITE = "https://getramenai.com", APP = "https://app.getramenai.com";
export const OLD = "https://ramen-online.matthewsleibel.workers.dev";          // where RAMen was until 1 January 2027 (the app's moved.js); it still answers there
const HASH = "#from-getramenai";

/** On the website: open the person's RAMen with this shelf. read() -> { rows: store.rows(), chats, raw (the year's numbers) };
 * the window opens first, because Safari only lets one open in the very press. -> how many things are new there, or null
 * when the page did not answer (closed, or no window) */
export function carry(read, to = globalThis.RAMEN_APP || APP) {
  const w = window.open(`${to}/app/shelf${HASH}`, "_blank"), shelf = read();
  if (!w) { location.href = `${to}/app/shelf`; return Promise.resolve(null); }
  return new Promise((ok) => {
    const over = (n) => { removeEventListener("message", hear); clearTimeout(late); ok(n); }, late = setTimeout(() => over(null), 90000);
    const hear = async (e) => {
      if (e.source !== w || e.origin !== to || !e.data) return;
      if (e.data.ramenShelf === "here") w.postMessage({ ramenShelf: "take", ...(await shelf.catch(() => ({ rows: [] }))) }, to);
      if (e.data.ramenShelf === "kept") over(e.data.n);
    };
    addEventListener("message", hear);
  });
}
/** In RAMen: take what came along, before anything else. keep(shelf) -> how many things are new here. -> that number, or
 * null when the person did not come from the website's shelf */
export function carried(keep, from = globalThis.RAMEN_SITE || SITE) {
  const w = window.opener;
  if (location.hash !== HASH || !w) return Promise.resolve(null);
  history.replaceState(null, "", location.pathname + location.search);
  return new Promise((ok) => {
    const over = (n) => { removeEventListener("message", hear); clearTimeout(late); ok(n); }, late = setTimeout(() => over(null), 20000);
    const hear = async (e) => {
      if (e.source !== w || e.origin !== from || !e.data || e.data.ramenShelf !== "take" || !Array.isArray(e.data.rows)) return;
      removeEventListener("message", hear);
      const n = await keep(e.data).catch(() => null);
      w.postMessage({ ramenShelf: "kept", n }, from);
      over(n);
    };
    addEventListener("message", hear);
    w.postMessage({ ramenShelf: "here" }, from);
  });
}
