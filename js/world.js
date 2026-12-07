/* 2D side-view hospital world: rooms, props, NPCs, doors, interaction */
window.MS = window.MS || {};
(function(){
  const W = MS.World = { roomId:'dept', camX:0, t:0, fade:null, hover:null };
  const VW=1280, VH=640, FLOOR=528;
  let cv, c, machineImg=null;
  const G=()=>MS.Game, P=()=>MS.Player;

  const ROOMS={
    storage:{w:1500,wall:['#e9eef4','#d6dfe9'],hot:[{x:300,w:260,label:'Tool shelf — pick up your tools',act:'shelf',draw:'shelf'},{x:800,w:200,label:'Inventory cabinet',act:'inventory',draw:'cabinet'},{x:1100,w:150,label:'Radiation survey meter stand',act:'survey',draw:'survey'}],doors:[{x:1440,to:'workshop',toX:140,label:'Workshop'}],npcs:[]},
    workshop:{w:1700,wall:['#e3e8ee','#ccd5df'],hot:[{x:360,w:300,label:'Maintenance bench — Maintenance Workshop',act:'workshop',draw:'bench'},{x:900,w:230,label:'Fault terminal — Troubleshooting Center',act:'trouble',draw:'terminal'},{x:1300,w:170,label:'Service manual rack',act:'manual',draw:'manual'}],doors:[{x:60,to:'storage',toX:1370,label:'Storage'},{x:1640,to:'testlab',toX:140,label:'Testing Lab'}],npcs:[]},
    testlab:{w:1700,wall:['#e7f2fa','#d0e4f2'],hot:[{x:460,w:320,label:'Experiment bench — Experiment Laboratory',act:'lab',draw:'labbench'},{x:1100,w:210,label:'Final Practical Examination desk',act:'exam',draw:'examdesk'}],doors:[{x:60,to:'workshop',toX:1560,label:'Workshop'},{x:1640,to:'dept',toX:140,label:'Biomedical Dept'}],npcs:[{who:'physicist',x:820,range:90}]},
    dept:{w:1800,wall:['#ebf3fc','#d5e5f6'],hot:[{x:300,w:200,label:'Mission Board',act:'missions',draw:'board'},{x:700,w:200,label:'Equipment Dashboard',act:'dashboard',draw:'dash'},{x:1150,w:190,label:'Quiz Center terminal',act:'quiz',draw:'quizterm'},{x:1450,w:180,label:'Achievement cabinet',act:'trophy',draw:'trophy'}],doors:[{x:60,to:'testlab',toX:1560,label:'Testing Lab'},{x:1740,to:'exam',toX:140,label:'Mammography Room'}],npcs:[{who:'senior',x:560,range:70}]},
    exam:{w:1700,wall:['#eef5fb','#dbe8f4'],hot:[{x:740,w:380,label:'Mammography machine — Machine Lab',act:'machine',draw:'machine'},{x:1300,w:160,label:'Lead apron rack',act:'apron',draw:'apron'}],doors:[{x:60,to:'dept',toX:1660,label:'Biomedical Dept'},{x:1640,to:'control',toX:140,label:'Control Room'}],npcs:[{who:'radiographer',x:1060,range:80}]},
    control:{w:1500,wall:['#e4eaf3','#cdd7e5'],hot:[{x:480,w:260,label:'Acquisition workstation',act:'workstation',draw:'workstation'},{x:940,w:220,label:'Exposure console and lead-glass window',act:'console',draw:'console'}],doors:[{x:60,to:'exam',toX:1560,label:'Exam Room'}],npcs:[]}
  };
  W.ROOMS=ROOMS;
  const npcs=[];
  W.music=()=>({storage:'hospital',workshop:'workshop',testlab:'lab',dept:'hospital',exam:'hospital',control:'hospital'})[W.roomId]||'hospital';

  W.init=function(){
    cv=document.getElementById('world'); c=cv.getContext('2d');
    cv.addEventListener('click',onClick); cv.addEventListener('mousemove',onMove); cv.addEventListener('mouseleave',()=>{ W.hover=null; });
    loadMachine();
    let last=performance.now(); (function loop(now){ const dt=Math.min(0.05,(now-last)/1000); last=now; W.t+=dt; step(dt); draw(); requestAnimationFrame(loop); })(last);
    window.addEventListener('keydown',onKey);
  };
  function loadMachine(){ const s=MS.Machine.svg({bare:true}).replace('<svg ','<svg width="720" height="560" '); const img=new Image(); img.onload=()=>{ machineImg=img; }; img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s); }

  W.enter=function(id,x,silent){
    W.roomId=id; const r=ROOMS[id]; P().x=Math.max(80,Math.min(r.w-80,x)); P().clearTarget(); npcs.length=0;
    r.npcs.forEach(n=>npcs.push({who:n.who,x:n.x,home:n.x,range:n.range,dir:-1,moving:false,phase:0,wait:Math.random()*2,tx:null}));
    const d=MS.Save.data; if(d){ d.room=id; d.visited[id]=1; }
    if(!silent){ MS.Audio.playMusic(W.music()); } G().check();
    const name=MS.DATA.rooms.find(x=>x.id===id).name; document.getElementById('hudRoom').textContent=name;
  };
  W.go=function(door){ if(W.fade) return; MS.Audio.sfx('doorOpen'); P().clearTarget(); W.fade={t:0,phase:0,cb:()=>{ W.enter(door.to,door.toX); MS.Audio.sfx('doorClose'); }}; };

  /* ---------- interaction ---------- */
  function nearest(){
    const px=P().x, r=ROOMS[W.roomId];
    for(const d of r.doors) if(Math.abs(px-d.x)<60) return {kind:'door',obj:d,label:'Go to '+d.label,x:d.x};
    for(const n of npcs) if(Math.abs(px-n.x)<110) return {kind:'npc',obj:n,label:'Talk to '+MS.DATA.chars[n.who].name,x:n.x};
    for(const h of r.hot) if(Math.abs(px-h.x)<h.w/2+50) return {kind:'hot',obj:h,label:h.label,x:h.x};
    return null;
  }
  W.interact=function(t){
    t=t||nearest(); if(!t) return; MS.Audio.sfx('interact');
    if(t.kind==='door') return W.go(t.obj);
    if(t.kind==='npc'){ P().emote='ask'; P().emoteT=1; return G().talk(t.obj.who); }
    const a=t.obj.act, M=MS.Machine, Mt=MS.Maint;
    ({shelf:()=>G().openShelf(),inventory:()=>Mt.openWorkshop('inv'),survey:()=>{ const tl=MS.DATA.tools.find(x=>x.id==='survey'); MS.Dialogue.note('physicist',tl.h,tl.e); MS.UI.toast('Use the survey meter on the tube head in the Machine Lab'); },workshop:()=>Mt.openWorkshop(),trouble:()=>MS.Trouble.open(),manual:()=>G().openManual(),lab:()=>MS.Exp.openLab(),exam:()=>MS.Quiz.openExam(),missions:()=>G().openMissionBoard(),dashboard:()=>Mt.openDashboard(),quiz:()=>MS.Quiz.open(),trophy:()=>G().openAchievements(),machine:()=>M.open(),apron:()=>MS.Dialogue.note('radiographer','Yeh lead aprons radiation protection ke liye hote hain. Real exposure ke time staff aur patient ko protection milta hai. Yahan sab simulated hai.','These lead aprons are for radiation protection. Staff and patients are protected during real exposures. Everything here is simulated.'),workstation:()=>M.open({focus:'workstation'}),console:()=>M.open({tab:'ops'})})[a]();
  };
  function worldPos(e){ const r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*VW/r.width+W.camX,y:(e.clientY-r.top)*VH/r.height}; }
  function pick(e){ const p=worldPos(e), r=ROOMS[W.roomId];
    for(const d of r.doors) if(Math.abs(p.x-d.x)<55&&p.y>330&&p.y<FLOOR+10) return {kind:'door',obj:d,label:'Go to '+d.label,x:d.x};
    for(const n of npcs) if(Math.abs(p.x-n.x)<50&&p.y>330&&p.y<FLOOR+10) return {kind:'npc',obj:n,label:'Talk to '+MS.DATA.chars[n.who].name,x:n.x};
    for(const h of r.hot) if(Math.abs(p.x-h.x)<h.w/2&&p.y>130&&p.y<FLOOR+10) return {kind:'hot',obj:h,label:h.label,x:h.x};
    return {kind:'floor',x:p.x}; }
  function onClick(e){ if(MS.UI.isOpen()||G().paused) return; MS.Audio.init(); const t=pick(e);
    if(t.kind==='floor'){ P().setTarget(Math.max(60,Math.min(ROOMS[W.roomId].w-60,t.x))); return; }
    const stop=t.kind==='hot'?Math.max(-t.obj.w/2+30,Math.min(t.obj.w/2-30,P().x-t.x))+t.x:t.x+(P().x<t.x?-70:70);
    P().setTarget(stop,()=>W.interact(t)); }
  function onMove(e){ if(MS.UI.isOpen()) return; W.hover=pick(e); }
  function onKey(e){
    if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return; const k=e.key.toLowerCase();
    if(k==='escape'||k==='p'){ if(!G().running) return; e.preventDefault();
      if(MS.UI.isOpen()){ const top=MS.UI.stack[MS.UI.stack.length-1]; if(top&&top.title==='Paused'||MS.UI.stack.length<=1) MS.UI.closeAll(); else MS.UI.back(); } else if(!MS.Dialogue.active()) G().openPause(); return; }
    if(!G().running||MS.UI.isOpen()||MS.Dialogue.active()) return;
    if(k==='e'||k==='enter') W.interact(); else if(k==='m') G().openMap(); else if(k==='t') G().openToolkit(); else if(k==='h') MS.Main.controls();
  }

  /* ---------- update ---------- */
  let stepDist=0;
  function step(dt){
    if(W.fade){ const f=W.fade; f.t+=dt/0.28; if(f.phase===0&&f.t>=1){ f.cb(); f.phase=1; f.t=0; } else if(f.phase===1&&f.t>=1) W.fade=null; }
    if(!G().running) return;
    const r=ROOMS[W.roomId];
    if(!G().paused && !W.fade){ const mv=P().update(dt,r.w); stepDist+=mv; const lim=P().run?85:60; if(stepDist>lim){ stepDist=0; MS.Audio.sfx(P().run?'run':'walk'); } }
    npcs.forEach(n=>{ const talking=MS.Dialogue.active()&&MS.Dialogue.who===n.who; const near=Math.abs(P().x-n.x)<140;
      if(talking||(near&&!G().paused)){ n.moving=false; n.dir=P().x<n.x?-1:1; return; }
      if(G().paused){ n.moving=false; return; }
      if(n.wait>0){ n.wait-=dt; n.moving=false; if(n.wait<=0){ n.tx=n.home+(Math.random()*2-1)*n.range; } return; }
      if(n.tx!=null){ const d=n.tx-n.x; if(Math.abs(d)<4){ n.tx=null; n.wait=1.5+Math.random()*3; n.moving=false; } else { n.dir=Math.sign(d); n.x+=n.dir*55*dt; n.moving=true; n.phase+=dt*7; } } else n.wait=0.5; });
    W.camX=Math.max(0,Math.min(r.w-VW,P().x-VW/2));
    const near=(MS.UI.isOpen()||MS.Dialogue.active())?null:nearest(); G().hint(near&&!G().paused?'E — '+near.label:(W.hover&&W.hover.kind!=='floor'&&!MS.UI.isOpen()?'Click: '+W.hover.label:null));
  }

  /* ---------- drawing ---------- */
  const rr=(x,y,w,h,r)=>{ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); };
  const box=(x,y,w,h,f,s)=>{ c.fillStyle=f; c.fillRect(x,y,w,h); if(s){ c.strokeStyle=s; c.strokeRect(x,y,w,h); } };
  function draw(){
    c.clearRect(0,0,VW,VH);
    if(!MS.Game.running){ const g=c.createLinearGradient(0,0,0,VH); g.addColorStop(0,'#1e3a8a'); g.addColorStop(1,'#0b1b3a'); c.fillStyle=g; c.fillRect(0,0,VW,VH); return; }
    const r=ROOMS[W.roomId], cam=W.camX; c.save(); c.translate(-cam,0);
    background(r);
    r.doors.forEach(drawDoor);
    r.hot.forEach(h=>{ PROPS[h.draw](h.x,FLOOR,h.w); const near=nearest(); if(near&&near.obj===h){ c.strokeStyle='rgba(37,99,235,'+(0.5+0.4*Math.sin(W.t*5))+')'; c.lineWidth=3; rr(h.x-h.w/2-8,FLOOR-230,h.w+16,238,12); c.stroke(); } });
    const list=[...npcs.map(n=>({n,x:n.x})),{p:1,x:P().x}].sort((a,b)=>a.x-b.x);
    list.forEach(o=>{ if(o.p){ const talking=MS.Dialogue.active()&&MS.Dialogue.who==='player'&&MS.Dialogue.talking; MS.Chars.drawPerson(c,P().x,FLOOR+6,{who:'player',facing:P().dir,moving:P().moving,run:P().run,phase:P().phase,talking,t:W.t,emote:P().emote,name:MS.Save.data?MS.Save.data.name:'You'}); }
      else { const n=o.n; const talking=MS.Dialogue.active()&&MS.Dialogue.who===n.who&&MS.Dialogue.talking; MS.Chars.drawPerson(c,n.x,FLOOR+6,{who:n.who,facing:n.dir,moving:n.moving,phase:n.phase,talking,t:W.t,emote:talking?MS.Dialogue.emote:null,name:MS.DATA.chars[n.who].name}); } });
    c.restore();
    // vignette + fade
    if(W.fade){ const a=W.fade.phase===0?W.fade.t:1-W.fade.t; c.fillStyle='rgba(8,20,45,'+Math.max(0,Math.min(1,a))+')'; c.fillRect(0,0,VW,VH); }
  }
  function background(r){
    const w=r.w; const g=c.createLinearGradient(0,0,0,FLOOR); g.addColorStop(0,r.wall[0]); g.addColorStop(1,r.wall[1]); c.fillStyle=g; c.fillRect(0,0,w,FLOOR);
    // ceiling lights
    for(let x=150;x<w;x+=300){ box(x,0,160,16,'#f8fafc'); const gl=c.createLinearGradient(0,16,0,150); gl.addColorStop(0,'rgba(255,255,230,.35)'); gl.addColorStop(1,'rgba(255,255,230,0)'); c.fillStyle=gl; c.beginPath(); c.moveTo(x,16); c.lineTo(x+160,16); c.lineTo(x+230,170); c.lineTo(x-70,170); c.fill(); }
    box(0,16,w,4,'#b6c3d3');
    // windows
    if(W.roomId==='dept'||W.roomId==='testlab'||W.roomId==='exam') for(let x=1000;x<w-300;x+=420){ if(W.roomId==='dept'&&x>900&&x<1300) continue; box(x,70,150,110,'#bfe3ff','#8aa4bf'); c.strokeStyle='#8aa4bf'; c.beginPath(); c.moveTo(x+75,70); c.lineTo(x+75,180); c.moveTo(x,125); c.lineTo(x+150,125); c.stroke(); }
    // wall banner
    const nm=MS.DATA.rooms.find(x=>x.id===W.roomId).name.toUpperCase(); c.fillStyle='#1d4ed8'; rr(w/2-230,36,460,34,8); c.fill(); c.fillStyle='#fff'; c.font='700 16px Segoe UI,Arial'; c.textAlign='center'; c.fillText(nm,w/2,58);
    // room specific
    if(W.roomId==='exam'){ const on=MS.Machine.exposing; box(w-420,90,130,40,on?'#ef4444':'#7f1d1d','#450a0a'); c.fillStyle='#fff'; c.font='700 16px Arial'; c.fillText('X-RAY ON',w-355,116); c.fillStyle='rgba(239,68,68,'+(on?0.25:0)+')'; c.fillRect(0,0,w,FLOOR); }
    if(W.roomId==='control'){ box(1180,120,260,260,'rgba(147,197,253,.5)','#475569'); c.fillStyle='#334155'; c.font='600 13px Arial'; c.fillText('LEAD GLASS VIEWING WINDOW',1310,110); box(1180,120,260,12,'#475569'); }
    if(W.roomId==='workshop'){ box(100,110,600,200,'#c9a66b','#8d6e3f'); for(let i=0;i<14;i++){ c.fillStyle='#64748b'; c.fillRect(120+i*42,130,6,90); c.fillStyle='#ef4444'; c.fillRect(135+i*42,150,16,6); } }
    if(W.roomId==='storage'){ for(let x=1250;x<1450;x+=60) box(x,100,36,60,'#94a3b8'); }
    // posters
    if(W.roomId==='dept'){ box(950,90,120,150,'#fff','#94a3b8'); c.fillStyle='#1d4ed8'; c.font='700 12px Arial'; c.fillText('SAFETY FIRST',1010,115); c.fillStyle='#475569'; c.font='11px Arial'; c.fillText('Never bypass',1010,140); c.fillText('an interlock',1010,156); c.fillText('AERB aware',1010,180); }
    // floor
    const fg=c.createLinearGradient(0,FLOOR,0,VH); fg.addColorStop(0,'#c5d0dc'); fg.addColorStop(1,'#9fb0c2'); c.fillStyle=fg; c.fillRect(0,FLOOR,w,VH-FLOOR);
    c.strokeStyle='rgba(255,255,255,.35)'; c.lineWidth=1; for(let x=0;x<w;x+=90){ c.beginPath(); c.moveTo(x,FLOOR); c.lineTo(x-40,VH); c.stroke(); } box(0,FLOOR-4,w,6,'#8da0b6');
    box(0,FLOOR+2,w,4,'rgba(0,0,0,.12)');
  }
  function drawDoor(d){ const x=d.x-45; box(x-6,FLOOR-190,102,194,'#64748b'); box(x,FLOOR-184,90,184,'#cfd8e3','#475569'); box(x+10,FLOOR-170,70,100,'#bfe3ff','#64748b'); box(x+10,FLOOR-56,70,4,'#94a3b8'); c.fillStyle='#475569'; c.beginPath(); c.arc(x+80,FLOOR-80,5,0,7); c.fill(); c.fillStyle='#1d4ed8'; rr(d.x-62,FLOOR-228,124,26,6); c.fill(); c.fillStyle='#fff'; c.font='700 12px Arial'; c.textAlign='center'; c.fillText((d.x<200?'◀ ':'')+d.label+(d.x>200?' ▶':''),d.x,FLOOR-210); }
  const label=(t,x,y)=>{ c.fillStyle='rgba(15,42,87,.85)'; c.font='600 12px Arial'; c.textAlign='center'; const w=c.measureText(t).width+14; rr(x-w/2,y-14,w,20,8); c.fill(); c.fillStyle='#fff'; c.fillText(t,x,y); };
  const PROPS={
    shelf(x,y,w){ box(x-w/2,y-220,w,220,'#a1887f','#6d4c41'); for(let i=0;i<4;i++){ box(x-w/2,y-220+i*60,w,8,'#6d4c41'); } const ic=MS.DATA.tools.map(t=>t.icon); c.font='26px sans-serif'; c.textAlign='center'; for(let r=0;r<3;r++) for(let k=0;k<4;k++){ box(x-w/2+14+k*60,y-218+r*60+18,48,34,['#cbd5e1','#bfdbfe','#fde68a','#bbf7d0'][(r+k)%4],'#64748b'); const i=r*4+k; const own=MS.Save.data&&MS.Save.data.tools.includes(MS.DATA.tools[i].id); c.globalAlpha=own?0.25:1; c.fillText(ic[i],x-w/2+38+k*60,y-218+r*60+44); c.globalAlpha=1; } label('TOOL SHELF',x,y-232); },
    cabinet(x,y,w){ box(x-w/2,y-200,w,200,'#94a3b8','#475569'); for(let i=0;i<4;i++){ box(x-w/2+8,y-192+i*48,w-16,40,'#cbd5e1','#64748b'); box(x-12,y-176+i*48,24,6,'#475569'); } label('INVENTORY',x,y-212); },
    survey(x,y,w){ c.strokeStyle='#475569'; c.lineWidth=4; c.beginPath(); c.moveTo(x,y-110); c.lineTo(x-40,y); c.moveTo(x,y-110); c.lineTo(x+40,y); c.moveTo(x,y-110); c.lineTo(x,y); c.stroke(); box(x-34,y-190,68,80,'#fbbf24','#92400e'); box(x-26,y-182,52,30,'#052e16','#064e3b'); c.fillStyle='#4ade80'; c.font='12px monospace'; c.textAlign='center'; c.fillText('0.1 µSv/h',x,y-162); c.beginPath(); c.arc(x,y-130,10,0,7); c.fillStyle='#78350f'; c.fill(); label('SURVEY METER',x,y-206); },
    bench(x,y,w){ box(x-w/2,y-100,w,14,'#78909c','#455a64'); box(x-w/2+10,y-86,12,86,'#546e7a'); box(x+w/2-22,y-86,12,86,'#546e7a'); box(x-110,y-170,100,70,'#0f172a','#475569'); c.strokeStyle='#22d3ee'; c.beginPath(); for(let i=0;i<90;i++){ const yy=y-135+Math.sin(i/6+W.t*4)*18; i?c.lineTo(x-105+i,yy):c.moveTo(x-105,yy); } c.stroke(); box(x+20,y-130,60,30,'#ef4444','#7f1d1d'); box(x+100,y-120,30,20,'#cbd5e1','#64748b'); c.fillStyle='#fff'; c.font='24px sans-serif'; c.textAlign='center'; c.fillText('🧰',x+60,y-108); label('MAINTENANCE BENCH',x,y-190); },
    terminal(x,y,w){ box(x-w/2,y-90,w,12,'#78909c'); box(x-w/2+10,y-78,10,78,'#546e7a'); box(x+w/2-20,y-78,10,78,'#546e7a'); box(x-70,y-190,140,100,'#1e293b','#475569'); box(x-62,y-182,124,84,'#1f0a0a'); c.fillStyle=Math.sin(W.t*4)>0?'#ef4444':'#7f1d1d'; c.font='700 14px monospace'; c.textAlign='center'; c.fillText('⚠ FAULT',x,y-150); c.fillStyle='#fca5a5'; c.font='11px monospace'; c.fillText('10 missions',x,y-130); c.fillText('waiting',x,y-116); label('TROUBLESHOOTING CENTER',x,y-206); },
    manual(x,y,w){ box(x-w/2,y-200,w,200,'#8d6e63','#5d4037'); for(let r=0;r<4;r++){ box(x-w/2,y-200+r*50,w,6,'#5d4037'); for(let k=0;k<9;k++){ box(x-w/2+8+k*16,y-196+r*50+6,12,38,['#1d4ed8','#0ea5e9','#475569','#b91c1c'][(r+k)%4]); } } label('SERVICE MANUALS',x,y-212); },
    labbench(x,y,w){ box(x-w/2,y-100,w,14,'#b0bec5','#607d8b'); box(x-w/2+10,y-86,12,86,'#78909c'); box(x+w/2-22,y-86,12,86,'#78909c'); box(x-120,y-130,70,30,'#fde68a','#b45309'); c.fillStyle='#78350f'; c.font='9px Arial'; c.textAlign='center'; c.fillText('PHANTOM',x-85,y-111); box(x-30,y-160,60,60,'#0f172a','#475569'); c.fillStyle='#4ade80'; c.font='700 16px monospace'; c.fillText('28.1',x,y-125); box(x+50,y-135,50,35,'#e2e8f0','#64748b'); for(let i=0;i<4;i++) box(x+55,y-132+i*6,40,4,'#94a3b8'); box(x+115,y-150,28,50,'#bae6fd','#0284c7'); c.fillStyle='rgba(2,132,199,.4)'; c.fillRect(x+117,y-125,24,23); label('EXPERIMENT LABORATORY',x,y-176); },
    examdesk(x,y,w){ box(x-w/2,y-95,w,12,'#a1887f','#6d4c41'); box(x-w/2+8,y-83,10,83,'#8d6e63'); box(x+w/2-18,y-83,10,83,'#8d6e63'); box(x-60,y-150,70,55,'#fff','#94a3b8'); c.fillStyle='#1d4ed8'; c.font='700 12px Arial'; c.textAlign='center'; c.fillText('FINAL',x-25,y-128); c.fillText('EXAM',x-25,y-112); box(x+25,y-125,50,30,'#fde68a','#b45309'); const lock=MS.Save.data&&MS.Game.levelOpen(10); label(lock?'FINAL EXAMINATION — OPEN':'FINAL EXAMINATION',x,y-166); },
    board(x,y,w){ box(x-w/2,y-230,w,160,'#c19a6b','#6d4c41'); box(x-w/2+8,y-222,w-16,144,'#d7b98a'); const cols=['#fff','#fef08a','#bfdbfe','#bbf7d0']; for(let i=0;i<6;i++){ c.save(); c.translate(x-w/2+30+(i%3)*58,y-205+Math.floor(i/3)*64); c.rotate((i-3)*0.03); box(0,0,48,50,cols[i%4],'#94a3b8'); c.fillStyle='#475569'; for(let k=0;k<4;k++) c.fillRect(6,8+k*9,34,3); c.restore(); } c.fillStyle='#ef4444'; c.beginPath(); c.arc(x,y-224,5,0,7); c.fill(); label('MISSION BOARD',x,y-242); },
    dash(x,y,w){ box(x-w/2,y-95,w,10,'#78909c'); box(x-w/2+8,y-85,10,85,'#546e7a'); box(x+w/2-18,y-85,10,85,'#546e7a'); box(x-85,y-200,170,105,'#0f172a','#475569'); for(let i=0;i<6;i++){ const hh=20+Math.abs(Math.sin(W.t*1.5+i))*50; box(x-70+i*24,y-110-hh,16,hh,'#38bdf8'); } c.fillStyle='#4ade80'; c.font='11px monospace'; c.textAlign='center'; c.fillText('MG-01  IN SERVICE',x,y-186); label('EQUIPMENT DASHBOARD',x,y-216); },
    quizterm(x,y,w){ box(x-w/2,y-95,w,10,'#78909c'); box(x-w/2+8,y-85,10,85,'#546e7a'); box(x+w/2-18,y-85,10,85,'#546e7a'); box(x-70,y-190,140,95,'#1e3a8a','#475569'); c.fillStyle='#fde68a'; c.font='700 52px Arial'; c.textAlign='center'; c.fillText('?',x,y-120+Math.sin(W.t*3)*3); label('QUIZ CENTER',x,y-206); },
    trophy(x,y,w){ box(x-w/2,y-210,w,210,'rgba(191,227,255,.55)','#64748b'); box(x-w/2,y-120,w,8,'#64748b'); c.font='42px sans-serif'; c.textAlign='center'; c.fillText('🏆',x,y-140); c.font='28px sans-serif'; c.fillText('🏅',x-40,y-60); c.fillText('🎖️',x+40,y-60); label('ACHIEVEMENTS',x,y-222); },
    machine(x,y,w){ if(machineImg){ const s=0.74; c.drawImage(machineImg,x-300*s,y-500*s+8,720*s,560*s); } label('MAMMOGRAPHY MACHINE (simulated)',x,y-392); },
    apron(x,y,w){ box(x-w/2,y-190,8,190,'#64748b'); box(x+w/2-8,y-190,8,190,'#64748b'); box(x-w/2,y-190,w,8,'#64748b'); for(let i=0;i<3;i++){ c.fillStyle=['#64748b','#475569','#334155'][i]; rr(x-w/2+14+i*42,y-176,34,110,8); c.fill(); } c.fillStyle='#fbbf24'; c.font='700 10px Arial'; c.textAlign='center'; c.fillText('Pb',x,y-120); label('LEAD APRONS',x,y-202); },
    workstation(x,y,w){ box(x-w/2,y-95,w,12,'#78909c'); box(x-w/2+8,y-83,10,83,'#546e7a'); box(x+w/2-18,y-83,10,83,'#546e7a'); box(x-90,y-210,180,115,'#0f172a','#475569'); c.fillStyle='#bae6fd'; c.beginPath(); c.ellipse(x,y-150,55,32,0,0,7); c.fill(); c.fillStyle='#4ade80'; c.font='10px monospace'; c.textAlign='center'; c.fillText('PHANTOM-01 (SIMULATED)',x,y-196); box(x-50,y-90,100,8,'#cbd5e1'); label('ACQUISITION WORKSTATION',x,y-226); },
    console(x,y,w){ box(x-w/2,y-120,w,120,'#475569','#1e293b'); box(x-w/2+14,y-105,w-28,40,'#0f172a'); c.fillStyle='#22d3ee'; c.font='11px monospace'; c.textAlign='center'; c.fillText('kV 28  mAs --  READY',x,y-80); c.fillStyle='#ef4444'; c.beginPath(); c.arc(x-30,y-40,16,0,7); c.fill(); c.fillStyle='#22c55e'; c.beginPath(); c.arc(x+30,y-40,12,0,7); c.fill(); label('EXPOSURE CONSOLE',x,y-136); }
  };
})();
