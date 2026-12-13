export default {async fetch(req,env){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const fail=()=>reply({error:'Check your details or refresh the board and try again.'},400)
 const token=req.headers.get('X-Key')
 if(!/^[a-f0-9-]{36}$/.test(token||''))return fail()
 const me=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))).join('-')
 const query=(q,...v)=>env.DB.prepare(q).bind(...v)
 const all=async(...args)=>(await query(...args).all()).results
 const now=Date.now(), cutoff=new Date(now-86400000).toISOString().slice(0,10)
 if(req.method==='GET'){
 const posts=await all("SELECT id,kind,title,category,zip,day,owner=? AS mine FROM posts WHERE state='open' AND day>=? ORDER BY created DESC",me,cutoff)
 const links=await all(`SELECT a,b,status,p.owner=? AS sent,CASE WHEN status='accepted' THEN CASE WHEN p.owner=? THEN q.contact ELSE p.contact END END AS contact FROM links JOIN posts p ON p.id=a JOIN posts q ON q.id=b WHERE (p.owner=? OR q.owner=?) AND p.state='open' AND q.state='open'`,me,me,me,me)
 return reply({posts,links,done:(await query("SELECT count(*) n FROM posts WHERE state='done' AND kind='Need'").first()).n})
 }
 if(req.method!=='POST')return fail()
 const x=await req.json().catch(()=>null)
 if(!x||Object.values(x).some(v=>typeof v!=='string'||v.length>150))return fail()
 const {op,id,other,kind,title,category,zip,day,contact}=x
 if(op==='post'){
 if(!['Need','Offer'].includes(kind)||!title?.trim()||title.length>80||/@|\d[\s().+-]*(?:\d[\s().+-]*){6}|https?:/i.test(title)||!category||!/^\d{5}$/.test(zip)||!/^\d{4}-\d\d-\d\d$/.test(day)||day<cutoff||!contact?.trim())return fail()
 if((await query('SELECT count(*) n FROM posts WHERE owner=? AND created>?',me,now-3600000).first()).n>=10)return reply({error:'Hourly posting limit reached.'},429)
 await query('INSERT INTO posts VALUES(?,?,?,?,?,?,?,?,?,?)',crypto.randomUUID(),me,kind,title,category,zip,day,contact,'open',now).run()
 }else if(id){
 const p=await query("SELECT * FROM posts WHERE id=? AND state='open'",id).first()
 if(!p)return fail()
 if(op==='report'&&p.owner!==me)await query('INSERT OR IGNORE INTO reports VALUES(?,?)',id,me).run()
 else if(p.owner!==me)return fail()
 else if(['done','remove'].includes(op))await query("UPDATE posts SET state=?,contact='',title='',zip='' WHERE id=?",op,id).run()
 else if(op==='connect'&&other){
 const q=await query("SELECT * FROM posts WHERE id=? AND state='open'",other).first()
 if(!q||p.owner===q.owner||p.kind===q.kind||p.category!==q.category||p.day!==q.day)return fail()
 await query('INSERT OR IGNORE INTO links(a,b) SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM links WHERE a=? AND b=?)',id,other,other,id).run()
 }else if(['accepted','declined'].includes(op)&&other)await query("UPDATE links SET status=? WHERE a=? AND b=? AND status='pending'",op,other,id).run()
 else return fail()
 }else return fail()
 return reply({ok:true})
}}

