import {
  AnimationGroup, AnimationGroupMask, ArcRotateCamera, Color3, Color4, DirectionalLight, DynamicTexture, Engine, GlowLayer, HemisphericLight, PointLight,
  Mesh, MeshBuilder, Scene, SceneLoader, Skeleton, StandardMaterial, TransformNode, Vector3
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import './style.css';

type HeroId = 'ignis' | 'frost' | 'noctis';
type EnemyKind = 'crawler' | 'runner' | 'brute' | 'wisp' | 'boss';
type Hero = { id: HeroId; name: string; title: string; description: string; robe: Color3; trim: Color3; passive: string };
type Foe = {
  root: TransformNode; hp: number; maxHp: number; speed: number; baseSpeed:number;
  slowTime:number; slowFactor:number; stunTime:number; touch: number;
  xp: number; kind: EnemyKind; elite: boolean; alive: boolean; hitCooldown: number; riftSpawn:boolean;
  groundShadow:Mesh; aura:Mesh|null;
};
type Projectile = { mesh: Mesh; target: Foe; damage: number; speed: number; life: number };
type Orb = { mesh: Mesh; value: number };
type Effect = { mesh: Mesh; life: number; maxLife: number; growth?: number; spin?: Vector3; fade?: boolean };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const safeGet = (key: string, fallback: string) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const safeSet = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Storage can be unavailable in private mode. */ } };

const heroes: Hero[] = [
  { id: 'ignis', name: 'IGNIS', title: 'Ember Knight', description: 'A scarlet-caped knight who turns every strike into a burst of flame.', robe: new Color3(.68,.16,.12), trim: new Color3(1,.55,.16), passive: '+25% Fire Damage' },
  { id: 'frost', name: 'FROST', title: 'Frostweaver', description: 'A crystal-tuned mage who locks whole enemy packs in ice.', robe: new Color3(.12,.36,.68), trim: new Color3(.34,.91,1), passive: '+35% Frost Damage' },
  { id: 'noctis', name: 'NOCTIS', title: 'Voidstalker', description: 'A masked wanderer who steals vitality from the cursed.', robe: new Color3(.26,.17,.48), trim: new Color3(.76,.49,1), passive: 'Restores 8 Health every 8 kills' }
];
let selectedHero: Hero = heroes[0];

const canvas = $<HTMLCanvasElement>('renderCanvas');
const engine = new Engine(canvas, true, { antialias: true, adaptToDeviceRatio: true, powerPreference: 'high-performance' });
engine.setHardwareScalingLevel(window.matchMedia('(max-width: 760px)').matches ? 1.15 : 1);
const scene = new Scene(engine);
scene.clearColor = new Color4(.035,.065,.067,1);
scene.fogMode = Scene.FOGMODE_EXP;
scene.fogColor = new Color3(.075,.125,.12);
scene.fogDensity = .00265;
// Spell Brigade-inspired gameplay framing: steeper tactical top-down view,
// pulled back far enough to read enemy packs and spell zones around the hero.
// Keep the camera azimuth fixed so touch/keyboard movement stays predictable.
const isMobileViewport=window.matchMedia('(max-width: 760px)').matches;
const CAMERA_BETA=.48;
const CAMERA_RADIUS=isMobileViewport?48:45;
const CAMERA_LOOK_AHEAD=4.1;
const camera = new ArcRotateCamera('camera', -Math.PI/2, CAMERA_BETA, CAMERA_RADIUS, Vector3.Zero(), scene);
camera.lowerRadiusLimit = 42;camera.upperRadiusLimit = 54;
camera.fov=isMobileViewport ? .94 : .9;
camera.minZ=.1;camera.maxZ=360;
camera.inputs.clear();
const cameraLookAhead=new Vector3(-Math.cos(camera.alpha)*CAMERA_LOOK_AHEAD,0,-Math.sin(camera.alpha)*CAMERA_LOOK_AHEAD);
const MAX_ENEMIES=isMobileViewport?44:58;
const ambient = new HemisphericLight('forest-ambient', new Vector3(0,1,0), scene);
ambient.intensity=1.32;ambient.diffuse=new Color3(1,.99,.94);ambient.groundColor=new Color3(.23,.3,.25);
const moon = new DirectionalLight('storybook key light',new Vector3(-.4,-1,.3),scene);moon.position.set(12,24,-9);moon.intensity=1.78;moon.diffuse=new Color3(1,.91,.77);
const fillLight = new DirectionalLight('soft forest fill',new Vector3(.5,-.7,-.4),scene);fillLight.intensity=.5;fillLight.diffuse=new Color3(.58,.78,1);
const altarLight = new PointLight('rift altar glow',new Vector3(0,4,31),scene);altarLight.diffuse=new Color3(.38,1,.76);altarLight.intensity=2.35;altarLight.range=31;
const groveLight = new PointLight('crystal grove cyan bounce',new Vector3(-29,3,5),scene);groveLight.diffuse=new Color3(.22,.78,1);groveLight.intensity=.72;groveLight.range=18;
const observatoryLight = new PointLight('observatory amber bounce',new Vector3(29,3.2,5),scene);observatoryLight.diffuse=new Color3(1,.58,.2);observatoryLight.intensity=.62;observatoryLight.range=17;
const moonwellLight = new PointLight('moonwell teal bounce',new Vector3(0,1.8,-32),scene);moonwellLight.diffuse=new Color3(.19,.85,1);moonwellLight.intensity=.78;moonwellLight.range=19;
const stormspireLight = new PointLight('stormspire violet bounce',new Vector3(44,3,-19),scene);stormspireLight.diffuse=new Color3(.58,.34,1);stormspireLight.intensity=.78;stormspireLight.range=19;
const spellGlow=new GlowLayer('spell glow',scene,{blurKernelSize:32});spellGlow.intensity=1.08;

function material(name: string, color: Color3, emissive = Color3.Black(), alpha = 1): StandardMaterial {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = color;
  m.emissiveColor = emissive;
  m.alpha = alpha;
  m.specularColor = new Color3(.24,.22,.2);
  m.specularPower = 56;
  return m;
}
const groundMat=material('storybook moss',new Color3(.5,.59,.39));
const barkMat=material('warm storybook bark',new Color3(.29,.19,.12));
const leafMat=material('emerald canopy',new Color3(.08,.29,.19));
const leafLightMat=material('jade canopy',new Color3(.2,.46,.28));
const leafDarkMat=material('pine shadow',new Color3(.06,.2,.16));
const flowerBlueMat=material('blue wildflower',new Color3(.24,.62,1),new Color3(.06,.2,.42));
const flowerPinkMat=material('pink wildflower',new Color3(1,.42,.67),new Color3(.24,.04,.12));
const flowerGoldMat=material('gold wildflower',new Color3(1,.79,.27),new Color3(.32,.18,.025));
const mushroomGlowMat=material('mooncap glow',new Color3(.56,.4,1),new Color3(.34,.18,.95));
const groundShadowMat=material('soft character ground shadow',new Color3(.025,.055,.05),Color3.Black(),.3);
const stoneMat=material('weathered slate',new Color3(.39,.42,.39));
const stoneLightMat=material('sunlit rune stone',new Color3(.62,.61,.49));
const shadowMat=material('rift hide',new Color3(.18,.13,.27));
const eyeMat=material('rift eyes',new Color3(1,.22,.28),new Color3(1,.08,.08));
const fireMat=material('bright ember',new Color3(1,.39,.055),new Color3(1,.23,.015));
const iceMat=material('glacial cyan',new Color3(.22,.82,1),new Color3(.08,.62,1));
const goldMat=material('ancient gold',new Color3(1,.69,.19),new Color3(.35,.18,.015));
const xpMat=material('mana turquoise',new Color3(.16,1,.83),new Color3(.03,.65,.55));
const eliteMat=material('elite coral',new Color3(1,.24,.31),new Color3(.55,.035,.06),.58);
const violetMat=material('bright amethyst',new Color3(.58,.22,1),new Color3(.32,.08,.8));
const fernMat=material('fern green',new Color3(.22,.43,.22));
const flowerMat=material('sunlit flowers',new Color3(.9,.95,.43),new Color3(.32,.36,.05));
const monsterTealMat=material('monster teal hide',new Color3(.12,.39,.35));
const monsterCoralMat=material('monster coral plates',new Color3(.88,.25,.22),new Color3(.16,.025,.018));
const monsterLavenderMat=material('monster lavender stone',new Color3(.42,.35,.59));
const monsterGoldMat=material('monster gold trim',new Color3(1,.58,.13),new Color3(.24,.08,.01));
const monsterPearlMat=material('monster pearl bone',new Color3(.83,.78,.62));
const eyeWhiteMat=material('bright eye whites',new Color3(1,.96,.81),new Color3(.12,.1,.05));
const pupilMat=material('deep pupils',new Color3(.055,.035,.075));
const ARENA_RADIUS=58;
const groundTexture=new DynamicTexture('forest-floor-texture',{width:1024,height:1024},scene,false);
const ctx=groundTexture.getContext() as unknown as CanvasRenderingContext2D,grad=ctx.createRadialGradient(512,512,40,512,512,560);
grad.addColorStop(0,'#91aa68');grad.addColorStop(.28,'#78985a');grad.addColorStop(.62,'#587b4d');grad.addColorStop(1,'#36584a');
ctx.fillStyle=grad;ctx.fillRect(0,0,1024,1024);
for(let i=0;i<3600;i++){const x=Math.random()*1024,y=Math.random()*1024,r=1+Math.random()*8;ctx.fillStyle=Math.random()>.5?'rgba(177,190,113,.14)':'rgba(9,24,18,.17)';ctx.beginPath();ctx.ellipse(x,y,r*1.7,r,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();}
for(let i=0;i<1200;i++){const x=Math.random()*1024,y=Math.random()*1024;ctx.strokeStyle=Math.random()>.5?'rgba(213,205,136,.17)':'rgba(17,45,31,.16)';ctx.lineWidth=1+Math.random()*2.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+Math.random()*11,y-3-Math.random()*10);ctx.stroke();}
for(let i=0;i<58;i++){
 const x=Math.random()*1024,y=Math.random()*1024,r=22+Math.random()*90;
 const patch=ctx.createRadialGradient(x,y,1,x,y,r);
 const tone=i%4;
 patch.addColorStop(0,tone===0?'rgba(183,204,115,.2)':tone===1?'rgba(77,131,76,.17)':tone===2?'rgba(173,135,86,.12)':'rgba(104,156,104,.14)');
 patch.addColorStop(1,'rgba(70,110,66,0)');
 ctx.fillStyle=patch;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
ctx.strokeStyle='rgba(200,158,103,.22)';ctx.lineWidth=54;ctx.lineCap='round';
ctx.beginPath();ctx.moveTo(500,520);ctx.bezierCurveTo(340,470,250,560,60,650);ctx.stroke();
ctx.beginPath();ctx.moveTo(510,525);ctx.bezierCurveTo(670,460,760,350,930,270);ctx.stroke();
ctx.beginPath();ctx.moveTo(510,525);ctx.bezierCurveTo(460,700,600,830,670,1040);ctx.stroke();
ctx.strokeStyle='rgba(180,151,105,.34)';ctx.lineWidth=92;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(500,1040);ctx.bezierCurveTo(435,800,600,710,510,520);ctx.bezierCurveTo(420,340,585,240,540,-30);ctx.stroke();
groundTexture.update(false);groundMat.diffuseTexture=groundTexture;groundMat.diffuseColor=Color3.White();groundMat.specularColor=new Color3(.045,.06,.035);
const floor=MeshBuilder.CreateGround('cursed-forest',{width:164,height:164,subdivisions:4},scene);floor.material=groundMat;floor.receiveShadows=true;
const forestWindTargets:{rotation:Vector3;phase:number;strength:number}[]=[];
const ambientMotes:{mesh:Mesh;base:Vector3;phase:number;speed:number;drift:number}[]=[];
let worldVisualClock=0;
function createTree(x:number,z:number,scale:number,variant:number){
 const tree=new TransformNode('storybook forest tree',scene);tree.position.set(x,0,z);tree.scaling.setAll(scale);tree.rotation.y=Math.random()*Math.PI*2;
 forestWindTargets.push({rotation:tree.rotation,phase:Math.random()*Math.PI*2,strength:.018+Math.random()*.012});
 const trunk=MeshBuilder.CreateCylinder('faceted old trunk',{height:5.25,diameterTop:.38,diameterBottom:1.18,tessellation:7},scene);trunk.parent=tree;trunk.position.y=2.62;trunk.material=barkMat;
 for(const side of [-1,1]){
  const root=MeshBuilder.CreateCylinder('wide root flare',{height:1.9,diameterTop:.18,diameterBottom:.78,tessellation:5},scene);root.parent=tree;root.position.set(side*.48,.62,.08);root.rotation.z=side*-.43;root.material=barkMat;
  const branch=MeshBuilder.CreateCylinder('crooked canopy branch',{height:2.65,diameterTop:.1,diameterBottom:.36,tessellation:6},scene);branch.parent=tree;branch.position.set(side*.83,3.62,.02);branch.rotation.z=side*.82;branch.material=barkMat;
 }
 for(let layer=0;layer<3;layer++){const crown=MeshBuilder.CreateCylinder('layered leafy canopy',{height:2.55-layer*.18,diameterTop:.08,diameterBottom:5.15-layer*.42,tessellation:7},scene);crown.parent=tree;crown.position.y=4.65+layer*1.12;crown.material=variant===0?leafMat:variant===1?leafLightMat:leafDarkMat;}
 const crownMat=variant===0?leafLightMat:variant===1?leafMat:leafDarkMat;
 for(const [x,y,z,sx,sy,sz] of [[-1.2,6.1,0,1.22,.92,1.06],[1.18,6.45,.12,1.18,1.02,1.12],[0,7.15,-.15,1.28,1.05,1.12]] as number[][]){
  const puff=MeshBuilder.CreateSphere('rounded canopy cluster',{diameter:2,segments:7},scene);puff.parent=tree;puff.position.set(x,y,z);puff.scaling.set(sx,sy,sz);puff.material=crownMat;
 }
 const knot=MeshBuilder.CreateSphere('glowing tree knot',{diameter:.32,segments:7},scene);knot.parent=tree;knot.position.set(0,2.18,-.53);knot.material=variant===2?violetMat:flowerMat;
}
for(let i=0;i<42;i++){const a=i*2.399+(Math.random()-.5)*.16,r=63+Math.random()*6.5;createTree(Math.cos(a)*r,Math.sin(a)*r,1.08+Math.random()*.62,i%3);}
for(let i=0;i<16;i++){const a=i*2.399+.35,r=53+Math.random()*4;createTree(Math.cos(a)*r,Math.sin(a)*r,.76+Math.random()*.34,(i+1)%3);}
function createFern(x:number,z:number,scale=1){const fern=new TransformNode('fern cluster',scene);fern.position.set(x,.04,z);fern.scaling.setAll(scale);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const leaf=MeshBuilder.CreateCylinder('fern frond',{height:1.48,diameterTop:.015,diameterBottom:.24,tessellation:5},scene);leaf.parent=fern;leaf.position.set(Math.cos(a)*.46,.46,Math.sin(a)*.46);leaf.rotation.z=-Math.cos(a)*.7;leaf.rotation.x=Math.sin(a)*.7;leaf.material=fernMat;}}
for(let i=0;i<24;i++){const a=i*2.4+.2,r=18+Math.random()*32;createFern(Math.cos(a)*r,Math.sin(a)*r,.72+Math.random()*.72);}
for(let i=0;i<20;i++){
 const a=i*2.1+.4,r=17+Math.random()*25,x=Math.cos(a)*r,z=Math.sin(a)*r;
 const rock=MeshBuilder.CreatePolyhedron('scattered moss boulder',{type:1,size:.72+Math.random()*.95},scene);
 rock.position.set(x,.34,z);rock.scaling.set(1,.55+Math.random()*.35,.86);rock.rotation.set(Math.random()*.4,Math.random()*Math.PI,Math.random()*.3);rock.material=i%4===0?stoneLightMat:stoneMat;
 if(i%4===0){const stem=MeshBuilder.CreateCylinder('glow mushroom stem',{height:.5,diameter:.13},scene);stem.position.set(x+.82,.24,z+.4);stem.material=stoneLightMat;const cap=MeshBuilder.CreateSphere('glow mushroom cap',{diameter:.56,segments:8},scene);cap.position.set(x+.82,.51,z+.4);cap.scaling.y=.48;cap.material=violetMat;}
}
// The central rune-circle stones use the textured Forest Nature Pack rocks below.
for(let i=0;i<10;i++){const a=i*Math.PI/5,r=5.1;const rune=MeshBuilder.CreateTorus('central ancient rune',{diameter:.9,thickness:.075,tessellation:16},scene);rune.position.set(Math.cos(a)*r,.12,Math.sin(a)*r);rune.rotation.x=Math.PI/2;rune.material=i%2===0?goldMat:flowerMat;}

