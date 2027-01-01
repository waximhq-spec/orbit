// Each camera action has a separate library input. Capture stays in the tap gesture.
function photoControls(root){
 for(const field of root.querySelectorAll('input[type=file][accept="image/*"]:not([data-ready])')){
  field.dataset.ready='1';field.hidden=true
  const pair=document.createElement('div')
  pair.className='photoButtons'
  pair.innerHTML='<button type=button class=soft>@Camera Camera</button><button type=button class=soft>@Images Gallery</button><input type=file accept="image/*" capture="environment" data-ready hidden><small></small>'
  const label=field.closest('label')
  ;(label||field).after(pair)
  const [take,choose]=pair.querySelectorAll('button'),camera=pair.querySelector('input')
  camera.onchange=()=>{
   if(!camera.files.length)return
   field.files=camera.files
   field.dispatchEvent(new Event('change',{bubbles:true}))
   camera.value=''
  }
  take.onclick=()=>{window.orbitCameraTap?.();camera.click()}
  choose.onclick=()=>field.click()
  field.addEventListener('change',()=>{pair.querySelector('small').textContent=field.files.length?'Photo selected':''})
 }
}
function snap(){
 sheet('Send a photo','<div id=snapPreview>@Camera</div><div id=shotButtons><input id=snapFile type=file accept="image/*"></div><input id=snapCaption maxlength=120 placeholder="Add a caption (optional)"><button disabled class=primary id=sendShot>@Send Send to '+byName(1-me)+'</button><small>This replaces the photo on their Orbit widget. The caption may appear on their lock screen.</small>',()=>dlg.close())
 dlg.classList.remove('nested')
 const file=$('#snapFile'),send=$('#sendShot'),preview=$('#snapPreview'),take=$('#shotButtons button')
 let data='',generation=0
 file.onchange=async()=>{
  const f=file.files[0]
  if(!f)return
  const token=++generation;send.disabled=true
  preview.textContent='Preparing photo…'
  try{
   const image=await shrink(f,480)
   if(token!==generation||!file.isConnected)return
   data=image
   preview.innerHTML='<img src="'+image+'" alt="Photo preview">'
   take.innerHTML='@Camera Retake';send.disabled=false
  }catch{preview.textContent='Could not open this photo. Try another one.'}
 }
 send.onclick=async()=>{
  if(!data||send.disabled)return
  const shot={img:data,text:$('#snapCaption').value.trim(),at:Date.now()}
  if(save('postcard'+me,shot)===false)return info('Reconnect to send this photo.')
  send.disabled=true;send.textContent='Sending…'
  await chain
  if(!send.isConnected||!dlg.open)return
  if(state['postcard'+me]===shot){dlg.close();msg('Photo sent')}
  else{send.disabled=false;send.textContent='Try again'}
 }
 take.click()
}
$('#snap').onclick=snap
