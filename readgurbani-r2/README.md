# ReadGurbani r2

A design of the Gurbani reader from a blank page: https://karamofficial.github.io/readgurbani-r2/
What it looks like and why is in [DESIGN.md](DESIGN.md). This file is how it is put together.

## What it is made of

r2 has its own screens and runs on the live Gurbani reader's engine (`/gurbani-reader/js/`):
texts, recordings, word timings, Follow me, search, History and sync are the reader's own modules,
loaded from the reader at whatever build is live. A timing fix or a new engine build reaches r2 by itself.

| File | What it does |
|---|---|
| `index.html` | the page and its icons |
| `boot.js` | runs first: r2's own storage, the first copy of the reader's places, the light before first paint, and the import map |
| `app.css` | all of the look; colours and fonts at the top |
| `js/main.js` | start, links, resume |
| `js/reader.js`, `js/edge.js` | the page: taps, controls, the line at the margin |
| `js/home.js`, `js/granth.js` | Today, Find, the four places |
| `js/feed.js`, `feed.json` | Panktis: 2,501 Rahao panktis as `[ang, first line, last line, [meaning ids]]` |
| `js/kept.js` | Review, folders, what was read, Your line |
| `js/days.js` | the rules of the line of days, spares, goal, milestones |
| `js/finish.js`, `js/share.js`, `js/nudge.js` | the finish, the picture and offline Banis, reminders |
| `js/ui.js`, `js/sheets.js`, `js/nav.js`, `js/install.js` | r2's stand-ins for the reader's modules of the same name |
| `sw.js` | opening with no connection, and reminders |

**The import map.** `boot.js` reads the build from the reader's `config.js` and maps `gr/<name>` to that
build's modules. The reader's `ui`, `sheets`, `nav` and `install` are swapped for r2's own, which export what the
engine asks for (`showFloat`, `closeSheet`, `noteCtxSwitch`, `setCtxBack`). If a new build doesn't start here,
r2 goes back to the last build that did.

## What it never touches

- **Storage.** The two apps share an address, so `boot.js` renames every `gurbani-reader:` key to
  `readgurbani-r2:` and every database to `readgurbani-r2/…` before the engine loads. The reader's own keys are read
  (places on the first visit, and History, so reading in either counts toward the line) and never written.
- **The reader's files and worker.** r2's worker has only its own folder as scope and only its own caches, named
  `readgurbani-r2-…`. The 45 MB meaning search is the one thing shared: downloaded in one, it is there in both.
- **Signed in**, r2 uses the same account records as the reader, so places move in both. Signed out they are apart.
  It starts signed out.

The reader's worker clears every cache on this address when it is installed anew. r2's copy for no connection then
fills again the next time it is opened.

## Changing it

1. Edit. Raise the build in `boot.js` (`R2.build`), `index.html` (three places) and `sw.js` (`V`) together: files are
   cached under it.
2. Keep DESIGN.md in step.
3. To run it, serve this folder as `/readgurbani-r2/` beside a checkout of the reader as `/gurbani-reader/` on
   `localhost`, with the Checker as `/_gc/`.

If the reader's `ui`, `sheets`, `nav` or `install` starts exporting something new that its other modules import,
r2's file of that name needs it too; until then r2 stays on the last build that worked.

## Reminders

No server. While the app is alive a timer shows them. With it closed, only Chrome on Android with r2 installed wakes
the worker, at an hour Chrome picks. Brave turns that off. The calendar links always work. Exact reminders with the app closed would need
Web Push: a stored subscription for each phone and something that sends on time.
