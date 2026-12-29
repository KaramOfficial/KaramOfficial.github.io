# ReadGurbani: how it behaves

The rules of what this app has of its own. Everything else (the engine: texts, audio, places, the
camera, History, Follow me, sync) follows the [Gurbani Reader's SPEC](https://github.com/KaramOfficial/gurbani-reader/blob/main/SPEC.md),
written here as R and its number. How things look is in [DESIGN.md](DESIGN.md).

A change to what the app does changes its rule here in the same commit. `[name]` is the check in `tools/`
that holds a rule; those marked * run before every build goes live, and a build that fails one doesn't go.

## 1. Always

1.1 It starts with no script error, new or with what was saved, and again after an update. [smoke*]
1.2 Every module asked for is there, one version throughout, no name used that doesn't exist. [check-files*, lint*, check-engine*]
1.3 Play starts and stops the voice from the pill, the full bar, Home's mini player, a word and the phone's media card. [smoke*]
1.4 **A press does its own work and nothing after it.** It is never also a tap on the page under it, even when
the button draws itself again while it is pressed. The tap that folds the small search's list, or puts its keyboard away, does nothing else. [buttons*, polish*]
1.5 A saved place changes only by reading, playing or a jump (R 5). Leaving for Home, a sheet, a theme, a size or a layout doesn't move it. [test-places, smoke*]
1.6 Everything that can be pressed shows it while it is pressed (DESIGN 4b). [polish*]
1.7 A sheet over the page holds the page still; a switch or a tick changes only what it is for: rows keep their place sideways, the keys keep theirs. [polish*]
1.8 A press on a message's Undo works once, however fast it is pressed again. [polish*]

## 2. The bars and the pill (R 7.1, 7.2, 7.4)

2.1 By hand: the title bar and the pill. While the voice plays: the pill only.
2.2 They come up with a tap on an empty spot or on a word by hand, on opening the page, when a sheet closes and when the voice stops.
2.3 They go with the same tap, a scroll by hand, or, while the voice plays, 4.5 s after the last press (7 s with the full bar). Nothing else puts them away.
2.4 The theme button, in the title bar and at the same corner of every other screen: the next look at once, in this order: Gursevak light, dark, Legacy light, dark, Sepia light, dark, Night dim, medium, bright, and round again. The bars stay for as long as it is pressed on; the page and the place don't move. [test-themes*, buttons*]
2.5 No button of the pill, the full bar or the title bar puts the bars away but Search and Back. [buttons*]
2.6 From 320 px up, every button inside the pill, 44 px or more, none over another. [pill*]
2.7 The full bar comes with the arrow and goes with the bars. The speed in the pill steps to the next; in the full bar it opens Listening.
2.8 The row over the pill (Undo, Redo, Back to the line, See in…) goes to a second line before it leaves the screen. [pill*]
2.9 The strip under the phone's clock has the colour of what it stands on: the title bar's while that is there, the page's when it isn't, also while the voice plays with only the pill up. [polish*]

## 3. Follow me (R 13)

3.1 A tap on the mic opens it into the yellow "Following ×"; a tap on that stops it. The word says what it is doing: Listening, Following, Paused while the voice plays, Offline. [test-followme]
3.2 The pill has one size in every state and Play one shape, the round button, 48 px (44 under 350). Its buttons stand evenly, and Pause is under the finger that pressed Play. With Follow me on nothing moves as the voice starts or stops. In the full bar it takes the places of the mic and Previous, and Play stays in the middle. No word but "Reconnecting" is cut. [pill*]
3.3 The bars come up when it starts. Put away after that, they stay away while it goes from finding to following. [test-followme]
3.3a A pankti steps back once a word after it is heard, not when the light goes on: the one he may still be in stays clear, and one he goes back to comes clear at once (Karam, 28 December: "dimming the last pankti sometimes even though I am there"). Everything after it is clear, over an Ang's end and in a folder too. While the recitation plays it is as in 5.1. [test-lights, test-fm-hand]
3.3b Settings has its own two lines, under Follow me: Highlight Off, Pankti or Word (off to begin with), and Dim Off, Read or Others (what is read to begin with; Karam, 28 December: "no highlights and dim ... the one that has been read"). A reader who chose, or whose choice was saved, keeps it. Pankti is lit on the same ground as 5.3. With both off nothing shows the place, and it says so. The recitation has the same two for itself (5.4). [test-lights, test-fm-hand]
3.3c A finger that scrolls away from the light takes the page at once: it stays where the hand leaves it, Follow me goes on listening and keeps its place, and "Back to the line" is there until it is pressed, a word is tapped, he is heard reading where he went, or the light is back where the page holds it. The page is looked at, not the finger (Karam, 28 December: "as long as I don't touch and manually scroll away, like recenter doesn't make any sense"): a tap, a resting or slipping finger, a nudge of less than a row, the bars, a swipe from the screen's edge, and a scroll before he is found take nothing. While the recitation plays, the reader's own rule stays (R 6.3): the page waits while the hand moves it and comes back after 1.2 s if the pankti is still on the screen. [test-fm-hand]
3.3d Where Settings light the pankti or nothing, no word in it looks different for being the one he is at, a vishraam's color included; the same for the word sung last, once the voice has stopped (Karam, 28 December). [test-lights]
3.3e A tap on a word, which plays it and marks it in Review, also makes it the place, as if it was the last word said: the light goes there and waits, and he reads on from it, or says it again first. [test-fm-hand]
3.3f While he reads on at the same pace the page goes on too, though the phone hears nothing for some seconds or the mic starts again; how far depends on what such silences have been with him. When words come again a few panktis on, the page runs there in about a second, it doesn't jump. In a real stop it eases off and stands within some two panktis (Karam, 28 December: "getting stuck and then jumping 2-3 lines forward ... even though you already know the pace"). The reader's SPEC 13.3, from its build t112. [test-followme]
3.3g A tap anywhere on the page shows the pankti he is at, on the ground of 5.3, for some two seconds, whatever is chosen for Follow me's Highlight; then it fades. It brings the controls or puts them away as ever. On a word (or within 9 px of one) it does 3.3e, and the pankti shown is that word's; between panktis, beside the words and in the margins it only shows. (Karam, 28 December: "single tap should, just like normal reading mode, I tap the screen and the active line pops up".) [test-fm-hand]
3.3h While Settings, another sheet or another screen lies over the page, Follow me goes on listening and the page holds still; when it closes, the page glides to where he is. (Karam, 28 December: "the screen moving behind the settings, it just feels a little off".) [test-fm-hand]
3.3i The Follow me log keeps over an hour of reading (Karam's Sehaj Paath of 28 December had outrun it in 23 minutes), and what Send gives is as before. The reader's SPEC 13.10, from its build t114. [test-followme]
3.3j The pankti he is in, not dimmed yet, stays in view with a little room over it until a word after it is heard, also where a title or an Ang's end comes next. The page waits for it and glides on, gently; only when the word being said would stand lower than six tenths of the screen does it go on before. (Karam, 28 December: "it just scrolls too close to the top, or like scrolls out as well".) The reader's SPEC 13.6, from its build t115. [test-fm-edge]
3.3k A Bani with a daily goal goes on into its next round, and Follow me follows from one into the other, and back over the join, like one text: the same words in the next round never make it less sure of where he is. (Karam, 28 December, 8:12 PM: near Japji Sahib's end the page stood for 23 seconds while every word was heard.) The reader's SPEC 13.3, from its build t117. Around the join the light runs ahead of the voice: the pankti heard last is then still the round before's, and what is dimmed goes by that one, so nothing of the round to come is ever dimmed before it is read, and the place goes on into it. (His log, 29 December, 10:23 AM: "everything gets dim, all text first round next round whole thing": the round after, made ready ahead, was a copy with Follow me's marks left in it, and the page took it for the place.) The round made ready never holds a mark. [test-followme]
3.4 It is the reader's own newest follower (R 13.3, "What a move costs", follower 4), switched on by follow-config.js; the reader itself stays on the one before (Karam, 28 December). `?follower=3` tries that one for one visit. Asked for the same follower, both follow exactly alike. Its log, Send, and Record my next Follow me are in Settings, and the log's first line says which ReadGurbani it is from. [test-followme, follow-card*]
3.5 It never leaves by itself the Bani, Ang or Paath it follows, but for reading on over its end, nor the pankti for one further on or back than his pace and the words heard there explain (Karam, 28 December: "it never jumps ahead or back without asking only when super confident"). Such a place in the same text is a chip over the pill; it goes there on a press, or once he has read on there for panktis; either way Undo has the pankti left. Another text is offered on the card. Read for minutes on end the light stays with the words. Its light may run a pankti past where he stopped; the place leaves a Shabad only for what was heard. Over the end of a round it lights the next round. [test-followme]

## 4. Full screen (R 7.9)

4.1 Asked for inside the tap: two taps on an empty spot, Settings, and Play or two taps on a word when the page follows the voice. Refused, all the rest still works. Two taps on the page's edge go in, with the bars away, and out again: by hand, with Follow me, while the voice plays, in a Shabad, with a mouse, in every layout; the voice and the place stay as they are. [test-fullways, smoke*]
4.2 Left by hand, it doesn't come back by itself until it is asked for. The page's small jump as Android's bars go is left alone (Karam, 27 December).
4.3 Opened by its link in a browser, the tabs and the small player stay on the lowest edge that can be seen while the browser's own bars hide and come back, as the pill and the sheets do; nothing shows under them. (Karam's video, 29 December.) [test-themes; the movement itself is the browser's and is seen only on a phone]

## 5. Taps on the page (R 7.2, 12.9, 13.11)

5.1 By hand and with Follow me, as in the reader. While the voice plays and the page follows: DESIGN 6.
5.2 A tap that stops a running flick is no tap on a word.
5.3 Reading by hand, every tap on the page lights the pankti being read, whatever else it does: on a word, beside one, on the empty page, with the controls up or away. It is the saved place, the one Home shows, in every Bani, Ang, Shabad and round, and it does not hang on the recitation's Highlight. A scroll by hand puts it out. [test-tap*]
5.4 The recitation has two choices of its own in Settings, under Listening, as Follow me has (3.3b). Highlight: Pankti lights the pankti the voice is at, on the same ground as 5.3, for as long as the voice sounds; Word lights the word alone; Off nothing. One light at a time: it gives way to the reader's own when the voice stops, and is out while Follow me listens. Whatever is marked in any look or layout can be seen. [test-lights]
5.4b Dim, while the page follows the voice: Read, the panktis before the one being sung step back, each once the first word of the next is out, as in Follow me; Others, all but that one, and with the word lit the words after it a little; Off, none. It does so with the highlight off too. The pankti being sung is never dim, and none is when the voice stops, when the reader's hand has the page, or when the page doesn't follow. Neither choice changes the other, nor Follow me's. A new reader begins with the pankti lit and what has been sung dim. Who came before r1.89 keeps the highlight they have; where no Dim was ever chosen it is now Read, or Off where the highlight was off or "Quieten the other panktis" had been turned off. (Karam, 28 December: "just like follow me has different settings for highlight and dim, give me similar settings for audio playback as well".) [test-sung]

## 6. The way back (R 5.5, 6.4)

6.1 The place is never held back: after a far jump by any hand it follows at once, and Undo and Redo are there for 4.5 s, then whenever the bars are up, until the next jump or a swipe on them. [test-lost]
6.2 One press, one move; Undo right after Undo never lands on the same line. [test-lost]
6.3 Paused and read on by hand, the place goes along for as long as one reads, whatever loads behind the page, on a slow line or none, with the screen off in between: a tap lights the pankti being read, and Play begins there. What is open on the page is never forgotten. (Karam, 27 December, Jaap Sahib.) [test-pause*]
6.4 Flick after flick, the place is where the page comes to rest, not where it was on the way. [test-pause*]
6.5 Stopped by anything (a tap, a call, a pulled plug), the voice begins again only when it is asked to. [test-pause*]
6.6 A scroll begun on the title bar or on a notice is a scroll by hand like any other. [test-pause*]

## 7. Home, and going between screens

7.1 A pankti, a name or a button there opens the page on the place it shows. [test-places, smoke*]
7.1b "Go there", on any message or card (a place from another device, a place set in a Sehaj Paath, Follow me's), opens the page at that pankti from whatever screen it is pressed on, a sheet over it put away; Undo beside it stays on the page. (Karam, 28 December: "it doesn't open that position ... It should.") [test-go]
7.2 The slides turn by themselves only when nobody has touched them for 12 s and nothing is open over them.
7.3 Back: a sheet, then the reading before, then Home, then out. Search results come back as they were. [test-shabad]
7.4 While a round of the goal is heard with Home open, only its percentage and its circle change: the slides go on turning and a press under way is never lost. [polish*]

7.5 Home puts forward what can be read now: Rehraas Sahib from 4 in the afternoon, Kirtan Sohila from 9 in the evening until 2, unless begun that day. Before that, when the Nitnem of the hour is read: Banis begun today and the goals still to be read, then none. What waits can still be opened and ticked in Nitnem's row. With Home open it changes at the hour by itself. [test-day]

7.6 A place on a title, or on the first pankti under one, is shown with the other of the two (Karam, 29 December: "show both in the home preview as well as pankti preview wherever possible"; "Home main carousal can use two styles. But rest of the preview locations can just keep it there as text"). Home's slides and the personal hukam: his own line as before, the other smaller and quieter, over or under it as on the page. Elsewhere one run of text; in a single short row a title is followed by its pankti and a pankti stands alone. Several titles: the last one, ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ only when alone. Over an Ang's end too. A folder's pankti never takes a line of another entry. Pressing opens the exact line the place is on, and no saved place changes. Both lines are kept for the next opening, so nothing more is waited for (10.7). [test-note*]

## 8. The daily goals (DESIGN 5e)

8.1 `5/15` is the round being read. Going on from it into the next counts it, and the next is `6/15`: by scrolling, a flick, Next, Search, the audio or Follow me, however fast and however little was read (Karam, 29 December: "if I've completed one by jumping or by scrolling or whatever ... just count 10 as complete, right? It's simple, no complexity. Show 11 then, right?"). Coming to its end by scrolling, by ear or with Follow me counts it too, so one can stop there; a jump that only lands there doesn't. Each counts once: going back over the join and on again adds nothing. Two rounds in a row never have the same number, and the page, Home and everywhere else say the same. Left in one that is counted already, it is that one still when he comes back. A wrong count is put right on the number (8.3). Where a round is still to begin, no percentage stands; the percentage is only for him to see and decides nothing. [test-goal]
8.2 On an open page no number that can be seen changes unless he changes the count himself. When the count is changed on another device, or the day turns, the page's numbers go along together once none is in sight. [test-goal]
8.3 A tap on the number, anywhere: fewer, how many are done, more. The place doesn't move; every number follows at once. The tap that puts it away does nothing else. [test-goal, buttons*]
8.4 Wherever a reading is chosen (Home's slide, Nitnem, Library, Yours) the round under way shows `5/15 · 40%` and moves the circle, from its first panktis on, every round alike, each from nothing. The open page shows the number only. What was read today before the goal was set is part of the first round. [test-goal, smoke*]
8.5 Counts add up over devices; the day starts at 2 in the morning. Past midnight it is still the same day; a round read across 2 counts once, for the day it ends in. [test-goal]
8.6 Several goals run at once, one for a Bani (Karam, 28 December, r1.73). Each has its own number, start, counts, total and round under way, and nothing done to one touches another. One stopped keeps all of that and goes on from it when set again; Undo puts it back in its place. The goal and counts from before r1.73 carry over as they are. [test-goals]
8.6a In Yours a goal is one row: its number, the day in parts with the round under way moving, the pankti to go on from (its first at a beginning, none once all are read) and the percentage. The pankti opens the Bani, the number the pill, the rest of the row its sheet: read today, times a day, began, stop, each of which changes that goal alone. A new goal is made only by its Begin. (Karam, 28 December, r1.95.) [test-goals, test-yours]
8.7 Which rounds are on the page: those of the Bani being read. Read or heard on from one goal's last round into the next Bani, that one's rounds begin there; its heading says `1/3` before it is reached. A goal that is reached is a plain Bani again. [test-goals]
8.8 Home has a slide for each goal still to be read that day (an evening or night Bani's from its hour on, 7.5), the one under way first, then in the order they were set. A Bani in Nitnem that is also a goal shows the goal's number there, and one round of it read or counted is that Bani read for the day. [test-goals]
8.9 On the account the later change of each goal wins, so goals added on two devices at once both stay. A device still on r1.72 or before sees the first goal only; what it sets or stops there replaces that one and leaves the others. [test-goals]

## 9. One Shabad, and the small search (DESIGN 5f, 5g)

9.1 A search result opens its own Shabad. No saved place moves, whatever is done there. [test-shabad]
9.1b Every dandi has the same space before and after it, that of the letter on the page: ॥ ਜਪੁ ॥, ॥੧॥ ਰਹਾਉ ॥, and between two panktis in Paragraph and Print; on Home too. It never begins a row without the word before it. [test-dandi]
9.1c The lit pankti's ground (your place, a jump's, the voice's, Follow me's, a searched one's, Review's and a Shabad page's) has as much room above the letters as below, signs counted, in every font and at every size, on one row or more; in Paragraph and Print too. Only the ground is moved, never a letter or a row, and it keeps clear of the panktis next to it. (Karam, 28 December: "Too close to he pankti on top and gap in the bottom". Until r1.80 it stood round the row's box, in which each font sits at its own height.) Measured on 5,000 panktis by tools/highlight.py. [test-themes]
9.2 A title is what the reader's text test says is one, and nothing else is drawn as one, on this page as in ordinary reading. [test-titles*]
9.3 The small search looks in what is being read; in a Sehaj Paath it stays in that Paath. However many matches are walked, one Undo goes back to the start. [test-find]
9.4 From a result's page on to another Bani or Ang: that one is read like any other, and is in History. [test-shabad]
9.5 A personal hukam, from Home's last slide or Search's row, opens on that same page (Karam, 28 December: "Open hukum in Shabad view first similar to search"): at its beginning, the tab on the pankti Home shows, its length the one Search gives. Drawn at a salok or a pauri of a Vaar, it is all the saloks with their pauri, from the first. A heading with nothing under it is never drawn. No saved place moves; Back is where it was opened from. [test-hukam*]
9.6 Search is by words and by voice; there is none by meaning (Karam, 28 December), and what it had downloaded is removed unless the Gurbani Reader on the same phone uses it. It opens at once: the search runs beside the page, with the reader's own answers in the reader's own order, and its index (7.8 MB to download, once) is kept on the phone, fetched quietly when the app has stood open for 20 seconds, never while Follow me listens or where the phone asks to save data. It is looked at again once a day, and taken whole or not at all. Some minutes after its last use it gives its memory back. Where it can't run, the reader's own search answers. ("sometimes I see like search is loading".) [test-search]
9.7 A number typed there, in either figures, alone or after "ang", offers the places that have it, each within its own text: the Ang (1 to 1430), the Bani's own count (Japji Sahib 38, Jaap Sahib 199, Tav Prasad 10, Anand Sahib 40, Sukhmani Sahib's Ashtpadis 24, Asa Di Vaar 24), Bhai Gurdas Ji's Vaar and the Dasam Granth's page (1428). The Ang and the page open as from the Library; the others as a search result does, moving no saved place. Words are searched as before. [test-search]
9.8 What was searched for is kept: the words, when a result or a place was opened from them or the keyboard's Search was pressed (no capitals, a hundred signs, each once). Eight are shown, newest first; a press searches again. One is taken away by its cross, all by Clear, both with Undo. On the account (`rg_finds`, sixty at most, about 5 KB) the later word on each wins, so two devices come to the same whichever wrote first, one taken away or cleared stays away, and one searched for again is there again. Nothing of it goes anywhere else. (Karam, 28 December.) [test-recent]
9.9 By voice the results come while he speaks (Karam, 28 December: "Mic should start using the new tech from follow me to quickly show results and update them on the fly"): from the second word on, searched again with every new word, the last nine of them, through Follow me's own ear for the phone's guesses and the search and list of 9.6. A better first result comes at once, the rest at most once in .9 s; rows shown keep their order unless one is clearly better (.05); while a finger is on the list, and .7 s after, nothing moves. The mic goes off when the pankti is plain (five words, .7, first for a second and well before the next), or he has been quiet for 2 s and it is found (.6); not found, it stays on and what comes next counts as a line begun again. It is let go when he types, leaves Search, puts the app away, plays the audio or starts Follow me, and after a minute with nothing heard; it stops the audio and Follow me when it starts. A phone that ends its listening is opened again and what was heard stays. Only a result that is opened goes into 9.8, as the pankti's own words. Back shows the list as it was left. Played with what his phone had sent in his own readings: the right pankti is first .8 s after the first word (half of the time; nine in ten within 3 s), where the mic before gave its first list after 4 to 8 s, or not at all while he read on. [test-listen]

9.10 Larivaar (Settings, off to begin with; Karam, 29 December: "throughout the reader, can you add a larivaar option in setting"): the space between words is not drawn, in every font, layout and theme, on the reading page, one Shabad, folders, Review, Home and the previews. Search's lists keep their spaces. The text itself is unchanged: word taps, the word lit, Follow me, vishraams, dimming, the small search, Copy, Share and every saved place work as without it. A row breaks only between words. Switched, the pankti under the eye stays where it is. Kept on this device, and there before the first paint. [test-larivaar]

## 10. Updates

10.1 Four seconds after it has opened, and on coming back to it, at most once a minute, the app looks for a newer version and offers Refresh once all of it is here. Put away, that version isn't offered again until the next opening. [buttons*]
10.2 The app opens from the phone: with nothing new, the page, its files, the letters and a text read before wait for no answer from the network, and it opens without a line too. The version it opens is one whole (sw.js): the page, the reader's build and all their files, each named by what is in it (tools/stamp.mjs). A newer one is fetched behind it, only the files that changed, and opens at the next opening or with Refresh. (Karam, 27 December: "Why do refreshes take longer now". Until r1.54 a start never showed a kept copy, and asked the network about every file.) [test-keep*]
10.3 A start says "Opening ReadGurbani…" after a second and a half, never a blank page. When a file doesn't come, every file is fetched anew and the page opened again, once by itself, then with Try again. Once the app is there no such message stays over it. Nothing saved is touched. [test-start*]
10.4 Get the latest, and Refresh, fetch all of the new version first and open the page again only then; when a file doesn't come, the version that runs stays and says so. [test-start*]
10.5 All modules are asked for at once, and as a browser links them: every name found, none twice. [test-start*]
10.6 Two versions never mix. A file that is not what its name says is not taken; nothing kept, or no room to keep it: all comes from the network as before. Texts and letters are looked at again behind the page, for the next time. The reader, r2, sound and search are left alone, and only names beginning with "rg-" are kept. [test-keep*]
10.7 What is seen first waits for nothing it does not show (js/front.js). Home's panktis are kept from the last time, so its first screen asks for no text, not even from the phone; the first pankti is whole within a third of a second. What is under it is made after it is seen, the page behind it after that, and texts Home only shows a pankti of are loaded one at a time once the app stands. Each thing is done once: Home is drawn once, the reader's long History read once. The small search on the reading page comes after the first screen (r1.73). The budget is in the test: a build that goes over it is not shipped. (Karam, 27 December: "what has made the app loading slower than original r1".) [test-open*]

## 11. The looks

11.1 Settings chooses Gursevak, Legacy, Sepia or Night; Night has three levels, the others a light and a dark. Another theme comes in the shade that is on. There is no Auto (Karam, 28 December): whoever had it keeps the look last seen, and a change of the phone's own look changes nothing here. [test-themes*]
11.2 The app opens in the look it was left in, before anything is painted. [test-themes*]
11.3 Sepia is the reader's two base palettes, every colour its own and none blue. [test-themes*]
11.4 Seven fonts: Noto Sans, Anek, Legacy, Sant Lipi, Mukta, Riyasti, Likhti. Whoever had one that is gone reads in Anek; nothing else of theirs changes. [test-themes*]
11.4b Legacy is the old app (DESIGN 2c): its colours on every screen, light and dark, and its letter to start with. That letter is in the font list of every theme, always in real text. What is picked in Legacy is kept for Legacy; the other themes share one choice, and neither changes the other. The place and the pankti on the screen stay where they are as the letter changes, also after quick presses. Its file is asked for only by who reads in it, or opens the font list. [test-themes*]
11.6 The word before a pause has its colour in every look, wherever it stands and however the look was come to; no other word has it. The marks are the text's own; nothing here adds or changes any. [test-vishraams]
11.5 Android's strip of buttons is black in every look; Chrome takes it from the manifest's theme_color, and nothing else in the app reads that value. The clock's strip follows the look, from the page. [test-themes*]
11.7 Every message (the notice at the top, the line over the pill, the small counter) has the look's own colours: in Legacy the bar's blue with white, no gold. The phone's own card for the voice takes its cover, and on Android its colour, from the look too, and goes with it at once. (Karam, 28 December: "the notifications do not seem to be following the theme color completely, especially in the legacy themes".) [test-notes]
11.8 The Legacy letter has the old app's spacing in whatever theme it is read, and no other letter has it. Where it is on, Settings has Spacing under Layout: Old app, to begin with, or Other fonts, the same rows as theirs. The place and the pankti stay. (Karam, 28 December: "I want that as a setting, because I want to be able to see the difference".) [test-notes]

## 12. Where it differs from the reader on purpose

- The bars: one state for all, a small pill, the full bar behind an arrow (R 7.1, 7.4, 7.10).
- While the voice plays: one tap on a word plays from it, two play it slower and put it in Review (R 7.2).
- Dark as a look of its own beside the reader's Sepia and Night, and one button through all looks (R 7.7). Nitnem by the time of day, ticks and the daily goal.
- Volume to 200%. Titles at the size of the panktis in Lines. A pankti counts in History only for the Paath it was read in (R 14).
- Its own storage; the same account.

## 13. History, and what a day holds (DESIGN 5i)

13.1 A day runs from 2 in the morning to 2 in the morning; a sitting belongs to the day that holds most of it. [test-history*]
13.2 A tick or a count can be given to any day, and taken back. It never adds or takes away reading time, an Ang or a place, and one for another day never changes the round under way or the open page. [test-history*]
13.3 A Bani read to its end stays read for that day, on every device of the account. [test-history*]
13.4 The goal's start changes only which days its total takes in; each day keeps the number the goal asked for on it. [test-history*]
13.5 Ticks, starts and numbers carry when they were written; the later one wins and any two devices come to the same. A device still on r1.41 loses nothing and overwrites nothing. [test-history*]
13.6 Sittings are the reader's own and are only read. Nothing older is rewritten by an update. [test-history*]
13.7 History shows days, newest first, two weeks at a time; the last seven also when empty, none from before the first. A day says its time, its Nitnem, each Bani counted, and each reading once, all on one tile. [test-history*]
13.7a Tried in r1.58 and turned down (Karam, 28 December: "Revert simple history stuff"): each day closed to one line that opens on a press, and seven days without their hours and goal. Not to be built again unasked.
13.7b A reading and a goal say in their row the first words of the pankti, whole words, as many as fit in 210 px beside the Angs and the hour, with " …" where it goes on. They are only cut on the screen: where the row goes, and what is kept, is the whole pankti. (Karam, 28 December: "preview can be smaller in length".) [test-notes]
13.8 A reading's pankti opens it at the last pankti really read that day (five panktis or more of a place); the place it had before is on Undo. The rest of its row opens its details and moves nothing: the same place under "Open where you left off", the day's other places, and taking it out of the day. A counted Bani's row opens that day's count, and today's goal its pankti, where the round stands. (Karam, 28 December.) [test-history*]
13.9 Taking a reading, or Nitnem's time, out of a day removes its sittings, on every device, with Undo. What was read, ticked or counted stays. So it is when all the times are cleared. [test-history*]
13.10 The last days, five on a phone, seven where the window is 560 px wide and fourteen from 900 (Karam, 28 December: "On the desktop ... the history card can show more dates"), on Home and in History, are the same picture from the same numbers: time, Nitnem, and apart from it a row for each goal of those days, today's and earlier ones, each day against the number asked for on it. Home shows three goals at most. A day pressed opens History at it. [test-history*]
13.11 The goal's start can be seen and changed, with Undo; the total counts from it. No count is changed by it. [test-history*]

## 14. Rows that open to the left: Review and folders (DESIGN 4c, 5k)

14.1 A pull to the left uncovers Download and Remove; so do the three dots, a mouse and the keys. Let go early, the row stays open or goes home. Past half its width, letting go removes it. [test-swipe]
14.2 Up and down stays the page's. A touch that begins within 24 px of the screen's edge is Android's Back. A touch the browser takes over leaves the row as it was. A swipe says no word, moves no place, and brings no buttons up. [test-swipe]
14.3 One row is open at a time; a press elsewhere, a scroll or Escape closes it and does nothing more. [test-swipe]
14.4 Removed: the row goes, its room closes, and only then is it taken out, never while another row is under the finger. Several within the line's six seconds are one line, and one Undo brings all of them back to their places, with their marked words. [test-swipe]
14.5 The last row taken out leaves one sentence. (The reader's engine left that row standing until r1.62.) [test-swipe]
14.6 Review's rows have a size of their own; the text size and two fingers don't change it, and in Review two fingers do nothing. Folders keep the reading size. The letter is the one chosen for reading.
14.7 Order, groups, Play, Follow me, loop, downloads and sync are the reader's (R 12), unchanged. A row taken out while the voice plays another: it plays on. [test-swipe]
14.8 In Yours, Review and each folder show how many, the pankti put in last and its place; the row opens it, the pankti opens it there. A folder is renamed and deleted from its own page; Delete goes back to Yours and has Undo. [test-yours]

## 15. Sehaj Paaths: complete, start again, rename, delete (DESIGN 5l)

15.1 All of them stand in the Library, under way and complete; Home, its slides and "Make this the place in a Sehaj Paath" have only those under way. [test-paaths]
15.2 Completing, reopening or deleting one moves no place, its own or another's. If it is the one open, the voice stops and Default is open instead. [test-paaths]
15.3 Start again puts that one at Ang 1, the open page too; no other moves. [test-paaths]
15.4 Each has Undo: the state, the place, and what was open. Deleting is asked first, and a long pull on a row deletes nothing. [test-paaths]
15.5 The reader's own list and places are not changed by a completion or a deletion: the Gurbani Reader still lists a Paath deleted here. What is said here is kept beside them (`rg-paaths`; on the account `rg_paaths`), the later word on each Paath wins, and any two devices come to the same. The reader's list arriving again doesn't bring one back. [test-paaths]
15.6 History keeps the days read in it, under its name. A reading of a deleted one opens in Default. Goals and Review know nothing of Paaths. [test-paaths]
15.7 A new name and Start again are changes to the reader's own list and place, as they always were, and so reach the Gurbani Reader on the same account.

## 16. The log (Karam, 28 December: "Is there detailed event logging / notifications and all so you can debug things easily? If no pls add it without making things heavy and all.")

16.1 Kept, a line each with its time: every opening (version, look, how long the first screen and the page took, how much came from the net), what the reader's engine tells the console, errors, buttons pressed by name and words by place, screens and sheets, the place wherever it jumps and else as it stands each time the log is written, Undo, changes of settings, the voice and any wait for it over 0.8 s, Follow me going on, waiting, offering and stopping, notices shown, searches with what they answered and how long they took, sync, the app sent away and back, the net, and any stop of a quarter of a second or more. What Follow me hears word by word stays in its own log. [test-log]
16.2 Not kept: an address, a sign-in's key, what stands in the account's box, anything typed but a search. [test-log]
16.3 It is fetched after the page stands; what happened before that is handed to it. It listens to no scroll, no frame and no word followed, and writes at a quiet moment, a piece of 16 KB at a time, 60 pieces at most, the oldest going first. [test-log, test-open]
16.4 A store that is full, refused or never answers changes nothing else in the app; the last pieces then stay in memory for this sitting. [test-log]
16.5 It leaves the device only by Send in Settings, which hands over this log, Follow me's and its recording together. Clear empties all of them, with Undo. [test-log]
