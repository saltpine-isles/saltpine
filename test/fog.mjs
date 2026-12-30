// Fog: every company sees what it has charted itself and nothing else, whichever way one asks; and whose company is whose.
import assert from 'node:assert/strict'
import {Host} from '../site/js/host/host.mjs'
import {Store} from '../site/js/host/store.mjs'
import {patch,unruns} from '../site/js/world/sync.mjs'
import * as R from '../site/js/world/rules.mjs'
const watcher=me=>({me,from:me,base:null,seq:-1,fulls:0,say(e,t){if(e)return;const m=JSON.parse(t);if(m.full){this.base=m.full;this.base.t=unruns(this.base.t);this.base.isle=unruns(this.base.isle);this.fulls++}else{assert.equal(m.seq,this.seq,'no message is missed');patch(this.base,m.ops)}this.seq=m.seq+1}})
const A='a'.repeat(64),B='b'.repeat(64),C='c'.repeat(64),D='d'.repeat(64)
const make=(store=new Store(),o={})=>new Host(store,{fog:true,log(){},...o})
const post=(h,me,c,path='act')=>{const r=h.ask({method:'POST',path,body:JSON.stringify(c),me});return r.type=='application/json'?{...JSON.parse(r.body),status:r.status}:{status:r.status,error:r.body}}
const store=new Store(),h=make(store);h.s=h.misty(h.begin({name:'Fog',seed:7,rivals:1,max:2}))
const a=watcher(A),b=watcher(B),c=watcher(C);for(const w of [a,b,c])h.enter(w)
assert.ok(a.base.t.every(x=>x=='?'),'before one has a company there is nothing to see')
const one=post(h,A,{kind:'join',name:'Ann',village:true}).id,two=post(h,B,{kind:'join',name:'Ben'}).id
assert.equal(a.base.you,one);assert.equal(b.base.you,two);assert.equal(c.base.you,null);assert.deepEqual(b.base.doors,{[one]:'shut',[two]:'mine'})

