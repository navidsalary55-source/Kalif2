import * as THREE from 'three';
import './style.css';

// Shared random-range helper used by map decoration, enemy spawning and weapon spread.
function rand(min,max){return min+Math.random()*(max-min)}

const root=document.querySelector('#game-root');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91a9a7);scene.fog=new THREE.Fog(0x91a9a7,42,125);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,190);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
let highQuality=true;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9edff,0x59624c,2.15));
const sun=new THREE.DirectionalLight(0xffe0ad,2.6);sun.position.set(-28,42,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;scene.add(sun);
const mat=(c,r=.88,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mats={ground:mat(0x68795f),road:mat(0x535b55),wall:mat(0x85877d),roof:mat(0x454d4b),crate:mat(0x806747),steel:mat(0x435158,.48,.45),sand:mat(0xb2a17b),leaf:mat(0x405b43),enemy:mat(0x9b5146),enemyDark:mat(0x3a4140),skin:mat(0xc7a47e),visor:mat(0x273a40,.25,.25),uniform:mat(0x4c5949,.96),armor:mat(0x303b36,.82),strap:mat(0x252d29,.95),boot:mat(0x202522,.9),skin2:mat(0xb98d6b,.9),window:mat(0x233d48,.2,.35)};
// Procedural terrain texture: dusty ground with subtle variation, generated locally.
const terrainCanvas=document.createElement('canvas');terrainCanvas.width=terrainCanvas.height=512;
const tctx=terrainCanvas.getContext('2d');tctx.fillStyle='#68745d';tctx.fillRect(0,0,512,512);
for(let i=0;i<18000;i++){const v=Math.floor(65+Math.random()*65);tctx.fillStyle=`rgba(${v+10},${v+18},${v-5},${Math.random()*.22})`;const x=Math.random()*512,y=Math.random()*512,r=Math.random()*2.2;tctx.fillRect(x,y,r,r);}
const terrainTex=new THREE.CanvasTexture(terrainCanvas);terrainTex.wrapS=terrainTex.wrapT=THREE.RepeatWrapping;terrainTex.repeat.set(12,12);terrainTex.colorSpace=THREE.SRGBColorSpace;
mats.ground.map=terrainTex;mats.ground.needsUpdate=true;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(160,160),mats.ground);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
// Asphalt access roads with painted edge markings.
const roadMat=mat(0x444c49,.98);
function road(x,z,w,d){const r=new THREE.Mesh(new THREE.PlaneGeometry(w,d),roadMat);r.rotation.x=-Math.PI/2;r.position.set(x,.025,z);scene.add(r);for(let side of [-1,1]){const line=new THREE.Mesh(new THREE.PlaneGeometry(.13,d),mat(0xc6b98b));line.rotation.x=-Math.PI/2;line.position.set(x+side*(w/2-.45),.04,z);scene.add(line)}}
road(0,0,11,150);road(0,0,150,9);
const grid=new THREE.GridHelper(160,80,0x9ba38a,0x87947d);grid.position.y=.018;grid.material.transparent=true;grid.material.opacity=.23;scene.add(grid);
const obstacles=[];
function block(x,z,w,h,d,material,collide=true){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,h/2,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(collide)obstacles.push({x,z,w,d});return m}
function building(x,z,w,d,h){
 const wall=block(x,z,w,h,d,mats.wall);block(x,z,w+.5,.35,d+.5,mats.roof,false);
 // Recessed windows, frames, lintels and ground-floor doors on both street-facing sides.
 for(let y=1.65;y<h-1;y+=2.35){for(let side of [-1,1]){for(let k=-1;k<=1;k++){
  const wx=x+k*w*.27, wz=z+side*(d/2+.035);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.7,w*.16),1.05,.075),mats.window);pane.position.set(wx,y,wz);scene.add(pane);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.86,w*.18),1.2,.11),mats.steel);frame.position.set(wx,y,wz-side*.035);scene.add(frame);
  const mullion=new THREE.Mesh(new THREE.BoxGeometry(.055,1.02,.13),mats.roof);mullion.position.set(wx,y,wz-side*.07);scene.add(mullion);
 }}}
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.25,2.25,.16),mat(0x493c30));door.position.set(x,h>8?1.13:1.13,z+d/2+.09);scene.add(door);
 const lintel=new THREE.Mesh(new THREE.BoxGeometry(1.55,.18,.24),mats.steel);lintel.position.set(x,2.34,z+d/2+.1);scene.add(lintel);
 // Roof parapet and ventilation details.
 for(const side of [-1,1]){const parapet=new THREE.Mesh(new THREE.BoxGeometry(w+.4,.55,.3),mats.roof);parapet.position.set(x,h+.22,z+side*d/2);scene.add(parapet)}
 const vent=new THREE.Mesh(new THREE.BoxGeometry(1.2,.65,.9),mats.steel);vent.position.set(x+w*.22,h+.5,z-d*.2);scene.add(vent);
}
function crate(x,z,s=2){block(x,z,s,s,s,mats.crate);let brace= new THREE.Mesh(new THREE.BoxGeometry(s+.04,.12,.12),mats.steel);brace.position.set(x,s*.55,z);scene.add(brace)}
function tree(x,z){let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,2.2,7),mat(0x5c4634));trunk.position.set(x,1.1,z);trunk.castShadow=true;scene.add(trunk);let crown=new THREE.Mesh(new THREE.ConeGeometry(1.5,3.8,8),mats.leaf);crown.position.set(x,3.8,z);crown.castShadow=true;scene.add(crown);obstacles.push({x,z,w:1.1,d:1.1});}
building(-39,-28,14,15,9);building(38,-34,17,13,11);building(-43,32,12,17,7);building(43,30,15,17,9);
function rooftopUnit(x,z){const a=block(x,z,.95,1.15,.8,mats.steel,false);a.position.y=10.1;const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1.5,8),mats.steel);pipe.position.set(x+.7,10.6,z);scene.add(pipe)}
rooftopUnit(-39,-28);rooftopUnit(38,-34);
building(-18,-48,12,8,6);building(19,48,13,8,6);
for(const p of [[-17,-18],[16,-17],[-25,12],[25,15],[0,-32],[0,32],[-32,0],[32,0],[-12,27],[13,-28]])crate(p[0],p[1],2.2);
for(let i=0;i<22;i++){let a=i*2.4,r=rand(28,62);tree(Math.cos(a)*r,Math.sin(a)*r)}
for(let i=0;i<16;i++){let x=rand(-31,31),z=rand(-31,31);if(Math.hypot(x,z)>12)crate(x,z,rand(1.2,2.4))}
for(let i=0;i<10;i++){let x=rand(-55,55),z=rand(-55,55);let drum=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,1.35,12),i%2?mats.steel:mats.sand);drum.position.set(x,.68,z);drum.castShadow=true;scene.add(drum);obstacles.push({x,z,w:1,d:1})}
// Detailed street props: lamps, concrete jersey barriers, sandbag stacks and fence sections.
for(const [x,z] of [[-8,-22],[9,-22],[-8,22],[9,22],[-28,4],[28,-4]]){
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,5.5,9),mats.steel);pole.position.set(x,2.75,z);pole.castShadow=true;scene.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.25,.09,.09),mats.steel);arm.position.set(x+.52,5.35,z);scene.add(arm);
 const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.28),mat(0xffdf9a,.3));lamp.position.set(x+1.05,5.25,z);scene.add(lamp);
 const light=new THREE.PointLight(0xffd69a,.35,9);light.position.set(x+1,4.9,z);scene.add(light);
}
function barrier(x,z,rot=0){const b=new THREE.Mesh(new THREE.BoxGeometry(4.2,1.05,.75),mat(0x777a70));b.position.set(x,.53,z);b.rotation.y=rot;b.castShadow=true;b.receiveShadow=true;scene.add(b);obstacles.push({x,z,w:rot?1:4.2,d:rot?4.2:1})}
barrier(-7,-8);barrier(8,9,.2);barrier(-27,4,.1);barrier(27,-5,-.1);
function sandbags(x,z){for(let row=0;row<2;row++)for(let i=0;i<4;i++){const bag=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.65,4,8),mats.sand);bag.rotation.z=Math.PI/2;bag.position.set(x+(i-1.5)*.62,.28+row*.48,z+(row%2)*.22);bag.castShadow=true;scene.add(bag)}obstacles.push({x,z,w:3,d:1.1})}
sandbags(-13,13);sandbags(14,-13);
for(let side of [-1,1]){for(let i=0;i<12;i++){const x=side*34+i*.0,z=-20+i*3;const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.6,.12),mats.steel);post.position.set(x, .8,z);scene.add(post)}const rail=new THREE.Mesh(new THREE.BoxGeometry(.13,.13,34),mats.steel);rail.position.set(side*34,.95,-3.5);scene.add(rail)}