// Small environmental set pieces make the open forest feel hand-dressed instead of empty.
const flowerMaterials=[flowerBlueMat,flowerPinkMat,flowerGoldMat];
function createWildflowerPatch(x:number,z:number,scale:number,variant:number){
 const patch=new TransformNode('colourful wildflower patch',scene);patch.position.set(x,.04,z);patch.scaling.setAll(scale);
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5+(Math.random()-.5)*.4,rad=.24+Math.random()*.22;
  const stem=MeshBuilder.CreateCylinder('wildflower stem',{height:.38+Math.random()*.18,diameterTop:.025,diameterBottom:.045,tessellation:5},scene);
  stem.parent=patch;stem.position.set(Math.cos(a)*rad,.2,Math.sin(a)*rad);stem.material=fernMat;
  const bloom=MeshBuilder.CreatePolyhedron('faceted wildflower bloom',{type:2,size:.15+Math.random()*.035},scene);
  bloom.parent=patch;bloom.position.set(Math.cos(a)*rad,.43,Math.sin(a)*rad);bloom.scaling.set(1,.72,1);bloom.material=flowerMaterials[(variant+i)%flowerMaterials.length];
  const leaf=MeshBuilder.CreateSphere('wildflower leaf',{diameter:.24,segments:6},scene);
  leaf.parent=patch;leaf.position.set(Math.cos(a)*rad+.1,.17,Math.sin(a)*rad-.08);leaf.scaling.set(1,.32,.5);leaf.material=fernMat;
 }
}
for(let i=0;i<16;i++){const point=randomForestPoint(8,51,2);createWildflowerPatch(point.x,point.z,.75+Math.random()*.65,i%3);}

function createFallenLog(x:number,z:number,scale:number,rotation:number){
 const log=MeshBuilder.CreateCylinder('mossy fallen log',{height:3.2,diameterTop:.42,diameterBottom:.58,tessellation:7},scene);
 log.position.set(x,.43*scale,z);log.rotation.set(Math.PI/2,rotation,0);log.scaling.setAll(scale);log.material=barkMat;
 for(const end of [-1,1]){
  const cap=MeshBuilder.CreateCylinder('cut log end',{height:.035,diameter:.47,tessellation:7},scene);
  cap.position.set(x+Math.sin(rotation)*end*1.58*scale,.43*scale,z+Math.cos(rotation)*end*1.58*scale);
  cap.rotation.x=Math.PI/2;cap.rotation.z=rotation;cap.scaling.setAll(scale);cap.material=stoneLightMat;
 }
 const moss=MeshBuilder.CreateSphere('log moss cushion',{diameter:1,segments:6},scene);
 moss.position.set(x,.72*scale,z);moss.scaling.set(1.7*scale,.22*scale,.5*scale);moss.material=fernMat;
}
for(let i=0;i<10;i++){const point=randomForestPoint(17,48,3);createFallenLog(point.x,point.z,.72+Math.random()*.62,Math.random()*Math.PI*2);}

function createMooncapCluster(x:number,z:number,scale:number){
 const cluster=new TransformNode('luminous mooncap mushrooms',scene);cluster.position.set(x,0,z);cluster.scaling.setAll(scale);
 for(let i=0;i<2;i++){
  const side=i===0?-1:1,height=.36+i*.16;
  const stem=MeshBuilder.CreateCylinder('mooncap stem',{height,diameterTop:.13,diameterBottom:.18,tessellation:6},scene);
  stem.parent=cluster;stem.position.set(side*.28,height*.5,0);stem.material=stoneLightMat;
  const cap=MeshBuilder.CreateSphere('mooncap luminous crown',{diameter:.48+i*.09,segments:7},scene);
  cap.parent=cluster;cap.position.set(side*.28,height+.04,0);cap.scaling.y=.48;cap.material=mushroomGlowMat;
  const spot=MeshBuilder.CreateSphere('mooncap glow spot',{diameter:.11,segments:6},scene);
  spot.parent=cluster;spot.position.set(side*.28,height+.13,-.13);spot.material=flowerGoldMat;
 }
}
for(let i=0;i<9;i++){const point=randomForestPoint(10,48,2);createMooncapCluster(point.x,point.z,.75+Math.random()*.7);}

function createAmbientMotes(){
 const materials=[xpMat,flowerGoldMat,iceMat,violetMat];
 for(let i=0;i<34;i++){
  const point=randomForestPoint(8,56,1);
  const mesh=MeshBuilder.CreateSphere('floating forest mote',{diameter:.075+Math.random()*.07,segments:6},scene);
  mesh.position.set(point.x,1.2+Math.random()*3.4,point.z);mesh.material=materials[i%materials.length];mesh.isPickable=false;
  mesh.visibility=.45+Math.random()*.35;
  ambientMotes.push({mesh,base:mesh.position.clone(),phase:Math.random()*Math.PI*2,speed:.35+Math.random()*.65,drift:.28+Math.random()*.38});
 }
}
createAmbientMotes();
function updateForestVisuals(dt:number){
 worldVisualClock+=dt;
 for(const tree of forestWindTargets){
  tree.rotation.z=Math.sin(worldVisualClock*.42+tree.phase)*tree.strength;
  tree.rotation.x=Math.cos(worldVisualClock*.34+tree.phase)*tree.strength*.55;
 }
 for(const mote of ambientMotes){
  const phase=worldVisualClock*mote.speed+mote.phase;
  mote.mesh.position.x=mote.base.x+Math.sin(phase)*mote.drift;
  mote.mesh.position.z=mote.base.z+Math.cos(phase*.72)*mote.drift;
  mote.mesh.position.y=mote.base.y+Math.sin(phase*1.7)*.34;
  const pulse=.55+Math.sin(phase*2.1)*.2;
  mote.mesh.visibility=pulse;
 }
 groveLight.intensity=.62+Math.sin(worldVisualClock*1.25)*.12;
 observatoryLight.intensity=.52+Math.sin(worldVisualClock*.9+1)*.1;
 moonwellLight.intensity=.7+Math.sin(worldVisualClock*1.1+2)*.12;
 stormspireLight.intensity=.68+Math.sin(worldVisualClock*1.35+3)*.14;
}

// Western landmark: a ring of oversized elemental crystals in a mossy glade.
const crystalGroveSeal=MeshBuilder.CreateTorus('crystal grove seal',{diameter:12.5,thickness:.16,tessellation:48},scene);
crystalGroveSeal.position.set(-29,.14,5);crystalGroveSeal.rotation.x=Math.PI/2;crystalGroveSeal.material=iceMat;
for(let i=0;i<9;i++){
 const a=i*Math.PI*2/9,x=-29+Math.cos(a)*3.9,z=5+Math.sin(a)*3.9;
 const plinth=MeshBuilder.CreateCylinder('crystal grove plinth',{height:.38,diameter:1.2,tessellation:7},scene);plinth.position.set(x,.2,z);plinth.material=stoneLightMat;
 const shard=MeshBuilder.CreatePolyhedron('giant glade crystal',{type:1,size:.92},scene);shard.position.set(x,.98,z);shard.scaling.set(.72,1.8+(i%3)*.36,.72);shard.rotation.y=a;shard.material=i%3===0?violetMat:i%3===1?iceMat:goldMat;
}
const groveHeart=MeshBuilder.CreatePolyhedron('crystal grove heart',{type:1,size:1.65},scene);groveHeart.position.set(-29,2.2,5);groveHeart.scaling.set(.85,2.1,.85);groveHeart.material=iceMat;

// Eastern landmark: a broken circular observatory with chunky columns and fallen stonework.
const observatorySeal=MeshBuilder.CreateTorus('observatory floor seal',{diameter:12,thickness:.2,tessellation:40},scene);
observatorySeal.position.set(29,.13,5);observatorySeal.rotation.x=Math.PI/2;observatorySeal.material=goldMat;
for(let i=0;i<7;i++){
 const a=i*Math.PI*2/7,x=29+Math.cos(a)*4.2,z=5+Math.sin(a)*4.2;
 const column=MeshBuilder.CreateCylinder('ruined observatory column',{height:3.9,diameterTop:.48,diameterBottom:.82,tessellation:7},scene);column.position.set(x,1.95,z);column.material=stoneLightMat;
 const capital=MeshBuilder.CreateBox('carved column capital',{width:1.15,height:.36,depth:1.15},scene);capital.position.set(x,4.05,z);capital.material=goldMat;
}
const observatoryBeam=MeshBuilder.CreateBox('fallen observatory lintel',{width:7.8,height:.55,depth:.72},scene);observatoryBeam.position.set(29,4.24,5);observatoryBeam.rotation.z=.12;observatoryBeam.material=stoneMat;

// Southern landmark: a luminous moonwell surrounded by broken runestones.
const moonwellPoolMat=material('moonwell luminous water',new Color3(.12,.48,.56),new Color3(.06,.3,.38),.88);
const moonwellPool=MeshBuilder.CreateCylinder('moonwell pool',{height:.22,diameter:8.6,tessellation:32},scene);moonwellPool.position.set(0,.14,-32);moonwellPool.material=moonwellPoolMat;
const moonwellRim=MeshBuilder.CreateTorus('moonwell silver rim',{diameter:9.2,thickness:.34,tessellation:40},scene);moonwellRim.position.set(0,.28,-32);moonwellRim.rotation.x=Math.PI/2;moonwellRim.material=iceMat;
for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*5.5,z=-32+Math.sin(a)*5.5;const rune=MeshBuilder.CreatePolyhedron('moonwell rune stone',{type:1,size:.58},scene);rune.position.set(x,.56,z);rune.scaling.y=1.4;rune.material=i%2===0?goldMat:violetMat;}

// Northern landmark: the ancient rift gate, now set deeper into the expanded forest.
const portalRing=MeshBuilder.CreateTorus('ancient rift portal',{diameter:5.8,thickness:.28,tessellation:48},scene);portalRing.position.set(0,3.6,32);portalRing.material=violetMat;
const portalHalo=MeshBuilder.CreateTorus('rift gate outer halo',{diameter:7.3,thickness:.12,tessellation:48},scene);portalHalo.position.set(0,3.6,32);portalHalo.material=goldMat;
const portalBase=MeshBuilder.CreateCylinder('portal plinth',{height:.5,diameter:6.8,tessellation:12},scene);portalBase.position.set(0,.25,32);portalBase.material=stoneMat;
for(const side of [-1,1]){const pillar=MeshBuilder.CreateCylinder('portal stone pillar',{height:5.1,diameterTop:.62,diameterBottom:1.1,tessellation:7},scene);pillar.position.set(side*2.9,2.55,32);pillar.material=stoneLightMat;const cap=MeshBuilder.CreatePolyhedron('portal crown stone',{type:1,size:1.02},scene);cap.position.set(side*2.9,5.25,32);cap.material=goldMat;}

// Three new outer biomes give the expanded forest distinct silhouettes and landmarks.
const outerSiteRoots:TransformNode[]=[];
function createOuterSite(name:string,x:number,z:number,accent:StandardMaterial,style:'bridge'|'spire'|'crown'){
 const root=new TransformNode(name,scene);root.position.set(x,0,z);outerSiteRoots.push(root);
 const seal=MeshBuilder.CreateTorus(name+' engraved boundary',{diameter:17,thickness:.2,tessellation:64},scene);
 seal.parent=root;seal.position.y=.12;seal.rotation.x=Math.PI/2;seal.material=accent;
 const inner=MeshBuilder.CreateTorus(name+' inner rune',{diameter:10.4,thickness:.095,tessellation:48},scene);
 inner.parent=root;inner.position.y=.15;inner.rotation.x=Math.PI/2;inner.material=goldMat;
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,crystal=MeshBuilder.CreatePolyhedron(name+' ground rune',{type:1,size:.24+(i%3)*.07},scene);
  crystal.parent=root;crystal.position.set(Math.cos(a)*7.25,.25,Math.sin(a)*7.25);crystal.scaling.y=1.5;crystal.material=i%2?accent:goldMat;
 }
 if(style==='bridge'){
  for(let i=0;i<5;i++){
   const deck=MeshBuilder.CreateBox('sunken causeway bridge slab',{width:2.55,height:.48,depth:5.2},scene);
   deck.parent=root;deck.position.set(-5.1+i*2.55,.4,0);deck.rotation.y=.035*(i-2);deck.material=i%2?stoneMat:stoneLightMat;
  }
  for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const pillar=MeshBuilder.CreateCylinder('causeway broken pillar',{height:3.1+(i%2)*1.3,diameterTop:.48,diameterBottom:.9,tessellation:7},scene);
    pillar.parent=root;pillar.position.set(side*6.7,1.2,i*2.2-2.2);pillar.material=stoneLightMat;
   }
   const shard=MeshBuilder.CreatePolyhedron('sunken crown crystal',{type:1,size:1.2},scene);
   shard.parent=root;shard.position.set(side*3.6,2.4,-1.7);shard.scaling.set(.72,2.1,.72);shard.material=accent;
  }
 }else if(style==='spire'){
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7,r=5.5+(i%2)*1.1;
   const spire=MeshBuilder.CreateCylinder('stormspire needle',{height:4.7+(i%3)*1.75,diameterTop:.08,diameterBottom:.85,tessellation:6},scene);
   spire.parent=root;spire.position.set(Math.cos(a)*r,2.2+(i%3)*.85,Math.sin(a)*r);spire.rotation.z=Math.cos(a)*-.12;spire.material=i%2?stoneLightMat:stoneMat;
   const tip=MeshBuilder.CreatePolyhedron('stormspire lightning crystal',{type:1,size:.48},scene);
   tip.parent=root;tip.position.set(Math.cos(a)*r,4.7+(i%3)*1.75,Math.sin(a)*r);tip.material=accent;
  }
  const eye=MeshBuilder.CreatePolyhedron('stormspire suspended heart',{type:1,size:1.25},scene);
  eye.parent=root;eye.position.y=3.1;eye.material=accent;
  const halo=MeshBuilder.CreateTorus('stormspire levitation ring',{diameter:6.5,thickness:.16,tessellation:40},scene);
  halo.parent=root;halo.position.y=3.1;halo.rotation.x=Math.PI/2;halo.material=goldMat;
 }else{
  for(const side of [-1,1]){
   const pillar=MeshBuilder.CreateCylinder('ashen crown arch pillar',{height:7,diameterTop:.48,diameterBottom:1.1,tessellation:7},scene);
   pillar.parent=root;pillar.position.set(side*4.4,3.5,0);pillar.material=stoneLightMat;
   const crown=MeshBuilder.CreatePolyhedron('ashen crown peak',{type:1,size:1.1},scene);
   crown.parent=root;crown.position.set(side*4.4,7.1,0);crown.material=accent;
  }
  const arch=MeshBuilder.CreateTorus('ashen crown broken arch',{diameter:9.2,thickness:.4,tessellation:48},scene);
  arch.parent=root;arch.position.y=5.3;arch.rotation.x=Math.PI/2;arch.scaling.y=1.15;arch.material=goldMat;
  const heart=MeshBuilder.CreatePolyhedron('ashen crown ember',{type:1,size:1.45},scene);
  heart.parent=root;heart.position.set(0,2.6,0);heart.scaling.set(.8,2,.8);heart.material=accent;
  for(let i=0;i<4;i++){
   const flame=MeshBuilder.CreatePolyhedron('ashen crown floating flame',{type:1,size:.32},scene);
   flame.parent=root;flame.position.set(Math.cos(i*Math.PI/2)*2.1,1.4+i%2*.9,Math.sin(i*Math.PI/2)*2.1);flame.material=accent;
  }
 }
 return root;
}
createOuterSite('Sunken Causeway',-44,-19,iceMat,'bridge');
createOuterSite('Stormspire',44,-19,violetMat,'spire');
createOuterSite('Ashen Crown',0,49,fireMat,'crown');

