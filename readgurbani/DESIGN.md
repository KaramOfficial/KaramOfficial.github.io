# ReadGurbani: the design file

Written before any code, and the code follows it. If a screen and this file
disagree, one of them is a bug.

## 1. The idea

**The pankti is the interface.** Everything that is not Gurbani gets out of
its way: no cards around the text, no ornaments, no floating buttons over a
line. One thing at a time fills the screen, large, on plain ground.

Four rules carry it:

1. **One column, one voice.** Gurbani is set left-aligned, large, with a
   hanging indent, so a wrapped row never looks like a new pankti.
2. **Blue means press.** Surmai blue is the only action colour and never
   appears in Gurbani. The text keeps its own colours (the vishraams), so a
   colour in the text always says something about the text.
3. **One dock.** Everything you do while reading is in one bar at the bottom,
   within reach of a thumb. It is there when you tap and gone when you read.
4. **The voice moves the ink.** While the recitation plays or Follow me
   listens, the pankti being sung stands in full ink and the rest steps back.
   Words fill in as they are sung. No boxes, no bouncing marks.

## 2. Colour

| Token | Day | Dark | Night | Use |
|---|---|---|---|---|
| `ground` | #F3F4F7 | #0B0C10 | #000 | behind lists |
| `paper` | #FFFFFF | #111318 | #000 | the reading page, tiles |
| `ink` | #14161C | #ECEEF3 | #39352D | Gurbani, titles |
| `ink-2` | #575D6B | #A2A8B6 | #302E29 | secondary words |
| `ink-3` | #8A90A0 | #737A8A | #2D2B26 | numerals at rest |
| `act` | #2340C8 | #9DB0FF | #826226 | anything you can press |
| `hero` | #17236A | #141C4F | #000 | the Continue screen |

- Auto follows the phone between Day and Dark. Night has the reader's three
  levels (Dim, Brighter, Brightest) with exactly the inks Karam tuned: true
  black, warm ink, and amber in place of blue, because blue light is what a
  dark room at amritvela does not need.
- Vishraam colours are the reader's: `;` mauve, `,` gold, `.` clay by day,
  shades of the ink at Night.
- No gradients. Shadow only under what floats: the dock, a sheet, a notice.

## 3. Type

- **Gurbani:** Noto Serif Gurmukhi by default, plus every font the reader has,
  each at one visual size.
- **Everything else:** Anek (Ek Type), one family drawn for Gurmukhi and Latin
  together, so ਸਹਜ ਪਾਠ and "Sehaj Paath" sit on one line as equals. Titles use
  its wide, heavy end; labels its regular one.
- Sizes: 64 numerals, 34 screen titles, 22 rows, 16 text, 13 notes. Nothing
  under 12.
- Ang numbers are always Gurmukhi digits. A Bani's name is written as its
  source writes it.

## 4. Space and shape

- Gutter 22 px, column 720 px at most. 72 px of air before a new Ang, two
  lines before a new shabad.
- Radius 28 for what floats, 20 for tiles, full for pills. Rows have no boxes:
  a hairline and space separate them.
- Press targets are 48 px or more.

## 5. Screens

- **Home** opens on one pankti: the line where you stopped, on blue, and one
  button, Continue. Scroll and it recedes: today's Nitnem with what is already
  done, your Sehaj Paaths by Ang, then your week.
- **Library:** every way in. Drag through all 1430 Angs with the raag named as
  you go, or open a raag, a Bani, a Granth.
- **Search:** by words, by voice, by meaning.
- **Yours:** Review, folders, History.
- **Reading:** nothing but Gurbani. A tap brings the title bar and the dock.

## 6. Reading gestures (the reader's own, unchanged)

| Tap | Does |
|---|---|
| once on a word, reading by hand or with Follow me | hear that word, mark it in Review |
| twice on a word | play from there, the page follows |
| three times | the same words again, slower |
| once anywhere else, or on a word while listening | show or hide the controls |
| pinch | larger or smaller text |

## 7. Motion

- Home's pankti arrives a word at a time, once.
- Home recedes under what follows as you scroll; nothing else is tied to scroll.
- Continue carries the pankti from Home to its place on the page.
- The page glides to a new pankti; the ink changes in 0.45 s.
- With reduced motion asked for, all of it is still.

## 8. Never

A gradient. A box around Gurbani. A control on top of a line you are reading.
Two ways to do one thing on one screen. A Bani name shortened or coined.
