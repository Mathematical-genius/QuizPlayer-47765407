import { cardChoices, cardLiveTimeLabel, cardQuestionType, currentQuestionIndex, db, doc, fqFractionDisplay, getDocFromServer, liveGameView, mkm22Streak, mkm27PatchList, mkmAvatarsOn, mkmMathField, mkmRaceAvatar, mkmRaceName, onetComplexHTML, onetComplexRead, runTransaction, serverTimestamp, showMessage, srAdvance, srAnswerText, srApplyGame, srBase, srButton, srClear, srClose, srE, srEditAvatar, srHeader, srHostChange, srKick, srLeaderboard, srLeave, srModeLabel, srPath, srPodium, srRank, srState, srTs, srUid, syncQuestionImageHTML } from '../core.js?v=29.3';
function srHasMembership(s,g){return !!g&&g.raceVersion===16&&(g.players?.[s.playerId]?.status==='active');}

function srSyncNotice(s,message){
    if(srState!==s)return;
    const root=document.getElementById('sr-root');
    if(root){let note=document.getElementById('sr-sync-status');if(!note){note=document.createElement('p');note.id='sr-sync-status';note.className='text-center text-amber-200 text-sm mt-3';root.append(note);}note.textContent=message;note.hidden=!message;}
    else if(message){const label=document.getElementById('sr-connecting');if(label)label.textContent=message;}
}

async function srVerifyMissing(s,seq){
    if(srState!==s)return;
    if(s.verifying){clearTimeout(s.verifyTimer);s.verifyTimer=setTimeout(()=>srVerifyMissing(s,s.seq),400);return;}
    s.verifying=true;srSyncNotice(s,'กำลังตรวจสอบสถานะจากเซิร์ฟเวอร์...');
    try{
        const snap=await getDocFromServer(doc(db,srPath(s.id)));
        if(srState!==s||s.seq!==seq)return;
        const g=snap.exists()?snap.data():null;
        if(srHasMembership(s,g)){s.missingChecks=0;srApplyGame(s,g);srSyncNotice(s,'');return;}
        // One additional independent server confirmation avoids kicking a player based on a single stale event.
        if(++s.missingChecks<2){clearTimeout(s.verifyTimer);s.verifyTimer=setTimeout(()=>srVerifyMissing(s,s.seq),700);return;}
        srLeave(s.role);showMessage(!g?'ห้องเกมถูกลบแล้ว':'ครูนำคุณออกจากห้อง หรือชื่อไม่อยู่ในห้องแล้ว');
    }catch(e){
        if(srState!==s)return;srSyncNotice(s,'การเชื่อมต่อไม่สมบูรณ์ กำลังตรวจสอบใหม่...');
        clearTimeout(s.verifyTimer);s.verifyTimer=setTimeout(()=>srVerifyMissing(s,s.seq),1800);
    }finally{s.verifying=false;}
}

function srSelf(p,id,g={}){return '<div class="sr-self" data-mkm22-aura="'+Math.min(3,Math.floor(mkm22Streak(p,Number(g.currentQuestionIndex??0)-1)/3))+'">'+mkmRaceAvatar(g,p?.avatar,id,'small')+'<strong>'+mkmRaceName(g,p?.name||'ผู้เล่น')+'</strong></div>';}

function srAnswerStats(players,i){const a=players.map(([,p])=>p.answers?.find(a=>a.questionIndex===i)),yes=a.filter(x=>x?.isCorrect).length,none=a.filter(x=>!x||x.answer===null).length,no=a.length-yes-none;return '<div class="sr-metrics" style="grid-template-columns:repeat(3,minmax(0,1fr))"><div class="sr-metric"><b style="color:#78e9d6">'+yes+'</b><span>ตอบถูก</span></div><div class="sr-metric"><b style="color:#ffb9cb">'+no+'</b><span>ตอบผิด</span></div><div class="sr-metric"><b>'+none+'</b><span>ไม่ได้ตอบ</span></div></div>';}

