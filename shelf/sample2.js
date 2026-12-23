// More of Sam's invented chats, so the sample shelf is a full one (see sample.js).

const SNAKE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Bun Snake</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-content: center; justify-items: center; gap: 12px; background: #123b34; color: #fff; font-family: ui-rounded, system-ui, sans-serif; }
  h1 { margin: 0; font-size: 24px; } canvas { border-radius: 18px; background: #1d5b4f; touch-action: none; max-width: 92vw; }
  p { margin: 0; opacity: .85; }
</style>
</head>
<body>
<h1>Bun Snake: <span id="score">0</span></h1>
<canvas id="c" width="400" height="400"></canvas>
<p>Arrow keys, or swipe</p>
<script>
  const c = document.getElementById("c"), g = c.getContext("2d"), N = 16, S = c.width / N;
  let snake, dir, next, bun, score, dead;
  const place = () => { do { bun = [Math.random() * N | 0, Math.random() * N | 0]; } while (snake.some(([x, y]) => x === bun[0] && y === bun[1])); };
  const start = () => { snake = [[5, 8], [4, 8], [3, 8], [2, 8]]; dir = next = [1, 0]; score = 0; dead = false; document.getElementById("score").textContent = 0; bun = [11, 8]; };
  const turn = (x, y) => { if (dead) return start(); if (x !== -dir[0] || y !== -dir[1]) next = [x, y]; };
  addEventListener("keydown", (e) => { const k = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (k) { e.preventDefault(); turn(...k); } });
  let from; c.onpointerdown = (e) => { from = [e.clientX, e.clientY]; };
  c.onpointerup = (e) => { const x = e.clientX - from[0], y = e.clientY - from[1]; Math.abs(x) > Math.abs(y) ? turn(Math.sign(x), 0) : turn(0, Math.sign(y) || 1); };
  const draw = () => {
    g.clearRect(0, 0, 400, 400); g.font = S * 0.95 + "px sans-serif"; g.textBaseline = "top"; g.fillText("🥐", bun[0] * S, bun[1] * S + 2);
    snake.forEach(([x, y], i) => { g.fillStyle = i ? "#ffb46a" : "#ffe08a"; g.beginPath(); g.roundRect(x * S + 1.5, y * S + 1.5, S - 3, S - 3, 8); g.fill(); });
    if (dead) { g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, 400, 400); g.fillStyle = "#fff"; g.font = "bold 28px system-ui"; g.textAlign = "center"; g.fillText("Press a key to play again", 200, 185); g.textAlign = "left"; }
  };
  setInterval(() => {
    if (dead) return; dir = next;
    const h = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
    if (!document.hasFocus() && score === 0) return draw();
    if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || snake.some(([x, y]) => x === h[0] && y === h[1])) { dead = true; return draw(); }
    snake.unshift(h);
    if (h[0] === bun[0] && h[1] === bun[1]) { document.getElementById("score").textContent = ++score; place(); } else snake.pop();
    draw();
  }, 140);
  start(); draw();
</script>
</body>
</html>`;

const TRAYS = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Four trays, four timers</title>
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
<h1>What's in the oven?</h1>
<main></main>
<script>
  const trays = [["Sourdough", 45], ["Focaccia", 25], ["Cinnamon rolls", 22], ["Rye cookies", 12]];
  const show = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  trays.forEach(([name, min]) => {
    const b = document.createElement("button"); let left = min * 60, t = null;
    const draw = () => { b.innerHTML = name + "<b>" + (left ? show(left) : "Ready!") + "</b>"; b.className = t ? "on" : left ? "" : "done"; };
    b.onclick = () => { if (t) { clearInterval(t); t = null; } else { if (!left) left = min * 60; t = setInterval(() => { if (--left <= 0) { clearInterval(t); t = null; left = 0; } draw(); }, 1000); } draw(); };
    draw(); document.querySelector("main").append(b);
  });
</script>
</body>
</html>`;

