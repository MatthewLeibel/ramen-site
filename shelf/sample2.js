// More of Sam's invented chats, so the sample shelf is a full one (see sample.js).

const SNAKE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Star Snake</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-content: center; justify-items: center; gap: 12px; background: #12203f; color: #fff; font-family: ui-rounded, system-ui, sans-serif; }
  h1 { margin: 0; font-size: 24px; } canvas { border-radius: 18px; background: #22386b; touch-action: none; max-width: 92vw; }
  p { margin: 0; opacity: .85; }
</style>
</head>
<body>
<h1>Star Snake: <span id="score">0</span></h1>
<canvas id="c" width="400" height="400"></canvas>
<p>Arrow keys, or swipe</p>
<script>
  const c = document.getElementById("c"), g = c.getContext("2d"), N = 16, S = c.width / N;
  let snake, dir, next, star, score, dead;
  const place = () => { do { star = [Math.random() * N | 0, Math.random() * N | 0]; } while (snake.some(([x, y]) => x === star[0] && y === star[1])); };
  const start = () => { snake = [[5, 8], [4, 8], [3, 8], [2, 8]]; dir = next = [1, 0]; score = 0; dead = false; document.getElementById("score").textContent = 0; star = [11, 8]; };
  const turn = (x, y) => { if (dead) return start(); if (x !== -dir[0] || y !== -dir[1]) next = [x, y]; };
  addEventListener("keydown", (e) => { const k = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (k) { e.preventDefault(); turn(...k); } });
  let from; c.onpointerdown = (e) => { from = [e.clientX, e.clientY]; };
  c.onpointerup = (e) => { const x = e.clientX - from[0], y = e.clientY - from[1]; Math.abs(x) > Math.abs(y) ? turn(Math.sign(x), 0) : turn(0, Math.sign(y) || 1); };
  const draw = () => {
    g.clearRect(0, 0, 400, 400); g.font = S * 0.95 + "px sans-serif"; g.textBaseline = "top"; g.fillText("⭐", star[0] * S, star[1] * S + 2);
    snake.forEach(([x, y], i) => { g.fillStyle = i ? "#ffb46a" : "#ffe08a"; g.beginPath(); (g.roundRect || g.rect).call(g, x * S + 1.5, y * S + 1.5, S - 3, S - 3, 8); g.fill(); });
    if (dead) { g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, 400, 400); g.fillStyle = "#fff"; g.font = "bold 28px system-ui"; g.textAlign = "center"; g.fillText("Press a key to play again", 200, 185); g.textAlign = "left"; }
  };
  setInterval(() => {
    if (dead) return; dir = next;
    const h = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
    if (!document.hasFocus() && score === 0) return draw();
    if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || snake.some(([x, y]) => x === h[0] && y === h[1])) { dead = true; return draw(); }
    snake.unshift(h);
    if (h[0] === star[0] && h[1] === star[1]) { document.getElementById("score").textContent = ++score; place(); } else snake.pop();
    draw();
  }, 140);
  start(); draw();
</script>
</body>
</html>`;

const TIMERS = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Homework timers</title>
<style>
  body { margin: 0; padding: 26px; min-height: 100vh; background: #2a1a3e; color: #fff; font-family: system-ui, sans-serif; }
  h1 { margin: 0 0 18px; font-size: 24px; }
  main { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  button { padding: 20px; border: 0; border-radius: 18px; background: #45306a; color: #fff; font: inherit; text-align: left; cursor: pointer; }
  button b { display: block; font-size: 42px; font-variant-numeric: tabular-nums; }
  button.on { background: #f29a43; color: #2a1406; } button.done { background: #35b07a; color: #06180f; }
</style>
</head>
<body>
<h1>What's next, Ella?</h1>
<main></main>
<script>
  const jobs = [["Reading", 15], ["Math", 20], ["Break", 5], ["Piano", 10]];
  const show = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  jobs.forEach(([name, min]) => {
    const b = document.createElement("button"); let left = min * 60, t = null;
    const draw = () => { b.innerHTML = name + "<b>" + (left ? show(left) : "Done!") + "</b>"; b.className = t ? "on" : left ? "" : "done"; };
    b.onclick = () => { if (t) { clearInterval(t); t = null; } else { if (!left) left = min * 60; t = setInterval(() => { if (--left <= 0) { clearInterval(t); t = null; left = 0; } draw(); }, 1000); } draw(); };
    draw(); document.querySelector("main").append(b);
  });
</script>
</body>
</html>`;

