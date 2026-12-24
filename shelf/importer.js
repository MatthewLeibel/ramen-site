// RAMen Bowl: "Bring in your whole AI history". The person downloads the official data export from their AI apps
// (ChatGPT, Claude, Gemini through Google Takeout, Open WebUI, LM Studio, Jan, or any JSON list of chats) and picks
// the files on the page (fill.js). This module reads them here, in the browser, so the export never leaves the device,
// and hands back each conversation in one shape: { app, id, title, created, updated, project, messages: [{ who: "you"
// or "ai", text, t }] }, times in Unix seconds. The page sends those to the server a batch at a time.
//
// Exports are big (a ChatGPT conversations.json passes 300 MB, a ZIP with images several GB), so nothing is read
// whole: a ZIP is opened from its table of contents at the end (File.slice) and only its chat files are unpacked, as a
// stream; a JSON list is cut into its items while the text streams in, and each item is parsed on its own. A ZIP inside
// the ZIP is opened the same way, one level deep: as a slice of the outer one when it is stored, or unpacked into
// memory when it is packed (its table of contents is at its end), at most 1 GB of those in one reading. No
// dependencies, no network; Chrome, Safari 15+ (older.js unpacks where the browser cannot), Firefox, Node 22 for the test. Streams are
// read with getReader() (not for await, which Safari 16.4 lacks).
//
// With onPhoto, the photos and videos of those chats come too, as small thumbnails made here, each tied to the chat it
// came from. What each export holds (the apps don't document it; from Anthropic's and Google's help pages and what
// other importers have found in real exports, up to Sep 2026):
// - ChatGPT: a message points to a picture by its file id ("file-service://file-AbC" or "sediment://file_00ab"), in an
//   image part or in the files attached to it; the ZIP holds it as "file-AbC-photo.jpg", "file_00ab-photo.png",
//   "dalle-generations/file-AbC-<uuid>.webp" or, since 2026, "file_00ab.dat" with no name at all (the bytes tell what
//   it is). Pictures it made in 2026 exports are listed in library_files.json with their chat instead. A big export
//   comes in parts, the pictures often in a ZIP with no chats, so the pictures are read after every chat. Since 2026 a
//   big one is also one ZIP holding ZIPs: "Conversations__...part-001.zip" with the chats, "Files__...files-001.zip"
//   with the files (as other importers describe it).
// - Claude: no pictures. Its export lists attached files by name only (Anthropic's help page: exports "don't include
//   the original files you uploaded").
// - Gemini (Takeout, My Activity): an activity entry names its files (imageFile, attachedFiles: Google's My Activity
//   format), and they sit next to MyActivity.json.
import { unpacker } from "./older.js";

const MB = 1 << 20;
const WHOLE = 20 * MB;            // a JSON object up to this size is parsed in one go (a list always streams)
const HEAD = 256 * 1024;          // how much of a file is read to tell what it is
const STEP = 4 * MB;              // onProgress at least this often
const MSG_MAX = 20000;            // characters kept per message,
const CHAT_MAX = 400000;          // and per chat (its earliest messages)
const GAP = 30 * 60;              // Gemini: prompts less than 30 minutes apart are one chat
const PROMPTED = ["Prompted ", "Gesendete Prompt: "];   // how Takeout starts a Gemini prompt, where we know the words
const BLANK = /^(new chat|new thread|new conversation|untitled( chat| conversation)?)$/i;
// Parts of an export with no chats (the account, feedback, A/B comparisons that repeat real chats): passed over
// quietly, so picking a whole unzipped folder doesn't fill the problems list.
const NOT_CHATS = /^(user|users|memories|message_feedback|model_comparisons|shared_conversations)\.json$/i;
const PHOTO_JSON = /\.(jpe?g|png|gif|heic|webp|mp4|mov|m4v)[^/]*\.json$/i;   // Takeout's one-per-photo notes
const LIKELY = /(^|\/)(conversations[^/]*\.json|myactivity\.json|[^/]*\.conversation\.json|messages\.jsonl|chat-export[^/]*\.json)$/i;
const META = new Set(["claude-projects", "jan-thread"]);  // read before any chat: they name what the chats point to
const THINK = /^\s*<think>[\s\S]*?<\/think>|<details type="reasoning"[\s\S]*?<\/details>/g;   // local models' reasoning
const ENT = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
const PIC_MAX = 25 * MB;          // a picture bigger than this is left out,
const PICS_MAX = 2000;            // and at most this many come in per readExports call, the newest first
const SIDE = 360;                 // a thumbnail's longest side, in pixels
const PIC = /\.(jpe?g|png|gif|webp|heic|heif|avif|mp4|mov|m4v|webm)$/i;   // and ChatGPT's .dat files, by their bytes
const ZIPPED = 1 << 30;           // packed ZIPs inside the picked ZIPs are unpacked into memory up to 1 GB in all
const MAC = /(^|\/)(__MACOSX\/|\._)/;   // the copies macOS adds to a ZIP it makes, not the person's files

// ------------------------------------------------------------ small helpers
const check = (signal) => { if (signal && signal.aborted) throw new DOMException("Reading the export was stopped.", "AbortError"); };
const base = (path) => String(path).split("/").pop();
const oneLine = (s) => s.replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, /[\ud800-\udbff]/.test(s[n - 1]) ? n - 1 : n));  // no half emoji
const clean = (s) => s.replace(/\r\n?/g, "\n").replace(/\n(?:[ \t]*\n){2,}/g, "\n\n").trim();
/** ChatGPT's file id in a pointer or a file name ("file-service://file-AbC", "sediment://file_00ab", "file_00ab.dat",
 * "file-AbC-photo.jpg"): what follows "file-" or "file_", as both styles name the same file. Null when there is none. */
const fileKey = (s) => (/^(?:[a-z][\w+.-]*:\/\/)?file[-_]([a-z0-9]+)(?=[-.]|$)/i.exec(String(s || "").trim()) || [])[1] || null;

/** Unix seconds from an export's time (ISO text, milliseconds, seconds or microseconds); null when there is none. */
function secs(v) {
  if (typeof v === "string" && !/^\d+(\.\d+)?$/.test(v.trim())) {
    // a space for the T and six digits after the second are common in exports, and not every browser reads them
    const ms = Date.parse(v.trim().replace(/^(\d{4}-\d\d-\d\d) (\d)/, "$1T$2").replace(/(\.\d{3})\d+/, "$1"));
    return isNaN(ms) || ms <= 0 ? null : Math.floor(ms / 1000);
  }
  if (typeof v === "string") v = Number(v);
  if (typeof v !== "number" || !isFinite(v) || v <= 0) return null;
  return Math.floor(v > 1e14 ? v / 1e6 : v > 1e11 ? v / 1000 : v);
}

/** A stable id for chats whose export has none (Gemini): a 53-bit string hash (cyrb53). 32 bits, as in plain FNV-1a,
 * would make two chats sharing an id likely across a long history. */
function hash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, "0");
}

/** Gemini's answers come as HTML: plain text with its paragraphs, line breaks and list items kept. */
function htmlText(html) {
  return String(html || "")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n").replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<\/(div|ul|ol|h[1-6]|pre|blockquote|tr|table)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] !== "#") return ENT[e.toLowerCase()] ?? m;
      const n = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    });
}

/** Text from the shapes a message's content takes: a string, [{ type: "text", text }], Jan's { text: { value } },
 * ChatGPT-style { parts }. Images, files, audio and tool calls give nothing. */
