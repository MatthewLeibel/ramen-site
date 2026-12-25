// What counts in a chat that is not in English. details.js knows English grammar; this file knows only signs that hold in many languages:
// a sentence of the person counts when it has a number, a name, a wish or a no in it. Every sentence stays as it was written, in its
// order: nothing is merged and nothing is judged. Read from the person's own messages, in this browser, without an AI.

const word = (list) => new RegExp(`(?:^|[^\\p{L}])(?:${list})(?![\\p{L}])`, "iu");
const one = (s) => String(s || "").replace(/\s+/g, " ").trim();
// ------------------------------------------------ wishes, rules and noes: German, Spanish, Portuguese, French, Italian, Dutch, Polish, Turkish, Indonesian
const WISH = word([
  "nicht|nichts|kein\\p{L}*|ohne|nie|niemals|immer|nur|bitte|muss|müssen|musst|soll|sollte|sollen|will|wollen|möchte|möchten|brauche|brauchen|braucht|höchstens|mindestens|lieber|statt|allergisch|darf|dürfen",
  "no|sin|nunca|jamás|siempre|solo|sólo|solamente|quiero|queremos|necesito|necesitamos|debe|deben|tienen? que|máximo|mínimo|en vez de|en lugar de|prefiero|preferimos|alérgic[oa]s?|por favor",
  "não|nao|sem|sempre|só|somente|apenas|quero|preciso|precisamos|deve|devem|tem que|têm que|em vez de|prefiro|alérgic[oa]s?",
  "ne|n['’]\\p{L}*|pas|sans|jamais|toujours|seulement|uniquement|je veux|on veut|nous voulons|besoin|doit|doivent|il (?:me |te |nous |vous |lui )?faut|au lieu de|plutôt|allergiques?|s['’]il (?:te|vous) plaît",
  "non|senza|mai|sempre|soltanto|voglio|vogliamo|serve|servono|deve|devono|invece di|preferisco|allergic[oaih]+|per favore",
  "niet|niets|geen|zonder|nooit|altijd|alleen|wil|willen|moet|moeten|liever|hoogstens|minstens|in plaats van|allergisch|mag|mogen|nodig|alsjeblieft|alstublieft",
  "nie|bez|nigdy|zawsze|tylko|chcę|chcemy|potrzebuję|potrzebujemy|musi|muszą|zamiast|wolę|najwyżej|uczulon\\p{L}+|proszę",
  "değil|yok|olmasın|olmaz|istemiyorum|istemiyoruz|istiyorum|istiyoruz|asla|her zaman|sadece|yalnızca|lazım|gerek|gerekiyor|olmalı|en fazla|en az|yerine|alerji\\p{L}*|lütfen",
  "tidak|jangan|bukan|tanpa|selalu|hanya|mau|ingin|harus|perlu|butuh|maksimal|minimal|daripada|alergi|tolong",
].join("|")), WISH_JA = /(?:ない|なし|ません|必ず|いつも|だけ|したい|たい(?:です|と)|ほしい|欲しい|必要|禁止|避け|アレルギー|ください|以内|以上|以下|まで|代わりに)/;
// ------------------------------------------------ what is still to do
const TODO = word([
  "(?:ich|wir) (?:muss|müssen) (?:\\p{L}+ ){0,3}?noch|(?:muss|müssen) (?:ich|wir) (?:\\p{L}+ ){0,3}?noch|fehlt noch|fehlen noch",
  "(?:todavía|aún) (?:me |nos )?(?:tengo|tenemos|falta|faltan|hay)(?: que)?|(?:me|nos) faltan?|falta (?:por )?\\p{L}+[aei]r",
  "ainda (?:preciso|precisamos|tenho|temos|falta|faltam)(?: que)?|faltam? \\p{L}+[aei]r",
  "(?:je|on|nous) (?:dois|doit|devons) encore|il (?:me |nous )?(?:reste|faut) (?:encore )?(?:à )?|reste à",
  "(?:devo|dobbiamo) ancora|(?:mi |ci )?mancano? ancora|resta(?:no)? da",
  "(?:ik|we|wij) (?:moet|moeten) (?:\\p{L}+ ){0,3}?nog|(?:moet|moeten) (?:ik|we|wij) (?:\\p{L}+ ){0,3}?nog",
  "(?:muszę|musimy|trzeba) jeszcze|jeszcze (?:muszę|musimy|trzeba)",
  "(?:hâlâ|hala|daha) (?:\\p{L}+ ){0,10}?(?:lazım|gerek|gerekiyor|var)",
  "masih (?:harus|perlu|belum)|belum (?:\\p{L}+ ?){1,3}",
].join("|")), TODO_JA = /(?:まだ.{0,24}(?:ない|ません|必要|残)|しなければ|しないと|残ってい)/;
// "Die Floristin heißt Ana": somebody has a name
const CALLED = /(?:^|[^\p{L}])(?:heißt|heißen|namens|se llaman?|me llamo|s['’]appelle(?:nt)?|m['’]appelle|si chiama(?:no)?|mi chiamo|se chamam?|me chamo|chama-se|heet|heten|nazywa się|na imię|bernama|(?:adı|ismi) \p{Lu})|という名前|の名前は|と申します/u;
const SMALL = /^(?:ja|nein|ok(?:ay|e|é|ej)?|danke\p{L}*|vielen dank|super|toll|klasse|genau|weiter|mehr|bitte|sí|si|no|gracias|genial|perfecto|vale|sigue|continúa|más|sim|não|obrigad[oa]|ótimo|perfeito|continua|continue|mais|oui|non|merci(?: beaucoup)?|parfait|génial|encore|plus|sì|grazie(?: mille)?|perfetto|ottimo|avanti|ancora|bedankt|dank je(?: wel)?|top|prima|mooi|verder|meer|nog een|tak|nie|dzięki|dziękuję|świetnie|dalej|więcej|evet|hayır|teşekkürler|teşekkür ederim|sağ ol|harika|devam(?: et)?|daha fazla|ya|iya|tidak|terima kasih|makasih|bagus|lanjut(?:kan)?|lagi|はい|いいえ|ありがとう(?:ございます)?|続けて(?:ください)?|もっと|お願いします|いいね|[\s.,!?。！？、:)-])+$/iu;
const SHORT = /(?:^|[^\p{L}\d])(?:\d{1,2}|\p{L}{1,2}|bzw|usw|etc|max|min|tel|nr|sra?|dra?|mme|mlle|sig|ecc|bijv|evt|incl|excl|tzn|np|ul|dll|dsb|yani|vb)$/iu;
/* "36 000 zł. Moi rodzice": an amount ends there, it is no short form */
const AMOUNT = /\d\s?(?:zł|TL|kr|km|m|cm|mm|kg|g|l|ml|h|min)$/iu;
/** Sentences, but "12. Juni", "z. B." and "15.000" stay whole */
export const sentences = (text) => String(text).split(/\n+/).flatMap((l) => l.replace(/^[\s>*•-]+/, "").replace(/([.!?…]["”»)]?|[。！？])(\s*)(?=["“«(¿¡]?[\p{Lu}\p{Lo}\p{N}])/gu, (m, a, gap, at, all) => ((/[。！？]/.test(a) || gap) && !(a === "." && SHORT.test(all.slice(Math.max(0, at - 7), at)) && !AMOUNT.test(all.slice(Math.max(0, at - 7), at))) ? `${a}\u0001` : m)).split("\u0001")).map(one).filter(Boolean);
const GERMAN = /(?:^|\s)(?:der|die|das|und|ist|ich|wir|nicht|mit|für|ein|eine)(?=\s)/giu;
/** texts: the person's messages without what they pasted → { items: ["…"], open: ["…"], rest: ["…"] } */
export function factsOf(texts) {
  const all = texts.join(" "), nouns = (all.match(GERMAN) || []).length > all.split(/\s+/).length * .08, seen = new Set(), out = { items: [], open: [], rest: [] };
  const named = (s) => !nouns && /[\p{Ll}\d,;:)] \p{Lu}\p{L}{2,}/u.test(s);      // a capital in the middle of a sentence is a name, but not in German
  for (const t of texts) for (const s of sentences(t)) {
    const key = s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); if (key.length < 3 || SMALL.test(s) || seen.has(key)) continue; seen.add(key);
    if (/[?？]\s*$/.test(s)) { out.rest.push(s); continue; }                       // a question is not a detail
    out[TODO.test(s) || TODO_JA.test(s) ? "open" : /[\d０-９]/.test(s) || WISH.test(s) || WISH_JA.test(s) || CALLED.test(s) || named(s) ? "items" : "rest"].push(s);
  }
  return out;
}