export const moreOf = (chat, d) => [
  chat("Claude", "Paying off the card", d(10, 26, 16, 5),
    ["I owe 4,200 on a credit card at 22%. Table: what if I pay 150, 200, 250, 300 or 400 a month?", `### Paying off $4,200 at 22%

| Pay a month | Done in | Interest you pay | You save |
|---|---|---|---|
| $150 | 40 months | $1,747 | $0 |
| $200 | 27 months | $1,152 | $595 |
| $250 | 21 months | $867 | $880 |
| $300 | 17 months | $699 | $1,048 |
| $400 | 12 months | $508 | $1,239 |

Going from $150 to $250 cuts the interest in half. If you can only do that for a few months, start with the biggest payments first.`]),

  chat("ChatGPT", "Ben's CV in one page", d(1, 24, 12, 10),
    ["rewrite the top of my husband's resume, nurse, 9 years, wants to move into teaching nurses", `**Ben [Last Name]**
Registered nurse who teaches

Nine years on a busy emergency ward, the last three showing new nurses the ropes. I explain calmly, I check twice, and people ask to be on my shift. Now I want to teach full time.

**What I bring**
- Trained 24 new nurses, 22 of them still on the ward
- Wrote the checklist every shift now starts with
- Run a first aid evening for parents, four times a year

**Next step**
A teaching post at a nursing school, from September.`]),

  chat("Gemini", "Overnight oats, five jars", d(6, 1, 21, 30),
    ["overnight oats for the whole work week, 5 jars", `### Overnight Oats for Five Days

**Servings:** 5
**Total time:** 10 minutes, plus one night

**Ingredients**
* 2 1/2 cups rolled oats
* 2 1/2 cups milk
* 1 1/4 cups Greek yogurt
* 5 tbsp chia seeds
* 5 tsp maple syrup
* 2 cups blueberries

**Steps**
1. Line up five jars. Put 1/2 cup oats and 1 tbsp chia seeds in each.
2. Add 1/2 cup milk, 1/4 cup yogurt and 1 tsp maple syrup to each jar and stir.
3. Top with the blueberries, close the lids and leave in the fridge overnight.
4. They keep for 5 days. Stir before you eat.`]),

  chat("ChatGPT", "Miller wedding, hour by hour", d(4, 18, 7, 5),
    ["timeline for the miller wedding for me as the photographer, ceremony 3pm, sunset 7:40pm", `# Miller Wedding, 12:30 to 21:00

| Time | What | Where |
|---|---|---|
| 12:30 | Getting ready, rings, shoes, letters | Hotel, room 214 |
| 14:15 | First look, just the two of them | Garden behind the hotel |
| 15:00 | Ceremony | The old chapel |
| 15:45 | Family pictures, list with names in my bag | Chapel steps |
| 17:30 | Dinner, details before people sit down | The barn |
| 19:20 | Ten minutes of sunset with the couple | The field on the west side |
| 20:15 | First dance | The barn |

Sunset is at 19:40, so be in the field by 19:15.`]),

  chat("Claude", "Two days in Porto", d(11, 24, 22, 0),
    ["we might add Porto after Lisbon, 2 days with Ella. ideas?", `# Two Days in Porto with Ella

## Day 1: The river
- **9:30** São Bento station, the walls are blue tiles from floor to ceiling
- **11:00** Walk down to the Ribeira
- **12:30** Lunch by the water
- **14:30** Cross the Dom Luís I bridge on the top level
- **15:30** Cable car down in Gaia

## Day 2: Trams and the sea
- **10:00** Livraria Lello, book the first slot
- **11:30** Tram 1 along the river to Foz
- **13:00** Beach picnic
- **16:00** Serralves park, the treetop walk

## Good to know
- The train from Lisbon takes about 3 hours.
- Wear shoes with grip. Porto is steep and the stones are shiny.`]),

  chat("ChatGPT", "Home office plan", d(1, 8, 20, 15),
    ["help me turn the small bedroom into an office, I only have weekends", `## Home Office in Three Weekends

### Weekend 1: Clear and paint
- Empty the room and sell the old bed
- Fill the holes, tape the edges
- Two coats of paint, one a day

### Weekend 2: Light and power
- Desk by the window, screen away from the sun
- Two lamps, one for the desk and one behind it
- One cable box, so nothing lies on the floor

### Weekend 3: Settle in
- Shelf for the cameras, drawer for the drives
- Backdrop roll behind the door
- Test a video call and look at what's behind you`]),

  chat("Gemini", "Sixth birthday party", d(4, 11, 20, 50),
    ["plan for Ella's 6th birthday party, 10 kids, 2 hours, at home", `# Ella's Party, 14:00 to 16:00

| Time | What | You need |
|---|---|---|
| 14:00 | Kids arrive, decorate paper crowns | Paper, stickers, glue |
| 14:20 | Treasure hunt in the garden | 10 clues, gold coins |
| 14:50 | Musical statues | A speaker |
| 15:10 | Cake and candles | Cake, matches, plates |
| 15:30 | Paint a flowerpot to take home | Pots, brushes, old shirts |
| 15:50 | Goodbye, crowns on and pots in hand | Names on the pots |

Keep the hunt before the cake, never after.`]),

  chat("Claude", "Moving companies", d(4, 27, 10, 40),
    ["compare these three moving quotes for me: price, how many people, boxes, insurance", `| Company | Price | People | Hours | Boxes | Insured up to |
|---|---|---|---|---|---|
| Two Strong Friends | $640 | 2 | 6 | $45 extra | $5,000 |
| CityMove | $890 | 3 | 5 | Included | $20,000 |
| Hill & Sons | $1,120 | 4 | 3 | Included | $50,000 |

For a third floor without a lift I'd take CityMove. Two people will need longer than six hours, and every hour more is $95.`]),

  chat("Gemini", "School runs in September", d(8, 30, 18, 25),
    ["make the september school runs fair, me, Ben and my mom, in a table", `Here is the week. Everyone gets one free morning:

| Day | To school | Pick up | After school | Dinner |
|---|---|---|---|---|
| Monday | Sam | Ben | Homework | Ben |
| Tuesday | Ben | Mom | Swimming, 16:30 | Mom |
| Wednesday | Sam | Sam | Piano, 15:45 | Sam |
| Thursday | Mom | Ben | Free | Ben |
| Friday | Ben | Sam | Playground | Pizza |`]),

  chat("Gemini", "Snake game with stars", d(8, 2, 20, 0),
    ["make a snake game where the snake eats stars, for the tablet, Ella wants to swipe", `Here it is, in one file. It works with arrow keys and with swipes on the tablet.

\`\`\`html
${SNAKE}
\`\`\``]),

  chat("ChatGPT", "Homework timers", d(9, 29, 15, 30),
    ["one page with 4 timers for Ella's homework, big buttons she can hit herself", `Big buttons, one tap to start and one to stop:

\`\`\`html
${TIMERS}
\`\`\``]),

  chat("Claude", "New wifi router", d(8, 25, 9, 15),
    ["how do I set up the new wifi router? all our things should stay online", `Fifteen minutes, best while nobody is on a call:

1. **Write down the old name and password.** Give the new router the same ones and every phone, TV and printer finds it by itself.
2. **Plug it in.** The cable from the wall goes into the port with its own color, usually marked WAN or Internet.
3. **Wait 5 minutes.** The light stops blinking when it's ready.
4. **Open its app or the address on its sticker** and change the admin password first.
5. **Set the old name and password** for the wifi, then save.
6. **Put it high and in the open.** Not in a cupboard and not behind the TV.`]),

  chat("ChatGPT", "Wedding bag checklist", d(9, 11, 21, 0),
    ["checklist for packing my camera bag for a wedding tomorrow", `# Wedding Saturday, pack the bag

## The night before
- [ ] Charge 6 batteries and both flashes
- [ ] Empty and format the memory cards
- [ ] Set both cameras to the same time

## In the bag
- [ ] Two cameras, three lenses
- [ ] Family list with names, printed twice
- [ ] Safety pins, tape, a sewing kit
- [ ] Umbrella, the clear one
- [ ] Water and two snack bars

## Last thing
- [ ] Phone on silent
- [ ] Check the traffic, leave 40 minutes early`]),

  chat("ChatGPT", "15 minutes for my back", d(6, 24, 6, 10),
    ["15 minute routine for my lower back, I carry cameras all day, no equipment", `## 15-Minute Back Routine

**Do it 4 times a week. Stop if anything hurts.**

### Daily set
- Cat-cow: 2 x 10
- Bird dog: 3 x 8 each side, rest 30 seconds
- Glute bridge: 3 x 12, rest 30 seconds
- Side plank: 2 x 20 seconds each side
- Child's pose: 1 x 60 seconds

### Longer set for Sundays
- Dead bug: 3 x 10, rest 30 seconds
- Hip hinge: 3 x 12, rest 45 seconds
- Wall sit: 3 x 30 seconds, rest 45 seconds
- Hamstring stretch: 2 x 30 seconds`]),

  chat("Claude", "Cover letter for Leo", d(5, 9, 17, 0),
    ["my nephew Leo is applying for a summer job at a bookshop, write his cover letter. he's 17, reads a lot, helped me on Saturdays for a year", `Dear [Manager's Name],

I'm writing about the summer job at [Bookshop Name]. I'm 17, I finish school on [Date], and I've read my way through most of my town's library.

For the past year I've helped at my aunt's photo shoots on Saturdays. I carried the lights, made nervous people laugh, and learned that they come back when you remember their names. I'd love to do the same with books.

I can start in June and I'm free every weekend. Could I come in and say hello?

Kind regards,
Leo [Last Name]
[Phone Number]`]),

  chat("Gemini", "Space quiz for Ella's class", d(10, 9, 18, 45),
    ["space quiz for 6 year olds, 5 questions, 3 options", `# Space Quiz

**1. Which planet do we live on?**
A) Mars
B) Earth
C) Jupiter

**2. What is the Sun?**
A) A planet
B) A moon
C) A star

**3. Which planet has the biggest rings?**
A) Saturn
B) Venus
C) Earth

**4. What goes around the Earth?**
A) The Sun
B) The Moon
C) Mars

**5. Which planet is called the red planet?**
A) Mars
B) Neptune
C) Mercury

**Answers**
1. B
2. C
3. A
4. B
5. A`]),

  chat("Claude", "Biology words, flash cards", d(3, 3, 13, 20),
    ["make flashcards of 6 biology words so Leo learns them", `**Q: What is osmosis?**
A: Water moving through a thin wall, from the side with less salt or sugar to the side with more.

**Q: What does an enzyme do?**
A: It speeds up a reaction in the body without being used up.

**Q: What is photosynthesis?**
A: Plants making sugar and oxygen from light, water and carbon dioxide.

**Q: What are mitochondria?**
A: The parts of a cell that turn food into energy it can use.

**Q: What is mitosis?**
A: One cell splitting into two that are the same.

**Q: What is an ecosystem?**
A: All the living things in a place, together with the place itself.`]),

  chat("ChatGPT", "Poem for our Christmas card", d(12, 5, 22, 10),
    ["a short poem for our christmas card, for friends we don't see enough", `**Ten to Four**

The light's going gold and the year's going small,
there's a coat on each hook and a drawing on the wall.
We meant to come over, we meant to write more,
and the months all ran past us and out of the door.

So here is a card, and we mean every line:
we think of you often, we hope you are fine.
There's a chair by the window, the kettle is on.
Come and see us in spring, when the snow is all gone.`]),

  chat("Gemini", "School meeting, the short version", d(9, 3, 11, 0),
    ["summarize this letter from Ella's school in simple words: (pasted letter, 4 pages)", `Ella's class gets a new teacher, Ms. Okafor, from Monday. The day now starts at 8:15, ten minutes earlier than last year.

Two things need an answer from you. The form for the swimming lessons has to be back by Friday, and they want to know who may pick her up besides you.

The class trip to the planetarium is on October 9 and costs $18. There is a parents' evening on September 24 at 7 pm, and they're still looking for two people to help at the winter fair.`]),

  chat("ChatGPT", "Gift ideas for Mom", d(11, 1, 19, 40),
    ["10 gift ideas for my mom's 65th, she gardens, hates clutter, under $80", `**For the garden**
1. **A Japanese hori knife:** digs, cuts and weeds, and lasts for years
2. **A rose with her name on the tag:** a climbing one for the south wall
3. **Good gloves:** goatskin, in her size

**To do together**
4. **A day at the botanical garden:** lunch included
5. **A pottery class:** she makes the pot, you bring the plant
6. **A sunrise photo walk:** just you two, coffee in a flask

**Small and lovely**
7. **A year of seeds:** one packet in the mail each month
8. **A framed photo of the old garden:** the one with the swing
9. **Her recipes in a little book:** written out by Ella
10. **A bird feeder with a window:** for the kitchen side`]),

  chat("Claude", "Names for the studio", d(7, 21, 12, 5),
    ["names for my photo studio, friendly, not fancy", `A few that sound like you:

- **Say Something:** better than "say cheese"
- **Good Light:** what everybody comes for
- **The Corner Window:** where your best portraits happen
- **Ten to Four:** the hour you always book
- **Hold Still, Kidding:** for the families
- **Sam & Shutter**
- **Plain Sight**`]),

  chat("Claude", "Expenses by month", d(7, 2, 15, 15),
    ["python script that adds up my expenses by month from the csv my bank gives me", `This reads the file and prints one line per month:

\`\`\`python
import csv
from collections import defaultdict

totals = defaultdict(float)

with open("bank.csv", newline="") as f:
    for row in csv.DictReader(f):
        amount = float(row["Amount"].replace(",", ""))
        if amount < 0:                       # money that went out
            totals[row["Date"][:7]] += -amount

for month, spent in sorted(totals.items()):
    print(f"{month}  \${spent:,.2f}")

print(f"All together: \${sum(totals.values()):,.2f}")
\`\`\`

Put \`bank.csv\` next to the script. The dates should look like 2026-07-02.`]),

  chat("ChatGPT", "Who has not paid, Excel", d(10, 1, 21, 20),
    ["excel formula: if the invoice is older than 14 days and column D is empty, write late", `Put this in E2 and pull it down:

\`\`\`excel
=IF(AND(D2="", TODAY()-B2>14), "late, "&(TODAY()-B2-14)&" days", "")
\`\`\`

B is the date of the invoice, D is the date it was paid.`]),
];
