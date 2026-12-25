import {
  ArcRotateCamera, Color3, Color4, DirectionalLight, Engine, HemisphericLight,
  Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3
} from '@babylonjs/core';
import './style.css';

type HeroId = 'ignis' | 'frost' | 'noctis';
type EnemyKind = 'crawler' | 'runner' | 'brute' | 'wisp' | 'boss';
type Hero = { id: HeroId; name: string; title: string; description: string; robe: Color3; trim: Color3; passive: string };
type Foe = {
  root: TransformNode; hp: number; maxHp: number; speed: number; touch: number;
  xp: number; kind: EnemyKind; elite: boolean; alive: boolean; hitCooldown: number;
};
type Projectile = { mesh: Mesh; target: Foe; damage: number; speed: number; life: number };
type Orb = { mesh: Mesh; value: number };
type Effect = { mesh: Mesh; life: number; maxLife: number; growth?: number };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const safeGet = (key: string, fallback: string) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const safeSet = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Storage can be unavailable in private mode. */ } };

const heroes: Hero[] = [
  { id: 'ignis', name: 'IGNIS', title: 'Flammenrufer', description: 'Mehr Feuerschaden. Brennt sich durch jede Horde.', robe: new Color3(.36,.14,.12), trim: new Color3(1,.43,.12), passive: '+25 % Feuerschaden' },
  { id: 'frost', name: 'FROST', title: 'Runenwächterin', description: 'Stärkere Frostnova und sichere Kontrolle.', robe: new Color3(.12,.27,.43), trim: new Color3(.35,.9,1), passive: '+35 % Frostschaden' },
  { id: 'noctis', name: 'NOCTIS', title: 'Schattenrufer', description: 'Nährt sich an besiegten Kreaturen.', robe: new Color3(.22,.15,.38), trim: new Color3(.72,.42,1), passive: 'Heilt alle 8 Kills' }
];
let selectedHero: Hero = heroes[0];

const canvas = $<HTMLCanvasElement>('renderCanvas');
const engine = new Engine(canvas, true, { antialias: true, adaptToDeviceRatio: true, powerPreference: 'high-performance' });
const scene = new Scene(engine);
scene.clearColor = new Color4(.025,.045,.055,1);
scene.fogMode = Scene.FOGMODE_EXP;
scene.fogColor = new Color3(.025,.045,.055);
scene.fogDensity = .009;
const camera = new ArcRotateCamera('camera', -Math.PI/2, 1.03, 23, Vector3.Zero(), scene);
camera.lowerRadiusLimit = 19;
camera.upperRadiusLimit = 27;
camera.inputs.clear();
const ambient = new HemisphericLight('forest-ambient', new Vector3(0,1,0), scene);
ambient.intensity = .82;
const moon = new DirectionalLight('moonlight', new Vector3(-.4,-1,.3), scene);
moon.position.set(12,20,-9);
moon.intensity = .85;

function material(name: string, color: Color3, emissive = Color3.Black(), alpha = 1): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = color;
  m.emissiveColor = emissive;
  m.alpha = alpha;
  return m;
}
const groundMat = material('deep moss', new Color3(.09,.17,.13));
const barkMat = material('ancient bark', new Color3(.19,.12,.09));
const leafMat = material('dark pine', new Color3(.045,.15,.105));
const leafLightMat = material('pine highlights', new Color3(.08,.22,.14));
const stoneMat = material('old stones', new Color3(.24,.29,.29));
const shadowMat = material('shadow hide', new Color3(.12,.13,.19));
const eyeMat = material('rift eyes', new Color3(1,.26,.09), new Color3(.9,.08,.015));
const fireMat = material('ember', new Color3(1,.35,.08), new Color3(1,.16,.015));
const iceMat = material('glacial light', new Color3(.28,.88,1), new Color3(.12,.55,.95));
const goldMat = material('ancient gold', new Color3(.88,.64,.27), new Color3(.2,.12,.03));
const xpMat = material('experience', new Color3(.28,.95,.9), new Color3(.08,.52,.56));
const eliteMat = material('elite aura', new Color3(.86,.2,.13), new Color3(.35,.025,.01), .45);
const floor = MeshBuilder.CreateGround('arena', { width: 120, height: 120, subdivisions: 2 }, scene);
floor.material = groundMat;

