// The host of a world: it keeps the clock, judges every order and tells whoever is watching what changed. It knows
// nothing of browsers or networks. In the standalone game it runs in a worker (worker.mjs); a server wraps the same
// class in HTTP. Pages speak to either through link.mjs and cannot tell which it is.
//
// ask({method, path, body, me}) → {status, type, body}: the paths are the switch at the end of this file.
// A client is {say(event, text), from, me}; the host keeps notes of its own on it: event is null for a snapshot or 'walk'; from tells people apart (counting tabs
// of one browser once).
// me: on a server, a secret of the browser that asks, as a hash. With it a company belongs to the browsers that founded it
// or picked its two pictures (doors, below), and each is told what its own company may know. Without it, as when one plays
// alone, nobody is asked and everyone sees the same.
// role: 'admin' for who gave the admin password, 'player' for who did not. Only an admin may look after worlds. Without a role,
// where no password is asked, everybody may.
import {buildings,act,newLook,derive,census,islands,chartOf,changesOf,newlyCharted,goods,advance,migrate,fresh,usable,fit,lands,at,seaOf,spanOf,N,VERSION,LARGEST,COMPANIES} from '../world/rules.mjs'
import {sow,SEAS,CELL} from '../world/mapgen.mjs'
import {Store} from './store.mjs'
import {diff,runs,runsOf,unruns,pack as rolled,unpack as unrolled,charted,uncharted} from '../world/sync.mjs'
import {shelf,Clash} from './shelf.mjs'
import {pack,parts,unpack} from './share.mjs'
import {build} from '../config.mjs'

// A company's passcode: two of these pictures, in the right order. That is few to choose from, so wrong ones make one wait (pick)
export const PICTURES=Object.keys(goods)
const isPasscode=l=>Array.isArray(l)&&l.length==2&&l.every(p=>PICTURES.includes(p))
const KEEP=3 // autosaves, besides the newest of every other world
export const BIG=8e6 // characters in a world somebody brings along
const newId=()=>'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)
const slug=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'world'
const named=w=>{w.id??=newId();w.name??='First archipelago';return w}
const isSave=f=>typeof f=='string'&&/^(saves|autosave)\/[a-z0-9-]+$/.test(f)
// A world that may grow is kept with its maps short; one that may not is written as ever, for any Saltpine to read. In the
// store the short ones carry half a version more: a page from before them says that it is too old, and leaves them alone.
// Who may play a company, and what each has charted, stays in the host's own files (PRIVATE) and leaves with nobody.
const PRIVATE=['charts','locks','playing'],bare=w=>{const o={...w};for(const k of PRIVATE)delete o[k];return o}
const short=w=>w.sea?rolled(bare(w)):bare(w),HALF=VERSION+.5
const kept=w=>w.sea?{...rolled(w),v:HALF}:charted(w),opened=w=>w?.sea&&(w.v===HALF||w.v===VERSION)?unrolled({...w,v:VERSION}):uncharted(w)
const wide=w=>Math.max(...Object.values(spanOf(w)).map(([a,b])=>b-a+1)) // squares across that there are
const json=(o,status=200)=>({status,type:'application/json',body:JSON.stringify(o)}),no=(m,status=400)=>({status,type:'text/plain',body:m})

