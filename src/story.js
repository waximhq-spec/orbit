// Calendar calculations use civil dates. Only alarm and unlock times are instants.
const birthdayOffsets=[19800000,28800000]
const dateText=ms=>new Date(ms).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const civilDay=(now,i)=>Math.floor((now+birthdayOffsets[i])/DAYMS)*DAYMS
const birthDay=i=>Date.parse(state['dob'+i])
const yearAt=day=>new Date(day).getUTCFullYear()
const onYear=(day,y)=>Date.UTC(y,new Date(day).getUTCMonth(),new Date(day).getUTCDate())
function ageSpan(a,b){
 const from=new Date(a),to=new Date(b)
 let months=(yearAt(b)-yearAt(a))*12+to.getUTCMonth()-from.getUTCMonth()
 if(to.getUTCDate()<from.getUTCDate())months--
 const start=Date.UTC(yearAt(a),from.getUTCMonth()+months,from.getUTCDate())
 return {years:Math.floor(months/12),label:Math.floor(months/12)+'y '+months%12+'m '+Math.floor((b-start)/DAYMS)+'d'}
}
function birthday(i,now=Date.now()){
 const birth=birthDay(i),day=civilDay(now,i),thisYear=onYear(birth,yearAt(day))
 const next=onYear(birth,yearAt(day)+Number(thisYear<day))
 const start=Date.parse(state.anniversary)
 const first=onYear(birth,yearAt(start))<start?yearAt(start)+1:yearAt(start)
 const count=max(0,yearAt(day)-first+Number(day>=thisYear))
 return {birth,day,next,at:next-birthdayOffsets[i],today:day===thisYear,count,age:ageSpan(birth,day)}
}
function haveStory(){return !!(state.dob0&&state.dob1&&state.anniversary)}
let lastBirthdayDay='',party=-1
function birthdayTick(){
 if(!haveStory())return
 const now=Date.now(),key=civilDay(now,0)+'/'+civilDay(now,1)
 if(key!==lastBirthdayDay){
  const past=lastBirthdayDay;lastBirthdayDay=key
  party=[0,1].findIndex(i=>birthday(i,now).today)
  document.body.classList.toggle('birthday',party>=0)
  if(party>=0){
   if(canMove()&&!dlg.open)fireworks()
   if(started)pull()
  }
  if(past&&dlg.open&&$('#birthCards'))story()
  if(past&&dlg.open&&$('#goVault')===null&&$('#receivedVault'))birthdayVault()
 }
 if(party>=0)$('#since').textContent=party===me?'Happy birthday ♡':nickname(party)+' · Birthday today ♡'
 if(!dlg.open||!$('#birthCards'))return
 for(const i of [0,1]){
  const b=birthday(i,now),left=max(0,Math.ceil((b.at-now)/1000))
  const clock=new Date(left*1000).toISOString().slice(11,19)
  $('#bd'+i).textContent=b.today?'Happy birthday ♥':Math.floor(left/86400)+'d '+clock
 }
}
function fireworks(){
 shootingStar()
 for(let n=0;n<3;n++){
  const x=[23,71,48][n],y=[30,35,22][n]
  for(let j=0;j<14;j++){
   const dot=document.createElement('i'),a=j*Math.PI/7
   dot.className='birthdaySpark'
   dot.style.cssText='left:'+x+'%;top:'+y+'%;background:'+['#ffe3a3','#ffacd0','#97d9ff'][n]
   document.body.append(dot)
   dot.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+cos(a)*84+'px,'+(sin(a)*84+22)+'px)',opacity:0}],{duration:1350,delay:n*520,fill:'backwards'}).finished.then(()=>dot.remove())
  }
 }
}
let storyReturn=together
function hasBirthdayReminders(){
 const [major,minor]=String(window.orbitVersion).split('.').map(Number)
 return major>1||major===1&&minor>=9
}
function story(){
 if($('#storyEntry'))storyReturn=together
 else if($('#openStory'))storyReturn=()=>$('#milestones').click()
 else if(!dlg.open)storyReturn=()=>dlg.close()
 if(!haveStory())return
 const a=Date.parse(state.anniversary),now=Date.now(),bs=[birthday(0,now),birthday(1,now)]
 const elapsed=(civilDay(now,0)-a)/DAYMS
 const list=bs.map((b,i)=>`<button class="birthCard tone${i}" data-birth="${i}"><small>${byName(i)} · ${dateText(b.birth)}</small><strong id=bd${i}></strong><span>${b.age.label} old · ${b.count} birthdays together</span><small>Birth sky &amp; milestones →</small></button>`).join('')
 const gap=ageSpan(min(...bs.map(b=>b.birth)),max(...bs.map(b=>b.birth)))
 const days=bs.map(b=>(b.day-b.birth)/DAYMS)
 const shared=(a-max(...bs.map(b=>b.birth)))/DAYMS
 sheet('Our story',actionRow('storyBook','@BookHeart',byName(0)+' &amp; '+byName(1),chapters().length?'Read or write our story':'Write our first chapter')+'<div id=birthCards>'+list+'</div><div class=tiles><button id=goVault>@Gift Birthday vault</button><button id=bWish>@Heart Birthday wishes</button><button id=bShow>@Images Photo montage</button><button id=onDates>@CalendarDays Timeline</button></div><div class="feature storyFacts"><strong>'+gap.label+' apart in age</strong><span>'+shared.toLocaleString()+' days from the younger birthday to our first day together</span><span>'+days.reduce((a,b)=>a+b).toLocaleString()+' combined days lived</span>'+bs.map((b,i)=>'<small>'+byName(i)+' · '+ageSpan(b.birth,a).years+' when we started dating · '+(100*elapsed/days[i]).toFixed(2)+'% of life together</small>').join('')+'</div><button class=soft id=bReminder>@Bell Birthday reminders</button><small>Birthdays follow midnight in each person’s home time zone. Ages and totals use calendar dates.</small>',storyReturn)
 $('#storyBook').onclick=ourBook
 all('[data-birth]').forEach(b=>b.onclick=()=>birthSky(+b.dataset.birth))
 $('#goVault').onclick=()=>birthdayVault()
 $('#bWish').onclick=birthdayWishes
 $('#bShow').onclick=montage
 $('#onDates').onclick=storyDates
 $('#bReminder').onclick=()=>window.orbitRoutine&&hasBirthdayReminders()?window.orbitRoutine():info('Use Orbit 1.9 on Android to manage reminders.')
 birthdayTick()
}
function storyDates(){
 const start=Date.parse(state.anniversary),day=civilDay(Date.now(),0)
 const events=[[start,'We started dating']]
 for(const i of [0,1]){
  const b=birthday(i)
  events.push([b.birth,byName(i)+' · Born'])
  const d=Math.ceil((b.day-b.birth)/DAYMS/1000)*1000
  events.push([b.birth+d*DAYMS,byName(i)+' · '+d.toLocaleString()+' days old'])
  for(let y=yearAt(start);y<=yearAt(day)+3;y++){
   const at=onYear(b.birth,y)
   if(at>=start)events.push([at,byName(i)+' · '+(y-yearAt(b.birth))+' years old'])
  }
 }
 for(let y=yearAt(start)+1;y<=yearAt(day)+3;y++)events.push([onYear(start,y),(y-yearAt(start))+' years together'])
 for(const n of [5,10,20]){
  const y=yearAt(start)+n
  if(y>yearAt(day)+3)events.push([onYear(start,y),n+' years together · Ages '+[0,1].map(i=>ageSpan(birthDay(i),onYear(start,y)).years).join(' & ')])
 }
 for(let n=1000;start+n*DAYMS<=day+1200*DAYMS;n+=1000)events.push([start+n*DAYMS,n.toLocaleString()+' days together'])
 const upcoming=events.sort((a,b)=>a[0]-b[0])
 const row=([at,label])=>'<div class="box dateEvent"><small>'+dateText(at)+'</small><strong>'+label+'</strong></div>'
 sheet('Our timeline','<div class=blockTitle>Coming up</div>'+upcoming.filter(e=>e[0]>=day).map(row).join('')+'<div class=blockTitle>Our early days</div>'+upcoming.filter(e=>e[0]<day).map(row).join(''),story)
}
function birthdayWishes(){
 const allW=state.wishes||[],filtered=allW.filter(w=>w.birthday!=null)
 sheet('Birthday wishes','<input id=bIdea maxlength=100 placeholder="Something I’d love"><button id=bAdd class=primary>Add to my list</button>'+filtered.map((w,i)=>'<button class=box data-bw='+i+'>'+ (w.done?'@CircleCheck':'@Circle')+esc(w.text)+'</button>').join(''),story)
 $('#bAdd').onclick=()=>{const idea=$('#bIdea').value.trim();if(idea&&save('wishes',[{birthday:me,text:nickname(me)+' · '+idea},...allW])!==false)birthdayWishes()}
 all('[data-bw]').forEach(b=>b.onclick=()=>{const w=filtered[b.dataset.bw];w.done=!w.done;save('wishes',allW);birthdayWishes()})
 roomChange=k=>{if(k==='wishes'){const draft=$('#bIdea').value;birthdayWishes();$('#bIdea').value=draft}}
}
function montage(){
 const photos=[...(state.moments||[]).map(m=>({...m,at:m.date})),...items('daily')].filter(x=>x.img).sort((a,b)=>a.at-b.at)
 sheet('Our birthday reel',photos.length?'<div class="feature nightSky"><small id=bDate></small><img id=bPic alt="Shared memory"><strong id=bCaption></strong></div><div class=row><button id=bPrev class=soft>Previous</button><button id=bNext class=soft>Next</button></div>':'<p>Save a photo to Memories or Two worlds to start the reel.</p>',story)
 if(!photos.length)return
 let index=0
 function show(step){
  index=(index+step+photos.length)%photos.length
  const m=photos[index]
  $('#bPic').src=m.img;$('#bCaption').textContent=m.note||'♥'
  $('#bDate').textContent=dateText(civilDay(m.at,me))+' · '+(index+1)+' / '+photos.length
 }
 show(0);$('#bNext').onclick=()=>show(1);$('#bPrev').onclick=()=>show(-1)
 if(canMove()&&photos.length>1){const timer=setInterval(()=>{if(!document.hidden)show(1)},3600);leaveRoom=()=>clearInterval(timer)}
}
