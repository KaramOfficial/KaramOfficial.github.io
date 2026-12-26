# ReadGurbani r2: the design

Written before any code. If the app and this file disagree, one of them is
wrong, and it is fixed in the same commit.

## 1. The idea

A Gurbani page written by hand uses very little: black ink for the Bani, red
ink for what orders it (the raag, the mahalla, the numbers), and the reader's
own small marks in the margin. r2 is built from those three things and
nothing else.

- **The page is the app.** Every screen is a page of Gurbani or a margin
  beside one. There are no cards, tiles, badges, shadows, gradients or
  ornaments. The app opens on the line you stopped at, at reading size.
- **Three inks, each with one job.**
  - *Black* is Gurbani and plain words.
  - *Red* is the order of the text: titles, raags, verse numbers, Ang
    numbers, the start of each shabad. Never a warning, never a button.
  - *Blue* is you: where you are, what you have read, what you marked, what
    you chose, your voice. If something is blue, you put it there.
- **One line.** A thin line runs down the right margin of every screen. It
  stands for the whole of whatever is in front of you: today's Nitnem, a
  Sehaj Paath, this Bani, this Ang, all 1430 Angs. Blue ink fills it as far as
  you have come. It is read the same way everywhere, and where it can be
  moved, it is moved the same way: put a thumb on it and slide.

If a screen needs a fourth thing, the screen is wrong.

## 2. Type

- **Gurbani: Sant Lipi** (Shabad OS, SIL OFL), drawn for Gurbani, so its
  subjoined letters and rare marks are right. Weight 500. The other faces the
  reader offers stay a choice.
- **Everything else: Anek Gurmukhi** (Ek Type, SIL OFL). One family draws both
  the Gurmukhi and the English, so the two scripts sit together on a row.
- Reading size 32 px on a phone, 20 to 77. A pankti starts at the margin and
  its second row hangs in by 0.9 em, so the eye finds every new pankti without
  a number or a box. Rows are close (1.62), panktis are apart (0.5 em).
- Titles are red, at 0.8 of the reading size, left, with air above. The Mool
  Mantar is the one centred line, a step larger.
- Interface sizes: 30 (a screen's name), 19 (a row), 15 (a control), 13 (a
  note). Weights 600, 450. Nothing in capitals, nothing letter-spaced.
- Gurmukhi names come first and large, exactly as the source has them. The
  English name is a note under it.
- Gurmukhi digits for every Ang and pankti.

## 3. Colour

| | Day | Evening | Night (dim) |
|---|---|---|---|
| page | `#F6F7F5` | `#14171C` | `#000000` |
| ink | `#14171B` | `#D6D8D4` | `#38352F` |
| second ink | `#5B6168` | `#8F969C` | `#2F2C27` |
| rule | `#D8DCDA` | `#2B3037` | `#1B1915` |
| red | `#B92D1B` | `#E2705A` | `#4C261D` |
| blue | `#2A3FB5` | `#93A5FF` | `#6B5324` (lamp) |

Paper is a cool, unbleached white, not cream. Evening is ink-black with a
little blue in it. Night is true black for a dark room, in three strengths. At
night there is one light source, a lamp, so blue becomes lamp-amber and every
ink is warm; the place you are at is still the brightest thing.
Auto follows the phone: Day or Evening.

Vishraams colour the word before the pause, in the shades the reader already
knows by heart: plum for the long one, ochre for the middle, orange for the
short. At Night they are only steps of the ink.

## 4. The screens

Four places, named in words at the foot of the screen: **Today**, **Panktis**,
**Find**, **Kept**. The page opens over them.

### Today
0. **Your line**: how many days it is unbroken, and today's minutes. The margin
   line comes in from the top of the screen, already inked by the days before,
   and today's stretch fills as you read. Tap it for the whole line.
1. The place you stopped, as an open page: whose reading it is and where, then
   the pankti itself at reading size with the next ones fading below it. Tap
   it and it opens. **The pankti does not move**: the rest of the page arrives
   around it. One black button: Listen.
2. **ਨਿਤਨੇਮ**, laid out along the day: morning, evening, night. Each Bani is a
   row, and its stretch of the line fills with blue as it is read today. When
   the day's Nitnem is done the line is one unbroken stroke. A small blue
   mark shows which part of the day it is now.
3. **ਸਹਜ ਪਾਠ**. Each Paath is a row, its Ang large, and its stretch of the line
   is the 1430 Angs with the part read in blue.

### Panktis
One pankti to a screen, swiped up like a reel. See 5.

### Find
1. One field: type, recite, or say what a pankti means.
2. **The Granth.** All 1430 Angs as one tall line, with the raags in red where
   they begin. Slide it: the Ang number is huge, its raag and its first
   pankti show beside it before you go. Or type the number.
3. The other Banis and Granths, as plain lists.

### Kept
Review, folders, and what you have read. Panktis are shown as panktis, your
marked words in blue. History is written as sentences and strokes: how long
this week, then day by day.

### The page
- Nothing on it but Gurbani, the margin line (faint) and, in the text itself,
  the words you marked, underlined in blue.
- **One tap calls the controls, one tap sends them away.** They come together:
  a strip above (back, where you are, previous, next, search), a panel below
  (keep, speed, Follow me, text; then the player), and the margin line wakes:
  it thickens, shows every shabad in red, and can be slid. Sliding it shows
  the pankti under your thumb before you let go. There is no second seek bar.
- Reading by hand, a tap on a word says that word and marks it for Review.
  Two taps play from it. Three play it slowly.
- **Listening:** the pankti being sung is in full ink and the others step
  back; the word being sung is blue. The controls leave by themselves.
