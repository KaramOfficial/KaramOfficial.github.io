/* the daily goal's counting, without a browser: node readgurbani/tools/test-goal.mjs */
import fs from "fs"; import os from "os"; const R=new URL("../js/",import.meta.url).pathname, D0=fs.mkdtempSync(os.tmpdir()+"/rg-");
globalThis.innerHeight=700; globalThis.document={body:{dataset:{screen:"home"},classList:{contains:()=>false}},addEventListener(){}}; globalThis.addEventListener=(e,f)=>{(globalThis.EV=globalThis.EV||{})[e]=f}; globalThis.window=globalThis; globalThis.setInterval=f=>{(globalThis.TICK=globalThis.TICK||[]).push(f);return 0};
const L={},T=globalThis.T={heads:{},active:"paath:p",tops:{},lands:[],go:0,notes:[],hist:[],ls:{"history-dev":"lap"}};
T.bus={on:(e,f)=>(L[e]=L[e]||[]).push(f),emit:(e,...a)=>(L[e]||[]).forEach(f=>f(...a))};
T.set=(id,h,o={})=>{T.heads[id]=h;T.bus.emit("head",id,h,o)};
const M={util:"export const bus=T.bus,ls={get:(k,d)=>T.ls[k]??d,set:(k,v)=>{T.ls[k]=v===null?undefined:JSON.parse(JSON.stringify(v))}},previewText=x=>x,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));",store:"export const activeCtx=()=>T.active,headKey=h=>(h.mode==='bani'?'b:':'a:')+h.item,clearView=()=>{},getHead=(i=T.active)=>T.heads[i],getView=()=>null,setHead=T.set;",
stream:"export const stream={sections:[{key:'b:japji'},{key:'b:jaap'}]},lineAtY=()=>T.eye,lineEl=(k,i)=>k+'/'+i in T.tops?{getBoundingClientRect:()=>({top:T.tops[k+'/'+i]})}:null;",
data:"export const itemPlace=k=>k,peekItem=k=>T.item,baniKey=x=>'b:'+x,nextKey=k=>k==='b:japji'?'b:jaap':null,getItem=async()=>({lines:Array.from({length:800},(_,i)=>({start:i,text:'l'+i}))});",
engine:"export const readingY=()=>200,handReading=()=>T.player.paused,arriveIn=()=>{},land=async(k,i)=>{T.lands.push(k+'/'+i);T.tops[k+'/'+i]=60;T.bus.emit('landed',k,i);return true};",
sync:"export const goThere=()=>{T.go++},offerPlace=()=>{};",ui:"export const showFloat=(t)=>T.notes.push(t);",config:"export const BANIS=[{id:'japji'},{id:'jaap'}],baniById=i=>BANIS.find(b=>b.id===i);",audio:"export const player=T.player;",
history:"export const sessions=()=>T.hist,addRange=(r,a,b)=>{const q=[...r,[a,b]].sort((x,y)=>x[0]-y[0]),o=[];for(const [x,y] of q){const l=o[o.length-1];l&&x<=l[1]+1?l[1]=Math.max(l[1],y):o.push([x,y])}return o},rangeCount=r=>r.reduce((s,[a,b])=>s+b-a+1,0);"};
T.player={paused:true,el:{playbackRate:1},get loops(){return !!(this.loopFn&&this.loopFn(this.key))}}; T.item={lines:Array.from({length:400},(_,i)=>({start:i*3,text:"l"+i}))};
for(const k in M)fs.writeFileSync(D0+"/"+k+".mjs",M[k]);
for(const f of ["today","goal","goalsync"])fs.writeFileSync(D0+"/"+f+".mjs",fs.readFileSync(R+f+".js","utf8").replace(/"(gr|rg)\/(\w+)\.js"/g,'"./$2.mjs"'));
let now=new Date(2026,11,26,20,0,0).getTime(); Date.now=()=>now; globalThis.scrollY=0; document.documentElement={scrollHeight:1e6};
const D=await import(D0+"/today.mjs"),G=await import(D0+"/goal.mjs"),P=T.player; let bad=0; const ok=(n,v,x="")=>{console.log(v?"ok  ":"FAIL",n,v?"":x);if(!v)bad++},done=()=>G.goal().done;
const at=(i,k="b:japji",s=1)=>{now+=s*1000;T.eye={key:k,idx:i};EV.scroll()},land=(i,k="b:japji")=>{T.bus.emit("landed",k,i);at(i,k)},walk=(a,b)=>{for(let i=a;i<=b;i+=2)at(i);at(b)};
walk(0,399); ok("no goal: nothing counted, nothing kept",G.goal()===null&&!T.ls["rg-goal-round"]&&!T.ls["rg-goal-days"]);
G.setGoal({bani:"japji",n:3}); land(0); walk(0,200); ok("half a round is none",done()===0); walk(200,399); ok("read to the end counts once",done()===1,done());
walk(395,399); at(3,"b:jaap"); ok("its last panktis again do not",done()===1,done());
land(0); land(390); walk(390,399); ok("a jump to the end is no round",done()===1,done());
land(0); walk(0,180); land(180); walk(180,399); ok("a round in two sittings counts once",done()===2,done());
ok("the next Bani does not count",(land(0,"b:jaap"),[...Array(200)].forEach((_,i)=>at(i*2,"b:jaap")),done()===2),done());
land(0); walk(0,300); now=new Date(2026,11,27,1,59).getTime(); ok("before 2 AM it is still the same day",done()===2); now=new Date(2026,11,27,2,1).getTime(); ok("at 2 AM the count starts again",done()===0); land(300); walk(300,399); ok("a round half read yesterday does not carry over",done()===0,done());
ok("yesterday keeps its two",G.goalWeek()[5].n===2,JSON.stringify(G.goalWeek()));
// by ear: the player loops as the reader's own does, looked at every 5 seconds
P.paused=false;P.key="b:japji";P.duration=1200;P.currentTime=0; let loops=0,went=null; for(let i=0;i<1100&&!went;i++){TICK.forEach(f=>f.name==="listen"&&f());now+=5000;P.currentTime+=5;if(P.currentTime>=1200){if(P.loops){loops++;P.currentTime-=1200}else{went=done();P.key="b:jaap";P.currentTime-=1200}}} TICK.forEach(f=>f.name==="listen"&&f());
ok("by ear: three rounds, two of them led into the next, then on to the next Bani",done()===3&&loops===2,done()+" rounds, "+loops+" loops");
P.key="b:japji";P.currentTime=0; ok("the day's number reached: no more by itself",!P.loops); G.setGoal({n:5,auto:false}); ok("Keep playing off: never by itself",!P.loops); G.setGoal({auto:true}); ok("on again: it does",P.loops); P.key="b:jaap"; ok("only that Bani",!P.loops);
G.addRound(1);G.addRound(-1); ok("Add one and its Undo",done()===3); G.setGoal(null); P.key="b:japji"; ok("stopped: as if never set",!P.loops&&G.goal()===null&&!Object.keys(T.heads).length);
// two devices on one account
const Y=await import(D0+"/goalsync.mjs"),day=Object.keys(G.goalState().days).pop(); G.setGoal({bani:"japji",n:15}); let doc={}; const mine=G.goalState(),up=()=>Object.assign(doc,Y.toDoc(doc,G.goalState(),"rg_goal_d_me")),down=()=>{const x=Y.fromDoc(doc,"rg_goal_d_me");G.takeGoal(x.goal,x.others)},t=()=>G.goal()&&done(),had=t();
up(); ok("what was counted here goes up",JSON.parse(doc.rg_goal_d_me)[day].japji===had&&JSON.parse(doc.rg_goal).g.n===15); ok("nothing more to send",!Object.keys(Y.toDoc(doc,G.goalState(),"rg_goal_d_me")).length);
doc.rg_goal_d_phone=JSON.stringify({[day]:{japji:4}}); down(); ok("the phone's four add up",t()===had+4,t()); down(); down(); ok("heard again, not counted again",t()===had+4); G.addRound(1); up(); down(); ok("one more here: one more in all, the phone's untouched",t()===had+5&&JSON.parse(doc.rg_goal_d_phone)[day].japji===4);
for(let i=0;i<40;i++)G.addRound(-1); ok("taken back, never below none",t()===0,t()); now+=1000; doc.rg_goal=JSON.stringify({g:{bani:"jaap",n:2,auto:true},ts:now}); down(); ok("a later goal from the phone is taken",G.goal().bani==="jaap"&&G.goal().n===2); doc.rg_goal=JSON.stringify({g:{bani:"japji",n:9,auto:true},ts:5}); down(); ok("an older one is not",G.goal().bani==="jaap"); now+=1000; G.setGoal(null); up(); ok("stopping it goes up too",JSON.parse(doc.rg_goal).g===null); down(); ok("and stays stopped",G.goal()===null);
console.log(bad?"BAD":"ALL OK"); process.exit(bad);
