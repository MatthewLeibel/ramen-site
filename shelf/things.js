// What an AI made for someone, found in its answers with plain rules (no model): recipes, emails, code, tables, trip and
// workout plans, checklists, stories, quizzes... Each one comes out as a thing of its own with its parts read (a recipe's
// ingredients and steps, a table's rows), so a page can show it as what it is. An answer that only explains or chats
// gives nothing. Structure in the answer decides first (it holds in any language); the ask's own words only name it, or
// decide for plain prose (a story, an essay), which has no structure of its own.
//
//   thingsIn(ask, answer, chat) -> [{ kind, title, sure: "shape" | "words", ...parts }]
//     recipe { ingredients, steps, serves, time }      email, cover letter, letter { subject, body }
//     trip, workout, meal plan, study plan, plan { days: [{ name, lines: [{ time, text, head, sets, reps, rest }] }], notes }
//     table { head, rows }      checklist { items: [{ text, done, group }] }      names and ideas { items: [{ text, note, group }] }
//     quiz { questions: [{ q, options, answer, a, why }] }      code, command { lang, files: [{ lang, name, text }] }
//     how-to { steps: [{ text, more }] }      message, social post { text, variants }      all other writing { text }
//   shelfOf(chat) -> the same for a whole chat, versions of one thing put together, the newest first

