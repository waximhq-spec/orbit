// Each phone computes its own initial great-circle bearing.
function bearingTo(a,b){
 const y=a.lat*D,z=b.lat*D,x=(b.lon-a.lon)*D
 return (atan2(sin(x)*cos(z),cos(y)*sin(z)-sin(y)*cos(z)*cos(x))/D+360)%360
}
function angleDiff(a,b){return ((a-b)%360+540)%360-180}

let receiveFacing
;(()=>{
 const button=$('#compass')
 let session,peer,expiry
 const current=()=>session&&dlg.open&&$('#facing')&&!document.hidden
 function send(active){
  if(!live||!channel||!navigator.onLine)return
  const s=session
  channel.send({type:'broadcast',event:'facing',payload:active?
   {side:me,id:s.id,city:s.index,target:peer?.id,aligned:s.aligned}:
   {side:me,id:s.id,city:null}})
 }
 function forget(){
  peer=null
  button.classList.remove('waiting')
  button.title='Face each other'
  if(current())render()
 }
 receiveFacing=p=>{
  if(!p||p.side!==1-me||typeof p.id!=='string')return
  if(p.city===null){if(peer?.id===p.id)forget();return}
  if(!Number.isInteger(p.city)||!cityIndex[p.city])return
  const [name,lat,lon]=cityIndex[p.city]
  peer={id:p.id,name,lat,lon,aligned:p.aligned===true,target:p.target}
  clearTimeout(expiry)
  expiry=setTimeout(forget,4500)
  button.classList.add('waiting')
  button.title='Your partner has opened the compass'
  if(current())render()
 }
 function stop(){
  if(!session)return
  if(session.started){
   clearInterval(session.timer)
   if(session.active)send(false)
   window.orbitCompass()
  }
  session=null
 }
 function fail(reason){
  stop()
  if(!dlg.open||!$('#facing'))return
  $('#facing').innerHTML='<p>'+reason+'</p><button class=primary id=retryFace>Try again</button>'
  $('#retryFace').onclick=open
 }
 function render(){
  const s=session
  if(!s?.started||!current())return
  const active=Number.isFinite(s.heading)
  const visible=active&&peer&&(s.city.lat!==peer.lat||s.city.lon!==peer.lon)
  const delta=visible?angleDiff(bearingTo(s.city,peer),s.heading):0
  const aligned=!!visible&&Math.abs(delta)<=(s.aligned?14:11)
  const mutual=aligned&&peer.target===s.id&&peer.aligned
  const changed=s.active!==active||s.aligned!==aligned||s.target!==peer?.id
  Object.assign(s,{active,aligned,target:peer?.id})
  if(changed&&(active||s.sent)){send(active);s.sent=active}
  const dial=$('#faceDial')
  dial.classList.toggle('both',mutual)
  dial.classList.toggle('aim',!!visible)
  if(visible){
   s.rotation+=angleDiff(delta,s.rotation)
   $('#needle').style.transform='rotate('+s.rotation+'deg)'
  }
  $('#faceRoute').textContent=s.city.name+(peer?'  ·  '+peer.name:'')
  const label=!active?s.hint:!peer?'Waiting for your partner':!visible?'You’re in the same city':mutual?'Facing each other ♥':aligned?'You’re facing them':('Turn '+(delta<0?'left ':'right ')+Math.round(Math.abs(delta))+'°')
  if($('#faceLabel').textContent!==label)$('#faceLabel').textContent=label
  const help=!active?'Keep your phone away from magnets.':!peer?'Both of you need to open the compass and share a city.':!visible?'City centers are too close for a direction.':mutual?'Your phones are pointing toward each other.':peer.target===s.id&&peer.aligned?'They’re pointing toward you.':aligned?'Hold steady while they turn.':'Hold your phone flat. Turn until the arrow points up.'
  if($('#faceHelp').textContent!==help)$('#faceHelp').textContent=help
 }
 window.orbitHeading=value=>{
  if(!current()||!session.started)return
  if(value==='missing')return fail('This phone has no compatible compass sensor.')
  if(value==='location')return fail('Turn on Location and allow Orbit to use it.')
  if(value==='paused')return fail('Compass paused. Reopen it to share again.')
  const s=session
  s.last=performance.now()
  if(Number.isFinite(value))s.heading=s.heading==null?value:s.heading+.48*angleDiff(value,s.heading)
  else{
   s.heading=null
   s.hint=value==='flat'?'Hold your phone flat':'Move your phone in a figure eight'
  }
  render()
 }
 function start(s){
  if(!current()||session!==s)return
  if(!live)return fail('Reconnect to Orbit to use the compass.')
  $('#facing').innerHTML='<small id=faceRoute></small><div id=faceDial><div id=needle><svg viewBox="0 0 60 120"><path fill="#ff97c7" d="M30 2 49 66 30 56 11 66Z"/><path fill="#81ceff" d="M30 118 45 70 30 62 15 70Z"/></svg></div></div><strong role=status id=faceLabel></strong><p id=faceHelp></p><button class=soft id=endFace>Stop sharing</button>'
  $('#endFace').onclick=()=>{stop();dlg.close()}
  Object.assign(s,{started:true,rotation:0,last:performance.now(),hint:'Finding north…'})
  render()
  s.timer=setInterval(()=>{
   if(!current())return stop()
   if(!live||!navigator.onLine)return fail('Connection lost. Reconnect to try again.')
   if(performance.now()-s.last>4000)return fail('No compass signal. Check your phone’s sensors.')
   if(s.active)send(true)
  },1200)
  window.orbitCompass(s.city.lat,s.city.lon)
 }
 function locate(){
  if(!navigator.geolocation)return fail('Location is unavailable on this phone.')
  const s=session={id:crypto.randomUUID()}
  $('#facing').innerHTML='<p>Finding your nearest city…</p>'
  navigator.geolocation.getCurrentPosition(pos=>{
   if(!current()||s!==session)return
   const city=nearestCity(pos.coords.latitude,pos.coords.longitude)
   if(!city)return fail('No nearby city found in India or the Philippines.')
   s.city=city
   s.index=cityIndex.findIndex(([n,y,x])=>n===city.name&&y===city.lat&&x===city.lon)
   $('#facing').innerHTML='<p>Share this city and whether you’re facing your partner while the compass is open?</p><button class=primary id=confirmFace>Share '+esc(city.name)+'</button><small>Your globe marker stays the same.</small>'
   $('#confirmFace').onclick=()=>start(s)
  },()=>{if(s===session)fail('Turn on Location and allow Orbit to use your approximate location.')},{timeout:18000,maximumAge:0})
 }
 function open(){
  stop()
  modal('Face each other','<section id=facing></section>')
  $('#facing').innerHTML=!access?'<p>Pair both phones to use the compass.</p>':!window.orbitCompass?'<p>Open Orbit 1.5 or newer on both Android phones. In Settings, tap Check for updates.</p>':'<p>Turn on Location on both phones. Hold each phone flat and point its top edge toward the other city.</p><button class=primary id=locateFace>@Compass Find my city</button><small>Only your city and alignment are shared for this session. Exact coordinates and compass readings stay on your phone.</small>'
  if($('#locateFace'))$('#locateFace').onclick=locate
 }
 button.onclick=open
 dlg.addEventListener('close',stop)
 new MutationObserver(()=>{if(session&&!current())stop()}).observe(content,{childList:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)fail('Sharing stopped while Orbit was in the background.')})
 addEventListener('pagehide',stop)
 addEventListener('offline',()=>{forget();if(session)fail('Reconnect to Orbit to use the compass.')})
})()

