// Weather is sampled at the selected city center, never the phone's coordinates.
const checkingWeather=new Set()
function classifySky(w){
 const n=w.weather_code,cover=w.cloud_cover,wet=w.precipitation>0
 if(n>=95)return ['Storm','storm','@CloudLightning']
 if(n>=71&&n<=77||n===85||n===86||w.snowfall>0)return ['Snow','snow','@CloudSnow']
 if(n>=80&&n<=82||w.showers>0)return ['Showers','rain','@CloudRain']
 if(n>=51&&n<=57)return ['Drizzle','rain','@CloudDrizzle']
 if(n>=61&&n<=67||wet||w.rain>0)return [n===66||n===67?'Icy rain':'Rain','rain','@CloudRain']
 if(n===45||n===48)return ['Fog','fog','@CloudFog']
 if(cover>=90||n===3)return ['Overcast','clouds','@Cloud']
 if(cover>=10||n===2)return [(Number.isFinite(cover)?Math.round(cover)+'%':'Some')+' cloud','clouds',w.is_day?'@CloudSun':'@CloudMoon']
 return ['Clear','clear',w.is_day?'@Sun':'@Moon']
}
function staleWeather(w){return w&&(w.failed||Math.abs(Date.now()-w.time*1000)>1800000)}
async function forecast(p){
 const k=keyFor(p),prev=weather[k]
 if(checkingWeather.has(k)||prev&&!prev.failed&&Date.now()-prev.checked<180000&& !staleWeather(prev))return
 checkingWeather.add(k)
 try{
  const params=new URLSearchParams({latitude:p.lat,longitude:p.lon,timeformat:'unixtime',current:'temperature_2m,weather_code,cloud_cover,precipitation,rain,showers,snowfall,is_day'})
  const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error()
  const {current:w}=await response.json()
  if(![w.time,w.temperature_2m,w.weather_code].every(Number.isFinite))throw Error()
  const [label,kind,icon]=classifySky(w)
  weather[k]={...w,kind,icon,label:Math.round(w.temperature_2m)+'°C · '+label,checked:Date.now()}
 }catch{weather[k]=prev?{...prev,failed:true}:null}
 finally{checkingWeather.delete(k)}
 cardsUI();updateSkyPanel()
}
function refreshSkies(){
 if(!people||document.hidden)return
 for(const p of people){
  const w=weather[keyFor(p)]
  if(!w||w.failed||Date.now()-w.checked>=900000||Date.now()>=(w.time+900)*1000&&Date.now()-w.checked>=180000)forecast(p)
 }
 updateSkyPanel()
}
function updateSkyPanel(){
 const panel=$('#localSky')
 if(dlg.open&&panel)panel.innerHTML=sky(+panel.dataset.city)
}
setInterval(refreshSkies,60000)
addEventListener('online',refreshSkies)
document.addEventListener('visibilitychange',refreshSkies)
function moonAt(p,date){
 const observer=new Astro.Observer(p.lat,p.lon,0)
 const pos=Astro.Equator('Moon',date,observer,true,true)
 return Astro.Horizon(date,observer,pos.ra,pos.dec,'normal')
}
let cloudArt
function sky(i){
 if(!cloudArt&&tex){
  const c=document.createElement('canvas');c.width=640;c.height=164
  const g=c.getContext('2d'),image=g.createImageData(640,164)
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   const k=4*(y*c.width+x),index=4*((y+(lite?130:295))*texWidth+(lite?210:640)+x),density=tex[2][index]*tex[2][index+3]/255
   image.data.set([216,226,245,min(255,density*1.6)],k)
  }
  g.putImageData(image,0,0)
  cloudArt=c.toDataURL()
  document.documentElement.style.setProperty('--cloudArt','url('+cloudArt+')')
 }
 const p=people[i],w=weather[keyFor(p)],date=new Date(),moon=SunCalc.getMoonIllumination(date)
 const h=moonAt(p,date),az=Math.round(h.azimuth)%360
 const compass=['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45)%8]
 const phase=Math.round(moon.phase*8)%8,night=SunCalc.getPosition(date,p.lat,p.lon).altitude<0
 const kind=w?.kind||'unknown',snow=kind==='snow',rain=kind==='rain'||kind==='storm'
 const clouds=w&&Number.isFinite(w.cloud_cover)?Math.round(w.cloud_cover):null
 const drops=rain||snow?Array.from({length:w.precipitation>.5?28:14},(_,n)=>`<b style="left:${(n*41)%98}%;top:${(n*37)%90}%;animation-delay:-${n*.29}s">${snow?'❄':'╱'}</b>`).join(''):''
 const visible=night?(h.altitude>0?Array.from('🌑🌒🌓🌔🌕🌖🌗🌘')[phase]:''):'☀'
 const cover=clouds??(kind==='clouds'?70:0)
 const stale=staleWeather(w)
 const mm=Number.isFinite(w?.precipitation)?w.precipitation+' mm':'—'
 const info=w?`<div class=skyReadings><span>Cloud cover<strong>${clouds==null?'—':clouds+'%'}</strong></span><span>Precipitation<strong>${mm}</strong></span><span>${stale?'Last known':'As of'}<strong>${esc(localTime(w.time*1000,i))}</strong></span></div><small>${stale?'Older estimate · ':''}City estimate · precipitation over ${Math.round((w.interval||900)/60)} min</small>`:''
 return `<div class="sky ${night?'night':''} ${kind}"><em>${visible}</em><div class=cloudLayer style="opacity:${Math.sqrt(cover/100)}"></div>${drops}<strong>${esc(w?.label||(w===null?'Weather unavailable':'Checking weather…'))}</strong></div>${info}<div class=moonReading><span>${Array.from('🌑🌒🌓🌔🌕🌖🌗🌘')[phase]}</span><div>Moon · ${az}° ${compass} · ${Math.abs(h.altitude).toFixed(1)}° ${h.altitude>=0?'above':'below'} horizon<small>${['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][phase]} · ${Math.round(moon.fraction*100)}% lit</small></div></div>`
}
function weatherPin(i,w){
 const pin=pins[i],kind=w&&!staleWeather(w)?w.kind:''
 if(pin.dataset.sky===kind)return
 pin.dataset.sky=kind
 pin.querySelector('.pinWeather')?.remove()
 if(!kind||kind==='clear')return
 const effect=document.createElement('div')
 effect.className='pinWeather '+kind
 effect.setAttribute('aria-hidden','true')
 effect.innerHTML=kind==='clouds'?'@Cloud':w.icon
 pin.append(effect)
}

