# ReadGurbani

A redesign of the [Gurbani Reader](https://github.com/KaramOfficial/gurbani-reader),
at https://karamofficial.github.io/readgurbani/. The look and its rules are in
[DESIGN.md](DESIGN.md), written before the code. The reader itself is not
changed by anything here.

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
`readgurbani:`, and renames the engine's databases, so this app can neither
read nor write the reader's places, Paaths, folders, Review, History or
settings. The database of English meanings is the one thing shared: it is a
download, the same for both.

On the first visit the reader's places, Paaths, folders, Review, History and
settings are copied across once. After that the two go their own ways until
the same Google account is signed in on both, in Settings; then the reader's
own sync keeps them in step. Signing in or out here does not touch the reader.

The service worker caches nothing. The reader's worker clears every cache on
this address when it updates, so an offline cache here would not last.

## Screens

- **Home:** a row of panktis to swipe, or left to turn by itself: where each
  reading was left (the last six), then one from anywhere in Sri Guru Granth
  Sahib Ji, new each time round. Continue opens the one shown. Under it today's
  Nitnem with what is already done (from History), the Sehaj Paaths, Review, and the
  last seven days.
- **Library:** any Ang by dragging, with its raag named; the 31 raags; Banis;
  Dasam Granth, Bhai Gurdas Ji, Bhai Nand Lal Ji.
- **Search:** by words, by voice, by meaning. The reader's own search.
- **Yours:** Review, folders, History.
- **The page:** tap for the controls, tap again and they go. Tap a word to
  hear it and add its pankti to Review. Double tap a word to play from it.
  Pinch for text size. The place in the header opens the way to another
  shabad or Ang. The bookmark opens the pankti large, with its meaning, to
  copy, share, save or make a Sehaj Paath's place. The speed opens Listening.

Links: `?ang=12`, `?bani=japji`, either with `&line=3`.

## In the reader and not here

- The floating buttons on the page (speed, 5 seconds, follow, theme, font) and
  arranging them. They are in the Listening and Aa sheets.
- The built-in self-check page.

## Changing it

1. Change the files.
2. Raise the version (`r1.1`) in `index.html`: the `readgurbani:` comment, `V`,
   and the stylesheet's `?v=`.
3. `node tools/check-engine.mjs <gurbani-reader checkout>` follows every import
   into the reader and back, and names anything missing. It is worth running
   after a change to the reader's exports too.
4. Open it at phone size before pushing.

Fonts: Noto Sans Gurmukhi (the default since r1.1), Noto Serif Gurmukhi and Mukta
Mahee are in `fonts/` with their Open Font Licences; every other font is the
reader's. The reader's font id `noto` means Noto Sans here; Noto Serif is this
app's own setting (`rg-own.serif`).

Colours and fonts follow the Learn Shudh Gurbani app (gursevak.com), read from
its App Store screenshots on 26 Dec 2026.
