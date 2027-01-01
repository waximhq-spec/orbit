function rps(i=0){
 const key='answer93'+photoDay()+'00'+i+'-',a=state[key+me],b=state[key+(1-me)],options=['✊ Rock','✋ Paper','✌ Scissors']
 let outcome=a&&b?['Draw','You won','They won'][(a.pick-b.pick+3)%3]:''
 sheet('Rock, paper, scissors','<small>Round '+(i+1)+' of 10 today</small>'+(a?'<div class=feature><strong>'+options[a.pick]+'</strong>'+(b?'vs '+options[b.pick]+'<strong>'+outcome+'</strong>':'Waiting for '+partner())+'</div>':options.map((t,i)=>'<button class=box data-rps='+i+'>'+t+'</button>').join(''))+'<div class=row><button class=soft id=beforeR>Previous</button><button class=soft id=afterR>Next</button></div>',games)
 all('[data-rps]').forEach(b=>b.onclick=()=>{if(save(key+me,{pick:+b.dataset.rps})!==false)rps(i)})
 $('#beforeR').onclick=()=>rps((i+9)%10);$('#afterR').onclick=()=>rps((i+1)%10)
 roomChange=k=>{if(k.startsWith(key))rps(i)}
}
const datesForTwo=['Make the same snack and eat it on a call','Take a walk and trade three photos','Draw portraits of each other in two minutes','Play a song from your childhood','Pick a film from your wishlist','Choose an old photo and tell its story','Teach each other five words','Plan the first hour of your next visit','Trade a voice note about your favorite memory','Watch the moon together','Play three rounds of Know me?','Make a two-photo strip from today']
function roulette(){
 const d=state.datepick
 sheet('Date roulette','<div id=roulette class=feature><span>✦</span><strong>'+esc(d?.text||'What shall we do tonight?')+'</strong><small>One shared pick on both phones</small></div><button class=primary id=spin>Spin for us</button><button id=scheduleDate class=soft>Our calendar</button>',games)
 $('#scheduleDate').onclick=plans
 $('#spin').onclick=()=>{
  const pool=datesForTwo.filter(t=>t!==d?.text)
  if(save('datepick',{at:Date.now(),text:pool[Math.floor(Math.random()*pool.length)]})!==false)roulette()
 }
 if(d&&Date.now()-d.at<4500&&canMove())$('#roulette span').animate([{transform:'rotate(0)'},{transform:'rotate(720deg)'}],{duration:900,easing:'ease-out'})
 roomChange=k=>{if(k==='datepick')roulette()}
}
function inkPad(c,base,changed){
 const g=c.getContext('2d'),lines=[]
 let stroke
 function paint(){
  base(g)
  for(const path of lines){
   g.beginPath();g.lineWidth=5;g.lineCap=g.lineJoin='round';g.strokeStyle=path.color
   path.points.forEach(([x,y])=>g.lineTo(x,y));g.stroke()
  }
 }
 function point(e){
  if(!stroke||!e.isPrimary)return
  const r=c.getBoundingClientRect()
  stroke.points.push([(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]);paint()
 }
 c.onpointerdown=e=>{if(!e.isPrimary)return;c.setPointerCapture(e.pointerId);stroke={color:$('#inkColor')?.value||'#97d8ff',points:[]};lines.push(stroke);point(e);point(e)}
 c.onpointermove=point
 c.onlostpointercapture=()=>{stroke=null;changed?.()}
 $('#eraseLine').onclick=()=>{lines.pop();paint();changed?.()}
 paint()
 return {lines,paint}
}
function guessDraw(){
 const other=1-me,theirs=state['art'+other],mine=state['art'+me]
 const active=mine?.at>0&&(!theirs||mine.at>=theirs.at)?mine:theirs
 const draw=active&&active===mine
 const response=state['try'+(draw?other:me)],attempt=active&&response?.id===active.id?response.text:''
 const answer=active&&sessionStorage.getItem('art-'+active.id)
 sheet('Draw & guess',!active||active.at<Date.now()-3600000?'<p>Pick a secret word and draw it. Your partner can guess from their phone.</p><button class=primary id=startArt>Draw first</button>':
 '<small>'+(draw?'Draw this · '+esc(answer||'Choose a new word'):partner()+' is drawing')+'</small>'+(draw?'<canvas class=ink id=artPad width=480 height=420></canvas><button id=eraseLine class=soft>Undo stroke</button>':'<img id=theirArt alt="Waiting for the first stroke" src="'+esc(active.img)+'"><input id=attempt maxlength=40 placeholder="Your guess"><button class=primary id=tryArt>Guess</button>')+'<strong id=lastTry></strong><button class=soft id=startArt>New round · I’ll draw</button>',games)
 $('#startArt').onclick=()=>{
  const id=crypto.randomUUID(),words=['penguin','sunrise','moon','airplane','pizza','bicycle','umbrella','rainbow','boat','candle','camera','teapot','mountain','guitar','star','castle','watermelon','turtle','butterfly','train','ocean','cat']
  sessionStorage.setItem('art-'+id,words[Math.floor(Math.random()*words.length)])
  if(save('art'+me,{id,at:Date.now(),img:''})!==false)guessDraw()
 }
 if(!$('#lastTry')){roomChange=k=>{if(k.startsWith('art'))guessDraw()};return}
 function showGuess(t){
  $('#lastTry').textContent=active.solved?'Correct ♥ '+active.solved:t?'Last guess · '+t:''
  if(draw&&answer&&t.toLowerCase()===answer&&!active.solved){
   save('art'+me,{...state['art'+me],solved:answer});guessDraw()
  }
 }
 if(draw){
  const pad=$('#artPad'),back=new Image()
  let timer
  const pen=inkPad(pad,g=>{g.fillStyle='#10142a';g.fillRect(0,0,480,420);if(back.naturalWidth)g.drawImage(back,0,0)},()=>{
   clearTimeout(timer);timer=setTimeout(()=>{if(state['art'+me]?.id===active.id)save('art'+me,{...state['art'+me],img:pad.toDataURL('image/jpeg',.78)})},200)
  })
  if(active.img){back.onload=pen.paint;back.src=active.img}
 }else $('#tryArt').onclick=()=>{
  const text=$('#attempt').value.trim()
  if(text&&save('try'+me,{text,id:active.id})!==false){showGuess(text);$('#attempt').value=''}
 }
 roomChange=k=>{
  if(k==='art'+other){
   const art=state[k]
   if(art?.id!==active.id||art.solved!==active.solved)return guessDraw()
   if($('#theirArt'))$('#theirArt').src=art.img
  }
  if(k==='try'+other&&state[k]?.id===active.id)showGuess(state[k].text)
 }
 showGuess(attempt)
}
function screens(){
 sheet('Home screen',actionRow('photoCard','@Camera','Photo postcard','Send a photo and caption')+actionRow('hand','@PenLine','Handwritten note','Draw on a sticky note')+actionRow('widgetLook','@Palette','Widget style','Sky blue, blush or midnight')+'<small>Add the Orbit photo widget from your Android home screen. Only send things you’re comfortable showing on a lock screen.</small>')
 $('#photoCard').onclick=postcard
 $('#hand').onclick=()=>stationery(false)
 $('#widgetLook').onclick=()=>window.orbitWidgets?window.orbitWidgets():info('Open this on Android with Orbit 1.8.')
}
function stationery(page){
 sheet(page?'Scrapbook page':'Handwritten note',(page?'<label>Add a photo<input type=file accept="image/*" id=paperPhoto></label>':'')+'<canvas id=paper class=ink width=480 height=480></canvas><div class=row><select id=inkColor aria-label="Ink"><option value="#213253">Navy</option><option value="#953766">Berry</option><option value="#ffffff">White</option></select><button id=eraseLine class=soft>Undo</button></div><div class=row><select id=pageColor aria-label="Paper"><option value="#c5e7ff">Sky</option><option value="#fcd7df">Rose</option><option value="#ffe8bb">Honey</option></select><select id=sticker aria-label="Sticker"><option>♥</option><option>☀</option><option>✦</option><option>☾</option><option value="">None</option></select></div><input maxlength=65 id=caption placeholder="Caption (optional)"><button id=sendPaper class=primary>'+(page?'Save shared page':'Send to their widget')+'</button>',page?memories:screens)
 const c=$('#paper')
 let photo
 const pen=inkPad(c,g=>{
  g.fillStyle=$('#pageColor').value;g.fillRect(0,0,480,480)
  if(photo)cover(g,photo,20,20,440,254)
  g.fillStyle='#9a416b';g.font='42px sans-serif';g.fillText($('#sticker').value,411,432)
 })
 $('#pageColor').onchange=$('#sticker').onchange=pen.paint
 if(page)$('#paperPhoto').onchange=async e=>{
  try{photo=await createImageBitmap(e.target.files[0]);if(c.isConnected)pen.paint()}catch{info('Choose a different photo.')}
 }
 $('#sendPaper').onclick=()=>{
  const text=$('#caption').value.trim(),img=c.toDataURL('image/jpeg',.86)
  if(!photo&&!pen.lines.length&&!text)return info('Draw or add a few words first.')
  if(page)return record(text,img)
  if(save('postcard'+me,{text,img,at:Date.now()})!==false){dlg.close();msg('Note sent')}
 }
}
function cover(g,image,x,y,w,h){
 const iw=image.videoWidth||image.width,ih=image.videoHeight||image.height
 const factor=Math.max(w/iw,h/ih),sw=w/factor,sh=h/factor
 g.drawImage(image,(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h)
}
function booth(){
 const shots=[0,1].map(i=>state['daily'+photoDay()+'-'+i]?.img)
 sheet('Photo booth','<p>Pair today’s two photos or choose others for a keepsake.</p><div class=pair>'+people.map((p,i)=>'<label>'+esc(p.name)+'<input type=file accept="image/*" data-shot='+i+'></label>').join('')+'</div><canvas id=strip width=520 height=740></canvas><input id=stripText maxlength=36 placeholder="Caption"><button class=primary id=saveStrip>Save photo strip</button>',memories)
 const c=$('#strip'),g=c.getContext('2d')
 async function paint(){
  g.fillStyle='#ebf5ff';g.fillRect(0,0,520,740)
  g.fillStyle='#1b2542';g.font='24px sans-serif';g.textAlign='center'
  g.fillText($('#stripText').value||'Orbit   ♥   '+new Date().toLocaleDateString(),260,710,465)
  for(let i=0;i<2;i++){
   const y=20+i*328
   if(shots[i]){const im=new Image();im.src=shots[i];await im.decode();cover(g,im,20,y,480,314)}
   else g.fillText(people[i].name,260,y+150)
  }
 }
 all('[data-shot]').forEach(el=>el.onchange=async()=>{try{shots[el.dataset.shot]=await shrink(el.files[0],800);await paint()}catch{info('Try a different photo.')}})
 $('#stripText').oninput=paint
 $('#saveStrip').onclick=async()=>{if(!shots.every(Boolean))return info('Choose both pictures.');await paint();record($('#stripText').value||'Photo booth',c.toDataURL('image/jpeg',.82))}
 paint()
}

