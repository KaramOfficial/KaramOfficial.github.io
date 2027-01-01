/* What listens, for Follow me and the Search mic (SPEC 3.8, DESIGN 5c). Fetched with listen.js, after the first screen: until TinyASR is chosen
   this is only a row in Settings and a line in Follow me's log. TinyASR's own part (tiny.js) comes when it is chosen, or is on this device. */
import { bus, rlog } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { warmAudio } from "gr/followme.js";
import { own, setOwn, toast } from "rg/ui.js";
import { ios } from "rg/install.js";

const EARS = [["auto", "Automatic"], ["phone", "Phone"], ["tiny", "TinyASR"]]; let tiny = null;
const again = () => import("rg/sheets.js").then(m => m.again("settings")).catch(() => {});
const withTiny = f => (tiny ? Promise.resolve(tiny) : import("rg/tiny.js").then(m => tiny = m)).then(f);
const press = x => { if (x === "tiny") withTiny(m => { m.want(); again(); }).catch(() => toast("That didn’t load. Check your connection and try again.")); else if (tiny) tiny.leave(x); else setOwn("ear", x); };

/* Settings asks for its row under Follow me's own */
bus.on("ears", (b, line, seg) => {
  const is = tiny && tiny.wanted() ? "tiny" : own.ear || "auto"; if (!tiny && localStorage.getItem("gurbani-reader:rg-tiny-v1")) withTiny(again).catch(() => {});
  b.appendChild(line("Listens with", seg(EARS, is, press, "Listens with"), is === "tiny" ? "On this device, with nothing sent out. For clear, slower paath" : is === "phone" ? "This phone’s own listening" : "What does best here: this phone’s own, for now")); if (tiny) tiny.more(b);
});

/* the log says of each reading what listened */
let on = false; const pin = () => import("rg/pin.js").catch(() => {}), cue = () => { if (own.fmCue === true) { warmAudio(); import("rg/cue.js").catch(() => {}); } }, says = () => flog("listens", { with: window.RG.ear || ((window.SpeechRecognition || {}).name === "Hindi" ? "the phone, in Hindi" : "the phone"), chosen: own.ear || "auto" });
bus.on("fm", x => { if (x.on && !on) { Promise.resolve().then(says); pin(); cue(); } on = x.on; });
bus.on("fm:cue", v => { if (v) cue(); });
if (document.body.classList.contains("fm-on")) { on = true; says(); pin(); cue(); }      // …and Kirtan's refrain has its place on the page (pin.js)

/* chosen: in place of the phone's own, and on an iPhone after its Hindi, which it gives back when it can't */
if (own.ear === "tiny") (ios() ? import("rg/iphone.js").catch(() => {}) : Promise.resolve()).then(() => withTiny(m => m.begin())).catch(e => rlog("error", "tiny.fail", String(e)));
again();      // Settings already open
