/* places from another device, without a browser: node readgurbani/tools/test-places.mjs */
import fs from "fs"; import os from "os"; const R=new URL("../js/",import.meta.url).pathname, D0=fs.mkdtempSync(os.tmpdir()+"/rg-");
globalThis.innerHeight=700; globalThis.document={body:{dataset:{screen:"home"},classList:{contains:()=>false,toggle(){}}},addEventListener(){}}; globalThis.addEventListener=()=>{}; globalThis.window=globalThis; globalThis.setInterval=()=>0;
const L={},T=globalThis.T={heads:{},active:"paath:p",tops:{},lands:[],go:0,notes:[],hist:[],ls:{"history-dev":"lap"}};
T.bus={on:(e,f)=>(L[e]=L[e]||[]).push(f),emit:(e,...a)=>(L[e]||[]).forEach(f=>f(...a))};
T.set=(id,h,o={})=>{T.heads[id]=h;T.bus.emit("head",id,h,o)};
const M={util:"export const bus=T.bus,ls={get:(k,d)=>T.ls[k]??d,set(){}},previewText=x=>x;",store:"export const activeCtx=()=>T.active,headKey=h=>(h.mode==='bani'?'b:':'a:')+h.item,clearView=()=>{},getHead=(i=T.active)=>T.heads[i],getView=()=>null,setHead=T.set;",
stream:"export const stream={sections:[]},lineAtY=()=>null,lineEl=(k,i)=>k+'/'+i in T.tops?{getBoundingClientRect:()=>({top:T.tops[k+'/'+i]})}:null;",
data:"export const itemPlace=k=>k,peekItem=()=>null,baniKey=x=>'b:'+x,nextKey=()=>null,getItem=async()=>({lines:Array.from({length:800},(_,i)=>({start:i,text:'l'+i}))});",
engine:"export const app={landingUntil:0,hist:{},placeless:()=>false},readingY=()=>200,handReading=()=>true,arriveIn=()=>{},land=async(k,i)=>{T.lands.push(k+'/'+i);T.tops[k+'/'+i]=60;T.bus.emit('landed',k,i);return true};",
sync:"export const goThere=()=>{T.go++},offerPlace=()=>{};",ui:"export const holdHand=()=>()=>{},showFloat=(t)=>T.notes.push(t);",config:"export const BANIS=[{id:'japji'},{id:'jaap'}];",rounds:"export const after=k=>k==='b:japji'?'b:jaap':null,pos=()=>0,posOf=()=>0,sent=()=>false,standing=()=>false;",audio:"export const player={paused:true,el:{}};",
history:"export const sessions=()=>T.hist,addRange=(r,a,b)=>[...r,[a,b]],rangeCount=r=>r.reduce((s,[a,b])=>s+b-a+1,0);"};
for(const k in M)fs.writeFileSync(D0+"/"+k+".mjs",M[k]);
for(const f of ["switch","arrive","today","days"])fs.writeFileSync(D0+"/"+f+".mjs",fs.readFileSync(R+f+".js","utf8").replace(/"(gr|rg)\/(\w+)\.js"/g,'"./$2.mjs"'));
const A=await import(D0+"/arrive.mjs"),D=await import(D0+"/today.mjs"); let bad=0; const ok=(n,v)=>{console.log(v?"ok  ":"FAIL",n);if(!v)bad++};
// 37: the phone's pankti is in the page but below the screen
T.set("paath:p",{mode:"ang",item:1377,idx:9},{remote:true}); T.tops["a:1377/9"]=1900;
ok("old rule left the page where it was (the bug)", ("a:1377/9" in T.tops)===true && T.tops["a:1377/9"]>700);
A.toLatest(); ok("back to the page goes to the newest place",T.go===1);
await A.toPankti("a:1377",9); ok("a pankti below the screen: the page goes to it",T.lands.join()==="a:1377/9");
await A.toPankti("a:1377",9); ok("already there: the page stays",T.lands.length===1);
T.set("paath:p",{mode:"ang",item:1377,idx:12},{follow:true}); ok("reading on from it: no notice",!T.notes.length);
T.set("paath:p",{mode:"ang",item:1380,idx:2},{remote:true}); T.set("paath:p",{mode:"ang",item:1377,idx:14},{follow:true}); ok("scrolled over one never shown: a way back",T.notes.length===1);
// 39
const sit=(id,last,end)=>({id,start:end-6e5,end,act:6e5,items:{"b:jaap":{n:800,r:[[0,last]],last}}}),N=Date.now(),j=()=>T.heads["bani:jaap"];
T.hist=[sit("h1pho",57,N-3e5)]; await D.bringPlaces(); ok("Jaap Sahib from the phone",j().idx===57);
T.heads["bani:jaap"]={mode:"bani",item:"jaap",idx:120,ts:N}; await D.bringPlaces(); ok("an older sitting never wins",j().idx===120);
T.hist=[sit("h2lap",112,N+2e5)]; await D.bringPlaces(); ok("this device's own sitting changes nothing",j().idx===120);
T.hist=[sit("h3pho",2,N+3e5)]; await D.bringPlaces(); ok("a glance elsewhere is no reading",j().idx===120);
console.log(bad?"BAD":"ALL OK"); process.exit(bad);
