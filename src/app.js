const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),D=Math.PI/180,{sin,cos,sqrt,asin,atan2,acos,min,max}=Math
const defaults=[{name:'Kashmir',lat:34.08,lon:74.8,tz:'Asia/Kolkata'},{name:'Tarlac',lat:15.48,lon:120.6,tz:'Asia/Manila'}]
const world=$('#world'),earth=$('#earth'),line=$('#line').getContext('2d'),pins=all('.pin'),cards=all('.card'),dlg=$('dialog'),content=$('#content')
let me=+sessionStorage.orbitSide||0, state=access?{}:JSON.parse(localStorage.orbitData||'{}'),people,lat,lon,zoom=1,tex,drag,tid,anim,weather={},timer
function msg(m){let t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tid);tid=setTimeout(()=>t.hidden=true,3500)}
let parentSheet=null
function modal(title,html){
 leaveSheet()
 const nested=['Draw together','Daily question','Our wishlist','Now playing','New memory'].includes(title)
 if(nested&&['Together','Memories'].includes($('h2').textContent))parentSheet=$('h2').textContent
 dlg.classList.toggle('nested',nested&&!!parentSheet)
 $('#back').onclick=()=>parentSheet==='Together'?together():memories()
$('h2').textContent=title;content.innerHTML=html;dlg.showModal();dlg.scrollTop=0}
$('#close').onclick=()=>dlg.close()
dlg.addEventListener('close',()=>{parentSheet=null})
function stars(){
let c=$('#stars'),x=c.getContext('2d'),w=c.width=c.offsetParent.clientWidth*1.5,h=c.height=c.offsetParent.clientHeight*1.5
let seed=498;function r(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<w*h/700;i++){let a=r()*w,b=i%2?r()*h:h*(.83-.65*a/w+(r()+r()+r()-1.5)*.36),s=r()**5*1.95+.48
x.fillStyle=i%3?'#dedaff':'#97bfff';x.globalAlpha=r()*.72+.1;x.beginPath();x.arc(a,b,s,0,7);x.fill()
if(s>2.25&&i%4==0){let g=x.createRadialGradient(a,b,0,a,b,16);g.addColorStop(0,'#c9dbff');g.addColorStop(1,'#8273ff00');x.fillStyle=g;x.fillRect(a-16,b-16,32,32);x.fillRect(a-9,b-.6,18,1.2);x.fillRect(a-.6,b-9,1.2,18)}
}}
onresize=()=>{stars();if(tex)render()};stars()
async function load(src){let i=new Image;i.src=src;await i.decode();let c=document.createElement('canvas');c.width=2048;c.height=1024;let x=c.getContext('2d');x.drawImage(i,0,0,2048,1024);return x.getImageData(0,0,2048,1024).data}
Promise.all(['DAY','NIGHT','CLOUD'].map(load)).then(t=>{tex=t;try{gpuDraw=globeGPU()}catch{}render();holdGlobe(250)})
function render(fast=false){
if(!tex)return
positionMoon();const scaleView=lens(),wind=Math.floor(skySeconds*2048/540)
const sun=solar();if(gpuDraw){gpuDraw(sun);route();return}
let n=fast?360:min(1050,Math.ceil(world.clientWidth*2)),ctx=earth.getContext('2d');earth.width=earth.height=n
let im=ctx.createImageData(n,n),data=im.data,[day,night,cloud]=tex,c=cos(lat),s=sin(lat)
for(let j=0;j<n;j++){let y=(1-(2*j+1)/n)/scaleView
for(let i=0;i<n;i++){
let x=((2*i+1)/n-1)/scaleView,z=1-x*x-y*y;if(z<0)continue;z=sqrt(z)
let u=(1024+(lon+atan2(x,z*c-y*s))*325.949)|0,v=(512-asin(min(1,max(-1,y*c+z*s)))*325.949)|0,k=(min(1023,v)*2048+(u&2047))*4,o=(j*n+i)*4
const incidence=x*sun[0]+y*sun[1]+z*sun[2],daylight=min(1,max(0,(incidence+.09)/.19));let light=.075+daylight*(.19+.58*max(0,incidence)),rim=(1-z)**3,air=(1-z)**10,city=(night[k]/255)**.74*(1.23-daylight*1.19),ck=(min(1023,v)*2048+((u-wind)&2047))*4,cl=(cloud[ck]*cloud[ck+3]/255)*(.14+light*.54)
data[o]=day[k]*light*.81+city*339+rim*66+air*65+cl+4
data[o+1]=day[k+1]*light*.98+city*208+rim*116+air*77+cl*1.12+9
data[o+2]=day[k+2]*(light+.2)+city*95+rim*221+air*75+cl*1.44+24+light*30
const t=max(0,1-Math.abs(incidence-.016)/.155),warm=t*t*(3-2*t)*(.52+rim+cl/160)
data[o]+=56*warm;data[o+1]+=18*warm;data[o+2]+=2*warm
data[o+3]=255
}}
ctx.putImageData(im,0,0);route()
}
function project(p){let a=p.lat*D,b=p.lon*D-lon,f=cos(a)*cos(b);return [cos(a)*sin(b),sin(a)*cos(lat)-f*sin(lat),sin(a)*sin(lat)+f*cos(lat)]}
function route(progress=-1,from=0){
const scaleView=lens(),pulse=canMove() ? .5-.5*cos(skySeconds*2*Math.PI/5.5) : .5
let [a,b]=people.map(project),angle=acos(max(-1,min(1,a.reduce((s,x,i)=>s+x*b[i],0))))
const distance=Math.round(6371*angle).toLocaleString('en-US')+' km apart';if($('#km').textContent!==distance)$('#km').textContent=distance
;[a,b].forEach(([x,y,z],i)=>{let p=pins[i];p.style.left=50+x*scaleView*50+'%';p.style.top=50-y*scaleView*50+'%';p.style.display=z>0&&Math.hypot(x,y)*scaleView<.995?'':'none';if(p.firstChild.textContent!==people[i].name)p.firstChild.textContent=people[i].name})
let g=line;const resolution=min(1500,Math.ceil(world.clientWidth*1.5*min(2,devicePixelRatio||1)));if(g.canvas.width!==resolution){g.canvas.width=g.canvas.height=resolution;g.setTransform(resolution/1500,0,0,resolution/1500,0,0)}g.clearRect(0,0,1500,1500);let grad=g.createLinearGradient(750+a[0]*500,750-a[1]*500,750+b[0]*500,750-b[1]*500);grad.addColorStop(0,'#83cdff');grad.addColorStop(.53,'#dfbbff');grad.addColorStop(1,'#ff96c8')
function pt(t){let f=sin(t*Math.PI),h=min(.36,angle*.42)*f;return [750+500*scaleView*(a[0]*(1-t)+b[0]*t),750-500*scaleView*(a[1]*(1-t)+b[1]*t+h)]}
if(a[2]>0&&b[2]>0){g.beginPath();for(let i=0;i<=100;i++)g.lineTo(...pt(i/100));g.strokeStyle=grad;g.shadowColor=(festival()||party>=0)?"#ffd681":"#cf90ff";if(festival()||party>=0)g.strokeStyle="#ffda84";g.shadowBlur=(partnerHere?22:10)+12*pulse+14*boost;g.lineWidth=(partnerHere?7:4)+2*pulse+3*boost;g.globalAlpha=.75+.25*pulse;g.stroke();g.stroke();g.lineWidth=2;g.strokeStyle='#fff9';g.stroke();g.globalAlpha=1
if(progress>=0){for(let i=18;i>=0;i--){let t=progress-i*.007;if(t<0)continue;g.beginPath();g.arc(...pt(from?1-t:t),14-i*.7,0,7);g.fillStyle='rgba(255,250,255,'+(1-i/19)+')';g.fill()}}}
}
function center(){finishReunion();cancelAnimationFrame(flight);lat=(people[0].lat+people[1].lat)*D/2-.075;let d=(people[1].lon-people[0].lon+540)%360-180;lon=(people[0].lon+d/2)*D;world.style.scale=zoom=1;holdGlobe(350);render()}
$('#reset').onclick=$('#home').onclick=center
const cityIndex=CITYINDEX
function nearestCity(y,x){
 let best=null,dist=75
 for(const [name,la,lo,country] of cityIndex){
  if(Math.abs(y-la)>.7)continue
  const d=111.2*Math.hypot(y-la,(x-lo)*Math.cos(y*D))
  if(d<dist){best={name,lat:la,lon:lo,tz:country==='IN'?'Asia/Kolkata':'Asia/Manila'};dist=d}
 }
 return best
}
function locationUI(){
 const i=me,p=people[i]
 modal('Your city','<p>Current marker · '+esc(p.name)+'</p><p>Find a nearby city in India or the Philippines. Only its name and city center are shared. The phone reading stays on this device.</p><button class=primary id=find>@LocateFixed Find my city</button><div id=review></div><button class=soft id=skip>Keep '+esc(p.name)+'</button>'+(state['loc'+i]?'<button id=restore>Reset to '+defaults[i].name+'</button>':'')+'<small>City centers from <a href="https://www.geonames.org/">GeoNames</a> · CC BY 4.0. Weather by Open-Meteo.</small>')
 const review=$('#review'),find=$('#find')
 $('#skip').onclick=()=>dlg.close()
 if($('#restore'))$('#restore').onclick=()=>{if(save('loc'+i,null)!==false){dlg.close();msg('Default marker restored')}}
 find.onclick=()=>{
  if(!navigator.geolocation||!isSecureContext){review.textContent='Location unavailable here.';return}
  find.disabled=true;review.textContent='Finding a nearby city…'
  navigator.geolocation.getCurrentPosition(pos=>{
   if(!dlg.open||!review.isConnected)return
   const city=nearestCity(pos.coords.latitude,pos.coords.longitude)
   find.disabled=false
   if(!city){review.textContent='No nearby city found. Your marker is unchanged.';return}
   review.innerHTML='<button id=confirm class=box>@MapPin Share '+esc(city.name)+' city center</button>'
   $('#confirm').onclick=()=>{if(save('loc'+i,city)!==false){dlg.close();focusCity(i)}}
  },()=>{review.textContent='Location unavailable. Your marker is unchanged.';find.disabled=false},{timeout:16000,maximumAge:120000,enableHighAccuracy:false})
 }
}
const points=new Map()
let pinch=0,moveFrame,finishFrame,flight
const clampZoom=z=>min(5,max(1,z))
function focusCity(i){finishReunion();
 stopDrift()
 cancelAnimationFrame(flight)
 const p=people[i],t=performance.now(),start=[lat,lon,zoom]
 const delta=atan2(sin(p.lon*D-lon),cos(p.lon*D-lon))
 function fly(now){
  const f=matchMedia('(prefers-reduced-motion: reduce)').matches?1:min(1,(now-t)/440)
  const u=f*f*(3-2*f)
  lat=start[0]+(p.lat*D-start[0])*u;lon=start[1]+delta*u;zoom=start[2]+(4-start[2])*u;render(f<1)
  if(f<1)flight=requestAnimationFrame(fly)
 }
 flight=requestAnimationFrame(fly)
}
function fastDraw(){
 if(!moveFrame)moveFrame=requestAnimationFrame(()=>{moveFrame=0;render(true)})
 clearTimeout(finishFrame);finishFrame=setTimeout(()=>render(),160)
}
function span(){const [a,b]=[...points.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
world.onpointerdown=e=>{
 stopDrift();cancelAnimationFrame(flight);world.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])
 if(points.size===2)pinch=span()/zoom
}
world.onpointermove=e=>{
 const before=points.get(e.pointerId);if(!before)return
 points.set(e.pointerId,[e.clientX,e.clientY])
 if(points.size===2&&pinch)zoom=clampZoom(span()/pinch)
 else{let f=2/world.clientWidth/zoom;lon-=(e.clientX-before[0])*f;lat=min(1.56,max(-1.56,lat+(e.clientY-before[1])*f))}
 fastDraw()
}
world.onlostpointercapture=e=>{points.delete(e.pointerId);if(!points.size){fastDraw();holdGlobe(3500)}}
world.onwheel=e=>{e.preventDefault();cancelAnimationFrame(flight);zoom=clampZoom(zoom*Math.exp(-e.deltaY*.002));fastDraw();holdGlobe(3500)}
pins.forEach((pin,i)=>{pin.onclick=e=>{e.stopPropagation();focusCity(i)}})
function historyStats(start,now){
 const offset=19800000,day=86400000
 const [year,month,date]=start.split('-').map(Number)
 const local=new Date(now+offset),y=local.getUTCFullYear(),d=Date.UTC(y,local.getUTCMonth(),local.getUTCDate())
 const since=Date.UTC(year,month-1,date),elapsed=now+offset-since
 const annual=Date.UTC(y,month-1,date),today=d===annual
 const next=d>annual?Date.UTC(y+1,month-1,date):annual
 const holidays=(m,n)=>y-year+(d>=Date.UTC(y,m,n)?1:0)-(since>Date.UTC(year,m,n)?1:0)
 const clock=ms=>new Date(ms).toISOString().slice(11,19)
 return {days:Math.floor(elapsed/day),clock:clock(elapsed),christmas:holidays(11,25),newYear:holidays(0,1),years:y-year-(d<annual?1:0),date:new Date(since).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}),next:today?'Happy anniversary ♡':Math.floor((next-now-offset)/day)+'d '+clock(next-now-offset)}
}
function milestones(){
 const box=$('#milestones')
 if(!state.anniversary||!access)return
 const h=historyStats(state.anniversary,Date.now())
 $('main').classList.add('paired')
 box.hidden=false
 $('#elapsed').textContent=h.days.toLocaleString('en-US')+' days · '+h.clock
 $('#since').textContent=festival()?'Happy anniversary ♡':'Together since '+h.date
 $('#holidays').textContent=h.christmas+' Christmases · '+h.newYear+' New Years'
 if($('#nextA'))$('#nextA').textContent=h.next
}
$('#milestones').onclick=()=>{if(party>=0)return story();if(festival())return celebrate();
 const h=historyStats(state.anniversary,Date.now())
 modal('Our anniversary','<div class=feature><span class=row>@Heart '+h.date+'</span><strong id=nextA>'+h.next+'</strong><small>Until our next anniversary · Kashmir time</small></div><div class=box>@TreePine '+h.christmas+' Christmases together</div><div class=box>@Sparkles '+h.newYear+' New Years together</div><p>Counted from midnight in Kashmir so both phones celebrate at the same time.</p>'+(haveStory()?'<button id=openStory class=box>@Cake Our story &amp; birthdays</button>':'')+'<button id=recapBtn class=box>@Heart Our year &amp; anniversary letters</button>');$("#recapBtn").onclick=celebrate;if($("#openStory"))$("#openStory").onclick=story
}

