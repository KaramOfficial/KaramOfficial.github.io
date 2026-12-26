# ReadGurbani: the design file

Written before any code, and the code follows it. If a screen and this file
disagree, one of them is a bug.

## 1. The idea

**The pankti is the interface.** Everything that is not Gurbani gets out of
its way: no cards around the text, no ornaments, no floating buttons over a
line. One thing at a time fills the screen, large, on plain ground.

Four rules carry it:

1. **One column, one voice.** Gurbani is set left-aligned and large. A
   wrapped row starts level with the first; the air between two panktis, not an
   indent, says where the next one begins (Karam, r1.2).
2. **Gold on blue means press.** The bars that hold the controls are blue
   with gold in them, as in Learn Shudh Gurbani. On the pale page the text is
   blue and nothing is gold; the word being sung stands on a bluish grey.
3. **One dock.** Everything you do while reading is in one bar at the bottom,
   within reach of a thumb. It is there when you tap and gone when you read.
4. **The voice moves the ink.** While the recitation plays or Follow me
   listens, the pankti being sung stands in full ink and the rest steps back.
   Words fill in as they are sung. No boxes, no bouncing marks.

## 2. Colour

Since r1.1 the palette is Learn Shudh Gurbani's, read from its App Store
screenshots: bars #17428E, Home #2352A0, page #E8E8E8, gold #F8D340, white
cards. The dark theme is ours, built from the same blues, since the store shows
none.

| Token | Day | Dark | Night | Use |
|---|---|---|---|---|
| `ground`, `paper` | #E8E8E8 | #0A1326, #0C1730 | #000 | lists, the reading page |
| `tile` | #FFFFFF | #152649 | #000 | cards |
| `ink` | #17428E | #E6EBF6 | #39352D | Gurbani, titles |
| `text`, `ink-2` | #2B2F38, #4F5665 | #D5DBE8, #A7B4CF | as ink | English, secondary words |
| `bar` | #17428E | #143372 | #000 | title bar, dock, tabs, now playing |
| `gold` | #F8D340 | #F8D340 | slate blue | press on blue, the place on Home |
| `hero` | #2352A0 | #17428E | #000 | the Continue screen |
| `voice` | #BCCAE4 | rgba(150,178,232,.34) | slate blue | the word being sung |

- One control, the same everywhere: Auto, Light, Dark, Night, for the whole app.
  Auto follows the phone between Light and Dark, and says so. The button on every
  screen steps through them; Aa shows all four.
- Night is true black with exactly the inks Karam tuned, at three levels on one
  slider (Dim, Medium, Bright). What can be pressed is slate blue, not gold
  (Karam, r1.2: gold did not sit with grey and black).
- Vishraam colours are the reader's, a step deeper by day to hold on grey: `;`
  mauve, `,` gold, `.` clay, shades of the ink at Night.
- No gradients. Shadow only under what floats: the dock, a sheet, a notice.

## 3. Type

- **Gurbani:** Noto Sans Gurmukhi, semibold, which is Learn Shudh Gurbani's
  letter (identified by eye against its screenshots). Every other font stays
  under Aa, each at one visual size.
- **Everything else:** the same Gurmukhi, with the phone's own letter for
  English, as that app does.
- Sizes: 64 numerals, 34 screen titles, 22 rows, 16 text, 13 notes. Nothing
  under 12.
- Ang numbers are always Gurmukhi digits. A Bani's name is written as its
  source writes it.

## 4. Space and shape

- Gutter 22 px, column 720 px at most. 72 px of air before a new Ang, two
  lines before a new shabad.
- **The dandi** stands with the pankti it closes and never starts a row; the
  clear space comes after it. A short verse number (॥੧॥) never splits.
- Radius 28 for what floats, 20 for tiles, full for pills. Rows have no boxes:
  a hairline and space separate them.
- Press targets are 48 px or more.

## 5. Screens

- **Home** opens on one pankti: the line where you stopped, on blue, and one
  button, Continue. Swipe for where you left your other readings, and last a
  pankti from anywhere in Sri Guru Granth Sahib Ji. Left alone it turns by
  itself every 5 to 14 seconds, by the length of the pankti; a touch holds it. Scroll and it recedes: your Nitnem (5a),
  your Sehaj Paaths by Ang, Review, then your week.
- **Library:** every way in. Drag through all 1430 Angs with the raag named as
  you go, or open a raag, a Bani, a Granth.
- **Search:** by words, by voice, by meaning.
- **Yours:** Review, folders, History.
- **Reading:** nothing but Gurbani. A tap brings the title bar and the dock.
- The last pankti Home offers, and a row in Search, is a **personal hukam**: a
  whole shabad opened at random, named as that and never as the hukamnama.

### 5a. Nitnem

What comes first is decided by the time of day and by what is done, together
(`js/today.js`): a Bani half read, then the part of the day it is now, then what
is still open from earlier, then what is ahead. A part all read folds into one
line at the end.

- Morning runs to noon, afternoon to 5, evening to 9, then night. The day starts
  at 2 in the morning, so Sohila at half past midnight belongs to the day before.
- Reading ticks a Bani by itself (95% of it, or 80% with its end reached, over
  any number of sittings). A press on the circle ticks one read elsewhere, and
  takes the tick back.
- Nothing read by the afternoon: it asks once whether the morning was read.
- The words invite. Nothing is missed, late or lost; it is "still open".
- Whose Nitnem it is can be changed under the pencil.

### 5b. The dock

A small pill. By hand: Follow me, Listen, save, more. While it plays: previous,
pause, next, speed, more. More opens the full bar with the seek bar and the volume (0 to 200%, a notch at 100%). The pill's
speed steps to the next speed; the full bar's opens Listening. It leaves with the
first scroll or after a few seconds, and a tap brings it back; in full screen the
same. The tabs, the pill and the bar never move with the page.

Back to the line, Undo and Redo stand over it. Undo and Redo come only after a
real jump, never after a scroll, and leave by themselves, with a scroll or with a
swipe. One press is always one move.

## 6. Reading gestures (the reader's own; the empty spot is this app's)

| Tap | Does |
|---|---|
| once on a word, reading by hand or with Follow me | hear that word, mark it in Review |
| twice on a word | play from there, the page follows |
| three times | the same words again, slower |
| once anywhere else, or on a word while listening | show or hide the controls |
| twice on an empty spot | full screen, and out of it |
| pinch | larger or smaller text |

## 7. Motion

- Home's pankti arrives a word at a time, once. By itself it changes with a fade;
  under a finger it slides.
- Home recedes under what follows as you scroll; nothing else is tied to scroll.
- Continue carries the pankti from Home to its place on the page.
- The page glides to a new pankti; the ink changes in 0.45 s.
- With reduced motion asked for, all of it is still.

## 8. Never

A gradient. A box around Gurbani. A control on top of a line you are reading.
Two ways to do one thing on one screen. A Bani name shortened or coined.
