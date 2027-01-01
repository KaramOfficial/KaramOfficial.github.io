# Follow me: what it is for, and what is known

For whoever works on it next. What it *does* is in the reader's SPEC (13) and in this app's SPEC (3); how it *looks* in DESIGN (5c, 5f, 5q); its versions in README. This page is the
rest: why, what Paath, a hukam and Kirtan are like, what was tried, and what is still only an idea. Keep it in step with every build.

**[K]** the owner's own words. **[M]** measured, in the replay tools or a recording of real use. **[S]** read in a source, named at the end. **[I]** inferred, not proven.
**Live**, **off** (built or measured, not in the app) and **idea** say where a thing stands.

## What it is for

- The page keeps the place of somebody who reads or sings, and nothing on it moves that need not. "Nothing is jumping on the screen to distract me. This is the end goal basically." [K]
- It never goes far without asking; it goes on, stops and resumes with the voice; it catches up "a few next panktis at most based on read speed". [K]
- "I don't want rule based regressions so think about the bigger picture overall." [K] So there is one belief about where he is, moved by each word heard, and light, page, pill and offers are
  views of it. A new sign is weighed into that belief. It is not a rule beside it.
- "Please, no more bugs." [K] A change goes live by itself, in a small build, once every earlier recording replays the same except where the change is meant to be seen.

## How to change it safely

1. The follower is pure (`gurbani-reader/js/follower.js`, `keeper.js`, `jaap.js`): no page. This app uses `Stayer`, follower 4. The reader itself uses follower 3, which must not change.
2. `gurbani-reader/tools/followme/`: `check.mjs` (all must be OK), `refrain.mjs` (pins), `jaap.mjs`, `hukam.mjs`, `kirtan.mjs`, `real.mjs` and `log.mjs` (a recording, replayed). Made-up readings are no real voice.
3. Here: `tools/test-*.mjs`, each named by the SPEC line it checks.
4. Raise `FOLLOW_ME` (js/follow-config.js), add the README line, and bring SPEC, DESIGN and this page along in the same commit.
5. Recordings are private: never in the repo, nor their dates or places.

## Paath

Read on from pankti to pankti, slowly or at 4 words a second and more. At speed the phone's service goes silent for 5 to 11 s at a time while he reads on. [M] So a silence says "stopped" to a
slow reader and "not heard" of a fast one. Panktis come again: the nearest one, a little in favor of ahead. **Live** (Follow me 1.33, matching as 1.21 / reader t131)

- **Pause prompt** (opt-in, off to begin with; Follow me 1.33, 1.34; `js/cue.js`, reader t149, t150): driven by confirmation head movement (`fm:head`) and transcribed words (`fm:words`), with zero overhead when off. **Wait before playing** offers `Auto` (adapts between `1.4 s` and `4 s` from the reader's live word speed measured from confirmed lines read so far, `Stayer`'s `pace`, and transcribed word rate) or custom waits (`1.5 s`, `2 s`, `3 s`, `5 s`), plus mid-pankti remaining-word allowance and capped interim grace (`1.5 s` max past head deadline). Works at fast reading speeds, re-arms across brief `mic.wake` restarts, ignores low-confidence background noise, and plays the next pankti once through `sayLine` (mic hushed while it sounds + `0.9 s`; place, head and page stay put). Silent in Kirtan, Fateh/Jaap, mic down, hand-off, main audio playing, hidden tab, muted, or on a tap. **Live**

## A hukam

- **Its order** [K]: some mangal panktis; a small mangal, like Waheguru Sahib Ji; the hukam's Shabad, its first line or lines said again, then the whole of it; its last line or lines again, with
  Fateh at the end or before the last repeat; then sometimes the title and the first line or lines once more; then maybe Fateh. "Usually read slowly." "Hukums end with Fateh usually or sometime
  Fateh and then the first line repeated."
- **Fateh** is nearly always the same words: Waheguru Ji Ka Khalsa, Waheguru Ji Ki Fateh. [K] The phone spells them as they are written, in the one recording there is. [M]
- The Shabad stays the page, whatever is said round it; its title said again brings the page back up. **Live**
- After Fateh, the first line is likelier and nothing more is just as normal: a leaning, never a jump. **Idea**
- Fateh shown in the pill as it is said, a little late if that keeps the place steady. **Idea**

