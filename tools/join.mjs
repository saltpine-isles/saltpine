// The whole game from its two halves: this engine, and the art part from its own repository (saltpine-art), put
// together in a folder that any web server can hand out. Neither half is changed.
//   node tools/join.mjs <out> [<saltpine-art>]      without the art: the engine alone, with its two plain boards
import fs from 'node:fs'
import path from 'node:path'
const [out,art]=process.argv.slice(2);if(!out)throw Error('join.mjs <out> [<saltpine-art>]')
const site=path.resolve(import.meta.dirname,'../site'),mark=path.join(out,'.joined')
if(fs.existsSync(out)&&fs.readdirSync(out).length){if(!fs.existsSync(mark))throw Error(out+' holds something else');fs.rmSync(out,{recursive:true})}
fs.cpSync(site,out,{recursive:true});fs.writeFileSync(mark,'')
if(art){
 const from=path.join(art,'art');if(!fs.existsSync(path.join(from,'js/page.mjs')))throw Error('No art part in '+art+(fs.existsSync(art)?'. If it is a submodule: git submodule update --init':''))
 fs.cpSync(from,path.join(out,'art'),{recursive:true,filter:f=>path.basename(f)!='masters'})
 const conf=path.join(out,'js/config.mjs'),t=fs.readFileSync(conf,'utf8'),line=/^export const art=.*$/m;if(!line.test(t))throw Error('config.mjs has no art');fs.writeFileSync(conf,t.replace(line,"export const art='art/js/'"))
}
console.log(out+(art?': the whole game':': the engine alone'))
