// Fog: every company sees what it has charted itself and nothing else, whichever way one asks; and whose company is whose.
import assert from 'node:assert/strict'
import {Host,launder} from '../site/js/host/host.mjs'
import {Store} from '../site/js/host/store.mjs'
import {patch,unruns} from '../site/js/world/sync.mjs'
import * as R from '../site/js/world/rules.mjs'
const watcher=me=>({me,from:me,base:null,seq:-1,fulls:0,walk:[],say(e,t){const m=JSON.parse(t);if(e)return this.walk.push(m);if(m.full){this.base=m.full;this.base.t=unruns(this.base.t);this.base.isle=unruns(this.base.isle);this.fulls++}else{assert.equal(m.seq,this.seq,'no message is missed');patch(this.base,m.ops)}this.seq=m.seq+1;if(m.own)this.own=m.own;Object.assign(this.base,this.own)}})
const A='a'.repeat(64),B='b'.repeat(64),C='c'.repeat(64),D='d'.repeat(64)
let clock=1e12
const make=(store=new Store(),o={})=>new Host(store,{fog:true,log(){},now:()=>clock,...o})
const post=(h,me,c,path='act')=>{const r=h.ask({method:'POST',path,body:JSON.stringify(c),me});return r.type=='application/json'?{...JSON.parse(r.body),status:r.status}:{status:r.status,error:r.body}}
const store=new Store(),h=make(store);h.s=h.misty(h.begin({name:'Fog',seed:7,rivals:1,max:2}))
const a=watcher(A),b=watcher(B),c=watcher(C);for(const w of [a,b,c])h.enter(w)
assert.ok(a.base.t.every(x=>x=='?'),'before one has a company there is nothing to see')
const one=post(h,A,{kind:'join',name:'Ann',village:true}).id,two=post(h,B,{kind:'join',name:'Ben'}).id
assert.equal(a.base.you,one);assert.equal(b.base.you,two);assert.equal(c.base.you,null);assert.deepEqual(b.base.doors,{[one]:'sealed',[two]:'mine'})

// what a page holds, against the truth: nothing of what its company has not charted
function clean(w,own){
 const s=h.s,seen=own?R.chartOf(s,own):[],text=JSON.stringify(w.base);R.fit(s)
 for(let i=0;i<s.t.length;i++)if(!seen[i])assert.ok(w.base.t[i]=='?'&&w.base.isle[i]==-1,'tile '+i+' is dark');else assert.equal(w.base.t[i],s.t[i])
 for(const [i,o] of Object.entries(w.base.b))assert.ok(seen[i]&&w.base.isle[i]>=0,o.n+' at '+i+' is dark, or on no island')
 for(const i of [...Object.keys(w.base.roads),...Object.keys(w.base.young)])assert.ok(seen[i])
 w.base.ships.forEach((p,k)=>{const q=s.ships[k];if(!seen[q.at]){assert.ok(p.hidden);assert.deepEqual([p.cargo,p.path,p.route.stops,p.goal],[{},[],[],null])}if(q.owner!==own){assert.ok(p.path.every(j=>seen[j]));for(const g of ['want','errand','across'])assert.equal(p[g],undefined);assert.equal(p.route.stops.length,0)}})
 s.isles.forEach((I,k)=>{if(R.lands(s)[k].some(j=>seen[j])||I.owner===own&&own)return assert.equal(w.base.isles[k].name,I.name);assert.equal(w.base.isles[k].name,'Uncharted island');assert.equal(w.base.isles[k].owner,null);assert.deepEqual(w.base.isles[k].stock,{});for(const l of w.base.log)assert.ok(l.c===own||!l.m.includes(I.name),l.m)})
 for(const l of w.base.log)assert.ok(l.c==null||l.c===own)
 for(const k of ['charts','locks','playing','seed','sown','home','seen'])assert.equal(w.base[k],undefined,k)
 for(const id in h.keys)assert.ok(!text.includes(id),'no lock is told');assert.deepEqual(w.base.pics??null,own?h.lock(own).pics:null,'a passcode is told to its own company alone');for(const m of [A,B,C])assert.ok(!text.includes(m),'nor any secret')
}
const all=()=>{clean(a,one);clean(b,two);clean(c,null)}
all()
const count=l=>l.reduce((a,b)=>a+!!b,0),mineOf=id=>count(h.s.charts[id])
assert.ok(mineOf(one)>100&&mineOf(two)>100)
const only=(x,y)=>h.s.charts[x].findIndex((on,i)=>on&&!h.s.charts[y][i])
assert.ok(only(one,two)>=0&&only(two,one)>=0,'the two charts differ')