function srRender(s){
    const g=s.g,host=s.role==='admin',pid=s.playerId||srUid(),p=g.players?.[pid],i=g.currentQuestionIndex,q=g.shuffledQuiz.questions[i],total=g.shuffledQuiz.questions.length,players=srRank(g.players);
    if(g.status!=='lobby'){const modal=document.getElementById('sr-modal');if(modal?.dataset.raceAvatarEdit==='1')modal.remove();}
    const pending=p?.pending?.index===i,key=g.status+':'+i+':'+(host?'host':pending?'sent':'ready');
    if(s.key===key&&g.status==='question'){srUpdateCounter(s);srTick(s);return;}
    s.key=key;const wrap=html=>{liveGameView.innerHTML='<div id="sr-root" class="sr-game">'+html+'</div>';};
    const bind=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
    if(['cancelled','finished'].includes(g.status)){wrap(srHeader()+'<div class="sr-wait"><h2>เกมสิ้นสุดแล้ว</h2><div class="sr-actions">'+srButton('sr-back','กลับหน้าหลัก')+'</div></div>');bind('sr-back',()=>srLeave(s.role));return;}
    if(g.status==='lobby'){
        if(host){
            wrap(srHeader('<span class="sr-pill">'+srModeLabel(g.raceJoinMode)+'</span>')+'<h2 class="sr-headline">'+srE(g.shuffledQuiz.topic)+'</h2><div class="sr-lobby-main"><section class="sr-glass text-center"><h3 class="text-lg">เข้าร่วมเกมสด</h3><div class="sr-pin-card"><small>รหัสห้อง</small><div class="sr-pin-number">'+srE(g.gamePin)+'</div></div><p class="sr-subtle">เปิด MKM Quiz → เข้าร่วมเกมสด</p><div class="sr-actions">'+srButton('sr-start','▶ เริ่มการแข่งขัน','bg-green-500 text-white')+srButton('sr-cancel','ยกเลิก','bg-red-600 text-white')+'</div><p class="sr-subtle mt-4">'+g.timerDuration+' วินาที / ข้อ • '+Number(g.racePoints).toLocaleString()+' คะแนนเต็ม</p></section><section class="sr-glass"><div class="sr-player-count"><span>ผู้เล่นที่เข้าร่วม</span><b>'+players.length+' คน</b></div>'+(players.length?'<div class="sr-player-grid">'+players.map(([id,a])=>'<div class="sr-player">'+mkmRaceAvatar(g,a.avatar,id,'med')+'<span class="sr-player-name">'+mkmRaceName(g,a.name)+'</span><button class="sr-kick" data-player="'+srE(id)+'" aria-label="นำ '+mkmRaceName(g,a.name)+' ออก" title="นำผู้เล่นออก">×</button></div>').join('')+'</div>':'<div class="sr-ack mt-4">'+mkmRaceAvatar(g,{kind:'robot',color:5,extra:'star',face:'happy',bg:0},'waiting','large')+'<p class="mt-3 sr-subtle">รอผู้เล่นเข้าร่วม</p></div>')+'</section></div>');
            document.getElementById('sr-start').disabled=!players.length;bind('sr-start',()=>srAdvance(s));bind('sr-cancel',()=>{if(confirm('ยกเลิกห้องนี้?'))srAction(s,()=>srHostChange(s,'cancelled'));});liveGameView.querySelectorAll('.sr-kick').forEach(b=>b.onclick=()=>srAction(s,()=>srKick(s,b.dataset.player)));
        }else{
            wrap(srHeader('<span class="sr-pill">ห้อง '+srE(g.gamePin)+'</span>')+'<div class="sr-wait">'+mkmRaceAvatar(g,p.avatar,pid,'large')+'<h2>'+mkmRaceName(g,p.name)+'</h2><p class="sr-subtle">'+srE(g.shuffledQuiz.topic)+'</p><div class="sr-status">● เข้าร่วมแล้ว • รอครูเริ่มเกม</div><p class="mt-3 sr-subtle">ผู้เล่น '+players.length+' คน</p><div class="sr-actions">'+(mkmAvatarsOn(g)?srButton('sr-avatar-edit','แต่งตัวละคร'):'')+srButton('sr-back','กลับหน้าหลัก')+'</div></div>');bind('sr-back',()=>srLeave(s.role));bind('sr-avatar-edit',()=>srEditAvatar(s));
        }return;
    }
    if(g.status==='question'&&q){
        const choices=cardChoices(g),type=cardQuestionType(g);
        let body='';
        if(q.onetComplex)body=onetComplexHTML(q,g.shuffledQuiz,'sr_complex').replace(/เลือกตอบเชิงซ้อน • [^<]+คะแนน •/,'เลือกตอบเชิงซ้อน •').replace(host?/<input[^>]*>/g:/$^/g,'○');
        else if(choices.length)body='<div class="sr-answer-grid">'+choices.map((v,k)=>'<'+(host?'div':'button')+' class="sr-choice" data-value="'+k+'"><span class="sr-choice-letter">'+(k<26?String.fromCharCode(65+k):k+1)+'</span><span class="min-w-0">'+fqFractionDisplay(q,v)+'</span></'+(host?'div':'button')+'>').join('')+'</div>';
        else body=host?'<p class="sr-ack">พิมพ์คำตอบบนมือถือ</p>':'<form id="sr-answer-form" class="mkm-math-form">'+mkmMathField('<input type="text" id="sr-answer" maxlength="300" class="text-gray-900 rounded-xl p-4 w-full text-xl" placeholder="พิมพ์คำตอบ" autocomplete="off">')+'<button type="submit" class="sr-btn sr-btn-primary">ส่งคำตอบ</button></form>';
        if(!host&&pending)body='<div class="sr-ack">'+mkmRaceAvatar(g,p.avatar,pid,'large')+'<h3>ส่งคำตอบแล้ว!</h3><p class="sr-subtle">รอครูเฉลย</p></div>';
        else if(!host&&type==='complex')body+='<div class="sr-actions">'+srButton('sr-complex-submit','ส่งคำตอบ','bg-green-500 text-white')+'</div>';
        // Images remain in their original render path; MathJax and answer handlers unchanged.
        wrap(srHeader('<span class="sr-pill">ข้อ '+(i+1)+' / '+total+'</span><span class="sr-pill">คะแนนเต็ม '+srBase(g,q).toLocaleString()+'</span>')+'<div class="sr-q-progress"><div class="sr-track"><div id="sr-bar" style="width:100%"></div></div><b id="sr-time" class="sr-time">—</b></div><section class="sr-question"><h2>'+(q.onetComplex?'เลือกตอบเชิงซ้อน':fqFractionDisplay(q,q.questionText||q.stem||''))+'</h2>'+syncQuestionImageHTML(q,!!q.onetComplex)+'</section>'+body+'<p id="sr-notice" class="mt-3 text-yellow-200" role="status"></p>'+(host?'<div class="sr-bottom"><b id="sr-count" class="sr-pill"></b>'+srButton('sr-close','ปิดรับคำตอบ','bg-amber-400 text-gray-900')+'</div><div id="sr-sent" class="sr-answer-status"></div>':'<div class="sr-bottom">'+srSelf(p,pid,g)+'<span class="sr-pill">คะแนน '+Number(p.score||0).toLocaleString()+'</span></div>'));
        if(host)bind('sr-close',()=>{if(confirm('ปิดรับคำตอบข้อนี้?'))srClose(s,true);});
        else if(!pending){liveGameView.querySelectorAll('button.sr-choice').forEach(b=>b.onclick=()=>srSubmit(s,b.dataset.value));bind('sr-complex-submit',()=>{const v=onetComplexRead(liveGameView,q,'sr_complex');if(v.includes('—')){document.getElementById('sr-notice').textContent='กรุณาตอบทุกข้อความ';return;}srSubmit(s,v);});const f=document.getElementById('sr-answer-form');if(f)f.onsubmit=e=>{e.preventDefault();srSubmit(s,document.getElementById('sr-answer').value.trim());};}
        srUpdateCounter(s);srTick(s);if(window.MathJax)MathJax.typesetPromise([liveGameView]).catch(()=>{});return;
    }
    if(g.status==='summary'||g.status==='podium'){
        const final=g.status==='podium',a=p?.answers?.find(x=>x.questionIndex===i),ranking=srRank(g.players),myRank=ranking.findIndex(([id])=>id===pid),rank=myRank>=0?1+ranking.filter(([,r])=>r.score>p.score).length:0;
        if(host){wrap(srHeader('<span class="sr-pill">'+(final?'จบการแข่งขัน':'ข้อ '+(i+1)+' / '+total)+'</span>')+'<h2 class="sr-headline">'+(final?'🏆 ผลการแข่งขัน':'ผลคำตอบและอันดับ')+'</h2>'+(final?srPodium(g.players,g):q?'<div class="sr-answer-reveal"><b>เฉลย:</b> '+fqFractionDisplay(q,srAnswerText(g,q))+'</div>'+srAnswerStats(players,i):'')+'<h3 class="text-xl mb-3">'+(final||g.pzConfig?.power||g.pzConfig?.market?'อันดับทั้งหมด':'5 อันดับแรก')+'</h3>'+srLeaderboard(g.players,final||g.pzConfig?.power||g.pzConfig?.market?Infinity:5,g)+'<div class="sr-actions">'+srButton(final?'sr-back':'sr-next',final?'กลับหน้าหลัก':i+1<total?'ข้อถัดไป →':'ดูผลการแข่งขัน','bg-green-500 text-white')+'</div>');bind('sr-next',()=>srAdvance(s));bind('sr-back',()=>srLeave(s.role));}
        else{wrap(srHeader('<span class="sr-pill">'+(final?'จบการแข่งขัน':'ข้อ '+(i+1)+' / '+total)+'</span>')+'<div class="sr-result sr-glass">'+mkmRaceAvatar(g,p.avatar,pid,'large')+'<h2>'+(final?'จบเกมแล้ว!':a?.isCorrect?'ตอบถูก!':a?.answer===null||!a?'ไม่ได้ตอบ / หมดเวลา':'ตอบผิด')+'</h2>'+(!final?'<div class="sr-outcome '+(a?.isCorrect?'':'incorrect')+'">+'+Number(a?.points||0).toLocaleString()+'</div>':'')+(!final&&p.correctStreak>1?'<p class="sr-status">🔥 ตอบถูกต่อเนื่อง '+Number(p.correctStreak)+' ข้อ</p>':'')+'<div class="sr-metrics"><div class="sr-metric"><span>คะแนนรวม</span><b>'+Number(p.score||0).toLocaleString()+'</b></div><div class="sr-metric"><span>อันดับ</span><b>'+rank+' / '+players.length+'</b></div></div>'+(!final&&q?'<div class="sr-answer-reveal"><b>เฉลย:</b> '+fqFractionDisplay(q,srAnswerText(g,q))+'</div>':'')+'<p class="sr-subtle">'+(final?'การแข่งขันสิ้นสุดแล้ว':'รอครูไปข้อถัดไป')+'</p>'+(final?'<div class="sr-actions">'+srButton('sr-back','กลับหน้าหลัก')+'</div>':'')+'</div>');bind('sr-back',()=>srLeave(s.role));}
        if(window.MathJax)MathJax.typesetPromise([liveGameView]).catch(()=>{});
    }
}

