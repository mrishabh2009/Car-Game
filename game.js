(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const WIDTH = 1000;
  const HEIGHT = 650;

  const stages = [
    { start:[120,535,-Math.PI/2], target:[770,75,145,92], blocks:[[280,205,48,170],[430,420,190,34]], parked:[[140,145,0,'#5e91bd'],[255,145,0,'#c4c9c2'],[825,335,Math.PI/2,'#b96e5d']], cones:[[455,210],[495,210],[535,210]], bars:[[680,390,125,17]] },
    { start:[120,535,-Math.PI/2], target:[770,75,145,92], blocks:[[270,130,42,230],[420,370,190,36],[610,210,42,130]], parked:[[140,145,0,'#c2c9c2'],[255,145,0,'#b96e5d'],[835,350,Math.PI/2,'#5e91bd']], cones:[[450,170],[495,170],[540,170],[585,170]], bars:[[660,470,140,17]] },
    { start:[875,535,Math.PI], target:[80,75,145,92], blocks:[[320,110,45,245],[500,360,190,38],[720,150,42,150]], parked:[[850,145,0,'#5e91bd'],[735,145,0,'#c4c9c2'],[850,340,Math.PI/2,'#b96e5d']], cones:[[420,455],[465,455],[510,455]], bars:[[170,445,145,17]] },
    { start:[120,535,-Math.PI/2], target:[770,75,145,92], blocks:[[250,150,42,230],[420,370,175,38],[625,150,42,155],[500,90,100,28]], parked:[[140,145,0,'#c4c9c2'],[850,300,Math.PI/2,'#b96e5d'],[850,445,Math.PI/2,'#5e91bd']], cones:[[350,475],[400,475],[450,475],[500,475]], bars:[[675,390,130,17]] }
  ];

  const keys = { ArrowUp:'forward', w:'forward', W:'forward', ArrowDown:'reverse', s:'reverse', S:'reverse', ArrowLeft:'left', a:'left', A:'left', ArrowRight:'right', d:'right', D:'right', ' ':'brake' };
  const input = { forward:false, reverse:false, left:false, right:false, brake:false };
  let stageIndex = 0, score = 1000, hits = 0, elapsed = 0, running = false, lastTime = 0, frame = 0;
  let car, target, blocks, parked, cones, bars;

  function loadStage() {
    const s = stages[stageIndex];
    car = { x:s.start[0], y:s.start[1], angle:s.start[2], speed:0 };
    target = { x:s.target[0], y:s.target[1], w:s.target[2], h:s.target[3] };
    blocks = s.blocks.map(v => ({x:v[0],y:v[1],w:v[2],h:v[3]}));
    parked = s.parked.map(v => ({x:v[0],y:v[1],angle:v[2],color:v[3]}));
    cones = s.cones.map(v => ({x:v[0],y:v[1]}));
    bars = s.bars.map(v => ({x:v[0],y:v[1],w:v[2],h:v[3]}));
    elapsed = 0;
    $('level').textContent = String(stageIndex + 1).padStart(2,'0');
    $('timer').textContent = '00:00';
    updateHUD();
    draw();
  }

  function updateHUD() {
    $('score').textContent = String(score);
    $('hits').textContent = String(hits).padStart(2,'0');
    $('gear').textContent = Math.abs(car.speed) < 2 ? 'P' : car.speed > 0 ? 'D' : 'R';
  }

  function roundedRect(x,y,w,h,r,fill,stroke) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function drawBackground() {
    ctx.fillStyle = '#48534c';
    ctx.fillRect(0,0,WIDTH,HEIGHT);
    ctx.fillStyle = '#ffffff0b';
    for (let i=0;i<190;i++) ctx.fillRect((i*137)%WIDTH,(i*239)%HEIGHT,2,2);
    ctx.fillStyle = '#a8ada2';
    ctx.fillRect(0,0,WIDTH,12); ctx.fillRect(0,0,12,HEIGHT);
    ctx.fillRect(WIDTH-12,0,12,HEIGHT); ctx.fillRect(0,HEIGHT-12,WIDTH,12);
    ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 3; ctx.setLineDash([24,20]);
    ctx.beginPath(); ctx.moveTo(25,330); ctx.lineTo(975,330); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#e8e9dcaa'; ctx.lineWidth = 3;
    for (let x=45;x<950;x+=120) {
      ctx.beginPath(); ctx.moveTo(x,25); ctx.lineTo(x,220); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x,440); ctx.lineTo(x,625); ctx.stroke();
    }
    drawArrow(120,355,0); drawArrow(875,355,Math.PI);
  }

  function drawArrow(x,y,a) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(a); ctx.strokeStyle='#d5ddd355'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(-18,0); ctx.lineTo(18,0); ctx.moveTo(5,-12); ctx.lineTo(18,0); ctx.lineTo(5,12); ctx.stroke(); ctx.restore();
  }

  function drawTarget() {
    ctx.fillStyle='#d9ff6328'; ctx.fillRect(target.x,target.y,target.w,target.h);
    ctx.strokeStyle='#eaff75'; ctx.lineWidth=4; ctx.setLineDash([13,8]); ctx.strokeRect(target.x,target.y,target.w,target.h); ctx.setLineDash([]);
    ctx.fillStyle='#f3ffb4'; ctx.textAlign='center'; ctx.font='bold 25px Arial'; ctx.fillText('P',target.x+target.w/2,target.y+42);
    ctx.font='bold 11px Arial'; ctx.fillText('PARK HERE',target.x+target.w/2,target.y+63);
  }

  function drawCar(x,y,angle,color,player) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    roundedRect(-29,-14,65,37,9,'#0006');
    ctx.fillStyle='#101514';
    for (const wx of [-20,18]) for (const wy of [-18,11]) roundedRect(wx-5,wy,13,8,3,'#101514');
    roundedRect(-32,-16,66,32,9,color);
    ctx.fillStyle='#ffffff30'; ctx.fillRect(-21,-13,42,3);
    roundedRect(-13,-12,27,24,5,'#18303a');
    roundedRect(6,-11,7,22,3,'#a8ceda');
    roundedRect(-13,-10,7,20,3,'#779eac');
    ctx.fillStyle='#fff1b6'; ctx.fillRect(29,-12,4,7); ctx.fillRect(29,5,4,7);
    ctx.fillStyle='#f05249'; ctx.fillRect(-32,-12,4,7); ctx.fillRect(-32,5,4,7);
    ctx.fillStyle='#d7ded5'; ctx.fillRect(2,-19,8,4); ctx.fillRect(2,15,8,4);
    if (player) { ctx.strokeStyle='#eaff75'; ctx.lineWidth=1.5; ctx.strokeRect(-35,-19,72,38); }
    ctx.restore();
  }

  function drawBlock(o) {
    ctx.fillStyle='#0005'; ctx.fillRect(o.x+5,o.y+6,o.w,o.h);
    ctx.fillStyle='#b8bcb2'; ctx.fillRect(o.x,o.y,o.w,o.h);
    ctx.fillStyle='#e3e5dc'; ctx.fillRect(o.x,o.y,o.w,5);
    ctx.fillStyle='#777f76'; ctx.fillRect(o.x,o.y+o.h-5,o.w,5);
  }

  function drawBarrier(b) {
    ctx.fillStyle='#0005'; ctx.fillRect(b.x+5,b.y+5,b.w,b.h);
    ctx.fillStyle='#e1e4dc'; ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.save(); ctx.beginPath(); ctx.rect(b.x,b.y,b.w,b.h); ctx.clip(); ctx.fillStyle='#e66b51';
    for(let x=b.x-b.h;x<b.x+b.w;x+=30){ctx.beginPath();ctx.moveTo(x,b.y);ctx.lineTo(x+12,b.y);ctx.lineTo(x+b.h+12,b.y+b.h);ctx.lineTo(x+b.h,b.y+b.h);ctx.fill();}
    ctx.restore();
  }

  function drawCone(c) {
    ctx.fillStyle='#0005'; ctx.beginPath(); ctx.ellipse(c.x+3,c.y+7,13,7,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#ed7c36'; ctx.beginPath(); ctx.moveTo(c.x,c.y-14); ctx.lineTo(c.x-11,c.y+8); ctx.lineTo(c.x+11,c.y+8); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff0d5'; ctx.fillRect(c.x-7,c.y-1,14,4); ctx.fillStyle='#eee'; ctx.fillRect(c.x-13,c.y+8,26,5);
  }

  function draw() {
    drawBackground(); drawTarget();
    blocks.forEach(drawBlock); bars.forEach(drawBarrier); cones.forEach(drawCone);
    parked.forEach(p=>drawCar(p.x,p.y,p.angle,p.color,false));
    drawCar(car.x,car.y,car.angle,'#d9a84e',true);
  }

  function circleRect(cx,cy,r,o) {
    const nx=Math.max(o.x,Math.min(cx,o.x+o.w)), ny=Math.max(o.y,Math.min(cy,o.y+o.h));
    return (cx-nx)**2+(cy-ny)**2<r*r;
  }

  function collides(x,y) {
    if(x<45||x>WIDTH-45||y<45||y>HEIGHT-45) return true;
    if(blocks.some(o=>circleRect(x,y,23,o))) return true;
    if(bars.some(o=>circleRect(x,y,23,o))) return true;
    if(cones.some(c=>Math.hypot(x-c.x,y-c.y)<25)) return true;
    if(parked.some(p=>Math.hypot(x-p.x,y-p.y)<47)) return true;
    return false;
  }

  function normAngle(a){return Math.atan2(Math.sin(a),Math.cos(a));}
  function parkedCorrectly() {
    const inBay=car.x>target.x+37&&car.x<target.x+target.w-37&&car.y>target.y+20&&car.y<target.y+target.h-20;
    return inBay&&Math.abs(normAngle(car.angle))<0.22&&Math.abs(car.speed)<7;
  }

  function finishStage() {
    running=false; cancelAnimationFrame(frame);
    const bonus=Math.max(0,500-Math.floor(elapsed)*5); score+=bonus; updateHUD();
    showOverlay('🏁','Perfect parking!', 'Level '+(stageIndex+1)+' complete. Time bonus: '+bonus+' points.', stageIndex===stages.length-1?'PLAY AGAIN':'NEXT LEVEL');
  }

  function showOverlay(icon,title,message,buttonText) {
    $('overlayIcon').textContent=icon; $('overlayTitle').textContent=title; $('overlayText').textContent=message;
    $('overlayButton').innerHTML=buttonText+' <span>→</span>'; $('overlay').classList.remove('hidden');
  }

  function startGame() {
    if(running) return;
    running=true; $('overlay').classList.add('hidden'); lastTime=performance.now(); frame=requestAnimationFrame(loop);
  }

  function loop(now) {
    if(!running) return;
    const dt=Math.min((now-lastTime)/1000,0.04); lastTime=now; update(dt);
    if(running) frame=requestAnimationFrame(loop);
  }

  function update(dt) {
    elapsed+=dt;
    const oldX=car.x, oldY=car.y;
    if(input.forward) car.speed+=145*dt;
    if(input.reverse) car.speed-=105*dt;
    if(input.brake) car.speed*=Math.pow(0.025,dt);
    car.speed*=Math.pow(0.985,dt*60);
    car.speed=Math.max(-100,Math.min(180,car.speed));
    if(Math.abs(car.speed)<0.4) car.speed=0;
    let steer=(input.right?1:0)-(input.left?1:0);
    const factor=Math.min(1,Math.abs(car.speed)/30);
    car.angle+=steer*2.25*dt*Math.sign(car.speed)*factor;
    car.x+=Math.cos(car.angle)*car.speed*dt;
    car.y+=Math.sin(car.angle)*car.speed*dt;
    if(collides(car.x,car.y)) {
      car.x=oldX; car.y=oldY; car.speed=0; hits++; score=Math.max(0,score-75);
    }
    updateHUD(); draw();
    const mins=Math.floor(elapsed/60), secs=Math.floor(elapsed%60);
    $('timer').textContent=String(mins).padStart(2,'0')+':'+String(secs).padStart(2,'0');
    if(parkedCorrectly()) finishStage();
  }

  function reset() {
    running=false; cancelAnimationFrame(frame);
    Object.keys(input).forEach(k=>input[k]=false);
    loadStage(); showOverlay('🚘','Ready to park?','Drive carefully, avoid the obstacles and stop neatly inside the highlighted parking bay.','START ENGINE');
  }

  window.addEventListener('keydown',e=>{
    const control=keys[e.key]; if(!control) return;
    input[control]=true; e.preventDefault();
  });
  window.addEventListener('keyup',e=>{
    const control=keys[e.key]; if(!control) return;
    input[control]=false; e.preventDefault();
  });
  window.addEventListener('blur',()=>Object.keys(input).forEach(k=>input[k]=false));

  document.querySelectorAll('[data-control]').forEach(button=>{
    const control=button.dataset.control;
    const release=()=>{input[control]=false;button.classList.remove('active');};
    button.addEventListener('pointerdown',e=>{e.preventDefault();input[control]=true;button.classList.add('active');if(button.setPointerCapture)button.setPointerCapture(e.pointerId);});
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
  });

  $('overlayButton').addEventListener('click',()=>{
    if($('overlayTitle').textContent==='Perfect parking!') {
      if(stageIndex===stages.length-1){stageIndex=0;score=1000;hits=0;} else stageIndex++;
      loadStage();
    }
    startGame();
  });
  $('resetButton').addEventListener('click',reset);

  loadStage();
})();