// Ben explores; Ann's chart stays as it was
const ship=h.s.ships.findIndex(p=>p.owner===two),was=mineOf(one),had=mineOf(two)
const far=h.s.charts[two].findIndex((on,i)=>!on&&h.s.t[i]=='~'&&Math.hypot(R.xy(i)[0]-R.xy(h.s.ships[ship].at)[0],R.xy(i)[1]-R.xy(h.s.ships[ship].at)[1])>40)
assert.equal(post(h,B,{who:two,kind:'sail',ship,i:far}).status,200)
for(let k=0;k<400;k++){h.step();if(k%80==0)all()}
all();assert.ok(mineOf(two)>had+200,'sailing charts');const annShips=h.s.ships.filter(p=>p.owner===one).every(p=>!p.path.length);if(annShips)assert.equal(mineOf(one),was,'but not for others')
for(const id of [one,two])assert.ok(h.s.charts[id].every((on,i)=>!on||h.s.seen[i]),'what one has seen somebody has seen')

// orders about what is dark say nothing of it
const town=+Object.keys(h.s.b).find(i=>h.s.b[i].n=='hall'&&R.lands(h.s)[h.s.isle[i]].every(j=>!h.s.charts[two][j]))
if(Number.isInteger(town)){
 const k=h.s.isle[town],I=h.s.isles[k],whose=h.s.co[I.owner].name;for(const o of [{kind:'remove',i:town},{kind:'upgrade',i:town},{kind:'pause',i:town},{kind:'dress',i:town,look:null},{kind:'build',name:'outpost',i:town},{kind:'build',name:'stonehouse',i:town},{kind:'kit',ship,i:town},{kind:'road',a:town,b:town+1},{kind:'road',a:h.s.charts[two].findIndex((on,i)=>on&&h.s.t[i]=='.'),b:town},{kind:'rise',i:town,on:true},...['clear','unroad','plant','upgrade','pave'].map(op=>({kind:'area',op,a:town,b:town+1})),{kind:'orders',isle:k},{kind:'hold',isle:k,on:true},{kind:'welcome',isle:k,on:true},{kind:'route',ship,stops:[{isle:k,load:{},unload:{}}]},{kind:'trade',i:town},{kind:'launch',i:town},{kind:'give',i:town,good:'coin'}]){
  const r=post(h,B,{who:two,...o});assert.equal(r.status,400,o.kind+' '+o.name);assert.ok(!r.error.includes(whose)&&!r.error.includes(I.name),o.kind+': '+r.error)
 }
}else assert.fail('some town should be out of Ben’s sight')
// no other way in
for(const p of ['worlds/current','files/current','files/names/current'])assert.equal(h.ask({path:p,me:B}).status,403,p)
assert.equal(post(h,B,{op:'save',name:'Kept',who:two},'world').status,200);assert.equal(h.ask({path:'worlds/saves/kept',me:B}).status,403)
const L=h.ask({path:'worlds',me:B}).body;for(const x of ['"sown"','"locks"','"seed"','"charts"',A,B])assert.ok(!L.includes(x),x)

