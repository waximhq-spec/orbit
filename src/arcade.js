const matchTypes={
 Lines:['Star lines','@Columns3','Drop four in a row','Tap a column to drop your light. Make four in a row across, down or diagonally.'],
 Boxes:['Dots & boxes','@Grid2X2','Claim the most squares','Tap between two dots. Close a square to claim it and play again. Most squares wins.'],
 Pairs:['Match pairs','@Copy','Find the hidden twins','Flip two tiles. Matching tiles earn a point and another turn. Find more pairs to win.'],
 Race:['Race to 30','@Dices','Roll or bank your points','Roll to add points to your turn. A one loses those points. Bank to keep them and pass the die. First to bank 30 wins.'],
 Words:['Word chain','@WholeWord','Build a chain of 12','Take turns adding words starting with the last letter. No repeats. Use real words on the honor system. Reach 12 together.']
}
let gamesPage=0,moveBusy=false
function games(){
 const boardTile=type=>{
  const [title,icon,detail]=matchTypes[type],s=state['match'+type]
  const status=!s?.steps?detail:s.result!=null?'Round over · Play again':s.turn===me?'Your turn':byName(s.turn)+' to play'
  return gameTile('play'+type,icon,title,status)
 }
 const n=state.board?.moves?.length
 const grid=cards=>'<div class=gameGrid>'+cards.join('')+'</div>'
 const panels=[
  ()=>grid([boardTile('Race'),boardTile('Pairs'),gameTile('rps','@Hand','Rock, paper, scissors','Lock in your pick'),gameTile('guess','@Pencil','Draw & guess','Sketch a secret word')]),
  ()=>grid([boardTile('Lines'),boardTile('Boxes'),gameTile('tic','@Grid3X3','Tic-tac-toe',n?'Resume board':'Three in a row'),boardTile('Words')]),
  ()=>grid([gameTile('likely','@Users','Who’s more likely?','Vote and compare'),gameTile('same','@MessagesSquare','Same word','Think alike in one word'),gameTile('know','@Heart','Know me?','Guess their favorites'),gameTile('rather','@Shuffle','Would you rather?','Compare choices'),gameTile('dateWheel','@Sparkles','Date roulette','Pick an activity'),gameTile('challenge','@Camera','Photo challenge','Trade photos today')])
 ]
 const turns=Object.keys(matchTypes).filter(t=>{const s=state['match'+t];return s?.steps&&s.result==null&&s.turn===me})
 const up=turns.length?actionRow('playNext','@Play','Your turn · '+matchTypes[turns[0]][0],turns.length>1?(turns.length-1)+' more waiting':'Continue your round'):''
 modal('Games',switcher(['Quick','Boards','For us'],gamesPage)+up+'<div class=gameShelf>'+panels[gamesPage]()+'</div>')
 const open={tic:board,rps,guess:guessDraw,rather:()=>quiz(false),know:()=>quiz(true),dateWheel:roulette,challenge:()=>daily(games),likely:()=>compareGame(true),same:()=>compareGame(false),playNext:()=>matchScreen(turns[0])}
 for(const type in matchTypes)open['play'+type]=()=>matchScreen(type)
 wireTabs(i=>{gamesPage=i;games()},open)
 roomChange=k=>{if(k.startsWith('match')||k==='board')games()}
}
const series=(count,fn)=>Array.from({length:count},(_,i)=>fn(i))
function freshMatch(type,turn=null){
 const data={turn,steps:0,score:[0,0],last:''}
 if(type==='Lines')data.cells=Array(36).fill(null)
 if(type==='Boxes'){data.edges=Array(24).fill(null);data.squares=Array(9).fill(null)}
 if(type==='Pairs'){
  data.deck=series(16,i=>i%8)
  for(let i=15;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[data.deck[i],data.deck[j]]=[data.deck[j],data.deck[i]]
  }
  data.taken=Array(16).fill(null)
 }
 if(type==='Race')data.pot=0
 if(type==='Words')data.words=[]
 return data
}
const boxSides=i=>{
 const row=Math.floor(i/3),edge=12+row*4+i%3
 return [i,i+3,edge,edge+1]
}
function finishedScore(s){s.result=s.score[0]===s.score[1]?-1:Number(s.score[1]>s.score[0])}
function moveMatch(type,base,action,actor,roll=()=>1+Math.floor(Math.random()*6)){
 if(base.result!=null||base.turn!=null&&base.turn!==actor)return
 const s=JSON.parse(JSON.stringify(base))
 s.steps++;s.turn=1-actor
 if(type==='Lines'){
  if(!Number.isInteger(action)||action<0||action>=6||s.cells[action]!=null)return
  let p=action
  while(p<30&&s.cells[p+6]==null)p+=6
  s.cells[p]=actor;s.latest=p
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
   const run=[p]
   for(const sign of [-1,1]){
    let x=p%6,y=Math.floor(p/6)
    for(;;){
     x+=sign*dx;y+=sign*dy
     if(x<0||x>5||y<0||y>5||s.cells[6*y+x]!==actor)break
     run.push(6*y+x)
    }
   }
   if(run.length>=4){s.line=run;s.result=actor;break}
  }
  if(s.result==null&&s.steps===36)s.result=-1
 }else if(type==='Boxes'){
  if(!Number.isInteger(action)||action<0||action>=24||s.edges[action]!=null)return
  s.edges[action]=actor
  for(let i=0;i<9;i++)if(s.squares[i]==null&&boxSides(i).every(k=>s.edges[k]!=null)){
   s.squares[i]=actor;s.score[actor]++;s.turn=actor
  }
  if(s.steps===24)finishedScore(s)
 }else if(type==='Pairs'){
  if(!Number.isInteger(action)||action<0||action>=16||s.taken[action]!=null||s.first===action)return
  s.miss=null
  if(s.first==null){s.first=action;s.turn=actor}
  else{
   if(s.deck[action]===s.deck[s.first]){
    s.taken[action]=s.taken[s.first]=actor;s.score[actor]++;s.turn=actor
   }else s.miss=[s.first,action]
   s.first=null
   if(s.score[0]+s.score[1]===8)finishedScore(s)
  }
 }else if(type==='Race'){
  if(action==='bank'&&s.pot){
   s.score[actor]+=s.pot;s.last='Banked '+s.pot;s.pot=0
   if(s.score[actor]>=30)s.result=actor
  }else if(action==='roll'){
   s.die=roll()
   if(s.die===1){s.pot=0;s.last='Rolled a one · Turn lost'}
   else{s.pot+=s.die;s.turn=actor;s.last='Rolled '+s.die}
  }else return
 }else if(type==='Words'){
  if(!/^[a-z]{2,24}$/.test(action)||s.words.includes(action)||s.words.length&&action[0]!==s.words.at(-1).at(-1))return
  s.words.push(action);if(s.words.length===12)s.result=2
 }else return
 return s
}
// Compare the revision on the server so a delayed tap cannot overwrite a newer move.
async function writeMatch(type,game,next){
 const key='match'+type
 if(moveBusy||game!==state[key])return
 if(!access){if(save(key,next)!==false)matchScreen(type);return}
 if(!ready||!navigator.onLine)return info('Reconnect to play your turn.')
 const rev=rows.get(key)?.rev
 moveBusy=true
 const el=$('#matchArea')
 el?.setAttribute('aria-busy','true')
 try{
  const path=rev?'orbit?k=eq.'+key+'&rev=eq.'+rev:'orbit'
  const updated=await request(path,rev?{val:next}:[{k:key,val:next}],rev?'PATCH':'POST',rev?'return=representation':'resolution=ignore-duplicates,return=representation')
  if(updated.length){
   merge(updated)
   channel?.send({type:'broadcast',event:'changed',payload:{}})
  }else{
   await pull()
   if(el?.isConnected)info('The board changed. Check whose turn it is.')
  }
 }catch{if(el?.isConnected)info('Move not confirmed. Check the connection and try again.');pull()}
 finally{moveBusy=false;el?.removeAttribute('aria-busy')}
}
const pairIcons=['@Moon','@Sun','@Heart','@Cloud','@Star','@Music','@Camera','@Gift']
function matchScreen(type){
 const [name,,,rules]=matchTypes[type],key='match'+type,game=state[key],s=game||freshMatch(type)
 const ended=s.result!=null,mine=!ended&&(s.turn==null||s.turn===me)
 const label=ended?(s.result===2?'You did it together ♥':s.result===-1?'A draw':s.result===me?'You won!':byName(s.result)+' won!'):s.turn==null?'Either of you can start':mine?'Your turn':byName(s.turn)+'’s turn'
 const scores=['Pairs','Boxes','Race'].includes(type)
 const tag=i=>i==null?'':(' side'+i)
 const locked=mine?'':' disabled'
 let body=''
 if(type==='Lines'){
  body='<div class=dropGrid>'+series(6,x=>'<button data-move='+x+' aria-label="Column '+(x+1)+'"'+(mine&&s.cells[x]==null?'':' disabled')+'>@ChevronDown'+series(6,y=>{
   const i=y*6+x
   return '<i class="'+tag(s.cells[i])+(s.line?.includes(i)?' winning':'')+(i===s.latest?' latest':'')+'"></i>'
  }).join('')+'</button>').join('')+'</div>'
 }else if(type==='Boxes'){
  body='<div class=boxes>'+series(49,i=>{
   const x=i%7,y=Math.floor(i/7)
   if(!(x%2||y%2))return '<i></i>'
   if(x%2&&y%2){const owner=s.squares[(y-1)*1.5+(x-1)/2];return '<span class="'+tag(owner)+'">'+(owner==null?'':'♥')+'</span>'}
   const k=x%2?y*1.5+(x-1)/2:12+(y-1)*2+x/2
   return '<button aria-label="Line '+(k+1)+'" data-move='+k+' class="'+(x%2?'horizontal':'vertical')+tag(s.edges[k])+'"'+(mine&&s.edges[k]==null?'':' disabled')+'></button>'
  }).join('')+'</div>'
 }else if(type==='Pairs'){
  body='<div class=pairsGame>'+s.deck.map((face,i)=>{
   const shown=s.taken[i]!=null||s.first===i||s.miss?.includes(i)
   return '<button data-move='+i+' aria-label="Tile '+(i+1)+'" class="'+tag(s.taken[i])+(shown?' shown':'')+'"'+(mine&&s.taken[i]==null&&s.first!==i?'':' disabled')+'>'+(shown?pairIcons[face]:'✧')+'</button>'
  }).join('')+'</div>'
 }else if(type==='Race'){
  body='<div class=racePanel><span>'+['⚀','⚁','⚂','⚃','⚄','⚅'][(s.die||6)-1]+'</span><strong>'+s.pot+' unbanked</strong><small>'+esc(s.last||'First to 30')+'</small></div><div class=row><button class=primary data-move=roll'+locked+'>Roll</button><button class=soft data-move=bank'+(mine&&s.pot?'':' disabled')+'>Bank '+s.pot+'</button></div>'
 }else{
  body='<div class=wordLinks>'+s.words.map((w,i)=>'<span class="side'+((s.turn+s.words.length-i)%2)+'">'+esc(w)+'</span>').join('')+'</div><strong>'+s.words.length+' / 12'+(ended?'':s.words.length?' · Next letter '+s.words.at(-1).at(-1).toUpperCase():' · Any word')+'</strong>'+(mine?'<form id=wordForm class=row><input id=chainWord maxlength=24 autocomplete=off placeholder="Enter a word"><button class=primary>Add</button></form>':'')
 }
 sheet(name,'<div id=matchArea><div class=matchHeader><span class=side0>'+byName(0)+(scores?' · '+s.score[0]:'')+'</span><strong role=status>'+label+'</strong><span class=side1>'+byName(1)+(scores?' · '+s.score[1]:'')+'</span></div>'+body+'<small>'+rules+'</small><button id=rematch class=soft>'+(ended?'Play again':'Restart round')+'</button></div>',games)
 function play(action){
  const next=moveMatch(type,s,action,me)
  if(!next)return info('Use a new word with the right starting letter, 2–24 letters long.')
  writeMatch(type,game,next)
 }
 all('[data-move]').forEach(b=>b.onclick=()=>play(type==='Race'?b.dataset.move:+b.dataset.move))
 if($('#wordForm'))$('#wordForm').onsubmit=e=>{e.preventDefault();play($('#chainWord').value.toLowerCase().trim())}
 if(s.miss){
  const timer=setTimeout(()=>{for(const id of s.miss){const b=$('[data-move="'+id+'"]');if(b){b.classList.remove('shown');b.textContent='✧'}}},1250)
  leaveRoom=()=>clearTimeout(timer)
 }
 $('#rematch').onclick=()=>{if(ended||confirm('Reset this round on both phones?'))writeMatch(type,game,freshMatch(type))}
 roomChange=k=>{if(k===key)matchScreen(type)}
}
