# ReadGurbani

A redesign of the [Gurbani Reader](https://github.com/KaramOfficial/gurbani-reader),
at https://karamofficial.github.io/readgurbani/. The look and its rules are in
[DESIGN.md](DESIGN.md), written before the code; how it behaves is in [SPEC.md](SPEC.md), one rule to a line, each with its check. The reader itself is not
changed by anything here.

## Starting here

New to it? In this order: this page (how it is put together, how it is changed), [SPEC.md](SPEC.md) (what it does), [DESIGN.md](DESIGN.md) (how it looks), [HISTORY.md](HISTORY.md) before touching how History tells a hukam from Kirtan, and [FOLLOW.md](FOLLOW.md) before touching Follow me: its goals, what Paath,
a hukam and Kirtan are like, what is live, what is measured and off, and what is only an idea. All four are changed in the same commit as the code.

## It runs on the reader's own engine

There is no copy of the texts, word timings, audio code, Follow me, Search or
History in this folder. `index.html` reads the live reader's page for its
`reader-build` number and then loads the reader's modules at that number. So a
timing fix or a new text published in the reader is here at the next opening,
with nothing to do.

| Part | Where it comes from |
|---|---|
| texts, timings, audio, the stream, the camera, places, Paaths, folders, Review, Follow me, Search, History, sync | `/gurbani-reader/js/` (imported as `gr/…`) |
| screens, dock, sheets, gestures, type and colour | here, `js/` and `css/` (imported as `rg/…`) |

- **The import map** (made in `index.html`) points `gr/x.js` at the reader's
  module and swaps four of the reader's files for this app's own wherever the
  engine asks for them: `ui.js`, `sheets.js`, `nav.js`, `install.js`. Those
  four must keep exporting what the engine imports from them.
- **`<base href="/gurbani-reader/">`** lets the engine's relative addresses
  (`data/texts`, `meaning/`, `vendor/`) work. This app's own files are always
  written from the root: `/readgurbani/…`.
- **If the reader can't be read**, the last build number that worked is used.

## Its own storage

Both apps live on one address, so they would share one `localStorage`. The
guard at the top of `index.html` stores every `gurbani-reader:` key as
`readgurbani:`, and renames the engine's databases, so this app cannot
write the reader's places, Paaths, folders, Review, History or settings. It reads one
thing of the reader's: today's History, so a Bani read in the reader counts for the Nitnem here. The database of English meanings is the one thing shared: it is a
download, the same for both.

On the first visit the reader's places, Paaths, folders, Review, History and
settings are copied across once. After that the two go their own ways until
the same Google account is signed in on both, in Settings; then the reader's
own sync keeps them in step. Signing in or out here does not touch the reader.

**The daily goal** (DESIGN 5e). `js/goal.js` keeps the number and the counts, and nothing
about places; `js/goalsync.js` puts them, and what went by of the round under way, in the
account's own `progress/{uid}` document; `js/rounds.js` lays the rounds on the page. To the
engine there is one Bani. Without a goal none of it does anything. Check:
`tools/test-goal.mjs`, eight journeys: leaving and coming back, round after round, Next
and Previous, flicks, by ear, reaching the number, the day's edge, two devices.

**One Shabad from Search** (DESIGN 5f). `js/shabad-range.js` says which lines are one Shabad
(no page, no state); `js/shabad.js` cuts the page to them and puts every place back after.
Two small stand-ins, wired by the import map's scopes, let the reader's own files stay as
they are: `search-engine.js` (a result opens here) and `sync-store.js` (a look-up is not
told to the account). Check: `tools/test-shabad.mjs`, and `ONE=0.12 tools/monkey.mjs`.

**The other texts in Search** (SPEC 9.11, DESIGN 5n). Bhai Gurdas Ji's Vaaran and Kabitt Savaiye, the Dasam Granth, Bhai Nand Lal Ji and Ardas are
the reader's `data/texts`, from the Shabad OS database (MIT; `search/LICENSE-shabados.md`). `tools/works.mjs` packs them into three files, `search/vbg.json`,
`more.json` and `dg.json` (144, 131 and 1,041 KB as they travel); `js/worksworker.js` fetches them when Search is opened, keeps them (`rg-texts`), and makes the
matcher's index from the words itself; `js/works.js` puts what it finds among Search's own rows and opens it. The reader's search, its index
(gurbani-voice-search) and Follow me know nothing of them; the small search asks for them only with one Shabad open. **To look for a pankti from elsewhere** (as a Pramaan by hand does): `import("rg/works.js")`, then
`find(text)` for these texts and the reader's `searchPlaces(text)` for the Granth and the Banis. When the reader's texts change: `GR=… GS=… node tools/works.mjs`,
then stamp. Check: `tools/test-works.mjs`.

**The small search** (DESIGN 5g). `js/find.js` is the title bar as a field, the list and the
walk from match to match; `js/find-lines.js` gives the reader's own matcher an index of only
the lines that are open. All of the Granth goes through the reader's `searchPlaces`. Check:
`tools/test-find.mjs`, and `FIND=0.12 tools/monkey.mjs`.

Whole journeys, with the reader's real engine and this app's real modules in Node and no
browser: `tools/app.mjs` (what it needs is at its top) and `tools/test-lost.mjs`, which
walks the lost place of 26 December: read, leave, come back by the slide and by name,
an evening of other pages behind, long flicks with Undo and Redo. `tools/diff.mjs both <seed> 45 a:26` makes the
same moves in the Gurbani Reader and here and names every difference in place, Undo, page,
audio and Review; `tools/monkey.mjs <seed>` presses anything and looks at what must always
hold.

**Places from another device** (`js/arrive.js`, `today.js`). Whatever was
pressed to open a reading, the page opens on its pankti; until it is there a
wheel or a finger does not count as reading. A place that came by sync and was
not shown yet is never replaced by a scroll without "Go there" back to it. A
Bani has no place in the account, so it is taken from the newest sitting in
History, where its percentage comes from too. Checks: `synced` and `elsewhere`
in `tools/compare.html`.

The service worker caches nothing. The reader's worker clears every cache on
this address when it updates, so an offline cache here would not last.

## Screens

- **Home:** a row of panktis to swipe, or left to turn by itself: where each
  reading was left (the last six), then a personal hukam:
  a shabad from anywhere in Sri Guru Granth Sahib Ji. The button opens the one shown and says what it is. Under it your
  Nitnem, by the time of day and what is done (DESIGN 5a), the Sehaj Paaths with the pankti each stands at, Review, and the
  last seven days.
- **Library:** any Ang by dragging, with its raag named; the 31 raags; Banis;
  Dasam Granth, Bhai Gurdas Ji, Bhai Nand Lal Ji.
- **Search:** by words and by voice, the reader's own search, on a thread of its own (`js/words.js`, `js/searcher.js`), its index kept on the phone; and by number (`js/numbers.js`); beside it Bhai Gurdas Ji, the Dasam Granth, Bhai Nand Lal Ji and Ardas (`js/works.js`); the mic finds as he speaks (`js/listen.js`); what was searched for lately stands under the box, on every device (`js/finds.js`, `js/recent.js`; the account's field `rg_finds`).
- **Yours:** the daily goals, Review and folders, History (`js/yours.js`; its sheets, `js/goalsheet.js`, come when asked for).
- **The page:** tap for the controls, tap again and they go. Tap a word to
  hear it and add its pankti to Review. Double tap a word to play from it.
  While it plays, one tap plays from a word (and adds it to
  Review if it was already sung) and two play it slower and add it (DESIGN 6).
  Pinch for text size. The place in the header opens the way to another
  shabad or Ang. The bookmark opens the pankti large, with its meaning, to
  copy, share, save or make a Sehaj Paath's place. The pill's speed steps through
  the speeds; the full bar's opens Listening. Two taps on an empty spot are full
  screen.