// --- whose company is whose
assert.equal(post(h,B,{who:one,kind:'style',style:'nordic'}).status,400,'one cannot run the company of another')
assert.equal(post(h,B,{who:one,kind:'passcode',pics:['fish','fish']}).status,400);assert.equal(b.base.you,two);assert.equal(a.base.pics,null);assert.equal(b.base.doors[one],'sealed');for(const pics of [undefined,null,['fish','iron']])assert.match(post(h,C,{who:one,kind:'pick',pics}).error,/no passcode yet/)
for(const pics of [undefined,'fish',['fish'],['fish','iron','ore'],['fish','coin'],['fish','__proto__'],[['fish'],'iron']])assert.equal(post(h,A,{who:one,kind:'passcode',pics}).status,400);const code=['fish','iron'];assert.equal(post(h,A,{who:one,kind:'passcode',pics:code}).status,200);assert.equal(b.base.doors[one],'shut');clean(a,one);clean(b,two)
for(const pics of [undefined,['iron','fish'],['fish'],['fish','fish']])assert.equal(post(h,C,{who:one,kind:'pick',pics}).status,400);clock+=6e3;assert.equal(post(h,C,{who:one,kind:'pick',pics:code}).status,200);assert.equal(c.base.you,one);clean(c,one);assert.equal(c.base.t.join(''),a.base.t.join(''),'both see the same')
assert.equal(post(h,A,{who:one,kind:'passcode',pics:code}).status,200);assert.equal(c.base.you,one,'the same one again changes nothing');const next=['wool','wool'];assert.equal(post(h,A,{who:one,kind:'passcode',pics:next}).status,200);assert.equal(c.base.you,null,'a new passcode sends the others out');assert.equal(a.base.you,one);clean(c,null);assert.equal(post(h,C,{who:one,kind:'pick',pics:code}).status,400)
assert.equal(post(h,C,{who:one,kind:'pick',pics:next}).status,200)
// who tries them all has to wait longer and longer; whoever is in, and every other company, notices nothing; an admin needs none
{let n=0;const pics=['ore','ore'],from=clock;while(n<60){const e=post(h,D,{who:one,kind:'pick',pics}).error;if(/Too many/.test(e)){assert.match(post(h,D,{who:one,kind:'pick',pics:next}).error,/Too many/,'not even the right one');clock+=1e3}else n++}
 assert.ok((clock-from)/n>400e3,'some ten minutes a try');assert.equal(post(h,A,{who:one,kind:'style',style:'nordic'}).status,200);assert.match(post(h,D,{who:two,kind:'pick',pics}).error,/no passcode/)
 assert.equal(h.ask({method:'POST',path:'act',body:JSON.stringify({who:one,kind:'pick'}),me:D,role:'player'}).status,400);assert.equal(h.ask({method:'POST',path:'act',body:JSON.stringify({who:one,kind:'pick'}),me:D,role:'admin'}).status,200);assert.equal(h.plays(D),one);h.lock(one).keys=h.lock(one).keys.filter(k=>k!==D);clock+=6e5}
// worlds are for admins, where there are any
{const o=make(new Store(),{admins:true}),go=(role,c,path='world')=>o.ask({method:'POST',path,body:JSON.stringify(c),me:A,role});post(o,A,{kind:'join',name:'x'});assert.equal(go('admin',{op:'save',name:'One'}).status,200);const id=o.s.id
 for(const c of [{op:'new'},{op:'save',name:'Two'},{op:'rename',name:'Two'},{op:'sea',max:4},{op:'load',file:'saves/one'},{op:'delete',file:'saves/one'},{op:'bring',text:'{}'}])assert.equal(go('player',c).status,403,c.op);assert.equal(o.s.id,id);assert.ok(o.store.has('saves/one'))
 const P=JSON.parse(o.ask({path:'worlds',me:A,role:'player'}).body);assert.deepEqual(Object.keys(P),['current','admin','admins']);assert.equal(JSON.parse(o.ask({path:'worlds',me:A,role:'admin'}).body).take,true);for(const p of ['worlds/current','files/current','files/saves/one'])assert.deepEqual(['player','admin'].map(role=>o.ask({path:p,me:A,role}).status),[403,200],p)
 const w=watcher(A);w.role='admin';o.enter(w);assert.equal(w.base.admin,true);assert.equal(go('admin',{op:'new',name:'Next'}).status,200);assert.notEqual(o.s.id,id)}
