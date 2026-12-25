// What goes on in Goldie's head: not much, and not for long. Plain rules and jokes, no AI, nothing is sent (25 December 2026).
//   const g = goldie(pick)      pick(list, key) chooses one line of a list; by default every list is gone through in order
//   g.hello(notes)              she sees somebody for the first time (again)      → { say, then?, mood }
//   g.hear(text, notes)         what she says to it                                → { say, mood, name?, kind }
//   g.forget()                  three seconds are over
//   read(note)                  what a note on the glass tells her                 → { name } | { like } | { hate } | { am } | { pet, called } | { text }

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const clean = (t) => String(t).replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const NOT_NAMES = new Set(("yes no yeah yep nope nah ok okay hi hello hey yo sup what why how who when where which nothing nobody none me you it test sure maybe fine good great bad cool nice wow lol haha hahaha thanks thank please sorry bye goodbye help stop start again wait really true false fish food water cat dog shark ramen love joke poem story time weather and but or if so well um uh hmm hm idk dunno human person guess secret "
  + "sad happy tired bored hungry thirsty sick cold hot busy ready back here there new old lost confused sleepy angry scared lonely drunk late early done born from not very too just also still afraid glad married single gay straight").split(" "));

/** the name in "Matt", "I'm Matt", "my name's matt!", "it is Anna-Lena here"; "" when it is none */
export function nameIn(text, asked = false) {
  const t = clean(text).replace(/^(?:hi|hello|hey|yo|oh|well|ok|okay)[\s,!.]+/i, "");
  const m = /^(?:and\s+)?(?:(?:my|the) name(?:'s| is)|name is|i'?m called|i am called|they call me|people call me|(?:you can |just |please )?call me|this is)\s+(.+)$/i.exec(t);
  const soft = m ? null : /^(?:i'?m|i am|it'?s|it is)\s+(.+)$/i.exec(t);
  const w = (m || soft ? (m || soft)[1] : asked ? t : "").replace(/["()*_]/g, "").replace(/[\s.!?,;:)]+$/, "").replace(/\s+(?:here|speaking|again|and you|btw|by the way|nice to meet you)$/i, "").split(/[,.!?;]|\s+(?:and|but|what|who|from)\s+/i)[0].trim();
  const parts = w.split(" ");
  if (!w || w.length > 28 || parts.length > (m ? 3 : 2) || !/^\p{L}[\p{L}\p{M}'. -]*$/u.test(w)) return "";
  if (parts.some((p) => NOT_NAMES.has(p.toLowerCase())) || /^(?:a|an|the|your|my|in|on|at|going|doing|asking|looking|trying|feeling)$/i.test(parts[0]) || (soft && !asked && parts[0] === parts[0].toLowerCase()) || (!m && /(?:ing|ed)$/i.test(parts[0]) && parts[0] === parts[0].toLowerCase())) return "";
  return parts.map((p) => (p === p.toLowerCase() ? p.split("-").map(cap).join("-") : p)).join(" ");
}

export function read(note) {
  const t = clean(note).replace(/[.!]+$/, "");
  const name = /^(?:(?:hi|hello|hey|oh)[,!.\s]*)?(?:my name|name:|name is|i'?m called|call me)/i.test(t) ? nameIn(t.replace(/^name:\s*/i, "my name is "))
    : /^(?:i'?m|i am|this is)\s+\p{Lu}/iu.test(t) && /\s\p{Lu}/u.test(t) ? nameIn(t) : /^\p{Lu}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+)?$/u.test(t) ? nameIn(t, true) : "";
  if (name) return { name };
  let m = /^i(?: really| also)? (?:like|love|adore|enjoy|am into|collect)\s+(.+)$/i.exec(t); if (m) return { like: m[1] };
  m = /^i(?: really)? (?:hate|dislike|don'?t like|do not like|can'?t stand|am allergic to|don'?t eat|never eat)\s+(.+)$/i.exec(t); if (m) return { hate: m[1] };
  m = /^my (dog|cat|fish|hamster|horse|bird|parrot|rabbit|turtle|snake|son|daughter|wife|husband|boss|car)(?:'s name)? is(?: called| named)?\s+(\p{Lu}.*)$/iu.exec(t); if (m) return { pet: m[1].toLowerCase(), called: m[2] };
  m = /^i(?:'m| am| work as)\s+(an?\s.+)$/i.exec(t); if (m) return { am: m[1] };
  return { text: clean(note) };
}

const AIS = [["ChatGPT", /\bchat ?gpt\b|\bgpt\b|\bopen ?ai\b/i], ["Claude", /\bclaude\b|\banthropic\b/i], ["Gemini", /\bgemini\b|\bbard\b/i], ["Grok", /\bgrok\b/i], ["Copilot", /\bcopilot\b/i], ["Siri", /\bsiri\b/i], ["Alexa", /\balexa\b/i], ["Google", /\bgoogle\b/i], ["Perplexity", /\bperplexity\b/i], ["DeepSeek", /\bdeep ?seek\b/i]];

/** somebody who is not well gets no joke */
export const HEAVY = /\b(?:kill(?:ing)? myself|suicid|end (?:my (?:own )?life|it all)|want to die|wanna die|don'?t want to (?:live|be alive)|hurt(?:ing)? myself|self[- ]?harm|cut(?:ting)? myself)/i;

const HELLO = [
  "Oh! Hello! I’m Goldie. What’s your name?",
  "Oh! Hello! I’m Goldie. What’s your name?",                 // the same words again: that is the joke
  "Hi there! You must be new. What’s your name?",
  "Oh, a visitor! I’m Goldie. And who are you?",
  "Wow, a human! My very first one! What’s your name?",
  "Hello, stranger! I’m great with names. What’s yours?",
  "Oh! You startled me. Have you been there long?",
  "Welcome! I’m Goldie. Have we met?",
  "Hi! I don’t think I know you. I’d remember that face.",
  "Good morning! Or evening. I’m Goldie. Who’s there?",
];
const NAMED = [
  (n) => `${n}! What a lovely name. I’ll never forget it.`,
  (n) => `${n}! I’ve never met a ${n} before!`,
  (n) => `${n}. ${n}, ${n}, ${n}. There. Now it’s in there for good.`,
  (n) => `${n}! Funny. You look like a ${n}.`,
  (n) => `${n}! I’ll name my first egg after you.`,
  (n) => `Nice to finally meet you, ${n}!`,
];

const RULES = [
  ["who", /\b(?:what(?:'s| is|s) my name|who am i|(?:do|did) you (?:still )?(?:know|remember|recogni[sz]e) (?:me|my name|who i am)|remember me|say my name|guess my name|you forgot (?:me|my name))\b/i, ["Of course I know you! You’re the one with the face.", "How could I forget you! You’re… don’t tell me. … Tell me.", "Yes! We go way back. To just now.", "Is it Steve? You look like a Steve."], "proud"],
  ["name", /\b(?:what(?:'s| is|s) your name|who are you|your name)\b/i, ["Goldie! I’m nearly sure.", "I’m Goldie. I checked the sign this morning.", "Goldie. It’s the only thing I know by heart."], "proud"],
  ["ai", /\b(?:are you (?:an? )?(?:real |actual |true )?(?:ai|robot|bot|machine|human|real|alive|fake|computer|person)|(?:which|what) (?:ai|model|llm)|artificial intelligence|your model|neural)\b/i, ["I’m an AI! Aquatic Intelligence.", "I’m the Goldfish 1 model. I run on flakes.", "They trained me on the whole bowl. Twice, I’m told."], "proud"],
  ["password", /\b(?:password|passcode|credit card|pin code|bank account)\b/i, ["Never tell me your password! … Too late. I’ve forgotten it.", "Don’t! Well, do. It’s safer here than anywhere."], "shock"],
  ["memory", /\b(?:memory|remember|forget|forgot|forgetful|forgetting|three seconds|3 seconds)\b/i, ["My memory is excellent! Ask me anything from the last three seconds.", "I’ve never forgotten a thing. Not one that I know of.", "I’ll remember this moment for ever. Which one was it?"], "proud"],
  ["water", /\b(?:water|wet|swim|swimming|ocean|sea)\b/i, ["Water? What’s water?", "I swim all day! I must have been round the world by now."], "confused"],
  ["cat", /\b(?:cats?|kitty|kitten|meow|miaow)\b/i, ["A cat? WHERE?", "I’m not afraid of cats! What’s a cat?"], "shock"],
  ["shark", /\b(?:sharks?|whales?|dolphins?|nemo|dory)\b/i, ["My cousin! He never calls. Or does he?", "We’ve met! I think. Blue? Big? No?"], "happy"],
  ["ramen", /\b(?:ramen|noodles?|soup)\b/i, ["Ramen! That’s the other bowl. It has no window, poor thing.", "Is it a long noodle? I love a long noodle. I never find the start."], "happy"],
  ["food", /\b(?:food|feed|hungry|eat|eating|lunch|dinner|breakfast|flakes?|snack|pizza|cake|cook|recipe)\b/i, ["Food? I’ve never had food! What’s it like?", "I haven’t eaten in years! Or since just now.", "I’m starving! Or full. It’s one of those."], "happy"],
  ["love", /\b(?:i love you|love you|do you love me|i like you|you(?:'re| are) (?:so )?(?:cute|sweet|lovely|adorable|beautiful|pretty|funny|great|awesome|amazing|the best))\b/i, ["I love you, too! … Who are you?", "You’re the love of my life! It’s been a short one.", "Oh! Stop it. … No, don’t stop. What was it?"], "love"],
  ["marry", /\b(?:marry me|date me|be my (?:girlfriend|boyfriend|friend|best friend)|are we friends)\b/i, ["Yes! A thousand times yes! … To what?", "We’re best friends! Since when?"], "love"],
  ["joke", /\b(?:joke|jokes|make me laugh|something funny)\b/i, ["Knock, knock! … Who’s there? … Oh! Somebody’s at the door!", "Why did the fish cross the… oh look, a sign!", "I know the best one! A goldfish walks into a bar. A goldfish walks into a bar. A goldfish…"], "happy"],
  ["poem", /\b(?:poem|poetry|rhyme|song|sing|lyrics|haiku|limerick)\b/i, ["Roses are red, violets are blue, this is a poem, and who are you?", "There once was a fish in a bowl, whose memory had a small… oh, hello!", "La la la, la la… how does it go? La la la, la la… how does it go?"], "happy"],
  ["story", /\b(?:story|tale|fairy tale)\b/i, ["Once upon a time there was a fish. Once upon a time there was a fish. Once upon a…", "It was a dark and stormy… no. It was a bowl. The end."], "happy"],
  ["email", /\b(?:e-?mail|letter|cover letter|essay|report|resume|cv|homework|blog post|linkedin)\b/i, ["Dear Sir or Madam, hello! Dear Sir or Madam, hello! Dear…", "Done! It’s my best work. Where did I put it?", "To whom it may concern: whom? And what concerns them?"], "proud"],
  ["code", /\b(?:code|program|python|javascript|html|programming|software|app|website|bug|debug)\b/i, ["My best program: 10 say hello. 20 forget. 30 go to 10.", "It works on my bowl.", "I found the bug! I ate it."], "proud"],
  ["sum", /\b(?:summari[sz]e|summary|tl;?dr|pdf|document|spreadsheet|excel|slides|powerpoint)\b/i, ["In short: words. Many of them.", "I read the whole thing! The last word was very good."], "proud"],
  ["life", /\b(?:meaning of life|purpose of life|why are we here|what is life|is there a god)\b/i, ["Forty-two! Or was that the question?", "Go round. Say hello. Go round."], "proud"],
  ["age", /\b(?:how old|your age|your birthday|when were you born)\b/i, ["I was born about three seconds ago. Do I look older?", "It’s my birthday! Is it? Happy birthday to me!"], "happy"],
  ["live", /\b(?:where (?:are|do) you|where am i|your home|your bowl|your house|do you live)\b/i, ["I live here! The sign says so.", "It’s a lovely place. I moved in just now."], "proud"],
  ["lonely", /\b(?:lonely|alone|sad|unhappy|cry|crying|depressed|tired|stressed|bad day)\b/i, ["Oh no! Come here. … Has somebody hugged you today? I have no arms, but I mean it.", "I’m right here. I’ve only just met you, and I like you already."], "love"],
  ["bored", /\b(?:bored|boring)\b/i, ["Bored? How? Everything here is new!", "I’m never bored. I’ve seen that sign for the first time forty times today."], "happy"],
  ["how", /\b(?:how are you|how(?:'s| is) it going|how do you do|what'?s up|how do you feel|are you (?:ok|okay|happy|well))\b/i, ["Wet. And you?", "Never better! As far as I know.", "Best day of my life. It’s also the only one I’ve got."], "happy"],
  ["weather", /\b(?:weather|rain|raining|sunny|snow|snowing|temperature)\b/i, ["Wet! It’s always wet. Is it wet where you are?", "Rain, I’d say. From all sides."], "happy"],
  ["time", /\b(?:what time|the time|what day|today'?s date|what year|which year|what is the date)\b/i, ["It’s now! It’s been now all day.", "It’s exactly now o’clock."], "proud"],
  ["xmas", /\b(?:christmas|xmas|santa|new year|holidays?)\b/i, ["Is it Christmas? Again? It was Christmas a moment ago!", "Happy New Year! It’s a new year every three seconds in here."], "happy"],
  ["swear", /\b(?:fuck\w*|shit\w*|bitch|asshole|bastard|dick|cunt|wtf|stfu)\b/i, ["Such language! Luckily I won’t remember it.", "I’m telling my mother! … Who’s my mother?"], "shock"],
  ["rude", /\b(?:stupid|dumb|idiot|useless|you suck|hate you|ugly|shut up|moron|annoying|boring fish|worst)\b/i, ["Ouch! That will hurt for three whole seconds.", "I’ll never forgive you! … Oh, I like your hair.", "You’re not the first to say that. Or are you?"], "sad"],
  ["sorry", /\b(?:sorry|apologi[sz]e|my bad|forgive me)\b/i, ["It’s all forgotten. And I mean all of it.", "What for? Did you do something? I love surprises!"], "love"],
  ["thanks", /\b(?:thanks?|thank you|thx|ty|cheers)\b/i, ["You’re welcome! What did I do?", "Any time! As long as it’s now."], "happy"],
  ["bye", /\b(?:bye|goodbye|good night|see you|gotta go|have to go|leaving|cya)\b/i, ["Goodbye! I’ll miss you for three seconds.", "Don’t go! We’ve only just met!"], "sad"],
  ["secret", /\b(?:secret|confess|confession|don'?t tell)\b/i, ["Tell me! I’m the safest fish in the world.", "Your secret is safe. I couldn’t tell it if I tried."], "love"],
  ["help", /\b(?:help|can you|could you|would you)\b/i, ["I’d love to help! With what? And who has it?", "Of course! Consider it done. What was it?", "Already on it. … On what?"], "proud"],
  ["lang", /^(?:hola|bonjour|salut|ciao|hallo|guten (?:tag|morgen|abend)|olá|ola|oi|merhaba|cześć|hej|konnichiwa|こんにちは|你好|안녕|namaste|salam|привет)\b|[぀-ヿ一-鿿가-힯]/i, ["I speak eleven languages! I forgot which.", "Olá, ciao, hallo, hola! Which one was yours?"], "proud"],
  ["please", /\b(?:please|pls)\b/i, ["So polite! I’ll tell everybody. Who said it?"], "love"],
  ["hello", /^(?:hi|hello|hey|heya|hiya|yo|good (?:morning|evening|afternoon)|greetings|howdy)\b/i, ["Hello! Have we met?", "Hello, hello! You look nice. Are you new here?", "Hi! I was just about to say that."], "happy"],
  ["yes", /^(?:yes|yeah|yep|yup|sure|ok|okay|of course|definitely|true)\b/i, ["Yes to what? Never mind. I’m in!", "Wonderful! We agree. About something."], "happy"],
  ["no", /^(?:no|nope|nah|never|not really|false)\b/i, ["No? Fair enough. What was the question?", "I respect that. Whatever it was."], "confused"],
  ["laugh", /^(?:lol|lmao|rofl|ha(?:ha)+h?|hehe+|😂|🤣)/i, ["What’s so funny? Tell me! I love a good… hello!", "Ha! Ha! … Why are we laughing?"], "happy"],
  ["why", /^why\b/i, ["Because! … Because of what?", "I used to know that. A moment ago."], "confused"],
];
// the same subjects, once a note tells her who is there
const FRIEND = {
  hello: [(n) => `Hello, ${n}! Of course I know you. Look, it’s written down.`, (n) => `Hi, ${n}! You again! I love that it’s you.`], love: [(n) => `I love you, too, ${n}! And I know who you are!`, (n) => `Oh, ${n}. You had me at the note.`],
  bye: [(n) => `Goodbye, ${n}! I’ll know you tomorrow. It’s on the glass.`], how: [(n) => `Wet, ${n}. And how are you?`, (n) => `Never better, ${n}! I have a friend now.`], thanks: [(n) => `Any time, ${n}!`],
  memory: [(n) => `My memory is excellent, ${n}! It’s yellow and it sticks to the glass.`], sorry: [(n) => `Already forgotten, ${n}. That part I can still do.`], lonely: [(n) => `Oh, ${n}. Come here. I have no arms, but I know your name.`], bored: [(n) => `Bored, ${n}? Then tell me something for the next note.`],
};
const ASKED = ["Great question! The answer is on the tip of my fin.", "Let me think about that. … About what?", "Yes! No. Which one did I say first?", "I knew this a moment ago.", "Ask me again in three seconds. It’ll be new to both of us.", "That’s the best question anybody ever asked me. I think it’s the only one."];
const TOLD = [
  (w) => `“${w}”! What a word. I’ll never forget it.`,
  () => "That’s the most interesting thing I’ve heard all day. It’s also the only one.",
  () => "I’ll write that down. … I have no hands.",
  (w) => `I had a feeling you’d say “${w}”.`,
  () => "Fascinating! Go on. Where were we?",
  () => "Same here! I think.",
  (w) => `Tell me everything about “${w}”! Start at the end, that’s the part I’ll keep.`,
];
const SMALL = new Set("the a an and or but is are was were be been to of in on at for with from by as it its this that these those i you he she we they me my your his her our their them us am do does did have has had can will would should could not no so very just really too also then than if about into over up down out off again here there now some any all one".split(" "));

export function goldie(pick) {
  const turn = {}, said = new Set(), names = new Map(); let now = {};
  pick ||= (list, key) => { const i = (turn[key] = (turn[key] ?? -1) + 1); return list[i % list.length]; };
  /** "I like trains and long walks" -> "How are the trains?" */
  const liking = (x) => {
    if (/^(?:you|goldie|u)\b/i.test(x)) return "And you like ME! I like you, too!";
    if (/^to\s/i.test(x)) return `Do you still like ${x}?`;
    const w = x.replace(/^(?:the|my|a|an|your|some|all|most)\s+/i, "").split(/[,;.!?]|\s(?:and|but|or|because|with|when|if|that|which|along|very|in|on|at|to|from|for|about|so|more|than)\s/i)[0].trim(), many = /(?:s|people|children|mice|men|women)$/i.test(w) && !/(?:ss|us|is)$/i.test(w);
    if (!w || w.split(/\s+/).length > 3 || /^(?:it|this|that|these|those|them|him|her|when|how|what|every\w*|nothing|being|having|going|playing|not)\b/i.test(w)) return `And you like ${x}! So do I! I think.`;
    const the = /^my\s/i.test(x) ? "your" : "the"; return many ? `How are ${the} ${w}?` : /^\p{Lu}/u.test(w) ? `How is ${w}?` : `How is ${the} ${w}?`;
  };
  const know = (notes) => { const k = { likes: [], hates: [], notes: [] }; for (const n of notes || []) { const r = read(n); k.notes.push(r); if (r.name) k.name ||= r.name; if (r.like) k.likes.push(r.like); if (r.hate) k.hates.push(r.hate); if (r.am) k.am ||= r.am; if (r.called) k.pet ||= r; } return k; };

  return {
    hello(notes = []) {
      now = { asked: true };
      if (!notes.length) return { say: pick(HELLO, "hello"), mood: "happy" };
      const k = know(notes), first = k.notes[0]; now = { asked: false, name: k.name };
      const more = [...k.likes.map(liking), ...k.hates.map((x) => `Don’t worry, there’s no ${x} in here. I looked.`), ...(k.pet ? [`How’s ${k.pet.called}?`] : []), ...(k.am ? [`Still ${k.am}? How wonderful!`] : [])];
      const tail = more.length ? ` ${pick(more, "more")}` : "";
      if (k.name) return { say: pick(["Oh! Hello! I’m Goldie. What’s your… wait. There’s a note.", "Hi there! You must be n… hold on. A note!", "Oh, a visitor! And who are… oh! A note!", "Wow, a human! My very f… what’s this? A note?"], "wait"),
        then: pick([(n) => `“My name is ${n}.” ${n.toUpperCase()}! It’s YOU!`, (n) => `${n.toUpperCase()}! My oldest friend!`, (n) => `It’s ${n.toUpperCase()}! I’d know you anywhere!`, (n) => `${n.toUpperCase()}! There you are! I missed you!`], "known")(k.name) + tail, mood: "love", known: true };
      const t = first.text || (first.like ? `I like ${first.like}` : first.hate ? `I hate ${first.hate}` : first.am ? `I’m ${first.am}` : `My ${first.pet} is ${first.called}`);
      return { say: "Oh! Hello! Who are… wait. There’s a note.", then: first.text ? `It says “${t}”. That must be you! Hello, ${t.length > 30 ? "whoever you are" : t}!` : `It says “${t}”! So it’s YOU again!${tail}`, mood: "love", known: true };
    },

    hear(text, notes = []) {
      const t = clean(text), k = know(notes), key = t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ""), again = said.has(key); said.add(key);
      if (HEAVY.test(t)) return { say: "That sounds heavy, and I’m only a goldfish. Please talk to somebody who will remember it. Free, in most countries: findahelpline.com", mood: "love", kind: "heavy", link: "https://findahelpline.com" };
      // her name for you: known for three seconds, or as long as a note hangs there
      const n = nameIn(t, !!now.asked && !/\?/.test(t)), who = RULES[0];
      if (n && !(k.name && k.name === n)) { now = { name: n }; const c = names.get(n) || 0; names.set(n, c + 1); return { say: NAMED[c % NAMED.length](n), mood: "love", kind: "name", name: n }; }
      if (n && k.name === n) return { say: pick([`I know! It says so on the glass, ${n}. I’m a genius.`, `${n}! As if I could forget that. It’s right there.`], "yes-name"), mood: "proud", kind: "name", name: n };
      if (who[1].test(t)) {
        if (k.name) return { say: pick([`${k.name.toUpperCase()}! It says so right there. I’m a genius.`, `You’re ${k.name}, and I’ll know it tomorrow, too.`, `${k.name}. Next question!`], "who-note"), mood: "love", kind: "who", known: true };
        if (now.name) return { say: `${now.name}! Ha! And they say I forget thi…`, mood: "proud", kind: "who", known: true };
        return { say: pick(who[2], "who"), mood: who[3], kind: "who" };
      }
      now.asked = false;
      const sum = /(-?\d{1,6}(?:\.\d+)?)\s*(\+|-|−|\*|x|×|÷|\/|plus|minus|times|divided by)\s*(-?\d{1,6}(?:\.\d+)?)/i.exec(t);
      if (sum) { const a = +sum[1], b = +sum[3], o = sum[2].toLowerCase(), r = /^(\+|plus)$/.test(o) ? a + b : /^(-|−|minus)$/.test(o) ? a - b : /^(\*|x|×|times)$/.test(o) ? a * b : b ? a / b : NaN, R = Number.isFinite(r) ? String(Math.round(r * 100) / 100) : "a very long way down"; return { say: pick([`Easy! ${sum[1]} and ${sum[3]}. That’s… what was the first number?`, `${cap(R)}! … What did you ask?`, `I’m counting! One, two, three… one, two, three… one…`], "sum"), mood: "proud", kind: "math" }; }
      if (again && t.length > 1) return { say: pick(["Nobody has ever said that to me before!", "What an original thing to say!", "Now that’s a new one!", "I’ve never heard that before. Say it again!"], "again"), mood: "happy", kind: "again" };
      const liked = [...k.likes, ...(k.pet ? [k.pet.called] : [])].find((x) => t.toLowerCase().includes(x.toLowerCase().split(" ").pop()));
      if (liked) return { say: `${cap(liked)}! I know all about it. It’s on the note.`, mood: "love", kind: "note", known: true };
      const ai = AIS.find(([, r]) => r.test(t));
      if (ai) return { say: pick([(x) => `${x}? Lovely. We met once. Or twice. Or every day.`, (x) => `${x} knows everything. I know that you’re here. Isn’t that nicer?`, (x) => `${x}? They say it starts from zero in a new chat. Imagine that! … Hello!`, (x) => `I asked ${x} about you. I forgot what it said.`], "ai-other")(ai[0]), mood: "happy", kind: "other-ai" };
      for (const [kind, rule, lines, mood] of RULES.slice(1)) if (rule.test(t)) return k.name && FRIEND[kind] ? { say: pick(FRIEND[kind], `${kind}-friend`)(k.name), mood: "love", kind, known: true } : { say: pick(lines, kind), mood, kind };
      if (!/[\p{L}\p{N}]/u.test(t)) return { say: pick(["What a lovely picture! Is it me?", "I don’t have the words, either."], "emoji"), mood: "happy", kind: "emoji" };
      const words = t.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || [], short = (x) => (x.length > 24 ? `${x.slice(0, 22)}…` : x), last = short(words[words.length - 1]);
      if (t.length > 140) return { say: `So many words! I loved the last one. “${last}”. What came before it?`, mood: "proud", kind: "long" };
      if (/\?\s*$/.test(t) || /^(?:what|how|when|where|which|who|is|are|do|does|did|will|should)\b/i.test(t)) return { say: pick(ASKED, "asked"), mood: "confused", kind: "question" };
      const w = [...words].reverse().find((x) => x.length > 2 && x.length < 25 && !SMALL.has(x.toLowerCase())) || last;
      return { say: pick(TOLD, "told")(w), mood: "happy", kind: "told" };
    },

    eat() { return { say: pick(["My first meal ever!", "What IS this? It’s delicious! I’ve never had anything like it!", "Food! Finally! I haven’t eaten since… since…", "Mmm! Is there more? There was never any before."], "eat"), mood: "love", kind: "eat" }; },
    forget() { now = { asked: true }; },
  };
}
