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
2. **On blue, white is to press and yellow is what is on** (2d). The bars that hold the controls are blue. On the pale page the text is
   blue and nothing is gold; the word being sung stands on a bluish grey.
3. **One dock.** Everything you do while reading is in one bar at the bottom,
   within reach of a thumb. It is there when you tap and gone when you read.
4. **The voice moves the ink.** While the recitation plays, the pankti being
   sung stands in full ink and the rest steps back. In Follow me only what was
   read steps back, once he is heard after it: who reads aloud looks ahead, and the
   pankti he may still be in is never dimmed (Karam, 28 December, r1.72).
   Words fill in as they are sung. No boxes, no bouncing marks.

## 2. Colour

Since r1.1 the palette is Learn Shudh Gurbani's, read from its App Store
screenshots: bars #17428E, Home #2352A0, page #E8E8E8, gold #F8D340, white
cards. By day the blue, and by both the yellow, are gursevak.com's own since r1.124 (2d). The dark theme is ours, built from the same blues, since the store shows
none.

| Token | Day | Dark | Night | Use |
|---|---|---|---|---|
| `ground`, `paper` | #E8E8E8 | #0A1326, #0C1730 | #000 | lists, the reading page |
| `tile` | #FFFFFF | #152649 | #060505 | cards |
| `ink` | #17428E | #E6EBF6 | #39352D | Gurbani, titles |
| `text`, `ink-2` | #2B2F38, #4F5665 | #D5DBE8, #A7B4CF | as ink | English, secondary words |
| `bar`, `act` | #2251A0 | #0F244A | #000 | title bar, dock, tabs, now playing |
| `gold` | #FFDE49 | #FFDE49 | bone | what is on, the place on Home |
| `hero` | #2251A0 | #112C5E | #000 | the Continue screen |
| `voice` | #BCCAE4 | rgba(150,178,232,.34) | bone at .2 | the word being sung |

- One control, the same everywhere: four themes for the whole app, Gursevak (the two columns above), Legacy, Sepia,
  each light and dark, and Night in three levels. (Karam, 28 December, r1.75: "Remove the auto theme", "Change the dark
  and light theme into one ... call it Gursevak theme".) Whoever was on Auto keeps the look last seen; a new reader
  begins in Gursevak, in the shade the phone has that day, and it stays.
- The button is in one place, the top right beside Settings, on every screen and on the page (r1.92; Karam, 28 December:
  "Take the theme button out of the pill and move it to the top bar"). It is one tap to the next look and nothing comes up: a theme's light, its
  dark, then the next theme, in the order above, and round again. Light and dark are always side by side, one tap apart,
  and the two themes in the app's own colours come first. The sign says which is on: sun or moon, an open pothi, a
  flame, moon and star, with a dot for each step under it, one lit (Karam, r1.7).
- Settings has the four, and under them Shade or Level. Another theme comes in the shade that is on: from the dark, its dark.
- Vishraam colours are the reader's, a step deeper by day to hold on grey: `;`
  mauve, `,` ochre, `.` clay.

### 2d. Gursevak light, by role (r1.124)

Karam: "make the default light theme better looking with blue and white yellow accents. This yellow doesn't go nicely with this blue as contracting colors
everywhere"; "Not softer yellow, stay rooted in gursevak.com colors but just make it more like accent color". The colors above came from the old app's store
pictures; these are read from gursevak.com itself: blue #2251A0, yellow #FFDE49, white. There yellow marks one thing. A first drawing with white pages and white
bars, as the site's own header is, was turned down ("No this is too much white now"): the layout, the blue bars and the grey page stay, and only the yellow steps back ("Yes this is better").

| Role | Color |
|---|---|
| page | #E8E8E8, as before; cards, chips, the search box and lists on it white |
| a panel: title bar, tabs, Home's top, the pill, now playing | #2251A0, one blue for all; its words and signs white, 7.6 to 1; second lines #D3DEF1, 5.6; tabs that are off #BCCDEA, 4.7 |
| what is pressed on a panel: Continue, Play | white with #2251A0 in it |
| **yellow, only what is on now** | #FFDE49: Following (its words in the bar's blue, 5.7), a bar 28 by 3 over the open tab (its word white), the Bani, the slide and a marked word on Home |
| what is pressed or chosen on the page: chips, the order of Review, Download, Tick, the mic, History's pankti | #2251A0, 6.2 on grey, 7.6 on white; filled ones have white words |
| messages, the small counter | #0F2D63 as before, a darker blue, for they lie over the bars; what is pressed is white on a pale oval, as in Legacy |
| a word marked in Review | blue: the theme's wash on the page, the voice's blue in previews, over a line of `--mark`. Yellow as in Legacy light was tried (r1.131 to r1.142) and turned down (Karam, 30 December: "Revert the yellow highlights in review the previous blue ones") |
| Gurbani, names, second and third lines, vishraams, highlight, dim | as before |

**By dark** (r1.125; Karam: "Now fix the yellow accents on dark gursevak theme as well", "It's mostly ok", "Just here and there sprinkle in yellow as accents instead of full text
colors"). Its grounds, blues, Gurbani, vishraams and titles are as they were. The same roles: signs, the app's name, Play and what is pressed in a message are white, Continue is `ink` (#E6EBF6, softer
than white at that size), tabs that are off #92A9D6, History's pankti `act`. Yellow is Following, the bar over the open tab, the slide's line and a marked word's ground and line on Home.
One step further than by day: the Bani's name on Home is white, for no whole word is yellow; its yellow line stands right under it. Titles on the page are grey by dark, never yellow; `,` keeps its pale gold,
since it says what kind of pause it is.

### 2c. Legacy (r1.75, the whole app since r1.78)

The old Learn Shudh Gurbani app, asked for by Karam: "I want the legacy reading experience back", then, seeing Gursevak's dark
blue round it: "the whole app needs to change its colors a little bit based on the legacy app colors ... the title stays dark
blue, doesn't make sense". One full set for each shade, measured in his eight pictures of it. What it has no part for (a pressed
button, a ring, a tile) takes the nearest of its own colours.

| | Light | Dark | |
|---|---|---|---|
| page, every screen | #E6E6E6 | #262626 | measured |
| title bar, pill, tabs, now playing | #1C4AA3 | the same | measured, with white words and signs |
| what is on, on a bar (the tab, Following) | #F3D43A | the same | the old Home's gold |
| Gurbani on the reading page | #0063F8 | #FFFFFF | measured |
| names in lists | #000000 | #FFFFFF | measured |
| second lines | #555555 | #CFCFCF | measured; white in the old dark lists, a step back here so that the name leads |
| lines between rows | #9F9F9F | the same | measured |
| what can be pressed | #1C4AA3 | #8AB4FF | the bar's blue; by dark its light step, 7.2 to 1 |
| Home | #0C48A9 | the same | measured. White on it, Continue too; gold only for the name and the place |
| `;` `,` `.` | #CE884A #A42E85 #408954 | the same | measured. `;` and `.` by the words they stand on; `,` is the colour left |
| lit word, lit pankti | gold on the page | gold on the page | the app's gold: blue on blue would not be seen. r1.80 tried a pale blue (#CDDDF9) for the pankti by light: "Revert the blue highlight, previous was better" |

- **The letter** is Dr. Kulbir Singh Thind's Gurbani Akhar in its heavier weight, told by laying the letters over his
  pictures. Here it is AnmolUniBani Heavy, the same drawing by the same hand, made for Unicode and given out under the GNU
  GPL, so the text stays real text to search, copy and keep a place in. It has one weight; a heading is told by its grey.
- **Its rows can stand as the other fonts' do** (r1.89, Spacing in Settings, seen only while this letter is on): 1.96 of the letter's size apart, no wider gaps and no air between panktis; the lit ground is as tall as theirs.
- **Messages** are the bar's blue with white, a hairline of white round them so they stand off the title bar they cover, and what is pressed on a pale oval. Gold is left to the tab that is on and to Following.
- **The setting:** rows 1.43 of the letter's size apart, word gaps of .34, and 12 px more between panktis at any size (33 px of 1080 in his large
  picture, 31 in the small one, r1.78). Letters stand as the font sets them: the words are as wide as in the picture within 2%. The old page sets the dandi right after
  the word; here it stands even, as everywhere (r1.77). At the size of his
  pictures the rows break at the same words.
- **Its vishraams.** On Ang 1, where his first pictures are, nothing was coloured: that Ang and Ang 11 had come without any, and have them
  in the text since. All ten of those pictures' orange words are our `;`; most green and purple ones are plain here, a finer marking that is not
  to be guessed at.