function textOf(c) {
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.map(textOf).filter(Boolean).join("\n");
  if (!c || typeof c !== "object") return "";
  const type = c.type || c.content_type;
  if (type && !/^(text|input_text|output_text|multimodal_text)$/.test(type)) return "";
  if (typeof c.text === "string") return c.text;
  if (c.text && typeof c.text.value === "string") return c.text.value;
  return Array.isArray(c.parts) ? textOf(c.parts) : "";
}

function whoOf(r) {
  const s = String((r && typeof r === "object" ? r.role || r.name : r) || "").toLowerCase();
  if (/^(user|human|you|me)$/.test(s)) return "you";
  return /^(assistant|model|ai|bot|chatbot|gpt|chatgpt|claude|gemini)$/.test(s) ? "ai" : null;  // system, tool: dropped
}

function projectOf(c) {
  const p = c && (c.project_name || c.project_title || c.folder_name || c.project);
  return typeof p === "string" ? p : (p && typeof p === "object" && (p.name || p.title)) || null;
}

/** The branch the person last saw in an edit tree: from the last message up the parent links, turned around. The
 * other branches are edits and retries. */
function branch(get, leaf, parentOf) {
  const out = [], seen = new Set();
  for (let id = leaf, n; id != null && !seen.has(id) && (n = get(id)) && typeof n === "object"; id = parentOf(n)) {
    seen.add(id);
    out.push(n);
  }
  return out.reverse();
}

const roleOf = (m) => m.role ?? m.sender ?? m.author ?? m.from;
const isMsg = (m) => !!m && typeof m === "object" && roleOf(m) != null && (m.content ?? m.text ?? m.message ?? m.parts) != null;

/** The messages of a chat in an unknown shape: its first list of message-like objects, or one level down. */
function msgList(c) {
  const first = (o) => Object.values(o).find((v) => Array.isArray(v) && v.some(isMsg));
  let list = first(c);
  for (const v of Object.values(c)) if (!list && v && typeof v === "object" && !Array.isArray(v)) list = first(v);
  return list || null;
}

/** One chat in the shape the server takes, or null when it has no message from the person. whole: every letter of it. */
function normalize(app, raw, fileTime, whole = false) {
  const messages = [];
  let room = whole ? Infinity : CHAT_MAX, you = null, lo = null, hi = null;
  for (const m of Array.isArray(raw.messages) ? raw.messages : []) {
    if (room <= 0) break;
    if (!m || !m.who || typeof m.text !== "string") continue;
    let text = clean(m.who === "ai" ? m.text.replace(THINK, "") : m.text);
    if (!text) continue;
    text = cut(text, Math.min(whole ? Infinity : MSG_MAX, room));
    room -= text.length;
    const t = secs(m.t);
    if (t != null) { lo = lo == null ? t : Math.min(lo, t); hi = hi == null ? t : Math.max(hi, t); }
    messages.push({ who: m.who, text, t });
    if (!you && m.who === "you") you = text;
  }
  if (!you) return null;
  const created = secs(raw.created) ?? lo ?? secs(raw.updated) ?? fileTime ?? Math.floor(Date.now() / 1000);
  const updated = Math.max(created, secs(raw.updated) ?? hi ?? created);
  const named = typeof raw.title === "string" ? oneLine(raw.title) : "";
  const id = raw.id != null && String(raw.id).trim() ? String(raw.id) : hash(`${app}\n${messages[0].t ?? ""}\n${you}`);
  const project = typeof raw.project === "string" && raw.project.trim() ? cut(raw.project.trim(), 200) : null;
  const title = cut(!named || BLANK.test(named) ? cut(oneLine(you), 60).trim() : named, 200);
  return { app, id, title, created, updated, project, messages };
}

// ------------------------------------------------------------ the formats
/** ChatGPT: the pictures a chat points to, by file id: image parts (the person's, and DALL-E's in its tool's
 * messages) and image or video files attached to a message, in every message of the tree. Voice mode's camera frames
 * (inside its audio and video part) are left out. */