const cobbleSources=[
 MeshBuilder.CreateBox('cobble source weathered',{width:1.28,height:.17,depth:1.05},scene),
 MeshBuilder.CreateBox('cobble source sunlit',{width:1.18,height:.19,depth:1.02},scene),
 MeshBuilder.CreateBox('cobble source mossed',{width:1.38,height:.13,depth:.92},scene)
];
cobbleSources[0].material=stoneMat;cobbleSources[1].material=stoneLightMat;cobbleSources[2].material=fernMat;
cobbleSources.forEach(source=>{source.position.y=-28;source.isPickable=false;});
function createCobblePath(endX:number,endZ:number,bend:number){
 const startX=0,startZ=0,dx=endX-startX,dz=endZ-startZ,length=Math.hypot(dx,dz);
 const sideX=-dz/length,sideZ=dx/length;
 const controlX=(startX+endX)*.5+sideX*bend,controlZ=(startZ+endZ)*.5+sideZ*bend;
 const steps=Math.ceil(length/2.65);
 for(let step=0;step<=steps;step++){
  const t=step/steps,u=1-t;
  const x=u*u*startX+2*u*t*controlX+t*t*endX;
  const z=u*u*startZ+2*u*t*controlZ+t*t*endZ;
  const tangentX=2*u*(controlX-startX)+2*t*(endX-controlX);
  const tangentZ=2*u*(controlZ-startZ)+2*t*(endZ-controlZ);
  const angle=Math.atan2(tangentX,tangentZ);
  for(const lane of [-1,0,1]){
   if(Math.random()<.13)continue;
   const source=cobbleSources[Math.floor(Math.random()*cobbleSources.length)];
   const stone=source.createInstance('hand-laid forest cobblestone');
   const offset=lane*1.03+(Math.random()-.5)*.34;
   stone.position.set(x+sideX*offset,.09+Math.random()*.025,z+sideZ*offset);
   stone.rotation.set((Math.random()-.5)*.035,angle+(Math.random()-.5)*.18,(Math.random()-.5)*.035);
   stone.scaling.set(.72+Math.random()*.65,.82+Math.random()*.5,.78+Math.random()*.62);
   stone.isPickable=false;stone.receiveShadows=true;
  }
 }
}
createCobblePath(-44,-19,-7.2);
createCobblePath(44,-19,7.5);
createCobblePath(-29,5,-4.5);
createCobblePath(29,5,5.4);
createCobblePath(0,-32,7.4);
createCobblePath(0,49,-6.8);

const arenaEdge=MeshBuilder.CreateTorus('glade boundary',{diameter:ARENA_RADIUS*2+4,thickness:.22,tessellation:160},scene);arenaEdge.position.y=.08;arenaEdge.rotation.x=Math.PI/2;arenaEdge.material=stoneLightMat;

const player = new TransformNode('spellbound mage', scene);
const playerGroundShadow=MeshBuilder.CreateDisc('hero soft ground shadow',{radius:1.05,tessellation:24},scene);
playerGroundShadow.parent=player;playerGroundShadow.position.y=.045;playerGroundShadow.rotation.x=Math.PI/2;
playerGroundShadow.material=groundShadowMat;playerGroundShadow.scaling.set(1.5,1.12,1);playerGroundShadow.isPickable=false;
type ForestModel = { source: Mesh; parent: TransformNode|null; placed: number };
const forestModels=new Map<string,ForestModel>();
const forestTreeNames=['Tree_1_A_Color1','Tree_2_A_Color1','Tree_3_A_Color1','Tree_5_A_Color1'];
const forestBushNames=['Bush_1_A_Color1','Bush_2_A_Color1','Bush_3_A_Color1'];
const forestGrassNames=['Grass_1_A_Color1','Grass_2_A_Color1'];
const forestRockNames=['Rock_1_A_Color1','Rock_2_A_Color1','Rock_3_A_Color1','Rock_4_A_Color1'];

async function getForestModel(name:string):Promise<ForestModel>{
 const cached=forestModels.get(name);if(cached)return cached;
 const imported=await SceneLoader.ImportMeshAsync('', './models/forest/', name+'.gltf', scene);
 const source=imported.meshes.find((mesh):mesh is Mesh=>mesh instanceof Mesh&&!!mesh.geometry);
 if(!source)throw new Error('Forest GLTF has no renderable mesh: '+name);
 source.isPickable=false;
 if(source.material)source.material.backFaceCulling=false;
 if(source.material instanceof StandardMaterial){
   source.material.backFaceCulling=false;
   source.material.specularColor=new Color3(.08,.1,.07);
   source.material.specularPower=24;
 }
 const model:ForestModel={source,parent:source.parent instanceof TransformNode?source.parent:null,placed:0};
 forestModels.set(name,model);
 return model;
}
function placeForestModel(model:ForestModel,name:string,x:number,z:number,scale:number,rotation:number){
 const mesh=model.placed===0?model.source:model.source.createInstance(name);
 model.placed++;
 if(model.parent)mesh.parent=model.parent;
 mesh.name=name;mesh.position.set(x,0,z);mesh.scaling.setAll(scale);mesh.rotation.set(0,rotation,0);
 mesh.isPickable=false;mesh.receiveShadows=true;
 if(name.startsWith('forest canopy tree'))forestWindTargets.push({rotation:mesh.rotation,phase:Math.random()*Math.PI*2,strength:.012+Math.random()*.01});
 return mesh;
}
function isLandmarkClear(x:number,z:number,padding:number){
 const landmarks=[
  {x:0,z:0,r:10.5},{x:-29,z:5,r:9.5},{x:29,z:5,r:9.5},
  {x:0,z:-32,r:8.5},{x:0,z:32,r:10.5},
  {x:-44,z:-19,r:12.5},{x:44,z:-19,r:12.5},{x:0,z:49,r:13.5}
 ];
 return landmarks.every(point=>Math.hypot(x-point.x,z-point.z)>point.r+padding);
}
function randomForestPoint(minRadius:number,maxRadius:number,clearance=0){
 for(let attempt=0;attempt<120;attempt++){
  const angle=Math.random()*Math.PI*2,radius=minRadius+Math.random()*(maxRadius-minRadius);
  const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
  if(isLandmarkClear(x,z,clearance))return {x,z};
 }
 const angle=Math.random()*Math.PI*2,radius=maxRadius;
 return {x:Math.cos(angle)*radius,z:Math.sin(angle)*radius};
}
async function buildForestDecorations(){
 try{
  const treeModels=await Promise.all(forestTreeNames.map(getForestModel));
  const bushModels=await Promise.all(forestBushNames.map(getForestModel));
  const grassModels=await Promise.all(forestGrassNames.map(getForestModel));
  const rockModels=await Promise.all(forestRockNames.map(getForestModel));

  // A layered natural treeline, with clear pockets around each landmark.
  for(let i=0;i<94;i++){
   const point=randomForestPoint(20,54,4.2);
   const variant=i%treeModels.length;
   placeForestModel(treeModels[variant],'forest canopy tree '+i,point.x,point.z,1.18+Math.random()*.72,Math.random()*Math.PI*2);
  }
  // Bushes gather around tree trunks and form colourful islands around paths.
  for(let i=0;i<100;i++){
   const point=randomForestPoint(13,52,2.2);
   const variant=i%bushModels.length;
   const scale=variant===0?4.6+Math.random()*1.8:variant===1?2.1+Math.random()*.9:1.55+Math.random()*.75;
   placeForestModel(bushModels[variant],'forest bush '+i,point.x,point.z,scale,Math.random()*Math.PI*2);
  }
  // Tall grass is scattered in readable clumps instead of a uniform carpet.
  for(let i=0;i<255;i++){
   const point=randomForestPoint(9,53,1);
   const variant=i%grassModels.length;
   const scale=variant===0?1.35+Math.random()*.95:.82+Math.random()*.62;
   placeForestModel(grassModels[variant],'forest grass '+i,point.x,point.z,scale,Math.random()*Math.PI*2);
  }
  // Natural rocks also replace the old pale square stones in the central rune ring.
  for(let i=0;i<84;i++){
   const point=randomForestPoint(10,52,1.5);
   const variant=i%rockModels.length;
   const scale=variant===0?1.8+Math.random()*.75:variant===1?3.0+Math.random()*1.0:variant===2?1.25+Math.random()*.85:1.1+Math.random()*.75;
   placeForestModel(rockModels[variant],'forest rock '+i,point.x,point.z,scale,Math.random()*Math.PI*2);
  }
  for(let i=0;i<22;i++){
   const angle=i*Math.PI*2/22,radius=7.15+(i%3)*.16;
   const point={x:Math.cos(angle)*radius,z:Math.sin(angle)*radius};
   const model=rockModels[i%rockModels.length];
   const scale=i%4===0?1.8:i%4===1?2.5:1.5;
   placeForestModel(model,'ancient circle stone '+i,point.x,point.z,scale,angle+(Math.random()-.5)*.25);
  }
 }catch(error){
  console.error('RIFTBOUND forest asset load failed:',error);
  showToast('FOREST ASSETS ARE NOT AVAILABLE');
 }
}
void buildForestDecorations();


function outlineMesh(mesh:Mesh,width=1.25){
  mesh.enableEdgesRendering();
  mesh.edgesWidth=width;
  mesh.edgesColor=new Color4(.11,.075,.16,.42);
  return mesh;
}
type LoadedHero = {
  heroId: HeroId; root: TransformNode; animationGroups: AnimationGroup[];
  currentAnimation: string; actionPlaying: boolean; actionToken: number;
};
const heroModelFiles:Record<HeroId,string>={ignis:'ignis.glb',frost:'frost.glb',noctis:'noctis.glb'};
const heroAnimationDonorFile='animation-donor.glb';
const loadedHeroModels=new Map<HeroId,LoadedHero>();
let activeHeroModel:LoadedHero|null=null;
let heroLoadGeneration=0,heroIsMoving=false,heroFxClock=0;
const heroElementFx:Mesh[]=[];
const heroElementFxBaseY:number[]=[];
let heroFxMaterial:StandardMaterial|null=null;
let heroAnimationLibraryPromise:Promise<AnimationGroup[]>|null=null;

