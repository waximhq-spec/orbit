const endpoint='https://zpddzvezkjljmhnavkjg.supabase.co', apiKey='sb_publishable_8EJnDxWg2MQDOO1dBLblSA_p82e3kFl'
const invitation=location.hash.match(/^#join=([0-9a-f]{64})$/)?.[1]
if(invitation)history.replaceState(null,'',location.pathname+location.search)
const access=invitation||localStorage.getItem('orbit-pair-v1')
let ready=false,live=false,channel,client,loading=false,again=false,started=false
const rows=new Map(), groups={moments:'moment:',lines:'line:',wishes:'wish:'}
let previous={},chain=Promise.resolve(),pending=0
function indicator(label){
 const b=$('#mode')
 b.querySelector('span').textContent=label;b.title=label;b.setAttribute('aria-label',label)
 b.dataset.live=label==='Live'?'yes':'no'
}
async function request(path,body,method=body?'POST':'GET',prefer='resolution=merge-duplicates,return=representation'){
 const response=await fetch(endpoint+'/rest/v1/'+path,{
  method,cache:'no-store',signal:AbortSignal.timeout(13000),
  headers:{apikey:apiKey,'x-orbit':access,'Content-Type':'application/json',Prefer:prefer},
  body:JSON.stringify(body)
 })
 if(!response.ok)throw Error('Sync error '+response.status)
 return response.json()
}
function refreshList(key){
 const prefix=groups[key]
 const entries=[...rows.values()].filter(row=>row.k.startsWith(prefix)&&row.val!==null)
 entries.sort((a,b)=>key==='lines'?a.rev-b.rev:b.val.order-a.val.order)
 const values=entries.map(row=>{
  const item=Array.isArray(row.val.item)?row.val.item.slice():{...row.val.item}
  Object.defineProperty(item,'_key',{value:row.k})
  return item
 })
 previous[key]=values.slice()
 receive({key,value:values})
}
function merge(batch,initial=false){
 const dirty=new Set()
 for(const row of batch){
  if((rows.get(row.k)?.rev||0)>=row.rev)continue
  rows.set(row.k,row)
  if(row.k==='room')continue
  if(row.k.startsWith('signal')&&initial){state[row.k]=row.val;continue}
  if(row.k.startsWith('ping')){
   if(!initial&&row.k!=='ping'+me&&Date.now()-row.val<20000)ping(1-me)
   continue
  }
  const group=Object.keys(groups).find(key=>row.k.startsWith(groups[key]))
  if(group)dirty.add(group)
  else receive({key:row.k,value:row.val})
 }
 dirty.forEach(refreshList)
}
async function pull(){
 if(!ready)return
 if(loading||pending){again=true;return}
 loading=true
 try{
  const versions=[]
  for(;;){
   const page=await request('orbit?select=k,rev&order=k&limit=500&offset='+versions.length)
   versions.push(...page)
   if(page.length<500)break
  }
  const changes=versions.filter(v=>{
   if(v.rev===rows.get(v.k)?.rev)return false
   if(!v.k.startsWith('clip')&&!v.k.startsWith('voice:')&&!v.k.startsWith(partPrefix))return true
   rows.set(v.k,v);delete state[v.k];inboxBadge()
   if(started&&dlg.open)roomChange?.(v.k)
   return false
  })
  if(changes.length){
   for(let i=0;i<changes.length;i+=40){
    const batch=await request('orbit?k=in.('+changes.slice(i,i+40).map(v=>encodeURIComponent(v.k)).join(',')+')')
    if(pending){again=true;break}
    merge(batch,!started)
   }
  }
  started=true
  indicator(live?'Live':'Syncing')
 }catch{indicator('Reconnecting')}
 finally{loading=false;if(again&&!pending){again=false;pull()}}
}
function publish(key,value){
 if(key==='ping'+me&&!pingEnabled())return false
 if(!ready||!navigator.onLine){msg('Reconnect to Orbit to save changes.');return false}
 let writes=[]
 if(groups[key]){
  const before=previous[key]||[],prefix=groups[key]
  for(const old of before)if(!value.includes(old)&&old._key)writes.push({k:old._key,val:null})
  for(const item of value){
   if(!item._key)Object.defineProperty(item,'_key',{value:prefix+crypto.randomUUID()})
   const known=rows.get(item._key)?.val
   const payload={item,order:known?.order||Date.now()}
   if(!known||key==='wishes'&&known.item.done!==item.done)writes.push({k:item._key,val:payload})
  }
  previous[key]=value.slice()
 }else writes=[{k:key,val:value}]
 if(!writes.length)return
 if(key!=='ping'+me&&key!=='reach0'){state[key]=value;update(key)}
 pending++
 chain=chain.then(async()=>{
  try{
   const saved=await request('orbit',writes)
   for(const row of saved){
    rows.set(row.k,JSON.parse(JSON.stringify(row)))
    if(row.k==='reach0')receive({key:row.k,value:row.val})
    if(row.k==='ping'+me||row.k==='status'+me||row.k==='signal'+me||row.k==='postcard'+me){
     fetch(endpoint+'/functions/v1/orbit-notify',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:apiKey,'x-orbit':access},body:JSON.stringify({k:row.k,rev:row.rev})})
      .then(async r=>{
       if(!r.ok)return msg('Saved, but notification delivery failed.')
       if((await r.text()).trim()==='unpaired'){
        const notice=nickname(1-me)+' needs to enable Orbit alerts on their phone.'
        if(dlg.open)info(notice);else msg(notice)
       }
      })
      .catch(()=>msg('Notification unavailable. Check your connection.'))
    }
   }
   channel?.send({type:'broadcast',event:'changed',payload:{}})
   if(key.startsWith('answer'))again=true
  }catch{
   if(groups[key])refreshList(key)
   else if(!key.startsWith('ping'))receive({key,value:rows.get(key)?.val??null})
   const warning='Could not sync. Check your connection and try again.'
   if(dlg.open)content.append(warning);else msg(warning)
   indicator('Retry sync')
  }finally{pending--;if(!pending){again=false;pull()}}
 })
}
async function connect(){
 indicator('Connecting')
 try{
  const [profile]=await request('orbit_profile')
  if(![0,1].includes(profile?.person)){
   indicator('Invalid link')
   modal('Link unavailable','<p>Open your original private Orbit link.</p><button class=soft id=unlink>Return to preview</button>')
   $('#unlink').onclick=unlink;return
  }
  me=profile.person
  refreshPing()
  welcomeBaby()
  localStorage.setItem('orbit-pair-v1',access)
  cardsUI()
  const [room]=await request('orbit?k=eq.room')
  if(!room)throw Error()
  ready=true
  await pull()
  offerLocation()
  client=new OrbitRealtime.RealtimeClient(endpoint.replace('https:','wss:')+'/realtime/v1',{params:{apikey:apiKey}})
  channel=client.channel('orbit-'+room.val)
  channel.on('broadcast',{event:'play'},({payload})=>onRelay(payload)).on('broadcast',{event:'facing'},({payload})=>receiveFacing(payload)).on('presence',{event:'sync'},showPresence).on('broadcast',{event:'changed'},()=>pull()).subscribe(status=>{
    live=status==='SUBSCRIBED'
    indicator(live?'Live':'Syncing')
    visibility();if(live)pull()
  })
 }catch{indicator('Reconnecting');setTimeout(connect,6000)}
}
function unlink(){localStorage.removeItem('orbit-pair-v1');location.reload()}
function syncSettings(){
 modal('Your Orbit','<p>'+esc($('#mode').title)+' · '+defaults[me].name+'</p><p>Changes sync between your two devices. Keep your personal link private. You’ll need it again if you disconnect.</p><button class=box id=skyLooks>@Palette Sky &amp; widget colors</button><button id=geo class=box>@MapPin Manage my location</button><button id=edit class=box>@SmilePlus Choose my mood</button>'+(window.orbitAlerts?'<button class=box id=alerts>@Bell Lock screen alerts &amp; vibration</button>':'')+(window.orbitUpdate?'<button class=box id=updates>@Download <span>Check for updates<small>Orbit '+esc(window.orbitVersion)+'</small></span></button>':'')+'<button id=privacy class=box>@Eye '+(localStorage.orbitHidden==='1'?'Show when I’m online':'Hide when I’m online')+'</button>'+(window.orbitRoutine?'<button id=routine class=box>@Clock Morning, bedtime &amp; quiet hours</button>':'')+'<button id=unlink class=soft>Disconnect this device</button>')
 $('#skyLooks').onclick=looks;$('#privacy').onclick=()=>{localStorage.orbitHidden=localStorage.orbitHidden==='1'?'0':'1';visibility();syncSettings()};if($('#routine'))$('#routine').onclick=window.orbitRoutine; if($('#updates'))$('#updates').onclick=window.orbitUpdate; if($('#alerts'))$('#alerts').onclick=window.orbitAlerts;$('#geo').onclick=locationUI;$('#edit').onclick=()=>profile(me);motionOption();$('#unlink').onclick=unlink
 if(me===0){
  const privacy=$('#privacy'),toggle=document.createElement('button')
  privacy.hidden=!pingEnabled()
  toggle.className='box';toggle.id='reachToggle'
  toggle.textContent=pingEnabled()?'Disable pings and hide my online status':'Enable pings'
  toggle.disabled=typeof state.reach0!=='boolean'
  privacy.before(toggle)
  toggle.onclick=async()=>{
   const resume=!pingEnabled()
   if(resume&&!confirm('Enable pings in both directions? Your online status will follow your privacy setting.'))return
   if(save('reach0',resume)===false)return
   toggle.disabled=true
   await chain
   if(toggle.isConnected&&dlg.open&&state.reach0===resume)syncSettings()
   else toggle.disabled=false
  }
 }
 installOption()
}
function startSync(){
 if(!access)return
 connect()
 setInterval(()=>{if(!document.hidden)pull()},15000)
 addEventListener('offline',()=>indicator('Offline'))
 addEventListener('online',pull)
 addEventListener('pageshow',pull)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pull()})
}

