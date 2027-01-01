/* One clock for the globe, clouds, Moon and connection. No background loop. */
const lunar=document.createElement('canvas')
lunar.id='moon';lunar.width=lunar.height=128;lunar.setAttribute('role','img')
world.before(lunar)
let skySeconds=0, reunionStart=-10, lastReunion=-Infinity, lunarMap, moonHour=-1, boost=0
const canMove=()=>moving&&!reducedMotion.matches
const lens=()=>zoom
function joinOrbit(){
 if(!canMove()||performance.now()-lastReunion<45000||zoom>1||points.size)return
 lastReunion=performance.now()
 reunionStart=skySeconds
 // Ease the camera toward the midpoint even if the globe was dragged away.
 const mid=people[0].lon+((people[1].lon-people[0].lon+540)%360-180)/2
 reunionPan={lat:baseLat,lon:baseLon,dy:(people[0].lat+people[1].lat)*D/2-.075-baseLat,
  dx:atan2(sin(mid*D-baseLon),cos(mid*D-baseLon))}
}
let reunionPan=null
function finishReunion(){
 reunionStart=-10;reunionPan=null;boost=0
}
function animateSky(dt){
 skySeconds+=dt
 const elapsed=skySeconds-reunionStart
 boost=elapsed<5?sin(Math.PI*elapsed/5)**2:0
 if(reunionPan){
  const f=.5-.5*cos(Math.PI*min(1,elapsed/2.5))
  baseLat=reunionPan.lat+reunionPan.dy*f;baseLon=reunionPan.lon+reunionPan.dx*f
  if(f>=1)reunionPan=null
 }
}
function shimmer(){
 const main=$('main')
 main.classList.toggle('stillSky',!canMove()||document.hidden||dlg.open)
}
function scatter(){
 const main=$('main')
 all('.spark').forEach(n=>n.remove())
 let seed=48231
 const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const count=lite?0:min(48,Math.ceil(main.clientWidth*main.clientHeight/16000))
 for(let i=0;i<count;i++){
  const s=document.createElement('i'),size=1+1.4*rnd()
  s.className='spark';s.setAttribute('aria-hidden','true')
  s.style.cssText='left:'+rnd()*99+'%;top:'+rnd()*99+'%;width:'+size+'px;height:'+size+'px;animation-duration:'+(3.8+rnd()*5)+'s;animation-delay:-'+rnd()*9+'s'
  main.appendChild(s)
 }
}
// Earth-fixed direction of the Moon, using equatorial coordinates of date.
function sublunar(date){
 const v=Astro.RotateVector(Astro.Rotation_EQJ_EQD(date),Astro.GeoMoon(date))
 const eq=Astro.EquatorFromVector(v)
 return {lat:eq.dec,lon:((eq.ra-Astro.SiderealTime(date))*15+540)%360-180,km:eq.dist*149597870.7}
}
let moonSecond=-1,moonPoint,previousPose=''
function positionMoon(){
 if(!lunarMap||!Number.isFinite(lat)||!Number.isFinite(lon)||zoom>1.01){lunar.hidden=true;return}
 const second=Math.floor(Date.now()/1000)
 const pose=[second,baseLat,baseLon,world.clientWidth,world.offsetTop].join('/')
 if(!points.size&&!lunar.hidden&&pose===previousPose)return
 previousPose=points.size?'':pose
 if(moonSecond!==second){moonSecond=second;moonPoint=sublunar(new Date())}
 // Anchor to the chosen camera center. Idle Earth sway shouldn't move the Moon.
 const a=moonPoint.lat*D,b=moonPoint.lon*D-(points.size?lon:baseLon),tilt=points.size?lat:baseLat
 const x=cos(a)*sin(b),y=sin(a)*cos(tilt)-cos(a)*cos(b)*sin(tilt),z=sin(a)*sin(tilt)+cos(a)*cos(b)*cos(tilt)
 const r=world.getBoundingClientRect(),root=$('main').getBoundingClientRect()
 // Compress orbital distance to fit the display. Earth occludes the far side.
 const radius=.58*r.width*moonPoint.km/384400
 const size=max(16,min(52,r.width*.098)),mx=r.left+r.width/2+radius*x,my=r.top+r.height/2-radius*y
 lunar.hidden=z<0&&Math.hypot(radius*x,radius*y)<(r.width-size)/2
 lunar.style.width=lunar.style.height=size+'px'
 lunar.style.transform='translate3d('+(mx-root.left-size/2)+'px,'+(my-root.top-size/2)+'px,0)'
 lunar.style.zIndex=z<0?'0':'1'
 if(moonHour!==Math.floor(second/3600))paintMoon()
}
async function loadMoon(){
 const image=new Image()
 image.src='LUNAR_MAP'
 await image.decode()
 const map=document.createElement('canvas');map.width=512;map.height=256
 const pen=map.getContext('2d');pen.drawImage(image,0,0,512,256)
 lunarMap=pen.getImageData(0,0,512,256).data
 positionMoon()
}
function paintMoon(){
 const now=new Date(),phaseInfo=SunCalc.getMoonIllumination(now)
 moonHour=Math.floor(+now/3600000)
 lunar.setAttribute('aria-label','Moon, '+Math.round(100*phaseInfo.fraction)+'% illuminated')
 const ctx=lunar.getContext('2d'),n=lunar.width,pic=ctx.createImageData(n,n)
 const sz=phaseInfo.fraction*2-1,side=sqrt(max(0,1-sz*sz)),sx=(phaseInfo.phase<.5?1:-1)*side*.978,sy=side*.209
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(2*i+1)/n-1,y=1-(2*j+1)/n,z2=1-x*x-y*y
  if(z2<0)continue
  const z=sqrt(z2),u=Math.floor(256+atan2(x,z)*512/(2*Math.PI)),v=Math.floor(128-asin(y)*256/Math.PI)
  const value=lunarMap[4*(v*512+u)],albedo=max(.18,(value-105)*.008+.74)
  const sun=max(0,sx*x+sy*y+sz*z),radiance=albedo*(.18+1.05*sqrt(sun)),k=4*(j*n+i)
  pic.data[k]=radiance*231+4;pic.data[k+1]=radiance*235+7;pic.data[k+2]=radiance*242+17;pic.data[k+3]=min(255,z2*n*100)
 }
 ctx.putImageData(pic,0,0)
}
function syncSky(){
 shimmer()
 if(!canMove())finishReunion()
 positionMoon()
}
new ResizeObserver(positionMoon).observe(world)
window.addEventListener('resize',scatter)
document.addEventListener('visibilitychange',syncSky)
reducedMotion.addEventListener('change',()=>{syncSky();if(tex)render()})
dlg.addEventListener('close',syncSky)
new MutationObserver(shimmer).observe(dlg,{attributes:true,attributeFilter:['open']})
world.addEventListener('pointerdown',finishReunion)
world.addEventListener('wheel',finishReunion)
scatter();syncSky();loadMoon().catch(()=>{lunar.hidden=true})
