import ts from 'typescript'
import { ESLint } from 'eslint'
import typescript from 'typescript-eslint'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, relative, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'

const failures = new Set()
const base = process.cwd()
const rel = file => relative(base, resolve(file))
const report = (id, file, msg = '') => failures.add([id, file, msg.replace(/\s+/g, ' ').trim()].join(' ').trim())
const full = !process.argv.includes('--quick')
const projects = ['api','web']
const graph = new Map()
const cli = (cwd, bin, args) => spawnSync(process.execPath, [resolve(bin), ...args], {
  cwd, encoding:'utf8', maxBuffer:16*1024*1024,
  env:{...process.env, NO_COLOR:'1', DATABASE_URL:'postgresql://balcao:balcao@db/balcao', AI_MODE:'fake'}
})

function sources(dir) {
  return readdirSync(dir, {recursive:true, withFileTypes:true})
    .filter(f=>f.isFile() && /\.[cm]?[jt]sx?$/.test(f.name) &&
      !relative(dir, f.parentPath).split('/').some(d=>['node_modules','dist'].includes(d) && !relative(dir,f.parentPath).startsWith('src/')) )
    .map(f=>rel(resolve(f.parentPath,f.name)))
}

function project(dir) {
  const config = ts.readConfigFile(dir+'/tsconfig.json',ts.sys.readFile)
  if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText,' '))
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve(dir), {}, resolve(dir,'tsconfig.json'))
  const files = sources(dir)
  const options = {...parsed.options,allowJs:true,checkJs:true,noEmit:true}
  const program = ts.createProgram([...new Set([...parsed.fileNames,...files.map(f=>resolve(f))])],options)
  for (const d of [...parsed.errors,...ts.getPreEmitDiagnostics(program)]) {
    const line = d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line+1 : 0
    report('G1',d.file?rel(d.file.fileName):dir+'/tsconfig.json',line+' TS'+d.code+' '+ts.flattenDiagnosticMessageText(d.messageText,' '))
  }
  if(full) for(const file of files) {
    const source=program.getSourceFile(resolve(file))
    if(!source) throw Error('Missing source '+file)
    inspect(source,file,options)
  }
  return files
}

function inspect(source,file,options) {
  const edges=new Set()
  graph.set(file,edges)
  const http=file.startsWith('api/src/http/')
  const services=file.startsWith('api/src/services/')
  const api=file.startsWith('api/src/')
  const web=file.startsWith('web/src/')
  const inside=(target,dir)=>target===dir || target.startsWith(dir+'/')
  function dependency(spec) {
    const result=ts.resolveModuleName(spec,source.fileName,options,ts.sys).resolvedModule
    const target=result ? rel(result.resolvedFileName) : rel(resolve(dirname(file),spec))
    edges.add(target)
    if(http && (inside(spec,'@prisma/client') || inside(target,'api/src/repositories'))) report('G4',file,spec)
    if(services && (inside(spec,'express')||inside(spec,'multer')||inside(target,'api/src/http'))) report('G6',file,spec)
    if(inside(spec,'openai') && !file.startsWith('api/src/integrations/')) report('G7',file,spec)
    if(file.startsWith('web/') && inside(target,'api')) report('G8',file,spec)
  }
  const text = n=>n.getText(source).replace(/\s/g,'')
  const prismaNames = new Set(['PrismaClient'])
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== '@prisma/client') continue
    const bindings = statement.importClause?.namedBindings
    if (bindings && ts.isNamedImports(bindings)) {
      for (const part of bindings.elements) {
        if ((part.propertyName ?? part.name).text === 'PrismaClient') prismaNames.add(part.name.text)
      }
    }
  }
  function visit(n) {
    if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)) {
      if(n.moduleSpecifier) dependency(n.moduleSpecifier.text)
    } else if(ts.isExternalModuleReference(n)&&ts.isStringLiteralLike(n.expression)) dependency(n.expression.text)
    else if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument)) dependency(n.argument.literal.text)
    else if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||text(n.expression)==='require')&&n.arguments[0]&&ts.isStringLiteralLike(n.arguments[0]))dependency(n.arguments[0].text)
    if(ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n)){
      const field=ts.isPropertyAccessExpression(n)?n.name.text:n.argumentExpression?.text
      const owner=text(n.expression).replace(/[()]/g,'')
      if(field==='env' && ((api&&!file.startsWith('api/src/config/')&& /^(globalThis\.|global\.)?process$/.test(owner)) ||
        (web&&!file.startsWith('web/src/config/')&&owner==='import.meta')))report('G5',file,owner+'.env')
    }
    if(ts.isVariableDeclaration(n)&&n.initializer&&ts.isObjectBindingPattern(n.name)&&n.name.elements.some(e=>(e.propertyName??e.name).text==='env')){
      const owner=text(n.initializer)
      if((api&&!file.startsWith('api/src/config/')&&owner==='process')||(web&&!file.startsWith('web/src/config/')&&owner==='import.meta'))report('G5',file,'env')
    }
    if(api&&!file.startsWith('api/src/repositories/')&&ts.isNewExpression(n)&&prismaNames.has(text(n.expression).split('.').at(-1))) report('G11',file,'PrismaClient fora de repositories')
    if(web&&(ts.isStringLiteralLike(n)||ts.isTemplateHead(n))&&/https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(n.text))report('G12',file,'origem local fixa')
    ts.forEachChild(n,visit)
  }
  visit(source)
}

