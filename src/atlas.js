// Inverse of the globe renderer, with north at the top of the current view.
function globePoint(x,y){
 const r=world.getBoundingClientRect()
 const east=((x-r.left)*2/r.width-1)/lens(),north=(1-(y-r.top)*2/r.height)/lens()
 const z=1-east*east-north*north
 if(z<0)return null
 const forward=sqrt(z)
 return {lat:asin(max(-1,min(1,north*cos(lat)+forward*sin(lat))))/D,
  lon:((lon+atan2(east,forward*cos(lat)-north*sin(lat)))/D+540)%360-180}
}
function mapPoint(p){
 return {lat:max(-85.051,min(85.051,p.lat)),lon:((p.lon+180)%360+360)%360-180}
}
const pinLabel=p=>p.lat.toFixed(3)+'°, '+p.lon.toFixed(3)+'°'
function tripList(back){
 const trips=items('plan:').filter(p=>p.trip).sort((a,b)=>(a.at||Infinity)-(b.at||Infinity))
 const here=()=>tripList(back)
 sheet('Our trips','<button id=chooseTrip class=primary>@MapPin Pick a destination</button><small>Tap Earth or move the map to a place you’d like to visit. A trip date also adds it to your calendar.</small>'+
 (trips.length?trips.map((t,i)=>actionRow('trip'+i,'@MapPinned',esc(t.name),t.at?dateText(t.at):'Someday · '+pinLabel(t.trip))).join(''):'<div class=emptyMoments>@Compass<strong>No destinations yet</strong><small>Places you save will appear on both phones.</small></div>'),back)
 $('#chooseTrip').onclick=()=>openAtlas({lat:lat/D,lon:lon/D},3,here)
 trips.forEach((t,i)=>$('#trip'+i).onclick=()=>openAtlas({...t.trip,name:t.name},12,here,false,t))
 roomChange=k=>{if(k.startsWith('plan:'))here()}
}
function tripForm(point,title,back,edit){
 const p={lat:+point.lat.toFixed(4),lon:+point.lon.toFixed(4)}
 const day=edit?.at?new Date(edit.at+19800000).toISOString().slice(0,10):''
 sheet(edit?'Edit trip':'Plan a trip','<small>Shared destination · '+pinLabel(p)+'</small><label>Place name<input maxlength=80 id=tripTitle placeholder="Where would you like to go?"></label><label>Travel date (optional)<input type=date value="'+day+'" id=travelDate></label><textarea id=tripNote maxlength=400 placeholder="What shall we do there?"></textarea><small>The pin and notes are shared with '+byName(1-me)+'. Your home markers stay the same.</small><button id=saveTrip class=primary>Save trip</button>'+(edit?'<button id=removeTrip class=soft>Remove trip</button>':''),back)
 $('#tripTitle').value=title||''
 $('#tripNote').value=edit?.note||''
 if(edit)$('#removeTrip').onclick=()=>{if(confirm('Remove this trip from both phones?')&&save(edit.key,null)!==false)tripList(together)}
 $('#saveTrip').onclick=async()=>{
  const name=$('#tripTitle').value.trim(),date=$('#travelDate').value
  if(!name)return info('Give the destination a name.')
  const key=edit?.key||'plan:'+crypto.randomUUID(),btn=$('#saveTrip')
  const value={name,kind:'Trip',at:date?Date.parse(date+'T12:00:00+05:30'):0,trip:p,note:$('#tripNote').value.trim()}
  if(save(key,value)===false)return info('Reconnect to save this trip.')
  btn.disabled=true;await chain
  if(!btn.isConnected||!dlg.open)return
  if(state[key]===value)tripList(together)
  else{btn.disabled=false;info('Could not save your trip. Try again.')}
 }
}
function openAtlas(initial,level=5,back,radar=false,trip=null){
 const start=mapPoint(initial)
 const body='<div class=atlasTools><button id=streetMode>@Map Map</button><button id=radarMode>@CloudRain Radar</button>'+people.map((p,i)=>'<button data-fly='+i+'>'+byName(i)+'</button>').join('')+'</div><div id=atlasFrame><div id=atlas></div><i id=aim></i></div><small id=mapFailure role=status></small><small id=radarInfo role=status></small><div class="row between"><div><strong id=spotName></strong><small id=spotCoords></small></div><button class=soft id=tripsList>@MapPinned Trips</button></div><button id=savePin class=primary></button><small>Drag the map or tap a place to position the pin. Use + and − for street detail.</small>'
 if(back)sheet('Explore map',body,back);else modal('Explore map',body)
 let gone=false,radarOn=false,streetZoom=level,radarLayer,mask,frameStamp=0,check=0,refreshing=false
 const parent=$('#atlas'),failure=$('#mapFailure'),status=$('#radarInfo')
 const map=L.map(parent,{attributionControl:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,inertia:!lite,minZoom:2,maxZoom:19,worldCopyJump:true}).setView([start.lat,start.lon],level)
 L.control.attribution({prefix:false}).addTo(map)
 const base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:1,updateWhenIdle:true,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'}).addTo(map)
 let failed=false
 base.on('loading',()=>{failed=false})
 base.on('tileerror',()=>{failed=true;failure.textContent='Some map tiles are unavailable. Check your connection.'})
 base.on('load',()=>{if(!failed)failure.textContent=''})
 const getPoint=()=>{const a=map.getCenter();return mapPoint({lat:a.lat,lon:a.lng})}
 let label=initial.name||''
 function changed(){
  const p=getPoint()
  label=Math.abs(p.lat-start.lat)+Math.abs(p.lon-start.lon)<.0001?initial.name||'':''
  if(!label)label=people.find(a=>Math.abs(p.lat-a.lat)+Math.abs(p.lon-a.lon)<.0001)?.name||''
  $('#spotName').textContent=label||'Selected place'
  $('#spotCoords').textContent=pinLabel(p)
  $('#savePin').innerHTML='@MapPin '+(trip?'Edit trip':'Plan a trip here')
  if(radarOn)coverage()
 }
 function refreshLayers(){
  $('#streetMode').setAttribute('aria-pressed',String(!radarOn))
  $('#radarMode').setAttribute('aria-pressed',String(radarOn))
 }
 function overlayNote(note){
  status.innerHTML='<a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">Weather data by RainViewer</a> · '+(frameStamp?esc(localTime(frameStamp,me,true))+' · ':'')+esc(note)
 }
 let missing=false
 function coverage(){
  if(!frameStamp||!radarOn)return
  const id=++check,zoom=map.getZoom(),pixel=map.project(map.getCenter().wrap(),zoom)
  const x=Math.floor(pixel.x/256),y=Math.floor(pixel.y/256)
  const img=new Image()
  img.crossOrigin='anonymous'
  function finish(note){
   if(id===check&&!gone&&radarOn)overlayNote(missing?'Some radar tiles are unavailable.':note)
  }
  img.onload=()=>{
   try{
    const c=document.createElement('canvas');c.width=c.height=1
    const g=c.getContext('2d')
    g.drawImage(img,Math.floor(pixel.x)-x*256,Math.floor(pixel.y)-y*256,1,1,0,0,1,1)
    finish(g.getImageData(0,0,1,1).data[3]>0?'No radar coverage at this pin. Shaded areas have no data.':'Color shows precipitation. Shading means no coverage.')
   }catch{finish('Coverage unknown. Shaded areas have no data.')}
  }
  img.onerror=()=>finish('Coverage unavailable. Blank areas may have no data.')
  img.src='https://tilecache.rainviewer.com/v2/coverage/0/256/'+zoom+'/'+x+'/'+y+'/0/0_0.png'
 }
 function removeOverlay(){
  check++
  if(radarLayer)map.removeLayer(radarLayer)
  if(mask)map.removeLayer(mask)
  radarLayer=mask=null;frameStamp=0;missing=false
 }
 async function loadRadar(){
  if(refreshing||!radarOn||gone||document.hidden)return
  refreshing=true
  if(!frameStamp)overlayNote('Checking radar coverage…')
  try{
   const r=await fetch('https://api.rainviewer.com/public/weather-maps.json',{signal:AbortSignal.timeout(12000)})
   if(!r.ok)throw Error()
   const frame=(await r.json()).radar.past.at(-1)
   if(!frame||!/^\/v2\/radar\/[a-zA-Z0-9_-]+$/.test(frame.path)||!Number.isFinite(frame.time)||Math.abs(Date.now()-frame.time*1000)>3600000)throw Error()
   if(gone||!radarOn||frameStamp===frame.time*1000&&!missing)return
   removeOverlay();frameStamp=frame.time*1000
   function layer(path,options,opacity){
    const tile=L.tileLayer('https://tilecache.rainviewer.com'+path+'/256/{z}/{x}/{y}/'+options+'.png',{opacity,maxZoom:7,keepBuffer:0,updateWhenIdle:true})
    tile.on('tileerror',()=>{if(!gone&&radarOn){missing=true;overlayNote('Some radar tiles are unavailable.')}})
    return tile.addTo(map)
   }
   radarLayer=layer(frame.path,'2/1_1',.87)
   mask=layer('/v2/coverage/0','0/0_0',.48)
   coverage()
  }catch{if(!gone&&radarOn){removeOverlay();overlayNote('Recent radar unavailable. Showing the street map only.')}}
  finally{refreshing=false}
 }
 function switchLayer(on){
  if(on===radarOn)return
  radarOn=on
  if(on){
   const center=map.getCenter();streetZoom=radar?12:map.getZoom();radar=false;map.setMaxZoom(7);map.setView(center,map.getZoom());loadRadar()
  }else{
   removeOverlay();status.replaceChildren();map.setMaxZoom(19);map.setView(map.getCenter(),streetZoom)
  }
  refreshLayers()
 }
 $('#streetMode').onclick=()=>switchLayer(false)
 $('#radarMode').onclick=()=>switchLayer(true)
 all('[data-fly]').forEach(b=>b.onclick=()=>{
  const p=people[+b.dataset.fly]
  streetZoom=12;map.setView([p.lat,p.lon],radarOn?7:12)
 })
 map.on('click',e=>map.panTo(e.latlng,{animate:false}))
 map.on('moveend',changed)
 const reopen=()=>{
  const p=getPoint(),title=label,z=map.getZoom(),on=radarOn
  return ()=>openAtlas({...p,name:title},z,back,on,trip)
 }
 $('#savePin').onclick=()=>tripForm(getPoint(),trip?.name||label,reopen(),trip)
 $('#tripsList').onclick=()=>tripList(reopen())
 const watch=new ResizeObserver(()=>map.invalidateSize({pan:false}))
 watch.observe(parent)
 const ticker=setInterval(loadRadar,300000)
 document.addEventListener('visibilitychange',loadRadar)
 leaveRoom=()=>{gone=true;watch.disconnect();clearInterval(ticker);document.removeEventListener('visibilitychange',loadRadar);map.remove()}
 changed();refreshLayers();switchLayer(radar)
}