const rival=Object.keys(h.s.co).find(id=>h.s.co[id].ai);if(rival)assert.equal(post(h,C,{who:rival,kind:'pick'}).status,400)
for(const who of ['__proto__','constructor','c99',null,7])assert.equal(post(h,C,{who,kind:'pick'}).status,400)

// --- the board shifts, a restart, and a world that comes from where all shared a chart
const s0=structuredClone(h.s),marks=id=>{const l=[],[x,y]=R.originOf(h.s);h.s.charts[id].forEach((on,i)=>{if(on)l.push((R.xy(i)[0]-x)+','+(R.xy(i)[1]-y))});return l.sort()}
const m0=marks(two);for(const q of [[-1,0],[0,-1]])if(R.widen(h.s,...q))break;assert.deepEqual(marks(two),m0,'a chart moves with its board');h.step();clean(a,one);clean(b,two)
h.save();const again=make(store);for(const c in h.s.charts)assert.ok(again.s.charts[c].length===h.s.t.length&&again.s.charts[c].every((on,i)=>!!on===!!h.s.charts[c][i]));assert.equal(again.plays(B),two);const b2=watcher(B);again.enter(b2);assert.equal(b2.base.you,two)
const open_=new Host(new Store([['world',{text:JSON.stringify((({charts,locks,playing,...o})=>o)(s0)),when:1}]]),{fog:true,log(){}});assert.ok(open_.s.charts[one].every((on,i)=>!!on===!!s0.seen[i]));assert.equal(open_.s.charts[rival],undefined)
const x=watcher(D);open_.enter(x);assert.deepEqual(x.base.doors,{[one]:'free',[two]:'free'});assert.equal(post(open_,D,{who:two,kind:'pick'}).status,200);assert.equal(x.base.you,two);assert.equal(post(open_,A,{who:two,kind:'pick'}).status,400,'who comes first has it')
// without fog the charts are gone and all see what anybody saw; alone nobody is asked for anything
const plain=new Host(new Store([...store.all]),{log(){}});assert.equal(plain.s.charts,undefined);const p=watcher(undefined);plain.enter(p);assert.equal(p.base.doors,undefined);assert.equal(p.base.tally,undefined);assert.equal(post(plain,null,{who:one,kind:'style',style:'nordic'}).status,200)
const file=plain.ask({path:'files/current'}).body;for(const v of [A,B,...Object.keys(h.keys),'"locks"','"charts"','"playing"'])assert.ok(!file.includes(v),'a file tells nobody’s secrets')
// a ship of somebody else's in plain sight does not say where she is bound
{const s=h.s,p=s.ships.find(p=>p.owner===two&&!p.cart),was={...p};R.reveal(s,p.at,3,one);const dark=s.charts[one].findIndex((on,i)=>!on&&s.t[i]=='~')
 Object.assign(p,{goal:dark,want:[9,9],across:[dark],path:[dark],errand:{k:0,to:dark},st:'Bound for '+s.isles[s.isles.findIndex((_,k)=>!R.lands(s)[k].some(j=>s.charts[one][j]))].name,route:{stops:[{isle:1,load:{fish:3},unload:{}}],on:true,k:0}});h.send()
 const told=a.base.ships[s.ships.indexOf(p)];assert.ok(!told.hidden);assert.equal(told.st,'Sailing');clean(a,one);assert.equal(b.base.ships[s.ships.indexOf(p)].goal,dark,'her own company knows');Object.assign(p,was);for(const k of ['want','across','errand'])if(!(k in was))delete p[k]}
