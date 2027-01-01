let togetherPage=0,memoryPage=0,searchText='',memoryFilter=0
function switcher(labels,active,notify=[]){
 return '<div class=switcher>'+labels.map((label,i)=>'<button aria-pressed="'+(i===active)+'" data-section='+i+'>'+label+(notify[i]?'<i></i>':'')+'</button>').join('')+'</div>'
}
function wireTabs(change,actions){
 all('[data-section]').forEach(el=>el.onclick=()=>change(+el.dataset.section))
 for(const [key,fn] of Object.entries(actions)){
  const b=$('#'+key)
  if(b)b.onclick=()=>fn()
 }
}
const groupTitle=s=>'<div class=blockTitle>'+s+'</div>'
function together(){
 const day=today(),k='answer'+day+'-',n=state['need'+(1-me)]
 const reply=state[k+me]?(state[k+(1-me)]?'Read both answers':'Waiting for '+byName(1-me)):'Answer today’s question'
 const photoDone=!!state['daily'+photoDay()+'-'+me],theirs=!!state['daily'+photoDay()+'-'+(1-me)]
 const tabs=switcher(['Today','Messages','Activities'],togetherPage,[unread('need'),unread('letters')||unread('audio')])
 let body
 if(!togetherPage){
  body='<button class="feature dailyPrompt" id=q><span class=row>@MessageCircleHeart Today’s question</span><strong>'+prompts[day%7]+'</strong><small>'+reply+' →</small></button>'+
   actionRow('photo','@Camera','Daily photo',photoDone?(theirs?'See both photos':'Your photo is in'):theirs?byName(1-me)+' shared a photo':'Take a photo for today’s prompt')+
   actionRow('checkin','@Heart','Check in',n?.until>Date.now()?byName(1-me)+' · '+esc(needs[n.n]):'Tell each other what you need')+
   actionRow('signals','@HeartPulse','Send a signal','Heartbeat, goodnight or thinking of you')+
   (haveStory()?actionRow('storyEntry','@BookHeart','Our story',party>=0?'Birthday today · Open the vault':'Chapters, birthdays and milestones'):'')
 }else if(togetherPage===1){
  body=actionRow('voice','@Mic','Voice notes',unread('audio')?'New from '+byName(1-me):'Record or listen')+
   actionRow('mailbox','@Mail','Letters',unread('letters')?'New letter for you':'Open when… and morning surprises')+
   actionRow('post','@Send','Photos & notes','Send to their home screen')+
   actionRow('jar','@Heart','Love jar','Leave a note or pick one at random')+
   actionRow('nightMode','@Moon','Goodnight','Send a wish for tonight or tomorrow')
 }else{
  body=groupTitle('Do something together')+
   actionRow('touch','@Fingerprint','Touch together','Bring your two lights together')+
   actionRow('draw','@PenLine','Draw together','Share a live canvas')+
   actionRow('song','@Headphones','Listen & watch','Music, movies and now playing')+
   groupTitle('Make plans')+
   actionRow('plan','@CalendarDays','Calendar','Plan a date or a visit')+
   actionRow('wish','@ListChecks','Wishlist','Food, places and things to try')
 }
 modal('Together',tabs+body)
 wireTabs(i=>{togetherPage=i;together()},{q:question,photo:daily,checkin:checkIn,signals:signalsSheet,storyEntry:story,voice:voices,mailbox:mail,post:screens,jar:loveJar,nightMode:goodnight,touch:touchTogether,draw,song:mediaHub,plan:plans,wish:wishlist})
 roomChange=k=>{if(/^(answer|need|daily|letter:|voice:|capsule:|dob|storyName|anniversary)/.test(k))queueHubRefresh()}
}
let hubFrame
function queueHubRefresh(){
 if(hubFrame)return
 hubFrame=requestAnimationFrame(()=>{
  hubFrame=0
  if(!dlg.open||!$('.switcher'))return
  if($('h2').textContent==='Together')together()
  else if($('#timeline'))paintTimeline()
 })
}
function gameTile(id,icon,title,detail){
 return '<button id='+id+'><span>'+icon+'</span><strong>'+title+'</strong><small>'+detail+'</small></button>'
}
function games(){
 const moves=state.board?.moves||[]
 modal('Games',groupTitle('Quick games')+'<div class=gameGrid>'+
  gameTile('tic','@Grid3X3','Tic-tac-toe',moves.length?'Resume board':'Three in a row')+
  gameTile('rps','@Hand','Rock, paper, scissors','Lock in your pick')+
  gameTile('guess','@Pencil','Draw & guess','Sketch a secret word')+
  gameTile('rather','@Shuffle','Would you rather?','Compare your choices')+'</div>'+
  groupTitle('Get to know each other')+
  actionRow('know','@Heart','Know me?','Guess each other’s favorites')+
  groupTitle('Date ideas')+
  '<div class="gameGrid compact">'+gameTile('dateWheel','@Sparkles','Date roulette','Pick an activity')+gameTile('challenge','@Camera','Photo challenge','Today’s prompt')+'</div>')
 wireTabs(null,{tic:board,rps,guess:guessDraw,rather:()=>quiz(false),know:()=>quiz(true),dateWheel:roulette,challenge:()=>daily(games)})
}
function memories(){
 let body=''
 if(memoryPage===0){
  body='<button class=primary id=new>@Plus Add a memory</button><label class=searchBox>@Search<input type=search id=findMoment placeholder="Search notes, dates or cities" aria-label="Search memories"></label><div class=filters>'+['All','Photos','Notes'].map((v,i)=>'<button data-filter='+i+' aria-pressed="'+(i===memoryFilter)+'">'+v+'</button>').join('')+'</div><div id=timeline></div>'
 }else if(memoryPage===1){
  body=actionRow('new','@Plus','New memory','Keep a photo or a few words')+
   actionRow('booth','@Camera','Photo booth','Put two photos in one strip')+
   actionRow('page','@BookHeart','Scrapbook page','Combine a photo and handwriting')+
   actionRow('sketch','@PenLine','Sketch','Draw together and save the result')+
   actionRow('movie','@Clapperboard','One second a day','Add a clip or watch this month')
 }else{
  body=actionRow('album','@Images','Photo diary','Your daily photos side by side')+
   actionRow('mapMem','@Map','Memory map','Visit memories by city')+
   actionRow('constellation','@Stars','Our stars','Each star opens a memory')+
   actionRow('caps','@Lock','Time capsules','Seal a letter for a future date')+
   actionRow('year','@Sparkles','Our year','Highlights and anniversary letters')
 }
 modal('Memories',switcher(['Timeline','Create','Collections'],memoryPage)+body)
 wireTabs(i=>{memoryPage=i;memories()},{new:addMoment,booth,page:()=>stationery(true),sketch:draw,movie:reel,album:archive,mapMem:()=>memorySky(true),constellation:memorySky,caps:capsule,year:celebrate})
 if(memoryPage)return
 const input=$('#findMoment');input.value=searchText
 input.oninput=()=>{searchText=input.value;queueHubRefresh()}
 all('[data-filter]').forEach(b=>b.onclick=()=>{
  memoryFilter=+b.dataset.filter
  all('[data-filter]').forEach(f=>f.setAttribute('aria-pressed',f===b))
  paintTimeline()
 })
 paintTimeline()
 roomChange=k=>{if(k==='moments')queueHubRefresh()}
}
function paintTimeline(){
 const root=$('#timeline'),today=new Date(),term=searchText.trim().toLowerCase()
 const list=(state.moments||[]).filter(m=>{
  if(memoryFilter===1&&!m.img||memoryFilter===2&&!m.note)return false
  return !term||[m.note,m.name,dateText(m.date),new Date(m.date).toLocaleDateString()].join(' ').toLowerCase().includes(term)
 })
 const past=list.filter(m=>{const d=new Date(m.date);return d.getMonth()===today.getMonth()&&d.getDate()===today.getDate()&&d.getFullYear()<today.getFullYear()})
 root.replaceChildren()
 if(!list.length){
  root.innerHTML='<div class=emptyMoments>@Images<strong>'+(term||memoryFilter?'No matching memories':'Your timeline starts here')+'</strong><small>'+(term||memoryFilter?'Try another search or filter.':'Add a photo or a note to keep it here.')+'</small></div>'
  return
 }
 let index=0
 function add(m){
  const card=document.createElement('article')
  card.className='box entry'
  card.innerHTML='<div class="row between"><small>'+esc(m.name)+' · '+new Date(m.date).toLocaleDateString('en-US',{dateStyle:'medium'})+'</small><button aria-label="Delete memory">@Trash2</button></div>'+(m.img?'<img decoding=async loading=lazy alt="Saved photo" src="'+esc(m.img)+'">':'')+'<div class=memory>'+esc(m.note)+'</div>'
  card.querySelector('button').onclick=()=>{
   if(confirm('Remove this memory for both of you?')&&save('moments',state.moments.filter(v=>v!==m))!==false)paintTimeline()
  }
  root.append(card)
 }
 if(past.length&&!term&&!memoryFilter){
  root.insertAdjacentHTML('beforeend',groupTitle('On this day'))
  add(past[0]);root.insertAdjacentHTML('beforeend',groupTitle('All memories'))
 }
 function more(){
  $('#moreEntries')?.remove()
  const end=min(index+8,list.length)
  while(index<end)add(list[index++])
  if(index<list.length){
   root.insertAdjacentHTML('beforeend','<button class=soft id=moreEntries>Older memories</button>')
   $('#moreEntries').onclick=more
  }
 }
 more()
}
$('#together').onclick=()=>{togetherPage=0;together()}
$('#games').onclick=games
$('#mem').onclick=()=>{memoryPage=memoryFilter=0;searchText='';memories()}
