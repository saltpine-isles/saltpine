// The world generator: a seed gives an archipelago, always the same one. How many islands, their kinds, sizes, crops,
// coasts, hills, groves and names all come out of it.
// (the sea is square so that the camera can turn it: view.mjs)
// How large it is belongs to the world (`sea`, in rules.mjs; none means one square of CELL tiles). W, H and N say how large the one at hand is,
// everywhere: whoever turns to another world calls fit(s) in rules.mjs first, which calls span.
export const CELL=160
export let W=CELL,H=CELL
let N=W*H
export function span(side=CELL){if(side===W)return false;W=H=side;N=W*H;return true}
export const random=seed=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}

// Everybody who types the same seed gets the same world, whatever browser or server works it out. So this file must use
// nothing that machines may round differently: only + - * / and Math.sqrt, and these instead of Math.sin, atan2 and
// hypot. test.mjs looks for others, and pins a few worlds. A change here changes what every seed gives: raise GEN then.
export const GEN=1
const PI=3.141592653589793,TAU=2*PI
const hyp=(a,b)=>Math.sqrt(a*a+b*b)
function sin(x){x-=TAU*Math.round(x/TAU);if(x>PI/2)x=PI-x;if(x<-PI/2)x=-PI-x;const q=x*x;let t=x,r=x;for(let n=2;n<18;n+=2){t*=-q/(n*(n+1));r+=t}return r}
function atan2(y,x){
 const a=Math.abs(x),b=Math.abs(y);if(!a&&!b)return 0
 let t=a>b?b/a:a/b;t/=1+Math.sqrt(1+t*t);t/=1+Math.sqrt(1+t*t) // a quarter of the angle, small enough for a short series
 const q=t*t;let r=0;for(let n=19;n>0;n-=2)r=1/n-q*r
 r*=4*t;if(a<=b)r=PI/2-r;if(x<0)r=PI-r;return y<0?-r:r
}
// a throw of the bell curve: mostly within 1 of nought, one in twenty beyond 2, one in several hundred beyond 3, never past 6
const bell=rand=>{let v=-6;for(let k=0;k<12;k++)v+=rand();return v}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

export const SEAS=[1,2,4] // how far a world may grow, in squares across, to choose from. Worlds begun when 8 could be chosen keep it (rules.mjs, LARGEST)
// What somebody asked for when starting a world: a seed (a number, or any words) and whether the big island of four
// corners lies in its middle. Anything else, or nothing, gives a number out of the hat. word: the seed to pass on.
export function sow({seed,four,max}={}){
 const word=typeof seed=='string'||typeof seed=='number'?String(seed).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N} -]/gu,'').replace(/\s+/g,' ').trim().slice(0,24):''
 const w=word||String(Math.floor(Math.random()*1e9)) // few enough to try them all would give the chart away
 let n=0;if(/^\d{1,9}$/.test(w))n=+w;else{n=2166136261;for(const c of w)n=Math.imul(n^c.codePointAt(0),16777619);n=(n>>>0)%2147483648}
 return {seed:n,word:w,four:four!==false,...(SEAS.includes(max)&&max>1?{max}:{})}
}

