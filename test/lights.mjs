// The lights across the sea: what comes after the Great Beacon. A whole chain is lit here, in the fog and without it.
import assert from 'node:assert/strict'
import {Host,launder} from '../site/js/host/host.mjs'
import {Store} from '../site/js/host/store.mjs'
import {patch,unruns} from '../site/js/world/sync.mjs'
import * as R from '../site/js/world/rules.mjs'
const watcher=me=>({me,from:me,base:null,say(e,t){const m=JSON.parse(t);if(e)return;if(m.full){this.base=m.full;this.base.t=unruns(this.base.t);this.base.isle=unruns(this.base.isle)}else if(m.ops)patch(this.base,m.ops)}})
const A='a'.repeat(64),B='b'.repeat(64),D='d'.repeat(64)
const post=(h,me,c,path='act')=>{const r=h.ask({method:'POST',path,body:JSON.stringify(c),me});return r.type=='application/json'?{...JSON.parse(r.body),status:r.status}:{status:r.status,error:r.body}}
const count=l=>l.reduce((a,b)=>a+!!b,0)

// --- wishes that make sense: goods there are, and something for everybody to do
for(const [w,{goal,say}] of Object.entries(R.WISHES)){assert.ok(say&&Object.keys(goal).length,w);for(const [g,v] of Object.entries(goal))assert.ok((R.goods[g]&&!R.goods[g].brand||R.spirits[g])&&v>0&&v<=R.HULLS.ship.cap,w+' wants '+g)}

