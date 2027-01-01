// Use the existing server-enforced time capsule policy for every part, including media.
const vaultPrefix='capsule:b17bda70-',partPrefix='capsule:b17bda71-'
const vaultId=prefix=>prefix+crypto.randomUUID().slice(9)+':'+me
function birthdayVault(){
 const b=birthday(1-me)
 const entries=items(vaultPrefix)
 const received=entries.filter(e=>e.from!==me&&e.unlock<=Date.now())
 const sent=entries.filter(e=>e.from===me)
 sheet('Birthday vault','<div class="feature gold"><small>Midnight in '+esc(defaults[1-me].name)+'</small><strong>'+dateText(b.next)+'</strong><span>'+sent.filter(e=>e.unlock===b.at).length+' surprises prepared</span></div><div class=tiles><button id=bMake>@Gift Add surprise</button><button id=bVoice>@Mic Voice letter</button></div><small>Only you can see your surprises until their birthday. Anything added on their birthday opens immediately.</small><div class=blockTitle>For you</div><div id=receivedVault></div><div class=blockTitle>From you</div><div id=sentVault></div>',story)
 function display(container,list){
  if(!list.length){container.innerHTML='<small>No surprises here yet.</small>';return}
  container.innerHTML=list.map((e,i)=>actionRow('gift'+e.from+'x'+i,e.unlock>Date.now()?'@Lock':'@Gift',esc(e.type),dateText(e.unlock+birthdayOffsets[1-e.from])+(e.unlock>Date.now()?' · Sealed':' · Open'))).join('')
  list.forEach((e,i)=>$('#gift'+e.from+'x'+i).onclick=()=>viewSurprise(list,i))
 }
 display($('#receivedVault'),received);display($('#sentVault'),sent)
 $('#bMake').onclick=makeSurprise
 $('#bVoice').onclick=()=>voices(true)
 roomChange=k=>{if(k.startsWith(vaultPrefix))birthdayVault()}
}
async function sealGift(type,text,src,link=''){
 const recipient=1-me,b=birthday(recipient),unlock=b.at,at=Date.now()
 if(!ready||!navigator.onLine)throw Error('Reconnect to save your surprise.')
 const parts=[],writes=[]
 if(src.length>5700000)throw Error('Choose a shorter video, up to 4 MB.')
 for(let i=0;i<src.length;i+=660000){
  const k=vaultId(partPrefix)
  parts.push(k);writes.push({k,val:{unlock,chunk:src.slice(i,i+660000)}})
 }
 const k=vaultId(vaultPrefix)
 writes.push({k,val:{at,unlock,from:me,type,text,parts,link,birthday:true}})
 const saved=await request('orbit',writes)
 const card=saved.find(r=>r.k===k)
 if(!card)throw Error('Could not verify the save.')
 for(const r of saved)if(r.k!==k)rows.set(r.k,{k:r.k,rev:r.rev})
 merge([card])
 channel?.send({type:'broadcast',event:'changed',payload:{}})
}
function makeSurprise(){
 sheet('New surprise','<select id=giftType>'+['Letter','Reasons I love you','Photo','Video message','Birthday playlist'].map(t=>'<option>'+t+'</option>').join('')+'</select><textarea id=giftText maxlength=3600 placeholder="For your birthday…"></textarea><div id=giftFile></div><small>For '+byName(1-me)+' · '+dateText(birthday(1-me).next)+' at midnight local time</small><button class=primary id=sealGift>Save to vault</button>',birthdayVault)
 const type=$('#giftType'),file=$('#giftFile'),btn=$('#sealGift')
 type.onchange=()=>{
  file.innerHTML=type.selectedIndex===2?'<input type=file accept="image/*">':type.selectedIndex===3?'<small>Short video · up to 4 MB</small><input type=file accept="video/*">':type.selectedIndex===4?'<input type=url placeholder="https://… playlist link"><small>Paste a playlist link. Your partner can copy it into their music app.</small>':''
  photoControls(file)
 }
 btn.onclick=async()=>{
  const i=type.selectedIndex,text=$('#giftText').value.trim(),input=file.querySelector('input')
  const name=type.value
  let src='',link=''
  btn.disabled=true;btn.textContent='Saving…'
  try{
   if(i<2&&!text)throw Error('Write a message first.')
   if(i===4){
    if(!/^https:\/\/[^\s]+$/.test(input.value))throw Error('Add an HTTPS playlist link.')
    link=new URL(input.value).href
   }
   if(i===2||i===3){
    const f=input.files[0]
    if(!f)throw Error('Choose a file first.')
    if(i===3&&(!f.type.startsWith('video/')||f.size>4194304))throw Error('Choose a video up to 4 MB.')
    src=i===2?await shrink(f,900):await asData(f)
   }
   await sealGift(name,text,src,link)
   if(btn.isConnected&&dlg.open)birthdayVault()
  }catch(e){if(btn.isConnected)info(e.message)}
  finally{btn.disabled=false;btn.textContent='Save to vault'}
 }
}
async function viewSurprise(list,i){
 const gift=list[i]
 sheet(gift.type,'<div class="feature paper"><small>'+byName(gift.from)+' · '+dateText(gift.unlock+birthdayOffsets[1-gift.from])+'</small><div class=memory>'+esc(gift.text)+'</div><div id=giftMedia></div></div>'+(gift.link?'<input readonly id=giftLink value="'+esc(gift.link)+'"><button class=soft id=copyGift>Copy playlist link</button>':'')+(i+1<list.length?'<button class=primary id=nextGift>Next surprise</button>':''),birthdayVault)
 if($('#nextGift'))$('#nextGift').onclick=()=>viewSurprise(list,i+1)
 if($('#copyGift'))$('#copyGift').onclick=async()=>{try{await navigator.clipboard.writeText(gift.link);info('Link copied.')}catch{$('#giftLink').select()}}
 if(!gift.parts?.length)return
 const panel=$('#giftMedia');panel.textContent='Opening…'
 try{
  if(!gift.parts.every(k=>k.startsWith(partPrefix)&&/^capsule:[a-f0-9-]{36}:[01]$/.test(k)))throw Error()
  const parts=await request('orbit?k=in.('+gift.parts.join(',')+')')
  const src=gift.parts.map(k=>parts.find(r=>r.k===k).val.chunk).join('')
  const media=document.createElement(gift.type==='Photo'?'img':gift.type==='Video message'?'video':'audio')
  if(!/^data:(video|image|audio)\//.test(src))throw Error()
  media.controls=true;media.playsInline=true;media.src=src
  panel.replaceChildren(media)
 }catch{panel.textContent='Could not open the attachment. Reopen to retry.'}
}