- **Follow me:** the same page in your voice. The panel shrinks to one blue
  strip, Listening or Following, with Stop. Words you have said step back,
  the next one is marked in blue.
- Moved far away? One small button over the text brings you back, and says
  where to.

## 5. What brings you back

The pull of a daily app and of a swipe feed, pointed at one thing: opening
Gurbani and staying in it. It is not a layer over the reader. It is the same
line, seen over days.

**The line of days.** A day is on the line with one real reading: a minute, or
eight panktis, read, heard or recited. The daily goal (3, 5, 10, 20 or 30
minutes) is separate: it fills today's stretch, and missing it costs nothing.
Only real reading counts: the reader's own History decides, which leaves out
idle time and scrolling faster than anyone reads. Reading in the current
reader on the same phone counts too.

**A missed day is forgiven.** Every seven days on the line earn a spare, two at
most, and you begin with one. A missed day uses a spare by itself and shows as
a thin stroke in the line, which goes on. With no spare left a new line
starts, and the longest one is kept. Nothing says "lost", "broken" or "don't".

**One next step.** Today opens on one thing to do, not a menu. It is the page
you were on; or, when a Bani you usually read at this hour is still unread
today, that Bani, with the page you were on one tap below. The line is on the
screen before anything is asked, so the first pankti takes no taps at all.

**Milestones** come from Gurbani and from practice, not from points: a raag
read through in a Sehaj Paath, each hundred Angs, a Paath completed, every
Nitnem Bani in a day, and 7, 21, 40, 100 and 365 days, 40 being a chaliya.
Each is a red mark on your line with its name. The next one is always
shown, with how far it is.

**The finish.** The page is never interrupted. When you come back to Today, or
a Bani ends, and something was reached, the screen clears, the line draws
itself down through today, and it says in a sentence what you did, and
shows the pankti that comes next, unread, with one button that opens it.
A session ends on what it leads to, not on a score. Once per thing reached.

**When the Paath will be done.** Each Sehaj Paath says the date it finishes at
the pace of your last two weeks.

**Panktis, the feed.** Full screen, one swipe each, the Ragi's voice starting
by itself with the words lit as they are sung, the English under it.
Every pankti is a **Rahao**: the line a shabad itself says to pause on, 2,501
of them, so nothing is picked by taste. Your own marks come back among them,
and one from the Ang you are on. Two taps keep it: a blue pen stroke runs under
the words. Swiping is not the point, so every screen is a door: the shabad
goes on, faint, below, and one button opens it there, on the same pankti.
After seven, the feed offers the whole shabad you stayed with longest. Time on
a pankti counts toward the day only while it is heard or could be read.

**A pankti to share** is a picture made on the phone: the page, the red and
the black, the Ang, nothing else.

**Reminders** are off until switched on, and the browser is asked for
permission only then. They invite with the pankti you stopped at. They come at
the hours chosen, and not on a day already on the line. The app says
truthfully what this phone's browser can do while closed, and offers the one
way that always works without a server: a daily entry in the phone's own
calendar.

Not here, on purpose: points, levels, leagues, comparing with others, hearts to
lose, streaks to buy back, sounds, confetti, red badges.

### What this rests on

Found in a short round of reading before this file was settled, and used only
where it suits Gurbani:

| Finding | Source | Here |
|---|---|---|
| Letting one lesson keep the streak, apart from the daily goal, raised day-14 return 3.3% and learners on 7-day streaks by over 40% | Duolingo, [Improving the streak](https://blog.duolingo.com/improving-the-streak) | A minute keeps the line; the goal is separate |
| At 7 days a learner is 2.4 times likelier to come back the next day | same | The first mark is at 7, and is shown from day one |
| A reminder seen recently works less; fresh wording worked best | Yancey and Settles, [KDD 2020](https://research.duolingo.com/papers/yancey.kdd20.pdf) | Every reminder carries a different pankti |
| TikTok leads on no effort, fit and surprise; it starts by itself | Baylor University, [2025](https://news.web.baylor.edu/news/story/2025/why-tiktok-keeps-you-scrolling-baylor-research-explains-science-behind-social-media) | The feed and Today start on a pankti, with no choice first |
| The same design also makes people lose track of time | same | The feed pauses at seven and opens the shabad |
| Habits set by a fixed daily cue; one missed day hardly matters | Lally and others, 2010, [summary](https://howtostopprocrastinating.org/research/lally-2010-habit-formation/) | Reminders at Nitnem's own hours; spares |
| A head start on a goal doubled completion (34% against 19%) | Nunes and Drèze, 2006, [paper](https://www.psicologo-milano.it/wp-content/uploads/2013/08/images_immagini_file_endowedloyalty.pdf) | Reading already done in the current reader is on the line on the first day |

## 6. Movement

Things move only to show where they came from or went to. The pankti you are
on never jumps. Opening a page, 380 ms; a sheet, 280 ms, both on
`cubic-bezier(.22,.8,.24,1)`; controls fade in 160 ms. With reduced motion
asked for, everything simply appears.

## 7. Touch

Every target is at least 44 px. What is used while reading sits in the lower
half of the screen or on the right margin, under the thumb. The margin line
can be slid only while the controls are up, so scrolling at the edge never
moves your place. Back closes the top thing, then goes to where the page was opened from
(Today, Panktis, Find or Kept), then Today, then leaves.

## 8. Words

Say what a thing does, in the fewest plain words: Listen, Keep, Follow me, Go
back to ਅੰਗ ੧੬੫. No exclamation marks, no "Oops", no praise for reading.
An empty place says what will gather there and how.

## 9. What it stands on

r2 has no text, audio, timings or engine of its own. It runs on the Gurbani
reader's (see README.md), so a better timing there is a better timing here.
It keeps its own places, marks and history, and never writes to the
reader's.
