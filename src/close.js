// A sheet owns its listeners, streams and timers until it is replaced.
let leaveRoom=null,roomMessage=null,roomChange=null
function leaveSheet(){
 const stop=leaveRoom
 leaveRoom=roomMessage=roomChange=null
 stop?.()
}
dlg.addEventListener('close',leaveSheet)
function relay(kind,data){
 if(live)channel.send({type:'broadcast',event:'play',payload:{kind,side:me,data}})
}
function onRelay(p){if(dlg.open&&p?.side===1-me)roomMessage?.(p.kind,p.data)}
function touchTogether(){
 sheet('Touch together','<p>Open this on both phones. Hold anywhere on the sky and move your lights together.</p><div id=touchSky><i></i><i></i></div><strong id=touchHint role=status>Touch the sky</strong><small>Only your touch position on this pad is shared while you play.</small>')
 const pad=$('#touchSky'),dots=all('#touchSky i'),hint=$('#touchHint')
 let mine,other,hit=false,last=0,timeout
 function paint(){
  ;[mine,other].forEach((p,i)=>{
   dots[i].hidden=!p
   if(p){dots[i].style.left=100*p.x+'%';dots[i].style.top=100*p.y+'%'}
  })
  const near=mine&&other&&Math.hypot(mine.x-other.x,mine.y-other.y)<.115
  if(near&&!hit){if(window.orbitTouch)window.orbitTouch();else if(!window.orbitNative)navigator.vibrate?.(100)}
  hit=!!near;pad.classList.toggle('lit',hit)
  hint.textContent=!live?'Connect both phones to play':hit?'Together ♥':!mine?'Touch the sky':other?'Follow their light':'Waiting for their touch…'
 }
 function move(e){
  if(!e.isPrimary||!pad.hasPointerCapture(e.pointerId))return
  const r=pad.getBoundingClientRect()
  mine={x:max(0,min(1,(e.clientX-r.left)/r.width)),y:max(0,min(1,(e.clientY-r.top)/r.height))}
  if(Date.now()-last>145){relay('touch',mine);last=Date.now()}
  paint()
 }
 pad.onpointerdown=e=>{if(e.isPrimary){pad.setPointerCapture(e.pointerId);move(e)}}
 pad.onpointermove=move
 function release(){if(mine)relay('touch',null);mine=null;paint()}
 pad.onlostpointercapture=release
 roomMessage=(kind,p)=>{
  if(kind!=='touch')return
  other=p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?p:null;paint()
  clearTimeout(timeout);timeout=setTimeout(()=>{other=null;paint()},1800)
 }
 const beat=setInterval(()=>{if(document.hidden)release();else if(mine&&Date.now()-last>280)relay('touch',mine)},450)
 leaveRoom=()=>{release();clearInterval(beat);clearTimeout(timeout)}
 paint()
}
const needs=['A little reassurance','Some quiet time','Can we call?','I could use some comfort','Let’s talk later','I’m tired','I miss you','Just sending love']
function checkIn(){
 markRead('need')
 const mine=state['need'+me],other=state['need'+(1-me)]
 sheet('What I need','<div class=feature><small>'+partner()+' · Last four hours</small><strong>'+esc(other?.until>Date.now()?needs[other.n]:'No request right now')+'</strong></div><div class=tiles>'+needs.map((n,i)=>'<button data-need='+i+' class="'+(mine?.until>Date.now()&&mine.n===i?'chosen':'')+'">'+n+'</button>').join('')+'</div><small>Tap once to share in Orbit for four hours.</small><button class=soft id=clearNeed>Clear mine</button>')
 all('[data-need]').forEach(b=>b.onclick=()=>{if(save('need'+me,{n:+b.dataset.need,until:Date.now()+14400000})!==false)checkIn()})
 $('#clearNeed').onclick=()=>{save('need'+me,null);checkIn()}
 roomChange=k=>{if(k.startsWith('need'))checkIn()}
}
function mail(){
 markRead('letters')
 const letters=[...items('letter:').filter(l=>!l.chapter),...items('capsule:').filter(x=>x.morning)].sort((a,b)=>b.at-a.at)
 const list=letters.map((l,i)=>`<div class=box><small>${who(l.from)} · ${localTime(l.at,me,true)}</small><strong>${esc(l.label)}</strong>${l.unlock>Date.now()?'<small>Opens '+localTime(l.unlock,me,true)+'</small>':'<button class=soft data-read='+i+'>Read letter</button>'}</div>`).join('')
 sheet('Letters','<select id=occasion>'+['Open when you miss me','Open when you’re worried','Open when you can’t sleep','Open when you need a laugh','Open when you’re proud','Morning surprise','Goodnight'].map(x=>'<option>'+x+'</option>').join('')+'</select><textarea id=mailBody maxlength=2600 placeholder="A few words, just for you…"></textarea><small id=mailExplain></small><button id=postLetter class=primary>Leave a letter</button><div class=blockTitle>Our letters</div>'+(list||'<p>Your first letter will appear here.</p>'))
 const choice=$('#occasion')
 choice.onchange=()=>$('#mailExplain').textContent=choice.selectedIndex===5?'Unlocks at the next 7 am in '+people[1-me].name+'.':choice.selectedIndex===6?'Send a goodnight signal with your letter.':'Your partner chooses when to open it.'
 choice.onchange()
 $('#postLetter').onclick=()=>{
  const text=$('#mailBody').value.trim(),morning=choice.selectedIndex===5,at=Date.now()
  if(!text)return info('Write a few words first.')
  const offset=me?19800000:28800000
  const unlock=morning?(Math.floor((at+offset-25200000)/DAYMS)+1)*DAYMS+25200000-offset:0
  if(save((morning?'capsule:':'letter:')+crypto.randomUUID()+':'+me,{text,at,from:me,label:choice.value,unlock,morning})===false)return
  if(choice.selectedIndex===6)save('signal'+me,{type:'night',at})
  mail()
 }
 all('[data-read]').forEach(b=>b.onclick=()=>{
  const l=letters[b.dataset.read]
  sheet(l.label,'<div class="feature paper"><small>'+who(l.from)+' · '+localTime(l.at,me,true)+'</small><div class=memory>'+esc(l.text)+'</div></div><button class=soft id=fold>Fold letter</button>',mail)
  $('#fold').onclick=mail
 })
 roomChange=k=>{if((k.startsWith('letter:')||k.startsWith('capsule:'))&&!$('#mailBody').value)mail()}
}
function goodnight(){
 sheet('Goodnight','<div class="feature nightSky"><strong>☾</strong><span>'+partner()+' · '+localTime(Date.now(),1-me)+'</span><small>Leave a few words for tonight, or a surprise for morning.</small></div><button class=primary id=sleepPing>Send a goodnight signal</button><button class=soft id=nightNote>Write a goodnight letter</button><button class=soft id=dawnNote>Leave a morning surprise</button>')
 $('#sleepPing').onclick=()=>sendSignal('night')
 function write(i){mail();$('#occasion').selectedIndex=i;$('#occasion').onchange()}
 $('#nightNote').onclick=()=>write(6);$('#dawnNote').onclick=()=>write(5)
}
function asData(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)})}
function voices(gift=false){
 gift=gift===true
 sheet(gift?'Birthday voice letter':'Voice notes','<div class=feature><small id=length>Up to 30 seconds · preview before sending</small><button class=primary id=recordVoice>@Mic Record</button><div id=listenBack></div></div><div id=voiceList></div>',gift?birthdayVault:inbox)
 const btn=$('#recordVoice'),preview=$('#listenBack')
 let recorder,stream,timer,gone=false
 let limit=6,loadId=0
 async function list(){
  if(gift)return
  const id=++loadId
  let notes=items('voice:')
  if(access){
   try{
    const result=await request('orbit?k=like.voice:*&val=not.is.null&order=rev.desc&limit='+(limit+1))
    if(gone||id!==loadId)return
    notes=result.filter(r=>r.k.startsWith('voice:')&&r.val?.src).map(r=>({...r.val,key:r.k}))
   }catch{if(!gone)info('Could not load voice notes. Reopen to retry.');return}
  }
  markRead('audio')
  $('#voiceList').innerHTML=notes.slice(0,limit).map((v,i)=>'<div class=box><small>'+who(v.from)+' · '+localTime(v.at,me,true)+'</small><audio controls preload=none src="'+esc(v.src)+'"></audio>'+(v.from===me?'<button data-erase='+i+'>Remove</button>':'')+'</div>').join('')+(notes.length>limit?'<button class=soft id=older>Older notes</button>':'')
  if($('#older'))$('#older').onclick=()=>{limit+=6;list()}
  all('[data-erase]').forEach(b=>b.onclick=async()=>{if(confirm('Remove this voice note for both of you?')){save(notes[b.dataset.erase].key,null);await chain;if(!gone)list()}})
 }
 list()
 function stop(){
  clearInterval(timer)
  if(recorder?.state==='recording')recorder.stop()
  stream?.getTracks().forEach(t=>t.stop())
 }
 function pause(){if(document.hidden)stop()}
 document.addEventListener('visibilitychange',pause)
 leaveRoom=()=>{gone=true;stop();document.removeEventListener('visibilitychange',pause)}
 roomChange=k=>{if(k.startsWith('voice:'))list()}
 btn.onclick=async()=>{
  if(recorder?.state==='recording'){stop();return}
  btn.disabled=true
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(gone||document.hidden)return stop()
   const parts=[]
   recorder=new MediaRecorder(stream,{audioBitsPerSecond:32000})
   recorder.ondataavailable=e=>parts.push(e.data)
   recorder.onstop=async()=>{
    if(gone)return
    const blob=new Blob(parts,{type:recorder.mimeType})
    btn.textContent='Record again'
    if(!blob.size||blob.size>580000)return info('Try a shorter voice note.')
    const src=await asData(blob)
    if(gone)return
    preview.innerHTML='<audio controls src="'+esc(src)+'"></audio><button class=soft id=sendVoice>Send voice note</button>'
    if(gift)$('#sendVoice').textContent='Save in birthday vault'
    $('#sendVoice').onclick=async()=>{
     if(gift){
      const btn=$('#sendVoice');btn.disabled=true
      try{await sealGift('Voice letter','',src);if(!gone)birthdayVault()}
      catch(e){btn.disabled=false;if(!gone)info(e.message)}
      return
     }
     const key='voice:'+crypto.randomUUID()+':'+me
     if(save(key,{src,at:Date.now(),from:me})===false)return
     $('#sendVoice').disabled=true
     await chain
     if(!gone&&state[key])voices()
     else if(!gone&&$('#sendVoice'))$('#sendVoice').disabled=false
    }
   }
   preview.replaceChildren();recorder.start();btn.textContent='Stop recording'
   const start=Date.now()
   timer=setInterval(()=>{const sec=Math.floor((Date.now()-start)/1000);$('#length').textContent=sec+' / 30 seconds';if(sec>=30)stop()},250)
  }catch{stop();if(!gone)info('Allow microphone access and use Orbit 1.8 or newer.')}
  finally{btn.disabled=false}
 }
}
function unread(type){
 const seen=Number(localStorage['orbitSeen'+me+type]||0)
 for(const [k,row] of rows){
  if(!k.endsWith(1-me)||row.rev<=seen||row.val===null)continue
  if(type==='letters'&&!row.val?.chapter&&(k.startsWith('letter:')||row.val?.morning))return true
  if(type==='audio'&&k.startsWith('voice:'))return true
  if(type==='need'&&k.startsWith('need')&&row.val?.until>Date.now())return true
 }
 return false
}
function inboxBadge(){
 const fresh=['audio','letters','need'].some(unread)
 $('#together').classList.toggle('fresh',fresh)
 return fresh
}
function markRead(type){
 let rev=0
 for(const [key,r] of rows)if(key.endsWith(1-me)&&(type==='letters'?(key.startsWith('letter:')||r.val?.morning):key.startsWith(type==='audio'?'voice:':'need')))rev=Math.max(rev,r.rev)
 localStorage['orbitSeen'+me+type]=rev
 inboxBadge()
}
function inbox(){
 sheet('Just for us',actionRow('touch','@Fingerprint','Touch together','Meet on the same patch of sky')+actionRow('checkin','@Heart','What I need',unread('need')?'New check-in':'Share a quick check-in')+actionRow('mailbox','@Mail','Open when…',unread('letters')?'New letter for you':'Letters and morning surprises')+actionRow('voice','@Mic','Voice notes',unread('audio')?'New voice note':'Record and listen')+actionRow('nightMode','@Moon','Goodnight','Tonight and tomorrow morning'))
 roomChange=k=>{if(/^(letter:|capsule:|need|voice:)/.test(k))inbox()}
 for(const [id,fn] of Object.entries({touch:touchTogether,checkin:checkIn,mailbox:mail,voice:voices,nightMode:goodnight}))$('#'+id).onclick=fn
}

