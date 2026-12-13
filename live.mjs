import {generateRegistrationOptions,generateAuthenticationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server'
import board from './worker.mjs'
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).join('-')
export default {
 async scheduled(event,env){
 await env.DB.batch([
 env.DB.prepare("UPDATE posts SET state='archived' WHERE state IN ('open','hidden') AND day<date('now','-1 day')"),
 env.DB.prepare("DELETE FROM challenges WHERE expires<?").bind(Date.now()),
 env.DB.prepare("DELETE FROM sessions WHERE expires<?").bind(Date.now())])
 },
 async fetch(req,env){
 const {hostname:rpID,origin}=new URL(req.url)
 const cookie=(req.headers.get('Cookie')||'').match(/(?:^|; )__Host-nl=([a-f0-9-]+)/)?.[1]
 const session=await hash(cookie||'')
 const now=Date.now(),q=(sql,...args)=>env.DB.prepare(sql).bind(...args)
 const account=cookie&&await q('SELECT owner FROM sessions WHERE token=? AND expires>?',session,now).first()
 const owner=account?.owner
 const reply=(data,status=200,value)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...(value!==undefined?{'Set-Cookie':'__Host-nl='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(value?604800:0)}:{})}})
 const error=message=>reply({error:message},400)
 const manager=!!owner&&!!await q('SELECT owner FROM managers WHERE owner=?',owner).first()
 if(req.method==='GET'){
 const response=await board.fetch(req,{...env,DB:env.DB,owner:owner||'guest'})
 if(!response.ok)return response
 const data=await response.json()
 return reply({...data,logged:!!owner,manager,site:env.SITE_KEY,staff:manager?(await q('SELECT owner FROM moderators').all()).results:[]})
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==origin||!req.headers.has('X-Key'))return error('Open the board in your browser.')
 if(env.LIMIT&&!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)return error('Slow down and retry in a minute.')
 if(Number(req.headers.get('Content-Length')||0)>32000)return error('Request too large.')
 const data=await req.clone().json().catch(()=>null)
 if(!data)return error('Invalid request.')
 const {op,action}=data
 if(op==='logout'){
 await q('UPDATE sessions SET expires=0 WHERE token=?',session).run()
 return reply({ok:true},200,'')
 }
 if(op==='begin'&&['register','login'].includes(action)){
 if(action==='register'){
 const result=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET?.trim(),response:data.proof})}).then(r=>r.json())
 if(!result.success||result.hostname!==rpID)return error('Please complete the security check again.')
 }
 const token=crypto.randomUUID()
 const options=action==='register'?await generateRegistrationOptions({rpName:'NeighborLink',rpID,userName:'Neighbor '+token.slice(0,8),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}}):await generateAuthenticationOptions({rpID,userVerification:'required'})
 await q('INSERT INTO challenges VALUES(?,?,?,?)',token,options.challenge,action,now+180000).run()
 return reply({options,token})
 }
 if(op==='finish'){
 try{
 const challenge=await q('DELETE FROM challenges WHERE token=? AND expires>? RETURNING *',data.token,now).first()
 if(!challenge)return error('Sign-in expired. Try again.')
 const args={response:data.credential,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true}
 let id
 if(challenge.action==='register'){
 const check=await verifyRegistrationResponse(args)
 if(!check.verified)throw Error()
 const c=check.registrationInfo.credential
 id=crypto.randomUUID()
 await q('INSERT INTO credentials VALUES(?,?,?,?)',c.id,id,JSON.stringify([...c.publicKey]),c.counter).run()
 }else{
 const c=await q('SELECT * FROM credentials WHERE id=?',data.credential.id).first()
 if(!c)throw Error()
 const check=await verifyAuthenticationResponse({...args,credential:{id:c.id,publicKey:new Uint8Array(JSON.parse(c.pub)),counter:c.counter}})
 if(!check.verified)throw Error()
 id=c.owner
 await q('UPDATE credentials SET counter=? WHERE id=?',check.authenticationInfo.newCounter,c.id).run()
 }
 const ticket=crypto.randomUUID()
 await q('INSERT INTO sessions VALUES(?,?,?)',await hash(ticket),id,now+604800000).run()
 return reply({ok:true},200,ticket)
 }catch{return error('Passkey verification failed. Please retry.')}}
 if(!owner)return error('Sign in with a passkey first.')
 if(op==='claim'){
 const claim=await q('UPDATE invites SET claimed=? WHERE token=? AND expires>? AND (claimed IS NULL OR claimed=?) RETURNING claimed',owner,await hash(data.code),now,owner).first()
 if(!claim)return error('Invalid or expired invitation.')
 await env.DB.batch([q('INSERT OR IGNORE INTO managers VALUES(?)',owner),q('INSERT OR IGNORE INTO moderators VALUES(?)',owner)])
 return reply({ok:true})
 }
 if(manager&&['grant','revoke'].includes(op)&&data.id!==owner){
 if(!await q('SELECT owner FROM credentials WHERE owner=?',data.id).first())return error('Unknown account ID.')
 await q(op==='grant'?'INSERT OR IGNORE INTO moderators VALUES(?)':'DELETE FROM moderators WHERE owner=?',data.id).run()
 return reply({ok:true})
 }
 return board.fetch(req,{owner,DB:env.DB})
 }}


