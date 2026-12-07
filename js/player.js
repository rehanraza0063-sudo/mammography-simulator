/* Player movement (2D side-view): keyboard + click-to-walk */
window.MS = window.MS || {};
(function(){
  const P = MS.Player = { x:300, dir:1, moving:false, run:false, phase:0, target:null, onArrive:null, emote:null, emoteT:0 };
  const keys = {};
  window.addEventListener('keydown',e=>{ if(['INPUT','SELECT','TEXTAREA'].includes((e.target.tagName||''))) return; keys[e.key.toLowerCase()]=true; if(e.key.startsWith('Arrow')||e.key===' ') { if(!MS.UI.isOpen()) e.preventDefault(); } });
  window.addEventListener('keyup',e=>{ keys[e.key.toLowerCase()]=false; });
  window.addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
  P.keys = keys;
  P.setTarget = function(x, cb){ P.target=x; P.onArrive=cb||null; };
  P.clearTarget = function(){ P.target=null; P.onArrive=null; };
  /* returns distance moved this frame (for footstep timing) */
  P.update = function(dt, roomW){
    let dx=0; const left=keys['arrowleft']||keys['a'], right=keys['arrowright']||keys['d'];
    P.run = !!keys['shift'];
    if(left) dx-=1; if(right) dx+=1;
    if(dx!==0){ P.target=null; P.onArrive=null; }
    else if(P.target!=null){ const d=P.target-P.x; if(Math.abs(d)<6){ P.target=null; const cb=P.onArrive; P.onArrive=null; if(cb) cb(); } else dx=Math.sign(d); }
    const speed = P.run ? 330 : 190;
    P.moving = dx!==0;
    if(dx!==0){ P.dir=dx; P.x=Math.max(60,Math.min(roomW-60,P.x+dx*speed*dt)); P.phase += dt*(P.run?15:10); }
    else P.phase = 0;
    if(P.emoteT>0){ P.emoteT-=dt; if(P.emoteT<=0) P.emote=null; }
    return P.moving ? speed*dt : 0;
  };
  P.react = function(kind){ P.emote=kind; P.emoteT=2.2; };
})();