export const moreOf = (chat, d) => [
  chat("Claude", "Banana bread for the market", d(10, 26, 16, 5),
    ["my best selling banana bread but with brown butter, one loaf", `# Brown Butter Banana Bread

**Makes:** 1 loaf (serves 10)
**Total time:** 1 hour 20 minutes

## Ingredients
- 1/2 cup butter
- 3 very ripe bananas
- 3/4 cup brown sugar
- 2 eggs
- 1 tsp vanilla extract
- 1 1/2 cups flour
- 1 tsp baking soda
- 1/2 tsp salt
- 1 tsp cinnamon

## Method
1. Melt the butter over medium heat and keep going for 5 minutes, until it smells of nuts and turns golden brown. Let it cool for 10 minutes.
2. Heat the oven to 350°F and line a loaf pan.
3. Mash the bananas, then stir in the brown butter, sugar, eggs and vanilla.
4. Fold in the flour, baking soda, salt and cinnamon until you can't see dry flour.
5. Bake for 55 minutes. A skewer should come out clean.
6. Leave it in the pan for 15 minutes before you turn it out.`]),

  chat("ChatGPT", "Tomato soup for 6", d(1, 24, 12, 10),
    ["roasted tomato soup recipe that freezes well, for 6", `## Roasted Tomato Soup

**Serves:** 6
**Prep:** 10 minutes | **Cook:** 50 minutes

**Ingredients**
- 3 lb ripe tomatoes, halved
- 2 onions, cut into wedges
- 1 head garlic
- 4 tbsp olive oil
- 4 cups vegetable stock
- 1 tsp sugar
- 1 tsp salt
- 1 handful basil

**Instructions**
1. Heat the oven to 400°F. Put the tomatoes, onions and garlic on a tray with the oil and salt.
2. Roast for 40 minutes, until the edges are dark.
3. Squeeze the garlic out of its skin into a pot. Add everything from the tray, the stock and the sugar.
4. Simmer for 10 minutes, then blend with the basil.
5. Let it cool before you freeze it. It keeps for 3 months.`]),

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

  chat("ChatGPT", "Ella's birthday pancakes", d(4, 18, 7, 5),
    ["quick pancakes for 4 before school, it's her birthday", `**Birthday Pancakes**

Serves 4 · 20 minutes

**Ingredients**
- 1 1/2 cups flour
- 1 tbsp sugar
- 1 tbsp baking powder
- 1/2 tsp salt
- 1 1/4 cups milk
- 1 egg
- 3 tbsp melted butter
- 2 tbsp sprinkles

**Instructions**
1. Whisk the flour, sugar, baking powder and salt.
2. Stir in the milk, egg and butter. Lumps are fine. Fold in the sprinkles.
3. Let it rest for 5 minutes while the pan heats up over medium heat.
4. Cook for 2 minutes, until you see bubbles, then flip and cook for 1 minute more.
5. Stack them high and put the candle in the top one.`]),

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

  chat("ChatGPT", "Shop makeover plan", d(1, 8, 20, 15),
    ["help me plan the shop makeover, we can only close for 3 days", `## Shop Makeover in Three Phases

### Phase 1: Before we close
- Measure the counter and order the wood
- Pick the paint and test it on one wall
- Tell regulars and put the dates on the door
- Book the electrician for the lights

### Phase 2: The three closed days
- Clear the front and cover the ovens
- Two coats of paint, one a day
- New counter in, old shelves out
- Lights up and tested

### Phase 3: Opening week
- New price signs on every basket
- Free cookie with each loaf on the first day
- Take photos before the morning rush`]),

  chat("Gemini", "Sixth birthday party", d(4, 11, 20, 50),
    ["plan for Ella's 6th birthday party, 10 kids, 2 hours, at home", `# Ella's Party, 14:00 to 16:00

| Time | What | You need |
|---|---|---|
| 14:00 | Kids arrive, decorate paper crowns | Paper, stickers, glue |
| 14:20 | Treasure hunt in the garden | 10 clues, chocolate coins |
| 14:50 | Musical statues | A speaker |
| 15:10 | Cake and candles | Cake, matches, plates |
| 15:30 | Make your own cookie to take home | Dough, sprinkles, bags |
| 15:50 | Goodbye, crowns and cookies in hand | Names on the bags |

Keep the hunt before the cake, never after.`]),

  chat("Claude", "Flour suppliers", d(5, 27, 10, 40),
    ["compare these three flour quotes for me: per 25 kg bag, delivery, min order", `| Supplier | Price per bag | Delivery | Smallest order | Days to arrive |
|---|---|---|---|---|
| Hill Farm Mill | $31.50 | $18.00 | 10 bags | 2 |
| CityGrain | $27.90 | $35.00 | 20 bags | 4 |
| Old Stone Mill | $36.00 | $0.00 | 6 bags | 1 |

At 20 bags a month, CityGrain is the cheapest: $593 against $648 and $720. Old Stone Mill makes sense only when you run out.`]),

  chat("Gemini", "Who works when", d(8, 30, 18, 25),
    ["make the september schedule fair, hours per person in a table", `Here is the week, with nobody over 40 hours:

| Person | Mon | Tue | Wed | Thu | Fri | Sat | Hours |
|---|---|---|---|---|---|---|---|
| Sam | 4-12 | 4-12 | off | 4-12 | 4-12 | 4-12 | 40 |
| Priya | 7-15 | off | 4-12 | 7-15 | 7-15 | 7-15 | 40 |
| Jonah | off | 7-15 | 7-15 | 10-16 | off | 8-16 | 30 |
| Mia | 12-18 | 12-18 | 12-18 | off | 12-18 | off | 24 |`]),

  chat("Gemini", "Snake game with buns", d(8, 2, 20, 0),
    ["make a snake game where the snake eats buns, for the tablet at the counter", `Here it is, in one file. It works with arrow keys and with swipes on the tablet.

\`\`\`html
${SNAKE}
\`\`\``]),

  chat("ChatGPT", "Oven timers for the wall tablet", d(3, 29, 5, 30),
    ["one page with 4 timers for my oven trays, big buttons I can hit with floury hands", `Big buttons, one tap to start and one to stop:

\`\`\`html
${TRAYS}
\`\`\``]),

  chat("Claude", "New card reader", d(8, 25, 9, 15),
    ["how do I set up the new card reader before we open?", `Ten minutes, before the first customer:

1. **Charge it.** Plug the reader in for at least an hour. The light turns green when it's full.
2. **Update the app.** Open the app on the shop tablet and install the update it offers.
3. **Pair it.** Turn on Bluetooth, hold the power button for 3 seconds, then pick the reader in the app.
4. **Test it.** Take a $1 payment with your own card, then refund it.
5. **Put it in its place.** The signal is best within 5 metres of the tablet.`]),

  chat("ChatGPT", "Van trip checklist", d(12, 10, 21, 0),
    ["checklist for loading the van for the christmas market", `# Christmas market, load the van

## The night before
- [ ] Charge the card reader and the power bank
- [ ] Bake and wrap 60 star loaves
- [ ] Print the price signs

## In the van
- [ ] Folding table and red cloth
- [ ] String lights and the long cable
- [ ] Paper bags, tape, scissors
- [ ] Cash box with $120 in small notes
- [ ] First aid box

## Last thing
- [ ] Flask of coffee
- [ ] Lock the shop, ovens off`]),

  chat("ChatGPT", "15 minutes for my back", d(6, 24, 6, 10),
    ["15 minute routine for my lower back, I stand all day, no equipment", `## 15-Minute Back Routine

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

For the past year I've worked Saturdays in my aunt's bakery. I opened up at six, served a queue that went out of the door, and learned that people come back when you remember what they like. I'd love to do the same with books.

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

  chat("Claude", "Bread words, flash cards", d(3, 3, 13, 20),
    ["make flashcards of 6 baking words so Jonah learns them", `**Q: What is autolyse?**
A: Letting flour and water rest together before you add salt and starter, so the dough gets stretchy by itself.

**Q: What is a banneton?**
A: The basket that holds the loaf while it rises and leaves the rings on the crust.

**Q: What does "crumb" mean?**
A: The inside of the loaf: how open, soft or tight it is.

**Q: What is a poolish?**
A: A wet starter of equal flour and water with a little yeast, left overnight for flavor.

**Q: What is oven spring?**
A: The last big rise in the first ten minutes of baking.

**Q: What is scoring?**
A: Cutting the top with a blade so the loaf opens where you want it to.`]),

  chat("ChatGPT", "Poem for the shop window", d(12, 5, 22, 10),
    ["a short poem for the shop window in december", `**Four in the Morning**

The street is asleep and the ovens are on,
the flour is snowing, the dark's nearly gone.
There's rye in the basket and stars in the glaze,
and warmth by the window for cold, windy days.

So stamp off your boots and come in from the street,
there's coffee, there's cinnamon, somewhere to eat.
The year's growing short, but the bread's rising tall:
come in, there is plenty, enough for us all.`]),

  chat("Gemini", "Summary of the hygiene inspection", d(9, 3, 11, 0),
    ["summarize this inspection report for my team, simple words: (pasted report, 4 pages)", `We passed, with a score of 4 out of 5. The inspector liked our cleaning log and said the ovens and the front were spotless.

Two things cost us the last point. The fridge by the back door was at 7°C, and it must be 5°C or colder. And the flour bags were on the floor; they need to be on a rack.

The fridge is being fixed on Thursday. Until then, milk and cream go in the big fridge. The rack for the flour arrives on Friday. The inspector comes back in six weeks.`]),

  chat("ChatGPT", "Gift ideas for Mom", d(11, 1, 19, 40),
    ["10 gift ideas for my mom's 65th, she gardens, hates clutter, under $80", `**For the garden**
1. **A Japanese hori knife:** digs, cuts and weeds, and lasts for years
2. **A rose with her name on the tag:** a climbing one for the south wall
3. **Good gloves:** goatskin, in her size

**To do together**
4. **A day at the botanical garden:** lunch included
5. **A pottery class:** she makes the pot, you bring the plant
6. **Bread morning at the bakery:** just you two, before opening

**Small and lovely**
7. **A year of seeds:** one packet in the mail each month
8. **A framed photo of the old garden:** the one with the swing
9. **Her recipes in a little book:** written out by Ella
10. **A bird feeder with a window:** for the kitchen side`]),

  chat("Claude", "Name for the delivery van", d(7, 21, 12, 5),
    ["funny names for our delivery van", `A few that made me smile:

- **Rolls Royce:** it carries rolls, it's not a Royce
- **Vincent Van Dough**
- **The Yeast Mobile**
- **Bun on the Run**
- **Loaf Actually**
- **Dough-livery**
- **Crumbelina**`]),

  chat("Claude", "Price labels from my list", d(7, 2, 15, 15),
    ["python script that turns my price list csv into printable labels", `This makes one HTML page of labels, ready to print:

\`\`\`python
import csv
import html

LABEL = """<div class="label"><b>{name}</b><span>\${price}</span></div>"""

with open("prices.csv", newline="") as f:
    rows = list(csv.DictReader(f))

labels = "\\n".join(
    LABEL.format(name=html.escape(r["name"]), price=r["price"]) for r in rows
)

with open("labels.html", "w") as out:
    out.write("<style>.label { display: inline-block; width: 6cm; padding: 1cm; border: 1px solid #ccc; font: 20px sans-serif } b { display: block }</style>")
    out.write(labels)

print(f"{len(rows)} labels written to labels.html")
\`\`\`

Put \`prices.csv\` next to the script with two columns: name and price.`]),

  chat("ChatGPT", "Best sellers from the till", d(10, 1, 21, 20),
    ["sql to get my 10 best selling products last month from the till database", `\`\`\`sql
SELECT p.name,
       SUM(s.quantity) AS sold,
       SUM(s.quantity * s.price) AS revenue
FROM sales s
JOIN products p ON p.id = s.product_id
WHERE s.sold_at >= date('now', 'start of month', '-1 month')
  AND s.sold_at < date('now', 'start of month')
GROUP BY p.name
ORDER BY sold DESC
LIMIT 10;
\`\`\``]),
];
