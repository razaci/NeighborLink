import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import worker from './worker.mjs'
const db=new DatabaseSync(process.argv.includes('--demo')?'demo.sqlite':'local.sqlite')
db.exec(readFileSync('schema.sql','utf8'))
const DB={prepare(sql){const s=db.prepare(sql);return {bind(...v){return {all:()=>({results:s.all(...v)}),first:()=>s.get(...v),run:()=>s.run(...v)}}}}}
if(process.argv.includes('--demo')&&!db.prepare('select count(*) n from posts').get().n){
let i=0
for(const [title,category,zip] of [['Fresh produce and pantry staples','Food','98103'],['Ride to a morning appointment','Rides','98107'],['Warm winter coats for kids','Clothing','98115'],['Help assembling a bookshelf','Repairs','98103'],['Extra diapers, size 3','Baby supplies','98105'],['Groceries for a family of four','Food','98103']]){
db.prepare("INSERT INTO posts VALUES(?,?,?,?,?,?,?,?,'open',?)").run('demo'+i,'sample',i%2?'Need':'Offer',title,category,zip,new Date(Date.now()+(i%3===0?1:2)*86400000).toISOString().slice(0,10),'sample@example.invalid',Date.now()-i++*1000)
}}
createServer(async(req,res)=>{
try{
if(req.url==='/api'){
let body='';for await(const chunk of req)body+=chunk
const r=await worker.fetch(new Request('http://localhost/api',{method:req.method,headers:req.headers,body:body||undefined}),{DB})
res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return}
const file=req.url==='/'?'/index.html':req.url
if(!/^\/[\w.-]+\.(html|js|json|svg|webmanifest)$/.test(file))throw Error()
const data=readFileSync('public'+file)
res.setHeader('Content-Type',({'html':'text/html; charset=utf-8',js:'text/javascript',svg:'image/svg+xml'})[file.split('.').pop()]||'application/json')
res.end(data)
}catch{res.writeHead(404);res.end()}
}).listen(8792,'127.0.0.1',()=>console.log('http://127.0.0.1:8792'))


