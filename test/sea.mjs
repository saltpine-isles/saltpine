// A sea that grows, as a page meets it through the host: orders, what is told, what is kept, and files, those of strangers
// too. Run: node test/sea.mjs
import assert from 'node:assert/strict'
import {Host} from '../site/js/host/host.mjs'
import {Store} from '../site/js/host/store.mjs'
import {patch,unruns} from '../site/js/world/sync.mjs'
const one=(o,said=[])=>{const q=new Host(new Store(),{log(){}});q.enter({from:'a',say:(e,t)=>said.push(t)});const r=q.ask({method:'POST',path:'world',body:JSON.stringify({op:'new',name:'Drawn',...o})});assert.equal(r.status,200);return {q,s:q.s,said}}
const a=one({seed:'korg'}),c=one({seed:'korg',four:false}),file=a.q.ask({path:'files/current'}).body
// a sea that grows: opened from the page's own orders, told whole when it shifts, kept short, and the same after a restart
const at_=o=>o.q.s.sea,world=(q,o)=>q.ask({method:'POST',path:'world',body:JSON.stringify(o)}),list=q=>JSON.parse(q.ask({path:'worlds'}).body)
assert.equal(at_(a),undefined,'a world does not grow unless asked');assert.ok(!('sea' in JSON.parse(file).world));assert.equal(typeof a.q.store.get('world').t[0],'string','and is kept as ever')
const L=one({seed:'korg',max:4}),q=L.q;assert.deepEqual([at_(L).m,at_(L).max],[1,4]);assert.deepEqual(L.s.t,a.s.t);assert.deepEqual(list(q).current.sea,{max:4,wide:1})
const me=JSON.parse(q.ask({method:'POST',path:'act',body:JSON.stringify({kind:'join',name:'Far'})}).body).id,ship=q.s.ships.findIndex(p=>p.owner===me)
let seen=null;const watch=()=>{for(const m of L.said.splice(0).map(JSON.parse)){if(m.full){seen=m.full;seen.t=unruns(seen.t);seen.isle=unruns(seen.isle)}else seen=patch(seen,m.ops)}},go=out=>{assert.equal(q.ask({method:'POST',path:'act',body:JSON.stringify({kind:'sail',who:me,ship,out})}).status,200);for(let k=0;k<1500&&(q.s.ships[ship].path.length||q.s.ships[ship].want);k++){q.step();watch()}}
for(const o of [{out:[1e9,0]},{out:['1',2]},{out:[1]},{out:{}}])assert.equal(q.ask({method:'POST',path:'act',body:JSON.stringify({kind:'sail',who:me,ship,i:-1,...o})}).status,400,JSON.stringify(o))
// no shift under a game of the walk
q.crowd={...q.crowd,games:{g:{phase:'on'}}};go([80,-300]);assert.equal(at_(L).m,1);q.crowd.games.g.phase='over';go([80,-300]);assert.ok(at_(L).m>1&&at_(L).y>0)
assert.deepEqual([seen.t.length,seen.isle.length],[q.s.t.length,q.s.t.length]);assert.deepEqual(JSON.parse(JSON.stringify(q.last)),seen,'what is told adds up to the whole');assert.ok(seen.t.includes('?')&&!('seed' in seen)&&!('sown' in seen))
q.save();assert.ok(JSON.stringify(q.store.get('world')).length<6e5);assert.ok(q.store.get('world').v>4,'pages from before keep their hands off it')
const again=new Host(q.store,{log(){}});const still=({ships,...w})=>JSON.parse(JSON.stringify(w));assert.deepEqual(still(again.s),still(q.s)) // ships that lie in one place are moved apart
{const plain=new Store();plain.put('world',{...q.store.get('world'),v:4});const h=new Host(plain,{log(){}});assert.equal(h.s.t.length,q.s.t.length,'one written short by another Saltpine opens too');assert.equal(plain.names('autosave').length,0)}
// saved, loaded, carried away and brought back
const f=JSON.parse(world(q,{op:'save',name:'Wide'}).body).file;assert.equal(list(q).saves[0].sea.wide,list(q).current.sea.wide);const far=q.ask({path:'files/current'}).body;assert.equal(JSON.parse(far).world.v,4)
assert.equal(world(q,{op:'load',file:f}).status,200);assert.equal(q.s.t.length,again.s.t.length);q.step()
for(const p of ['worlds/current','worlds/'+f,'files/'+f]){const r=world(c.q,{op:'bring',text:q.ask({path:p}).body});assert.equal(r.status,200,p+': '+r.body);assert.equal(world(c.q,{op:'load',file:JSON.parse(r.body).file}).status,200);assert.deepEqual(c.q.s.t,q.s.t);c.q.step()}
assert.equal(world(c.q,{op:'bring',text:file}).status,200);c.q.step()
// how far it may grow: never less than it has, and never more than this copy of the game allows
assert.equal(list(q).current.sea.wide,3);for(const max of [1,2,3,8,0,-1,'4',null,1e9])assert.equal(world(q,{op:'sea',max}).status,400,String(max));assert.equal(world(q,{op:'sea',max:4}).status,200)
// 8 is no longer offered, but a world begun with it opens, keeps it, and may be brought from a file
assert.equal(one({seed:'korg',max:8}).s.sea,undefined)
{const h=new Host(new Store(),{log(){}}),b=world(h,{op:'bring',text:JSON.stringify({...JSON.parse(far).world,sea:{...JSON.parse(far).world.sea,max:8}})});assert.equal(b.status,200,b.body);assert.equal(world(h,{op:'load',file:JSON.parse(b.body).file}).status,200);assert.equal(h.s.sea.max,8)
 assert.equal(world(h,{op:'sea',max:8}).status,200);h.save();assert.equal(new Host(h.store,{log(){}}).s.sea.max,8);assert.equal(world(h,{op:'sea',max:4}).status,200);assert.equal(world(h,{op:'sea',max:8}).status,400,'given up, it is gone')}
{const r=new Host(new Store(),{log(){},most:2});assert.equal(list(r).most,2);assert.equal(world(r,{op:'sea',max:4}).status,400);world(r,{op:'new',name:'x',max:8});assert.equal(r.s.sea,undefined);assert.equal(world(r,{op:'sea',max:2}).status,200);assert.match(world(r,{op:'bring',text:far}).body,/larger/)
 const four=new Host(new Store(),{log(){},most:4}),b=world(four,{op:'bring',text:JSON.stringify({...JSON.parse(far).world,sea:{...JSON.parse(far).world.sea,max:8}})});assert.equal(b.status,200,b.body);assert.equal(four.store.get(JSON.parse(b.body).file).sea.max,4)
 const tight=new Host(new Store(),{log(){},most:1});assert.match(world(tight,{op:'bring',text:far}).body,/larger/)}