function ping(from){shootingStar();center();holdGlobe(2300);cancelAnimationFrame(anim);let start=performance.now()
function frame(now){let t=min(1,(now-start)/1900);route(t,from);if(t<1)anim=requestAnimationFrame(frame);else{route();if(from!==me)navigator.vibrate?.([90,50,120]);msg(from===me?'Ping to '+people[1-me].name:'A ping from '+people[from].name+' ♡')}}anim=requestAnimationFrame(frame)}
const bus=access?null:new BroadcastChannel('orbit-local')
function save(key,value){if(access)return publish(key,value);let next={...state,[key]:value};try{localStorage.orbitData=JSON.stringify(next)}catch{let m="Browser storage full. Remove a memory to free space.";if(dlg.open)content.append(m);else msg(m);return false}state=next;bus.postMessage({key,value});update(key)}
function receive({key,value}){if(key==='ping')return ping(value);state[key]=value;update(key);onExtra(key);if(dlg.open&&$('#q'))together();if(dlg.open&&key==='status'+(1-me)&&document.querySelector('[data-profile="'+(1-me)+'"]'))profile(1-me);if(dlg.open&&$('#new')&&key==='moments')memories();if(dlg.open&&$('#track')&&key.startsWith('song')){const draft=$('#track').value;music();$('#track').value=draft};if(dlg.open&&$('#idea')&&key==='wishes'){const draft=$('#idea').value,cat=$('select').value;wishlist();$('#idea').value=draft;$('select').value=cat}}
if(bus)bus.onmessage=e=>receive(e.data)
$('#ping').onclick=()=>{if(access){if(publish('ping'+me,Date.now())!==false)ping(me);return}bus.postMessage({key:'ping',value:me});ping(me)}
function update(k='loc'){inboxBadge();if(k.startsWith('plan:')||k==='anniversary')dailyTick();if(k.startsWith('loc')){people=defaults.map((p,i)=>state['loc'+i]||p);center();people.forEach(forecast)}cardsUI();if(dlg.open&&$('#pad')&&k==='lines')paint();if(dlg.open&&$('#question')&&k.startsWith('answer')&&(k.endsWith(me)||!$('textarea')))question()}
function keyFor(p){return p.lat+','+p.lon}
async function forecast(p){
let key=keyFor(p);if(weather[key])return
try{let res=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+p.lat+'&longitude='+p.lon+'&current=temperature_2m,weather_code,is_day',{signal:AbortSignal.timeout(8500)}),{current:w}=await res.json(),n=w.weather_code
weather[key]=[Math.round(w.temperature_2m)+'°C · '+(n===0?'Clear':n<4?'Cloudy':n<50?'Fog':n<68?'Rain':n<80?'Snow':n<85?'Showers':n<90?'Snow':'Storm'),n===0?w.is_day?'@Sun':'@Moon':n<50?'@Cloud':'@CloudRain',n];cardsUI()}catch{weather[key]=null;cardsUI()}}
const clocks=new Map()
function tick(){
 if(document.hidden)return
 milestones();birthdayTick();const now=new Date()
 if(dlg.open&&$('#q')&&$('#q strong').textContent!==prompts[Math.floor(Date.now()/86400000)%7])together()
 if(dlg.open&&$('#question')&&Number($('#question').dataset.day)!==Math.floor(Date.now()/86400000))question()
 people.forEach((p,i)=>{
  if(!clocks.has(p.tz))clocks.set(p.tz,new Intl.DateTimeFormat('en-US',{timeZone:p.tz,hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}))
  const [time,period]=clocks.get(p.tz).format(now).split(/\s+/)
  const el=cards[i].querySelector('.time')
  if(el)el.innerHTML=time+' <small>'+period+'</small>'
 })
}
function cardsUI(){people.forEach((p,i)=>{
let [time,ap]=new Date().toLocaleTimeString('en-US',{timeZone:p.tz,hour:'numeric',minute:'2-digit',hour12:true}).split(' '),w=weather[keyFor(p)],mine=i===me,h=+new Date().toLocaleString('en-GB',{timeZone:p.tz,hour:'2-digit',hourCycle:'h23'}),night=h<6||h>=18
cards[i].innerHTML='<div class="row between who'+(mine?'':' theirName')+'"><div class=row><i class=dot></i>'+(mine?'You':byName(i))+'</div>'+(!mine&&partnerHere?'<span class=online>Online</span>':night?'@MoonStar':'@Sun')+'</div><div class=place>'+esc(p.name)+'</div><div class=time>'+time+' <small>'+ap+'</small></div><div class=temp>'+(w?w[1]+w[0]:'@Cloud '+(w===null?'Weather unavailable':'Checking weather…'))+'</div><div class="row status">'+(selectedMood(i)?'':mine?'@SmilePlus':'@Heart')+esc(selectedMood(i)||(mine?'Set your mood':'No update yet'))+'</div>'+(activity(i)?'<div class=activity>'+activity(i)+'</div>':'')
cards[i].onclick=()=>profile(i)
});tick()}
setInterval(tick,1000);setInterval(cardsUI,60000);setInterval(()=>{weather={};people.forEach(forecast)},900000)

