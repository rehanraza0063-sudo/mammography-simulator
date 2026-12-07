/* Levels, objectives, achievements. Objective check(d) returns [current, target]. */
window.MS = window.MS || {};
MS.DATA = MS.DATA || {};
(function(){
  const C = k => d => [Math.min(1,d.counters[k]||0), 1];
  const N = (k,n) => d => [Math.min(n,d.counters[k]||0), n];
  const exps = ids => d => [ids.filter(i=>d.experiments[i]).length, ids.length];
  const missionsIn = ids => d => [ids.filter(i=>d.missions[i]&&d.missions[i].done).length, ids.length];
  const cnt = (obj)=>Object.keys(obj||{}).length;
  MS.DATA.levels = [
   {n:1, title:'Biomedical Engineer Orientation', xp:100, objectives:[
      {text:'Talk to Dr. Vikram, Dr. Meera and Anjali', check:d=>[['talk_senior','talk_physicist','talk_radiographer'].filter(k=>d.counters[k]).length,3]},
      {text:'Visit all 6 hospital areas', check:d=>[cnt(d.visited),6]},
      {text:'Collect all 12 toolkit items from the Storage Room shelf', check:d=>[d.tools.length,12]} ]},
   {n:2, title:'Mammography Machine Fundamentals', xp:150, objectives:[
      {text:'Start up the machine in the Machine Lab', check:C('machine_startup')},
      {text:'Run a simulated image acquisition', check:C('machine_acq')},
      {text:'Click 6 different machine components', check:d=>[Math.min(6,Object.keys(d.flags).filter(k=>k.startsWith('comp_')).length),6]},
      {text:'Shut the machine down safely', check:C('machine_shutdown')} ]},
   {n:3, title:'Machine Components and Inspection', xp:200, objectives:[
      {text:'Study all 17 components', check:d=>[Object.keys(d.flags).filter(k=>k.startsWith('comp_')).length,17]},
      {text:'Use the Inspection Checklist on 5 components (drag tool onto machine)', check:d=>[Math.min(5,Object.keys(d.flags).filter(k=>k.startsWith('insp_')).length),5]},
      {text:'Use the Multimeter on the Electrical Connections', check:C('use_multimeter')} ]},
   {n:4, title:'Installation and Acceptance Testing', xp:250, objectives:[
      {text:'Complete Experiments 14, 15, 16 and 18', check:exps([14,15,16,18])} ]},
   {n:5, title:'Quality Control Laboratory', xp:300, objectives:[
      {text:'Complete Experiments 1, 2, 3, 4, 7 and 8', check:exps([1,2,3,4,7,8])} ]},
   {n:6, title:'Preventive Maintenance', xp:300, objectives:[
      {text:'Complete Experiments 20, 9 and 13', check:exps([20,9,13])},
      {text:'Finish the Daily, Weekly and Monthly inspections in the Workshop', check:d=>[['daily','weekly','monthly'].filter(k=>d.counters['maint_'+k]).length,3]} ]},
   {n:7, title:'Troubleshooting and Repairs', xp:350, objectives:[
      {text:'Complete Troubleshooting Missions 1 to 5', check:missionsIn([1,2,3,4,5])} ]},
   {n:8, title:'Radiation Safety', xp:350, objectives:[
      {text:'Complete Experiments 5 and 10', check:exps([5,10])},
      {text:'Use the Radiation Survey Meter on a component', check:C('use_survey')},
      {text:'Pass the Radiation Safety quiz (60% or more)', check:C('quiz_safety_pass')} ]},
   {n:9, title:'Hospital Equipment Management', xp:400, objectives:[
      {text:'Complete Troubleshooting Missions 6 to 10', check:missionsIn([6,7,8,9,10])},
      {text:'Restock one inventory item', check:C('inv_restock')},
      {text:'Log one calibration', check:C('calib_log')},
      {text:'Generate one service report', check:C('service_report')} ]},
   {n:10, title:'Final Biomedical Engineering Practical Examination', xp:600, objectives:[
      {text:'Pass the Final Practical Examination', check:d=>[d.exam.passed?1:0,1]} ]}
  ];

  MS.DATA.achievements = [
   {id:'meet', i:'🤝', n:'Team Player', d:'Talk to all three colleagues.', check:d=>['talk_senior','talk_physicist','talk_radiographer'].every(k=>d.counters[k])},
   {id:'explorer', i:'🧭', n:'Explorer', d:'Visit all six hospital areas.', check:d=>cnt(d.visited)>=6},
   {id:'tools', i:'🧰', n:'Fully Equipped', d:'Collect all 12 toolkit items.', check:d=>d.tools.length>=12},
   {id:'operator', i:'🖥️', n:'Machine Operator', d:'Start up, acquire and shut down the machine.', check:d=>d.counters.machine_startup&&d.counters.machine_acq&&d.counters.machine_shutdown},
   {id:'components', i:'🔬', n:'Component Expert', d:'Study all 17 components.', check:d=>Object.keys(d.flags).filter(k=>k.startsWith('comp_')).length>=17},
   {id:'inspector', i:'🔍', n:'Careful Inspector', d:'Inspect 10 components with the checklist.', check:d=>Object.keys(d.flags).filter(k=>k.startsWith('insp_')).length>=10},
   {id:'firstexp', i:'🧪', n:'First Experiment', d:'Complete any experiment.', check:d=>cnt(d.experiments)>=1},
   {id:'qc', i:'📏', n:'QC Technician', d:'Complete experiments 1 to 4.', check:d=>[1,2,3,4].every(i=>d.experiments[i])},
   {id:'ten', i:'🔟', n:'Ten Experiments', d:'Complete 10 experiments.', check:d=>cnt(d.experiments)>=10},
   {id:'all20', i:'🏅', n:'Lab Master', d:'Complete all 20 experiments.', check:d=>cnt(d.experiments)>=20},
   {id:'perfect', i:'⭐', n:'Perfect Score', d:'Score 95% or more in an experiment.', check:d=>Object.values(d.experiments).some(e=>e.score>=95)},
   {id:'fix1', i:'🔧', n:'First Repair', d:'Complete a troubleshooting mission.', check:d=>Object.values(d.missions).some(m=>m.done)},
   {id:'fix10', i:'🛠️', n:'Fault Finder', d:'Complete all 10 missions.', check:d=>Object.values(d.missions).filter(m=>m.done).length>=10},
   {id:'pm', i:'🧹', n:'PM Pro', d:'Finish daily, weekly and monthly inspections.', check:d=>d.counters.maint_daily&&d.counters.maint_weekly&&d.counters.maint_monthly},
   {id:'safety', i:'🛑', n:'Safety First', d:'Pass the Emergency Stop and Interlock test (Experiment 15).', check:d=>!!d.experiments[15]},
   {id:'quiz20', i:'🎓', n:'Quiz Whiz', d:'Answer 20 quiz questions correctly.', check:d=>d.quiz.correct>=20},
   {id:'inv', i:'📦', n:'Inventory Manager', d:'Restock an inventory item.', check:d=>d.counters.inv_restock>0},
   {id:'cal', i:'🎚️', n:'Calibration Keeper', d:'Log a calibration.', check:d=>d.counters.calib_log>0},
   {id:'report', i:'📝', n:'Report Writer', d:'Generate a service report.', check:d=>d.counters.service_report>0},
   {id:'lvl5', i:'5️⃣', n:'Halfway There', d:'Complete Level 5.', check:d=>d.completedLevels.includes(5)},
   {id:'lvl10', i:'🏆', n:'Certified Engineer', d:'Pass the Final Practical Examination.', check:d=>d.exam.passed},
   {id:'rank5', i:'👑', n:'Specialist', d:'Reach the rank of Biomedical Engineering Specialist.', check:d=>d.xp>=3200}
  ];
  MS.DATA.certTitles = {
    4:'Installation and Acceptance Testing (Educational) Certificate',
    5:'Quality Control Laboratory Practice Certificate',
    6:'Preventive Maintenance Certificate',
    8:'Radiation Safety Awareness Certificate',
    10:'Final Biomedical Engineering Practical Examination Certificate'
  };
})();