- **Volume:** 0 to 200% as in VLC, in Settings under Listening
  (`js/volume.js`). To 100% it is the player's own volume. Above that the sound
  goes through a gain and a limiter: measured on a minute of Ang 26, 200% is 1.94
  times the level of 100% with nothing over the top. A single tapped word plays at
  the phone's volume.

Links: `?ang=12`, `?bani=japji`, either with `&line=3`.

## In the reader and not here

- The floating buttons on the page (speed, 5 seconds, follow, theme, font) and
  arranging them. They are in the pill, Listening and Settings.
- The built-in self-check page.

## Where it differs from the reader on purpose

- **One Bani into the next, by hand.** The engine keeps the place at the end of
  Japji Sahib when the reader scrolls on into Jaap Sahib, and then counts every
  rest there as a jump from it: Undo shows for no reason and lands on that one
  line each time. Here the place is handed to the Bani on the page (`handOn` in
  `js/ui.js`). The reader still does it (build t91). A fix there would be the same:
  hand the context over at rest in `takeReadingLine` (`engine.js`), and not call
  a hand scroll a jump.
- **Undo and Redo** are the engine's own, offered only after a real jump, one at
  a time when pressed fast, and never spent on the line already on the page.

- **Taps while it plays** (Karam, 26 Dec 2026): one tap on a word plays from it, two
  play it slower and add it to Review; in the reader those are two and three.
- **Night** has its own vishraam colours and accent (DESIGN 2a).
- **Small numbers** below the line are Gurmukhi, in the font's own letters.
- Everything in the reader's Menu is in Settings here, but for one line: the source
  of a folder's panktis, which the reader names and this app does not.

## Changing it

1. Change the files.
2. `node tools/stamp.mjs r1.56` raises the version and writes into `index.html` what is in each
   file, as its address. A file that didn't change keeps its address, so no phone fetches it again:
   `sw.js` keeps each version whole and opens the app from it (SPEC 10).
3. `node tools/check-engine.mjs <gurbani-reader checkout>` follows every import
   into the reader and back, and names anything missing. It is worth running
   after a change to the reader's exports too.
4. Open `tools/compare.html` in a browser once it is up (a copy in another folder
   will do) and press Compare: the same steps in the live reader and here, side
   by side: jumps, Undo and Redo, scrolling, one Bani into the next, taps, seek,
   Back to the line, opening again. Nothing may be red.
5. Open it at phone size before pushing.

**A look at a piece** (DESIGN 4c, "Looked at"): the tests see what is there and what it does, not where it stands. Before a
piece goes live it is looked at: `piece(element, width, size)` of `tools/look.mjs` gives an element of the app the tests run
(`tools/app.mjs`) with every rule of `css/app.css` written on it, `save()` keeps a few of them, and `python3 tools/look.py` makes a
picture of them with WeasyPrint. It lays out rows, wrapping and cuts as a phone does (both faults of 31 December show in it as they did
on the phone); it knows no `::before`, no motion, and an input's width differs. `tools/test-rows.mjs` goes over every screen for
text on one line that would push what is beside it.

