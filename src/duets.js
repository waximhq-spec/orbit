const likelyPrompts=[
 'Fall asleep halfway through a movie','Get lost even with a map','Plan a surprise trip','Start dancing in the kitchen','Order dessert before dinner','Remember a tiny detail from years ago','Send the first good morning text','Take fifty photos of the sunset','Cry at a happy ending','Stay awake to finish a series',
 'Forget what they went to the kitchen for','Win a karaoke contest','Start laughing at the wrong moment','Make the other laugh on a bad day','Pack too much for a weekend','Make friends with a stray cat','Steal the blanket','Learn a song just for the other','Find the best street food','Turn a five-minute call into three hours'
]
const wordPrompts=[
 'A color that feels like us','A midnight snack','A place for our first trip','Something cozy','A sound you love','A fruit for a smoothie','A word for today','A perfect date activity','A gift that fits in a pocket','Something in the night sky',
 'A rainy day drink','A flavor of ice cream','Something you pack first','A beach essential','A movie genre','A flower','Something that flies','A word for home','A breakfast food','Something that makes you smile'
]
function compareGame(vote,round=0){
 const day=photoDay(),prefix='answer'+(vote?'94':'95')+day
 const names=[byName(0),byName(1),'Both of us']
 const pair=r=>[state[prefix+r+'-'+me],state[prefix+r+'-'+(1-me)]]
 const [a,b]=pair(round),both=a&&b
 const prompts=vote?likelyPrompts:wordPrompts
 const prompt=prompts[(day*7+round)%prompts.length]
 const same=(u,v)=>u.pick===v.pick
 const matches=series(10,pair).filter(([u,v])=>u&&v&&same(u,v)).length
 const show=u=>vote?names[u.pick]:esc(u.pick)
 let body=''
 if(!a){
  body=vote?names.map((label,i)=>'<button class=box data-vote='+i+'>'+label+'</button>').join(''):'<form id=wordGuess class=row><input placeholder="One word" maxlength=32 autocomplete=off><button class=primary>Lock in</button></form>'
 }else{
  body='<div class=duetAnswers><span>'+byName(me)+'<strong>'+show(a)+'</strong></span><span>'+byName(1-me)+'<strong>'+(both?show(b):'@Lock')+'</strong></span></div><strong>'+(both?(same(a,b)?'You matched ♥':'Two different picks'):'Waiting for '+byName(1-me))+'</strong>'
 }
 sheet(vote?'Who’s more likely?':'Same word','<small>Round '+(round+1)+' of 10 · '+matches+' matches today</small><div class=feature><strong>'+prompt+(vote?'?':'')+'</strong><small>'+(vote?'Pick a person or both of you.':'Try to write the same word without hints.')+'</small></div>'+body+'<small>Answers unlock when you both reply. New prompts at midnight in Kashmir.</small><div class=row><button class=soft id=duetPrev>Previous</button><button class=soft id=duetNext>Next</button></div>',games)
 function submit(pick){
  if(photoDay()!==day)return compareGame(vote)
  if(save(prefix+round+'-'+me,{pick})!==false)compareGame(vote,round)
 }
 all('[data-vote]').forEach(b=>b.onclick=()=>submit(+b.dataset.vote))
 if($('#wordGuess'))$('#wordGuess').onsubmit=e=>{
  e.preventDefault()
  const value=$('#wordGuess input').value.normalize('NFC').trim().toLowerCase()
  if(!/^[\p{L}\p{M}’'-]+$/u.test(value)||!/[\p{L}]/u.test(value))return info('Enter one word, without spaces.')
  submit(value)
 }
 $('#duetPrev').onclick=()=>compareGame(vote,(round+9)%10)
 $('#duetNext').onclick=()=>compareGame(vote,(round+1)%10)
 roomChange=k=>{if(k.startsWith(prefix+round+'-')&&(a||k.endsWith(me)))compareGame(vote,round)}
}
