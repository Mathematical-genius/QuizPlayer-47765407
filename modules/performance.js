
/* Opt-in local measurements. No network requests or student data. */
(function(){
 'use strict';
 let running=false,frame=0,previous=0,windowStart=0,count=0,jank=0,lastFPS=0,render={Sync:null,Live:null};
 let panel=null,output=null;
 const button=document.getElementById('mkm27-perf-toggle');
 const fmt=x=>x==null?'—':x.toFixed(1)+' ms';
 function reset(){previous=0;windowStart=0;count=0;jank=0;lastFPS=0;render={Sync:null,Live:null};}
 function update(){if(!output)return;const s=render.Sync,l=render.Live;
  output.textContent='FPS โดยประมาณ: '+(lastFPS||'กำลังวัด…')+'\nเฟรมช้า > 50 ms: '+jank+'\nSync: '+fmt(s?.last)+' (สูงสุด '+fmt(s?.max)+')\nLive: '+fmt(l?.last)+' (สูงสุด '+fmt(l?.max)+')';
 }
 function loop(now){
  if(!running||document.hidden){frame=0;return;}
  if(!windowStart)windowStart=now;
  if(previous&&now-previous>50)jank++;
  previous=now;count++;
  if(now-windowStart>=1000){lastFPS=Math.round(count*1000/(now-windowStart));count=0;windowStart=now;update();}
  frame=requestAnimationFrame(loop);
 }
 function stop(){running=false;if(frame)cancelAnimationFrame(frame);frame=0;if(panel)panel.remove();panel=null;output=null;if(button)button.setAttribute('aria-pressed','false');}
 function open(){
  if(running){stop();return;}
  running=true;reset();panel=document.createElement('aside');panel.className='mkm27-perf-panel';
  panel.innerHTML='<div><b>⚡ ความลื่นไหล V28</b><button type="button" aria-label="ปิดตัววัด">×</button></div><pre></pre><small>วัดการแสดงผลบนเครื่องนี้ ไม่ใช่ ping และไม่ส่งข้อมูลขึ้น Firebase</small>';
  output=panel.querySelector('pre');panel.querySelector('button').onclick=stop;
  document.body.append(panel);if(button)button.setAttribute('aria-pressed','true');update();frame=requestAnimationFrame(loop);
 }
 if(button){button.setAttribute('aria-pressed','false');button.onclick=open;}
 document.addEventListener('visibilitychange',()=>{if(!running)return;if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;}else{previous=0;windowStart=0;count=0;if(!frame)frame=requestAnimationFrame(loop);}});
 window.MKMPerf=Object.freeze({
  start:()=>running?performance.now():undefined,
  end:(kind,start)=>{if(!running||start===undefined||!(kind in render))return;const ms=performance.now()-start;render[kind]={last:ms,max:Math.max(render[kind]?.max||0,ms)};}
 });
})();