const one = (s) => String(s || "").replace(/\s+/g, " ").trim();
const bare = (s) => one(String(s || "").replace(/[*_`#>]+/g, "").replace(/^\s*(?:[-•·]|\d+[.)])\s+/, "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")).replace(/[:：]\s*$/, "");
/** a line without its marks (bold, code, links, pictures), its own words untouched */
export const flat = (s) => one(String(s || "").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\((?:https?:|mailto:|\/)[^)]*\)/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|[^\w\\])__(?=[^\s_])(.*?[^\s_])__(?!\w)/g, "$1$2").replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=$|[\s).,;:!?])/g, "$1$2").replace(/`([^`]+)`/g, "$1").replace(/\*\*/g, ""));
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const cut = (s, n = 80) => { s = one(s); if (s.length <= n) return s; const c = s.slice(0, n - 1), k = c.lastIndexOf(" "); return `${(k > n * 0.5 ? c.slice(0, k) : c).replace(/[\s,;:.\-–]+$/, "")}…`; };

// ------------------------------------------------------------ the answer as blocks
const PLAIN = /^(?:|text|txt|plaintext|plain|markdown|md|none|prompt)$/;
const FENCE = /^\s*(```+|~~~+)\s*([\w+#.-]*)(.*)$/;
const FILE = /(?:^|[\s`"'(*:/=])([\w][\w.-]{0,60}\.(?:jsx?|tsx?|mjs|py|html?|s?css|json|ya?ml|sh|ps1|bat|sql|java|kt|swift|go|rs|rb|php|c|cc|cpp|h|cs|lua|r|m|md|txt|csv|toml|xml|svg|vue|dart|gs|vba|bas|ino|tex))(?=$|[\s`"')*:,])/i;
const ITEM = /^(\s*)(?:([-*•·▪◦–])|(\d{1,3})[.)、])\s+(.*)$/;
const CHECK = /^\s*(?:(?:[-*•]|\d+[.)])\s*)?(?:\*\*)?(?:\[( |x|X)?\]|[☐☑□▢])\s*(.+)$/u;
const SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const cells = (l) => l.trim().replace(/^\||\|$/g, "").replace(/\\\|/g, "\u0001").split("|").map((c) => one(c.replace(/\u0001/g, "|").replace(/<br\s*\/?>/gi, " / ")));

/** A formula for Excel or Google Sheets: one line is all there is to it */
const FORMULA = /^\s*=\s*[-+(]*\p{Lu}[\p{Lu}\d.]{0,24}\s*\(/u;
/** [{ type: "head"|"text"|"item"|"check"|"table"|"code"|"rule", ... }] in reading order */
export function blocks(answer) {
  const L = String(answer || "").replace(/\r\n?/g, "\n").split("\n"), out = [];
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (!l.trim()) continue;
    const f = FENCE.exec(l);
    if (f) {
      const body = [];
      let j = i + 1;
      while (j < L.length && !(L[j].trim().startsWith(f[1]) && /^\s*[`~]+\s*$/.test(L[j]))) body.push(L[j++]);
      const lang = (f[2] || "").toLowerCase(), inner = PLAIN.test(lang) && body.filter((x) => x.trim()).length > 2 && body.some((x) => SEP.test(x) && x.includes("|")) ? blocks(body.join("\n")).filter((b) => b.type === "table") : [];
      if (inner.length) out.push(...inner);
      else {
        // its file's name: on the fence, in the line just above, or in the code's own first comment
        let up = i - 1; while (up >= 0 && !L[up].trim()) up--;
        const first = (body.find((x) => x.trim()) || "").trim(), near = up >= 0 && L[up].trim().length < 120 && !/^\s*[`~]{3}/.test(L[up]) ? L[up] : "";
        const m = FILE.exec(f[3] || "") || FILE.exec(near) || (/^(?:\/\/|#|<!--|\/\*|--|;)/.test(first) && first.length < 90 ? FILE.exec(first) : null);
        out.push({ type: "code", lang, name: m ? m[1] : null, text: body.join("\n"), closed: j < L.length });
      }
      i = j;
      continue;
    }
    if (l.includes("|") && i + 1 < L.length && SEP.test(L[i + 1]) && L[i + 1].includes("-")) {
      const head = cells(l), rows = [];
      let j = i + 2;
      while (j < L.length && L[j].includes("|") && L[j].trim()) rows.push(cells(L[j++]));
      if (head.length > 1 || /^\s*\|.*\|\s*$/.test(l)) { out.push({ type: "table", head: head.map(bare), rows: rows.map((r) => r.map(flat)) }); i = j - 1; continue; }
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push({ type: "rule", text: "" }); continue; }
    const c = CHECK.exec(l);
    if (c) { out.push({ type: "check", done: /x/i.test(c[1] || ""), text: bare(c[2]), raw: l }); continue; }
    const h = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(l);
    if (h) { out.push({ type: "head", level: h[1].length, text: bare(h[2]), raw: l }); continue; }
    const it = ITEM.exec(l);
    if (it) {
      const t = it[4], lead = /^\*\*(.+?)\*\*\s*:?\s*(.*)$/.exec(t);
      // "1. **Day one**" with nothing after it reads as a heading of what follows
      out.push({ type: "item", n: it[3] ? Number(it[3]) : null, deep: it[1].length >= 2, text: bare(t), lead: lead ? bare(lead[1]) : null, rest: lead ? bare(lead[2]) : null, raw: l });
      continue;
    }
    if (FORMULA.test(l) && /\)\s*$/.test(l)) { out.push({ type: "code", lang: "excel", name: null, text: l.trim(), closed: true }); continue; }
    const b = /^\s*\*\*([^*]{2,90})\*\*\s*:?\s*$/.exec(l) || (l.trim().length <= 60 && /^\s*([\p{L}][^.!?]{2,58})[:：]\s*$/u.exec(l));
    if (b) { out.push({ type: "head", level: 7, text: bare(b[1]), raw: l }); continue; }
    out.push({ type: "text", text: l.trim(), raw: l });
  }
  return out;
}

// ------------------------------------------------------------ what the person asked for, in words
const MAKE = "(?:write|draft|create|make|generate|compose|give|prepare|produce|rewrite|help me (?:with|write)|come up with|suggest|need|want|escribe|redacta|écris|rédige|schreibe?|napisz|напиши|scrivi|escreva)";
const OF = "(?: me| us)?(?: (?:a|an|the|my|our|another|some|\\d+|one|una?|une?|eine?n?))?(?: [\\p{L}\\p{N}'’-]+,?){0,5}? ";
const ASKS = [
  ["cover letter", /\bcover letters?\b|\bmotivation(?:al)? letter\b/i],
  ["resume", /\b(?:resume|résumé|curriculum vitae|cv)\b/i],
  ["email", new RegExp(`\\b${MAKE}${OF}(?:e-?mails?|correo|письмо|courriel)\\b|\\b(?:reply|respond|answer|response) to (?:this|the|my|her|his|their) (?:e-?mail|message)\\b|^e-?mail (?:to|for)\\b`, "iu")],
  ["message", new RegExp(`\\b${MAKE}${OF}(?:text message|message|reply|response|dm|whatsapp|thank you note|invitation|toast|birthday wish(?:es)?)\\b`, "iu")],
  ["letter", new RegExp(`\\b${MAKE}${OF}letters?\\b`, "iu")],
  ["song", new RegExp(`\\b${MAKE}${OF}(?:song|lyrics|rap|verse|chorus)\\b`, "iu")],
  ["poem", new RegExp(`\\b${MAKE}${OF}(?:poem|haiku|sonnet|limerick|rhyme|poetry)\\b`, "iu")],
  ["script", new RegExp(`\\b${MAKE}${OF}(?:screenplay|movie script|video script|youtube script|script for (?:a|my|the) (?:video|short|reel|podcast|ad)|dialogue|skit|sketch)\\b`, "iu")],
  ["story", new RegExp(`\\b${MAKE}${OF}(?:story|stories|tale|novel|fan ?fic(?:tion)?|scene|chapter|fable)\\b`, "iu")],
  ["social post", /\b(?:captions?|tweets?|hashtags?|linkedin posts?|instagram (?:posts?|bio|captions?)|facebook (?:posts?|ads?)|tiktok|social media (?:posts?|captions?|content)|x posts?|youtube (?:titles?|descriptions?|tags)|ad copy|slogans?|taglines?)\b/i],
  ["essay", new RegExp(`\\b${MAKE}${OF}(?:essay|article|blog(?: post)?|report|paper|speech|review|proposal|personal statement|statement of purpose|bio(?:graphy)?|abstract|introduction|conclusion|press release|product description|description|paragraph)\\b`, "iu")],
  ["names and ideas", new RegExp(`\\b(?:${MAKE}|list|show|any|some|what are|looking for|brainstorm)${OF}(?:names?|titles?|ideas|slogans|usernames?|topics|suggestions)\\b|\\bname ideas\\b`, "iu")],
  ["image prompt", /\b(?:midjourney|image prompt|prompt (?:for|to) (?:an? )?(?:image|picture|photo|ai art)|stable diffusion|dall-?e|flux prompt)\b/i],
  ["translation", /\b(?:translat\w+|traduc\w+|übersetz\w+)\b|\b(?:in|into|to) (?:english|spanish|french|german|italian|portuguese|chinese|japanese|korean|arabic|hindi|russian|urdu|turkish)\b\s*[:?.]?\s*$/i],
  ["summary", /\b(?:summari[sz]e|summary|tl;?dr|key (?:points|takeaways)|main points|condense)\b/i],
  ["rewrite", /\b(?:rewrite|re-?write|rephrase|reword|paraphrase|proofread|fix (?:the |my )?(?:grammar|spelling)|correct (?:the |my |this )?(?:grammar|text|sentence)|polish|improve (?:this|my|the)|make (?:this|it) (?:sound|more))\b/i],
];
const BARE = "^(?:(?:hey|hi|hello|ok(?:ay)?|please|pls|so)[\\s,!.]+)*(?:(?:an?|the|some|another|one|my|our|\\d+|few|two|three|four|five|ten|twenty)\\s+)*(?:[\\p{L}'’-]+\\s+){0,3}?";
const NAMED = [
  ["cover letter", "cover letters?"], ["email", "e-?mails?"], ["message", "(?:text message|thank you note|birthday (?:message|wish(?:es)?)|wedding toast|toast)"], ["song", "(?:song|lyrics|rap)"], ["poem", "(?:poems?|haikus?|sonnet|limerick|rhyme)"],
  ["script", "(?:video|youtube|podcast|movie) script"], ["story", "(?:bedtime |short |love |horror )?(?:story|stories|tale|fable)"], ["essay", "(?:essay|blog post|article|speech|eulogy|press release)"], ["names and ideas", "(?:names?|ideas|suggestions|nicknames|titles)"],
].map(([k, w]) => [k, new RegExp(`${BARE}${w}\\b\\s*(?:for|about|to|on|that|of|with|from|in|where|:|\\.|\\?|!|$)`, "iu")]);
export const askKind = (ask) => { for (const [k, re] of ASKS) if (re.test(ask)) return k; if (one(ask).length < 260) for (const [k, re] of NAMED) if (re.test(one(ask))) return k; return null; };

/** A name for the thing from the ask: its first real sentence, without the "can you please write me" in front. */
const INTABLE = /\s+(?:in|as|into|on|using|with|inside)\s+(?:an?\s+)?(?:(?:nice|simple|clean|clear|small|single|markdown|excel|comparison|\d+[- ]?col(?:umn)?s?)\s+)?(?:tables?|tabular|spreadsheet|chart)(?:\s+(?:form|format|layout|view|style))?$/i;
export function askTitle(ask) {
  let s = one(String(ask || "").replace(/```[\s\S]*?```/g, " ").split(/\n/).map((x) => x.trim()).filter(Boolean)[0] || "");
  const m = /^(.{12,140}?[.?!])(?:\s|$)/.exec(s);
  if (m) s = m[1];
  s = s.replace(/^(?:(?:hey|hi|hello|ok(?:ay)?|please|pls|so|now|and|then|also)[\s,!.]+)+/i, "").replace(/\s*[([][^)\]]*[)\]]?\s*$/, "")
    .replace(/^(?:can|could|would|will) (?:you|u) (?:please |pls |kindly )?/i, "").replace(/^i(?:'d| would)? (?:want|need|like)(?: you)? (?:to )?/i, "")
    .replace(/^(?:please |pls |kindly )/i, "").replace(/^(?:give|write|make|create|generate|show|draft|tell|build|get|find|help)(?: me)?(?: with| to)? (?:(?:a|an|the|some|my) )?/i, "")
    .replace(/^how (?:(?:do|can|should|would|could) (?:i|we|you)|to) (?!know\b|tell\b|feel\b|say\b|get\b|deal\b|cope\b|be\b|become\b)/i, "").replace(/[\s.?!:,;]+$/, "").replace(INTABLE, "");
  // "a memory game for my daughter that runs in the browser, with..." is a memory game for my daughter
  const k = /^((?:\S+\s+){2,}?\S{2,}?)(?:[,:;]\s|\s+(?:that|which|who|where|so (?:that|it|i)|because|based on|using the|i(?:'d|'m| am| have| want| need| start)|we (?:are|have|like)|make sure|it should)\s)/i.exec(s);
  if (k && !/^(?:how|what|why|when|who|which|is|are|do|does)\b/i.test(s)) s = k[1];
  return cap(cut(s, 70));
}

// ------------------------------------------------------------ each kind by its shape
export const QTY = /(?:^|\s|\()(?:\d+(?:[.,/]\d+)?|[¼½¾⅓⅔⅛]|a (?:pinch|handful|dash|few)|an?)\s*(?:[-–to]+\s*\d+(?:[.,/]\d+)?\s*)?(?:[¼½¾⅓⅔⅛]\s*)?(?:cups?|tbsps?|tablespoons?|tsps?|teaspoons?|g|gr|grams?|kg|ml|l|liters?|litres?|oz|ounces?|lbs?|pounds?|cloves?|cans?|sticks?|slices?|pinch|handful|dash|bunch|sprigs?|pieces?|large|medium|small|whole|cm|inch|packets?|pack|jar|gramos|cucharadas?|cucharaditas?|tazas?|dientes?|esslöffel|teelöffel|el|tl|prise|cuillères?|gousses?|łyżk\w*|szklank\w*|ząbk\w*|ст\.?\s?л|ч\.?\s?л|г|мл|шт|克|毫升|个|勺)(?:\b|\s|$|[.,)])/iu;
export const ING = /^(?:the )?(?:main |list of |you(?:'ll| will) need|what you(?:'ll| will)? need)?\s*(?:ingredients?|ingredientes|ingrédients|zutaten|ingredienti|składniki|ингредиенты|malzemeler|bahan(?:-bahan)?|材料|食材|재료|المكونات|المقادير|مكونات|सामग्री)(?![\p{L}\p{N}])/iu;
export const METHOD = /^(?:the )?(?:cooking |baking |step[- ]by[- ]step )?(?:instructions?|directions?|method|steps?|preparation|procedure|how to (?:make|cook|prepare)|instrucciones|preparación|elaboración|zubereitung|anleitung|préparation|preparazione|przygotowanie|sposób przygotowania|приготовление|cara membuat|yapılışı|做法|步骤|作り方|طريقة(?: التحضير| العمل)?|الخطوات)(?![\p{L}\p{N}])/iu;
const listAfter = (bs, i, max = 60) => { const out = []; for (let j = i + 1; j < bs.length && out.length < max; j++) { const b = bs[j]; if (b.type === "item" || b.type === "check") out.push(b); else if (b.type === "head" && out.length === 0) continue; else if (b.type === "head" && b.level === 7 && !METHOD.test(b.text)) continue; else break; } return out; };
const headBefore = (bs, i) => { for (let j = i - 1; j >= 0 && j >= i - 6; j--) if (bs[j].type === "head" && !/^(?:overview|introduction|notes?|summary|servings?|prep time)\b/i.test(bs[j].text)) return bs[j].text; return null; };

function recipes(bs, ask, chat, first) {
  const out = [];
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i], named = (b.type === "head" || (b.type === "item" && b.text.length < 40)) && ING.test(b.text);
    if (!named) continue;
    let ing = listAfter(bs, i).map((x) => x.text), end = i + 1;
    while (end < bs.length && !(bs[end].type === "head" && METHOD.test(bs[end].text)) && !(bs[end].type === "item" && METHOD.test(bs[end].text)) && end < i + 60) end++;
    if (!ing.length) ing = bs.slice(i + 1, end).filter((x) => x.type === "text" && QTY.test(x.text)).map((x) => bare(x.text));
    const steps = end < bs.length ? listAfter(bs, end).filter((x) => !(x.type === "item" && x.deep)).map((x) => x.text) : [];
    const measured = ing.filter((x) => QTY.test(` ${x}`)).length;
    if (ing.length < 3 || (measured < 2 && steps.length < 2)) continue;
    const near = bs.slice(Math.max(0, i - 8), end).map((x) => x.text || "").join("\n");
    const serves = /\b(?:serves|servings?|porciones|portionen|portions?)\b[^\d\n]{0,14}(\d+(?:\s*[-–]\s*\d+)?)/i.exec(near), makes = !serves && /\b(?:yields?|makes)\b[^\d\n]{0,10}(\d+)(?:\s*[-–]\s*\d+)?\s*([a-z]+(?: [a-z]+)?)?/i.exec(near);
    const DUR = "\\d+(?:[.,]\\d+)?(?:\\s*[-–]\\s*\\d+)?\\s*(?:hours?|hrs?|h|minutes?|mins?|min)\\b(?:\\s*(?:and )?\\d+\\s*(?:minutes?|mins?|min)\\b)?", total = /\btotal(?: time)?\b[^\d\n]{0,8}([^\n|]{2,40})/i.exec(near), part = (w) => (new RegExp(`\\b${w}[^\\d\\n]{0,8}(${DUR})`, "i").exec(near) || [])[1], cookT = part("(?:cook(?:ing)?|bak(?:e|ing))(?: time)?"), prepT = part("prep(?:aration)?(?: time)?");
    const alone = /\b(?:cook(?:ing)?|prep(?:aration)?|bak(?:e|ing))(?: time)?\b[^\d\n]{0,8}(\d[^\n|]{2,40})/i.exec(near);
    const time = total ? total[1] : prepT && cookT ? `${prepT} prep, ${cookT} cooking` : (cookT || prepT) && alone ? alone[1] : (new RegExp(`(?:^|[\\n·|•,])\\s*(${DUR})\\s*(?:$|[\\n·|•])`, "i").exec(bs.slice(Math.max(0, i - 5), i).map((x) => x.text || "").join("\n")) || [])[1] || (new RegExp(`\\b(?:time|takes|ready in|duration)\\b[^\\d\\n]{0,8}(${DUR})`, "i").exec(near) || [])[1];
    const unit = makes && makes[2] && !/^(?:servings?|people|persons?|portions?|minutes?|hours?|g|kg|ml|or|to|and)\b/i.test(makes[2]) ? makes[2].toLowerCase().replace(/ (?:with|of|in|or|and|for)$/, "") : null;
    out.push({ kind: "recipe", sure: "shape", title: titleOf(ask, bs, chat, headBefore(bs, i), true, first), ingredients: ing.map(flat), steps: steps.map(flat), serves: serves ? serves[1] : makes ? makes[1] : null, ...(unit ? { unit } : {}), time: time ? one(time) : null });
  }
  return out;
}

const HELLO = /^(?:\*\*)?(?:dear|hi|hello|hey|good (?:morning|afternoon|evening)|greetings|to whom it may concern|estimad[oa]s?|hola|querid[oa]|bonjour|cher|chère|sehr geehrte|liebe[rs]?|hallo|szanown[aiey]+|уважаем\w+|здравствуйте|gentile|olá|prezad[oa]s?|caro)(?![\p{L}\p{N}])[^\n]{0,70}[,:!،,—-]?\s*(?:\*\*)?$/iu;
const BYE = /^(?:\*\*)?(?:(?:with )?(?:best|kind(?:est)?|warm(?:est)?|many)?\s*(?:regards|wishes|thanks)|best|sincerely|yours (?:truly|sincerely|faithfully)|thank you(?: (?:so much|again|for your time)[^\n]{0,40})?|thanks(?: (?:so much|again))?|cheers|respectfully(?: yours)?|warmly|love|take care|talk soon|see you[^\n]{0,20}|atentamente|saludos(?: cordiales)?|un saludo|cordialement|bien à vous|mit freundlichen grüßen|viele grüße|z poważaniem|pozdrawiam|с уважением|cordiali saluti|atenciosamente)\s*[,.!،,]?\s*(?:\*\*)?$/iu;
const SUBJECT = /^\s*(?:\*\*|#+\s*)?(?:email )?(?:subject(?: line)?|asunto|betreff|objet|oggetto|temat|тема|assunto)\s*(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*(.+)$/iu;
function emails(answer, ask, bs, chat, first) {
  const L = String(answer).replace(/```\w*\n?/g, "").split("\n").map((x) => x.replace(/^\s*>\s?/, "").trim()), out = [];
  let from = 0;
  for (let i = 0; i < L.length; i++) {
    const s = SUBJECT.exec(L[i]), h = !s && HELLO.test(L[i]) && L[i].length < 90;
    if (!s && !h) continue;
    if (i < from) continue;
    let end = -1;
    for (let j = i + 1; j < Math.min(L.length, i + 90); j++) { if (BYE.test(L[j])) { end = j; break; } if (j > i + 1 && SUBJECT.test(L[j])) { end = j - 1; break; } if (/^(?:-{3,}|\*{3,}|#{1,3}\s)/.test(L[j]) && j > i + 3) { end = j - 1; break; } }
    const hello = s && L.slice(i + 1, i + 6).some((x) => HELLO.test(x));
    if (s && !hello && !(end >= 0 && BYE.test(L[end]))) continue;
    if (end < 0) { if (!(s && hello)) continue; end = Math.min(L.length - 1, i + 60); }
    const body = L.slice(s ? i + 1 : i, Math.min(L.length, end + 3)).join("\n").trim();
    if (body.length < 60) continue;
    if (h && !BYE.test(L[end])) continue;
    const k = askKind(ask), kind = k === "cover letter" || /\bcover letter\b/i.test(answer.slice(0, 300)) ? "cover letter" : k === "letter" && !s ? "letter" : "email";
    out.push({ kind, sure: "shape", title: s ? cut(bare(s[1]).replace(/(.{8,}?)(?:[,\s]+(?:number|no\.?|nr\.?|#|ref\.?))?(?:\s*[-–—:|,]|\s+(?:at|for|to|from|with|on|in|about|by))?\s*\[[^\]]*\]\s*$/, "$1")) : titleOf(ask, bs, chat, null, false, first), subject: s ? bare(s[1]) : null, body });
    from = end + 1;
  }
  return out;
}

const SETS = /\b\d+\s*(?:sets?|series|sätze|serie|подход\w*)\b|\b\d+\s*[x×]\s*(?:\d+(?:\s*[-–]\s*\d+)?|max|amrap|failure)\b|\b\d+(?:\s*[-–]\s*\d+)?\s*(?:reps?|repetitions?|repeticiones|wdh|повтор\w*)\b/i;
const EXER = /\b(?:squats?|deadlifts?|bench|press(?:es)?|rows?|curls?|lunges?|planks?|push[- ]?ups?|pull[- ]?ups?|chin[- ]?ups?|crunch(?:es)?|sit[- ]?ups?|burpees?|jump(?:s|ing jacks?)?|raises?|extensions?|dips?|flyes?|flys?|thrusts?|bridges?|swings?|kettlebells?|dumbbells?|barbell|pulldowns?|pushdowns?|shrugs?|step[- ]?ups?|leg (?:press|curl)|mountain climbers?|russian twists?|cat[- ]?cows?|bird[- ]?dogs?|child'?s pose|dead ?bugs?|wall sits?|hip hinges?|stretch(?:es)?|clam ?shells?|sentadillas?|flexiones|dominadas|kniebeugen|liegestütze|приседани\w*|отжимани\w*|жим|тяга|пресс)\b/i;
const MEAL = /^(?:\W*)(?:breakfast|lunch|dinner|snacks?|desayuno|almuerzo|cena|frühstück|mittagessen|abendessen|petit[- ]déjeuner|déjeuner|dîner|śniadanie|obiad|kolacja|завтрак|обед|ужин|早餐|午餐|晚餐)(?![\p{L}\p{N}])/iu;
const DAYHEAD = /^(?:\W*)(?:(days?|nights?|week-?ends?|weeks?|months?|phase|stage|sprint|días?|semanas?|tage?|wochen?|jours?|semaines?|dzień|dni|tydzień|tygodnie|день|дни|неделя|недели|giorn[oi]|settiman[ae]|dias?|第(?=\s*\d+\s*(?:天|日|周|週|阶段|階段)))\s*(\d+|one|two|three)|(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun|lunes|martes|miércoles|montag|dienstag|lundi|mardi)(?![\p{L}\p{N}]))/iu;
const T1 = "\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.)|\\d{1,2}:\\d{2}";
const CLOCK = new RegExp(`^\\W*(?:${T1})\\s*(?:(?:[-–—]|to)\\s*(?:${T1}|\\d{1,2})\\s*)?(?:[:|)\\]–—-]|\\*\\*|\\s[A-Z])`, "i");

const TRAVEL = /\b(?:trips?|travel(?:l?ing)?|itinerary|vacation|holidays? in|sightseeing|honeymoon|road ?trip|(?:\d+|two|three|four|five|six|seven|a few|one)[- ](?:days?|nights?|weeks?|week-?end) in \p{L}+|weekend in \p{L}+|viaje|itinerario|voyage|itinéraire|reise(?:plan)?|urlaub|viagem|roteiro|viaggio|podróż\w*|wypraw\w*|wyciecz\w*|поездк\w*|путешеств\w*|маршрут)\b/iu;
const PART = /^\W*(early morning|late morning|mid[- ]?morning|mid[- ]?afternoon|late afternoon|morning|noon|midday|afternoon|evening|night|breakfast|brunch|lunch|dinner|supper|pre-?workout|post-?workout|(?:morning |afternoon |evening )?snacks?|dessert|warm[- ]?up|cool[- ]?down|main (?:set|workout)|rest|mañana|tarde|noche|desayuno|almuerzo|merienda|cena|morgens?|mittags?|abends?|frühstück|mittagessen|abendessen|matin|midi|après-midi|soir|petit[- ]déjeuner|déjeuner|dîner|завтрак|обед|ужин|утро|день|вечер|早餐|午餐|晚餐|上午|下午|晚上)(?:\s*\(([^)]{1,30})\))?\s*(?:[:：]|\s[-–—]\s|$)\s*/iu;
const REST = /\b(?:rest|recover[^\d]{0,12}|descanso)\s*:?\s*(\d+(?:\s*[-–]\s*\d+)?)\s*(s|secs?|seconds?|"|m|mins?|minutes?)\b|\b(\d+(?:\s*[-–]\s*\d+)?)\s*(s|secs?|seconds?|mins?|minutes?)\s*rest\b/i;
/** "Bench press: 4 x 6-8, rest 2 min" -> { text: "Bench press", sets: 4, reps: "6-8", rest: 120 } */
export function setsOf(t) {
  let m = /(\d+)\s*(?:sets?|series|sätze)\s*(?:of|de|x|×|\*|à|,|:)?\s*(\d+(?:\s*[-–to]+\s*\d+)?\s*(?:(?:reps?|repetitions?|s(?:ec(?:onds?)?)?|min(?:utes?)?|m|breaths?)(?![a-z])|(?:per|each|\/)[^,;.()]{0,14})?|amrap|max|failure)?/i.exec(t)
    || /(\d+)\s*[x×]\s*(\d+(?:\s*[-–]\s*\d+)?\s*(?:(?:reps?|s(?:ec(?:onds?)?)?|min(?:utes?)?|m)(?![a-z]))?|amrap|max|failure)/i.exec(t);
  if (!m || Number(m[1]) > 20) return null;
  const r = REST.exec(t), n = r && Number(String(r[1] || r[3]).split(/[-–]/)[0]), u = r && (r[2] || r[4]);
  const name = one(t.slice(0, m.index).replace(/\s*[:(–—-]+\s*$/, "")) || one(t.slice(m.index + m[0].length).replace(/^[\s:)–—-]+/, "")).split(/[,(]/)[0];
  if (!name) return null;
  return { text: name, sets: Number(m[1]), reps: m[2] ? one(m[2]).replace(/\s*(?:reps?|repetitions?)$/i, "") : null, rest: n ? (/^m/i.test(u) ? n * 60 : n) : null };
}
/** One line of a day: its hour or part of the day in front, and what it says. */
function lineOf(t, workout) {
  t = flat(bareStart(t));
  const p = PART.exec(t);
  if (p && p[0].length < t.length) return { time: cap(p[1].toLowerCase()) + (p[2] ? ` (${p[2]})` : ""), text: t.slice(p[0].length) };
  const c = new RegExp(`^\\W*((?:${T1})(?:\\s*(?:[-–—]|to)\\s*(?:${T1}|\\d{1,2}))?)\\s*(?:[:|)\\]–—-]+\\s*|\\s+)`, "i").exec(t);
  if (c && c[0].length < t.length) return { time: one(c[1]), text: t.slice(c[0].length) };
  const w = workout ? setsOf(t) : null;
  return w || { text: t };
}
const bareStart = (t) => String(t || "").replace(/^\s*(?:[-•·*]|\d+[.)])\s+/, "").replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, "");
const FIGURE = /^[^\p{L}\d]{0,4}\d[\d.,\s]*(?:%|[kmb]n?|[$€£¥₹₽]|usd|eur)?\W*$/iu;
const figures = (b) => { const c = b.rows.flatMap((r) => r.slice(1)).filter(Boolean); return c.length > 0 && c.filter((x) => FIGURE.test(x)).length >= c.length * 0.4; };
const dayOf = (b) => { const t = b.lead || b.text || "", m = DAYHEAD.exec(t); return m && (b.type === "head" || b.lead || (t.length < 80 && (b.type === "text" || b.type === "item"))) ? m : null; };
const rota = (b) => b.head.filter((h) => DAYHEAD.test(h)).length >= 2 && b.rows.filter((r) => CLOCK.test(`${r[0]}:`) || PART.test(`${r[0]}:`) || MEAL.test(r[0] || "")).length < b.rows.length * 0.5;
/** The days (or weeks) of a plan with their lines, and the notes after it. A table gives its rows, or its columns when
 * the days run along the top. */
export function daysOf(bs, kind) {
  const days = [], notes = [], used = [], workout = kind === "workout", dated = bs.some(dayOf);
  let cur = null, top = 0, last = null;
  const open = (name) => { cur = { name: cut(flat(name), 90), lines: [] }; days.push(cur); };
  for (const b of bs) {
    if (b.type === "code" || b.type === "rule" || (b.type === "table" && ((!workout && figures(b)) || (kind === "plan" && rota(b))))) continue;
    if (b.type === "table") {
      // a plan's own table has its days or its hours; any other table in the answer stays a table
      if (kind === "plan" && b.rows.filter((r) => DAYHEAD.test(r[0] || "")).length < Math.max(2, b.rows.length * 0.5) && b.head.filter((h) => DAYHEAD.test(h)).length < 2 && !b.head.some((h) => /^(?:time|hour|when|hora|uhrzeit|zeit|heure)\b/i.test(h))) continue;
      used.push(b);
      const down = b.rows.filter((r) => DAYHEAD.test(r[0] || "")).length, along = b.head.filter((h) => DAYHEAD.test(h)).length;
      if (along >= 2) {
        b.head.forEach((h, k) => { if (!DAYHEAD.test(h)) return; open(h); for (const r of b.rows) if (r[k]) cur.lines.push({ ...(k && r[0] ? { time: r[0] } : {}), text: r[k] }); });
      } else if (down >= Math.max(2, b.rows.length * 0.5)) {
        for (const r of b.rows) {
          if (DAYHEAD.test(r[0] || "") || !cur) open(r[0] || "");
          r.slice(1).forEach((c, k) => { if (c && c !== "-" && c !== "—") cur.lines.push({ ...(b.head.length > 2 ? { time: b.head[k + 1] } : {}), text: c }); });
        }
      } else {
        if (!cur) open(last || "");
        const h = b.head.map((x) => x.toLowerCase()), at = (re) => h.findIndex((x) => re.test(x)), si = at(/\bsets?\b|series|sätze/), ri = at(/\breps?\b|repet|wdh/), re = at(/\brest\b|descanso|pause/);
        const ti = at(/^(?:time|hour|when|hora|uhrzeit|zeit|heure)\b/), ni = h.findIndex((x, k) => k !== ti && !/^(?:#|no\.?|order)$/.test(x));
        for (const r of b.rows) {
          if (workout && si >= 0) {
            const sec = REST.exec(`rest ${r[re] || ""}`) || [], n = Number(String(sec[1] || "").split(/[-–]/)[0]);
            cur.lines.push({ text: r[ni], sets: Number((/\d+/.exec(r[si]) || [])[0]) || null, reps: ri >= 0 && ri !== si ? r[ri] : (/[x×]\s*(.+)$/.exec(r[si]) || [])[1] || null, rest: n ? (/^m/i.test(sec[2]) ? n * 60 : n) : null });
          } else cur.lines.push({ ...(ti >= 0 ? { time: r[ti] } : {}), text: r.filter((c, k) => c && k !== ti).join(" · ") });
        }
      }
      continue;
    }
    const d = dayOf(b);
    if (d) {
      const t = b.lead || b.text;
      if (b.type === "head") { if (!top || b.level < top) top = b.level; }
      open(t);
      if (b.rest) cur.lines.push(lineOf(b.rest, workout));
      continue;
    }
    if (b.type === "head") {
      last = b.text;
      if (workout && !dated) { cur = null; continue; }   // sets with no days: each heading starts its own group
      if (cur && top && b.level <= top) { cur = null; notes.push({ head: b.text }); continue; }   // the days are over
      if (cur) cur.lines.push(PART.test(`${b.text}:`) || cur.lines.length || workout ? { head: true, text: b.text } : { text: b.text });
      else if (notes.length) notes.push({ head: b.text });
      continue;
    }
    if (cur) { if (b.text.length > 1) { const deep = b.type === "item" && b.deep; const l = lineOf(b.raw ? b.raw.trim() : b.text, workout); if (deep) l.deep = true; cur.lines.push(l); } }
    else if (workout && setsOf(b.text)) { open(last || ""); cur.lines.push(lineOf(b.raw.trim(), workout)); }
    else if (days.length) notes.push({ text: b.text });
  }
  return { days: days.filter((x) => x.lines.length || x.name), notes: notes.filter((x) => x.text || x.head).slice(0, 40), used };
}
const ABOUT = /\b(?:schedules?|timetable|routine|plan(?:ner|ning)?|agenda|itinerary|time ?line|program(?:me)?|run of show|my (?:day|week|morning|evening)|day(?: trip| out)?|week(?:ly|end)?|daily|horario|rutina|agenda|tagesablauf|zeitplan|emploi du temps|расписание|план)\b/iu;
function plans(bs, ask) {
  const lines = bs.filter((b) => b.type !== "code" && b.type !== "table" && b.type !== "rule"), tables = bs.filter((b) => b.type === "table"), rows = tables.flatMap((b) => b.rows.map((r) => r.join(" | ")));
  const text = [...lines.map((b) => b.text || ""), ...rows];
  const sets = text.filter((l) => SETS.test(l) && EXER.test(l)).length, bySets = lines.filter((b) => b.type === "item" && b.text.length < 110 && setsOf(b.text)).length;
  const meals = text.filter((l) => MEAL.test(l) || (l.match(/\b(?:breakfast|lunch|dinner)\b/gi) || []).length >= 2).length + tables.filter((b) => b.head.filter((h) => MEAL.test(h)).length >= 2).length * 3;
  const key = (m) => m[0].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const days = new Set(lines.map(dayOf).filter(Boolean).map(key));
  for (const b of tables) if (!figures(b) && !rota(b)) for (const c of [...b.rows.map((r) => r[0] || ""), ...b.head]) { const m = DAYHEAD.exec(c); if (m) days.add(key(m)); }
  const clocks = /\d\s*-->\s*\d/.test(text.join("\n")) ? 0 : text.filter((l) => CLOCK.test(l)).length;
  const tableHead = tables.map((b) => b.head.join(" ").toLowerCase()).join(" ");
  const travel = TRAVEL.test(ask) || TRAVEL.test((bs.find((b) => b.type === "head") || {}).text || "");
  const learn = /\b(?:study|studying|learn(?:ing)?|exam|course|curriculum|syllabus|lessons?|revision|estudi\w*|lernplan|apprendre)\b/i.test(ask), train = /\b(?:workouts?|work out|training (?:plan|program(?:me)?|schedule)|gym|exercise|(?:half[- ])?marathon|couch to|[51]0?k (?:run|plan|training)|running plan|strength (?:plan|program)|trainingsplan|entrenamiento|rutina de ejercicios?)\b/i.test(ask);
  const kind = sets >= 3 || (sets >= 1 && bySets >= 4) || (bySets >= 4 && (train || /\b(?:routine|stretch\w*|mobility|rehab|physio\w*|yoga|warm[- ]?up)\b/i.test(ask))) || (/\bsets?\b/.test(tableHead) && /\breps?\b/.test(tableHead)) || (train && days.size >= 2 && !learn) ? "workout" : learn && days.size >= 3 ? "study plan" : travel && days.size >= 2 ? "trip"
    : meals >= 3 && (days.size >= 1 || /meal|diet|calorie|food|eat/i.test(ask)) ? "meal plan"
    : days.size >= 3 || (days.size >= 2 && clocks >= 4) || (clocks >= 4 && ABOUT.test(`${ask} ${(bs.find((b) => b.type === "head") || {}).text || ""}`)) ? "plan" : null;
  if (!kind) return null;
  const { days: got, notes, used } = daysOf(bs, kind);
  if (!got.length) {   // hours with no day around them: one day, in order
    const l = lines.filter((b) => CLOCK.test(b.text) || MEAL.test(b.text)).map((b) => lineOf(b.raw ? b.raw.trim() : b.text, kind === "workout"));
    if (l.length < 3) return null;
    got.push({ name: "", lines: l });
  }
  // a story told day by day has no lists under its days: the days of a plan do
  if (kind === "plan" && askKind(ask) === "story") return null;
  if (kind === "plan" && clocks < 4 && got.reduce((n, d) => n + d.lines.length, 0) < got.length * 1.5) return null;
  if (got.length === 1 && !DAYHEAD.test(got[0].name)) got[0].name = "";
  return got.some((d) => d.lines.length) ? { kind, days: got, notes, used } : null;
}

const LANGNAME = { js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", py: "Python", python: "Python", html: "Web page", css: "CSS", sql: "SQL", bash: "Command", sh: "Command", shell: "Command", powershell: "Command", json: "JSON", yaml: "YAML", cpp: "C++", "c++": "C++", c: "C", cs: "C#", csharp: "C#", java: "Java", php: "PHP", go: "Go", rust: "Rust", r: "R", vba: "VBA", excel: "Formula", lua: "Lua", kotlin: "Kotlin", swift: "Swift", jsx: "React", tsx: "React", dart: "Dart", ruby: "Ruby", latex: "LaTeX", tex: "LaTeX", mermaid: "Diagram", svg: "Picture (SVG)", xml: "XML", matlab: "MATLAB" };
const CODEY = /[;{}]\s*$|^\s*(?:def |class |import |from \w+ import|function |const |let |var |if \(|for \(|while \(|return |#include|public |private |SELECT |INSERT |UPDATE |<\/?[a-z]+[\s>])/im;
/** A page's own name, when it says something: its <title>, or the first heading on it */
const PLAINPAGE = /^(?:(?:my |new |the )?(?:document|page|web ?(?:page|site)|html(?:5)?(?: \w+)?|app|project|title|site|test|demo|example|index)(?: title| name| here)?|untitled.*|home(?: ?page)?|your .*|\{.*|\[.*|lorem .*|hello,? world!?|welcome!?)$/i;
const CODES = { amp: "&", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", middot: "·", bull: "•", copy: "©" };
function pageName(html) {
  for (const re of [/<title[^>]*>([^<]{2,100})<\/title>/i, /<h1[^>]*>([\s\S]{2,200}?)<\/h1>/i]) {
    const m = re.exec(html), n = m && flat(m[1].replace(/<[^>]*>/g, " ").replace(/&#(\d{2,6});/g, (_, c) => String.fromCodePoint(Number(c))).replace(/&(\w+);/g, (all, w) => CODES[w] || all));
    if (n && goodName(n) && !PLAINPAGE.test(n)) return n;
  }
  return null;
}
function codes(bs, ask, chat, first) {
  const good = bs.map((b, i) => ({ b, i })).filter(({ b }) => b.type === "code" && b.text.trim() && (!PLAIN.test(b.lang) || CODEY.test(b.text) || FORMULA.test(b.text)));
  if (!good.length) return [];
  const lines = good.reduce((n, { b }) => n + b.text.split("\n").filter((l) => l.trim()).length, 0);
  if (lines < 3 && !good.some(({ b }) => FORMULA.test(b.text))) return [];
  const big = good.reduce((a, x) => (x.b.text.length > a.b.text.length ? x : a));
  const page = good.some(({ b }) => /<html|<!doctype|<body|<canvas/i.test(b.text));
  const lang = page ? "Web page" : FORMULA.test(big.b.text) ? "Formula" : LANGNAME[big.b.lang] || (big.b.lang ? cap(big.b.lang) : "Code");
  const own = page && pageName(good.map(({ b }) => b.text).find((x) => /<title|<h1/i.test(x)) || "");
  return [{ kind: lang === "Command" && lines < 8 ? "command" : "code", sure: "shape", lang, title: cut(own || "", 74) || titleOf(ask, bs, chat, headBefore(bs, big.i), false, first) || lang, lines,
    files: good.map(({ b }) => ({ lang: b.lang || (/<html|<!doctype/i.test(b.text) ? "html" : ""), name: b.name || null, text: b.text })) }];
}

const OPTION = /^\s*(?:[-*•]\s+)?(?:\*\*|\*)?\(?([A-Ha-h])[).:]\)?(?:\*\*|\*)?\s*(\S.*)$/;
const INLINE = /(?:^|\s)\(?A[).]\)?\s*(.{1,120}?)\s+\(?B[).]\)?\s*(.{1,120}?)\s+\(?C[).]\)?\s*(.{1,120}?)(?:\s+\(?D[).]\)?\s*(.{1,120}?))?\s*$/;
const ANSWER = /^\W*(?:the )?(?:correct |right )?(?:answer|ans|solution|respuesta(?: correcta)?|réponse|(?:richtige )?antwort|ответ|答案|resposta)\s*[:：=–-]\s*(?:\*\*)?\s*(.+)$/iu;
const BECAUSE = /^\W*(?:explanation|why|reason(?:ing)?|rationale|because|explicación|erklärung|explication|объяснение|解析)\s*[:：–-]\s*(?:\*\*)?\s*(.+)$/iu;
const KEY = /^\W*(?:answer key|answers?|solutions?|key|respuestas|lösungen|réponses|ответы|答案)\s*(?:\([^)]*\))?\s*[:：]?\s*\W*$/iu;
const RIGHT = /\s*(?:✅|✔️?|☑|✓|\((?:correct|right|answer|correct answer)\)|←\s*correct)\s*/iu;
const asQuestion = (t) => flat(bareStart(String(t).replace(/^\s*>\s?/, ""))).replace(/^(?:question|q|pregunta|frage|вопрос)\s*\d*\s*[.:)-]\s*/iu, "").replace(/^\d+\s*[.)]\s*/, "").trim();
/** [{ q, options, answer (index), a (words), why }] from questions with options, or from question and answer pairs */
export function quizOf(answer) {
  const out = [], L = String(answer).split("\n");
  let cur = null, last = "", keyAt = -1;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (!l.trim()) continue;
    if (KEY.test(l) && out.length >= 2) { keyAt = i; break; }
    const line = INLINE.exec(l), o = !line && OPTION.exec(l), k = o ? o[1].toLowerCase().charCodeAt(0) - 97 : -1;
    if (line) {
      const before = l.slice(0, line.index).trim();
      cur = { q: asQuestion(before.length > 5 ? before : last), options: line.slice(1).filter(Boolean).map((x) => flat(x)), answer: null };
      if (cur.q) out.push(cur);
      continue;
    }
    if (o && (k === 0 || (cur && k === cur.options.length))) {
      if (k === 0) { cur = { q: asQuestion(last), options: [], answer: null }; if (cur.q) out.push(cur); }
      const right = RIGHT.test(o[2]), strong = /^\s*(?:[-*•]\s+)?\*\*.*\*\*\s*$/.test(l);
      cur.options.push(flat(o[2].replace(RIGHT, " ").replace(/\*\*\s*$/, "")));
      if (right) cur.answer = k; else if (strong) (cur.strong ||= []).push(k);
      continue;
    }
    const a = ANSWER.exec(l), w = !a && BECAUSE.exec(l);
    if (a) {
      const t = flat(a[1]), m = /^\(?([A-Ha-h])\)?(?:[).:\s–-]|$)/.exec(t);
      if (cur && cur.options.length) { if (m && m[1].toLowerCase().charCodeAt(0) - 97 < cur.options.length) cur.answer = m[1].toLowerCase().charCodeAt(0) - 97; else { const at = cur.options.findIndex((x) => x.toLowerCase() === t.toLowerCase().replace(/[.*]+$/, "")); if (at >= 0) cur.answer = at; else cur.a = t; } }
      else if (last) { out.push({ q: asQuestion(last), options: [], answer: null, a: t }); cur = out[out.length - 1]; last = ""; }
      continue;
    }
    if (w) { if (cur) cur.why = flat(w[1]); continue; }
    // "Q: ... A: ..." cards
    const qa = /^\W*(?:Q|Front|Question|Term)\s*\d*\s*[:.)]\s*(?:\*\*)?\s*(.+)$/i.exec(l);
    if (qa) { last = qa[1]; cur = null; const n = L.slice(i + 1).find((x) => x.trim()) || "", b = /^\W*(?:A|Back|Answer|Definition)\s*\d*\s*[:.)]\s*(?:\*\*)?\s*(.+)$/i.exec(n); if (b && !OPTION.test(L.slice(i + 1).filter((x) => x.trim())[1] || "")) { out.push({ q: asQuestion(last), options: [], answer: null, a: flat(b[1]) }); last = ""; i = L.indexOf(n, i + 1); } continue; }
    last = l;
  }
  // options in bold: the answer, when each question has just one
  if (out.length && out.every((x) => x.answer == null) && out.filter((x) => x.strong && x.strong.length === 1).length >= out.length * 0.7) for (const x of out) if (x.strong && x.strong.length === 1) x.answer = x.strong[0];
  for (const x of out) delete x.strong;
  // the answers listed at the end: "1. B  2. C" or one a line
  const tail = keyAt >= 0 ? L.slice(keyAt + 1) : [];
  if (tail.length && out.some((x) => x.answer == null)) {
    const all = [...tail.join("\n").matchAll(/(?:^|[\s,;|*(])(\d{1,3})\s*[.):\-–]*\s*\**\s*\(?([A-Ha-h])\b\)?(?=[\s).,;:*\-–|]|$)/gm)], withOptions = out.filter((x) => x.options.length);
    for (const m of all) { const x = withOptions[Number(m[1]) - 1], k = m[2].toLowerCase().charCodeAt(0) - 97; if (x && x.answer == null && k < x.options.length) x.answer = k; }
    if (!all.length) { const t = tail.filter((x) => /^\s*(?:\d+[.)]|[-*])\s+/.test(x)).map((x) => flat(bareStart(x))); if (t.length === out.length) out.forEach((x, i) => { x.a ||= t[i]; }); }
  }
  return out.filter((x) => x.options.length >= 2 || x.a);
}
/** how many questions have their own options, A then B then C */
const questions = (answer) => quizOf(answer).filter((x) => x.options.length >= 3).length;
// ------------------------------------------------------------ names, and the thing without the talk around it
const VAGUE = /^(?:yes|no|ok(?:ay)?|sure|next|more|again|continue|go on|thanks?|please|another|do it|go ahead|proceed|same|si|sí|да|ja|oui|sim|and|but|it|this|that)\b/i;
const EDIT = /^(?:(?:now|ok(?:ay)?|please|pls|and|but|also|great|good|nice|thanks?|perfect|hmm+|can you|could you|i want you to|you)[\s,!.]+)*(?:please )?(?:make (?:it|this|that|them|the|each|sure|day)|shorten|lengthen|rewrite|redo|change|replace|remove|delete|add|fix|update|include|convert (?:it|this)|turn (?:it|this)|shorter|longer|simpler|simplify|less|more (?!recipes|ideas|names|options|examples|questions)|try again|again|instead|don'?t|without|expand|improve|adjust|edit|modify|swap|keep|move|use |put |i (?:only|just|don'?t|have|meant)|it(?:'s| is| should)|not |too )/i;
const TALK = /^\W{0,3}(?:sure(?: thing)?|certainly|of course|absolutely|definitely|great|perfect|awesome|okay|ok|alright|got it|no problem|happy to|glad to|yes|i'd be (?:happy|glad)|here(?:['’]s| is| are| you go| it is)|below (?:is|are)|let(?:['’]s| me)|thank you|thanks for|claro|aquí|por supuesto|natürlich|gerne|hier (?:ist|sind)|bien sûr|voici|конечно|вот)(?![\p{L}])/iu;
const BYETALK = /^\W{0,3}(?:let me know|feel free|would you like|if you(?:['’]d| would)? (?:like|want|need|prefer|have)|do you want|want me to|shall i|should i|i can (?:also|help)|hope (?:this|that|it)|i hope|just let me|just say|happy to|need (?:any|it|more|help)|is there anything|which (?:one|of these)|avísame|si quieres|¿(?:quieres|te gustaría)|lass mich|möchtest du|n['’]hésitez|si vous|voulez-vous|дайте знать|если (?:хотите|нужно))(?![\p{L}])/iu;
const GENERIC = /^(?:overview|introduction|intro|summary|notes?|tips?|(?:the )?(?:table|recipe|email|draft|code|plan|itinerary|schedule|list|results?|output|answer|solution|example|examples)|explanation|conclusion|title|subject|steps?|step\s*\d.*|part\s*\d+|section\s*\d+|explanation of .{0,40}|breakdown.{0,24}|how (?:it|this|the \w+) works|step[- ]by[- ]step.{0,24}|(?:additional|extra|more|some|helpful|useful|quick|final|important|general|other|further) (?:tips?|notes?|considerations|information|resources|details|features|options|examples|points)|(?:example )?usage(?: example)?|requirements|option\s*\w|version\s*\w+|(?:the )?(?:full|complete|final|updated|revised|new|corrected|improved)(?: \w+){0,2}|key .{0,24}|pros|cons|ingredients?|instructions?|directions?|method|preparation|equipment|.{0,2})$/i;
/** "Here's a 5-day Tokyo itinerary:" says its own name */
const spoken = (t) => { const m = /\bhere(?:['’]s| is| are) (?:an?|the|your|my|some)?\s*((?:[^.:!?]|[.:!?](?=\S)){6,80}?)(?:[:.!]|\s(?:for you|that|which|based|with|to help|tailored|designed)\b|$)/i.exec(String(t || "").split("\n")[0]); const n = m && flat(m[1]).replace(/^(?:an?|the|your|my|some)\s+/i, ""); return n && n.split(" ").length >= 2 && !/^(?:updated|revised|full|complete|improved|corrected)?\s*(?:version|code|script|table|list|email|answer|one|example)\b/i.test(n) ? cap(n) : null; };
const goodName = (t) => !!t && !GENERIC.test(t) && !TALK.test(t) && !DAYHEAD.test(t) && t.split(" ").length <= 16 && /[\p{L}]{2}/u.test(t);
const EMPTYWORD = /^(?:an?|the|your|my|some|and|or|of|with|for|in|to|\d+|one|two|three|four|five|six|seven|ten|days?|weeks?|months?|minutes?|hours?|steps?|day by day|plans?|recipes?|tables?|lists?|itinerar(?:y|ies)|schedules?|guides?|breakdown|comparisons?|overview|versions?|drafts?|examples?|summary|ways?|sets?|e-?mails?|messages?|letters?|code|scripts?|answers?|workouts?|routines?|quiz(?:zes)?|checklists?|ideas?|options?|suggestions?|outlines?|templates?|samples?|text|results?|info(?:rmation)?|details?|data|page|website|app|game|relaxed|simple|quick|easy|detailed|basic|short|long|full|complete|clean|clear|updated|revised|new|nice|good|great|better|balanced|structured|comprehensive|concise|beginner|friendly|suggested|possible|rough|general|brief|compact|professional|polite|warm|formal|casual|practical|realistic|solid|sample|side|by|organi[sz]ed|well|step|follow|use|high|level|working|single|file|self|contained|html|modern|responsive|formatted|weekly|daily)$/i;
const says = (t) => t.split(/[\s/–-]+/).some((w) => { const v = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""); return v && !EMPTYWORD.test(v); });
/** The thing's name: the heading over it, or the ask when it says what it is, or the chat's own name. shape: the
 * heading counts more than the ask (a recipe's, a table's), else the ask first ("A story about a fox"). */
function titleOf(ask, bs, chat, near = null, shape = false, first = false) {
  const q = one(ask), a = askTitle(ask), said = a.split(" ").filter((w) => /[\p{L}\p{N}]/u.test(w)).length >= 2 && !VAGUE.test(q) && !EDIT.test(q) && !/^[-–•*#`{<\[|"“]/.test(q) && !/^(?:here|the following|below|this is|act as|you are|i am|i'm|we|what|why|is|are|does|do|how about)\b/i.test(a) && !/^(?:put|show|list|organi[sz]e|convert|turn|arrange|format|present|display|summari[sz]e|compare)\s+(?:all )?(?:this|it|that|them|these|those|everything|the (?:data|information|info|following|above|results?|two|three|both))$/i.test(a) ? a : null;
  const head = [near, ...bs.filter((b) => b.type === "head" && b.level < 7).map((b) => b.text)].map((t) => t && flat(t).replace(/^(?:recipe|title|table \d+|subject)\s*[:–-]\s*/i, "")).find(goodName);
  const say = spoken((bs.find((b) => b.type === "text") || {}).text);
  const named = chat && goodName(one(chat)) && !VAGUE.test(one(chat)) ? one(chat) : null;
  const full = say && says(say) ? say : null;
  const order = shape ? [head, full, first && named, said, named, say] : [first && named, said, head, full, named, say];
  return cut(order.find(Boolean) || a || "", 74);
}
/** The words of the thing itself: no "Sure! Here's..." before it, no "Let me know if..." after it. */
export function tidy(answer) {
  const P = String(answer || "").replace(/\r\n?/g, "\n").trim().split(/\n[ \t]*\n/), rule = /^\s*([-*_])(\s*\1){2,}\s*$/;
  for (let n = 0; n < 3 && P.length > 1; n++) {
    if (rule.test(P[0])) P.shift();
    else if (TALK.test(P[0]) && P[0].length < 280 && !/\n/.test(P[0].trim())) P.shift();
    else { const l = P[0].split("\n"); if (l.length > 1 && TALK.test(l[0]) && l[0].length < 200) P[0] = l.slice(1).join("\n"); break; }
  }
  for (let n = 0; n < 4 && P.length > 1; n++) { const e = P[P.length - 1]; if (rule.test(e) || (BYETALK.test(e) && e.length < 460)) P.pop(); else break; }
  let t = P.join("\n\n").trim();
  const f = /^```[^\n]*\n([\s\S]*?)\n```$/.exec(t) || (/^(?:>[^\n]*(?:\n|$))+$/.test(t) ? [0, t.replace(/^>\s?/gm, "")] : null);
  return (f ? f[1] : t).trim();
}
/** Several takes on one text ("Option 1", "Version B", or a numbered list of them) */
function takes(text) {
  const out = [], L = text.split("\n");
  const h = /^\s*(?:#{1,6}\s*)?(?:\*\*)?\s*((?:option|version|variant|variation|alternative|example|draft|opción|versión|variante)\s*#?\s*(?:\d+|[A-Z])\b[^\n*]{0,50}?)(?:\*\*)?\s*[:：–-]?\s*(?:\*\*)?\s*(.*)$/i;
  let cur = null;
  for (const l of L) { const m = h.exec(l); if (m) { cur = { name: flat(m[1]).replace(/[:\s–-]+$/, ""), text: m[2] ? `${m[2]}\n` : "" }; out.push(cur); } else if (cur && !/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) cur.text += `${l}\n`; }
  if (out.length >= 2) return out.map((x) => ({ name: x.name, text: tidy(x.text.replace(/^\s*>\s?/gm, "")).replace(/^["“](.*)["”]$/s, "$1") })).filter((x) => x.text.length > 3);
  const it = L.filter((l) => /^\s{0,2}\d+[.)]\s+/.test(l)), len = it.reduce((n, l) => n + l.length, 0);
  if (it.length >= 2 && len > text.length * 0.6) return it.map((l) => ({ name: null, text: flat(l.replace(/^\s*\d+[.)]\s+/, "")).replace(/^["“](.*)["”]$/, "$1") }));
  return null;
}
const RESUME_PART = /^\W*(?:(?:professional|career|work|relevant|employment|key|core|technical|academic|personal|volunteer|additional)\s+)*(?:summary|profile|objective|experience|employment|history|background|skills?|competenc(?:y|ies)|education|qualifications?|certifi(?:cations?|cates?)|licen[cs]es?|projects?|languages?|achievements?|accomplishments?|awards?|references|about me)\b.{0,24}$/i;
const PROSE = new Set(["translation", "rewrite", "summary", "social post", "message", "email"]);

/** Everything made in one answer. chat: the chat's own title, the name of the first thing made in it (first) and of one
 * whose ask says nothing ("next"). */
export function thingsIn(ask, answer, chat = "", first = false) {
  answer = String(answer || "");
  const bs = blocks(answer), out = [], long = answer.length, q = one(ask);
  const add = (x) => { if (x) out.push(...[].concat(x)); };
  const rec = recipes(bs, ask, chat, first), em = emails(answer, ask, bs, chat, first), every = codes(bs, ask, chat, first), short1 = every.length && every[0].lang === "Formula" && every[0].lines < 3, code = short1 ? [] : every, asked = askKind(q.slice(0, 600));
  add(rec); add(em); add(code);
  const plan = plans(bs, ask);
  if (plan && !rec.length && !em.length && !(code.length && code[0].lines > 20)) add({ kind: plan.kind, sure: "shape", title: titleOf(ask, bs, chat, null, true, first), days: plan.days, notes: plan.notes });
  // tables, but not the ones that are the workout, the meal plan or the schedule itself
  for (let i = 0; i < bs.length; i++) if (bs[i].type === "table" && bs[i].rows.length >= 2 && !(plan && (plan.kind !== "plan" || plan.used.includes(bs[i])))) add({ kind: "table", sure: "shape", title: titleOf(ask, bs, chat, headBefore(bs, i), true, first), head: bs[i].head, rows: bs[i].rows });
  const checks = bs.filter((b) => b.type === "check").length, lis = bs.filter((b) => b.type === "item" && !b.deep), items = lis.length;
  const short = items && lis.reduce((n, b) => n + b.text.length, 0) / items < 110;
  const listAsk = /\b(?:check ?list|packing list|shopping list|grocery list|to-?do list|things to (?:pack|bring|buy)|supplies list|lista de (?:la )?(?:compras?|verificación)|einkaufsliste|packliste|liste de courses)\b/i;
  if (!plan && !rec.length && !code.length && (checks >= 3 || (items >= 5 && q.length < 260 && listAsk.test(q) && short))) {
    let group = null; const list = [];
    for (const b of bs) { if (b.type === "head") group = b.text; else if (b.type === "check" || (checks < 3 && b.type === "item")) list.push({ text: b.type === "check" ? b.text : flat(b.text), done: !!b.done, group }); }
    add({ kind: "checklist", sure: checks >= 3 ? "shape" : "words", title: titleOf(ask, bs, chat, null, true, first), items: list });
  }
  const quizAsk = /\b(?:quiz(?:zes)?|flash ?cards?|practice (?:questions|test|exam)|mcqs?|multiple[- ]choice questions|trivia)\b/i.test(q);
  const quiz = code.length ? [] : quizOf(answer), withOptions = quiz.filter((x) => x.options.length >= 3).length;
  if (withOptions >= 3 || (quizAsk && quiz.length >= 3)) if (/[?？؟]|\banswers?\b|_{3,}|respuesta|réponse|antwort|ответ|答案/i.test(answer)) add({ kind: "quiz", sure: withOptions >= 3 ? "shape" : "words", title: titleOf(ask, bs, chat, null, false, first), questions: quiz });
  if (out.length) return out;
  // prose and lists: the ask says what it is
  const atWork = /\b(?:I(?:'ve| have)? (?:updated|created|fixed|added|saved|removed|built|changed|generated)|saved (?:as|at|to|it)|open in your viewer|\/home\/user\/|the (?:updated )?file is)\b/i.test(answer.slice(0, 700));
  const prose = long >= 220 && !atWork && bs.filter((b) => b.type === "text" && b.text.length > 60).length >= 2;
  const put = (kind, more = {}) => add({ kind, sure: "words", title: titleOf(ask, bs, chat, null, false, first), ...more });
  if (asked === "names and ideas") {
    if (items >= 5) {
      let group = null; const list = [];
      for (const b of bs) { if (b.type === "head") group = b.text; else if (b.type === "item" && !b.deep) list.push({ text: flat(b.lead || b.text).replace(/^["“](.*)["”]$/, "$1"), note: b.lead && b.rest ? flat(b.rest).replace(/^[-–:\s]+/, "") : null, group }); }
      put(asked, { items: list });
    }
  } else if (asked === "image prompt") { if (long >= 80) put(asked, { text: tidy(answer) }); }
  else if (PROSE.has(asked)) { if (long >= 40) { const text = tidy(answer), v = asked === "summary" || asked === "translation" ? null : takes(text); put(asked, asked === "email" ? { subject: null, body: text } : { text, ...(v ? { variants: v } : {}) }); } }
  else if (asked === "resume" && !atWork && long >= 220 && !/^(?:what|which|how|why|should|is|are|do|does|did|explain|tips)\b|\b(?:tips?|advice|feedback|mistakes?|interview)\b/i.test(q) && (bs.filter((b) => RESUME_PART.test(b.type === "head" ? b.text : b.lead || "")).length >= 2 || (items >= 3 && new RegExp(`\\b${MAKE}\\b`, "iu").test(q)))) put(asked, { text: tidy(answer) });
  else if (asked && (prose || ((asked === "poem" || asked === "song") && !atWork && bs.filter((b) => b.type === "text").length >= 4))) put(asked, { text: tidy(answer) });
  if (out.length) return out;
  // steps to follow
  const stepHead = (b) => /^step\s*\d/i.test(b.lead || b.text || ""), byHead = bs.filter(stepHead).length >= 3, nums = bs.filter((b) => b.type === "item" && b.n && !b.deep).length;
  if ((byHead || nums >= 3) && /\bhow (?:do|to|can|should|would|could)\b|\bsteps?\b|\bguide\b|\btutorial\b|\binstructions?\b|\bset ?up\b|\binstall\b/i.test(q)) {
    const steps = []; let cur = null;
    for (const b of bs) {
      if (byHead ? stepHead(b) : b.type === "item" && b.n && !b.deep) { cur = { text: flat((b.lead || b.text).replace(/^step\s*\d+\s*[:.)–-]*\s*/i, "")) || flat(b.rest || ""), more: b.lead && b.rest ? [flat(b.rest)] : [] }; steps.push(cur); }
      else if (cur && b.type === "head" && b.level < 7) { if (!byHead) continue; cur = null; }
      else if (cur && (b.type === "item" || b.type === "text")) cur.more.push(flat(b.text));
      else if (cur && b.type === "code") cur.more.push({ code: b.text });
    }
    put("how-to", { steps: steps.filter((x) => x.text) });
  }
  if (!out.length && short1) add(every);
  return out;
}

// ------------------------------------------------------------ a whole chat
const words = (t) => new Set(String(t || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));
const alike = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };
const FAMILY = { "cover letter": "letter", email: "letter", letter: "letter", command: "code", code: "code", plan: "plan", trip: "plan", "study plan": "plan", workout: "plan", "meal plan": "plan" };
const family = (x) => FAMILY[x.kind] || x.kind;
/** Is the new thing b another version of a (an earlier answer's, in the same chat)? */
function sameThing(a, b, alone) {
  if (family(a) !== family(b)) return false;
  if (b.kind === "table") { const h = b.head.filter((c) => a.head.includes(c)).length; return h >= 2 && h >= Math.min(a.head.length, b.head.length) * 0.6 && (EDIT.test(one(b.ask)) || alike(a.title, b.title) >= 0.6); }
  if (EDIT.test(one(b.ask)) && one(b.ask).length < 400) return alone || alike(a.title, b.title) >= 0.5;
  return ["recipe", "plan", "letter", "code"].includes(family(b)) && alike(a.title, b.title) >= 0.75;
}
/** What a thing says, as one long word: letters and digits only, so the same thing reads the same from an export file
 * and from the page itself, whatever its marks */
const core = (x) => [x.ingredients, x.steps && x.steps.map((s) => s.text || s), x.subject, x.body, x.days && x.days.map((d) => [d.name, d.lines.map((l) => l.text)]), x.head, x.rows, x.items && x.items.map((i) => i.text),
  x.questions && x.questions.map((q) => [q.q, q.options]), x.files && x.files.map((f) => f.text), x.text].flat(9).filter(Boolean).join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
/** A short mark made of that word, the same every time (cyrb53, 53 bits) */
export function sign(x) {
  const s = `${x.kind} ${core(x).slice(0, 400)}`;
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** One answer's things (each with its turn, the how-manieth message it answers) go in with the earlier ones of the same
 * chat, oldest first. Another version of one of them takes its place, and the earlier one sits in its .older.
 * -> the things whose place was taken */
export function fold(all, got, ask) {
  const gone = [];
  for (const x of got) {
    const before = all.filter((y) => y.turn < x.turn && family(y) === family(x)), lastTurn = Math.max(...before.map((y) => y.turn)), alone = got.filter((y) => family(y) === family(x)).length === 1 && before.filter((y) => y.turn === lastTurn).length === 1;
    const y = [...before].reverse().find((o) => sameThing(o, x, alone && o.turn === lastTurn));
    if (y) { const { older = [], ...rest } = y; x.older = [rest, ...older]; if (!x.title || (EDIT.test(one(ask)) && y.title)) x.title = y.title; all.splice(all.indexOf(y), 1); gone.push(y); }
    all.push(x);
  }
  return gone;
}
/** Everything in one answer of a chat { app, id, title }, ready for the shelf */
export function fromAnswer(chat, ask, text, t, turn, first) {
  return thingsIn(ask, text, chat.title, first).map((x) => ({ ...x, id: `${chat.app}|${chat.app === "Gemini" ? "" : chat.id}|${sign(x)}`, app: chat.app, chat: chat.title, t, ask: cut(ask, 600), turn }));
}
/** What a chat { app, id, title, created, messages: [{ who, text, t }] } holds, newest first; earlier versions of a
 * thing sit in its .older, the newest of them first. */
export function shelfOf(chat) {
  const all = [];
  let ask = "", at = null, turn = 0;
  for (const m of chat.messages || []) {
    if (m.who === "you") { ask = m.text; at = m.t; turn++; continue; }
    fold(all, fromAnswer(chat, ask, m.text, m.t || at || chat.created, turn, !all.length), ask);
  }
  const seen = new Map();                       // the same words twice in one chat: two things, two names for them
  for (const x of all) { const n = (seen.get(x.id) || 0) + 1; seen.set(x.id, n); if (n > 1) x.id += `-${n}`; }
  return all.reverse();
}
