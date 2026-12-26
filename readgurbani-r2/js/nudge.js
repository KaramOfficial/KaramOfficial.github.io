/* Reminders (DESIGN.md 5). No server: what a browser can do by itself.
   While the app is alive a timer shows them. With it closed, only Chrome on
   Android, with the app installed, wakes its worker (periodic background
   sync), at an hour the browser chooses. The phone's own calendar is the one
   that always works, so it is offered first when nothing else can. */
import { ls, cleanText, paNum } from "gr/util";
import { getItem, itemPlace } from "gr/data";
import { getHead, headKey } from "gr/store";
import { toast } from "gr/ui";
import { h, seg, set } from "r2/dom";
import { now, dayId } from "r2/days";
import { installed, worker } from "gr/install";

const DEF = { on: false, times: [["Morning", "06:00", true], ["Evening", "18:30", false], ["Night", "21:30", true]] };
const get = () => { const s = ls.get("r2-nudge", null); return s && s.times ? s : JSON.parse(JSON.stringify(DEF)); };
const URL_ = () => location.origin + R2.home;
const BOX = "readgurbani-r2-state";

/* what the reminders will say: the pankti you stopped at, then others, never the same twice running */
async function words() {
  const out = [], hd = getHead();
  if (hd) try { const it = await getItem(headKey(hd)); let i = hd.idx; while (it.lines[i] && it.lines[i].hdr && it.lines[i + 1]) i++; out.push({ title: cleanText(it.lines[i].text), body: "Where you stopped, " + itemPlace(it.key) }); } catch {}
  try {
    const all = await fetch(R2.home + "feed.json?v=" + R2.build).then(r => r.json());
    for (let n = 0; n < 5; n++) { const x = all[Math.floor(Math.random() * all.length)], it = await getItem("a:" + x[0]); out.push({ title: it.lines.slice(x[1], x[2] + 1).map(l => cleanText(l.text)).join(" "), body: "ਅੰਗ " + paNum(x[0]), url: `?ang=${x[0]}&line=${x[1]}` }); }
  } catch {}
  return out;
}
/* the worker can't read the app's storage, so it is left a note */
let wroteAt = 0;
export async function leaveNote(fresh) {
  if (!window.caches) return; const s = get(); if (!s.on && !ls.get("r2-nudge", null)) return;
  try {
    const c = await caches.open(BOX), old = await c.match(R2.home + "_nudge").then(r => r ? r.json() : null, () => null);
    const say = fresh || !old || !old.say || Date.now() - wroteAt > 36e5 ? await words() : old.say; wroteAt = Date.now();
    await c.put(R2.home + "_nudge", new Response(JSON.stringify({ on: s.on, times: s.times, say, n: old ? old.n || 0 : 0, shown: old ? old.shown || {} : {}, day: now().today ? dayId(Date.now()) : "" })));
  } catch {}
}
/* while the app is alive */
let timer = 0;
export function arm() {
  clearTimeout(timer); const s = get(); if (!s.on || !("Notification" in window) || Notification.permission !== "granted") return;
  const t = Date.now(); let best = Infinity;
  s.times.filter(x => x[2]).forEach(([, hm]) => { const [a, b] = hm.split(":").map(Number), d = new Date(); d.setHours(a, b, 0, 0); if (d <= t) d.setDate(d.getDate() + 1); best = Math.min(best, d - t); });
  if (best < Infinity) timer = setTimeout(async () => { await leaveNote(); const r = await worker; if (r && r.active && document.visibilityState !== "visible") r.active.postMessage({ r2: "nudge" }); setTimeout(arm, 61e3); }, Math.min(best + 500, 2 ** 31 - 1));
}
export async function can() {
  if (!("Notification" in window) || !(await worker)) return "none";
  if (Notification.permission === "denied") return "denied";
  const r = await worker; let p = "";
  try { p = "periodicSync" in r ? (await navigator.permissions.query({ name: "periodic-background-sync" })).state : ""; } catch {}
  return p === "granted" ? "closed" : p ? (installed() ? "alive" : "install") : "alive";
}
async function turn(on) {
  const s = get();
  if (on) {
    if (!("Notification" in window)) { toast("This browser has no notifications. The calendar works everywhere."); return false; }
    if (await Notification.requestPermission() !== "granted") { toast("Notifications are off for this site in your browser's settings."); return false; }
  }
  s.on = on; ls.set("r2-nudge", s); await leaveNote(true); arm();
  const r = await worker; try { if (r && "periodicSync" in r) { if (on) await r.periodicSync.register("r2-nudge", { minInterval: 3 * 36e5 }); else await r.periodicSync.unregister("r2-nudge"); } } catch {}
  return true;
}
const SAY = {
  closed: "This browser can remind you with the app closed. It picks the moment itself, usually once a day, so it may be late.",
  install: "They come while the app is open in the background. Install the app from Chrome and they can also come when it is closed.",
  alive: "They come while the app is still open in the background. This browser doesn't let a web app wake up once it is closed, so add the times to your calendar too.",
  denied: "Notifications are blocked for this site. Allow them in the browser's site settings, or use your calendar.",
  none: "This browser has no notifications for web apps. Your calendar works everywhere.",
};
/* a daily entry in the phone's own calendar: it rings whether or not a browser is open */
const pad = n => String(n).padStart(2, "0");
function start(hm) { const [a, b] = hm.split(":").map(Number), d = new Date(); d.setHours(a, b, 0, 0); if (d < Date.now()) d.setDate(d.getDate() + 1); return d; }
const stamp = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
export const calLink = (name, hm) => { const d = start(hm), e = new Date(+d + 10 * 60e3); return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: "Gurbani, " + name.toLowerCase(), dates: stamp(d) + "/" + stamp(e), recur: "RRULE:FREQ=DAILY", details: "Read on from where you stopped: " + URL_() }); };
export function ics(times) {
  const ev = times.map(([n, hm], i) => ["BEGIN:VEVENT", `UID:r2-${i}-${hm.replace(":", "")}@readgurbani-r2`, "DTSTAMP:" + stamp(new Date()), "DTSTART:" + stamp(start(hm)), "DURATION:PT10M", "RRULE:FREQ=DAILY", "SUMMARY:Gurbani\\, " + n.toLowerCase(), "DESCRIPTION:" + URL_(), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Gurbani", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].join("\r\n"));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ReadGurbani r2//EN", ...ev, "END:VCALENDAR", ""].join("\r\n");
}
export function nudgeBox() {
  const w = h("div");
  const paint = () => {
    const s = get(); w.textContent = "";
    const note = h("p", { class: "note", style: "padding:2px 0 8px" });
    w.append(set("Reminders", "They carry a pankti, and stay away on a day already on your line.", seg([[true, "On"], [false, "Off"]], s.on, async v => { await turn(v); paint(); }, "Reminders")));
    s.times.forEach((t, i) => {
      const inp = h("input", { type: "time", value: t[1], "aria-label": t[0] + " time", on: { change: e => { if (!e.target.value) return; const q = get(); q.times[i][1] = e.target.value; ls.set("r2-nudge", q); leaveNote(); arm(); paint(); } } });
      w.append(h("div", { class: "nudge" }, h("button", { class: "tick" + (t[2] ? " on" : ""), role: "checkbox", "aria-checked": String(t[2]), tap: () => { const q = get(); q.times[i][2] = !q.times[i][2]; ls.set("r2-nudge", q); leaveNote(); arm(); paint(); } }, t[0]), inp));
    });
    w.append(note); can().then(c => { note.textContent = s.on || c === "none" || c === "denied" ? SAY[c] : ""; });
    const on = s.times.filter(t => t[2]);
    if (on.length) {
      w.append(h("div", { class: "part", style: "padding-top:10px" }, "Or in your phone's calendar, which always rings"), h("p", { class: "links" }, ...on.map(t => h("a", { class: "text-btn", href: calLink(t[0], t[1]), target: "_blank", rel: "noopener" }, "Add " + t[0])),
        h("button", { class: "text-btn", tap: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics(on)], { type: "text/calendar" })); a.download = "gurbani.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } }, "Another calendar")));
      if (s.on) w.append(h("button", { class: "plain", tap: async () => { await leaveNote(); const r = await worker; if (r && r.active) r.active.postMessage({ r2: "nudge", test: true }); } }, "Show me one now"));
    }
  };
  paint(); return w;
}