The small numbers: `python3 tools/small-numbers.py <gurbani-reader checkout>` (fontTools)
writes `fonts/sub-*.woff2` from each font's own numbers.

Fonts: Noto Sans Gurmukhi (the default since r1.1), Anek, Sant Lipi, Mukta, Riyasti
and Likhti. Noto Sans and Mukta Mahee are in `fonts/` with their Open Font Licences;
the others are the reader's files. Legacy's letter is AnmolUniBani Heavy by Dr. Kulbir Singh
Thind, under the GNU General Public License, version 2: the file as he gave it out, and the licence, are in
`fonts/legacy/`; `tools/legacy-font.py` makes `fonts/AnmolUniBani-Heavy.woff2` from it and says what it changes. The reader's font id `noto` means Noto Sans here;
Anek is this app's own setting (`rg-own.anek`), since the reader keeps it for Advanced.

Colours and fonts follow the Learn Shudh Gurbani app (gursevak.com), read from
its App Store screenshots on 26 Dec 2026.

## On the account

The goals' fields, in the same document as the reader's places (js/goalsync.js):

```
rg_goals       {bani: [n, since, ts]}       the goals, n 0 for one that is stopped; the later
                                            change of each wins
rg_goal        {g:{bani,n,auto}|null, ts, m} the first of them, for a device from before r1.73,
                                            which knows one; what such a device writes has no m
rg_goal_d_<id> {day:{bani:rounds}}          what one device counted, of every Bani, a goal or not
rg_goal_ps     {bani: {d, c, r, at}}        what went by of each goal's round under way,
                                            and how many were counted before it
rg_goal_p      {bani, d, c, r, at}          the latest of those, for the same older devices
rg_days        {t, g}                       ticks for each day, since when a goal
                                            runs (days.js): two copies make one
rg_paaths      {id: {d, g, t, q}}           Sehaj Paaths completed or deleted; q: -1 its hukam is not asked for again, else when he said Not now
                                            (paaths.js): the later word wins
rg_hukams      {id: {k, i, t, h, p, b, x, u}}  hukams: the Shabad, when, the place's name, the Paath it followed; no spots
rg_kirtans     {id: {t, e, g, s: [{k, i, r, m, p}], n, h, x, u}}  Kirtan: from, to, the reading it was in, its Shabads (first line, refrain, how long, the panktis when few), n: a part of that reading
rg_finds       {c, q: {words: [t, on, said]}}  what was searched for, the later word on each; all said up to c is gone
```

## Follow me's versions

Karam, 29 December: "just like we're versioning the app, we should also version the follow me tech ... anytime we change something in follow me". The number stands in `js/follow-config.js`
(`FOLLOW_ME`), in Settings under About, and in every Follow me log. Every change to how Follow me listens, follows, scrolls or lights raises it, with a line here.

