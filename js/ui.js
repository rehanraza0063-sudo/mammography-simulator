/* UI helpers: element builder, panels with back-stack, toasts, confirm */
window.MS = window.MS || {};
(function(){
  const UI = { stack:[] };
  function el(tag, props){
    const e = document.createElement(tag);
    if(props){ for(const k in props){ const v = props[k]; if(v==null||v===false) continue;
      if(k==='class') e.className=v; else if(k==='text') e.textContent=v; else if(k==='style' && typeof v==='object') Object.assign(e.style,v);
      else if(k.startsWith('on')) e[k]=v; else if(k==='value') e.value=v; else e.setAttribute(k,v===true?'':v); } }
    for(let i=2;i<arguments.length;i++){ const c=arguments[i]; if(c==null||c===false) continue; if(Array.isArray(c)) c.forEach(x=>x&&e.appendChild(typeof x==='string'?document.createTextNode(x):x)); else e.appendChild(typeof c==='string'||typeof c==='number'?document.createTextNode(String(c)):c); }
    return e;
  }
  UI.el = el;
  UI.btn = (text, fn, cls)=> el('button',{class:'btn '+(cls||''), text, onclick:()=>{ MS.Audio.sfx('click'); fn&&fn(); }});
  UI.toast = function(msg, kind){ const t=el('div',{class:'toast '+(kind||''),text:msg}); const box=document.getElementById('toasts'); box.appendChild(t); while(box.children.length>4) box.firstChild.remove(); setTimeout(()=>t.remove(),3100); };
  UI.bar = pct => el('div',{class:'bar'}, el('i',{style:{width:Math.max(0,Math.min(100,pct))+'%'}}));
  UI.voiceBtn = (who,h,e,label)=> UI.btn(label||'🔊 Explain', ()=>MS.Dialogue.note(who,h,e), 'small');

  const overlay = () => document.getElementById('overlay');
  UI.isOpen = () => !overlay().classList.contains('hidden');

  /* open(title, build(body, api), opts) — opts: {cls, foot:[nodes], music, noBack, onClose, replace} */
  UI.open = function(title, build, opts){
    opts = opts||{};
    if(opts.replace && UI.stack.length) UI.stack.pop();
    UI.stack.push({title, build, opts}); render();
  };
  function render(){
    const top = UI.stack[UI.stack.length-1]; const ov = overlay();
    if(!top){ ov.classList.add('hidden'); ov.innerHTML=''; if(MS.Game) MS.Game.resume(); return; }
    ov.classList.remove('hidden'); ov.innerHTML=''; if(MS.Game) MS.Game.pause();
    const o = top.opts; const panel = el('div',{class:'panel '+(o.cls||'')});
    const head = el('div',{class:'phead'}, el('h2',{text:top.title}));
    if(!o.noBack){
      if(UI.stack.length>1) head.appendChild(UI.btn('◀ Back', ()=>UI.back(), 'small'));
      head.appendChild(UI.btn('✕ Close', ()=>UI.closeAll(), 'small ghost'));
    }
    const body = el('div',{class:'pbody'}); panel.appendChild(head); panel.appendChild(body);
    ov.appendChild(panel);
    const api = { body, panel, refresh:()=>render(), setTitle:t=>{ head.querySelector('h2').textContent=t; } };
    try{ top.build(body, api); }catch(err){ console.error(err); body.textContent='Something went wrong while building this screen: '+err.message; }
    if(o.foot){ panel.appendChild(el('div',{class:'pfoot'}, o.foot)); }
    if(o.music && MS.Audio) MS.Audio.playMusic(o.music);
  }
  UI.refresh = render;
  UI.back = function(){ const t=UI.stack.pop(); if(t&&t.opts.onClose) t.opts.onClose(); MS.Dialogue.close(); if(MS.Audio) MS.Audio.sfx('back'); render(); if(!UI.stack.length && MS.Game) MS.Game.restoreMusic(); else if(UI.stack.length){ const m=UI.stack[UI.stack.length-1].opts.music; if(m) MS.Audio.playMusic(m); } };
  UI.closeAll = function(){ while(UI.stack.length){ const t=UI.stack.pop(); if(t.opts.onClose) t.opts.onClose(); } MS.Dialogue.close(); render(); if(MS.Game) MS.Game.restoreMusic(); };
  UI.confirm = function(msg, yes, opts){
    opts=opts||{}; const ov=el('div',{style:{position:'fixed',inset:0,background:'#000a',zIndex:300,display:'flex',alignItems:'center',justifyContent:'center'}});
    const box=el('div',{class:'panel narrow'}, el('div',{class:'phead'},el('h2',{text:opts.title||'Please confirm'})),
      el('div',{class:'pbody'},el('p',{text:msg,style:{fontSize:'16px'}})),
      el('div',{class:'pfoot'}, UI.btn(opts.no||'Cancel',()=>ov.remove(),'ghost'), UI.btn(opts.yes||'Yes',()=>{ ov.remove(); yes&&yes(); }, opts.danger?'danger':'primary')));
    ov.appendChild(box); document.body.appendChild(ov);
  };
  UI.alert = function(title, msg, cb){ UI.confirm(msg, cb, {title, yes:'OK', no:'Close'}); };

  /* result / feedback box */
  UI.result = function(ok, title, text){ return el('div',{class:'card',style:{borderColor:ok?'#16a34a':'#dc2626',background:ok?'#f0fdf4':'#fef2f2'}}, el('b',{class:ok?'ok':'bad',text:title}), el('div',{text, style:{marginTop:'4px',fontSize:'14px'}})); };
  UI.simNote = ()=> el('div',{class:'note',text:'All measurements and exposures in this game are SIMULATED. Reference values are illustrative educational values, not universal clinical acceptance limits. Actual criteria depend on applicable AERB requirements, manufacturer instructions, institutional protocols and qualified medical physics guidance.'});

  /* drag helper for toolkit: pointer-based drag with ghost; onDrop(x,y) */
  UI.dragStart = function(ev, icon, onDrop){
    ev.preventDefault(); const g = el('div',{class:'dragghost',text:icon}); document.body.appendChild(g);
    const mv = e=>{ g.style.left=e.clientX+'px'; g.style.top=e.clientY+'px'; };
    mv(ev);
    const up = e=>{ window.removeEventListener('pointermove',mv); window.removeEventListener('pointerup',up); g.remove(); onDrop(e.clientX,e.clientY); };
    window.addEventListener('pointermove',mv); window.addEventListener('pointerup',up);
  };
  MS.UI = UI;
})();
