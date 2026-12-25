import {
  ArcRotateCamera, Color3, Color4, DirectionalLight, DynamicTexture, Engine, GlowLayer, HemisphericLight, PointLight,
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
engine.setHardwareScalingLevel(window.matchMedia('(max-width: 760px)').matches ? 1.15 : 1);
const scene = new Scene(engine);
scene.clearColor = new Color4(.035,.065,.067,1);
scene.fogMode = Scene.FOGMODE_EXP;
scene.fogColor = new Color3(.055,.105,.09);
scene.fogDensity = .0068;
const camera = new ArcRotateCamera('camera', -Math.PI/2, .92, 28, Vector3.Zero(), scene);
camera.lowerRadiusLimit = 25;camera.upperRadiusLimit = 31;
camera.inputs.clear();
const ambient = new HemisphericLight('forest-ambient', new Vector3(0,1,0), scene);
ambient.intensity=.9;ambient.diffuse=new Color3(.72,.86,.75);ambient.groundColor=new Color3(.12,.17,.15);
const moon = new DirectionalLight('canopy-light',new Vector3(-.4,-1,.3),scene);moon.position.set(12,24,-9);moon.intensity=1.05;
const altarLight = new PointLight('rift altar glow',new Vector3(0,4,17),scene);altarLight.diffuse=new Color3(.42,.8,.67);altarLight.intensity=1.35;altarLight.range=18;
const spellGlow=new GlowLayer('spell glow',scene,{blurKernelSize:24});spellGlow.intensity=.55;

function material(name: string, color: Color3, emissive = Color3.Black(), alpha = 1): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = color;
  m.emissiveColor = emissive;
  m.alpha = alpha;
  return m;
}
const groundMat=material('moss ground',new Color3(.36,.43,.31));
const barkMat=material('ancient bark',new Color3(.2,.12,.075));
const leafMat=material('emerald canopy',new Color3(.045,.17,.105));
const leafLightMat=material('jade canopy',new Color3(.11,.29,.16));
const leafDarkMat=material('pine shadow',new Color3(.035,.105,.085));
const stoneMat=material('weathered slate',new Color3(.31,.36,.33));
const stoneLightMat=material('rune stone',new Color3(.48,.49,.39));
const shadowMat=material('rift hide',new Color3(.12,.13,.19));
const eyeMat=material('rift eyes',new Color3(1,.26,.09),new Color3(.9,.08,.015));
const fireMat=material('ember',new Color3(1,.35,.08),new Color3(1,.16,.015));
const iceMat=material('glacial light',new Color3(.28,.88,1),new Color3(.12,.55,.95));
const goldMat=material('ancient gold',new Color3(.88,.64,.27),new Color3(.2,.12,.03));
const xpMat=material('experience',new Color3(.28,.95,.9),new Color3(.08,.52,.56));
const eliteMat=material('elite aura',new Color3(.86,.2,.13),new Color3(.35,.025,.01),.45);
const violetMat=material('void amethyst',new Color3(.42,.18,.72),new Color3(.24,.055,.5));
const fernMat=material('fern green',new Color3(.14,.35,.19));
const flowerMat=material('willow flower',new Color3(.65,.86,.49),new Color3(.12,.3,.04));
const ARENA_RADIUS=22;
const groundTexture=new DynamicTexture('forest-floor-texture',{width:1024,height:1024},scene,false);
const ctx=groundTexture.getContext() as unknown as CanvasRenderingContext2D,grad=ctx.createRadialGradient(512,512,40,512,512,560);
grad.addColorStop(0,'#526047');grad.addColorStop(.34,'#45553e');grad.addColorStop(.68,'#304535');grad.addColorStop(1,'#172d28');
ctx.fillStyle=grad;ctx.fillRect(0,0,1024,1024);
for(let i=0;i<1800;i++){const x=Math.random()*1024,y=Math.random()*1024,r=1+Math.random()*9;ctx.fillStyle=Math.random()>.5?'rgba(130,145,86,.12)':'rgba(9,24,18,.18)';ctx.beginPath();ctx.ellipse(x,y,r*1.7,r,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();}
ctx.strokeStyle='rgba(104,83,54,.36)';ctx.lineWidth=86;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(500,1040);ctx.bezierCurveTo(435,800,600,710,510,520);ctx.bezierCurveTo(420,340,585,240,540,-30);ctx.stroke();
groundTexture.update(false);groundMat.diffuseTexture=groundTexture;groundMat.diffuseColor=Color3.White();groundMat.specularColor=new Color3(.045,.06,.035);
const floor=MeshBuilder.CreateGround('verfluchter-wald',{width:76,height:76,subdivisions:2},scene);floor.material=groundMat;
function createTree(x:number,z:number,scale:number,variant:number){
 const tree=new TransformNode('old forest tree',scene);tree.position.set(x,0,z);tree.scaling.setAll(scale);
 const trunk=MeshBuilder.CreateCylinder('twisted trunk',{height:4.7,diameterTop:.42,diameterBottom:1.05,tessellation:7},scene);trunk.parent=tree;trunk.position.y=2.35;trunk.material=barkMat;
 for(const side of [-1,1]){
  const root=MeshBuilder.CreateCylinder('root flare',{height:1.7,diameterTop:.22,diameterBottom:.72,tessellation:5},scene);root.parent=tree;root.position.set(side*.42,.63,.08);root.rotation.z=side*-.42;root.material=barkMat;
  const branch=MeshBuilder.CreateCylinder('old branch',{height:2.25,diameterTop:.12,diameterBottom:.34,tessellation:6},scene);branch.parent=tree;branch.position.set(side*.66,3.25,.04);branch.rotation.z=side*.82;branch.material=barkMat;
 }
 for(let layer=0;layer<3;layer++){const crown=MeshBuilder.CreateCylinder('layered canopy',{height:2.8-layer*.25,diameterTop:.05,diameterBottom:4.5-layer*.45,tessellation:7},scene);crown.parent=tree;crown.position.y=4.2+layer*1.42;crown.material=variant===0?leafMat:variant===1?leafLightMat:leafDarkMat;}
 const knot=MeshBuilder.CreateSphere('tree knot',{diameter:.28,segments:7},scene);knot.parent=tree;knot.position.set(0,2.1,-.49);knot.material=variant===2?violetMat:flowerMat;
}
for(let i=0;i<28;i++){const a=i*2.399+(Math.random()-.5)*.24,r=25+Math.random()*7;createTree(Math.cos(a)*r,Math.sin(a)*r,.82+Math.random()*.55,i%3);}
function createFern(x:number,z:number,scale=1){const fern=new TransformNode('fern cluster',scene);fern.position.set(x,.04,z);fern.scaling.setAll(scale);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=MeshBuilder.CreateCylinder('fern frond',{height:1.35,diameterTop:.015,diameterBottom:.22,tessellation:5},scene);leaf.parent=fern;leaf.position.set(Math.cos(a)*.42,.42,Math.sin(a)*.42);leaf.rotation.z=-Math.cos(a)*.7;leaf.rotation.x=Math.sin(a)*.7;leaf.material=fernMat;}}
for(let i=0;i<14;i++){const a=i*2.4,r=18+Math.random()*5;createFern(Math.cos(a)*r,Math.sin(a)*r,.7+Math.random()*.5);}
for(let i=0;i<10;i++){const a=i*2.1,r=12+Math.random()*8,x=Math.cos(a)*r,z=Math.sin(a)*r;const rock=MeshBuilder.CreatePolyhedron('forest boulder',{type:1,size:.8+Math.random()*.8},scene);rock.position.set(x,.45,z);rock.scaling.y=.65;rock.rotation.set(Math.random()*.4,Math.random()*Math.PI,Math.random()*.3);rock.material=stoneMat;if(i%3===0){const stem=MeshBuilder.CreateCylinder('glow mushroom stem',{height:.45,diameter:.12},scene);stem.position.set(x+.8,.22,z+.45);stem.material=stoneLightMat;const cap=MeshBuilder.CreateSphere('glow mushroom cap',{diameter:.5,segments:8},scene);cap.position.set(x+.8,.48,z+.45);cap.scaling.y=.48;cap.material=violetMat;}}
for(let i=0;i<22;i++){const a=i*Math.PI*2/22,r=7.1+(i%3)*.18;const stone=MeshBuilder.CreateBox('broken circle stone',{width:.95+Math.random()*.45,height:.28,depth:.7},scene);stone.position.set(Math.cos(a)*r,.13,Math.sin(a)*r);stone.rotation.y=-a;stone.rotation.z=(Math.random()-.5)*.12;stone.material=i%4===0?stoneLightMat:stoneMat;}
for(let i=0;i<10;i++){const a=i*Math.PI/5,r=5.1;const rune=MeshBuilder.CreateTorus('ancient ground rune',{diameter:.9,thickness:.075,tessellation:16},scene);rune.position.set(Math.cos(a)*r,.12,Math.sin(a)*r);rune.rotation.x=Math.PI/2;rune.material=i%2===0?goldMat:flowerMat;}
const portalRing=MeshBuilder.CreateTorus('ancient rift portal',{diameter:4.8,thickness:.24,tessellation:48},scene);portalRing.position.set(0,3.1,17.4);portalRing.material=violetMat;
const portalBase=MeshBuilder.CreateCylinder('portal plinth',{height:.5,diameter:5.8,tessellation:12},scene);portalBase.position.set(0,.25,17.4);portalBase.material=stoneMat;
for(const side of [-1,1]){const pillar=MeshBuilder.CreateCylinder('portal stone pillar',{height:4.2,diameterTop:.6,diameterBottom:1.05,tessellation:7},scene);pillar.position.set(side*2.45,2.1,17.4);pillar.material=stoneLightMat;const cap=MeshBuilder.CreatePolyhedron('portal crown stone',{type:1,size:.95},scene);cap.position.set(side*2.45,4.35,17.4);cap.material=goldMat;}
const arenaEdge=MeshBuilder.CreateTorus('glade boundary',{diameter:48,thickness:.16,tessellation:96},scene);arenaEdge.position.y=.07;arenaEdge.rotation.x=Math.PI/2;arenaEdge.material=stoneLightMat;

