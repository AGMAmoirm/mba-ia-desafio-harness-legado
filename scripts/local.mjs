import { createHash, randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)))
process.chdir(root)
const [task, option] = process.argv.slice(2)
const id = createHash('sha256').update(root).digest('hex').slice(0,12)
const project = 'mba-04-09-balcao-' + id
// A tag da imagem muda quando muda o que ela instala (lockfiles, Dockerfile, schema do Prisma):
// os gates reconstroem a imagem sozinhos em vez de auditar com dependências velhas.
const inputs = ['Dockerfile','package-lock.json','api/package-lock.json','web/package-lock.json','api/prisma/schema.prisma','eslint.config.mjs']
const deps = createHash('sha256')
for(const file of inputs) deps.update(file+'\0').update(existsSync(file)?readFileSync(file):'')
const image = project + ':' + deps.digest('hex').slice(0,12)
const uploads = join(root,'.balcao','uploads')
const db = 'balcao_' + id
// Sub-rede: por padrão o Docker escolhe. BALCAO_SUBNET força uma faixa; se o Docker não tiver
// faixa livre, a subida usa uma derivada do id da cópia e a guarda em .balcao/subnet.
const savedSubnet = join(root,'.balcao','subnet')
const derived = '10.' + (128 + parseInt(id.slice(0,2),16)%120) + '.' + parseInt(id.slice(2,4),16) + '.0/24'
const uid = process.getuid?.() ?? 1000, gid = process.getgid?.() ?? 1000
Object.assign(process.env, { BALCAO_DB:db, BALCAO_IMAGE:image, BALCAO_UID:String(uid), BALCAO_GID:String(gid) })
function subnet(){
  return process.env.BALCAO_SUBNET || (existsSync(savedSubnet) ? readFileSync(savedSubnet,'utf8').trim() : '')
}
function run(cmd,args,capture=false){
  const result = spawnSync(cmd,args,{stdio:capture?'pipe':'inherit',encoding:'utf8'})
  if(result.error) throw result.error
  if(result.status!==0){
    if(cmd==='docker' && args[0]==='run' && result.status===1){
      process.exitCode=1
      return
    }
    throw Error(result.stderr || cmd+' '+args[0]+' falhou')
  }
  return result.stdout?.trim()
}
const docker = (...args)=>run('docker',args)
function files(){
  const fixed = subnet()
  if(!fixed) return []
  process.env.BALCAO_SUBNET = fixed
  return ['-f','docker-compose.yml','-f','docker-compose.subnet.yml']
}
const compose = (...args)=>docker('compose','-p',project,...files(),...args)
const git = (...args)=>run('git',args,true)
const build = ()=>docker('build','-q','-t',image,'.')
function url(service,port){
  return 'http://' + run('docker',['compose','-p',project,'port',service,port],true)
}

function up(){
  mkdirSync(uploads,{recursive:true})
  const key = '.balcao/key'
  if(!existsSync(key)) writeFileSync(key,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
  process.env.BALCAO_SECRET=readFileSync(key,'utf8')
  build()
  try{
    compose('up','-d','--wait','--wait-timeout','180')
  }catch(e){
    const network = spawnSync('docker',['network','inspect',project+'_default'],{stdio:'ignore'}).status===0
    if(subnet() || network) throw e
    console.error('Rede não criada (Docker sem faixa livre?). Usando a sub-rede '+derived+', guardada em .balcao/subnet.')
    writeFileSync(savedSubnet,derived+'\n')
    compose('up','-d','--wait','--wait-timeout','180')
  }
  compose('exec','-T','api','node_modules/.bin/tsx','prisma/seed.ts')
  git('config','--local','core.hooksPath','.githooks')
  console.log('Projeto:',project)
  console.log('API:',url('api','4000'))
  console.log('Front:',url('web','5173'))
  console.log('Banco:',db)
  console.log('Anexos:',uploads)
  if(subnet()) console.log('Sub-rede:',subnet())
}
function gates(){
  const staged = option==='--staged'
  if(spawnSync('docker',['image','inspect',image],{stdio:'ignore'}).status!==0) build()
  const source=staged?mkdtempSync(join(tmpdir(),'balcao-index-')):root
  try{
    if(staged) git('checkout-index','--all','--prefix='+source+sep)
    docker('run','--rm','--network','none','-v',source+':/input:ro',
      '-v',join(source,'scripts')+':/balcao/scripts:ro',image,'node','scripts/snapshot.mjs',...(staged?['--quick']:[]))
  }finally{
    if(staged) rmSync(source,{recursive:true,force:true})
  }
}
try{
  process.env.BALCAO_SECRET ||= 'unused'
  if(task==='up') up()
  else if(task==='down') compose('down','--remove-orphans')
  else if(task==='gates') gates()
  else throw Error('Use up, down ou gates')
}catch(e){
  console.error(e.message)
  process.exitCode=1
}