// A source belongs to a cycle exactly when one of its dependencies leads back to it.
function cycles(){
  for(const [file,edges] of graph) {
    const todo=[...edges],seen=new Set()
    while(todo.length){
      const target=todo.pop()
      if(target===file){report('G9',file);break}
      if(seen.has(target))continue
      seen.add(target)
      if(graph.has(target)) todo.push(...graph.get(target))
    }
  }
}

const lint=new ESLint({overrideConfigFile:true,ignore:false,overrideConfig:[{
  files:['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'],
  languageOptions:{parser:typescript.parser, parserOptions:{ecmaFeatures:{jsx:true}}},
  plugins:{'@typescript-eslint':typescript.plugin},
  rules:{'@typescript-eslint/no-explicit-any':'error','@typescript-eslint/no-unused-vars':['error',{args:'all',argsIgnorePattern:'^_',caughtErrors:'all'}]}
}]})
function units(){
  const r=cli('api','api/node_modules/vitest/vitest.mjs',['run','--reporter=json','--outputFile=/tmp/units.json'])
  let found=false
  for(const t of JSON.parse(readFileSync('/tmp/units.json','utf8')).testResults) if(t.status==='failed'){
    report('G3',rel(t.name),t.message||t.assertionResults.filter(a=>a.status==='failed').map(a=>a.fullName).join(', '))
    found=true
  }
  if(r.status!==0&&!found)throw Error(r.stderr||'vitest failed')
}
function dead(dir){
  const r=cli(dir,'node_modules/knip/bin/knip.js',['--config','../scripts/'+dir+'.json','--reporter','json','--include','files,exports,types,dependencies,devDependencies'])
  if(!r.stdout.trim()&&r.status===0)return
  if(!r.stdout.trim())throw Error(r.stderr)
  const data=JSON.parse(r.stdout)
  let found=false
  for(const f of data.files??[]){report('G10',rel(resolve(dir,f)),'arquivo');found=true}
  for(const item of data.issues??[])for(const key of ['exports','types','dependencies','devDependencies']){
    for(const issue of item[key]??[]){
      report('G10',rel(resolve(dir,item.file)),key+' '+issue.name);found=true
    }
  }
  if(r.status!==0&&!found) throw Error(r.stderr||r.stdout)
}
async function run(id,file,fn){
  try{await fn()}catch(e){report(id,file,'falha da ferramenta: '+String(e).slice(0,550))}
}
for(const dir of projects){
  await run('G1',dir+'/tsconfig.json',()=>project(dir))
  await run('G2',dir,async()=>{
    for(const f of await lint.lintFiles(sources(dir)))for(const m of f.messages)
      report('G2',rel(f.filePath),m.line+':'+m.column+' '+m.message)
  })
  if(full)await run('G10',dir+'/package.json',()=>dead(dir))
}
if(full){cycles();await run('G3','api/src',units)}
console.log('Violações: '+failures.size)
for(const line of [...failures].sort())console.log(line)
process.exitCode=failures.size?1:0