// --- a world from a file: it may come from anybody ------------------------------------------------------------------------
// The pages put a world's values into their HTML, so what a file may hold is said here and nothing else gets in. Text with
// spaces lives in a few known places (FREE) and loses whatever could be markup. Every other text becomes one plain word,
// which can do no harm even where a number was expected. `disarm` does that; `launder` also sees that the world runs.
const FREE=/^\/(name|big|sown\/word|isles\/\d+\/(name|kind|four)|co\/\w+\/name|ships\/\d+\/(name|st)|b\/\d+\/st|merchant\/st|log\/\d+\/m|brands\/\w+(\/\w+)?)$/
const NOT='That file is not a Saltpine world'
export function disarm(o,path='',deep=0){
 if(deep>12)throw Error(NOT)
 if(typeof o=='string')return FREE.test(path)?o.replace(/[<>"`=\\\u0000-\u001f\u007f-\u009f\u2028\u2029]/g,'').slice(0,200):/^[\w~=*^?.#/+-]{0,60}$/.test(o)?o:o.replace(/[^\w.-]/g,'').slice(0,60)
 if(typeof o=='number'){if(!Number.isFinite(o))throw Error(NOT);return o}
 if(!o||typeof o!='object')return o
 if(Array.isArray(o)){if(o.length>N)throw Error(NOT);return o.map((v,i)=>disarm(v,path+'/'+i,deep+1))}
 const out={}
 for(const [k,v] of Object.entries(o)){if(!/^[\w.-]{1,40}$/.test(k)||k in Object.prototype)throw Error(NOT);out[k]=disarm(v,path+'/'+k,deep+1)}
 return out
}
// the shape of a world: what the game takes for granted everywhere. Fields that may be missing may not be of another kind
export function shapely(w){
 const is=(ok,v)=>{if(!ok(v))throw Error(NOT)},num=v=>typeof v=='number',whole=v=>Number.isInteger(v)&&v>=0,upto=n=>v=>whole(v)&&v<n,or=ok=>v=>v==null||ok(v),bool=v=>typeof v=='boolean'||v===1||v===0,text=v=>typeof v=='string',map=v=>!!v&&typeof v=='object'&&!Array.isArray(v),list=ok=>v=>Array.isArray(v)&&v.every(ok)
 const amounts=v=>map(v)&&Object.values(v).every(num),size=w.t?.length,tile=v=>upto(size)(v)&&w.t[v]!='?',books=ok=>v=>map(v)&&Object.values(v).every(x=>x==null||ok(x)||map(x)&&Object.values(x).every(ok)),who=v=>text(v)&&Object.hasOwn(w.co,v),tiles=(v,ok)=>map(v)&&Object.entries(v).every(([k,x])=>tile(+k)&&ok(x))
 const all=(o,m)=>{is(map,o);for(const [k,ok] of Object.entries(m))if(!ok(o[k]))throw Error(NOT,{cause:k})}
 all(w,{v:num,tick:whole,ver:or(num),seed:or(num),sown:or(v=>map(v)&&text(v.word)&&/^[\p{L}\p{N}\p{Cs} -]{1,24}$/u.test(v.word)&&bool(v.four)&&num(v.gen)),home:or(tile),sea:or(map),won:or(bool),bright:or(bool),co:map,b:map,roads:v=>tiles(v,x=>x===true||whole(x)),young:or(v=>tiles(v,num)),isle:list(v=>Number.isInteger(v)&&v>=-1&&v<w.isles.length),t:list(v=>text(v)&&v.length==1),seen:list(v=>typeof v=='boolean'||v==null),isles:Array.isArray,ships:Array.isArray,merchant:map,log:or(Array.isArray),pins:or(list(text)),brands:or(map),rivals:or(upto(4)),name:or(text)})
 if(w.isle.length!=size||w.seen.length!=size||Object.keys(w.co).length>COMPANIES+9)throw Error(NOT)
 // where the sea has not been opened yet there is nothing, and nowhere else
 const S=seaOf(w),m=S.m*CELL,there=new Set(S.open.map(([x,y])=>x+S.x+(y+S.y)*S.m));if(there.size!=S.open.length)throw Error(NOT)
 for(let i=0;i<size;i++){const no=w.t[i]=='?';if(no===there.has(Math.floor(i%m/CELL)+Math.floor(i/m/CELL)*S.m)||no&&(w.isle[i]!=-1||w.seen[i]))throw Error(NOT)}
 for(const c of Object.values(w.co))all(c,{name:text,color:text,coin:num,level:upto(9),style:or(text),fin:or(books(num)),keep:or(num),help:or(num),guide:or(g=>map(g)&&upto(w.isles.length)(g.k)&&or(tile)(g.loose)&&Array.isArray(g.market)&&g.market.length==2&&tile(g.market[0])&&upto(4)(g.market[1])&&tile(g.at)&&whole(g.houses)&&whole(g.food)&&num(g.till))})
 for(const I of w.isles)all(I,{name:text,owner:or(who),stock:amounts,crops:or(list(text)),kind:or(text),of:or(upto(w.isles.length)),sell:or(amounts),buy:or(amounts),tag:or(map),mood:or(map),hist:or(books(list(num))),warn:or(amounts),held:or(bool),far:or(whole)})
 for(const [i,o] of Object.entries(w.b)){is(tile,+i);all(o,{n:v=>Object.hasOwn(buildings,v),rot:or(upto(4)),since:or(num),pop:or(num),bad:or(num),tier:or(upto(3)),lv:or(upto(9)),v:or(whole),p:or(num),st:or(text),trade:or(text),look:or(text),off:or(bool),set:or(bool),who:or(num),fund:or(amounts),wish:or(list(text)),lit:or(bool),by:or(books(num)),rise:or(bool),fell:or(f=>map(f)&&upto(3)(f.from)&&num(f.t)&&Array.isArray(f.why)&&f.why.every(text))})}
 for(const p of w.ships)all(p,{name:text,owner:v=>p.sold?v==null:who(v),sold:or(bool),hidden:or(bool),errand:or(e=>map(e)&&upto(w.isles.length)(e.k)&&tile(e.to)),at:tile,path:list(tile),cargo:amounts,st:or(text),goal:or(tile),across:or(list(tile)),want:or(v=>Array.isArray(v)&&v.length==2&&v.every(q=>Number.isInteger(q)&&Math.abs(q)<=2*LARGEST*CELL)),cart:or(bool),boat:or(bool),run:or(num),route:or(r=>map(r)&&list(q=>map(q)&&upto(w.isles.length)(q.isle)&&or(amounts)(q.load)&&or(amounts)(q.unload)&&or(v=>v=='take'||v=='give')(q.all))(r.stops)),wait:or(num)})
 all(w.merchant,{at:tile,path:or(list(tile)),cargo:or(amounts),wait:or(num),st:or(text),calls:or(list(upto(w.isles.length))),crates:or(list(q=>map(q)&&upto(w.isles.length)(q.k)&&who(q.c)&&amounts(q.box)))})
 for(const l of w.log||[])all(l,{t:num,m:text})
 return w
}
// A few letters can stand for a great many tiles (runs, in sync.mjs): how many is known before they are written out
function unroll(w,most){
 if(w.sea===undefined)return
 const m=w.sea?.m,n=(m*CELL)**2;if(w.v!==VERSION||!Number.isInteger(m)||m<1)throw Error(NOT)
 if(m>most)throw Error('That world is larger than this Saltpine takes from files')
 for(const k of ['t','isle','seen'])if(!Array.isArray(w[k])){
  const l=w[k]?.runs;if(!Array.isArray(l)||l.length%2||!l.every((v,i)=>i%2||v===null||typeof v=='number'||typeof v=='boolean'||typeof v=='string'&&v.length==1))throw Error(NOT)
  w[k]=unruns(w[k],n);if(w[k]?.length!==n)throw Error(NOT)
 }
}
// Throws a message for the player. most: how many squares of sea across the world may have or grow to
export function launder(text,most=LARGEST){
 if(typeof text!='string'||text.length>BIG)throw Error('That file is too large for a world')
 let w;try{w=JSON.parse(text)}catch{throw Error(NOT)}
 if(!w||Array.isArray(w)||typeof w!='object')throw Error('That file is not a world this Saltpine can read')
 unroll(w,most);if(!usable(w))throw Error('That file is not a world this Saltpine can read')
 if(w.sea)w.sea.max=Math.min(w.sea.max,most)
 fit(w);for(const k of PRIVATE)delete w[k]
 for(const c of Object.values(w.co||{}))if(c&&typeof c=='object')for(const k of ['plan','lines','quest','no'])delete c[k] // what computer companies jot down: they think again
 w=disarm(w);try{shapely(w)}catch{throw Error(NOT)}
 for(const c of Object.values(w.co||{})){if(!/^#[0-9a-f]{3,8}$/i.test(c?.color))throw Error(NOT);c.name=String(c.name||'Company').slice(0,24)}
 // it has to run before it is let in: a few seconds of it, told to somebody
 try{
  w=named(migrate(w));w.name=String(w.name).slice(0,40);if(!/^w[a-z0-9]{0,24}$/.test(w.id))w.id=newId()
  const h=new Host(new Store(),{log(){}});h.s=structuredClone(w);h.enter({say(){},from:'a trial'});for(let k=0;k<12;k++)h.step()
 }catch{throw Error('That world is damaged and cannot be played')}
 return w
}

// what the art part (art/js/kit.mjs) gives a host: designs, people and walks. Without it there are none, and nothing kept is touched
export const isWalker=id=>/^w[a-z0-9]{6,14}$/.test(id)
const away=()=>{throw Error('This Saltpine comes without the workshop and the walk')}
const empty={n:0,slots:{},list:()=>[],get:()=>null,version:()=>null,act:away,clean:away},nobody={tell(){},enter(){},leave(){},take:away,play:away}

export class Host{
 // most: how many squares of sea across a world may grow to here. kit: the art part, if this copy has one. bring: whether people may bring worlds from their own files; code: the version told to pages, which reload when it changes
 // fog: every company sees only what it has charted itself. take: whether whole worlds may be taken along as files: they show everything; an admin always may. admins: whether there is a password to become one. random: for the names of locks. calm: orders are kept a second or two later, several at once, where the clock is running anyway
 constructor(store,{bring=true,most=LARGEST,log=console.log,code=build,kit=null,fog=false,take=!fog,admins=false,random=Math.random,calm=false,now=Date.now}={}){
  this.admins=admins;this.now=now;this.tries=new Map()
  this.fog=fog;this.take=take;this.random=random;this.calm=calm;this.due=false;this.keys=store.get('keys')||{};this.out=new Map();this.raw=null;this.store=store;this.most=most;this.bring=bring;this.code=code;this.kit=kit;this.clients=new Set();this.views=new Map()
  const old=opened(store.get('world'))
  // an old copy of the game, left open in some tab, must not take a newer world for a broken one
  if(old?.v>VERSION)throw Error('This page is older than your saved world. Reload it, or try again in ten minutes')
  if(old&&old.v!==VERSION){store.put('autosave/version-'+(old.v||1)+'-'+Date.now(),old);log('Kept a copy of the version '+(old.v||1)+' world')}
  // a world that cannot be opened is set aside, so that the game still starts
  if(old)try{if(!usable(old))throw Error('it is damaged');const g=sow();this.s=named(migrate(old,g.seed,g));derive(this.s)}catch(e){log('Could not open the world: '+e.message);this.s=null;store.put('autosave/set-aside-'+Date.now(),store.get('world'))}
  this.s=this.misty(this.s??this.begin({name:'First archipelago'}))
  this.autoTick=this.s.tick // a restart alone is nothing new to save
  // what people make belongs to no world: loading or starting one leaves it alone
  this.homes=kit?shelf(store,'designs',Date.now,kit.homes):empty
  this.persons=kit?shelf(store,'people',Date.now,kit.persons):empty
  this.crowd=kit?kit.crowd():nobody;this.prune()
 }
 // --- the clock: it stands still while nobody is watching ---------------------------------------------------------
 start(){this.stop();this.clocks=[setInterval(()=>this.step(),500),setInterval(()=>this.crowd.tell(),100),setInterval(()=>{if(this.s.tick!==this.autoTick){this.autosave();this.autoTick=this.s.tick}},3600e3)]}
 stop(){for(const t of this.clocks||[])clearInterval(t);this.clocks=null}
 // the board does not shift under a game of the walk: the sea grows when it is over
 step(){if(!this.clients.size)return;const g=this.crowd.games?.g;advance(this.s,{still:!!g&&g.phase!='over'});const n=this.s.tick;if(n%240===0)this.save();else if(n%20===0||this.due&&n%4===0)this.save(true);this.send()}
 // quick: the long lists that have not changed since they were last written out are not gone through again
 save(quick=false){
  const s=this.s,r=this.rolls??=new WeakMap(),roll=(l,at,make)=>{const e=r.get(l);if(quick&&e?.at===at)return e.runs;const runs=make(l);r.set(l,{at,runs});return runs}
  this.due=false;if(!s.sea)return this.store.put('world',kept(s))
  this.store.put('world',{...s,v:HALF,t:roll(s.t,s.ver,runs),isle:roll(s.isle,s.ver,runs),seen:roll(s.seen,changesOf(s.seen),runs),...(s.charts?{charts:Object.fromEntries(Object.entries(s.charts).map(([c,l])=>[c,roll(l,changesOf(l),l=>runsOf(l.length,i=>!!l[i]))]))}:{})})
 }

 // --- who is watching ----------------------------------------------------------------------------------------------
 enter(client,walker=null){
  this.clients.add(client)
  // a name on a walk belongs to the browser that took it, until its last line there is gone
  if(isWalker(walker)&&(!this.out.has(walker)||this.out.get(walker).me===(client.me??null))){
   const o=this.out.get(walker)??{me:client.me??null,lines:new Set()};o.lines.add(client);this.out.set(walker,o);client.strolls=this.stroller(walker,client);this.crowd.enter(walker,client.strolls)
  }
  this.send(this.key(client.me))
 }
 leave(client,walker=null){
  if(!this.clients.delete(client))return
  const o=this.out.get(walker);if(o?.lines.delete(client)){this.crowd.leave(walker,client.strolls);if(!o.lines.size)this.out.delete(walker)}
  if(!this.clients.size)this.save() // the clock stops here
  this.send(this.key(client.me))
 }
 // one walker is not told where another is on land that is dark to the first
 stroller(walker,client){
  if(!this.s.charts||client.me==null)return client
  return {say:(event,text)=>{
   const m=JSON.parse(text),seen=this.eyes(client.me);fit(this.s)
   if(m.at)m.at=Object.fromEntries(Object.entries(m.at).filter(([id,p])=>id===walker||seen[at(Math.floor(p[0]),Math.floor(p[1]))]))
   client.say(event,JSON.stringify(m))
  }}
 }

 // --- whose company is whose ------------------------------------------------------------------------------------------
 // this.keys: lock → {keys: the hashes of the browsers it opens to, pics: the two pictures that let another in, or null as
 // long as nobody chose any}. They are kept apart from the
 // worlds, which only say which lock hangs on which company (s.locks): so no save holds a secret, and loading an old one
 // brings back nobody who was sent out. A company without a lock, from a world begun alone or before there were any,
 // belongs to whoever takes it first. s.playing: which of its companies each browser plays.
 lock(c){const id=this.s.locks&&Object.hasOwn(this.s.locks,c)?this.s.locks[c]:null;return id!=null&&Object.hasOwn(this.keys,id)?this.keys[id]:null}
 mine(me,c){return !!this.lock(c)?.keys.includes(me)}
 plays(me){const c=me!=null&&Object.hasOwn(this.s.playing||{},me)?this.s.playing[me]:null;return c&&this.s.co[c]&&this.mine(me,c)?c:null}
 letters(n){const abc='ABCDEFGHJKMNPQRSTUVWXYZ23456789';return Array.from({length:n},()=>abc[Math.floor(this.random()*abc.length)]).join('')}
 enroll(me,c){
  let l=this.lock(c);if(!l){const id=this.letters(20);l=this.keys[id]={pics:null,keys:[]};(this.s.locks??={})[c]=id}
  if(!l.keys.includes(me))l.keys=[...l.keys,me].slice(-40);(this.s.playing??={})[me]=c;this.store.put('keys',this.keys)
 }
 // After three wrong passcodes a company listens to no more for a while, twice as long after each. Whoever is in stays in
 guess(id,pics){
  const l=this.keys[id],t=this.tries.get(id)??{n:0,till:0},wait=Math.ceil((t.till-this.now())/1000)
  if(wait>0)throw Error('Too many wrong passcodes. Wait '+(wait<100?wait+' seconds':Math.ceil(wait/60)+' minutes'))
  if(isPasscode(pics)&&pics.every((p,k)=>p===l.pics[k])){this.tries.delete(id);return}
  t.n++;if(t.n>=3)t.till=this.now()+Math.min(600,5*2**(t.n-3))*1000;this.tries.set(id,t);throw Error('Those are not the pictures, or not in that order')
 }
 pick(me,c,role){
  const co=typeof c.who=='string'&&Object.hasOwn(this.s.co,c.who)?this.s.co[c.who]:null;if(!co||co.ai)throw Error('No such company')
  const l=this.lock(c.who)
  if(l&&!l.keys.includes(me)&&role!='admin'){
   if(!l.pics)throw Error(co.name+' has no passcode yet: whoever plays it can choose one under Company')
   if(c.pics==null)throw Error(co.name+' belongs to somebody else. Its passcode lets you in');this.guess(this.s.locks[c.who],c.pics)
  }
  this.enroll(me,c.who)
 }
 // --- fog ---------------------------------------------------------------------------------------------------------------
 // A world that comes here from where everyone shared a chart: each company keeps a copy of it, and from then on its own.
 misty(s){
  if(!this.fog){delete s.charts;return s}
  s.charts??={};for(const [id,c] of Object.entries(s.co))if(!c.ai&&!s.charts[id])s.charts[id]=Uint8Array.from(s.seen,Number)
  return s
 }

 // Unseen terrain, islands and the trader stay out of what is told: what nobody has charted, or, where there is fog, what
 // one's own company has not. Whoever plays the same company shares a view, and so do all who play none; without fog there
 // is one for everybody. A page that comes gets a full snapshot, and everybody once a minute; in between, only what
 // changed since the last message (sync.mjs). Terrain goes out tile by tile, so a cleared forest is a few changes and not
 // the whole map. What is the browser's own, which company it plays and which it may, stands beside it (own).
 key(me){return this.s.charts?this.plays(me)??'':''}
 seenBy(key){const s=this.s;return !s.charts?s.seen:key?chartOf(s,key):[]}
 eyes(me){return this.seenBy(this.key(me))}
 // doors: 'mine', 'free' for whoever comes first, 'shut' behind a passcode, or 'sealed' as long as there is none
 own(me,role){if(me==null)return null;const you=this.plays(me);return {you,pics:you?this.lock(you).pics:null,admin:role=='admin',doors:Object.fromEntries(Object.entries(this.s.co).filter(([,c])=>!c.ai).map(([id])=>[id,this.mine(me,id)?'mine':(l=>!l?'free':l.pics?'shut':'sealed')(this.lock(id))]))}}
 met(seen){const s=this.s,met=new Set();if(s.charts)for(let i=0;i<s.isle.length;i++)if(seen[i]&&s.isle[i]>=0)met.add(s.isle[i]);return met}
 snapshot(me=null){const key=this.key(me),s=fit(this.s),seen=this.seenBy(key);return {...this.rest(key,seen,this.met(seen)),t:s.t.map((v,i)=>seen[i]?v:'?'),isle:s.isle.map((v,i)=>seen[i]?v:-1)}}
 // all but the two long lists
 rest(own,seen,met){
  const s=this.s,known=o=>Object.fromEntries(Object.entries(o||{}).filter(([i])=>seen[i])),fog=!!s.charts
  // an island this company has set eyes on nothing of keeps its number and nothing else, and no news names it
  const dark=k=>fog&&!met.has(k)&&!(own&&s.isles[k].owner===own),names=fog?s.isles.filter((_,k)=>dark(k)).map(I=>I.name):[],hush=m=>names.some(n=>m?.includes(n))
  // where the ships of others are bound is their own affair
  const abroad=p=>!fog||own&&p.owner===own?{}:{path:p.path?.every(j=>seen[j])?p.path:[],goal:null,across:undefined,want:undefined,errand:undefined,route:{stops:[],on:!!p.route?.on,k:0},...(hush(p.st)?{st:'Sailing'}:{})}
  // the page is only numbers and letters: a copy will do
  return JSON.parse(JSON.stringify({...s,code:this.code,seen:undefined,t:undefined,isle:undefined,seed:undefined,sown:undefined,home:undefined,late:undefined,charts:undefined,locks:undefined,playing:undefined,
   ...(!fog?{}:{isles:s.isles.map((I,k)=>dark(k)?{name:'Uncharted island',kind:'',crops:[],owner:null,stock:{},sell:{},buy:{}}:I),
    log:s.log.filter(l=>l.c==null?!hush(l.m):l.c===own),
    tally:Object.fromEntries(Object.keys(s.co).map(id=>[id,{by:census(s,id).by,isles:islands(s,id).length}]))}),
   co:Object.fromEntries(Object.entries(s.co).map(([id,c])=>[id,c.ai?{...c,...Object.fromEntries(['plan','called','quest','no','lines','looks','lacks'].map(k=>[k,undefined]))}:fog&&id!==own?{...c,guide:undefined}:c])),
   // what stands, is planted or sails out of sight stays unknown too
   // (a building shows with the tile it goes by: a page that knows of one on no island it can name would stumble over it)
   b:known(s.b),roads:known(s.roads),young:known(s.young),
   ships:s.ships.map(p=>seen[p.at]?{...p,path:p.owner in s.co&&s.co[p.owner].ai?[]:p.path,...abroad(p)}:{...p,hidden:true,at:s.home,path:[],cargo:{},goal:null,st:'Out of sight',...(!fog?{}:{across:undefined,want:undefined,errand:undefined,run:undefined,route:{stops:[],on:false,k:0}})}),
   ...(big=>big?{big,bigFree:s.isles.filter(I=>I.four&&!I.owner).length}:{})(s.isles.find(I=>I.four)?.four),
   merchant:seen[s.merchant.at]?{at:s.merchant.at,cargo:s.merchant.cargo||{},st:s.merchant.st}:null,
   ...(s.brands?{brands:Object.fromEntries(Object.entries(s.brands).filter(([g])=>lands(s)[+g.slice(6)]?.some(i=>seen[i])))}:{}),
   designs:this.homes.n,looks:this.homes.slots,people:this.persons.n,outfits:this.persons.slots,online:new Set([...this.clients].map(c=>c.from)).size}))
 }
 // to everybody, or to those who share one view
 send(only=null){
  const all=new Map();for(const c of this.clients){const k=this.key(c.me);if(!all.has(k))all.set(k,[]);all.get(k).push(c)}
  for(const k of this.views.keys())if(!all.has(k))this.views.delete(k)
  this.survey()
  for(const [k,l] of all)if(only===null||only===k||l.some(c=>c.view!==k))this.show(k,l)
 }
 // which tiles have changed since last time, looked for once and only when something may have (s.ver); once the board has
 // shifted or grown (rules.mjs) there is nothing to compare, and everybody gets the whole
 survey(){
  const s=fit(this.s),sea=JSON.stringify(s.sea)??'',r=this.raw
  if(!r||r.s!==s||r.sea!==sea||r.t.length!==s.t.length){this.raw={s,sea,ver:s.ver,t:s.t.slice(),isle:s.isle.slice()};for(const v of this.views.values())v.last=null;return}
  if(r.ver===s.ver)return
  const {t,isle}=s,list=[];let moved=false;r.ver=s.ver
  for(let i=0;i<t.length;i++)if(t[i]!==r.t[i]||isle[i]!==r.isle[i]){if(isle[i]!==r.isle[i])moved=true;r.t[i]=t[i];r.isle[i]=isle[i];list.push(i)}
  if(list.length)for(const v of this.views.values()){for(const i of list)v.todo.push(i);v.moved||=moved}
 }
 show(key,clients){
  const s=this.s,seen=this.seenBy(key);let v=this.views.get(key);if(!v)this.views.set(key,v={seq:0,since:0,last:null,todo:[],moved:false,met:null})
  const whole=()=>'"full":'+JSON.stringify({...v.last,t:runsOf(s.t.length,i=>seen[i]?s.t[i]:'?'),isle:runsOf(s.t.length,i=>seen[i]?s.isle[i]:-1)})
  const lit=key||!s.charts?newlyCharted(seen):[];let change=null
  if(!v.last||++v.since>=120){v.met=this.met(seen);v.last=this.rest(key,seen,v.met);v.since=0}
  else{
   const ops=[],told=new Set();if(v.moved)v.met=this.met(seen);else if(s.charts)for(const i of lit)if(s.isle[i]>=0)v.met.add(s.isle[i])
   for(const l of [lit,v.todo])for(const i of l)if(seen[i]&&!told.has(i)){told.add(i);ops.push([['t',i],s.t[i]],[['isle',i],s.isle[i]])}
   const now=this.rest(key,seen,v.met);diff(v.last,now,[],ops);v.last=now;change='"ops":'+JSON.stringify(ops)
  }
  v.todo=[];v.moved=false;let full=null
  for(const c of clients){
   const fresh_=change===null||c.view!==key||c.on!==s,own=JSON.stringify(this.own(c.me,c.role))
   c.say(null,'{"seq":'+v.seq+(c.me!=null&&(fresh_||own!==c.own)?',"own":'+own:'')+','+(fresh_?full??=whole():change)+'}');c.view=key;c.own=own;c.on=s
  }
  v.seq++
 }
 get last(){const v=this.views.get('');return v?.last?{...v.last,...(({t,isle})=>({t,isle}))(this.snapshot())}:null} // what those were told who play no company, or all when there is no fog

 // --- worlds: the one being played, named saves and autosaves ------------------------------------------------------
 // An autosave is made every hour and before every load or new world, so no button loses one. A world carries an id
 // (browsers remember their company per world) and a name.
 begin({name,rivals,pace,folk,seed,four,max}={}){
  const g=sow({seed,four,max:max<=this.most?max:1}),s=fresh(g.seed,g);s.rivals=Number.isInteger(rivals)&&rivals>=0&&rivals<=3?rivals:1;if(!s.rivals)s.noai=true;if(pace===true)s.pace=true;if(folk===false)s.nofolk=true
  s.id=newId();s.name=name||'Archipelago '+new Date().toISOString().slice(0,10);return s
 }
 autosave(why){this.store.put('autosave/'+slug(this.s.name)+'-'+new Date().toISOString().slice(0,16).replace(/[-:]/g,'').replace('T','-')+(why?'-'+why:''),kept(this.s));this.prune()}
 prune(){const seen=new Set();this.list('autosave').forEach((w,n)=>{if(n>=KEEP&&seen.has(w.id))this.store.del(w.file);seen.add(w.id)})}
 summary(w,file,when){
  const ok=!!usable(w);return {file,...(ok?{sea:{max:seaOf(w).max,wide:wide(w)}}:{}),...(w.sown&&!this.fog?{sown:w.sown}:{}),id:w.id||'w0',name:w.name||'First archipelago',ok,tick:w.tick||0,won:!!w.won,when,
   companies:Object.values(w.co||{}).map(c=>({name:c.name,color:c.color})),pop:Object.values(w.b||{}).reduce((a,o)=>a+(o.pop||0),0)}
 }
 list(dir){return this.store.names(dir+'/').flatMap(f=>{const w=opened(this.store.get(f));return w?[this.summary(w,f,this.store.when(f))]:[]}).sort((a,b)=>b.when-a.when)}
 told(who,m){this.s.log=[{t:this.s.tick,m:(this.s.co[who]?.name||'Someone')+' '+m},...(this.s.log||[])].slice(0,30)}
 swap(w,why){this.autosave(why);this.s=this.misty(w);this.autoTick=w.tick;this.save();this.views.clear();this.send();return {id:w.id}}
 // one world operation; returns the reply, throws a message for the player
 world(c){
  const name=String(c.name||'').trim().slice(0,40),who=this.s.co[c.who]?.name||'Someone'
  if(c.op=='save'){if(!name)throw Error('Name the save');const f='saves/'+slug(name);this.store.put(f,kept({...this.s,name}));this.told(c.who,'saved a copy: '+name);this.send();return {file:f}}
  if(c.op=='rename'){if(!name)throw Error('Name the world');this.s.name=name;this.told(c.who,'renamed the world '+name);this.save();this.send();return {}}
  if(c.op=='delete'){if(!isSave(c.file)||!c.file.startsWith('saves/')||!this.store.has(c.file))throw Error('No such save');this.store.del(c.file);return {}}
  if(c.op=='new'){const w=this.begin({...c,name});w.log=[{t:0,m:who+' started a new world: '+w.name},...w.log];return this.swap(w,'before-new')}
  // how far the world may grow: never less than it has. A world begun with a size no longer offered may keep that
  if(c.op=='sea'){
   if(!SEAS.includes(c.max)&&c.max!==seaOf(this.s).max)throw Error('No such size')
   if(c.max<wide(this.s))throw Error('The world is larger than that already')
   if(c.max>Math.max(this.most,seaOf(this.s).max))throw Error('This Saltpine lets no world grow that large')
   this.s.sea={...seaOf(this.s),max:c.max};this.told(c.who,c.max>1?'let the sea grow to '+c.max+' by '+c.max:'closed the sea');this.save();this.send();return {}
  }
  if(c.op=='load'){
   if(!isSave(c.file)||!this.store.has(c.file))throw Error('No such save')
   const w=opened(this.store.get(c.file));if(!usable(w))throw Error('That save is from an older Saltpine and cannot be loaded')
   const n=named(migrate(w));n.log=[{t:n.tick,m:who+' loaded '+n.name},...(n.log||[])].slice(0,30);return this.swap(n,'before-load')
  }
  // a world from somebody's own file goes among the saves; loading it is the next step
  if(c.op=='bring'){
   if(!this.bring)throw Error('This server takes no worlds from files')
   if(typeof c.text!='string'||c.text.length>2*BIG)throw Error('That file is too large')
   const o=parts(c.text),w=o.world&&launder(JSON.stringify(o.world),this.most) // the world first: a file with a bad one leaves nothing behind
   const homes=unpack(this.homes,o.designs),persons=unpack(this.persons,o.people),out={designs:homes.added,people:persons.added,lost:homes.lost+persons.lost}
   if(out.designs||out.people)this.send()
   if(!w){if(!o.designs.length&&!o.people.length)throw Error('There is nothing in that file');return out}
   if(!o.bare&&this.kit)for(const b of Object.values(w.b))if(b.look){const id=homes.to.get(b.look);if(id)b.look=id;else{delete b.look;delete b.set}}
   let f='saves/'+slug(w.name),n=1;while(this.store.has(f))f='saves/'+slug(w.name).slice(0,36)+'-'+ ++n
   this.store.put(f,kept(w));return {file:f,name:w.name,...out}
  }
  throw Error('Unknown world operation')
 }

 // an order from a company. me: the browser that gives it, on a server
 order(c,me=null,role=''){
  const s=this.s,homes=this.homes
  if(me!=null){
   if(c.kind=='pick'){this.pick(me,c,role);this.save();this.send(this.key(me));return {ok:true,id:c.who}}
   if(c.kind!='join'&&!this.mine(me,c.who))throw Error(s.co[c.who]?'That company is not yours to run':'Join a company first')
   // the first passcode lets others in; a different one also sends out whoever came in by the old
   if(c.kind=='passcode'){
    if(!isPasscode(c.pics))throw Error('Choose two pictures')
    const l=this.lock(c.who),was=l.pics;l.pics=[...c.pics];if(was&&String(was)!==String(l.pics))l.keys=[me];this.tries.delete(s.locks[c.who]);this.store.put('keys',this.keys);this.send();return {ok:true,id:c.who}
   }
  }
  if(s.co[c.who]?.ai)throw Error('That company plays itself')
  if(c.kind=='dress'&&c.look!=null){
   const h=homes.get(c.look);if(!h||h.out)throw Error('That design is not on the shelf')
   const o=s.b[derive(s).occ[c.i]],B=this.kit.bases[h.design.base];if(o&&!B.of.includes(o.n=='stonehouse'?'house':o.n))throw Error('That design is for a '+B.name.toLowerCase())
  }
  const out=act(s,c)
  if(me!=null&&c.kind=='join')this.enroll(me,out)
  if(c.kind=='build'||c.kind=='trade')newLook(s,derive(s).occ[c.i],homes.list().filter(h=>h.use&&!h.out&&['house-0','house-0-'+s.co[c.who]?.style].includes(h.design.base)).map(h=>({id:h.id,job:h.design.job})))
  if(this.calm&&this.clients.size)this.due=true;else this.save()
  this.send(this.key(me));return {ok:true,id:out??null}
 }

 // --- what pages ask ---------------------------------------------------------------------------------------------------
 ask({method='GET',path,body='',me=null,role=''}){
  const keeper=!role||role=='admin'
  try{
   fit(this.s) // a world from a file may have been looked at in between
   if(method=='POST'){
    const c=JSON.parse(body)??{};if(path=='act'||path=='world')c.who=typeof c.who=='string'?c.who.slice(0,12):null // a company (on a walk it is a person)
    if(path=='world'&&me!=null&&!this.mine(me,c.who))c.who=null
    if(path=='act')return json(this.order(c,me,role))
    if(path=='world'&&!keeper)return no('Only an admin may look after the worlds',403)
    if(path=='world')return json({ok:true,...this.world(c)})
    if(path=='walk'){if(me!=null&&this.out.get(c.id)?.me!==me)throw Error('Nobody by that name is out walking');if(c.game)this.crowd.play(c.id,c.game,reach=>this.kit.place(this.s,c.game.hall,reach));else this.crowd.take(c);return {status:204,type:null,body:null}}
    if(path=='designs'||path=='people'){const out=(path=='people'?this.persons:this.homes).act(c);this.send();return json({ok:true,...out})}
    return no('Missing',404)
   }
   if(path=='designs'){const worn={};for(const o of Object.values(this.s.b))if(o.look)worn[o.look]=(worn[o.look]||0)+1 // in the world being played
    return json(this.homes.list().map(h=>({...h,worn:worn[h.id]||0})))}
   if(path=='people')return json(this.persons.list())
   if(path=='looks')return json(this.homes.slots)
   if(path=='outfits')return json(this.persons.slots)
   if(path=='worlds'&&!keeper)return json({current:this.summary(this.s,null,Date.now()),admin:false,admins:this.admins})
   if(path=='worlds')return json({...(role?{admin:true}:{}),current:this.summary(this.s,null,Date.now()),saves:this.list('saves'),autosaves:this.list('autosave'),keep:KEEP,bring:this.bring,most:this.most,take:this.take||role=='admin'})
   // a whole world shows what nobody has charted yet
   if(/^(worlds|files)\//.test(path)&&!(keeper&&(this.take||role)))return no(role?'Only an admin may take worlds along':'This server keeps its worlds to itself: a file would show what lies in the fog',403)
   if(path=='worlds/current')return json(short(this.s))
   // a world to take along, with what was made for it (share.mjs)
   const take=path.match(/^files\/(names\/)?(.+)$/);if(take&&(take[2]=='current'||isSave(take[2])&&this.store.has(take[2])))return json(pack(short(take[2]=='current'?this.s:opened(this.store.get(take[2]))),this.homes,this.persons,{names:!!take[1]}))
   const save=path.match(/^worlds\/(.+)$/)?.[1];if(isSave(save)&&this.store.has(save))return json(short(opened(this.store.get(save))))
   const old=path.match(/^(designs|people)\/(h[a-z0-9]+)\/(\d{1,6})$/),o=old&&(old[1]=='people'?this.persons:this.homes).version(old[2],old[3]);if(o)return json(o)
   return no('Missing',404)
  }catch(e){return e instanceof Clash?json({error:e.message,now:e.now},409):no(e.message)}
 }
}
