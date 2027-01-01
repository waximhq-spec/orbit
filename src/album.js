function shootingStar(){
 if(!canMove()||document.hidden)return
 const s=document.createElement('i')
 s.className='pingStar'
 s.style.top=4+Math.random()*17+'%'
 document.body.append(s)
 s.animate([{transform:'translateX(-10vw) rotate(21deg)',opacity:0},{opacity:1,offset:.32},{transform:'translate(98vw,41vw) rotate(21deg)',opacity:0}],1100).finished.then(()=>s.remove())
}
function season(){
 const month=new Date().getMonth()
 const pick=localStorage.orbitSeason||'Automatic'
 document.body.dataset.season=pick==='Automatic'?['Frost','Bloom','Bloom','Bloom','Sunset','Sunset','Sunset','Sunset','Amber','Amber','Amber','Frost'][month]:pick
}
function looks(){
 sheet('Sky colors','<small>Choose a seasonal glow on this phone. Automatic follows the month.</small><div class=tiles>'+['Automatic','Original','Frost','Bloom','Sunset','Amber'].map(t=>'<button data-look="'+t+'" class="'+((localStorage.orbitSeason||'Automatic')===t?'chosen':'')+'">'+t+'</button>').join('')+'</div><button id=widgetTheme class=soft>Widget style</button>',syncSettings)
 all('[data-look]').forEach(b=>b.onclick=()=>{localStorage.orbitSeason=b.dataset.look;season();looks()})
 $('#widgetTheme').onclick=()=>window.orbitWidgets?window.orbitWidgets():info('Requires Orbit 1.8 on Android.')
}
season()
function memorySky(map=false){
 const memoriesList=(state.moments||[]).slice().reverse()
 const places=new Map()
 for(const m of memoriesList){
  const p=m.city||[...people,...defaults].find(c=>c.name===m.name)
  if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon))continue
  const key=p.lat+','+p.lon
  if(!places.has(key))places.set(key,{...p,entries:[]})
  places.get(key).entries.push(m)
 }
 const nodes=map?[...places.values()]:memoriesList.map(m=>({entries:[m],name:m.name}))
 sheet(map?'Memory map':'Our constellation','<div class=tiles><button id=switchSky>'+ (map?'@Stars Stars':'@Map Map')+'</button><button id=addSky>@Plus Add memory</button></div><div id=starMap class="'+(map?'earthMap':'')+'"><canvas width=800 height=500></canvas></div><small>'+(map?'Tap a city to see its memories. Older entries without a known city stay in Stars.':'Each star is one shared memory. Tap a star to revisit it.')+'</small><select id=whichStar aria-label="Choose a memory"></select><div id=starEntry></div>',memories)
 $('#switchSky').onclick=()=>memorySky(!map);$('#addSky').onclick=addMoment
 const c=$('#starMap canvas'),g=c.getContext('2d'),sel=$('#whichStar')
 if(map&&tex){
  const image=document.createElement('canvas');image.width=texWidth;image.height=texHeight
  image.getContext('2d').putImageData(new ImageData(tex[0],texWidth,texHeight),0,0)
  g.globalAlpha=.66;g.drawImage(image,0,0,800,500);g.globalAlpha=1
 }
 if(!nodes.length){sel.hidden=true;return}
 function select(i){
  sel.value=i
  all('#starMap button').forEach((b,n)=>b.classList.toggle('selected',n===i))
  $('#starEntry').innerHTML=nodes[i].entries.slice().reverse().map(m=>'<div class=box><small>'+esc(m.name)+' · '+new Date(m.date).toLocaleDateString()+'</small>'+(m.img?'<img loading=lazy alt="Memory" src="'+esc(m.img)+'">':'')+'<div class=memory>'+esc(m.note)+'</div></div>').join('')
 }
 g.strokeStyle='#a7cfff77';g.lineWidth=2;g.beginPath()
 nodes.forEach((node,i)=>{
  const x=map?(node.lon+180)/360:.08+.84*((i*.618+.43)%1)
  const y=map?(90-node.lat)/180:.14+.72*((i*.373+.19)%1)
  if(!map)g.lineTo(x*800,y*500)
  const label=node.name+' · '+(map?node.entries.length:new Date(node.entries[0].date).toLocaleDateString())
  const b=document.createElement('button');b.textContent=map?'●':'✦';b.title=label;b.setAttribute('aria-label',label)
  b.style.left=x*100+'%';b.style.top=y*100+'%';b.onclick=()=>select(i)
  c.after(b);sel.add(new Option(label,i))
 })
 g.stroke();sel.onchange=()=>select(+sel.value);select(nodes.length-1)
 roomChange=k=>{if(k==='moments')memorySky(map)}
}
function waitMedia(el,event){
 return new Promise((ok,bad)=>{
  const done=e=>{clearTimeout(timeout);el.removeEventListener(event,done);el.removeEventListener('error',done);e?.type===event?ok():bad(Error('Video unavailable'))}
  const timeout=setTimeout(done,9000)
  el.addEventListener(event,done);el.addEventListener('error',done)
 })
}
async function oneSecond(file){
 const video=document.createElement('video'),url=URL.createObjectURL(file)
 video.muted=true;video.playsInline=true;video.preload='auto'
 try{
  const ready=waitMedia(video,'loadeddata');video.src=url;await ready
  if(!(video.duration>=.96))throw Error('Too short')
  const strip=document.createElement('canvas');strip.width=1440;strip.height=576
  const g=strip.getContext('2d')
  for(let i=0;i<10;i++){
   const seek=waitMedia(video,'seeked');video.currentTime=i*.1+.02;await seek
   cover(g,video,i%5*288,i<5?0:288,288,288)
  }
  return strip.toDataURL('image/jpeg',.68)
 }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
}
function reel(){
 const day=photoDay(),key='clip'+day+'-'+me
 const keys=[...new Set([...rows.keys(),...Object.keys(state)])].filter(k=>/^clip\d+-[01]$/.test(k)&&state[k]!==null)
 const month=k=>new Date(+k.slice(4,-2)*DAYMS).toISOString().slice(0,7)
 const months=[...new Set([month(key),...keys.map(month)])].sort().reverse()
 sheet('One second a day','<canvas id=film width=288 height=288></canvas><strong id=filmDate>Our monthly movie</strong><select aria-label="Month" id=filmMonth>'+months.map(m=>'<option>'+m+'</option>').join('')+'</select><button id=playFilm class=soft>Play this month</button><small>Choose a video at least a second long. Preview the first second without sound. One clip each per Kashmir day.</small><input id=pickFilm type=file accept="video/*"><button class=primary id=sendFilm disabled>Share today’s second</button>',memories)
 const c=$('#film'),g=c.getContext('2d'),label=$('#filmDate'),send=$('#sendFilm'),pick=$('#pickFilm'),play=$('#playFilm')
 let img,run=0
 leaveRoom=()=>{run++}
 async function show(src,id){
  const im=new Image();im.src=src;await im.decode()
  for(let i=0;i<10;i++){
   if(id!==run||document.hidden)return
   g.drawImage(im,i%5*288,i<5?0:288,288,288,0,0,288,288)
   await new Promise(r=>setTimeout(r,100))
  }
 }
 pick.onchange=async()=>{
  if(!pick.files.length)return
  const id=++run;send.disabled=true;play.disabled=true;label.textContent='Making your preview…'
  try{
   img=await oneSecond(pick.files[0])
   if(run!==id)return
   label.textContent='Preview · just on your phone';await show(img,id);send.disabled=false
  }catch{label.textContent='Try a longer video or a different format.'}
  finally{play.disabled=false}
 }
 send.onclick=()=>{
  if(photoDay()!==day)return reel()
  if(keys.includes(key)&&!confirm('Replace your clip for today?'))return
  if(img&&save(key,{img,at:Date.now(),from:me})!==false){reel();info('Added to this month’s movie.')}
 }
 play.onclick=async()=>{
  const list=keys.filter(k=>month(k)===$('#filmMonth').value).sort()
  if(!list.length)return info('Add a clip to start your movie.')
  const id=++run;send.disabled=true
  try{
   for(const k of list){
    if(run!==id||document.hidden)return
    const data=state[k]||rows.get(k)?.val||(await request('orbit?k=eq.'+k))[0]?.val
    if(!data||run!==id)continue
    label.textContent=who(data.from)+' · '+localTime(data.at,me,true)
    await show(data.img,id)
   }
  }catch{if(id===run)info('Could not load this clip. Check your connection.')}
 }
 roomChange=k=>{if(k.startsWith('clip')&&!pick.files.length)reel()}
}

