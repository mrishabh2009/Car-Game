import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const viewport = $('gameViewport');
  const loading = $('loading');
  const overlay = $('overlay');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9aa9a5);
  scene.fog = new THREE.Fog(0x9aa9a5, 28, 92);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 160);
  const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  viewport.insertBefore(renderer.domElement, viewport.firstChild);
  renderer.domElement.setAttribute('aria-label','Interactive 3D car parking game');
  scene.add(new THREE.HemisphereLight(0xddeeff, 0x56604f, 2.0));
  const sun = new THREE.DirectionalLight(0xffe7c2, 2.6);
  sun.position.set(-15,28,-12); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left=-34; sun.shadow.camera.right=34; sun.shadow.camera.top=34; sun.shadow.camera.bottom=-34; sun.shadow.bias=-0.00025; scene.add(sun);
  const mats={};
  const mat=(name,color,roughness=0.8,metalness=0)=>mats[name]=new THREE.MeshStandardMaterial({color,roughness,metalness});
  mat('floor',0x555e5a);mat('wall',0x8b9690);mat('white',0xe9ece4);mat('line',0xe7e9dd);mat('lime',0xd9ff63,.65);mat('orange',0xf18a43);mat('concrete',0x68736d);mat('dark',0x20282a);mat('rubber',0x15191a,.94);mat('glass',0x182e3c,.22,.55);mat('chrome',0xb9c6c5,.24,.8);mat('red',0xd93f36,.35);mat('yellow',0xffd65a);mat('blue',0x397cae,.32,.25);mat('whiteCar',0xd9dedb,.3,.25);mat('blackCar',0x30383c,.3,.35);mat('pillar',0xb7bdb5);mat('stripe',0xe6b34b);
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  function box(parent,x,y,z,sx,sy,sz,material,cast=true,receive=true){const m=new THREE.Mesh(boxGeo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m;}
  box(scene,0,-.35,0,54,.7,54,mats.floor,false,true);
  box(scene,0,3,-27,54,6,.7,mats.wall);box(scene,0,3,27,54,6,.7,mats.wall);box(scene,-27,3,0,.7,6,54,mats.wall);box(scene,27,3,0,.7,6,54,mats.wall);
  for(let x=-22;x<=22;x+=11)for(let z=-22;z<=22;z+=11){if((Math.abs(x)<8&&Math.abs(z)<8)||(Math.abs(z-11)<3&&(Math.abs(x-11)<3||Math.abs(x+11)<3)))continue;box(scene,x,2.1,z,.65,4.2,.65,mats.pillar);box(scene,x,4.22,z,.85,.16,.85,mats.concrete);}
  for(let z=-22;z<=22;z+=11)box(scene,0,5.7,z,53,.35,.42,mats.concrete);
  for(let x=-20;x<=20;x+=10)for(let z=-20;z<=20;z+=10){box(scene,x,5.77,z,2.2,.08,.45,mats.white,false);const lamp=new THREE.PointLight(0xffe6bb,.65,13,2);lamp.position.set(x,5.35,z);scene.add(lamp);}
  for(let x=-20;x<=20;x+=3.5){box(scene,x,.012,11,.075,.025,9.4,mats.line,false);box(scene,x,.012,-11,.075,.025,9.4,mats.line,false);}
  for(const z of [6.3,15.7,-6.3,-15.7])box(scene,0,.012,z,43,.025,.075,mats.line,false);
  for(let x=-18;x<=18;x+=3.5){box(scene,x,.13,14.9,1.1,.25,.22,mats.concrete);box(scene,x,.13,-14.9,1.1,.25,.22,mats.concrete);}
  const targetGroup=new THREE.Group();scene.add(targetGroup);
  const targetGlow=new THREE.Mesh(new THREE.PlaneGeometry(3.3,5.8),new THREE.MeshBasicMaterial({color:0xd9ff63,transparent:true,opacity:.14,side:THREE.DoubleSide}));targetGlow.rotation.x=-Math.PI/2;targetGlow.position.y=.035;targetGroup.add(targetGlow);
  for(const [x,z,sx,sz] of [[-1.65,0,.09,5.8],[1.65,0,.09,5.8],[0,-2.9,3.3,.09],[0,2.9,3.3,.09]])box(targetGroup,x,.07,z,sx,.06,sz,mats.lime,false);
  const targetLabel=new THREE.Mesh(new THREE.PlaneGeometry(2.5,.7),new THREE.MeshBasicMaterial({color:0xd9ff63,transparent:true,opacity:.9,side:THREE.DoubleSide}));targetLabel.rotation.x=-Math.PI/2;targetLabel.position.set(0,.08,0);targetGroup.add(targetLabel);
  const obstacles=[];
  function obstacle(x,z,sx,sz,material=mats.pillar){box(scene,x,.75,z,sx,1.5,sz,material);obstacles.push({x,z,r:Math.max(sx,sz)*.55+1.25});}
  for(const p of [[-8,1],[8,-3],[-16,-8],[17,2]])obstacle(p[0],p[1],.9,.9);
  for(let i=0;i<5;i++)obstacle(-18+i*3.5,-18,2.3,4.1,i%2?mats.concrete:mats.stripe);
  function makeCar(colorMaterial){
    const car=new THREE.Group(),shell=new THREE.Group();car.add(shell);
    box(shell,0,.63,0,1.85,.62,3.9,colorMaterial);box(shell,0,1.05,-.15,1.55,.68,2.05,colorMaterial);
    box(shell,0,1.13,.92,1.43,.48,.045,mats.glass);box(shell,0,1.13,-1.22,1.43,.48,.045,mats.glass);
    box(shell,-.79,1.13,-.14,.045,.48,1.95,mats.glass);box(shell,.79,1.13,-.14,.045,.48,1.95,mats.glass);
    box(shell,0,.48,1.99,1.72,.23,.16,mats.dark);box(shell,0,.48,-1.99,1.72,.23,.16,mats.dark);
    box(shell,-.58,.75,1.98,.42,.16,.055,mats.white);box(shell,.58,.75,1.98,.42,.16,.055,mats.white);
    box(shell,-.59,.72,-1.99,.38,.15,.06,mats.red);box(shell,.59,.72,-1.99,.38,.15,.06,mats.red);box(shell,0,.55,2.08,.55,.12,.035,mats.dark);
    for(const side of [-1,1]){box(shell,side*.99,.91,.85,.24,.14,.3,colorMaterial);box(shell,side*.93,.13,0,.055,.07,2.6,mats.chrome);}
    const wheels=[];
    for(const x of [-.98,.98])for(const z of [-1.25,1.25]){
      const pivot=new THREE.Group();pivot.position.set(x,.43,z);car.add(pivot);
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.22,24),mats.rubber);wheel.rotation.z=Math.PI/2;wheel.castShadow=true;pivot.add(wheel);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.235,20),mats.chrome);hub.rotation.z=Math.PI/2;hub.castShadow=true;pivot.add(hub);wheels.push({pivot,front:z>0});
    }
    car.userData={wheels};return car;
  }
  const car=makeCar(mats.blue);scene.add(car);
  const parkedCars=[];
  for(const [x,z,rotation,color] of [[-17,10,0,mats.red],[-13,10,0,mats.whiteCar],[14,-10,Math.PI,mats.blackCar],[18,-10,Math.PI,mats.red],[-17,-3,Math.PI/2,mats.whiteCar]]){const p=makeCar(color);p.position.set(x,0,z);p.rotation.y=rotation;scene.add(p);parkedCars.push(p);}
  const levels=[{start:[-13,-12],target:[12,11],angle:0},{start:[-13,2],target:[-12,12],angle:0},{start:[14,-17],target:[12,-12],angle:Math.PI}];
  let level=0,active=false,finished=false,elapsed=0,score=1000,hits=0,speed=0,steer=0,steerInput=0,yaw=0;
  const position=new THREE.Vector3(),keys=new Set(),touch={};const cameraOffset=new THREE.Vector3(0,5.3,-9.2),cameraLook=new THREE.Vector3(0,1,2.5);
  function setLevel(n){level=n%levels.length;const d=levels[level];position.set(d.start[0],0,d.start[1]);yaw=0;speed=0;steer=0;car.position.copy(position);car.rotation.y=yaw;targetGroup.position.set(d.target[0],0,d.target[1]);targetGroup.rotation.y=d.angle;$('level').textContent=String(level+1).padStart(2,'0');$('levelLabel').textContent=String(level+1).padStart(2,'0');elapsed=0;score=1000;hits=0;finished=false;updateStats();}
  function updateStats(){$('timer').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');$('score').textContent=String(Math.max(0,score)).padStart(4,'0');$('hits').textContent=String(hits).padStart(2,'0');$('speed').textContent=String(Math.round(Math.abs(speed)*3.6));$('speedDial').textContent=String(Math.round(Math.abs(speed)*3.6)).padStart(3,'0');}
  function showOverlay(title,body,button,icon){$('overlayTitle').textContent=title;$('overlayText').textContent=body;$('overlayButton').textContent=button;$('overlayIcon').textContent=icon;overlay.classList.remove('hidden');}
  function start(){if(finished&&level===levels.length-1)setLevel(0);active=true;finished=false;elapsed=0;score=1000;hits=0;speed=0;overlay.classList.add('hidden');updateStats();}
  $('overlayButton').addEventListener('click',()=>{if(finished){if(level===levels.length-1)setLevel(0);else setLevel(level+1);}start();});
  $('resetButton').addEventListener('click',()=>{setLevel(level);active=true;overlay.classList.add('hidden');});
  function collide(){let hit=Math.abs(position.x)>24.5||Math.abs(position.z)>24.5;for(const o of obstacles)if(Math.hypot(position.x-o.x,position.z-o.z)<o.r)hit=true;for(const p of parkedCars)if(Math.hypot(position.x-p.position.x,position.z-p.position.z)<2.3)hit=true;return hit;}
  function complete(){active=false;finished=true;speed=0;score=Math.max(0,score-Math.floor(elapsed*1.5));updateStats();const last=level===levels.length-1;showOverlay(last?'Perfect parking!':'Level complete!','You parked cleanly. Time: '+$('timer').textContent+' · Final score: '+score+'. '+(last?'You completed the garage!':'Ready for the next parking challenge?'),last?'PLAY AGAIN  →':'NEXT LEVEL  →','🏁');}
  function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  window.addEventListener('resize',resize);resize();setLevel(0);camera.position.set(-13,6,-22);camera.lookAt(position);loading.classList.add('done');
  window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if((e.code==='Enter'||e.code==='Space')&&!active&&!finished)start();});
  window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();Object.keys(touch).forEach(k=>touch[k]=false);});
  document.querySelectorAll('[data-control]').forEach(btn=>{const name=btn.dataset.control;const on=e=>{e.preventDefault();touch[name]=true;btn.classList.add('active');};const off=e=>{e.preventDefault();touch[name]=false;btn.classList.remove('active');};btn.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(type=>btn.addEventListener(type,off));});
  function update(dt){
    if(!active)return;elapsed+=dt;
    const forward=keys.has('KeyW')||keys.has('ArrowUp')||touch.forward,reverse=keys.has('KeyS')||keys.has('ArrowDown')||touch.reverse,left=keys.has('KeyA')||keys.has('ArrowLeft')||touch.left,right=keys.has('KeyD')||keys.has('ArrowRight')||touch.right,braking=keys.has('Space')||touch.brake;
    const throttle=forward?1:reverse?-.65:0,drag=braking?9.5:2;
    if(throttle!==0)speed+=throttle*(throttle>0?7.8:5.2)*dt;else speed-=Math.sign(speed)*Math.min(Math.abs(speed),drag*dt);
    if(braking)speed-=Math.sign(speed)*Math.min(Math.abs(speed),9.5*dt);
    speed=THREE.MathUtils.clamp(speed,-4.2,11.5);
    steerInput=(left?-1:0)+(right?1:0);steer=THREE.MathUtils.damp(steer,steerInput*.55,8,dt);
    if(Math.abs(speed)>.15)yaw+=steer*(speed>=0?1:-1)*Math.min(Math.abs(speed)/5,1)*1.55*dt;
    position.x+=Math.sin(yaw)*speed*dt;position.z+=Math.cos(yaw)*speed*dt;
    if(collide()){position.x-=Math.sin(yaw)*speed*dt;position.z-=Math.cos(yaw)*speed*dt;speed=0;hits++;score=Math.max(0,score-100);}
    car.position.set(position.x,0,position.z);car.rotation.y=yaw;
    car.userData.wheels.forEach(w=>{if(w.front)w.pivot.rotation.y=steer;w.pivot.children[0].rotation.x-=speed*dt*2.2;w.pivot.children[1].rotation.x-=speed*dt*2.2;});
    const target=levels[level],dx=position.x-target.target[0],dz=position.z-target.target[1],angleError=Math.abs(Math.atan2(Math.sin(yaw-target.angle),Math.cos(yaw-target.angle)));
    const inBay=Math.abs(dx)<.8&&Math.abs(dz)<1.25&&angleError<.22;
    targetGlow.material.opacity = inBay ? .38 : .14 + Math.sin(elapsed*3)*.035;
    if(inBay&&Math.abs(speed)<.35)complete();updateStats();
  }
  const desiredCamera=new THREE.Vector3(),lookAt=new THREE.Vector3();
  function render(time){requestAnimationFrame(render);const dt=Math.min((time-(render.last||time))/1000,.04);render.last=time;update(dt);
    const offset=cameraOffset.clone().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);desiredCamera.set(position.x+offset.x,offset.y,position.z+offset.z);camera.position.lerp(desiredCamera,1-Math.exp(-4.5*dt));
    const lookOffset=cameraLook.clone().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);lookAt.set(position.x+lookOffset.x,lookOffset.y,position.z+lookOffset.z);camera.lookAt(lookAt);
    targetGlow.material.opacity=.12+Math.sin(time*.0025)*.06;renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
})();