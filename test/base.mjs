// The base game by itself, without the art part: the host and both boards. And what others build on: whose license is
// where, publishing, and joining with an art part.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'saltpine-')),run=(tool,...a)=>execFileSync(process.execPath,[path.join(root,'tools',tool),...a],{stdio:'pipe'})
{
 const read=f=>fs.readFileSync(path.join(root,f),'utf8')
 assert.equal(read('site/LICENSE.txt'),read('LICENSE'));assert.match(read('LICENSE'),/Apache License\s+Version 2\.0/);assert.ok(!fs.existsSync(path.join(root,'site/art')),'the art part has a repository of its own')
 for(const f of fs.readdirSync(path.join(root,'site/js'),{recursive:true}).map(f=>'site/js/'+f).filter(f=>f.endsWith('.mjs'))){assert.ok(!read(f).includes('SPDX-License-Identifier: PolyForm'),f+' says it is not of the base game');assert.ok(!/(from|import)\s*\(?\s*['"`][^'"`]*\bart\//.test(read(f)),f+' leans on the art part')}
 // alone, then with something that passes for an art part
 const conf=d=>fs.readFileSync(d+'/js/config.mjs','utf8').match(/^export const art=(.*)$/m)[1],one=tmp+'/one',two=tmp+'/two',art=tmp+'/art';run('join.mjs',one);assert.equal(conf(one),'null')
 fs.mkdirSync(art+'/art/js',{recursive:true});fs.writeFileSync(art+'/art/js/page.mjs','//');fs.writeFileSync(art+'/art/LICENSE.md','its own');run('join.mjs',two,art);run('join.mjs',two,art);assert.equal(conf(two),"'art/js/'")
 assert.throws(()=>run('join.mjs',tmp+'/three',tmp+'/nowhere'));assert.throws(()=>run('join.mjs',art,art),/something else/)
 run('publish.mjs',tmp+'/out',one,two);assert.equal(fs.readdirSync(tmp+'/out/v').length,2);const page=fs.readFileSync(tmp+'/out/index.html','utf8'),v=tmp+'/out/v/'+page.match(/v\/(\w{10})\//)[1];assert.equal(conf(v),"'art/js/'",'visitors get the last one');assert.equal(fs.readFileSync(v+'/art/LICENSE.md','utf8'),'its own')
 for(const f of ['LICENSE.txt','NOTICE.txt'])assert.equal(fs.readFileSync(v+'/'+f,'utf8'),read('site/'+f))
}
const {Host}=await import('../site/js/host/host.mjs'),{Store}=await import('../site/js/host/store.mjs'),{offers}=await import('../site/js/config.mjs')
assert.deepEqual(['above','walk','workshop'].map(offers),[true,false,false])
const {fresh}=await import('../site/js/world/rules.mjs'),{sow}=await import('../site/js/world/mapgen.mjs'),store=new Store();store.put('world',fresh(5)) // always the same world
const h=new Host(store,{log(){}}),post=(p,o)=>h.ask({method:'POST',path:p,body:JSON.stringify(o)}),said=[]
h.enter({from:'a',say:(e,t)=>said.push(t)});const id=JSON.parse(post('act',{kind:'join',name:'Plain Folk',village:true}).body).id;assert.ok(id);for(let k=0;k<200;k++)h.step();assert.ok(said.length>200)
for(const p of ['designs','people','looks','outfits','worlds','files/current'])assert.equal(h.ask({path:p}).status,200,p)
assert.equal(post('designs',{op:'new',design:{}}).status,400);assert.equal(post('walk',{id:'wabcdefgh',at:[1,1,1,1,1]}).status,400)
{ // a new world from a seed: the same one on every host. The seed stands in the list of worlds and in files, and never in what is told of the running one
 const one=(o,said=[])=>{const q=new Host(new Store(),{log(){}});q.enter({from:'a',say:(e,t)=>said.push(t)});const r=q.ask({method:'POST',path:'world',body:JSON.stringify({op:'new',name:'Drawn',...o})});assert.equal(r.status,200);return {q,s:q.s,said}}
 const a=one({seed:'Korg'}),b=one({seed:'korg',four:true}),c=one({seed:'korg',four:false});assert.deepEqual([a.s.t,a.s.isles],[b.s.t,b.s.isles]);assert.notDeepEqual(a.s.t,c.s.t);assert.ok(!c.s.isles.some(I=>I.four));assert.deepEqual([a.s.sown.word,a.s.sown.four,c.s.sown.four],['korg',true,false])
 assert.ok(a.said.length&&!a.said.some(t=>/"(sown|seed)"/.test(t)),'the seed was told');assert.equal(JSON.parse(a.q.ask({path:'worlds'}).body).current.sown.word,'korg')
 const file=a.q.ask({path:'files/current'}).body,back=JSON.parse(c.q.ask({method:'POST',path:'world',body:JSON.stringify({op:'bring',text:file})}).body);assert.deepEqual(c.q.store.get(back.file).sown,a.s.sown)
 // and whatever else a stranger may ask for; a finished chart is not taken from anybody
 for(const seed of [undefined,null,'','<img src=x>',{},[1],-1,1e99,'x'.repeat(999),'🌊','élan 東'])for(const four of [true,'no']){const {s}=one({seed,four,map:{t:[],isle:[],isles:[]}});assert.ok(Number.isInteger(s.seed)&&s.isles.length>9&&/^[\p{L}\p{N} -]{1,24}$/u.test(s.sown.word),String(seed))}
 for(const bad of [{word:'x'.repeat(25),four:true,gen:1},{word:'x onmouseover(1)',four:true,gen:1},{word:5,four:true,gen:1},{word:'x',four:'<b>',gen:1},'x'])assert.equal(a.q.ask({method:'POST',path:'world',body:JSON.stringify({op:'bring',text:JSON.stringify({...a.s,sown:bad})})}).status,400)
 // larger seas run, but are not taken from files yet
 const g=sow({seed:'korg'}),big=fresh(g.seed,{...g,side:320}),B=new Store();B.put('world',big);const L=new Host(B,{log(){}}),told=[];L.enter({from:'a',say:(e,t)=>told.push(t)});L.ask({method:'POST',path:'act',body:JSON.stringify({kind:'join',name:'Far',village:true})})
 a.q.step();L.step();a.q.step();assert.equal(JSON.parse(told[0]).full.t.length,320*320);assert.match(L.ask({method:'POST',path:'world',body:JSON.stringify({op:'bring',text:JSON.stringify(L.s)})}).body,/larger/);assert.equal(L.ask({method:'POST',path:'world',body:JSON.stringify({op:'bring',text:file})}).status,200);assert.ok(JSON.parse(L.ask({path:'worlds'}).body).current.pop>=0);L.step();assert.equal(L.snapshot().t.length,320*320)
}
// a world that wears designs keeps them, for the day it goes where they can be seen
const at=Object.keys(h.s.b).find(i=>h.s.b[i].n=='house'&&h.s.isles[h.s.isle[i]].owner==id);h.s.b[at].look='habcdefgh';const got=JSON.parse(post('world',{op:'bring',text:h.ask({path:'files/current'}).body}).body);assert.equal(h.store.get(got.file).b[at].look,'habcdefgh')
// the board: every building of the menu, and a whole world, on a canvas that takes note of what is drawn
let drawn=0;const pen=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k=='measureText'?t=>({width:String(t).length*7}):/^create/.test(k)?()=>({addColorStop(){},data:new Uint8ClampedArray(4)}):k=='getImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}):(...a)=>{for(const v of a)if(typeof v=='number')assert.ok(Number.isFinite(v),k+' of '+a);if(/^fill|^stroke|^draw/.test(k))drawn++},set:(o,k,v)=>(o[k]=v,true)})
const sheet=(w=300,q=150)=>{const c=pen();return {width:w,height:q,clientWidth:w,clientHeight:q,getContext:()=>c,style:{}}}
globalThis.document={createElement:()=>sheet(),hidden:false};globalThis.devicePixelRatio=1;globalThis.Image=class{};globalThis.OffscreenCanvas=class{constructor(w,h){return sheet(w,h)}}
const view=await import('../site/js/board/view.mjs'),{buildings}=await import('../site/js/world/rules.mjs'),{xy}=await import('../site/js/world/rules.mjs'),snap=JSON.parse(said.findLast(t=>t.includes('"full"'))).full
for(const n of [...Object.keys(buildings),'ship','boat','wagon']){drawn=0;view.icon(sheet(96,72),n,0,null);assert.ok(drawn,'no picture of '+n)}
for(const plain of ['flat','facts']){drawn=0;view.draw(sheet(1200,700),snap,{x:xy(+at)[0],y:xy(+at)[1],zoom:1,turn:0,over:-1,focus:-1,plain,flat:true},1,{me:id,course:{}});assert.ok(drawn>50,plain+' drew '+drawn)}
fs.rmSync(tmp,{recursive:true});console.log('The base game stands by itself');process.exit()