const moods=['😊 Happy','🥰 Loved','🤩 Excited','😌 Calm','😴 Sleepy','🥺 Missing you','😐 Okay','😔 Sad','😠 Mad','😰 Anxious','😫 Stressed','🤒 Sick']
function selectedMood(i){
 const value=state['status'+i]||''
 return moods.find(m=>m.slice(m.indexOf(' ')+1).toLowerCase()===value.trim().toLowerCase())||value
}
function profile(i){
 const p=people[i],current=selectedMood(i)
 const picker='<button id=act class=box>@Activity '+(activity(me)||'Set an activity')+'</button><strong>How are you feeling?</strong><div class="moods '+(i?'b':'a')+'">'+moods.map((m,n)=>'<button data-mood="'+n+'" aria-pressed="'+(current===m)+'"><span>'+m.split(' ')[0]+'</span>'+m.slice(m.indexOf(' ')+1)+'</button>').join('')+'</div>'+(current?'<button id="clearMood">Clear mood</button>':'')+'<button class=soft id=geo>@LocateFixed Location</button>'
 modal(p.name,'<p data-profile='+i+'>'+esc(p.tz.replace('_',' '))+'</p>'+sky(i)+'<button class=box id=focusCity>@ZoomIn Zoom to '+esc(p.name)+'</button>'+(i===me?picker:'<p>'+activity(i)+'</p><p>'+esc(current||'No status shared yet.')+'</p><button class=primary id=send>@Radio Send ping</button>')+'<small>Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></small>')
 $('#focusCity').onclick=()=>{dlg.close();focusCity(i)}
 if(i===me){
  $('#act').onclick=activities;function choose(value){if(save('status'+i,value)!==false)dlg.close()}
  all('[data-mood]').forEach(b=>b.onclick=()=>choose(moods[b.dataset.mood]))
  if(current)$('#clearMood').onclick=()=>choose('')
  $('#geo').onclick=locationUI
 }else $('#send').onclick=()=>{dlg.close();$('#ping').click()}
}
$('#loc').onclick=locationUI
$('#settings').onclick=$('#mode').onclick=()=>{
if(access)return syncSettings()
modal('Orbit settings','<p>This is a local preview. Open your private Kashmir or Tarlac link to sync across devices. Preview data stays in this browser.</p><div class=row>'+defaults.map((p,i)=>'<button class="'+(me===i?'primary':'soft')+'" data-id='+i+'>'+p.name+'</button>').join('')+'</div><button id=geo class=box>@MapPin Manage my location</button><button id=edit class=box>@SmilePlus Choose my mood</button><p>Location updates only when you confirm a reading. Reset your marker to remove the saved reading.</p>')
all('[data-id]').forEach(b=>b.onclick=()=>{sessionStorage.orbitSide=me=+b.dataset.id;cardsUI();dlg.close()});$('#geo').onclick=locationUI;$('#edit').onclick=()=>profile(me);motionOption()}
const prompts=['What ordinary part of today would you have shared with me?','Where would we go if we had two hours together?','What song feels like us right now?','What made you smile today?','What would we cook together tonight?','What do you want to wake up to tomorrow?','What is one little thing I do that you remember?']
function together(){
 const n=state['need'+(1-me)]
 const day=Math.floor(Date.now()/86400000), k='answer'+day+'-'
 const reply=state[k+me]?(state[k+(1-me)]?'Read both answers':'Waiting for a reply'):'Answer today’s question'
 const action=(id,icon,title,subtitle)=>'<button class=box id='+id+'><span class=itemIcon>'+icon+'</span><span>'+title+'<small>'+subtitle+'</small></span><span class=arrow>@ChevronRight</span></button>'
 modal('Together','<button class=feature id=q><span class=row>@MessageCircleHeart Today’s question</span><strong>'+prompts[day%7]+'</strong><small>'+reply+' →</small></button><div class=blockTitle>Shared space</div>'+
 (haveStory()?action('storyEntry','@Cake','Our story',party>=0?'Birthday today · Open the vault':'Birthdays, timeline and surprises'):'')+
 action('just','@Heart','Just for us',n?.until>Date.now()?partner()+' · '+needs[n.n]:inboxBadge()?'New from '+partner():'Touch, check-ins, letters and voice notes')+
 action('photo','@Camera','Two worlds','Today’s photo challenge')+
 action('signals','@HeartPulse','Little signals','Heartbeat, goodnight and more')+
 action('jar','@Mail','Love jar','Leave a note or pick one')+
 action('plan','@CalendarDays','Our calendar','Plan a date or your next meeting')+
 action('games','@Gamepad2','Game night','Quizzes, drawing, date roulette and more')+
 action('post','@Send','Home screen','Postcards, handwriting and widget style')+
 action('draw','@PencilLine','Draw together','Open your shared canvas')+
 action('wish','@ListChecks','Our wishlist',(state.wishes||[]).filter(x=>!x.done).length+' plans left to try')+
 action('song','@Music','Listen & watch','Music, video and now playing')+
 action('note','@Camera','New memory','Save a photo or note'))
 $('#q').onclick=question;$('#draw').onclick=draw;$('#wish').onclick=wishlist;$('#note').onclick=addMoment;$('#song').onclick=mediaHub;$('#games').onclick=games;if($('#storyEntry'))$('#storyEntry').onclick=story;$('#just').onclick=inbox;$('#post').onclick=screens;$('#jar').onclick=loveJar;$('#plan').onclick=plans;$('#signals').onclick=signalsSheet;$('#photo').onclick=()=>daily()
}
$('#together').onclick=together
function music(){modal('Now playing','<p>Share a song title and artist.</p>'+people.map((p,i)=>'<div class=box>'+esc(p.name)+' · '+esc(state['song'+i]||'Nothing shared')+'</div>').join('')+'<input id=track maxlength=90 placeholder="Song and artist"><button id=post class=primary>Update my song</button>');$('#post').onclick=()=>{save('song'+me,$('#track').value.trim());music()}}
function question(){
let day=Math.floor(Date.now()/86400000),q=prompts[day%7],k='answer'+day+'-',a=state[k+me],b=state[k+(1-me)]
modal('Daily question','<div id=question data-day='+day+'>'+q+'</div>'+(a?'<div class=box>You · '+esc(a)+'</div>'+(b?'<div class=box>'+esc(people[1-me].name)+' · '+esc(b)+'</div>':'<p>Your answer is in. Both answers appear once you’ve each replied.</p>'):'<textarea maxlength=450 placeholder="Your answer"></textarea><button class=primary id=reply>Save answer</button>')+'<small>New question at midnight UTC. '+(access?'Both answers unlock after you reply.':'Preview answers are hidden in this view only.')+'</small>')
if(!a)$('#reply').onclick=()=>{let v=$('textarea').value.trim();if(v)save(k+me,v)}
}
function wishlist(){let w=state.wishes||[]
modal('Our wishlist','<select>'+['Movies','Food','Activities','Places'].map(x=>'<option>'+x+'</option>').join('')+'</select><input maxlength=100 id=idea placeholder="Something to do together"><button id=add class=primary>Add to wishlist</button>'+w.map((v,i)=>'<button class=box data-w='+i+'>'+(v.done?'@CircleCheck <s>':'@Circle <span>')+esc(v.text)+(v.done?'</s>':'</span>')+'</button>').join(''))
$('#add').onclick=()=>{let v=$('#idea').value.trim();if(v){save('wishes',[{text:$('select').value+' · '+v},...w]);wishlist()}}
all('[data-w]').forEach(b=>b.onclick=()=>{let v=w[b.dataset.w];v.done=!v.done;save('wishes',w);wishlist()})}
function paint(lines=state.lines||[]){let c=$('#pad'),g=c.getContext('2d');g.clearRect(0,0,720,720);for(let [i,...pts] of lines){g.strokeStyle=i?'#ff96c8':'#89caff';g.lineWidth=6;g.lineCap=g.lineJoin='round';g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.stroke()}}
function draw(){modal('Draw together','<canvas width=720 height=720 id=pad></canvas><div class=row><button id=undo class=soft>@Undo Undo</button><button id=keep class=soft>@Heart Save sketch</button></div>')
let c=$('#pad'),stroke;paint()
function point(e){let r=c.getBoundingClientRect();stroke.push([Math.round((e.clientX-r.left)*720/r.width),Math.round((e.clientY-r.top)*720/r.height)]);paint([...(state.lines||[]),stroke])}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);stroke=[me];point(e);point(e)};c.onpointermove=e=>{if(stroke)point(e)};c.onlostpointercapture=()=>{if(stroke)save('lines',[...(state.lines||[]),stroke]);stroke=null}
$('#undo').onclick=()=>save('lines',(state.lines||[]).slice(0,-1));$('#keep').onclick=()=>record('Our sketch',c.toDataURL('image/jpeg',.8))}
function record(note,img){let p=people[me];if(save('moments',[{name:p.name,city:{lat:p.lat,lon:p.lon,name:p.name},note,img,date:Date.now()},...(state.moments||[])])!==false)memories()}
function addMoment(){modal('New memory','<textarea maxlength=600 placeholder="A little moment from today…"></textarea><input id=photo type=file accept="image/*"><p id=error></p><button id=keep class=primary>Save memory</button>')
$('#keep').onclick=async()=>{let f=$('#photo').files[0],s=$('textarea').value.trim(),img=''
if(!f&&!s){$('#error').textContent='Write a note or choose a photo.';return}
try{if(f){let i=await createImageBitmap(f),c=document.createElement('canvas'),scale=min(1,800/max(i.width,i.height));c.width=i.width*scale;c.height=i.height*scale;c.getContext('2d').drawImage(i,0,0,c.width,c.height);img=c.toDataURL('image/jpeg',.75)}record(s,img)}catch{$('#error').textContent='Could not load this photo.'}}}
function memories(){let items=state.moments||[]
const date=new Date(),past=items.filter(m=>{const d=new Date(m.date);return d.getMonth()===date.getMonth()&&d.getDate()===date.getDate()&&d.getFullYear()<date.getFullYear()})
modal('Memories','<button id=new class=primary>@Plus Add a memory</button><div class=tiles><button id=constellation>@Stars Our stars</button><button id=mapMem>@Map Memory map</button><button id=movie>@Clapperboard One second</button><button id=booth>@Camera Photo booth</button><button id=page>@BookHeart Make a page</button><button id=album>@Images Photo diary</button><button id=caps>@Lock Time capsules</button><button id=year>@Sparkles Our year</button><button id=sketch>@PenLine Sketch</button></div>'+(past.length?'<div class=blockTitle>On this day</div>'+past.map(m=>'<div class=box>'+esc(m.note)+(m.img?'<img src="'+esc(m.img)+'">':'')+'</div>').join(''):'')+'<div class=blockTitle>Our scrapbook</div>'+(items.length?items.map((v,i)=>'<div class=box><div class="row between"><small>'+esc(v.name)+' · '+new Date(v.date).toLocaleDateString()+'</small><button title="Remove" data-r='+i+'>@Trash2</button></div>'+(v.img?'<img alt="Memory" src="'+esc(v.img)+'">':'')+'<div class=memory>'+esc(v.note)+'</div></div>').join(''):'<p>Your shared photos, sketches and notes will appear here.</p>'))
$('#constellation').onclick=()=>memorySky();$('#mapMem').onclick=()=>memorySky(true);$('#movie').onclick=reel;$('#booth').onclick=booth;$('#page').onclick=()=>stationery(true);$('#album').onclick=archive;$('#caps').onclick=()=>capsule();$('#year').onclick=celebrate;$('#sketch').onclick=draw;$('#new').onclick=addMoment;all('[data-r]').forEach(b=>b.onclick=()=>{if(confirm('Remove this memory?')){save('moments',items.filter((_,i)=>i!==+b.dataset.r));memories()}})}
$('#mem').onclick=memories

document.addEventListener('visibilitychange',()=>{if(!document.hidden){cardsUI();people.forEach(forecast)}})


