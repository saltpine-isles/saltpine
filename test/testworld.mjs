// The world the tests play, kept as a file: the chart of seed 1 from before worlds were drawn. The scripted companies
// know their way about it (0 the grain home, 2 cotton and cane, 3 the iron mountain, 6 the wooded island, 7 the goat
// home), and what they measure stays comparable however the generator changes. seed: only for names and chance.
import fs from 'node:fs'
import {fresh as begin} from '../site/js/world/rules.mjs'
const text=fs.readFileSync(new URL('./testworld.json',import.meta.url),'utf8')
export function fresh(seed=1){
 const {home,isles,isle,t}=JSON.parse(text)
 return begin(seed,{map:{home,isles,t:[...t.join('')],isle:isle.split(' ').flatMap(q=>{const [k,n]=q.split('*').map(Number);return Array(n).fill(k)})}})
}