- **The font list has it too**, as Legacy, for every theme (Karam, 28 December: "put it in there along with the other fonts, and I should
  be able to use that font in the other themes as well"). The theme starts in its own letter. A font picked while in Legacy is
  Legacy's; one picked in any other theme is that of all the others.

### 2b. Sepia (r1.35)

The original reader's own paper look, asked for by Karam: "Put in the two themes from original
reader ... Sepia ... just like night mode had 3 toggles, Sepia will have two". Its two base
palettes, taken whole, each colour in the place it has there. One look with two steps, light and
dark, as Night is one with three.

| Token | Sepia light | Sepia dark | From the reader's |
|---|---|---|---|
| `ground`, `paper` | #F7F2E9 | #131009 | page |
| `tile`; `bar` | #FFFDF7 | #1C1710; #211A12 | paper; sheet |
| `ink`; `text`, `ink-2`; `ink-3` | #241A0E; #4D3F2D; #8A7860 | #EEE3CD; #CDBDA0; #9C8B6F | ink; soft; muted |
| buttons: Play, Following, Home's | #9C6200 | #E6A94E | accent |
| `act` in lists, `mark`, the lit word | #7E4E00 | #E6A94E, #F0BC6D | accent, strong |
| `voice`, `wash` | accent at .15 | accent at .20 | soft accent |
| `hero` | #E9DCC6 | #2E2412 | the accent laid over the page |
| vishraams `;` `,` `.` | #A0728E #C9A634 #D18D5B | #C99DB6 #E0C56A #E5A87C | the same |

- **The bars are paper, not a colour**, as in the reader: brown letters, gold to press, a hairline where they end.
  Home's top half is the same paper steeped in the gold, so the pankti still has a place of its own.
- **The lit word** takes the strong gold as well as its ground, as in the reader. Messages are paper with brown letters.
- **No blue anywhere**, shadows and the shade behind a sheet included.
- Letters on what they stand on, the least of each kind, light and dark: Gurbani 12.6 and 9.0 to 1; English and second
  lines 7.5 and 6.2; what can be pressed, also on its tint, 5.2 and 5.5; the word on a button 5.0 and 8.8; quiet labels 3.8
  and 5.2. Vishraams 3.6, 2.1, 2.5 by light and 8.1 to 11.2 in the dark: by light they are as pale as in the reader, on
  the same page colour, and kept so because it is that look he asked for.
- **Its sign is a lamp's flame**, with two dots under it, one lit, as Night has three.

### 2a. Night (r1.5)

Karam's order of importance: the least light from the screen, words that read,
vishraams that can be seen. So:

- **Black everywhere**, the bars too. The inks are the ones he tuned, untouched.
- **Gold means structure, grey means a stop** (r1.56). Karam, 27 December: "Replace gold with a shade of grey as well in
  dark mode and make headings and the specially highlighted verse markers use the accent gold", then "just make sure the main
  grey also comes from" the original reader.
- **The page is the original reader's Night**, to the digit: its words, its greys on `;` and `,`, its accent gold. The words
  always were the same grey; what differed was a gold `;` between the greys, and grey titles. Its third grey, under the
  words, stays away ("no grey should be dimmer"): `.` stands between the words and `,`. It is close to both, in Dim too close
  to tell (.015): there the main stop is what is seen. In the lit pankti (6b) the same steps from the lit word up.
- **The gold** is for titles and for the verse numbers that hold words sung but not written: ਵਾਹੁ ਵਾਹੁ after each pauri on
  Angs 947 to 956, the last line sung again on Ang 1430, the end of Jaap Sahib. Every other verse number and Rahao keep the
  words' grey. A title that is lit wears the reader's stronger gold.
- Drawn beside it, not built: one grey in even steps. The reader's two stops lean redder than its words (hue 77 to 85) and
  hold more colour, so on a page without its third grey they look a little pink; with the words' own warmth in all of them the
  steps are .046, .047 and .054 in Medium and each can be told, Dim too.
- Before: rose, olive and rust (r1.5), mauve, gold and clay (r1.51), a gold `;` with two greys (r1.52, r1.53).
- **What is lit has no colour**: the word being sung and buttons are the
  same warm grey, a few steps paler ("bone"). Slate blue (r1.2) was cold here.
  Tried beside it, in pictures: copper, too close to the rust vishraam; straw, too
  close to the olive one and to the old gold.

| Level | Words on black | `.` `,` `;` on black | To the words | Title | Light of a page against r1.53 |
|---|---|---|---|---|---|
| Dim | 1.7 : 1 | 1.8, 1.9, 2.1 | .015, .024, .050 | 3.7 | 16% less |
| Medium | 2.9 : 1 | 3.1, 3.3, 3.8 | .020, .031, .067 | 4.9 | 4% less |
| Bright | 5.5 : 1 | 6.0, 6.3, 7.0 | .025, .040, .067 | 6.9 | 2% more |

Distances in OKLab, where about .02 is the least an eye tells apart. The light counts how much of Sri Guru Granth Sahib is
each: words 77%, `;` 14%, `.` 5%, titles 3%, `,` 1%.
- No gradients. Shadow only under what floats: the dock, a sheet, a notice.

## 3. Type

- **Gurbani:** Noto Sans Gurmukhi, semibold, which is Learn Shudh Gurbani's
  letter (identified by eye against its screenshots). Beside it in Settings: one Anek,
  Sant Lipi, Mukta, Riyasti and Likhti, each at one visual size. Noto Serif, Puratan,
  Baloo Paaji and Anek's other widths went in r1.37 (Karam).
- **A title** (ਰਾਗੁ, ਮਹਲਾ, ਘਰੁ and the ੴ under it) is as large as the panktis in
  every layout. Its grey and its weight say what it is, never a smaller size.
- **Small numbers below the line** (ਪੰਚਪਦੇ₂) are the font's own Gurmukhi number made
  smaller, never another font's. Hardly any of the fonts holds them, Likhti included,
  so `tools/small-numbers.py` makes them from each font's own numbers.
- **Everything else:** the same Gurmukhi, with the phone's own letter for
  English, as that app does.
- Sizes: 4c.
- Ang numbers are always Gurmukhi digits. A Bani's name is written as its
  source writes it.

## 4. Space and shape

- Gutter 22 px, column 720 px at most. 72 px of air before a new Ang, two
  lines before a new shabad.
- **Paragraph** gives every verse and every ਰਹਾਉ its own paragraph, .9 em apart.
  A title stays close to its ੴ and to the verse it opens. The reader's engine
  says where they end (its SPEC 7.5d).
- **The dandi** goes to the next row with the last word before it, never alone. The space on both its sides is the
  same, the letter's own, with nothing added, in every theme, layout and font (Karam, 28 December: the wide space after
  it "breaks the ਜਪੁ title ... Let's just remove it from the whole app"). A short verse number (॥੧॥) never splits.
- Radius 28 for what floats, 20 for tiles, full for pills. Rows have no boxes:
  a hairline and space separate them. The one exception is a day in History (5i): all of it stands on one tile.