const player={pos:new THREE.Vector3(0,1.68,8),yaw:0,pitch:0,hp:100,speed:8.2};
camera.position.copy(player.pos);
const weapons=[
{name:'PULSE RIFLE',mag:30,reserve:150,rate:.13,damage:1,color:0xffd16a,spread:.004},
{name:'SCATTER BLASTER',mag:8,reserve:56,rate:.58,damage:2,color:0xff875d,spread:.04},
{name:'ARC CARBINE',mag:18,reserve:108,rate:.27,damage:2,color:0x72eaff,spread:.009}
];let wi=0,ammo=30,reserve=150,reloadT=0,cool=0;
const weaponAmmo=weapons.map(w=>({ammo:w.mag,reserve:w.reserve}));
const weaponRig=new THREE.Group();camera.add(weaponRig);scene.add(camera);
function makeWeapon(){
 while(weaponRig.children.length){const o=weaponRig.children[0];weaponRig.remove(o);if(o.geometry)o.geometry.dispose();}
 const w=weapons[wi],dark=mat(0x202a30,.32,.65),metal=mat(0x647078,.28,.72),rubber=mat(0x252a2b,.92),sleeve=mat(0x465344),glove=mat(0x282e2b,.95);
 function part(geo,material,pos,rot){const m=new THREE.Mesh(geo,material);m.position.set(...pos);if(rot)m.rotation.set(...rot);m.castShadow=true;weaponRig.add(m);return m}
 // First-person forearms, gloves, receiver, stock, handguard, magazine and optic.
 part(new THREE.CapsuleGeometry(.115,.62,5,10),sleeve,[-.06,-.48,-.48],[0,0,-.28]);
 part(new THREE.CapsuleGeometry(.115,.58,5,10),sleeve,[.49,-.48,-.35],[0,0,.32]);
 part(new THREE.BoxGeometry(.22,.15,.22),glove,[.04,-.31,-.85],[.2,0,0]);
 part(new THREE.BoxGeometry(.22,.15,.22),glove,[.43,-.31,-.75],[.2,0,0]);
 part(new THREE.BoxGeometry(.27,.22,.78),mat(wi===2?0x28535b:0x303b40,.3,.62),[.30,-.27,-.67]);
 part(new THREE.BoxGeometry(.19,.18,.38),rubber,[.30,-.27,-.19]);
 part(new THREE.BoxGeometry(.22,.19,.38),dark,[.30,-.25,-1.12]);
 part(new THREE.CylinderGeometry(.035,.045,.62,14),metal,[.30,-.23,-1.48],[Math.PI/2,0,0]);
 part(new THREE.CylinderGeometry(.052,.045,.11,14),dark,[.30,-.23,-1.82],[Math.PI/2,0,0]);
 part(new THREE.BoxGeometry(.15,.34,.22),dark,[.30,-.51,-.66],[-.12,0,0]);
 part(new THREE.BoxGeometry(.08,.07,.45),metal,[.30,-.13,-.94]);
 part(new THREE.BoxGeometry(.12,.12,.17),dark,[.30,-.045,-.83]);
 const glow=new THREE.PointLight(w.color,0,1.4);glow.position.set(.30,-.23,-1.9);weaponRig.add(glow);weaponRig.userData.glow=glow;weaponRig.userData.base=weaponRig.position.clone();
}
makeWeapon();