for (let i=0; i<54; i++) {
  const angle = i * 2.399;
  const radius = 16 + (i % 9) * 2.45;
  const x = Math.cos(angle)*radius, z = Math.sin(angle)*radius;
  const trunk = MeshBuilder.CreateCylinder('tree trunk', { height: 2.6, diameter: .55, tessellation: 7 }, scene);
  trunk.position.set(x,1.3,z); trunk.material = barkMat;
  const crown = MeshBuilder.CreateSphere('pine crown', { diameter: 3.2, segments: 5 }, scene);
  crown.position.set(x,3.25,z); crown.scaling.y = 1.2; crown.material = i%3===0 ? leafLightMat : leafMat;
  if (i%4===0) {
    const stone = MeshBuilder.CreatePolyhedron('mossy stone', { type: 1, size: .9 }, scene);
    stone.position.set(x+1.6,.38,z-1.2); stone.scaling.y=.65; stone.material=stoneMat;
  }
}
for (let i=0;i<12;i++) {
  const a=i*Math.PI/6, r=8.5;
  const rune=MeshBuilder.CreateTorus('ancient rune', { diameter:.7, thickness:.07, tessellation:12 }, scene);
  rune.position.set(Math.cos(a)*r,.08,Math.sin(a)*r); rune.rotation.x=Math.PI/2; rune.material=goldMat;
}

const player = new TransformNode('spellbound mage', scene);
let playerBody: Mesh;
let playerHead: Mesh;
let playerTrim: StandardMaterial;
function buildPlayer() {
  player.getChildMeshes().forEach(m=>m.dispose());
  const robeMat=material('hero robe',selectedHero.robe);
  playerTrim=material('hero sigil',selectedHero.trim,selectedHero.trim.scale(.18));
  playerBody=MeshBuilder.CreateCylinder('traveller robe',{height:1.35,diameterTop:.42,diameterBottom:.92,tessellation:9},scene);
  playerBody.parent=player;playerBody.position.y=.69;playerBody.material=robeMat;
  const hem=MeshBuilder.CreateTorus('robe hem',{diameter:.72,thickness:.075,tessellation:16},scene);
  hem.parent=player;hem.position.y=.16;hem.material=playerTrim;
  const belt=MeshBuilder.CreateTorus('mage belt',{diameter:.66,thickness:.065,tessellation:16},scene);
  belt.parent=player;belt.position.y=.54;belt.material=goldMat;
  for(const side of [-1,1]){
    const sleeve=MeshBuilder.CreateCylinder('mage sleeve',{height:.72,diameterTop:.2,diameterBottom:.25,tessellation:8},scene);
    sleeve.parent=player;sleeve.position.set(side*.38,1.02,.08);sleeve.rotation.z=side*-.38;sleeve.material=robeMat;
    const hand=MeshBuilder.CreateSphere('mage hand',{diameter:.2,segments:8},scene);
    hand.parent=player;hand.position.set(side*.51,.69,.1);hand.material=material('hand skin',new Color3(.76,.56,.42));
    const boot=MeshBuilder.CreateCylinder('mage boot',{height:.38,diameter:.23,tessellation:8},scene);
    boot.parent=player;boot.position.set(side*.2,.12,.08);boot.material=barkMat;
  }
  playerHead=MeshBuilder.CreateSphere('traveller face',{diameter:.5,segments:12},scene);
  playerHead.parent=player;playerHead.position.y=1.54;playerHead.material=material('warm face',new Color3(.76,.56,.42));
  const hat=MeshBuilder.CreateCylinder('traveller hat',{height:.72,diameterTop:0,diameterBottom:.9,tessellation:9},scene);
  hat.parent=player;hat.position.y=2.08;hat.material=playerTrim;
  const band=MeshBuilder.CreateTorus('hat band',{diameter:.73,thickness:.07,tessellation:16},scene);
  band.parent=player;band.position.y=1.91;band.material=goldMat;
  const staff=MeshBuilder.CreateCylinder('spell staff',{height:1.9,diameter:.09,tessellation:8},scene);
  staff.parent=player;staff.position.set(.56,.86,.12);staff.rotation.z=-.12;staff.material=barkMat;
  const gem=MeshBuilder.CreateSphere('staff gem',{diameter:.35,segments:10},scene);
  gem.parent=player;gem.position.set(.56,1.85,.12);gem.material=playerTrim;
}
buildPlayer();

const foes: Foe[] = [];
const projectiles: Projectile[] = [];
const orbs: Orb[] = [];
const effects: Effect[] = [];
type MetaKey='power'|'vitality'|'haste';
type MetaLevels={power:number;vitality:number;haste:number};
function loadMeta():MetaLevels {
  try {
    const value=JSON.parse(safeGet('riftbound-meta','{}')) as Partial<MetaLevels>;
    return {power:Math.max(0,Math.min(10,Number(value.power)||0)),vitality:Math.max(0,Math.min(10,Number(value.vitality)||0)),haste:Math.max(0,Math.min(10,Number(value.haste)||0))};
  } catch { return {power:0,vitality:0,haste:0}; }
}
let metaLevels:MetaLevels=loadMeta();
const metaBaseCost:Record<MetaKey,number>={power:45,vitality:55,haste:60};
let pendingLevelUps=0;
let running=false,paused=false,elapsed=0,hp=100,maxHp=100,level=1,xp=0,xpNeed=7,kills=0,runGold=0;
let moveSpeed=6.2,fireDamage=12,fireRate=1.05,projectileCount=1,magnetRadius=5.5;
let frostDamage=15,frostCooldown=8.5,frostRadius=5.5,lightningDamage=13,lightningTargets=3;
let critChance=.08,damageReduction=0;
let fireTimer=0,frostTimer=3,lightningTimer=5,spawnTimer=0,eliteTimer=33,invulnerability=0;
let bossSpawned=false,boss:Foe|null=null,noctisHealCounter=0,bossPhase=0,bossAttackTimer=7,bossTelegraphTimer=0,bossAttackPosition:Vector3|null=null,bossSummonTimer=10;
let currentWave=0;
let killBest=Number(safeGet('riftbound-best-kills','0'));
let goldBank=Number(safeGet('riftbound-gold','0'));
let bestTime=Number(safeGet('riftbound-best-time','0'));
const keys=new Set<string>();