// The kinds of islands. often: how often one is drawn; rx, ry: half its width and height in tiles when it is of the
// middling size; groves and hills: [how many, radius]; river: how many streams from the hills to the sea; crops: how
// likely its farms and pastures can raise each (see the two ways up in rules.mjs); home: a place to begin a town.
const sorts={
 Temperate:{often:24,rx:14,ry:11,groves:[4,2.6],hills:[2,2.8],ore:0,river:1,home:true,crops:{grain:.6,meat:.6,apple:.45,milk:.4,wool:.2}},
 Fertile:{often:15,rx:12.2,ry:8.6,groves:[2,2.2],hills:[1,1.9],ore:0,river:1,home:true,crops:{grain:.8,meat:.7,apple:.6,wool:.5,cotton:.4}},
 Wooded:{often:16,rx:9.4,ry:9.8,groves:[5,2.6],hills:[1,2.5],ore:2,river:.8,home:true,crops:{wool:.85,milk:.4,apple:.15}},
 'Small coastal':{often:14,rx:7.7,ry:6.6,groves:[2,1.8],hills:[1,1.45],ore:0,river:0,crops:{wool:.8,meat:.2}},
 Tropical:{often:15,rx:10.9,ry:8.2,groves:[3,2.1],hills:[1,2],ore:0,river:.2,crops:{cotton:.85,cane:.85}},
 Mountainous:{often:13,rx:10.6,ry:9.5,groves:[2,2],hills:[3,3.6],ore:7,river:0,crops:{milk:.85,wool:.2}},
 Volcanic:{often:6,rx:7.4,ry:6.8,groves:[1,1.6],hills:[1,3.2],ore:3,river:0,crops:{cane:.7,milk:.6}},
 Lagoon:{often:0,rx:12.6,ry:9.6,groves:[4,2.1],hills:[1,2.6],ore:0,river:1,crops:{cane:.9,cotton:.9,meat:.9}}
}
// what every world has on at least two islands, wherever they lie, not counting the island people's and the four corners
export const PRIMARY=['grain','meat','apple','wool','cotton','cane','milk'],VEIN=3
export const ROOM=700 // land for several companies: such an island is shared
const roomOf=K=>PI*.87*K.rx*K.ry
// The islands of a world: how many, which kinds, how large and what is on them, each a throw of the bell curve round the
// middling one. Fixed are only the island people's home, four islands fit for a town, one small coast, not too
// small, for the trading post (ai.mjs), and that nothing anybody needs is missing.
// home: the square where people begin; the others hold whatever chance brings. area: how many squares of CELL it covers.
function draw(rand,four,home=true,area=1){
 const n=clamp(Math.round((four?15:19)+19*(area-1)+(four?1.8:2.4)*area*bell(rand)),four?10:13,30*area),names=Object.keys(sorts)
 const pick=l=>{let v=rand()*l.reduce((t,k)=>t+sorts[k].often,0);return l.find(k=>(v-=sorts[k].often)<0)||l[0]},homes=names.filter(k=>sorts[k].home)
 const kinds=home?['Lagoon',...Array.from({length:4},()=>pick(homes)),'Small coastal']:[];while(kinds.length<n)kinds.push(pick(names))
 const list=kinds.map((kind,k)=>{
 const S=sorts[kind],m=k||!home?clamp(1+.27*bell(rand),!home?.72:k<5?.95:k<6?1.1:.72,3):clamp(1+.1*bell(rand),.9,1.4),long=clamp(1+.1*bell(rand),.75,1.35),turned=rand()<.5
 let rx=S.rx*m*long,ry=S.ry*m/long;if(turned)[rx,ry]=[ry,rx]
 const thin=Math.min(rx,ry),many=(v,w)=>Math.max(1,Math.round(v*m+w*bell(rand)))
 return {kind,m,rx,ry,home:!!S.home,folk:home&&!k,groves:[many(S.groves[0],.7),S.groves[1]*clamp(1+.1*bell(rand),.7,1.4)],hills:[many(S.hills[0],.4),Math.min(thin*.45,S.hills[1]*Math.sqrt(m)*clamp(1+.1*bell(rand),.7,1.4))],
 ore:S.ore?Math.max(1,Math.round(S.ore*m+1.2*bell(rand))):0,river:Math.floor(S.river*m+rand()*.9),crops:PRIMARY.filter(c=>rand()<Math.min(.95,(S.crops[c]||0)*Math.max(.8,m)))}
 })
 // what is missing goes where it suits best: the kind it likes, with room, and not too much there already
 const suits=(K,c)=>(sorts[K.kind].crops[c]||.02)*Math.min(2,K.m)/(1+K.crops.length),own=list.filter(K=>!K.folk),best=(l,f)=>l.reduce((a,b)=>f(b)>f(a)?b:a)
 for(const K of list)if(!K.crops.length)K.crops.push(best(PRIMARY,c=>sorts[K.kind].crops[c]||0))
 if(home)for(const c of PRIMARY)while(own.filter(K=>K.crops.includes(c)).length<2)best(own.filter(K=>!K.crops.includes(c)),K=>suits(K,c)).crops.push(c)
 if(home)while(own.filter(K=>K.ore>=VEIN).length<2){const K=best(own.filter(K=>K.ore<VEIN),K=>K.ore*3+K.hills[0]*K.hills[1]);K.ore=VEIN+1;K.hills[1]=Math.max(K.hills[1],2.2)}
 for(const K of list)K.crops.sort((a,b)=>PRIMARY.indexOf(a)-PRIMARY.indexOf(b))
 // a third of them, the roomiest of the right kinds, are where newcomers begin; the greatest have room for several
 if(home)for(const K of own.filter(K=>K.home).sort((a,b)=>roomOf(b)-roomOf(a)).slice(0,Math.max(4,Math.round(n/3))))K.start=true
 for(const K of own)if(roomOf(K)>=ROOM){K.shared=true;if(K.home)K.kind='Great'}
 return list
}
// Names are made up: one from the first list, or two halves put together, never the same twice in a world. Only the island
// people name their home in their own tongue, and the big island is called for its four corners.
const whole=['Pinehaven','Thornbay','Larkholm','Ashmere','Rowanstead','Hazelwick','Elderby','Mossgrave','Quillhaven','Dovemantle','Wickerfield','Sorrelby','Tansy Hill','Gullrock','Puffin Knoll','Saltwick','Driftholm','Kittiwake','Netherstrand','Curlew Spit','Sunreach','Lantana','Calabash Isle','Goldensand','Stonewether','Highfell','Eaglestair','Windhollow','Barleyholm','Honeymead','Plentywell','Clovermarsh','Tillerby','Greengage','Emberkey','Kettlefire','Hearthstone Isle','Wrenfold','Owlshade','Antlerholt','Fernhollow','Tanglebriar','Nightjar Wood','Longmeadow','Midsummer Isle','Lanternhead','Tumbledown','Farthing Isle']
const half=['Amber','Ash','Briar','Brook','Cove','Crag','Drift','Dune','Elder','Fell','Fern','Finch','Fox','Gull','Heron','Holm','Kelp','Lark','Marsh','Mere','Moss','Otter','Pearl','Pine','Reed','Salt','Sand','Stone','Thorn','Tide','Wick','Willow','Wind','Wren']
// a large sea runs out of names: then these go before one
const before=['Far','Little','Old','New','Great','Upper','Lower','Outer','High','Lone','Fair','Lost']
const lists={
 'Four corners':['Fourwinds','Crossways','Compass Isle','Fourholm','Allgather','Quarterstone','Kindred Isle','Passmeet','Hearthmeet','Cornerstone Isle'],
 Lagoon:['Oromea','Ilowen Lagoon','Miravai','Talume','Osharee','Nerivel','Selune Water','Amaro Reach','Vellamie','Ysolane']
}
export function christened(rand,used,kind){
 const of=l=>l[Math.floor(rand()*l.length)];let name
 for(let k=0;!name||used.has(name);k++){
 if(lists[kind]&&k<200)name=of(lists[kind])
 else if(rand()<.5)name=of(whole)
 else{const a=of(half),b=of(half).toLowerCase();name=a.toLowerCase()==b||a.at(-1).toLowerCase()==b[0]?null:a+b}
 if(name&&k>=260)name=of(before)+' '+name
 }
 used.add(name);return name
}

