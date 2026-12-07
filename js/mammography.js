/* Mammography machine: SVG model, operation animations, tool use, simulated image helpers */
window.MS = window.MS || {};
(function(){
  const el = (...a)=>MS.UI.el(...a);
  const G = () => MS.Game;

  /* ===================== seeded image helpers (shared with experiments) ===================== */
  function rng(seed){ let a=seed>>>0; return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function gauss(r){ let u=0,v=0; while(!u)u=r(); while(!v)v=r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
  MS.Img = { rng, gauss };
  /* Phantom structures. q in 0..1 is image quality; each structure has a visibility threshold. */
  MS.Img.structures = function(W,H){
    const s=[]; const px=W*0.12, pw=W*0.76, py=H*0.14, ph=H*0.72;
    // 6 fibres (left column), thickness decreasing
    for(let i=0;i<6;i++) s.push({type:'fibre', idx:i+1, x:px+pw*0.12, y:py+ph*(0.12+i*0.14), len:pw*0.2, w:5-i*0.7, thr:0.35+i*0.1, label:'Fibre '+(i+1)});
    // 5 speck groups (middle column)
    for(let i=0;i<5;i++) s.push({type:'speck', idx:i+1, x:px+pw*0.5, y:py+ph*(0.16+i*0.17), r:5.5-i*0.9, thr:0.35+i*0.12, label:'Speck group '+(i+1)});
    // 5 masses (right column), decreasing contrast
    for(let i=0;i<5;i++) s.push({type:'mass', idx:i+1, x:px+pw*0.82, y:py+ph*(0.16+i*0.17), r:20-i*3, thr:0.3+i*0.12, label:'Mass '+(i+1)});
    return s;
  };
  /* draws phantom image onto canvas; returns structure list with .visible */
  MS.Img.phantom = function(cv, q, seed, opts){
    opts=opts||{}; const c=cv.getContext('2d'), W=cv.width, H=cv.height, r=rng(seed||7);
    const noiseAmp = (opts.noise!=null?opts.noise:(1-q)*34+5);
    c.fillStyle='#222'; c.fillRect(0,0,W,H);
    const px=W*0.12, pw=W*0.76, py=H*0.14, ph=H*0.72;
    c.fillStyle='#8a8a8a'; c.fillRect(px,py,pw,ph); // phantom body
    const st = MS.Img.structures(W,H); const blur = opts.blur||0;
    st.forEach(o=>{ o.visible = q>=o.thr; const contrast = o.visible? 1 : 0.12;
      c.save(); c.globalAlpha=contrast; c.fillStyle='#d8d8d8'; c.strokeStyle='#e5e5e5';
      if(o.type==='fibre'){ c.lineWidth=Math.max(1,o.w*(1-blur*0.3)); c.beginPath(); c.moveTo(o.x,o.y); c.lineTo(o.x+o.len,o.y+3); c.stroke(); }
      if(o.type==='speck'){ for(let k=0;k<6;k++){ const a=k*1.05,rr=o.r*1.8; c.beginPath(); c.arc(o.x+Math.cos(a)*rr, o.y+Math.sin(a)*rr, Math.max(1,o.r*0.45),0,7); c.fill(); } c.beginPath(); c.arc(o.x,o.y,Math.max(1,o.r*0.45),0,7); c.fill(); }
      if(o.type==='mass'){ c.fillStyle='rgba(220,220,220,0.9)'; c.beginPath(); c.arc(o.x,o.y,o.r,0,7); c.fill(); }
      c.restore(); });
    // noise
    const img = c.getImageData(0,0,W,H), d=img.data;
    for(let i=0;i<d.length;i+=4){ const n=gauss(r)*noiseAmp; d[i]+=n; d[i+1]+=n; d[i+2]+=n; }
    c.putImageData(img,0,0);
    return st;
  };
  MS.Img.flat = function(cv, o){ // flat-field image with optional defects
    o=o||{}; const c=cv.getContext('2d'), W=cv.width, H=cv.height, r=rng(o.seed||3); const img=c.createImageData(W,H), d=img.data;
    for(let y=0;y<H;y++) for(let x=0;x<W;x++){ let v=150+gauss(r)*(o.noise||5);
      v += 8*Math.sin(x/W*3.14)*0; // keep flat
      if(o.hot) o.hot.forEach(h=>{ const dd=Math.hypot(x-h.x,y-h.y); if(dd<h.r) v+=h.amp*(1-dd/h.r); });
      if(o.lines) o.lines.forEach(l=>{ if(l.v && Math.abs(x-l.p)<l.w) v+=l.amp; if(!l.v && Math.abs(y-l.p)<l.w) v+=l.amp; });
      if(o.dead) o.dead.forEach(p=>{ if(Math.abs(x-p.x)<2&&Math.abs(y-p.y)<2) v=20; });
      if(o.grad) v += o.grad*(x/W-0.5);
      const i=(y*W+x)*4; d[i]=d[i+1]=d[i+2]=Math.max(0,Math.min(255,v)); d[i+3]=255; }
    c.putImageData(img,0,0);
  };

  /* ===================== machine state ===================== */
  const M = MS.Machine = { on:false, busy:false, angle:0, paddle:0, phantom:false, compressed:false, force:0, forceSet:120, kVp:28, mAs:null,
    estop:false, lastExposure:null, lastImage:null, selComp:null, armed:null, numbers:true, log:[], tab:'info', dom:{} };
  function condDefault(){ return {cooling:'Fair', paddle:'Fair'}; }
  M.cond = function(id){ const d=MS.Save.data; if(!d.cond) d.cond=condDefault(); return d.cond[id]||'Good'; };

  /* ===================== SVG ===================== */
  const badge = (id,x,y)=>{ const c=MS.DATA.components.find(k=>k.id===id); return `<g class="badge-n" pointer-events="none"><circle cx="${x}" cy="${y}" r="9" fill="#1d4ed8" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${c.n}</text></g>`; };
  M.svg = function(opts){
    opts=opts||{};
    return `<svg viewBox="0 0 720 560" xmlns="http://www.w3.org/2000/svg" id="mSvg">
<defs>
 <linearGradient id="gMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f8fafc"/><stop offset=".6" stop-color="#e2e8f0"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
 <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
 <linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bae6fd" stop-opacity=".55"/><stop offset="1" stop-color="#e0f2fe" stop-opacity=".3"/></linearGradient>
 <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eff6ff"/><stop offset="1" stop-color="#dbeafe"/></linearGradient>
</defs>
${opts.bare?'':`<rect width="720" height="500" fill="url(#gWall)"/><rect y="500" width="720" height="60" fill="#cbd5e1"/><rect y="498" width="720" height="4" fill="#94a3b8"/>
<text x="360" y="30" text-anchor="middle" font-size="13" fill="#64748b">Digital Mammography System — side view (educational illustration)</text>`}
<g id="shield"><rect x="430" y="240" width="20" height="260" fill="url(#gGlass)" stroke="#64748b"/><rect x="430" y="240" width="20" height="8" fill="#475569"/><text x="440" y="270" font-size="8" fill="#475569" transform="rotate(90 440 270)">LEAD GLASS</text></g>
<!-- Gantry -->
<g class="comp" data-c="gantry">
 <rect x="40" y="486" width="150" height="16" rx="6" fill="#94a3b8"/><rect x="50" y="470" width="130" height="22" rx="8" fill="url(#gMetal)" stroke="#94a3b8"/>
 <rect x="62" y="130" width="96" height="350" rx="24" fill="url(#gMetal)" stroke="#94a3b8" stroke-width="1.5"/>
 <rect x="150" y="268" width="44" height="64" rx="8" fill="#cbd5e1" stroke="#94a3b8"/>
 ${badge('gantry',80,148)}
</g>
<!-- Control panel -->
<g class="comp" data-c="panel">
 <rect x="72" y="160" width="76" height="84" rx="8" fill="#1e293b" stroke="#0f172a"/>
 <rect x="77" y="165" width="66" height="44" rx="4" fill="#020617" id="panelScreen"/>
 <g id="panelText" font-family="Consolas,monospace" font-size="7.5" fill="#4ade80"></g>
 <circle cx="86" cy="222" r="4" id="ledPwr" fill="#475569"/><circle cx="100" cy="222" r="4" id="ledRdy" fill="#475569"/><circle cx="114" cy="222" r="4" id="ledXr" fill="#475569"/><circle cx="128" cy="222" r="4" id="ledErr" fill="#475569"/>
 <rect x="80" y="231" width="12" height="6" rx="2" fill="#64748b"/><rect x="96" y="231" width="12" height="6" rx="2" fill="#64748b"/><rect x="112" y="231" width="12" height="6" rx="2" fill="#64748b"/><rect x="128" y="231" width="12" height="6" rx="2" fill="#64748b"/>
 ${badge('panel',156,162)}
</g>
<!-- E-stop -->
<g class="comp" data-c="estop"><circle cx="110" cy="268" r="17" fill="#fbbf24" stroke="#92400e"/><circle id="estopBtn" cx="110" cy="268" r="12" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>${badge('estop',132,252)}</g>
<!-- Positioning controls -->
<g class="comp" data-c="posctrl">
 <circle cx="104" cy="330" r="20" fill="#475569" stroke="#1e293b" stroke-width="2"/><g id="handwheel"><line x1="104" y1="312" x2="104" y2="348" stroke="#cbd5e1" stroke-width="3"/><line x1="86" y1="330" x2="122" y2="330" stroke="#cbd5e1" stroke-width="3"/><circle cx="104" cy="330" r="5" fill="#e2e8f0"/></g>
 <rect x="78" y="364" width="24" height="16" rx="4" fill="#2563eb"/><text x="90" y="376" text-anchor="middle" font-size="10" fill="#fff">▲</text>
 <rect x="108" y="364" width="24" height="16" rx="4" fill="#2563eb"/><text x="120" y="376" text-anchor="middle" font-size="10" fill="#fff">▼</text>
 ${badge('posctrl',138,320)}
</g>
<!-- Cooling -->
<g class="comp" data-c="cooling">
 <rect x="74" y="400" width="72" height="60" rx="8" fill="#e2e8f0" stroke="#94a3b8"/>
 ${[0,1,2,3,4,5].map(i=>`<rect x="78" y="${405+i*8}" width="64" height="3" rx="1.5" fill="#94a3b8"/>`).join('')}
 <circle cx="110" cy="432" r="15" fill="#f8fafc" stroke="#64748b"/><g id="fan"><path d="M110 432 L110 419 A13 13 0 0 1 121 425 Z M110 432 L123 432 A13 13 0 0 1 117 443 Z M110 432 L110 445 A13 13 0 0 1 99 439 Z M110 432 L97 432 A13 13 0 0 1 103 421 Z" fill="#94a3b8"/></g>
 ${badge('cooling',150,408)}
</g>
<!-- Electrical connections -->
<g class="comp" data-c="electrical">
 <path d="M70 492 C 40 492 30 470 14 468" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="4" y="458" width="14" height="20" rx="3" fill="#475569"/><circle cx="11" cy="465" r="2" fill="#fde047"/>
 <path d="M158 175 C 190 160 200 110 224 118" stroke="#7f1d1d" stroke-width="5" fill="none" stroke-linecap="round"/>
 <rect x="52" y="478" width="22" height="14" rx="3" fill="#334155"/>
 ${badge('electrical',30,446)}
</g>
<!-- C-arm rotating group -->
<g id="carmGrp" transform="rotate(0 190 300)">
 <g class="comp" data-c="carm"><rect x="186" y="96" width="26" height="356" rx="12" fill="url(#gMetal)" stroke="#94a3b8" stroke-width="1.5"/><circle cx="190" cy="300" r="16" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>${badge('carm',199,300)}</g>
 <!-- tube head + tube -->
 <g id="tubeHeadGrp">
  <g class="comp" data-c="tubehead"><rect x="212" y="92" width="118" height="98" rx="18" fill="url(#gMetal)" stroke="#94a3b8" stroke-width="1.5"/><rect x="212" y="170" width="118" height="10" fill="url(#gBlue)"/>${badge('tubehead',320,106)}</g>
  <g class="comp" data-c="tube"><circle cx="268" cy="136" r="26" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/><rect x="254" y="126" width="30" height="20" rx="4" fill="#fcd34d" stroke="#92400e" id="tubeGlow"/><path d="M290 126 l14 -8 l0 36 l-14 -8 z" fill="#94a3b8"/>${badge('tube',250,118)}</g>
 </g>
 <g class="comp" data-c="collimator"><path d="M236 190 L314 190 L296 216 L254 216 Z" fill="#475569" stroke="#1e293b"/><rect x="258" y="214" width="34" height="4" fill="#fde047" id="lightField" opacity=".0"/>${badge('collimator',326,204)}</g>
 <!-- beam -->
 <polygon id="beam" points="275,218 215,366 365,366" fill="rgba(250,204,21,.38)" opacity="0"/>
 <!-- detector housing -->
 <g class="comp" data-c="dethousing"><rect x="186" y="384" width="218" height="64" rx="14" fill="url(#gMetal)" stroke="#94a3b8" stroke-width="1.5"/>${badge('dethousing',392,438)}</g>
 <g class="comp" data-c="detector"><rect x="204" y="392" width="176" height="16" rx="3" fill="#0f172a" stroke="#38bdf8" id="detRect"/>${Array.from({length:14},(_,i)=>`<line x1="${214+i*12}" y1="394" x2="${214+i*12}" y2="406" stroke="#1e3a8a"/>`).join('')}${badge('detector',360,419)}</g>
 <g class="comp" data-c="aec"><rect x="210" y="412" width="36" height="12" rx="3" fill="#4ade80" stroke="#166534"/>${badge('aec',258,418)}</g>
 <!-- platform -->
 <g class="comp" data-c="platform"><rect x="196" y="366" width="206" height="16" rx="5" fill="#334155" stroke="#0f172a"/><rect x="196" y="366" width="206" height="4" fill="#64748b"/>${badge('platform',412,374)}</g>
 <!-- phantom -->
 <g id="phantomGrp" opacity="0"><rect x="244" y="315.6" width="116" height="50.4" rx="4" fill="#fde68a" stroke="#b45309"/><circle cx="270" cy="340" r="4" fill="#b45309"/><circle cx="300" cy="345" r="6" fill="#fbbf24" stroke="#b45309"/><circle cx="330" cy="338" r="3" fill="#b45309"/><text x="302" y="360" text-anchor="middle" font-size="8" fill="#78350f">PHANTOM</text></g>
 <!-- compression paddle -->
 <g id="paddleGrp" transform="translate(0,0)"><g class="comp" data-c="paddle"><rect x="212" y="224" width="22" height="34" rx="4" fill="#475569"/><rect x="234" y="236" width="168" height="8" rx="2" fill="#7dd3fc" fill-opacity=".7" stroke="#0369a1"/><rect x="234" y="236" width="6" height="44" fill="#7dd3fc" fill-opacity=".7" stroke="#0369a1"/>${badge('paddle',414,240)}</g></g>
</g>
<!-- Workstation / console -->
<g><rect x="468" y="454" width="240" height="12" rx="3" fill="#94a3b8"/><rect x="480" y="466" width="8" height="34" fill="#94a3b8"/><rect x="690" y="466" width="8" height="34" fill="#94a3b8"/></g>
<g class="comp" data-c="workstation"><rect x="498" y="318" width="176" height="116" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="2"/><rect x="506" y="326" width="160" height="100" rx="3" fill="#020617" id="wsScreen"/>
 <g id="wsContent"><text x="586" y="378" text-anchor="middle" font-size="11" fill="#38bdf8" font-family="Consolas,monospace">WORKSTATION READY</text></g>
 <rect x="578" y="434" width="16" height="20" fill="#475569"/><rect x="514" y="446" width="84" height="8" rx="2" fill="#cbd5e1"/><rect x="650" y="462" width="40" height="38" rx="4" fill="#64748b"/>${badge('workstation',684,314)}</g>
<g class="comp" data-c="expswitch"><rect x="604" y="440" width="38" height="14" rx="4" fill="#475569"/><circle cx="623" cy="440" r="8" fill="#ef4444" stroke="#7f1d1d" id="expBtn"/><path d="M604 448 C 560 470 520 440 500 460" stroke="#111" stroke-width="2" fill="none"/>${badge('expswitch',648,434)}</g>
<g id="xrayWarn" opacity="0"><rect x="300" y="44" width="150" height="26" rx="6" fill="#facc15" stroke="#854d0e"/><text x="375" y="62" text-anchor="middle" font-size="12" font-weight="700" fill="#713f12">☢ X-RAY ON (SIMULATED)</text></g>
</svg>`;
  };

  /* ===================== animation helpers ===================== */
  function tween(from,to,ms,fn,done){ const t0=performance.now(); (function f(t){ const k=Math.min(1,(t-t0)/ms); const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; fn(from+(to-from)*e); if(k<1) requestAnimationFrame(f); else done&&done(); })(t0); }
  const $s = id => document.getElementById(id);
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  M.updatePanel = function(){
    const g=$s('panelText'); if(!g) return;
    const lines = !M.on ? [] : M.estop ? ['** E-STOP **','LATCHED'] :
      ['kV '+M.kVp+'  Rh/Rh','mAs '+(M.mAs?M.mAs.toFixed(0):'--'),'F '+M.force.toFixed(0)+' N','T '+(M.compressed?thickness().toFixed(1):'--')+' cm','ANG '+M.angle.toFixed(0)+'°'];
    g.innerHTML = lines.map((l,i)=>`<text x="80" y="${176+i*8}">${l}</text>`).join('');
    const led=(id,c)=>{ const e=$s(id); if(e) e.setAttribute('fill',c); };
    led('ledPwr', M.on?'#22c55e':'#475569'); led('ledRdy', M.on&&!M.estop&&M.compressed&&M.phantom?'#3b82f6':'#475569');
    led('ledXr', M.busy&&M.exposing?'#facc15':'#475569'); led('ledErr', M.estop?'#ef4444':'#475569');
    const eb=$s('estopBtn'); if(eb) eb.setAttribute('r', M.estop?9:12);
    const dom=M.dom; if(dom.status) dom.status();
  };
  const thickness = ()=> Math.max(0,(122-M.paddle)/12);
  let fanAng=0, fanRaf=null;
  function fanLoop(){ const f=$s('fan'); if(!f){ fanRaf=null; return; } fanAng+= M.on&&!M.estop?14:0; f.setAttribute('transform',`rotate(${fanAng} 110 432)`); fanRaf=requestAnimationFrame(fanLoop); }
  M.mount = function(svgHost){
    svgHost.innerHTML = M.svg();
    const svg=svgHost.firstElementChild;
    svg.querySelectorAll('.badge-n').forEach(b=>b.style.display=M.numbers?'':'none');
    M.applyState(); if(!fanRaf) fanLoop();
    return svg;
  };
  M.applyState = function(){
    const cg=$s('carmGrp'); if(!cg) return; cg.setAttribute('transform',`rotate(${M.angle} 190 300)`);
    $s('paddleGrp').setAttribute('transform',`translate(0,${M.paddle})`);
    $s('phantomGrp').setAttribute('opacity', M.phantom?1:0);
    M.updatePanel(); M.drawWs();
  };
  M.drawWs = function(){
    const g=$s('wsContent'); if(!g) return;
    if(!M.on){ g.innerHTML='<text x="586" y="378" text-anchor="middle" font-size="11" fill="#475569" font-family="Consolas,monospace">OFF</text>'; return; }
    if(M.lastImage){ g.innerHTML=`<image href="${M.lastImage}" x="514" y="332" width="144" height="88" preserveAspectRatio="xMidYMid slice"/><text x="520" y="344" font-size="7" fill="#4ade80" font-family="Consolas,monospace">PHANTOM-01  SIMULATED</text>`; }
    else g.innerHTML='<text x="586" y="372" text-anchor="middle" font-size="10" fill="#38bdf8" font-family="Consolas,monospace">WORKSTATION READY</text><text x="586" y="388" text-anchor="middle" font-size="8" fill="#94a3b8" font-family="Consolas,monospace">No image acquired</text>';
  };
  function say(text, kind){ MS.UI.toast(text, kind); }
  function addLog(t){ M.log.unshift(t); if(M.log.length>40) M.log.pop(); if(M.dom.log) M.dom.log(); }

  /* ===================== operations ===================== */
  M.power = async function(){
    if(M.busy) return; if(M.estop){ say('Release the emergency stop first','bad'); MS.Audio.sfx('warn'); return; }
    M.busy=true;
    if(!M.on){
      MS.Audio.sfx('startup'); say('Starting up — self-test running (simulated)'); M.on=true; M.updatePanel();
      const steps=['SELF TEST...','HV GEN OK','DETECTOR OK','MOTORS OK','AEC OK','READY'];
      for(const s of steps){ const g=$s('panelText'); if(g) g.innerHTML=`<text x="80" y="180">${s}</text>`; await sleep(380); }
      $s('detRect')&&$s('detRect').setAttribute('stroke','#22c55e'); M.updatePanel(); addLog('Machine started — self-test passed (simulated)');
      G().event('machine_startup'); G().xpOnce('xp_startup',10,'Machine startup');
    } else {
      MS.Audio.sfx('shutdown'); say('Shutting down'); addLog('Machine shut down');
      if(M.compressed) await M.release(true);
      await M.setAngle(0,true);
      const g=$s('panelText'); if(g) g.innerHTML='<text x="80" y="180">SHUTDOWN...</text>'; await sleep(900);
      M.on=false; $s('detRect')&&$s('detRect').setAttribute('stroke','#38bdf8'); M.updatePanel(); M.drawWs();
      G().event('machine_shutdown'); G().xpOnce('xp_shutdown',10,'Safe shutdown');
    }
    M.busy=false; M.updatePanel();
  };
  M.needOn = ()=>{ if(!M.on){ say('Switch the machine on first','bad'); MS.Audio.sfx('warn'); return false; } if(M.estop){ say('Emergency stop is latched — motion blocked','bad'); MS.Audio.sfx('error'); return false; } return true; };
  M.setAngle = function(a,silent){
    return new Promise(res=>{ if(!silent && !M.needOn()) return res(); a=Math.max(-60,Math.min(60,a)); if(a===M.angle) return res();
      MS.Audio.sfx('carm'); tween(M.angle,a,900,v=>{ M.angle=v; $s('carmGrp')&&$s('carmGrp').setAttribute('transform',`rotate(${v} 190 300)`); },()=>{ M.angle=a; M.updatePanel(); addLog('C-arm angle set to '+a.toFixed(0)+'°'); res(); }); });
  };
  M.rockTube = function(){
    if(!M.needOn()) return; MS.Audio.sfx('motor'); const g=$s('tubeHeadGrp'); let n=0;
    const f=()=>{ const a=Math.sin(n/6*Math.PI)*8*(n<=12?1:0); g.setAttribute('transform',`rotate(${a} 268 136)`); n++; if(n<=12) setTimeout(f,60); else g.setAttribute('transform','rotate(0 268 136)'); }; f();
    addLog('Tube head angulation test (simulated)');
  };
  M.togglePhantom = function(){ if(M.compressed){ say('Release compression first','bad'); return; } M.phantom=!M.phantom; MS.Audio.sfx(M.phantom?'place':'drop'); $s('phantomGrp').setAttribute('opacity',M.phantom?1:0); addLog(M.phantom?'Phantom placed on platform':'Phantom removed'); M.updatePanel(); };
  M.compress = function(){
    return new Promise(res=>{ if(!M.needOn()) return res(); if(!M.phantom){ say('Place the phantom first (never compress an empty platform)','bad'); MS.Audio.sfx('warn'); return res(); }
      if(M.compressed) return res(); const target=122-12*4.2; MS.Audio.sfx('paddle'); M.busy=true;
      tween(M.paddle,target,1500,v=>{ M.paddle=v; $s('paddleGrp').setAttribute('transform',`translate(0,${v})`); M.force = M.force; M.updatePanel(); },()=>{
        M.compressed=true; tween(0,M.forceSet+(Math.random()*6-3),700,f=>{ M.force=f; M.updatePanel(); },()=>{ M.busy=false; addLog('Compressed to '+thickness().toFixed(1)+' cm, force '+M.force.toFixed(0)+' N (simulated)'); res(); }); }); });
  };
  M.release = function(silent){
    return new Promise(res=>{ if(!M.compressed){ return res(); } if(!silent && !M.needOn()) return res(); MS.Audio.sfx('paddle'); M.force=0;
      tween(M.paddle,0,1100,v=>{ M.paddle=v; $s('paddleGrp')&&$s('paddleGrp').setAttribute('transform',`translate(0,${v})`); M.updatePanel(); },()=>{ M.compressed=false; M.updatePanel(); addLog('Paddle released'); res(); }); });
  };
  M.toggleEstop = function(){
    if(!M.estop){ M.estop=true; MS.Audio.sfx('estop'); say('EMERGENCY STOP pressed — motion and exposure blocked','bad'); addLog('Emergency stop pressed'); }
    else { M.estop=false; MS.Audio.sfx('click'); say('Emergency stop reset'); addLog('Emergency stop reset'); }
    M.updatePanel();
  };
  M.acquire = async function(){
    if(!M.needOn()) return null; if(M.busy) return null;
    if(!M.phantom||!M.compressed){ say('Place the phantom and compress it before acquisition','bad'); MS.Audio.sfx('warn'); return null; }
    M.busy=true; M.exposing=false; MS.Audio.sfx('exposureWarn'); say('Exposure warning — SIMULATED exposure, nobody is irradiated'); await sleep(900);
    M.exposing=true; M.updatePanel(); $s('xrayWarn').setAttribute('opacity',1); $s('beam').setAttribute('opacity',1); $s('tubeGlow').setAttribute('fill','#fff'); MS.Audio.sfx('acquire'); MS.Audio.sfx('detector');
    let n=0; const fl=setInterval(()=>{ $s('beam')&&$s('beam').setAttribute('opacity', (n++%2)?0.6:1); },80);
    await sleep(1300); clearInterval(fl); $s('beam').setAttribute('opacity',0); $s('xrayWarn').setAttribute('opacity',0); $s('tubeGlow').setAttribute('fill','#fcd34d'); M.exposing=false;
    MS.Audio.sfx('processing'); say('Processing image...'); M.mAs = 58+Math.random()*10; M.updatePanel(); await sleep(900);
    const cv=document.createElement('canvas'); cv.width=480; cv.height=300; const st=MS.Img.phantom(cv, M.imageQuality?M.imageQuality():0.8, Date.now()%1000);
    M.lastImage = cv.toDataURL('image/png'); M.lastExposure={kVp:M.kVp, mAs:M.mAs, thickness:thickness(), kerma:(2.0+Math.random()*0.5)}; M.drawWs();
    MS.Audio.sfx('measure'); addLog('Image acquired: '+M.kVp+' kVp, '+M.mAs.toFixed(0)+' mAs, '+thickness().toFixed(1)+' cm (simulated)');
    M.busy=false; M.updatePanel(); G().event('machine_acq'); G().xpOnce('xp_acq',15,'First simulated acquisition');
    if(M.dom.showImage) M.dom.showImage(); return M.lastImage;
  };

  /* ===================== tool use ===================== */
  M.useTool = function(toolId, compId){
    const tool = MS.DATA.tools.find(t=>t.id===toolId), comp = MS.DATA.components.find(c=>c.id===compId); const d=MS.Save.data;
    if(!d.tools.includes(toolId)) return {ok:false, title:'Tool not collected', text:'You have not picked up the '+tool.name+' yet. Collect it from the Equipment Storage Room shelf.', h:'Yeh tool aapne abhi tak uthaya nahi hai. Storage room ki shelf se le aao.', e:'You have not picked up this tool yet. Get it from the storage room shelf.'};
    if(!(tool.targets.includes('*')||tool.targets.includes(compId))){
      const names = tool.targets.map(t=>MS.DATA.components.find(c=>c.id===t).name).join(' or ');
      G().event('tool_mistake'); MS.Audio.sfx('failure');
      return {ok:false, title:'Wrong tool for this component', text:'The '+tool.name+' cannot give a meaningful reading on the '+comp.name+'. Hint: use it on the '+names+'.',
        h:'Yeh tool is component ke liye sahi nahi hai. Dobara socho aur sahi component choose karo.', e:'This tool is not right for this component. Think again and choose the correct component.'};
    }
    G().event('tool_use'); const R=(title,text,h,e,extra)=>Object.assign({ok:true,title,text,h,e},extra||{});
    const r=(a,b)=>a+Math.random()*(b-a);
    switch(toolId){
      case 'inspchecklist': { d.flags['insp_'+compId]=1; MS.Audio.sfx('inspect'); const c=M.cond(compId); G().xpOnce('xp_insp_'+compId,6,'Inspected '+comp.name); G().check();
        return R('Inspection recorded — '+comp.name, 'Checked: '+comp.inspect.join('; ')+'. Condition recorded: '+c+(c!=='Good'?' (maintenance recommended)':'')+'.', 'Inspection record ho gaya. Is component ki condition '+c+' hai.', 'Inspection recorded. The condition of this component is '+c+'.'); }
      case 'manual': MS.Audio.sfx('tool'); return R('Service manual excerpt — '+comp.name, 'Maintenance tasks: '+comp.maint.join('; ')+'. WARNING: Work on high-voltage or radiation-producing parts must be done only by manufacturer-authorised, trained personnel.', 'Manual ke hisaab se maintenance tasks dekh lo. High-voltage ka kaam sirf authorised engineers karte hain.', 'Check the maintenance tasks in the manual. High-voltage work is done only by authorised engineers.');
      case 'calchecklist': { MS.Audio.sfx('calibrate'); G().event('calib_review'); const rel = MS.DATA.calibration.map(c=>{ const last=d.calib.find(x=>x.id===c.id).last; const due=Math.round((last+c.intervalDays*86400000-Date.now())/86400000); return c.name+': '+(due<0?'OVERDUE by '+(-due)+' days':'due in '+due+' days'); });
        return R('Calibration review', rel.join(' | '), 'Calibration review ho gaya. Overdue instruments ko Workshop mein log karo.', 'Calibration review done. Log overdue instruments in the Workshop.'); }
      case 'multimeter': { MS.Audio.sfx('multimeter'); d.flags['use_mm_'+compId]=1; if(compId==='electrical'){ G().event('use_multimeter'); }
        let t; if(compId==='electrical') t = M.on ? 'Mains input 231 V AC (simulated). Isolate power before any resistance or continuity test.' : 'Power isolated. Protective earth resistance 0.12 ohm — continuity OK (simulated).';
        else if(compId==='panel') t = M.on ? 'Logic supply 5.02 V DC (simulated) — within tolerance.' : 'Machine is off: 0.00 V on the logic supply test point.';
        else t = M.estop ? 'Safety-loop contact reads OPEN (latched) — correct while pressed.' : 'Safety-loop contact reads CLOSED (continuity) — correct when released.';
        return R('Multimeter reading — '+comp.name, t, 'Multimeter reading mil gayi. Result dhyan se padho.', 'Multimeter reading obtained. Read the result carefully.'); }
      case 'kvpmeter': { if(!M.on) return {ok:false,title:'Machine is off',text:'Switch the machine on to read kVp (simulated).',h:'Pehle machine on karo.',e:'Switch the machine on first.'}; MS.Audio.sfx('measure'); const m=M.kVp*(1+r(-0.02,0.02)); const err=(m-M.kVp)/M.kVp*100; G().event('use_kvp');
        return R('kVp meter', 'Selected '+M.kVp+' kVp, measured '+m.toFixed(1)+' kVp, error '+err.toFixed(1)+'% (simulated; illustrative limit ±5%).', 'kVp meter par '+m.toFixed(1)+' kilovolt aaya.', 'The kVp meter reads '+m.toFixed(1)+' kVp.'); }
      case 'dosimeter': { if(!M.lastExposure) return {ok:false,title:'No exposure yet',text:'Run a simulated acquisition first so the dosimeter has an exposure to measure.',h:'Pehle simulated acquisition chalao.',e:'Run a simulated acquisition first.'}; MS.Audio.sfx('measure'); const k=M.lastExposure.kerma;
        return R('Dosimeter', 'Air kerma for the last exposure: '+k.toFixed(2)+' mGy (simulated). Dose to glandular tissue is estimated from air kerma using conversion factors (see Experiment 5).', 'Dosimeter par '+k.toFixed(2)+' milligray aaya.', 'The dosimeter reads '+k.toFixed(2)+' mGy.'); }
      case 'forcemeter': { if(!M.compressed) return {ok:false,title:'Not compressed',text:'Place the phantom and compress with the paddle first.',h:'Pehle compression karo.',e:'Compress first.'}; MS.Audio.sfx('measure'); const f=M.force*(1+r(-0.04,0.04)); G().event('use_force');
        return R('Compression force meter', 'Displayed '+M.force.toFixed(0)+' N, reference meter '+f.toFixed(0)+' N (simulated; illustrative power-drive limit about 200 N).', 'Force meter par '+f.toFixed(0)+' newton aaya.', 'The force meter reads '+f.toFixed(0)+' N.'); }
      case 'alfilters': MS.Audio.sfx('measure'); return R('Aluminium filters', 'Filters placed in the beam (simulated). A 0.30 mm Al sheet reduces the beam to about 56% at 28 kVp. Perform the full HVL measurement in Experiment 4.', 'Aluminium filters beam mein rakhe. Poora HVL Experiment four mein hota hai.', 'Aluminium filters are in the beam. The full HVL test is in Experiment 4.');
      case 'survey': { if(!M.on) return {ok:false,title:'Machine is off',text:'Survey readings need a (simulated) exposure. Switch the machine on and acquire an image.',h:'Pehle machine on karke exposure chalao.',e:'Switch on and run an exposure first.'}; MS.Audio.sfx('measure'); G().event('use_survey');
        return R('Radiation survey meter', 'Background: 0.1 µSv/h. Leakage at 1 m from the tube head during exposure: below the illustrative limit (simulated). Always follow your radiation safety officer’s survey protocol.', 'Survey meter par background normal hai aur leakage limit ke andar hai.', 'The survey meter shows normal background and leakage within the limit.'); }
      case 'phantom': if(M.compressed) return {ok:false,title:'Release compression first',text:'Release the paddle before placing the phantom.',h:'Pehle paddle release karo.',e:'Release the paddle first.'}; if(!M.phantom) M.togglePhantom(); return R('Phantom placed','The phantom is on the support platform, aligned to the chest-wall edge over the AEC sensor.','Phantom platform par rakh diya.','The phantom is on the platform.');
      case 'respattern': MS.Audio.sfx('place'); return R('Resolution pattern placed','The bar pattern is on the platform (simulated). Evaluate it in Experiment 8.','Resolution pattern rakh diya. Experiment eight mein evaluate karo.','The resolution pattern is placed. Evaluate it in Experiment 8.');
      case 'maintkit': { MS.Audio.sfx('inspect'); const inv=d.inventory.find(i=>i.id==='wipes'); if(inv&&inv.stock>0) inv.stock--; if(d.cond && d.cond[compId]) delete d.cond[compId]; if(!d.cond) d.cond=condDefault(); if(compId==='cooling'||compId==='paddle') d.cond[compId]='Good'; G().event('maint_tool_use'); G().xpOnce('xp_maint_'+compId,8,'Maintenance — '+comp.name);
        const txt={cooling:'Air filter vacuumed and vents cleaned (simulated).',paddle:'Guide rails wiped and lubricated; paddle cleaned (simulated).',electrical:'Connectors inspected with power isolated. Tightening of internal connections must be done by authorised service.',platform:'Platform cleaned with approved wipes (simulated).',gantry:'Cover screws and base levelling checked (simulated).',posctrl:'Controls cleaned and tested (simulated).'}[compId];
        return R('Maintenance performed — '+comp.name, txt+' Condition now: '+M.cond(compId)+'.', 'Maintenance ho gaya. Component ki condition ab '+M.cond(compId)+' hai.', 'Maintenance done. The component condition is now '+M.cond(compId)+'.'); }
    }
    return R('Done','','','');
  };

  /* ===================== Machine Lab panel ===================== */
  M.open = function(o){
    o=o||{};
    MS.UI.open('Mammography Machine Lab', (body, api)=>{
      const wrap=el('div',{class:'mlab'});
      const left=el('div',{class:'col'}); const right=el('div',{class:'col'});
      const host=el('div',{class:'mwrap'}); left.appendChild(host);
      const svg=M.mount(host);
      // toolbar
      const tb=el('div',{class:'row',style:{alignItems:'center'}},
        MS.UI.btn('Toggle numbers',()=>{ M.numbers=!M.numbers; svg.querySelectorAll('.badge-n').forEach(b=>b.style.display=M.numbers?'':'none'); },'small'),
        MS.UI.btn('Highlight tool targets',()=>{ if(!M.armed) return MS.UI.toast('Click a tool first, then use this to see where it works'); highlight(M.armed); },'small'),
        el('span',{class:'sim',text:'SIMULATED — no real radiation'}));
      left.appendChild(tb);
      const tools=el('div',{class:'row',style:{gap:'6px'}}); left.appendChild(el('div',{class:'card'}, el('h3',{text:'Toolkit — click a tool then a component, or drag a tool onto a component'}), tools));
      right.appendChild(el('div',{id:'mTabs',class:'row'})); const panel=el('div',{class:'card info',style:{minHeight:'380px',maxHeight:'560px',overflow:'auto'}}); right.appendChild(panel);
      wrap.appendChild(left); wrap.appendChild(right); body.appendChild(wrap);

      function clearHL(){ svg.querySelectorAll('.comp').forEach(c=>c.classList.remove('target')); }
      function highlight(tid){ clearHL(); const t=MS.DATA.tools.find(x=>x.id===tid); svg.querySelectorAll('.comp').forEach(c=>{ if(t.targets.includes('*')||t.targets.includes(c.dataset.c)) c.classList.add('target'); }); setTimeout(clearHL,2500); }
      function buildTools(){ tools.innerHTML=''; MS.DATA.tools.forEach(t=>{ const own=MS.Save.data.tools.includes(t.id);
        const b=el('div',{class:'tool'+(M.armed===t.id?' sel':'')+(own?'':' off'),title:t.desc+(own?'':' (collect it in the Storage Room)')},el('div',{class:'ic',text:t.icon}),el('div',{text:t.name}));
        b.onclick=()=>{ if(!own){ MS.UI.toast('Collect this tool from the Storage Room shelf first','bad'); MS.Audio.sfx('warn'); return; } MS.Audio.sfx('tool'); M.armed = (M.armed===t.id)?null:t.id; if(M.armed) MS.Dialogue.note('senior',t.h,t.e); buildTools(); };
        b.onpointerdown=ev=>{ if(!own) return; MS.Audio.sfx('pickup'); M.armed=t.id; MS.UI.dragStart(ev,t.icon,(x,y)=>{ MS.Audio.sfx('drop'); const e=document.elementFromPoint(x,y); const c=e&&e.closest&&e.closest('[data-c]'); if(c) apply(t.id,c.dataset.c); buildTools(); }); };
        tools.appendChild(b); }); }
      function apply(tid,cid){ const res=M.useTool(tid,cid); M.sel(cid,true); M.lastResult=res; addLog((res.ok?'✔ ':'✖ ')+res.title+': '+res.text); showTab('info'); if(res.h) MS.Dialogue.note('physicist',res.h,res.e); if(!res.ok&&res.title.indexOf('Wrong')===0) MS.UI.toast('Wrong tool for that component','bad'); else if(res.ok) MS.UI.toast(res.title,'good'); }
      M.sel = function(id,keepRes){ M.selComp=id; svg.querySelectorAll('.comp').forEach(c=>c.classList.toggle('sel',c.dataset.c===id)); if(!keepRes) M.lastResult=null; showTab('info'); };
      svg.addEventListener('click',e=>{ const c=e.target.closest('[data-c]'); if(!c) return; const id=c.dataset.c; MS.Audio.sfx('interact');
        if(M.armed){ apply(M.armed,id); return; }
        M.sel(id); const comp=MS.DATA.components.find(x=>x.id===id); const d=MS.Save.data; if(!d.flags['comp_'+id]){ d.flags['comp_'+id]=1; G().xp(5,'Studied '+comp.name); } G().check();
        MS.Dialogue.note(comp.who,comp.h,comp.e,'comp_'+id);
        if(id==='estop') M.toggleEstopAnim(); if(id==='workstation') showTab('ws'); });
      M.toggleEstopAnim=()=>{};
      /* tabs */
      const tabs=document.getElementById('mTabs');
      function tabBtn(id,label){ return MS.UI.btn(label,()=>showTab(id),'small '+(M.tab===id?'primary':'')); }
      function showTab(t){ M.tab=t; tabs.innerHTML=''; tabs.append(tabBtn('info','Component Info'),tabBtn('ops','Operate'),tabBtn('ws','Workstation'),tabBtn('log','Reading Log')); panel.innerHTML=''; ({info:tInfo,ops:tOps,ws:tWs,log:tLog})[t](); }
      function tInfo(){
        const c=MS.DATA.components.find(x=>x.id===M.selComp);
        if(M.lastResult){ panel.appendChild(MS.UI.result(M.lastResult.ok,M.lastResult.title,M.lastResult.text)); }
        if(!c){ panel.appendChild(el('p',{text:'Click any numbered part of the machine to see its function, working, importance, common faults, inspection steps and maintenance tasks. A Hinglish voice explanation plays with English subtitles.'})); panel.appendChild(el('p',{text:'There are 17 components. Components studied: '+Object.keys(MS.Save.data.flags).filter(k=>k.startsWith('comp_')).length+' / 17'})); return; }
        panel.appendChild(el('h2',{text:c.n+'. '+c.name,style:{margin:'4px 0',color:'#1e3a8a'}}));
        panel.appendChild(el('div',{class:'row'},MS.UI.btn('🔊 Hear explanation',()=>MS.Dialogue.note(c.who,c.h,c.e,'comp_'+c.id),'small'),el('span',{class:'tag',text:'Condition: '+M.cond(c.id)}),MS.UI.btn('Component quiz',()=>MS.Quiz.quickComponent(c.id),'small ghost')));
        const sec=(h,t)=>{ panel.appendChild(el('h3',{text:h})); if(Array.isArray(t)) panel.appendChild(el('ul',{},t.map(x=>el('li',{text:x})))); else panel.appendChild(el('p',{text:t})); };
        sec('Function',c.fn); sec('How it works',c.how); sec('Why it is important',c.why); sec('Common faults',c.faults); sec('Inspection steps',c.inspect); sec('Related maintenance tasks',c.maint);
        panel.appendChild(el('div',{class:'safety',text:'Safety: inspect only within your authorisation. Do not open high-voltage covers or bypass interlocks.'}));
      }
      function tOps(){
        panel.appendChild(el('div',{class:'note',text:'Educational simulation. Everything below is simulated; nobody is irradiated.'}));
        const st=el('div',{class:'card',id:'mStatus'}); panel.appendChild(st);
        M.dom.status=()=>{ const s=document.getElementById('mStatus'); if(s) s.innerHTML=`<b>Status:</b> Power ${M.on?'<span class=ok>ON</span>':'<span class=bad>OFF</span>'} · E-stop ${M.estop?'<span class=bad>LATCHED</span>':'released'} · Phantom ${M.phantom?'placed':'none'} · Compression ${M.compressed?thickness().toFixed(1)+' cm / '+M.force.toFixed(0)+' N':'none'} · C-arm ${M.angle.toFixed(0)}°`; };
        M.dom.status();
        const row=(...n)=>panel.appendChild(el('div',{class:'row',style:{margin:'6px 0'}},n));
        row(MS.UI.btn(M.on?'⏻ Shutdown':'⏻ Startup',()=>M.power().then(()=>showTab('ops')),'primary'), MS.UI.btn(M.estop?'Reset E-Stop':'🛑 Emergency Stop',()=>{M.toggleEstop();showTab('ops');},M.estop?'good':'danger'));
        row(MS.UI.btn('Rock tube head',()=>M.rockTube(),'small'), MS.UI.btn('Wake all motors (test)',()=>{ if(M.needOn()){ MS.Audio.sfx('motor'); addLog('Motor test OK (simulated)'); MS.UI.toast('Motors OK'); } },'small'));
        const ang=el('input',{type:'range',min:-60,max:60,value:M.angle,style:{width:'200px'}}); const av=el('b',{text:M.angle.toFixed(0)+'°'});
        ang.oninput=()=>{ av.textContent=ang.value+'°'; }; ang.onchange=()=>M.setAngle(+ang.value);
        row(el('span',{text:'C-arm angle: '}),ang,av, MS.UI.btn('Reset 0°',()=>{M.setAngle(0).then(()=>{ang.value=0;av.textContent='0°';});},'small'));
        const fr=el('input',{type:'range',min:50,max:200,value:M.forceSet}); const fv=el('b',{text:M.forceSet+' N'}); fr.oninput=()=>{ M.forceSet=+fr.value; fv.textContent=fr.value+' N'; };
        row(el('span',{text:'Target compression force: '}),fr,fv);
        row(MS.UI.btn(M.phantom?'Remove phantom':'Place phantom',()=>{M.togglePhantom();showTab('ops');},'small'), MS.UI.btn('⬇ Compress',()=>M.compress().then(()=>showTab('ops')),'small'), MS.UI.btn('⬆ Release',()=>M.release().then(()=>showTab('ops')),'small'));
        row(MS.UI.btn('☢ Acquire simulated image',()=>M.acquire().then(()=>showTab('ws')),'primary'));
        panel.appendChild(el('div',{class:'safety',text:'The exposure switch is a deliberate, two-stage control used from behind the lead glass. Releasing it stops the exposure.'}));
      }
      function tWs(){
        panel.appendChild(el('h3',{text:'Display Workstation (simulated)'}));
        panel.appendChild(el('p',{text:'Exam: PHANTOM-01 · Unit MG-01 · DICOM destination PACS-01: connected (simulated)'}));
        if(!M.on) panel.appendChild(el('p',{class:'bad',text:'The machine and workstation are off.'}));
        else if(!M.lastImage) panel.appendChild(el('p',{text:'No image yet. Go to Operate and acquire a simulated image.'}));
        else { const cv=el('canvas',{width:480,height:300,class:'lab'}); const im=new Image(); im.onload=()=>cv.getContext('2d').drawImage(im,0,0); im.src=M.lastImage; panel.appendChild(cv);
          const e=M.lastExposure; panel.appendChild(el('p',{text:`Technique: ${e.kVp} kVp · ${e.mAs.toFixed(0)} mAs · ${e.thickness.toFixed(1)} cm phantom · air kerma ${e.kerma.toFixed(2)} mGy (simulated)`})); panel.appendChild(MS.UI.btn('Send to PACS (DICOM)',()=>{ MS.Audio.sfx('report'); MS.UI.toast('Image sent to PACS (simulated)','good'); addLog('DICOM send to PACS-01 OK (simulated)'); },'small')); }
      }
      function tLog(){ panel.appendChild(el('h3',{text:'Reading and action log'})); M.dom.log=()=>{ if(M.tab==='log') showTab('log'); }; if(!M.log.length) panel.appendChild(el('p',{text:'Nothing logged yet.'})); else panel.appendChild(el('ul',{},M.log.map(x=>el('li',{text:x})))); }
      M.dom.showImage=()=>{ if(M.tab==='ops') showTab('ws'); };
      M.dom.log=()=>{ if(M.tab==='log') showTab('log'); };
      buildTools(); showTab(o.tab||'info'); if(o.focus){ M.sel(o.focus); if(o.focus==='workstation') showTab('ws'); }
      if(!M.introduced){ M.introduced=true; MS.Dialogue.note('senior','Yeh hamari mammography machine hai. Kisi bhi numbered part par click karo, ya Operate tab se machine chalao. Tools ko drag karke components par chhodo.','This is our mammography machine. Click any numbered part, or run the machine from the Operate tab. Drag tools onto components.'); }
    }, {music:'lab', cls:'', onClose:()=>{ M.dom={}; M.armed=null; }});
  };
  /* used by the quiz for highlighting */
  M.highlightSvg = function(id){ return M.svg().replace(`data-c="${id}"`,`data-c="${id}" style="filter:drop-shadow(0 0 8px #f59e0b)"`); };
})();
