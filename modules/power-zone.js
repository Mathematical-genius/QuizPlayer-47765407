// MKM V29 Power Zone: pure game-state reducer; no timers or Firestore traffic here.
const POWER=[
['steal','👻','ขโมยตัวละคร','ย้ายตัวละครไปกล่องเฉลย','target'],
['morph','🎭','แปลงร่าง','เปลี่ยนชื่อเล่นและตัวละคร','morph'],
['giant','🦖','ร่างยักษ์','กล่องชื่อสูงและตัวละครใหญ่ขึ้น 2 เท่า'],
['party','🪩','ปาร์ตี้ส่วนตัว','เพิ่มท่าเต้นประจำตัว'],
['rainbow','🌈','กล่องชื่อสายรุ้ง','กล่องสีรุ้งจนจบเกม'],
['shrink','🤏','พลังย่อส่วน','ย่อตัวละครเพื่อน','target'],
['swap','🔄','สลับร่าง','สลับตัวละครกับเพื่อน','target'],
['shield','🛡️','โล่พิทักษ์','ป้องกันพลังป่วน 1 ครั้ง'],
['liberate','🕊️','ผู้ปลดปล่อย','คืนตัวละครและล้างคำสาปทุกคน'],
['egg','🥚','คำสาปไข่','เปลี่ยนเพื่อนเป็นไข่','target'],
['ice','🧊','ยุคน้ำแข็ง','ห่อหุ้มตัวละครในน้ำแข็ง','target'],
['flip','🙃','กลับหัว','กลับหัวตัวละครเพื่อน','target'],
['pet','🐉','สัตว์เลี้ยงคู่ใจ','มังกรคู่ใจ'],
['clone','👯','ร่างแยก','เพิ่มตัวละครอีก 2 ตัว'],
['evolve','🧬','วิวัฒนาการ','เพิ่มระดับร่าง สูงสุด 3 ระดับ']
];
const MARKET=[
['decoy','🪆','ตุ๊กตาตัวแทน','ถูกขโมยแทนตัวจริง 1 ครั้ง',5],
['key','🔑','กุญแจผี','คืนตัวละครที่ถูกขโมย',5],
['cure','🧪','ยาแก้คำสาป','ล้างสถานะผิดปกติ',4],
['mirror','🌀','กระจกสะท้อน','สะท้อนพลังป่วน 1 ครั้ง',8],
['zombie','🧟','เชื้อซอมบี้','เปลี่ยนเพื่อนเป็นซอมบี้',7,'target'],
['magnet','🧲','แม่เหล็ก','คัดลอกหนึ่งการตกแต่งจากเพื่อน',10,'copy'],
['mask','🎭','หน้ากากเลียนแบบ','ใช้รูปลักษณ์ของอันดับ 1',6],
['mutate','🧬','น้ำยากลายพันธุ์','เพิ่มเขา ปีก หรือหาง',8],
['box','📦','กล่องจำศีล','ขังตัวละครในกล่อง',5,'target'],
['wand','🧙','ไม้กายสิทธิ์','เปลี่ยนเป็นกบหรือเห็ด',8,'target'],
['rewind','⌛','นาฬิกาย้อนเวลา','ย้อนสถานะป่วนล่าสุด',10],
['diamond','💎','เพชรอมตะ','ป้องกันพลังป่วนจนจบเกม',15],
['blackhole','🕳️','หลุมดำ','ดูดตัวละครทั้งห้อง 3 วินาที',12],
['meteor','☄️','อุกกาบาต','ล้างพลังและการตกแต่งทั้งหมด',25],
['pirate','👑','มงกุฎโจรสลัด','จองสิทธิ์ว่างในข้อปัจจุบัน หัก 15P เฉพาะเมื่อได้รับสิทธิ์',15],
['dragon','🐲','มังกรผู้พิทักษ์','ป้องกัน 2 ครั้ง พร้อมมังกร',15],
['savior','🦸','ผู้กอบกู้โลก','ล้างคำสาปทุกคน',12]
];
const MODES=[['total','Top 3 คะแนนสะสม'],['points','Top 3 P ประจำข้อ'],['speed','ตอบถูกเร็วที่สุด 3 คน'],['category','สายฟ้า • เซียนแต้ม • นักสู้'],['hybrid','2+1 สิทธิ์พลิกเกม (แนะนำ)']];
const hash=s=>{let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.codePointAt(0),16777619)}return h>>>0};
const n=x=>Number.isFinite(Number(x))?Number(x):0;
const time=x=>x===null||x===undefined?Infinity:n(x);
const byId=(a,b)=>String(a.id).localeCompare(String(b.id));
const cmpPoints=(a,b)=>b.base-a.base||time(a.time)-time(b.time)||byId(a,b);
const cmpSpeed=(a,b)=>time(a.time)-time(b.time)||b.base-a.base||byId(a,b);
const cmpTotal=(a,b)=>b.score-a.score||cmpPoints(a,b);
const copy=x=>JSON.parse(JSON.stringify(x));
function selectWinners(rows,mode,seed){
 const eligible=rows.filter(x=>x.correct),out=[];
 const take=(arr,label)=>{const p=arr.find(x=>!out.some(y=>y.id===x.id));if(p)out.push({id:p.id,label})};
 const sorted=[...eligible].sort(cmpPoints);
 if(mode==='total')for(let i=0;i<3;i++)take(rows.filter(x=>x.active!==false).sort(cmpTotal),'คะแนนสะสม');
 else if(mode==='speed')for(let i=0;i<3;i++)take([...eligible].sort(cmpSpeed),'สายฟ้า');
 else if(mode==='category'){
  take([...eligible].sort(cmpSpeed),'สายฟ้า');
  take(sorted,'เซียนแต้ม');
  take([...eligible].sort((a,b)=>b.gain-a.gain||cmpPoints(a,b)),'นักสู้');
 }else{
  take(sorted,'เซียนแต้ม');take(sorted,'เซียนแต้ม');
  if(mode==='hybrid')take([...eligible].sort((a,b)=>a.received-b.received||hash(seed+':'+a.id)-hash(seed+':'+b.id)||byId(a,b)),'สิทธิ์พลิกเกม');
  else take(sorted,'เซียนแต้ม');
 }
 return out;
}
const ATTACKS=new Set(['steal','shrink','swap','egg','ice','flip','zombie','box','wand']);
const FINAL_BLOCKED_POWER=new Set(['steal','shrink','swap','egg','ice','flip']);
const FINAL_BLOCKED_MARKET=new Set(['zombie','box','wand','blackhole','meteor']);
function isFinalRound(g){const n=g?.shuffledQuiz?.questions?.length||0;return n>0&&Number(g?.currentQuestionIndex)>=n-1;}
const DECORS=['giant','party','rainbow','pet','clone','evolve','mutate','dragon'];
function visibleAvatar(state,p){
 const partner=state.entries.find(e=>e.curse==='swap'&&e.swapId===p.id);
 if(partner)return partner.avatar||partner.original;
 if(p.curse==='swap'){const other=state.entries.find(e=>e.id===p.swapId);if(other)return other.avatar||other.original}
 return p.avatar||p.original;
}
function restore(p,round){if(p.curse){p.curse='';p.swapId='';p.immune=round+1;} p.decoyStolen=false;}
function shop(round,finalRound=false){if(finalRound){const fixed=['key','cure','rewind','savior','decoy'];const pool=MARKET.map(x=>x[0]).filter(id=>!fixed.includes(id)&&!FINAL_BLOCKED_MARKET.has(id));const start=(Math.floor(round/3)*3)%Math.max(1,pool.length);return [...fixed,...Array.from({length:Math.min(3,pool.length)},(_,i)=>pool[(start+i)%pool.length])];}const fixed=['key','cure','decoy'];const pool=MARKET.map(x=>x[0]).filter(id=>!fixed.includes(id));let start=(Math.floor(round/3)*5)%pool.length;return [...fixed,...Array.from({length:5},(_,i)=>pool[(start+i)%pool.length])]}
function openRound(g,roster,seed,live=false){
 const cfg=g.pzConfig;if(!cfg?.power&&!cfg?.market)return null;
 const round=g.currentQuestionIndex,prior=g.pz;
 if(prior?.round===round&&prior.stage!=='question')return prior;
 const purchased=prior?.round===round&&prior.stage==='question';
 const previous=new Map((prior?.entries||[]).map(p=>[p.id,p]));
 const entries=roster.filter(r=>r.p.status!=='inactive').map(({id,p,label,original})=>{
  const a=(p.answers||[]).find(a=>a.questionIndex===round),old=previous.get(id)||{};
  const base=live?n(a?.points):n(a?.pzBase??(a?.isCorrect?1:0));
  const earned=live&&a?.isCorrect?Math.max(1,Math.min(5,1+Math.floor(4*base/Math.max(1,n(g.racePoints))))):0;
  return {...old,id,label,original,active:true,balance:live?n(old.balance)+earned:n(p.totalPoints),received:n(old.received),score:n(p.score),correct:a?.isCorrect===true,base,time:live?(a?.timeMs??null):(p.submittedAt?.toMillis?.()??(typeof p.submittedAt?.seconds==='number'?p.submittedAt.seconds*1000+(p.submittedAt.nanoseconds||0)/1e6:a?.pzTime??null)),previousScore:n(p.score)-n(live?a?.points:a?.pzWeight??(a?.isCorrect?1:0)),gain:0,used:false,bought:purchased&&!!old.bought,pirate:false,piratePending:purchased&&!!old.piratePending,pirateCharge:0,curse:old.curse||'',immune:old.immune??-1};
 });
 const ranked=[...entries].sort(cmpTotal),before=[...entries].sort((a,b)=>b.previousScore-a.previousScore||byId(a,b));
 for(const p of entries)p.gain=before.indexOf(p)-ranked.indexOf(p);
 const winners=cfg.power?selectWinners(entries,cfg.mode||'hybrid',seed+':'+round):[];
 for(const w of winners){const p=entries.find(e=>e.id===w.id);p.received++;restore(p,round);}
 // Question purchases keep their effects; a pirate reservation takes only a spare grant.
 const events=purchased?[...(prior.events||[])]:[];let serial=purchased?n(prior.serial):0;
 for(const p of entries.filter(e=>e.piratePending).sort((a,b)=>n(a.pirateOrder)-n(b.pirateOrder)||byId(a,b))){
  const already=winners.some(w=>w.id===p.id),used=winners.length+entries.filter(e=>e.pirate).length;
  if(cfg.power&&!already&&used<3&&p.balance>=15){p.pirate=true;p.pirateCharge=15;p.balance-=15;p.received++;restore(p,round);events.push({seq:++serial,msg:'👑 '+(p.alias||p.label)+' ได้สิทธิ์จากมงกุฎโจรสลัด',type:'pirate'});}
  else events.push({seq:++serial,msg:'👑 '+(p.alias||p.label)+' ไม่เสีย P จากการจองมงกุฎ',type:'pirate'});
  p.piratePending=false;delete p.pirateOrder;
 }
 const finalRound=isFinalRound(g);return {round,stage:'results',finalRound,entries,winners,shop:cfg.market?shop(round,finalRound):[],events:events.slice(-8),serial};
}
// Prepare the current question from the last committed room state, without a new read/write.
function prepareQuestion(g,roster,live=false){
 const prior=g.pz,round=g.currentQuestionIndex,same=prior?.round===round&&prior.stage==='question';
 const entries=new Map((prior?.entries||[]).map(old=>[old.id,{...copy(old),...(same?{}:{bought:false,used:false,piratePending:false,pirateCharge:0})}]));
 for(const {id,p,label,original} of roster){
  if(p.status==='inactive'){entries.delete(id);continue;}
  const old=entries.get(id)||{};
  entries.set(id,{active:true,correct:false,score:n(p.score),base:0,time:null,received:0,curse:'',immune:-1,used:false,bought:false,pirate:false,...old,id,label,original,balance:live?n(old.balance):n(p.totalPoints)});
 }
 const finalRound=isFinalRound(g);return {round,stage:'question',finalRound,entries:[...entries.values()],winners:prior?.winners||[],shop:shop(round,finalRound),events:same?(prior.events||[]):[],serial:same?n(prior.serial):0};
}
function targetOptions(state,actor,mode){
 return state.entries.filter(e=>e.id!==actor&&e.active&&(mode==='copy'?DECORS.some(k=>!!e[k]):!state.winners.some(w=>w.id===e.id)&&!e.pirate&&!e.curse&&e.immune<state.round&&!state.entries.some(x=>x.curse==='swap'&&x.swapId===e.id)));
}
function fail(s){throw Error(s)}
function apply(state,cfg,actor,kind,id,args={},actualBalance){
 const st=copy(state),p=st.entries.find(e=>e.id===actor&&e.active);if(!p)fail('ไม่พบผู้เล่น');
 const power=kind==='power',def=(power?POWER:MARKET).find(d=>d[0]===id);if(!def)fail('ไม่พบไอเทม');
 if(st.finalRound&&power&&FINAL_BLOCKED_POWER.has(id))fail('ข้อสุดท้ายงดใช้พลังแกล้งเพื่อน');
 if(st.finalRound&&!power&&FINAL_BLOCKED_MARKET.has(id))fail('ข้อสุดท้ายงดใช้ไอเทมแกล้งเพื่อน');
 if(power){if(st.stage==='question')fail('เลือกพลังได้เฉพาะหน้าเฉลย');if((!cfg.power&&!p.pirate)||(!p.pirate&&!st.winners.some(w=>w.id===actor))||p.used)fail('ไม่มีสิทธิ์หรือใช้สิทธิ์แล้ว');}
 else{if(cfg.marketPhase==='question'&&st.stage!=='question')fail('ตลาดเปิดเฉพาะระหว่างตอบคำถาม');if(!cfg.market||p.bought||!st.shop.includes(id))fail('ตลาดปิด หรือใช้สิทธิ์ซื้อข้อนี้แล้ว');if(actualBalance!==undefined)p.balance=n(actualBalance);if(p.balance<def[4])fail('แต้ม P ไม่พอ');}
 const target=st.entries.find(e=>e.id===args.target);
 const mode=power?def[4]:def[5];
 if(mode==='target'||mode==='copy'){if(!targetOptions(st,actor,mode).some(e=>e.id===args.target))fail('เป้าหมายไม่พร้อม กรุณาเลือกใหม่');}
 let message='',eventType=id,hidden=false;
 const label=x=>x.alias||x.label;
 function addEvent(msg,type){st.events.push({seq:++st.serial,msg,type});}
 function attack(v,spell,source,reflect=true){
  if(v.diamond||v.immune>=st.round){addEvent('🛡️ '+label(v)+' ได้รับการคุ้มกัน','shield');return;}
  if(spell==='steal'&&v.decoy){v.decoy=false;v.decoyStolen=true;addEvent('🪆 ตุ๊กตาตัวแทนของ '+label(v)+' ถูกขโมยแทน','decoy');return;}
  if(v.mirror&&reflect){v.mirror=false;addEvent('🌀 กระจกสะท้อนพลังแล้ว','mirror');if(!source.curse&&!st.entries.some(e=>e.curse==='swap'&&e.swapId===source.id))attack(source,spell,v,false);return;}
  if(v.guard>0){v.guard--;addEvent('🛡️ โล่ของ '+label(v)+' ป้องกันสำเร็จ','shield');return;}
  v.curse=spell;v.swapId=spell==='swap'?source.id:'';
  addEvent(def[1]+' '+label(v)+' ได้รับ '+def[2]+' จากพลังลึกลับ',spell);
 }
 if(ATTACKS.has(id)){
  if(id==='swap'&&(p.curse||st.entries.some(x=>x.curse==='swap'&&x.swapId===p.id)))fail('คุณกำลังอยู่ในสถานะสลับร่างแล้ว');
  hidden=true;attack(target,id,p);
 }else switch(id){
  case'morph':{
   const alias=String(args.alias||'').normalize('NFC').trim().replace(/\s+/g,' ');
   if(alias&&(Array.from(alias).length>24||/[<>&\p{Cc}\p{Cf}]/u.test(alias)||st.entries.some(e=>e.id!==actor&&(e.alias||e.label).toLocaleLowerCase('th')===alias.toLocaleLowerCase('th'))))fail('ชื่อเล่นไม่ถูกต้องหรือซ้ำ');
   if(!alias&&!args.avatar)fail('เลือกชื่อเล่นหรือตัวละคร');
   if(alias)p.alias=alias;if(args.avatar)p.avatar=args.avatar;break;}
  case'giant':case'party':case'rainbow':case'pet':case'clone':if(p[id])fail('มีพลังนี้แล้ว');p[id]=true;break;
  case'evolve':if(n(p.evolve)>=3)fail('วิวัฒนาการถึงระดับสูงสุดแล้ว');p.evolve=n(p.evolve)+1;break;
  case'shield':if(p.guard>0||p.diamond)fail('มีการป้องกันอยู่แล้ว');p.guard=1;break;
  case'liberate':case'savior':if(!st.entries.some(e=>e.curse))fail('ยังไม่มีเพื่อนที่ต้องการปลดปล่อย');st.entries.forEach(e=>restore(e,st.round));break;
  case'decoy':if(p.decoy)fail('มีตุ๊กตาตัวแทนแล้ว');p.decoy=true;p.decoyStolen=false;break;
  case'key':if(p.curse!=='steal')fail('ตัวละครไม่ได้ถูกขโมย');restore(p,st.round);break;
  case'cure':case'rewind':if(!p.curse)fail('ไม่มีคำสาปให้ล้าง');restore(p,st.round);break;
  case'mirror':if(p.mirror||p.diamond)fail('มีการป้องกันอยู่แล้ว');p.mirror=true;break;
  case'magnet':{const prop=DECORS.find(k=>target[k]&&!p[k]);if(!prop)fail('ไม่มีพลังใหม่ให้คัดลอก');p[prop]=target[prop];break;}
  case'mask':{const top=[...st.entries].sort(cmpTotal)[0];if(top.id===p.id)fail('คุณอยู่ที่ 1 อยู่แล้ว');p.avatar=copy(visibleAvatar(st,top));break;}
  case'mutate':if(p.mutate)fail('กลายพันธุ์แล้ว');p.mutate=['🪽','🦄','🐉'][hash(actor+':'+st.round)%3];break;
  case'diamond':if(p.diamond)fail('มีเพชรอมตะแล้ว');p.diamond=true;break;
  case'blackhole':break;
  case'meteor':for(const e of st.entries){restore(e,st.round);for(const k of [...DECORS,'alias','avatar','guard','diamond','mirror','decoy','decoyStolen'])delete e[k];}break;
  case'pirate':if(st.stage==='question'){if(!cfg.power||p.piratePending)fail('ต้องเปิด Power Zone และยังไม่ได้จอง');p.piratePending=true;p.pirateOrder=st.serial+1;break;}if(!cfg.power||p.used||p.pirate||st.winners.some(w=>w.id===actor))fail('ใช้ได้เฉพาะผู้ไม่ได้รับสิทธิ์ และเปิด Power Zone');if(st.winners.length+st.entries.filter(e=>e.pirate).length>=3)fail('สิทธิ์ครบ 3 คนแล้ว');p.pirate=true;p.received++;restore(p,st.round);break;
  case'dragon':if(p.diamond||p.guard>=2)fail('มีเกราะเพียงพอแล้ว');p.guard=2;p.dragon=true;break;
  default:fail('พลังไม่รองรับ');
 }
 const cost=power||(id==='pirate'&&st.stage==='question')?0:def[4];
 if(power)p.used=true;else{p.balance-=cost;p.bought=true;}
 if(!hidden)addEvent(def[1]+' '+label(p)+(id==='pirate'&&st.stage==='question'?' จอง ':' ใช้ ')+def[2],eventType);
 st.events=st.events.slice(-8);
 return {state:st,cost,actor:p.id,event:id};
}
function settingsHTML(prefix){return '<fieldset class="mkm29-settings" style="padding:12px;border:1px solid #a7bed3;border-radius:12px;margin:12px 0;color:#234056;background:#edf7fc"><legend class="font-bold">🎮 สิทธิพิเศษประจำข้อ V29.2</legend><label style="display:block"><input type="checkbox" id="'+prefix+'-power" checked> เปิด Power Zone</label><select id="'+prefix+'-mode" style="max-width:100%;padding:7px;margin:6px 0;border:1px solid #9db9d0;border-radius:8px">'+MODES.map(([v,l])=>'<option value="'+v+'" '+(v==='hybrid'?'selected':'')+'>'+l+'</option>').join('')+'</select><label style="display:block"><input type="checkbox" id="'+prefix+'-market" checked> เปิดตลาดมืดระหว่างทำข้อสอบ</label><small>เลือก 30 วินาที • ไม่กระทบคะแนนสอบ • ปิดอัตโนมัติในโหมดบัตร/สอบจริง/เฉลยทีเดียว/Boss</small></fieldset>';}
function remaining(g,now=Date.now()){const a=g.pzOpenedAt;let ms=typeof a==='number'?a:a?.toMillis?.()??(typeof a?.seconds==='number'?a.seconds*1000+(a.nanoseconds||0)/1e6:null);return ms===null||ms===undefined?null:Math.max(0,Math.min(30000,30000-(now-ms)));}
export {POWER,MARKET,MODES,openRound,prepareQuestion,selectWinners,apply,targetOptions,visibleAvatar,settingsHTML,remaining,shop};

