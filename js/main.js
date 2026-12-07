/* Main menu, character selection, settings screens and boot */
window.MS = window.MS || {};
(function(){
  const el=(...a)=>MS.UI.el(...a), btn=(...a)=>MS.UI.btn(...a);
  const M = MS.Main = {};

  M.menu=function(){
    MS.UI.stack.length=0; const has=MS.Save.exists();
    MS.UI.open('Mammography Biomedical Engineer Simulator',(body)=>{
      const wrap=el('div',{class:'menu'});
      const svgHost=el('div'); svgHost.innerHTML=MS.Machine.svg(); svgHost.querySelectorAll('.badge-n').forEach(b=>b.style.display='none'); wrap.appendChild(svgHost);
      wrap.appendChild(el('h1',{},'Mammography',el('small',{text:'BIOMEDICAL ENGINEER SIMULATOR'})));
      wrap.appendChild(btn('▶ Continue Game',()=>{ const d=MS.Save.load(); if(!d){ MS.UI.toast('Saved game could not be loaded','bad'); return; } MS.Game.start(); MS.Audio.sfx('success'); },'primary big '+(has?'':'')));
      if(!has) wrap.lastChild.title='No saved game yet — start a New Game';
      wrap.appendChild(btn('✚ New Game',()=>{ if(has) MS.UI.confirm('Starting a new game will overwrite your saved progress. Continue?',()=>M.charSelect(),{danger:true,yes:'Start new game'}); else M.charSelect(); },'big'));
      wrap.appendChild(btn('🏆 Achievement Gallery',()=>{ if(has&&!MS.Save.data) MS.Save.load(); MS.Game.openAchievements(); },''));
      wrap.appendChild(btn('🔊 Audio Settings',()=>M.audioSettings(),''));
      wrap.appendChild(btn('⚙ Game Settings',()=>M.gameSettings(),''));
      wrap.appendChild(btn('🎮 Controls and Help',()=>M.controls(),''));
      wrap.appendChild(el('div',{class:'note',style:{maxWidth:'560px'},text:'Educational simulation. All exposures, measurements and repairs are simulated. Real servicing requires manufacturer-authorised training and compliance with AERB requirements.'}));
      body.appendChild(wrap); body.style.padding='0';
    },{cls:'mid',noBack:true,music:'menu'});
    if(!has) setTimeout(()=>{ const b=[...document.querySelectorAll('.menu .btn')][0]; if(b){ b.disabled=true; } },0);
  };

  M.charSelect=function(){
    let sel=0, name='Aarav';
    MS.UI.open('Character Selection',(body)=>{
      body.appendChild(el('p',{text:'Choose your Junior Biomedical Engineer. Your name appears on certificates and reports (English letters).'}));
      const g=el('div',{class:'row'}); const cvs=[];
      MS.DATA.avatars.forEach((a,i)=>{ const cv=el('canvas',{width:130,height:130,style:{borderRadius:'10px',border:'3px solid '+(i===sel?'#2563eb':'#cbd5e1'),cursor:'pointer'},onclick:()=>{ sel=i; name=input.value.trim()||a.label; if(!input.dataset.custom) input.value=a.label; cvs.forEach((x,k)=>x.style.borderColor=k===sel?'#2563eb':'#cbd5e1'); MS.Audio.sfx('click'); }}); cvs.push(cv); g.appendChild(el('div',{class:'col',style:{alignItems:'center'}},cv,el('b',{text:a.label}))); });
      body.appendChild(g);
      const input=el('input',{type:'text',value:name,maxlength:16,style:{width:'220px',marginTop:'12px'}}); input.oninput=()=>{ input.dataset.custom=1; };
      body.appendChild(el('div',{class:'row',style:{alignItems:'center',marginTop:'10px'}},el('b',{text:'Your name:'}),input));
      (function loop(t){ if(!cvs[0]||!cvs[0].isConnected) return; cvs.forEach((cv,i)=>{ MS.Chars.preview=i; MS.Chars.drawPortrait(cv,'player',false,t/1000); }); MS.Chars.preview=null; requestAnimationFrame(loop); })(0);
      body.appendChild(el('div',{class:'row',style:{marginTop:'14px'}},btn('Start career ▶',()=>{ const n=(input.value.trim()||MS.DATA.avatars[sel].label).replace(/[^A-Za-z0-9 .'-]/g,'').slice(0,16)||'Engineer'; MS.Audio.init(); MS.Save.newGame(n,sel); MS.Game.start(); MS.Audio.sfx('success'); setTimeout(()=>MS.Dialogue.say(MS.DATA.dlg.intro),500); },'primary big')));
    },{cls:'mid',music:'menu'});
  };

  M.audioSettings=function(){
    const S=MS.Save.settings;
    MS.UI.open('Audio Settings',(body)=>{
      const row=(label,key,min,max,step,fmt)=>{ const v=el('span',{text:fmt(S[key]),style:{width:'60px'}}); const r=el('input',{type:'range',min,max,step,value:S[key]}); r.oninput=()=>{ S[key]=+r.value; v.textContent=fmt(S[key]); MS.Audio.applyVolumes(); MS.Save.saveSettings(); }; r.onchange=()=>{ if(key==='sfx') MS.Audio.sfx('measure'); }; body.appendChild(el('div',{class:'setrow'},el('label',{text:label}),r,v)); };
      const pct=x=>Math.round(x*100)+'%';
      row('Master volume','master',0,1,0.01,pct); row('Background music volume','music',0,1,0.01,pct); row('Sound effects volume','sfx',0,1,0.01,pct); row('Voice volume','voice',0,1,0.01,pct); row('Speech speed','speed',0.6,1.5,0.05,x=>x.toFixed(2)+'×');
      const mute=el('input',{type:'checkbox',checked:S.mute?true:null,onchange:e=>{ S.mute=e.target.checked; MS.Audio.applyVolumes(); MS.Save.saveSettings(); }}); body.appendChild(el('div',{class:'setrow'},el('label',{text:'Mute all'}),mute));
      const lang=el('select',{onchange:e=>{ S.voiceLang=e.target.value; MS.Audio.pickVoices(); MS.Save.saveSettings(); }},el('option',{value:'hinglish',text:'Hinglish (default)'}),el('option',{value:'english',text:'English (browser voice)'})); lang.value=S.voiceLang; body.appendChild(el('div',{class:'setrow'},el('label',{text:'Voice language'}),lang));
      const sub=el('input',{type:'checkbox',checked:S.subtitles?true:null,onchange:e=>{ S.subtitles=e.target.checked; MS.Save.saveSettings(); }}); body.appendChild(el('div',{class:'setrow'},el('label',{text:'English subtitles'}),sub));
      const tr=el('select'); MS.Audio.tracks.forEach(t=>tr.appendChild(el('option',{value:t,text:'Music: '+t}))); const sf=el('select'); MS.Audio.sfxNames.forEach(t=>sf.appendChild(el('option',{value:t,text:'Sound: '+t})));
      body.appendChild(el('div',{class:'row',style:{marginTop:'12px'}},btn('🔊 Test audio',()=>{ MS.Audio.init(); MS.Audio.testAudio(); },'primary'),btn('🔁 Replay last voice line',()=>{ MS.Audio.init(); if(MS.Dialogue.cur) MS.Dialogue.replay(); else MS.UI.toast('No voice line to replay yet'); },'')));
      body.appendChild(el('div',{class:'row',style:{marginTop:'8px'}},tr,btn('Play music',()=>{ MS.Audio.init(); MS.Audio.playMusic(tr.value); },'small'),sf,btn('Play sound',()=>{ MS.Audio.init(); MS.Audio.sfx(sf.value); },'small'),btn('Stop music',()=>MS.Audio.stopMusic(),'small ghost')));
      const nv=window.speechSynthesis?(speechSynthesis.getVoices()||[]).length:0;
      body.appendChild(el('div',{class:'note',text:'Voice source: your browser’s built-in SpeechSynthesis ('+nv+' voices detected). No pre-recorded voice files are shipped; if you add files listed in js/voices.js they are used first. Hinglish quality depends on installed Hindi/Indian-English voices. Music and sound effects are generated live (Web Audio).'}));
    },{cls:'mid'});
  };
  M.gameSettings=function(){
    const S=MS.Save.settings;
    MS.UI.open('Game Settings',(body)=>{
      const chk=(label,key,fn)=>body.appendChild(el('div',{class:'setrow'},el('label',{text:label,style:{width:'320px'}}),el('input',{type:'checkbox',checked:S[key]?true:null,onchange:e=>{ S[key]=e.target.checked; MS.Save.saveSettings(); fn&&fn(e.target.checked); }})));
      chk('Practice mode: unlock every level, experiment, mission and exam','practice',on=>{ if(on&&MS.Save.data){ MS.DATA.tools.forEach(t=>{ if(!MS.Save.data.tools.includes(t.id)) MS.Save.data.tools.push(t.id); }); MS.UI.toast('Practice mode on — all tools collected'); } });
      chk('Show interaction hints','showHints');
      body.appendChild(el('div',{class:'row',style:{marginTop:'14px'}},
        btn('💾 Save now',()=>{ if(!MS.Save.data){ MS.UI.toast('No active game to save','bad'); return; } if(MS.Game.running){ MS.Save.data.room=MS.World.roomId; MS.Save.data.px=MS.Player.x; } MS.Save.save(); },'primary'),
        btn('🎮 Controls',()=>M.controls(),''),
        btn('🗑 Reset progress',()=>MS.UI.confirm('This permanently deletes your saved progress (settings are kept). Are you sure?',()=>{ MS.Save.reset(); MS.UI.toast('Progress reset','bad'); MS.Game.running=false; MS.Game.paused=true; document.getElementById('hud').classList.add('hidden'); MS.Dialogue.close(); M.menu(); },{danger:true,yes:'Delete progress',title:'Reset progress'}),'danger')));
      body.appendChild(el('div',{class:'note',text:'Auto-save runs every 20 seconds and after every achievement, experiment and mission. Progress is stored in this browser (LocalStorage).'}));
    },{cls:'narrow'});
  };
  M.controls=function(){
    MS.UI.open('Controls and Help',(body)=>{
      body.appendChild(el('table',{class:'t'},el('tr',{},['Action','Control'].map(h=>el('th',{text:h}))),[['Walk','A / D or ← / →'],['Run','Hold Shift'],['Walk to a spot or object','Click in the scene'],['Interact (talk, open, enter door)','E or Enter'],['Fast travel map','M'],['Toolkit','T'],['Pause menu / go back','P or Esc'],['Controls guide','H'],['Dialogue next','Enter / Space or Next button'],['Use a tool in the Machine Lab','Click tool, click component — or drag the tool onto the component']].map(r=>el('tr',{},r.map(c=>el('td',{text:c}))))));
      body.appendChild(el('div',{class:'safety',style:{marginTop:'10px'},text:'Safety and scope: this is an educational 2D simulation. All X-ray exposures, radiation measurements and repairs are simulated. Reference values are illustrative. Real work must follow manufacturer instructions, hospital protocols and AERB requirements, and only by authorised personnel.'}));
    },{cls:'mid'});
  };

  // boot
  window.addEventListener('DOMContentLoaded',()=>{
    MS.Save.loadSettings(); MS.Dialogue.init(); MS.World.init();
    MS.UI.open('Welcome',(body)=>{
      body.appendChild(el('div',{class:'menu',style:{background:'transparent'}},el('h1',{},'Mammography',el('small',{text:'BIOMEDICAL ENGINEER SIMULATOR'})),el('p',{text:'Click to begin. Audio starts after your first click (browser autoplay rules). Headphones recommended.'}),btn('▶ Click to start',()=>{ MS.Audio.init(); MS.Audio.sfx('startup'); MS.Audio.pickVoices(); M.menu(); },'primary big')));
    },{cls:'narrow',noBack:true});
    document.addEventListener('pointerdown',()=>MS.Audio.init(),{once:true});
    document.addEventListener('keydown',e=>{ if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return; if(e.key==='Escape'&&!MS.Game.running&&MS.UI.stack.length>1) MS.UI.back(); });
    // button click sound for HUD
    document.querySelectorAll('.hbtn').forEach(b=>b.onclick=()=>{ MS.Audio.sfx('click'); const a=b.dataset.act; ({map:()=>MS.Game.openMap(),missions:()=>MS.Game.openMissionBoard(),dashboard:()=>MS.Maint.openDashboard(),toolkit:()=>MS.Game.openToolkit(),audio:()=>M.audioSettings(),pause:()=>MS.Game.openPause()})[a](); });
  });
})();
