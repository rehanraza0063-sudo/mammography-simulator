/* Animated 2D characters drawn on canvas (no 3D). */
window.MS = window.MS || {};
(function(){
  const LOOKS = {
    senior:{skin:'#c68642', hair:'#2b2b2b', coat:'#f8fafc', shirt:'#1e3a8a', pants:'#334155', glasses:true, beard:true, style:'short', gender:'m', tag:'#1e40af'},
    physicist:{skin:'#e0ac69', hair:'#1c1c1c', coat:'#f8fafc', shirt:'#7c3aed', pants:'#475569', glasses:true, beard:false, style:'long', gender:'f', tag:'#6d28d9'},
    radiographer:{skin:'#f1c27d', hair:'#5b3a22', coat:'#0d9488', shirt:'#0f766e', pants:'#0f766e', glasses:false, beard:false, style:'bun', gender:'f', tag:'#0f766e', scrubs:true},
    player:{skin:'#d99a6c', hair:'#1f1f1f', coat:'#2563eb', shirt:'#e2e8f0', pants:'#1e293b', glasses:false, beard:false, style:'short', gender:'m', tag:'#2563eb', vest:true}
  };
  function look(who){
    const L = Object.assign({}, LOOKS[who]||LOOKS.player);
    if(who==='player' && ((MS.Save && MS.Save.data) || MS.Chars.preview!=null)){ const a = MS.DATA.avatars[MS.Chars.preview!=null?MS.Chars.preview:(MS.Save.data.avatar||0)]; Object.assign(L,{skin:a.skin,hair:a.hair,style:a.style,gender:a.gender,coat:a.vest}); }
    return L;
  }
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }

  function hair(c, L, hx, hy, r, f, back){
    c.fillStyle=L.hair;
    if(back){ if(L.style==='long'){ rr(c,hx-r-4,hy-r*0.4,r*2+8,r*2.6,10); c.fill(); } if(L.style==='bun'){ c.beginPath(); c.arc(hx-f*r*0.9,hy-r*0.9,r*0.45,0,7); c.fill(); } return; }
    c.beginPath(); c.arc(hx,hy-r*0.1,r*1.04,Math.PI,0); c.fill();
    if(L.style==='curly'){ for(let i=0;i<6;i++){ c.beginPath(); c.arc(hx-r+i*r/2.5,hy-r*0.85+Math.sin(i)*3,r*0.32,0,7); c.fill(); } }
    if(L.style==='long'){ c.fillRect(hx-r*1.04,hy-r*0.1,r*0.3,r*1.6); c.fillRect(hx+r*0.74,hy-r*0.1,r*0.3,r*1.6); }
  }

  /* drawPerson(ctx, x, footY, o) o: {who, facing 1/-1, moving, phase, talking, t, scale, emote, name} */
  function drawPerson(c, x, y, o){
    const who=o.who, L=look(who), s=o.scale||1, f=o.facing||1, t=o.t||0;
    c.save(); c.translate(x,y); c.scale(s*f,s);
    // shadow
    c.fillStyle='rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0,2,34,7,0,0,7); c.fill();
    const sw = o.moving ? Math.sin(o.phase||0)*(o.run?0.7:0.5) : 0;
    const bob = o.moving ? Math.abs(Math.sin(o.phase||0))*3 : Math.sin(t*2)*0.8;
    c.translate(0,-bob);
    // back hair
    hair(c,L,0,-138,22,1,true);
    // legs
    c.fillStyle=L.pants;
    [[-1,sw],[1,-sw]].forEach(([d,a])=>{ c.save(); c.translate(d*8,-52); c.rotate(a); rr(c,-8,0,16,50,6); c.fill(); c.fillStyle='#111827'; rr(c,-8,44,24,9,4); c.fill(); c.fillStyle=L.pants; c.restore(); });
    // torso
    c.fillStyle=L.shirt; rr(c,-24,-108,48,60,12); c.fill();
    c.fillStyle=L.coat; rr(c,-28,-110,56,L.scrubs||L.vest?64:76,10); c.fill();
    if(!L.scrubs && !L.vest){ c.fillStyle=L.shirt; c.fillRect(-4,-108,8,68); c.fillStyle='#cbd5e1'; c.fillRect(-0.5,-108,1,74); }
    if(L.vest){ c.fillStyle=L.shirt; c.fillRect(-4,-108,8,64); c.fillStyle='#fbbf24'; c.fillRect(-26,-80,52,5); }
    // name tag
    c.fillStyle=L.tag; rr(c,8,-92,14,8,2); c.fill();
    // arms
    c.fillStyle=L.coat;
    const armA = o.moving? -sw*0.9 : (o.talking? Math.sin(t*6)*0.15-0.25 : Math.sin(t*1.5)*0.05);
    c.save(); c.translate(-28,-102); c.rotate(armA); rr(c,-8,0,14,50,6); c.fill(); c.fillStyle=L.skin; c.beginPath(); c.arc(-1,52,7,0,7); c.fill(); c.restore();
    c.fillStyle=L.coat;
    const armB = o.moving? sw*0.9 : (o.emote==='good'? -2.4 : (o.talking? Math.sin(t*5+1)*0.2-0.5 : Math.sin(t*1.5+1)*0.05));
    c.save(); c.translate(28,-102); c.rotate(armB); rr(c,-6,0,14,50,6); c.fill(); c.fillStyle=L.skin; c.beginPath(); c.arc(1,52,7,0,7); c.fill(); c.restore();
    // neck + head
    c.fillStyle=L.skin; c.fillRect(-6,-120,12,14);
    drawHead(c,L,0,-138,22,1,o,t);
    c.restore();
    // emote bubble
    if(o.emote){ c.save(); c.translate(x,y-175*s); const em = o.emote==='good'?'👍':o.emote==='bad'?'❗':o.emote==='ask'?'❓':'';
      if(em){ c.fillStyle='#fff'; c.strokeStyle='#cbd5e1'; c.beginPath(); c.arc(0,0,16,0,7); c.fill(); c.stroke(); c.font='18px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(em,0,1); } c.restore(); }
    if(o.name){ c.save(); c.font='600 13px Segoe UI, Arial'; c.textAlign='center'; const w=c.measureText(o.name).width+14; c.fillStyle='rgba(15,40,80,0.85)'; rr(c,x-w/2,y-(o.emote?206:182)*s,w,20,10); c.fill(); c.fillStyle='#fff'; c.fillText(o.name,x,y-(o.emote?192:168)*s); c.restore(); }
  }
  function drawHead(c,L,hx,hy,r,f,o,t){
    c.fillStyle=L.skin; c.beginPath(); c.arc(hx,hy,r,0,7); c.fill();
    hair(c,L,hx,hy,r,f,false);
    if(L.beard){ c.fillStyle='rgba(40,30,25,0.85)'; c.beginPath(); c.arc(hx+2,hy+8,r*0.78,0.15,Math.PI-0.15); c.fill(); c.fillStyle=L.skin; c.beginPath(); c.arc(hx+3,hy+9,r*0.45,0,7); c.fill(); c.fillStyle='rgba(40,30,25,0.85)'; c.fillRect(hx-3,hy+4,12,3); }
    // eyes (blink)
    const blink = (Math.floor(t*10) % 40)===0; const ex=[hx-8,hx+9];
    c.fillStyle='#fff'; ex.forEach(x=>{ c.beginPath(); c.ellipse(x+2,hy-2,5,blink?0.6:5.5,0,0,7); c.fill(); });
    c.fillStyle='#111'; if(!blink) ex.forEach(x=>{ c.beginPath(); c.arc(x+4,hy-2,2.6,0,7); c.fill(); });
    // brows
    c.strokeStyle=L.hair; c.lineWidth=2; const raise = o.emote==='ask'?-3: o.emote==='bad'?2:0;
    c.beginPath(); c.moveTo(hx-13,hy-10+raise); c.lineTo(hx-3,hy-10-(o.emote==='bad'?-2:0)); c.moveTo(hx+4,hy-10-(o.emote==='bad'?-2:0)); c.lineTo(hx+14,hy-10+raise); c.stroke();
    // mouth
    const talk = o.talking ? Math.abs(Math.sin(t*14))*5+1 : 0;
    c.fillStyle='#7f1d1d'; c.strokeStyle='#7f1d1d'; c.lineWidth=2;
    if(o.talking){ c.beginPath(); c.ellipse(hx+5,hy+10,5,talk,0,0,7); c.fill(); }
    else if(o.emote==='good'){ c.beginPath(); c.arc(hx+5,hy+7,6,0.1,Math.PI-0.1); c.stroke(); }
    else if(o.emote==='bad'){ c.beginPath(); c.arc(hx+5,hy+14,5,Math.PI+0.2,-0.2); c.stroke(); }
    else { c.beginPath(); c.moveTo(hx,hy+10); c.quadraticCurveTo(hx+5,hy+13,hx+10,hy+10); c.stroke(); }
    if(L.glasses){ c.strokeStyle='#334155'; c.lineWidth=1.8; ex.forEach(x=>{ c.beginPath(); c.arc(x+2,hy-2,7.5,0,7); c.stroke(); }); c.beginPath(); c.moveTo(hx-1,hy-2); c.lineTo(hx+4,hy-2); c.stroke(); }
    if(L.style==='bun' || L.gender==='f'){ c.fillStyle='rgba(244,114,182,0.25)'; c.beginPath(); c.arc(hx-6,hy+6,4,0,7); c.fill(); c.beginPath(); c.arc(hx+13,hy+6,4,0,7); c.fill(); }
  }
  /* portrait for dialogue box */
  function drawPortrait(canvas, who, talking, t, emote){
    const c=canvas.getContext('2d'); const W=canvas.width,H=canvas.height; c.clearRect(0,0,W,H);
    const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#dbeafe'); g.addColorStop(1,'#93c5fd'); c.fillStyle=g; c.fillRect(0,0,W,H);
    const L=look(who); c.save(); c.translate(W/2,H*0.88); c.scale(1.35*H/120,1.35*H/120);
    // shoulders
    c.fillStyle=L.shirt; rr(c,-34,-20,68,40,14); c.fill(); c.fillStyle=L.coat; rr(c,-40,-14,80,60,12); c.fill(); c.fillStyle=L.skin; c.fillRect(-6,-32,12,16);
    hair(c,L,0,-50,22,1,true); drawHead(c,L,0,-50,22,1,{talking,emote},t); c.restore();
  }
  MS.Chars = { drawPerson, drawPortrait, look, LOOKS };
})();
