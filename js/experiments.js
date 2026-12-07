/* Experiment laboratory: generic 13-section engine + 20 interactive practical activities (all simulated) */
window.MS = window.MS || {};
(function(){
  const el=(...a)=>MS.UI.el(...a), btn=(...a)=>MS.UI.btn(...a);
  const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)], shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
  const gauss=()=>MS.Img.gauss(Math.random), f1=(x,n)=>(+x).toFixed(n==null?1:n);
  const PAGES=['Introduction','Objective','Theory','Instruments','Setup','Procedure','Practical','Readings','Calculation','Result','Interpretation','Safety','Assessment'];
  const E = MS.Exp = {};
  const sim=()=>el('span',{class:'sim',text:'SIMULATED'});
  const numIn=(ph,w)=>el('input',{type:'number',step:'any',placeholder:ph||'',style:{width:(w||110)+'px'}});
  const sel=(opts)=>{ const s=el('select'); opts.forEach((o,i)=>s.appendChild(el('option',{value:i,text:o}))); return s; };
  const close=(a,b,tol)=>Math.abs(a-b)<=tol;

  /* ---------------- lab menu ---------------- */
  E.openLab = function(){
    MS.UI.open('Experiment Laboratory', (body)=>{
      body.appendChild(el('div',{class:'note',text:'20 experiments. Every measurement is simulated. Reference values are illustrative educational values, not universal clinical acceptance limits; actual criteria depend on AERB requirements, manufacturer instructions, institutional protocols and qualified medical physics guidance.'}));
      const g=el('div',{class:'grid g4'}); body.appendChild(g);
      MS.DATA.experiments.forEach(x=>{
        const done=MS.Save.data.experiments[x.id]; const open=MS.Game.levelOpen(x.lvl);
        const c=el('div',{class:'card click'+(open?'':' locked'),onclick:()=>{ if(!open){ MS.UI.toast('Unlocks at Level '+x.lvl+' (or enable practice mode in Game Settings)','bad'); MS.Audio.sfx('warn'); return; } MS.Audio.sfx('click'); E.start(x.id); }},
          el('div',{class:'row',style:{justifyContent:'space-between'}},el('b',{text:'Experiment '+x.id}),done?el('span',{class:'tag ok',text:'Best '+done.score+'%'}):open?el('span',{class:'tag',text:'Ready'}):el('span',{class:'tag grey',text:'🔒 Level '+x.lvl})),
          el('div',{text:x.t,style:{fontWeight:'600',color:'#1e3a8a',marginTop:'4px'}}));
        g.appendChild(c); });
    },{music:'lab'});
  };

  /* ---------------- experiment runner ---------------- */
  E.start = function(id){
    const X=MS.DATA.experiments.find(x=>x.id===id); const S={page:0,max:0,instrOk:false,setupOk:false,instrMist:0,setupMist:0,res:null,interp:null,assess:null,assessRes:null,ack:false,ordered:shuffle(X.setup.map((s,i)=>({s,i}))),setupNext:0,sel:{}};
    MS.UI.open('Experiment '+id+': '+X.t, (body,api)=>{ draw(body,api); function draw(){ render(X,S,body,api); } api.redraw=()=>{ body.innerHTML=''; render(X,S,body,api); }; api.redraw(); },{music:'experiment',onClose:()=>MS.Dialogue.close()});
  };
  function gate(X,S,p){ return [true,true,true,S.instrOk,S.setupOk,true,!!S.res,true,true,true,S.interp!=null,S.ack,S.assess!=null&&S.assessRes!=null][p]; }
  function render(X,S,body,api){
    const top=el('div',{class:'stepper'}); PAGES.forEach((n,i)=>top.appendChild(el('span',{class:(i===S.page?'on':i<S.max?'done':''),text:(i+1)+'. '+n,onclick:()=>{ if(i<=S.max){ S.page=i; api.redraw(); } }}))); body.appendChild(top);
    const box=el('div',{class:'card'}); body.appendChild(box);
    box.appendChild(el('div',{class:'row',style:{justifyContent:'space-between'}},el('h3',{text:PAGES[S.page]}),sim()));
    const voice={0:'intro',2:'theory',5:'proc',9:'res'}[S.page];
    if(voice){ box.appendChild(btn('🔊 Hear the instructor',()=>MS.Dialogue.note(X.v[voice].who,X.v[voice].h,X.v[voice].e),'small')); if(S.voicedPage!==S.page){ S.voicedPage=S.page; setTimeout(()=>{ if(MS.UI.isOpen()) MS.Dialogue.note(X.v[voice].who,X.v[voice].h,X.v[voice].e); },250); } }
    PG[S.page](X,S,box,api);
    const nav=el('div',{class:'row',style:{marginTop:'12px',justifyContent:'space-between'}});
    nav.appendChild(btn('◀ Previous',()=>{ S.page--; api.redraw(); },'ghost '+(S.page===0?'hidden':'')));
    const last=S.page===PAGES.length-1;
    nav.appendChild(last?btn('Finish experiment ✓',()=>finish(X,S,api),'primary'):btn('Next ▶',()=>{ if(!gate(X,S,S.page)){ MS.UI.toast('Complete this step to continue','bad'); MS.Audio.sfx('warn'); return; } S.page++; S.max=Math.max(S.max,S.page); api.redraw(); },'primary'));
    body.appendChild(nav);
  }
  const para=(box,t)=>box.appendChild(el('p',{text:t,style:{fontSize:'15px',lineHeight:'1.5'}}));
  const list=(box,a,ord)=>box.appendChild(el(ord?'ol':'ul',{style:{lineHeight:'1.6'}},a.map(x=>el('li',{text:x}))));
  const PG=[
   (X,S,b)=>{ para(b,X.intro); b.appendChild(el('div',{class:'note',text:'Your instructors: Dr. Vikram (engineering), Dr. Meera (physics) and Anjali (radiography) will guide you with voice. English subtitles appear at the bottom.'})); },
   (X,S,b)=>{ para(b,X.obj); },
   (X,S,b)=>{ para(b,X.theory); },
   (X,S,b,api)=>{ // instruments
     para(b,'Select ONLY the instruments needed for this experiment, then press Check. Tools must be collected from the Storage Room first.');
     const g=el('div',{class:'row'}); MS.DATA.tools.forEach(t=>{ const own=MS.Save.data.tools.includes(t.id); const d=el('div',{class:'tool'+(S.sel[t.id]?' sel':'')+(own?'':' off'),title:t.desc,onclick:()=>{ if(!own){ MS.UI.toast('Not collected yet — visit the Storage Room','bad'); return; } MS.Audio.sfx('tool'); S.sel[t.id]=!S.sel[t.id]; if(S.sel[t.id]) MS.Dialogue.note('senior',t.h,t.e); api.redraw(); }},el('div',{class:'ic',text:t.icon}),el('div',{text:t.name})); g.appendChild(d); }); b.appendChild(g);
     const out=el('div',{style:{marginTop:'8px'}}); b.appendChild(out);
     if(S.instrOk) out.appendChild(MS.UI.result(true,'Correct instruments selected','Required: '+X.instr.map(i=>MS.DATA.tools.find(t=>t.id===i).name).join(', ')+'.'));
     b.appendChild(btn('Check selection',()=>{ const chosen=Object.keys(S.sel).filter(k=>S.sel[k]); const ok=chosen.length===X.instr.length&&X.instr.every(i=>S.sel[i]); out.innerHTML='';
       if(ok){ S.instrOk=true; MS.Audio.sfx('success'); api.redraw(); } else { S.instrMist++; MS.Audio.sfx('failure'); const missing=X.instr.filter(i=>!S.sel[i]).length, extra=chosen.filter(i=>!X.instr.includes(i)).length; out.appendChild(MS.UI.result(false,'Not quite',(missing?missing+' required instrument(s) missing. ':'')+(extra?extra+' selected instrument(s) are not needed. ':'')+'Think about what this test measures.')); MS.Dialogue.react(false); } },'primary'));
   },
   (X,S,b,api)=>{ // setup order
     para(b,'Put the equipment setup steps in the correct order by clicking them one after another.');
     const done=el('ol'); X.setup.slice(0,S.setupNext).forEach(s=>done.appendChild(el('li',{text:s,class:'ok'}))); b.appendChild(done);
     if(S.setupOk){ b.appendChild(MS.UI.result(true,'Setup complete','The equipment is ready for the procedure.')); return; }
     S.ordered.forEach(o=>{ if(o.i<S.setupNext) return; b.appendChild(el('button',{class:'opt',text:o.s,onclick:()=>{ if(o.i===S.setupNext){ S.setupNext++; MS.Audio.sfx('place'); if(S.setupNext>=X.setup.length){ S.setupOk=true; MS.Audio.sfx('success'); } api.redraw(); } else { S.setupMist++; MS.Audio.sfx('failure'); MS.UI.toast('That is not the next step — think about safe order','bad'); } }})); }); },
   (X,S,b)=>{ list(b,X.proc,true); },
   (X,S,b,api)=>{ // practical
     if(S.res){ b.appendChild(MS.UI.result(true,'Practical completed','Activity score: '+S.res.score+'%. Continue to Readings, or repeat the practical.')); b.appendChild(btn('Repeat practical',()=>{ S.res=null; api.redraw(); },'small')); return; }
     const box=el('div'); b.appendChild(box); A[X.id](box,res=>{ S.res=res; MS.Audio.sfx(res.pass?'success':'failure'); MS.Audio.sfx('measure'); api.redraw(); },X); },
   (X,S,b)=>{ const r=S.res; if(!r) return; b.appendChild(el('table',{class:'t'},el('tr',{},r.headers.map(h=>el('th',{text:h}))),r.rows.map(row=>el('tr',{},row.map(c=>el('td',{text:String(c)})))))); },
   (X,S,b)=>{ para(b,'Formula: '+X.calc); b.appendChild(el('ul',{},S.res.calc.map(l=>el('li',{text:l})))); },
   (X,S,b)=>{ const r=S.res; b.appendChild(MS.UI.result(r.pass,r.pass?'RESULT: within the illustrative limits':'RESULT: outside the illustrative limits',r.text)); b.appendChild(el('div',{class:'note',text:'Illustrative educational reference values only. Real acceptance criteria depend on AERB requirements, manufacturer instructions, institutional protocols and qualified medical physics guidance.'})); if(!r.pass) b.appendChild(el('p',{text:'What to do when a test fails: repeat the measurement to confirm, check set-up, then report to the physicist or authorised service and do not return the unit to clinical use until verified.'})); },
   (X,S,b,api)=>{ qBlock(b,X.qs[0],S,'interp','Interpretation question',api); },
   (X,S,b,api)=>{ list(b,X.safety); b.appendChild(el('div',{class:'safety',text:'Awareness of AERB requirements: radiation equipment must be used and serviced as per AERB regulations, manufacturer instructions and hospital protocols. This game does not authorise any real servicing.'})); const c=el('label',{class:'chk'},el('input',{type:'checkbox',checked:S.ack?true:null,onchange:e=>{ S.ack=e.target.checked; MS.Audio.sfx('click'); }}),'I have read and understood these safety precautions'); b.appendChild(c); },
   (X,S,b,api)=>{ qBlock(b,X.qs[1],S,'assess','Final assessment — question 1',api);
     const r=S.res; const q2={q:'Did your own result pass the illustrative limit in this experiment?',o:['Yes, it passed','No, it failed'],a:r.pass?0:1,h:r.pass?'Aapka result limit ke andar tha, isliye jawab haan hai.':'Aapka result limit se bahar tha, isliye jawab nahi hai.',e:r.pass?'Your result was within the limit, so the answer is yes.':'Your result was outside the limit, so the answer is no.'};
     qBlock(b,q2,S,'assessRes','Final assessment — question 2',api); }
  ];
  function qBlock(b,q,S,key,title,api){
    b.appendChild(el('h3',{text:title})); b.appendChild(el('p',{text:q.q,style:{fontWeight:'600'}}));
    q.o.forEach((o,i)=>{ const done=S[key]!=null; const cls=done?(i===q.a?' right':(i===S[key]?' wrong':'')):''; b.appendChild(el('button',{class:'opt'+cls,text:o,disabled:done?true:null,onclick:()=>{ S[key]=i; const good=i===q.a; MS.Audio.sfx(good?'success':'failure'); MS.Dialogue.note('physicist',q.h,q.e); api.redraw(); }})); });
    if(S[key]!=null) b.appendChild(MS.UI.result(S[key]===q.a,S[key]===q.a?'Correct':'Not correct',q.e)); }
  function finish(X,S,api){
    if(!gate(X,S,PAGES.length-1)){ MS.UI.toast('Answer both final questions first','bad'); return; }
    const q0=X.qs[0],q1=X.qs[1]; const r=S.res;
    const pts={instr:S.instrMist?5:10,setup:S.setupMist?5:10,act:Math.round(r.score*0.4),interp:S.interp===q0.a?15:0,a1:S.assess===q1.a?15:0,a2:S.assessRes===(r.pass?0:1)?10:0};
    const total=Math.min(100,Object.values(pts).reduce((a,b)=>a+b,0));
    MS.Game.expDone(X.id,total,r.pass);
    MS.Audio.jingle('complete');
    MS.UI.open('Experiment '+X.id+' — Result',(body)=>{
      body.appendChild(MS.UI.result(total>=60,'Final score: '+total+'%',(total>=60?'Well done! ':'Review the theory and try again. ')+'XP awarded.'));
      body.appendChild(el('table',{class:'t'},el('tr',{},['Part','Points'].map(h=>el('th',{text:h}))),[['Instrument selection',pts.instr+' / 10'],['Equipment setup',pts.setup+' / 10'],['Practical activity',pts.act+' / 40'],['Interpretation',pts.interp+' / 15'],['Assessment Q1',pts.a1+' / 15'],['Assessment Q2',pts.a2+' / 10']].map(r=>el('tr',{},r.map(c=>el('td',{text:c}))))));
      body.appendChild(el('p',{text:'Lab result recorded: '+(r.pass?'PASS':'FAIL')+' (illustrative limits).'}));
      MS.Dialogue.say([Object.assign({who:'senior'},MS.Dialogue.pick(MS.DATA.dlg.react[total>=60?'good':'bad'])),Object.assign({who:'senior'},MS.DATA.dlg.safety)]);
    },{music:'complete',replace:true,foot:[btn('Back to laboratory',()=>MS.UI.back(),'primary')]});
  }

  /* ===================== activities ===================== */
  const A={};
  const tab=(heads,rows)=>el('table',{class:'t'},el('tr',{},heads.map(h=>el('th',{text:h}))),rows.map(r=>el('tr',{},r.map(c=>el('td',{text:String(c)})))));
  const meter=(label,val)=>el('div',{class:'meter'},el('small',{text:label}),String(val));

  A[1]=(box,done)=>{
    const st={placed:false,off:pick([-14,-11,11,15]),marks:[],img:null,structs:null};
    const zone=el('div',{style:{border:'2px dashed #2563eb',borderRadius:'10px',height:'74px',display:'flex',alignItems:'center',justifyContent:'center',color:'#2563eb',margin:'8px 0',background:'#eff6ff'},text:'Platform — drag the phantom here'});
    const tile=el('div',{class:'tool',style:{width:'110px'}},el('div',{class:'ic',text:'🧱'}),el('div',{text:'Mammography phantom'}));
    box.append(el('p',{text:'Step 1: drag the phantom onto the platform. Step 2: use the alignment buttons until the offset from the chest-wall edge is within ±3 mm. Step 3: run the simulated acquisition and click every structure you can see.'}),tile,zone);
    const ctl=el('div',{class:'row',style:{alignItems:'center'}}); const area=el('div'); box.append(ctl,area);
    function doPlaced(){ st.placed=true; zone.textContent='Phantom placed on platform'; zone.style.background='#dcfce7'; MS.Audio.sfx('place'); ctrl(); }
    tile.onpointerdown=ev=>{ MS.Audio.sfx('pickup'); MS.UI.dragStart(ev,'🧱',(x,y)=>{ const r=zone.getBoundingClientRect(); if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom) doPlaced(); else MS.Audio.sfx('drop'); }); };
    tile.onclick=()=>{ if(!st.placed) doPlaced(); };
    function ctrl(){ ctl.innerHTML=''; ctl.append(btn('◀ 2 mm',()=>{ st.off-=2; MS.Audio.sfx('click'); ctrl(); },'small'),el('b',{text:'Offset: '+st.off+' mm'}),btn('2 mm ▶',()=>{ st.off+=2; MS.Audio.sfx('click'); ctrl(); },'small'),btn('Run simulated acquisition',acq,'primary')); }
    function acq(){ if(Math.abs(st.off)>3&&!st.warned){ st.warned=true; MS.UI.toast('Phantom is misaligned — fewer structures may be visible','bad'); }
      MS.Audio.sfx('exposureWarn'); setTimeout(()=>{ MS.Audio.sfx('acquire'); },500); setTimeout(()=>{ MS.Audio.sfx('processing'); draw(); },1700); }
    function draw(){ area.innerHTML=''; const q=Math.max(0.3,Math.min(0.95,0.86-0.016*Math.abs(st.off)+rnd(-0.04,0.04))); const cv=el('canvas',{width:480,height:300,class:'lab'}); st.structs=MS.Img.phantom(cv,q,Math.floor(Math.random()*999)); st.img=cv.getContext('2d').getImageData(0,0,480,300); st.marks=[];
      area.append(el('p',{text:'Click each structure you can see (click again to unmark). Fibres are lines, speck groups are clusters of dots, masses are discs.'}),cv);
      const info=el('p',{text:'Marked: 0'}); const redraw=()=>{ const c=cv.getContext('2d'); c.putImageData(st.img,0,0); st.structs.forEach(s=>{ if(s.marked){ c.strokeStyle='#22c55e'; c.lineWidth=2; c.beginPath(); c.arc(s.x+(s.type==='fibre'?s.len/2:0),s.y,(s.r||14)+8,0,7); c.stroke(); } }); info.textContent='Marked: '+st.structs.filter(s=>s.marked).length; };
      cv.onclick=e=>{ const r=cv.getBoundingClientRect(); const x=(e.clientX-r.left)*480/r.width,y=(e.clientY-r.top)*300/r.height; let best=null,bd=1e9; st.structs.forEach(s=>{ const cx=s.x+(s.type==='fibre'?s.len/2:0); const d=Math.hypot(cx-x,s.y-y); if(d<bd){ bd=d; best=s; } }); if(best&&bd<(best.type==='fibre'?best.len/2+6:(best.r||14)*1.8+10)){ best.marked=!best.marked; MS.Audio.sfx('click'); redraw(); } };
      area.append(info,btn('Submit identification',()=>{ const T={fibre:[0,0,0],speck:[0,0,0],mass:[0,0,0]}; let fp=0; st.structs.forEach(s=>{ T[s.type][0]+=s.visible?1:0; if(s.marked&&s.visible) T[s.type][1]++; if(s.marked&&!s.visible) fp++; });
        const tp=T.fibre[1]+T.speck[1]+T.mass[1], vis=T.fibre[0]+T.speck[0]+T.mass[0]; const score=Math.max(0,Math.round(100*(tp-0.6*fp)/Math.max(1,vis)));
        done({score,headers:['Structure type','Visible in image','You identified'],rows:[['Fibres',T.fibre[0],T.fibre[1]],['Speck groups',T.speck[0],T.speck[1]],['Masses',T.mass[0],T.mass[1]],['False identifications',fp,'—']],calc:['Image-quality score = '+T.fibre[1]+' + '+T.speck[1]+' + '+T.mass[1]+' = '+tp+' of 16','Illustrative minimum: 4 fibres, 3 speck groups, 3 masses','Phantom offset used: '+st.off+' mm'],pass:T.fibre[1]>=4&&T.speck[1]>=3&&T.mass[1]>=3,text:'Image-quality score '+tp+'/16 ('+T.fibre[1]+' fibres, '+T.speck[1]+' speck groups, '+T.mass[1]+' masses).'}); },'primary')); }
  };

  A[2]=(box,done)=>{
    const bad=Math.random()<0.5, bias=bad?-0.14:0.03, runs=[]; const base=[92,135,178];
    box.append(el('p',{text:'Run each simulated compression. The control panel display and the force meter will both be recorded. Then judge each run.'}));
    const mt=el('div',{class:'row'}),tb=el('div'),judge=el('div'); box.append(mt,tb,judge);
    ['A (50%)','B (75%)','C (100%)'].forEach((n,i)=>mt.appendChild(btn('Run compression '+n,()=>{ if(runs[i]) return; MS.Audio.sfx('paddle'); const m=base[i]*(1+rnd(-0.02,0.02)); runs[i]={m,d:m*(1+bias+rnd(-0.01,0.01))}; setTimeout(()=>{ MS.Audio.sfx('measure'); upd(); },900); },'small')));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Run','Displayed (N)','Meter (N)'],runs.map((r,i)=>r?['ABC'[i],f1(r.d,0),f1(r.m,0)]:null).filter(Boolean))); if(runs.filter(Boolean).length===3&&!judge.firstChild){ const sels=[]; judge.appendChild(el('p',{text:'Judge each run. Range limit: 111–200 N on the meter. Accuracy: display within ±10% of the meter.'})); runs.forEach((r,i)=>{ const a=sel(['Range: within','Range: outside']),b=sel(['Accuracy: within ±10%','Accuracy: outside ±10%']); sels.push([a,b]); judge.appendChild(el('div',{class:'row',style:{margin:'4px 0'}},el('b',{text:'Run '+'ABC'[i]}),a,b)); });
      judge.appendChild(btn('Submit judgement',()=>{ let ok=0,rows=[],calc=[]; runs.forEach((r,i)=>{ const inR=r.m>=111&&r.m<=200, err=(r.d-r.m)/r.m*100, acc=Math.abs(err)<=10; const j1=+sels[i][0].value===(inR?0:1), j2=+sels[i][1].value===(acc?0:1); ok+=(j1?1:0)+(j2?1:0); rows.push(['ABC'[i],f1(r.d,0),f1(r.m,0),f1(err,1)+'%',inR?'Within':'Outside',acc?'Within':'Outside']); calc.push('Run '+'ABC'[i]+': error = ('+f1(r.d,0)+' − '+f1(r.m,0)+') / '+f1(r.m,0)+' × 100 = '+f1(err,1)+'%'); });
        const allOk=runs.every(r=>r.m>=111&&r.m<=200&&Math.abs((r.d-r.m)/r.m)<=0.1);
        done({score:Math.round(ok/6*100),headers:['Run','Displayed N','Meter N','Display error','Range','Accuracy'],rows,calc,pass:allOk&&false||runs.slice(1).every(r=>Math.abs((r.d-r.m)/r.m)<=0.1),text:bad?'The display under-reads the meter by roughly 14%: calibration of the force sensor/display is outside the illustrative ±10%. (Run A is deliberately below the 111 N range as a low-setting demonstration.)':'The display agrees with the meter within ±10% for the clinical settings. (Run A is deliberately below the 111 N range as a low-setting demonstration.)'}); },'primary')); } }
    upd();
  };

  A[3]=(box,done)=>{
    const sets=[26,28,30,32], badIdx=pick([0,1,2,3,-1,-1]), bias=sets.map((s,i)=>i===badIdx?0.065:rnd(-0.02,0.02)), meas=[];
    box.append(el('p',{text:'Select a kVp setting and press "Simulated exposure" to read the kVp meter. Measure all four settings, then calculate the % errors.'}));
    const row=el('div',{class:'row',style:{alignItems:'center'}}),disp=el('div'),tb=el('div'),calc=el('div'); box.append(row,disp,tb,calc);
    let cur=null; const lcd=meter('kVp meter (simulated)','--.-'); disp.appendChild(lcd);
    sets.forEach((s,i)=>row.appendChild(btn(s+' kVp',()=>{ cur=i; MS.Audio.sfx('tool'); },'small')));
    row.appendChild(btn('☢ Simulated exposure',()=>{ if(cur==null){ MS.UI.toast('Select a kVp setting first','bad'); return; } MS.Audio.sfx('exposureWarn'); setTimeout(()=>{ MS.Audio.sfx('multimeter'); const m=sets[cur]*(1+bias[cur]+rnd(-0.003,0.003)); meas[cur]=m; lcd.lastChild.textContent=f1(m,1); upd(); },600); },'primary'));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Selected kVp','Measured kVp'],sets.map((s,i)=>meas[i]!=null?[s,f1(meas[i],1)]:null).filter(Boolean)));
      if(meas.filter(x=>x!=null).length===4&&!calc.firstChild){ const ins=sets.map(()=>numIn('% error')); calc.appendChild(el('p',{text:'Calculate the percentage error for each setting (to 1 decimal place, ± 0.3 accepted) and give your decision. Illustrative limit ±5%.'})); sets.forEach((s,i)=>calc.appendChild(el('div',{class:'row',style:{margin:'3px 0',alignItems:'center'}},el('span',{text:s+' kVp: error % ='}),ins[i])));
        const dec=sel(['Pass — all within ±5%','Fail — at least one outside ±5%']); calc.appendChild(el('div',{style:{margin:'6px 0'}},dec));
        calc.appendChild(btn('Submit',()=>{ let ok=0,rows=[],cl=[],pass=true; sets.forEach((s,i)=>{ const e=(meas[i]-s)/s*100; if(Math.abs(e)>5) pass=false; if(ins[i].value!==''&&close(+ins[i].value,e,0.3)) ok++; rows.push([s,f1(meas[i],1),f1(e,1)+'%',Math.abs(e)<=5?'Within':'Outside']); cl.push(s+' kVp: ('+f1(meas[i],1)+' − '+s+') / '+s+' × 100 = '+f1(e,1)+'%'); });
          const dOk=(+dec.value===(pass?0:1)); done({score:Math.round(ok/4*70+(dOk?30:0)),headers:['Selected kVp','Measured kVp','% error','Illustrative ±5%'],rows,calc:cl,pass,text:pass?'All settings are within ±5% (illustrative).':'At least one setting is outside ±5% — generator calibration by authorised service is needed.'}); },'primary')); } }
  };

  A[4]=(box,done)=>{
    const T=[0,0.2,0.3,0.4,0.5,0.6], H=Math.random()<0.7?rnd(0.33,0.37):0.46, I0=100, got=[];
    box.append(el('p',{text:'Measure the dosimeter reading with each aluminium thickness (kVp 28). Click each thickness button.'}));
    const row=el('div',{class:'row'}),tb=el('div'),cv=el('canvas',{width:420,height:220,class:'lab',style:{background:'#fff'}}),fin=el('div'); box.append(row,tb,cv,fin);
    T.forEach((t,i)=>row.appendChild(btn(t+' mm Al',()=>{ if(got[i]!=null) return; MS.Audio.sfx('exposureWarn'); setTimeout(()=>{ MS.Audio.sfx('measure'); got[i]=I0*Math.exp(-Math.LN2*t/H)*(1+gauss()*0.004); upd(); },450); },'small')));
    function plot(){ const c=cv.getContext('2d'); c.fillStyle='#fff'; c.fillRect(0,0,420,220); c.strokeStyle='#94a3b8'; c.strokeRect(40,10,360,180); c.fillStyle='#334155'; c.font='11px sans-serif'; c.fillText('Al thickness (mm)',170,212); c.fillText('I',10,100); [0,0.2,0.4,0.6].forEach(t=>c.fillText(t,40+t/0.6*360-6,204)); c.setLineDash([4,4]); c.strokeStyle='#dc2626'; const yh=190-50/100*180; c.beginPath(); c.moveTo(40,yh); c.lineTo(400,yh); c.stroke(); c.setLineDash([]); c.fillStyle='#dc2626'; c.fillText('50% of I0',330,yh-4); c.fillStyle='#1d4ed8'; got.forEach((v,i)=>{ if(v==null) return; const x=40+T[i]/0.6*360,y=190-v/100*180; c.beginPath(); c.arc(x,y,4,0,7); c.fill(); }); }
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Al thickness (mm)','Reading (µGy, relative)'],T.map((t,i)=>got[i]!=null?[t,f1(got[i],1)]:null).filter(Boolean))); plot();
      if(got.filter(x=>x!=null).length===T.length&&!fin.firstChild){ const hv=numIn('HVL mm'); const d=sel(['Within 0.31–0.40 mm Al','Outside 0.31–0.40 mm Al']); let k=0; while(got[k+1]>I0/2) k++; fin.append(el('p',{text:'The reading falls below 50 between '+T[k]+' mm and '+T[k+1]+' mm. Interpolate to find the HVL (±0.03 mm accepted).'}),el('div',{class:'row'},el('span',{text:'HVL (mm Al) ='}),hv,d),btn('Submit',()=>{ const i1=got[k],i2=got[k+1],t1=T[k],t2=T[k+1]; const calc=(t1*Math.log(2*i2/I0)-t2*Math.log(2*i1/I0))/Math.log(i2/i1); const pass=calc>=0.31&&calc<=0.40; const ok1=hv.value!==''&&close(+hv.value,calc,0.03), ok2=+d.value===(pass?0:1);
        done({score:(ok1?60:0)+(ok2?40:0),headers:['t (mm)','I (relative)'],rows:T.map((t,i)=>[t,f1(got[i],1)]),calc:['Bracket: t1 = '+t1+' mm (I1 = '+f1(i1,1)+'), t2 = '+t2+' mm (I2 = '+f1(i2,1)+')','HVL = ['+t1+'·ln(2·'+f1(i2,1)+'/100) − '+t2+'·ln(2·'+f1(i1,1)+'/100)] / ln('+f1(i2,1)+'/'+f1(i1,1)+') = '+f1(calc,3)+' mm Al','Illustrative range at 28 kVp: 0.31 to 0.40 mm Al'],pass,text:'Calculated HVL = '+f1(calc,2)+' mm Al ('+(pass?'within':'outside')+' the illustrative range).'}); },'primary')); } }
    plot();
  };

  A[5]=(box,done)=>{
    const high=Math.random()<0.3, K0=high?16:5.1, ks=[];
    box.append(el('p',{text:'Phantom 4.2 cm, technique fixed. Take three simulated exposures and read the incident air kerma K (mGy).'}));
    const row=el('div',{class:'row'}),tb=el('div'),fin=el('div'); box.append(row,tb,fin);
    [1,2,3].forEach(i=>row.appendChild(btn('Exposure '+i,()=>{ if(ks[i-1]!=null) return; MS.Audio.sfx('exposureWarn'); setTimeout(()=>{ MS.Audio.sfx('measure'); ks[i-1]=K0*(1+gauss()*0.02); upd(); },500); },'primary')));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Exposure','K (mGy)'],ks.map((k,i)=>k!=null?[i+1,f1(k,2)]:null).filter(Boolean)));
      if(ks.filter(x=>x!=null).length===3&&!fin.firstChild){ const m=ks.reduce((a,b)=>a+b)/3, agd=m*0.2*1*1.05; const im=numIn('mean K'),ia=numIn('AGD'),d=sel(['Within reference (< 3.0 mGy)','Exceeds reference (≥ 3.0 mGy)']);
        fin.append(el('p',{text:'AGD = K × g × c × s with g = 0.20, c = 1.00, s = 1.05. Enter the mean K (±3%) and the AGD (±5%).'}),el('div',{class:'row',style:{alignItems:'center'}},el('span',{text:'Mean K (mGy)'}),im,el('span',{text:'AGD (mGy)'}),ia,d),btn('Submit',()=>{ const o1=im.value!==''&&close(+im.value,m,m*0.03), o2=ia.value!==''&&close(+ia.value,agd,agd*0.05), pass=agd<3, o3=+d.value===(pass?0:1);
          done({score:(o1?30:0)+(o2?40:0)+(o3?30:0),headers:['Quantity','Value'],rows:[...ks.map((k,i)=>['K'+(i+1)+' (mGy)',f1(k,2)]),['Mean K (mGy)',f1(m,2)],['AGD (mGy)',f1(agd,2)]],calc:['Mean K = ('+ks.map(k=>f1(k,2)).join(' + ')+') / 3 = '+f1(m,2)+' mGy','AGD = '+f1(m,2)+' × 0.20 × 1.00 × 1.05 = '+f1(agd,2)+' mGy','Illustrative reference for 4.2 cm: AGD < 3.0 mGy'],pass,text:'AGD = '+f1(agd,2)+' mGy — '+(pass?'below':'above')+' the illustrative 3.0 mGy reference. '+(pass?'':'Check technique, AEC and detector response; inform the physicist.')}); },'primary')); } }
  };

  A[6]=(box,done)=>{
    const T=[2,3,4,5,6], kv=[25,26,28,30,31], ms=[18,30,50,78,112], fault=Math.random()<0.8?pick([1,2,3,4]):-1, fdev=pick([0.24,-0.19]), rows=[];
    box.append(el('p',{text:'Expose each phantom thickness in AEC mode and record the parameters. Target detector signal = 100 units.'}));
    const row=el('div',{class:'row'}),tb=el('div'),fin=el('div'); box.append(row,tb,fin);
    T.forEach((t,i)=>row.appendChild(btn(t+' cm',()=>{ if(rows[i]) return; MS.Audio.sfx('exposureWarn'); setTimeout(()=>{ MS.Audio.sfx('acquire'); rows[i]={kv:kv[i],mas:ms[i]*(1+rnd(-0.03,0.03)),sig:100*(1+(i===fault?fdev:rnd(-0.05,0.05)))}; upd(); },400); },'small')));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Thickness (cm)','kVp','mAs','Signal','Deviation'],rows.map((r,i)=>r?[T[i],r.kv,f1(r.mas,0),f1(r.sig,0),f1(r.sig-100,1)+'%']:null).filter(Boolean)));
      if(rows.filter(Boolean).length===5&&!fin.firstChild){ const cbs=T.map(()=>el('input',{type:'checkbox'})); fin.appendChild(el('p',{text:'Tick every thickness whose signal is outside ±10% of the target:'})); T.forEach((t,i)=>fin.appendChild(el('label',{class:'chk'},cbs[i],t+' cm — signal '+f1(rows[i].sig,0))));
        fin.appendChild(btn('Submit',()=>{ let ok=0,bad=[]; T.forEach((t,i)=>{ const out=Math.abs(rows[i].sig-100)>10; if(out) bad.push(t+' cm'); if(cbs[i].checked===out) ok++; }); done({score:Math.round(ok/5*100),headers:['Thickness (cm)','kVp','mAs','Signal','Deviation','Within ±10%?'],rows:rows.map((r,i)=>[T[i],r.kv,f1(r.mas,0),f1(r.sig,0),f1(r.sig-100,1)+'%',Math.abs(r.sig-100)<=10?'Yes':'NO']),calc:['Deviation = (signal − 100) / 100 × 100','mAs rises with thickness: '+rows.map(r=>f1(r.mas,0)).join(' → ')],pass:!bad.length,text:bad.length?'AEC is out of tolerance at '+bad.join(', ')+'. Recalibration by the manufacturer/physicist is needed.':'AEC signal is within ±10% at all thicknesses.'}); },'primary')); } }
  };

  A[7]=(box,done)=>{
    const W=360,H=240; const hot={x:rnd(80,280),y:rnd(50,190),r:32,amp:30}, line=rnd(60,300), dead=[]; const dcx=rnd(60,300),dcy=rnd(40,200); for(let i=0;i<5;i++) dead.push({x:dcx+Math.floor(rnd(-4,4)),y:dcy+Math.floor(rnd(-4,4))});
    const cv=el('canvas',{width:W,height:H,class:'lab'}); MS.Img.flat(cv,{seed:Math.floor(Math.random()*99),noise:4,hot:[hot],lines:[{v:1,p:line,w:1.6,amp:26}],dead,grad:6});
    const base=cv.getContext('2d').getImageData(0,0,W,H); const d=base.data; let sum=0; for(let i=0;i<d.length;i+=4) sum+=d[i]; const gm=sum/(W*H);
    const marks=[]; let roi=null; const info=el('p',{text:'Click the image to measure a 16×16 ROI. Image mean = '+f1(gm,1)}); const out=el('div');
    box.append(el('p',{text:'Flat-field image (simulated). Look for unusual regions: hot or cold areas, lines and clusters of dead pixels. Click to measure; use "Mark abnormal" to flag the current position (3 defects are present).'}),cv,info,out);
    const redraw=()=>{ const c=cv.getContext('2d'); c.putImageData(base,0,0); c.lineWidth=2; if(roi){ c.strokeStyle='#38bdf8'; c.strokeRect(roi.x-8,roi.y-8,16,16); } marks.forEach(m=>{ c.strokeStyle='#22c55e'; c.beginPath(); c.arc(m.x,m.y,14,0,7); c.stroke(); }); };
    cv.onclick=e=>{ const r=cv.getBoundingClientRect(); const x=Math.round((e.clientX-r.left)*W/r.width),y=Math.round((e.clientY-r.top)*H/r.height); roi={x,y}; let s=0,n=0; for(let j=-8;j<8;j++) for(let i=-8;i<8;i++){ const xx=x+i,yy=y+j; if(xx<0||yy<0||xx>=W||yy>=H) continue; s+=d[(yy*W+xx)*4]; n++; } const m=s/n; info.textContent='ROI at ('+x+', '+y+'): mean '+f1(m,1)+' · deviation '+f1((m-gm)/gm*100,1)+'% from image mean '+f1(gm,1); MS.Audio.sfx('multimeter'); redraw(); };
    out.append(btn('Mark abnormal at ROI',()=>{ if(!roi){ MS.UI.toast('Click the image first','bad'); return; } marks.push({x:roi.x,y:roi.y}); MS.Audio.sfx('place'); redraw(); },'small'),btn('Clear marks',()=>{ marks.length=0; redraw(); },'small ghost'),btn('Submit findings',()=>{ const defs=[{n:'Hot spot',f:m=>Math.hypot(m.x-hot.x,m.y-hot.y)<hot.r+14},{n:'Vertical line',f:m=>Math.abs(m.x-line)<9},{n:'Dead-pixel cluster',f:m=>Math.hypot(m.x-dcx,m.y-dcy)<16}]; let found=0; const rows=defs.map(df=>{ const ok=marks.some(df.f); if(ok) found++; return [df.n,ok?'Found':'Missed']; }); const fp=marks.filter(m=>!defs.some(df=>df.f(m))).length;
      done({score:Math.max(0,Math.round(found/3*100-20*fp)),headers:['Defect','Your result'],rows:[...rows,['False marks',fp]],calc:['Image mean = '+f1(gm,1),'ROI deviation (%) = (ROI mean − image mean) / image mean × 100','Illustrative limit ±10%'],pass:found===3&&fp===0,text:'You found '+found+' of 3 defects with '+fp+' false mark(s). A hot spot, a vertical line and a dead-pixel cluster were present — typical of detector or calibration faults.'}); },'primary'));
    redraw();
  };

  A[8]=(box,done)=>{
    const F=[5,6,7,8,9,10,11,12], L=pick([8,9,10]); const cv=el('canvas',{width:480,height:150,class:'lab'}); const c=cv.getContext('2d'); c.fillStyle='#777'; c.fillRect(0,0,480,150);
    const contr=f=>Math.exp(-Math.pow(f/L,2)*2.1); F.forEach((f,i)=>{ const x0=10+i*58, cn=contr(f); for(let k=0;k<5;k++){ const v=Math.round(128+ (k%2?1:-1)*cn*110); c.fillStyle='rgb('+v+','+v+','+v+')'; c.fillRect(x0+k*8,30,8,80); } c.fillStyle='#fff'; c.font='11px sans-serif'; c.fillText(f+' lp/mm',x0,130); });
    const img=c.getImageData(0,0,480,150),d=img.data; for(let i=0;i<d.length;i+=4){ const n=gauss()*9; d[i]+=n; d[i+1]+=n; d[i+2]+=n; } c.putImageData(img,0,0); F.forEach((f,i)=>{ c.fillStyle='#fff'; c.font='11px sans-serif'; c.fillText(f+' lp/mm',10+i*58,130); });
    const truth=Math.max(...F.filter(f=>contr(f)>=0.14)); const ch=sel(F.map(f=>f+' lp/mm')); const ny=numIn('lp/mm');
    box.append(el('p',{text:'Simulated bar-pattern image (detector pixel pitch 50 µm). Choose the finest group in which the five bars are still clearly separate. Then calculate the Nyquist limit.'}),cv,el('div',{class:'row',style:{alignItems:'center',marginTop:'8px'}},el('span',{text:'Finest visible group:'}),ch,el('span',{text:'Nyquist limit for 50 µm (lp/mm):'}),ny),btn('Submit',()=>{ const pick_=F[+ch.value], diff=Math.abs(pick_-truth); const s1=diff===0?60:diff===1?40:diff===2?15:0; const nyOk=ny.value!==''&&close(+ny.value,10,0.3); const pass=truth>=7;
      done({score:s1+(nyOk?40:0),headers:['Item','Value'],rows:[['Your choice',pick_+' lp/mm'],['Simulated limiting resolution',truth+' lp/mm'],['Nyquist limit (50 µm)','10 lp/mm']],calc:['Nyquist limit = 1 / (2 × 0.05 mm) = 10 lp/mm','Limiting resolution found = '+truth+' lp/mm','Illustrative minimum for this exercise: 7 lp/mm'],pass,text:'Simulated limiting resolution is '+truth+' lp/mm; the Nyquist limit is 10 lp/mm.'}); },'primary'));
  };

  const ART=[
   {n:'Vertical line (readout/calibration defect)',cause:'Detector column/readout defect or outdated gain-offset calibration',draw:(cv)=>MS.Img.flat(cv,{noise:5,lines:[{v:1,p:rnd(80,280),w:1.8,amp:34},{v:1,p:rnd(80,280),w:0.9,amp:-22}]})},
   {n:'Dust or dirt blobs',cause:'Dirt on the platform, paddle or detector cover — clean with approved wipes',draw:(cv)=>{ MS.Img.flat(cv,{noise:5}); const c=cv.getContext('2d'); for(let i=0;i<7;i++){ c.fillStyle='rgba(0,0,0,'+rnd(.25,.5)+')'; c.beginPath(); c.arc(rnd(30,330),rnd(20,200),rnd(3,9),0,7); c.fill(); } }},
   {n:'Fine regular grid lines',cause:'Anti-scatter grid fault (not moving/damaged)',draw:(cv)=>{ MS.Img.flat(cv,{noise:5}); const c=cv.getContext('2d'); for(let x=0;x<360;x+=6){ c.fillStyle='rgba(0,0,0,.2)'; c.fillRect(x,0,1.6,220); } }},
   {n:'Dead-pixel cluster',cause:'Detector pixel failures — update the pixel map / detector service',draw:(cv)=>{ MS.Img.flat(cv,{noise:5}); const c=cv.getContext('2d'); const x=rnd(60,300),y=rnd(40,180); c.fillStyle='#050505'; for(let i=0;i<22;i++) c.fillRect(x+Math.floor(rnd(-9,9)),y+Math.floor(rnd(-9,9)),3,3); }},
   {n:'Ghost image',cause:'Residual detector signal (lag) after a previous high exposure',draw:(cv)=>{ MS.Img.flat(cv,{noise:4}); const c=cv.getContext('2d'); c.fillStyle='rgba(255,255,255,.10)'; c.fillRect(110,70,130,70); c.beginPath(); c.arc(80,150,30,0,7); c.fill(); }},
   {n:'Dark edge / cut-off band',cause:'Collimator misalignment (field does not cover the receptor)',draw:(cv)=>{ MS.Img.flat(cv,{noise:5}); const c=cv.getContext('2d'); const g=c.createLinearGradient(0,0,70,0); g.addColorStop(0,'rgba(0,0,0,.9)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,0,70,220); }}
  ];
  A[9]=(box,done)=>{
    const rounds=shuffle(ART).slice(0,3); let r=0,score=0,rows=[]; const area=el('div'); box.appendChild(area);
    function round(){ area.innerHTML=''; const a=rounds[r]; const cv=el('canvas',{width:360,height:220,class:'lab'}); a.draw(cv); area.append(el('h3',{text:'Image '+(r+1)+' of 3'}),cv,el('p',{text:'What artifact do you see?'}));
      shuffle(ART).forEach(o=>area.appendChild(el('button',{class:'opt',text:o.n,onclick:()=>{ const ok=o===a; score+=ok?50:0; MS.Audio.sfx(ok?'success':'failure'); area.querySelectorAll('.opt').forEach(b=>b.disabled=true); step2(ok); }})));
      function step2(ok1){ area.appendChild(el('p',{text:(ok1?'Correct type. ':'The artifact was: '+a.n+'. ')+'Now choose the most likely equipment-related cause:'})); const opts=shuffle([a,...shuffle(ART.filter(x=>x!==a)).slice(0,3)]); opts.forEach(o=>area.appendChild(el('button',{class:'opt',text:o.cause,onclick:()=>{ const ok=o===a; score+=ok?50:0; MS.Audio.sfx(ok?'success':'failure'); rows.push([a.n,ok1?'Correct':'Wrong',ok?'Correct':'Wrong']); area.querySelectorAll('.opt').forEach(b=>b.disabled=true); area.appendChild(MS.UI.result(ok,ok?'Correct cause':'Not quite','Likely cause: '+a.cause+'.')); area.appendChild(btn(r<2?'Next image ▶':'See result',()=>{ r++; if(r<3) round(); else done({score:Math.round(score/3),headers:['Artifact','Type','Cause'],rows,calc:['Score = (correct type 50% + correct cause 50%) averaged over 3 images'],pass:score/3>=60,text:'You identified '+rows.filter(x=>x[1]==='Correct').length+'/3 artifact types and '+rows.filter(x=>x[2]==='Correct').length+'/3 causes.'}); },'primary')); }}))); }
    } round();
  };

  A[10]=(box,done)=>{
    const E=['Chest wall','Nipple side','Left','Right'], SID=650, lim=13; const nfail=pick([1,1,2]); const fails=shuffle([0,1,2,3]).slice(0,nfail);
    const off=E.map((e,i)=>fails.includes(i)?(i===0&&Math.random()<0.5?-9:rnd(16,22)):(i===0?rnd(-3,9):rnd(-6,9)));
    const cv=el('canvas',{width:360,height:240,class:'lab',style:{background:'#fff'}}); const c=cv.getContext('2d'); const R={x:90,y:50,w:180,h:140}; c.strokeStyle='#2563eb'; c.lineWidth=2; c.strokeRect(R.x,R.y,R.w,R.h); const sc=1.3; const fx0=R.x-off[2]*sc, fx1=R.x+R.w+off[3]*sc, fy0=R.y-off[0]*sc, fy1=R.y+R.h+off[1]*sc; c.strokeStyle='#ca8a04'; c.setLineDash([6,4]); c.strokeRect(fx0,fy0,fx1-fx0,fy1-fy0); c.setLineDash([]); c.fillStyle='#334155'; c.font='11px sans-serif'; c.fillText('Blue: image receptor   Yellow dashed: X-ray field (SID 650 mm)',20,18); c.fillText('Chest wall',150,40); c.fillText('Nipple side',150,212);
    const got=[],tb=el('div'); const row=el('div',{class:'row'}); E.forEach((e,i)=>row.appendChild(btn('Measure '+e,()=>{ MS.Audio.sfx('multimeter'); got[i]=off[i]; upd(); },'small'))); box.append(el('p',{text:'Measure the offset of the X-ray field beyond the receptor edge (+ means beyond, − means short). Illustrative limit: not more than +13 mm (2% of SID 650 mm); at the chest wall not short by more than 5 mm.'}),cv,row,tb);
    const fin=el('div'); box.appendChild(fin);
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Edge','Offset (mm)'],E.map((e,i)=>got[i]!=null?[e,f1(got[i],1)]:null).filter(Boolean))); if(got.filter(x=>x!=null).length===4&&!fin.firstChild){ const s=E.map(()=>sel(['Pass','Fail'])); E.forEach((e,i)=>fin.appendChild(el('div',{class:'row',style:{margin:'3px 0'}},el('b',{text:e}),s[i]))); fin.appendChild(btn('Submit',()=>{ let ok=0,rows=[]; const fl=[]; E.forEach((e,i)=>{ const bad=off[i]>lim||(i===0&&off[i]<-5); if(bad) fl.push(e); if(+s[i].value===(bad?1:0)) ok++; rows.push([e,f1(off[i],1),bad?'Fail':'Pass']); }); done({score:Math.round(ok/4*100),headers:['Edge','Offset (mm)','Result'],rows,calc:['Limit = 2% × 650 mm = 13 mm beyond the edge','Chest-wall edge must not be short by more than 5 mm'],pass:!fl.length,text:fl.length?'Alignment issue at: '+fl.join(', ')+'. The collimator needs adjustment by authorised service.':'All edges are within the illustrative limits.'}); },'primary')); } }
  };

  A[11]=(box,done)=>{
    const bad=Math.random()<0.25, mean0=5.0, sd0=bad?0.38:0.09, v=[]; const row=el('div',{class:'row'}),tb=el('div'),fin=el('div');
    box.append(el('p',{text:'Take 5 to 10 simulated exposures at the same technique (28 kVp, 50 mAs). Then calculate mean, SD and CoV.'}),row,tb,fin);
    row.appendChild(btn('☢ Simulated exposure',()=>{ if(v.length>=10){ MS.UI.toast('10 readings is the maximum'); return; } MS.Audio.sfx('exposureWarn'); setTimeout(()=>{ MS.Audio.sfx('measure'); v.push(mean0+gauss()*sd0); upd(); },450); },'primary'));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['#','Reading (mGy)'],v.map((x,i)=>[i+1,f1(x,2)]))); if(v.length>=5&&!fin.firstChild){ const im=numIn('mean'),ic=numIn('CoV %'),d=sel(['Pass (CoV ≤ 5%)','Fail (CoV > 5%)']); fin.append(el('p',{text:'Enter mean (±0.05 mGy) and CoV in % (±0.4). Use the sample SD (n−1).'}),el('div',{class:'row',style:{alignItems:'center'}},el('span',{text:'Mean ='}),im,el('span',{text:'CoV (%) ='}),ic,d),btn('Submit (uses all current readings)',()=>{ const n=v.length,m=v.reduce((a,b)=>a+b)/n,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/(n-1)),cov=sd/m*100; const pass=cov<=5; const o1=im.value!==''&&close(+im.value,m,0.05),o2=ic.value!==''&&close(+ic.value,cov,0.4),o3=+d.value===(pass?0:1);
      done({score:(o1?25:0)+(o2?50:0)+(o3?25:0),headers:['#','Reading (mGy)'],rows:v.map((x,i)=>[i+1,f1(x,2)]),calc:['Mean = '+f1(m,3)+' mGy','SD = '+f1(sd,3)+' mGy','CoV = SD / mean × 100 = '+f1(cov,2)+'%','Illustrative limit ≤ 5%'],pass,text:'CoV = '+f1(cov,2)+'% — '+(pass?'output is reproducible.':'output varies too much; check generator/tube stability with authorised service.')}); },'primary')); } }
  };

  A[12]=(box,done)=>{
    const sds=shuffle([2,5.5,11]), names=['A','B','C'], mean=150, rois=[]; const cvs=names.map((n,i)=>{ const cv=el('canvas',{width:200,height:150,class:'lab'}); MS.Img.flat(cv,{noise:sds[i],seed:i+Math.floor(Math.random()*50)}); return cv; });
    const infos=names.map(()=>el('div',{style:{fontSize:'12px'}}));
    box.append(el('p',{text:'Click each image to measure a 20×20 ROI (mean and SD). SNR = mean / SD. Illustrative minimum SNR = 40.'}));
    const g=el('div',{class:'row'}); names.forEach((n,i)=>{ const col=el('div',{class:'col'},el('b',{text:'Image '+n}),cvs[i],infos[i]); g.appendChild(col); cvs[i].onclick=e=>{ const r=cvs[i].getBoundingClientRect(); const x=Math.round((e.clientX-r.left)*200/r.width),y=Math.round((e.clientY-r.top)*150/r.height); const d=cvs[i].getContext('2d').getImageData(Math.max(0,Math.min(180,x-10)),Math.max(0,Math.min(130,y-10)),20,20).data; let s=0,n2=0,v=[]; for(let k=0;k<d.length;k+=4){ v.push(d[k]); s+=d[k]; n2++; } const m=s/n2,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/(n2-1)); rois[i]={m,sd}; infos[i].textContent='ROI mean '+f1(m,1)+', SD '+f1(sd,2); MS.Audio.sfx('multimeter'); }; }); box.appendChild(g);
    const best=sel(names.map(n=>'Image '+n+' is best')); const cb=names.map(()=>el('input',{type:'checkbox'})); const snr=numIn('SNR');
    box.append(el('div',{class:'row',style:{alignItems:'center',marginTop:'8px'}},best,el('span',{text:'SNR of the best image ='}),snr),el('div',{class:'row'},names.map((n,i)=>el('label',{class:'chk'},cb[i],'Image '+n+' FAILS (SNR < 40)'))),btn('Submit',()=>{ const sn=sds.map(s=>mean/s); const bi=sn.indexOf(Math.max(...sn)); const o1=+best.value===bi; const o2=snr.value!==''&&close(+snr.value,sn[bi],sn[bi]*0.15); let ok=0; names.forEach((n,i)=>{ if(cb[i].checked===(sn[i]<40)) ok++; });
      done({score:(o1?25:0)+(o2?25:0)+Math.round(ok/3*50),headers:['Image','True SD','SNR','Result'],rows:names.map((n,i)=>[n,f1(sds[i],1),f1(sn[i],0),sn[i]>=40?'Pass':'Fail']),calc:['SNR = mean / SD = '+mean+' / SD','Image '+names[bi]+': 150 / '+f1(sds[bi],1)+' = '+f1(sn[bi],0)],pass:sn[bi]>=40&&sn.filter(s=>s<40).length===0,text:'Noise differs between the images. Higher mAs reduces noise; images with SNR below 40 fail the illustrative criterion.'}); },'primary'));
  };

  A[13]=(box,done)=>{
    const str=shuffle([0,0.02,0.08]), nm=['A','B','C']; const cvs=nm.map((n,i)=>{ const cv=el('canvas',{width:220,height:150,class:'lab'}); MS.Img.flat(cv,{noise:3,seed:i*7+Math.floor(Math.random()*40)}); const c=cv.getContext('2d'); c.fillStyle='rgba(255,255,255,'+(str[i]*150/255*1.0)+')'; c.fillRect(70,40,80,60); return cv; });
    const infos=nm.map(()=>el('div',{style:{fontSize:'12px'}})); const g=el('div',{class:'row'});
    box.append(el('p',{text:'Three uniform images were acquired after a high-contrast exposure. Measure ROIs in the suspected ghost area (centre block) and the background. Illustrative limit: ghost ratio below 5%.'}),g);
    nm.forEach((n,i)=>{ g.appendChild(el('div',{class:'col'},el('b',{text:'Image '+n}),cvs[i],infos[i],btn('ROI: ghost area',()=>{ infos[i].dataset.g=roi(cvs[i],85,55); infos[i].textContent='Ghost ROI mean '+f1(infos[i].dataset.g,1)+(infos[i].dataset.b?' · background '+f1(infos[i].dataset.b,1):''); },'small'),btn('ROI: background',()=>{ infos[i].dataset.b=roi(cvs[i],15,15); infos[i].textContent=(infos[i].dataset.g?'Ghost ROI mean '+f1(infos[i].dataset.g,1)+' · ':'')+'background '+f1(infos[i].dataset.b,1); },'small'))); });
    function roi(cv,x,y){ const d=cv.getContext('2d').getImageData(x,y,40,30).data; let s=0,n=0; for(let k=0;k<d.length;k+=4){ s+=d[k]; n++; } MS.Audio.sfx('multimeter'); return s/n; }
    const cb=nm.map(()=>el('input',{type:'checkbox'})); const ratio=numIn('ghost ratio %');
    box.append(el('div',{class:'row',style:{marginTop:'8px'}},nm.map((n,i)=>el('label',{class:'chk'},cb[i],'Image '+n+' FAILS the ghosting limit')),),el('div',{class:'row',style:{alignItems:'center'}},el('span',{text:'Ghost ratio (%) of the worst image (±1.5):'}),ratio),btn('Submit',()=>{ let ok=0; nm.forEach((n,i)=>{ if(cb[i].checked===(str[i]*100>5)) ok++; }); const worst=Math.max(...str)*100; const o2=ratio.value!==''&&close(+ratio.value,worst,1.5);
      done({score:Math.round(ok/3*50)+(o2?50:0),headers:['Image','Ghost ratio (true)','Result'],rows:nm.map((n,i)=>[n,f1(str[i]*100,1)+'%',str[i]*100>5?'Fail':'Pass']),calc:['Ghost ratio = (ghost ROI − background ROI) / background ROI × 100','Worst image: '+f1(worst,1)+'%','Illustrative limit 5%'],pass:false,text:'One image shows ghosting above the illustrative 5% limit — this suggests detector lag or calibration; inform the manufacturer.'}); },'primary'));
  };

  A[14]=(box,done)=>{
    const P=[{n:'C-arm angle at 30°',tol:1,u:'°',base:30},{n:'Paddle parallelism (front–back gap)',tol:5,u:' mm',base:0},{n:'Source-to-image distance (nominal 650 mm)',tol:10,u:' mm',base:650},{n:'Light field to receptor offset',tol:10,u:' mm',base:0}];
    const fails=shuffle([0,1,2,3]).slice(0,pick([1,2])); const err=P.map((p,i)=>fails.includes(i)?(p.tol*rnd(1.8,3))*(Math.random()<.5?-1:1):rnd(-p.tol*0.6,p.tol*0.6)); const got=[],tb=el('div'),row=el('div',{class:'row'}),fin=el('div');
    box.append(el('p',{text:'Measure each parameter with the reference gauge. Compare the machine value to the reference and judge against the illustrative tolerance.'}),row,tb,fin);
    P.forEach((p,i)=>row.appendChild(btn('Measure: '+p.n,()=>{ MS.Audio.sfx('motor'); setTimeout(()=>{ got[i]=true; MS.Audio.sfx('measure'); upd(); },400); },'small')));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Parameter','Machine reads','Reference','Error','Tolerance'],P.map((p,i)=>got[i]?[p.n,f1(p.base+err[i],1)+p.u,f1(p.base,1)+p.u,f1(err[i],1)+p.u,'±'+p.tol+p.u]:null).filter(Boolean)));
      if(got.filter(Boolean).length===4&&!fin.firstChild){ const s=P.map(()=>sel(['Pass','Fail'])); P.forEach((p,i)=>fin.appendChild(el('div',{class:'row',style:{margin:'3px 0'}},el('b',{text:p.n}),s[i]))); fin.appendChild(btn('Submit',()=>{ let ok=0,rows=[],fl=[]; P.forEach((p,i)=>{ const bad=Math.abs(err[i])>p.tol; if(bad) fl.push(p.n); if(+s[i].value===(bad?1:0)) ok++; rows.push([p.n,f1(err[i],1)+p.u,'±'+p.tol,bad?'Fail':'Pass']); }); done({score:Math.round(ok/4*100),headers:['Parameter','Error','Tolerance','Result'],rows,calc:['Error = machine value − reference','Illustrative tolerances: ±1°, 5 mm, ±10 mm, 10 mm'],pass:!fl.length,text:fl.length?'Out of tolerance: '+fl.join('; ')+'. Tag the machine and request mechanical adjustment from authorised service.':'All mechanical parameters are within the illustrative tolerances.'}); },'primary')); } }
  };

  A[15]=(box,done)=>{
    const T=['Emergency stop during C-arm motion','Exposure switch release during exposure','Compression maximum-force cut-off','Paddle manual release','Cover interlock (motion blocked when cover is open)','Tube over-temperature lock-out']; const fails=shuffle([0,1,2,3,4,5]).slice(0,pick([0,1,1,2])); const ran=[]; const res=[];
    box.append(el('p',{text:'Run each test and watch the simulated response. Then mark the safety functions that FAILED and choose the correct action.'}));
    const tb=el('div'),fin=el('div'); T.forEach((t,i)=>{ box.appendChild(el('div',{class:'chk'},btn('▶ Test',()=>{ if(ran[i]) return; const f=fails.includes(i); ran[i]=true; MS.Audio.sfx(f?'error':'estop'); res[i].textContent=f?'⚠ Response: function did NOT operate as expected':'✔ Response: operated correctly (stopped/blocked within 0.4 s)'; res[i].className=f?'bad':'ok'; if(ran.filter(Boolean).length===T.length&&!fin.firstChild) final(); },'small'),el('span',{text:t,style:{flex:1}}),(res[i]=el('span',{text:'not tested'})))); });
    // res defined after use in closure; ensure created before click
    box.appendChild(fin);
    function final(){ const cb=T.map(()=>el('input',{type:'checkbox'})); fin.appendChild(el('p',{text:'Tick the functions that failed:'})); T.forEach((t,i)=>fin.appendChild(el('label',{class:'chk'},cb[i],t))); const act=sel(['Tag out the machine and call authorised service','Bypass the failed safety function so work can continue','Ignore it and use the machine','Record all tests as passed and release for use']); fin.append(el('p',{text:'Action to take:'}),act);
      fin.appendChild(btn('Submit',()=>{ let ok=0; T.forEach((t,i)=>{ if(cb[i].checked===fails.includes(i)) ok++; }); const right=fails.length?0:3; const aOk=+act.value===right; done({score:Math.round(ok/6*60)+(aOk?40:0),headers:['Safety function','Result'],rows:T.map((t,i)=>[t,fails.includes(i)?'FAILED':'Passed']),calc:['Score = identification of failed functions (60%) + correct action (40%)'],pass:!fails.length,text:fails.length?'Failed: '+fails.map(i=>T[i]).join('; ')+'. A machine with a failed safety function is tagged out and reported — never bypassed.':'All safety functions passed. Record the results and release the unit.'}); },'primary')); }
  };

  A[16]=(box,done)=>{
    const C=['Protective earth (mains plug to chassis)','High-voltage cable connector','Detector signal cable shield','Exposure switch cable','Cooling fan power connector','Workstation power lead']; const fails=shuffle([0,1,2,3,4,5]).slice(0,pick([1,2])); const kind=fails.map(()=>pick(['open','poor']));
    let isolated=false, mode='ohm', viol=0, rd=[]; const lcd=meter('Multimeter (simulated)','----'); const st=el('p');
    const pw=btn('Power: ON — click to isolate & lock out',()=>{ isolated=!isolated; MS.Audio.sfx('click'); pw.textContent=isolated?'Power: ISOLATED (locked out) — click to restore':'Power: ON — click to isolate & lock out'; },'small danger'); const ms=sel(['Resistance / continuity (Ω)','Voltage (V AC)']); ms.onchange=()=>{ mode=ms.value==='0'?'ohm':'v'; };
    box.append(el('p',{text:'Use the virtual multimeter. Isolate power BEFORE any resistance test. Probe each connection, then flag the faulty ones. Illustrative: protective earth < 0.2 Ω, signal shield < 1 Ω.'}),el('div',{class:'row',style:{alignItems:'center'}},lcd,pw,ms),st);
    const tb=el('div'); C.forEach((c,i)=>box.appendChild(el('div',{class:'chk'},btn('Probe',()=>{ if(mode==='ohm'&&!isolated){ viol++; MS.Audio.sfx('error'); st.textContent='⚠ DANGER: never measure resistance on live equipment. Isolate and lock out the power first.'; st.className='bad'; return; } MS.Audio.sfx('multimeter'); st.className=''; let txt; if(mode==='v') txt=isolated?'0.0 V':'231 V'; else { const f=fails.indexOf(i); txt=f<0?f1(rnd(0.02,0.09),2)+' Ω':(kind[f]==='open'?'OL':f1(rnd(4,9),1)+' Ω'); rd[i]=txt; } lcd.lastChild.textContent=txt; st.textContent=c+': '+txt; },'small'),el('span',{text:c}))));
    const cb=C.map(()=>el('input',{type:'checkbox'})); box.appendChild(el('p',{text:'Flag the faulty connections:'})); C.forEach((c,i)=>box.appendChild(el('label',{class:'chk'},cb[i],c)));
    box.appendChild(btn('Submit',()=>{ let ok=0; C.forEach((c,i)=>{ if(cb[i].checked===fails.includes(i)) ok++; }); const safety=Math.max(0,30-15*viol); done({score:Math.round(ok/6*70)+safety,headers:['Connection','Reading','Status'],rows:C.map((c,i)=>[c,rd[i]||'not measured',fails.includes(i)?(kind[fails.indexOf(i)]==='open'?'FAULT: open circuit':'FAULT: poor contact'):'OK']),calc:['Safety score: '+safety+'/30 ('+viol+' live-resistance attempt(s))','Identification: '+ok+'/6 correct'],pass:!fails.length,text:'Faulty connection(s): '+fails.map(i=>C[i]).join('; ')+'. Report to authorised service; do not repair live or high-voltage parts yourself.'}); },'primary'));
  };

  A[17]=(box,done)=>{
    const preset=pick([{b:1.9,c:0.35,issues:[0,2]},{b:0.5,c:0.5,issues:[1,2]}]); let b=preset.b,c=preset.c;
    const cv=el('canvas',{width:480,height:170,class:'lab'}); const x=cv.getContext('2d'); for(let i=0;i<16;i++){ const v=Math.round(i/15*255); x.fillStyle='rgb('+v+','+v+','+v+')'; x.fillRect(i*30,0,30,90); }
    x.fillStyle='#000'; x.fillRect(0,95,240,75); x.fillStyle='#fff'; x.fillRect(240,95,240,75); x.fillStyle='rgb(13,13,13)'; x.fillRect(90,115,60,35); x.fillStyle='rgb(242,242,242)'; x.fillRect(330,115,60,35); x.fillStyle='#fff'; x.font='11px sans-serif'; x.fillText('5% patch',95,162); x.fillStyle='#000'; x.fillText('95% patch',335,162);
    const status=el('p'); const clamp=v=>Math.max(0,Math.min(1,v)); const T=v=>clamp((clamp(v*b)-0.5)*c+0.5); const vis=()=>({d:T(0.05)-T(0)>=0.04,l:T(1)-T(0.95)>=0.04});
    const upd=()=>{ cv.style.filter='brightness('+b+') contrast('+c+')'; const v=vis(); status.innerHTML='Dark 5% patch: <b class="'+(v.d?'ok':'bad')+'">'+(v.d?'visible':'NOT visible')+'</b> · Bright 95% patch: <b class="'+(v.l?'ok':'bad')+'">'+(v.l?'visible':'NOT visible')+'</b>'; };
    const sb=el('input',{type:'range',min:0.3,max:2,step:0.05,value:b}),sc=el('input',{type:'range',min:0.2,max:2,step:0.05,value:c}); sb.oninput=()=>{ b=+sb.value; upd(); }; sc.oninput=()=>{ c=+sc.value; upd(); };
    const iss=['Brightness too high','Brightness too low','Contrast too low','Contrast too high']; const cb=iss.map(()=>el('input',{type:'checkbox'}));
    box.append(el('p',{text:'The test pattern is shown with the monitor’s current (wrong) settings. First tick the problems you notice, then adjust brightness and contrast until BOTH the 5% and 95% patches are visible.'}),cv,el('div',{class:'row',style:{alignItems:'center'}},el('span',{text:'Brightness'}),sb,el('span',{text:'Contrast'}),sc),status,el('div',{class:'row'},iss.map((s,i)=>el('label',{class:'chk'},cb[i],s))),btn('Submit',()=>{ const v=vis(); if(!(v.d&&v.l)){ MS.UI.toast('Adjust the settings until both patches are visible first','bad'); MS.Audio.sfx('warn'); return; } let ok=0; iss.forEach((s,i)=>{ if(cb[i].checked===preset.issues.includes(i)) ok++; });
      done({score:Math.round(ok/4*40)+60,headers:['Item','Value'],rows:[['Initial brightness / contrast',preset.b+' / '+preset.c],['Final brightness / contrast',f1(b,2)+' / '+f1(c,2)],['Initial problems',preset.issues.map(i=>iss[i]).join(', ')]],calc:['Both patches visible = display acceptable for this exercise'],pass:true,text:'Initial problems were: '+preset.issues.map(i=>iss[i]).join(' and ')+'. After adjustment both patches are visible. Real diagnostic monitors are calibrated by qualified staff with proper tools.'}); },'primary')); upd();
  };

  A[18]=(box,done)=>{
    const R=[2,4,6], badI=pick([0,1,2,-1]), disp=R.map((r,i)=>r*10+(i===badI?pick([-8.5,8.5]):rnd(-2.5,2.5))), got=[]; const row=el('div',{class:'row'}),tb=el('div'),fin=el('div');
    box.append(el('p',{text:'Compress each reference block (2, 4, 6 cm). Compare the displayed thickness with the true block thickness. Illustrative tolerance: ±5 mm.'}),row,tb,fin);
    R.forEach((r,i)=>row.appendChild(btn('Compress '+r+' cm block',()=>{ if(got[i]) return; MS.Audio.sfx('paddle'); setTimeout(()=>{ got[i]=true; MS.Audio.sfx('measure'); upd(); },800); },'small')));
    function upd(){ tb.innerHTML=''; tb.appendChild(tab(['Block (mm)','Displayed (mm)'],R.map((r,i)=>got[i]?[r*10,f1(disp[i],1)]:null).filter(Boolean))); if(got.filter(Boolean).length===3&&!fin.firstChild){ const ins=R.map(()=>numIn('error mm')); R.forEach((r,i)=>fin.appendChild(el('div',{class:'row',style:{alignItems:'center',margin:'3px 0'}},el('span',{text:r+' cm block: error (mm) ='}),ins[i]))); const d=sel(['Pass — all within ±5 mm','Fail — at least one outside ±5 mm']); fin.appendChild(d);
      fin.appendChild(btn('Submit',()=>{ let ok=0,pass=true,rows=[],cl=[]; R.forEach((r,i)=>{ const e=disp[i]-r*10; if(Math.abs(e)>5) pass=false; if(ins[i].value!==''&&close(+ins[i].value,e,0.6)) ok++; rows.push([r*10,f1(disp[i],1),f1(e,1),Math.abs(e)<=5?'Within':'Outside']); cl.push(r*10+' mm block: '+f1(disp[i],1)+' − '+r*10+' = '+f1(e,1)+' mm'); }); const o=+d.value===(pass?0:1); done({score:Math.round(ok/3*60)+(o?40:0),headers:['Reference (mm)','Displayed (mm)','Error (mm)','±5 mm'],rows,calc:cl,pass,text:pass?'The thickness indicator is within ±5 mm.':'The thickness indicator is out of tolerance; the encoder needs calibration by authorised service. AEC and dose estimates depend on it.'}); },'primary')); } }
  };

  A[19]=(box,done)=>{
    const m=1.5; let f=0.3; const cv=el('canvas',{width:420,height:150,class:'lab',style:{background:'#fff'}}); const info=el('p');
    const draw=()=>{ const c=cv.getContext('2d'); const ug=f*(m-1); const w=ug*120; const g=c.createLinearGradient(210-w/2-1,0,210+w/2+1,0); g.addColorStop(0,'#111'); g.addColorStop(1,'#eee'); c.fillStyle='#111'; c.fillRect(0,0,210-w/2,150); c.fillStyle=g; c.fillRect(210-w/2,0,w+0.01,150); c.fillStyle='#eee'; c.fillRect(210+w/2,0,210,150); c.fillStyle='#38bdf8'; c.font='12px sans-serif'; c.fillText('Edge image, focal spot '+f+' mm, magnification '+m,10,16); info.textContent='Focal spot '+f+' mm selected. Look at the edge sharpness.'; };
    box.append(el('p',{text:'Toggle the focal spot size and watch the edge. Magnification m = 1.5. Then answer the questions.'}),cv,el('div',{class:'row'},btn('Small focal spot (0.1 mm)',()=>{ f=0.1; MS.Audio.sfx('click'); draw(); },'small'),btn('Large focal spot (0.3 mm)',()=>{ f=0.3; MS.Audio.sfx('click'); draw(); },'small')),info);
    const u1=numIn('mm'),u2=numIn('mm'),s1=sel(['Small focal spot is sharper','Large focal spot is sharper']),s2=sel(['Small focal spot: more anode heating, longer exposure','Small focal spot: less heating, shorter exposure','No difference']);
    box.append(el('div',{class:'row',style:{alignItems:'center',marginTop:'8px'}},el('span',{text:'Ug small (mm) ='}),u1,el('span',{text:'Ug large (mm) ='}),u2),el('div',{class:'row'},s1,s2),btn('Submit',()=>{ const a=0.1*(m-1),b=0.3*(m-1); const o1=u1.value!==''&&close(+u1.value,a,0.006),o2=u2.value!==''&&close(+u2.value,b,0.006),o3=+s1.value===0,o4=+s2.value===0;
      done({score:(o1?25:0)+(o2?25:0)+(o3?25:0)+(o4?25:0),headers:['Focal spot','m','Ug (mm)'],rows:[['Small 0.1 mm',m,f1(a,3)],['Large 0.3 mm',m,f1(b,3)]],calc:['Ug = f × (m − 1)','Small: 0.1 × 0.5 = 0.050 mm','Large: 0.3 × 0.5 = 0.150 mm'],pass:o3&&o4,text:'The small focal spot gives a sharper edge (Ug 0.05 mm vs 0.15 mm) but concentrates heat on the anode, so exposures are longer.'}); },'primary')); draw();
  };

  const PM=[['Safety','Inform the radiographer and tag out the equipment','tube'],['Safety','Test the emergency stop','estop'],['Safety','Check warning lights and labels','panel'],['Cleaning','Clean the platform and paddle with approved wipes','platform'],['Cleaning','Clean vents and check the air filter','cooling'],['Mechanical','Check the C-arm movement and brakes','carm'],['Mechanical','Check paddle travel and release','paddle'],['Mechanical','Check the gantry covers and base level','gantry'],['Electrical','Visual cable and connector inspection (power isolated)','electrical'],['Electrical','Check the exposure switch and cable','expswitch'],['Functional','Start-up self-test and error log review','panel'],['Functional','Check detector image for lines/artifacts (simulated)','detector'],['Functional','Check collimator light field and filter wheel','collimator'],['Functional','Check display workstation and DICOM link','workstation'],['Documentation','Record readings and findings in the service log',null],['Documentation','Verify performance and return to service',null]];
  A[20]=(box,done)=>{
    box.append(el('p',{text:'Work through the checklist. Tick each task and rate its condition. Tip: the Inspection Checklist in the Machine Lab shows the real condition of each component (some need maintenance).'}));
    const rows=PM.map((p,i)=>{ const cb=el('input',{type:'checkbox'}),s=sel(['— rate —','Good','Fair','Poor']); box.appendChild(el('div',{class:'chk'},cb,el('span',{text:'['+p[0]+'] '+p[1],style:{flex:1}}),s)); return {cb,s}; });
    const rem=el('textarea',{rows:3,placeholder:'Remarks / actions (optional)',style:{width:'100%',marginTop:'8px'}}); box.appendChild(rem);
    box.appendChild(btn('Complete checklist & generate report',()=>{ if(!rows.every(r=>r.cb.checked&&+r.s.value>0)){ MS.UI.toast('Tick and rate every task first','bad'); MS.Audio.sfx('warn'); return; } let acc=0,n=0; const conds=['','Good','Fair','Poor']; PM.forEach((p,i)=>{ if(p[2]){ n++; const t=MS.Machine.cond(p[2]); if(conds[+rows[i].s.value]===t) acc++; } }); const accPct=acc/Math.max(1,n);
      const date=new Date().toLocaleDateString(); const lines=PM.map((p,i)=>(i+1)+'. ['+p[0]+'] '+p[1]+' — '+conds[+rows[i].s.value]); const rep='PREVENTIVE MAINTENANCE REPORT (EDUCATIONAL SIMULATION)\nUnit: MG-01 Digital Mammography System\nEngineer: '+MS.Save.data.name+'\nDate: '+date+'\n\n'+lines.join('\n')+'\n\nRemarks: '+(rem.value||'None')+'\n\nNote: simulated report. Real PM follows manufacturer procedures, AERB requirements and hospital protocols.';
      MS.Save.data.maintLog.unshift({type:'PM Checklist (Exp 20)',date:Date.now(),text:rep}); MS.Game.addCert('Preventive Maintenance Inspection — MG-01'); MS.Audio.sfx('report');
      done({score:Math.round(70+30*accPct),headers:['#','Task','Condition'],rows:PM.map((p,i)=>[i+1,p[1],conds[+rows[i].s.value]]),calc:['Completion: 16 / 16 tasks','Condition-rating accuracy vs inspected components: '+acc+' / '+n,'Report saved to Maintenance History'],pass:accPct>=0.7,text:'Report generated and saved in the Maintenance History (Workshop). Rating accuracy '+Math.round(accPct*100)+'%. Components marked Fair need maintenance (use the Maintenance Toolkit in the Machine Lab).'}); },'primary'));
  };
})();
