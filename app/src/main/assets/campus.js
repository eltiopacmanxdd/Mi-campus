'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const names = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  const pad = n => String(n).padStart(2,'0');
  const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const short = {month:'short',day:'numeric'};
  const blank = () => ({name:'',uni:'',ready:false,classes:[],tasks:[]});
  const key = 'micampus.local.v1';
  const device=window.CampusDevice;
  const system=matchMedia('(prefers-color-scheme: dark)');
  const tabs=['day','schedule','todo','settings'];
  let me=blank(),theme='system',reduced=false,avatar='',editPhoto='';
  try{
    const p=JSON.parse(localStorage.getItem(key));
    if(p && Array.isArray(p.classes) && Array.isArray(p.tasks))me=p;
    avatar=localStorage.getItem('campus.avatar')||'';
    theme=localStorage.getItem('campus.theme')||'system';
    reduced=localStorage.getItem('campus.reduce')==='true';
  }catch{$('warning').hidden=false}
  function save(k,value){
    try{localStorage.setItem(k,value);return true}catch{$('warning').hidden=false;return false}
  }
  let data=me,demo=false,screen='welcome',editing=null,previous='welcome',timer,photoURL='',scanId=0,worker,requestId=0;
  const now=()=>demo?new Date(2026,11,14,7,40):new Date();
  function syncReminders(){
    if(!device||demo||!me.ready)return;
    const classes=me.classRem?me.classes.map(c=>[c.name,c.day,c.time]):[];
    const tasks=me.taskRem?me.tasks.filter(t=>!t.done).map(t=>[t.name,t.date,t.time]):[];
    device.plan(JSON.stringify({classes,tasks}));
  }
  function persist(){
    if(!demo&&save(key,JSON.stringify(me)))syncReminders();
  }
  function paint(){
    const dark=theme==='dark'||(theme==='system'&&(device?device.isNight():system.matches));
    document.documentElement.classList.toggle('dark',dark);
    document.documentElement.classList.toggle('reduce',reduced);
    document.querySelector('meta[name=theme-color]').content=dark?'#101f20':'#f8faf5';
    $('reduce').checked=reduced;
    document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===theme)));
    if(device)device.appearance(dark,tabs.includes(screen));
  }
  system.addListener(paint);
  window.systemMode=()=>paint();
  document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{
    theme=b.dataset.theme;save('campus.theme',theme);paint()
  });
  $('reduce').onchange=()=>{reduced=$('reduce').checked;save('campus.reduce',String(reduced));paint()};
  function portrait(id,img,name){
    const dst=$(id);dst.replaceChildren();
    if(img && img.startsWith('data:image/jpeg;base64,')){
      const image=new Image();image.alt='';image.src=img;dst.append(image)
    }else dst.textContent=(name||'U').slice(0,1).toUpperCase();
  }
  function show(next){
    if(screen==='upload' && next!=='upload'){
      scanId++;if(worker)worker.terminate();worker=null;
      if(photoURL)URL.revokeObjectURL(photoURL);photoURL='';
      $('schedulePhoto').removeAttribute('src');$('lines').value='';
    }
    if(screen==='moodle'&&next!=='moodle'){$('url').value='';requestId++}
    if(next==='welcome' && me.ready)next='day';
    screen=next;
    const main=tabs.includes(next);
    document.querySelectorAll('.screen').forEach(s=>s.hidden=s.id!==next);
    $('tabs').hidden=!main;
    document.querySelector('main').classList.toggle('browsing',main);
    document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    $('return').hidden=main||next==='welcome';
    $('demoNotice').hidden=!main||!demo;
    $('feedback').hidden=true;
    $('avatar').hidden=!main||next==='settings';
    if(main){portrait('avatar',demo?'':avatar,data.name);render()}
    paint();
    document.title='Mi campus · '+$(next).querySelector('h1').textContent;
    window.scrollTo(0,0);
  }
  function exitDemo(){demo=false;data=me;show('welcome')}
  function back(){
    if(screen==='editor'||screen==='profile')show(previous);
    else if(screen==='moodle')show('todo');
    else if(screen==='upload')show('schedule');
    else if(screen==='day'&&demo)exitDemo();
    else if(tabs.includes(screen)&&screen!=='day')show('day');
    else return false;
    return true;
  }
  window.campusBack=back;
  $('return').onclick=back;
  document.addEventListener('keydown',e=>{if(e.key==='Escape')back()});
  $('demoNotice').onclick=exitDemo;
  $('avatar').onclick=()=>show('settings');
  $('nextClass').onclick=()=>show('schedule');
  $('moreTasks').onclick=()=>show('todo');
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
  function profile(origin){
    previous=origin;
    $('nickname').value=data.name;$('campus').value=data.uni;
    const established=data.ready||demo;
    $('profileTitle').textContent=established?'Editar perfil':'¡Te damos la bienvenida!';
    $('profileIntro').textContent=demo?'Perfil de ejemplo. Los cambios son temporales.':established?'Edita los datos de este dispositivo.':'Puedes empezar sin completar estos datos.';
    $('saveProfile').firstChild.textContent=established?'Guardar cambios ':'Ir a mi día ';
    $('birth').max=iso(new Date());
    $('birth').disabled=established;
    $('birth').value=data.birth||'';
    $('birthWrap').hidden=established&&!data.birth;
    $('birthHelp').textContent=established?'Fecha fijada al crear el perfil.':'Solo puedes ponerla al crear el perfil. Después quedará bloqueada, incluso si la dejas vacía.';
    editPhoto=demo?(data.avatar||''):avatar;updatePhoto();show('profile')
  }
  function updatePhoto(){portrait('photo',editPhoto,$('nickname').value);$('removePic').hidden=!editPhoto}
  $('nickname').oninput=()=>{if(!editPhoto)updatePhoto()};
  $('camera').hidden=!device;
  $('camera').onclick=()=>device.camera();
  window.profileCamera=value=>{
    if(screen!=='profile')return;
    if(!value)return flash('Usa Elegir foto para seleccionar una imagen.');
    editPhoto='data:image/jpeg;base64,'+value;updatePhoto()
  };
  $('choosePic').onclick=()=>$('photoInput').click();
  $('removePic').onclick=()=>{editPhoto='';updatePhoto()};
  // Remove long, straight table rules only from the copy sent to OCR.
  function cleanGrid(ctx,w,h){
    const image=ctx.getImageData(0,0,w,h), pix=image.data;
    const cols=new Uint16Array(w),rows=new Uint16Array(h);
    let dark=0;
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
      if(pix[k]+pix[k+1]+pix[k+2]<510){rows[y]++;cols[x]++;dark++}
    }
    if(dark>w*h*.43)return;
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
      if(cols[x]>h*.62||rows[y]>w*.62)pix[k]=pix[k+1]=pix[k+2]=255;
    }
    ctx.putImageData(image,0,0);
  }
  async function imageCanvas(file,size,square){
    if(file.size>20*1024*1024)throw Error('Usa una foto de menos de 20 MB.');
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=url;await img.decode();
      const w=img.naturalWidth,h=img.naturalHeight,side=Math.min(w,h);
      const factor=Math.min(2,size/Math.max(w,h));
      const c=document.createElement('canvas');c.width=square?size:Math.round(w*factor);c.height=square?size:Math.round(h*factor);
      const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
      if(square)ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,size,size);
      else {
        ctx.drawImage(img,0,0,c.width,c.height);
        cleanGrid(ctx,c.width,c.height);
      }
      return c;
    }finally{URL.revokeObjectURL(url)}
  }
  $('photoInput').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
      const c=await imageCanvas(f,320,true);
      if(screen==='profile'){editPhoto=c.toDataURL('image/jpeg',.85);updatePhoto()}
    }catch{flash('Usa una imagen JPG o PNG de menos de 20 MB.')}
  };
  function start(){demo=false;data=me;me.ready?show('day'):profile('welcome')}
  $('useMine').onclick=$('start').onclick=start;
  $('editProfile').onclick=()=>profile('settings');
  $('personal').onsubmit=e=>{
    e.preventDefault();
    const first=!data.ready&&!demo;
    if(first&&$('birth').value&&!confirm('¿Guardar esta fecha de nacimiento? No se podrá cambiar después.'))return;
    if(first)data.birth=$('birth').value;
    data.name=$('nickname').value.trim();data.uni=$('campus').value;
    if(demo)data.avatar=editPhoto;
    else if(save('campus.avatar',editPhoto))avatar=editPhoto;
    data.ready=true;persist();show(first?'day':'settings');
  };
  $('example').onclick=()=>{
    demo=true;
    data={name:'Alex',uni:'UCE',classes:[
      {name:'Física',day:1,time:'08:00',room:'Aula 204'},
      {name:'Álgebra',day:1,time:'10:30',room:'Aula 108'}],
      tasks:[{name:'Subir el informe de cinemática',date:'2026-12-14',time:'11:00',done:false},
      {name:'Preparar la exposición de Pedagogía',date:'2026-12-15',time:'13:00',done:false}]};
    show('day');
  };
  function nextClass(c,ref){
    const d=new Date(ref);
    const [h,m]=c.time.split(':').map(Number);
    d.setDate(d.getDate()+(c.day-ref.getDay()+7)%7);
    d.setHours(h,m,0,0);
    if(d.getTime()+60000<=ref.getTime()) d.setDate(d.getDate()+7);
    return d;
  }
  function flash(text){
    const msg=$('feedback');
    clearTimeout(timer);msg.textContent=text;msg.hidden=false;
    timer=setTimeout(()=>msg.hidden=true,2200);
  }
  function node(tag,cls,body){
    const x=document.createElement(tag);x.className=cls;
    if(body!=null)x.textContent=body;
    return x;
  }
  function row(parent,kind,item,subtitle,isLate){
    const box=node('div','item');
    if(kind==='tasks'){
      const label=node('label','tick'), cb=node('input','');
      cb.type='checkbox';cb.checked=item.done;
      cb.setAttribute('aria-label','Completar '+item.name);
      cb.onchange=()=>{item.done=cb.checked;persist();render();flash(item.done?'Tarea completada':'Tarea pendiente')};
      label.append(cb);box.append(label);
    }
    const button=node('button','rowtext'+(item.done?' completed':isLate?' overdue':''));
    const title=node('span','',item.name);
    title.append(node('small','',subtitle));
    button.setAttribute('aria-label','Editar '+item.name+', '+subtitle);
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(icon.namespaceURI,'use');use.setAttribute('href','#edit');icon.append(use);
    button.append(title,icon);
    button.onclick=()=>edit(kind,item);
    box.append(button);parent.append(box);
  }
  function render(){
    if(screen==='settings'){settings();return}
    const d=now();
    $('date').textContent=(data.uni && data.uni!=='Otra'?data.uni+' · ':'')+d.toLocaleDateString('es-EC',{...short,weekday:'long'});
    $('hello').textContent=data.name?'Hola, '+data.name:'Mi día';
    $('useMine').hidden=!demo;
    const sorted=data.classes.map(item=>({item,at:nextClass(item,d)})).sort((a,b)=>a.at-b.at);
    if(sorted.length){
      const {item,at}=sorted[0],mins=Math.max(0,Math.ceil((at-d)/60000));
      $('when').textContent=mins===0?'Empieza ahora':mins<60?'En '+mins+' min':'Próxima clase';
      $('subject').textContent=item.name;
      $('at').textContent=(iso(at)===iso(d)?'Hoy':at.toLocaleDateString('es-EC',{...short,weekday:'long'}))+' · '+item.time+(item.room?' · '+item.room:'');
    }else{
      $('when').textContent='Tu semana';$('subject').textContent='Crea tu horario';$('at').textContent='Añade clases o importa una foto';
    }
    $('week').replaceChildren();$('classes').replaceChildren();
    for(let i=1;i<=7;i++){
      const weekDay=i%7;
      const entries=data.classes.filter(c=>c.day===weekDay).sort((a,b)=>a.time.localeCompare(b.time));
      if(!entries.length)continue;
      const title=names[weekDay];const list=node('div','list');
      $('week').append(node('h2','',title[0].toUpperCase()+title.slice(1)),list);
      for(const c of entries){
        const parts=c.time+(c.room?' · '+c.room:'');
        row(list,'classes',c,parts,false);
        if(weekDay===d.getDay())row($('classes'),'classes',c,parts,false);
      }
    }
    if(!$('classes').childElementCount)$('classes').append(node('p','empty','Sin clases registradas para hoy.'));
    if(!data.classes.length)$('week').append(node('p','empty','Todavía no hay clases. Añade una por día y se repetirá cada semana.'));
    const pending=data.tasks.filter(t=>!t.done);
    $('tasks').replaceChildren();$('allTasks').replaceChildren();$('completed').replaceChildren();
    $('todoTitle').textContent='Pendientes · '+pending.length;
    $('lastSync').textContent=data.last?'Última importación · '+new Date(data.last).toLocaleString('es-EC',{...short,hour:'2-digit',minute:'2-digit'}):'Importar fechas de entrega';
    const ordered=data.tasks.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
    for(const t of ordered){
      const date=new Date(t.date+'T'+t.time+':00');
      const late=!t.done&&date.getTime()+60000<=d.getTime();
      const day=t.date===iso(d)?'Hoy':date.toLocaleDateString('es-EC',date.getFullYear()===d.getFullYear()?short:{...short,year:'numeric'});
      const desc=(late?'Vencida · ':'')+day+' · '+t.time+(t.uid?' · Moodle':'');
      row($(t.done?'completed':'allTasks'),'tasks',t,desc,late);
      if(!t.done&&$('tasks').childElementCount<3)row($('tasks'),'tasks',t,desc,late)
    }
    for(const id of ['tasks','completed','allTasks'])if(!$(id).childElementCount)$(id).append(node('p','empty',id==='completed'?'Aquí verás las tareas que marques como hechas.':'Sin pendientes registrados. Revisa también tus cursos.'));
  }
  function edit(kind,item=null){
    previous=screen;editing={kind,item};
    const weekly=kind==='classes';
    $('recordTag').textContent=demo?'Ejemplo temporal':weekly?'Cada semana':'Registro manual';
    $('editTitle').textContent=(item?'Editar ':'Añadir ')+(weekly?'clase':'tarea');
    $('itemLabel').textContent=weekly?'Materia':'Tarea';
    $('itemName').placeholder=weekly?'Ej. Física':'Ej. Entregar el informe';
    $('itemName').value=item?.name||'';
    $('hour').value=item?.time||(weekly?'08:00':'23:59');
    $('room').value=item?.room||'';
    $('weekday').value=String(item?.day??now().getDay());
    $('due').value=item?.date||iso(now());
    $('dateField').hidden=weekly;
    $('due').disabled=weekly;$('due').required=!weekly;
    $('timeLabel').textContent=weekly?'Hora de inicio':'Hora de entrega';
    $('weekdayField').hidden=$('roomField').hidden=!weekly;
    $('remove').hidden=!item;
    $('remove').textContent='Eliminar';
    show('editor');
  }
  $('addClass').onclick=$('classPlus').onclick=()=>edit('classes');
  $('addTask').onclick=$('taskPlus').onclick=()=>edit('tasks');
  $('record').onsubmit=e=>{
    e.preventDefault();
    const {kind,item}=editing;
    const entry={name:$('itemName').value.trim(),time:$('hour').value};
    if(!entry.name){$('itemName').focus();return}
    if(kind==='classes')Object.assign(entry,{room:$('room').value.trim(),day:Number($('weekday').value)});
    else Object.assign(entry,{date:$('due').value,done:!!item?.done});
    if(item)Object.assign(item,entry);else data[kind].push(entry);
    persist();show(previous);flash(demo?'Ejemplo actualizado':$('warning').hidden?'Guardado en este dispositivo':'Actualizado en esta sesión');
  };
  $('remove').onclick=()=>{
    if($('remove').textContent==='Eliminar'){$('remove').textContent='Confirmar eliminación';return}
    const {kind,item}=editing;
    data[kind]=data[kind].filter(x=>x!==item);persist();show(previous);
  };
  function settings(){
    portrait('accountPhoto',demo?(data.avatar||''):avatar,data.name);
    $('accountName').textContent=data.name||'Mi perfil';
    $('accountUni').textContent=(data.uni?data.uni+' · ':'')+'Editar perfil';
    for(const k of ['classRem','taskRem']){
      $(k).checked=!!data[k];$(k).disabled=!device||demo;
    }
    $('notSettings').hidden=$('notTest').hidden=!device||demo;
    $('permission').textContent=demo?'Los avisos están inactivos en la demo.':!device?'Los avisos están disponibles en la APK de Android.':device.allowed()?'El sistema puede retrasar los avisos para ahorrar batería.':'Activa un aviso para permitir notificaciones. Si no aparece el permiso, revísalo en Android.';
  }
  for(const id of ['classRem','taskRem'])$(id).onchange=()=>{
    data[id]=$(id).checked;
    if(data[id]&&!device.allowed())device.authorize(false);
    persist();
  };
  $('notTest').onclick=()=>device.authorize(true);
  $('notSettings').onclick=()=>device.openNotifications();
  window.onPermission=ok=>{
    if(!ok){me.classRem=me.taskRem=false;persist();flash('Activa el permiso de notificaciones en Android.')}
    if(screen==='settings')settings()
  };
  function pick(parent,rows,describe){
    parent.replaceChildren();
    for(const x of rows){
      const [title,desc]=describe(x);
      const label=node('label','pickRow'),cb=node('input',''),span=node('span','',title);
      cb.type='checkbox';cb.checked=true;
      span.append(node('small','',desc));label.append(cb,span);parent.append(label);
    }
  }
  const selected=(list,items)=>items.filter((_,i)=>$(list).children[i].querySelector('input').checked);
  const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const dayNumber=s=>names.findIndex(day=>fold(day)===fold(s.replace(/[^a-záéíóúü]/gi,'')));
  const timeRx=/\b([01]?[0-9]|2[0-3])\s*[:h.]\s*([0-5][0-9])\b/i;
  // Column-based schedules are reconstructed by grouping OCR words by position.
  function grid(text,tsv){
    const words=(tsv||'').split('\n').map(s=>s.split('\t')).filter(x=>x[0]==='5'&&x[11]).map(x=>({s:x[11],x:+x[6]+x[8]/2,y:+x[7]+x[9]/2,h:+x[9]}));
    const heads=words.filter(w=>dayNumber(w.s)>=0);
    const cols=heads.filter(w=>Math.abs(w.y-heads[0].y)<=Math.max(w.h,heads[0].h)*1.4).sort((a,b)=>a.x-b.x);
    if(cols.length<2)return text;
    const threshold=cols[0].x-(cols[1].x-cols[0].x)*.52;
    const axis=words.filter(w=>w.x<threshold && w.y>cols[0].y && timeRx.test(w.s)).sort((a,b)=>a.y-b.y||a.x-b.x);
    const slots=axis.filter((w,i)=>!i||w.y-axis[i-1].y>Math.max(10,w.h));
    if(!slots.length)return text;
    const closest=(arr,axis,pt)=>arr.reduce((a,b)=>Math.abs(pt-b[axis])<Math.abs(pt-a[axis])?b:a);
    const out=[];
    for(const c of cols)for(const t of slots){
      const cell=words.filter(w=>w.x>=threshold&&w.y>cols[0].y+cols[0].h&&closest(cols,'x',w.x)===c&&closest(slots,'y',w.y)===t);
      const subject=cell.map(w=>w.s).join(' ').replace(/[|_]/g,' ').trim();
      if(/[a-záéíóú]{2}/i.test(subject))out.push([c.s,t.s.match(timeRx)[0],subject].join(', '));
    }
    return out.length?out.join('\n'):text;
  }
  function uniqueKey(c){return [c.day,c.time,fold(c.name)].join('|')}
  function parseLines(source){
    let current=-1,missed=0,duplicates=0,entries=[];
    const used=new Set(data.classes.map(uniqueKey));
    for(let line of source.split(/\r?\n/)){
      line=line.replace(/["|]/g,' ').trim();
      if(!line||/^d[ií]a[,;\s]+hora/i.test(line))continue;
      const day=line.match(/\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i);
      if(day){current=dayNumber(day[0]);line=line.replace(day[0],'').trim();if(!line)continue}
      const m=line.match(timeRx);
      if(!m||current===-1){missed++;continue}
      const time=pad(+m[1])+':'+m[2];
      const parts=line.replace(m[0],'').replace(timeRx,'').replace(/^\s*[,;:\-–\s]+/,'').trim().split(/[,;\t]+/).map(s=>s.trim()).filter(Boolean);
      let name=parts[0]||'',room=parts.slice(1).join(' ');
      const aula=name.match(/\s+(aula|lab(?:oratorio)?\.?)\s+.+$/i);
      if(aula&&!room){room=aula[0].trim();name=name.slice(0,aula.index)}
      if(!name||name.length>80||room.length>45){missed++;continue}
      const entry={name,time,day:current,room};
      if(used.has(uniqueKey(entry))){duplicates++;continue}
      entries.push(entry);used.add(uniqueKey(entry));
    }
    return {entries,duplicates,missed}
  }
  const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
  function asset(k){return device?device.asset(k):window.offlineOCR[k]}
  async function detect(c){
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    const png=new Uint8Array(await blob.arrayBuffer());
    const url=URL.createObjectURL(new Blob([atob(asset('core')),'\n',atob(asset('worker'))],{type:'application/javascript'}));
    try{
      const w=worker=new Worker(url);
      const result=await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error('timeout')),80000);
        w.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
        w.onerror=e=>{clearTimeout(timeout);reject(Error(e.message))};
        const wasm=bytes(asset('wasm')),model=bytes(asset('model'));
        w.postMessage({wasm,model,png},[wasm.buffer,model.buffer,png.buffer])
      }).finally(()=>{w.terminate();if(worker===w)worker=null});
      if(result.fail)throw Error(result.fail);
      return grid(result.text,result.tsv);
    }finally{URL.revokeObjectURL(url)}
  }
  let classList=[];
  $('importSchedule').onclick=()=>{
    $('pickSchedule').disabled=$('readLines').disabled=$('lines').disabled=false;
    $('classPreview').hidden=$('schedulePhoto').hidden=true;
    $('ocrStatus').textContent='';show('upload')
  };
  $('pickSchedule').onclick=()=>$('scheduleFile').click();
  $('lines').oninput=()=>{$('classPreview').hidden=true};
  $('scheduleFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    const id=++scanId;
    $('classPreview').hidden=true;$('lines').value='';$('schedulePhoto').hidden=true;
    $('pickSchedule').disabled=$('readLines').disabled=$('lines').disabled=true;
    try{
      if(file.type.startsWith('image/')||/\.(jpe?g|webp|png)$/i.test(file.name)){
        if(photoURL)URL.revokeObjectURL(photoURL);
        if(file.size>20*1024*1024)throw Error();
        $('schedulePhoto').src=photoURL=URL.createObjectURL(file);$('schedulePhoto').hidden=false;
        $('ocrStatus').textContent='Leyendo días, horas y materias en el dispositivo…';
        const canvas=await imageCanvas(file,1900,false);
        if(id!==scanId)return;
        const text=await detect(canvas);if(id!==scanId)return;
        $('lines').value=text.trim();
        $('ocrStatus').textContent=text.trim()?'Confirma las horas y las materias con la imagen antes de guardar.':'No se pudo reconocer el horario. Prueba una captura más clara.';
      }else{
        if(file.size>100000||!/\.(csv|txt)$/i.test(file.name))throw Error();
        const text=await file.text();if(id!==scanId)return;
        $('lines').value=text;$('ocrStatus').textContent='Archivo leído. Revisa el contenido.';
      }
    }catch{if(id===scanId)$('ocrStatus').textContent='No se pudo leer el archivo. Usa una foto nítida, CSV o TXT, o escribe las clases.'}
    finally{if(id===scanId)$('pickSchedule').disabled=$('readLines').disabled=$('lines').disabled=false}
  };
  $('readLines').onclick=()=>{
    const parsed=parseLines($('lines').value);classList=parsed.entries;
    $('classPreview').hidden=false;
    $('classReport').textContent=classList.length+' nuevas · '+parsed.duplicates+' repetidas · '+parsed.missed+' líneas sin reconocer. '+(classList.length?'Marca solo las correctas.':'Corrige el texto y vuelve a revisar.');
    pick($('parsedClasses'),classList,x=>[x.name,[names[x.day],x.time,x.room].filter(Boolean).join(' · ')]);
    $('saveClasses').hidden=!classList.length;
    $('classPreview').scrollIntoView({block:'nearest'});
  };
  $('saveClasses').onclick=()=>{
    const fresh=selected('parsedClasses',classList);if(!fresh.length)return flash('Elige al menos una clase.');
    data.classes.push(...fresh);persist();show('schedule');flash('Clases añadidas · '+fresh.length)
  };
  let events=[];
  function parseStamp(field){
    const m=field.value.trim().match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/i);
    if(!m)return null;
    const [y,mo,d,h,min,sec]=[+m[1],+m[2],+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)];
    const wall=Date.UTC(y,mo-1,d,h,min,sec);
    if(mo<1||mo>12||d<1||new Date(wall).getUTCDate()!==d||h>23||min>59||sec>59)return null;
    if(!m[4])return new Date(y,mo-1,d,23,59);
    if(m[7])return new Date(wall);
    const tz=field.params.match(/TZID="?([^";]+)/i);
    if(!tz)return new Date(y,mo-1,d,h,min,sec);
    try{
      const dtf=new Intl.DateTimeFormat('en-GB',{timeZone:tz[1],hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
      let t=wall;
      for(let i=0;i<2;i++){
        const q={};for(const part of dtf.formatToParts(t))q[part.type]=Number(part.value);
        t+=wall-Date.UTC(q.year,q.month-1,q.day,q.hour%24,q.minute,q.second);
      }
      return new Date(t);
    }catch{return null}
  }
  function fromICS(text){
    if(!/BEGIN:VCALENDAR/i.test(text)||!(/END:VCALENDAR/i.test(text)))throw Error('invalid');
    const blocks=text.replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split(/BEGIN:V(?:EVENT|TODO)\s*\n/i).slice(1);
    const entries=new Map();let skipped=0,unchanged=0;
    for(const block of blocks){
      const props={};
      for(const line of block.split('\n')){
        if(/^(?:BEGIN:|END:)/i.test(line))break;
        const p=line.indexOf(':');if(p<0)continue;
        const params=line.slice(0,p);
        props[params.split(';')[0].toUpperCase()]={value:line.slice(p+1),params}
      }
      const stamp=props.DUE||props.DTSTART;
      const name=(props.SUMMARY?.value||'').replace(/\\n/gi,' ').replace(/\\([\\;,])/g,'$1').trim().slice(0,80);
      const dt=stamp&&parseStamp(stamp);
      if(!name||!dt||props.STATUS?.value==='CANCELLED'||props.RRULE){skipped++;continue}
      const date=iso(dt),time=pad(dt.getHours())+':'+pad(dt.getMinutes());
      const uid=(props.UID?.value||name+date+time).slice(0,450)+'|'+(props['RECURRENCE-ID']?.value||'');
      const old=data.tasks.find(x=>x.uid===uid);
      if(old&&old.name===name&&old.date===date&&old.time===time){unchanged++;continue}
      entries.set(uid,{name,date,time,uid,done:!!old?.done});
    }
    return {changes:Array.from(entries.values()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)),skipped,unchanged}
  }
  function reviewICS(text){
    $('calReview').hidden=true;
    try{
      const parsed=fromICS(text);
      events=parsed.changes;
      $('calendarStatus').textContent=events.length+' eventos nuevos o actualizados · '+parsed.unchanged+' sin cambios · '+parsed.skipped+' omitidos. Selecciona las entregas. Se usa el inicio del evento en hora local y las 23:59 para eventos de día completo.';
      if(!events.length)return;
      pick($('parsedTasks'),events,x=>[x.name,(data.tasks.some(t=>t.uid===x.uid)?'Actualizar · ':'')+x.date+' · '+x.time]);
      $('calReview').hidden=false;$('calendarStatus').scrollIntoView({block:'start'});
    }catch{$('calendarStatus').textContent='No es un calendario válido. Elige un archivo .ics exportado desde Moodle.'}
  }
  $('openCal').onclick=()=>{
    events=[];$('calendarStatus').textContent='';$('calReview').hidden=true;$('urlBox').hidden=!device||demo;
    $('getEvents').disabled=false;show('moodle')
  };
  $('pickCalendar').onclick=()=>$('calendarFile').click();
  $('calendarFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    const id=++requestId;$('calReview').hidden=true;$('getEvents').disabled=false;
    if(file.size>2097152){$('calendarStatus').textContent='Elige un calendario menor de 2 MB.';return}
    try{const text=await file.text();if(screen==='moodle'&&id===requestId)reviewICS(text)}
    catch{$('calendarStatus').textContent='No se pudo abrir ese calendario.'}
  };
  $('getEvents').onclick=()=>{
    const url=$('url').value.trim();
    if(!url.toLowerCase().startsWith('https://'))return flash('Pega el enlace HTTPS de exportación de Moodle.');
    $('getEvents').disabled=true;$('calReview').hidden=true;$('url').value='';
    $('calendarStatus').textContent='Consultando el calendario…';
    device.calendar(url,++requestId)
  };
  window.calendarResult=(id,encoded)=>{
    if(screen!=='moodle'||id!==requestId)return;
    $('getEvents').disabled=false;
    if(encoded)reviewICS(new TextDecoder().decode(bytes(encoded)));
    else $('calendarStatus').textContent='No se pudo consultar el enlace. Usa la URL privada de exportación de Moodle o descarga el archivo .ics.';
  };
  $('saveEvents').onclick=()=>{
    const changes=selected('parsedTasks',events);if(!changes.length)return flash('Selecciona las entregas que quieres guardar.');
    for(const x of changes){
      const old=data.tasks.find(t=>t.uid===x.uid);
      if(old)Object.assign(old,x);else data.tasks.push(x)
    }
    data.last=Date.now();persist();show('todo');flash('Calendario actualizado · '+changes.length)
  };
  function refresh(){
    if(tabs.includes(screen)&&!demo&&!document.hidden)render()
  }
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,60000);
  show(me.ready?'day':'welcome');
  syncReminders();
})();
