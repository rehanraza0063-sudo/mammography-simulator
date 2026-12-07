/* Maintenance Workshop + Equipment Dashboard (all simulated) */
window.MS = window.MS || {};
(function(){
  const el=(...a)=>MS.UI.el(...a), btn=(...a)=>MS.UI.btn(...a);
  const Mt = MS.Maint = {};
  const D=()=>MS.Save.data;
  const fmtDate=t=>new Date(t).toLocaleDateString();
  const LISTS={
   daily:{n:'Daily inspection',xp:20,tasks:['Visual check of the machine, cables and covers','Clean the platform and paddle with approved wipes','Start-up self-test passes without errors','Quick emergency-stop function check','Paddle release and travel check','Phantom image and display check (radiographer QC)']},
   weekly:{n:'Weekly inspection',xp:30,tasks:['Paddle travel and force display check','Flat-field image reviewed for lines/artifacts','Cooling air filter inspected','Cable strain relief and connectors checked','Positioning controls and pedals tested','Error log reviewed']},
   monthly:{n:'Monthly preventive maintenance',xp:50,tasks:['High-voltage cable and tube head visual check (no opening)','Guide-rail lubrication per manual','Emergency stop and interlock tests','Electrical safety visual and earth check (power isolated)','Review of kVp, HVL and AEC QC results','Calibration status review','Cooling vents and filter cleaning','Workstation backup and DICOM link check']},
   cleaning:{n:'Equipment cleaning checklist',xp:15,tasks:['Isolate or standby the unit before cleaning','Use only approved disinfectant wipes','Wipe the platform, paddle and handles','Never spray liquid directly onto the detector housing','Dry all surfaces and record the cleaning']},
   cable:{n:'Cable inspection',xp:20,rate:1,tasks:['Mains power cable and plug','High-voltage cable (visual only)','Detector signal cable','Exposure switch cable','Workstation and network cables']},
   mech:{n:'Mechanical inspection',xp:20,rate:1,tasks:['C-arm rotation and brake','Vertical travel of the gantry','Paddle travel and release','Platform and cover condition','Covers and fasteners']},
   estop:{n:'Emergency switch inspection',xp:20,rate:1,tasks:['Gantry emergency stop latches and resets','Remote emergency stop in the control room','Exposure switch release stops exposure','Labels and access to all emergency stops']}
  };
  const NOTES={cooling:'Air filter last changed 14 months ago; dust visible on vents.',paddle:'Guide rails feel dry and stiff on travel.'};

  Mt.openWorkshop = function(tab){
    let cur=tab||'insp';
    MS.UI.open('Maintenance Workshop',(body,api)=>{
      const tabs=el('div',{class:'row',style:{marginBottom:'10px'}}); const box=el('div'); body.append(tabs,box);
      const T=[['insp','Inspections'],['cond','Component Condition'],['fault','Fault Log'],['report','Service Report'],['hist','Maintenance History'],['uptime','Equipment Uptime'],['inv','Inventory'],['cal','Calibration']];
      function show(t){ cur=t; tabs.innerHTML=''; T.forEach(([id,l])=>tabs.appendChild(btn(l,()=>show(id),'small '+(id===cur?'primary':'')))); box.innerHTML=''; ({insp,cond,fault,report,hist,uptime,inv,cal})[t](box,show); }
      show(cur);
    },{music:'workshop'});
  };

  function insp(box,show){
    box.appendChild(el('div',{class:'safety',text:'Only perform inspection tasks within your authorisation. High-voltage compartments and interlocks are never opened or bypassed. All work here is simulated.'}));
    const g=el('div',{class:'grid g3',style:{marginTop:'10px'}}); box.appendChild(g);
    Object.keys(LISTS).forEach(k=>{ const L=LISTS[k]; const last=D().flags['last_'+k]; g.appendChild(el('div',{class:'card click',onclick:()=>{ MS.Audio.sfx('click'); runList(k,box,show); }},el('b',{text:L.n}),el('div',{text:L.tasks.length+' tasks · +'+L.xp+' XP',style:{fontSize:'12px',color:'#64748b'}}),el('div',{class:'tag '+(last?'ok':'grey'),text:last?'Last: '+fmtDate(last):'Not done yet',style:{marginTop:'6px'}}))); });
  }
  function runList(k,box,show){
    const L=LISTS[k]; box.innerHTML=''; box.appendChild(el('h3',{text:L.n})); box.appendChild(el('p',{text:'Tick every task as you complete it'+(L.rate?' and rate the condition':'')+'.'}));
    const rows=L.tasks.map(t=>{ const cb=el('input',{type:'checkbox',onchange:()=>MS.Audio.sfx('key')}); const s=L.rate?el('select',{},['— rate —','Good','Fair','Poor'].map((o,i)=>el('option',{value:i,text:o}))):null; box.appendChild(el('div',{class:'chk'},cb,el('span',{text:t,style:{flex:1}}),s)); return {cb,s}; });
    box.appendChild(el('div',{class:'row',style:{marginTop:'10px'}},btn('◀ Back',()=>show('insp'),'ghost'),btn('Submit & log',()=>{ if(!rows.every(r=>r.cb.checked&&(!r.s||+r.s.value>0))){ MS.UI.toast('Complete (and rate) every task first','bad'); MS.Audio.sfx('warn'); return; }
      const conds=['','Good','Fair','Poor']; const text=L.n.toUpperCase()+' (SIMULATED)\nEngineer: '+D().name+'\nDate: '+new Date().toLocaleString()+'\n'+L.tasks.map((t,i)=>'- '+t+(rows[i].s?' — '+conds[+rows[i].s.value]:' — done')).join('\n');
      D().maintLog.unshift({type:L.n,date:Date.now(),text}); D().flags['last_'+k]=Date.now(); MS.Audio.sfx('report'); MS.Audio.sfx('inspect');
      MS.Game.event('maint_'+k); if(['daily','weekly','monthly'].includes(k)) MS.Game.event('maint_'+k+'_x',0); MS.Game.xp(L.xp,L.n+' completed'); if(k==='monthly') MS.Game.addCert('Monthly Preventive Maintenance — MG-01');
      MS.UI.toast(L.n+' logged','good'); MS.Dialogue.react(true); show('insp'); },'primary')));
  }

  function cond(box){
    box.appendChild(el('p',{text:'Assess the condition of every component. Click Inspect to read the finding, then rate it. You can also use the Inspection Checklist in the Machine Lab.'}));
    const rows=MS.DATA.components.map(c=>{ const note=el('span',{text:'(not inspected)',style:{color:'#64748b',flex:1,fontSize:'13px'}}); const s=el('select',{},['— rate —','Good','Fair','Poor'].map((o,i)=>el('option',{value:i,text:o}))); const b=btn('Inspect',()=>{ MS.Audio.sfx('inspect'); const tr=MS.Machine.cond(c.id); note.textContent=tr==='Good'?'No findings.':(NOTES[c.id]||'Wear noted.'); D().flags['insp_'+c.id]=1; MS.Game.check(); },'small'); box.appendChild(el('div',{class:'chk'},el('b',{text:c.n+'. '+c.name,style:{width:'260px'}}),b,note,s)); return {c,s}; });
    box.appendChild(btn('Submit assessment',()=>{ if(rows.some(r=>+r.s.value===0)){ MS.UI.toast('Rate every component','bad'); return; } const names=['','Good','Fair','Poor']; let ok=0; rows.forEach(r=>{ if(names[+r.s.value]===MS.Machine.cond(r.c.id)) ok++; }); const pct=Math.round(ok/17*100); MS.Audio.sfx(pct>=70?'success':'failure'); MS.Game.xp(Math.round(pct/4),'Component assessment '+pct+'%'); MS.UI.alert('Assessment result',pct+'% of ratings match the real condition. Components needing attention: cooling (dust) and paddle (lubrication). Use the Maintenance Toolkit in the Machine Lab to fix them.'); },'primary'));
  }

  function fault(box,show){
    box.appendChild(el('h3',{text:'Fault log'})); const cs=el('select',{},MS.DATA.components.map(c=>el('option',{value:c.id,text:c.name}))); const sv=el('select',{},['Low','Medium','High'].map(x=>el('option',{text:x}))); const tx=el('input',{type:'text',placeholder:'Describe the fault (e.g. paddle jerky on release)',style:{width:'340px'}});
    box.appendChild(el('div',{class:'row',style:{alignItems:'center'}},cs,sv,tx,btn('Log fault',()=>{ if(!tx.value.trim()){ MS.UI.toast('Describe the fault first','bad'); return; } D().faults.unshift({date:Date.now(),comp:cs.selectedOptions[0].text,sev:sv.value,text:tx.value.trim(),status:'Open'}); MS.Audio.sfx('type'); MS.Game.event('fault_logged'); MS.Game.xp(5,'Fault logged'); show('fault'); },'primary')));
    if(!D().faults.length) box.appendChild(el('p',{text:'No faults logged.'})); else box.appendChild(el('table',{class:'t',style:{marginTop:'8px'}},el('tr',{},['Date','Component','Severity','Description','Status',''].map(h=>el('th',{text:h}))),D().faults.map((f,i)=>el('tr',{},[fmtDate(f.date),f.comp,f.sev,f.text,f.status].map(c=>el('td',{text:c})).concat([el('td',{},f.status==='Open'?btn('Close',()=>{ f.status='Closed'; MS.Audio.sfx('success'); show('fault'); },'small'):'')])))));
  }

  function reportText(){ const d=D(); const open=d.faults.filter(f=>f.status==='Open').length; const inv=d.inventory.map(i=>{ const m=MS.DATA.inventory.find(x=>x.id===i.id); return '- '+m.name+': '+i.stock+' '+m.unit+(i.stock<m.min?' (LOW)':''); }).join('\n');
    return 'SERVICE REPORT (EDUCATIONAL SIMULATION)\nUnit: MG-01 Digital Mammography System\nPrepared by: '+d.name+'\nDate: '+new Date().toLocaleString()+'\n\nRecent maintenance:\n'+(d.maintLog.slice(0,6).map(m=>'- '+fmtDate(m.date)+' '+m.type).join('\n')||'- none')+'\n\nFaults: '+d.faults.length+' logged, '+open+' open\n'+d.faults.slice(0,5).map(f=>'- '+f.comp+' ['+f.sev+'] '+f.text+' ('+f.status+')').join('\n')+'\n\nMissions completed: '+Object.values(d.missions).filter(m=>m.done).length+'/10\nExperiments completed: '+Object.keys(d.experiments).length+'/20\n\nInventory:\n'+inv+'\n\nDisclaimer: simulated report. Real service reports follow manufacturer, AERB and hospital requirements.'; }
  function report(box,show){
    box.appendChild(el('p',{text:'Compile a service report from your maintenance history, faults and inventory.'})); const pre=el('pre',{style:{background:'#fff',border:'1px solid #d6dee9',padding:'10px',borderRadius:'8px',whiteSpace:'pre-wrap',fontSize:'13px'},text:reportText()}); box.appendChild(pre);
    box.appendChild(el('div',{class:'row'},btn('Generate & save report',()=>{ const t=reportText(); D().reports.unshift({date:Date.now(),text:t}); MS.Audio.sfx('report'); MS.Game.event('service_report'); MS.Game.xp(25,'Service report'); MS.UI.toast('Report saved','good'); show('report'); },'primary'),btn('Download .txt',()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([reportText()],{type:'text/plain'})); a.download='service-report-MG-01.txt'; a.click(); MS.Audio.sfx('click'); },'')));
    if(D().reports.length){ box.appendChild(el('h3',{text:'Saved reports'})); D().reports.slice(0,5).forEach(r=>box.appendChild(el('div',{class:'chk'},el('span',{text:'Report — '+new Date(r.date).toLocaleString(),style:{flex:1}}),btn('View',()=>MS.UI.alert('Service report',r.text),'small')))); }
  }
  function hist(box){ if(!D().maintLog.length) { box.appendChild(el('p',{text:'No maintenance has been recorded yet. Complete an inspection or Experiment 20.'})); return; } D().maintLog.forEach(m=>box.appendChild(el('div',{class:'chk'},el('b',{text:fmtDate(m.date)}),el('span',{text:m.type,style:{flex:1}}),btn('View',()=>MS.UI.alert(m.type,m.text),'small')))); }
  function hoursByMonth(){ const arr=D().downtime.map(x=>({m:x.m,h:x.h})); const cur=Object.values(D().missions).filter(m=>m.done).reduce((a,m)=>a+(MS.DATA.missions.find(x=>x.id===m.id)?MS.DATA.missions.find(x=>x.id===m.id).downtime:0),0); arr[arr.length-1].h+=cur; return arr; }
  function uptime(box){
    const sched=208; const arr=hoursByMonth(); box.appendChild(el('p',{text:'Uptime = (scheduled hours − downtime) / scheduled hours. Scheduled: '+sched+' h per month (8 h × 26 days). Fault missions add downtime to the current month.'}));
    arr.forEach(x=>{ const up=Math.max(0,(sched-x.h)/sched*100); box.appendChild(el('div',{class:'row',style:{alignItems:'center',margin:'4px 0'}},el('b',{text:x.m,style:{width:'40px'}}),el('div',{style:{flex:1}},MS.UI.bar(up)),el('span',{text:up.toFixed(1)+'% ('+x.h+' h down)',style:{width:'160px'}}))); });
    const avg=arr.reduce((a,x)=>a+(sched-x.h)/sched*100,0)/arr.length; box.appendChild(el('p',{text:'Average uptime: '+avg.toFixed(1)+'% — common illustrative target: above 95%.',style:{fontWeight:'600'}}));
  }
  function inv(box,show){
    box.appendChild(el('table',{class:'t'},el('tr',{},['Item','Stock','Minimum','Status',''].map(h=>el('th',{text:h}))),D().inventory.map(i=>{ const m=MS.DATA.inventory.find(x=>x.id===i.id); const low=i.stock<m.min; return el('tr',{},[el('td',{text:m.name}),el('td',{text:i.stock+' '+m.unit}),el('td',{text:m.min}),el('td',{},el('span',{class:'tag '+(low?'bad':'ok'),text:low?'LOW':'OK'})),el('td',{},btn('Restock +'+Math.max(1,m.min),()=>{ i.stock+=Math.max(1,m.min); MS.Audio.sfx('pickup'); MS.Game.event('inv_restock'); MS.Game.xp(10,'Restocked '+m.name); show('inv'); },'small'))]); })));
  }
  function cal(box,show){
    box.appendChild(el('p',{text:'Instruments used for QC must be calibrated at the intervals set by your hospital and regulator. Intervals below are illustrative.'}));
    box.appendChild(el('table',{class:'t'},el('tr',{},['Instrument','Last calibration','Due','Status',''].map(h=>el('th',{text:h}))),MS.DATA.calibration.map(c=>{ const r=D().calib.find(x=>x.id===c.id); const due=r.last+c.intervalDays*86400000; const days=Math.round((due-Date.now())/86400000); const st=days<0?'OVERDUE':days<30?'DUE SOON':'OK'; return el('tr',{},[el('td',{text:c.name}),el('td',{text:fmtDate(r.last)}),el('td',{text:fmtDate(due)}),el('td',{},el('span',{class:'tag '+(st==='OK'?'ok':st==='DUE SOON'?'warn':'bad'),text:st})),el('td',{},btn('Log calibration',()=>{ r.last=Date.now(); MS.Audio.sfx('calibrate'); MS.Game.event('calib_log'); MS.Game.xp(15,'Calibration logged'); show('cal'); },'small'))]); })));
  }
  Mt.pendingCount=function(){ let n=0; MS.DATA.calibration.forEach(c=>{ const r=D().calib.find(x=>x.id===c.id); if(r.last+c.intervalDays*86400000<Date.now()+30*86400000) n++; }); ['daily','weekly','monthly'].forEach(k=>{ const l=D().flags['last_'+k]; const iv={daily:1,weekly:7,monthly:30}[k]*86400000; if(!l||Date.now()-l>iv) n++; }); return n; };

  /* ===================== Equipment Dashboard ===================== */
  Mt.openDashboard=function(){
    MS.UI.open('Equipment Dashboard — Hospital Biomedical Department',(body)=>{
      const d=D(); const openF=d.faults.filter(f=>f.status==='Open').length; const overdue=MS.DATA.calibration.filter(c=>{ const r=d.calib.find(x=>x.id===c.id); return r.last+c.intervalDays*86400000<Date.now(); }).length;
      const status=openF?'Under repair':overdue?'Calibration due':'In service';
      body.appendChild(el('div',{class:'grid g4'},
        stat('MG-01 status',status,openF?'bad':overdue?'warn':'ok'),stat('Available machines','1 of 2 (MG-02 on standby)','ok'),stat('Pending maintenance',Mt.pendingCount()+' items',Mt.pendingCount()?'warn':'ok'),stat('Open fault reports',openF+' open / '+d.faults.length+' total',openF?'bad':'ok')));
      body.appendChild(el('div',{class:'grid g2',style:{marginTop:'12px'}},
        el('div',{class:'card'},el('h3',{text:'Equipment status'}),el('table',{class:'t'},el('tr',{},['ID','Equipment','Location','Status'].map(h=>el('th',{text:h}))),[['MG-01','Digital Mammography System','Exam Room',status],['MG-02','Digital Mammography System (spare)','Storage / standby','Available'],['QC-KIT','QC instrument set','Testing Lab',overdue?'Calibration due':'OK']].map(r=>el('tr',{},r.map(c=>el('td',{text:c})))))),
        el('div',{class:'card'},el('h3',{text:'Technician assignments'}),el('table',{class:'t'},el('tr',{},['Technician','Task','Due'].map(h=>el('th',{text:h}))),[['Dr. Vikram Rao','Monthly PM — MG-02','This week'],['Dr. Meera Iyer','Annual QC review — MG-01','Next month'],['Anjali Deshmukh','Daily phantom QC — MG-01','Daily'],[d.name+' (you)',currentTask(),'Now']].map(r=>el('tr',{},r.map(c=>el('td',{text:c})))))),
        el('div',{class:'card'},el('h3',{text:'Equipment downtime (hours per month)'}),hoursByMonth().map(x=>el('div',{class:'row',style:{alignItems:'center',margin:'3px 0'}},el('b',{text:x.m,style:{width:'36px'}}),el('div',{style:{flex:1}},MS.UI.bar(Math.min(100,x.h*8))),el('span',{text:x.h+' h',style:{width:'50px'}})))),
        el('div',{class:'card'},el('h3',{text:'Completed missions and progress'}),el('p',{text:'Missions: '+Object.values(d.missions).filter(m=>m.done).length+' / 10'}),MS.UI.bar(Object.values(d.missions).filter(m=>m.done).length*10),el('p',{text:'Experiments: '+Object.keys(d.experiments).length+' / 20'}),MS.UI.bar(Object.keys(d.experiments).length*5),el('p',{text:'Level: '+d.level+' / 10'}),MS.UI.bar(d.level*10)),
        el('div',{class:'card'},el('h3',{text:'Fault reports'}),d.faults.length?el('ul',{},d.faults.slice(0,6).map(f=>el('li',{text:fmtDate(f.date)+' — '+f.comp+' ['+f.sev+'] '+f.text+' ('+f.status+')'}))):el('p',{text:'No faults reported.'})),
        el('div',{class:'card'},el('h3',{text:'Maintenance history'}),d.maintLog.length?el('ul',{},d.maintLog.slice(0,6).map(m=>el('li',{text:fmtDate(m.date)+' — '+m.type}))):el('p',{text:'No maintenance recorded yet.'}))));
      body.appendChild(el('div',{class:'row',style:{marginTop:'12px'}},btn('Open Maintenance Workshop',()=>Mt.openWorkshop(),'primary')));
    },{music:'hospital'});
    function stat(a,b,c){ return el('div',{class:'card'},el('div',{text:a,style:{fontSize:'12px',color:'#64748b'}}),el('b',{class:c,text:b,style:{fontSize:'17px'}})); }
    function currentTask(){ const L=MS.DATA.levels[Math.min(9,D().level-1)]; return 'Level '+L.n+': '+L.title; }
  };
})();