## Kirtan

- **One Shabad, sung round and round.** The refrain (often the Rahao) first, then each part with the refrain after it. [S3, S4] Most panktis are sung twice so the sangat can join. [S2, S5] So any pankti of
  the Shabad is near, and none is asked about. **Live**
- **That it is Kirtan** is told by what is said again, and how slowly: no setting. **Live.** By rhythm too: see below.
- **The refrain is pinned** at the top once it is come back to; two when they come back to both together, never three. **Live** Pinned by hand [K]: hold a pankti; his own win, in Paath too. **Live**
- **A Pramaan** [K] is a pankti of another Shabad, quoted while this one is sung; the next can be from a third. Chosen by hand, live since r1.150 (SPEC 3.12e). Automatic detection by ear was reverted in Follow me 1.32 (back to 1.21).
- **Jaap** [K]: Waheguru; Dhann Guru Dhann Guru Pyaare; Dhann Dhann Baba Ajit Singh Ji; Dhann Dhann Baba Fateh Singh Ji; Dhann Dhann Sri Guru Naanak Dev Ji, or Naanak Sahib Ji, or Naanak Dev Sahib Ji.
  "Dhann or Dhann Dhann and Sahib and Ji are respect words with Guru Sahib's name"; "their will mostly never be just the name"; a small list, "with some little variations here and there".
  So: names, with respect words round them. The light waits through it. **Live** The other Guru Sahibaan, the other Sahibzade, Mata Gujar Kaur Ji and Baba Deep Singh Ji are on the list too. [I]
  Where Gurbani has the same words (Waheguru on Angs 1402 and 1403; Dhann with Guru in some 23 panktis, Ang 968's ਧੰਨੁ ਧੰਨੁ ਰਾਮਦਾਸ ਗੁਰੁ) the Shabad on the page wins. [M] Written on the screen, a name stands in its full, respectful form.
  Not known: how the phone spells these when they are sung fast.
- **AKJ Kirtan**: no pause between Shabads; pace and volume rise and fall, most of all with Vaheguru, which comes in call and response, as the opening and again within. [S2, S5]

### Rhythm

- Taals by matras: Keherva 8, Dadra 6, Rupak 7, Jhaptaal 10, Ektaal and Chautaal 12, Deepchandi and Dhamar 14, Teentaal and Addha 16. [S1] Gurdwara Kirtan is mostly Keherva and Dadra, at a middling pace. [S2] In Partaal the taal changes within a Shabad. [S3]
- In a recording of Kirtan, phrases sung again came back after one round of 5.7 s or a few times that; 57% of 37 within a quarter of a second, against none of 400 by chance. In Paath there is no such round. [M] One recording only.
- As one more sign of Kirtan, weighed with the ones there are: **being worked on**. One weighing should tell Paath, a hukam and Kirtan apart, from words, pace, rhythm and what is said again. [K]

### When a Shabad is over [I]

Nobody writes a rule down. Signs to weigh together: its last numbered pankti was sung and the refrain came back; every part was sung once; the round stops, or Fateh is said; another phrase begins to come round. The last part alone is
not the end: the refrain can go on for minutes.

## Where it may go (idea, nothing built)

One person following by hand, and many screens showing it: "how one manual follower can use this to help so many", in a Gurdwara Sahib. [K] So what is chosen (the Shabad, the pankti, the pins, what the pill holds) is kept
apart from how one screen draws it: it goes over the bus as plain keys (`fm:at`, `fm:refrain`), and the drawing listens.

## Sources

Read through a summarizer, not page by page: look one up before a rule leans on it.
S1 ketakimusic.com/learn/taal. S2 Inderjit N. Kaur, Sikh Shabad Kirtan and Gurmat Sangit, Journal of Punjab Studies 18. S3 sikhiwiki.org, Gurmat Sangeet. S4 Dr. Gurnam Singh's articles, amritkirtan.com. S5 a UC Berkeley dissertation on Sikh
Kirtan and listening (its AKJ chapter could not be opened).