| Follow me | in | what changed |
| --- | --- | --- |
| 1 | r1.66, reader t107 | what he read with early on 28 December |
| 1.1 | r1.67, t109 | never far away without asking: a place costs more words the further it is |
| 1.2 | r1.72, t110 | the light stays with the voice; only what was read is dim; a pankti said again is found sooner; a tapped word is the place; a hand on the page stops the scrolling |
| 1.3 | r1.74, t111 | the page is let go only when a hand moves it away from the light |
| 1.4 | r1.82, t112 | goes on at his pace while nothing is heard, and runs to words that come again |
| 1.5 | r1.87, t115 | the pankti not yet read to its end stays on the screen |
| 1.6 | r1.97, t117 | a Bani read round after round is one text: no standing still near its end |
| 1.7 | r1.103, t118 | over the join of two rounds nothing goes dim, and the place is right |
| 1.8 | r1.105, t119 | a pankti that stands in several places: the first ahead |
| 1.9 | r1.106, t120 | read fast, it keeps his pace while the phone sends no words, and wakes a mic gone quiet in 4 s, not 40 |
| 1.10 | r1.108, t121 | a pankti that stands in several places: the closest, a little in favor of ahead |
| 1.11 | r1.109, t122 | Highlight on Word goes by the word heard, and waits when he pauses |
| 1.12 | r1.110, t123 | Kirtan: the whole Shabad is the place, a repeated pankti and the refrain are gone back to by itself, and it waits through the music |
| 1.13 | r1.112, t123 | iPhone and iPad: listens in Hindi there, the words turned into Gurmukhi; elsewhere as 1.12 |
| 1.14 | r1.114, t125 | One Shabad on the page (a hukam, a search result): Follow me stays in it, waits through mangals and Fateh, and goes back to its title and first panktis by itself; any other page as 1.13 |
| 1.15 | r1.116, t125 | Settings chooses what listens: Automatic (as 1.14), Phone, or TinyASR on the phone itself; the log says which |
| 1.16 | r1.118, t126 | Kirtan: the pankti he comes back to is held at the top while another is sung, and the page doesn't move for it; the place is found exactly as in 1.15 |
| 1.17 | r1.119, t127 | Kirtan: a refrain of two panktis, sung together time after time, is held whole, the one sung bright; everything else as in 1.16 |
| 1.18 | r1.121, t128 | Kirtan: the light waits through Jaap (Waheguru, Dhann Dhann Sri Guru Naanak Dev Ji and the like) and Fateh, where the Shabad itself doesn't have those words; everything else as in 1.17 |
| 1.19 | r1.122, t129 | One Shabad: with a pankti pinned by hand, that one is lit and waited for, and none is found beside it; without one, everything is as in 1.18 |
| 1.20 | r1.127, t130 | Under Settings or another sheet the page goes along with him, as without one, and a finger on a sheet, a pop-up or a bar never stops it |
| 1.21 | r1.128, t131 | The page rests by what was heard, as the dims do: the pankti not dimmed yet keeps its height, and a stop is a stop. The place, the light and the dims are as in 1.20, but for text that was taken in twice and could lose the place |
| 1.22 | r1.137, t132 | A hukam isn't taken for Kirtan: what it says again by its own pattern (its first panktis and its last ones twice at the most, its beginning once more after its end) says nothing of singing, one pankti again and again does, and Fateh speaks for a hukam. Fateh or Jaap said on one Shabad no longer takes the light on by itself. Paath, and Kirtan inside a longer text, as in 1.21 |
| 1.23 | r1.138, t133 | In a Sehaj Paath it follows on from Ang 1430 into Japji Sahib, as from one Bani into the next (SPEC 15.9). Everywhere else as in 1.22 |
| 1.24 | r1.139, t134 | A word held is heard from a few words before it, and it follows on from that word (SPEC 3.10). How it follows is as in 1.23 |
| 1.25 | r1.141, t136 | Kirtan's matching anew (FOLLOW.md): which part of the Shabad is sung, by its first word when only one part has it, by the next one or two when several do; a word they share moves nothing. The held pankti's part that is sung is bright. After Fateh or Jaap the light doesn't make up for the time. Of titles that begin alike, the closest. Paath and hukams as in 1.24 |
| 1.26 | r1.143, t137 | It says that it is sung also when that is known from the start, from the singing just before, or ended by Fateh. How it follows is as in 1.25 |
| 1.27 | r1.148, t140 | It says which Jaap is sung, and that and Fateh show over the pill. How it follows is as in 1.26: every log replays the same |
| 1.28 | r1.149, t141 | A Pramaan is found by ear and shows over the pill, while a Shabad alone on the page is sung. How it follows is as in 1.27: every log replays the same |
| 1.29 | r1.157, t145 | Pause prompt: paused more than 2 s on a pankti in Follow mode, the next pankti's audio plays once (with the mic hushed), skipped in fast flow, Kirtan, Fateh/Jaap, hand-off or mic down. Switch in Settings under Follow me (on to begin with). How it follows is as in 1.28: every log replays the same |
| 1.30 | r1.158, t146 | Repeated panktis while already following: identical copies inside the active text are pooled and resolved to the closest copy (or the one scrolled onto the screen), so a repeated refrain heard after noise or silence is offered, followed or caught up to instead of stalling on split probability; continuing from another copy settles onto it within two words |
| 1.31 | r1.159, t147 | Pause prompt waits while he is still speaking the same pankti: resets on every speech result (including interim revisions) and on `speechstart`/`speechend`, adds time for remaining words of the current pankti at his pace and for open interim utterances, and tightens when a phrase finalizes. How it follows is as in 1.30 |
| 1.32 | r1.160, t148 | Reverted Follow me to 1.21 (r1.128, t131): removes 1.22–1.31 changes (pause prompt, repeated-pankti pooling while following, Pramaans by ear, Fateh/Jaap over the pill, Kirtan rewrite, hold-word preview, hukam-vs-Kirtan count). Non-Follow-me features (Review, History, Folders, Sehaj Paath Sampooran, Pramaans by hand) unchanged |
| 1.33 | r1.161, t149 | Opt-in pause prompt (off to begin with): driven by confirmation head movement (`fm:head`) and transcribed words (`fm:words`), with custom wait settings (`Auto`, `1.5 s`, `2 s`, `3 s`, `5 s`). `Auto` adapts to the reader's live word speed measured from confirmed lines read so far, `Stayer` pace, and transcribed word rate. Matching, light and scroll are unchanged from 1.21 |
| 1.34 | r1.162, t150 | Pause prompt fixes: removes `flow > 0.25` block so fast readers (4–5 wps) get cues when paused, re-arms cleanly across brief `mic.wake` restarts, ignores low-confidence background noise (`sure < 0.5` or `waiting`) and caps interim deferral at `1.5 s` past the head deadline, and seeds from `fmHeadState()` if turned on mid-session |

## Longer notes

What some files say at length, kept here so that the app itself stays light (SPEC 10.7).