let enemies=[],projectiles=[],tracers=[],particles=[],score=0,wave=1,spawnT=0,running=false,last=0,fireHeld=false,walkClock=0,footClock=0,damageFlash=0;
const ui={wave:by('wave'),score:by('score'),health:by('health'),ammo:by('ammo'),reserve:by('reserve'),weapon:by('weaponName'),toast:by('toast'),start:by('startScreen')};
function by(id){return document.getElementById(id)}
function hud(){ui.wave.textContent=wave;ui.score.textContent=score;ui.health.textContent=Math.max(0,Math.ceil(player.hp));ui.ammo.textContent=ammo;ui.reserve.textContent=reserve;ui.weapon.textContent=weapons[wi].name}
function toast(t){ui.toast.textContent=t;ui.toast.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>ui.toast.style.display='none',1250)}
// Lightweight synthesized sound effects; no external audio files required.
let audio=null;
function audioReady(){if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)()}if(audio.state==='suspended')audio.resume()}
function tone(freq,dur,type='sine',vol=.04,endFreq=null){if(!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);if(endFreq)o.frequency.exponentialRampToValueAtTime(endFreq,audio.currentTime+dur);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+dur);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+dur)}
function noise(dur=.12,vol=.035){if(!audio)return;let n=Math.floor(audio.sampleRate*dur),b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);let s=audio.createBufferSource(),g=audio.createGain();s.buffer=b;g.gain.value=vol;s.connect(g);g.connect(audio.destination);s.start()}
function sfx(kind){if(!audio)return;if(kind==='shot'){tone(105,.075,'sawtooth',.07,45);noise(.09,.055)}if(kind==='reload'){tone(420,.07,'square',.025,250);setTimeout(()=>tone(650,.08,'square',.025,360),260)}if(kind==='hit'){tone(190,.12,'triangle',.04,80)}if(kind==='down'){tone(260,.18,'sawtooth',.04,60)}if(kind==='empty')tone(120,.045,'square',.025,100);if(kind==='enemy'){tone(340,.12,'triangle',.018,210)}}
function enemyModel(){
 const g=new THREE.Group(),arms=[],legs=[],upperArms=[],lowerArms=[];
 const uniform=mat(0x465440,.96),armor=mat(0x303a35,.9),dark=mat(0x252c29,.95),skin=mat(0xb98d6b,.95),helmetMat=mat(0x35463b,.9),web=mat(0x202923,.95);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,6,12),uniform);torso.position.y=1.18;torso.castShadow=true;g.add(torso);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.62,.62,.34),armor);vest.position.set(0,1.22,-.045);vest.castShadow=true;g.add(vest);
 const chestPlate=new THREE.Mesh(new THREE.BoxGeometry(.43,.36,.055),mat(0x59614a));chestPlate.position.set(0,1.28,-.225);g.add(chestPlate);
 for(let side of [-1,1]){const pouch=new THREE.Mesh(new THREE.BoxGeometry(.17,.22,.13),web);pouch.position.set(side*.23,1.02,-.24);g.add(pouch)}
 const belt=new THREE.Mesh(new THREE.BoxGeometry(.64,.13,.35),web);belt.position.set(0,.82,0);g.add(belt);
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.42,.58,.25),mat(0x354235));pack.position.set(0,1.24,.22);g.add(pack);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.18,10),skin);neck.position.y=1.64;g.add(neck);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,18,16),skin);head.position.set(0,1.88,-.015);head.castShadow=true;g.add(head);
 const nose=new THREE.Mesh(new THREE.BoxGeometry(.07,.1,.09),skin);nose.position.set(0,1.86,-.235);g.add(nose);
 const eyeMat=mat(0x171b18);for(let side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,8),eyeMat);eye.position.set(side*.085,1.92,-.22);g.add(eye)}
 const helmet=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12,0,Math.PI*2,0,Math.PI/2),helmetMat);helmet.position.set(0,2.02,0);g.add(helmet);
 const brim=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.055,16),dark);brim.position.set(0,1.99,0);g.add(brim);
 // Shoulder, elbow and hip pivots allow a readable human gait.
 for(const side of [-1,1]){
  const shoulder=new THREE.Group();shoulder.position.set(side*.39,1.43,-.015);g.add(shoulder);upperArms.push(shoulder);
  const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.36,5,9),uniform);upper.position.y=-.23;upper.rotation.z=side*.16;upper.castShadow=true;shoulder.add(upper);
  const elbow=new THREE.Group();elbow.position.set(0,-.43,-.015);shoulder.add(elbow);lowerArms.push(elbow);
  const fore=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.32,5,9),uniform);fore.position.y=-.19;fore.castShadow=true;elbow.add(fore);
  const glove=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),dark);glove.position.set(0,-.39,-.02);elbow.add(glove);
  const hip=new THREE.Group();hip.position.set(side*.18,.79,0);g.add(hip);legs.push(hip);
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.43,5,9),uniform);thigh.position.y=-.25;thigh.castShadow=true;hip.add(thigh);
  const knee=new THREE.Group();knee.position.set(0,-.49,-.005);hip.add(knee);
  const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.4,5,9),dark);shin.position.y=-.22;shin.castShadow=true;knee.add(shin);
  const boot=new THREE.Mesh(new THREE.BoxGeometry(.22,.14,.38),dark);boot.position.set(0,-.46,-.085);boot.castShadow=true;knee.add(boot);
  hip.userData.knee=knee;
 }
 // Small rifle carried across the chest.
 const gun=new THREE.Group();const receiver=new THREE.Mesh(new THREE.BoxGeometry(.12,.13,.52),dark);receiver.position.set(.16,1.28,-.29);receiver.rotation.y=-.28;gun.add(receiver);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.42,8),metal);barrel.rotation.x=Math.PI/2;barrel.rotation.y=-.28;barrel.position.set(.16,1.3,-.68);gun.add(barrel);
 const mag=new THREE.Mesh(new THREE.BoxGeometry(.09,.22,.12),dark);mag.position.set(.15,1.13,-.31);gun.add(mag);g.add(gun);
 g.userData={arms:upperArms,legs,lowerArms,gun};return g;
}
function spawnEnemy(){let a=rand(0,Math.PI*2),r=rand(30,47),g=enemyModel();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);scene.add(g);enemies.push({g,hp:4+Math.floor(wave/3),speed:rand(1.1,1.55)+wave*.035,attack:rand(1.1,2.1),phase:rand(0,6)})}
function enemyFire(e){
 const start=e.g.position.clone().add(new THREE.Vector3(0,1.35,0));const target=player.pos.clone().add(new THREE.Vector3(0,-.25,0));const dir=target.sub(start).normalize();
 const m=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xff784f}));m.position.copy(start);scene.add(m);projectiles.push({m,v:dir.multiplyScalar(17),life:2.6});sfx('enemy');
}
function muzzle(){let light=weaponRig.userData.glow;light.intensity=4;setTimeout(()=>{if(light)light.intensity=0},55);let p=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),new THREE.MeshBasicMaterial({color:weapons[wi].color}));p.position.set(.34,-.23,-1.4);weaponRig.add(p);setTimeout(()=>weaponRig.remove(p),65)}
function shoot(){if(!running||reloadT>0||cool>0)return;if(ammo<=0){sfx('empty');toast('خشاب خالی است؛ خشاب‌گذاری کن');return}audioReady();let w=weapons[wi];ammo--;cool=w.rate;sfx('shot');muzzle();weaponRig.position.z=.09;const dir=new THREE.Vector3();camera.getWorldDirection(dir);dir.x+=rand(-w.spread,w.spread);dir.y+=rand(-w.spread,w.spread);dir.z+=rand(-w.spread,w.spread);dir.normalize();const ray=new THREE.Raycaster(camera.position,dir,0,72);let hits=ray.intersectObjects(enemies.map(e=>e.g),true);let end=camera.position.clone().add(dir.clone().multiplyScalar(55));if(hits.length){end.copy(hits[0].point);let obj=hits[0].object;while(obj.parent&&!enemies.some(e=>e.g===obj))obj=obj.parent;let e=enemies.find(e=>e.g===obj);if(e){e.hp-=w.damage;sfx('hit');burst(end,w.color,5);if(e.hp<=0){scene.remove(e.g);enemies=enemies.filter(x=>x!==e);score+=10;sfx('down');burst(e.g.position.clone().add(new THREE.Vector3(0,1,0)),0xff9b64,13);hud()}}}const geo=new THREE.BufferGeometry().setFromPoints([camera.position.clone().add(dir.clone().multiplyScalar(.8)),end]);const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:w.color,transparent:true,opacity:.9}));scene.add(line);tracers.push({o:line,t:.07});hud()}
function burst(pos,color,n){for(let i=0;i<n;i++){let m=new THREE.Mesh(new THREE.SphereGeometry(rand(.025,.075),5,5),new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(pos);scene.add(m);particles.push({m,v:new THREE.Vector3(rand(-2,2),rand(.3,3),rand(-2,2)),life:rand(.18,.5)})}}
function reload(){if(reloadT||ammo===weapons[wi].mag||reserve<=0)return;audioReady();reloadT=1.05;sfx('reload');toast('در حال تعویض خشاب...')}
function switchWeapon(){weaponAmmo[wi]={ammo,reserve};wi=(wi+1)%weapons.length;ammo=weaponAmmo[wi].ammo;reserve=weaponAmmo[wi].reserve;makeWeapon();sfx('reload');hud();toast(weapons[wi].name)}
by('reload').onclick=reload;by('switch').onclick=switchWeapon;const sprintBtn=by('sprint');if(sprintBtn){sprintBtn.addEventListener('pointerdown',e=>{e.preventDefault();keys.shift=true;sprintBtn.classList.add('active')});['pointerup','pointercancel','pointerleave'].forEach(ev=>sprintBtn.addEventListener(ev,()=>{keys.shift=false;sprintBtn.classList.remove('active')}));}
const qualityBtn=by('quality');if(qualityBtn)qualityBtn.onclick=()=>{highQuality=!highQuality;renderer.setPixelRatio(Math.min(devicePixelRatio,highQuality?1.5:1));sun.castShadow=highQuality;renderer.shadowMap.enabled=highQuality;renderer.setSize(innerWidth,innerHeight);qualityBtn.textContent=highQuality?'گرافیک: بالا':'گرافیک: روان';toast(highQuality?'کیفیت گرافیک بالا':'حالت روان برای گوشی ضعیف‌تر')};by('fire').addEventListener('pointerdown',e=>{e.preventDefault();fireHeld=true;shoot()});['pointerup','pointercancel','pointerleave'].forEach(k=>by('fire').addEventListener(k,()=>fireHeld=false));
let keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='r')reload();if(['1','2','3'].includes(e.key)){weaponAmmo[wi]={ammo,reserve};wi=Number(e.key)-1;ammo=weaponAmmo[wi].ammo;reserve=weaponAmmo[wi].reserve;makeWeapon();hud()}});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
renderer.domElement.addEventListener('click',()=>{if(running&&matchMedia('(pointer:fine)').matches)shoot()});
let joy={x:0,y:0,active:false},look={active:false,x:0,y:0};const pad=by('movePad'),knob=by('moveKnob');
function joyMove(e){let r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy)||1,m=38;joy.x=dx/Math.max(l,m);joy.y=dy/Math.max(l,m);knob.style.transform=`translate(${Math.max(-m,Math.min(m,dx))}px,${Math.max(-m,Math.min(m,dy))}px)`}
pad.addEventListener('pointerdown',e=>{joy.active=true;pad.setPointerCapture(e.pointerId);joyMove(e)});pad.addEventListener('pointermove',e=>{if(joy.active)joyMove(e)});function joyStop(){joy.active=false;joy.x=joy.y=0;knob.style.transform='translate(0,0)'}pad.addEventListener('pointerup',joyStop);pad.addEventListener('pointercancel',joyStop);
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&e.clientX>innerWidth*.38){look.active=true;look.x=e.clientX;look.y=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}});renderer.domElement.addEventListener('pointermove',e=>{if(look.active){let dx=e.clientX-look.x,dy=e.clientY-look.y;player.yaw-=dx*.004;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.003,-.7,.7);look.x=e.clientX;look.y=e.clientY}else if(e.pointerType==='mouse'&&running){player.yaw-=e.movementX*.0025;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.002,-.7,.7)}});renderer.domElement.addEventListener('pointerup',()=>look.active=false);renderer.domElement.addEventListener('pointercancel',()=>look.active=false);
function blocked(x,z){return obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.5&&Math.abs(z-o.z)<o.d/2+.5)}
function start(){audioReady();weaponAmmo.forEach((a,i)=>{a.ammo=weapons[i].mag;a.reserve=weapons[i].reserve});score=0;wave=1;player.hp=100;player.pos.set(0,1.68,8);player.yaw=0;player.pitch=0;ammo=weapons[0].mag;reserve=weapons[0].reserve;wi=0;makeWeapon();enemies.forEach(e=>scene.remove(e.g));enemies=[];projectiles.forEach(p=>{scene.remove(p.m);p.m.geometry.dispose();p.m.material.dispose()});projectiles=[];tracers.forEach(t=>scene.remove(t.o));tracers=[];particles.forEach(p=>scene.remove(p.m));particles=[];for(let i=0;i<5;i++)spawnEnemy();running=true;ui.start.style.display='none';hud();last=performance.now();requestAnimationFrame(loop)}
by('start').onclick=start;
const forward=new THREE.Vector3(),right=new THREE.Vector3();
function update(dt){let sprint=!!keys.shift;let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y,st=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;forward.set(-Math.sin(player.yaw),0,-Math.cos(player.yaw));right.set(Math.cos(player.yaw),0,-Math.sin(player.yaw));let moving=Math.hypot(f,st)>.12;let move=forward.multiplyScalar(f).add(right.multiplyScalar(st));if(move.length()>1)move.normalize();let speed=player.speed*(sprint?1.48:1);let nx=player.pos.x+move.x*speed*dt,nz=player.pos.z+move.z*speed*dt;
if(moving){walkClock+=dt*(sprint?13:8);footClock-=dt;if(footClock<=0){footClock=sprint?.29:.43;if(audio&&Math.random()>.35){tone(75,.035,'triangle',.008,45)}}}if(!blocked(nx,player.pos.z))player.pos.x=THREE.MathUtils.clamp(nx,-73,73);if(!blocked(player.pos.x,nz))player.pos.z=THREE.MathUtils.clamp(nz,-73,73);camera.position.copy(player.pos);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
const bob=moving?Math.sin(walkClock)* (sprint?.045:.025):0;
camera.position.y=player.pos.y+Math.abs(bob)*.55;
weaponRig.position.y=-.28+bob;weaponRig.rotation.z=moving?Math.sin(walkClock*.5)*.028:0;weaponRig.rotation.x=moving?Math.sin(walkClock)*.012:0;
if(cool>0)cool-=dt;if(fireHeld&&cool<=0)shoot();if(reloadT>0){reloadT-=dt;if(reloadT<=0){let n=Math.min(weapons[wi].mag-ammo,reserve);ammo+=n;reserve-=n;hud()}}weaponRig.position.x+=(.34-weaponRig.position.x)*Math.min(1,dt*12);weaponRig.position.y+=(-.28-weaponRig.position.y)*Math.min(1,dt*12);weaponRig.position.z+=(0-weaponRig.position.z)*Math.min(1,dt*18);
spawnT-=dt;if(spawnT<=0&&enemies.length<Math.min(6+wave,15)){spawnEnemy();spawnT=Math.max(.65,2.1-wave*.08)}
for(const e of enemies){
 let dx=player.pos.x-e.g.position.x,dz=player.pos.z-e.g.position.z,d=Math.hypot(dx,dz)||1;
 e.g.rotation.y=Math.atan2(-dx,-dz);e.phase+=dt*(d>7?10:2.5);
 const moving=d>7,gait=moving?Math.sin(e.phase)*.72:Math.sin(e.phase)*.045;
 for(let k=0;k<2;k++){const leg=e.g.userData.legs[k];leg.rotation.x=gait*(k===0?1:-1);leg.userData.knee.rotation.x=Math.max(0,-gait)*.65;e.g.userData.arms[k].rotation.x=moving?-gait*(k===0?1:-1)*.45:-.65;e.g.userData.lowerArms[k].rotation.x=-.35;}
 if(moving){let x=e.g.position.x+dx/d*e.speed*dt,z=e.g.position.z+dz/d*e.speed*dt;if(!blocked(x,e.g.position.z))e.g.position.x=x;if(!blocked(e.g.position.x,z))e.g.position.z=z;}
 else if(d>2.3){e.attack-=dt;if(e.attack<=0){enemyFire(e);e.attack=rand(1.35,2.35)}}
 else {player.hp-=9*dt;if(player.hp<=0){player.hp=0;running=false;ui.start.style.display='grid';document.querySelector('.panel p').textContent=`پایان بازی · امتیاز شما: ${score}`;by('start').textContent='بازی دوباره';}hud()}
}
for(const p of projectiles){p.life-=dt;p.m.position.addScaledVector(p.v,dt);if(p.m.position.distanceTo(player.pos)<.85){p.life=0;player.hp=Math.max(0,player.hp-9);damageFlash=.25;hud();burst(p.m.position,0xff725a,7);if(player.hp<=0){running=false;ui.start.style.display='grid';document.querySelector('.panel p').textContent=`پایان بازی · امتیاز شما: ${score}`;by('start').textContent='بازی دوباره';}}}
projectiles=projectiles.filter(p=>{if(p.life<=0){scene.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();return false}return true});
if(damageFlash>0)damageFlash-=dt;const vignette=by('damageVignette');if(vignette)vignette.style.opacity=String(Math.max(0,damageFlash/.25)*.9);

if(enemies.length===0){wave++;for(let i=0;i<Math.min(4+wave,10);i++)spawnEnemy();hud();toast('موج جدید دشمن‌ها!')}
for(const t of tracers)t.t-=dt;tracers=tracers.filter(t=>{if(t.t<=0){scene.remove(t.o);t.o.geometry.dispose();t.o.material.dispose();return false}return true});
for(const p of particles){p.life-=dt;p.m.position.addScaledVector(p.v,dt);p.v.y-=5*dt;p.m.scale.multiplyScalar(.985);p.m.material.opacity=Math.max(0,p.life*2)}particles=particles.filter(p=>{if(p.life<=0){scene.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();return false}return true})}
function loop(now){if(!running)return;let dt=Math.min((now-last)/1000,.04);last=now;update(dt);renderer.render(scene,camera);requestAnimationFrame(loop)}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener('resize',resize);hud();renderer.render(scene,camera);