window.addEventListener('keydown',e=>{
  keys.add(e.key.toLowerCase());
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key)) e.preventDefault();
  if(e.key==='Escape'||e.key.toLowerCase()==='p') togglePause();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));

let joyX=0,joyZ=0,pointerId:number|null=null;
const joystick=$('joystick'),knob=$('knob');
function updateJoystick(e:PointerEvent) {
  const r=joystick.getBoundingClientRect();
  const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
  const length=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,43/length);
  joyX=dx/43*scale;joyZ=dy/43*scale;
  knob.style.transform='translate('+joyX*34+'px,'+joyZ*34+'px)';
}
function stopJoystick(){pointerId=null;joyX=0;joyZ=0;knob.style.transform='translate(0,0)';}
joystick.addEventListener('pointerdown',e=>{pointerId=e.pointerId;joystick.setPointerCapture(pointerId);updateJoystick(e);});
joystick.addEventListener('pointermove',e=>{if(pointerId===e.pointerId)updateJoystick(e);});
joystick.addEventListener('pointerup',stopJoystick);
joystick.addEventListener('pointercancel',stopJoystick);

function randomEnemyKind():EnemyKind {
  const r=Math.random();
  if(elapsed>145&&r<.2)return 'wisp';
  if(elapsed>90&&r<.43)return 'brute';
  if(elapsed>38&&r<.72)return 'runner';
  return 'crawler';
}
function makeEnemy(kind:EnemyKind,elite=false):Foe {
  const root=new TransformNode('rift creature',scene);
  const stats={
    crawler:{hp:30,speed:2.25,touch:8,xp:1,size:.95},
    runner:{hp:21,speed:3.85,touch:7,xp:1,size:.75},
    brute:{hp:82,speed:1.25,touch:17,xp:3,size:1.5},
    wisp:{hp:42,speed:2.7,touch:11,xp:2,size:1.05},
    boss:{hp:390,speed:1.65,touch:24,xp:14,size:3.4}
  }[kind];
  const hpScale=1+Math.max(0,elapsed-60)*.0015;
  const maxHp=stats.hp*hpScale*(elite?2.35:1);
  const body=kind==='brute'
    ? MeshBuilder.CreateBox('brute shell',{size:stats.size},scene)
    : kind==='boss'
      ? MeshBuilder.CreatePolyhedron('rift titan',{type:1,size:stats.size},scene)
      : MeshBuilder.CreateSphere('creature shell',{diameter:stats.size,segments:kind==='wisp'?10:8},scene);
  body.parent=root;body.position.y=stats.size*.58;
  body.scaling.y=kind==='boss'?1.25:kind==='wisp'?1.2:1;
  body.material=kind==='wisp'?iceMat:kind==='boss'?eliteMat:shadowMat;
  const eyes=MeshBuilder.CreateSphere('creature eyes',{diameter:kind==='boss'?.48:.2,segments:8},scene);
  eyes.parent=root;eyes.position.set(0,stats.size*.72,-stats.size*.38);eyes.material=eyeMat;
  if(kind==='boss'){
    for(const side of [-1,1]){
      const horn=MeshBuilder.CreateCylinder('titan horn',{height:1.4,diameterTop:0,diameterBottom:.5,tessellation:6},scene);
      horn.parent=root;horn.position.set(side*1.05,2.4,.15);horn.rotation.z=side*-.5;horn.material=goldMat;
    }
  }
  if(elite||kind==='boss'){
    const aura=MeshBuilder.CreateTorus('rift aura',{diameter:stats.size*1.7,thickness:.12,tessellation:24},scene);
    aura.parent=root;aura.position.y=.12;aura.rotation.x=Math.PI/2;aura.material=eliteMat;
  }
  const angle=Math.random()*Math.PI*2,r=18+Math.random()*5;
  root.position.set(player.position.x+Math.cos(angle)*r,0,player.position.z+Math.sin(angle)*r);
  const foe:Foe={root,hp:maxHp,maxHp,speed:stats.speed*(elite?1.12:1),touch:stats.touch*(elite?1.4:1),xp:stats.xp*(elite?4:1),kind,elite,alive:true,hitCooldown:0};
  foes.push(foe);
  return foe;
}
function makeOrb(position:Vector3,value=1) {
  const mesh=MeshBuilder.CreatePolyhedron('mana shard',{type:1,size:value>1?.42:.27},scene);
  mesh.position=position.add(new Vector3(0,.35,0));mesh.material=value>1?goldMat:xpMat;
  orbs.push({mesh,value});
}
function burst(position:Vector3,mat:StandardMaterial,count=6) {
  for(let i=0;i<count;i++){
    const spark=MeshBuilder.CreateSphere('spell sparks',{diameter:.12+Math.random()*.15,segments:5},scene);
    spark.position=position.clone();spark.material=mat;
    const velocity=new Vector3((Math.random()-.5)*5,Math.random()*3,(Math.random()-.5)*5);
    (spark as Mesh & {metadata?:unknown}).metadata={velocity};
    effects.push({mesh:spark,life:.45,maxLife:.45});
  }
}
function makeRing(position:Vector3,diameter:number,mat:StandardMaterial) {
  const ring=MeshBuilder.CreateTorus('spell shockwave',{diameter,thickness:.16,tessellation:48},scene);
  ring.position=position.clone();ring.position.y=.16;ring.rotation.x=Math.PI/2;ring.scaling.setAll(.15);
  effects.push({mesh:ring,life:.52,maxLife:.52,growth:2.8});
}
function makeBossTelegraph(position:Vector3) {
  const ring=MeshBuilder.CreateTorus('titan ground warning',{diameter:8.2,thickness:.2,tessellation:48},scene);
  ring.position=position.clone();ring.position.y=.13;ring.rotation.x=Math.PI/2;ring.material=eyeMat;
  ring.scaling.setAll(.94);
  effects.push({mesh:ring,life:1.05,maxLife:1.05,growth:.08});
}
function killEnemy(foe:Foe) {
  if(!foe.alive)return;
  foe.alive=false;
  const index=foes.indexOf(foe);if(index>=0)foes.splice(index,1);
  const pos=foe.root.position.clone();
  burst(pos,foe.kind==='wisp'?iceMat:foe.kind==='boss'?goldMat:fireMat,foe.kind==='boss'?22:7);
  foe.root.dispose();
  makeOrb(pos,foe.xp);
  const reward=foe.kind==='boss'?100:foe.elite?12:1;
  runGold+=reward;
  kills++;
  if(foe.kind==='boss'){
    boss=null;
    endRun(true);
  }
  if(selectedHero.id==='noctis'){
    noctisHealCounter++;
    if(noctisHealCounter>=8){noctisHealCounter=0;hp=Math.min(maxHp,hp+8);showToast('Schattenraub: +8 Leben');}
  }
}
function nearestEnemies(limit=1):Foe[] {
  return foes.filter(f=>f.alive).sort((a,b)=>Vector3.DistanceSquared(a.root.position,player.position)-Vector3.DistanceSquared(b.root.position,player.position)).slice(0,limit);
}
function shoot(target:Foe) {
  for(let n=0;n<projectileCount;n++){
    const bolt=MeshBuilder.CreateSphere('emberbolt',{diameter:.34,segments:8},scene);
    bolt.material=fireMat;
    const spread=(n-(projectileCount-1)/2)*.13;
    bolt.position=player.position.add(new Vector3(spread,1.1,.2));
    const critical=Math.random()<critChance?1.85:1;
    projectiles.push({mesh:bolt,target,damage:fireDamage*(n===0?1:.72)*critical,speed:13,life:3.5});
  }
}
function chainLightning() {
  const targets=nearestEnemies(lightningTargets);
  if(!targets.length)return;
  let previous=player.position.add(new Vector3(0,1.2,0));
  targets.forEach((foe,index)=>{
    const end=foe.root.position.add(new Vector3(0,.65,0));
    const points=[previous.clone(),Vector3.Lerp(previous,end,.28).add(new Vector3((Math.random()-.5)*1.2,.3,(Math.random()-.5)*1.2)),end.clone()];
    const line=MeshBuilder.CreateLines('chain lightning',{points},scene);
    line.color=new Color3(.38,.78,1);line.alpha=.95;
    effects.push({mesh:line,life:.2,maxLife:.2});
    foe.hp-=lightningDamage*(index===0?1:.72);
    burst(end,iceMat,4);
    if(foe.hp<=0)killEnemy(foe);
    previous=end;
  });
}
function frostNova() {
  const radius=frostRadius;
  makeRing(player.position,radius*2,iceMat);
  foes.slice().forEach(foe=>{
    if(Vector3.Distance(foe.root.position,player.position)<radius){
      foe.hp-=frostDamage*(selectedHero.id==='frost'?1.35:1);
      foe.speed*=.68;
      if(foe.hp<=0)killEnemy(foe);
    }
  });
  showToast('FROSTNOVA');
}
function showToast(message:string) {
  const node=$('toast');node.textContent=message;node.classList.add('visible');
  window.clearTimeout(Number(node.dataset.timer||0));
  node.dataset.timer=String(window.setTimeout(()=>node.classList.remove('visible'),1300));
}
type Upgrade={id:string;name:string;desc:string;icon:string;apply:()=>void};
const upgrades:Upgrade[]=[
  {id:'ember',name:'Überhitzter Kern',desc:'+28 % Schaden für Feuerkugeln.',icon:'✹',apply:()=>fireDamage*=1.28},
  {id:'haste',name:'Arkane Hast',desc:'Feuerkugeln 16 % schneller wirken.',icon:'⌁',apply:()=>fireRate=Math.max(.38,fireRate*.84)},
  {id:'volley',name:'Doppelter Funke',desc:'Eine zusätzliche Feuerkugel pro Salve.',icon:'✦',apply:()=>projectileCount=Math.min(5,projectileCount+1)},
  {id:'vitality',name:'Lebensrune',desc:'+20 maximales Leben und heilt 20.',icon:'♥',apply:()=>{maxHp+=20;hp=Math.min(maxHp,hp+20);}},
  {id:'swift',name:'Windschritt',desc:'+12 % Bewegungsgeschwindigkeit.',icon:'➤',apply:()=>moveSpeed*=1.12},
  {id:'magnet',name:'Seelensog',desc:'Sammelt Kristalle aus größerer Entfernung.',icon:'◉',apply:()=>magnetRadius+=2.2},
  {id:'frost',name:'Tiefenfrost',desc:'+35 % Frostschaden.',icon:'❄',apply:()=>frostDamage*=1.35},
  {id:'storm',name:'Sturmleiter',desc:'+1 Ziel für Kettenblitz, +25 % Schaden.',icon:'ϟ',apply:()=>{lightningTargets=Math.min(7,lightningTargets+1);lightningDamage*=1.25;}},
  {id:'nova',name:'Runenabkürzung',desc:'Frostnova lädt 18 % schneller auf.',icon:'✧',apply:()=>frostCooldown=Math.max(3.2,frostCooldown*.82)},
  {id:'ward',name:'Runenpanzer',desc:'Reduziert erlittenen Kontaktschaden um 12 %.',icon:'◈',apply:()=>damageReduction=Math.min(.48,damageReduction+.12)},
  {id:'focus',name:'Arkaner Fokus',desc:'+6 % kritische Trefferchance für Zauber.',icon:'✧',apply:()=>critChance=Math.min(.48,critChance+.06)},
  {id:'novaRadius',name:'Frostkreis',desc:'Frostnova trifft einen größeren Bereich.',icon:'❄',apply:()=>frostRadius+=1.1}
];
function chooseLevelUp() {
  if(pendingLevelUps>0)pendingLevelUps--;
  paused=true;
  $('levelup').classList.remove('hidden');
  const wrap=$('upgrades');wrap.innerHTML='';
  const pool=upgrades.slice().sort(()=>Math.random()-.5).slice(0,3);
  pool.forEach(up=>{
    const button=document.createElement('button');button.className='upgrade';
    button.innerHTML='<span class="upgrade-icon">'+up.icon+'</span><strong>'+up.name+'</strong><small>'+up.desc+'</small>';
    button.addEventListener('click',()=>{
      up.apply();showToast(up.name);updateHUD();
      if(pendingLevelUps>0)chooseLevelUp();
      else{$('levelup').classList.add('hidden');paused=false;}
    });
    wrap.append(button);
  });
}
function gainExperience(value:number) {
  xp+=value;
  let levelsGained=0;
  while(xp>=xpNeed){xp-=xpNeed;level++;xpNeed=Math.ceil(xpNeed*1.27+1);levelsGained++;}
  pendingLevelUps+=levelsGained;
  if(!paused&&pendingLevelUps>0)chooseLevelUp();
}
function updateHUD() {
  $('health').textContent='LEBEN '+Math.ceil(hp)+' / '+maxHp;
  $('healthFill').style.width=Math.max(0,hp/maxHp*100)+'%';
  $('level').textContent='LEVEL '+level;
  $('xpFill').style.width=Math.min(100,xp/xpNeed*100)+'%';
  $('time').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
  $('kills').textContent=String(kills);$('runGold').textContent=String(runGold);
  $('goldBank').textContent=String(goldBank);
  $('fireCooldown').textContent='✹ '+Math.max(0,fireRate-fireTimer).toFixed(1)+'s';
  $('lightningCooldown').textContent='ϟ '+Math.max(0,5.8-lightningTimer).toFixed(1)+'s';
  $('frostCooldown').textContent='❄ '+Math.max(0,frostCooldown-frostTimer).toFixed(1)+'s';
  if(boss&&boss.alive){
    $('bossHud').classList.remove('hidden');
    $('bossHealth').style.width=Math.max(0,boss.hp/boss.maxHp*100)+'%';
    $('bossLabel').textContent='RISS-TITAN · '+Math.ceil(boss.hp)+' HP';
  } else $('bossHud').classList.add('hidden');
}
function clearRunObjects() {
  foes.splice(0).forEach(f=>{f.alive=false;f.root.dispose();});
  projectiles.splice(0).forEach(p=>p.mesh.dispose());
  orbs.splice(0).forEach(o=>o.mesh.dispose());
  effects.splice(0).forEach(e=>e.mesh.dispose());
}
function resetRun() {
  clearRunObjects();player.position.set(0,0,0);camera.setTarget(Vector3.Zero());
  elapsed=0;maxHp=100+metaLevels.vitality*12;hp=maxHp;level=1;xp=0;xpNeed=7;kills=0;runGold=0;pendingLevelUps=0;
  moveSpeed=6.2;fireDamage=(selectedHero.id==='ignis'?15:12)*(1+metaLevels.power*.075);fireRate=Math.max(.55,1.05-metaLevels.haste*.035);projectileCount=1;magnetRadius=5.5;
  frostDamage=(selectedHero.id==='frost'?20:15)*(1+metaLevels.power*.075);frostCooldown=8.5;frostRadius=5.5;lightningDamage=13*(1+metaLevels.power*.075);lightningTargets=3;
  critChance=.08;damageReduction=0;
  fireTimer=0;frostTimer=3;lightningTimer=5;spawnTimer=0;eliteTimer=33;invulnerability=0;
  bossSpawned=false;boss=null;bossPhase=0;bossAttackTimer=7;bossTelegraphTimer=0;bossAttackPosition=null;bossSummonTimer=10;currentWave=0;noctisHealCounter=0;paused=false;running=true;
  $('menu').classList.add('hidden');$('result').classList.add('hidden');$('pauseScreen').classList.add('hidden');$('levelup').classList.add('hidden');
  $('hud').classList.remove('hidden');$('stats').classList.remove('hidden');$('joystick').classList.remove('hidden');$('abilityBar').classList.remove('hidden');$('objective').classList.remove('hidden');$('bossHud').classList.add('hidden');
  $('objective').textContent='ÜBERLEBE 05:00 · DER RISS ERWACHT';
  updateHUD();
}
function endRun(won:boolean) {
  if(!running)return;
  running=false;paused=true;
  $('hud').classList.add('hidden');$('stats').classList.add('hidden');$('joystick').classList.add('hidden');$('abilityBar').classList.add('hidden');$('objective').classList.add('hidden');$('bossHud').classList.add('hidden');
  goldBank+=runGold;safeSet('riftbound-gold',String(goldBank));
  $('goldMenu').textContent=String(goldBank);$('bestMenu').textContent=String(Math.max(killBest,kills));updateShopUI();
  killBest=Math.max(killBest,kills);bestTime=Math.max(bestTime,Math.floor(elapsed));
  safeSet('riftbound-best-kills',String(killBest));safeSet('riftbound-best-time',String(bestTime));
  $('resultTitle').textContent=won?'DER RISS IST VERSIEGELT':'DIE NACHT HAT GEWONNEN';
  $('resultText').textContent='Zeit '+$('time').textContent+' · Besiegt '+kills+' · Runen-Gold +'+runGold;
  $('resultBest').textContent='BESTLEISTUNG · '+killBest+' KILLS · '+goldBank+' GOLD';
  $('result').classList.remove('hidden');
}
function togglePause() {
  if(!running||$('levelup').classList.contains('hidden')===false)return;
  paused=!paused;$('pauseScreen').classList.toggle('hidden',!paused);
}
$('start').addEventListener('click',resetRun);
$('again').addEventListener('click',resetRun);
$('pause').addEventListener('click',togglePause);
$('resume').addEventListener('click',()=>{paused=false;$('pauseScreen').classList.add('hidden');});
$('quit').addEventListener('click',()=>{running=false;paused=false;$('pauseScreen').classList.add('hidden');$('hud').classList.add('hidden');$('stats').classList.add('hidden');$('joystick').classList.add('hidden');$('abilityBar').classList.add('hidden');$('objective').classList.add('hidden');$('menu').classList.remove('hidden');});
$('heroGrid').querySelectorAll<HTMLButtonElement>('[data-hero]').forEach(button=>{
  button.addEventListener('click',()=>{
    const found=heroes.find(hero=>hero.id===button.dataset.hero);if(!found)return;
    selectedHero=found;buildPlayer();
    $('heroGrid').querySelectorAll('[data-hero]').forEach(b=>b.classList.toggle('selected',b===button));
    $('heroPassive').textContent=selectedHero.name+' · '+selectedHero.passive;
  });
});
$('heroPassive').textContent=selectedHero.name+' · '+selectedHero.passive;
$('goldMenu').textContent=String(goldBank);
$('bestMenu').textContent=String(killBest);
function metaCost(key:MetaKey){return Math.round(metaBaseCost[key]*Math.pow(1.65,metaLevels[key]));}
function updateShopUI(){
  $('shopGold').textContent='DEIN GOLD · '+goldBank;
  const items:[MetaKey,string,string][]=[
    ['power','Arkane Macht','+7,5 % Zauberschaden pro Stufe'],
    ['vitality','Lebenssegen','+12 maximale Lebenspunkte pro Stufe'],
    ['haste','Schnellere Runen','Zauber wirken etwas häufiger']
  ];
  items.forEach(([key,name,desc])=>{
    const button=$('buy-'+key) as HTMLButtonElement;
    const cost=metaCost(key);
    button.innerHTML='<strong>'+name+'</strong><small>'+desc+'</small><em>STUFE '+metaLevels[key]+' · '+cost+' GOLD</em>';
    button.disabled=goldBank<cost||metaLevels[key]>=10;
  });
  $('goldMenu').textContent=String(goldBank);$('bestMenu').textContent=String(killBest);
}
function buyMeta(key:MetaKey){
  const cost=metaCost(key);
  if(metaLevels[key]>=10||goldBank<cost){showToast('NICHT GENUG GOLD');return;}
  goldBank-=cost;metaLevels[key]++;
  safeSet('riftbound-gold',String(goldBank));safeSet('riftbound-meta',JSON.stringify(metaLevels));
  updateShopUI();showToast('VERBESSERUNG FREIGESCHALTET');
}
$('openShop').addEventListener('click',()=>{$('shopScreen').classList.remove('hidden');updateShopUI();});
$('closeShop').addEventListener('click',()=>$('shopScreen').classList.add('hidden'));
$('buy-power').addEventListener('click',()=>buyMeta('power'));
$('buy-vitality').addEventListener('click',()=>buyMeta('vitality'));
$('buy-haste').addEventListener('click',()=>buyMeta('haste'));
updateShopUI();
$('resultBack').addEventListener('click',()=>{ $('result').classList.add('hidden');$('menu').classList.remove('hidden');updateShopUI(); });

