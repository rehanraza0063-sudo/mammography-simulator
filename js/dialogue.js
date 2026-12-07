/* Dialogue + narration system: voice, English subtitles, replay / next / skip */
window.MS = window.MS || {};
(function(){
  const D = { queue:[], idx:0, onDone:null, mode:null, who:null, talking:false, el:null, cur:null, emote:null };
  const $ = id => document.getElementById(id);
  D.init = function(){
    D.el = $('dlg'); D.portrait = $('dlgPortrait');
    $('dlgReplay').onclick = ()=>{ MS.Audio.sfx('click'); D.replay(); };
    $('dlgNext').onclick = ()=>{ MS.Audio.sfx('click'); D.next(); };
    $('dlgSkip').onclick = ()=>{ MS.Audio.sfx('back'); D.skip(); };
    $('dlgClose').onclick = ()=>{ MS.Audio.sfx('back'); D.close(); };
    window.addEventListener('keydown',e=>{ if(!D.active()) return; if(D.mode==='convo' && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); D.next(); } });
    (function loop(t){ if(D.active()) MS.Chars.drawPortrait(D.portrait, D.who, D.talking, t/1000, D.emote); requestAnimationFrame(loop); })(0);
  };
  D.active = ()=> D.el && !D.el.classList.contains('hidden');
  const spoken = (l)=> MS.Save.settings.voiceLang==='english' ? l.e : l.h;
  function show(l){
    D.cur = l; D.who = l.who; D.emote = l.react||null;
    const ch = MS.DATA.chars[l.who] || MS.DATA.chars.player; let name = ch.name;
    if(l.who==='player' && MS.Save.data) name = MS.Save.data.name;
    $('dlgName').textContent = name; $('dlgRole').textContent = ch.title;
    const sub = $('dlgText'); const on = MS.Save.settings.subtitles;
    sub.textContent = on ? l.e : '(Subtitles are off — enable them in Audio Settings)'; sub.classList.toggle('dim', !on);
    D.el.classList.remove('hidden');
    D.talking = true; $('dlgNext').classList.remove('pulse');
    MS.Audio.speak(spoken(l), l.who, { id:l.id, onend:()=>{ D.talking=false; if(D.mode==='convo') $('dlgNext').classList.add('pulse'); if(D.onSpeechEnd){ const f=D.onSpeechEnd; D.onSpeechEnd=null; f(); } } });
  }
  /* Conversation: lines [{who,h,e,id?,react?}] */
  D.say = function(lines, onDone){
    D.mode='convo'; D.queue = lines.slice(); D.idx=0; D.onDone=onDone||null;
    $('dlgNext').classList.remove('hidden'); $('dlgSkip').classList.remove('hidden'); $('dlgClose').classList.add('hidden');
    $('dlgNext').textContent = D.queue.length>1 ? 'Next ▶' : 'Close ✓';
    show(D.queue[0]);
  };
  D.next = function(){
    if(D.mode!=='convo') return;
    D.idx++;
    if(D.idx>=D.queue.length){ return D.finish(); }
    $('dlgNext').textContent = D.idx===D.queue.length-1 ? 'Close ✓' : 'Next ▶';
    show(D.queue[D.idx]);
  };
  D.skip = function(){ if(D.mode==='convo') D.finish(); };
  D.finish = function(){
    MS.Audio.stopSpeech(); D.talking=false; D.el.classList.add('hidden'); D.mode=null; const f=D.onDone; D.onDone=null; if(f) f();
  };
  /* Narration: one spoken explanation with subtitle, replay and close, shown while a panel is open */
  D.note = function(who, h, e, id){
    D.mode='note'; D.queue=[]; D.onDone=null;
    $('dlgNext').classList.add('hidden'); $('dlgSkip').classList.add('hidden'); $('dlgClose').classList.remove('hidden');
    show({who:who||'senior', h:h, e:e, id:id});
  };
  D.close = function(){ MS.Audio.stopSpeech(); D.talking=false; D.el.classList.add('hidden'); D.mode=null; };
  D.replay = function(){ if(D.cur) show(D.cur); };
  D.pick = function(arr){ return arr[Math.floor(Math.random()*arr.length)]; };
  D.react = function(good){ const l = D.pick(MS.DATA.dlg.react[good?'good':'bad']); D.note(good?'senior':'senior', l.h, l.e); D.emote = good?'good':'bad'; };
  MS.Dialogue = D;
})();