function loadHeroAnimationLibrary():Promise<AnimationGroup[]>{
 if(!heroAnimationLibraryPromise){
  heroAnimationLibraryPromise=SceneLoader.ImportMeshAsync('','./models/heroes/',heroAnimationDonorFile,scene)
   .then(imported=>{
    const donorRoot=imported.transformNodes.find(node=>node.name==='Rig');
    if(!donorRoot)throw new Error('The animation donor GLB is missing its Rig root.');
    imported.animationGroups.forEach(group=>group.stop());
    imported.meshes.forEach(mesh=>mesh.setEnabled(false));
    donorRoot.setEnabled(false);
    const required=['Idle','Running_A','Spellcast_Shoot','Spellcast_Raise'];
    const missing=required.filter(name=>!imported.animationGroups.some(group=>group.name===name));
    if(missing.length)throw new Error('Animation donor is missing clips: '+missing.join(', '));
    return imported.animationGroups;
   }).catch(error=>{heroAnimationLibraryPromise=null;throw error;});
 }
 return heroAnimationLibraryPromise;
}
function cloneHeroAnimations(sourceGroups:AnimationGroup[],skeleton:Skeleton,heroId:HeroId):AnimationGroup[]{
 const targets=new Map<string,TransformNode>();
 skeleton.bones.forEach(bone=>{const linked=bone.getTransformNode();if(linked)targets.set(bone.name,linked);});
 const wanted=new Set(['Idle','Running_A','Spellcast_Shoot','Spellcast_Raise','Cheer','Death_A']);
 const groups:AnimationGroup[]=[];
 sourceGroups.filter(source=>wanted.has(source.name)).forEach(source=>{
  const copy=new AnimationGroup(source.name,scene);
  source.targetedAnimations.forEach(({target,animation})=>{
   const name=(target as {name?:string}).name||'',mapped=targets.get(name);
   if(mapped)copy.addTargetedAnimation(animation.clone(),mapped);
  });
  if(copy.targetedAnimations.length){copy.enableBlending=true;copy.blendingSpeed=.16;groups.push(copy);}else copy.dispose();
 });
 const required=['Idle','Running_A','Spellcast_Shoot','Spellcast_Raise'];
 const missing=required.filter(name=>!groups.some(group=>group.name===name));
 if(missing.length)throw new Error(heroId+' rig could not receive required clips: '+missing.join(', '));
 return groups;
}
function createHeroElementFx(){
 heroElementFx.forEach(mesh=>mesh.dispose());heroElementFx.length=0;heroElementFxBaseY.length=0;heroFxMaterial?.dispose();
 const accent=selectedHero.id==='ignis'?fireMat:selectedHero.id==='frost'?iceMat:violetMat;
 heroFxMaterial=material('hero elemental aura',selectedHero.trim,selectedHero.trim.scale(.42),.86);
 const groundSigil=MeshBuilder.CreateTorus('hero elemental ground sigil',{diameter:2.35,thickness:.085,tessellation:48},scene);
 groundSigil.parent=player;groundSigil.position.set(0,.12,0);groundSigil.rotation.x=Math.PI/2;groundSigil.material=heroFxMaterial;
 heroElementFx.push(groundSigil);heroElementFxBaseY.push(.12);
 const waistHalo=MeshBuilder.CreateTorus('hero floating elemental halo',{diameter:2.15,thickness:.065,tessellation:40},scene);
 waistHalo.parent=player;waistHalo.position.set(0,1.15,0);waistHalo.rotation.set(Math.PI/2,.2,.3);waistHalo.material=accent;
 heroElementFx.push(waistHalo);heroElementFxBaseY.push(1.15);
 const shardCount=selectedHero.id==='noctis'?7:6;
 for(let i=0;i<shardCount;i++){
  const shard=MeshBuilder.CreatePolyhedron('hero signature elemental fragment',{type:selectedHero.id==='frost'?2:1,size:selectedHero.id==='ignis'?.23:.2},scene);
  shard.parent=player;shard.material=accent;shard.isPickable=false;
  const phase=i*Math.PI*2/shardCount;
  shard.position.set(Math.cos(phase)*1.12,1.52+Math.sin(phase*2)*.14,Math.sin(phase)*.72);
  heroElementFx.push(shard);heroElementFxBaseY.push(shard.position.y);
 }
}
function updateHeroElementFx(time:number){
 const shardCount=Math.max(1,heroElementFx.length-2);
 heroElementFx.forEach((mesh,index)=>{
  if(index===0){mesh.rotation.z=time*.19;mesh.scaling.setAll(1+Math.sin(time*1.6)*.035);return;}
  if(index===1){mesh.rotation.y=time*.48;mesh.rotation.z=.3+Math.sin(time*.7)*.12;mesh.scaling.setAll(1+Math.sin(time*1.3)*.045);return;}
  const shardIndex=index-2,phase=time*(selectedHero.id==='ignis'?1.45:selectedHero.id==='noctis'?.68:.92)+shardIndex*Math.PI*2/shardCount;
  const radius=selectedHero.id==='noctis'?1.24:1.12;
  mesh.position.x=Math.cos(phase)*radius;
  mesh.position.z=Math.sin(phase)*.74;
  mesh.position.y=heroElementFxBaseY[index]+Math.sin(time*2.15+shardIndex)*.22;
  mesh.rotation.set(time*.55+shardIndex,time*.82+shardIndex*.7,time*.6);
 });
}
const lowerBodyJointNames=["hips","upperleg.l","lowerleg.l","foot.l","toes.l","upperleg.r","lowerleg.r","foot.r","toes.r","kneeIK.l","control-toe-roll.l","control-heel-roll.l","control-foot-roll.l","heelIK.l","IK-foot.l","IK-toe.l","kneeIK.r","control-toe-roll.r","control-heel-roll.r","control-foot-roll.r","heelIK.r","IK-foot.r","IK-toe.r"];
const upperBodyJointNames=["spine","chest","upperarm.l","lowerarm.l","wrist.l","hand.l","handslot.l","upperarm.r","lowerarm.r","wrist.r","hand.r","handslot.r","head","elbowIK.l","handIK.l","elbowIK.r","handIK.r"];
const attackAnimationNames=new Set(['Spellcast_Shoot','Spellcast_Raise']);
function configureHeroAnimationLayers(groups:AnimationGroup[]){
 const lowerMask=new AnimationGroupMask(lowerBodyJointNames),upperMask=new AnimationGroupMask(upperBodyJointNames);
 for(const group of groups){
  group.enableBlending=true;group.blendingSpeed=.16;
  if(group.name==='Running_A'||group.name==='Idle'){
   group.mask=lowerMask;
   const targets=group.targetedAnimations.filter(item=>lowerMask.retainsTarget((item.target as {name?:string}).name||''));
   if(targets.length<5)throw new Error('The imported '+group.name+' clip is missing lower-body rig targets.');
  }else if(attackAnimationNames.has(group.name)){
   group.mask=upperMask;
   const targets=group.targetedAnimations.filter(item=>upperMask.retainsTarget((item.target as {name?:string}).name||''));
   if(targets.length<4)throw new Error('The imported '+group.name+' clip is missing upper-body rig targets.');
  }
 }
}
function playHeroLocomotion(){
 const loaded=activeHeroModel;if(!loaded)return;
 const name=heroIsMoving?'Running_A':'Idle',selected=loaded.animationGroups.find(group=>group.name===name);
 if(!selected)return;
 if(loaded.currentAnimation===name&&selected.isPlaying)return;
 loaded.animationGroups.filter(group=>group.name==='Running_A'||group.name==='Idle').forEach(group=>{if(group!==selected)group.stop();});
 selected.start(true,heroIsMoving?1.08:1,selected.from,selected.to);loaded.currentAnimation=name;
}
function playHeroAction(name:string,fullBody=false){
 const loaded=activeHeroModel;if(!loaded||(!fullBody&&loaded.actionPlaying))return;
 const selected=loaded.animationGroups.find(group=>group.name===name);
 if(!selected){if(!fullBody)playHeroLocomotion();return;}
 const token=++loaded.actionToken;
 if(fullBody){loaded.animationGroups.forEach(group=>{if(group!==selected)group.stop();});loaded.currentAnimation='';}
 else loaded.animationGroups.filter(group=>attackAnimationNames.has(group.name)&&group!==selected).forEach(group=>group.stop());
 loaded.actionPlaying=true;
 selected.onAnimationGroupEndObservable.addOnce(()=>{if(loaded.actionToken!==token||activeHeroModel!==loaded)return;loaded.actionPlaying=false;if(fullBody)return;});
 selected.start(false,1,selected.from,selected.to);
}
async function buildPlayer():Promise<void>{
 const requestedHero=selectedHero.id,generation=++heroLoadGeneration;
 const startButton=$<HTMLButtonElement>('start'),loadingLabel=$<HTMLElement>('heroLoading');
 startButton.disabled=true;loadingLabel.textContent='SUMMONING YOUR HERO…';
 try{
  let loaded=loadedHeroModels.get(requestedHero);
  if(!loaded){
   const imported=await SceneLoader.ImportMeshAsync('','./models/heroes/',heroModelFiles[requestedHero],scene);
   const root=imported.transformNodes.find(node=>node.name==='Rig_Medium');
   if(!root)throw new Error('The Adventurers 2.0 model is missing its Rig_Medium root.');
   const skeleton=imported.skeletons.find(item=>item.bones.some(bone=>bone.name==='handslot.r'&&bone.getTransformNode()));
   if(!skeleton)throw new Error('The imported hero is missing the expected Rig_Medium skeleton.');
   const sourceGroups=await loadHeroAnimationLibrary();
   const animationGroups=cloneHeroAnimations(sourceGroups,skeleton,requestedHero);
   configureHeroAnimationLayers(animationGroups);
   root.parent=player;root.scaling.setAll(1.45);root.position.set(0,0,0);root.computeWorldMatrix(true);
   let lowestY=Infinity;
   root.getChildMeshes().forEach(mesh=>{mesh.isPickable=false;mesh.computeWorldMatrix(true);const bounds=mesh.getBoundingInfo().boundingBox;if(Number.isFinite(bounds.minimumWorld.y))lowestY=Math.min(lowestY,bounds.minimumWorld.y);});
   if(Number.isFinite(lowestY))root.position.y-=lowestY;
   root.computeWorldMatrix(true);root.setEnabled(false);
   loaded={heroId:requestedHero,root,animationGroups,currentAnimation:'',actionPlaying:false,actionToken:0};
   loadedHeroModels.set(requestedHero,loaded);
  }
  if(generation!==heroLoadGeneration||selectedHero.id!==requestedHero)return;
  if(activeHeroModel){activeHeroModel.animationGroups.forEach(group=>group.stop());activeHeroModel.root.setEnabled(false);}
  activeHeroModel=loaded;activeHeroModel.root.setEnabled(true);activeHeroModel.currentAnimation='';activeHeroModel.actionPlaying=false;heroIsMoving=false;
  createHeroElementFx();playHeroLocomotion();
  loadingLabel.textContent=selectedHero.name+' · FULLY RIGGED';startButton.disabled=false;
 }catch(error){
  if(generation!==heroLoadGeneration)return;
  console.error('RIFTBOUND hero model load failed:',error);loadingLabel.textContent='HERO MODEL LOAD FAILED · CHECK CONNECTION AND RETRY';
  startButton.disabled=false;showToast('HERO MODEL COULD NOT LOAD');
 }
}
void buildPlayer();

const foes: Foe[] = [];
const projectiles: Projectile[] = [];
const orbs: Orb[] = [];
const effects: Effect[] = [];
let skillRanks:{fire:number;storm:number;frost:number}={fire:0,storm:0,frost:0};
let utilityRanks:Record<string,number>={};
let evolvedSkills={inferno:false,tempest:false,absoluteZero:false,steamConflux:false,voltaicEmber:false,frozenCircuit:false};
let autoMoveEnabled=safeGet('riftbound-auto-move','false')==='true';
let autoMoveVector=new Vector3(1,0,0);
let autoMoveTargetOrb:Orb|null=null;
type RiftBlessingId='astralOrbit'|'echoPulse'|'soulBloom';
type RiftSite={name:string;position:Vector3;accent:StandardMaterial};
type RiftEventState={site:RiftSite;timeLeft:number;charge:number;spawnTimer:number;ring:Mesh;outerRing:Mesh;core:Mesh;shards:Mesh[];light:PointLight;pedestal:Mesh;};
const riftSites:RiftSite[]=[
 {name:'SUNKEN CAUSEWAY',position:new Vector3(-44,0,-19),accent:iceMat},
 {name:'STORMSPIRE',position:new Vector3(44,0,-19),accent:violetMat},
 {name:'ASHEN CROWN',position:new Vector3(0,0,49),accent:fireMat}
];
let riftEvent:RiftEventState|null=null;
let riftEventsStarted=0;
let nextRiftEventAt=48;
let runBlessings:Record<RiftBlessingId,number>={astralOrbit:0,echoPulse:0,soulBloom:0};
const astralOrbitShards:Mesh[]=[];
let astralOrbitClock=0,astralOrbitDamageTimer=0,echoPulseTimer=11;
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
let frostDamage=15,frostCooldown=8.5,frostRadius=5.5,lightningDamage=13,lightningTargets=3,lightningCooldown=5.8;
let critChance=.08,damageReduction=0;
let fireTimer=0,frostTimer=3,lightningTimer=5,spawnTimer=0,eliteTimer=33,invulnerability=0,hordeTimer=14;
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

function getAutoMoveDirection(dt:number):Vector3{
 const position=new Vector3(player.position.x,0,player.position.z);

 // Keep one crystal destination until it is collected. Re-targeting every
 // frame made the mage zig-zag whenever a new crystal appeared nearby.
 if(!autoMoveTargetOrb||!orbs.includes(autoMoveTargetOrb)){
  autoMoveTargetOrb=null;
  let closestDistance=Infinity;
  for(const orb of orbs){
   const distance=Vector3.DistanceSquared(position,new Vector3(orb.mesh.position.x,0,orb.mesh.position.z));
   if(distance<closestDistance){closestDistance=distance;autoMoveTargetOrb=orb;}
  }
 }
 const desired=new Vector3();
 if(autoMoveTargetOrb){
  const toOrb=new Vector3(autoMoveTargetOrb.mesh.position.x-position.x,0,autoMoveTargetOrb.mesh.position.z-position.z);
  if(toOrb.lengthSquared()>1.4)desired.addInPlace(toOrb.normalize().scale(1.15));
 }
 const radius=position.length();
 const radial=radius>1?position.clone().normalize():new Vector3(Math.cos(elapsed*.22),0,Math.sin(elapsed*.22));
 const tangent=new Vector3(radial.z,0,-radial.x);
 desired.addInPlace(tangent.scale(.32));
 desired.addInPlace(radial.scale(-.14));
 // Dodge only at close range. Distant enemies must not constantly pull the
 // movement heading around while the auto-attacks independently target them.
 for(const foe of foes){
  if(!foe.alive)continue;
  const away=new Vector3(position.x-foe.root.position.x,0,position.z-foe.root.position.z);
  const distance=away.length();
  if(distance<5.4&&distance>.001){
   const danger=(5.4-distance)/5.4;
   desired.addInPlace(away.scale((1/distance)*danger*danger*3.2));
  }
 }
 const patrolLimit=ARENA_RADIUS-9;
 if(radius>patrolLimit){
  const inward=position.clone().scale(-1).normalize();
  desired.addInPlace(inward.scale(Math.min(3,(radius-patrolLimit)*.42)));
 }
 if(desired.lengthSquared()<.025)desired.addInPlace(tangent);
 desired.normalize();
 // Deliberately slow steering so movement is a readable path, not enemy tracking.
 autoMoveVector=Vector3.Lerp(autoMoveVector,desired,Math.min(1,dt*1.45));
 if(autoMoveVector.lengthSquared()<.01)autoMoveVector.copyFrom(desired);
 return autoMoveVector.normalize();
}
function updatePlayerFacing(move:Vector3,dt:number){
 // The whole character faces travel direction only. Auto-attacks never turn
 // the body toward a target; projectiles continue to home in independently.
 if(move.lengthSquared()<.025)return;
 // KayKit's glTF characters face +Z (glTF 2.0 forward axis).
 // Rotate that +Z facing vector into the actual movement direction.
 const targetYaw=Math.atan2(move.x,move.z);
 const delta=Math.atan2(Math.sin(targetYaw-player.rotation.y),Math.cos(targetYaw-player.rotation.y));
 player.rotation.y+=delta*Math.min(1,dt*6.2);
}
function updateAutoMoveButton(){
 const button=$<HTMLButtonElement>('autoMoveButton');
 const state=$('autoMoveState');
 button.classList.toggle('is-active',autoMoveEnabled);
 button.setAttribute('aria-pressed',String(autoMoveEnabled));
 state.textContent=autoMoveEnabled?'ON':'OFF';
}

