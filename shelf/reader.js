// RAMen Shelf: reads the export files in the background, so the page stays quick while a big one goes by. The files are
// read here, in the browser; nothing in this file (or the ones it uses) can send anything anywhere.

import { readExports } from "./importer.js";
import { shelfOf } from "./things.js";
import { mdOf } from "./tools.js";
import { Year } from "./count.js";

export async function read(files, tell, signal) {
  const year = new Year(), titles = new Map();
  let batch = [], chats = 0, told = 0, done = 0, total = 0;
  const send = (now) => { const t = Date.now(); if (!now && t - told < 120) return; told = t; tell({ things: batch, chats, done, total }); batch = []; };
  const res = await readExports(files, {
    signal, made: { html: mdOf },
    onChat: (c) => { chats++; titles.set(c.id, c.title); year.take(c); batch.push(...shelfOf(c)); send(); },
    onPhoto: (p) => { if (p.ai && p.kind === "image") { batch.push({ kind: "picture", sure: "shape", id: `${p.app}|${p.chat}|p${p.id}`, app: p.app, chat: titles.get(p.chat) || "", t: p.created, title: titles.get(p.chat) || p.name, blob: p.thumb }); send(); } },
    onProgress: (p) => { done = p.done; total = p.total; send(); },
  });
  send(true);
  return { chats: res.chats, found: res.found, skipped: res.skipped, problems: res.problems, year: year.raw };
}

if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  let stop = null;
  self.onmessage = async ({ data }) => {
    if (data.stop) { if (stop) stop.abort(); return; }
    stop = new AbortController();
    try { self.postMessage({ end: await read(data.files, (m) => self.postMessage(m), stop.signal) }); }
    catch (e) { self.postMessage({ failed: e && e.name === "AbortError" ? "stopped" : String((e && e.message) || e) }); }
  };
}