// a hall of which a ship sees no more than one corner is no reason for the page to fall over
{const o=make(new Store()),w=watcher(B);o.enter(w);const ann=post(o,A,{kind:'join',name:'Ann',village:true}).id,ben=post(o,B,{kind:'join',name:'Ben'}).id,s=o.s,hall=+Object.keys(s.b).find(i=>s.b[i].n=='hall'),tiles=R.footprint(hall,'hall',s.b[hall].rot)
 s.charts[ben][tiles.at(-1)]=1;for(const j of tiles.slice(0,-1))s.charts[ben][j]=0;o.views.clear();o.enter(w);assert.ok(ann&&w.base.t[tiles.at(-1)]!='?');assert.equal(w.base.b[hall],undefined);R.derive({...w.base,seen:w.base.t.map(x=>x!='?')});R.reveal(s,hall,4,ben);o.step();assert.equal(w.base.b[hall].n,'hall','and there it is once she comes closer');R.fit(h.s)}
// an island that is parted, or joined by a pier, is known at once to who can see it
{const o=make(new Store()),w=watcher(A);o.enter(w);const id=post(o,A,{kind:'join',name:'x'}).id,s=o.s,seen=s.charts[id],k=s.isle.find((k,i)=>k>=0&&seen[i]),n=s.isles.length;o.step();assert.equal(w.base.isles[k].name,s.isles[k].name)
 s.isles.push({...s.isles[k],name:'Newly parted'});for(let i=0;i<s.isle.length;i++)if(s.isle[i]===k)s.isle[i]=n;s.ver++;o.step();assert.equal(w.base.isles[n].name,'Newly parted');assert.ok(w.base.isle.every((v,i)=>v===(seen[i]?s.isle[i]:-1)));R.fit(h.s)}
// the Great Beacon is everyone's: wherever it is laid, all may see it and give to it, also who comes later
{const s=h.s;const k=R.islands(s,one)[0],hall=+Object.keys(s.b).find(i=>s.b[i].n=='hall'&&s.isle[i]===k);s.b[hall]={...s.b[hall]};const house=Object.keys(s.b).find(i=>s.b[i].n=='house'&&s.isle[i]===k);Object.assign(s.b[house],{tier:2,pop:200});s.isles[k].stock.stone=50;s.co[one].coin=9999;s.co[two].coin=500
 let at_=-1;for(const i of R.lands(s)[k])if(!R.canBuild(s,one,'beacon',i).err){at_=i;break}
 assert.ok(at_>=0,'a place for it');assert.ok(!s.charts[two][at_]);h.send();assert.ok(R.census(b.base).by[2]>=100,'the page knows how many merchants there are, though it cannot see their houses')
 assert.equal(post(h,A,{who:one,kind:'build',name:'beacon',i:at_}).status,200);assert.ok(s.charts[two][at_]);assert.equal(a.base.b[at_].n,'beacon','who gave the order sees it at once');h.step();assert.equal(b.base.b[at_].n,'beacon','the others half a second later');assert.equal(post(h,B,{who:two,kind:'give',i:at_,good:'coin',n:100}).status,200)
 const w=watcher(D);h.enter(w);const three=post(h,D,{kind:'join',name:'Cat'}).id;assert.ok(s.charts[three][at_]);clean(w,three);clean(b,two)}
// --- a new passcode stays new: an old save brings nobody back, and no save holds a secret
{const o=make(new Store());const ann=post(o,A,{kind:'join',name:'Ann'}).id,first=['ore','milk'];post(o,A,{who:ann,kind:'passcode',pics:first});assert.equal(post(o,B,{who:ann,kind:'pick',pics:first}).status,200);assert.equal(post(o,B,{op:'save',name:'Then',who:ann},'world').status,200)
 assert.ok(!/pics|"keys"/.test(JSON.stringify(o.store.get('saves/then'))));post(o,A,{who:ann,kind:'passcode',pics:['milk','ore']});assert.equal(o.plays(B),null);assert.equal(post(o,B,{op:'load',file:'saves/then'},'world').status,200);assert.equal(o.plays(B),null,'sent out is sent out');assert.equal(o.plays(A),ann)}
