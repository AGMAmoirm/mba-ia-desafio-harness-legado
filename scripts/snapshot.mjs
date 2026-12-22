// A imagem fornece só as dependências (node_modules, travadas pelos lockfiles).
// O código auditado é copiado de /input para um diretório limpo, inclusive arquivos novos
// e sem resto do que já foi apagado na cópia; depois os node_modules da imagem são ligados.
import {cpSync,mkdirSync,symlinkSync} from 'node:fs'
import {basename} from 'node:path'
const work='/work'
mkdirSync(work)
for(const dir of ['api','web']){
  cpSync('/input/'+dir,work+'/'+dir,{recursive:true,filter:p=>!['node_modules','.env','dist'].includes(basename(p)) || p.includes('/src/')})
  symlinkSync('/balcao/'+dir+'/node_modules',work+'/'+dir+'/node_modules','dir')
}
symlinkSync('/balcao/node_modules',work+'/node_modules','dir')
symlinkSync('/balcao/scripts',work+'/scripts','dir')
cpSync('/input/eslint.config.mjs',work+'/eslint.config.mjs')
process.chdir(work)
await import('./gates.mjs')
