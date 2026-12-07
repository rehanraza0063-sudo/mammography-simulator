/* Audio system: procedural music, SFX, machine sounds and character voices (SpeechSynthesis fallback). */
window.MS = window.MS || {};
(function(){
  let ctx=null, master, musicBus, sfxBus, voiceBus, noiseBuf;
  const A = { ready:false, currentTrack:null, ducked:false, speaking:false, lastVoiceSource:'none' };
  const S = () => MS.Save.settings;

  A.init = function(){
    if(ctx){ if(ctx.state==='suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
    ctx = new AC();
    master = ctx.createGain(); musicBus = ctx.createGain(); sfxBus = ctx.createGain(); voiceBus = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    musicBus.connect(master); sfxBus.connect(master); voiceBus.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    A.ready = true; A.applyVolumes();
    if(window.speechSynthesis){ speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = ()=>{ pickVoices(); }; }
  };
  A.applyVolumes = function(){
    if(!ctx) return; const s=S(); const m = s.mute?0:s.master;
    master.gain.setTargetAtTime(m,ctx.currentTime,0.03);
    musicBus.gain.setTargetAtTime(s.music*(A.ducked?0.25:1),ctx.currentTime,0.15);
    sfxBus.gain.setTargetAtTime(s.sfx,ctx.currentTime,0.03);
    voiceBus.gain.setTargetAtTime(s.voice,ctx.currentTime,0.03);
  };
  A.duck = function(on){ A.ducked=on; A.applyVolumes(); };

  /* ---------- primitives ---------- */
  function osc(type, f0, f1, t0, dur, vol, bus, dest){
    if(!ctx) return; const o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f0,t0); if(f1) o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t0+dur);
    g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(vol,t0+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g); g.connect(dest||bus||sfxBus); o.start(t0); o.stop(t0+dur+0.05); return {o,g};
  }
  function noise(t0, dur, vol, fType, f0, f1, q, dest){
    if(!ctx) return; const s=ctx.createBufferSource(); s.buffer=noiseBuf; s.loop=true;
    const f=ctx.createBiquadFilter(); f.type=fType||'lowpass'; f.frequency.setValueAtTime(f0||1000,t0); if(f1) f.frequency.exponentialRampToValueAtTime(f1,t0+dur); f.Q.value=q||1;
    const g=ctx.createGain(); g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(vol,t0+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    s.connect(f); f.connect(g); g.connect(dest||sfxBus); s.start(t0,Math.random()); s.stop(t0+dur+0.05);
  }
  const N = n => 440*Math.pow(2,(n-69)/12);

  /* ---------- sound effects ---------- */
  const SFX = {
    click(t){ osc('square',900,500,t,0.05,0.12); },
    hover(t){ osc('sine',1200,1300,t,0.03,0.04); },
    back(t){ osc('triangle',500,300,t,0.09,0.15); },
    key(t){ noise(t,0.03,0.2,'highpass',2500,3500); osc('square',1800,900,t,0.02,0.04); },
    type(t){ noise(t,0.025,0.25,'highpass',3000,5000); },
    walk(t){ noise(t,0.07,0.28,'lowpass',500,200); osc('sine',90,60,t,0.07,0.1); },
    run(t){ noise(t,0.05,0.35,'lowpass',700,250); osc('sine',110,60,t,0.05,0.12); },
    doorOpen(t){ noise(t,0.35,0.15,'bandpass',300,900,2); osc('sawtooth',160,110,t,0.3,0.05); osc('sine',700,500,t+0.3,0.1,0.1); },
    doorClose(t){ osc('sine',200,70,t,0.15,0.4); noise(t,0.1,0.3,'lowpass',800,200); },
    pickup(t){ osc('triangle',500,900,t,0.1,0.18); osc('triangle',900,1200,t+0.08,0.1,0.15); },
    drop(t){ osc('triangle',400,150,t,0.15,0.25); noise(t,0.08,0.2,'lowpass',600,200); },
    place(t){ osc('sine',300,200,t,0.1,0.25); noise(t,0.05,0.2,'lowpass',900,300); },
    interact(t){ osc('sine',600,800,t,0.08,0.15); osc('sine',800,1000,t+0.07,0.08,0.12); },
    startup(t){ noise(t,1.4,0.15,'lowpass',200,1500); osc('sawtooth',60,180,t,1.4,0.1); [0,0.3,0.6].forEach((d,i)=>osc('sine',N(72+i*4),null,t+1.1+d,0.2,0.15)); },
    shutdown(t){ osc('sawtooth',180,40,t,1.4,0.1); [0,0.25,0.5].forEach((d,i)=>osc('sine',N(76-i*4),null,t+d,0.2,0.15)); noise(t,1.2,0.1,'lowpass',1200,100); },
    motor(t){ osc('sawtooth',70,75,t,0.6,0.07); osc('square',140,150,t,0.6,0.025); noise(t,0.6,0.05,'bandpass',400,500,3); },
    paddle(t){ osc('sawtooth',90,70,t,0.9,0.07); noise(t,0.9,0.08,'bandpass',600,300,4); },
    carm(t){ osc('sawtooth',55,80,t,1.0,0.07); osc('triangle',110,160,t,1.0,0.04); noise(t,1.0,0.07,'bandpass',300,600,3); },
    detector(t){ for(let i=0;i<8;i++) osc('square',2000+Math.random()*2000,null,t+i*0.07,0.03,0.03); },
    exposureWarn(t){ for(let i=0;i<3;i++) osc('square',1200,null,t+i*0.2,0.12,0.12); },
    acquire(t){ noise(t,1.2,0.12,'highpass',2000,6000); osc('sine',300,3000,t,1.2,0.05); },
    processing(t){ for(let i=0;i<10;i++) osc('square',600+Math.random()*900,null,t+i*0.09,0.05,0.04); },
    warn(t){ osc('square',880,null,t,0.15,0.15); osc('square',880,null,t+0.25,0.15,0.15); },
    error(t){ for(let i=0;i<4;i++){ osc('sawtooth',500,300,t+i*0.25,0.22,0.17); } },
    estop(t){ osc('square',1000,null,t,0.5,0.18); noise(t,0.2,0.4,'lowpass',2000,200); osc('sine',90,40,t,0.4,0.4); },
    multimeter(t){ osc('square',2400,null,t,0.05,0.07); osc('square',2400,null,t+0.1,0.05,0.07); },
    tool(t){ osc('triangle',700,1000,t,0.07,0.15); },
    measure(t){ osc('sine',N(79),null,t,0.12,0.17); osc('sine',N(84),null,t+0.12,0.2,0.17); },
    success(t){ [72,76,79,84].forEach((n,i)=>osc('triangle',N(n),null,t+i*0.1,0.25,0.18)); },
    failure(t){ [67,62,57].forEach((n,i)=>osc('sawtooth',N(n),null,t+i*0.16,0.28,0.12)); },
    calibrate(t){ for(let i=0;i<6;i++) osc('sine',500+i*120,null,t+i*0.08,0.09,0.1); },
    inspect(t){ osc('sine',900,1100,t,0.08,0.1); osc('sine',1100,900,t+0.1,0.08,0.1); },
    report(t){ for(let i=0;i<6;i++){ noise(t+i*0.1,0.06,0.18,'bandpass',1500,2500,2); } osc('sine',N(84),null,t+0.7,0.2,0.12); },
    achievement(t){ [72,76,79,84,88,91].forEach((n,i)=>osc('triangle',N(n),null,t+i*0.09,0.4,0.16)); noise(t+0.5,0.6,0.07,'highpass',5000,8000); },
    levelup(t){ [67,72,76,79,84,88].forEach((n,i)=>{ osc('square',N(n),null,t+i*0.12,0.3,0.08); osc('triangle',N(n-12),null,t+i*0.12,0.3,0.12); }); },
    voiceBlip(t){ osc('sine',500+Math.random()*300,null,t,0.04,0.04); }
  };
  A.sfx = function(name){ if(!A.ready) return; const f=SFX[name]; if(f) f(ctx.currentTime+0.005); };
  A.sfxNames = Object.keys(SFX);

  /* ---------- background music (procedural sequencer) ---------- */
  const TRACKS = {
    menu:{bpm:84, root:57, scale:[0,2,3,7,9], prog:[0,5,3,7], lead:'sine', pad:'triangle', arp:true, mood:0.9},
    hospital:{bpm:76, root:60, scale:[0,2,4,7,9], prog:[0,9,5,7], lead:'sine', pad:'sine', arp:false, mood:0.7},
    lab:{bpm:92, root:62, scale:[0,3,5,7,10], prog:[0,3,5,2], lead:'triangle', pad:'sine', arp:true, mood:0.7},
    experiment:{bpm:100, root:64, scale:[0,2,4,7,9], prog:[0,7,9,5], lead:'triangle', pad:'triangle', arp:true, mood:0.8},
    workshop:{bpm:108, root:55, scale:[0,3,5,7,10], prog:[0,0,5,7], lead:'square', pad:'triangle', arp:true, mood:0.45, beat:true},
    trouble:{bpm:116, root:52, scale:[0,1,3,7,8], prog:[0,0,8,7], lead:'sawtooth', pad:'triangle', arp:true, mood:0.5, beat:true},
    exam:{bpm:124, root:57, scale:[0,2,3,5,7,10], prog:[0,3,5,7], lead:'square', pad:'sawtooth', arp:true, mood:0.45, beat:true},
    complete:{bpm:110, root:60, scale:[0,2,4,7,9], prog:[0,5,7,0], lead:'triangle', pad:'sine', arp:true, mood:0.9, short:true},
    achievement:{bpm:120, root:64, scale:[0,4,7,9,12], prog:[0,7,0,5], lead:'triangle', pad:'sine', arp:true, mood:1, short:true}
  };
  A.tracks = Object.keys(TRACKS);
  function startTrack(name){
    const T = TRACKS[name]; if(!T||!ctx) return null;
    const bus = ctx.createGain(); bus.gain.value=0.0001; bus.connect(musicBus);
    const inst = {name, bus, stopped:false, timer:null, step:0, next:ctx.currentTime+0.1};
    const beat = 60/T.bpm/2; // eighth notes
    function chordNotes(deg){ const sc=T.scale; return [0,2,4].map(i=>T.root+sc[(deg+i)%sc.length]+12*Math.floor((deg+i)/sc.length)); }
    function schedule(){
      if(inst.stopped) return;
      while(inst.next < ctx.currentTime+0.4){
        const t=inst.next, s=inst.step, bar=Math.floor(s/8)%T.prog.length, pos=s%8;
        const deg = T.prog[bar]%T.scale.length;
        if(pos===0){ chordNotes(deg).forEach(n=>osc(T.pad,N(n-12),null,t,beat*7.5,0.05*T.mood,null,bus)); }
        if(T.arp && pos%2===0){ const cn=chordNotes(deg); const n=cn[(pos/2)%3]+12; osc(T.lead,N(n),null,t,beat*1.6,0.045*T.mood,null,bus); }
        if(!T.arp && (pos===0||pos===4)){ const n=T.root+12+T.scale[(deg+Math.floor(Math.random()*3))%T.scale.length]; osc(T.lead,N(n),null,t,beat*3,0.05*T.mood,null,bus); }
        if(pos===3||pos===7){ if(Math.random()<0.5){ const n=T.root+12+T.scale[Math.floor(Math.random()*T.scale.length)]; osc('sine',N(n+12),null,t,beat*1.4,0.03*T.mood,null,bus); } }
        if(T.beat){ if(pos%4===0){ osc('sine',120,40,t,0.14,0.14*T.mood,null,bus); } if(pos%4===2){ noise(t,0.05,0.07*T.mood,'highpass',6000,8000,1,bus); } if(pos%2===1){ noise(t,0.02,0.03*T.mood,'highpass',8000,9000,1,bus); } }
        inst.step++; inst.next += beat;
      }
      inst.timer = setTimeout(schedule, 120);
    }
    schedule();
    bus.gain.setTargetAtTime(1,ctx.currentTime,0.6);
    return inst;
  }
  A.playMusic = function(name, opts){
    if(!A.ready) { A.pending = name; return; }
    if(A.currentTrack && A.currentTrack.name===name) return;
    const old = A.currentTrack;
    if(old){ old.stopped=true; clearTimeout(old.timer); old.bus.gain.setTargetAtTime(0.0001,ctx.currentTime,0.4); setTimeout(()=>{ try{old.bus.disconnect();}catch(e){} },2500); }
    A.currentTrack = startTrack(name);
    if(A.currentTrack && TRACKS[name].short){ const me=A.currentTrack; setTimeout(()=>{ if(A.currentTrack===me && A.returnTo) A.playMusic(A.returnTo); }, 9000); }
  };
  A.stopMusic = function(){ if(A.currentTrack){ const o=A.currentTrack; o.stopped=true; clearTimeout(o.timer); o.bus.gain.setTargetAtTime(0.0001,ctx.currentTime,0.3); A.currentTrack=null; } };
  A.jingle = function(name){ // temporary track with return
    if(!A.ready) return; const back = A.currentTrack ? A.currentTrack.name : null;
    A.returnTo = (back && !TRACKS[back].short) ? back : A.returnTo; A.playMusic(name);
  };

  /* ---------- character voices ---------- */
  let voices=[], assigned={};
  const CHAR = {
    senior:{pitch:0.8, rate:0.93, gender:'m', label:'Senior Biomedical Engineer'},
    physicist:{pitch:1.1, rate:0.98, gender:'f', label:'Medical Physicist'},
    radiographer:{pitch:1.3, rate:1.04, gender:'f2', label:'Senior Radiographer'},
    player:{pitch:1.0, rate:1.02, gender:'m2', label:'Player'},
    narrator:{pitch:1.0, rate:1, gender:'m', label:'Narrator'}
  };
  A.CHAR = CHAR;
  function pickVoices(){
    if(!window.speechSynthesis) return;
    voices = speechSynthesis.getVoices() || [];
    const lang = S().voiceLang==='english' ? ['en-IN','en-GB','en-US','en'] : ['hi-IN','en-IN','hi','en-GB','en-US','en'];
    let pool = [];
    lang.forEach(l=>{ voices.forEach(v=>{ if(v.lang && v.lang.toLowerCase().startsWith(l.toLowerCase()) && !pool.includes(v)) pool.push(v); }); });
    if(!pool.length) pool = voices.slice();
    const isF = v=>/female|zira|heera|kalpana|samantha|susan|hazel|swara|neerja|google हिन्दी|lekha|veena|karen|moira|tessa/i.test(v.name);
    const isM = v=>/male|ravi|hemant|prabhat|david|mark|george|rishi|daniel|alex|fred|aaryan/i.test(v.name) && !/female/i.test(v.name);
    const f = pool.filter(isF), m = pool.filter(isM);
    assigned = {
      senior: m[0]||pool[0], physicist: f[0]||pool[0], radiographer: f[1]||f[0]||pool[Math.min(1,pool.length-1)]||pool[0],
      player: m[1]||m[0]||pool[Math.min(2,pool.length-1)]||pool[0], narrator: m[0]||pool[0]
    };
  }
  A.pickVoices = pickVoices;
  let speakToken = 0, curUtts=[], audioEl=null;
  A.stopSpeech = function(){
    speakToken++; if(window.speechSynthesis){ try{ speechSynthesis.cancel(); }catch(e){} }
    if(audioEl){ try{ audioEl.pause(); }catch(e){} audioEl=null; }
    A.speaking=false; A.duck(false);
  };
  function splitText(t){ const parts = t.match(/[^.!?;]+[.!?;]?/g) || [t]; const out=[]; let cur=''; parts.forEach(p=>{ if((cur+p).length>150){ if(cur) out.push(cur.trim()); cur=p; } else cur+=p; }); if(cur.trim()) out.push(cur.trim()); return out; }
  /* speak(text, who, {id, onend, lang}) — recorded file first (if listed in MS.VOICE_FILES), then SpeechSynthesis. */
  A.speak = function(text, who, o){
    o = o||{}; A.stopSpeech(); const my = speakToken; const onend = ()=>{ if(my!==speakToken) return; A.speaking=false; A.duck(false); if(o.onend) o.onend(); };
    if(!text){ if(o.onend) setTimeout(o.onend,0); return; }
    const settings = S();
    if(settings.mute || settings.voice<=0.01){ // no sound but keep timing
      A.lastVoiceSource='muted'; A.speaking=true; setTimeout(onend, Math.min(6000, 600 + text.length*45)); return; }
    const lang = settings.voiceLang;
    const files = (MS.VOICE_FILES||{});
    const key = o.id && files[lang] && files[lang].indexOf(o.id)>=0 ? o.id : null;
    A.speaking=true; A.duck(true);
    if(key){
      audioEl = new Audio('assets/audio/voices/'+lang+'/'+key+'.mp3'); audioEl.volume = Math.min(1,settings.voice*(settings.mute?0:settings.master));
      audioEl.playbackRate = settings.speed; A.lastVoiceSource='recorded';
      audioEl.onended = onend; audioEl.onerror = ()=>{ audioEl=null; ttsSpeak(text,who,my,onend); };
      audioEl.play().catch(()=>{ audioEl=null; ttsSpeak(text,who,my,onend); }); return;
    }
    ttsSpeak(text, who, my, onend);
  };
  function ttsSpeak(text, who, my, onend){
    if(my!==speakToken) return;
    const settings=S();
    if(!window.speechSynthesis){ A.lastVoiceSource='none'; setTimeout(onend, Math.min(7000, 800+text.length*50)); return; }
    if(!voices.length) pickVoices();
    A.lastVoiceSource='tts';
    const c = CHAR[who]||CHAR.narrator; let chunks = splitText(text), i=0;
    const vol = Math.min(1, settings.voice*settings.master);
    let guard = setTimeout(()=>{ if(my===speakToken) onend(); }, Math.min(30000, 3000+text.length*110/ settings.speed)); // safety if browser never fires onend
    const next = ()=>{
      if(my!==speakToken){ clearTimeout(guard); return; }
      if(i>=chunks.length){ clearTimeout(guard); onend(); return; }
      const u = new SpeechSynthesisUtterance(chunks[i++]);
      const v = assigned[who]||assigned.narrator; if(v){ u.voice=v; u.lang=v.lang; } else u.lang = settings.voiceLang==='english'?'en-IN':'hi-IN';
      u.pitch = c.pitch; u.rate = Math.max(0.5, Math.min(2, c.rate*settings.speed)); u.volume = vol;
      u.onend = next; u.onerror = next; curUtts.push(u); speechSynthesis.speak(u);
    };
    next();
  }
  A.testAudio = function(){ A.init(); A.sfx('success'); setTimeout(()=>A.sfx('measure'),400);
    setTimeout(()=>A.speak(MS.Save.settings.voiceLang==='english'?'Audio test. This is the English voice test. If you can hear this, the voice system is working.':'Audio test. Yeh Hinglish voice ka test hai. Agar aap yeh sun rahe ho, toh voice system sahi kaam kar raha hai.','senior'),700); };
  MS.Audio = A;
})();
