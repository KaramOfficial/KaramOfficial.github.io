#!/usr/bin/env python3
"""The vishraams of Angs 1 and 11 for js/data-keep.js, taken from the same source's Banis: python3 tools/vishraams.py <gurbani-checker clone>
Stops if a pankti is not found there word for word, or is found with two different sets of marks; checks the other Angs of those Banis too."""
import json, re, sys
R = sys.argv[1] + "/reader-v6fast/"; NUM = re.compile(r"[॥।੦-੯]+")
def walk(o):
    if isinstance(o, list) and len(o) >= 3 and isinstance(o[0], (int, float)) and isinstance(o[2], str): yield o[2]; return
    for x in (o.values() if isinstance(o, dict) else o if isinstance(o, list) else []): yield from walk(x)
lines = lambda p: list(walk(json.load(open(R + p + ".json")))); words = lambda t: [w for w in t.split() if not NUM.fullmatch(w)]
bare = lambda t: " ".join(w.rstrip(";,.") for w in words(t)); marks = lambda t: "".join(w[-1] if w[-1] in ";,." else "-" for w in words(t))
have = {}
for b in "japji rehraas sohila asa anand sukhmani".split():
    for t in lines("bani/" + b): have.setdefault(bare(t), set()).add(marks(t))
n = 0
for a in [*range(2, 11), 12, 13, *range(262, 297), *range(462, 476), *range(917, 923)]:
    for t in lines(f"ang/{a}"):
        if bare(t) in have: n += 1; assert marks(t) in have[bare(t)], (a, t)
print(n, "panktis of the other Angs carry the same marks as in the Banis")
for a in (1, 11):
    L = lines(f"ang/{a}"); assert not any(m in ";,." for t in L for m in marks(t)), "Ang %d has its own now" % a; assert all(len(have.get(bare(t), ())) == 1 for t in L)
    print(f'  "a:{a}": "' + " ".join(next(iter(have[bare(t)])).rstrip("-") or "-" for t in L) + '",')
