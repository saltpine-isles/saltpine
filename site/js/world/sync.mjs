// State sync between server and browsers: a full snapshot now and then, deltas in between.
// A delta is a list of ops: [path, value] sets the value at path, [path] deletes it.
// Objects, and arrays of unchanged length, are compared key by key; anything else that
// differs is replaced whole. Both sides must start from the same full snapshot.

export function diff(a,b,path=[],ops=[]){
 if(a===b)return ops
 const oa=a!==null&&typeof a=='object',ob=b!==null&&typeof b=='object',arr=Array.isArray(a)
 if(oa&&ob&&arr==Array.isArray(b)&&(!arr||a.length==b.length)){
 if(arr){for(let k=0;k<b.length;k++)if(a[k]!==b[k])diff(a[k],b[k],[...path,k],ops);return ops} // most of it is the map, hardly ever changed
 for(const k in b){
 if(!(k in a))ops.push([[...path,k],b[k]])
 else if(a[k]!==b[k])diff(a[k],b[k],[...path,k],ops)
 }
 for(const k in a)if(!(k in b))ops.push([[...path,k]])
 return ops
 }
 ops.push([path,b])
 return ops
}

// applies ops to o in place and returns it (a set at the empty path replaces the whole state)
export function patch(o,ops){
 for(const op of ops){
 const path=op[0]
 if(!path.length){o=op[1];continue}
 let t=o
 for(let i=0;i<path.length-1;i++)t=t[path[i]]
 const k=path[path.length-1]
 if(op.length>1)t[k]=op[1];else delete t[k]
 }
 return o
}

// The long lists of a state as a page keeps them, made again only after a message that touched them (touched). While the
// land stays as it is, every new state carries the very same t, isle and seen, so whoever works through the whole sea can
// tell with === that there is nothing to do. Nobody may write into them.
export class Maps{
 of=null
 touched(ops){if(!ops||ops.some(([p])=>!p.length||p[0]=='t'||p[0]=='isle'))this.of=null}
 take({t,isle}){if(this.of!==t){this.of=t;this.kept={t:t.join(''),isle:isle.slice(),seen:t.map(ch=>ch!='?')}}return this.kept}
}

// A map is mostly the same tile again and again. runs: [value, how many, value, how many …] for a long list; unruns
// gives the list back, and leaves alone what is a list or a string of tiles already.
export function runs(a){const out=[];let n=0;for(let i=0;i<a.length;i+=n){for(n=1;i+n<a.length&&a[i+n]===a[i];)n++;out.push(a[i],n)}return {runs:out}}
// the same from a function of the place, without the list
export function runsOf(n,f){const out=[];let v=n?f(0):null,k=0;for(let i=0;i<n;i++){const w=f(i);if(w!==v){out.push(v,k);v=w;k=0}k++}if(k)out.push(v,k);return {runs:out}}
export function unruns(o,most=1e7){
 if(!Array.isArray(o?.runs))return typeof o=='string'?[...o]:o
 const l=o.runs;let n=0;for(let k=1;k<l.length;k+=2){if(!Number.isInteger(l[k])||l[k]<1||(n+=l[k])>most)return null}
 const out=Array(n);let i=0;for(let k=0;k<l.length;k+=2)for(const end=i+l[k+1];i<end;i++)out[i]=l[k]
 return out
}
// A world for a file or a message, its three maps (terrain, islands, what is charted) short, and back again
const MAPS=['t','isle','seen']
export const pack=s=>charted({...s,...Object.fromEntries(MAPS.filter(k=>s[k]).map(k=>[k,runs(s[k])]))})
// what every company has charted for itself, where there is fog (rules.mjs, chartOf), is short in every world
export const charted=s=>s.charts?{...s,charts:Object.fromEntries(Object.entries(s.charts).map(([c,l])=>[c,l.runs?l:runs(Array.from(l,Boolean))]))}:s
export const uncharted=s=>{for(const c in s?.charts)s.charts[c]=Uint8Array.from(unruns(s.charts[c]));return s}
export const unpack=s=>s&&typeof s=='object'?Object.assign(s,Object.fromEntries(MAPS.filter(k=>s[k]).map(k=>[k,unruns(s[k])])),uncharted(s)):s