// distance in tiles between the coasts of two ellipses, along the line between their centres
const gapOf=(a,b)=>{
 const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||1,u=dx/d,v=dy/d,r=p=>1/hyp(u/p.rx,v/p.ry)
 return d-r(a)-r(b)
}
// Scatter the islands with open sea between them. fixed: land already there. Where they do not fit after many tries, all
// of them are made a little smaller.
const GAP=8
const byArea=l=>l.map((_,k)=>k).sort((a,b)=>l[b].rx*l[b].ry-l[a].rx*l[a].ry||a-b)
// sq: the square of the sea they lie in, {x, y, c (its side)}; all of it that is left belongs to them
function place(rand,list,fixed=[],must=true,scale=1,sq={x:0,y:0,c:W}){
 const put=[],size=()=>(.96+rand()*.1)*scale
 for(const k of byArea(list)){
 const p={rx:list[k].rx*size(),ry:list[k].ry*size()}
 let ok=false
 for(let t=0;t<90&&!ok;t++){
 const mx=p.rx*1.15+4,my=p.ry*1.15+4
 p.x=sq.x+mx+rand()*(sq.c-2*mx);p.y=sq.y+my+rand()*(sq.c-2*my)
 ok=mx<sq.c/2&&my<sq.c/2&&put.every(q=>!q||gapOf(p,q)>=GAP)&&fixed.every(q=>gapOf(p,q)>=GAP)
 }
 if(!ok){if(must)return null;continue}
 put[k]=p
 }
 return put
}
function scatter(rand,list,fixed,sq){
 for(let tries=1,scale=1;;tries++){const put=place(rand,list,fixed,true,scale,sq);if(put)return put;if(tries%40==0)scale*=.96}
}