const css=`
.pz-panel{color:#fff;background:#112b42e8;border:1px solid #7bb6d577;border-radius:16px;padding:14px;margin:14px 0;text-align:left;width:100%;box-sizing:border-box}
.pz-header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:800;color:#ffe078}
.pz-winners,.pz-stolen{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.pz-chip{background:#47748e55;padding:6px 9px;border-radius:10px;display:inline-flex;align-items:center;gap:5px;font-size:.85rem;max-width:100%;overflow-wrap:anywhere}.pz-events{font-size:.83rem;color:#d9efff;line-height:1.5}
.pz-action{background:#5ce3ca;color:#133744;padding:10px 14px;border-radius:11px;font-weight:800;border:0;cursor:pointer;margin:4px}.pz-market{background:#ab89ed;color:#24133d}.pz-action:disabled,.pz-card:disabled{opacity:.45;cursor:not-allowed}.pz-note{font-size:.8rem;opacity:.85}.pz-lock{opacity:.65!important;cursor:not-allowed!important}
.pz-overlay{position:fixed;inset:0;z-index:100020;display:flex;align-items:center;justify-content:center;background:#091527b8;padding:8px;box-sizing:border-box;color:#eaf5ff}
.pz-dialog{position:relative;background:#15334b;border:1px solid #7fa9cc;border-radius:17px;width:min(680px,100%);max-height:95dvh;display:flex;flex-direction:column;padding:14px;box-shadow:0 20px 70px #0008;box-sizing:border-box}
.pz-scroll{overflow:auto;overscroll-behavior:contain;flex:1;padding:3px 0}.pz-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.pz-card{color:inherit;background:#29485f;border:1px solid #577b95;border-radius:10px;padding:8px 5px;min-width:0;text-align:center;overflow-wrap:anywhere;cursor:pointer;font-size:.84rem}.pz-card strong{display:block;font-size:1.45rem}.pz-card small{display:block;color:#c2d9e8;font-size:.68rem}.pz-card[aria-pressed=true]{background:#5f5228;border-color:#ffe078}.pz-dialog select,.pz-dialog input{background:#fff;color:#123044;width:100%;padding:8px;border-radius:8px;margin:5px 0;box-sizing:border-box}.pz-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:8px}.pz-feedback{font-size:.8rem;color:#ffd38a;min-height:1em}
.pz-stolen{justify-content:center;align-items:center;border:1px dashed #b8d9e4;border-radius:10px;padding:8px;background:#0f2e45b0;color:#fff;text-align:center}.pz-art{display:inline-flex;align-items:center;justify-content:center;gap:2px;position:relative;flex-shrink:0;vertical-align:middle}.pz-emoji{font-size:2rem;display:inline-block}.pz-giant .pz-art .rav{width:var(--pz-size,80px)!important;height:var(--pz-size,80px)!important;min-width:var(--pz-size,80px)!important}.pz-giant .pz-emoji{font-size:3rem}.pz-shrink .rav{transform:scale(.45)!important}.pz-flip .rav{transform:rotate(180deg)!important}.pz-ice{background:#83d9ff91;box-shadow:inset 0 0 0 3px #c6f5ff;border-radius:9px;padding:3px}.pz-box{background:#88592c;border:3px solid #c39d66;border-radius:8px}.pz-rainbow{background:linear-gradient(110deg,#b14e66,#aa7520,#27815d,#3558a7,#8753a7)!important;color:#fff!important;background-size:250% 100%!important;animation:pz-rainbow 5s linear infinite}.pz-party .pz-art{animation:pz-party 1.2s ease-in-out 3}.pz-zombie .rav{filter:hue-rotate(85deg) saturate(.7)}.pz-pet{font-size:1.2em}.pz-evolve{filter:drop-shadow(0 0 7px gold)}.pz-global{animation:pz-global 1.5s ease-in-out 2}.pz-decor{font-size:.85em;white-space:normal}.pz-currentname{display:inline-block;max-width:100%;overflow-wrap:anywhere}.pz-history{white-space:pre-wrap;max-height:220px;overflow:auto;font-size:.8rem}
@keyframes pz-party{0%,100%{transform:rotate(0)}25%{transform:rotate(-15deg) translateY(-5px)}75%{transform:rotate(15deg) translateY(-5px)}}@keyframes pz-rainbow{to{background-position:250% 0}}@keyframes pz-global{50%{transform:scale(.15) rotate(20deg);opacity:.35}}
@media(max-width:520px){.pz-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.pz-card{padding:5px 3px;font-size:.75rem}.pz-card small{font-size:.63rem}.pz-dialog{padding:9px}.pz-panel{padding:9px}.pz-giant .pz-art .rav{--pz-size:64px!important}}
@media(prefers-reduced-motion:reduce){.pz-rainbow,.pz-party .pz-art,.pz-global{animation:none!important}}
`;
let ctx=null,dialog=null,ticker=null,lastAnimation='',historyRoom='',historyEvents=new Map();
function E(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function ensureCSS(){if(!document.getElementById('pz-css')){const s=document.createElement('style');s.id='pz-css';s.textContent=css;document.head.append(s)}}
function nm(p){return p?.alias||p?.label||'ผู้เล่น'}
function emoji(cur){return ({steal:'👻',egg:'🥚',wand:'🐸',zombie:'🧟',box:'📦'})[cur]||''}
function artHTML(c,p,size='small',own=false){
 const st=c.g.pz,spell=p.curse,avatar=visibleAvatar(st,p),em=emoji(spell);
 const normal=c.avatar(avatar,p.id,size);
 const a=em?'<span class="pz-emoji" title="'+E(spell)+'">'+em+'</span>':normal;
 const clones=p.clone&&!spell?a+a:'';
 return '<span class="pz-art '+(spell?'pz-'+spell:'')+(p.evolve?' pz-evolve':'')+'">'+clones+a+(p.pet||p.dragon?'<span class="pz-pet" title="สัตว์เลี้ยงคู่ใจ">🐉</span>':'')+(p.mutate?'<span>'+E(p.mutate)+'</span>':'')+'</span>';
}
function decorate(c,root){
 const st=c.g.pz;
 const byKey=new Map(st.entries.map(p=>[c.key(p.id),p]));
 const rows=[...root.querySelectorAll('[data-mkm22-key]')];
 if(c.live&&c.role==='student'){const own=root.querySelector('.sr-result');if(own)rows.push(own)}
 for(const el of rows){
  const p=el.classList.contains('sr-result')?st.entries.find(e=>e.id===c.ids[0]):byKey.get(el.dataset.mkm22Key);if(!p)continue;
  if(el.dataset.pzRender===String(st.round)+':'+st.serial)continue;
  el.dataset.pzRender=st.round+':'+st.serial;
  for(const cls of ['giant','rainbow','party'])el.classList.toggle('pz-'+cls,!!p[cls]);
  if(p.giant){if(!el.dataset.pzBaseHeight)el.dataset.pzBaseHeight=String(Math.max(48,el.getBoundingClientRect().height));el.style.minHeight=2*Number(el.dataset.pzBaseHeight)+'px';}else if(el.dataset.pzBaseHeight){el.style.minHeight='';delete el.dataset.pzBaseHeight;}
  const rav=el.querySelector('.pz-art')||el.querySelector('.rav');
  if(rav&&(p.curse||p.avatar||p.clone||p.pet||p.dragon||p.mutate||p.evolve||p.giant||st.entries.some(e=>e.curse==='swap'&&e.swapId===p.id))){rav.outerHTML=artHTML(c,p);}
  if(p.alias){const name=el.querySelector('.sync20-score-name,.sr-rank-name,.pz-currentname')||(el.classList.contains('sr-result')?null:el.querySelector('.mkm221-identity span.font-bold'));if(name){name.textContent=p.alias;name.title=p.alias;name.classList.add('pz-currentname');}}
  const badges=el.querySelector('.pz-decor');if(badges)badges.remove();
  const text=[p.guard>0?'🛡️×'+p.guard:'',p.diamond?'💎':'',p.decoy?'🪆':'',p.mirror?'🌀':'',p.evolve?'🧬Lv.'+p.evolve:'',p.curse?({steal:'ตัวละครหาย',egg:'คำสาปไข่',ice:'น้ำแข็ง',flip:'กลับหัว',shrink:'ย่อส่วน',swap:'สลับร่าง',box:'จำศีล',wand:'แปลงร่าง',zombie:'ซอมบี้'})[p.curse]:'',p.immune>=st.round?'✨ คุ้มกัน':''].filter(Boolean).join(' ');
  if(text){const b=document.createElement('span');b.className='pz-decor';b.textContent=text;el.append(b)}
 }
 const stolen=st.entries.filter(p=>p.curse==='steal'||p.decoyStolen);
 if(stolen.length){
  const reveal=root.querySelector('#main-correct-answer-display,.sr-answer-reveal');
  const box=document.createElement('div');box.className='pz-stolen';box.innerHTML='<b>👻 ตัวละครที่ถูกขโมย</b>'+stolen.map(p=>'<span class="pz-chip">'+(p.curse==='steal'?c.avatar(p.avatar||p.original,p.id,'small'):'🪆')+E(nm(p))+'</span>').join('');
  if(reveal){const host=reveal.id==='main-correct-answer-display'?(reveal.parentElement?.parentElement||reveal.parentElement||root):reveal;host.append(box);}else root.prepend(box);
 }
 const global=[...st.events].reverse().find(e=>e.type==='blackhole'||e.type==='meteor');
 if(global){const k=c.room+':'+st.round+':'+global.seq;if(k!==lastAnimation){lastAnimation=k;for(const e of root.querySelectorAll('.pz-art,.rav'))e.classList.add('pz-global');}}
}
function closeDialog(){dialog?.root.remove();dialog=null;}
function active(c){return !!c&&c.root?.isConnected&&!c.root.closest('.hidden')&&(c.question?c.g.status==='question':['results','summary'].includes(c.g.status))&&c.g.pz?.round===c.g.currentQuestionIndex}
function questionRemaining(c){const g=c.g;if(!c.question)return remaining(g);if(!c.live&&g.timerMode!=='per_question')return Infinity;const a=g.questionDisplayedAt,t=typeof a==='number'?a:a?.toMillis?.()??(typeof a?.seconds==='number'?a.seconds*1000+(a.nanoseconds||0)/1e6:null);const duration=Number(g.timerDuration)*1000+(c.live?0:Number(c.timeBonus||0));if(t===null||!Number.isFinite(duration)||duration<=0)return null;return Math.max(0,t+duration-Date.now());}
function canAct(c){const ms=questionRemaining(c);return active(c)&&ms!==null&&ms>0;}
function unmount(){closeDialog();clearInterval(ticker);ticker=null;ctx=null;}
function tick(){
 if(!ctx||!ctx.root?.isConnected||ctx.root.closest('.hidden')){closeDialog();clearInterval(ticker);ticker=null;ctx=null;return;}
 const ms=questionRemaining(ctx),locked=ms===null||ms>0,seconds=ms===Infinity?'ไม่จำกัด':ms===null?'…':String(Math.ceil(ms/1000));
 if(ctx.next){const pause=locked&&!(ctx.g.pzConfig.marketPhase==='question'&&!ctx.g.pzConfig.power);ctx.next.disabled=pause;ctx.next.classList.toggle('pz-lock',pause);ctx.next.textContent=pause?'🔒 ข้อถัดไป ('+seconds+' วินาที)':ctx.next.dataset.pzText;}
 if(ctx.question){const b=ctx.root.querySelector('.pz-question-market');if(b&&ms!==null&&ms<=0)b.disabled=true;}
 if(ctx.panel){const t=ctx.panel.querySelector('[data-pz-time]');if(t)t.textContent=locked?'⏳ '+seconds+' วินาที':'หมดเวลาเลือก';ctx.panel.querySelectorAll('button[data-pz-choose]').forEach(b=>b.disabled=ms===null||ms<=0||b.dataset.unavailable==='1');}
 if(dialog){if(!active(ctx)||ctx.room!==dialog.room||ctx.g.currentQuestionIndex!==dialog.round||ctx.question!==dialog.question||!locked){closeDialog();}else{const el=dialog.root.querySelector('[data-pz-clock]');if(el)el.textContent=seconds+' วิ';}}
}
function openDialog(c,actor,kind,initial){
 if(!canAct(c))return;closeDialog();const st=c.g.pz,p=st.entries.find(e=>e.id===actor);if(!p)return;
 const root=document.createElement('div');root.className='pz-overlay';root.innerHTML='<section class="pz-dialog" role="dialog" aria-modal="true" aria-label="เลือกพลังพิเศษ"><div class="pz-header"><span>'+(kind==='power'?'⚡ Power Zone':'🕶️ ตลาดมืด')+' • '+E(nm(p))+'</span><span data-pz-clock></span><button type="button" class="pz-action" data-pz-cancel>✕</button></div><div class="pz-note">'+(kind==='power'?'เลือก 1 อย่างต่อข้อ':'กระเป๋า '+p.balance+' P • ซื้อไอเทมตัวละครได้ 1 อย่างต่อข้อ')+'</div><div class="pz-scroll"><div class="pz-grid"></div><div data-pz-fields></div></div><div class="pz-footer"><span class="pz-feedback" role="status"></span><button type="button" class="pz-action" data-pz-send disabled>ยืนยัน</button></div></section>';
 document.body.append(root);dialog={root,room:c.room,round:st.round,actor,kind,question:c.question};
 const finalRound=!!(st.finalRound||isFinalRound(c.g));
 const defs=kind==='power'?(finalRound?POWER.filter(d=>!FINAL_BLOCKED_POWER.has(d[0])):POWER):MARKET.filter(d=>st.shop.includes(d[0])&&(!finalRound||!FINAL_BLOCKED_MARKET.has(d[0])));
 if(finalRound&&kind==='power'&&FINAL_BLOCKED_POWER.has(initial))initial=null;
 const grid=root.querySelector('.pz-grid'),fields=root.querySelector('[data-pz-fields]'),send=root.querySelector('[data-pz-send]'),feedback=root.querySelector('.pz-feedback');
 let selected=null,maker=null;
 grid.innerHTML=defs.map(d=>'<button type="button" class="pz-card" data-item="'+d[0]+'" aria-pressed="false" '+(kind==='market'&&(p.balance<d[4]||(d[0]==='pirate'&&(!c.g.pzConfig.power||(!c.question&&(!st.winners||st.winners.length+st.entries.filter(e=>e.pirate).length>=3||st.winners.some(w=>w.id===actor))))))?'disabled':'')+'><strong>'+d[1]+'</strong>'+E(d[2])+(kind==='market'?' • '+d[4]+'P':'')+'<small>'+E(d[3])+'</small></button>').join('');
 grid.onclick=e=>{const b=e.target.closest('button[data-item]');if(!b||b.disabled)return;selected=defs.find(d=>d[0]===b.dataset.item);grid.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fields.innerHTML='';maker=null;feedback.textContent='';send.disabled=false;
  const mode=kind==='power'?selected[4]:selected[5];
  if(mode==='target'||mode==='copy'){
   const opts=targetOptions(ctx.g.pz,actor,mode);
   fields.innerHTML='<label>เลือกเพื่อน<select data-target><option value="">— เลือก —</option>'+opts.map(x=>'<option value="'+E(x.id)+'">'+E(nm(x))+'</option>').join('')+'</select></label>';
   if(!opts.length){feedback.textContent='ไม่มีเป้าหมายที่ใช้ได้';send.disabled=true}
  }else if(mode==='morph'){fields.innerHTML='<label>ชื่อเล่นใหม่ (เว้นว่างเพื่อคงเดิม)<input data-alias maxlength="24" placeholder="ชื่อเล่น"></label><div data-maker></div>';const host=fields.querySelector('[data-maker]');if(c.showAvatars){host.innerHTML=c.makerHTML();maker=c.maker(host,p.avatar||p.original,actor);}}
  fields.scrollIntoView({block:'nearest'});
 };
 root.querySelector('[data-pz-cancel]').onclick=closeDialog;
 send.onclick=async()=>{if(!selected||!dialog||send.disabled)return;const current=ctx;if(!canAct(current)){closeDialog();return;}send.disabled=true;feedback.textContent='กำลังยืนยัน…';try{const a={target:fields.querySelector('[data-target]')?.value||'',alias:fields.querySelector('[data-alias]')?.value||''};if(maker)a.avatar=maker.getValue();await current.submit(actor,kind,selected[0],a,st.round);closeDialog();}catch(e){if(root.isConnected){feedback.textContent=e.message||'ใช้สิทธิ์ไม่สำเร็จ';send.disabled=false;}}};
 if(initial)grid.querySelector('[data-item="'+initial+'"]')?.click();
 tick();
}
function mount(c){
 ensureCSS();c.question=false;ctx=c;
 const root=c.root,g=c.g;
 if(!active(c)){closeDialog();if(ticker){clearInterval(ticker);ticker=null;}return;}
 root.querySelectorAll('.pz-panel,.pz-stolen').forEach(e=>e.remove());
 decorate(c,root);
 if(c.role==='admin'){if(historyRoom!==c.room){historyRoom=c.room;historyEvents.clear();}for(const event of g.pz.events)historyEvents.set(g.pz.round+':'+event.seq,'ข้อ '+(g.pz.round+1)+' • '+event.msg);}
 const st=g.pz,panel=document.createElement('section');panel.className='pz-panel';
 const winners=st.winners.map(w=>{const p=st.entries.find(e=>e.id===w.id);return '<span class="pz-chip">🏅 '+E(nm(p))+' • '+E(w.label)+'</span>'}).join('');
 const finalRound=!!(st.finalRound||isFinalRound(g));
 panel.innerHTML='<div class="pz-header"><span>'+(g.pzConfig.power?'⚡ Power Zone':'🕶️ สถานะไอเทม')+' • ข้อ '+(st.round+1)+(finalRound?' (ข้อสุดท้าย • งดแกล้งเพื่อน)':'')+'</span>'+(g.pzConfig.power||g.pzConfig.marketPhase!=='question'?'<span data-pz-time></span>':'')+'</div>'+(winners?'<div class="pz-winners">'+winners+'</div>':'<div class="pz-note">ไม่มีผู้ได้รับสิทธิ์ในข้อนี้</div>')+'<div class="pz-events">'+st.events.slice(-4).map(e=>'<div>'+E(e.msg)+'</div>').join('')+'</div>';
 if(c.role==='student'){
  for(const id of c.ids){const p=st.entries.find(e=>e.id===id);if(!p)continue;const row=document.createElement('div');row.innerHTML='<div class="pz-note">'+E(nm(p))+' • 💰 '+n(p.balance)+' P</div>';
   if(g.pzConfig.power&&(st.winners.some(w=>w.id===id)||p.pirate)){const b=document.createElement('button');b.className='pz-action';b.dataset.pzChoose='power';b.dataset.unavailable=p.used?'1':'0';b.textContent=p.used?'✓ ใช้สิทธิ์แล้ว':(finalRound?'⚡ เลือกพลังพิเศษ (9 พลัง)':'⚡ เลือกพลังพิเศษ (15 พลัง)');b.onclick=()=>openDialog(ctx,id,'power');row.append(b);
    if(!p.used){if(!finalRound){const steal=document.createElement('button');steal.className='pz-action';steal.dataset.pzChoose='power';steal.dataset.unavailable=targetOptions(st,id,'target').length?'0':'1';steal.textContent='👻 ขโมยตัวละคร';steal.onclick=()=>openDialog(ctx,id,'power','steal');row.append(steal);const note=document.createElement('div');note.className='pz-note';note.textContent=steal.dataset.unavailable==='1'?'ไม่มีเป้าหมายที่ขโมยได้ในข้อนี้ • เลือกพลังอื่นได้':'คุณได้รับสิทธิ์ฟรี 1 อย่าง • เลือกก่อนหมดเวลา';row.append(note);}else{const note=document.createElement('div');note.className='pz-note';note.textContent='ข้อสุดท้ายงดพลังแกล้งเพื่อน • เลือกพลังตกแต่ง ป้องกัน หรือปลดปล่อยเพื่อนได้ฟรี 1 อย่าง';row.append(note);}}
   }else if(g.pzConfig.power){const note=document.createElement('div');note.className='pz-note';note.textContent='ข้อนี้ยังไม่ได้รับสิทธิ์พิเศษ';row.append(note)}
   if(g.pzConfig.market&&g.pzConfig.marketPhase!=='question'){const b=document.createElement('button');b.className='pz-action pz-market';b.dataset.pzChoose='market';b.dataset.unavailable=p.bought?'1':'0';b.textContent=p.bought?'✓ ซื้อแล้ว':'🕶️ ตลาดมืด';b.onclick=()=>openDialog(ctx,id,'market');row.append(b)}
   panel.append(row);
  }
 }else if(c.history){const b=document.createElement('button');b.className='pz-action';b.textContent='ประวัติผู้ใช้ (Admin)';b.onclick=async()=>{b.disabled=true;let h=panel.querySelector('.pz-history');if(!h){h=document.createElement('pre');h.className='pz-history';panel.append(h)}try{h.textContent=[...historyEvents.values()].join('\n')+'\nไม่บันทึกชื่อผู้กระทำพลังลึกลับในข้อมูลห้องสาธารณะ'}catch(e){h.textContent='อ่านประวัติไม่ได้: '+e.message}finally{b.disabled=false}};panel.append(b)}
 const next=root.querySelector('#next-sync-question-btn,#sr-next');if(next){if(!next.dataset.pzText)next.dataset.pzText=next.textContent;c.next=next;next.closest('.sr-actions')?.before(panel);if(!panel.isConnected)next.parentElement.before(panel);}else root.prepend(panel);
 c.panel=panel;
 if(!ticker)ticker=setInterval(tick,200);tick();
}
function mountQuestion(c,existingButton=false){
 ensureCSS();c.question=true;ctx=c;
 if(!active(c)||!c.ids.length){unmount();return;}
 const p=c.g.pz.entries.find(e=>e.id===c.ids[0]);if(!p)return;
 if(!existingButton){
  let b=c.root.querySelector('.pz-question-market');
  if(!b){b=document.createElement('button');b.type='button';b.className='pz-action pz-market pz-question-market';c.root.prepend(b);}
  b.textContent='🕶️ ตลาดมืด • '+n(p.balance)+' P'+(p.bought?' • ซื้อไอเทมแล้ว':'');b.disabled=p.bought||!canAct(c);b.onclick=()=>openDialog(ctx,p.id,'market');
 }
 if(dialog){if(!active(c)||dialog.actor!==p.id||dialog.round!==c.g.currentQuestionIndex||!dialog.question)closeDialog();}
 if(!ticker)ticker=setInterval(tick,200);tick();
}
function openQuestionMarket(c){mountQuestion(c,true);const p=c.g.pz.entries.find(e=>e.id===c.ids[0]);if(!p||p.bought||!canAct(c))return false;openDialog(ctx,p.id,'market');return true;}
export {mount,closeDialog,unmount,mountQuestion,openQuestionMarket};
