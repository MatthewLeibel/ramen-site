// The sample shelf: invented chats of Sam, a freelance photographer with a six-year-old. They go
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
<title>Split the bill</title>
<style>
  body { margin: 0; padding: 28px; background: #eef4ff; font-family: system-ui, sans-serif; color: #14213d; }
  h1 { margin: 0 0 18px; font-size: 24px; }
  label { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin: 10px 0; font-weight: 600; }
  input { width: 110px; padding: 9px 11px; border: 2px solid #b9cbee; border-radius: 10px; font: inherit; text-align: right; background: #fff; }
  .out { margin-top: 22px; padding: 18px 20px; border-radius: 16px; background: #1d4ed8; color: #fff; }
  .out b { font-size: 34px; display: block; }
</style>
</head>
<body>
<h1>Who pays what?</h1>
<label>The bill ($) <input id="bill" type="number" step="0.01" value="146.50"></label>
<label>Tip (%) <input id="tip" type="number" value="18"></label>
<label>How many people <input id="people" type="number" min="1" value="5"></label>
<label>Somebody only had a coffee ($) <input id="less" type="number" step="0.01" value="4.50"></label>
<div class="out">Everyone pays<b id="each"></b><span id="note"></span></div>
<script>
  const v = (id) => Number(document.getElementById(id).value) || 0;
  const show = () => {
    const tip = 1 + v("tip") / 100, less = Math.min(v("less"), v("bill")), n = Math.max(1, v("people")), others = less ? Math.max(1, n - 1) : n;
    document.getElementById("each").textContent = "$" + (((v("bill") - less) * tip) / others).toFixed(2);
    document.getElementById("note").textContent = less ? "The one with the coffee pays $" + (less * tip).toFixed(2) + "." : "With the tip it is $" + (v("bill") * tip).toFixed(2) + " in all.";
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

  chat("Gemini", "Cancel the gym", d(2, 2, 8, 15),
    ["email to cancel my gym membership, I moved away and they keep charging me", `Here's a short one that leaves no room for a "but":

**Subject:** Please cancel my membership, number [Member Number]

Hello,

I moved to another city in January, so I'm cancelling my membership as of today, February 2.

I was charged $45 again yesterday. Please stop all further payments, refund this one, and confirm the end date in writing by [Date].

Thank you for your help.

Sam [Last Name]
[Phone Number]`]),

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
    ["3 day gym workout plan for someone who carries heavy cameras all day, 45 min each, dumbbells and a barbell", `## 3-Day Strength Plan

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
    ["weekly meal plan, high protein, quick, I leave early for shoots so breakfast has to be portable", `Here's a week that travels well:

| Day | Breakfast | Lunch | Dinner |
|---|---|---|---|
| Monday | Egg muffins | Chicken and rice bowl | Salmon, potatoes, greens |
| Tuesday | Greek yogurt jar | Lentil soup | Turkey tacos |
| Wednesday | Peanut butter oats | Tuna wrap | Beef stir-fry |
| Thursday | Egg muffins | Leftover stir-fry | Chickpea curry |
| Friday | Greek yogurt jar | Chicken and rice bowl | Fish and slaw |
| Saturday | Omelette | Lentil soup | Homemade pizza |
| Sunday | Pancakes with Ella | Roast chicken | Soup from the bones |`]),

  chat("Claude", "What each shoot brings in", d(9, 14, 14, 25),
    ["Make a table: what each kind of shoot costs me and what I charge, with the profit. Weddings cost me 620 and I charge 2800, portraits 45 and 320, families 60 and 380, newborns 70 and 420, products 120 and 650, events 150 and 780", `Here it is, sorted by what you keep from each one.

### Cost and profit per shoot

| Shoot | Costs | Price | Profit | Booked this year |
|---|---|---|---|---|
| Wedding | $620 | $2,800 | $2,180 | 14 |
| Event | $150 | $780 | $630 | 19 |
| Products | $120 | $650 | $530 | 22 |
| Newborn | $70 | $420 | $350 | 11 |
| Family | $60 | $380 | $320 | 46 |
| Portrait | $45 | $320 | $275 | 58 |

A wedding earns the most, but portraits and families fill the months in between.`]),

  chat("ChatGPT", "Summer camps compared", d(3, 22, 11, 45),
    ["compare these three summer camps for Ella, as a table: price, hours, lunch, how far", `### Summer camps for Ella

| Camp | A week | Hours | Lunch | Drive | Good for |
|---|---|---|---|---|---|
| Forest Fox Camp | $285 | 8:30 to 15:30 | Included | 25 min | Being outside all day |
| Art Barn | $340 | 9:00 to 16:00 | Bring your own | 10 min | Painting and pottery |
| Splash Week | $310 | 9:00 to 15:00 | Included | 15 min | Learning to swim |

Splash Week and Art Barn fill up first, so I'd write to them this week.`]),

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

  chat("ChatGPT", "Asking the landlord about a cat", d(6, 4, 9, 5),
    ["write a polite email to my landlord asking if we can have a cat, I'd pay a deposit", `Sure! Here's a friendly, clear version:

**Subject:** Asking about a cat at [Address]

Dear [Landlord's Name],

I hope you're well. My daughter would love to adopt a cat, and I'd like to ask you before we do anything.

It would be one grown, neutered indoor cat from the shelter. I would pay an extra deposit, look after the floors and doors, and have the flat cleaned if we ever move out.

Would you be open to this? I'm happy to talk about it any afternoon after 4 pm, or on [Date].

Thank you for considering it.

Kind regards,
Sam
[Phone Number]

Let me know if you'd like it shorter!`]),

  chat("Claude", "Wedding photo quote", d(10, 19, 13, 0),
    ["Draft an email with a quote for a wedding: 8 hours, 80 guests, $2,800, 30% deposit, online gallery included. Couple is Priya and Tom.", `Subject: Your wedding on September 12

Hi Priya and Tom,

Congratulations, and thank you for asking me to be part of your day.

For 80 guests I suggest eight hours, from getting ready to the first dances. You get about 500 finished photos in a private online gallery, three weeks after the wedding. The price is $2,800, with travel included.

To hold the date I ask for a 30% deposit ($840), and the rest a week before the wedding. I'd love to meet you both for a coffee on a Thursday afternoon.

Shall I put your name on the calendar?

Warmly,
Sam`]),

  chat("ChatGPT", "Unpaid invoice reminder", d(7, 9, 16, 10),
    ["email to a cafe that hasn't paid invoice 1042 for their menu photos, 3 weeks late, friendly but firm", `**Subject:** Invoice 1042, now three weeks late

Hi [Name],

I hope the terrace season is going well, and that the new menu photos are working hard for you. Invoice 1042 for $486 was due on June 18, and I haven't seen the payment yet.

Could you let me know when it will go out? If it's already on its way, please ignore this note. If it's still open after [Date] I'll have to add the late fee, which I'd really like to avoid.

Thanks,
Sam`]),

  chat("Gemini", "Reply to a one-star review", d(11, 28, 18, 20),
    ["write a short reply to a 1 star review: photos came a week late and nobody answered the phone", `**Option 1: Warm**
Thank you for telling me, and I'm sorry. You waited a week longer than I promised, and nobody should have to chase their own family photos. I've changed how I plan the busy months. I'd love to give you a free print of your favorite one. Sam

**Option 2: Short**
I'm sorry about both the wait and the silence. Every gallery now has a date on it, and I call before it slips. I'd love a chance to make it right. Sam`]),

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

  chat("Claude", "Moving day", d(4, 30, 15, 45),
    ["checklist for moving day, two adults, a kid and a third floor flat", `### Moving day

**The evening before**
- [ ] One bag each for the first night
- [ ] Fridge empty, door open
- [ ] Park the car where the van has to stand

**In the morning**
- [ ] Photos of every room before we leave
- [ ] Read the meters and write down the numbers
- [ ] Keys, papers and chargers stay with me

**At the new place**
- [ ] Ella's bed first, then ours
- [ ] Find the main water tap and the fuse box
- [ ] Pizza for everyone who carried something`]),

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

  chat("Gemini", "Driving theory practice test", d(2, 10, 14, 0),
    ["practice test for the driving theory exam for my nephew, multiple choice", `1. What does an eight-sided red sign tell you?
A) Stop
B) Give way
C) No entry

2. What happens to your stopping distance on a wet road?
A) It gets shorter
B) It stays the same
C) It gets longer

3. A ball rolls into the street in front of you. What do you expect?
A) Nothing
B) A child running after it
C) A sharp bend

4. Who has to wear a seat belt?
A) Only the driver
B) Everybody in the car
C) Only the people in front

5. You feel tired on a long drive. What helps?
A) Opening the window
B) Louder music
C) Stopping for a rest

Answer Key:
1. A
2. C
3. B
4. B
5. C`]),

  chat("ChatGPT", "Memory game for Ella", d(9, 11, 19, 15),
    ["make a simple memory game for my daughter that runs in the browser", `Here's a complete game in one file. Save it as \`memory.html\` and open it in your browser:

\`\`\`html
${GAME}
\`\`\`

It has 8 pairs. Want me to add Ella's favorite animals?`]),

  chat("Claude", "Split the bill", d(12, 2, 10, 20),
    ["Build me a little page that splits a restaurant bill with the tip, also when somebody only had a coffee", `# Split the bill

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
python rename_photos.py "/Users/sam/Pictures/Lisbon"
\`\`\``]),

  chat("Claude", "Ella and the dancing tree", d(12, 12, 19, 50),
    ["Write a short bedtime story for Ella (6) about a Christmas tree that can't stand still", `# The Tree That Couldn't Stand Still

On the corner by the post office, where the snow always smells a little of cinnamon, there stood a small green tree that could not keep its branches quiet.

When the tram went by, it swayed. When the bells rang, it bounced. And when Mr. Oliver put on his radio, the tree danced so hard that every silver ball fell down, plink, plonk, plink.

"Trees stand still," said the lamp post, who had stood still for a hundred years.

"I tried," said the tree. "My roots tickle."

Ella put down her school bag. She picked up a silver ball and thought about it, the way she thought about everything, with her tongue a little bit out.

"Maybe you don't need balls," she said. "Maybe you need bells."

So they hung up bells, forty small ones, borrowed from bicycles and cats and the toy shop door. And that evening, when the radio played, the little tree danced, and the whole street rang.

People came out in their slippers. Somebody brought hot chocolate. Even the lamp post, who thought nobody was looking, blinked twice in time.

And if you walk past that corner tonight, very quietly, you may hear one bell. That is the tree, trying to sleep. Its roots still tickle.

Good night, Ella.`]),

  chat("ChatGPT", "Toast for Mom's 65th", d(11, 10, 21, 30),
    ["write a short toast for my mom's 65th birthday, funny but warm, she gave me my first camera", `Everyone, a quick word before the cake disappears.

Mom, you gave me my first camera when I was seven. It had twenty-four pictures in it. I took twenty-three of the dog and one of my own thumb, and you put every single one in an album.

You told me two things that day: wait for the light, and never tell people to say cheese.

I built a whole job on those two rules.

What you didn't say, but showed us every day, is that the best pictures happen when somebody is really looking. You always were. At bad grades, at broken hearts, on ordinary Tuesdays.

So here's to sixty-five years of you: still curious, still laughing, and still impossible to photograph with your eyes open. To Mom!`]),

  chat("Claude", "Names for our cat", d(8, 8, 12, 30),
    ["Give me 10 name ideas for a grey cat, photographer's household, Ella wants something funny", `### Playful
1. **Pixel** Small, grey and always in the picture
2. **Sir Fluffington** Ella will say the whole name every time
3. **Flash** For the one who runs at three in the morning
4. **Pancake** You'll see why when it lies in the sun

### Quiet and proud
5. **Ansel** After a man who loved grey
6. **Juniper** Soft, with something wild in it
7. **Smoke** What it looks like going round a corner

### Short
8. **Mo**
9. **Olive**
10. **Fig**`]),

  chat("ChatGPT", "Instagram captions, winter shoots", d(12, 3, 8, 40),
    ["3 instagram captions for my winter family shoots: snow, twenty minutes, warm drinks", `1. "Twenty minutes in the snow, one lost mitten, forty pictures you'll keep forever. Winter shoots are open. ❄️ #familyphotos #winterlight"
2. "Nobody has to smile. Bring the dog, bring the grumpy one, bring the good scarf. 📷"
3. "The best light of the year is at 3:40 in the afternoon, and it lasts as long as a cup of cocoa. ☕ #goldenhour #winterfamily"`]),

  chat("Gemini", "Dishwasher won't drain", d(6, 19, 21, 0),
    ["how to fix a dishwasher that won't drain", `Most of the time it's a clog you can clear in ten minutes.

1. **Turn it off at the wall.** Water and electricity don't mix.
2. **Take out the bottom rack** and scoop out the standing water with a cup.
3. **Clean the filter.** Twist it out of the floor of the machine and rinse it under hot water.
4. **Check the drain hose.** Pull the machine forward and look for a kink behind it.
5. **Clear the air gap or the sink pipe.** Food often sits where the hose joins the drain.
6. **Run a short rinse** and watch if the water goes down.

If it still won't drain, the pump has probably failed.`]),

  chat("ChatGPT", "School fair poster", d(12, 1, 11, 25),
    ["image prompt for a poster for Ella's school winter fair", `A cheerful winter fair in a school yard at dusk, strings of warm lights between bare trees, children in bright scarves around a game stall, paper stars in the windows, a big friendly dog pulling a sled, hand-drawn poster style with thick ink outlines, deep blue, teal and orange, empty space at the top for a title, vertical 2:3.`]),

  chat("Claude", "Allergy card in Portuguese", d(11, 25, 9, 50),
    ["Translate to Portuguese (Portugal), polite, for restaurants: My daughter is allergic to nuts and sesame. Even a small amount makes her very ill. Please tell us which dishes are safe.", `A minha filha é alérgica a frutos secos e a sésamo. Mesmo uma quantidade muito pequena faz-lhe muito mal. Por favor, diga-nos quais são os pratos seguros para ela. Muito obrigado.`]),

  chat("Gemini", "Lease in plain words", d(5, 16, 13, 15),
    ["summarize this lease in plain words, what do I have to watch out for? [lease.pdf]", `**The short version:** two years, $1,450 a month, and small repairs are yours.

- **Rent** goes up 3% every January.
- **Repairs** under $100 inside the flat are yours, everything bigger is the landlord's.
- **Pets** need a written yes first.
- **Leaving early** costs two months' rent, unless you find a new tenant they accept.
- **The date to remember:** tell them by March 31, 2028 if you want to move out, or it runs one more year.`]),

  chat("Claude", "Portuguese in 4 weeks", d(11, 22, 20, 15),
    ["Make me a 4 week study plan to learn enough Portuguese for a trip, 15 minutes a day", `# Portuguese in 4 Weeks, 15 Minutes a Day

## Week 1: Hello and thank you
- Learn 20 greetings and polite words
- Say each one out loud three times
- Watch one short video of a cafe order

## Week 2: Food and numbers
- Numbers 1 to 100
- Order coffee, water, the bill
- Read a menu from Lisbon and mark what you know

## Week 3: Getting around
- Where is, how much, left and right
- Trams, tickets, times
- Practice with Ella: she asks, you answer

## Week 4: Put it together
- Five small talks: cafe, tram, shop, hotel, pharmacy
- Learn the allergy card by heart
- Take the quiz again and beat your score`]),

  chat("ChatGPT", "About page for my photos", d(2, 18, 10, 30),
    ["rewrite my about page so it sounds more like me: I am a professional photographer established 2019 offering high quality photography services", `I'm Sam. I take pictures of people who say they hate having their picture taken.

I've done it since 2019: weddings, families, babies who won't sleep, companies who need to look like humans. We talk, we walk, and somewhere in between there's the photo you'll put on the wall.`]),
  ...moreOf(chat, d),
];

/** The sample's year in numbers (a real shelf counts its own) */
export const YEAR = { year: 2026, chats: 1184, asks: 7412, words: 268400, apps: { ChatGPT: 3961, Claude: 2204, Gemini: 1247 }, days: 291, streak: 34, months: [410, 520, 610, 555, 498, 470, 388, 571, 690, 802, 1066, 832],
  busiest: [2026, 11, 20, 96], hours: [12, 4, 2, 30, 210, 340, 420, 380, 390, 512, 604, 530, 410, 520, 566, 470, 402, 380, 420, 560, 710, 690, 280, 90], short: [["shorter", 148], ["thanks", 121], ["another one", 77], ["why?", 62], ["no", 41]], longest: ["Half marathon in 12 weeks", 143] };
