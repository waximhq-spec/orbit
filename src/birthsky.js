// Bright stars from d3-celestial stars.6.json (equatorial J2000, magnitude < 4.6).
const birthdayStars=BRIGHTSTARS
function birthSky(i){
 const b=birthday(i),person=people[i],d=new Date(b.birth),m=d.getUTCMonth()
 const signs='Capricorn Aquarius Pisces Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius'.split(' ')
 const sign=signs[(m+Number(d.getUTCDate()>=[20,19,21,20,21,21,23,23,23,23,22,22][m]))%12]
 const stone='Garnet Amethyst Aquamarine Diamond Emerald Pearl Ruby Peridot Sapphire Opal Topaz Turquoise'.split(' ')[m]
 const flower=['Carnation','Violet','Daffodil','Daisy','Lily of the valley','Rose','Larkspur','Gladiolus','Aster','Marigold','Chrysanthemum','Narcissus'][m]
 sheet('Birth sky','<div class="feature tone'+i+'"><small>'+byName(i)+' · '+dateText(b.birth)+'</small><strong>'+sign+' · '+stone+' · '+flower+'</strong><canvas id=bSky width=580 height=580></canvas><span id=bMoon></span></div><small>Estimated sky at 9 pm using your saved city marker. Adjust the local time and place below. These changes stay in this view.</small><input type=time aria-label="Local time" id=skyTime value="21:00"><input id=skyPlace aria-label="Find a nearby city" placeholder="Search cities in India or the Philippines"><select id=cityOptions aria-label="Sky location"></select><div class=blockTitle>Future birthdays</div>'+Array.from({length:5},(_,n)=>'<div class=box>'+dateText(onYear(b.birth,yearAt(b.next)+n))+' · Turning '+(yearAt(b.next)+n-yearAt(b.birth))+'</div>').join('')+'<small>Approximate star positions from d3-celestial. Moon phase from SunCalc. Zodiac signs use common calendar ranges.</small>',story)
 const select=$('#cityOptions'),time=$('#skyTime'),place=$('#skyPlace')
 let cities
 function search(){
  const text=place.value.trim().toLowerCase()
  cities=[person,...(text?cityIndex.filter(c=>c[0].toLowerCase().includes(text)).slice(0,24).map(([name,lat,lon,country])=>({name,lat,lon,tz:country==='IN'?'Asia/Kolkata':'Asia/Manila'})):[])]
  select.replaceChildren(...cities.map((p,j)=>new Option(p.name+' · '+(p.tz==='Asia/Kolkata'?'India':'Philippines'),j)))
  select.selectedIndex=cities.length>1?1:0;drawSky()
 }
 function drawSky(){
  if(!time.value)return
  const p=cities[+select.value],lat=p.lat*D,[h,min]=time.value.split(':').map(Number)
  const at=new Date(b.birth+(h*60+min)*60000-birthdayOffsets[p.tz==='Asia/Kolkata'?0:1])
  const g=$('#bSky').getContext('2d')
  const day=(at-Date.UTC(2000,0,1,12))/DAYMS
  const lst=(280.46061837+360.98564736629*day+p.lon)%360
  const sun=SunCalc.getPosition(at,p.lat,p.lon)
  g.fillStyle=sun.altitude>0?'#27537a':'#080d22';g.fillRect(0,0,580,580)
  g.strokeStyle='#ffffff30'
  for(let r=85;r<=255;r+=85){g.beginPath();g.arc(290,290,r,0,Math.PI*2);g.stroke()}
  const point=(east,north,up,color,r)=>{
   if(up<0)return
   const scale=255/Math.sqrt(1+up)
   g.fillStyle=color;g.beginPath();g.arc(290-east*scale,290-north*scale,r,0,Math.PI*2);g.fill()
  }
  for(const [ra,dec,mag] of birthdayStars){
   const hour=(lst-ra)*D,a=dec*D
   point(-cos(a)*sin(hour),sin(a)*cos(lat)-cos(a)*cos(hour)*sin(lat),sin(a)*sin(lat)+cos(a)*cos(hour)*cos(lat),'#d1e9ff',max(1,3.7-mag*.64))
  }
  const moon=SunCalc.getMoonPosition(at,p.lat,p.lon),phase=SunCalc.getMoonIllumination(at)
  for(const obj of [moon,sun])point(-sin(obj.azimuth)*cos(obj.altitude),-cos(obj.azimuth)*cos(obj.altitude),sin(obj.altitude),obj===moon?'#ffebbd':'#ffbd68',10)
  g.fillStyle='#e0dcfe';g.textAlign='center';g.font='19px sans-serif'
  for(const [s,x,y] of [['N',290,24],['S',290,572],['E',16,296],['W',563,296]])g.fillText(s,x,y)
  const index=Math.round(phase.phase*8)%8
  $('#bMoon').textContent=Array.from('🌑🌒🌓🌔🌕🌖🌗🌘')[index]+' '+['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][index]+' · '+Math.round(phase.fraction*100)+'% lit'+(moon.altitude<0?' · below horizon':'')
 }
 select.onchange=time.oninput=drawSky;place.oninput=search;search()
}
