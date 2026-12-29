/* A title and its first pankti, shown together where a place is shown (DESIGN 5o, SPEC 7.6). GR GC JSDOM */
import { boot, checker } from "./app.mjs"; const ok = checker(), { item } = await import(process.env.GR + "/tools/followme/data.mjs"), errs = [];
const T = (k, i) => clean(item(k).lines[i].text), clean = s => s.replace(/[;,.]/g, "").replace(/\s+/g, " ").trim(), txt = e => e ? clean(e.textContent.replace(/\u00a0/g, " ")) : null;
const read = async (a, key, idx, ctx) => { await a.scr.read(() => a.E.openTarget(key, idx, ctx)); await a.pass(2500); }, home = async a => { a.scr.show("home"); await a.pass(2500); const l = a.$(".hero-line"), o = l.querySelector(".own"), b = l.querySelector("small"); return { own: txt(o || l), by: txt(b), up: !!b && l.firstElementChild === b, all: l }; };
{ const a = await boot({ phone: true }), N = await a.imp("rg/note"); const ends = []; for (let n = 1; n <= 1430; n++) if (item("a:" + n).lines.at(-1).hdr) ends.push(n); ok("the Angs that end in a title are the ones written down", ends.join() === N.ENDS.join(), ends.join());
  let x; await read(a, "a:83", 2); x = await home(a); ok("on a title: it is the large one, its pankti under it", x.own === T("a:83", 2) && x.by === T("a:83", 3) && !x.up, JSON.stringify([x.own, x.by, x.up]));
  await a.scr.read(() => a.E.enterCtx("free")); await a.pass(1500); ok("and pressed it opens at the title itself", a.store.getHead().idx === 2, a.store.getHead().idx);
  await read(a, "a:83", 3); x = await home(a); ok("on the pankti: it is the large one, the title over it, the nearest of three", x.own === T("a:83", 3) && x.by === T("a:83", 2) && x.up, JSON.stringify([x.own, x.by, x.up]));
  await read(a, "a:83", 4); x = await home(a); ok("a pankti further on stands alone, as before", x.own === T("a:83", 4) && x.by === null && !x.all.querySelector(".own"), x.by);
  await read(a, "a:14", 2); x = await home(a); ok("ੴ and a raag's title: the raag's", x.by === T("a:14", 1), x.by);
  await read(a, "a:87", item("a:87").lines.length - 1); x = await home(a); ok("a title that ends its Ang: the next Ang's first pankti", x.by === T("a:88", 0) && !x.up, x.by);
  await read(a, "a:88", 0); x = await home(a); ok("and there, the title of the Ang before", x.by === T("a:87", item("a:87").lines.length - 1) && x.up, x.by);
  await read(a, "b:anand", 2); x = await home(a); ok("a Bani: its title over its first pankti", x.own === T("b:anand", 2) && x.by === T("b:anand", 0), JSON.stringify([x.own, x.by]));
  a.scr.show("yours"); await a.pass(2500); errs.push(...a.errs);
  /* opened again: both at once, from what was kept, with no text fetched for it */
  await read(a, "a:88", 0); await home(a); await a.pass(3000); const b = await boot({ phone: true, ls: a.dump(), now: a.T + 60e3 }); x = (l => ({ by: txt(l.querySelector("small")), own: txt(l.querySelector(".own")) }))(b.$(".hero-line")); ok("opened again: both are there from the first moment", x.by === T("a:87", item("a:87").lines.length - 1) && x.own === T("a:88", 0), JSON.stringify(x)); errs.push(...b.errs); }
{ const a = await boot({ phone: true }), P = "paath:" + a.store.getPaaths().list[0].id; const card = async (k, i) => { await a.scr.read(() => a.E.enterCtx(P)); await a.pass(800); await read(a, k, i, P); a.scr.show("home"); await a.pass(2500); return txt(a.$(".paath .p-line")); };
  ok("a Paath's card, on a title: the two run on as one", await card("a:83", 2) === T("a:83", 2) + " " + T("a:83", 3), txt(a.$(".paath .p-line"))); ok("on the pankti: title first", await card("a:83", 3) === T("a:83", 2) + " " + T("a:83", 3), txt(a.$(".paath .p-line")));
  ok("a title of more than seven words is left off", (() => { const L = item("a:14").lines; return L[1].text.split(" ").length > 7; })() ? await card("a:14", 2) === T("a:14", 2) : true, txt(a.$(".paath .p-line")));
  const N = await a.imp("rg/note"), D = await a.imp("gr/data"); await D.getItem("a:83"); const n = i => N.noted("a:83", i); ok("one short row: a title with its pankti, a pankti alone", clean(N.run(n(2), true)) === T("a:83", 2) + " " + T("a:83", 3) && clean(N.run(n(3), true)) === T("a:83", 3));
  /* a folder: a line of another entry is never its title */
  const two = { lines: [{ text: "ਸਲੋਕੁ ॥", hdr: true, eid: "x" }, { text: "ਇਕ ਪੰਕਤੀ ॥", eid: "y" }] }; ok("a folder's entries stay apart", N.noted("f:z", 1, two).by === "" && N.noted("f:z", 0, two).by === ""); errs.push(...a.errs); }
ok("no errors", !errs.length, String(errs[0] && errs[0].stack).slice(0, 400)); ok.end();