const sides=i=>[i%W?i-1:-1,i%W<W-1?i+1:-1,i-W,i+W<N?i+W:-1].filter(j=>j>=0)
const each=(x,y,r,fn)=>{for(let v=Math.max(0,Math.floor(y-r));v<=Math.min(H-1,Math.ceil(y+r));v++)for(let u=Math.max(0,Math.floor(x-r));u<=Math.min(W-1,Math.ceil(x+r));u++)fn(v*W+u,hyp(u-x,v-y))}
// The sea is laid out in squares of CELL tiles, each drawn from a seed of its own made of the world's and its place,
// counted from the home square (0, 0). So a square is the same whenever it is found, and none needs to know its
// neighbors: place keeps islands off its edges.
// A new world is its home square. four: with the big island of four corners in the middle of it.
export function generate(seed,{four=true}={}){
 span(CELL)
 const land={t:Array(N).fill('~'),isle:Array(N).fill(-1),isles:[]}
 return {...land,home:square(land,seed,{four})}
}
// draws the square (x, y) into the world's lists, where (left, top) is its first tile, and returns where a trader would
// rest there. far: how many squares away from home an island lies. Names already given are not given again.
export function square({t,isle,isles},seed,{x=0,y=0,left=0,top=0,four=false}){
 const far=Math.max(Math.abs(x),Math.abs(y)),own=far?Math.imul(Math.imul(seed^0x51ED27,0x2545F491)^x*0x1F35B5+y*0x5BD1E9,0x27D4EB2F):seed,c=CELL,sq={x:left,y:top,c},rand=random(own),pen=random(own^0x2F6E2B1),k0=isles.length
 const used=new Set(isles.flatMap(I=>I.four?[I.name,I.four]:[I.name]))
 const mid=four&&!far?{x:sq.x+c/2+(rand()-.5)*6,y:sq.y+c/2+(rand()-.5)*6,rx:CORNERS.r+1,ry:CORNERS.r+1}:null
 const list=draw(rand,!!mid,!far),put=scatter(rand,list,mid?[mid]:[],sq),big=mid?cornered(mid,k0+list.length,t,isle,rand,pen,used):[]
 list.forEach((K,k)=>raise(K,k0+k,put[k],t,isle,rand))
 isles.push(...list.map(K=>({...island(K,pen,used),...(far?{far}:{})})),...big)
 return resting(t,sq)
}
// new lands in the open water around an older, smaller world (rules.mjs, migrate): the island people's and others, as
// many as fit. land: the world's t and isle, grown in place; returns the new islands.
export function discover(t,isle,isles,seed){
 const rand=random(seed),used=new Set(isles.map(I=>I.name)),fixed=[]
 isles.forEach((_,k)=>{let x0=W,y0=H,x1=-1,y1=-1;for(let i=0;i<N;i++)if(isle[i]===k){const x=i%W,y=Math.floor(i/W);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}if(x1>=0)fixed.push({x:(x0+x1)/2,y:(y0+y1)/2,rx:(x1-x0+1)/2,ry:(y1-y0+1)/2})})
 const list=draw(rand,true).slice(0,9);let best=[];for(let n=0;n<60;n++){const put=place(rand,list,fixed,false),size=put.filter(Boolean).length;if(size>best.filter(Boolean).length)best=put}
 const out=[]
 best.forEach((p,k)=>{if(!p)return;raise(list[k],isles.length+out.length,p,t,isle,rand);out.push(island(list[k],rand,used))})
 return out
}
const island=(K,rand,used)=>({name:christened(rand,used,K.kind),kind:K.kind,crops:[...K.crops],start:!!K.start,...(K.shared?{shared:true}:{}),...(K.folk?{folk:true}:{}),owner:null,stock:{},sell:{},buy:{},warn:{}})
// The big island: four homes on one land. Two ridges cross in its middle and run out to the sea, so that anyone can see
// where a corner ends, and each arm has one pass through it, wide enough for a road. Every corner is an island of its
// own to the rules, with four: the name they share (rules.mjs, corner). What grows differs from corner to corner, so
// that neighbors have something to carry over the pass.
const round_=v=>v*v*Math.sqrt(Math.abs(v)) // to the power of 2.5: a square with round corners
export const CORNERS={r:29,pass:5}
const quarters=[{crops:['grain','apple'],ore:3},{crops:['wool','milk'],ore:5},{crops:['cotton','meat'],ore:3},{crops:['cane','milk'],ore:4}]
function cornered(c,k0,t,isle,rand,pen,used){
 const a=rand()*7,b=rand()*7,e=[rand()*7,rand()*7,rand()*7,rand()*7],R=CORNERS.r
 // the two ridge lines, each winding a little; they are also the borders
 const wind=(d,q)=>2.1*sin(d/8+e[q])*Math.min(1,Math.abs(d)/9),X=y=>c.x+wind(y-c.y,0),Y=x=>c.y+wind(x-c.x,1)
 const gaps=[0,1,2,3].map(()=>R*(.5+rand()*.16)) // how far from the middle each pass lies
 each(c.x,c.y,R*1.3,i=>{
 const x=i%W,y=Math.floor(i/W),dx=x-c.x,dy=y-c.y,th=atan2(dy,dx),r=round_(dx/R)+round_(dy/R)
 if(r>=round_(.95+.035*sin(4*th+a)+.03*sin(7*th+b)))return
 isle[i]=k0+(x>X(y)?1:0)+(y>Y(x)?2:0);t[i]='.'
 // u: along the arm from the middle, v: how far off its line; the pass is kept clear a little way into both corners
 for(const [u,v,w,g] of [[dy,x-X(y),2,dy<0?0:1],[dx,y-Y(x),3,dx<0?2:3]]){
 const open=Math.abs(Math.abs(u)-gaps[g])<=CORNERS.pass/2
 if(open&&Math.abs(v)<7)t[i]=':';else if(Math.abs(v)<2.35+.5*sin(u/2.7+e[w])&&t[i]!=':')t[i]='^'
 }
 if(hyp(dx,dy)<4.4+.6*sin(3*th+b))t[i]='^'
 })
 const deal=quarters.map(q=>[rand(),q]).sort((p,q)=>p[0]-q[0]).map(q=>q[1])
 const four=christened(pen,used,'Four corners')
 const out=deal.map((q,j)=>{
 const s=R*.5,p={x:c.x+(j%2?s:-s),y:c.y+(j>1?s:-s),rx:13,ry:13,reach:R*1.5}
 dress({start:true,rx:13,groves:[4,2.7],hills:[1,2.4],river:1,ore:q.ore,off:(x,y)=>Math.min(Math.abs(x-X(y)),Math.abs(y-Y(x)))},k0+j,p,t,isle,rand)
 return {name:four+' '+['Northwest','Northeast','Southwest','Southeast'][j],kind:'Four corners',crops:[...q.crops],start:false,four,owner:null,stock:{},sell:{},buy:{},warn:{}}
 })
 for(let i=0;i<N;i++)if(t[i]==':')t[i]='.'
 return out
}
// where the trader rests: open water by the western edge of the home square, well clear of land
export function resting(t,sq={x:0,y:0,c:W}){
 const clear=i=>{let ok=t[i]=='~';each(i%W,Math.floor(i/W),4,(j,d)=>{if(d<=4&&t[j]!='~')ok=false});return ok}
 for(let x=4;x<sq.c;x++)for(let y=sq.c/2|0,q=0;q<sq.c-8;q++){const i=(sq.y+4+(y+q)%(sq.c-8))*W+sq.x+x;if(clear(i))return i}
 return W+1
}
// one island of kind K at p, as island number k
function raise(K,k,p,t,isle,rand){
 const a=rand()*7,b=rand()*7,c=rand()*7,wild=Math.min(1,15/Math.max(p.rx,p.ry))
 // a rounded coast with a few broad bays and headlands
 each(p.x,p.y,Math.max(p.rx,p.ry)*1.3,i=>{
 const dx=(i%W-p.x)/p.rx,dy=(Math.floor(i/W)-p.y)/p.ry,th=atan2(dy,dx)
 if(hyp(dx,dy)>=.93+wild*(.11*sin(3*th+a)+.07*sin(5*th+b)+.05*sin(2*th+c)))return
 let free=true;each(i%W,Math.floor(i/W),6,(j,d)=>{if(d<6&&isle[j]>=0&&isle[j]!==k)free=false}) // never closer to another island
 if(free){t[i]='.';isle[i]=k}
 })
 dress(K,k,p,t,isle,rand)
}
// hills, ore, streams and woods on the bare land of island k (':' is ground to be left clear)
function dress(K,k,p,t,isle,rand){
 const land=[];each(p.x,p.y,p.reach||Math.max(p.rx,p.ry)*1.3+2,i=>{if(isle[i]===k)land.push(i)})
 // how far inland a tile is, for hills
 const coast=i=>{let d=9;each(i%W,Math.floor(i/W),4,(j,e)=>{if(isle[j]!==k&&e<d)d=e});return d}
 // hills and woods of the big island keep off its ridges, so that those read as walls with one gap each
 const shy=(x,y,d)=>K.off?Math.min(0,K.off(x,y)-d)*4:0
 // hills: whole massifs inland, apart from each other; ore veins line their feet
 const hills=[]
 for(let n=0;n<K.hills[0];n++){
 const r=K.hills[1]*(.88+rand()*.24)
 let at=null,far=-1
 for(let m=0;m<30;m++){
 const i=land[Math.floor(rand()*land.length)],x=i%W,y=Math.floor(i/W)
 // keep massifs off the middle of a start island, where a town wants to be
 const mid=K.start&&K.rx>12?Math.min(5,hyp((x-p.x)/2,y-p.y)):3,f=Math.min(coast(i),r+1.6)*2+Math.min(7,...hills.map(q=>hyp(q.x-x,q.y-y)-q.r-r))+mid+shy(x,y,r+7)
 if(f>far){far=f;at={x,y,r}}
 }
 hills.push(at)
 const w=rand()*7
 each(at.x,at.y,r*1.3,(i,d)=>{if(isle[i]===k&&t[i]!=':'&&sides(i).every(j=>isle[j]===k)&&d<r*(1+.14*sin(3*atan2(Math.floor(i/W)-at.y,i%W-at.x)+w)))t[i]='^'})
 }
 for(let o=0,m=0;o<K.ore&&m<4000;m++){
 const i=land[Math.floor(rand()*land.length)]
 if(t[i]=='.'&&(sides(i).some(j=>t[j]=='^')||m>3000)){t[i]='*';o++}
 }
 // streams: from the foot of the hills to the sea, meandering, never through rock or the middle of
 // a start island (roads cross them on bridges)
 for(let n=0;n<(K.river||0);n++)stream(K,k,p,t,isle,land,hills,rand)
 // groves: rounded woods with ragged edges
 const woods=[]
 for(let n=0;n<K.groves[0];n++){
 const r=K.groves[1]*(.8+rand()*.45)
 let at=null,far=-1e9
 for(let m=0;m<14;m++){
 const i=land[Math.floor(rand()*land.length)],x=i%W,y=Math.floor(i/W)
 const mid=K.start&&K.rx>12?Math.min(9,hyp((x-p.x)*.8,y-p.y))*1.2:0,f=Math.min(8,...woods.map(q=>hyp(q.x-x,q.y-y)))+mid+rand()*2-(t[i]=='.'?0:9)+shy(x,y,r+4)
 if(f>far){far=f;at={x,y}}
 }
 woods.push(at)
 each(at.x,at.y,r*1.3,(i,d)=>{if(isle[i]===k&&t[i]=='.'&&d<r*(.8+rand()*.45))t[i]='T'})
 }
}
// the cheapest way over uneven ground from a hill's foot to a stretch of coast far enough off
function stream(K,k,p,t,isle,land,hills,rand){
 const rough=new Map(land.map(i=>[i,1+rand()*rand()*7+(K.start&&K.rx>12?Math.max(0,6-hyp((i%W-p.x)*.8,Math.floor(i/W)-p.y)):0)]))
 const free=i=>isle[i]===k&&t[i]=='.'
 const feet=land.filter(i=>free(i)&&sides(i).some(j=>t[j]=='^')&&!sides(i).some(j=>t[j]=='='||t[j]=='~'))
 if(!feet.length)return
 const from=feet[Math.floor(rand()*feet.length)],dist=new Map([[from,0]]),prev=new Map(),open=new Set([from])
 while(open.size){
 let i=-1,d=1e9;for(const j of open)if(dist.get(j)<d){d=dist.get(j);i=j}
 open.delete(i)
 for(const j of sides(i)){
 // one bank of land between it and an older stream, and between its own bends where it can
 if(!free(j)||sides(j).some(q=>t[q]=='='))continue
 const e=d+rough.get(j);if(e<(dist.get(j)??1e9)){dist.set(j,e);prev.set(j,i);open.add(j)}
 }
 }
 // mouths: coast tiles on a side away from the source, the nearest third of them left out
 const run=i=>{let n=1;for(let x=i;prev.has(x);x=prev.get(x))n++;return n}
 const mouths=[...dist.keys()].filter(i=>sides(i).filter(j=>isle[j]!==k).length==1).map(i=>[run(i),i]).filter(([n])=>n>=Math.min(p.rx,p.ry)*.7&&n<=Math.max(p.rx,p.ry)*2).sort((a,b)=>a[0]-b[0])
 if(!mouths.length)return
 let x=mouths[Math.floor(mouths.length*(.2+rand()*.6))][1];const path=[];for(;x!=null;x=prev.get(x))path.push(x)
 for(const i of path)t[i]='='
}
