/* Game state, progression (XP, ranks, levels, achievements, certificates) and in-game panels */
window.MS = window.MS || {};
(function(){
  const el=(...a)=>MS.UI.el(...a), btn=(...a)=>MS.UI.btn(...a);
  const G = MS.Game = { paused:true, running:false };
  const D=()=>MS.Save.data;
  const $=id=>document.getElementById(id);

  /* ---------- progression ---------- */
  G.rank=function(xp){ xp=xp==null?D().xp:xp; let r=MS.DATA.ranks[0]; MS.DATA.ranks.forEach(x=>{ if(xp>=x.xp) r=x; }); return r; };
  G.nextRank=function(){ const r=G.rank(); const i=MS.DATA.ranks.indexOf(r); return MS.DATA.ranks[i+1]||null; };
  G.log=function(t){ D().history.unshift({t:Date.now(),text:t}); if(D().history.length>80) D().history.pop(); };
  G.xp=function(n,why){ if(!D()) return; const before=G.rank(); D().xp+=n; G.log('+'+n+' XP — '+why); MS.UI.toast('+'+n+' XP — '+why,'good'); const after=G.rank(); if(after!==before){ MS.Audio.sfx('levelup'); MS.UI.toast('New rank: '+after.n,'gold'); G.log('Rank: '+after.n); } G.check(); };
  G.xpOnce=function(key,n,why){ if(D().flags[key]) return; D().flags[key]=1; G.xp(n,why); };
  G.event=function(key,n){ if(!D()) return; if(n===0){ G.check(); return; } MS.Save.count(key,n); G.check(); };
  G.levelOpen=function(l){ return MS.Save.settings.practice || (D()&&D().unlocked>=l); };
  G.addCert=function(title){ const d=D(); const c=d.certs.find(x=>x.title===title); if(c){ c.date=Date.now(); return; } d.certs.push({title,date:Date.now(),unit:'MG-01',name:d.name}); MS.UI.toast('Certificate earned: '+title,'gold'); MS.Audio.sfx('achievement'); G.log('Certificate: '+title); };

  let checking=false;
  G.check=function(){
    const d=D(); if(!d||checking) return; checking=true;
    try{
      // level completion
      const L=MS.DATA.levels[d.level-1];
      if(L && !d.completedLevels.includes(L.n) && L.objectives.every(o=>{ const [c,t]=o.check(d); return c>=t; })) completeLevel(L);
      // achievements
      MS.DATA.achievements.forEach(a=>{ if(!d.achievements[a.id] && a.check(d)){ d.achievements[a.id]=Date.now(); MS.UI.toast(a.i+' Achievement unlocked: '+a.n,'gold'); MS.Audio.sfx('achievement'); G.log('Achievement: '+a.n); } });
      G.hud();
      MS.Save.save(true);
    } finally { checking=false; }
  };
  function completeLevel(L){
    const d=D(); d.completedLevels.push(L.n); d.xp+=L.xp; G.log('Level '+L.n+' complete (+'+L.xp+' XP)');
    if(MS.DATA.certTitles[L.n]) G.addCert(MS.DATA.certTitles[L.n]);
    d.level=Math.min(10,L.n+1); d.unlocked=Math.max(d.unlocked,d.level); MS.Save.save(true);
    MS.Audio.sfx('levelup'); MS.Audio.jingle('achievement');
    setTimeout(()=>{ MS.UI.open('Level '+L.n+' Complete!',(body)=>{
      body.appendChild(el('div',{class:'card',style:{textAlign:'center'}},el('div',{text:'🎉',style:{fontSize:'46px'}}),el('h2',{text:L.title}),el('p',{text:'Reward: +'+L.xp+' XP'+(MS.DATA.certTitles[L.n]?' and a certificate':'')}),el('p',{text:'Rank: '+G.rank().n+' · Total XP: '+d.xp})));
      if(L.n<10){ const N=MS.DATA.levels[L.n]; body.appendChild(el('div',{class:'card',style:{marginTop:'10px'}},el('h3',{text:'Next: Level '+N.n+' — '+N.title}),el('ul',{},N.objectives.map(o=>el('li',{text:o.text}))))); }
      else body.appendChild(el('div',{class:'card',style:{marginTop:'10px'}},el('h3',{text:'You completed the career!'}),el('p',{text:'You are now a certified (simulated) Biomedical Engineering Specialist candidate. Keep practising — replay experiments to improve your scores.'})));
      MS.Dialogue.note('senior',MS.DATA.dlg.levelDone[L.n-1].h,MS.DATA.dlg.levelDone[L.n-1].e);
    },{music:'complete',foot:[btn(L.n<10?'Hear next briefing':'Close',()=>{ MS.UI.closeAll(); if(L.n<10){ const b=MS.DATA.dlg.levelBrief[L.n]; setTimeout(()=>MS.Dialogue.note('senior',b.h,b.e),300); } },'primary')]}); },600);
  }
  G.expDone=function(id,score,pass){
    const d=D(); const prev=d.experiments[id]; const first=!prev;
    d.experiments[id]={score:Math.max(score,prev?prev.score:0),pass,date:Date.now(),attempts:(prev?prev.attempts:0)+1};
    G.log('Experiment '+id+' score '+score+'%'); G.xp(first?20+Math.round(score/2):Math.round(score/10),'Experiment '+id+(first?' completed':' repeated'));
    G.event('exp_'+id);
  };
  G.missionDone=function(id,score,M){
    const d=D(); const prev=d.missions[id]; const first=!(prev&&prev.done);
    d.missions[id]={done:true,score:Math.max(score,prev?prev.score:0),date:Date.now()};
    if(first){ d.faults.unshift({date:Date.now(),comp:M.t,sev:'High',text:M.err,status:'Closed'}); const cur=d.downtime[d.downtime.length-1]; cur.h+=0; }
    G.log('Mission '+id+' complete ('+score+'%)'); G.xp(first?40+Math.round(score/2):5,'Mission '+id+(first?' solved':' repeated'));
    G.event('mission_done');
  };
  G.examDone=function(pct){
    const d=D(); const ex=d.exam; ex.attempts++; ex.best=Math.max(ex.best,pct); const pass=pct>=60;
    G.log('Final exam '+pct+'%'); if(pass&&!ex.passed){ ex.passed=true; G.addCert(MS.DATA.certTitles[10]); G.xp(150,'Final examination passed'); }
    G.check();
    MS.UI.toast(pass?'Examination passed!':'Examination not passed — review and retry',pass?'gold':'bad');
  };

  /* ---------- HUD ---------- */
  G.hud=function(){
    const d=D(); if(!d) return; const r=G.rank(), n=G.nextRank();
    $('hudRankName').textContent=d.name+' · '+r.n+' · Level '+d.level; const base=r.xp, top=n?n.xp:r.xp+1; $('hudXp').style.width=(n?Math.min(100,(d.xp-base)/(top-base)*100):100)+'%'; $('hudXpText').textContent=d.xp+' XP'+(n?' / '+n.xp:'');
    const L=MS.DATA.levels[d.level-1]; const box=$('objectives'); box.innerHTML='';
    box.appendChild(el('h4',{text:'Level '+L.n+': '+L.title}));
    L.objectives.forEach(o=>{ const [c,t]=o.check(d); const done=c>=t; box.appendChild(el('div',{class:'ob'+(done?' done':'')},el('span',{text:done?'✔':'○'}),el('span',{text:o.text+(t>1?' ('+c+'/'+t+')':'')}))); });
  };
  G.hint=function(t){ const h=$('hint'); if(t){ h.textContent=t; h.classList.add('on'); } else h.classList.remove('on'); };

  /* ---------- run control ---------- */
  G.pause=function(){ G.paused=true; };
  G.resume=function(){ if(G.running) G.paused=false; };
  G.restoreMusic=function(){ if(G.running&&MS.World) MS.Audio.playMusic(MS.World.music()); };
  G.start=function(){ // after save loaded
    G.running=true; $('hud').classList.remove('hidden'); G.hud(); MS.World.enter(D().room||'dept', D().px||300, true); MS.UI.closeAll(); G.paused=false; MS.Audio.playMusic(MS.World.music());
    if(!G.autosave) G.autosave=setInterval(()=>{ if(G.running&&D()){ D().room=MS.World.roomId; D().px=MS.Player.x; MS.Save.save(true); } },20000);
  };
  G.toMenu=function(){ if(D()){ D().room=MS.World.roomId; D().px=MS.Player.x; MS.Save.save(true); } G.running=false; G.paused=true; $('hud').classList.add('hidden'); MS.Dialogue.close(); MS.UI.stack.length=0; document.getElementById('overlay').classList.add('hidden'); MS.Main.menu(); };

  /* ---------- panels ---------- */
  G.openMap=function(){
    MS.UI.open('Fast Travel — Hospital Map',(body)=>{
      const g=el('div',{class:'grid g3'}); body.appendChild(g);
      MS.DATA.rooms.forEach(r=>g.appendChild(el('div',{class:'card click',onclick:()=>{ MS.UI.closeAll(); MS.World.enter(r.id,r.id===MS.World.roomId?MS.Player.x:200); MS.Audio.sfx('doorOpen'); }},el('b',{text:r.name}),el('div',{text:r.id===MS.World.roomId?'You are here':'Click to travel',style:{fontSize:'12px',color:'#64748b'}}),D().visited[r.id]?el('span',{class:'tag ok',text:'Visited'}):el('span',{class:'tag grey',text:'Not visited'}))));
      body.appendChild(el('p',{text:'Route: Storage ↔ Workshop ↔ Testing Lab ↔ Biomedical Department ↔ Examination Room ↔ Control Room',style:{marginTop:'10px',color:'#475569'}}));
    });
  };
  G.openToolkit=function(){
    MS.UI.open('Virtual Biomedical Engineering Toolkit',(body)=>{
      body.appendChild(el('p',{text:'12 tools. Pick them up from the shelf in the Equipment Storage Room. Use them in the Machine Lab (drag onto a component) or select them in experiments. Tools collected: '+D().tools.length+' / 12'}));
      const g=el('div',{class:'grid g3'}); body.appendChild(g);
      MS.DATA.tools.forEach(t=>{ const own=D().tools.includes(t.id); g.appendChild(el('div',{class:'card'+(own?'':' locked')},el('div',{class:'row',style:{alignItems:'center'}},el('span',{text:t.icon,style:{fontSize:'28px'}}),el('b',{text:t.name})),el('p',{text:t.desc,style:{fontSize:'13px'}}),el('div',{class:'row'},own?el('span',{class:'tag ok',text:'Collected'}):el('span',{class:'tag grey',text:'In storage'}),btn('🔊 Explain',()=>MS.Dialogue.note('senior',t.h,t.e),'small')))); });
    });
  };
  G.openShelf=function(){
    MS.UI.open('Equipment Storage — Tool Shelf',(body,api)=>{
      body.appendChild(el('p',{text:'Pick up the tools you need. Each tool has an English description and a Hinglish voice explanation.'}));
      const g=el('div',{class:'grid g4'}); body.appendChild(g);
      MS.DATA.tools.forEach(t=>{ const own=D().tools.includes(t.id); g.appendChild(el('div',{class:'card'},el('div',{text:t.icon,style:{fontSize:'30px'}}),el('b',{text:t.name}),el('p',{text:t.desc,style:{fontSize:'12px'}}),own?el('span',{class:'tag ok',text:'In your toolkit'}):btn('Pick up',()=>{ D().tools.push(t.id); MS.Audio.sfx('pickup'); MS.Dialogue.note('senior',t.h,t.e); MS.UI.toast('Picked up: '+t.name,'good'); G.check(); api.refresh(); },'primary small'))); });
      body.appendChild(el('div',{class:'row',style:{marginTop:'10px'}},btn('Collect all tools',()=>{ MS.DATA.tools.forEach(t=>{ if(!D().tools.includes(t.id)) D().tools.push(t.id); }); MS.Audio.sfx('pickup'); MS.UI.toast('All tools collected','good'); G.check(); api.refresh(); },'')));
    },{music:'hospital'});
  };
  G.openManual=function(){
    MS.UI.open('Simulated Service Manual',(body)=>{
      body.appendChild(el('div',{class:'safety',text:'Simulated excerpts for education. Real servicing follows the manufacturer service manual and AERB requirements, and only by authorised personnel.'}));
      MS.DATA.components.forEach(c=>body.appendChild(el('div',{class:'card',style:{marginTop:'8px'}},el('b',{text:c.n+'. '+c.name}),el('p',{text:'Maintenance: '+c.maint.join('; ')+'.',style:{fontSize:'13px'}}),el('p',{text:'Typical faults: '+c.faults.join('; ')+'.',style:{fontSize:'13px'}}))));
    });
  };
  G.openMissionBoard=function(){
    MS.UI.open('Mission Board — Career Progression',(body)=>{
      const d=D();
      body.appendChild(el('div',{class:'row',style:{alignItems:'center',justifyContent:'space-between'}},el('b',{text:'Rank: '+G.rank().n+' · '+d.xp+' XP'}),btn('Troubleshooting missions',()=>MS.Trouble.open(),'small'),btn('Experiments',()=>MS.Exp.openLab(),'small')));
      MS.DATA.levels.forEach(L=>{ const done=d.completedLevels.includes(L.n), cur=d.level===L.n, open=d.unlocked>=L.n;
        body.appendChild(el('div',{class:'card'+(open?'':' locked'),style:{marginTop:'8px',borderColor:cur?'#2563eb':''}},
          el('div',{class:'row',style:{justifyContent:'space-between',alignItems:'center'}},el('b',{text:'Level '+L.n+': '+L.title}),el('span',{class:'tag '+(done?'ok':cur?'':'grey'),text:done?'Completed':cur?'In progress':open?'Unlocked':'🔒 Locked'})),
          el('ul',{style:{margin:'4px 0 4px 18px'}},L.objectives.map(o=>{ const [c,t]=o.check(d); return el('li',{class:c>=t?'ok':'',text:o.text+(t>1?' ('+c+'/'+t+')':'')}); })),
          el('div',{class:'row',style:{alignItems:'center'}},el('span',{text:'Reward: '+L.xp+' XP'+(MS.DATA.certTitles[L.n]?' + certificate':''),style:{fontSize:'12px',color:'#64748b'}}),open?btn('🔊 Briefing',()=>MS.Dialogue.note('senior',MS.DATA.dlg.levelBrief[L.n-1].h,MS.DATA.dlg.levelBrief[L.n-1].e),'small'):null))); });
    });
  };
  G.openAchievements=function(){
    MS.UI.open('Achievement Gallery',(body)=>{
      const d=D()||{achievements:{},certs:[],history:[],xp:0,exam:{best:0,attempts:0},experiments:{},missions:{}};
      const have=Object.keys(d.achievements).length; body.appendChild(el('p',{text:'Badges: '+have+' / '+MS.DATA.achievements.length+' · Rank: '+G.rank(d.xp).n+' · XP '+d.xp}));
      const g=el('div',{class:'row'}); MS.DATA.achievements.forEach(a=>{ const got=d.achievements[a.id]; g.appendChild(el('div',{class:'badge'+(got?'':' locked'),title:a.d},el('div',{class:'i',text:a.i}),el('b',{text:a.n}),el('span',{text:got?new Date(got).toLocaleDateString():a.d}))); }); body.appendChild(g);
      body.appendChild(el('h3',{text:'Equipment inspection certificates',style:{marginTop:'14px'}})); if(!d.certs.length) body.appendChild(el('p',{text:'No certificates yet. Complete levels, the Preventive Maintenance checklist and the final examination.'}));
      d.certs.forEach(c=>body.appendChild(el('div',{class:'card',style:{marginTop:'6px'}},el('b',{text:'🏅 '+c.title}),el('div',{text:new Date(c.date).toLocaleDateString()+' · Unit '+c.unit,style:{fontSize:'12px',color:'#64748b'}}),btn('View / print',()=>showCert(c),'small'))));
      body.appendChild(el('h3',{text:'Performance history',style:{marginTop:'14px'}}));
      body.appendChild(el('div',{class:'card'},el('p',{text:'Practical examination best: '+d.exam.best+'% ('+d.exam.attempts+' attempts) · Experiments done: '+Object.keys(d.experiments).length+'/20 · Missions solved: '+Object.values(d.missions).filter(m=>m.done).length+'/10'}),d.history.length?el('ul',{style:{maxHeight:'200px',overflow:'auto',fontSize:'13px'}},d.history.slice(0,30).map(h=>el('li',{text:new Date(h.t).toLocaleString()+' — '+h.text}))):el('p',{text:'No history yet.'})));
      if(d.experiments&&Object.keys(d.experiments).length){ body.appendChild(el('h3',{text:'Saved experiment results'})); body.appendChild(el('table',{class:'t'},el('tr',{},['Experiment','Best score','Result','Attempts'].map(h=>el('th',{text:h}))),Object.keys(d.experiments).map(Number).sort((a,b)=>a-b).map(id=>{ const e=d.experiments[id]; return el('tr',{},[ 'Exp '+id+': '+MS.DATA.experiments.find(x=>x.id===id).t, e.score+'%', e.pass?'Pass':'Fail', e.attempts].map(c=>el('td',{text:String(c)}))); }))); }
    },{music:'hospital'});
  };
  function showCert(c){
    const wrap=el('div',{style:{position:'fixed',inset:0,background:'#000a',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center'}});
    const cert=el('div',{class:'cert printable',style:{background:'#fffbeb',width:'min(640px,94vw)'}},el('div',{text:'🏥',style:{fontSize:'40px'}}),el('h2',{text:'Certificate of Achievement'}),el('p',{text:'This (educational, simulated) certificate is awarded to'}),el('h1',{text:c.name||D().name,style:{margin:'4px 0'}}),el('p',{text:'for completing'}),el('h2',{text:c.title}),el('p',{text:'Equipment: '+c.unit+' Digital Mammography System · '+new Date(c.date).toLocaleDateString()}),el('p',{text:'Simulation only — not a real inspection or professional qualification.',style:{fontSize:'12px',color:'#78350f'}}));
    wrap.appendChild(el('div',{},cert,el('div',{class:'row',style:{justifyContent:'center',marginTop:'8px'}},btn('Print',()=>window.print(),'primary'),btn('Close',()=>wrap.remove(),''))));
    document.body.appendChild(wrap);
  }
  G.openPause=function(){
    MS.UI.open('Paused',(body)=>{
      const col=el('div',{class:'col',style:{alignItems:'center'}}); body.appendChild(col);
      [['▶ Resume',()=>MS.UI.closeAll(),'primary'],['💾 Save game',()=>{ D().room=MS.World.roomId; D().px=MS.Player.x; MS.Save.save(); MS.Audio.sfx('success'); },''],['🎯 Mission Board',()=>G.openMissionBoard(),''],['🔊 Audio Settings',()=>MS.Main.audioSettings(),''],['⚙ Game Settings',()=>MS.Main.gameSettings(),''],['🎮 Controls guide',()=>MS.Main.controls(),''],['🏆 Achievement Gallery',()=>G.openAchievements(),''],['🏠 Save and quit to main menu',()=>MS.UI.confirm('Save and return to the main menu?',()=>G.toMenu()),'danger']].forEach(([t,f,c])=>col.appendChild(el('button',{class:'btn big '+c,style:{width:'300px'},text:t,onclick:()=>{ MS.Audio.sfx('click'); f(); }})));
    },{cls:'narrow',noBack:true,music:null});
    // pause screen needs a way to close on Esc handled globally
  };

  /* ---------- talking to NPCs ---------- */
  G.talk=function(who){
    const d=D(); const first=!d.counters['talk_'+who]; const ch=MS.DATA.chars[who];
    MS.Save.count('talk_'+who); const open=()=>{
      MS.UI.open('Talk to '+ch.name+' — '+ch.title,(body)=>{
        body.appendChild(el('p',{text:ch.trait+'.',style:{color:'#475569'}}));
        const col=el('div',{class:'col'}); body.appendChild(col);
        col.appendChild(btn('Ask about my current level',()=>{ const b=MS.DATA.dlg.levelBrief[d.level-1]; MS.Dialogue.say([{who,h:b.h,e:b.e}]); },'primary'));
        body.appendChild(el('h3',{text:'Ask a question'}));
        MS.DATA.dlg.qa[who].forEach(qa=>col.appendChild(btn(qa.q.e,()=>MS.Dialogue.say([{who:'player',h:qa.q.h,e:qa.q.e},{who,h:qa.a.h,e:qa.a.e}]),'')));
        body.appendChild(el('h3',{text:'Safety reminder'})); col.appendChild(btn('Hear the safety reminder',()=>MS.Dialogue.say([{who,h:MS.DATA.dlg.safety.h,e:MS.DATA.dlg.safety.e}]),'ghost'));
        col.appendChild(btn('Say goodbye',()=>{ const f=MS.Dialogue.pick(MS.DATA.dlg.farewell[who]); MS.UI.closeAll(); MS.Dialogue.say([{who:'player',h:'Thank you, main chalta hoon.',e:'Thank you, I will go now.'},Object.assign({who},f)]); },'ghost'));
      },{cls:'mid',music:null});
    };
    G.check();
    const first_=MS.DATA.dlg.firstTalk[who];
    if(first && first_) MS.Dialogue.say(first_,open); else MS.Dialogue.say([MS.DATA.dlg.firstTalk.senior&&who==='senior'?MS.DATA.dlg.firstTalk.senior[0]:{who,h:'Haan, kaho. Kya poochna hai?',e:'Yes, go ahead. What would you like to ask?'}],open);
  };
})();
