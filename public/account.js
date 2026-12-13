let signed=false,siteKey,widget
const invite=location.hash.startsWith('#owner=')?location.hash.slice(7):''
if(invite)history.replaceState(null,'',location.pathname)
function showAccount(j){
 signed=j.logged;siteKey=j.site
 accountButton.hidden=j.logged===undefined
 accountButton.textContent=signed?'Account':'Sign in'
 access.hidden=!j.manager
 if(j.manager){
 staff.replaceChildren()
 for(let member of j.staff){
 const line=add(staff,'p',member.owner===j.me?'You · Owner':member.owner)
 if(member.owner!==j.me)add(line,'button','Revoke moderator',()=>changeRole('revoke',member.owner))
 }}
 claim.hidden=!signed||!invite||j.manager
 if(invite&&!j.manager&&!accountBox.open&&!accountBox.dataset.shown){accountBox.dataset.shown='1';openAccount()}
}
async function changeRole(op,id){
 if(!confirm('Change moderator access for '+id+'?'))return
 try{await api({op,id});await refresh()}catch(e){alert(e.message)}
}
function openAccount(){
 accountError.textContent=''
 loggedOut.hidden=signed;loggedIn.hidden=!signed
 accountBox.showModal()
}
async function securityCheck(){
 if(!window.turnstile){
 await new Promise((ok,no)=>{let s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=ok;s.onerror=()=>no(Error('Security check unavailable.'));document.head.append(s)})
 }
 if(widget!==undefined)turnstile.remove(widget)
 return new Promise((resolve,reject)=>{widget=turnstile.render('#challenge',{sitekey:siteKey,callback:resolve,'error-callback':()=>reject(Error('Security check failed. Retry.'))})})
}
async function authenticate(action){
 accountError.textContent='Waiting for verification…'
 const buttons=accountBox.querySelectorAll('button[data-auth]')
 buttons.forEach(b=>b.disabled=true)
 try{
 if(action==='logout')await api({op:'logout'})
 else if(action==='claim')await api({op:'claim',code:invite})
 else{
 if(!window.PublicKeyCredential?.parseCreationOptionsFromJSON)throw Error('Use an updated browser with passkey support.')
 const create=action==='register'
 const proof=create?await securityCheck():undefined
 const j=await api({op:'begin',action,proof})
 const publicKey=create?PublicKeyCredential.parseCreationOptionsFromJSON(j.options):PublicKeyCredential.parseRequestOptionsFromJSON(j.options)
 const credential=await navigator.credentials[create?'create':'get']({publicKey})
 await api({op:'finish',token:j.token,credential:credential.toJSON()})
 }
 accountBox.close()
 if(action==='logout'){location.reload();return}
 await refresh()
 if(invite&&!claim.hidden)openAccount()
 }catch(e){accountError.textContent=e.message}
 finally{buttons.forEach(b=>b.disabled=false)}
}

