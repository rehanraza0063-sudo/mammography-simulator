/* Quiz Center + Final Practical Examination */
window.MS = window.MS || {};
(function(){
  const el=(...a)=>MS.UI.el(...a), btn=(...a)=>MS.UI.btn(...a);
  const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]), pick=a=>a[Math.floor(Math.random()*a.length)], rnd=(a,b)=>a+Math.random()*(b-a), f1=(x,n)=>(+x).toFixed(n==null?1:n);
  const Q = MS.Quiz = {};

  /* ---------- generators ---------- */
  const C=()=>MS.DATA.components, TL=()=>MS.DATA.tools;
  function genComp(){ const c=pick(C()); return {type:'comp',cat:'components',sec:'A',q:'Click the machine component that matches this description: “'+c.fn+'”',target:c.id,who:c.who,h:'Sahi jawab hai '+c.name+'. '+c.h,e:'The correct answer is the '+c.name+'. '+c.e}; }
  function genTool(){ const t=pick(TL()); const others=shuffle(TL().filter(x=>x!==t)).slice(0,3); const o=shuffle([t,...others]); return {type:'mcq',cat:'tools',sec:'B',q:'Which tool is described? “'+t.desc+'”',o:o.map(x=>x.icon+' '+x.name),a:o.indexOf(t),h:'Sahi jawab hai '+t.name+'. '+t.h,e:'The correct answer is the '+t.name+'. '+t.e}; }
  const FAULTQ=()=>MS.DATA.missions;
  function genFault(){ const m=pick(FAULTQ()); const others=shuffle(FAULTQ().filter(x=>x!==m)).slice(0,3).map(x=>x.causes[x.cause]); const o=shuffle([m.causes[m.cause],...others]); return {type:'mcq',cat:'faults',sec:'E',q:'Fault “'+m.err+'”. '+m.symptom+' What is the most likely cause?',o,a:o.indexOf(m.causes[m.cause]),who:m.fix.who,h:m.fix.h,e:'The most likely cause: '+m.causes[m.cause]+'. '+m.fix.e}; }
  const PRAC=[{tool:'forcemeter',comp:'paddle',t:'Check that the displayed compression force is accurate.'},{tool:'kvpmeter',comp:'tube',t:'Verify the accuracy of the selected tube voltage.'},{tool:'multimeter',comp:'electrical',t:'Check the electrical connections for continuity (power isolated).'},{tool:'dosimeter',comp:'detector',t:'Measure the air kerma for a simulated exposure.'},{tool:'survey',comp:'tubehead',t:'Check for leakage radiation around the tube head.'},{tool:'alfilters',comp:'collimator',t:'Measure the beam quality with aluminium filters (HVL).'},{tool:'phantom',comp:'platform',t:'Position the test object for an image-quality check.'}];
  function genPractical(){ const p=pick(PRAC); const t=TL().find(x=>x.id===p.tool), c=C().find(x=>x.id===p.comp); return {type:'practical',cat:'practical',sec:'B',q:'Practical task: '+p.t+' Select the correct tool and then click the correct component on the machine.',tool:p.tool,target:p.comp,h:'Is kaam ke liye sahi tool '+t.name+' hai aur woh '+c.name+' par use hota hai.',e:'The correct tool is the '+t.name+', used on the '+c.name+'.'}; }
  const CALC=[
   ()=>{ const s=pick([26,28,30,32]), m=+(s*(1+rnd(-0.06,0.06))).toFixed(1), a=(m-s)/s*100; return {q:'Selected '+s+' kVp, measured '+m+' kVp. Calculate the percentage error (1 decimal).',ans:+a.toFixed(1),tol:0.25,h:'Error equal hai measured minus selected, divided by selected, into hundred. Yahan jawab '+f1(a,1)+' percent hai.',e:'Error = (measured − selected) / selected × 100 = '+f1(a,1)+'%.'}; },
   ()=>{ const m=+rnd(4,6).toFixed(1), sd=+(m*rnd(0.02,0.08)).toFixed(2), c=sd/m*100; return {q:'Mean exposure '+m+' mGy, SD '+sd+' mGy. Calculate the CoV in % (1 decimal).',ans:+c.toFixed(1),tol:0.3,h:'CoV equal standard deviation divided by mean, into hundred. Jawab '+f1(c,1)+' percent hai.',e:'CoV = SD / mean × 100 = '+f1(c,1)+'%.'}; },
   ()=>{ const k=+rnd(3,8).toFixed(1), a=k*0.2*1*1.05; return {q:'Incident air kerma K = '+k+' mGy with g = 0.20, c = 1.00, s = 1.05. Calculate the AGD in mGy (2 decimals).',ans:+a.toFixed(2),tol:0.03,h:'AGD equal K into g into c into s, yaani '+f1(a,2)+' milligray.',e:'AGD = K × g × c × s = '+f1(a,2)+' mGy.'}; },
   ()=>{ const p=pick([0.05,0.07,0.1]), n=1/(2*p); return {q:'Detector pixel pitch is '+p+' mm. Calculate the Nyquist limit in lp/mm (1 decimal).',ans:+n.toFixed(1),tol:0.15,h:'Nyquist limit equal ek divided by do into pixel pitch, yaani '+f1(n,1)+' line pairs per millimetre.',e:'Nyquist limit = 1 / (2 × pixel pitch) = '+f1(n,1)+' lp/mm.'}; },
   ()=>{ const f=pick([0.1,0.2,0.3]), m=pick([1.5,1.8,2.0]), u=f*(m-1); return {q:'Focal spot '+f+' mm and magnification '+m+'. Calculate the geometric unsharpness Ug in mm (3 decimals).',ans:+u.toFixed(3),tol:0.006,h:'Ug equal f into m minus ek, yaani '+f1(u,3)+' millimetre.',e:'Ug = f × (m − 1) = '+f1(u,3)+' mm.'}; },
   ()=>{ const b=+rnd(90,110).toFixed(0), g=+(b*rnd(1.02,1.1)).toFixed(0), r=(g-b)/b*100; return {q:'Ghost ROI mean '+g+' and background ROI mean '+b+'. Calculate the ghost ratio in % (1 decimal).',ans:+r.toFixed(1),tol:0.3,h:'Ghost ratio equal ghost minus background, divided by background, into hundred, yaani '+f1(r,1)+' percent.',e:'Ghost ratio = (ghost − background) / background × 100 = '+f1(r,1)+'%.'}; },
   ()=>{ const r=pick([20,30,40,60]), d=r*10+pick([-9,-6,4,7,10]), e=d-r*10; return {q:'Reference block '+r*10+' mm, displayed thickness '+d+' mm. Calculate the error in mm.',ans:e,tol:0.2,h:'Error equal displayed minus reference, yaani '+e+' millimetre.',e:'Error = displayed − reference = '+e+' mm.'}; }
  ];
  function genCalc(){ const g=pick(CALC)(); return Object.assign({type:'calc',cat:'calc',sec:'C',who:'physicist'},g); }
  const bank=cat=>MS.DATA.quiz.filter(q=>q.cat===cat).map(q=>Object.assign({},q));
  const gens={components:genComp,tools:genTool,faults:genFault,practical:genPractical,calc:genCalc};
  function build(cat,n){ const out=[]; if(gens[cat]){ for(let i=0;i<n;i++) out.push(gens[cat]()); return out; }
    const b=shuffle(bank(cat)); return b.slice(0,n); }

  const CATS=[['mix','Mixed quiz','🎲',10],['components','Component identification','🔬',8],['tools','Tool identification','🧰',8],['physics','Physics and QC concepts','⚛️',8],['calc','Calculation questions','🧮',6],['faults','Fault diagnosis','🛠️',6],['order','Procedure ordering','🔢',4],['practical','Practical tasks (tool + component)','🎯',5],['maint','Maintenance questions','🧹',6],['safety','Radiation safety (Level 8 quiz)','☢️',8]];
  Q.open=function(){
    MS.UI.open('Quiz Center',(body)=>{
      body.appendChild(el('p',{text:'Multiple-choice, true or false, component and tool identification, fault diagnosis, procedure ordering, calculations and practical tasks. After each question a Hinglish voice explains the answer (English subtitles).'}));
      const g=el('div',{class:'grid g3'}); body.appendChild(g);
      CATS.forEach(([id,name,ic,n])=>{ const best=MS.Save.data.quiz.best[id]; g.appendChild(el('div',{class:'card click',onclick:()=>{ MS.Audio.sfx('click'); Q.start(id,name,n); }},el('div',{text:ic,style:{fontSize:'28px'}}),el('b',{text:name}),el('div',{text:n+' questions',style:{fontSize:'12px',color:'#64748b'}}),best!=null?el('span',{class:'tag ok',text:'Best '+best+'%'}):el('span',{class:'tag grey',text:'Not attempted'}))); });
      body.appendChild(el('div',{class:'card',style:{marginTop:'10px'}},el('b',{text:'Overall: '+MS.Save.data.quiz.correct+' correct of '+MS.Save.data.quiz.answered+' answered'})));
    },{music:'lab'});
  };
  Q.start=function(cat,name,n){
    let qs; if(cat==='mix'){ qs=shuffle([...build('components',2),...build('tools',2),...build('physics',2),...build('calc',1),...build('faults',2),...build('safety',1)]); } else qs=build(cat,n);
    run(qs,name,(sc,tot)=>{ const pct=Math.round(sc/tot*100); const d=MS.Save.data; d.quiz.best[cat]=Math.max(d.quiz.best[cat]||0,pct); if(cat==='safety'&&pct>=60) MS.Game.event('quiz_safety_pass'); MS.Game.xp(Math.round(pct/5),'Quiz '+name); MS.Game.check(); });
  };
  Q.quickComponent=function(id){ const c=C().find(x=>x.id===id); const others=shuffle(C().filter(x=>x!==c)).slice(0,3); const o=shuffle([c,...others]); const qs=[{type:'mcq',q:'Which component is described? “'+c.fn+'”',o:o.map(x=>x.name),a:o.indexOf(c),who:c.who,h:c.h,e:c.e},{type:'mcq',q:'Which is a common fault of the '+c.name+'?',o:shuffle([c.faults[0],...shuffle(C().filter(x=>x!==c)).slice(0,3).map(x=>x.faults[0])]),a:0,who:c.who,h:'Common faults mein '+c.faults[0]+' aata hai.',e:'A common fault is: '+c.faults[0]+'.'}]; qs[1].a=qs[1].o.indexOf(c.faults[0]); run(qs,'Quick quiz — '+c.name,()=>{}); };

  /* ---------- runner ---------- */
  function run(qs,title,onFinish,opts){
    opts=opts||{}; let i=0,score=0,answers=[];
    MS.UI.open(title,(body,api)=>{ api.redraw=()=>{ body.innerHTML=''; draw(); };
      function draw(){
        if(i>=qs.length){ const pct=Math.round(score/qs.length*100); body.appendChild(MS.UI.result(pct>=60,'Score: '+score+' / '+qs.length+' ('+pct+'%)',pct>=80?'Excellent!':pct>=60?'Good work — you passed.':'Review the explanations and try again.')); body.appendChild(el('div',{class:'row',style:{marginTop:'10px'}},btn('Close',()=>MS.UI.back(),'primary')));
          if(!api.fin){ api.fin=1; onFinish(score,qs.length,answers); MS.Audio.sfx(pct>=60?'success':'failure'); } return; }
        const q=qs[i]; body.appendChild(el('div',{class:'row',style:{justifyContent:'space-between'}},el('b',{text:'Question '+(i+1)+' of '+qs.length}),el('b',{text:'Score '+score}))); body.appendChild(MS.UI.bar(i/qs.length*100));
        body.appendChild(el('p',{text:q.q,style:{fontSize:'17px',fontWeight:'600',margin:'12px 0'}}));
        const fb=el('div'); const done=(ok)=>{ if(q.answered) return; q.answered=1; if(ok) score++; answers.push(ok); MS.Save.data.quiz.answered++; if(ok) MS.Save.data.quiz.correct++; MS.Audio.sfx(ok?'success':'failure');
          fb.appendChild(MS.UI.result(ok,ok?'Correct!':'Not correct',q.e)); MS.Dialogue.note(q.who||'physicist',q.h,q.e); fb.appendChild(btn(i<qs.length-1?'Next question ▶':'See score',()=>{ i++; MS.Dialogue.close(); api.redraw(); },'primary')); MS.Game.check(); };
        TYPE[q.type](q,body,done,api); body.appendChild(fb);
      } api.redraw();
    },{music:opts.music||'lab',onClose:()=>MS.Dialogue.close()});
  }
  Q.run=run;
  const TYPE={
    mcq:(q,b,done)=>{ q.o.forEach((o,k)=>{ const bt=el('button',{class:'opt',text:o,onclick:()=>{ if(q.answered) return; const ok=k===q.a; bt.classList.add(ok?'right':'wrong'); b.querySelectorAll('.opt').forEach((x,j)=>{ if(j===q.a) x.classList.add('right'); x.disabled=true; }); done(ok); }}); b.appendChild(bt); }); },
    tf:(q,b,done)=>{ ['True','False'].forEach((o,k)=>{ const bt=el('button',{class:'opt',text:o,onclick:()=>{ if(q.answered) return; const ok=k===q.a; b.querySelectorAll('.opt').forEach((x,j)=>{ if(j===q.a) x.classList.add('right'); x.disabled=true; }); if(!ok) bt.classList.add('wrong'); done(ok); }}); b.appendChild(bt); }); },
    order:(q,b,done)=>{ let arr=shuffle(q.items.slice()); const box=el('div'); b.appendChild(box); const draw=()=>{ box.innerHTML=''; arr.forEach((it,k)=>box.appendChild(el('div',{class:'chk'},el('b',{text:(k+1)+'.'}),el('span',{text:it,style:{flex:1}}),btn('▲',()=>{ if(k>0){ [arr[k-1],arr[k]]=[arr[k],arr[k-1]]; MS.Audio.sfx('click'); draw(); } },'small'),btn('▼',()=>{ if(k<arr.length-1){ [arr[k+1],arr[k]]=[arr[k],arr[k+1]]; MS.Audio.sfx('click'); draw(); } },'small')))); }; draw();
      b.appendChild(btn('Check order',()=>{ if(q.answered) return; const ok=arr.every((x,k)=>x===q.items[k]); done(ok); if(!ok) b.appendChild(el('p',{text:'Correct order: '+q.items.map((x,k)=>(k+1)+') '+x).join('  '),class:'note'})); },'primary')); },
    calc:(q,b,done)=>{ const inp=el('input',{type:'number',step:'any',placeholder:'Your answer',style:{width:'160px'}}); b.appendChild(el('div',{class:'row'},inp,btn('Check',()=>{ if(q.answered||inp.value==='') return; done(Math.abs(+inp.value-q.ans)<=q.tol); if(Math.abs(+inp.value-q.ans)>q.tol) b.appendChild(el('p',{class:'note',text:'Correct answer: '+q.ans})); },'primary'))); },
    comp:(q,b,done)=>{ const host=el('div',{class:'mwrap'}); host.innerHTML=MS.Machine.svg(); host.querySelectorAll('.badge-n').forEach(x=>x.style.display='none'); b.appendChild(host); host.addEventListener('click',e=>{ const c=e.target.closest('[data-c]'); if(!c||q.answered) return; MS.Audio.sfx('interact'); const ok=c.dataset.c===q.target; c.classList.add(ok?'target':'sel'); if(!ok){ const t=host.querySelector('[data-c="'+q.target+'"]'); t&&t.classList.add('target'); } done(ok); }); },
    practical:(q,b,done)=>{ let tool=null; const row=el('div',{class:'row'}); const draw=()=>{ row.innerHTML=''; TL().forEach(t=>row.appendChild(el('div',{class:'tool'+(tool===t.id?' sel':''),onclick:()=>{ tool=t.id; MS.Audio.sfx('tool'); draw(); }},el('div',{class:'ic',text:t.icon}),el('div',{text:t.name})))); }; draw(); b.appendChild(row); const host=el('div',{class:'mwrap',style:{marginTop:'8px'}}); host.innerHTML=MS.Machine.svg(); host.querySelectorAll('.badge-n').forEach(x=>x.style.display='none'); b.appendChild(host);
      host.addEventListener('click',e=>{ const c=e.target.closest('[data-c]'); if(!c||q.answered) return; if(!tool){ MS.UI.toast('Select a tool first','bad'); return; } const ok=tool===q.tool&&c.dataset.c===q.target; done(ok); }); }
  };

  /* ---------- Final Practical Examination ---------- */
  Q.openExam=function(){
    const unlocked=MS.Game.levelOpen(10);
    MS.UI.open('Final Practical Examination',(body)=>{
      const ex=MS.Save.data.exam;
      body.appendChild(el('p',{text:'Five sections: A) machine components, B) inspection and tools, C) experiments and calculations, D) maintenance and safety, E) troubleshooting. 18 questions, pass mark 60%. Best score so far: '+(ex.best||0)+'% ('+ex.attempts+' attempts).'}));
      body.appendChild(el('div',{class:'note',text:'Simulated practical examination — it assesses educational knowledge only and does not authorise any real servicing.'}));
      if(!unlocked) body.appendChild(el('div',{class:'safety',text:'The examination unlocks when you reach Level 10 (complete Levels 1–9), or enable practice mode in Game Settings.'}));
      body.appendChild(btn('Begin examination',()=>{ if(!unlocked){ MS.UI.toast('Complete Levels 1–9 first','bad'); MS.Audio.sfx('warn'); return; } startExam(); },'primary big'));
      MS.Dialogue.note('senior',MS.DATA.dlg.levelBrief[9].h,MS.DATA.dlg.levelBrief[9].e);
    },{music:'exam'});
  };
  function startExam(){
    const qs=[...build('components',4),...build('practical',3),...build('calc',4),...shuffle(MS.DATA.quiz.filter(q=>q.sec==='D').map(q=>Object.assign({},q))).slice(0,3),...build('faults',4)];
    MS.UI.back(); run(qs,'Final Practical Examination',(sc,tot)=>{ const pct=Math.round(sc/tot*100); MS.Game.examDone(pct); },{music:'exam'});
  }
})();