function srUpdateCounter(s){
    return;const g=s.g,p=srRank(g.players),i=g.currentQuestionIndex,done=p.filter(([,a])=>a.pending?.index===i&&srTs(a.pending.submittedAt)!==null).sort((a,b)=>srTs(a[1].pending.submittedAt)-srTs(b[1].pending.submittedAt));
    const count=document.getElementById('sr-count');if(count)count.textContent='ส่งแล้ว '+done.length+' / '+p.length;
    const sent=document.getElementById('sr-sent');
    if(sent){
        if(!sent.querySelector('[data-mkm27-done]'))sent.innerHTML='<b class="text-emerald-200"></b><div data-mkm27-done class="sr-sent-group"></div><b class="text-amber-200"></b><div data-mkm27-missing class="sr-sent-group"></div>';
        const missing=p.filter(([,a])=>a.pending?.index!==i),groups=sent.children;
        const doneLabel='ส่งแล้ว '+done.length+' คน',missingLabel='ยังไม่ส่ง '+missing.length+' คน';
        if(groups[0].textContent!==doneLabel)groups[0].textContent=doneLabel;
        if(groups[2].textContent!==missingLabel)groups[2].textContent=missingLabel;
        const chips=rows=>rows.length?rows.map(([id,a])=>({key:'player:'+id,html:'<span class="sr-sent-chip">'+mkmRaceAvatar(g,a.avatar,id,'small')+mkmRaceName(g,a.name)+'</span>'})):[{key:'empty',html:'<span class="sr-subtle">—</span>'}];
        mkm27PatchList(groups[1],chips(done));mkm27PatchList(groups[3],chips(missing));
    }
}

