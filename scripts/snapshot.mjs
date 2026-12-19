// The image supplies dependencies. Audit a fresh source tree, including untracked files.
import {cpSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
for(const dir of ['api','web']){
  for(const sub of ['src','prisma','test']) rmSync(dir+'/'+sub,{recursive:true,force:true})
  cpSync('/input/'+dir,dir,{recursive:true,filter:p=>!['node_modules','.env','dist'].includes(basename(p)) || p.includes('/src/')})
}
await import('./gates.mjs')