engine.runRenderLoop(()=>{
  const dt=Math.min(engine.getDeltaTime()/1000,.04);
  if(running&&!paused){
    elapsed+=dt;spawnTimer+=dt;fireTimer+=dt;frostTimer+=dt;lightningTimer+=dt;invulnerability=Math.max(0,invulnerability-dt);eliteTimer-=dt;
    const x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joyX;
    const z=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joyZ;
    const move=new Vector3(x,0,z);if(move.length()>1)move.normalize();
    player.position.addInPlace(move.scale(moveSpeed*dt));
    player.position.x=Math.max(-48,Math.min(48,player.position.x));player.position.z=Math.max(-48,Math.min(48,player.position.z));
    player.position.y=Math.sin(elapsed*3.1)*.045;
    if(move.lengthSquared()>.01)player.rotation.y=Math.atan2(move.x,move.z);
    camera.setTarget(Vector3.Lerp(camera.getTarget(),player.position,Math.min(1,dt*4)));

    const normalInterval=Math.max(.48,1.28-elapsed*.0012);
    if(elapsed<300&&spawnTimer>=normalInterval&&foes.length<58){
      spawnTimer=0;makeEnemy(randomEnemyKind());
    }
    if(eliteTimer<=0&&elapsed<300&&foes.length<55){eliteTimer=36;makeEnemy(randomEnemyKind(),true);}
    const wave=Math.min(5,Math.floor(elapsed/60)+1);
    if(wave!==currentWave&&elapsed<300){currentWave=wave;$('objective').textContent='WELLE '+wave+' / 5 · ÜBERLEBE BIS 05:00';if(wave>1)showToast('WELLE '+wave);}
    if(elapsed>=300&&!bossSpawned){
      bossSpawned=true;boss=makeEnemy('boss');$('objective').textContent='BESIEGE DEN RISS-TITAN';showToast('DER RISS-TITAN ERWACHT');
    }
    if(boss&&boss.alive){
      if(bossPhase===0&&boss.hp<=boss.maxHp*.55){bossPhase=1;boss.speed*=1.22;bossAttackTimer=2;showToast('RISS-TITAN · PHASE II');}
      if(bossPhase===1&&boss.hp<=boss.maxHp*.25){bossPhase=2;boss.speed*=1.22;bossAttackTimer=1;showToast('RISS-TITAN · LETZTE PHASE');}
      bossAttackTimer-=dt;
      if(bossAttackTimer<=0&&bossTelegraphTimer<=0){
        bossAttackPosition=player.position.clone();bossTelegraphTimer=.95;
        bossAttackTimer=bossPhase>=2?3.8:bossPhase===1?5.2:7.6;
        makeBossTelegraph(bossAttackPosition);showToast('VORSICHT · RISS-SCHLAG');
      }
      if(bossTelegraphTimer>0){
        bossTelegraphTimer-=dt;
        if(bossTelegraphTimer<=0&&bossAttackPosition){
          if(Vector3.Distance(player.position,bossAttackPosition)<3.9){
            hp-=bossPhase>=2?42:bossPhase===1?34:26;invulnerability=1.05;
            burst(player.position.add(new Vector3(0,1,0)),eyeMat,14);showToast('RISS-SCHLAG GETROFFEN');
            if(hp<=0){hp=0;updateHUD();endRun(false);}
          }
          bossAttackPosition=null;
        }
      }
      if(bossPhase>0){
        bossSummonTimer-=dt;
        if(bossSummonTimer<=0&&foes.length<54){
          bossSummonTimer=bossPhase>=2?8:12;makeEnemy('runner');makeEnemy('wisp');
          showToast('DER TITAN BESCHWÖRT DIENER');
        }
      }
    }
    if(bossSpawned&&elapsed>=540&&boss?.alive){endRun(false);}

    if(fireTimer>=fireRate&&foes.length){
      fireTimer=0;const target=nearestEnemies(1)[0];if(target)shoot(target);
    }
    if(lightningTimer>=5.8){lightningTimer=0;chainLightning();}
    if(frostTimer>=frostCooldown){frostTimer=0;frostNova();}

    for(const foe of foes.slice()){
      if(!foe.alive)continue;
      foe.root.position.y=Math.sin(elapsed*2.4+foe.root.position.x)*.055;
      foe.hitCooldown=Math.max(0,foe.hitCooldown-dt);
      const delta=player.position.subtract(foe.root.position);delta.y=0;
      const distance=delta.length();
      if(distance>1.45){delta.normalize();foe.root.position.addInPlace(delta.scale(foe.speed*dt));foe.root.rotation.y=Math.atan2(delta.x,delta.z);}
      else if(foe.hitCooldown<=0&&invulnerability<=0){
        hp-=Math.max(3,foe.touch*(1-damageReduction));foe.hitCooldown=.9;invulnerability=.68;
        burst(player.position.add(new Vector3(0,1,0)),eyeMat,5);
        if(hp<=0){hp=0;updateHUD();endRun(false);break;}
      }
    }
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i];p.life-=dt;
      if(!p.target.alive||p.life<=0){p.mesh.dispose();projectiles.splice(i,1);continue;}
      const destination=p.target.root.position.add(new Vector3(0,.65,0));
      const direction=destination.subtract(p.mesh.position);
      if(direction.length()<.58){
        p.target.hp-=p.damage;burst(destination,fireMat,3);p.mesh.dispose();projectiles.splice(i,1);
        if(p.target.hp<=0)killEnemy(p.target);
      }else p.mesh.position.addInPlace(direction.normalize().scale(p.speed*dt));
    }
    for(let i=orbs.length-1;i>=0;i--){
      const orb=orbs[i],target=player.position.add(new Vector3(0,.65,0));
      const delta=target.subtract(orb.mesh.position),distance=delta.length();
      if(distance<1.2){
        gainExperience(orb.value);orb.mesh.dispose();orbs.splice(i,1);
      }else if(distance<magnetRadius){
        delta.normalize();orb.mesh.position.addInPlace(delta.scale(9*dt));
      }else orb.mesh.rotation.y+=dt*1.8;
    }
    for(let i=effects.length-1;i>=0;i--){
      const effect=effects[i];effect.life-=dt;
      const metadata=(effect.mesh as Mesh & {metadata?:{velocity:Vector3}}).metadata;
      if(metadata?.velocity){effect.mesh.position.addInPlace(metadata.velocity.scale(dt));metadata.velocity.y-=7*dt;}
      if(effect.growth)effect.mesh.scaling.addInPlace(new Vector3(dt*effect.growth,dt*effect.growth,dt*effect.growth));
      if(effect.life<=0){effect.mesh.dispose();effects.splice(i,1);}
    }
    if(playerBody&&invulnerability>0)playerBody.visibility=.55;else if(playerBody)playerBody.visibility=1;
    updateHUD();
  }
  scene.render();
});
window.addEventListener('resize',()=>engine.resize());
(window as Window & { __RIFTBOUND_BOOTED__?: boolean }).__RIFTBOUND_BOOTED__ = true;

document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&running&&!paused)togglePause();
});
if('serviceWorker' in navigator&&import.meta.env.PROD){
  const registerWorker = () => {
    const scriptUrl = new URL('sw.js?v=0.3.1', document.baseURI);
    const scopePath = new URL('.', document.baseURI).pathname;
    navigator.serviceWorker.register(scriptUrl, { scope: scopePath, updateViaCache: 'none' })
      .then(registration => registration.update().catch(() => undefined))
      .catch(error => console.warn('Service worker registration failed', error));
  };
  if(document.readyState === 'complete') registerWorker();
  else window.addEventListener('load', registerWorker, { once: true });
  document.addEventListener('visibilitychange', () => {
    if(!document.hidden) navigator.serviceWorker.getRegistration().then(registration => registration?.update()).catch(() => undefined);
  });
}
