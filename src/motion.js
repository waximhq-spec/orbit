/* Continuous, bounded orbit. The geographic pins and the daylight shader
   use the same view rotation, including while the camera is moving. */
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let moving=localStorage.getItem('orbitMotion')!=='off', gpuDraw=null
let phase=0, baseLat=0, baseLon=0, resumeAfter=0, motionTimer=0, motionRequest=0, lastDraw=0
function stopDrift(){
 clearTimeout(motionTimer);cancelAnimationFrame(motionRequest)
 lastDraw=0
}
function resumeDrift(delay=0){
 stopDrift()
 if(!tex||!moving||reducedMotion.matches||document.hidden||dlg.open||zoom>1||points.size)return
 motionTimer=setTimeout(()=>{motionRequest=requestAnimationFrame(driftFrame)},Math.max(delay,resumeAfter-performance.now(),0))
}
function holdGlobe(ms){
 stopDrift()
 resumeAfter=performance.now()+ms
 phase=0;baseLat=lat;baseLon=lon
 resumeDrift()
}
function driftFrame(now){
 if(!tex||!moving||reducedMotion.matches||document.hidden||dlg.open||zoom>1||points.size)return
 if(now<resumeAfter){resumeDrift();return}
 const gap=gpuDraw?(lite?62:42):(lite?96:90)
 if(lastDraw&&now-lastDraw<gap-2){motionTimer=setTimeout(()=>{motionRequest=requestAnimationFrame(driftFrame)},gap-(now-lastDraw));return}
 const step=lastDraw?Math.min(300,now-lastDraw)/1000:0
 animateSky(step);phase+=step*Math.PI/30
 lastDraw=now
 lon=baseLon+sin(phase)*14*D*(1-boost)
 lat=max(-1.56,min(1.56,baseLat+sin(2*phase)*2.6*D*(1-boost)))
 render(!gpuDraw)
 motionTimer=setTimeout(()=>{motionRequest=requestAnimationFrame(driftFrame)},Math.max(5,gap-9-(performance.now()-now)))
}
function motionOption(){
 const button=document.createElement('button')
 button.className='box';button.id='motion'
 function label(){
  button.innerHTML='@RotateCw <span>Globe motion<small>'+(reducedMotion.matches?'Paused by device motion preferences':moving?'On · tap to pause':'Off · tap to resume')+'</small></span>'
  button.setAttribute('aria-pressed',String(moving&&!reducedMotion.matches))
  button.disabled=reducedMotion.matches
 }
 button.onclick=()=>{
  moving=!moving;localStorage.setItem('orbitMotion',moving?'on':'off')
  stopDrift();label();syncSky();render()
 }
 label();$('#edit').after(button)
 let quality=$('#quality')
 if(!quality){
  quality=document.createElement('button');quality.id='quality';quality.className='box'
  quality.innerHTML='@Gauge <span>Lite mode<small>'+(lite?'On · reduced effects and memory use':'Off · use less memory and reduce effects')+'</small></span>'
  quality.setAttribute('aria-pressed',String(lite))
  quality.onclick=async()=>{
   localStorage.orbitQuality=lite?'standard':'lite'
   await chain;location.reload()
  }
  button.after(quality)
 }
}
dlg.addEventListener('close',()=>resumeDrift(300))
document.addEventListener('visibilitychange',()=>resumeDrift(200))
reducedMotion.addEventListener('change',()=>{resumeDrift();if($('#motion')){$('#motion').remove();motionOption()}})
function globeGPU(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl',{alpha:false,depth:false,antialias:false,powerPreference:'low-power'})
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<texWidth)return null
 const program=gl.createProgram()
 function shader(type,source){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,source);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`
  attribute vec2 p; varying vec2 xy;
  void main(){xy=p;gl_Position=vec4(p,0.,1.);}`)
 shader(gl.FRAGMENT_SHADER,`
  precision highp float;
  varying vec2 xy;
  uniform sampler2D dayMap,nightMap,cloudMap;
  uniform float wind;uniform vec4 view;uniform vec3 sun;
  void main(){
   vec2 q=xy/view.w;
   float z=sqrt(max(0.,1.-dot(q,q)));
   vec2 uv=vec2(0.5+(view.z+atan(q.x,z*view.x-q.y*view.y))*0.159154943,
                0.5-asin(clamp(q.y*view.x+z*view.y,-1.,1.))*0.318309886);
   vec3 day=texture2D(dayMap,uv).rgb;
   vec4 cloud=texture2D(cloudMap,vec2(uv.x-wind,uv.y));
   float incidence=dot(vec3(q,z),sun);
   float daylight=smoothstep(-0.10,0.10,incidence);
   float light=0.075+daylight*(0.19+0.58*max(0.,incidence));
   float city=pow(texture2D(nightMap,uv).r,0.74)*(1.23-daylight*1.19);
   float cl=cloud.r*cloud.a*(0.14+light*0.54);
   float rim=pow(max(0.,1.-z),3.),air=pow(max(0.,1.-z),10.);
   vec3 color=day*vec3(light*0.81,light*0.98,light+0.2)+cl*vec3(1.,1.12,1.44);
   color+=(city*vec3(339.,208.,95.)+rim*vec3(66.,116.,221.)+air*vec3(65.,77.,75.)+vec3(4.,9.,24.+light*30.))/255.;
   float dusk=1.-smoothstep(.0,.155,abs(incidence-.016));
   color+=dusk*vec3(.22,.072,.009)*(.52+rim+cl*1.6);
   gl_FragColor=vec4(color,1.);
  }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const pos=gl.getAttribLocation(program,'p')
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
 ;['dayMap','nightMap','cloudMap'].forEach((name,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,texWidth,texHeight,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(tex[i].buffer))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.uniform1i(gl.getUniformLocation(program,name),i)
 })
 if(gl.getError()!==gl.NO_ERROR)return null
 const wind=gl.getUniformLocation(program,'wind'),view=gl.getUniformLocation(program,'view'),sun=gl.getUniformLocation(program,'sun')
 canvas.id='movingEarth';canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;border-radius:50%'
 canvas.addEventListener('webglcontextlost',()=>{gpuDraw=null;canvas.remove();earth.hidden=false;render();resumeDrift()})
 earth.after(canvas);earth.hidden=true
 const draw=light=>{
  const size=Math.min(lite?460:850,Math.ceil(world.clientWidth*Math.min(lite?1.35:2,devicePixelRatio||1)))
  if(canvas.width!==size||canvas.height!==size){canvas.width=canvas.height=size;gl.viewport(0,0,size,size)}
  gl.uniform1f(wind,satelliteTime?0:(skySeconds/540)%1);gl.uniform4f(view,cos(lat),sin(lat),lon,lens())
  gl.uniform3fv(sun,light)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 draw.updateClouds=()=>{
  gl.activeTexture(gl.TEXTURE2)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,texWidth,texHeight,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(tex[2].buffer))
 }
 return draw
}
