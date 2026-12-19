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
const image = project + ':local'
const uploads = join(root,'.balcao','uploads')
const db = 'balcao_' + id
const subnet = process.env.BALCAO_SUBNET || '10.' + (128 + parseInt(id.slice(0,2),16)%120) + '.' + parseInt(id.slice(2,4),16) + '.0/24'
Object.assign(process.env, { BALCAO_DB:db, BALCAO_IMAGE:image, BALCAO_SUBNET:subnet })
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
const compose = (...args)=>docker('compose','-p',project,...args)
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
  compose('up','-d','--wait','--wait-timeout','180')
  compose('exec','-T','api','node_modules/.bin/tsx','prisma/seed.ts')
  git('config','--local','core.hooksPath','.githooks')
  console.log('Projeto:',project)
  console.log('API:',url('api','4000'))
  console.log('Front:',url('web','5173'))
  console.log('Banco:',db)
  console.log('Anexos:',uploads)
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
