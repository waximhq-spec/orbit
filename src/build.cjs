const fs=require('fs'),icons=require('lucide')
let read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
let html=read('index.html').replace('JSAPP',()=>read('sync.js')+'\n'+read('app.js')).replace(/@([A-Z]\w*)/g,(m,n)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[n].map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>')
const bundle=require('esbuild').buildSync({entryPoints:['@supabase/realtime-js'],bundle:true,format:'iife',globalName:'OrbitRealtime',minify:true,write:false,platform:'browser'}).outputFiles[0].text
html=html.replace('<script>',()=>'<script>'+bundle+'</script><script>')
fs.writeFileSync('../docs/index.html',html.replace('CITYINDEX',()=>read('cities.json').replaceAll('<','\\u003c')).replace('FONT',base('../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')).replace("'DAY'","'data:image/jpeg;base64,"+base('day.jpg')+"'").replace("'NIGHT'","'data:image/png;base64,"+base('night.png')+"'").replace("'CLOUD'","'data:image/png;base64,"+base('clouds.png')+"'"))
fs.appendFileSync('../docs/index.html','<!-- Earth textures: https://threejs.org/examples/textures/planets/ (earth_atmos_2048.jpg, earth_lights_2048.png, earth_clouds_1024.png)\n'+read('../node_modules/lucide/LICENSE')+'\n'+read('../node_modules/@fontsource-variable/manrope/LICENSE')+'-->')

