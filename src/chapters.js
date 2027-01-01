function nickname(i){
 return state['storyName'+i]?.nick||(i===me?'You':'Partner')
}
function byName(i){return esc(nickname(i))}
function chapters(){
 return items('letter:').filter(v=>v.chapter).sort((a,b)=>a.day.localeCompare(b.day)||a.at-b.at)
}
function ourBook(){
 const pages=chapters()
 sheet('In our words','<button id=writePage class=primary>@PenLine Write a chapter</button>'+(pages.length?pages.map((v,i)=>actionRow('chapter'+i,'@BookOpen',esc(v.title),byName(v.from)+' · '+dateText(Date.parse(v.day)))).join(''):'<p>Start with a moment you want to remember. You can each tell your side of the same day.</p>'),story)
 $('#writePage').onclick=()=>writeChapter()
 pages.forEach((v,i)=>$('#chapter'+i).onclick=()=>readChapter(v.key))
 roomChange=k=>{if(k.startsWith('letter:'))ourBook()}
}
function readChapter(key){
 const pages=chapters(),i=pages.findIndex(v=>v.key===key)
 if(i<0)return ourBook()
 const v=pages[i]
 sheet(v.title,'<article class=chapter><small>'+byName(v.from)+' · '+dateText(Date.parse(v.day))+'</small><p></p></article><div class=tiles>'+(i?'<button id=earlier>Previous</button>':'')+(i+1<pages.length?'<button id=later>Next</button>':'')+'</div>'+(v.from===me?'<button class=soft id=editChapter>Edit my chapter</button>':''),ourBook)
 $('.chapter p').textContent=v.text
 if($('#earlier'))$('#earlier').onclick=()=>readChapter(pages[i-1].key)
 if($('#later'))$('#later').onclick=()=>readChapter(pages[i+1].key)
 if($('#editChapter'))$('#editChapter').onclick=()=>writeChapter(v)
 roomChange=k=>{if(k===key)readChapter(key)}
}
function writeChapter(previous){
 const key=previous?.key||'letter:'+crypto.randomUUID()+':'+me
 sheet(previous?'Edit chapter':'New chapter','<small>Written by '+byName(me)+' · Shared with '+byName(1-me)+' when saved</small><input id=pageTitle maxlength=65 placeholder="Chapter title"><label>When did it happen?<input type=date id=pageDay></label><textarea id=pageBody maxlength=15000 placeholder="I remember…"></textarea><button id=publishPage class=primary>Save to our story</button>',ourBook)
 $('#pageDay').value=previous?.day||new Date(civilDay(Date.now(),me)).toISOString().slice(0,10)
 $('#pageTitle').value=previous?.title||''
 $('#pageBody').value=previous?.text||''
 const btn=$('#publishPage')
 btn.onclick=async()=>{
  const text=$('#pageBody').value.trim(),title=$('#pageTitle').value.trim(),day=$('#pageDay').value
  if(!text||!title||!day)return info('Add a title, a date and your story.')
  const payload={chapter:true,from:me,title,text,day,at:previous?.at||Date.now()}
  if(save(key,payload)===false)return
  btn.disabled=true;await chain
  if(btn.isConnected&&dlg.open){
   btn.disabled=false
   if(state[key]===payload)readChapter(key)
   else info('Your chapter could not be saved. Your text is still here.')
  }
 }
}