- `js/ui.js`, a far move by hand is a jump (the reader's SPEC 5.5): the place goes along at once, the pankti left behind is on Undo, and Undo and Redo are called up. Out of one Bani into another the two are walked
  here, since each Bani has a place of its own.
- `js/ui.js`, the voice moves the ink: while the page follows the audio, the panktis around the one being sung step back (CSS, `body.sung`), or those before it (`.sung-read`); a hand on the page brings them all
  forward. Until it is chosen: what has been sung.
- `js/ui.js`, `.fm-here`: the pankti the voice is at while the page follows it, the one before still until the first word of it is sung; in Follow me the one a word was last heard in: the panktis before it have been
  read (SPEC 13.5 of the reader). The light can be on in the next one by then.
- `js/shabad-range.js`: What one Shabad is, from the lines alone (DESIGN 5f). F: the lines around it as { key, idx, text, hdr }, in reading order; at: which of them was searched for. Returns [first, last] in F. - A Shabad runs from its title to the next title. Where the next one has no title of its own, it ends at its double number (॥੪॥੩॥). - In a Vaar, Sukhmani Sahib and wherever saloks lead up to a pauri, astpadi or chhant, those saloks and that pauri are read as one. - Saloks that stand by themselves (Kabir Ji, Farid Ji, Guru Tegh Bahadur Ji), and what is longer than a hundred panktis under one title (Japji Sahib, Anand Sahib), are taken a salok or a pauri at a time. cut: { start, end } where F stops before the Granth or the Bani does.
- `js/shabad.js`: One Shabad on the page, opened from Search or as a personal hukam (DESIGN 5f). It is the reading page itself with everything around the Shabad taken out: the stream's own sections, cut to the lines that belong. The engine still counts every line of an Ang, so the ones taken out are answered for by two posts, one far above the screen and one far below. Nothing here is a place: what the reading it borrows (Default, or a Bani) stood at is put back when the page is left, or at the next opening if the app was closed on it. - Its lines are given to the reader as `stream.only` (from r1.114): all the text there is, for the page's growing, the audio's end and Follow me, which is told by `fm:text` when the page takes another.
- `js/days.js`: What a day holds beside its sittings (SPEC 13): which Banis were read that day, as far as History alone can't say it, and for a goal since when it runs and how many it asked for. t: {day: {bani: [v, when]}} v: 1 ticked by hand, -1 taken back, 2 read to its end here, 0 none of these (an Undo) g: {bani: {s: [day, when], n: {day: [times, when]}}} since when; from which day how many times Every entry says when it was written and the later one wins, so any two devices end up with the same, whichever wrote first. A day is named by the date it began on; it begins at 2 in the morning. Nothing here is ever worked out from, or changes, a sitting or a place.
- `js/data-keep.js`: What is open on the page is known for as long as it is open. The reader's data.js keeps the forty Angs and Banis loaded last; here Home and History load some too, and forty files later the open one was forgotten (Karam, 27 December, Jaap Sahib: "it jumped back to where I had paused"). So the engine and this app ask here (index.html's import map), and the page itself answers for what stands on it. A folder is built anew when it changes, so it is left to the reader.
- `js/bhog.js`, fetched with ends.js: a Sehaj Paath's end (SPEC 15.8 to 15.10). It tells the reader's page what Ang 1430 goes on into (`stream.onto`, the reader's t133; asked by the page, the voice and Follow me, so "the next Ang" means what it did everywhere else), marks the Paath, and keeps its place there. `handOn` in ui.js says "bhog" when the reading crosses over.
- `js/hukams.js`, fetched with ends.js: hukams in History (SPEC 17). It hears of one from Follow me's `fm:at`, `fm:aside` and `fm:sings`, keeps it in
  `rg-hukams` (on the account `rg_hukams`), and hands its rows to histday.js. Where a hukam was stays in `rg-hukam-where`, on the phone alone, as a Bhog heard here in `rg-bhogs`
  and when a question was shown in `rg-asked`. The answer to it is `q` on the Paath (`rg-paaths`). `rg-looked` is what bhog.js has looked back over. The notification is shown by `sw.js`, which leaves what was pressed on it in the cache `rg-kept`.
- `js/over.js`, fetched when Pramaans by hand (`js/pramaans.js`) are shown: shows Pramaans chosen by hand over the pill (`choose`; SPEC 3.12e to 3.12g, DESIGN 5q). No longer loaded by Follow me (reverted in Follow me 1.32 / r1.160, t148).
- `js/cue.js`, fetched only when "Play next pankti on pause" is enabled in Settings (off to begin with; SPEC 3.14, DESIGN 5c, FOLLOW.md). Hears `fm:head` (confirmation head movement), `fm:words` (transcribed words signal with `sure`), and seeds from `fmHeadState()` from the reader's t149/t150; estimates live word speed from confirmed lines read so far, `Stayer`'s `pace`, and transcribed words rate (`createSpeedTracker`), and waits either `Auto` (`1.4 s` to `4 s` based on speed) or a custom wait (`1.5 s`, `2 s`, `3 s`, `5 s`) plus mid-pankti allowance and capped interim grace before playing the next playable pankti once through `sayLine` (mic hushed, place and main player untouched, `.fm-cue` wash while playing). Works at fast reading speeds (`flow > 0.25`), survives brief `mic.wake` restarts, ignores low-confidence noise, and defers audio warming by `800 ms`. Logs `cue.play` / `cue.end` / `cue.skip`. Check: `tools/test-cue.mjs`.
- `js/roll.js`, fetched with ends.js: the page going on at his own speed (SPEC 3.13, DESIGN 5w). `settled(rests)` decides when to offer it, `recent(rests, 100)` measures reading speed over the last 100 words of the current continuous hand-reading stretch (used for offering and starting), `frame` is the glide, `learn` adjusts speed from a drag against up to the last 100 words (floor 15, after 3 s), `keepAlive` plays an inaudible `20 kHz` `-66 dBFS` WAV loop so Chromium keeps the tab unthrottled while locked with live `MediaSession` lock-screen metadata (paurhi opening pankti in title, current pankti scrolling in artist, and a native per-paurhi progress bar via `setPositionState` that resets at each paurhi, updating down to 250 ms at 3+ wps), `wake` catches up by elapsed time on unlock after the screen was locked (up to 15 min), and when notification permission is granted `pushNote` also updates a quiet `rg-roll` lock-screen notification (handled in `sw.js`, paurhi-aware dynamic spacing `2.0–3.5 s`: never misses a paurhi start, skips paurhi ends, spaces long paurhis evenly, plus `"Refresh"` and `"Stop scrolling"` buttons) in Option B layout (numbered `↑ prev` / `▶ current` / `↓ next` paurhi opening panktis with rules + 10-step `▰`/`▱` progress bar resetting each paurhi). Once a second it does what a rest after a scroll does (`rolled` in ui.js, `still` in today.js), so nothing else has to know of it. Body class `rolling`. Check: `tools/test-roll.mjs [offer|none|roll|speed|end|shabad|recent|lock]`.
- `js/tie.js`, fetched with ends.js: a dandi never begins a row (SPEC 7.7). One rule on what is put on the screen, outside the reading page. What stands on Home before it comes is tied in screens.js (`TIE`). Check: `tools/test-tie.mjs`.
- `js/pramaans.js`, fetched when the small search is opened on one Shabad, or for a Shabad that has some (pin.js looks): Pramaans by hand (SPEC 3.12e to 3.12g, DESIGN 5q). It gives find.js its rows' + and check, and hands over.js those of the Shabad on the page (`choose`). Check: `tools/test-pramaan-hand.mjs`.
- `js/kirtans.js`, fetched after it: Kirtan in History (SPEC 18). It hears `fm:sings`, `fm:at` and `fm:refrain`, keeps what it noted in `rg-kirtans` and what is being sorted out in `rg-sung`, so a page
  put away in the middle of it loses nothing. `js/around.js` decides what a hukam, a Kirtan or a sung part of a reading is, for all of History; how: HISTORY.md. `histday.js` takes both kinds of notes the same way (`withNotes`); a reading's details are `js/reading.js`, fetched when one is opened
- `js/ends.js`: The end of a Bani without a goal, once it is complete: the goal's own line under its last pankti (DESIGN 5a). When a Bani is complete is today.js (`sees`, by hand) and goal.js (`complete`, by hand, by ear and with Follow me).
- `js/paathsheet.js`: A Sehaj Paath's sheets, loaded when one is asked for.
- `js/paaths.js`: Sehaj Paaths: which are under way, which are complete, which are deleted (DESIGN 5l, SPEC 15). The reader's own list and places stay as they are, since the Gurbani Reader on the same account shows them too: what is said here lies over them, on this device and in a field of its own on the account (goalsync.js). rg-paaths {id: {d: completed when, g: deleted when, t: said when}} 0 is no; the later word on a Paath wins
- `js/iphone.js`, `js/hindi.js`: Listening on an iPhone or iPad (SPEC 3.7). `iphone.js` puts a class of its own where the engine looks for the browser's speech recognition (`fmListenWith`, `window.SpeechRecognition`), so the reader's Follow me and `listen.js` are as they are everywhere else; `main.js` loads it only there, or with `?ear=hindi`. `hindi.js` is the spelling, by rule. WebKit's own source says how it refuses (SpeechRecognitionPermissionManager.cpp: "service-not-allowed" for a language it hasn't) and how it sends words (WebSpeechRecognizerTask.mm: the whole phrase each time). Check: `tools/test-iphone.mjs`, on a made-up iPhone; never tried on a real one when it was written.
- `js/ear.js`: What listens (SPEC 3.8): its row in Settings, its line in Follow me's log, and TinyASR for who chose it. Fetched with `listen.js`, after the first screen.
- `js/review.js`: Review in sets of twenty, Learned, Hard, the menu, and the rows of every folder (SPEC 14.10 to 14.16). `now()` says which panktis the page has, and folders.js builds the folder from those alone; so the reader's engine reads, plays and keeps the place in it as in any folder. ui.js calls `folder.dress` for the rows. The set is on the phone (`rg-review`: order, ids, when it was begun, how it was laid out last); what is learned or hard is on the saved panktis. Check: `tools/test-review.mjs [sets|undated|learned|hard|words|menu|tick|beside|count]`.
- `js/folders.js`: Review and folders from what is kept of them (SPEC 14.9). The reader lays a folder end to end as one item (its `buildFav`), for which every Ang behind it had to come in; `data-keep.js`, which stands in for the reader's `data.js`, hands anything asked for as `f:` to this file, which gives `buildFav` stand-ins for those Angs with only the saved lines in them. Kept in IndexedDB `rg-folders`, one record an Ang. The engine, the player and sync see the same item as ever. Check: `tools/test-folders.mjs`, against `buildFav` on whole Angs. `at()` gives a preview the one pankti a folder was left at, from at most its own Ang; a preview never waits for `ready()` while that can be had.
- `js/pin.js`: what is pinned at the top of the page (DESIGN 5q): Kirtan's refrain (SPEC 3.9) and what he pins himself (3.9c), loaded by `ear.js` when Follow me begins and by `shabad.js` when one Shabad stands. His own are kept in `rg-pins`, by the Shabad's first line, and given to the reader's Follow me as `stream.pins`; the small pins stand beside the text, not in it, so nothing that counts or measures words meets them. The reader's `fm:refrain` says which pankti and whether it is being sung; this copies that pankti as it stands on the page, with whatever is lit in it, and shows the copy only while the pankti itself is out of sight. Its few rules of style are in it, for app.css is at its limit.
- `js/tiny.js`, `js/tinyworker.js`: Listening with TinyASR, only for who chose it: `ear.js` loads the first when it is chosen, pressed in Settings or on this device. It stands where the engine looks for the browser's speech recognition, as `iphone.js` does, and gives that place back when it can't go on. The second is its thread: it fetches the four files of `tiny/`, keeps them (IndexedDB `rg-tiny`; a cache would be cleared by the reader's worker), and runs the engine. `tiny/README.md` says whose the files are, their licences, and how to change the model. Check: `tools/test-tiny.mjs`, with the real engine and model on Bhagat Jaswant Singh Ji's recording, and a made-up microphone; never tried on a phone when it was written.
- `js/follow-config.js`: Which follower Follow me uses here: the reader's own newest one (its §13.3, "What a move costs"), a step ahead of the reader itself, which stays on the one before until Karam says so. ?follower=3 tries that one for one visit. Only gr/followme.js sees this in place of the reader's config.js (the import map's scopes, index.html); there the new ones are on for the reader's own address alone.
- `js/volume.js`: Volume, 0 to 200%, the way VLC does it. Up to 100% it is the player's own. A browser won't go past that, so the first time it is asked to, the sound is led through a gain and a limiter that holds the peaks, and stays there until the app is opened again. The recordings are this site's or from memory, so the browser lets them through; the outside copy is asked for with permission.
- `js/meanings.js`: The English meaning of one pankti, for the pankti sheet. The translations are the reader's own (its Search by meaning, SPEC §7.14): 500 panktis a file, fetched only when a pankti is opened. meaning-map.json says which file holds which Ang or Bani; if the reader's set is ever rebuilt with another count, the map no longer fits and no meaning is shown, never a wrong one.
- `js/arrive.js`: A place that came from another device, and the page that must open on it (Karam, 26 December: a Sehaj Paath read on the phone opened on the laptop where its page stood, and the next scroll saved that over the place). 1. Whatever opened a reading, the page opens on its pankti. 2. A place not shown here yet is never replaced by a scroll without a way back to it.
- `js/keep.js`: What is on the page is known while it stands there (data-keep.js). The audio's own Bani or Ang may stand elsewhere: when the reader has let it go, it is asked for again here. (Karam, 26 December: Japji Sahib, "Active line not updated".)
- `js/follow-stream.js`: The page as Follow me sees it: the reader's own stream, told to the rounds first (rounds.js). The light runs a word or two ahead of what was heard, so it is the first over a round's end: the next round has to be the real one before it is lit. Only gr/followme.js gets this in place of the reader's stream.js (the import map's scopes, index.html).
- `js/nav.js`: Back (the phone's own, or a browser's). Stands in for the reader's nav.js with the same exports, for an app that has a Home: Home ← a tab · Home ← the reading page ← another reading ← a sheet One stack, newest last; the browser's history holds one entry of ours while there is something to go back to, so Back on Home leaves the app.
- `js/data-keep.js`, a Vaar's number: the reader's files cut a long Vaar in two or three, so the 41 Vaaran are 52 files, and its title counts files: Vaar 28 stood as "੩੬". Here a title says the Vaar's own number.
- `js/shabad.js`, a pauri of the other texts: the rules are the Shabad's own (`shabad-range.js`), with ।੧। read as ॥੧॥. In Bhai Gurdas Ji's Vaaran and Kabitt Savaiye every number ends a pauri, heading or none. A page of the Dasam Granth goes on into the next, as an Ang does.
- `js/today.js`, a few of its measures: a Bani read on another device: its place comes from the newest sitting, when it is later than the place kept here; a few panktis' glance is no reading. What History lets go: stretches quicker than 1.2 seconds a pankti; by hand the page is also followed as it moves, up to three panktis a second. Heard with the screen off: if the audio moved on by as much as the time that passed, without a jump, all of that was heard.
- `js/fold.js`, fetched last of all: older History (SPEC 13.13). `rg-fold-2026-12` holds `{g: {reading: [its name, "begin act long items;…"]}, x}`; begin (from the month's first moment, UTC), act and long are thousandths of a
  second to the base 36; items is `a671*17.1b` for Angs read whole (671 of 43 panktis, 672 of 47), `bjapji'ap'0-c@c` for a part. `x` holds what was taken out, and when. `unfold()` gives a sitting again, so nothing in History has a
  second way of adding up; `histday.js` asks for older ones through `withOlder`, as many days back as it shows. It sets the reader's `HIST.KEEP` aside and takes sittings out with `dropSessions` (reader t139), which leaves no trace on the account.
- `js/histday.js`, how much of a pankti goes in a row: a word is measured once for its font and the widths are added up from the front, as far as the row goes; all is read first, then all is written.
- `js/front.js`: What an opening shows first is here already (SPEC 10.7). Home shows one pankti of each reading, and had every one of those Banis and Angs loaded for it: eleven texts, Sukhmani Sahib among them, before the first of them was read (since r1.1). So the panktis themselves are kept, and what is not on the screen waits until the app stands.
- `js/ui.js`, taps: taps (§7.2, §12.9, §13.11): the reader's, but for one case While the audio plays and the page follows it, each does its work one tap sooner (Karam, 26 Dec): one tap on a word plays from it at once, two play it slower and put it in Review. The second tap is on the same word, so it leaves no second place behind. A verse marker nobody sings, a tap beside the words, and every tap while paused, by hand or in Follow me are as in the reader.
- `js/ui.js`, one Bani into the next: one Bani runs on into the next The Nitnem Banis are one long page. Heard, the place moves from Bani to Bani by itself; read by hand or with Follow me, the engine leaves it at the end of the first one. So it is handed on here: the Bani left behind stands at its end, and the one on the page is the one being read.
- `js/ui.js`, fonts: the fonts to choose from (Karam, r1.37). The reader's "noto" is Noto Sans here, Learn Shudh Gurbani's letter; the reader keeps Anek for its Advanced mode and has no Legacy, so these two are this app's own choice (own.anek, own.akhar), with "noto" underneath. The theme Legacy begins in its own letter and keeps what is picked in it apart (own.inLegacy)
- `js/shabad.js`, a hukam: a personal hukam before it is opened: where the whole of it begins, and its first pankti. A Shabad begins at its title; only in a Vaar, where saloks lead up to a pauri, can that be on the Ang before, or the pauri on the one after. One pankti alone is the heading of what follows (a Vaar's tune, whose Bani comes next), and no hukam
- `js/today.js`, what comes first: what comes first, and why The Banis come in their parts of the day. First the part it is now, unless a Bani of another part is half read; then what is still open from earlier. What is ahead waits for its hour (Karam, 28 December: Rehraas Sahib from 4): until then the Banis begun today and the goals still to be read, the one read last first, then none. now: open and in its time more: begun, and goals later: open, waiting
- `js/goal.js`: The daily goals (DESIGN 5e): which Banis, how many a day each, what was counted. Only that. From r1.112 it counts every Bani, and says which days were a goal's (`aimed`: the number asked for is kept by day, 0 from the day after a goal is stopped) and, on the others, how many times a Bani was read (`timesRead`, DESIGN 5a). Where the reader is in a Bani is the reader's own saved place, and the rounds on the page are rounds.js. today.js says what went by (by hand, with Follow me, by ear), and a round is counted here once, as he goes on into the next or comes to its end, however he got there. (With no rounds on the page, the goal reached or one Shabad open, an end is no round: there one more is counted where four fifths went by.) Until r1.72 there was one goal at a time; each Bani had its own counts, numbers and start already (days.js), so now several run at once.
- `js/switch.js`: From one reading to another: until the page has arrived there, what it still shows belongs to the reading before. The engine names the new reading first and moves the page after, and between the two History would put the old page's pankti in the new reading, and a scroll just made could become its place. (Karam, 26 December: a Sehaj Paath read at Ang 1377 "stopped" at Ang 48, where his other one stood.) Loaded before the engine, so it hears of the change first. popup-open is the engine's own word for "not being read now".
- `js/rounds.js`: The rounds of a daily goal on the page (DESIGN 5e): those of the goal being read. To the reader's engine there is one Bani on the page, as ever. The rounds before and after it are copies, and the one under the reading line is the real one: crossing over only changes which piece of the page the engine's section stands for. While rounds are left the Bani stands after itself in the reader's Nitnem order. Loaded before the engine: when the voice or Follow me goes from the end to the beginning, the next round has to be the real one before the engine moves the page.
- `js/latest.js`: The latest version, safely: all of it is fetched first, and only then is the page opened again on it. If a file does not come, the version that runs stays. (Karam, 27 December: "Its not even loading now when I clicked get latest".) What the new page will ask for is read from its own list, and from what the reader's files ask for in turn. The worker (sw.js) does this where there is one, and fetches only what changed; the rest of this file is for a browser without it.

- `js/ui.js`: the theme: one for the whole app (DESIGN 2) Gursevak, Legacy, Sepia, each light and dark, and Night in three levels. The reader next door knows day, night and neither: Dark and Sepia (1 light, 2 dark) are kept beside them, and Legacy beside Light or Dark.
- `js/today.js`: how far, and what is complete where the end was not seen here (DESIGN 5a): in the reader on the same phone, or before r1.113. A sitting belongs to the day that holds most of it. Gaps up to a tenth of the Bani (40 panktis at most) are closed
- `js/ui.js`: one button, wherever it stands, and nothing else comes up (Karam, r1.7): each press is the next look, a theme's light, its dark, then the next theme, and round again. The sign says which theme is on, the dots under it which step.
- `js/today.js`: a Bani's end (SPEC 13.3): the page rests with the whole last pankti well above the lower edge, having come there by reading on. ends: {bani: the pankti at the reading line then}, until it is begun again: once for each time
- `js/ui.js`: The pankti being read, lit: the saved place itself, wherever it is on the page. A scroll by hand puts the light out and any touch brings it back. It is this app's own: the reader's hangs on a choice about the voice.
- `js/ui.js`: one press, one move: the engine's own Undo and Redo, one after the other when pressed fast, and a step that would land where the reader already stands is passed over, so a press is never spent on the same line
- `js/rounds.js`: which rounds, and their numbers (DESIGN 5e, SPEC 8.1, 8.2): the real one is the count and one more, or, once counted, the count. A count changed elsewhere reaches the page once none of its numbers can be seen.
- `js/ui.js`: asked of the way the press came, not of where its target is now: a button that draws itself again as it is pressed (the theme) has thrown the pressed icon away by then, and that was taken for a tap on the page
