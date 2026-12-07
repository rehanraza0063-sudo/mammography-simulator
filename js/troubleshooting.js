/* Troubleshooting Center: 10 fault missions (simulated) */
window.MS = window.MS || {};
(function(){
  const el=(...a)=>MS.UI.el(...a), btn=(...a)=>MS.UI.btn(...a);
  const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
  const T = MS.Trouble = {};
  const STEPS=['Error','Inspect','Diagnose','Cause','Solution','Repair','Verify','Result'];

  T.open = function(){
    MS.UI.open('Troubleshooting Center', (body)=>{
      body.appendChild(el('div',{class:'safety',text:'Educational simulation only. It is not a replacement for manufacturer-authorised servicing or real hospital safety procedures. Never open high-voltage parts, bypass interlocks or perform unauthorised repairs.'}));
      const g=el('div',{class:'grid g2',style:{marginTop:'10px'}}); body.appendChild(g);
      MS.DATA.missions.forEach(m=>{ const rec=MS.Save.data.missions[m.id]; const open=MS.Game.levelOpen(m.lvl);
        g.appendChild(el('div',{class:'card click'+(open?'':' locked'),onclick:()=>{ if(!open){ MS.UI.toast('Unlocks at Level '+m.lvl+' (or enable practice mode)','bad'); MS.Audio.sfx('warn'); return; } MS.Audio.sfx('click'); T.start(m.id); }},
          el('div',{class:'row',style:{justifyContent:'space-between'}},el('b',{text:'Mission '+m.id+': '+m.t}),rec&&rec.done?el('span',{class:'tag ok',text:'Score '+rec.score+'%'}):open?el('span',{class:'tag',text:'Available'}):el('span',{class:'tag grey',text:'🔒 Level '+m.lvl})),
          el('div',{text:m.err,style:{fontFamily:'Consolas,monospace',fontSize:'12px',color:'#b91c1c',marginTop:'4px'}}))); });
    },{music:'trouble'});
  };

  T.start = function(id){
    const M=MS.DATA.missions.find(m=>m.id===id);
    const S={step:0,max:0,insp:{},diagUsed:{},causeMist:0,solMist:0,repMist:0,causeOk:false,solOk:false,rep:shuffle(M.repair.map((s,i)=>({s,i}))),repNext:0,verified:false,causeOpts:shuffle(M.causes.map((c,i)=>({c,i}))),solOpts:shuffle(M.sols.map((c,i)=>({c,i})))};
    MS.UI.open('Mission '+id+': '+M.t,(body,api)=>{ api.redraw=()=>{ body.innerHTML=''; draw(M,S,body,api); }; api.redraw(); },{music:'trouble',onClose:()=>MS.Dialogue.close()});
    MS.Audio.sfx('error');
  };
  const gate=(M,S)=>[true,Object.keys(S.insp).length>=3,Object.keys(S.diagUsed).length>=1,S.causeOk,S.solOk,S.repNext>=M.repair.length,S.verified,true];
  function draw(M,S,body,api){
    const top=el('div',{class:'stepper'}); STEPS.forEach((n,i)=>top.appendChild(el('span',{class:i===S.step?'on':i<S.max?'done':'',text:(i+1)+'. '+n,onclick:()=>{ if(i<=S.max&&i<7){ S.step=i; api.redraw(); } }}))); body.appendChild(top);
    const box=el('div',{class:'card'}); body.appendChild(box); box.appendChild(el('h3',{text:STEPS[S.step]}));
    PG[S.step](M,S,box,api);
    if(S.step<7){ const nav=el('div',{class:'row',style:{marginTop:'12px',justifyContent:'space-between'}}); nav.appendChild(btn('◀ Previous',()=>{ S.step--; api.redraw(); },'ghost '+(S.step===0?'hidden':''))); nav.appendChild(btn(S.step===6?'Generate mission result ▶':'Next ▶',()=>{ if(!gate(M,S)[S.step]){ MS.UI.toast(hintFor(S.step),'bad'); MS.Audio.sfx('warn'); return; } S.step++; S.max=Math.max(S.max,S.step); if(S.step===7) finish(M,S); api.redraw(); },'primary')); body.appendChild(nav); }
  }
  const hintFor=s=>['','Inspect at least 3 points first','Use at least one diagnostic tool','Identify the likely cause first','Choose the correct solution first','Complete all repair steps in order','Run the post-repair verification first'][s];
  const PG=[
   (M,S,b)=>{ b.appendChild(el('div',{style:{background:'#fef2f2',border:'2px solid #dc2626',borderRadius:'10px',padding:'12px',fontFamily:'Consolas,monospace',color:'#991b1b',fontSize:'16px'},text:'⚠ '+M.err})); b.appendChild(el('p',{text:M.symptom,style:{fontSize:'15px'}})); b.appendChild(btn('🔊 Hear the briefing',()=>MS.Dialogue.note(M.v.who,M.v.h,M.v.e),'small')); b.appendChild(el('p',{text:'Approach: note the error → make it safe → inspect → diagnose → find the cause → choose a safe solution → repair → verify.',class:'note'})); setTimeout(()=>{ if(MS.UI.isOpen()&&!M._voiced){ M._voiced=1; MS.Dialogue.note(M.v.who,M.v.h,M.v.e); } },300); },
   (M,S,b,api)=>{ b.appendChild(el('p',{text:'Click each inspection point to see what you find. Inspect at least 3. Clues are not always obvious, and some points are red herrings.'})); M.inspect.forEach((p,i)=>{ const seen=S.insp[i]; b.appendChild(el('button',{class:'opt'+(seen?(p.clue?' right':''):''),onclick:()=>{ if(!S.insp[i]){ S.insp[i]=1; MS.Audio.sfx('inspect'); api.redraw(); } }},el('b',{text:'🔍 '+p.n}),seen?el('div',{text:'→ '+p.f,style:{marginTop:'3px',color:p.clue?'#166534':'#475569'}}):null)); }); b.appendChild(el('p',{text:'Inspected: '+Object.keys(S.insp).length+' / '+M.inspect.length})); },
   (M,S,b,api)=>{ b.appendChild(el('p',{text:'Choose virtual diagnostic tools. Every reading is simulated.'})); M.diag.forEach((d,i)=>{ b.appendChild(el('button',{class:'opt'+(S.diagUsed[i]&&d.good?' right':''),onclick:()=>{ S.diagUsed[i]=1; MS.Audio.sfx('multimeter'); api.redraw(); }},el('b',{text:'🧪 '+d.n}),S.diagUsed[i]?el('div',{text:'Reading: '+d.r,style:{marginTop:'3px'}}):null)); }); },
   (M,S,b,api)=>{ b.appendChild(el('p',{text:'What is the most likely cause?'})); S.causeOpts.forEach(o=>b.appendChild(el('button',{class:'opt'+(S.causeOk&&o.i===M.cause?' right':''),disabled:S.causeOk?true:null,onclick:()=>{ if(o.i===M.cause){ S.causeOk=true; MS.Audio.sfx('success'); MS.Dialogue.note(M.fix.who,M.fix.h,M.fix.e); } else { S.causeMist++; MS.Audio.sfx('failure'); MS.UI.toast('Not the most likely cause — review your inspection findings and readings','bad'); MS.Dialogue.react(false); } api.redraw(); }},o.c))); if(S.causeOk) b.appendChild(MS.UI.result(true,'Correct cause identified',M.causes[M.cause]+'.')); },
   (M,S,b,api)=>{ b.appendChild(el('p',{text:'Which solution is correct AND safe?'})); S.solOpts.forEach(o=>b.appendChild(el('button',{class:'opt'+(S.solOk&&o.i===M.sol?' right':''),disabled:S.solOk?true:null,onclick:()=>{ if(o.i===M.sol){ S.solOk=true; MS.Audio.sfx('success'); } else { S.solMist++; MS.Audio.sfx('failure'); MS.UI.toast('That option is wrong or unsafe — remember: never bypass safety devices or exceed your authorisation','bad'); } api.redraw(); }},o.c))); },
   (M,S,b,api)=>{ b.appendChild(el('p',{text:'Perform the simulated repair: click the steps in the correct order (safety first).'})); const ol=el('ol'); M.repair.slice(0,S.repNext).forEach(s=>ol.appendChild(el('li',{class:'ok',text:s}))); b.appendChild(ol); S.rep.forEach(o=>{ if(o.i<S.repNext) return; b.appendChild(el('button',{class:'opt',text:o.s,onclick:()=>{ if(o.i===S.repNext){ S.repNext++; MS.Audio.sfx('place'); MS.Audio.sfx('tool'); } else { S.repMist++; MS.Audio.sfx('failure'); MS.UI.toast('Wrong order — what must happen first?','bad'); } api.redraw(); }})); }); if(S.repNext>=M.repair.length) b.appendChild(MS.UI.result(true,'Repair actions completed','Now verify the result.')); },
   (M,S,b,api)=>{ b.appendChild(el('p',{text:'Post-repair verification is mandatory before the unit returns to use.'})); const out=el('div'); b.appendChild(out); if(S.verified){ out.appendChild(MS.UI.result(true,'Verification passed (simulated)',M.verify)); } else b.appendChild(btn('Run verification checks',async()=>{ out.innerHTML=''; for(const t of ['Power-on self-test','Safety functions','Fault no longer present','Functional check']){ const d=el('div',{class:'chk',text:'⏳ '+t}); out.appendChild(d); MS.Audio.sfx('calibrate'); await new Promise(r=>setTimeout(r,550)); d.textContent='✔ '+t+' — pass'; d.className='chk ok'; } S.verified=true; MS.Audio.sfx('success'); setTimeout(()=>api.redraw(),400); },'primary')); },
   (M,S,b)=>{ const sc=S.res; b.appendChild(MS.UI.result(true,'Mission complete — score '+sc.score+'%',sc.text)); b.appendChild(el('table',{class:'t'},el('tr',{},['Item','Detail'].map(h=>el('th',{text:h}))),sc.rows.map(r=>el('tr',{},r.map(c=>el('td',{text:c})))))); b.appendChild(el('div',{class:'safety',text:'Remember: this simulation does not replace manufacturer-authorised servicing or real hospital safety procedures.'})); b.appendChild(btn('Back to missions',()=>MS.UI.back(),'primary')); }
  ];
  function finish(M,S){
    const clues=M.inspect.map((p,i)=>p.clue&&S.insp[i]?1:0).reduce((a,b)=>a+b,0), totalClues=M.inspect.filter(p=>p.clue).length;
    let score=100-10*S.causeMist-10*S.solMist-5*S.repMist-(totalClues-clues)*5; score=Math.max(40,Math.min(100,score));
    const rows=[['Fault',M.err],['Clues found',clues+' / '+totalClues],['Diagnostic tools used',Object.keys(S.diagUsed).length+' / '+M.diag.length],['Wrong cause attempts',S.causeMist],['Wrong solution attempts',S.solMist],['Repair order errors',S.repMist],['Downtime recorded',M.downtime+' h'],['Final cause',M.causes[M.cause]]];
    S.res={score,rows,text:(score>=85?'Excellent troubleshooting! ':'Good — review the clues you missed. ')+'The fault was logged and the downtime added to the equipment record.'};
    MS.Game.missionDone(M.id,score,M);
    MS.Audio.jingle('complete'); MS.Dialogue.note(M.fix.who,M.fix.h,M.fix.e);
  }
})();