- **A pressed sign gets a true circle, 44 px, round its middle** (Karam, r1.36: "squished oval highlight instead of
  circle"), however wide or tall the button's own room is; the ring for keys is the same circle. A button with a shape
  of its own, Play, Following, a chip, a row, is lit or drawn in in that shape. The browser's own tap flash is off.
- **Under a camera or the phone's clock** the title bar's row starts 12 px inside
  that strip, since a button carries that much air of its own; nothing you can see
  goes into it. A notice covers the title row exactly.
- In a list, a lit row is a rounded tile with 16 px of air above the first.

### 4b. What a control shows (r1.39)

Written after reading the public "awesome-design" collection of design files (Karam's own pointer). What those files
have and this one lacked: every control's states in one table, and one press for the whole app. No look was taken from
them. The browser's own tap flash is off here, so whatever isn't in this table answers a finger with nothing.

| Kind | At rest | Pressed | Chosen | Off | Reached by key |
|---|---|---|---|---|---|
| A sign alone (mic, save, gear, speed) | bare | 44 px circle of `wash`, drawn in to .94 | its own colour | .35 | a ring, the same circle |
| A shape (Play, chip, button, speed, notice over the dock) | its fill | drawn in to .96 | `act` with `on-act` | .35 | a ring round it |
| A large shape (Home's button, a Paath's card) | its fill | drawn in to .98 | | | a ring round it |
| A row (a Bani, a result, a sitting) | a hairline under it | `wash`, 12 px past the words on both sides | a rounded tile of `wash` | | a ring round it |
| A place in a strip (tab, Off / Pankti / Word) | bare | `wash` in its own room | `tile`, or `act` for a tab | | a ring round it |
| A tick, a switch, a theme, a font | its own sign | the sign draws in, not its label | filled with `act`, or a 3 px line round it | | a ring round it |
| Words alone (Undo in a notice, Tick all) | `act` or gold | stepped back to .6 | | | a ring round it |

Under a mouse, a sign and a place in a strip show the same mark before they are pressed; the rest only the hand.
A press shows within the same frame and lets go in .15 s. Nothing grows, nothing bounces. A press on one thing never
lights another. `tools/polish.mjs` goes through every screen and sheet and fails if a button has no pressed state.

### 4c. The standard (r1.62)

Karam, 28 December: "really polished feel like a fully modern app". What every screen is held to. Read for it, taken as
rules and never as a look: Emil Kowalski's public design notes for interface motion (fast, out of the way, one curve), the
swipe-to-dismiss pattern of Android's own lists, and the design files of 4b.

| | |
|---|---|
| **Letters** | 34 a screen's name; 30 a part of Home, 24 of any other; 28 the one pankti on Home (24 to 38, by the width); 22 a pankti to read or a Gurmukhi name in a list; 18 a pankti that only shows where something stands (r1.65; Karam, 28 December: "Make the preview pankti smaller": a Paath's card, Review on Home, a day in History, the bar of what is playing); 19 an English name; 16 text; 15 what is pressed in a strip, and a notice; 14.5 the second line; 13 a note, and nothing smaller. Only the reading page follows the text size. |
| **Air** | 22 at the sides; 4, 8, 12, 16, 24, 34, 44 between things. A part has 44 over it, a group in a list 34. |
| **A finger** | 48 for whatever is pressed, 44 the least. A press shows in the same frame and lets go in .15 s (4b). |
| **A row** | 64 high at least, a hairline under it, no box. First line what it is, second line where or how much, `ink-2`, never cut in a word. One press opens it. What else can be done with it is behind three dots, `ink-3`, at the lower right, and behind a swipe to the left. Where that is two things, the dots open the row on the same two; where it is more, they open a sheet that lists all of them. |
| **Beside text** | A button, a time or a cross beside text keeps its own width and place, the same in every row; the text gives way, with … at its end. So every part around a line that stays on one line may be narrower than it (`min-width:0`): one that may not pushes what follows out of the card (31 December, his picture of Recent). |
| **A notice** | One button stands beside its words. When the buttons leave the words too little room (three of them; two that would break one line; a card with two) the words go over the whole width with the cross at their right, and the buttons in a row under them, on to a second row when the letters are large. |
| **A dandi** | ॥ and ॥੧॥ stay with the word before them; none begins a row (js/tie.js, SPEC 7.7) |
| **Looked at** | Whatever is new or changed is looked at in a picture before it goes live, 360 and 412 wide, in the phone's usual letters and in large ones, with the longest pankti and name (README, "A look at a piece"). |
| **A swipe** | Starts after 10 px sideways and never within 24 px of the screen's edges: those are Android's Back. Up and down is always the page's. The row goes with the finger, one to one. Let go early, it stays open on its buttons or goes home; past half its width, with a tick of the phone, it does the last of them, unless that is asked about first (deleting a Paath): then it only opens. |
| **What goes** | The row leaves to the side (.18 s), then its room closes (.2 s). A line at the top says so, with Undo for 6 s; several one after another are one line and one Undo. What comes back fades in where it was. |
| **Moving** | One curve, fast then slow: `cubic-bezier(.2,.7,.2,1)`. A switch, a choice, an opened part .2 to .3 s; the bars, the pill, a sheet .32 to .36 s; the ink from pankti to pankti .45 s; Home to the page .5 s; the day's part of the rule .9 s, once a round. What leaves is quicker than what comes. Only place and see-through move; height only where a row closes. Nothing bounces. |
| **Nothing there** | One sentence on what will stand here and how it gets there. No picture, no button that isn't needed. |
| **Waiting** | Nothing for the first half second, then the shape of what comes, in `rule`. Never a spinner over Gurbani. |
| **A sheet** | Comes from below, 28 round, 22 at the sides, its name at 26; goes down the way it came with a pull, a press beside it, Back or Escape. |
| **The seven looks** | Every colour by its token; what is new is looked at in Light, Dark, both Sepias and all three Nights. In Night a filled button is `wash` with `mark` on it, never a bright field. |

## 5. Screens

- **Opening:** the paper, and after a second and a half one quiet line, "Opening ReadGurbani…". A button joins it only
  when there is something to press.
- **Home** opens on one pankti, alone on blue with air above and below it: the
  line where you stopped, its place under it, and one button. Nothing stands over
  the pankti. The button says what it opens, in a word or three, and keeps its
  width: Continue, Begin, Go to Review, Open this hukam. Swipe for where you left your other readings, and last a
  personal hukam. Left alone it turns by itself every 5 to 14 seconds, by the
  length of the pankti; a touch holds it. Scroll and it recedes: your Nitnem (5a),
  your Sehaj Paaths, each with the pankti it stands at, Review, then your last five days (5j).
- **Library:** every way in. Drag through all 1430 Angs with the raag named as
  you go, type the Ang, or open a raag, a Bani, a Granth.
  **The big number is the field** (r1.117; Karam, 30 December: "let my type in Ang numbers in the Ang selectors. Make the UI simple").
  It could be typed over before, and nothing said so. Now a thin line stands under it, `ink-3`, as under anything to be filled in; pressed, the
  line takes the colour of actions, the old number steps back and the phone's number keys come up. Nothing is added beside it: no box, no
  label, no button. The slider, − and + and "Read Ang" go with what is typed. The number has the room it needs: until r1.116 its box was
  measured by the phone's own 0, which is narrower than ੩, and cut the last digit. The title's sheet has the same one.
- **Search:** by words and by voice. A number brings places instead: the Ang on a row of its own, the others (a Bani's pauri, a Vaar, a page) two in a row as in the Library's lists, each its Gurmukhi name with what it is under it. No headings, no counts.
- **Yours:** the daily goals, Favourites, History (5m).
- **Reading:** nothing but Gurbani. A tap brings the title bar and the dock.
- The last pankti Home offers, and a row in Search, is a **personal hukam**: a
  whole shabad opened at random, named as that and never as the hukamnama. It opens by itself,
  as a Search result does (5f), from its title, the edge tab on the pankti Home shows.

### 5a. Nitnem

On Home it is two rows, as in the first build: the Bani that comes first now, large,
and the others beside each other in a row that slides, each with its tick or its
circle and percentage. What is read goes to the end. The circle of the first one
ticks it when it was read elsewhere, and the next Bani takes its place. The full
list, by the part of the day, with a tick for each and which Banis are yours, folds
out in Yours.

What comes first is decided by the time of day and by what is done, together
(`js/today.js`): a Bani half read (of two, the one read last), then the part of the
day it is now, then what is still open from earlier. **What is ahead waits for its time**
(Karam, 28 December, at 7:44 in the morning with Rehraas Sahib as Home's large pankti:
"Rehraas Sahib only starts showing up in the evening so maybe after 4 PM. Before that you know
Sukhmani Sahib, remaining goal Baanis like Japuji Sahib and Asa Di Waar Maybe and whatever
other bani user has added to their nitnem"). Until then come the Banis begun today, in his
Nitnem or not, and the goals still to be read, the one read last first. With none of these no
Bani is put first: the row stands alone, and the slides are his places and the hukam. Asa Di
Vaar comes in by the same door as every Bani: begun today, a goal, or one of his Nitnem.

- Waiting, a Bani is only not put forward: it stays in the row, after what can be read now,
  to be opened or ticked, and in History. Read early or begun early, it waits no more.
- An evening is an evening's own: last night's Rehraas Sahib is no slide in the morning, and at 4 it begins at its beginning, as its circle does (SPEC 7.1d).
- Morning runs to noon, afternoon to 4, evening to 9, then night. The day starts
  at 2 in the morning, so Sohila at half past midnight belongs to the day before.
- **Complete** (r1.113; Karam, 30 December: "make it simple", "once last pankti shows up on screen and comes in a bit"): the page
  rests with the whole last pankti a bit up from the lower edge (a seventh of the screen, 110 at least), whatever the letters' size
  and wherever the active pankti stands; or he goes on into the next Bani; or its last pankti is heard or followed. One rule for
  every Bani, a goal or not, and no share of it to be read. Once, until it is begun again. A fling to the end counts, and Undo after
  it takes that back. Sent to the end (Search, a saved pankti) is not coming to it. What the Gurbani Reader on the same
  phone recorded, where nobody saw the end, is complete with its end reached and 80% of it; the days before keep what they say.
- **Marked as a goal is** (Karam: "Like currently the goal complete"): under its last pankti comes the goal's own line, whole, with the
  name, "Complete" and the tick (5e). It grows once, never while the page moves, and moves nothing above it. No notice, no praise.
- **How many** (r1.113; Karam, 30 December: "It can of course track more occurances like it tracks the goal baani", "wherever it can
  show anywhere you are showing Nitnem Baani name", "show done for the first time and then n done for next rounds", "Complete is
  better", "let user do changes like goal banis"). Every Bani is counted by the day, by the goals' counter (5e): a goal only
  adds the number to reach. `Complete` stands where the goal has its `5/15` and a Bani begun its `40%`, then `2 complete`: the same
  small ink, right after the name, never a badge, a new line or a list. One piece draws it wherever a Nitnem Bani is chosen or
  looked back at: Home's large row, its chips and its slide, Library, Nitnem's rows. In a day at a glance in History the tick before the name is the
  word; from the second on the number stands after it, and that part of the day runs on in place of two columns, so the longest name
  has room. Not where Banis are only picked, for the Nitnem or a goal.
  It is the control, as the goal's number is: the same small pill, one fewer, one more, for any day. None left, the Bani is open
  again. The tick of one complete more than once takes one back, as a goal's does. Made a goal that day, what was read counts
  towards it; no goal any more, that day keeps its number.
- **A place moves only by reading or by a press that goes somewhere.** A Bani opens
  where it was left. A completed one opens at its beginning, and its end is not offered as a place (SPEC 7.1c).
- **Home and a Bani's name open the same place.** Continue and Begin are read from it,
  never kept beside it. A Bani not begun shows its first pankti, ੴ where it opens so.
- The words invite. Nothing is missed, late or lost.

### 5b. The dock

A small pill, 24 px over the bottom edge (12 until r1.5; it sat too low). By hand: Follow me, Play, save, more. While it plays:
previous, pause, next, speed, more: only what has to do with this reading. How it looks is the title bar's, which comes with the
pill by hand and with Follow me, and with the full bar while the voice plays. More opens the full bar with the seek bar.
One slider to a bar: the volume (0 to 200%, a notch at 100%) is set once and left,
so it is in Settings, under Listening (Karam, r1.5). The pill's
speed steps to the next speed; the full bar's opens Listening. It leaves with the
first scroll or after a few seconds, and a tap brings it back; in full screen the
same. The tabs, the pill and the bar never move with the page.

**Follow me** (r1.33; Karam on r1.31's quiet mic: "Previous design one was better, keep that and fix the
issue"). The mic opens into the yellow "Following ×": the state in a word, and one press stops it. What was
wrong was only the room it took: Listen was pushed aside and, on a phone 360 px wide, the arrow out of the pill.

- **The pill keeps its size.** By hand and with Follow me on, playing or not, it is one width: 300 px, 340 until r1.92: one button fewer, and the
  others as far apart as they were. That is also the narrowest phone less 20, so it is the same pill on every phone.
- **Play is always the same round button**, white (gold until r1.124), no word on it (Karam, r1.36: "can be just circle no text"). By hand and while
  the voice plays every button has an equal share of the row, so Pause comes up under the finger that pressed Play.
- **It opens from the mic's place** and the others close up to the right of it, evenly; Play then stays put while the
  voice starts and stops. Both are 48 px high.
- **In the full bar it takes the places of the mic and Previous.** Play stays in the exact middle, Next and
  Save where they were.
- **The light** (r1.61) fills each word from its start to its end in the time this reader takes to say it, so word after
  word is one movement, in the look's own `--voice`. Unsure, it stands and is paler. The page moves at the reader's pace.
  **With Word chosen it waits with him** (r1.109; Karam, 29 December: "they don't know when to stop, when to pause"): the word lit
  goes by what was heard, as the dimming does, and stands a word or two on when he pauses. What leads is not seen: it moves the page. No new mark.
- **Somewhere else in what he reads** (r1.67; Karam, 28 December: "it never jumps ahead or back without asking"): the light
  stays, and one chip comes up over the pill, where Undo and Back to the line come up too: an arrow the way it is, "Go to"
  and the pankti's first three words, 18. It is the row's own chip, in its own colours, and moves nothing. It leaves by itself
  as soon as he reads on where the light is, or after 14 s, or with a swipe. After a press Undo has the pankti left. Another
  Ang or Bani is a bigger step and keeps its card at the top.
- **Where am I** (r1.84): a tap lights his pankti on the same ground as by hand (6b) for two seconds, then it fades in half a second. No
  new mark, so it reads the same with every Highlight, Off too.
- **It catches up by running, not by jumping:** a few panktis on, the light goes through them, quicker than he reads.
- **On narrow phones** the paddings go first, then the dot; the word, the × and every button stay, from 320 px up.
  tools/pill.py reckons every width and draws it.

### 5c. Settings

One button, the reader's own sliders, at the top right of the page and of every
screen, and one sheet with everything in it: text size, theme, font, layout,
vishraams; then Listening and Follow me; then the app and the account. **What is lit and what steps back** is the
same two lines in both (r1.83; Karam, 28 December: "similar settings for audio playback as well"): Highlight (Off, Pankti,
Word) and Dim (Off, Read, Others), in the same three-part switch, each pair under its own heading, so the lines need
no other names. A note stands under Dim alone and says what this choice does; the two pairs never change each other. The sheet
behind the speed has both too. **If something goes wrong** (r1.93), near the foot: one line that says what is kept and that it stays
here, whose log (Follow me, The app or Both, r1.107) and how much of it (5, 15, 30 min or All, r1.104): two of the switches that are used
everywhere, one under the other, over the whole width, no label of their own; and three chips, Send the log, Copy, Clear all. Send comes first, for it
gives everything; Copy says so when it could not. Nothing of it shows anywhere else.
**Listens with** (r1.116) is one more line under Follow me's two, in the same three-part switch: Automatic, Phone, TinyASR. Its note says
what the choice does, as Dim's does. Only what a choice needs comes under it, in the place where it was pressed: Download 41 MB beside Cancel,
which counts as it comes; and, when TinyASR is on the device and not chosen, one quiet line that removes it. No other names, sizes or
scores: the listeners are told apart by using them.
**Play next pankti on pause** (r1.161) sits just above it as a switch (off to begin with); turning it on reveals **Wait before playing** (`Auto`, `1.5 s`, `2 s`, `3 s`, `5 s`). Paused after a confirmed pankti in Follow me (`Auto` adapts to the reader's measured word speed), the next pankti's recitation plays softly once while the page stays put and that pankti holds a gentle tint (`--mark` wash, the same geometry as 9.1c, in every look and layout) for as long as it sounds.
 Over
the reading page it takes up the lower half, so a change shows on the text as it is made.

### 5d. The way back

Back to the line, Undo and Redo stand over it. Undo and Redo come only after a
real jump, never after an ordinary scroll. They come and go by the Gurbani Reader's own
rule: called up for 4.5 seconds, then there whenever the controls are up, until the next
jump, or until they are swiped away. A long flick that comes to rest more than two
screens from the pankti being read is a jump too: the place goes along at once and the
pankti left behind is on Undo. The place is never held back (r1.17 and r1.18 did, for a
night; Karam: "simple and fast"). One press is always one move.

### 5e. The daily goals (from scratch, r1.20; several at once from r1.73)

One Bani, as many times a day as its reader chose, read as one long reading. Another Bani beside
it is another such reading: nothing about one goal changes when there are two.
(Karam: "keep it being Japji Sahib in the scroll", "Like 5/15", "do it nicely".)

**One sign.** `5/15`: the round being read, over the day's number. The first figure in
full ink, the rest a step back, in the app's wide face. It is written this way everywhere
and means the same everywhere, so it needs no words: Home's slide and its button, the
Bani's chip or row in Nitnem, the page's title, the line between two rounds, Yours. What
is on Home is what the page says when it opens.

**One line.** Between two rounds stands what stands between two Banis: a rule and the
name. For a round the rule is the day: its done part is drawn in the colour of actions,
the rest is a hairline. When a round has been read to its end, the rule below it, just
coming up the page, grows by one part, once, in nine tenths of a second. That is the
whole ceremony. No message, no praise, no button: the next round is already there.

- **The page** goes from round to round of the same Bani. The place is the reader's own
  saved place in that Bani, one place; a round is not a place. Next and Previous at a
  round's two ends go into the round after and before. With the controls away the
  name and `6/15` pass softly at the top as the page crosses over, as for any Bani.
- **Going on is what counts** (r1.99; Karam: "It's simple, no complexity. Show 11 then, right?"). To go over a round's end into the
  next counts it, whatever took him there and however fast; the line below `10/15` always says `11/15`. Nothing weighs whether it was
  read well enough: that is his to know, and a wrong one is a tap on the number away. (Until r1.98 a round skimmed through was followed by
  its own number again.) Back over the join and on again counts nothing more. A number that can be seen stands, whichever way and however fast
  the page moves, until the reader changes the count himself; a count from another device, or a new day at 2, reaches the page's numbers
  together, once none is in sight. Undo after a jump over an end goes back to the pankti he was at. If the page's numbers run out before
  the count does, Home says how many are left.
- **By ear** the recitation runs into the next round the same way, and the page with it.
- **Reached:** under the last round the rule is whole, with `15/15` and a tick, and the page
  goes on as the Nitnem order always does. Home stops asking.
- **Home's slide:** pankti, name, `5/15 · 40%`. Continue inside a round, Begin at the start of
  one. **Nitnem:** the circle fills with the day, the round under way with it, and turns to a tick when all are
  read; beside it `5/15 · 40%`.
- **How far the round is** (r1.38; Karam: "All I see is like the numbers, like 1 of 15"). A Bani without a goal says
  `40%` in Nitnem, in Library and in Yours; the goal had put `5/15` in its place. Both now stand together, in one
  quiet line: which round, and how far this one is. From its first panktis to its end, the same in every round, and
  from nothing in the next. It stands wherever a reading is chosen: Home's slide, Nitnem's row and chips, Library, Yours open
  and closed. Not on the page itself, where the pankti says it and nothing may change while one reads: its title, the line
  between rounds and the heading keep to `5/15`. The tap that changes the count is the number's alone. Under 350 px
  the percentage goes under the number, level with the English name.
- **Yours:** a row for each goal, and a sheet behind it: 5m. **Several** (r1.73; Karam: "there can be multiple goals") stand
  under each other in the order they were set. A Bani is stopped in its own sheet, never by choosing another.

**Changing how many are done** (r1.29; Karam: "quickly change number of done ... from places the number
is shown"). The number itself is the control. A tap on any `5/15`, on Home's slide, the page's
title or heading, the line between rounds, Nitnem or Yours, opens one small pill right by it: a
minus, "4 of 15 done", a plus. The sign says the round being read and the pill the rounds done,
so the pill says which in words. Every sign follows at each press, on this device and on the
account; lower as well as higher. The place never moves. It goes at a tap elsewhere, a scroll by
hand, Escape or Back, and Home's slides wait for it. Nothing marks the number as something to press but the press itself, and
the area is a finger's size. The tap opens nothing else and doesn't turn Home's slides.
On an open page the numbers go along with his own change, at once: with one more done, 5, 6, 7
are 6, 7, 8. But at the very end of a round that was not counted, a plus counts that round: it stays
5/15, and 6/15 comes next, as if it had been read to its end.

**What counts.** Going on into the next round, or coming to this one's end by hand, with Follow me or by ear; once each. Scrolling back
takes nothing away. What went by is kept only for the percentage: what was read of the Bani today before the goal was set belongs to its
first round. A day starts at 2 in the morning; a round read across
it belongs to the day it ends in. Signed in, the goal, each device's counts and the round
under way are on the account, so one begun on the phone can be finished on the laptop.
A missed day is an empty place among the bars. No streaks, no red.

**Made of:** one Bani on the page, as ever, to the reader's engine. The rounds above and
below are copies of it, and the one under the reading line is the real one; crossing over
changes which. Nothing is watched while scrolling: the browser says when a round reaches
the reading line.

In **Centered** the lines between Angs, Banis and rounds, the page's heading and the
names of parts stand in the middle too, and the day's part of the rule grows from there.

### 5f. One Shabad, from Search (r1.22) or as a hukam (r1.59)

A result opens the page with that Shabad and nothing around it. It is the same
page: the type, the themes, Lines and Paragraph, taps, audio and Review all work as
they do anywhere. What changes is only this:

- **The edge tab.** The pankti searched for has a short solid tab at the very left
  edge of the page, like the ribbon in a pothi, in the colour of actions. The
  active line is a thin grey bar beside the text and a sung word is a wash, so the
  three never look alike, and one pankti can carry all of them. The tab stays when
  the reading goes on in the Granth, and goes when the page is left.
- **One row for this page** (r1.115; Karam, 30 December: "shabad view should show next and previous
  buttons to show next or previous shabads"; r1.120: "Put the previous and next somewhere on the top make it nice UI UX").
  It is the title bar's second row: Previous at the left with its arrow outside, Next at the right with its own, both in `--act`, and Whole Ang
  (or Whole Bani) between them on a soft ground (`--wash`, 32 high, 16 round), for it goes somewhere else. Everything about where he is stands
  at the top, everything about listening below; the place over the pill is free. The title says Shabad, so Next is the next Shabad without saying it.
  Whole Ang opens Sri Guru Granth Sahib Ji (or the Bani) on the same pankti.
  - *Size:* 15, 600, each 44 to press; the bar is 98 with it. The Shabad begins 32 lower, so the row stands on none of it. From 700 wide, and with the phone on its side,
    it is in the bar's one row, after the title.
  - It comes and goes with the bar, by hand and with Follow me on, and steps aside for the small search. Where there is no Shabad further, that part is at .35 (4b).
    While the audio plays the bar is away; the pill's own two arrows are there then.
- **The title** says Shabad where the reading's name stands. No other label.
- **Next and Previous** go to the next Shabad and the one before, each by itself too, from its title. The full bar's two arrows do the same;
  its left one goes to this Shabad's own beginning first, as an arrow beside Play does everywhere.
- **It is a look-up.** No saved place moves, not even Default's, until he goes on
  into the Granth. Back returns to the results as they were (from a hukam: to Home, or Search).
- **The audio** ends with the Shabad and stands ready at its beginning.

What one Shabad is: from its title to the next, Rahao included, over Ang edges. In
a Vaar the saloks and their pauri are one; in Sukhmani Sahib the salok and its
astpadi. Saloks that stand alone, and pauris of a long Bani under one title (Japji
Sahib, Anand Sahib), come one at a time. Banis outside Sri Guru Granth Sahib Ji open
by their own parts. Texts with no recording open whole, as before.

### 5g. The small search, on the reading page (r1.23)

The glass in the title bar no longer leaves the page. **The bar itself becomes the
search**: the same strip, the same blue, a field where the title stood. What is typed is
looked for only in what is open, and the matches come down out of the bar over the top
of the page, no more than two fifths of the screen, so the page is still there under them.
No screen, no sheet, no new colour.

- **Where it looks.** The open Bani, folder or text. In a Sehaj Paath, Default or a
  Shabad from Search: all of Sri Guru Granth Sahib Ji. The field says which.
- **How it matches.** As Search does, Gurmukhi or English letters, misspellings too. Only
  the good matches are listed, not guesses. In a Bani they stand in reading order; in Sri
  Guru Granth Sahib Ji the closest is first, with its Ang.
- **A match pressed**: the list folds back into the bar, the page goes to that pankti, and
  the pankti has Search's own tab at the left edge (5f). The bar now shows 2/7 and two
  arrows, to the next match and the one before. Pressing the field brings the list back.
- **Places.** Whatever is open, a Sehaj Paath too, the page stays in it and the place goes
  along, like any jump (his word, Dec 27). One Undo goes back to where the search began,
  however many matches were looked at, and the saved place with it. From a Shabad it opens
  the match's own Shabad, and no place moves at all.
- **No match**: it says so, and offers the whole Search with the same words.
- **Closing**: the cross, Escape, Back, or leaving the page. The tab stays on the pankti.
- **Keys.** Ctrl or Cmd F on the reading page. Enter is the next match, Shift Enter the one before.

### 5h. Full screen, and the phone's own bars

Two taps on an empty spot go in and out, and no button in the title bar says so (r1.92; Karam, 28 December: "we already
have double tap to full screen"). The page's own edges, 22 px at each side and more, are never under a pankti, so there is
always a spot, however large the letters. Settings has it for the keys, and Android's Back leaves it.
It is asked for as the original reader asks for it, inside the tap. Android moves the page a little
as its bars go and come; Karam has settled that this small jump is fine (r1.30), so nothing is built around it.

**The phone's own bars.** The clock's strip takes the colour of what is under it, in each
theme, at once. The strip with Android's back, home and recents buttons takes one
colour from the app's manifest, and Chrome doesn't let a page change that while it runs.
It is black (r1.46; Karam, 27 December: "Make nav bar black", "Or transparent if possible", "So that it takes in
theme colors"). Black is one with Night and belongs to no other look, so it reads as the phone's, not the app's.
See through is better, and the page is ready for it (`viewport-fit=cover`, `--safe-b` under the tabs and the pill), but
Chrome lets an installed app draw there only behind a flag of its own (WebAppShortEdgesCutoutMode, off by default, read in
its source that day). Nothing in a site or its manifest turns it on. In full screen the strip is gone.

**In a browser's own window** (r1.100; Karam's video, 29 December) its address bar and toolbar go and come with a scroll. While they move the
page is not laid out again, and only what is fixed by its bottom edge alone goes along with them. The tabs and the small player
were held by the screen around them, so they stood in the middle of the list for half a second. So whatever sits at the
bottom is `position:fixed` with a `bottom` and no `top`: the tabs, the small player, the pill, a sheet, a notice.

**The media card's cover** (r1.29) is its own picture, not the app's icon: some phones stretch
it across the whole card and set the words over it. ੴ is about a third of the width, in a lighter
blue on the blue, so white words read over it wherever they fall. The icon keeps its gold.

**Dark's blue** went down in r1.26 (Karam, 27 December: "should be darker"): Home #112C5E, the
bars #0F244A, in the page's own hue. White on Home 13.8 to 1, gold on the bars 10.6.

### 5i. History, by day (r1.43; Karam, 27 December: "rethink how to better present the history")

It was a list of sittings: every Bani hid under one Nitnem, "stopped" was wherever the page last stood, and the way back
was two presses deep. Now it is a list of days, and a day says what was read in it.

Tried and turned down (r1.58, taken back in r1.60; Karam, 28 December: "Revert simple history stuff"): each day closed to
one line, opening on a press, and seven days without their hours and the goal. Don't build it again unasked.

- **The look** (r1.68; Karam, 28 December, of the picture: "Below is good"): a day's name at 24 on the page with its time, and
  all of the day on one tile under it, 20 round, 10 from the screen's edges, 16 inside. Hairlines only between its parts. One
  thing is strong in each row, its name; every time is `ink-2` at 15. A day is told from the next by the tile, not by reading.
- **A day:** its name, and at the right the time read in it. Under it always in this order: Nitnem, the goal, then each
  other reading once, the newest first. The right end always says how much: a time, or for the goal its number.
- **A row has two lines, and two levels** (r1.90; Karam, 28 December: "needs a bit more space between the title and preview and or maybe info text can be placed else where like right bottom?", "preview can be smaller in length"). Three lines at one left edge read as one block. Above: what was read, and at the right how much. Then 8 clear, and below: where, a pankti's first words, and at the right the Angs and the hour, right under the time. So the left is words, the right is numbers, and each is found without reading the other.
  - **The pankti** is 15.5 in `pv`, the look's own accent (the site's blue by day, its pale blue in the dark, Legacy's blue, Sepia's brown, Night's gold), 210 wide at most on every screen: three to five whole words, then " …". Never half a word, never a sign left alone at the end. The whole of it is a press away, on the page.
  - **The Angs and the hour** are 14 in `ink-2`. Where they and 96 of pankti don't fit beside each other (a long range at 320 wide, large letters), they take a line of their own, still at the right.
  - **Two presses, no dots** (r1.91; Karam, 28 December: "Tap the entry for details and tap the preview pankti for opening the location"). The accent says it: what is in the accent goes to a place, all the rest of the row says more about itself. The pankti's own ground is 210 by 47, from under the name to the row's edge; pressed, it steps back as a word that opens does, and the row lights only when the row is pressed. Both are buttons with names, one after the other for the keys. With no dots every time and every hour ends at the tile's inside edge.
  - 16 above and below, twice what is inside a row; a goal's row, a reading's and Nitnem's have the same steps.
  - Tried on paper and left: the Angs right under the name with the pankti last (four lines of a day more, and the name crowded again), and the old order with more air (taller, still three lines at one edge).
- **Nitnem:** "4 of 7", the time, and the Banis by Morning, Evening and Night: a tick for one that was read, a ring for one
  begun, a small circle for one still open, which stands a step back. Two columns, under each other; on a screen under 385 px they run on. Pressed, it folds out into the rows it has always had, to tick or to open; so a
  day long past can be put right, read from a gutka or heard elsewhere. A Bani has no time of its own (a sitting holds
  several), so none is shown. Days before yesterday say it in one line: Morning 4 of 5, Evening ✓, Night ○.
- **The goal:** its number, "6/15". The number is the control, as everywhere: the same small pill, for that day. The rest of the row opens that pill too, and the pankti under it the round where it stands.
- **A reading** (a Sehaj Paath, a folder, a text): its name and time, the last pankti really read, the Angs and the hour.
  Where fewer than five panktis went by is not where one read. Its pankti goes there, with Undo waiting on the page.
  The row opens its details: "Open where you left off" first, then the places of that day, and taking the reading out of it.
- **What the hand changes** is a tick, a count, a start. Minutes, Angs and places come only from reading.
- A day with nothing says "Nothing here yet" in one line and folds out the same way; none is shown from before the first.
  Two weeks at a time. "Pick a day" goes to any day. Stops of under two minutes and eight panktis share one line.
- Nitnem's own fold in Yours is gone: today is it, and "Choose your Banis" stands at its foot.

### 5j. The last days at a look (r1.44; Karam: "make the last few days overview better")

One picture, the same at the top of History and on Home. Drawn again in r1.70: its three rows of rings and bars had the same
weight, small numbers stood everywhere (Karam, 28 December: "Can we make the chart better?"; of two pictures, "Bars is good but
rows can be separated Nitnem and goals coz there can be multiple goals"). And once more in r1.71: the names were small captions
floating over their numbers ("Nitnem card also needs separator also Nitnem and Japuji Sahib need to be written with better
placement, we can skip a few days from the right maybe?").

- **One tile**, as a day's below it (5i), in three parts with a hairline between: how long, Nitnem, the goals. One grid for all of
  it: at the left what it is, at the right the days, each in the same column from the bar down to the last goal.
- **Where there is room, more** (r1.89): seven from 560 px, two weeks from 900, the same columns and marks, closer together.
- **Five days** on a phone, today last, seven until r1.70: so each name stands at full size beside its marks (17, the longest Bani's name
  96 wide; 16 on a phone under 385), and still five columns of 34 at 320. Older days: the list below, and Pick a day.
- **How long:** at the left the time of all five, the one thing to read first, 28; at the right a bar to a day, 26 wide, on one
  hairline, with "2½h" or "43m" over it. Today alone has the full colour, and its day and date are strong. The weekday and the
  date stand under the bars, where an axis belongs. No time in all five: no bars.
- **Nitnem and a row to each goal:** the name, and under it what the numbers are out of: "of 7", "15 a day". Under each number a
  line as wide as the bar fills to the share of that day; a day that has all of it has the full colour, and Nitnem a tick. So the
  whole picture is one kind of mark, bars of one width.
- **Which goals:** today's first, then any other that was a goal on one of the days, the newest first: "was 2 a day". A Bani that was
  none is not here, however often it was read: the day itself says how many (5a). Each day goes by the number asked for on it. Days before a goal began, and days an earlier goal has no
  count of, are blank; a day of it with nothing read is an empty line. History shows all, Home three and "1 more in History".
- No red, no streak, nothing said about an empty day.
- A day is one column and is pressed as one: it goes to that day in History, open to tick where nothing is there yet.

### 5k. Review, a list (r1.62; Karam, 28 December: "swipe left, normal design fitting list view, and items removing and all")

It was the reading page with a form on top: every pankti at the reading size, each with a download sign and a cross
standing beside it, a name 68 px high and a wide Download all. Now it is a list like the app's other lists, and still the page: a word is
said, Play goes from pankti to pankti, Follow me and the lit pankti work as anywhere.

- **A row** is the pankti at 22, whole, with its marked word, and under it where it is from. Nothing else but the three dots.
  The size is the list's own; the text size, and two fingers, belong to the reading pages. The letter is the one chosen there. Always from the left, Centered or not.
- **To the left** under a finger (r1.153): round buttons of 48 on the page itself, their names in 13 under them, 88 wide each: Hard (a flag on the tile's color, gold and
  filled once it is) and Learned (a tick on the action's color). No panels: the row slides and the page stays quiet. Past half the row Learned is one long button of 52 with its
  name, and letting go does it. In a folder the same shapes are Download and Remove.
- **The three dots** in Review open a small menu, Download and Remove, on the tile with 18 px corners, under the dots or above them where there is no room. In a folder they open the row.
- One row stands open at a time. A press anywhere else, a scroll or Escape closes it and does nothing more.
- **The head:** Review at 34, how many ("20 of 497"), and Download all as a sign at the right. Then By day, By source, Hard. Twenty rows
  need no chips to jump by. A group's name is 19 with its count at the right, as a day in History.
- **Under the last row** (30 December: "long and scary"): "That's all 20" at 22, one quiet line about Play, and one wide button, "Next 20". Below it a row, a tick, "Learned", how many. Learned is the
  same page under its own name, without the order. The end of a set is a place to stop, so nothing loads by itself.
- **Several at once** (r1.154): the title bar becomes the bar for them, in its own colors: ×, "3 chosen" at 19, "All 20" as a quiet pill, and under it Learned, Hard, Download, Remove, each a sign of 24 over its name,
  a quarter of the width. A ring of 26 at the left of every row, filled with a tick where chosen, and that row's ground tinted from edge to edge. The pill and the dots are away meanwhile.
- **A flag** of 20 on gold before the place: one he called hard. It is the only sign on a row.
- **Folders** have the same rows' manners: dots, swipe, Undo. Their panktis stay at the reading size, since a folder is for reading.
- Empty: "Tap a word while reading and its pankti lands here."

### 5l. Sehaj Paaths (r1.63; Karam, 28 December: "there should be way to make changes to Sehaj paaths like mark it complete, delete one")

One place for them: the first part of the Library, folded as its other parts are, with "3 under way · 1 Sampooran" on it.

- **A row:** the name, the Ang and the raag it stands in, and how far at the right. Pressed, it opens. Under way first, the
  one read last on top; then "Another Sehaj Paath"; then, under "Sampooran", those that are, each with its day. Karam, 30 December: "Sehaj Paath should have
  Sampooran"; a Bani is Complete (5a).
- **To the left:** Sampooran and Delete; for one that is, Reopen and Delete. **The dots** list all that can be done: open, mark as Sampooran, start
  again, rename, delete. On Home the same dots stand on its card, where the pencil was: the same sheet.
- **Sampooran** needs no last Ang: his word is enough. It leaves Home and keeps its place, so reopening goes on from there.
- **Its end is as a Bani's** (Karam, 30 December, how a Bhog goes): read to its last pankti it is Sampooran by itself, one line with Undo, and the page goes on into Japji Sahib under that
  Bani's own title, as one Bani goes on into the next. Nothing asks, nothing opens, and nothing is shown while Follow me listens.
- **Start again** puts it at Ang 1. **Delete** is asked once, by its name and its place. Every one of them has Undo.
- Nothing is praised and nothing is said to be left unfinished. (A page for a Paath completed is in 8b, not built.)

### 5m. Yours, the page (r1.95; Karam, 28 December: "take a look at the overall yours page, specially the favourites section and the daily goal section. Daily goal is not very clear in itself, should be simpler", then on the drawing "Build both, and no bugs pls")

It was three manners on one page: a list with lines, a fold with a circle, a total, seven bars, two forms and a row of chips in it,
and History's tiles. Now it is one: three headings at 30, each with its own act at the right, and under each a tile like a day's (5i).

- **Order:** Daily goals ("Add"), Favourites ("New folder"), History ("Pick a day").
- **One row** for all of them, the one History has (13.8): the name and at the right its number; under it the pankti in the accent
  colour, cut to whole words, and at the right what goes with it. The pankti opens the reading; all the rest of the row is its details.
- **A goal's row:** the Bani, `6/15`; the day as a bar 8 high in as many parts as it has rounds, 3 apart: read ones full, the one
  under way as far as it is; then the pankti to go on from and "24%", or its first and "Begin". It says at a look what the circle, the total and
  the seven bars said in five places. More than thirty a day is one line, not dots. All read: the bar full, a tick and "All read today".
- **Its sheet:** the name, "34 read in all", "Continue 6/15"; Read today and Times a day, each with a minus and a plus and to be
  typed; Began, with the phone's calendar and Undo; Stop this goal, with Undo. The number itself still opens the small pill (5e).
  The days one by one are History's (5j), so they are not here a second time.
- **No goal yet:** one tile: "Read one Bani many times a day", an example, "Choose a Bani". **A new goal:** the Banis as chips, how many times,
  and "Begin 1/5". Nothing is made before that press.
- **Favourites:** Review, then the folders: how many, the pankti put in last and where it is from. The row opens the folder, the pankti the
  folder at that pankti. No dots: a folder's name and Delete stand at the top of its own page, Delete with Undo.
- **Not in it any more:** the circle, the seven bars, the fold, the row of Banis sliding off the edge, "4 saved".
- **Search**, drawn the same evening, keeps its list of results as it is (Karam: "search current results UI seems to be ok"): the drawn one is not to be built.

### 5n. Search, the box and the page before typing (r1.96; Karam, 28 December: "Same for the search page", "Build both", "Also add search history", "synced across devices. Build it nicely, no bugs.")

A field, a second round button beside it and a line of instructions stood there. Now there is one box, and under it what helps before a word is typed.

- **The box:** 60 high, round, on the tile's ground, as wide as the tiles. A glass at the left a step back, the words at 20, a cross once there is
  something to clear, the mic at the right as a sign in the colour of actions. While it listens the mic is a filled round, breathing. The box
  has the focus's ring, not the field in it.
- **No line about nothing:** "Type a few words, or tap the mic" is gone; the box's own "A line, or an Ang number" says it. How many matches, or what
  went wrong, still stands there.
- **Before typing:** Personal hukam on a tile, then **Recent** with "Clear" at its right: a tile of the last eight, one line each at 17, the newest
  first, a cross to each. A press searches it again. Taken away or cleared has Undo. None yet: no heading and no tile.
- A search is one worth finding again when something was opened from it, or the keyboard's Search was pressed; what was only being typed is not.
- **The results** are as they were, list and lines (Karam: "search current results UI seems to be ok").
- **The other texts** (Bhai Gurdas Ji, the Dasam Granth, Bhai Nand Lal Ji, Ardas): rows like the rest, in the same list. No heading, no filter, no colour: the line
  under the pankti says where it is from, as it does for an Ang ("Bhai Gurdas Ji · Vaar 1 · Pauri 27"). One that fits clearly better stands higher, so the right pankti is first
  whichever text it is in. Opened, it is a Shabad page as in 5f; the middle of its row says Whole Vaar, Whole Page or Whole Part.
- **By voice** (r1.98; Karam: "Mic should start using the new tech from follow me to quickly show results and update them on the fly"): the same
  list, from his second word on, and it sharpens while he speaks. Calm comes first: a better first result comes at once, the rest at most once in
  .9 s; rows keep their order and new ones come under them; one passes another only when it is clearly the better; under a finger nothing moves.
  The mic's breathing round is the only sign that it listens, and it goes out by itself once the pankti is plain. What was heard is not written
  in the box, for the phone often spells it wrong; the cross clears it like anything typed.

### 5o. A place, as it is noted in a notebook (r1.101; Karam, 29 December: "when we are at a title line or the first line it's a good idea to show both", "You know how readers usually note them in notebooks")

A title alone says little: there are hundreds of ਸਲੋਕੁ ਮਃ ੩ ॥. A first pankti alone leaves out what it begins. A reader's own notebook has the two
together, and so do the places here, when the place is a title or the first pankti under one.

**Nothing between them is ever left out** (r1.126; Karam, 30 December: "You can never do that"). A preview of Gurbani is a piece of the page: whole lines in
their order, his own at one end, cut only at the far end with " …". If there is no room for that, his own line stands alone.

- **Home's large pankti:** all of them, one over the other as on the page, ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ and ਡਖਣਾ ॥ too. The one he is on is Home's pankti as it always was, in size, weight and white. The
  others are two thirds of it, lighter, in the second ink of that ground (`--hero-2`), so the eye lands on his own line first. No mark, no label, no gold: gold is
  the place's name under it and the words marked in Review.
- **Everywhere else** (Karam: "just keep it there as text. No need for two styles for where the preview is a small text already in a crowded space"): one
  run of text in the style that stands there, title first. A Sehaj Paath's card, a day's reading opened in History, Review on Home, a folder's sheet.
- **One short row** (History's rows, Yours, the bar of what is playing): on a title, the title and as much of what follows it as fits. On the pankti, the
  pankti alone: a title before it would push out the words he knows the place by. A title of more than seven words is left off above a pankti for the same reason.
- Under several titles the pankti goes from the last that is not ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ, with the ੴ between where there is one. On a title: from that one down, every line.
- **The list "On this Ang":** each row has its titles over its pankti, small, in their order (until r1.126 the first title stood under the pankti, the others were left out).
- 27 Angs end in a title. There the pankti is the first of the next Ang, and on that Ang the title is the last of the one before.
- As they were: a Bani not begun (its first pankti, its name under it), a pankti with words marked in Review, Search's results, the sheet of one pankti
  with Copy and Share, and notices. What opens is his own line; what is saved is his own line.

### 5p. Larivaar (r1.102; Karam, 29 December: "throughout the reader, can you add a larivaar option in setting")

The words of a pankti run together, as in the old saroops. One switch among the look settings, off to begin with, kept on this device as the font and layout are.

- **Only the space goes.** Each letter's own space (`--sp`, measured in its font file) is taken back, so words stand edge to edge and no letter comes nearer to
  its neighbour inside a word. The text, its words and their spaces are as they were: a tap still finds its word, the voice and Follow me light one word at a
  time, vishraam colours show where to breathe, and Copy and Share give the panktis with their spaces.
- **A row ends between two words**, never inside one, as before.
- **A dandi keeps its room**, a fifth of a letter on both sides, the same before as after. Without it ॥੧॥ reads as part of the word. Where one pankti follows another in a row, the space between them stays.
- **Where:** every pankti that is read or shown as a place: the reading page in each layout, one Shabad, folders and Review, Home's large pankti, and the small previews.
- **Where not:** Search's results, the small search's matches and Recent, where the eye looks for a word; names of Banis, raags and Paaths; anything in English.
- The place on the page stays under the eye when it is switched.

### 5q. A hukam and Kirtan, by ear (30 December; Kirtan's held pankti is in the app, js/pin.js; the rest is drawn, not in it)

Karam: "kirtan or hukum landing on a shabad usually stay within, sometimes kirtan might have mangals played from other
shabads. Both need specific base tech and UI UX designed around them." One idea, and no mode: **the Shabad is the place,
and the page listens to it.** Which of the two it is, what he does tells (R 13.3); nothing is to be chosen.

- **Shared: from hearing to following in one press.** A result pressed while Search's mic listens opens as its Shabad and
  goes on listening: the pill says Following. Now the mic stops there and Follow me is a second press. It ends as ever, with the ×.
- **A hukam** is read: slowly, once through. What was read steps back, the light goes on to the next pankti, the title
  said again brings the page back up. The mangal before it (the invocation a hukam or Kirtan opens with) and Fateh are waited through. All of that is there since r1.114; nothing new to see.
- **Kirtan** goes round. *The pankti he comes back to stays at the top*, over a hairline, while another is sung under it: back to it,
  only the brightness goes there and the page doesn't move. What was sung steps back and what is ahead stays clear, as in reading
  (28 December: "keep the next bani (below) not dim"): the first clear pankti is the one sung. One as a rule; two when he keeps coming back to two together (Karam, first "it will never be two, right?", then: "Pinning two when needed is a good idea I guess"), never three; another refrain takes their place. The held pankti takes hold when he has
  come back to it once, and lets go when he reads on.
  - *Where it stands:* where the pankti itself would be if it stuck to the top as the page went by: the same words, size, place and color, 14 px from the top (6 under the title bar when that is there), so
    nothing appears or jumps: it only stays. While the pankti is on the screen itself there is no second one, and it is lit there. Behind it the page's own color, under it 14 px and one hairline (`--rule`), across the screen.
  - *Two:* in the text's order, .46em between as on the page, one hairline under both. Each stands there only while it is off the page itself. The one sung is whole, the other at `--rest`. Neither changes size as the other comes.
  - *Its light:* at `--rest` like all that was sung, whole while he sings it; then the last pankti sung steps back too. With Dim off nothing of it dims; a highlight chosen for Follow me shows on it as on the page.
  - *A part of it* (since r1.141; Karam, 30 December: "sometimes refrain is a smaller pankti usually based around main vishraams", and of two pictures "A"): the pankti stays whole. Sung from its main vishraam on, that part is whole in
    brightness and the words before it at `--rest`; begun at its first word, all of it is bright and nothing changes at the vishraam. Turned down: only the part shown, for a pankti is never cut at its beginning.
  - *Room:* it never comes down to the row being sung: where it would (a long pankti, a large size, the phone on its side) it is smaller, .85, .7, then .6, and at last cut after its first rows.
  - *Not there:* while a hand has the page (Recenter brings both back), while the app's own audio plays, and once Follow me is closed. A press on a word of it is a press on that word.
- **A Pramaan** is one pankti quoted from another Shabad while this one is sung; the next can be from a third Shabad a moment later. (Karam,
  30 December: "The window should say Pramaan somewhere coz I was saying Mangal but it's actually Pramaan. Mangal is something else";
  "Pramaan can switch quickly from one shabad to another but always will be one line". His first words above say mangals for it.) Two looks were turned down:
  one line on white over the pill, and a white window of three panktis ("I don't like the new window design. Try something else maybe similar to that pill").
  *As built it is the part under "The pill: Fateh, Jaap, Pramaans" below; where that differs from the next lines, that holds.*
  - **The pill grows one part taller.** The same blue, the same 300 px, 30 round: over its row "Pramaan" in gold, 14, its Ang at the right, and the pankti
    in white at 20, on two rows when it is long. With the controls away that part stands alone where the pill does. No second thing floats over the page.
  - *Several panktis of it* (Karam, 30 December: "Can this be built for multiple panktis?" "Pramaan"). One is sung: one is shown. When he goes on in that
    Shabad, the pill opens upward to two or three of its panktis, as many as fit in four rows: the one sung in white, the ones beside it at half. It goes on inside
    itself as he sings, and the page's own Shabad stays put.
  - *The next one,* from another Shabad, takes its place there: the words change over in .2 s and it is one pankti again.
  - *A finger up or down on it* goes through that Pramaan's own Shabad, a pankti at a time, in the same room; the next one sung brings it back.
    A press opens that Shabad as the page, still following, with Undo. A swipe to the side puts it away, as the row over the pill.
  - *It goes* once a pankti of the page's own Shabad is sung again. Through music it stays. The page behind never moves for it.

- **The pill: Fateh, Jaap, Pramaans** (Fateh and Jaap since r1.148, Pramaans found by ear since r1.149; js/over.js). Karam, 30 December: "Pramaan" on it is limiting, "maybe nothing just a an arrow when there's more. Not sure", it "can have Jaap,
  Pramaans, Fateh"; and of Fateh: "In case of Hukum the Fateh can show up in the bottom pill? Right", "as soon as it's said". So there is one part over the pill's row for all that is sung or said and isn't on the page, and no word for what it is.
  - *The words, centered,* white at 21, 28 under the top, over a hairline and the row; the pill is 28 round while it is there. Fateh on its two lines, Jaap on one, or two when long. A Pramaan stands at the left, white,
    those beside it in its Shabad at half, and under them "Pramaan" and its Ang at 14 in `--ink-2`.
  - *One arrow at its top,* down: it folds. Folded there is a tab 56 by 19 on the pill with the arrow up, and no word; it stays folded for whatever comes next, until it is opened or Follow me is closed.
  - *With the controls away* it stands where the pill does, alone. Folded then, only the page. Not in the full bar, nor while the app's audio plays.
  - *It goes* once the Shabad is gone on with (after 4 s at least, so that it can be read), else 15 s after Fateh and 20 s after Jaap's last word. The page behind doesn't move, and Recenter stands over it.
  - *Jaap is shown whole or not at all:* its name heard to the end with a Dhann before it. The phone leaves words out here and there, so the respect words (Sri, Guru, Dev, Sahib, Maharaj) are gathered over its rounds, and what is
    shown only grows to what is sung. "Ji" always ends it.

- **By hand** (30 December; the pin is in since r1.122, the Pramaans since r1.150, js/pramaans.js). Karam: "Instead of just audio based pramaans make it such that someone inside shabad mode can pin a pankti and can
  search for pramaans and display them manually as well." The same pin and the same pill, with Follow me on or off; nothing new floats.
  - **A pankti held for half a second is pinned.** Taps keep all they do (a word said, Review, the place, the controls). A small pin in `--act` stands at the right of its first
    row, on the page and at the top: it says who pinned it, and a press on it takes it off. One or two; a third takes the place of the older. While one stands,
    Follow me pins nothing itself, and only lights the one being sung. In Shabad view a hold no longer picks out text; Copy stays in Save. The pin is 14 by 18
    in the margin (44 high to press), and drops in from 7 px above in .2 s: that is the answer to the hold. Without Follow me nothing dims and it stays while a hand has the page.
  - **The search is the title bar's own.** A row pressed opens that Shabad, as before. At its right a round 30 (44 to press): + on `--wash` adds it as a Pramaan, a check on gold says it is
    there and a press takes it off. The list stays open for more, the page doesn't move, and × is back where he was.
  - **On the pill:** the heard Pramaan's own part. Several are dots under it, 6 with 9 between, the one shown in `--gold`, and a swipe goes between them; at the first and the last it gives a quarter of the way and comes
    back. Up and down goes through that Pramaan's Shabad. Folded it is the same tab as for Fateh and Jaap, with no word and no count (Karam: "maybe nothing just a an arrow when there's more"). It unfolds by itself only
    when one is added. No fifth button in the pill: "Following" would have no room, and Save stays. One is taken off where it was added, by its check in the search, which shows the chosen first.
    The check: blue on gold in light, dark and Legacy, `--on-act` on `--act` in sepia, `--mark` on `--wash` at night. A text from elsewhere has its place under the pankti, for "Bhai Gurdas Ji · Vaar 1 · Pauri 27" has no room beside it.
  - **They stay with the Shabad** on this phone: opened again, its pins are there and its Pramaans stand folded. One that is heard shows while it is sung, then the chosen come back.

**How a Pramaan is found** (tried on his Kirtan logs and on made-up singing; built in r1.149, the reader's `js/pramaan.js`)

1. Follow me stays as it is. On this page its text is the one Shabad, so it already says of each word whether it is that Shabad's. That is
   the question a Pramaan needs answered first, and it costs nothing.
2. After four words in a row that aren't, those words are looked for in all of Gurbani, by the search there is, on its own thread; again with each word more.
3. A pankti is shown only when it fits well (.6) and stands clearly (.15) before every other. Else nothing is shown: unsure is silent.
4. It is never a place. It has no head, no History, no Undo, no saved view; it is only what the pill says. So the next one, from anywhere, is the same step again,
   and the page's own pankti is where it was when he comes back.
5. Nothing is looked for before the Shabad itself has begun, so the mangal it opens with brings up nothing.

Tried: 150 panktis from anywhere in Sri Guru Granth Sahib Ji, sung at 1.3 words a second and heard as his phone hears: 132 known, 3 taken for another, 15 not shown;
half of them after four words, 4 s, nearly all before the pankti was over (119). His Kirtan log: in eight minutes of one Shabad nothing came up wrongly; the pankti
from Ang 527 that he sang after it was known after four words. Harder, and nearer to what he does:
made-up Kirtan with one to three Pramaans between the panktis of a Shabad, 57 of them: 40 shown, half within 6 s, 35 before they were over; one wrong; 4 times in 147 something came up while
the Shabad itself was sung; the page's own pankti was right on coming back 28 times in 29. To be made better before it goes live: the first and the third of these, and how soon it goes away. The search takes .3 s on his phone as a rule, 1.5 s one time in ten.

What it can't do: a pankti sung quickly and once can be over before it shows; one that stands in several places shows one of its Angs; a pankti under four words isn't
found; Bhai Gurdas Ji's Vaaran and Bhai Nand Lal Ji aren't in what Follow me searches, so a Pramaan from them shows nothing. By hand they can be found (js/works.js, SPEC 9.11).

### 5v. Hukams in History (30 December; in the app since r1.140)

Karam: "It should show up in hukum history and app should request location to figure out where the hukum was and should
show that in history somehow", "request location permission only once so you have it forever then".

One idea: **a hukam is a row of its day**, like a Sehaj Paath's, and nothing else is new to look at.

- **The row:** the name ਹੁਕਮ, and at the right, where a reading says how long, its place: for a hukam where it was matters,
  not how many minutes. Below, as in every row: its first pankti in `pv`, and the Ang and the hour. It stands after Nitnem and
  the goals, before the readings. Without a place the right end is empty; nothing asks to be filled in.
- **Two presses, as everywhere:** the pankti opens the Shabad by itself; the rest of the row opens its details: "Open the
  Shabad", the place to change, "Not a hukam".
- **Taken for one by mistake:** "Not a hukam" takes the row away, with Undo. What was read stays in the day as a reading.
  **Not noticed:** a reading's details have "This was a hukam". One from another day or a gutka: "Add a hukam" at the foot
  of the hukams, by its Ang, its Shabad and the day.
- **Only the hukams:** the word "Hukams" (with Kirtan's, 5x) at the right of History's heading, there from the first one on. The same tiles, a
  month to a tile, newest first, each row with its day in place of the hour. The same word, then "All days", goes back.
- **What makes one:** Follow me with one Shabad on the page, read and not sung (5q), and heard to its end; and two of these
  three: half of it at least, Fateh after its end, its beginning again after its end. So one is known too when Follow me was
  turned on near its end. A Shabad only opened or read in part is none. It is a small note of its own (the Shabad,
  when, the place's name) and adds no time and moves no place.

- **After a Bhog (5l):** the first one within half an hour of a Sehaj Paath's Bhog (and its Japji Sahib) is that Paath's hukam. None noticed: he is asked once in all, by the card every notice is.
  Of a Bhog just heard: the Paath's name small, "Which hukam came after your Sehaj Paath's Bhog?" bold, after half an hour, or before that by the phone as he leaves (a quiet notification, "Add it" and
  "No hukam"). Of any other Sampooran Paath, also one marked long after: "Do you remember the hukam for your Sehaj Paath ...?" bold, by its name. "Add hukam", "Not now", "Don't remember". One that was noticed later stands under the
  question with its pankti and "This one". The line that says it is Sampooran keeps its own place and its Undo; the question comes when that is gone, so there are never two at once. Finding it is the sheet "Add a hukam" has: recite its first pankti, or the Ang. The Paath's name stands
  small beside ਹੁਕਮ, and the hukam stands on the Paath's own sheet. Its details can change or take away the Paath; no new list.

**Where it was**

- **Asked once.** After the first hukam, when Follow me is off and the page is still, a card stands over the pill: "Note where your
  hukams are?". Only its button brings up the phone's own question, so nothing asks during a hukam. "Not now", or no answer:
  the card never comes back. Settings has the same switch, "Note where hukams are".
- **From then on nothing is asked.** The spot is taken quietly as the hukam ends, Follow me still on. If it is near one he has named (some 150 m, wider when
  the phone is unsure) the row has the name. A new spot: the row says "Name this place" in the accent, once pressed a sheet with one field.
- **Given for one time only, or taken back:** the app looks whether it may, and when it may not it takes nothing and asks
  nothing; the row stands without a place, and its details have "Add a place", by hand. (An iPhone may ask again by itself each time
  the app is opened: there the spot is taken only on a press.)
- **No map, no service, no address looked up.** A name is what he types.
- **Kept where:** the hukam and the place's name go with the account, as all of History does. The spots themselves, a name with
  two numbers, stay on the phone: another phone learns a place the first time it is named there. Settings: "Forget the places".

Loaded once the page stands (js/hukams.js); what opens first doesn't grow.

### 5w. The page goes on at his own speed (30 December; in the app since r1.151, js/roll.js)

Karam: "once like we have seen like a settled word speed for some time ... a smaller and easy animated something that ... lets the
person click on it, and then ... it kind of automatically scrolls at the same word speed"; "a person can scroll wherever and
it just continues ... And then some way of tap the screen and actually like cross or close the auto scroll".

One idea: **the hand can let go.** While it runs there is only the page. No mic; not Follow me, and not the audio.

- **His speed is in words,** not in pixels: the panktis that pass the reading line, and the words in each. A long pankti gets
  its time, a title a moment. A pause or a look back starts the measuring anew.
- **The offer:** a round button, 52, the pill's blue, 16 from the right edge and 132 from the lower one: two chevrons down, that sink 3 px and
  come back, once in 2.4 s (still, with reduced motion). It fades in over .4 s and is gone after 8 s. Nothing on the page moves for it.
- **When:** after some 75 s of reading by hand, each third of it within a quarter of the whole, once a sitting. Not while looking for a place, after a jump, with the controls up, or in Search's Shabads. Left alone three
  times it stays away; it is always behind the pill's arrow, "Scroll at my speed", in a row of its own under a hairline.
- **Pressed:** the button is gone, the page goes on from where it stands, up to speed within a second. It glides evenly: the
  speed changes from pankti to pankti over a second, never in steps.
- **The hand comes first, and one rule covers it: a drag moves the page, a tap holds it.**
  - *A drag or a flick,* anywhere: the page is his. Let go and at rest, it goes on from there after .6 s. A little ahead or back also
    says "faster" or "slower": his speed is measured on, hand and all, a fifth at most each time. A far flick changes only the place.
  - *A tap on the empty page:* it holds still and the controls come, as ever; on the pill's left, where "Following ×" stands, it says
    "Scrolling ×". The × ends it. Another tap puts the controls away and it goes on. So a tap is also a pause, as long as he likes.
  - *A tap on a word* does what it does today, and holds the page 2.5 s. *Two taps* are full screen as ever; it goes on.
- **Ends:** on through Angs, a goal's rounds and into the next Bani, as reading by hand goes on. One Shabad, a folder, the last
  page: it slows down, stops, and the pill is there.
- **Never two:** Play or the mic ends it. It isn't offered while either is on.
- **Awake:** the screen stays on while it runs. A quarter of an hour without a touch, or the app left: it holds.
- It counts as reading by hand: the place, History, rounds, completed Banis. It uses the page's one scroller (the camera of audio and Follow me).

Measured in his logs (by hand, no audio, one evening and a morning, some 32 minutes): the four longest readings go at 3.5 to 4 words a second, and
each keeps to it over its whole length; from one half minute to the next it swings by a tenth to a quarter, more where he paused. So a minute and a half is enough for
an offer, and the speed has to go on listening to his hand afterwards. The logs have the place only where the page rested, so finer than that isn't known.

### 5x. Kirtan in History (30 December; in the app since r1.144)

Karam: "And a detected Kirtan session should stay in history", "During Sehaj Paath Kirtan can be marked as a sung Shabad
within the paath", "It's should be an intelligent decision". How it is decided: HISTORY.md.

One idea: **a day shows what it was**. Kirtan is a row like any other; a few panktis sung in the middle of Paath are a line in
that Paath, not a row.

- **Its own row:** ਕੀਰਤਨ, how long at the right; below, the refrain in `pv`, the Ang and the hour. Several Shabads: "3 Shabads"
  small beside the name, and the first one's refrain. The pankti opens that Shabad; the rest its details, where each Shabad
  has its refrain, its Ang and how long.
- **In a reading:** one more line under that reading's own, the same shape: the refrain, and at the right "ਕੀਰਤਨ · 3 min".
  No icon, no color of its own. In the reading's details it stands under "Sung".
- **One row for one thing:** a page that was opened only for that Kirtan shows as Kirtan, not twice. "Not Kirtan" brings the
  plain row back.
- **Only these:** the word that was "Hukams" names both when there are both ("Hukams, Kirtan"); inside, two chips. The heading
  gets no second word.

## 6. Reading gestures (the reader's own; the empty spot, and a word while listening, are this app's)

| Tap | Does |
|---|---|
| once on a word, reading by hand or with Follow me | hear that word, mark it in Review; with Follow me it is also the place he reads on from |
| twice on a word, by hand | play from there, the page follows |
| three times, by hand | the same words again, slower |
| **once on a word while listening** | play from there at once. Undo stands for 6 s and goes back to the very moment. A word the audio has already sung goes into Review too, and that Undo takes the mark back with it |
| **twice on a word while listening** | those words slower, and into Review |
| **held, with Follow me on** | from a few words before it, slower, and quiet again; Follow me goes on from that word. On one Shabad a hold pins (5q) |
| once anywhere else | show or hide the controls |
| twice on an empty spot | full screen, and out of it |
| pinch | larger or smaller text |

Since one tap moves the audio, a finger that stops a running page is no tap, and
while listening only a touch on a word itself, or within 9 px of it, counts as one.

**Keys, on a computer:** left and right move Home's preview as a swipe does;
Space plays and pauses on the page; Ctrl or Cmd with Z and Y undo and redo; Ctrl
or Cmd with F opens Search. None while a word is typed or a sheet is open. No
more than these.

### 6b. The pankti you are at (r1.50)
One soft ground behind the whole pankti, rounded, in the look's own strong colour at 17%; the same in Lines, Paragraph and
Print, Centered or not. At night the ground is the glow at 30% and the pankti's ink comes up to the lit word's, its vishraams
unchanged. It was a grey bar of 4 px in the margin until then: 1.5 to 1 against the paper on Night's lowest step, and far
from the words when they are centred. The place a jump lands on wears the same. It says where you are, so no setting about
the voice puts it out; only your own scroll does.
From r1.80 the ground is centred on the ink, not on the row's box: in each font as much above the tallest signs as below the lowest,
taken over real first and last rows (`--hi`, `--hb`; tools/highlight.py measures and draws them). Legacy, whose rows are closest, gets .04 of
a letter more on each side. Its sides stay as they were.
With "Pankti" chosen as the recitation's Highlight, the pankti the voice is at has this same ground while it sounds (r1.66; it
had been marked and never drawn since r1.0). One pankti is lit at a time: the voice's while it plays, yours when it stops. With
"Word" the word is lit and the pankti is not.

## 7. Motion

- Home's pankti arrives a word at a time, once. The very first, as the app opens, is whole within a third of a second: no
  movement holds back what is ready (r1.57). By itself it changes with a fade;
  under a finger it slides.
- Home recedes under what follows as you scroll; nothing else is tied to scroll.
- **One way in.** A pankti that is pressed, on Home, on a Sehaj Paath's card or in
  Review, travels to its own line on the page while Home fades: half a second, every
  time. The place is made ready before the move starts, so there is always a line to
  travel to. Anything else that opens the page fades in the same way.
- A sheet leaves the way it came. Its height, and the clear page behind Settings,
  stay as they are until it is down.
- The page glides to a new pankti; the ink changes in 0.45 s.
- **A list drawn again stands still** (r1.39). A tick or a count draws Home and Yours again; each row keeps its own
  place sideways, the name that was pressed stays under the finger, and the keys stay where they were. Only what changed
  moves: a switch slides over, a choice fades, a tick lands, an opened part's arrow turns and what it holds comes in.
- **A finger on a sheet never moves the page behind it.** What Follow me or the audio moves there goes on moving, its dims and its scroll together (r1.127, SPEC 3.3h). It comes down with
  a pull of 90 px or a quick flick, in the middle of a wide screen too.
- With reduced motion asked for, all of it is still.

How long each takes: 4c.

Nothing else moves, and nothing moves at rest but Home's row and the dot of Follow me while it listens.

## 8. Adding without spoiling (after r1.5)

By r1.5 Home had got worse, one good reason at a time: a label over the pankti saying
what the button could say, so the wordmark, the label and the lines crowded each
other; a list of seven rows where one row and a row of chips had done; a question in a
box; the gold place name turned white to make way for the label. Each was checked by
itself, and nobody looked at the whole screen beside the first build.

1. **What is new goes into what is there.** A state goes on the chip, the card or the
   button that already stands for the thing. A new section is the last resort.
2. **No label where a control can say it.**
3. **One lead to a section.** One thing large, the rest beside it. The full list lives
   one step away.
4. **The whole screen, beside r1.1**, at phone size, day and night, before it goes live.
   If the older one is calmer, the new one is not done.
5. **Count what is on the screen.** More than before means something else has to go.

## 8b. Encouragement: one idea and one voice (27 December; drawn in a preview, not in the app)

Karam: "Idea is good, but needs refinement in terms of text content and overall cohesiveness, and catchiness and
coziness. Think about superhit how self help apps do it." Until his yes nothing of this is in the app.

**What the big ones do, and what is taken.** Headspace puts a warm feeling before everything, in plain words, with one
tap for the time of day. Finch has one living thing that grows and is never punished for a day away; but reviewers leave
it for its nudging. Duolingo found that a low bar keeps more people than a high one, that early days feel bigger than
late ones, and that a moment worth seeing on a few days beats a small one on all. Taken: one thing that grows, a low bar,
care on the first days, few moments. Left: countdowns, loss, coins, a mascot that misses you.

**The idea: a light for every day you read. It stays on.** One sentence explains all of it, the kindness too: a day away
puts out nothing. Everything is that one light, gold on dusk blue: one in Home's corner; seven at the end of a Bani,
today's coming on last; a month of them like windows in the evening; the raags of a Sehaj Paath, lit one after another;
on a page that comes once, all of them together. A day of rest is a low light, not a gap. A minute with any Bani, by eye
or by ear, lights the day. The lights stand for a day or a raag that was read, and for nothing else: never for
merit, and never beside a pankti as if they said something of it.

**The voice: someone at home who left the light on for you.**

1. *Welcome, don't report.* "Welcome back. Your lights stayed on.", not "Reading resumed after 4 days".
2. *One true thing, seen by a friend.* The Bani, the hour, the day of rest. Never general praise.
3. *Short enough to remember.* A headline of five words or so, one line under it, then silence.
4. *The next thing is always small, and never owed.* "Come and sit for a minute."
5. *Not a word of:* missed, lost, broken, behind, only, still haven't, don't forget, keep it up.
6. *Nothing about what Gurbani means or what reading it earns.* That is not the app's to say.
7. *One language to a sentence.* The app speaks English. Names of Banis, raags and Angs stand by themselves in Gurmukhi,
   never in the middle of an English line.

| Where | Words |
|---|---|
| End of the first Bani ever | Your first light. / It stays on, whatever tomorrow brings. |
| The second day | Two lights now. / They keep each other company. |
| Any day | Today's light is on. / 12 days now. |
| With a day of rest in it | A week of lights. / One day off, and that's part of it. |
| After days away | Welcome back. / Your lights stayed on. That's 20 this month. |
| Forty, once | Forty lights. / Look how bright it is in here. |
| A raag read, once | Siree Raag, lit from end to end. / Raag Maajh is next door. |
| A Sehaj Paath read, once | All 1430 Angs, and you were there for every one. |
| A reminder | Good morning. / Japji Sahib is ready when you are. |
| The one reminder after days away; then none | Your lights are still on. / Come and sit for a minute. No catching up. |

**Movement.** The seven lights look up one after another, and today's comes on: a second and a half, once. On a page
that comes once, dusk lifts a little as the lights rise into their places. Then everything is still.

## 9. Never

A gradient. A box around Gurbani. A control on top of a line you are reading.
Two ways to do one thing on one screen. A Bani name shortened or coined.
