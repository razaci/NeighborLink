const key=localStorage.neighborKey ||= crypto.randomUUID()
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
let mode='All',kind,z={},posts=[],links=[],done=0
for(let c of ['Food','Rides','Clothing','Repairs','Baby supplies','Household','Other'])for(let el of [cat,category])el.add(new Option(c,c))
async function api(data){
 const r=await fetch('/api',{method:data?'POST':'GET',headers:{'X-Key':key},body:JSON.stringify(data)})
 const j=await r.json()
 if(!r.ok)throw Error(j.error)
 return j
}
async function refresh(){
 try{
 const j=await api()
 showAccount(j);identity.textContent=j.logged===false?"Signed out":j.me
 review.hidden=!j.admin
 queue.replaceChildren()
 if(j.admin&&!j.flags.length)add(queue,'p','No reports awaiting review.')
 for(const flag of j.flags){
 let item=add(queue,'article')
 add(item,'p',flag.n+' reports · '+flag.title)
 let hide=flag.state==='open'
 add(item,'button',hide?'Hide listing':'Restore listing',()=>act(hide?'hide':'restore',flag.id))
 if(hide)add(item,'button','Dismiss reports',()=>act('dismiss',flag.id))
 }
 posts=j.posts.filter(p=>p.day>=today()&&z[p.zip]);links=j.links;done=j.done;render()
 }catch(e){notice.textContent='Unable to load the board. '+e.message}
}
function view(m){mode=m;search.value=cat.value='';notice.textContent='';render()}
function post(k,p){if(signed===false)return openAccount();
 kind=k;entry.reset();caption.textContent=k==='Need'?'Ask for help':'Offer help'
 entry.elements.day.min=today();entry.elements.day.value=p?.day||today()
 entry.elements.zip.value=near.value;category.value=p?.category||'Food';modal.showModal()
}
entry.onsubmit=async e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(entry))
 if(!z[data.zip])return alert('Enter a recognized US ZIP code.')
 if(!data.title.trim()||/@|\d[\s().+-]*(?:\d[\s().+-]*){6}|https?:/i.test(data.title))return alert('Use a title without contact information or links.')
 const btn=e.submitter;btn.disabled=true
 try{await api({...data,kind,op:'post'});modal.close();near.value=data.zip;await refresh();view('Mine')}catch(e){alert(e.message)}finally{btn.disabled=false}
}
function miles(a,b){
 const [x,y]=z[a],[u,v]=z[b],r=Math.PI/180
 return 7918*Math.asin(Math.min(1,Math.sqrt(Math.sin((x-u)*r/2)**2+Math.cos(x*r)*Math.cos(u*r)*Math.sin((y-v)*r/2)**2)))
}
function add(parent,tag,t,fn){
 let el=document.createElement(tag);el.textContent=t||'';if(fn)el.onclick=fn;parent.append(el);return el
}
async function act(op,id,other){if(signed===false)return openAccount();
 const msg={hide:'Hide this listing?',restore:'Restore this listing?',dismiss:'Clear reports?',connect:'Request a connection? Your contact will be shared if accepted.',accepted:'Accept and exchange contact details?',report:'Send this listing for review?',remove:'Remove this post?',done:'Close this post as fulfilled?',declined:'Decline this request?'}
 if(!confirm(msg[op]))return
 try{await api({op,id,other});await refresh();notice.textContent=op==='report'?'Report submitted.':''}catch(e){alert(e.message)}
}
function render(){
 const mine=posts.filter(p=>p.mine)
 const pairs=p=>mine.filter(q=>q.kind!==p.kind&&q.category===p.category&&q.day===p.day&&miles(p.zip,q.zip)<=+radius.value)
 const matches=posts.filter(p=>!p.mine&&pairs(p).length)
 const pending=links.filter(l=>!l.sent&&l.status==='pending'&&posts.some(p=>p.id===l.a)&&posts.some(p=>p.id===l.b)).length
 inbox.textContent='My activity'+(pending?' ('+pending+')':'')
 heading.textContent=mode==='Mine'?'My activity':mode==='Matches'?'Suggested matches':'Community board'
 document.querySelectorAll('nav button').forEach((b,i)=>{b.setAttribute('aria-pressed',['All','Need','Offer','Matches'][i]===mode);if(i===3)b.textContent='Matches · '+matches.length})
 grid.replaceChildren()
 filters.style.display=mode==='Mine'?'none':'flex'
 near.disabled=mode==='Matches'
 let origin=mode==='Matches'?'':near.value
 let rows=mode==='Mine'?mine:posts.filter(p=>(mode==='All'||mode==='Saved'&&saved.includes(p.id)||mode===p.kind||mode==='Matches'&&matches.includes(p))&&(!cat.value||p.category===cat.value)&&(p.title+' '+p.category+' '+z[p.zip][2]).toLowerCase().includes(search.value.toLowerCase())&&(!origin||z[origin]&&miles(origin,p.zip)<=radius.value))
 const distance=p=>origin?miles(origin,p.zip):mode==='Matches'?Math.min(...pairs(p).map(q=>miles(q.zip,p.zip))):0
 if(order.value==='distance') rows.sort((a,b)=>distance(a)-distance(b))
 else if(order.value==='date')rows.sort((a,b)=>a.day.localeCompare(b.day)||distance(a)-distance(b))
 if(order.value==='distance'&&!origin&&mode!=='Matches'&&mode!=='Mine')add(grid,'p','Enter your ZIP code to sort by distance.')
 summary.replaceChildren()
 for(const [amount,t,m] of [[posts.filter(p=>p.kind==='Need').length,'Open needs','Need'],[posts.filter(p=>p.kind==='Offer').length,'Offers','Offer'],[matches.length,'Suggested matches','Matches'],[done,'Needs fulfilled','All']]){
 const item=add(summary,'button','',()=>view(m));add(item,'strong',String(amount));item.append(t)
 }
 if(mode==='Saved')heading.textContent='Saved posts'
 if(!rows.length&&mode==='All'&&!posts.length){
 const blank=add(grid,'article');add(blank,'h3','Start your neighborhood board');add(blank,'p','No open listings yet. Share a need or offer something you can help with.');add(blank,'button','Create an offer',()=>post('Offer'));rows=[]
 }
 if(!rows.length&&grid.childElementCount===0)add(grid,'p',origin&&!z[origin]?'Enter a valid US ZIP code.':mode==='Mine'?'Posts you create in this browser will appear here.':mode==='Matches'?'No nearby matches yet. Matches need an opposite post in the same category on the same date.':'No listings here yet. Try another filter or add a post.')
 for(const p of rows){
 const card=add(grid,'article'),head=add(card,'div');head.className='row'
 add(head,'b',p.kind).className=p.kind;add(head,'small',p.category+(p.mine?' · Yours':''))
 add(card,'h3',p.title)
 add(card,'small',z[p.zip][2]+' '+p.zip+((origin||mode==='Matches')?' · ~'+distance(p).toFixed(1)+' mi':''))
 add(card,'small',p.day===today()?'Today':new Date(p.day+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}))
 if(!p.mine)add(head,'button',saved.includes(p.id)?'★ Saved':'☆ Save',()=>{
 saved=saved.includes(p.id)?saved.filter(id=>id!==p.id):[...saved,p.id]
 localStorage.saved=JSON.stringify(saved);render()
 }).className='quiet'
 const foot=add(card,'footer')
 const button=(label,op,id,other)=>add(foot,'button',label,()=>act(op,id,other)).className=['accepted','connect','done'].includes(op)?'primary':'quiet'
 const related=links.filter(l=>[l.a,l.b].includes(p.id))
 for(const l of related){
 const q=posts.find(q=>q.id===(p.id===l.a?l.b:l.a));if(!q)continue
 add(foot,'p',q.title+' · '+(l.contact?'Connected · '+l.contact:l.status))
 if(p.mine&&!l.sent&&l.status==='pending'){button('Accept','accepted',p.id,q.id);button('Decline','declined',p.id,q.id)}
 }
 if(p.mine){button('Mark fulfilled','done',p.id);button('Remove','remove',p.id)}
 else{
 const options=pairs(p)
 if(!options.length&&!related.length)add(foot,'button',p.kind==='Need'?'Offer help →':'Ask for help →',()=>post(p.kind==='Need'?'Offer':'Need',p))
 for(const q of options)if(!related.some(l=>[l.a,l.b].includes(q.id)))button(options.length>1?'Connect · '+q.title:'Request connection','connect',q.id,p.id)
 button('Report','report',p.id)
 }
 }
 stats.textContent=posts.filter(p=>p.kind==='Need').length+' open needs · '+posts.filter(p=>p.kind==='Offer').length+' offers · '+done+' needs fulfilled. Distances use ZIP centers. Matches use your posts, selected radius, category and date. Review titles before connecting. Manage automatic updates in Settings.'
}
let saved=JSON.parse(localStorage.saved||'[]'),config=JSON.parse(localStorage.prefs||'{}')
rangeChoice.innerHTML=radius.innerHTML
function apply(){
 near.value=config.zip||'';radius.value=config.range||'15'
 document.body.classList.toggle('dark',config.theme==='dark'||config.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches)
 grid.classList.toggle('list',!!config.list);layout.textContent=config.list?'Card view':'List view'
}
function toggleLayout(){config.list=!config.list;localStorage.prefs=JSON.stringify(config);grid.classList.toggle('list',config.list);layout.textContent=config.list?'Card view':'List view'}
function preferences(){
 homeZip.value=near.value;rangeChoice.value=radius.value;theme.value=config.theme||'light';autoRefresh.checked=config.auto!==false;settings.showModal()
}
prefs.onsubmit=e=>{
 e.preventDefault()
 if(homeZip.value&&!z[homeZip.value])return alert('Enter a recognized US ZIP code.')
 Object.assign(config,{zip:homeZip.value,range:rangeChoice.value,theme:theme.value,auto:autoRefresh.checked});localStorage.prefs=JSON.stringify(config);apply();settings.close();render()
}
apply()
order.onchange=render
filters.oninput=render
fetch('/zips.json').then(r=>r.json()).then(data=>{z=data;refresh();setInterval(()=>{if(config.auto!==false&&!document.hidden)refresh()},60000)}).catch(()=>notice.textContent='ZIP data unavailable.')