// what a page holds, against the truth: nothing of what its company has not charted
function clean(w,own){
 const s=h.s,seen=own?R.chartOf(s,own):[],text=JSON.stringify(w.base);R.fit(s)
 for(let i=0;i<s.t.length;i++)if(!seen[i])assert.ok(w.base.t[i]=='?'&&w.base.isle[i]==-1,'tile '+i+' is dark');else assert.equal(w.base.t[i],s.t[i])
 for(const [i,o] of Object.entries(w.base.b))assert.ok(R.footprint(+i,o.n,o.rot).some(j=>seen[j]),o.n+' at '+i+' is dark')
 for(const i of [...Object.keys(w.base.roads),...Object.keys(w.base.young)])assert.ok(seen[i])
 w.base.ships.forEach((p,k)=>{const q=s.ships[k];if(!seen[q.at]){assert.ok(p.hidden);assert.deepEqual([p.cargo,p.path,p.route.stops,p.goal],[{},[],[],null])}if(q.owner!==own){assert.ok(p.path.every(j=>seen[j]));for(const g of ['want','errand','across'])assert.equal(p[g],undefined);assert.equal(p.route.stops.length,0)}})
 s.isles.forEach((I,k)=>{if(R.lands(s)[k].some(j=>seen[j])||I.owner===own&&own)return assert.equal(w.base.isles[k].name,I.name);assert.equal(w.base.isles[k].name,'Uncharted island');assert.equal(w.base.isles[k].owner,null);assert.deepEqual(w.base.isles[k].stock,{});for(const l of w.base.log)assert.ok(l.c===own||!l.m.includes(I.name),l.m)})
 for(const l of w.base.log)assert.ok(l.c==null||l.c===own)
 for(const k of ['charts','locks','playing','seed','sown','home','seen'])assert.equal(w.base[k],undefined,k)
 for(const l of Object.values(s.locks||{}))assert.ok(!text.includes(l.code),'no code is told');for(const m of [A,B,C])assert.ok(!text.includes(m),'nor any secret')
}
const all=()=>{clean(a,one);clean(b,two);clean(c,null)}
all()
const count=l=>l.filter(Boolean).length,mineOf=id=>count(h.s.charts[id])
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
assert.equal(post(h,B,{who:one,kind:'code'}).status,400);assert.equal(post(h,B,{who:one,kind:'pick'}).status,400);assert.equal(post(h,B,{who:one,kind:'pick',code:'AAAA-BBBB-CCCC'}).status,400);assert.equal(b.base.you,two)
const code=post(h,A,{who:one,kind:'code'}).code;assert.match(code,/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
assert.equal(post(h,C,{who:one,kind:'pick',code:code.toLowerCase().replace(/-/g,' ')}).status,200);assert.equal(c.base.you,one);clean(c,one);assert.deepEqual(c.base.t,a.base.t,'both see the same')
const next=post(h,A,{who:one,kind:'code',new:true}).code;assert.notEqual(next,code);assert.equal(c.base.you,null,'a new code sends the others out');clean(c,null);assert.equal(post(h,C,{who:one,kind:'pick',code}).status,400)
for(let k=0;k<30;k++)post(h,D,{who:one,kind:'pick',code:'WRONG'+k});assert.match(post(h,C,{who:one,kind:'pick',code:next}).error,/Too many/,'guessing is slowed down');h.tries=0;assert.equal(post(h,C,{who:one,kind:'pick',code:next}).status,200)
const rival=Object.keys(h.s.co).find(id=>h.s.co[id].ai);if(rival)assert.equal(post(h,C,{who:rival,kind:'pick'}).status,400)
for(const who of ['__proto__','constructor','c99',null,7])assert.equal(post(h,C,{who,kind:'pick'}).status,400)

// --- the board shifts, a restart, and a world that comes from where all shared a chart
const s0=structuredClone(h.s),marks=id=>h.s.charts[id].flatMap((on,i)=>on?[[R.xy(i)[0]-R.originOf(h.s)[0],R.xy(i)[1]-R.originOf(h.s)[1]].join()]:[]).sort()
const m0=marks(two);for(const q of [[-1,0],[0,-1]])if(R.widen(h.s,...q))break;assert.deepEqual(marks(two),m0,'a chart moves with its board');h.step();clean(a,one);clean(b,two)
h.save();const again=make(store);assert.deepEqual(again.s.charts,h.s.charts);assert.equal(again.plays(B),two);const b2=watcher(B);again.enter(b2);assert.equal(b2.base.you,two)
const open_=new Host(new Store([['world',{text:JSON.stringify((({charts,locks,playing,...o})=>o)(s0)),when:1}]]),{fog:true,log(){}});assert.deepEqual(open_.s.charts[one],s0.seen);assert.equal(open_.s.charts[rival],undefined)
const x=watcher(D);open_.enter(x);assert.deepEqual(x.base.doors,{[one]:'free',[two]:'free'});assert.equal(post(open_,D,{who:two,kind:'pick'}).status,200);assert.equal(x.base.you,two);assert.equal(post(open_,A,{who:two,kind:'pick'}).status,400,'who comes first has it')
// without fog the charts are gone and all see what anybody saw; alone nobody is asked for anything
const plain=new Host(new Store([...store.all]),{log(){}});assert.equal(plain.s.charts,undefined);const p=watcher(undefined);plain.enter(p);assert.equal(p.base.doors,undefined);assert.equal(p.base.tally,undefined);assert.equal(post(plain,null,{who:one,kind:'style',style:'nordic'}).status,200)
const file=plain.ask({path:'files/current'}).body;for(const v of [A,B,next,'"locks"','"charts"','"playing"'])assert.ok(!file.includes(v),'a file tells nobody’s secrets')
// a ship of somebody else's in plain sight does not say where she is bound
{const s=h.s,p=s.ships.find(p=>p.owner===two&&!p.cart),was={...p};R.reveal(s,p.at,3,one);const dark=s.charts[one].findIndex((on,i)=>!on&&s.t[i]=='~')
 Object.assign(p,{goal:dark,want:[9,9],across:[dark],path:[dark],errand:{k:0,to:dark},st:'Bound for '+s.isles[s.isles.findIndex((_,k)=>!R.lands(s)[k].some(j=>s.charts[one][j]))].name,route:{stops:[{isle:1,load:{fish:3},unload:{}}],on:true,k:0}});h.send(true)
 const told=a.base.ships[s.ships.indexOf(p)];assert.ok(!told.hidden);assert.equal(told.st,'Sailing');clean(a,one);assert.equal(b.base.ships[s.ships.indexOf(p)].goal,dark,'her own company knows');Object.assign(p,was);for(const k of ['want','across','errand'])if(!(k in was))delete p[k]}
// the Great Beacon is everyone's: wherever it is laid, all may see it and give to it, also who comes later
{const s=h.s;const k=R.islands(s,one)[0],hall=+Object.keys(s.b).find(i=>s.b[i].n=='hall'&&s.isle[i]===k);s.b[hall]={...s.b[hall]};const house=Object.keys(s.b).find(i=>s.b[i].n=='house'&&s.isle[i]===k);Object.assign(s.b[house],{tier:2,pop:200});s.isles[k].stock.stone=50;s.co[one].coin=9999;s.co[two].coin=500
 let at_=-1;for(const i of R.lands(s)[k])if(!R.canBuild(s,one,'beacon',i).err){at_=i;break}
 assert.ok(at_>=0,'a place for it');assert.ok(!s.charts[two][at_]);h.send();assert.ok(R.census(b.base).by[2]>=100,'the page knows how many merchants there are, though it cannot see their houses')
 assert.equal(post(h,A,{who:one,kind:'build',name:'beacon',i:at_}).status,200);assert.ok(s.charts[two][at_]);assert.equal(b.base.b[at_].n,'beacon');assert.equal(post(h,B,{who:two,kind:'give',i:at_,good:'coin',n:100}).status,200)
 const w=watcher(D);h.enter(w);const three=post(h,D,{kind:'join',name:'Cat'}).id;assert.ok(s.charts[three][at_]);clean(w,three);clean(b,two)}
console.log('The fog holds')