const player = new TransformNode('spellbound mage', scene);
let playerBody: Mesh;
let playerHead: Mesh;
let playerTrim: StandardMaterial;
function buildPlayer() {
  player.getChildMeshes().forEach(m=>m.dispose());
  const robeMat=material('hero robe',selectedHero.robe),trimMat=material('hero trim',selectedHero.trim,selectedHero.trim.scale(.22));
  playerTrim=trimMat;
  const skinMat=material('hero skin',new Color3(.76,.58,.44));
  const metalMat=material('hero armor',selectedHero.id==='frost'?new Color3(.44,.67,.76):selectedHero.id==='noctis'?new Color3(.24,.19,.34):new Color3(.58,.28,.16));
  const part=(mesh:Mesh,pos:Vector3,mat:StandardMaterial,rot?:Vector3)=>{mesh.parent=player;mesh.position.copyFrom(pos);mesh.material=mat;if(rot)mesh.rotation.copyFrom(rot);return mesh;};
  playerBody=part(MeshBuilder.CreateCylinder('tailored robe',{height:1.35,diameterTop:.42,diameterBottom:1.05,tessellation:12},scene),new Vector3(0,.72,0),robeMat);
  const cape=part(MeshBuilder.CreateCylinder('cloak mantle',{height:1.45,diameterTop:.34,diameterBottom:1.18,tessellation:10},scene),new Vector3(0,.73,.2),material('cloak shadow',selectedHero.robe.scale(.64)));cape.rotation.z=.05;
  part(MeshBuilder.CreateTorus('embroidered robe hem',{diameter:.88,thickness:.075,tessellation:24},scene),new Vector3(0,.18,0),trimMat);
  part(MeshBuilder.CreateTorus('engraved belt',{diameter:.69,thickness:.075,tessellation:24},scene),new Vector3(0,.58,0),goldMat);
  part(MeshBuilder.CreateSphere('chest sigil armor',{diameter:.63,segments:10},scene),new Vector3(0,1.15,-.34),metalMat);
  playerHead=part(MeshBuilder.CreateSphere('hero face',{diameter:.52,segments:12},scene),new Vector3(0,1.62,0),skinMat);
  const hood=part(MeshBuilder.CreateSphere('deep hood',{diameter:.9,segments:10},scene),new Vector3(0,1.82,.13),robeMat);hood.scaling.set(.72,.86,.58);
  part(MeshBuilder.CreateBox('mask plate',{width:.45,height:.22,depth:.16},scene),new Vector3(0,1.53,-.34),material('hero mask',selectedHero.id==='noctis'?new Color3(.12,.085,.19):new Color3(.2,.17,.15)));
  const element=selectedHero.id==='frost'?iceMat:selectedHero.id==='noctis'?violetMat:fireMat;
  for(const side of [-1,1]){
    part(MeshBuilder.CreateSphere('mage eye',{diameter:.11,segments:8},scene),new Vector3(side*.13,1.68,-.425),element);
    const shoulder=part(MeshBuilder.CreateSphere('shoulder armor',{diameter:.48,segments:8},scene),new Vector3(side*.43,1.19,0),metalMat);shoulder.scaling.set(1,.68,.85);
    part(MeshBuilder.CreateCylinder('armored sleeve',{height:.75,diameterTop:.19,diameterBottom:.24,tessellation:8},scene),new Vector3(side*.49,.88,0),robeMat,new Vector3(0,0,side*-.28));
    part(MeshBuilder.CreateSphere('glove',{diameter:.22,segments:8},scene),new Vector3(side*.58,.49,-.02),metalMat);
    part(MeshBuilder.CreateCylinder('leather boot',{height:.4,diameter:.25,tessellation:8},scene),new Vector3(side*.22,.15,.02),barkMat);
  }
  const peak=part(MeshBuilder.CreateCylinder('crown point',{height:.72,diameterTop:0,diameterBottom:.62,tessellation:8},scene),new Vector3(0,2.22,.08),trimMat);peak.rotation.x=-.14;
  for(const side of [-1,1]){const shard=part(MeshBuilder.CreatePolyhedron('crystal crown',{type:1,size:.28},scene),new Vector3(side*.34,2.05,-.02),element);shard.scaling.set(.75,1.45,.75);shard.rotation.z=-side*.34;}
  part(MeshBuilder.CreateCylinder('runed staff',{height:2.05,diameter:.105,tessellation:9},scene),new Vector3(.72,.91,.16),barkMat,new Vector3(0,0,-.08));
  const staffGem=part(MeshBuilder.CreatePolyhedron('elemental staff crystal',{type:1,size:.38},scene),new Vector3(.72,1.98,.16),element);staffGem.rotation.z=.35;
  part(MeshBuilder.CreateTorus('staff ring',{diameter:.72,thickness:.07,tessellation:18},scene),new Vector3(.72,1.92,.16),goldMat);
  if(selectedHero.id==='frost'){for(let i=0;i<5;i++){const shard=part(MeshBuilder.CreateCylinder('ice spike',{height:.62,diameterTop:0,diameterBottom:.19,tessellation:6},scene),new Vector3((i-2)*.18,2.32,-.02),iceMat);shard.rotation.z=(i-2)*-.18;}}
  else if(selectedHero.id==='ignis'){for(const side of [-1,1]){const horn=part(MeshBuilder.CreateCylinder('fire horn',{height:.68,diameterTop:0,diameterBottom:.24,tessellation:7},scene),new Vector3(side*.42,2.02,.05),fireMat);horn.rotation.z=side*.42;}}
  else {const crest=part(MeshBuilder.CreateTorus('void crescent',{diameter:1.12,thickness:.13,tessellation:20},scene),new Vector3(0,2.06,.1),violetMat);crest.rotation.y=Math.PI/2;}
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
  e.preventDefault();const r=joystick.getBoundingClientRect();
  const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=Math.min(r.width,r.height)*.34,length=Math.hypot(dx,dy),scale=length>max?max/Math.max(1,length):1;
  const px=dx*scale,py=dy*scale;joyX=px/max;joyZ=py/max;if(Math.abs(joyX)<.08)joyX=0;if(Math.abs(joyZ)<.08)joyZ=0;
  knob.style.transform='translate(-50%, -50%) translate('+px+'px,'+py+'px)';
}
function stopJoystick(){pointerId=null;joyX=0;joyZ=0;knob.style.transform='translate(-50%, -50%)';}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();pointerId=e.pointerId;joystick.setPointerCapture(pointerId);updateJoystick(e);});
joystick.addEventListener('pointermove',e=>{if(pointerId===e.pointerId)updateJoystick(e);});
joystick.addEventListener('pointerup',stopJoystick);joystick.addEventListener('pointercancel',stopJoystick);joystick.addEventListener('lostpointercapture',stopJoystick);
window.addEventListener('blur',stopJoystick);

