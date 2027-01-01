
const DAYMS=86400000, today=()=>Math.floor(Date.now()/DAYMS)
const partner=()=>esc(people[1-me].name)
const who=i=>i===me?'You':esc(people[i].name)
const actionRow=(id,icon,title,detail='')=>`<button id="${id}" class=box><span class=itemIcon>${icon}</span><span>${title}<small>${detail}</small></span><span class=arrow>@ChevronRight</span></button>`
function sheet(title,body,back=together){
 modal(title,body)
 dlg.classList.add('nested')
 $('#back').onclick=back
}
function info(t){
 let p=$('#feedback')
 if(!p){p=document.createElement('p');p.id='feedback';p.setAttribute('role','status');content.append(p)}
 p.textContent=t;p.scrollIntoView({block:'nearest'})
}
function localTime(ms,i,day=false){
 return new Date(ms).toLocaleString('en-US',{timeZone:people[i].tz,...(day?{month:'short',day:'numeric'}:{}),hour:'numeric',minute:'2-digit'})
}
function bothTimes(ms){return people.map((p,i)=>esc(p.name)+' · '+localTime(ms,i,true)).join('<br>')}
function countdown(t){const m=Math.max(0,Math.ceil((t-Date.now())/60000));return Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h '+m%60+'m'}
function items(prefix){return Object.keys(state).filter(k=>k.startsWith(prefix)&&state[k]).map(k=>({...state[k],key:k})).sort((a,b)=>b.at-a.at)}
function solar(now=new Date()){
 const alt=(la,lo)=>Math.sin(SunCalc.getPosition(now,la,lo).altitude)
 const x=alt(0,90),y=alt(90,0),z=alt(0,0)
 return project({lat:Math.asin(y)/D,lon:Math.atan2(x,z)/D})
}
function festival(){
 if(!state.anniversary)return false
 const date=new Date(Date.now()+19800000).toISOString().slice(0,10)
 return date.slice(5)===state.anniversary.slice(5)&&date>state.anniversary
}
function sky(i){
 const p=people[i],w=weather[keyFor(p)],date=new Date(),moon=SunCalc.getMoonIllumination(date)
 const phase=Math.round(moon.phase*8)%8,night=SunCalc.getPosition(date,p.lat,p.lon).altitude<0
 const code=w?.[2],kind=code>=71&&code<80||code===85||code===86?'snow':code>=50?'rain':code>0?'clouds':'clear'
 const bits=kind==='clear'?'':Array.from({length:kind==='clouds'?4:24},(_,n)=>`<b style="left:${(n*41)%98}%;top:${(n*37)%90}%;animation-delay:-${n*.29}s">${kind==='clouds'?'☁':kind==='snow'?'❄':'╱'}</b>`).join('')
 return `<div class="sky ${night?'night':''} ${kind}"><em>${night?Array.from('🌑🌒🌓🌔🌕🌖🌗🌘')[phase]:'☀'}</em>${bits}<strong>${esc(w?.[0]||localTime(Date.now(),i))}</strong></div><small>${['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][phase]} · ${Math.round(moon.fraction*100)}% lit</small>`
}
let partnerHere=false
function showPresence(){
 const was=partnerHere
 partnerHere=!!(live&&!document.hidden&&channel&&Object.values(channel.presenceState()).flat().some(o=>o.person===1-me))
 world.classList.toggle('joined',partnerHere)
 if(was!==partnerHere){
  cardsUI()
  if(partnerHere&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(let i=0;i<3;i++){
    const star=document.createElement('span');star.className='meteor'
    star.style.cssText='left:'+(14+i*28)+'%;top:'+(9+i*7)+'%;animation-delay:'+i*.4+'s'
    $('main').append(star);setTimeout(()=>star.remove(),3000)
   }
  }
 }
}
function visibility(){
 if(live&&channel){
  if(document.hidden||localStorage.orbitHidden==='1')channel.untrack()
  else channel.track({person:me})
 }
 showPresence()
}
document.addEventListener('visibilitychange',visibility)
const acts=['💼 Working','📚 Studying','🍜 Eating','🎮 Gaming','💤 Sleeping','🚌 Travelling','🎧 Music','💭 Missing you','☕ Resting','🏃 Exercise','🛍️ Out','📞 Free to talk']
function activity(i){const a=state['activity'+i];return a&&Date.now()<a.until?esc(a.text):''}
function activities(){
 sheet('Right now','<p>Choose an activity to share for four hours.</p><div class=moods>'+acts.map((a,i)=>`<button data-act=${i} aria-pressed="${activity(me)===a}"><span>${a.split(' ')[0]}</span>${a.slice(a.indexOf(' ')+1)}</button>`).join('')+'</div><button class=soft id=clearAct>Clear activity</button>',()=>profile(me))
 all('[data-act]').forEach(b=>b.onclick=()=>{if(save('activity'+me,{text:acts[b.dataset.act],until:Date.now()+14400000})!==false)dlg.close()})
 $('#clearAct').onclick=()=>{save('activity'+me,null);dlg.close()}
}
const signals={heart:['💗','Heartbeat',[90,95,150,525,90,95,150]],think:['💭','Thinking of you',[110,80,110]],love:['💜','I love you',[100,90,100,90,320]],miss:['🌌','I miss you',[350,160,350]],night:['🌙','Goodnight',[300,180,150,180,80]]}
function signalsSheet(){
 sheet('Little signals','<p>Send a vibration to '+partner()+'. Hold Send ping on the globe for a heartbeat.</p>'+Object.entries(signals).map(([k,[i,t]])=>actionRow(k,i,t)).join(''))
 for(const k of Object.keys(signals))$('#'+k).onclick=()=>sendSignal(k)
}
function sendSignal(type){
 if(save('signal'+me,{type,at:Date.now()})===false)return
 if(dlg.open)dlg.close()
 signalEffect(type,false)
}
function signalEffect(type,received){
 if(!Object.hasOwn(signals,type))return
 const [icon,label,pattern]=signals[type]
 if(received){
  if(window.orbitSignal)window.orbitSignal(type,rows.get('signal'+(1-me))?.rev)
  else if(!window.orbitNative)navigator.vibrate?.(pattern)
 }
 const pop=document.createElement('div');pop.className='floatingHeart';pop.textContent=type==='think'?'💗':icon;world.append(pop);setTimeout(()=>pop.remove(),2200)
 msg(icon+' '+label+(received?' from ':' to ')+people[1-me].name)
}
let pressTimer,held=false
const sendButton=$('#ping')
sendButton.onpointerdown=e=>{if(!e.isPrimary)return;held=false;pressTimer=setTimeout(()=>{held=true;sendSignal('heart')},650)}
for(const ev of ['pointerup','pointercancel','pointerleave'])sendButton.addEventListener(ev,()=>clearTimeout(pressTimer))
sendButton.oncontextmenu=e=>e.preventDefault()
sendButton.addEventListener('click',e=>{if(held){held=false;e.stopImmediatePropagation()}},true)
function loveJar(){
 const notes=items('jar:').filter(x=>!x.key.endsWith(':'+me))
 sheet('Love jar',`<div id=jarNote class=feature><strong>${notes.length?'A note from '+partner():'The jar is waiting'}</strong><small>${notes.length} notes for you</small></div><button id=drawNote class=soft ${notes.length?'':'disabled'}>@Shuffle Pick a random note</button><textarea id=jarText maxlength=500 placeholder="Something for them to find later…"></textarea><button id=dropNote class=primary>Leave a note for ${partner()}</button>`)
 let last=-1
 $('#drawNote').onclick=()=>{last=(last+1+Math.floor(Math.random()*Math.max(1,notes.length-(last>=0?1:0))))%notes.length;$('#jarNote').textContent=notes[last].text}
 $('#dropNote').onclick=()=>{const text=$('#jarText').value.trim();if(text&&save('jar:'+crypto.randomUUID()+':'+me,{text,at:Date.now()})!==false){$('#jarText').value='';info('Note added to their jar.')}}
}
async function shrink(f,limit=800){
 if(!f)return ''
 const image=await createImageBitmap(f),c=document.createElement('canvas'),ratio=Math.min(1,limit/Math.max(image.width,image.height))
 c.width=image.width*ratio;c.height=image.height*ratio;c.getContext('2d').drawImage(image,0,0,c.width,c.height);image.close()
 return c.toDataURL('image/jpeg',.72)
}
function photoDay(){return Math.floor((Date.now()+19800000)/DAYMS)}
function promptTime(day){return day*DAYMS+((day*7919+73)%600)*60000+16200000}
function photoPair(day){
 return '<div class=pair>'+people.map((p,i)=>{
 const shot=state['daily'+day+'-'+i]
 return `<div>${shot?'<img alt="Daily photo" src="'+esc(shot.img)+'">':'<div class=blank>@Camera</div>'}<small>${esc(p.name)}${shot?' · '+localTime(shot.at,i):''}</small></div>`
 }).join('')+'</div>'
}
function daily(back=together){
 const d=photoDay(),time=promptTime(d)
 sheet('Two worlds',`<div class=feature><span>Today’s photo challenge</span><strong>${['Something blue','Your view right now','A small comfort','Something that made you smile','Light and shadows','Your favorite corner','A tiny detail'][d%7]}</strong><small>${bothTimes(time)}</small></div><div id=pairToday>${photoPair(d)}</div><label class=soft>Take or choose today’s photo<input type=file id=dailyFile accept="image/*"></label><button class=primary id=sharePhoto>Share my photo</button><small>One picture per person each day. Sharing again replaces yours. Resets at midnight in Kashmir.</small>`,back)
 $('#sharePhoto').onclick=async()=>{
  const f=$('#dailyFile').files[0];if(!f)return info('Choose a picture first.')
  try{const img=await shrink(f,640);if(dlg.open&&$('#sharePhoto')&&save('daily'+d+'-'+me,{img,at:Date.now()})!==false)daily(back)}catch{info('Try another image.')}
 }
}
function postcard(){
 sheet('Send to their screen','<p>A short note for their lock screen and an optional photo for their Orbit widget. Share only what you want visible on their device.</p><textarea id=pcText maxlength=120 placeholder="A note for your person"></textarea><input type=file id=pcFile accept="image/*"><button class=primary id=pcSend>Send to '+partner()+'</button><div id=lastCard></div>')
 function received(){const a=state['postcard'+(1-me)];if(a)$('#lastCard').innerHTML='<small>Latest from '+partner()+'</small><p>'+esc(a.text)+'</p>'+(a.img?'<img src="'+esc(a.img)+'" alt="Postcard">':'')}
 received()
 $('#pcSend').onclick=async()=>{
  const text=$('#pcText').value.trim(),f=$('#pcFile').files[0];if(!text&&!f)return info('Write a note or choose a photo.')
  try{const img=await shrink(f,480);if($('#pcSend')&&save('postcard'+me,{text,img,at:Date.now()})!==false){dlg.close();msg('Postcard sent')}}catch{info('Choose a different image.')}
 }
}


function plans(){
 const events=items('plan:').sort((a,b)=>a.at-b.at)
 sheet('Our calendar','<input id=planName maxlength=80 placeholder="Movie night, dinner, a visit…"><select id=planType><option>Virtual date</option><option>Meeting in person</option><option>Other</option></select><label>Time in '+esc(people[me].name)+'<input type=datetime-local id=planWhen></label><button class=primary id=addPlan>@Plus Add to calendar</button>'+events.map((x,i)=>`<div class=box><div class="row between"><strong>${esc(x.name)}</strong><button data-remove=${i} aria-label="Delete event">@Trash2</button></div><small>${esc(x.kind)} · ${x.at>Date.now()?countdown(x.at):'Past'}<br>${bothTimes(x.at)}</small></div>`).join(''))
 $('#addPlan').onclick=()=>{
  const name=$('#planName').value.trim(),kind=$('#planType').value,at=Date.parse($('#planWhen').value+(me?'+08:00':'+05:30'))
  if(!name||!(at>Date.now()))return info('Choose a name and a future time.')
  if(save('plan:'+crypto.randomUUID(),{name,kind,at})!==false)plans()
 }
 all('[data-remove]').forEach(b=>b.onclick=()=>{if(confirm('Remove this event for both of you?')){save(events[b.dataset.remove].key,null);plans()}})
}
function games(){
 sheet('Game night',actionRow('tic','@Grid3X3','Tic-tac-toe','Take turns on the same board')+actionRow('rather','@Shuffle','Would you rather?','Compare your picks')+actionRow('know','@Heart','How well do you know me?','Guess each other’s favorites')+actionRow('pet','@PawPrint','Our little pet','Feed, play and rest together'))
 $('#tic').onclick=board;$('#rather').onclick=()=>quiz(false);$('#know').onclick=()=>quiz(true);$('#pet').onclick=pet
}
function board(){
 const moves=state.board?.moves||[],squares=Array(9).fill('')
 moves.forEach((x,i)=>squares[x]=i%2?'O':'X')
 const line=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].find(([a,b,c])=>squares[a]&&squares[a]===squares[b]&&squares[a]===squares[c])
 const turn=moves.length%2,done=line||moves.length===9
 sheet('Tic-tac-toe','<p>'+ (line?(turn!==me?'You won!':partner()+' won!'):done?'A draw':turn===me?'Your turn · '+(me?'O':'X'):'Waiting for '+partner())+'</p><div id=board>'+squares.map((s,i)=>`<button data-cell=${i} aria-label="Square ${i+1}" class="${line?.includes(i)?'won':''}" ${done||turn!==me||s?'disabled':''}>${s}</button>`).join('')+'</div><button class=soft id=restart>New round</button>',games)
 all('[data-cell]').forEach(b=>b.onclick=()=>{if(save('board',{moves:moves.concat(+b.dataset.cell)})!==false)board()})
 $('#restart').onclick=()=>{if(done||confirm('Restart the shared board?')){save('board',{moves:[]});board()}}
}
const choices=[['Mountains','Ocean'],['Sunrise','Sunset'],['Cook together','Eat out'],['Road trip','Train ride'],['Surprise gift','Handwritten note'],['Rainy movie night','Midnight walk'],['Coffee','Tea'],['Stay up late','Wake up early'],['Dance','Sing'],['Sweet','Salty']]
function quiz(guess,i=0){
 const pair=choices[(i+today())%choices.length],key='answer'+(guess?'92':'91')+today()+i+'-',a=state[key+me],b=state[key+(1-me)]
 const options=pair.map((s,n)=>'<option value="'+n+'">'+s+'</option>').join('')
 let body=`<small>Round ${i+1} of ${choices.length} · new set daily</small><div class=feature><strong>${pair.join(' or ')}?</strong></div>`
 if(!a)body+='<label>My pick<select id=myPick>'+options+'</select></label>'+(guess?'<label>My guess for '+partner()+'<select id=guessPick>'+options+'</select></label>':'')+'<button id=choose class=primary>Lock in</button>'
 else body+='<div class=box>You · '+pair[a.pick]+'</div>'+(b?'<div class=box>'+partner()+' · '+pair[b.pick]+'</div><strong>'+(guess?(a.guess===b.pick?'You guessed right!':'You guessed '+pair[a.guess])+ ' · '+(b.guess===a.pick?'They got yours right':'They guessed '+pair[b.guess]):a.pick===b.pick?'A match ♡':'Different picks')+'</strong>':'<p>Waiting for '+partner()+' to answer this round.</p>')
 sheet(guess?'Know me?':'Would you rather?',body+'<div class=row><button class=soft id=prev>Previous</button><button class=soft id=next>Next</button></div>',games)
 content.dataset.round=key;content.dataset.quiz=guess?'yes':'no';content.dataset.index=i
 if(!a)$('#choose').onclick=()=>{if(save(key+me,{pick:+$('#myPick').value,guess:guess?+$('#guessPick').value:null})!==false)quiz(guess,i)}
 $('#prev').onclick=()=>quiz(guess,(i+9)%10);$('#next').onclick=()=>quiz(guess,(i+1)%10)
}
function pet(){
 const mine=state['care'+me]||{},p=[state.care0,state.care1].filter(Boolean),last=Math.max(...p.map(a=>a.at),0)
 const count=p.reduce((n,a)=>n+(a.count||0),0),recent=p.find(a=>a.at===last)
 const status=Date.now()-last>21600000?'Ready for a snack':recent?.act==='Nap'?'Fast asleep':recent?.act==='Feed'?'Full and cozy':'Happy and playful'
 sheet('Our little pet',`<div id=pet class=feature><span class=fox>🦊</span><strong>${esc(state.petname||'Nova')}</strong><span>${status}</span><small>Level ${1+Math.floor(count/10)} · ${count} moments of care</small></div><div class=row>${['Feed','Play','Nap'].map(a=>'<button class=soft data-care="'+a+'">'+a+'</button>').join('')}</div>${[0,1].map(i=>'<p>'+who(i)+' · '+esc(state['care'+i]?.act||'No visits yet')+'</p>').join('')}<button id=rename class=soft>Rename</button>`,games)
 all('[data-care]').forEach(b=>b.onclick=()=>{save('care'+me,{act:b.dataset.care,count:(mine.count||0)+1,at:Date.now()});pet()})
 $('#rename').onclick=()=>{sheet('Name your fox','<input id=foxName maxlength=22 placeholder="Nova"><button id=saveName class=primary>Save name</button>',pet);$('#saveName').onclick=()=>{const name=$('#foxName').value.trim();if(name){save('petname',name);pet()}}}
}
function mediaHub(){
 sheet('Listen & watch',actionRow('songs','@Music','Now playing','Share your current song')+actionRow('listen','@Headphones','Music room','Play audio together')+actionRow('watch','@Film','Movie night','Watch a video together'))
 $('#songs').onclick=music;$('#listen').onclick=()=>room('audio');$('#watch').onclick=()=>room('video')
}
function room(type){
 const data=state.media?.type===type?state.media:null
 sheet(type==='audio'?'Music room':'Movie night','<p>Use a direct HTTPS '+(type==='audio'?'audio':'video')+' file you can both access. Streaming service pages won’t play here.</p><div id=mediaRoom data-type="'+type+'"></div><input type=url id=mediaUrl placeholder="https://…"><button id=shareMedia class=soft>Share link</button>',mediaHub)
 $('#shareMedia').onclick=()=>{
  let url
  try{url=new URL($('#mediaUrl').value);if(url.protocol!=='https:'||url.username||url.password)throw Error()}catch{return info('Use a direct HTTPS link.')}
  save('media',{type,url:url.href,playing:false,at:Date.now(),pos:0});room(type)
 }
 if(!data)return
 $('#mediaRoom').innerHTML='<p>Shared from '+esc(new URL(data.url).hostname)+'</p><button id=joinMedia class=primary>Join playback</button>'
 $('#joinMedia').onclick=()=>{
  const container=$('#mediaRoom')
  container.innerHTML=`<${type} id=player controls playsinline></${type}><button class=soft id=syncPlay>Sync to partner</button>`
  const el=$('#player');let applying=false
  el.onerror=()=>info('This file could not play. Check access and format.')
  el.src=data.url
  function apply(){
   const s=state.media
   if(!s||s.url!==data.url)return room(type)
   applying=true
   if(el.readyState)el.currentTime=Math.min(el.duration||Infinity,s.pos+(s.playing?Math.max(0,Date.now()-s.at)/1000:0))
   if(s.playing)el.play().catch(()=>info('Tap play to allow playback on this device.'));else el.pause()
   setTimeout(()=>applying=false,400)
  }
  el.onloadedmetadata=apply;el.sync=apply;$('#syncPlay').onclick=apply
  const emit=()=>{if(!applying&&el.isConnected&&el.readyState&&!el.seeking)save('media',{type,url:data.url,pos:el.currentTime,at:Date.now(),playing:!el.paused})}
  el.onplay=el.onpause=el.onseeked=emit
  if(data.playing)el.play().catch(()=>{})
 }
}
function capsule(anniversary=false){
 const now=new Date(Date.now()+19800000),date=state.anniversary
 let next=date?Date.UTC(now.getUTCFullYear(),+date.slice(5,7)-1,+date.slice(8))-19800000:0
 if(next<=Date.now()&&date)next=Date.UTC(now.getUTCFullYear()+1,+date.slice(5,7)-1,+date.slice(8))-19800000
 if(anniversary&&!date)return
 const allLetters=items('capsule:').filter(l=>!!l.anniversary===anniversary)
 sheet(anniversary?'Anniversary letters':'Time capsules',`<p>${anniversary?'Write for your next anniversary, '+localTime(next,0,true)+'.':'Choose a date to unlock a letter at midnight in Kashmir.'}</p>${anniversary?'':'<input type=date id=openDate>'}<textarea id=letter maxlength=2800 placeholder="Dear you…"></textarea><button id=seal class=primary>Seal my letter</button><div id=capsules>${allLetters.map(l=>'<div class=box><small>'+who(l.from)+' · '+new Date(l.unlock+19800000).toISOString().slice(0,10)+'</small><div class=memory>'+(l.unlock<=Date.now()?esc(l.text):'🔒 Sealed')+'</div></div>').join('')}</div>`,anniversary?celebrate:memories)
 $('#seal').onclick=()=>{
  const unlock=anniversary?next:Date.parse($('#openDate').value+'T00:00:00+05:30'),text=$('#letter').value.trim()
  if(!text||!(unlock>Date.now()))return info('Write a letter and choose a future date.')
  if(save('capsule:'+crypto.randomUUID()+':'+me,{text,unlock,from:me,anniversary,at:Date.now()})!==false)capsule(anniversary)
 }
}
function archive(){
 const dates=[...new Set(Object.keys(state).filter(k=>/^daily\d+-[01]$/.test(k)&&state[k]).map(k=>Number(k.slice(5,-2))))].sort((a,b)=>b-a)
 sheet('Photo diary','<button id=todayPhoto class=primary>Today’s challenge</button>'+dates.map(day=>'<small>'+new Date(day*DAYMS).toLocaleDateString('en-US',{dateStyle:'medium',timeZone:'UTC'})+'</small>'+photoPair(day)).join(''),memories)
 $('#todayPhoto').onclick=()=>daily(archive)
}
function celebrate(){
 const now=Date.now(),then=new Date(now+19800000);then.setUTCFullYear(then.getUTCFullYear()-1)
 const from=then.getTime()-19800000,rec=(state.moments||[]).filter(m=>m.date>=from),photos=items('daily').filter(x=>x.at>=from)
 const slides=[...rec.map(m=>({...m,at:m.date})),...photos].sort((a,b)=>a.at-b.at)
 sheet('Our year',`<div class="feature gold"><span>${festival()?'Happy anniversary ♡':'Our last twelve months'}</span><strong>${rec.length} memories · ${photos.length} daily photos</strong><small>${items('jar:').filter(x=>x.at>=from).length} notes in the love jar</small></div><div id=recap></div><button id=letters class=box>@Mail Anniversary letters</button>`,memories)
 $('#letters').onclick=()=>capsule(true)
 if(!slides.length)return
 const panel=$('#recap');let n=0
 function slide(){
  if(!panel.isConnected||!dlg.open)return
  const m=slides[n++%slides.length]
  panel.innerHTML='<small>'+new Date(m.at).toLocaleDateString()+'</small>'+(m.img?'<img src="'+esc(m.img)+'" alt="Memory">':'')+'<p>'+esc(m.note)+'</p>'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&slides.length>1)setTimeout(slide,4500)
 }
 slide();panel.onclick=()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)slide()}
}
function onExtra(k){
 if(k==='signal'+(1-me)&&Date.now()-state[k]?.at<20000)signalEffect(state[k].type,true)
 if(!dlg.open)return
 if($('#board')&&k==='board')board()
 if($('#pet')&&(k.startsWith('care')||k==='petname'))pet()
 if($('#pairToday')&&k.startsWith('daily'))$('#pairToday').innerHTML=photoPair(photoDay())
 if($('#next')&&content.dataset.round&&k.startsWith(content.dataset.round))quiz(content.dataset.quiz==='yes',+content.dataset.index)
 if($('#mediaRoom')&&k==='media'){
  if($('#player')?.sync)$('#player').sync()
  else room($('#mediaRoom').dataset.type)
 }
 if($('#addPlan')&&k.startsWith('plan:')&&!$('#planName').value&&!$('#planWhen').value)plans()
}
function dailyTick(){
 const next=items('plan:').filter(x=>x.kind==='Meeting in person'&&x.at>Date.now()).at(-1)
 const el=$('#meeting')
 if(el)el.textContent=next?'Meet in '+countdown(next.at):''
 if(document.body.classList.contains('anniversary')!==festival()){
  document.body.classList.toggle('anniversary',festival());route()
  if(festival()&&tex&&!matchMedia('(prefers-reduced-motion: reduce)').matches){holdGlobe(1500);lon-=.72;let turn=0;const end=lon+.72;function rotate(){if(turn>=22){lon=end;render();return}lon=end-.72*(1-++turn/22)**2;render(true);flight=requestAnimationFrame(rotate)}flight=requestAnimationFrame(rotate)}
 }
}
setInterval(()=>{if(!document.hidden){render();dailyTick()}},60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();dailyTick()}})