// --- out for a walk: a name belongs to the browser that took it
{const o=make(new Store()),got=[],crowd={all:new Map(),enter(id,c){this.all.set(id,c)},leave(id){this.all.delete(id)},take(c){got.push(c.id)},tell(){}};o.crowd=crowd;const w=[watcher(A),watcher(B)];o.enter(w[0],'wannannann');o.enter(w[1],'wannannann')
 assert.equal(post(o,B,{id:'wannannann',at:[1,1,0,0,0]},'walk').status,400);assert.equal(o.ask({method:'POST',path:'walk',body:'{"id":"wannannann"}',me:A}).status,204);assert.deepEqual(got,['wannannann'])
 o.leave(w[1],'wannannann');assert.ok(crowd.all.has('wannannann'));const again=watcher(A);o.enter(again,'wannannann');o.leave(w[0],'wannannann');assert.equal(o.ask({method:'POST',path:'walk',body:'{"id":"wannannann"}',me:A}).status,204,'a line that came back');o.leave(again,'wannannann');assert.equal(o.out.size,0)}
// --- a page is told no more often than need be: one view for all who play no company, and a full one only for who comes
{const o=make(new Store()),l=[A,B,C,D].map(watcher);for(const w of l)o.enter(w);assert.equal(o.views.size,1);assert.deepEqual(l.map(w=>w.fulls),[1,1,1,1]);o.step();assert.deepEqual(l.map(w=>w.fulls),[1,1,1,1]);const e=watcher('e');o.enter(e);assert.deepEqual(l.map(w=>w.fulls),[1,1,1,1]);assert.equal(e.fulls,1);assert.equal(l[0].base.online,5)}
// --- no room for ever more companies, and a world from a file with too many of them, or a trader bound for nowhere, stays out
{const o=make(new Store());let k=0;while(k<200&&post(o,A,{kind:'join',name:'x'}).status==200)k++;assert.equal(k,R.COMPANIES);const all=Array.from({length:200},()=>'#000000');for(const c of all.keys())all[c]=R.freeColor(all.slice(0,c));assert.match(R.freeColor(all),/^#/)
 const p=new Host(new Store(),{log(){}});post(p,null,{kind:'join',name:'x',village:true});const w=JSON.stringify(p.s);assert.ok(launder(w));const with_=f=>{const c=JSON.parse(w);f(c);return JSON.stringify(c)}
 assert.throws(()=>launder(with_(c=>{for(let k=2;k<300;k++)c.co['c'+k]={...c.co.c1}})));for(const v of [-1,.5,1e9,'x',null])assert.throws(()=>launder(with_(c=>Object.assign(c.merchant,{calls:[v],wait:900}))),/not a Saltpine world/,'bound for '+v)}
// --- what is saved in a hurry is the same as what is saved with care
{const o=make(new Store(),{calm:true});o.s=o.misty(o.begin({name:'q',seed:4,max:2}));const w=watcher(A);o.enter(w);const id=post(o,A,{kind:'join',name:'x',village:true}).id;const read=()=>{const s=o.store.get('world');return JSON.stringify(s)}
 for(let k=0;k<300;k++){o.step();if(k%37==5){const i=o.s.ships.findIndex(p=>p.owner===id);post(o,A,{who:id,kind:'sail',ship:i,i:R.near(o.s.ships[i].at,14)[k%200]});const f=R.lands(o.s)[R.islands(o.s,id)[0]].find(j=>o.s.t[j]=='T');if(f)post(o,A,{who:id,kind:'remove',i:f})}if(k%50==9){o.save(true);const a=read();o.save();assert.equal(a,read())}}}
console.log('The fog holds')