function offerLocation(){
 if($('#babyWelcome')||!started||dlg.open||localStorage.getItem('orbit-city-offer-'+me))return
 localStorage.setItem('orbit-city-offer-'+me,'1')
 locationUI()
}

let welcomeShown=false
function welcomeBaby(){
 if(me!==1||welcomeShown||inAndroidApp())return
 welcomeShown=true
 const note=document.createElement('dialog')
 note.id='babyWelcome'
 note.setAttribute('aria-labelledby','loveTitle')
 note.innerHTML='<div><div class=loveOrbit aria-hidden=true>@Heart</div><h1 id=loveTitle>Iloveyou forever</h1><p>Take Care love</p><button class=soft>Open Orbit @ArrowRight</button></div>'
 document.body.append(note)
 note.querySelector('button').onclick=()=>note.close()
 note.onclose=()=>{note.remove();offerLocation()}
 note.showModal()
}

function pingEnabled(){return !access||state.reach0===true}
function refreshPing(){
 const enabled=pingEnabled()
 clearTimeout(pressTimer)
 for(const b of [sendButton,$('#send')]){
  if(!b)continue
  b.disabled=!enabled
  b.hidden=!enabled&&me===0
  b.classList.toggle('noPing',!enabled)
  b.innerHTML=enabled?'@Radio Send ping':state.reach0===false?'@BellOff Baba can’t receive pings':'Checking availability…'
 }
 if(live)visibility()
}
