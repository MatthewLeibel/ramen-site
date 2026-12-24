// The sample shelf: invented chats of Sam, who runs a small bakery (the person in RAMen's other pictures). They go
// through the same sorter as a real export, so what a visitor sees is what the code really does.

import { moreOf } from "./sample2.js";

const d = (m, day, h = 10, min = 0, y = 2026) => Math.floor(new Date(y, m - 1, day, h, min).getTime() / 1000);
const chat = (app, title, t, ...turns) => ({ app, id: title, title, created: t, updated: t, project: null, messages: turns.flatMap(([q, a], i) => [{ who: "you", text: q, t: t + i * 240 }, { who: "ai", text: a, t: t + i * 240 + 40 }]) });

const GAME = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Ella's Memory Game</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-content: center; gap: 18px; background: #1e2b5e; font-family: ui-rounded, system-ui, sans-serif; color: #fff; text-align: center; }
  h1 { margin: 0; font-size: 26px; }
  #board { display: grid; grid-template-columns: repeat(4, minmax(0, 78px)); gap: 10px; justify-content: center; padding: 0 12px; }
  .card { aspect-ratio: 1; padding: 0; border: 0; border-radius: 16px; font-size: 38px; background: #ffb46a; cursor: pointer; transition: transform .15s, background .2s; }
  .card:active { transform: scale(.94); }
  .card.open, .card.done { background: #fff3e2; }
  .card.done { opacity: .75; }
</style>
</head>
<body>
<h1>Find the pairs, Ella!</h1>
<div id="board"></div>
<p id="note">0 tries</p>
<script>
  const faces = ["🐱", "🍪", "🌟", "🎈", "🦊", "🍓", "🚲", "🐳"];
  const deck = [...faces, ...faces].sort(() => Math.random() - 0.5);
  const board = document.getElementById("board"), note = document.getElementById("note");
  let open = [], tries = 0, found = 0;
  deck.forEach((face) => {
    const b = document.createElement("button");
    b.className = "card"; b.setAttribute("aria-label", "card");
    b.onclick = () => {
      if (open.length === 2 || b.classList.contains("open") || b.classList.contains("done")) return;
      b.classList.add("open"); b.textContent = face; open.push([b, face]);
      if (open.length < 2) return;
      tries++; note.textContent = tries + (tries === 1 ? " try" : " tries");
      const [x, y] = open, same = x[1] === y[1];
      setTimeout(() => {
        [x, y].forEach(([c]) => { c.classList.remove("open"); same ? c.classList.add("done") : (c.textContent = ""); });
        open = []; if (same && ++found === faces.length) note.textContent = "All found in " + tries + " tries!";
      }, same ? 250 : 800);
    };
    board.append(b);
  });
</script>
</body>
</html>`;

const CALC = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Loaf price calculator</title>
<style>
  body { margin: 0; padding: 28px; background: #fff7ea; font-family: system-ui, sans-serif; color: #3a2413; }
  h1 { margin: 0 0 18px; font-size: 24px; }
  label { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin: 10px 0; font-weight: 600; }
  input { width: 110px; padding: 9px 11px; border: 2px solid #e3c9a4; border-radius: 10px; font: inherit; text-align: right; background: #fff; }
  .out { margin-top: 22px; padding: 18px 20px; border-radius: 16px; background: #b45c10; color: #fff; }
  .out b { font-size: 34px; display: block; }
</style>
</head>
<body>
<h1>What should a loaf cost?</h1>
<label>Ingredients per loaf ($) <input id="ing" type="number" step="0.01" value="1.10"></label>
<label>Minutes of work <input id="min" type="number" value="9"></label>
<label>Pay per hour ($) <input id="pay" type="number" value="18"></label>
<label>Oven and rent per loaf ($) <input id="rent" type="number" step="0.01" value="0.65"></label>
<label>Profit you want (%) <input id="mar" type="number" value="30"></label>
<div class="out">Charge<b id="price"></b><span id="note"></span></div>
<script>
  const v = (id) => Number(document.getElementById(id).value) || 0;
  const show = () => {
    const cost = v("ing") + (v("min") / 60) * v("pay") + v("rent"), price = cost / (1 - Math.min(90, v("mar")) / 100);
    document.getElementById("price").textContent = "$" + price.toFixed(2);
    document.getElementById("note").textContent = "It costs you $" + cost.toFixed(2) + ", so you keep $" + (price - cost).toFixed(2) + ".";
  };
  document.querySelectorAll("input").forEach((i) => i.addEventListener("input", show)); show();
</script>
</body>
</html>`;

export const CHATS = [
  chat("ChatGPT", "Weeknight chicken curry", d(3, 12, 17, 40),
    ["what can I cook tonight with chicken thighs, a can of coconut milk and spinach? under an hour", `Good news, that's a curry! Here's an easy one:

### Coconut Chicken Curry

**Serves:** 4
**Total time:** 40 minutes

**Ingredients:**
- 1 1/2 lb chicken thighs, cut into pieces
- 1 tbsp oil
- 1 large onion, chopped
- 3 cloves garlic, minced
- 1 tbsp ginger, grated
- 2 tbsp curry powder
- 1 (14 oz) can coconut milk
- 1/2 cup yogurt
- 5 oz spinach
- 1 tsp salt

**Instructions:**
1. Heat the oil over medium heat and cook the onion for 8 minutes, until soft and golden.
2. Add the garlic, ginger and curry powder and stir for 1 minute.
3. Add the chicken and salt and brown it for 5 minutes.
4. Pour in the coconut milk and simmer for 20 minutes.
5. Stir in the spinach and yogurt and cook for 2 minutes. Serve with rice.

Would you like a rice recipe to go with it?`],
    ["make it dairy free please, Ben can't have yogurt", `Of course! Here's the dairy-free version:

### Coconut Chicken Curry (dairy free)

**Serves:** 4
**Total time:** 40 minutes

**Ingredients:**
- 1 1/2 lb chicken thighs, cut into pieces
- 1 tbsp oil
- 1 large onion, chopped
- 3 cloves garlic, minced
- 1 tbsp ginger, grated
- 2 tbsp curry powder
- 1 (14 oz) can coconut milk
- 1 tbsp lime juice
- 5 oz spinach
- 1 tsp salt

**Instructions:**
1. Heat the oil over medium heat and cook the onion for 8 minutes, until soft and golden.
2. Add the garlic, ginger and curry powder and stir for 1 minute.
3. Add the chicken and salt and brown it for 5 minutes.
4. Pour in the coconut milk and simmer for 20 minutes.
5. Stir in the spinach and lime juice and cook for 2 minutes. Serve with rice.`]),

  chat("Claude", "Lemon cake for Mom's 65th", d(11, 8, 20, 5),
    ["I need a lemon cake for 12 people for my mom's birthday. She loves it sharp, not sweet.", `Here's a sharp, tall lemon cake that feeds twelve.

## Sharp Lemon Layer Cake

**Serves:** 12
**Total time:** 1 hour 20 minutes

### Ingredients
- 340 g butter, soft
- 300 g sugar
- 6 eggs
- 340 g flour
- 3 tsp baking powder
- 4 lemons, zest and juice
- 120 ml milk
- 400 g cream cheese
- 100 g powdered sugar

### Method
1. Heat the oven to 180°C and line two 23 cm tins.
2. Beat the butter and sugar for 5 minutes, until pale.
3. Add the eggs one at a time, then fold in the flour, baking powder and zest.
4. Loosen with the milk and half of the lemon juice. Divide between the tins.
5. Bake for 32 to 35 minutes, until a skewer comes out clean.
6. Cool for 1 hour. Beat the cream cheese, powdered sugar and the rest of the juice, then fill and cover the cake.`]),

  chat("Gemini", "No-knead focaccia", d(2, 2, 8, 15),
    ["easiest focaccia recipe, overnight in the fridge", `# Overnight No-Knead Focaccia

**Serves:** 8
**Prep time:** 10 minutes, plus one night

**Ingredients**
* 500 g bread flour
* 400 ml warm water
* 7 g dried yeast
* 10 g salt
* 60 ml olive oil
* 2 sprigs rosemary

**Instructions**
1. Stir the flour, yeast, salt and water until no dry flour is left. Cover and leave in the fridge for 12 hours.
2. Oil a tray, tip the dough in and let it rise for 2 hours.
3. Heat the oven to 220°C. Press your fingers deep into the dough, then add the rest of the oil, the rosemary and salt.
4. Bake for 25 minutes, until deep golden.`]),

  chat("ChatGPT", "4 days in Lisbon", d(11, 20, 21, 10),
    ["Plan 4 days in Lisbon in March for two adults and a 6 year old. We like food, views, not too much walking.", `# 4 Days in Lisbon with a 6-Year-Old

## Day 1: Alfama, slowly
- **10:00 AM:** Ride tram 28 up to Graça, early enough to get seats
- **12:30 PM:** Lunch at a tasca in Alfama, grilled sardines and rice
- **Afternoon:** São Jorge Castle, for the peacocks and the view
- **Evening:** Early dinner near the river, then ice cream

## Day 2: Belém
- **9:30 AM:** Jerónimos Monastery before the lines
- **11:30 AM:** Pastéis de Belém, order six
- **Afternoon:** Boat-shaped monument, then the playground in the garden across the street
- **Evening:** Time Out Market, so everyone picks their own

## Day 3: The big fish
- **10:00 AM:** Lisbon Oceanarium, plan three hours
- **Afternoon:** Cable car along the river at Parque das Nações
- **Evening:** Quiet night in, takeaway chicken from a churrasqueira

## Day 4: Sintra, the easy way
- **9:00 AM:** Train from Rossio to Sintra
- **10:30 AM:** Pena Palace by bus, not on foot
- **1:30 PM:** Lunch in town, try a travesseiro
- **Evening:** Sunset at Miradouro da Senhora do Monte

## Good to know
- Buy a Viva Viagem card each and load it with zapping credit
- March evenings are cool, pack a light jacket
- Most museums are free for children under 12

Want me to add restaurants with a kids' menu?`]),

  chat("Claude", "Half marathon in 12 weeks", d(10, 5, 7, 20),
    ["Training plan for the Berlin half marathon on April 12. I run about 10 miles a week now, three days a week, early mornings.", `# 12 Weeks to the Berlin Half

## Weeks 1-3: Base
- **Tuesday:** 3 easy miles
- **Thursday:** 4 miles, the last one a little faster
- **Sunday:** Long run, 5 then 6 then 7 miles

## Weeks 4-6: Build
- **Tuesday:** 4 miles with 6 short hills
- **Thursday:** 5 miles, 3 of them at race pace
- **Sunday:** Long run, 8 then 9 then 7 miles

## Weeks 7-10: Race shape
- **Tuesday:** 5 miles easy
- **Thursday:** 6 miles, 4 of them at race pace
- **Sunday:** Long run, 9 then 10 then 11 then 8 miles

## Weeks 11-12: Rest and race
- **Tuesday:** 3 easy miles
- **Thursday:** 2 miles with 4 quick strides
- **Sunday:** 6 miles, then race day

If a week goes badly, repeat it. Two easy weeks beat one injury.`]),

  chat("Gemini", "3-day strength plan", d(1, 15, 6, 50),
    ["3 day gym workout plan for someone who stands all day at work, 45 min each, dumbbells and a barbell", `## 3-Day Strength Plan

### Day 1: Legs and back
* Goblet squat: 4 x 8, rest 90 sec
* Romanian deadlift: 3 x 10, rest 90 sec
* One-arm dumbbell row: 3 x 12, rest 60 sec
* Plank: 3 x 45 sec, rest 45 sec

### Day 2: Push
* Bench press: 4 x 6, rest 2 min
* Shoulder press: 3 x 10, rest 90 sec
* Push-ups: 3 x 15, rest 60 sec
* Triceps extension: 3 x 12, rest 60 sec

### Day 3: Whole body
* Deadlift: 4 x 5, rest 2 min
* Split squat: 3 x 10, rest 90 sec
* Lat pulldown: 3 x 12, rest 60 sec
* Biceps curl: 3 x 12, rest 60 sec

Add a little weight when you can do every rep of every set.`]),

  chat("ChatGPT", "High-protein week", d(5, 3, 19, 30),
    ["weekly meal plan, high protein, quick, I start work at 4am so breakfast has to be portable", `Here's a week that travels well:

| Day | Breakfast | Lunch | Dinner |
|---|---|---|---|
| Monday | Egg muffins | Chicken and rice bowl | Salmon, potatoes, greens |
| Tuesday | Greek yogurt jar | Lentil soup | Turkey tacos |
| Wednesday | Peanut butter oats | Tuna wrap | Beef stir-fry |
| Thursday | Egg muffins | Leftover stir-fry | Chickpea curry |
| Friday | Greek yogurt jar | Chicken and rice bowl | Fish and slaw |
| Saturday | Omelette | Lentil soup | Homemade pizza |
| Sunday | Pancakes with Ella | Roast chicken | Soup from the bones |`]),

  chat("Claude", "What each loaf costs", d(9, 14, 14, 25),
    ["Make a table: what each of my breads costs me and what I sell it for, with the profit. Sourdough 2.35 cost sells 6, baguette 1.05 sells 4, rye 2.70 sells 7, brioche 2.90 sells 6.50, focaccia 1.80 sells 5.50, cinnamon roll 0.95 sells 4.25", `Here it is, sorted by what you keep from each one.

### Cost and profit per bread

| Bread | Costs | Sells for | Profit | Sold a week |
|---|---|---|---|---|
| Rye | $2.70 | $7.00 | $4.30 | 60 |
| Focaccia | $1.80 | $5.50 | $3.70 | 45 |
| Sourdough | $2.35 | $6.00 | $3.65 | 210 |
| Brioche | $2.90 | $6.50 | $3.60 | 40 |
| Cinnamon roll | $0.95 | $4.25 | $3.30 | 180 |
| Baguette | $1.05 | $4.00 | $2.95 | 150 |

Rye earns the most per loaf, but sourdough and cinnamon rolls pay the rent.`]),

  chat("ChatGPT", "Card readers compared", d(8, 22, 11, 45),
    ["compare Stripe, Square and SumUp for a small bakery, as a table", `### Card readers for a small shop

| Provider | Reader | Fee in person | Fee online | Monthly | Good for |
|---|---|---|---|---|---|
| Square | $59 | 2.6% | 2.9% | $0 | Shop and orders in one place |
| Stripe | $59 | 2.7% | 2.9% | $0 | Your own website |
| SumUp | $39 | 2.75% | 3.5% | $0 | Markets and pop-ups |

Fees change, so check each site before you sign up.`]),

  chat("Gemini", "December budget", d(12, 1, 20, 40),
    ["put our december budget in a table: rent 1450, groceries 620, childcare 480, presents 350, lisbon flights 612, gas 140, phones 85, gym 45", `### December budget

| What | Amount | Can it wait? |
|---|---|---|
| Rent | $1,450 | No |
| Groceries | $620 | No |
| Lisbon flights | $612 | Book by the 10th |
| Childcare | $480 | No |
| Presents | $350 | Set a limit |
| Gas | $140 | No |
| Phones | $85 | No |
| Gym | $45 | Pause for a month |
| **Total** | **$3,782** | |`]),

  chat("ChatGPT", "Email about the second oven", d(6, 4, 9, 5),
    ["write a polite email to my landlord asking if I can put in a second oven, I'd pay for the wiring", `Sure! Here's a friendly, clear version:

**Subject:** Adding a second oven at [Shop Address]

Dear [Landlord's Name],

I hope you're well. The bakery is growing, and I'd like to add a second oven in the back kitchen before the autumn.

It needs its own electrical line. I would pay for a licensed electrician, share the plans with you first, and leave everything in place if I ever move out.

Would you be open to this? I can show you the spot any afternoon after 2 pm, or on [Date].

Thank you for considering it.

Kind regards,
Sam
[Phone Number]

Let me know if you'd like it shorter!`]),

  chat("Claude", "Wedding catering quote", d(10, 19, 13, 0),
    ["Draft an email with a quote for a wedding: 80 guests, dessert table, $1,150, 30% deposit, delivery included. Couple is Priya and Tom.", `Subject: Your dessert table, September 12

Hi Priya and Tom,

Congratulations, and thank you for asking us to be part of your day.

For 80 guests I suggest a dessert table with a lemon layer cake, mini cinnamon rolls, rye cookies and fruit tarts. The price is $1,150, with delivery and setup included.

To hold the date I ask for a 30% deposit ($345), and the rest a week before the wedding. I'd love to have you both in for a tasting on a Thursday afternoon.

Shall I put your name on the calendar?

Warmly,
Sam`]),

  chat("ChatGPT", "Unpaid invoice reminder", d(7, 9, 16, 10),
    ["email to a cafe that hasn't paid invoice 1042, 3 weeks late, friendly but firm", `**Subject:** Invoice 1042, now three weeks late

Hi [Name],

I hope the terrace season is going well. Invoice 1042 for $486 was due on June 18, and I haven't seen the payment yet.

Could you let me know when it will go out? If it's already on its way, please ignore this note. I'll pause new deliveries after [Date] if it's still open, which I'd really like to avoid.

Thanks,
Sam`]),

  chat("Gemini", "Reply to a one-star review", d(11, 28, 18, 20),
    ["write a short reply to a 1 star review: bread was sold out at 11am and staff was rude", `**Option 1: Warm**
Thank you for telling us, and I'm sorry. You came for bread and left with nothing, and nobody should be short with you on top of that. I've talked with the team. Next time, call before nine and we'll hold a loaf with your name on it. Sam

**Option 2: Short**
I'm sorry about both the empty shelves and how you were treated. We're baking a second batch on Saturdays from now on. I'd love a chance to make it right. Sam`]),

  chat("ChatGPT", "Lisbon packing list", d(11, 17, 20, 30),
    ["packing list for 4 days in lisbon in march, 2 adults and a 6 year old, carry on only", `### Lisbon packing list (carry-on only)

**Clothes**
- [ ] 3 tops and 2 trousers each
- [ ] Light rain jacket each
- [ ] Comfortable shoes with grip, the hills are slippery
- [ ] Pajamas

**For Ella**
- [ ] Sticker book and crayons
- [ ] Headphones
- [ ] Her fox

**Papers and money**
- [x] Passports
- [ ] Travel insurance
- [ ] Allergy card in Portuguese

**Small things**
- [ ] Plug adapter, type F
- [ ] Power bank
- [ ] Sunscreen under 100 ml`]),

  chat("Claude", "Opening day checklist", d(4, 30, 15, 45),
    ["checklist for the morning of our reopening after the renovation", `### Reopening morning

**4:00, before anyone comes**
- [ ] Ovens on, first sourdough in by 4:30
- [ ] Test the card reader with a $1 sale
- [ ] Float in the till, $150 in small notes

**6:30, last half hour**
- [ ] Prices on every basket
- [ ] Free coffee sign outside
- [ ] Music on, lights warm

**After closing**
- [ ] Write down what sold out and when
- [ ] Thank the team, cake for everyone`]),

  chat("ChatGPT", "Portuguese quiz", d(11, 21, 21, 45),
    ["quiz me on basic portuguese for our trip, multiple choice, 6 questions with answers", `Vamos! Here's your quiz:

**1. How do you say "good morning"?**
A) Boa noite
B) Bom dia
C) Até logo
D) Por favor
**Answer: B**
Explanation: Bom dia works until noon. After that it's boa tarde.

**2. A woman says thank you with:**
A) Obrigado
B) Desculpe
C) Obrigada
D) De nada
**Answer: C**
Explanation: The word follows the speaker: obrigada for women, obrigado for men.

**3. What does "a conta, por favor" get you?**
A) The bill
B) The menu
C) A table
D) A receipt for the taxi
**Answer: A**

**4. Which one is a coffee with a little milk?**
A) Uma bica
B) Um galão
C) Um pingado
D) Uma imperial
**Answer: C**
Explanation: A galão is mostly milk, and an imperial is a small beer.

**5. "Onde fica a casa de banho?" asks for:**
A) The bank
B) The bathroom
C) The beach
D) The bus stop
**Answer: B**

**6. How do you say "she is allergic to nuts"?**
A) Ela gosta de nozes
B) Ela é alérgica a nozes
C) Ela quer nozes
D) Ela não come carne
**Answer: B**`]),

  chat("Gemini", "Food hygiene practice test", d(2, 10, 14, 0),
    ["practice test for the food hygiene certificate, multiple choice", `1. What is the safest temperature for a fridge?
A) 1 to 4°C
B) 6 to 8°C
C) 9 to 12°C

2. How long should you wash your hands?
A) 5 seconds
B) 10 seconds
C) 20 seconds

3. Where does raw meat go in the fridge?
A) Top shelf
B) Bottom shelf
C) In the door

4. Cooked food should reach a core temperature of at least:
A) 50°C
B) 60°C
C) 75°C

5. Which one is a common allergen?
A) Sesame
B) Rice
C) Apple

Answer Key:
1. A
2. C
3. B
4. C
5. A`]),

  chat("ChatGPT", "Memory game for Ella", d(9, 11, 19, 15),
    ["make a simple memory game for my daughter that runs in the browser", `Here's a complete game in one file. Save it as \`memory.html\` and open it in your browser:

\`\`\`html
${GAME}
\`\`\`

It has 8 pairs. Want me to add Ella's favorite animals?`]),

  chat("Claude", "Loaf price calculator", d(12, 2, 10, 20),
    ["Build me a little page where I type my costs and it tells me what to charge for a loaf", `# Loaf price calculator

\`\`\`html
${CALC}
\`\`\``]),

  chat("ChatGPT", "Rename my photos by date", d(4, 6, 22, 5),
    ["python script to rename all photos in a folder by the date they were taken", `Here's a script that does it, and never overwrites a file:

\`\`\`python
# rename_photos.py
import pathlib
import sys
from datetime import datetime

from PIL import Image

folder = pathlib.Path(sys.argv[1])
for photo in sorted(folder.glob("*.jp*g")):
    taken = Image.open(photo).getexif().get(306)  # "2026:04:06 22:05:00"
    if not taken:
        print("no date:", photo.name)
        continue
    day = datetime.strptime(taken, "%Y:%m:%d %H:%M:%S").strftime("%Y-%m-%d %H.%M.%S")
    target, n = folder / f"{day}{photo.suffix.lower()}", 1
    while target.exists():
        target, n = folder / f"{day} ({n}){photo.suffix.lower()}", n + 1
    photo.rename(target)
    print(photo.name, "->", target.name)
\`\`\`

Run it like this:

\`\`\`bash
pip install pillow
python rename_photos.py "/Users/sam/Pictures/Bakery"
\`\`\``]),

  chat("Claude", "Ella and the dancing tree", d(12, 12, 19, 50),
    ["Write a short bedtime story for Ella (6) about a Christmas tree that can't stand still", `# The Tree That Couldn't Stand Still

On the corner by the bakery, where the snow always smells a little of cinnamon, there stood a small green tree that could not keep its branches quiet.

When the tram went by, it swayed. When the bells rang, it bounced. And when Mr. Oliver put on his radio, the tree danced so hard that every silver ball fell down, plink, plonk, plink.

"Trees stand still," said the lamp post, who had stood still for a hundred years.

"I tried," said the tree. "My roots tickle."

Ella put down her bag of rolls. She picked up a silver ball and thought about it, the way she thought about everything, with her tongue a little bit out.

"Maybe you don't need balls," she said. "Maybe you need bells."

So they hung up bells, forty small ones, borrowed from bicycles and cats and the bakery door. And that evening, when the radio played, the little tree danced, and the whole street rang.

People came out in their slippers. The baker brought warm rolls. Even the lamp post, who thought nobody was looking, blinked twice in time.

And if you walk past that corner tonight, very quietly, you may hear one bell. That is the tree, trying to sleep. Its roots still tickle.

Good night, Ella.`]),

  chat("ChatGPT", "Toast for Mom's 65th", d(11, 10, 21, 30),
    ["write a short toast for my mom's 65th birthday, funny but warm, she taught me to bake", `Everyone, a quick word before the cake disappears.

Mom, you taught me to bake when I was seven, standing on a chair, with more flour on the dog than in the bowl. You told me two things that day: never open the oven early, and never trust a thin cook.

I built a whole bakery on those two rules.

What you didn't say, but showed us every single day, is that a warm kitchen fixes almost everything. A bad grade, a broken heart, a Tuesday.

So here's to sixty-five years of you: still warm, still rising, and still better than anything I will ever make. To Mom!`]),

  chat("Claude", "Names for the rye cookie", d(8, 8, 12, 30),
    ["Give me 10 name ideas for a dark rye chocolate cookie with sea salt", `### Playful
1. **Rye Not?** Easy to say at the counter, and it makes people smile
2. **The Night Shift** Dark, a little bitter, made at 4 am
3. **Salty Sailor** For the sea salt
4. **Catcher in the Rye** Everyone gets it

### Plain and proud
5. **Dark Rye No. 1** Sounds like it has always been there
6. **Black Forest Floor** Rye, cocoa, a bit wild
7. **The Baker's Break** What you eat yourself

### Short
8. **Ember**
9. **Rugged**
10. **Midnight Rye**`]),

  chat("ChatGPT", "Instagram captions, winter menu", d(12, 3, 8, 40),
    ["3 instagram captions for our new winter menu: cardamom buns, chestnut bread, hot chocolate", `1. "It smells like cardamom on the corner again. Winter menu is in, and the first tray is gone by nine. ❄️ #winterbakes #cardamombuns"
2. "Chestnut bread: crackly outside, soft and a little sweet inside. We made it for soup. You'll eat it in the car. 🌰"
3. "Hot chocolate thick enough to hold up a spoon. Bring gloves, take one off. ☕ #hotchocolate #neighborhoodbakery"`]),

  chat("Gemini", "Dishwasher won't drain", d(6, 19, 21, 0),
    ["how to fix a dishwasher that won't drain", `Most of the time it's a clog you can clear in ten minutes.

1. **Turn it off at the wall.** Water and electricity don't mix.
2. **Take out the bottom rack** and scoop out the standing water with a cup.
3. **Clean the filter.** Twist it out of the floor of the machine and rinse it under hot water.
4. **Check the drain hose.** Pull the machine forward and look for a kink behind it.
5. **Clear the air gap or the sink pipe.** Food often sits where the hose joins the drain.
6. **Run a short rinse** and watch if the water goes down.

If it still won't drain, the pump has probably failed.`]),

  chat("ChatGPT", "Christmas market poster", d(12, 1, 11, 25),
    ["image prompt for a poster for our christmas market stall", `A cozy night market stall in falling snow, warm lantern light on trays of cinnamon rolls and dark rye loaves, steam curling up into a deep blue sky, hand-drawn poster style with thick ink outlines, cream, orange and teal, a small dog looking up at the counter, empty space at the top for a title, vertical 2:3.`]),

  chat("Claude", "Allergy card in Portuguese", d(11, 25, 9, 50),
    ["Translate to Portuguese (Portugal), polite, for restaurants: My daughter is allergic to nuts and sesame. Even a small amount makes her very ill. Please tell us which dishes are safe.", `A minha filha é alérgica a frutos secos e a sésamo. Mesmo uma quantidade muito pequena faz-lhe muito mal. Por favor, diga-nos quais são os pratos seguros para ela. Muito obrigado.`]),

  chat("Gemini", "Lease in plain words", d(5, 16, 13, 15),
    ["summarize this lease in plain words, what do I have to watch out for? [lease.pdf]", `**The short version:** five years, $1,450 a month, and you fix almost everything yourself.

- **Rent** goes up 3% every January.
- **Repairs** inside the shop are yours, the roof and pipes are the landlord's.
- **Leaving early** costs three months' rent, unless you find a new tenant they accept.
- **Changes** to walls or wiring need a written yes first.
- **The date to remember:** tell them by June 30, 2029 if you don't want to renew, or it runs two more years.`]),

  chat("Claude", "Portuguese in 4 weeks", d(11, 22, 20, 15),
    ["Make me a 4 week study plan to learn enough Portuguese for a trip, 15 minutes a day", `# Portuguese in 4 Weeks, 15 Minutes a Day

## Week 1: Hello and thank you
- Learn 20 greetings and polite words
- Say each one out loud three times
- Watch one short video of a cafe order

## Week 2: Food and numbers
- Numbers 1 to 100
- Order coffee, bread, the bill
- Read a menu from Lisbon and mark what you know

## Week 3: Getting around
- Where is, how much, left and right
- Trams, tickets, times
- Practice with Ella: she asks, you answer

## Week 4: Put it together
- Five small talks: cafe, tram, shop, hotel, pharmacy
- Learn the allergy card by heart
- Take the quiz again and beat your score`]),

  chat("ChatGPT", "About page for the bakery", d(2, 18, 10, 30),
    ["rewrite my about page so it sounds more like me: We are a family owned bakery established 2019 offering high quality artisanal products", `We're a small bakery on a corner, open since 2019. Sam starts the ovens at four, so the bread is still warm when you walk in.

We make six breads, one very dark cookie, and whatever the season brings. When it's gone, it's gone, and we'll see you tomorrow.`]),
  ...moreOf(chat, d),
];

/** The sample's year in numbers (a real shelf counts its own) */
export const YEAR = { year: 2026, chats: 1184, asks: 7412, words: 268400, apps: { ChatGPT: 3961, Claude: 2204, Gemini: 1247 }, days: 291, streak: 34, months: [410, 520, 610, 555, 498, 470, 388, 571, 690, 802, 1066, 832],
  busiest: [2026, 11, 20, 96], hours: [12, 4, 2, 30, 210, 340, 420, 380, 390, 512, 604, 530, 410, 520, 566, 470, 402, 380, 420, 560, 710, 690, 280, 90], short: [["shorter", 148], ["thanks", 121], ["another one", 77], ["why?", 62], ["no", 41]], longest: ["Half marathon in 12 weeks", 143] };