// a small file that says it is enormous, or that is not what it says, is turned away before it takes any room
const W0=JSON.parse(far).world,n=W0.sea.m*160,bad=o=>{const r=world(q,{op:'bring',text:JSON.stringify({...W0,...o})});assert.equal(r.status,400,JSON.stringify(o).slice(0,90));return r.body},from=performance.now()
bad({sea:{...W0.sea,m:8,max:8}});bad({sea:{...W0.sea,m:1e6,max:1e6}});bad({sea:{...W0.sea,m:'4'}});bad({sea:null});bad({sea:{}});bad({sea:undefined});bad({v:3});bad({v:2,sea:{m:1e4,x:0,y:0}})
for(const k of ['t','isle','seen'])for(const l of [['~',1e12],['~',n*n+1],['~',-1],['~'],[],'x',[Array(1000).fill('~'),n*n],['~'.repeat(1e5),n*n],[{a:1},n*n],['~',n*n/2,'~',1e15]])bad({[k]:{runs:l}})
for(const open of [[],[[0,0]],[...W0.sea.open,[0,0]],[...W0.sea.open,[7,7]],'x',[['a',0]]])bad({sea:{...W0.sea,open}})
bad({seen:{runs:[true,n*n]}});bad({t:{runs:['~',n*n]}});bad({ships:W0.ships.map(p=>({...p,want:[1e9,0]}))});bad({ships:W0.ships.map(p=>({...p,across:'x'}))})
assert.ok(performance.now()-from<20e3,'turning files away took '+(performance.now()-from))
// one that cannot be opened is set aside as it was
const st=new Store();st.put('world',{...q.store.get('world'),t:{runs:['~',5]}});assert.ok(new Host(st,{log(){}}).s.isles.length>9);assert.deepEqual(st.get(st.names('autosave/set-aside')[0]).t,{runs:['~',5]});assert.equal(new Host(st,{log(){}}).ask({path:'worlds'}).status,200)
{ // a house keeps the small thing it has of its own when the board shifts, and in the west of home there is one too
 const {fresh,act,advance,shift,xy,W}=await import('../site/js/world/rules.mjs'),{moreOf}=await import('../site/js/world/town.mjs'),s=fresh(5,{max:4});act(s,{kind:'join',name:'Ann',village:true});for(let k=0;k<200;k++)advance(s)
 const looks=()=>Object.keys(s.b).map(Number).sort((a,b)=>a-b).filter(i=>s.b[i].n=='house').map(i=>moreOf(s,i)),was=looks();assert.ok(was.length>2&&new Set(was).size>1);shift(s,3,1,1);assert.deepEqual(looks(),was);shift(s,4,2,0);assert.deepEqual(looks(),was)
 for(let i=0;i<W*W;i+=997){const k=moreOf(s,i,{n:'house'});assert.ok(k>=1&&k<=13,xy(i)+': '+k)}
}
console.log('The sea grows')