function srTick(s){
    if(srState!==s)return;
    if(liveGameView.classList.contains('hidden')){srClear();return;}
    const g=s.g;if(g?.status!=='question')return;
    const start=srTs(g.questionDisplayedAt),duration=g.timerDuration*1000;
    const ms=start===null?null:Math.max(0,start+duration-Date.now());
    const label=document.getElementById('sr-time'),bar=document.getElementById('sr-bar');if(label){label.textContent=ms===null?'กำลังซิงก์…':cardLiveTimeLabel(ms);label.classList.toggle('sr-urgent',ms!==null&&ms<=5000);}if(bar)bar.style.width=(ms===null?100:100*ms/duration)+'%';
    {const disable=s.busy||ms===null||ms===0; liveGameView.querySelectorAll('button.sr-choice,#sr-answer-form button,#sr-complex-submit').forEach(b=>b.disabled=disable);}
}

async function srAction(s,action){
    if(s.busy)return;s.busy=true;
    try{await action();}catch(e){showMessage(e.message);}finally{s.busy=false;}
}

async function srSubmit(s,value){
    if(s.busy||!value&&value!=='0')return;const i=s.g.currentQuestionIndex;
    s.busy=true;srTick(s);
    try{const ref=doc(db,srPath(s.id)),uid=s.playerId||srUid();
        if(!uid||uid!==srUid())throw Error('บัญชีผู้เล่นเปลี่ยนไป กรุณาเชื่อมต่อใหม่');
        await runTransaction(db,async tx=>{
            const g=(await tx.get(ref)).data(),p=g.players?.[uid],start=srTs(g.questionDisplayedAt);
            if(g.status!=='question'||g.currentQuestionIndex!==i||p?.status!=='active'||start===null)throw Error('หมดเวลาหรือข้อเปลี่ยนแล้ว');
            if(p.pending?.index===i)return;
            const type=cardQuestionType(g),q=g.shuffledQuiz.questions[i];if(type==='complex'){if(value.split(' / ').length!==q.onetComplex.statements.length||!value.split(' / ').every(v=>['ใช่','ไม่ใช่'].includes(v)))throw Error('กรุณาตอบให้ครบ');}
            else if(type==='short_answer'||type==='fill_in_no_choices'){if(!value.trim()||value.length>300)throw Error('กรุณาพิมพ์คำตอบ');}
            else if(!/^\d+$/.test(value)||Number(value)>=cardChoices(g).length)throw Error('ตัวเลือกไม่ถูกต้อง');
            tx.update(ref,{players:{...g.players,[uid]:{...p,pending:{index:i,value,submittedAt:serverTimestamp()}}}});
        });
    }catch(e){const n=document.getElementById('sr-notice');if(n)n.textContent=e.message;}finally{s.busy=false;srTick(s);}
}
export { srHasMembership, srSyncNotice, srVerifyMissing, srSelf, srAnswerStats, srRender, srUpdateCounter, srTick, srAction, srSubmit };