function randomEnemyKind():EnemyKind {
  const r=Math.random();
  if(elapsed>145&&r<.2)return 'wisp';
  if(elapsed>90&&r<.43)return 'brute';
  if(elapsed>38&&r<.72)return 'runner';
  return 'crawler';
}
function makeEnemy(kind:EnemyKind,elite=false):Foe {
  const root=new TransformNode('forest rift creature',scene);
  const stats={crawler:{hp:30,speed:2.25,touch:8,xp:1,size:1},runner:{hp:21,speed:3.85,touch:7,xp:1,size:.85},brute:{hp:82,speed:1.25,touch:17,xp:3,size:1.5},wisp:{hp:42,speed:2.7,touch:11,xp:2,size:1.1},boss:{hp:520,speed:1.55,touch:24,xp:14,size:3.4}}[kind];
  const hpScale=1+Math.max(0,elapsed-60)*.0015,maxHp=stats.hp*hpScale*(elite?2.35:1);
  const part=(mesh:Mesh,pos:Vector3,mat:StandardMaterial,rot?:Vector3)=>{mesh.parent=root;mesh.position.copyFrom(pos);mesh.material=mat;if(rot)mesh.rotation.copyFrom(rot);return mesh;};
  const hide=kind==='wisp'?violetMat:kind==='boss'?shadowMat:kind==='brute'?stoneMat:shadowMat;
  if(kind==='crawler'){
    part(MeshBuilder.CreateSphere('chitin shell',{diameter:1.15,segments:10},scene),new Vector3(0,.65,0),hide);
    part(MeshBuilder.CreateSphere('segmented abdomen',{diameter:.78,segments:8},scene),new Vector3(0,.42,.55),barkMat);
    for(let i=0;i<6;i++){const side=i%2===0?-1:1,forward=Math.floor(i/2)-1;const leg=part(MeshBuilder.CreateCylinder('jointed claw leg',{height:.95,diameterTop:.07,diameterBottom:.17,tessellation:6},scene),new Vector3(side*.52,.42,forward*.38),hide);leg.rotation.z=side*-.9;part(MeshBuilder.CreateCylinder('hooked claw',{height:.35,diameterTop:0,diameterBottom:.12,tessellation:5},scene),new Vector3(side*.86,.18,forward*.42),eliteMat,new Vector3(0,0,side*-.8));}
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('burning eye',{diameter:.2,segments:8},scene),new Vector3(side*.22,.8,-.47),eyeMat);part(MeshBuilder.CreateCylinder('chitin horn',{height:.55,diameterTop:0,diameterBottom:.2,tessellation:6},scene),new Vector3(side*.34,1.1,.02),goldMat,new Vector3(0,0,side*.25));}
  }else if(kind==='runner'){
    part(MeshBuilder.CreateCylinder('lean monster torso',{height:1.15,diameterTop:.38,diameterBottom:.68,tessellation:8},scene),new Vector3(0,.93,0),hide);
    part(MeshBuilder.CreateSphere('wolf skull',{diameter:.72,segments:9},scene),new Vector3(0,1.72,-.12),stoneLightMat);
    part(MeshBuilder.CreateBox('jaw plate',{width:.52,height:.2,depth:.45},scene),new Vector3(0,1.47,-.43),barkMat);
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('runner red eye',{diameter:.13,segments:8},scene),new Vector3(side*.2,1.78,-.43),eyeMat);part(MeshBuilder.CreateCylinder('bone horn',{height:.65,diameterTop:0,diameterBottom:.16,tessellation:6},scene),new Vector3(side*.25,2.16,-.1),goldMat,new Vector3(0,0,side*.3));part(MeshBuilder.CreateCylinder('long arm',{height:.88,diameterTop:.13,diameterBottom:.23,tessellation:7},scene),new Vector3(side*.48,.98,0),hide,new Vector3(0,0,side*-.48));part(MeshBuilder.CreateCylinder('long claw',{height:.45,diameterTop:0,diameterBottom:.14,tessellation:5},scene),new Vector3(side*.73,.52,-.08),goldMat,new Vector3(0,0,side*-.35));part(MeshBuilder.CreateCylinder('digitigrade leg',{height:.9,diameterTop:.15,diameterBottom:.24,tessellation:7},scene),new Vector3(side*.22,.34,.08),barkMat,new Vector3(0,0,side*.12));}
  }else if(kind==='brute'){
    part(MeshBuilder.CreateBox('stone brute torso',{width:1.65,height:1.8,depth:1.25},scene),new Vector3(0,1.04,0),hide);part(MeshBuilder.CreatePolyhedron('cracked chest crystal',{type:1,size:.5},scene),new Vector3(0,1.2,-.68),eyeMat);part(MeshBuilder.CreateBox('brute stone head',{width:.95,height:.72,depth:.82},scene),new Vector3(0,2.12,-.05),stoneLightMat);
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('brute ember eye',{diameter:.2,segments:8},scene),new Vector3(side*.22,2.17,-.48),eyeMat);part(MeshBuilder.CreatePolyhedron('boulder pauldron',{type:1,size:.72},scene),new Vector3(side*1.02,1.7,0),stoneMat);part(MeshBuilder.CreateCylinder('massive arm',{height:1.2,diameter:.54,tessellation:7},scene),new Vector3(side*1.02,.85,0),hide);part(MeshBuilder.CreateSphere('stone fist',{diameter:.64,segments:8},scene),new Vector3(side*1.08,.24,-.05),stoneLightMat);}
  }else if(kind==='wisp'){
    part(MeshBuilder.CreateSphere('spectral heart',{diameter:1.05,segments:12},scene),new Vector3(0,1.15,0),iceMat);part(MeshBuilder.CreateSphere('translucent veil',{diameter:1.55,segments:10},scene),new Vector3(0,1.15,0),material('wisp translucence',new Color3(.3,.55,.8),new Color3(.1,.22,.45),.28));
    const orbit=part(MeshBuilder.CreateTorus('floating rune orbit',{diameter:1.85,thickness:.1,tessellation:24},scene),new Vector3(0,1.15,0),violetMat);orbit.rotation.x=Math.PI/2;
    for(let i=0;i<4;i++)part(MeshBuilder.CreatePolyhedron('floating ice shard',{type:1,size:.22},scene),new Vector3(Math.cos(i*Math.PI/2)*.78,1.15+Math.sin(i*Math.PI/2)*.5,0),iceMat);
    for(const side of [-1,1])part(MeshBuilder.CreateSphere('spirit eye',{diameter:.14,segments:8},scene),new Vector3(side*.2,1.22,-.47),eyeMat);
  }else{
    part(MeshBuilder.CreateCylinder('titan lower armor',{height:1.4,diameterTop:1.05,diameterBottom:1.35,tessellation:8},scene),new Vector3(0,.78,0),hide);part(MeshBuilder.CreateCylinder('titan chestplate',{height:1.85,diameterTop:1.15,diameterBottom:1.65,tessellation:8},scene),new Vector3(0,2.1,0),stoneMat);part(MeshBuilder.CreatePolyhedron('titan rift heart',{type:1,size:.9},scene),new Vector3(0,2.25,-.85),eyeMat);part(MeshBuilder.CreateBox('titan helmet',{width:1.4,height:1.15,depth:1.1},scene),new Vector3(0,3.37,-.08),shadowMat);
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('titan burning eye',{diameter:.24,segments:8},scene),new Vector3(side*.28,3.31,-.8),eyeMat);part(MeshBuilder.CreateCylinder('titan horn',{height:1.55,diameterTop:0,diameterBottom:.42,tessellation:7},scene),new Vector3(side*.77,4.05,.08),goldMat,new Vector3(0,0,side*-.48));part(MeshBuilder.CreatePolyhedron('titan shoulder plate',{type:1,size:1.05},scene),new Vector3(side*1.17,2.65,0),stoneLightMat);part(MeshBuilder.CreateCylinder('titan gauntlet',{height:1.55,diameter:.62,tessellation:8},scene),new Vector3(side*1.1,1.72,0),hide);}
  }
  if(elite||kind==='boss'){const aura=part(MeshBuilder.CreateTorus('rift aura',{diameter:stats.size*1.7,thickness:.15,tessellation:32},scene),new Vector3(0,.12,0),eliteMat);aura.rotation.x=Math.PI/2;if(elite)for(let i=0;i<4;i++)part(MeshBuilder.CreateCylinder('elite crown spike',{height:.55,diameterTop:0,diameterBottom:.16,tessellation:6},scene),new Vector3(Math.cos(i*Math.PI/2)*.5,2.4,Math.sin(i*Math.PI/2)*.5),goldMat);}
  const angle=Math.random()*Math.PI*2,distance=16+Math.random()*4;let spawn=player.position.add(new Vector3(Math.cos(angle)*distance,0,Math.sin(angle)*distance));if(spawn.length()>ARENA_RADIUS-1)spawn=spawn.normalize().scale(ARENA_RADIUS-1);
  root.position.copyFrom(spawn);const foe:Foe={root,hp:maxHp,maxHp,speed:stats.speed*(elite?1.12:1),touch:stats.touch*(elite?1.4:1),xp:stats.xp*(elite?4:1),kind,elite,alive:true,hitCooldown:0};foes.push(foe);return foe;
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
  paused=true;$('levelup').classList.remove('hidden');
  const wrap=$('upgrades');wrap.innerHTML='';
  const pool=upgrades.slice().sort(()=>Math.random()-.5).slice(0,3);
  pool.forEach((up,index)=>{
    const roll=Math.random(),rarity=roll>.9?'episch':roll>.62?'selten':'gewöhnlich';
    const button=document.createElement('button');button.className='upgrade upgrade-card rarity-'+rarity;
    button.innerHTML='<span class="card-rarity">'+rarity+'</span><span class="upgrade-icon">'+up.icon+'</span><strong>'+up.name+'</strong><small>'+up.desc+'</small><em>KARTE '+(index+1)+'</em>';
    button.addEventListener('click',()=>{up.apply();showToast(up.name);updateHUD();if(pendingLevelUps>0)chooseLevelUp();else{$('levelup').classList.add('hidden');paused=false;}});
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
  $('objective').textContent='VERFLUCHTER WALD · WELLE 1';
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
$('openSettings').addEventListener('click',()=>openSettings('menu'));
$('pauseSettings').addEventListener('click',()=>openSettings('pause'));
$('settingsBack').addEventListener('click',closeSettings);
$('checkUpdates').addEventListener('click',()=>{void checkForUpdates(true);});
$('reloadApp').addEventListener('click',reloadAppNow);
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
    const horizontal=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joyX;
    const vertical=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joyZ;
    const screenRight=new Vector3(-Math.sin(camera.alpha),0,Math.cos(camera.alpha));
    const screenUp=new Vector3(-Math.cos(camera.alpha),0,-Math.sin(camera.alpha));
    const move=screenRight.scale(horizontal).addInPlace(screenUp.scale(-vertical));if(move.length()>1)move.normalize();
    player.position.addInPlace(move.scale(moveSpeed*dt));
    const radial=Math.hypot(player.position.x,player.position.z);
    if(radial>ARENA_RADIUS-1.2){const edge=player.position.normalize().scale(ARENA_RADIUS-1.2);player.position.x=edge.x;player.position.z=edge.z;}
    player.position.y=Math.sin(elapsed*3.1)*.045;
    if(move.lengthSquared()>.01)player.rotation.y=Math.atan2(-move.x,-move.z);
    camera.setTarget(Vector3.Lerp(camera.getTarget(),player.position,Math.min(1,dt*4)));

    const normalInterval=Math.max(.48,1.28-elapsed*.0012);
    if(elapsed<300&&spawnTimer>=normalInterval&&foes.length<34){
      spawnTimer=0;makeEnemy(randomEnemyKind());
    }
    if(eliteTimer<=0&&elapsed<300&&foes.length<32){eliteTimer=36;makeEnemy(randomEnemyKind(),true);}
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
        if(bossSummonTimer<=0&&foes.length<32){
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
      if(distance>1.45){delta.normalize();foe.root.position.addInPlace(delta.scale(foe.speed*dt));foe.root.rotation.y=Math.atan2(-delta.x,-delta.z);}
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

const BUILD_VERSION='0.4.3';
type SettingsOrigin='menu'|'pause';
let settingsOrigin:SettingsOrigin='menu';
let updateAvailable=false;
let updateCheckRunning=false;
let updateReloadScheduled=false;

function setUpdateStatus(message:string){
  const status=$('updateStatus');
  if(status)status.textContent=message;
  const button=$('checkUpdates') as HTMLButtonElement;
  if(button)button.textContent=updateAvailable?'UPDATE GEFUNDEN · NEU LADEN':'AUF UPDATES PRÜFEN';
}
function openSettings(origin:SettingsOrigin){
  settingsOrigin=origin;
  $('menu').classList.add('hidden');
  $('pauseScreen').classList.add('hidden');
  $('settingsScreen').classList.remove('hidden');
  $('settingsVersion').textContent='VERSION '+BUILD_VERSION;
  $('settingsCopyright').textContent='© 2026 RIFTBOUND · ALLE RECHTE VORBEHALTEN';
  setUpdateStatus(updateAvailable?'Ein neues Update ist bereit. Du kannst es jetzt laden.':'Automatische Update-Prüfung ist aktiv.');
  void checkForUpdates(false);
}
function closeSettings(){
  $('settingsScreen').classList.add('hidden');
  if(settingsOrigin==='pause')$('pauseScreen').classList.remove('hidden');
  else $('menu').classList.remove('hidden');
}
function reloadAppNow(){
  if(running&&!window.confirm('Das aktuelle Spiel wird beendet. Möchtest du RIFTBOUND jetzt neu laden?'))return;
  window.location.reload();
}
function waitForWorkerInstall(worker:ServiceWorker,timeoutMs=4500):Promise<boolean>{
  if(worker.state==='installed'||worker.state==='activated')return Promise.resolve(true);
  if(worker.state==='redundant')return Promise.resolve(false);
  return new Promise(resolve=>{
    let finished=false;
    const finish=(installed:boolean)=>{
      if(finished)return;
      finished=true;window.clearTimeout(timer);worker.removeEventListener('statechange',onState);resolve(installed);
    };
    const onState=()=>{
      if(worker.state==='installed'||worker.state==='activated')finish(true);
      else if(worker.state==='redundant')finish(false);
    };
    const timer=window.setTimeout(()=>finish(worker.state==='installed'||worker.state==='activated'),timeoutMs);
    worker.addEventListener('statechange',onState);
    onState();
  });
}
async function checkForUpdates(manual=false){
  if(updateCheckRunning)return;
  if(!('serviceWorker' in navigator)){
    setUpdateStatus('Automatische Updates werden von diesem Browser nicht unterstützt.');
    return;
  }
  updateCheckRunning=true;
  const checkButton=$('checkUpdates') as HTMLButtonElement;
  if(checkButton){checkButton.disabled=true;checkButton.textContent='SUCHE NACH UPDATES …';}
  setUpdateStatus('Verbindung zu GitHub Pages wird geprüft …');
  try{
    if(!navigator.onLine)throw new Error('offline');
    const scopePath=new URL('.',document.baseURI).pathname;
    const scriptUrl=new URL('sw.js?v='+BUILD_VERSION,document.baseURI);
    const previousController=navigator.serviceWorker.controller;
    const registration=await navigator.serviceWorker.register(scriptUrl,{scope:scopePath,updateViaCache:'none'});
    const installingAtStart=registration.installing;
    let found=Boolean(registration.waiting);
    if(installingAtStart)found=(await waitForWorkerInstall(installingAtStart))||found;
    await registration.update();
    if(registration.waiting)found=true;
    if(registration.installing)found=(await waitForWorkerInstall(registration.installing))||found;
    if(previousController&&previousController!==navigator.serviceWorker.controller)found=true;
    if(updateAvailable)found=true;
    if(found){
      updateAvailable=true;
      setUpdateStatus('Ein neues RIFTBOUND-Update wurde gefunden und vorbereitet.');
      if(manual){
        if(!running||window.confirm('Ein Update ist bereit. Deine laufende Runde wird beendet. Jetzt aktualisieren?'))window.location.reload();
      }
    }else{
      setUpdateStatus('Du verwendest Version '+BUILD_VERSION+'. Es ist derzeit kein neueres Update verfügbar.');
    }
  }catch(error){
    const reason=error instanceof Error&&error.message==='offline'?'Keine Internetverbindung. Die installierte Version kann weitergespielt werden.':'Update-Prüfung gerade nicht möglich. Prüfe deine Internetverbindung und versuche es erneut.';
    setUpdateStatus(reason);
    if(!manual)console.warn('RIFTBOUND update check failed',error);
  }finally{
    updateCheckRunning=false;
    if(checkButton){
      checkButton.disabled=false;
      checkButton.textContent=updateAvailable?'UPDATE GEFUNDEN · NEU LADEN':'AUF UPDATES PRÜFEN';
    }
  }
}

if('serviceWorker' in navigator&&import.meta.env.PROD){
  let hadController=Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadController){hadController=true;return;}
    updateAvailable=true;
    setUpdateStatus('Ein neues Update ist installiert und kann geladen werden.');
    if(running){
      showToast('UPDATE BEREIT · IN EINSTELLUNGEN LADEN');
      return;
    }
    if(!updateReloadScheduled&&document.visibilityState==='visible'){
      updateReloadScheduled=true;
      window.setTimeout(()=>window.location.reload(),450);
    }
  });
  const startUpdateChecks=()=>{
    void checkForUpdates(false);
    window.setInterval(()=>{
      if(document.visibilityState==='visible')void checkForUpdates(false);
    },15*60*1000);
  };
  if(document.readyState==='complete')startUpdateChecks();
  else window.addEventListener('load',startUpdateChecks,{once:true});
  window.addEventListener('focus',()=>{void checkForUpdates(false);});
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&running&&!paused)togglePause();
  if(!document.hidden)void checkForUpdates(false);
});