function chain({fog,seed,max}){
 const h=new Host(new Store(),{fog,log(){},now:()=>1e12});h.s=h.misty(h.begin({name:'Lights',seed,rivals:1,max}))
 const s=h.s,a=watcher(A),b=watcher(B);h.enter(a);h.enter(b)
 const one=post(h,A,{kind:'join',name:'Ann',village:true}).id,two=post(h,B,{kind:'join',name:'Ben'}).id,seen=c=>R.chartOf(s,c)
 const act=(me,who,c)=>post(h,me,{who,...c}),rich=()=>{s.co[one].coin=s.co[two].coin=1e5}
 const free=(c,k,n)=>{const all=R.lands(s)[k];return all.find(i=>!R.canBuild(s,c,n,i).err)}
 // the Beacon, as if it had been lit long ago
 const home=R.islands(s,one)[0],spot=R.lands(s)[home].find(i=>s.t[i]=='.'&&R.derive(s).occ[i]<0&&!s.roads[i]&&R.side(i).some(j=>s.t[j]=='~'))
 rich();s.co[one].level=3;s.isles[home].stock={timber:50,stone:50,tools:30}
 const early=act(A,one,{kind:'build',name:'light',i:spot});assert.equal(early.status,400);assert.match(early.error,/Great Beacon/,'not before the Beacon is lit')
 s.b[spot]={n:'beacon',rot:0,since:s.tick,fund:{...R.BEACON.goal},lit:true};s.won=true;s.ver++
 const near=R.lands(s)[home].map(i=>R.canBuild(s,one,'light',i).err).find(e=>/Too near/.test(e||''));assert.ok(near,'none beside the Beacon')
 assert.ok(!R.unlocked(s,Object.keys(s.co).find(c=>s.co[c].ai),'light'),'the neighbors build none')
 // islands for it: Ann takes them, far from one another
 const need=R.lightsNeeded(s),wishes=[],made=[]
 for(let n=1;n<=need;n++){
  let k=-1,i;s.tick+=R.MINUTE
  for(let j=0;j<s.isles.length&&k<0;j++){const I=s.isles[j];if(I.folk||I.owner&&I.owner!==one||R.lands(s)[j].length<20)continue
   const was=I.owner;I.owner=one;const stock=I.stock;I.stock={timber:50,stone:50};R.reveal(s,R.lands(s)[j][0],25,one);i=free(one,j,'light');if(i==null){I.owner=was;I.stock=stock}else k=j}
  assert.ok(k>=0,'room for light '+n+' of '+need)
  h.send();const said=R.wishesFor(a.base.ships?Object.assign(a.base,{seen:a.base.t.map(x=>x!='?')}):s,one,k);R.fit(s)
  const r=act(A,one,{kind:'build',name:'light',i});assert.equal(r.status,200,r.error);const o=s.b[i];made.push(i)
  assert.deepEqual(o.wish,said,'the page tells beforehand what it will be');wishes.push(...o.wish);assert.equal(o.wish.length,n==need?3:n>need/2?2:1);assert.equal(s.bright,false)
  if(fog)assert.ok(seen(two)[i],'everybody sees where it goes up')
  h.step();assert.equal(b.base.b[i].n,'light')
  // taken down again as long as nobody gave anything
  if(n==1){assert.equal(act(A,one,{kind:'remove',i}).status,200);s.isles[k].stock={timber:50,stone:50};assert.equal(act(A,one,{kind:'build',name:'light',i}).status,200);made[0]=i}
  const at=s.b[i],goal=R.goalOf(at),I=s.isles[k],before=count(seen(two)),dark=fog&&count(R.near(i,R.LIGHTS.reach).map(j=>s.t[j]!='?'&&!seen(two)[j]))
  for(const kind of ['rum','brandy','mead'])if(goal[kind]&&!Object.values(s.brands||{}).includes(kind)){const j=s.isles.findIndex((_,j)=>!(s.brands||{})['spirit'+j]);(s.brands??={})['spirit'+j]=kind}
  // a twin will not do, and what is not wished for is not taken
  if(goal.honey){I.stock={sugar:50};assert.equal(act(A,one,{kind:'give',i,good:'honey'}).status,400)}
  assert.equal(act(A,one,{kind:'give',i,good:'fish'}).status,400)
  const good=g=>R.spirits[g]?Object.keys(s.brands).find(x=>s.brands[x]==g):g
  const parts=Object.keys(goal);assert.ok(parts.includes('coin')&&parts.includes('glass'))
  // Ben gives the coin, and once some glass out of a ship at that island's port; Ann the rest from the island's store
  assert.equal(act(B,two,{kind:'give',i,good:'coin'}).status,200);assert.equal(at.by[two].coin,goal.coin)
  assert.equal(act(A,one,{kind:'remove',i}).status,400,'what was given stays')
  if(n==1){const j=free(one,k,'market');assert.ok(j!=null);s.b[j]={n:'outpost',rot:0,since:s.tick};s.ver++;const dock=[...R.docks(s,k)][0];assert.ok(dock>=0,'a port');const p=s.ships.find(p=>p.owner===two);Object.assign(p,{at:dock,path:[],cargo:{glass:3}})
   assert.equal(act(B,two,{kind:'give',i,good:'glass'}).status,200);assert.equal(at.fund.glass,3);assert.ok(!p.cargo.glass);assert.equal(at.by[two].glass,3)}
  I.stock=Object.fromEntries(parts.filter(g=>g!='coin').map(g=>[good(g),60]))
  for(const g of parts.filter(g=>g!='coin')){assert.ok(!at.lit);const r=act(A,one,{kind:'give',i,good:g});assert.equal(r.status,200,g+': '+r.error);assert.equal(I.stock[good(g)],60-goal[g]+(n==1&&g=='glass'?3:0))}
  assert.ok(at.lit,'lit once it has everything');assert.equal(act(A,one,{kind:'give',i,good:'coin'}).status,400)
  for(const c of [one,two])for(const j of R.near(i,R.LIGHTS.reach))assert.ok(s.t[j]=='?'||seen(c)[j],'the fog is gone for '+c)
  if(dark)assert.ok(count(seen(two))>before);assert.equal(!!s.bright,n==need)
  h.step();assert.equal(R.lightsOf(b.base).filter(j=>b.base.b[j].lit).length,n);assert.equal(b.base.bright,n==need);assert.equal(b.base.t.filter(x=>x!='?').length,count(seen(two)))
  assert.ok(launder(JSON.stringify({...s,charts:undefined,locks:undefined})),'a world with lights can be saved and brought along')
 }
 assert.ok(new Set(wishes).size>=Math.min(wishes.length,8),'one wish after the other: '+wishes)
 for(let p=0;p<made.length;p++)for(let q=0;q<p;q++){const [x,y]=R.xy(made[p]),[u,v]=R.xy(made[q]);assert.ok(Math.hypot(x-u,y-v)>=R.LIGHTS.apart)}
 // no fog anywhere, for nobody, also who comes later and where the sea is opened later
 const bare=c=>s.t.every((x,i)=>x=='?'||seen(c)[i]);assert.ok(bare(one)&&bare(two))
 const w=watcher(D);h.enter(w);const three=post(h,D,{kind:'join',name:'Cat'}).id;assert.ok(bare(three));assert.ok(w.base.t.every((x,i)=>x==s.t[i]))
 if(max>1){const m=s.t.length;for(const [x,y] of [[1,0],[0,1],[-1,0]])if(R.widen(s,x,y))break;h.step();assert.ok(bare(one)&&bare(three)&&s.t.length>=m);assert.equal(a.base.t.filter(x=>x!='?').length,s.t.filter(x=>x!='?').length)}
 const c0=s.b[made[0]];assert.equal(post(h,A,{who:one,kind:'remove',i:+Object.keys(s.b).find(i=>s.b[i]===c0)}).status,400,'a light stays')
 return need+' lights, '+new Set(wishes).size+' wishes'
}
for(const o of [{fog:true,seed:7,max:1},{fog:false,seed:12,max:1},{fog:true,seed:4,max:2}])console.log((o.fog?'In the fog':'Without fog')+' · up to '+o.max+' × '+o.max+' · '+chain(o))

// --- somebody who joins while the chain is half built sees every light and what the lit ones show
{const h=new Host(new Store(),{fog:true,log(){},now:()=>1e12});h.s=h.misty(h.begin({name:'Half',seed:9,rivals:0}));const s=h.s,one=post(h,A,{kind:'join',name:'Ann'}).id,ks=s.isles.map((_,k)=>k).filter(k=>R.lands(s)[k].length>30).slice(-2),[p,q]=ks.map(k=>R.lands(s)[k].find(i=>s.t[i]=='.'))
 s.won=true;s.b[p]={n:'light',rot:0,since:0,fund:{},wish:['rum'],lit:true};s.b[q]={n:'light',rot:0,since:0,fund:{coin:3},wish:['supper','nonsense']};s.ver++;assert.ok(!('nonsense' in R.goalOf(s.b[q]))&&R.goalOf(s.b[q]).cheese)
 const two=post(h,B,{kind:'join',name:'Ben'}).id;assert.ok(R.near(p,R.LIGHTS.reach).every(j=>s.charts[two][j])&&s.charts[two][q]);assert.ok(!s.charts[two].every(Boolean)&&one)}
console.log('The lights burn')