function gptPics(map) {
  const by = new Map();
  const add = (id, t, x) => {
    const key = fileKey(id), p = key && (by.get(key) || { key, t });
    if (p) by.set(key, { ...p, name: p.name || x.name, w: p.w || x.width, h: p.h || x.height, ai: p.ai || x.ai });
  };
  for (const n of Object.values(map)) {
    const m = n && n.message;
    if (!m || typeof m !== "object") continue;
    for (const p of (m.content && Array.isArray(m.content.parts) ? m.content.parts : [])) {
      const ai = !!(m.author && m.author.role === "tool") || !!(p && p.metadata && (p.metadata.dalle || p.metadata.generation));
      if (p && p.content_type === "image_asset_pointer") add(p.asset_pointer, m.create_time, { ...p, ai });
    }
    for (const a of (m.metadata && Array.isArray(m.metadata.attachments) ? m.metadata.attachments : [])) {
      if (a && /^(image|video)\//i.test(a.mime_type || "")) add(a.id, m.create_time, a);
    }
  }
  return [...by.values()];
}

/** ChatGPT's canvas (documents and code it writes beside the chat) sits in calls to a tool, as JSON: the document as it
 * stood after each call, as marked text. docs: this chat's documents so far. Null when the call is anything else. */
function canvasText(m, docs) {
  const to = String(m.recipient || "");
  if (!/^canmore\.(create|update)_textdoc$/.test(to)) return null;
  const c = m.content || {}, raw = typeof c.text === "string" ? c.text : Array.isArray(c.parts) ? c.parts.filter((p) => typeof p === "string").join("") : "";
  let v;
  try { v = JSON.parse(raw); } catch { return null; }
  if (to.endsWith("create_textdoc")) { if (typeof v.content !== "string") return null; docs.last = { name: v.name, type: String(v.type || ""), text: v.content }; }
  else {
    if (!docs.last || !Array.isArray(v.updates)) return null;
    for (const u of v.updates) {
      if (!u || typeof u.replacement !== "string") continue;
      if (/^\^?\(?\.\*\)?\$?$/.test(u.pattern || "")) docs.last.text = u.replacement;
      else try { docs.last.text = docs.last.text.replace(new RegExp(u.pattern, u.multiple ? "gs" : "s"), () => u.replacement); } catch { /* a pattern this browser can't read: that change is left out */ }
    }
  }
  return madeText(docs.last.name, docs.last.type.startsWith("code/") ? docs.last.type.slice(5) : null, docs.last.text);
}
/** A document an app made, as marked text: its name as a heading, code in a code block */
const madeText = (name, lang, text) => `${name ? `# ${oneLine(String(name).replace(/[_-]+/g, " "))}\n\n` : ""}${lang != null ? `\`\`\`${lang}\n${text}\n\`\`\`` : text}`;

/** ChatGPT (conversations.json): a tree of messages; the branch that ends at current_node is what the person saw. */
function chatgpt(c, ctx) {
  const map = c.mapping;
  if (!map || typeof map !== "object") return null;
  let leaf = c.current_node, best = -1;
  if (!map[leaf]) {                       // no current node: the newest message without replies
    for (const [k, n] of Object.entries(map)) {
      const t = (n && n.message && n.message.create_time) || 0;
      if (n && !(n.children || []).length && t >= best) { best = t; leaf = k; }
    }
  }
  const messages = [], docs = {};
  for (const n of branch((id) => map[id], leaf, (n) => n.parent)) {
    const m = n.message || {}, md = m.metadata || {}, ct = m.content || {}, role = m.author && m.author.role;
    const doc = ctx && ctx.made && role === "assistant" ? canvasText(m, docs) : null;
    if (doc) { messages.push({ who: "ai", text: doc, t: m.create_time }); continue; }
    if ((role !== "user" && role !== "assistant") || md.is_visually_hidden_from_conversation || md.is_user_system_message) continue;
    if (role === "assistant" && m.recipient && m.recipient !== "all") continue;      // a call to a tool, not an answer
    if (ct.content_type && !/^(multimodal_)?text$/.test(ct.content_type)) continue;   // reasoning, code runs, settings
    // strings only, plus what was said in voice mode (its transcript is text); web-search citation marks removed
    const parts = (Array.isArray(ct.parts) ? ct.parts : []).map((p) => (typeof p === "string" ? p
      : p && p.content_type === "audio_transcription" && typeof p.text === "string" ? p.text : ""));
    const text = parts.join("\n").replace(/\ue200[^\ue201]*\ue201|【[^】]*†[^】]*】/g, "");
    messages.push({ who: role === "user" ? "you" : "ai", text, t: m.create_time });
  }
  return { id: c.id || c.conversation_id, title: c.title, created: c.create_time, updated: c.update_time, project: projectOf(c), messages,
    pics: ctx && ctx.pics ? gptPics(map) : undefined };
}

/** A picture in ChatGPT's library_files.json (2026 exports): the pictures it made are listed there with the chat they
 * came from (origination_thread_id), as no message points to them. */
function libraryPic(r, pinTo) {
  if (!r || typeof r !== "object" || typeof r.origination_thread_id !== "string") return;
  const pic = /^(image|video)\//i.test(r.mime_type || "") || r.library_file_category === "image" || !!r.image_gen_generation_id;
  const key = fileKey(r.file_id);
  if (pic && key) pinTo(r.origination_thread_id, { key, t: r.created_at ?? r.record_creation_time, name: r.file_name, ai: true });
}

/** Claude's artifacts: calls to its artifacts tool (or files it writes) among a message's blocks, and the tags older
 * exports keep in the text. arts: this chat's artifacts so far, as an update names only what changes. */
const ART = { "text/markdown": null, "text/html": "html", "image/svg+xml": "svg", "application/vnd.ant.react": "jsx", "application/vnd.ant.mermaid": "mermaid", "application/vnd.ant.code": "" };
function artifactText(p, arts) {
  const v = p && p.type === "tool_use" && p.input;
  if (!v || typeof v !== "object") return null;
  if (typeof v.file_text === "string") { const ext = (/\.(\w{1,5})$/.exec(v.path || "") || [])[1] || ""; return madeText(base(v.path || ""), /^(md|txt)$/i.test(ext) ? null : ext, v.file_text); }
  if (!/artifact/i.test(p.name || "")) return null;
  const was = arts.get(v.id) || {}, a = { type: v.type || was.type || "", title: v.title || was.title, lang: v.language || was.lang, text: was.text || "" };
  if (typeof v.content === "string" && v.content) a.text = v.content;
  else if (typeof v.old_str === "string" && a.text.includes(v.old_str)) a.text = a.text.replace(v.old_str, () => v.new_str || "");
  else return null;
  arts.set(v.id, a);
  return madeText(a.title, a.type in ART ? (ART[a.type] === "" ? a.lang || "" : ART[a.type]) : a.lang || null, a.text);
}
const TAGS = /<antArtifact\b([^>]*)>([\s\S]*?)<\/antArtifact>/g;
const tagged = (s) => s.replace(TAGS, (all, at, body) => { const of = (k) => (new RegExp(`${k}="([^"]*)"`).exec(at) || [])[1], t = of("type") || ""; return `\n\n${madeText(of("title"), t in ART ? (ART[t] === "" ? of("language") || "" : ART[t]) : null, body.trim())}\n\n`; });

/** Claude (conversations.json). The shape is not documented, so both known message shapes are read. */
function claude(c, ctx) {
  let list = c.chat_messages || c.messages;
  if (!Array.isArray(list)) return null;
  list = list.filter((m) => m && typeof m === "object");
  if (list.length && list.every((m) => typeof m.parent_message_uuid === "string")) {   // edits and retries: one branch
    const byId = new Map(list.map((m) => [m.uuid, m])), parents = new Set(list.map((m) => m.parent_message_uuid));
    const leaf = byId.has(c.current_leaf_message_uuid) ? c.current_leaf_message_uuid
      : (list.filter((m) => !parents.has(m.uuid)).pop() || {}).uuid;
    const shown = branch((id) => byId.get(id), leaf, (m) => m.parent_message_uuid);
    if (shown.length) list = shown;
  }
  const pid = c.project_uuid || c.project_id || (c.project && c.project.uuid), arts = new Map();
  const made = (m, text) => (!ctx.made || whoOf(m.sender || m.role) !== "ai" ? text : [tagged(text), ...(Array.isArray(m.content) ? m.content : []).map((p) => artifactText(p, arts))].filter(Boolean).join("\n\n"));
  return {
    id: c.uuid || c.id, title: c.name || c.title, created: c.created_at, updated: c.updated_at,
    project: projectOf(c) || ctx.projects.get(pid) || null,
    // the text blocks when there are any: "text" can also hold placeholder lines for artifacts and tool calls
    messages: list.map((m) => ({ who: whoOf(m.sender || m.role), t: m.created_at,
      text: made(m, Array.isArray(m.content) && m.content.length ? textOf(m.content) : typeof m.text === "string" ? m.text : textOf(m.content)) })),
  };
}

/** Gemini (Google Takeout, My Activity): each item is one prompt and its answer, with no chat around it. dir (only when
 * pictures are wanted): the folder of MyActivity.json in the ZIP, where the files the item names are. */
function geminiItem(it, items, dir, toText = htmlText) {
  const html = Array.isArray(it.safeHtmlItem) ? it.safeHtmlItem : [];
  const x = { t: secs(it.time), title: typeof it.title === "string" ? it.title : "",
    gem: /gemini|bard/i.test([it.header].concat(it.products || []).join(" ")), reply: html.map((h) => toText(h && h.html)).join("\n\n") };
  if (dir != null) {
    const names = [it.imageFile].concat(Array.isArray(it.attachedFiles) ? it.attachedFiles : []).filter((s) => typeof s === "string" && s);
    if (names.length) x.pics = names.map((s) => ({ key: dir + s, t: x.t }));
  }
  items.push(x);
}

/** The items as chats: in time order, a new chat after a pause of 30 minutes or more. */
function geminiChats(items) {
  let pre = PROMPTED.find((p) => items.some((x) => x.gem && x.title.startsWith(p)));
  const asked = items.filter((x) => x.gem && x.reply && x.title).map((x) => x.title);
  if (!pre && asked.length >= 8) {
    // another language: the few words every prompt starts with (with only a few items, a real prompt could match)
    let p = asked[0];
    for (const a of asked) while (!a.startsWith(p)) p = p.slice(0, -1);
    p = p.slice(0, p.lastIndexOf(" ") + 1);
    if (p.length <= 40 && p.split(" ").length <= 4) pre = p;
  }
  const prompted = (x) => !!pre && x.gem && x.title.startsWith(pre);
  const chats = [];
  // "Used an app" and feedback entries carry no prompt and no answer: left out
  for (const x of items.filter((y) => prompted(y) || y.reply).sort((a, b) => (a.t || 0) - (b.t || 0))) {
    let c = chats[chats.length - 1];
    if (!c || x.t == null || c.updated == null || x.t - c.updated >= GAP) chats.push((c = { created: x.t, messages: [] }));
    c.messages.push({ who: "you", text: prompted(x) ? x.title.slice(pre.length) : x.title, t: x.t }, { who: "ai", text: x.reply, t: x.t });
    c.updated = x.t;
    if (x.pics) c.pics = (c.pics || []).concat(x.pics);
  }
  return chats;
}

/** Open WebUI (Export chats): a message tree under chat.history; the branch at currentId is the one shown. */
function openwebui(c) {
  const ch = typeof c.chat === "string" ? JSON.parse(c.chat) : c.chat && typeof c.chat === "object" ? c.chat : c;
  const h = ch.history || {}, tree = h.messages;
  const list = tree && tree[h.currentId] ? branch((id) => tree[id], h.currentId, (m) => m.parentId) : ch.messages;
  return { id: c.id, title: c.title || ch.title, created: c.created_at || ch.timestamp, updated: c.updated_at, project: projectOf(c),
    messages: (Array.isArray(list) ? list : []).map((m) => m && { who: whoOf(m.role), text: textOf(m.content), t: m.timestamp }) };
}

/** LM Studio (*.conversation.json): each message keeps its versions (regenerations); the selected one counts. */
function lmMessage(m) {
  const vs = Array.isArray(m.versions) ? m.versions : [m];
  const v = vs[m.currentlySelected | 0] || vs[0] || {};
  const steps = Array.isArray(v.steps) && v.steps.filter((s) => s && (!s.type || s.type === "contentBlock") && !(s.style && s.style.type === "thinking"));
  return { who: whoOf(v.role), text: steps ? steps.map((s) => textOf(s.content)).join("\n") : textOf(v.content), t: null };
}

const lmstudio = (c) => (Array.isArray(c.messages) ? { id: c.id, title: c.name || c.title, created: c.createdAt,
  updated: c.updatedAt || c.assistantLastMessagedAt || c.userLastMessagedAt, project: projectOf(c),
  messages: c.messages.map((m) => m && lmMessage(m)) } : null);

/** Jan: messages.jsonl (one message a line) next to thread.json (title and times), joined by the thread id. */
function janChat(lines, ctx) {
  const id = (lines.find((l) => l.thread_id) || {}).thread_id, th = ctx.threads.get(String(id)) || {};
  return { id: id || th.id, title: th.title, created: th.created, updated: th.updated, project: projectOf(th),
    messages: lines.map((m) => ({ who: whoOf(m.role), text: textOf(m.content), t: m.created_at ?? m.created })) };
}

/** Any other JSON chat: a list of messages with a role (or sender, author) and text (or content). */
function generic(c) {
  const list = msgList(c);
  if (!list) return null;
  const pick = (o, keys) => o[keys.find((k) => o[k] != null)];
  return {
    id: pick(c, ["id", "uuid", "conversation_id", "chat_id"]), title: pick(c, ["title", "name", "subject"]),
    created: pick(c, ["created_at", "create_time", "createdAt", "created", "timestamp", "date", "time"]),
    updated: pick(c, ["updated_at", "update_time", "updatedAt", "updated"]), project: projectOf(c),
    messages: list.map((m) => isMsg(m) && { who: whoOf(roleOf(m)), text: textOf(m.content ?? m.text ?? m.message ?? m.parts),
      t: pick(m, ["timestamp", "created_at", "create_time", "createdAt", "time", "date"]) }),
  };
}

const FORMATS = { chatgpt, claude, openwebui, lmstudio, generic };

/** What a JSON file is, from its first part: the keys each app writes (a key inside a string value is escaped, so it
 * doesn't count). Null when it is none of them. */
function classify(name, head) {
  const s = head.replace(/^\ufeff/, "").trimStart(), file = base(name).toLowerCase(), has = (re) => re.test(s);
  if (s[0] !== "[" && s[0] !== "{") return null;
  const as = (fmt, app) => ({ fmt, app, kind: /\.(jsonl|ndjson)$/.test(file) || isLines(s) ? "jsonl" : "json" });
  if (has(/"mapping"\s*:\s*\{/) && has(/"(create_time|current_node|conversation_id)"\s*:/)) return as("chatgpt", "ChatGPT");
  if (has(/"chat_messages"\s*:/) || (has(/"sender"\s*:\s*"(human|assistant)"/) && has(/"uuid"\s*:/))) return as("claude", "Claude");
  if (has(/"(prompt_template|is_starter_project)"\s*:/) || (file === "projects.json" && has(/"uuid"\s*:/))) return as("claude-projects", "Claude");
  if (has(/"(time|title)"\s*:/) && has(/"(header|products)"\s*:\s*\[?\s*"[^"]*(gemini|bard)/i)) return as("gemini", "Gemini");
  if (has(/"versions"\s*:\s*\[/) && has(/"messages"\s*:/)) return as("lmstudio", "LM Studio");
  if (has(/"object"\s*:\s*"thread"/) || (file === "thread.json" && has(/"title"\s*:/))) return as("jan-thread", "Jan");
  if (has(/"thread_id"\s*:/) && has(/"role"\s*:/)) return as("jan", "Jan");
  const webui = has(/"history"\s*:\s*\{\s*"(messages|currentId)"/) || (has(/"chat"\s*:\s*\{/) && has(/"(user_id|models)"\s*:/));
  if (webui) return as("openwebui", "Open WebUI");
  if (has(/"(role|sender|author)"\s*:/) && has(/"(content|text|parts)"\s*:/)) return as("generic", "AI chat");
  return null;
}

/** JSON Lines: a whole object on the first line and another object starting on the next. */
function isLines(s) {
  const nl = s.indexOf("\n");
  if (s[0] !== "{" || nl < 0) return false;
  try { JSON.parse(s.slice(0, nl)); } catch { return false; }
  return s.slice(nl).trimStart()[0] === "{";
}

// ------------------------------------------------------------ streaming the text
const counter = (count) => new TransformStream({ transform(chunk, out) { count(chunk.byteLength); out.enqueue(chunk); } });

/** The first characters of a text stream, enough to tell what the file is; the rest is never read. */
async function headOf(stream) {
  const r = stream.getReader();
  let s = "";
  try { for (let c; s.length < HEAD && !(c = await r.read()).done;) s += c.value; } finally { r.cancel().catch(() => {}); }
  return s;
}

/** Cuts streamed JSON text into the objects of the top-level list (or of the lists right inside a top-level object)
 * without parsing the whole: it follows strings, escapes and bracket depth. An object's text is kept as pieces and
 * joined once it is complete, so a 50 MB chat costs one join, not a copy per chunk. */
function splitter() {
  const stack = [];                       // per open bracket: true for a list
  let inStr = false, esc = false, open = false, parts = [];
  const atItem = () => (stack.length === 1 ? stack[0] : stack.length === 2 && !stack[0] && stack[1]);
  const push = (s) => {
    const done = [];
    let from = open ? 0 : -1;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false; }   // \ and "
      else if (c === 34) inStr = true;
      else if (c === 123 || c === 91) {   // { [
        if (c === 123 && !open && atItem()) { open = true; from = i; }
        stack.push(c === 91);
      } else if (c === 125 || c === 93) { // } ]
        stack.pop();
        if (open && atItem()) { parts.push(s.slice(from, i + 1)); done.push(parts.join("")); parts = []; open = false; }
      }
    }
    if (open) parts.push(s.slice(from));
    return done;
  };
  push.open = () => open;
  return push;
}

/** The chats in a JSON value read whole: the value itself when it is one chat (or a thread), else the items of its
 * lists ({ "conversations": [...] }). */
function unwrap(v, fmt) {
  if (Array.isArray(v)) return v;
  if (!v || typeof v !== "object") return [];
  if (fmt === "jan-thread" || Array.isArray(v.messages) || Array.isArray(v.chat_messages) || v.mapping || v.chat || msgList(v)) return [v];
  return [].concat(...Object.values(v).filter(Array.isArray));
}

/** Hands fn each item of one export file as its text streams in: the items of its list, each line of JSON Lines, or a
 * small JSON object parsed whole. Returns how many items could not be parsed (a damaged or cut-off file). */
async function elements(u, signal, count, fn) {
  const reader = (await u.open(count)).getReader(), split = splitter(), whole = [];
  let mode = "", rest = "", bad = 0;
  const parse = (t) => { try { return JSON.parse(t); } catch { bad++; return null; } };
  try {
    for (let r; !(r = await reader.read()).done;) {
      check(signal);
      const s = r.value, i = mode ? 0 : s.search(/\S/);
      if (i < 0) continue;
      if (!mode) mode = u.kind === "jsonl" ? "lines" : s[i] === "{" && u.size <= WHOLE ? "whole" : "split";
      if (mode === "whole") whole.push(s);
      else if (mode === "split") for (const t of split(s)) await fn(parse(t));
      else {
        const lines = (rest + s).split("\n");
        rest = lines.pop();
        for (const l of lines) if (l.trim()) await fn(parse(l));
      }
    }
  } catch (e) {
    reader.cancel().catch(() => {});
    throw e;
  }
  if (rest.trim()) await fn(parse(rest));
  if (whole.length) for (const el of unwrap(parse(whole.join("")), u.fmt)) await fn(el);
  return bad + (split.open() ? 1 : 0);    // a list that stops inside an item: the file is cut off
}

// ------------------------------------------------------------ ZIP, read from its table of contents
const n64 = (dv, at) => dv.getUint32(at, true) + dv.getUint32(at + 4, true) * 2 ** 32;
const bytes = async (blob, from, to) => new DataView(await blob.slice(from, to).arrayBuffer());
const dos = (d, t) => (d ? Math.floor(new Date(1980 + (d >> 9), ((d >> 5) & 15) - 1, d & 31, t >> 11, (t >> 5) & 63, (t & 31) * 2) / 1000) : null);

/** The files in a ZIP, from the central directory at its end (ZIP64 too); null when it is not a readable ZIP. */
async function zipEntries(file) {
  const size = file.size, end = await bytes(file, Math.max(0, size - 65557 - 20), size);
  let e = -1;
  for (let i = end.byteLength - 22; i >= 0 && e < 0; i--) if (end.getUint32(i, true) === 0x06054b50) e = i;
  if (e < 0) return null;
  let count = end.getUint16(e + 10, true), cdSize = end.getUint32(e + 12, true), cdAt = end.getUint32(e + 16, true);
  if ((count === 0xffff || cdSize === 0xffffffff || cdAt === 0xffffffff) && e >= 20 && end.getUint32(e - 20, true) === 0x07064b50) {
    const at = n64(end, e - 12), z = await bytes(file, at, at + 56);   // the ZIP64 end record, which its locator points to
    if (z.byteLength < 56 || z.getUint32(0, true) !== 0x06064b50) return null;
    count = n64(z, 32); cdSize = n64(z, 40); cdAt = n64(z, 48);
  }
  if (cdAt + cdSize > size) return null;
  const cd = await bytes(file, cdAt, cdAt + cdSize), names = new TextDecoder(), list = [];
  for (let p = 0; list.length < count && p + 46 <= cd.byteLength;) {
    if (cd.getUint32(p, true) !== 0x02014b50) return null;
    const nlen = cd.getUint16(p + 28, true), xlen = cd.getUint16(p + 30, true), clen = cd.getUint16(p + 32, true);
    const en = { name: names.decode(new Uint8Array(cd.buffer, p + 46, nlen)).replace(/\\/g, "/"), flags: cd.getUint16(p + 8, true),
      method: cd.getUint16(p + 10, true), csize: cd.getUint32(p + 20, true), usize: cd.getUint32(p + 24, true),
      at: cd.getUint32(p + 42, true), time: dos(cd.getUint16(p + 14, true), cd.getUint16(p + 12, true)) };
    for (let x = p + 46 + nlen, xe = x + xlen; x + 4 <= xe; x += 4 + cd.getUint16(x + 2, true)) {
      if (cd.getUint16(x, true) !== 1) continue;
      let q = x + 4;                      // ZIP64 sizes: only the fields that are full in the header, in this order
      if (en.usize === 0xffffffff) { en.usize = n64(cd, q); q += 8; }
      if (en.csize === 0xffffffff) { en.csize = n64(cd, q); q += 8; }
      if (en.at === 0xffffffff) en.at = n64(cd, q);
    }
    list.push(en);
    p += 46 + nlen + xlen + clen;
  }
  return list;
}

/** Where a file's packed bytes start inside the ZIP, after its own header. */
async function dataAt(file, en) {
  const h = await bytes(file, en.at, en.at + 30);
  if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Error("not a ZIP entry");
  return en.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
}

/** One file inside the ZIP as a text stream, unpacked while it is read (count gets the packed bytes, for progress). */
async function entryText(file, en, count) {
  const from = await dataAt(file, en);
  let s = file.slice(from, from + en.csize).stream();
  if (count) s = s.pipeThrough(counter(count));
  if (en.method === 8) s = s.pipeThrough(unpacker());
  return s.pipeThrough(new TextDecoderStream());
}

/** One picture (or a ZIP) inside the ZIP as a Blob: a slice of the ZIP when it is stored (nothing copied), unpacked
 * into memory when it is packed; null when it is (or unpacks to) more than max bytes. What is unpacked goes into the
 * Blob every 16 MB, so a big one isn't held twice while it is put together. */
async function entryBlob(file, en, count, max) {
  const from = await dataAt(file, en), packed = file.slice(from, from + en.csize);
  if (en.method === 0) {
    if (en.csize > max) return null;
    count(en.csize);
    return packed;
  }
  const r = packed.stream().pipeThrough(counter(count)).pipeThrough(unpacker()).getReader();
  let parts = [];
  try {
    for (let c, n = 0, loose = 0; !(c = await r.read()).done;) {
      if ((n += c.value.byteLength) > max) return null;
      parts.push(c.value);
      if ((loose += c.value.byteLength) >= 16 * MB) { parts = [new Blob(parts)]; loose = 0; }
    }
  } finally { r.cancel().catch(() => {}); }
  return new Blob(parts);
}

/** What a file's first bytes say it is: ["image" or "video", its MIME], or null for anything else (a voice recording,
 * a document). */
function picType(b) {
  const is = (at, s) => [...s].every((ch, k) => b[at + k] === ch.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["image", "image/jpeg"];
  if (b[0] === 0x89 && is(1, "PNG")) return ["image", "image/png"];
  if (is(0, "GIF8")) return ["image", "image/gif"];
  if (is(0, "RIFF") && is(8, "WEBP")) return ["image", "image/webp"];
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return ["video", "video/webm"];
  if (!is(4, "ftyp")) return null;
  const brand = String.fromCharCode(...b.subarray(8, 12));   // the ISO file kinds: phone photos, AVIF, MP4 and MOV
  if (/^(hei[cmsx]|hev[cx]|mif1|msf1)$/.test(brand)) return ["image", "image/heic"];
  if (/^avi[fs]$/.test(brand)) return ["image", "image/avif"];
  if (/^M4[ABP] $/.test(brand)) return null;   // sound only
  return ["video", brand === "qt  " ? "video/quicktime" : "video/mp4"];
}

// ------------------------------------------------------------ thumbnails (in a browser)
/** A canvas to draw on: an OffscreenCanvas where there is one with a 2D context, else a page canvas. */
function canvasOf(w, h) {
  try {
    const c = new OffscreenCanvas(w, h), g = c.getContext("2d");
    if (g) return [c, g];
  } catch { /* none here: a page canvas */ }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

const encode = (c, type) => (c.convertToBlob ? c.convertToBlob({ type, quality: 0.8 }) : new Promise((ok) => c.toBlob(ok, type, 0.8)));

/** A video's frame at about 1 s (the middle of a shorter one), as an ImageBitmap; null when this browser can't play it. */
function frameOf(blob) {
  if (typeof document === "undefined") return null;
  const v = document.createElement("video"), url = URL.createObjectURL(blob);
  return new Promise((done) => {
    const end = (bmp) => {
      clearTimeout(timer);
      v.onloadedmetadata = v.onseeked = v.onerror = null;
      v.removeAttribute("src");
      v.load();
      URL.revokeObjectURL(url);
      done(bmp);
    };
    const timer = setTimeout(() => end(null), 10000);
    v.onerror = () => end(null);
    v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
    v.onseeked = () => { createImageBitmap(v).then(end, () => end(null)); };
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
  });
}

/** The default makeThumb: the picture (a video: its frame at about 1 s) drawn at most 360 px on its longest side, as
 * WebP, or JPEG where the browser can't write WebP (Safari). { thumb, type, width, height } with the picture's own
 * size; null when it can't be read (a HEIC photo outside Safari, a video this browser can't play). Node has no
 * createImageBitmap, so null there: the computer program brings in no pictures. */
async function thumbOf(blob, kind) {
  if (typeof createImageBitmap !== "function") return null;
  let pic = null;
  try {
    pic = kind === "video" ? await frameOf(blob) : await createImageBitmap(blob);
    if (!pic || !pic.width || !pic.height) return null;
    const k = Math.min(1, SIDE / Math.max(pic.width, pic.height));
    const w = Math.max(1, Math.round(pic.width * k)), h = Math.max(1, Math.round(pic.height * k)), [c, g] = canvasOf(w, h);
    g.imageSmoothingQuality = "high";
    g.drawImage(pic, 0, 0, w, h);
    let thumb = await encode(c, "image/webp");
    if (!thumb || thumb.type !== "image/webp") {
      g.globalCompositeOperation = "destination-over";   // JPEG has no see-through parts: white behind them
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      thumb = await encode(c, "image/jpeg");
    }
    return thumb ? { thumb, type: thumb.type, width: pic.width, height: pic.height } : null;
  } catch {
    return null;
  } finally {
    if (pic && pic.close) pic.close();
  }
}

// ------------------------------------------------------------ reading the picked files
const NOT_EXPORT = (name) => `${name}: not an AI chat export this page knows (pick the .zip or .json file the app gave you).`;
const GEMINI_HTML = (name) => `${name}: the Gemini activity is in HTML; in Google Takeout choose JSON for My Activity and export again.`;
const DAMAGED = (name) => `${name}: damaged or cut off, so only part of it could be read.`;
const DAMAGED_ZIP = (name) => `${name}: the ZIP file is damaged or incomplete, so it could not be opened (try downloading the export again).`;

/** What is in a picked file: its parts to read, each with its format, and problem sentences. first: stop at the first
 * part with chats (sniff). room.left: how much more packed ZIPs inside ZIPs may take in memory in this reading. */
async function plan(file, first = false, signal = null, room = { left: ZIPPED }) {
  const name = file.name || "file", magic = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (magic[0] === 0x1f && magic[1] === 0x8b) {
    return { problems: [`${name}: a .tgz archive, which this page can't open; choose .zip in Google Takeout, or unpack it and pick the JSON file.`] };
  }
  if ((magic[0] === 0x50 && magic[1] === 0x4b) || /\.zip$/i.test(name)) return planZip(file, name, first, signal, room);
  if (NOT_CHATS.test(base(name))) return {};
  const head = await file.slice(0, HEAD).text(), what = classify(name, head);
  if (!what) return { problems: [/^\s*</.test(head) && /gemini|bard/i.test(head) ? GEMINI_HTML(name) : NOT_EXPORT(name)] };
  return { units: [{ ...what, file, label: name, size: file.size, time: secs(file.lastModified),
    open: (count) => file.stream().pipeThrough(counter(count)).pipeThrough(new TextDecoderStream()) }] };
}

/** A ZIP's parts to read, and those of the ZIPs inside it. inside: this is a ZIP inside the picked one. scale: how
 * many of the picked file's bytes one byte read here stands for (a packed ZIP inside: its packed size / its size). */
async function planZip(file, name, first, signal, room, inside = false, scale = 1) {
  const list = await zipEntries(file).catch(() => null), units = [], problems = [];
  if (!list) return { zip: true, problems: [DAMAGED_ZIP(name)] };
  const wanted = list.filter((en) => /\.(json|jsonl|ndjson)$/i.test(en.name) && !MAC.test(en.name) &&
    !NOT_CHATS.test(base(en.name)) && !PHOTO_JSON.test(en.name));
  wanted.sort((a, b) => LIKELY.test(b.name) - LIKELY.test(a.name) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const en of wanted) {
    check(signal);                        // a Takeout ZIP can hold thousands of JSON files to look at
    const label = `${name} (${base(en.name)})`;
    if (en.flags & 1) { problems.push(`${label}: locked with a password, so it was left out.`); continue; }
    if (en.method !== 0 && en.method !== 8) { problems.push(`${label}: packed in a way this page can't unpack (unzip it and pick the file itself).`); continue; }
    let what;
    try { what = classify(en.name, await headOf(await entryText(file, en))); } catch { problems.push(`${label}: damaged inside the ZIP, so it was left out.`); continue; }
    if (!what) continue;                  // images, settings, other apps' files: not ours to read
    units.push({ ...what, file, label, zip: true, path: en.name, size: en.usize, time: en.time, scale, open: (count) => entryText(file, en, count) });
    if (first && !META.has(what.fmt)) break;
  }
  const zips = [{ file, entries: list, scale }];
  // the ZIPs inside it (a big ChatGPT export keeps its chats and its files in ZIPs of their own), one level deep: a ZIP
  // inside those is only named. A ZIP a chat sent is the person's own file, not a part ("file-AbC-code.zip": its file
  // id first). Those named for conversations go first, so the memory goes to the chats.
  const inner = list.filter((en) => /\.zip$/i.test(en.name) && !MAC.test(en.name) && !fileKey(base(en.name)))
    .sort((a, b) => /conversation/i.test(base(b.name)) - /conversation/i.test(base(a.name)));
  for (const en of inner) {
    if (first && units.some((u) => !META.has(u.fmt))) break;
    check(signal);
    const label = `${name}, ${base(en.name)}`;
    if (inside) { problems.push(`${label}: a ZIP inside a ZIP inside a ZIP, so it was left out (unzip them and pick the files inside).`); continue; }
    const p = await innerZip(file, en, label, name, first, signal, room);
    units.push(...(p.units || []));
    problems.push(...(p.problems || []));
    zips.push(...(p.zips || []));
  }
  const none = !units.length && !problems.length;   // (a part of a big export can hold only its pictures)
  if (none && !inside) {                // (said once, for the picked file: a ZIP inside it can hold only pictures)
    problems.push(zips.some((z) => z.entries.some((en) => /gemini|bard/i.test(en.name) && /myactivity\.html$/i.test(en.name))) ? GEMINI_HTML(name)
      : `${name}: no chats inside that this page knows (no conversations.json or other chat file). Is it the export from your AI app?`);
  }
  return { zip: true, units, problems, zips, none };
}

/** A ZIP inside a ZIP, planned like a picked one: a slice of the outer file when it is stored (nothing copied), or
 * unpacked into memory when it is packed, while those unpacked in one reading come to at most 1 GB (room.left). One
 * packed any other way, or past the 1 GB: one plain line saying to unzip the outer ZIP once. */
async function innerZip(file, en, label, outer, first, signal, room) {
  if (en.flags & 1) return { problems: [`${label}: locked with a password, so it was left out.`] };
  const big = { problems: [`${label}: too big to open while it is still inside ${outer} (unzip ${outer} once and pick the files inside).`] };
  if (en.method !== 0 && (en.method !== 8 || en.usize > room.left)) return big;
  let blob;
  try {
    blob = await entryBlob(file, en, () => check(signal), en.method === 0 ? Infinity : room.left);
  } catch (e) {
    if (e && e.name === "AbortError") throw e;
    return { problems: [DAMAGED_ZIP(label)] };
  }
  if (!blob) return big;                  // it unpacks to more than there is room for
  if (en.method === 8) room.left -= Math.max(blob.size, en.usize);
  return planZip(blob, label, first, signal, room, true, en.method === 8 && blob.size ? en.csize / blob.size : 1);
}

/** Reads one export file (or one file in a ZIP) and gives each chat to ctx.take. Returns { seen, given, again, bad }. */
async function readUnit(u, ctx, signal, count) {
  const items = [], loose = [], jan = new Map(), n = { seen: 0, given: 0, again: 0, skipped: 0 };
  const give = async (make, arg) => {
    let raw;
    try { raw = make(arg, ctx); } catch { raw = undefined; }   // a chat in a shape we don't follow: skipped
    if (raw === null) return;             // not a chat at all
    n.seen++;
    n[await ctx.take(u, raw)]++;          // "given", "again" (a repeat) or "skipped" (nothing from the person)
  };
  const bad = await elements(u, signal, count, async (el) => {
    if (!el || typeof el !== "object" || Array.isArray(el)) return;
    if (u.fmt === "claude-projects") { if (el.uuid && typeof el.name === "string") ctx.projects.set(el.uuid, el.name); }
    else if (u.fmt === "jan-thread") { if (el.id) ctx.threads.set(String(el.id), el); }
    else if (u.fmt === "gemini") geminiItem(el, items, ctx.pics && u.zip ? u.path.slice(0, u.path.lastIndexOf("/") + 1) : null, ctx.made ? ctx.made.html : undefined);
    else if (u.fmt === "jan") { const k = String(el.thread_id || ""); jan.set(k, jan.get(k) || []).get(k).push(el); }
    else if (u.fmt === "lmstudio" ? Array.isArray(el.versions) : u.fmt === "generic" && isMsg(el) && !msgList(el)) loose.push(el);
    else await give(FORMATS[u.fmt], el);  // (loose: a message, not a chat; a big one-chat file streamed, or a message list)
  });
  if (u.fmt === "gemini") for (const c of geminiChats(items)) await give((x) => x, c);
  for (const lines of jan.values()) await give(janChat, lines);
  if (loose.length) await give(FORMATS[u.fmt], { messages: loose });
  return { ...n, bad };
}

/** Reads AI history export files. files: File[] (or Blob with .name). For each conversation found, awaits onChat(chat).
 * onProgress({ file, done, total }) with bytes read so far (file: the name of the file being read; total = sum of file
 * sizes). signal: AbortSignal (optional). Returns { found: { [app]: count }, chats, skipped, problems: [one plain
 * sentence per file it could not read] }; skipped counts chats with no message from the person, and repeats. Throws only
 * on abort (an AbortError), or with the page's own error when onChat, onPhoto or onProgress throws.
 *
 * onPhoto (optional): the photos and videos of those chats, once every chat is in. For each picture of a chat given to
 * onChat it awaits onPhoto({ app, chat, id, name, created, kind, width, height, thumb, type }): chat is that chat's id,
 * id a stable id for the picture (a hash of app, chat and file name), name its file name, created Unix seconds (the
 * message that shows it, else the file's time), kind "image" or "video", width and height the picture's own size in
 * pixels, thumb a Blob at most 360 px on its longest side, type thumb's MIME. makeThumb(blob, kind) -> { thumb, type,
 * width, height } or null makes the thumbnails (default: the browser's canvas; Node has none, so no pictures there).
 * Left out: a picture over 25 MB, any past 2,000 in one call (the newest come first), any with no thumbnail. The result
 * then also has photos (how many were given) and photosSkipped (how many were left out).
 *
 * made (optional, for the Shelf): { html: (html) -> marked text }. The answers then also hold what the apps keep apart
 * from an answer's text: ChatGPT's canvas documents, Claude's artifacts, and Gemini's tables, headings and lists.
 *
 * whole (optional, for the export viewer): no message and no chat is cut short. */
export async function readExports(files, { onChat, onPhoto, makeThumb, onProgress, signal, made = null, whole = false } = {}) {
  check(signal);
  const list = Array.from(files || []).filter((f) => f && typeof f.slice === "function");
  const res = { found: {}, chats: 0, skipped: 0, problems: [] }, used = list.map(() => 0), keys = new Set(), units = [];
  const total = list.reduce((n, f) => n + (f.size || 0), 0);
  let done = 0, told = -1, failed = null, current = -1;
  // pictures only with onPhoto and a way to make thumbnails; otherwise not one more byte is read
  const thumb = makeThumb || thumbOf;
  const pics = typeof onPhoto === "function" && (typeof makeThumb === "function" || typeof createImageBitmap === "function") ? new Map() : null;
  const zips = [], later = new Set(), held = [], gave = new Set();   // later: ZIPs whose pictures are still to read
  if (onPhoto) { res.photos = 0; res.photosSkipped = 0; }
  const tell = (i, now) => {
    if (!onProgress || (!now && done - told < STEP)) return;
    told = done;
    try { onProgress({ file: list[i].name || "file", done, total }); } catch (e) { failed = e; throw e; }
  };
  // bytes counted per file, so each one ends at exactly its size, whatever inside it was skipped
  const add = (i, n, now) => { const was = used[i]; used[i] = Math.min(list[i].size || 0, was + n); done += used[i] - was; tell(i, now); };
  const counts = (i, scale = 1) => (n) => add(i, scale === 1 ? n : Math.round(n * scale));   // (inside a packed ZIP in the ZIP)
  const room = { left: ZIPPED };          // shared by every picked file: the packed ZIPs inside them, unpacked
  const ctx = { projects: new Map(), threads: new Map(), pics, made };
  // a picture belongs to the first chat that points to it; another mention in that chat only fills in its name
  const pin = (app, chat, p) => {
    const k = `${app}\n${p.key}`, was = pics.get(k);
    if (!was) pics.set(k, { app, chat, t: secs(p.t), name: p.name, w: p.w, h: p.h, ai: !!p.ai });
    else if (!was.name && was.chat === chat) was.name = p.name;
  };
  ctx.take = async (u, raw) => {
    const chat = raw ? normalize(u.app, raw, u.time, whole) : null, key = chat && `${chat.app}\n${chat.id}`;
    res.skipped += !chat || keys.has(key) ? 1 : 0;
    if (!chat) return "skipped";          // (its pictures too: there is no chat to tie them to)
    if (pics && Array.isArray(raw.pics)) for (const p of raw.pics) pin(chat.app, chat.id, p);
    if (keys.has(key)) return "again";    // the same export picked twice gives each chat once
    keys.add(key);
    res.found[chat.app] = (res.found[chat.app] || 0) + 1;
    res.chats++;
    if (onChat) {
      try { await onChat(chat); } catch (e) { failed = e; throw e; }   // the page's own error: not a problem with the file
    }
    check(signal);
    return "given";
  };
  // the pictures, once every chat is in (a big export can keep them in a part with no chats)
  const photos = async () => {
    const lost = (e) => { if (failed || (e && e.name === "AbortError")) throw failed || e; };   // else only that one is lost
    for (const z of zips) {
      for (const en of z.entries) {
        if (base(en.name) !== "library_files.json" || en.flags & 1 || (en.method !== 0 && en.method !== 8)) continue;
        const lib = { kind: "json", size: en.usize, open: (count) => entryText(z.file, en, count) };
        try {
          await elements(lib, signal, counts(z.i, z.scale), (r) => libraryPic(r, (chat, p) => { if (keys.has(`ChatGPT\n${chat}`)) pin("ChatGPT", chat, p); }));
        } catch (e) { lost(e); }
      }
    }
    const all = picsIn(zips, pics);
    for (let k = 0; k < all.length; k++) {
      check(signal);
      if (res.photos >= PICS_MAX) { res.photosSkipped += all.length - k; break; }
      const { i, scale, file, en, ref } = all[k];
      let blob = null, what = null, t = null;
      if (!(en.flags & 1) && (en.method === 0 || en.method === 8) && en.usize <= PIC_MAX) {
        try {
          const b = await entryBlob(file, en, counts(i, scale), PIC_MAX);
          what = b && picType(new Uint8Array(await b.slice(0, 16).arrayBuffer()));
          blob = b;
        } catch (e) { lost(e); }
        if (blob && !what) continue;      // not a picture after all: a voice recording, a document
        if (what) { try { t = await thumb(new Blob([blob], { type: what[1] }), what[0]); } catch { t = null; } }
        check(signal);
      }
      if (!t || !t.thumb) { res.photosSkipped++; continue; }   // too big, locked, damaged, or no thumbnail
      const name = typeof ref.name === "string" && base(ref.name).trim() ? base(ref.name).trim() : base(en.name);
      const photo = { app: ref.app, chat: ref.chat, id: hash(`${ref.app}\n${ref.chat}\n${base(en.name)}`), name: cut(name, 200),
        created: ref.t ?? en.time, kind: what[0], width: Number(t.width) || Number(ref.w) || null,
        height: Number(t.height) || Number(ref.h) || null, thumb: t.thumb, type: t.type || t.thumb.type, ...(made ? { ai: ref.ai } : {}) };
      try { await onPhoto(photo); } catch (e) { failed = e; throw e; }   // the page's own error
      res.photos++;
      gave.add(i);
    }
  };
  for (let i = 0; i < list.length; i++) {
    check(signal);
    let p;
    try { p = await plan(list[i], false, signal, room); } catch (e) {
      if (e && e.name === "AbortError") throw e;
      p = { problems: [`${list[i].name || "file"}: could not be read (was it moved or deleted after picking it?).`] };
    }
    // the files that may be pictures, in the ZIP and in each ZIP inside it
    for (const z of (pics && p.zips) || []) {
      const maybe = z.entries.filter((en) => !MAC.test(en.name) &&
        (PIC.test(en.name) || /^[^.]+(\.dat)?$/i.test(base(en.name)) || base(en.name) === "library_files.json"));
      if (maybe.length) { zips.push({ i, file: z.file, scale: z.scale, entries: maybe }); later.add(i); }
    }
    if (later.has(i) && p.none) held.push([i, p.problems]);   // said only if no picture comes from it either
    else res.problems.push(...(p.problems || []));
    for (const u of p.units || []) units.push({ ...u, i });
    if (!(p.units || []).length && !later.has(i)) add(i, Infinity, true);
  }
  const order = units.filter((u) => META.has(u.fmt)).concat(units.filter((u) => !META.has(u.fmt)));
  const last = new Map(order.map((u) => [u.i, u]));
  for (const u of order) {
    check(signal);
    if (u.i !== current) { current = u.i; tell(u.i, true); }
    try {
      const r = await readUnit(u, ctx, signal, counts(u.i, u.scale));
      if (r.bad) res.problems.push(DAMAGED(u.label));
      else if (!r.given && !r.again && u.fmt === "generic" && !u.zip) res.problems.push(NOT_EXPORT(u.label));
      else if (!r.seen && !META.has(u.fmt)) res.problems.push(`${u.label}: no chats in it.`);
    } catch (e) {
      if (failed || (e && e.name === "AbortError")) throw failed || e;
      res.problems.push(DAMAGED(u.label));
    }
    if (last.get(u.i) === u && !later.has(u.i)) add(u.i, Infinity, true);
  }
  if (pics) await photos();
  for (const i of later) add(i, Infinity, true);
  for (const [i, ps] of held) if (!gave.has(i)) res.problems.push(...ps);
  res.problems = [...new Set(res.problems)];
  return res;
}

/** The pictures in the picked ZIPs (and the ZIPs inside them) that a chat points to: one file each (the first copy
 * found), the newest first. */
function picsIn(zips, pics) {
  const out = [], taken = new Set();
  for (const z of zips) {
    for (const en of z.entries) {
      const key = fileKey(base(en.name)), ref = (key && pics.get(`ChatGPT\n${key}`)) || pics.get(`Gemini\n${en.name}`);
      if (!ref || taken.has(ref)) continue;
      taken.add(ref);
      out.push({ i: z.i, scale: z.scale, file: z.file, en, ref, at: ref.t ?? en.time ?? 0 });
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

/** What a file looks like before reading it all: { app, kind: "zip"|"json"|"jsonl", name } or null (not an export it
 * knows). */
export async function sniff(file) {
  const p = await plan(file, true).catch(() => ({})), units = p.units || [];
  const u = units.find((x) => !META.has(x.fmt)) || units[0];
  return u ? { app: u.app, kind: p.zip ? "zip" : u.kind, name: file.name || "file" } : null;
}
