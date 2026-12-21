
/* MKM Quiz V27: winter default, shared theme, lazy decorative snow. */
(function(){
 'use strict';
 const root=document.documentElement, key='mkm-quiz-theme-v27';
 const themes=[['winter','❄️ ธีมหิมะ (Winter Wonderland)'],['cute','💜 ธีมน่ารัก (MKM Cute)'],['original','ธีมเดิม (V23)']];
 const allowed=new Set(themes.map(t=>t[0]));
 const normalize=(g)=>({mkmTheme:allowed.has(g?.mkmTheme)?g.mkmTheme:'winter',mkmSnow:g?.mkmSnow!==false});
 let pref=normalize(null),activeRoom=null,viewName='student',role='student';
 // Cache is a fallback only. Cloud document is the shared source of truth.
 let cloud=null, unsubscribe=null, generation=0, writeToken=0, pending=0;
 let online=false, cloudError=false, unsaved=false;
 let cloudStatus='กำลังรอเชื่อมต่อ Firebase';
 try{pref=normalize(JSON.parse(localStorage.getItem(key)||'null'));}catch{}
 function store(){try{localStorage.setItem(key,JSON.stringify(pref));}catch{}}
 function syncGlobalControls(){
  const host=document.getElementById('mkm24-theme-settings');
  if(!host)return;
  const f=find('mkm24-global',host);
  if(f.theme)f.theme.value=pref.mkmTheme;
  if(f.snow)f.snow.checked=pref.mkmSnow;
  refresh('mkm24-global',host);
 }
 function status(message){
  cloudStatus=message;
  const el=document.getElementById('mkm25-cloud-status');
  if(el&&el.textContent!==message)el.textContent=message;
  const button=document.getElementById('mkm25-save-default');
  if(button)button.disabled=role!=='admin'||!cloud;
 }
 function acceptRemote(cfg){
  pref=normalize(cfg); unsaved=false; store(); syncGlobalControls();draw();
 }
 function disconnectCloud(){
  generation++;pending=0;online=false;cloudError=false;unsaved=false;
  if(typeof unsubscribe==='function')unsubscribe();
  unsubscribe=null;cloud=null;status('กำลังรอเชื่อมต่อ Firebase');
 }
 function connectCloud(adapter){
  disconnectCloud();
  if(!adapter||typeof adapter.subscribe!=='function'||typeof adapter.save!=='function')return;
  cloud=adapter;
  const myGeneration=generation;
  status('กำลังโหลดธีมจาก Firebase…');
  try{
   unsubscribe=adapter.subscribe(snapshot=>{
    if(myGeneration!==generation)return;
    const cached=!!snapshot.fromCache;
    // Local optimistic snapshots are not server confirmations.
    if(snapshot.hasPendingWrites){
     if(pending)status(cached?'ออฟไลน์ • รอซิงก์ Firebase':'กำลังบันทึกธีมไปยัง Firebase…');
     return;
    }
    online=!cached;cloudError=false;
    if(pending){
     status(cached?'ออฟไลน์ • รอซิงก์ Firebase':'กำลังบันทึกธีมไปยัง Firebase…');
     return;
    }
    if(snapshot.exists&&snapshot.data?.mkmThemeVersion===27){
     // A cache miss must never reset the previously loaded theme.
     if(!unsaved||!cached)acceptRemote(snapshot.data);
     status(cached?'ใช้ธีมล่าสุดจากแคช • รอเชื่อมต่อ':'ซิงก์ธีมกับ Firebase แล้ว');
    }else{
     // Use V27 winter default until Admin explicitly publishes a V27 choice.
     status(cached?'ใช้ธีมในเครื่อง • รอเชื่อมต่อ':'ธีมหิมะเป็นค่าเริ่มต้น V28 • เลือกธีมหรือกดบันทึก');
    }
   },error=>{
    if(myGeneration!==generation)return;
    online=false;cloudError=true;
    status('อ่านธีมจาก Firebase ไม่สำเร็จ • ใช้ธีมในเครื่อง');
    console.warn('Theme sync read failed:',error?.code||error?.message||error);
   })||null;
  }catch(error){
   cloudError=true;status('เชื่อมต่อธีม Firebase ไม่สำเร็จ • ใช้ธีมในเครื่อง');
   console.warn('Theme sync initialization failed:',error?.code||error?.message||error);
  }
 }
 async function saveDefault(config){
  if(role!=='admin')return false;
  pref=normalize(config);unsaved=true;syncGlobalControls();draw();
  // Do not silently publish defaults from students or automatic page loads.
  if(!cloud){store();status('ยังไม่เชื่อม Firebase • จำธีมไว้ในเครื่องก่อน');return false;}
  const adapter=cloud, myGeneration=generation, id=++writeToken, desired={...pref};
  pending=id;
  status(online?'กำลังบันทึกธีมไปยัง Firebase…':'รอการเชื่อมต่อ • กำลังส่งธีม');
  try{
   await adapter.save(desired);
   if(myGeneration!==generation||pending!==id)return false;
   pending=0;unsaved=false;
   pref=desired;store();syncGlobalControls();draw();
   status(cloudError?'บันทึกธีมแล้ว • การอ่านอัตโนมัติยังไม่พร้อม':'บันทึกธีมบน Firebase แล้ว ✓');
   return true;
  }catch(error){
   if(myGeneration!==generation||pending!==id)return false;
   pending=0;
   status('บันทึกไม่สำเร็จ • ยังไม่เปลี่ยนธีมกลาง กดบันทึกเพื่อลองใหม่');
   console.warn('Theme sync write failed:',error?.code||error?.message||error);
   return false;
  }
 }
 function draw(){
  const v=activeRoom||pref;
  const snow=v.mkmTheme==='winter'&&v.mkmSnow?'on':'off';
  if(root.dataset.mkmTheme!==v.mkmTheme)root.dataset.mkmTheme=v.mkmTheme;
  if(root.dataset.mkmSnow!==snow)root.dataset.mkmSnow=snow;
  if(snow==='on')ensureSnow();
 }
 function optionsHTML(prefix,config=pref){
  const cfg=normalize(config);
  return '<div class="mkm24-config"><label for="'+prefix+'-theme">ธีมการแสดงผล</label><select id="'+prefix+'-theme" class="mkm24-select">'+themes.map(([id,caption])=>'<option value="'+id+'" '+(id===cfg.mkmTheme?'selected':'')+'>'+caption+'</option>').join('')+'</select><label class="mkm24-snow-option" id="'+prefix+'-snow-row" '+(cfg.mkmTheme==='winter'?'':'hidden')+'><input type="checkbox" id="'+prefix+'-snow" '+(cfg.mkmSnow?'checked':'')+'> <span>เปิดหิมะตกเคลื่อนไหว</span></label></div>';
 }
 function find(prefix,host=document){
  return {theme:host.querySelector('#'+prefix+'-theme'),snow:host.querySelector('#'+prefix+'-snow'),row:host.querySelector('#'+prefix+'-snow-row')};
 }
 function getConfig(prefix,host=document){
  const f=find(prefix,host);
  return f.theme?normalize({mkmTheme:f.theme.value,mkmSnow:f.snow?f.snow.checked:pref.mkmSnow}):{...pref};
 }
 function refresh(prefix,host=document){const f=find(prefix,host);if(f.row&&f.theme)f.row.hidden=f.theme.value!=='winter';}
 function bindConfig(prefix,host=document,saveDefault=false){
  const f=find(prefix,host);if(!f.theme)return;
  const update=()=>{refresh(prefix,host);if(saveDefault)saveGlobalFromControls(prefix,host);};
  f.theme.onchange=update;if(f.snow)f.snow.onchange=update;refresh(prefix,host);
 }
 function saveGlobalFromControls(prefix,host=document){return saveDefault(getConfig(prefix,host));}
 function resetConfig(prefix,host=document){
  const f=find(prefix,host);if(!f.theme)return;
  f.theme.value=pref.mkmTheme;if(f.snow)f.snow.checked=pref.mkmSnow;bindConfig(prefix,host);
 }
 function setView(view,mode){
  viewName=view;role=mode==='admin'||mode==='admin-testing'?'admin':'student';
  if(view!=='live-game'&&view!=='student-team-join'){activeRoom=null;delete root.dataset.mkmPhase;}
  const settings=document.getElementById('mkm24-theme-settings');if(settings){const hidden=role!=='admin'||!['admin-dashboard','project-detail','quiz-results'].includes(viewName);if(settings.hidden!==hidden)settings.hidden=hidden;}
  status(cloudStatus);draw();
 }
 function applyRoom(g){
  activeRoom=allowed.has(g?.mkmTheme)?normalize(g):null;const phase=String(g?.status||'lobby');if(root.dataset.mkmPhase!==phase)root.dataset.mkmPhase=phase;draw();
 }
 function applyLiveRoom(g){if(viewName==='live-game')applyRoom(g);}
 function clearRoom(){activeRoom=null;delete root.dataset.mkmPhase;draw();}
 // Global default is shared; per-room controls never write the global document.
 function ensureSnow(){
  const layer=document.getElementById('mkm24-snow-layer');
  if(layer&&!layer.childElementCount){
   const frag=document.createDocumentFragment();
   // A bounded amount of decorative particles. Negative delays prevent a burst every render.
   for(let i=0;i<32;i++){
    const flake=document.createElement('span');flake.className='mkm24-flake';flake.textContent=i%5===0?'❄':'•';
    const x=((i*37+9)%100)+.35,size=7+(i*11)%12,duration=8+(i*3)%9;
    flake.style.cssText='--fx:'+x+'%;--fs:'+size+'px;--fd:'+duration+'s;--delay:-'+(i*1.87%duration).toFixed(2)+'s;--drift:'+((i%2?-1:1)*(15+(i*7)%37))+'px;--fo:'+(0.24+(i%5)*.1)+';';
    frag.append(flake);
   }
   layer.append(frag);
  }
 }
 function init(){
  const global=document.getElementById('mkm24-theme-settings');
  if(global){
   global.innerHTML=optionsHTML('mkm24-global')+'<div class="mkm25-cloud-row"><span id="mkm25-cloud-status" role="status" aria-live="polite"></span><button type="button" id="mkm25-save-default" class="mkm25-cloud-save" disabled>บันทึกธีมกลาง</button></div>';
   bindConfig('mkm24-global',global,true);
   const button=document.getElementById('mkm25-save-default');
   if(button)button.onclick=()=>saveGlobalFromControls('mkm24-global',global);
   status(cloudStatus);
  }
  draw();
  document.addEventListener('visibilitychange',()=>{root.dataset.mkmPaused=document.hidden?'1':'0';});
 }
 window.MKMTheme=Object.freeze({normalize,optionsHTML,getConfig,bindConfig,resetConfig,setView,applyRoom,applyLiveRoom,clearRoom,connectCloud,disconnectCloud,getDefault:()=>({...pref})});
 init();
})();