function randomEnemyKind():EnemyKind {
  const r=Math.random();
  if(elapsed>145&&r<.2)return 'wisp';
  if(elapsed>90&&r<.43)return 'brute';
  if(elapsed>38&&r<.72)return 'runner';
  return 'crawler';
}
function makeEnemy(kind:EnemyKind,elite=false,spawnNear?:Vector3):Foe {
  const root=new TransformNode('forest rift creature',scene);
  const stats={crawler:{hp:30,speed:2.25,touch:8,xp:1,size:1},runner:{hp:21,speed:3.85,touch:7,xp:1,size:.85},brute:{hp:82,speed:1.25,touch:17,xp:3,size:1.5},wisp:{hp:42,speed:2.7,touch:11,xp:2,size:1.1},boss:{hp:520,speed:1.55,touch:24,xp:14,size:3.4}}[kind];
  const hpScale=1+Math.max(0,elapsed-60)*.0015,maxHp=stats.hp*hpScale*(elite?2.35:1);
  const part=(mesh:Mesh,pos:Vector3,mat:StandardMaterial,rot?:Vector3,outlined=false)=>{mesh.parent=root;mesh.position.copyFrom(pos);mesh.material=mat;if(rot)mesh.rotation.copyFrom(rot);if(outlined)outlineMesh(mesh,.8);return mesh;};
  const hide=kind==='wisp'?violetMat:kind==='boss'?shadowMat:kind==='brute'?monsterLavenderMat:monsterTealMat;
  if(kind==='crawler'){
    part(MeshBuilder.CreateSphere('chitin shell',{diameter:1.15,segments:10},scene),new Vector3(0,.65,0),hide,undefined,true);
    part(MeshBuilder.CreateSphere('segmented abdomen',{diameter:.78,segments:8},scene),new Vector3(0,.42,.55),monsterCoralMat);
    for(let i=0;i<6;i++){const side=i%2===0?-1:1,forward=Math.floor(i/2)-1;const leg=part(MeshBuilder.CreateCylinder('jointed claw leg',{height:.95,diameterTop:.07,diameterBottom:.17,tessellation:6},scene),new Vector3(side*.52,.42,forward*.38),hide);leg.rotation.z=side*-.9;part(MeshBuilder.CreateCylinder('hooked claw',{height:.35,diameterTop:0,diameterBottom:.12,tessellation:5},scene),new Vector3(side*.86,.18,forward*.42),eliteMat,new Vector3(0,0,side*-.8));}
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('burning eye',{diameter:.2,segments:8},scene),new Vector3(side*.22,.8,-.47),eliteMat);part(MeshBuilder.CreateCylinder('chitin horn',{height:.55,diameterTop:0,diameterBottom:.2,tessellation:6},scene),new Vector3(side*.34,1.1,.02),monsterCoralMat,new Vector3(0,0,side*.25));}
  }else if(kind==='runner'){
    part(MeshBuilder.CreateCylinder('lean monster torso',{height:1.15,diameterTop:.38,diameterBottom:.68,tessellation:8},scene),new Vector3(0,.93,0),hide,undefined,true);
    part(MeshBuilder.CreateSphere('wolf skull',{diameter:.72,segments:9},scene),new Vector3(0,1.72,-.12),monsterPearlMat,undefined,true);
    part(MeshBuilder.CreateBox('jaw plate',{width:.52,height:.2,depth:.45},scene),new Vector3(0,1.47,-.43),barkMat);
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('runner red eye',{diameter:.13,segments:8},scene),new Vector3(side*.2,1.78,-.43),eliteMat);part(MeshBuilder.CreateCylinder('bone horn',{height:.65,diameterTop:0,diameterBottom:.16,tessellation:6},scene),new Vector3(side*.25,2.16,-.1),monsterGoldMat,new Vector3(0,0,side*.3));part(MeshBuilder.CreateCylinder('long arm',{height:.88,diameterTop:.13,diameterBottom:.23,tessellation:7},scene),new Vector3(side*.48,.98,0),hide,new Vector3(0,0,side*-.48));part(MeshBuilder.CreateCylinder('long claw',{height:.45,diameterTop:0,diameterBottom:.14,tessellation:5},scene),new Vector3(side*.73,.52,-.08),monsterGoldMat,new Vector3(0,0,side*-.35));part(MeshBuilder.CreateCylinder('digitigrade leg',{height:.9,diameterTop:.15,diameterBottom:.24,tessellation:7},scene),new Vector3(side*.22,.34,.08),barkMat,new Vector3(0,0,side*.12));}
  }else if(kind==='brute'){
    part(MeshBuilder.CreateBox('stone brute torso',{width:1.65,height:1.8,depth:1.25},scene),new Vector3(0,1.04,0),hide,undefined,true);part(MeshBuilder.CreatePolyhedron('cracked chest crystal',{type:1,size:.5},scene),new Vector3(0,1.2,-.68),eliteMat,undefined,true);part(MeshBuilder.CreateBox('brute stone head',{width:.95,height:.72,depth:.82},scene),new Vector3(0,2.12,-.05),monsterPearlMat,undefined,true);
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('brute ember eye',{diameter:.2,segments:8},scene),new Vector3(side*.22,2.17,-.48),eyeMat);part(MeshBuilder.CreatePolyhedron('boulder pauldron',{type:1,size:.72},scene),new Vector3(side*1.02,1.7,0),monsterLavenderMat);part(MeshBuilder.CreateCylinder('massive arm',{height:1.2,diameter:.54,tessellation:7},scene),new Vector3(side*1.02,.85,0),hide);part(MeshBuilder.CreateSphere('stone fist',{diameter:.64,segments:8},scene),new Vector3(side*1.08,.24,-.05),monsterPearlMat);}
  }else if(kind==='wisp'){
    part(MeshBuilder.CreateSphere('spectral heart',{diameter:1.05,segments:12},scene),new Vector3(0,1.15,0),iceMat,undefined,true);part(MeshBuilder.CreateSphere('translucent veil',{diameter:1.55,segments:10},scene),new Vector3(0,1.15,0),material('wisp translucence',new Color3(.3,.55,.8),new Color3(.1,.22,.45),.28));
    const orbit=part(MeshBuilder.CreateTorus('floating rune orbit',{diameter:1.85,thickness:.1,tessellation:24},scene),new Vector3(0,1.15,0),violetMat);orbit.rotation.x=Math.PI/2;
    for(let i=0;i<4;i++)part(MeshBuilder.CreatePolyhedron('floating ice shard',{type:1,size:.22},scene),new Vector3(Math.cos(i*Math.PI/2)*.78,1.15+Math.sin(i*Math.PI/2)*.5,0),iceMat);
    for(const side of [-1,1])part(MeshBuilder.CreateSphere('spirit eye',{diameter:.14,segments:8},scene),new Vector3(side*.2,1.22,-.47),eyeMat);
  }else{
    part(MeshBuilder.CreateCylinder('titan lower armor',{height:1.4,diameterTop:1.05,diameterBottom:1.35,tessellation:8},scene),new Vector3(0,.78,0),hide);part(MeshBuilder.CreateCylinder('titan chestplate',{height:1.85,diameterTop:1.15,diameterBottom:1.65,tessellation:8},scene),new Vector3(0,2.1,0),monsterLavenderMat,undefined,true);part(MeshBuilder.CreatePolyhedron('titan rift heart',{type:1,size:.9},scene),new Vector3(0,2.25,-.85),eliteMat,undefined,true);part(MeshBuilder.CreateBox('titan helmet',{width:1.4,height:1.15,depth:1.1},scene),new Vector3(0,3.37,-.08),shadowMat,undefined,true);
    for(const side of [-1,1]){part(MeshBuilder.CreateSphere('titan burning eye',{diameter:.24,segments:8},scene),new Vector3(side*.28,3.31,-.8),eliteMat);part(MeshBuilder.CreateCylinder('titan horn',{height:1.55,diameterTop:0,diameterBottom:.42,tessellation:7},scene),new Vector3(side*.77,4.05,.08),monsterGoldMat,new Vector3(0,0,side*-.48));part(MeshBuilder.CreatePolyhedron('titan shoulder plate',{type:1,size:1.05},scene),new Vector3(side*1.17,2.65,0),stoneLightMat);part(MeshBuilder.CreateCylinder('titan gauntlet',{height:1.55,diameter:.62,tessellation:8},scene),new Vector3(side*1.1,1.72,0),hide);}
  }
  
  const angle=Math.random()*Math.PI*2,distance=spawnNear?10+Math.random()*4:16+Math.random()*4;
  let spawn=(spawnNear||player.position).add(new Vector3(Math.cos(angle)*distance,0,Math.sin(angle)*distance));
  if(spawn.length()>ARENA_RADIUS-1)spawn=spawn.normalize().scale(ARENA_RADIUS-1);
  root.position.copyFrom(spawn);
  const baseSpeed=stats.speed*(elite?1.12:1);
  const groundShadow=MeshBuilder.CreateDisc('rift creature soft ground shadow',{radius:stats.size*.74,tessellation:16},scene);
  groundShadow.position.set(root.position.x,.035,root.position.z);groundShadow.rotation.x=Math.PI/2;groundShadow.material=groundShadowMat;groundShadow.isPickable=false;
  let auraMesh:Mesh|null=null;
  if(elite||kind==='boss'){const aura=part(MeshBuilder.CreateTorus('rift aura',{diameter:stats.size*1.85,thickness:.2,tessellation:32},scene),new Vector3(0,.12,0),eliteMat);aura.rotation.x=Math.PI/2;auraMesh=aura;if(elite)for(let i=0;i<4;i++)part(MeshBuilder.CreateCylinder('elite crown spike',{height:.55,diameterTop:0,diameterBottom:.16,tessellation:6},scene),new Vector3(Math.cos(i*Math.PI/2)*.5,2.4,Math.sin(i*Math.PI/2)*.5),goldMat);}
  const foe:Foe={root,hp:maxHp,maxHp,speed:baseSpeed,baseSpeed,slowTime:0,slowFactor:1,stunTime:0,touch:stats.touch*(elite?1.4:1),xp:stats.xp*(elite?4:1),kind,elite,alive:true,hitCooldown:0,riftSpawn:!!spawnNear,groundShadow,aura:auraMesh};
  foes.push(foe);return foe;
}
function spawnHordePack(){
 if(foes.length>=MAX_ENEMIES-4)return;
 const directionAngle=Math.random()*Math.PI*2;
 const forward=new Vector3(Math.cos(directionAngle),0,Math.sin(directionAngle));
 const lateral=new Vector3(-forward.z,0,forward.x);
 const spawnDistance=23+Math.random()*4;
 const centre=player.position.add(forward.scale(spawnDistance));
 if(Math.hypot(centre.x,centre.z)>ARENA_RADIUS-7)centre.copyFrom(centre.normalize().scale(ARENA_RADIUS-7));
 const count=Math.min(5+Math.floor(elapsed/78),MAX_ENEMIES-foes.length);
 const hordeNumber=Math.floor(elapsed/14);
 for(let i=0;i<count;i++){
  const row=Math.floor(i/3),column=i%3;
  const kind=elapsed>145&&Math.random()<.22?'brute':randomEnemyKind();
  const foe=makeEnemy(kind as EnemyKind,hordeNumber%3===2&&i===0&&elapsed>30);
  const spread=(column-1)*2.15+(Math.random()-.5)*.55;
  const depth=(row-1)*1.65+(Math.random()-.5)*.55;
  foe.root.position.set(
   centre.x+lateral.x*spread+forward.x*depth,
   0,
   centre.z+lateral.z*spread+forward.z*depth
  );
  foe.groundShadow.position.set(foe.root.position.x,.035,foe.root.position.z);
 }
 showToast('HORDE APPROACHING · '+count+' CREATURES');
}
function makeOrb(position:Vector3,value=1) {
  const mesh=MeshBuilder.CreatePolyhedron('mana shard',{type:1,size:value>1?.46:.29},scene);
  mesh.position=position.add(new Vector3(0,.35,0));mesh.material=value>1?goldMat:xpMat;
  const halo=MeshBuilder.CreateTorus('mana shard halo',{diameter:value>1?.88:.6,thickness:.045,tessellation:16},scene);
  halo.parent=mesh;halo.rotation.x=Math.PI/2;halo.material=value>1?flowerGoldMat:iceMat;
  const heart=MeshBuilder.CreateSphere('mana shard luminous core',{diameter:value>1?.2:.13,segments:6},scene);
  heart.parent=mesh;heart.material=flowerGoldMat;
  orbs.push({mesh,value});
}
function burst(position:Vector3,mat:StandardMaterial,count=6) {
  for(let i=0;i<count;i++){
    const size=.13+Math.random()*.17;
    const spark=MeshBuilder.CreatePolyhedron('faceted spell sparkle',{type:i%2===0?1:2,size},scene);
    spark.position=position.clone();
    spark.material=mat;
    spark.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
    const velocity=new Vector3((Math.random()-.5)*5.5,.7+Math.random()*3.5,(Math.random()-.5)*5.5);
    (spark as Mesh & {metadata?:unknown}).metadata={velocity};
    effects.push({mesh:spark,life:.58,maxLife:.58,spin:new Vector3((Math.random()-.5)*8,(Math.random()-.5)*8,(Math.random()-.5)*8),fade:true});
  }
}
function makeRing(position:Vector3,diameter:number,mat:StandardMaterial) {
  const outer=MeshBuilder.CreateTorus('spell shockwave outer',{diameter,thickness:.23,tessellation:56},scene);
  outer.position=position.clone();outer.position.y=.16;outer.rotation.x=Math.PI/2;outer.scaling.setAll(.1);
  effects.push({mesh:outer,life:.62,maxLife:.62,growth:2.9,fade:true});
  const inner=MeshBuilder.CreateTorus('spell shockwave inner',{diameter:diameter*.72,thickness:.095,tessellation:44},scene);
  inner.position=position.clone();inner.position.y=.2;inner.rotation.x=Math.PI/2;inner.scaling.setAll(.07);
  effects.push({mesh:inner,life:.48,maxLife:.48,growth:3.4,fade:true});
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;
   const rune=MeshBuilder.CreatePolyhedron('rune shockwave fragment',{type:i%2?2:1,size:.16},scene);
   rune.position=position.add(new Vector3(Math.cos(angle)*diameter*.16,.23,Math.sin(angle)*diameter*.16));
   rune.scaling.set(.72,1.35,.72);rune.material=mat;
   effects.push({mesh:rune,life:.54,maxLife:.54,growth:1.1,spin:new Vector3(.6,1.8,.4),fade:true});
  }
}
function makeBossTelegraph(position:Vector3) {
  const ring=MeshBuilder.CreateTorus('titan ground warning',{diameter:8.2,thickness:.2,tessellation:48},scene);
  ring.position=position.clone();ring.position.y=.13;ring.rotation.x=Math.PI/2;ring.material=eyeMat;
  ring.scaling.setAll(.94);
  effects.push({mesh:ring,life:1.05,maxLife:1.05,growth:.08});
}
function disposeRiftEventVisuals(event:RiftEventState){
 event.ring.dispose();event.outerRing.dispose();event.core.dispose();event.pedestal.dispose();event.shards.forEach(mesh=>mesh.dispose());event.light.dispose();
}
function updateRiftWaypoint(event:RiftEventState){
 const dx=event.site.position.x-player.position.x;
 const dz=event.site.position.z-player.position.z;
 const forwardX=-Math.cos(camera.alpha),forwardZ=-Math.sin(camera.alpha);
 const rightX=-Math.sin(camera.alpha),rightZ=Math.cos(camera.alpha);
 const forward=dx*forwardX+dz*forwardZ;
 const right=dx*rightX+dz*rightZ;
 const angle=Math.atan2(right,forward)*180/Math.PI;
 const distance=Math.hypot(dx,dz);
 const arrow=$<HTMLElement>('riftWaypointArrow');
 arrow.style.transform='rotate('+angle.toFixed(1)+'deg)';
 arrow.classList.toggle('is-near',distance<10.3);
 $('riftWaypointDistance').textContent=Math.round(distance)+' m';
}
function startRiftConvergence(){
 const site=riftSites[riftEventsStarted%riftSites.length];riftEventsStarted++;
 const ring=MeshBuilder.CreateTorus('rift convergence inner seal',{diameter:17,thickness:.22,tessellation:64},scene);
 ring.position=site.position.clone();ring.position.y=.17;ring.rotation.x=Math.PI/2;ring.material=site.accent;
 const outerRing=MeshBuilder.CreateTorus('rift convergence outer seal',{diameter:21,thickness:.1,tessellation:64},scene);
 outerRing.position=site.position.clone();outerRing.position.y=.13;outerRing.rotation.x=Math.PI/2;outerRing.material=goldMat;
 const pedestal=MeshBuilder.CreateCylinder('rift convergence pedestal',{height:.85,diameter:2.5,tessellation:8},scene);
 pedestal.position=site.position.add(new Vector3(0,.35,0));pedestal.material=stoneLightMat;
 const core=MeshBuilder.CreatePolyhedron('rift convergence heart',{type:1,size:1.55},scene);
 core.position=site.position.add(new Vector3(0,2.1,0));core.scaling.set(.9,1.6,.9);core.material=site.accent;
 const shards:Mesh[]=[];
 for(let i=0;i<5;i++){
  const shard=MeshBuilder.CreatePolyhedron('rift convergence orbit shard',{type:1,size:.36+(i%2)*.12},scene);
  shard.position=site.position.add(new Vector3(Math.cos(i*Math.PI*2/5)*3.2,1.3+Math.sin(i*1.7)*.4,Math.sin(i*Math.PI*2/5)*3.2));
  shard.material=i%2?goldMat:site.accent;shards.push(shard);
 }
 const light=new PointLight('rift convergence beacon light',site.position.add(new Vector3(0,3,0)),scene);
 light.diffuse=site.accent.diffuseColor.clone();light.intensity=2.2;light.range=26;
 riftEvent={site,timeLeft:56,charge:0,spawnTimer:2.4,ring,outerRing,core,shards,light,pedestal};
 $('riftEventHud').classList.remove('hidden');
 $('riftEventName').textContent=site.name+' · RIFT CONVERGENCE';
 $('riftEventHint').textContent='ENTER THE RUNE CIRCLE TO STABILIZE';
 $('riftEventFill').style.width='0%';
 showToast('RIFT CONVERGENCE · '+site.name);
}
function failRiftConvergence(){
 if(!riftEvent)return;
 disposeRiftEventVisuals(riftEvent);riftEvent=null;
 $('riftEventHud').classList.add('hidden');
 // Missing an optional rift only forfeits that event. Remove its bonus wave
 // so it cannot snowball into an unintended run-ending enemy pile-up.
 for(let i=foes.length-1;i>=0;i--){
  const foe=foes[i];
  if(foe.riftSpawn){
   foe.alive=false;
   foe.root.dispose();foe.groundShadow.dispose();foe.aura?.dispose();
   foes.splice(i,1);
  }
 }
 showToast('RIFT MISSED · EXPEDITION CONTINUES');
 if(riftEventsStarted<3)nextRiftEventAt=elapsed+82;
}
function makeRiftBlessingReward(){
 if(!riftEvent)return;
 disposeRiftEventVisuals(riftEvent);riftEvent=null;
 $('riftEventHud').classList.add('hidden');
 paused=true;
 const cards=[
  {id:'astralOrbit' as const,name:'ASTRAL ORBIT',icon:'✧',desc:'Summon orbiting star shards that burn nearby enemies. Each blessing rank adds power and another shard.'},
  {id:'echoPulse' as const,name:'ECHO PULSE',icon:'◎',desc:'Release a powerful astral shockwave at regular intervals, damaging and briefly stunning nearby foes.'},
  {id:'soulBloom' as const,name:'SOUL BLOOM',icon:'✿',desc:'Every few kills bloom into restorative energy. Higher ranks trigger more often and heal more.'}
 ];
 const pool=cards.filter(card=>runBlessings[card.id]<3).sort(()=>Math.random()-.5);
 const wrap=$('riftRewardCards');wrap.innerHTML='';
 pool.forEach((card,index)=>{
  const rank=runBlessings[card.id]+1;
  const button=document.createElement('button');
  button.className='rift-reward-card';
  button.innerHTML='<span class="rift-reward-rarity">RIFT BLESSING · RANK '+rank+'</span><span class="rift-reward-icon">'+card.icon+'</span><strong>'+card.name+'</strong><small>'+card.desc+'</small><em>CLAIM BLESSING '+(index+1)+'</em>';
  button.addEventListener('click',()=>{
   runBlessings[card.id]=rank;
   if(card.id==='astralOrbit')refreshAstralOrbit();
   if(card.id==='echoPulse')echoPulseTimer=4;
   if(card.id==='soulBloom'){hp=Math.min(maxHp,hp+12);burst(player.position.add(new Vector3(0,1.2,0)),xpMat,14);}
   $('riftReward').classList.add('hidden');
   showToast(card.name+' · RANK '+rank);
   if(pendingLevelUps>0)chooseLevelUp();else paused=false;
   updateHUD();
  });
  wrap.append(button);
 });
 $('riftReward').classList.remove('hidden');
}
function updateRiftConvergence(dt:number){
 if(!riftEvent){
  if(elapsed>=nextRiftEventAt&&elapsed<300&&riftEventsStarted<3)startRiftConvergence();
  else return;
 }
 const event=riftEvent;if(!event)return;
 updateRiftWaypoint(event);
 event.timeLeft-=dt;event.spawnTimer-=dt;
 event.core.rotation.y+=dt*.82;
 event.core.position.y=2.05+Math.sin(elapsed*2.4)*.24;
 event.outerRing.rotation.z+=dt*.08;
 event.shards.forEach((shard,index)=>{
  const phase=elapsed*.72+index*Math.PI*2/event.shards.length;
  shard.position.set(event.site.position.x+Math.cos(phase)*3.25,1.25+Math.sin(elapsed*2+index)*.18,event.site.position.z+Math.sin(phase)*3.25);
  shard.rotation.set(phase,phase*.7,phase*.4);
 });
 event.light.intensity=1.6+Math.sin(elapsed*5)*.55;
 const inside=Vector3.DistanceSquared(player.position,event.site.position)<10.3*10.3;
 if(inside)event.charge=Math.min(100,event.charge+dt*2.45);
 else event.charge=Math.max(0,event.charge-dt*.72);
 if(event.spawnTimer<=0&&foes.length<MAX_ENEMIES-4){
  event.spawnTimer=4.2;
  const kind=elapsed>150&&Math.random()<.42?'wisp':Math.random()<.55?'runner':'crawler';
  makeEnemy(kind,false,event.site.position);
 }
 $('riftEventHint').textContent=inside?'HOLD THE ALTAR · '+Math.floor(event.charge)+'%':'MOVE INTO THE RUNE CIRCLE';
 $('riftEventFill').style.width=event.charge.toFixed(1)+'%';
 $('riftEventClock').textContent=Math.ceil(event.timeLeft)+'s';
 if(event.charge>=100){makeRiftBlessingReward();if(riftEventsStarted<3)nextRiftEventAt=elapsed+82;}
 else if(event.timeLeft<=0)failRiftConvergence();
}
function refreshAstralOrbit(){
 astralOrbitShards.forEach(mesh=>mesh.dispose());astralOrbitShards.length=0;
 const rank=runBlessings.astralOrbit;if(!rank)return;
 const count=2+rank;
 for(let i=0;i<count;i++){
  const shard=MeshBuilder.CreatePolyhedron('astral orbit guardian',{type:1,size:.32+rank*.045},scene);
  shard.parent=player;shard.material=rank>=3?goldMat:violetMat;shard.isPickable=false;
  astralOrbitShards.push(shard);
 }
}
function updateRiftBlessings(dt:number){
 if(runBlessings.astralOrbit>0){
  astralOrbitClock+=dt;astralOrbitDamageTimer-=dt;
  const rank=runBlessings.astralOrbit,count=astralOrbitShards.length;
  astralOrbitShards.forEach((shard,index)=>{
   const phase=astralOrbitClock*(1.15+rank*.12)+index*Math.PI*2/count;
   shard.position.set(Math.cos(phase)*(2.25+rank*.18),1.05+Math.sin(phase*1.6)*.35,Math.sin(phase)*(2.25+rank*.18));
   shard.rotation.set(phase,phase*.8,phase*.5);
  });
  if(astralOrbitDamageTimer<=0){
   astralOrbitDamageTimer=.82;
   for(const shard of astralOrbitShards){
    const origin=shard.getAbsolutePosition();
    const target=foes.filter(foe=>foe.alive&&Vector3.DistanceSquared(foe.root.position,origin)<1.8*1.8).sort((a,b)=>Vector3.DistanceSquared(a.root.position,origin)-Vector3.DistanceSquared(b.root.position,origin))[0];
    if(target){target.hp-=fireDamage*(.72+rank*.3);burst(target.root.position.add(new Vector3(0,.8,0)),violetMat,3);if(target.hp<=0)killEnemy(target);}
   }
  }
 }
 if(runBlessings.echoPulse>0){
  echoPulseTimer-=dt;
  if(echoPulseTimer<=0){
   const rank=runBlessings.echoPulse;echoPulseTimer=Math.max(7.5,13.2-rank*1.45);
   makeRing(player.position,18,rank>=3?goldMat:violetMat);
   foes.slice().forEach(foe=>{
    if(Vector3.DistanceSquared(foe.root.position,player.position)<9*9){
     foe.hp-=lightningDamage*(.95+rank*.32);applyFrostSlow(foe,.76,1.25,.58);
     burst(foe.root.position.add(new Vector3(0,.8,0)),violetMat,3);
     if(foe.hp<=0)killEnemy(foe);
    }
   });
   showToast('ECHO PULSE');
  }
 }
}
function killEnemy(foe:Foe) {
  if(!foe.alive)return;
  foe.alive=false;
  const index=foes.indexOf(foe);if(index>=0)foes.splice(index,1);
  const pos=foe.root.position.clone();
  burst(pos,foe.kind==='wisp'?iceMat:foe.kind==='boss'?goldMat:fireMat,foe.kind==='boss'?22:7);
  foe.root.dispose();foe.groundShadow.dispose();foe.aura?.dispose();
  makeOrb(pos,foe.xp);
  const reward=foe.kind==='boss'?100:foe.elite?12:1;
  runGold+=reward;
  kills++;
  if(riftEvent&&Vector3.DistanceSquared(pos,riftEvent.site.position)<12.5*12.5)riftEvent.charge=Math.min(100,riftEvent.charge+10);
  if(runBlessings.soulBloom>0&&kills%Math.max(2,5-runBlessings.soulBloom)===0){
   const heal=5+runBlessings.soulBloom*4;hp=Math.min(maxHp,hp+heal);burst(pos,xpMat,9);showToast('SOUL BLOOM · +'+heal+' HEALTH');
  }
  if(foe.kind==='boss'){
    boss=null;
    endRun(true);
  }
  if(selectedHero.id==='noctis'){
    noctisHealCounter++;
    if(noctisHealCounter>=8){noctisHealCounter=0;hp=Math.min(maxHp,hp+8);showToast('Shadow Leech: +8 Health');}
  }
}
function nearestEnemies(limit=1):Foe[] {
  return foes.filter(f=>f.alive).sort((a,b)=>Vector3.DistanceSquared(a.root.position,player.position)-Vector3.DistanceSquared(b.root.position,player.position)).slice(0,limit);
}
function shoot(target:Foe) {
  playHeroAction('Spellcast_Shoot');
  for(let n=0;n<projectileCount;n++){
    const bolt=MeshBuilder.CreatePolyhedron('glowing firebolt',{type:1,size:.31},scene);
    bolt.material=fireMat;
    bolt.scaling.set(.82,1.04,1.38);
    bolt.rotation.z=Math.random()*.35;
    const halo=MeshBuilder.CreateTorus('firebolt outer halo',{diameter:.76,thickness:.065,tessellation:18},scene);
    halo.parent=bolt;halo.rotation.x=Math.PI/2;halo.material=goldMat;
    const inner=MeshBuilder.CreateTorus('firebolt inner halo',{diameter:.46,thickness:.035,tessellation:16},scene);
    inner.parent=bolt;inner.rotation.y=Math.PI/2;inner.material=flowerGoldMat;
    const hotCore=MeshBuilder.CreateSphere('firebolt white hot core',{diameter:.2,segments:7},scene);
    hotCore.parent=bolt;hotCore.material=flowerGoldMat;
    for(let i=0;i<3;i++){
     const ember=MeshBuilder.CreateSphere('firebolt trailing ember',{diameter:.11-i*.018,segments:6},scene);
     ember.parent=bolt;ember.position.z=.25+i*.16;ember.position.x=(Math.random()-.5)*.12;
     ember.material=i===1?fireMat:goldMat;
    }
    const spread=(n-(projectileCount-1)/2)*.13;
    bolt.position=player.position.add(new Vector3(spread,1.1,.2));
    const critical=Math.random()<critChance?1.85:1;
    projectiles.push({mesh:bolt,target,damage:fireDamage*(n===0?1:.72)*critical,speed:13,life:3.5});
  }
}
function makeLightningArc(from:Vector3,to:Vector3,color=new Color3(.38,.78,1)){
  const points=[from.clone()];
  for(let i=1;i<6;i++){
   const t=i/6,point=Vector3.Lerp(from,to,t);
   point.addInPlace(new Vector3((Math.random()-.5)*1.25,.25+Math.random()*.55,(Math.random()-.5)*1.25));
   points.push(point);
  }
  points.push(to.clone());
  const core=MeshBuilder.CreateLines('spell lightning white-hot core',{points},scene);
  core.color=new Color3(.82,.96,1);core.alpha=1;effects.push({mesh:core,life:.2,maxLife:.2,fade:true});
  const glow=MeshBuilder.CreateLines('spell lightning coloured glow',{points:points.map(p=>p.clone()),useVertexAlpha:true},scene);
  glow.color=color;glow.alpha=.72;effects.push({mesh:glow,life:.27,maxLife:.27,fade:true});
  const mid=points[Math.floor(points.length*.55)];
  const branchEnd=Vector3.Lerp(mid,to,.34).add(new Vector3((Math.random()-.5)*1.8,.15,(Math.random()-.5)*1.8));
  const branch=MeshBuilder.CreateLines('spell lightning branch',{points:[mid.clone(),Vector3.Lerp(mid,branchEnd,.55).add(new Vector3(0,.32,0)),branchEnd]},scene);
  branch.color=color;branch.alpha=.86;effects.push({mesh:branch,life:.18,maxLife:.18,fade:true});
}
function applyFrostSlow(foe:Foe,factor:number,duration:number,stun=0){
  foe.slowFactor=Math.min(foe.slowFactor,factor);
  foe.slowTime=Math.max(foe.slowTime,duration);
  foe.speed=foe.baseSpeed*foe.slowFactor;
  foe.stunTime=Math.max(foe.stunTime,stun);
}
function chainLightning() {
  playHeroAction('Spellcast_Shoot');
  const targets=nearestEnemies(lightningTargets);
  if(!targets.length)return;
  let previous=player.position.add(new Vector3(0,1.2,0));
  targets.forEach((foe,index)=>{
    const end=foe.root.position.add(new Vector3(0,.65,0));
    makeLightningArc(previous,end);
    foe.hp-=lightningDamage*(index===0?1:.72);
    if(evolvedSkills.frozenCircuit)applyFrostSlow(foe,.62,1.8);
    burst(end,iceMat,4);
    if(foe.hp<=0)killEnemy(foe);
    previous=end;
  });
}
function frostNova() {
  playHeroAction('Spellcast_Raise');
  const radius=frostRadius;
  makeRing(player.position,radius*2,iceMat);
  if(evolvedSkills.steamConflux)makeRing(player.position,radius*1.35,fireMat);
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6,shard=MeshBuilder.CreatePolyhedron('frost nova rising crystal',{type:2,size:.27+Math.random()*.1},scene);
   shard.position=player.position.add(new Vector3(Math.cos(angle)*radius*.68,.18,Math.sin(angle)*radius*.68));
   shard.scaling.set(.7,1.7,.7);shard.material=iceMat;
   (shard as Mesh & {metadata?:unknown}).metadata={velocity:new Vector3(Math.cos(angle)*(1.3+Math.random()),2.8+Math.random()*1.8,Math.sin(angle)*(1.3+Math.random()))};
   effects.push({mesh:shard,life:.82,maxLife:.82,spin:new Vector3(.5,1.4,.4),fade:true});
  }
  foes.slice().forEach(foe=>{
    if(Vector3.Distance(foe.root.position,player.position)<radius){
      foe.hp-=frostDamage*(selectedHero.id==='frost'?1.35:1);
      applyFrostSlow(foe,evolvedSkills.absoluteZero?.18:.58,evolvedSkills.absoluteZero?3:1.8,evolvedSkills.absoluteZero?.72:0);
      if(evolvedSkills.steamConflux){
        foe.hp-=fireDamage*.42;
        burst(foe.root.position.add(new Vector3(0,.8,0)),fireMat,3);
      }
      if(foe.hp<=0)killEnemy(foe);
    }
  });
  showToast(evolvedSkills.absoluteZero?'ABSOLUTE ZERO':evolvedSkills.steamConflux?'STEAM CONFLUX':'FROST NOVA');
}
function showToast(message:string) {
  const node=$('toast');node.textContent=message;node.classList.add('visible');
  window.clearTimeout(Number(node.dataset.timer||0));
  node.dataset.timer=String(window.setTimeout(()=>node.classList.remove('visible'),1300));
}
type SkillFamily='fire'|'storm'|'frost'|'arcane'|'synergy';
type CardRarity='common'|'rare'|'epic'|'legendary';
type Upgrade={id:string;name:string;desc:string;icon:string;family:SkillFamily;rarity:CardRarity;rankLabel:string;apply:()=>void};
function incrementUtility(id:string){utilityRanks[id]=(utilityRanks[id]||0)+1;}
function availableUpgrades():Upgrade[]{
 const cards:Upgrade[]=[
  {id:'emberheart',name:'Emberheart',desc:'+22% Firebolt damage. Each rank feeds the Inferno path.',icon:'✹',family:'fire',rarity:'common',rankLabel:'FIRE SKILL',apply:()=>{skillRanks.fire++;fireDamage*=1.22;}},
  {id:'twinflames',name:'Twin Flames',desc:'Fire +1 additional projectile, up to 5.',icon:'✦',family:'fire',rarity:'rare',rankLabel:'FIRE SKILL',apply:()=>{skillRanks.fire++;projectileCount=Math.min(5,projectileCount+1);}},
  {id:'cindertempo',name:'Cinder Tempo',desc:'Firebolts cast 12% faster.',icon:'⌁',family:'fire',rarity:'epic',rankLabel:'FIRE SKILL',apply:()=>{skillRanks.fire++;fireRate=Math.max(.38,fireRate*.88);}},
  {id:'stormconduit',name:'Storm Conduit',desc:'+22% Chain Lightning damage.',icon:'ϟ',family:'storm',rarity:'common',rankLabel:'STORM SKILL',apply:()=>{skillRanks.storm++;lightningDamage*=1.22;}},
  {id:'chainreaction',name:'Chain Reaction',desc:'Lightning jumps to +1 target, up to 7.',icon:'ϟ',family:'storm',rarity:'rare',rankLabel:'STORM SKILL',apply:()=>{skillRanks.storm++;lightningTargets=Math.min(7,lightningTargets+1);}},
  {id:'stormcycle',name:'Storm Cycle',desc:'Chain Lightning cooldown -12%.',icon:'⚡',family:'storm',rarity:'epic',rankLabel:'STORM SKILL',apply:()=>{skillRanks.storm++;lightningCooldown=Math.max(2.4,lightningCooldown*.88);}},
  {id:'glacialforce',name:'Glacial Force',desc:'+22% Frost Nova damage.',icon:'❄',family:'frost',rarity:'common',rankLabel:'FROST SKILL',apply:()=>{skillRanks.frost++;frostDamage*=1.22;}},
  {id:'rimecircle',name:'Rime Circle',desc:'Frost Nova radius +0.8 and stronger slow.',icon:'❄',family:'frost',rarity:'rare',rankLabel:'FROST SKILL',apply:()=>{skillRanks.frost++;frostRadius+=.8;}},
  {id:'wintertempo',name:'Winter Tempo',desc:'Frost Nova cooldown -12%.',icon:'✧',family:'frost',rarity:'epic',rankLabel:'FROST SKILL',apply:()=>{skillRanks.frost++;frostCooldown=Math.max(3.2,frostCooldown*.88);}},
  {id:'vitality',name:'Vitality Rune',desc:'+16 maximum Health and restore 16 Health.',icon:'♥',family:'arcane',rarity:'common',rankLabel:'ARCANE',apply:()=>{incrementUtility('vitality');maxHp+=16;hp=Math.min(maxHp,hp+16);}},
  {id:'swift',name:'Windstep',desc:'+10% movement speed.',icon:'➤',family:'arcane',rarity:'rare',rankLabel:'ARCANE',apply:()=>{incrementUtility('swift');moveSpeed*=1.1;}},
  {id:'magnet',name:'Soul Magnet',desc:'Collect mana shards from +1.5 units farther away.',icon:'◉',family:'arcane',rarity:'common',rankLabel:'ARCANE',apply:()=>{incrementUtility('magnet');magnetRadius+=1.5;}},
  {id:'ward',name:'Runic Armor',desc:'Reduce contact damage taken by 8%.',icon:'◈',family:'arcane',rarity:'rare',rankLabel:'ARCANE',apply:()=>{incrementUtility('ward');damageReduction=Math.min(.48,damageReduction+.08);}},
  {id:'focus',name:'Arcane Focus',desc:'+5% spell critical chance.',icon:'✧',family:'arcane',rarity:'epic',rankLabel:'ARCANE',apply:()=>{incrementUtility('focus');critChance=Math.min(.48,critChance+.05);}},
  {id:'arcanesurge',name:'Arcane Surge',desc:'+8% damage to Fire, Storm, and Frost.',icon:'✧',family:'arcane',rarity:'epic',rankLabel:'ARCANE MASTERY',apply:()=>{fireDamage*=1.08;lightningDamage*=1.08;frostDamage*=1.08;}}
 ];
 const available=cards.filter(card=>{
  if(card.family==='fire')return skillRanks.fire<5&&(card.id!=='twinflames'||projectileCount<5);
  if(card.family==='storm')return skillRanks.storm<5&&(card.id!=='chainreaction'||lightningTargets<7);
  if(card.family==='frost')return skillRanks.frost<5;
  if(card.id==='arcanesurge')return true;
  return (utilityRanks[card.id]||0)<3;
 });
 if(skillRanks.fire>=3&&!evolvedSkills.inferno)available.push({id:'inferno',name:'INFERNO CROWN',desc:'Evolve Fire: every Firebolt impact erupts in a burning area blast.',icon:'🔥',family:'fire',rarity:'legendary',rankLabel:'FIRE EVOLUTION',apply:()=>{evolvedSkills.inferno=true;fireDamage*=1.28;}});
 if(skillRanks.storm>=3&&!evolvedSkills.tempest)available.push({id:'tempest',name:'TEMPEST CROWN',desc:'Evolve Storm: +2 lightning jumps and a devastating damage surge.',icon:'🌩',family:'storm',rarity:'legendary',rankLabel:'STORM EVOLUTION',apply:()=>{evolvedSkills.tempest=true;lightningTargets=Math.min(9,lightningTargets+2);lightningDamage*=1.32;}});
 if(skillRanks.frost>=3&&!evolvedSkills.absoluteZero)available.push({id:'absolutezero',name:'ABSOLUTE ZERO',desc:'Evolve Frost: Nova freezes enemies in a wider, brutal ice field.',icon:'🧊',family:'frost',rarity:'legendary',rankLabel:'FROST EVOLUTION',apply:()=>{evolvedSkills.absoluteZero=true;frostRadius+=1.35;frostDamage*=1.2;}});
 if(skillRanks.fire>=2&&skillRanks.frost>=2&&!evolvedSkills.steamConflux)available.push({id:'steamconflux',name:'STEAM CONFLUX',desc:'Combine Fire + Frost: Nova adds a second burning shockwave.',icon:'♨',family:'synergy',rarity:'epic',rankLabel:'ELEMENTAL SYNERGY',apply:()=>{evolvedSkills.steamConflux=true;frostDamage*=1.12;}});
 if(skillRanks.fire>=2&&skillRanks.storm>=2&&!evolvedSkills.voltaicEmber)available.push({id:'voltaicember',name:'VOLTAIC EMBER',desc:'Combine Fire + Storm: Firebolt impacts arc lightning into nearby enemies.',icon:'⚡',family:'synergy',rarity:'epic',rankLabel:'ELEMENTAL SYNERGY',apply:()=>{evolvedSkills.voltaicEmber=true;lightningDamage*=1.12;}});
 if(skillRanks.storm>=2&&skillRanks.frost>=2&&!evolvedSkills.frozenCircuit)available.push({id:'frozencircuit',name:'FROZEN CIRCUIT',desc:'Combine Storm + Frost: every lightning hit chills its target.',icon:'❄',family:'synergy',rarity:'epic',rankLabel:'ELEMENTAL SYNERGY',apply:()=>{evolvedSkills.frozenCircuit=true;lightningTargets=Math.min(9,lightningTargets+1);}});
 return available;
}
function updateSkillBuild(){
 $('buildFireRank').textContent='LV '+skillRanks.fire;
 $('buildStormRank').textContent='LV '+skillRanks.storm;
 $('buildFrostRank').textContent='LV '+skillRanks.frost;
 $('fireSkillRank').textContent='RANK '+skillRanks.fire;
 $('stormSkillRank').textContent='RANK '+skillRanks.storm;
 $('frostSkillRank').textContent='RANK '+skillRanks.frost;
 $('buildFireFill').style.width=Math.min(100,skillRanks.fire/3*100)+'%';
 $('buildStormFill').style.width=Math.min(100,skillRanks.storm/3*100)+'%';
 $('buildFrostFill').style.width=Math.min(100,skillRanks.frost/3*100)+'%';
 $('buildEvolutions').textContent=[
  evolvedSkills.inferno?'INFERNO':null,evolvedSkills.tempest?'TEMPEST':null,evolvedSkills.absoluteZero?'ABSOLUTE ZERO':null,
  evolvedSkills.steamConflux?'STEAM CONFLUX':null,evolvedSkills.voltaicEmber?'VOLTAIC EMBER':null,evolvedSkills.frozenCircuit?'FROZEN CIRCUIT':null
 ].filter(Boolean).join(' · ')||'CHOOSE ELEMENTS · DISCOVER SYNERGIES';
}
function chooseLevelUp() {
 if(pendingLevelUps>0)pendingLevelUps--;
 paused=true;$('levelup').classList.remove('hidden');
 const wrap=$('upgrades');wrap.innerHTML='';
 updateSkillBuild();
 const available=availableUpgrades();
 const randomize=<T,>(items:T[])=>items.slice().sort(()=>Math.random()-.5);
 const spellCards=randomize(available.filter(card=>card.family!=='arcane'));
 const utilityCards=randomize(available.filter(card=>card.family==='arcane'));
 const specialCards=randomize(available.filter(card=>card.rarity==='epic'||card.rarity==='legendary'));
 const first:Upgrade|undefined=specialCards.length&&Math.random()<.62?specialCards[0]:spellCards[0]||utilityCards[0];
 const pool:Upgrade[]=[];
 if(first)pool.push(first);
 for(const card of randomize(available.filter(card=>card!==first))){
  if(pool.length>=3)break;
  pool.push(card);
 }
 pool.forEach((up,index)=>{
  const button=document.createElement('button');
  button.className='upgrade upgrade-card rarity-'+up.rarity+' family-'+up.family;
  const rankText=up.family==='fire'?'FIRE · LV '+skillRanks.fire:
    up.family==='storm'?'STORM · LV '+skillRanks.storm:
    up.family==='frost'?'FROST · LV '+skillRanks.frost:up.rankLabel;
  button.innerHTML='<span class="card-rarity">'+up.rarity.toUpperCase()+' · '+rankText+'</span><span class="upgrade-icon">'+up.icon+'</span><strong>'+up.name+'</strong><small>'+up.desc+'</small><em>CHOOSE CARD '+(index+1)+'</em>';
  button.addEventListener('click',()=>{
   up.apply();updateSkillBuild();showToast(up.name);updateHUD();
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
  $('hudHeroName').textContent=selectedHero.name;
  $('hudHeroRole').textContent=selectedHero.title.toUpperCase();
  $('hudHeroIcon').textContent=selectedHero.id==='ignis'?'🔥':selectedHero.id==='frost'?'❄️':'🌙';
  $('heroHudBadge').className='hero-hud-badge hero-'+selectedHero.id;
  $('missionStage').textContent=bossSpawned?'FINAL ENCOUNTER':'WAVE '+Math.min(5,Math.floor(elapsed/60)+1)+' / 5';
  $('missionProgress').style.width=(bossSpawned?100:Math.min(100,elapsed/300*100))+'%';
  $('health').textContent='HP '+Math.ceil(hp)+' / '+maxHp;
  $('healthFill').style.width=Math.max(0,hp/maxHp*100)+'%';
  $('combatFooter').querySelector('.health-meter')?.classList.toggle('is-critical',hp/maxHp<=.25);
  $('level').textContent='LEVEL '+level;
  $('xpFill').style.width=Math.min(100,xp/xpNeed*100)+'%';
  $('time').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
  $('kills').textContent=String(kills);$('runGold').textContent=String(runGold);
  $('goldBank').textContent=String(goldBank);
  $('fireCooldown').textContent='✹ '+Math.max(0,fireRate-fireTimer).toFixed(1)+'s';
  $('lightningCooldown').textContent='ϟ '+Math.max(0,lightningCooldown-lightningTimer).toFixed(1)+'s';
  $('fireSkillRank').textContent='RANK '+skillRanks.fire;
  $('stormSkillRank').textContent='RANK '+skillRanks.storm;
  $('frostSkillRank').textContent='RANK '+skillRanks.frost;
  $('frostCooldown').textContent='❄ '+Math.max(0,frostCooldown-frostTimer).toFixed(1)+'s';
  if(boss&&boss.alive){
    $('bossHud').classList.remove('hidden');
    $('bossHealth').style.width=Math.max(0,boss.hp/boss.maxHp*100)+'%';
    $('bossLabel').textContent='RIFT TITAN · '+Math.ceil(boss.hp)+' HP';
  } else $('bossHud').classList.add('hidden');
}
function clearRunObjects() {
  if(riftEvent){disposeRiftEventVisuals(riftEvent);riftEvent=null;}
  astralOrbitShards.forEach(mesh=>mesh.dispose());astralOrbitShards.length=0;
  foes.splice(0).forEach(f=>{f.alive=false;f.root.dispose();f.groundShadow.dispose();f.aura?.dispose();});
  projectiles.splice(0).forEach(p=>p.mesh.dispose());
  orbs.splice(0).forEach(o=>o.mesh.dispose());
  effects.splice(0).forEach(e=>e.mesh.dispose());
}
function resetRun() {
  clearRunObjects();autoMoveTargetOrb=null;autoMoveVector.set(1,0,0);player.position.set(0,0,0);camera.setTarget(cameraLookAhead.clone());if(activeHeroModel){activeHeroModel.animationGroups.forEach(group=>group.stop());activeHeroModel.actionPlaying=false;activeHeroModel.currentAnimation='';activeHeroModel.actionToken++;}heroIsMoving=false;playHeroLocomotion();
  skillRanks={fire:0,storm:0,frost:0};utilityRanks={};evolvedSkills={inferno:false,tempest:false,absoluteZero:false,steamConflux:false,voltaicEmber:false,frozenCircuit:false};
  runBlessings={astralOrbit:0,echoPulse:0,soulBloom:0};astralOrbitClock=0;astralOrbitDamageTimer=0;echoPulseTimer=11;
  riftEventsStarted=0;nextRiftEventAt=48;
  elapsed=0;maxHp=100+metaLevels.vitality*12;hp=maxHp;level=1;xp=0;xpNeed=7;kills=0;runGold=0;pendingLevelUps=0;
  moveSpeed=6.2;fireDamage=(selectedHero.id==='ignis'?15:12)*(1+metaLevels.power*.075);fireRate=Math.max(.55,1.05-metaLevels.haste*.035);projectileCount=1;magnetRadius=5.5;
  frostDamage=(selectedHero.id==='frost'?20:15)*(1+metaLevels.power*.075);frostCooldown=8.5;frostRadius=5.5;lightningDamage=13*(1+metaLevels.power*.075);lightningTargets=3;lightningCooldown=5.8;
  critChance=.08;damageReduction=0;
  fireTimer=0;frostTimer=3;lightningTimer=5;spawnTimer=0;eliteTimer=33;invulnerability=0;hordeTimer=14;
  bossSpawned=false;boss=null;bossPhase=0;bossAttackTimer=7;bossTelegraphTimer=0;bossAttackPosition=null;bossSummonTimer=10;currentWave=0;noctisHealCounter=0;paused=false;running=true;
  $('menu').classList.add('hidden');$('result').classList.add('hidden');$('pauseScreen').classList.add('hidden');$('levelup').classList.add('hidden');$('riftReward').classList.add('hidden');$('riftEventHud').classList.add('hidden');
  $('hud').classList.remove('hidden');$('stats').classList.remove('hidden');$('joystick').classList.remove('hidden');$('combatFooter').classList.remove('hidden');$('abilityBar').classList.remove('hidden');$('autoMoveButton').classList.remove('hidden');$('objective').classList.remove('hidden');$('bossHud').classList.add('hidden');
  updateAutoMoveButton();
  $('objective').textContent='THE CURSED FOREST · WAVE 1';
  updateHUD();updateSkillBuild();
}
function endRun(won:boolean) {
  if(!running)return;
  running=false;paused=true;
  if(riftEvent){disposeRiftEventVisuals(riftEvent);riftEvent=null;}
  astralOrbitShards.forEach(mesh=>mesh.dispose());astralOrbitShards.length=0;
  playHeroAction(won?'Cheer':'Death_A',true);
  $('hud').classList.add('hidden');$('stats').classList.add('hidden');$('joystick').classList.add('hidden');$('combatFooter').classList.add('hidden');$('abilityBar').classList.add('hidden');$('autoMoveButton').classList.add('hidden');$('objective').classList.add('hidden');$('bossHud').classList.add('hidden');$('riftEventHud').classList.add('hidden');$('riftReward').classList.add('hidden');
  goldBank+=runGold;safeSet('riftbound-gold',String(goldBank));
  $('goldMenu').textContent=String(goldBank);$('bestMenu').textContent=String(Math.max(killBest,kills));updateShopUI();
  killBest=Math.max(killBest,kills);bestTime=Math.max(bestTime,Math.floor(elapsed));
  safeSet('riftbound-best-kills',String(killBest));safeSet('riftbound-best-time',String(bestTime));
  $('resultTitle').textContent=won?'THE RIFT IS SEALED':'THE NIGHT PREVAILS';
  $('resultText').textContent='Time '+$('time').textContent+' · Defeated '+kills+' · Runegold +'+runGold;
  $('resultBest').textContent='PERSONAL BEST · '+killBest+' KILLS · '+goldBank+' GOLD';
  $('result').classList.remove('hidden');
}
function togglePause() {
  if(!running||$('levelup').classList.contains('hidden')===false)return;
  paused=!paused;$('pauseScreen').classList.toggle('hidden',!paused);
}
$('start').addEventListener('click',()=>{
  if(activeHeroModel?.heroId!==selectedHero.id){
    void buildPlayer().then(()=>{if(activeHeroModel?.heroId===selectedHero.id)resetRun();});
    return;
  }
  resetRun();
});
$('again').addEventListener('click',resetRun);
$('pause').addEventListener('click',togglePause);
$('autoMoveButton').addEventListener('click',()=>{
 autoMoveEnabled=!autoMoveEnabled;
 safeSet('riftbound-auto-move',String(autoMoveEnabled));
 updateAutoMoveButton();
 showToast(autoMoveEnabled?'AUTO MOVE ENABLED':'AUTO MOVE DISABLED');
});
$('resume').addEventListener('click',()=>{paused=false;$('pauseScreen').classList.add('hidden');});
$('quit').addEventListener('click',()=>{running=false;paused=false;heroIsMoving=false;playHeroLocomotion();$('pauseScreen').classList.add('hidden');$('hud').classList.add('hidden');$('stats').classList.add('hidden');$('joystick').classList.add('hidden');$('abilityBar').classList.add('hidden');$('autoMoveButton').classList.add('hidden');$('objective').classList.add('hidden');$('menu').classList.remove('hidden');});
$('openSettings').addEventListener('click',()=>openSettings('menu'));
$('pauseSettings').addEventListener('click',()=>openSettings('pause'));
$('settingsBack').addEventListener('click',closeSettings);
$('checkUpdates').addEventListener('click',()=>{void checkForUpdates(true);});
$('reloadApp').addEventListener('click',reloadAppNow);
$('heroGrid').querySelectorAll<HTMLButtonElement>('[data-hero]').forEach(button=>{
  button.addEventListener('click',()=>{
    const found=heroes.find(hero=>hero.id===button.dataset.hero);if(!found)return;
    selectedHero=found;void buildPlayer();
    $('heroGrid').querySelectorAll('[data-hero]').forEach(b=>b.classList.toggle('selected',b===button));
    $('heroPassive').textContent=selectedHero.name+' · '+selectedHero.passive;
  });
});
$('heroPassive').textContent=selectedHero.name+' · '+selectedHero.passive;
$('goldMenu').textContent=String(goldBank);
$('bestMenu').textContent=String(killBest);
function metaCost(key:MetaKey){return Math.round(metaBaseCost[key]*Math.pow(1.65,metaLevels[key]));}
function updateShopUI(){
  $('shopGold').textContent='YOUR GOLD · '+goldBank;
  const items:[MetaKey,string,string][]=[
    ['power','Arcane Power','+7.5% spell damage per level'],
    ['vitality','Vitality Blessing','+12 maximum Health per level'],
    ['haste','Faster Runes','Cast spells more frequently']
  ];
  items.forEach(([key,name,desc])=>{
    const button=$('buy-'+key) as HTMLButtonElement;
    const cost=metaCost(key);
    button.innerHTML='<strong>'+name+'</strong><small>'+desc+'</small><em>LEVEL '+metaLevels[key]+' · '+cost+' GOLD</em>';
    button.disabled=goldBank<cost||metaLevels[key]>=10;
  });
  $('goldMenu').textContent=String(goldBank);$('bestMenu').textContent=String(killBest);
}
function buyMeta(key:MetaKey){
  const cost=metaCost(key);
  if(metaLevels[key]>=10||goldBank<cost){showToast('NOT ENOUGH GOLD');return;}
  goldBank-=cost;metaLevels[key]++;
  safeSet('riftbound-gold',String(goldBank));safeSet('riftbound-meta',JSON.stringify(metaLevels));
  updateShopUI();showToast('UPGRADE UNLOCKED');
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
  heroFxClock+=dt;
  updateHeroElementFx(heroFxClock);
  updateForestVisuals(dt);
  if(running&&!paused){
    elapsed+=dt;spawnTimer+=dt;fireTimer+=dt;frostTimer+=dt;lightningTimer+=dt;invulnerability=Math.max(0,invulnerability-dt);eliteTimer-=dt;hordeTimer-=dt;
    const horizontal=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joyX;
    const vertical=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joyZ;
    const screenRight=new Vector3(-Math.sin(camera.alpha),0,Math.cos(camera.alpha));
    const screenUp=new Vector3(-Math.cos(camera.alpha),0,-Math.sin(camera.alpha));
    let move=screenRight.scale(horizontal).addInPlace(screenUp.scale(-vertical));
    if(move.lengthSquared()<.005&&autoMoveEnabled)move=getAutoMoveDirection(dt);
    if(move.length()>1)move.normalize();
    player.position.addInPlace(move.scale(moveSpeed*dt));
    const radial=Math.hypot(player.position.x,player.position.z);
    if(radial>ARENA_RADIUS-1.2){const edge=player.position.normalize().scale(ARENA_RADIUS-1.2);player.position.x=edge.x;player.position.z=edge.z;}
    const moving=move.lengthSquared()>.015;
    updatePlayerFacing(move,dt);
    heroIsMoving=moving;
    playHeroLocomotion();
    const cameraFocus=player.position.add(cameraLookAhead);
    camera.setTarget(Vector3.Lerp(camera.getTarget(),cameraFocus,Math.min(1,dt*3.25)));

    const normalInterval=Math.max(.62,1.34-elapsed*.00125);
    if(elapsed<300&&spawnTimer>=normalInterval&&foes.length<MAX_ENEMIES){
      spawnTimer=0;makeEnemy(randomEnemyKind());
    }
    if(elapsed<300&&hordeTimer<=0&&foes.length<MAX_ENEMIES-5){
      hordeTimer=Math.max(11.5,16.5-elapsed*.012);
      spawnHordePack();
    }
    if(eliteTimer<=0&&elapsed<300&&foes.length<MAX_ENEMIES-2){eliteTimer=36;makeEnemy(randomEnemyKind(),true);}
    const wave=Math.min(5,Math.floor(elapsed/60)+1);
    if(wave!==currentWave&&elapsed<300){currentWave=wave;$('objective').textContent='WAVE '+wave+' / 5 · SURVIVE UNTIL 05:00';if(wave>1)showToast('WAVE '+wave);}
    if(elapsed>=300&&!bossSpawned){
      bossSpawned=true;boss=makeEnemy('boss');$('objective').textContent='DEFEAT THE RIFT TITAN';showToast('THE RIFT TITAN AWAKENS');
    }
    updateRiftConvergence(dt);
    updateRiftBlessings(dt);
    if(boss&&boss.alive){
      if(bossPhase===0&&boss.hp<=boss.maxHp*.55){bossPhase=1;boss.speed*=1.22;boss.baseSpeed*=1.22;bossAttackTimer=2;showToast('RIFT TITAN · PHASE II');}
      if(bossPhase===1&&boss.hp<=boss.maxHp*.25){bossPhase=2;boss.speed*=1.22;boss.baseSpeed*=1.22;bossAttackTimer=1;showToast('RIFT TITAN · FINAL PHASE');}
      bossAttackTimer-=dt;
      if(bossAttackTimer<=0&&bossTelegraphTimer<=0){
        bossAttackPosition=player.position.clone();bossTelegraphTimer=.95;
        bossAttackTimer=bossPhase>=2?3.8:bossPhase===1?5.2:7.6;
        makeBossTelegraph(bossAttackPosition);showToast('DANGER · RIFT STRIKE');
      }
      if(bossTelegraphTimer>0){
        bossTelegraphTimer-=dt;
        if(bossTelegraphTimer<=0&&bossAttackPosition){
          if(Vector3.Distance(player.position,bossAttackPosition)<3.9){
            hp-=bossPhase>=2?42:bossPhase===1?34:26;invulnerability=1.05;
            burst(player.position.add(new Vector3(0,1,0)),eyeMat,14);showToast('HIT BY RIFT STRIKE');
            if(hp<=0){hp=0;updateHUD();endRun(false);}
          }
          bossAttackPosition=null;
        }
      }
      if(bossPhase>0){
        bossSummonTimer-=dt;
        if(bossSummonTimer<=0&&foes.length<MAX_ENEMIES-2){
          bossSummonTimer=bossPhase>=2?8:12;makeEnemy('runner');makeEnemy('wisp');
          showToast('THE TITAN SUMMONS MINIONS');
        }
      }
    }
    if(bossSpawned&&elapsed>=540&&boss?.alive){endRun(false);}

    if(fireTimer>=fireRate&&foes.length){
      fireTimer=0;const target=nearestEnemies(1)[0];if(target)shoot(target);
    }
    if(lightningTimer>=lightningCooldown){lightningTimer=0;chainLightning();}
    if(frostTimer>=frostCooldown){frostTimer=0;frostNova();}

    for(const foe of foes.slice()){
      if(!foe.alive)continue;
      foe.root.position.y=Math.sin(elapsed*(foe.kind==='wisp'?4.2:3)+foe.root.position.x)* (foe.kind==='wisp'?.16:.065);
      foe.groundShadow.position.set(foe.root.position.x,.035,foe.root.position.z);
      if(foe.aura){foe.aura.rotation.z+=dt*(foe.kind==='boss'?.65:1.35);foe.aura.scaling.setAll(1+Math.sin(elapsed*3.1)*.045);}
      foe.root.rotation.z=Math.sin(elapsed*2.1+foe.root.position.x)*.025;
      foe.hitCooldown=Math.max(0,foe.hitCooldown-dt);
      foe.slowTime=Math.max(0,foe.slowTime-dt);
      foe.stunTime=Math.max(0,foe.stunTime-dt);
      if(foe.slowTime<=0&&foe.slowFactor!==1){foe.slowFactor=1;foe.speed=foe.baseSpeed;}
      const delta=player.position.subtract(foe.root.position);delta.y=0;
      const distance=delta.length();
      if(distance>1.45){
        if(foe.stunTime<=0){delta.normalize();foe.root.position.addInPlace(delta.scale(foe.speed*dt));foe.root.rotation.y=Math.atan2(-delta.x,-delta.z);}
      }else if(foe.hitCooldown<=0&&invulnerability<=0){
        hp-=Math.max(3,foe.touch*(1-damageReduction));foe.hitCooldown=.9;invulnerability=.68;
        burst(player.position.add(new Vector3(0,1,0)),eyeMat,5);
        if(hp<=0){hp=0;updateHUD();endRun(false);break;}
      }
    }
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i];p.life-=dt;
      if(!p.target.alive||p.life<=0){p.mesh.dispose();projectiles.splice(i,1);continue;}
      p.mesh.rotation.y+=dt*8;p.mesh.rotation.z+=dt*2.5;
      const destination=p.target.root.position.add(new Vector3(0,.65,0));
      const direction=destination.subtract(p.mesh.position);
      if(direction.length()<.58){
        const hitTarget=p.target;
        hitTarget.hp-=p.damage;burst(destination,fireMat,5);makeRing(destination,1.55,fireMat);p.mesh.dispose();projectiles.splice(i,1);
        if(evolvedSkills.inferno){
          makeRing(destination,4.2,fireMat);
          foes.slice().forEach(other=>{
            if(other!==hitTarget&&Vector3.Distance(other.root.position,destination)<2.8){
              other.hp-=p.damage*.42;burst(other.root.position.add(new Vector3(0,.65,0)),fireMat,2);
              if(other.hp<=0)killEnemy(other);
            }
          });
        }
        if(evolvedSkills.voltaicEmber){
          const chained=foes.filter(other=>other!==hitTarget&&other.alive&&Vector3.DistanceSquared(other.root.position,destination)<5.2*5.2)
            .sort((a,b)=>Vector3.DistanceSquared(a.root.position,destination)-Vector3.DistanceSquared(b.root.position,destination))[0];
          if(chained){
            makeLightningArc(destination,chained.root.position.add(new Vector3(0,.65,0)),new Color3(1,.58,.22));
            chained.hp-=lightningDamage*.58;burst(chained.root.position.add(new Vector3(0,.65,0)),fireMat,3);
            if(chained.hp<=0)killEnemy(chained);
          }
        }
        if(hitTarget.hp<=0)killEnemy(hitTarget);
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
      if(metadata?.velocity){effect.mesh.position.addInPlace(new Vector3(metadata.velocity.x*dt,metadata.velocity.y*dt,metadata.velocity.z*dt));metadata.velocity.y-=7*dt;}
      if(effect.growth)effect.mesh.scaling.addInPlace(new Vector3(dt*effect.growth,dt*effect.growth,dt*effect.growth));
      if(effect.spin)effect.mesh.rotation.addInPlace(new Vector3(effect.spin.x*dt,effect.spin.y*dt,effect.spin.z*dt));
      if(effect.fade)effect.mesh.visibility=Math.max(0,effect.life/effect.maxLife);
      if(effect.life<=0){effect.mesh.dispose();effects.splice(i,1);}
    }
    activeHeroModel?.root.getChildMeshes().forEach(mesh=>{mesh.visibility=invulnerability > 0 ? 0.55 : 1;});
    updateHUD();
  }
  scene.render();
});
window.addEventListener('resize',()=>engine.resize());
(window as Window & { __RIFTBOUND_BOOTED__?: boolean }).__RIFTBOUND_BOOTED__ = true;

const BUILD_VERSION='0.17.0';
type SettingsOrigin='menu'|'pause';
let settingsOrigin:SettingsOrigin='menu';
let updateAvailable=false;
let updateCheckRunning=false;
let updateReloadScheduled=false;

function setUpdateStatus(message:string){
  const status=$('updateStatus');
  if(status)status.textContent=message;
  const button=$('checkUpdates') as HTMLButtonElement;
  if(button)button.textContent=updateAvailable?'UPDATE FOUND · RELOAD':'CHECK FOR UPDATES';
}
function openSettings(origin:SettingsOrigin){
  settingsOrigin=origin;
  $('menu').classList.add('hidden');
  $('pauseScreen').classList.add('hidden');
  $('settingsScreen').classList.remove('hidden');
  $('settingsVersion').textContent='VERSION '+BUILD_VERSION;
  $('settingsCopyright').textContent='© 2026 RIFTBOUND · ALL RIGHTS RESERVED';
  setUpdateStatus(updateAvailable?'A new update is ready to install.':'Automatic update checks are enabled.');
  void checkForUpdates(false);
}
function closeSettings(){
  $('settingsScreen').classList.add('hidden');
  if(settingsOrigin==='pause')$('pauseScreen').classList.remove('hidden');
  else $('menu').classList.remove('hidden');
}
function reloadAppNow(){
  if(running&&!window.confirm('Your current run will end. Do you want to reload RIFTBOUND now?'))return;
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
    setUpdateStatus('Automatic updates are not supported by this browser.');
    return;
  }
  updateCheckRunning=true;
  const checkButton=$('checkUpdates') as HTMLButtonElement;
  if(checkButton){checkButton.disabled=true;checkButton.textContent='CHECKING FOR UPDATES…';}
  setUpdateStatus('Checking the connection to GitHub Pages…');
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
        if(!running||window.confirm('An update is ready. Your current run will end. Install it now?'))window.location.reload();
      }
    }else{
      setUpdateStatus('You are running version '+BUILD_VERSION+'. No newer update is available.');
    }
  }catch(error){
    const reason=error instanceof Error&&error.message==='offline'?'No internet connection. You can keep playing the installed version.':'The update check is unavailable right now. Check your internet connection and try again.';
    setUpdateStatus(reason);
    if(!manual)console.warn('RIFTBOUND update check failed',error);
  }finally{
    updateCheckRunning=false;
    if(checkButton){
      checkButton.disabled=false;
      checkButton.textContent=updateAvailable?'UPDATE FOUND · RELOAD':'CHECK FOR UPDATES';
    }
  }
}

if('serviceWorker' in navigator&&import.meta.env.PROD){
  let hadController=Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadController){hadController=true;return;}
    updateAvailable=true;
    setUpdateStatus('A new update has been installed and is ready to load.');
    if(running){
      showToast('UPDATE READY · INSTALL IN SETTINGS');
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
