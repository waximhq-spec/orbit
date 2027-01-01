// Geostationary infrared composite, drawn in equirectangular coordinates.
const satelliteService='https://view.eumetsat.int/geoserver/wms?service=WMS&'
let satelliteTime=0,cloudCheck=0,cloudLoading=false
function satelliteStatus(){
 const out=$('#satelliteStatus')
 if(out)out.textContent=satelliteTime?
  (Date.now()-satelliteTime>21600000?'Last available · ':'Infrared · ')+localTime(satelliteTime,me,true)+' local':
  cloudLoading?'Checking the latest satellite image…':'Satellite unavailable · illustrative clouds'
}
async function refreshClouds(){
 if(!tex||cloudLoading||document.hidden||Date.now()-cloudCheck<900000)return
 cloudLoading=true;cloudCheck=Date.now();satelliteStatus()
 try{
  const res=await fetch(satelliteService+'request=GetCapabilities',{signal:AbortSignal.timeout(16000)})
  if(!res.ok)throw Error()
  const xml=await res.text(),start=xml.indexOf('<Name>mumi:worldcloudmap_ir108</Name>')
  if(start===-1)throw Error()
  const time=xml.slice(start,xml.indexOf('</Layer>',start)).match(/<Dimension[^>]*name="time"[^>]*default="([^"]+)"/)?.[1]
  const stamp=Date.parse(time)
  if(!Number.isFinite(stamp)||stamp<=satelliteTime||stamp>Date.now()+3600000)return
  const url=satelliteService+'version=1.1.1&request=GetMap&layers=mumi:worldcloudmap_ir108&styles=&srs=EPSG:4326&bbox=-180,-90,180,90&width=1024&height=512&format=image/png&transparent=true&time='+encodeURIComponent(time)
  const result=await fetch(url,{signal:AbortSignal.timeout(22000)})
  if(!result.ok)throw Error()
  const ir=await createImageBitmap(await result.blob())
  const c=document.createElement('canvas');c.width=1024;c.height=512
  const ctx=c.getContext('2d');ctx.drawImage(ir,0,0);ir.close()
  const frame=ctx.getImageData(0,0,1024,512)
  // Cold bright pixels suggest higher clouds. This is not a precipitation measurement.
  for(let j=0;j<frame.data.length;j+=4){
   const v=frame.data[j],alpha=frame.data[j+3]
   frame.data[j]=frame.data[j+1]=frame.data[j+2]=255
   frame.data[j+3]=alpha*max(0,min(1,(v-102)/144))
  }
  ctx.putImageData(frame,0,0)
  if(texWidth===1024)tex[2]=frame.data
  else{
   const full=document.createElement('canvas');full.width=texWidth;full.height=texHeight
   const layer=full.getContext('2d');layer.drawImage(c,0,0,texWidth,texHeight)
   tex[2]=layer.getImageData(0,0,texWidth,texHeight).data
   full.width=1
  }
  satelliteTime=stamp
  gpuDraw?.updateClouds()
  if(!document.hidden)render()
 }catch{cloudCheck=Date.now()-600000}
 finally{cloudLoading=false;satelliteStatus()}
}
document.addEventListener('visibilitychange',refreshClouds)
addEventListener('online',()=>{cloudCheck=0;refreshClouds()})
setInterval(refreshClouds,900000)

function sharedMoonWindow(now,locations=people){
 // Find the intersection of local moonrise-to-moonset intervals.
 const spans=locations.map(p=>{
  const observer=new Astro.Observer(p.lat,p.lon,0)
  const cross=(dir,t)=>Astro.SearchRiseSet('Moon',observer,dir,new Date(t),3)?.date.getTime()
  const above=moonAt(p,new Date(now)).altitude>=-.26
  const start=above?now:cross(1,now)
  return {start,end:start&&cross(-1,start+1000),cross}
 })
 for(let round=0;round<8;round++){
  const start=max(...spans.map(s=>s.start)),end=min(...spans.map(s=>s.end))
  if(!Number.isFinite(start+end))return null
  if(start<end)return {start,end}
  const first=spans[0].end<=spans[1].end?spans[0]:spans[1]
  first.start=first.cross(1,first.end+1000)
  if(!first.start)return null
  first.end=first.cross(-1,first.start+1000)
 }
 return null
}
function moonCountdown(){
 let windowTimes
 function refresh(){
  const el=$('#moonTogether')
  if(!el||document.hidden)return
  const now=Date.now()
  if(!windowTimes||now>=windowTimes.end){
   try{windowTimes=sharedMoonWindow(now)}catch{windowTimes=null}
   if(!windowTimes){el.textContent='Moon times unavailable';return}
  }
  const {start,end}=windowTimes,up=now>=start
  const seconds=Math.ceil(((up?end:start)-now)/1000)
  const clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  el.textContent=up?'Above both horizons for '+clock:'Above both horizons in '+clock
  if(el.dataset.up!==String(up)){
   el.dataset.up=String(up)
   $('#moonLocal').innerHTML=people.map((p,i)=>'<div><strong>'+esc(p.name)+'</strong><br>'+(up?'Now':localTime(start,i,true))+' – '+localTime(end,i,true)+'</div>').join('')
  }
 }
 refresh()
 const ticker=setInterval(refresh,1000)
 leaveRoom=()=>clearInterval(ticker)
}
function explore(back){
 const body='<div class="feature sharedSky"><span class=row>@Moon Our Moon</span><strong id=moonTogether></strong><small id=moonLocal></small></div><small>Moonrise and moonset for both cities. Daylight, clouds and terrain can affect your view.</small><div class=tiles>'+people.map((p,i)=>'<button data-city-map='+i+'>@Map '+esc(p.name)+'</button>').join('')+'</div>'+actionRow('rainView','@CloudRain','Rain radar','Explore coverage around either city')+actionRow('myTrips','@MapPinned','Our trips','Open saved pins or choose a new destination')+'<div class=satCredit>Globe clouds · © <a href="https://view.eumetsat.int/" target="_blank" rel="noreferrer">EUMETSAT</a><small id=satelliteStatus></small></div>'
 if(back)sheet('Explore Earth',body,back);else modal('Explore Earth',body)
 const here=()=>explore(back)
 all('[data-city-map]').forEach(btn=>btn.onclick=()=>openAtlas(people[+btn.dataset.cityMap],12,here))
 $('#rainView').onclick=()=>openAtlas(people[me],7,here,true)
 $('#myTrips').onclick=()=>tripList(here)
 moonCountdown();satelliteStatus();refreshClouds()
 roomChange=k=>{if(k.startsWith('loc'))here()}
}
$('#explore').onclick=()=>explore()

