/* A closing dandi, with its number or without, never begins a row: it stays with the word before it (SPEC 7.7, DESIGN 4c). One rule for every list, card, notice, sheet and the pill, now and later: it looks at what is put
   on the screen, not at who puts it there. The reading page is left alone: the reader's own lines have been tied so since the beginning, and nothing of them changes. */
const NB = "\u00a0", IN = / (?=[\u0964\u0965])/g, FIRST = /^[\u0964\u0965]/, SKIP = "#stream,input,textarea,script,style";
function text(n) { const t = n.data; if (IN.test(t)) { IN.lastIndex = 0; n.data = t.replace(IN, NB); } if (n.data.endsWith(" ") && n.nextSibling && FIRST.test(n.nextSibling.textContent)) n.data = n.data.slice(0, -1) + NB; }
function walk(e) {
  if (e.nodeType === 3) { if (e.parentElement && !e.parentElement.closest(SKIP)) text(e); return; } if (e.nodeType !== 1 || e.closest(SKIP)) return;
  const w = document.createTreeWalker(e, 4); for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest(SKIP)) text(n);
}
new MutationObserver(L => { for (const m of L) if (m.type === "characterData") walk(m.target); else m.addedNodes.forEach(walk); }).observe(document.body, { childList: true, characterData: true, subtree: true });
walk(document.body);
