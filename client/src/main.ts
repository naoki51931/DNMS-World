import {memorySyncConfig} from './memory-sync-config';
import {newMemory,remember,integrate,recall,archiveExpired,storeArchive,type MemoryState} from './dnms-memory';
import {feelings,adjust,tickEmotion,recipients,decideChat,exchange,appendChat,wantedResource,shouldReturn,type Emotion,type ChatEntry} from './dnms-policy';
import * as THREE from 'three';
import {benchmarkNpcRendering} from './npc-benchmark';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {step, type Body} from './physics';
type Block=[number,number,number,string];
const status=document.getElementById('status')!;
async function start(){
 const response=await fetch(import.meta.env.BASE_URL+'terrain.json');
 if(!response.ok) throw Error('terrain.json: '+response.status);
 const blocks:Block[]=await response.json();
 const size=256;
 // Deterministic underground ore distribution for the browser preview.
 for(const b of blocks){if(b[3]!=='STONE')continue;const h=((Math.imul(b[0]+1,73856093)^Math.imul(b[1]+1,19349663)^Math.imul(b[2]+1,83492791))>>>0)%1000;if(h<8)b[3]='DIAMOND_ORE';else if(h<65)b[3]='IRON_ORE';}
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ac9ef);
 const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,500);
 camera.position.set(48,35,48);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);document.body.appendChild(renderer.domElement);
 if(new URLSearchParams(location.search).get('benchmark')==='npc'){
  status.textContent='NPC rendering benchmark running...';
  try{const results=await benchmarkNpcRendering(renderer);status.textContent=JSON.stringify(results);console.table(results);}
  finally{renderer.dispose();}
  return;
 }
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(16,2,16);controls.enableDamping=true;controls.enablePan=false;controls.update();
 scene.add(new THREE.HemisphereLight(0xffffff,0x596344,2));
 const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(20,40,10);scene.add(light);
 const colors:Record<string,number>={GRASS:0x6b9d43,DIRT:0x90613e,STONE:0x85898b,LOG:0x79502e,IRON_ORE:0xb18c72,DIAMOND_ORE:0x39c8ce};
 const geometry=new THREE.BoxGeometry(1,1,1);const matrix=new THREE.Matrix4();
 const blockMeshes:THREE.InstancedMesh[]=[];
 const meshBlocks=new Map<THREE.InstancedMesh,Block[]>();
 for(const [kind,color] of Object.entries(colors)){
  const group=blocks.filter(b=>b[3]===kind);if(!group.length)continue;
  const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color}),group.length);
  group.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,matrix.makeTranslation(x,y,z)));mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);blockMeshes.push(mesh);meshBlocks.set(mesh,group);
 }
 const blockKey=(x:number,y:number,z:number)=>[x,y,z].join(',');
 const occupied=new Set(blocks.map(([x,y,z])=>blockKey(x,y,z)));
 const solid=(x:number,y:number,z:number)=>x<0||z<0||x>=size||z>=size||y<0||occupied.has(blockKey(x,y,z));
 const bag:Record<string,number>={};let pick=0;
 const mining=document.createElement('button');mining.textContent='採掘: OFF';mining.style.cssText='position:fixed;left:8px;top:72px;z-index:12;padding:12px';document.body.appendChild(mining);
 let mineMode=true;
 const cameraButton=document.createElement('button');cameraButton.style.cssText='position:fixed;left:112px;top:72px;z-index:12;padding:12px';document.body.appendChild(cameraButton);
 const setCameraMode=(enabled:boolean)=>{mineMode=!enabled;controls.enabled=enabled;mining.textContent=enabled?'採掘: OFF':'採掘: ON';cameraButton.textContent=enabled?'カメラ解除':'カメラ';cameraButton.setAttribute('aria-pressed',String(enabled));cameraButton.style.background=enabled?'#8bd3ff':'';status.textContent=enabled?'カメラ操作中：ドラッグ・ピンチで操作。解除まで採掘停止':'木や地面をタップして採掘';};
 mining.onclick=()=>setCameraMode(mineMode);cameraButton.onclick=()=>setCameraMode(mineMode);setCameraMode(false);
 const craft=document.createElement('button');craft.textContent='クラフト・精錬・チェスト';craft.style.cssText='position:fixed;left:8px;top:126px;z-index:12;padding:12px';document.body.appendChild(craft);
 const inventory=document.createElement('div');inventory.style.cssText='position:fixed;left:8px;top:180px;background:#172331;color:white;padding:8px;z-index:12;max-width:45vw;overflow-wrap:anywhere';document.body.appendChild(inventory);
 const chest:Record<string,number>={};let table=false,furnace=false,hasChest=false,smelting=false,placingChest=false;const placedChests=new Map<string,THREE.Mesh>();
 const names:Record<string,string>={WOOD_PICK:'木のツルハシ',STONE_PICK:'石のツルハシ',IRON_PICK:'鉄のツルハシ',CHEST:'チェスト',LOG:'原木',PLANK:'板材',STICK:'棒',STONE:'丸石',IRON_ORE:'鉄の原石',IRON:'鉄インゴット',DIAMOND_ORE:'ダイヤ',DIRT:'土',GRASS:'草'};
 const workshop=document.createElement('section');workshop.style.cssText='position:fixed;inset:8% 5%;z-index:30;background:#172331;color:white;padding:16px;overflow:auto;border:1px solid #889;border-radius:12px';workshop.hidden=true;document.body.appendChild(workshop);
 const addButton=(label:string,fn:()=>void)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;min-height:44px;width:100%;margin:5px 0';b.onclick=fn;workshop.appendChild(b);};
 const format=(items:Record<string,number>)=>Object.entries(items).filter(([,v])=>v>0).map(([k,v])=>(names[k]??k)+':'+v).join(' / ')||'空';
 const showBag=()=>{inventory.textContent='道具: '+['素手','木','石','鉄'][pick]+' | '+format(bag);};
 const consume=(cost:Record<string,number>)=>{if(Object.entries(cost).some(([k,v])=>(bag[k]??0)<v)){status.textContent='素材不足';return false;}for(const [k,v] of Object.entries(cost))bag[k]-=v;return true;};
 const make=(cost:Record<string,number>,fn:()=>void)=>{if(consume(cost)){fn();status.textContent='作成成功';}showBag();drawWorkshop();};
 const give=(k:string,n:number)=>{bag[k]=(bag[k]??0)+n;};
 const drawWorkshop=()=>{
 workshop.replaceChildren();const h=document.createElement('h2');h.textContent='クラフト・精錬';workshop.appendChild(h);
 const info=document.createElement('p');info.textContent='所持品: '+format(bag)+' | 作業台 '+(table?'あり':'なし')+' | かまど '+(furnace?'あり':'なし')+' | チェスト '+(hasChest?'あり':'なし')+(smelting?' | 精錬中':'');workshop.appendChild(info);
 addButton('閉じる',()=>{workshop.hidden=true;});
 addButton('板材4個（原木1）',()=>make({LOG:1},()=>give('PLANK',4)));
 addButton('棒4本（板材2）',()=>make({PLANK:2},()=>give('STICK',4)));
 if(!table)addButton('作業台（板材4）',()=>make({PLANK:4},()=>{table=true;}));
 if(table){
 if(pick===0)addButton('木のツルハシ（板材3・棒2）',()=>make({PLANK:3,STICK:2},()=>{pick=1;give('WOOD_PICK',1);}));
 if(pick===1)addButton('石のツルハシ（丸石3・棒2）',()=>make({STONE:3,STICK:2},()=>{pick=2;give('STONE_PICK',1);}));
 if(pick===2)addButton('鉄のツルハシ（鉄3・棒2）',()=>make({IRON:3,STICK:2},()=>{pick=3;give('IRON_PICK',1);}));
 if(!furnace)addButton('かまど（丸石8）',()=>make({STONE:8},()=>{furnace=true;}));
 if(!hasChest&&!(bag.CHEST>0))addButton('チェスト（板材8）',()=>make({PLANK:8},()=>give('CHEST',1)));
 }
 if(bag.CHEST>0&&!hasChest)addButton('チェストを地面に設置',()=>{placingChest=true;workshop.hidden=true;if(!mineMode)mining.click();status.textContent='設置する地面をタップ';});
 if(furnace&&!smelting)addButton('鉄を精錬（鉄の原石1・板材1、10秒）',()=>{if(!consume({IRON_ORE:1,PLANK:1}))return;smelting=true;showBag();drawWorkshop();setTimeout(()=>{give('IRON',1);smelting=false;showBag();drawWorkshop();status.textContent='鉄の精錬完了';},10000);});
 if(hasChest){const p=document.createElement('p');p.textContent='チェスト: '+format(chest);workshop.appendChild(p);
 for(const k of Object.keys(bag).filter(k=>bag[k]>0&&!k.endsWith('_PICK')&&k!=='CHEST'))addButton((names[k]??k)+'を1個預ける',()=>{bag[k]--;chest[k]=(chest[k]??0)+1;showBag();drawWorkshop();});
 for(const k of Object.keys(chest).filter(k=>chest[k]>0))addButton((names[k]??k)+'を1個取り出す',()=>{chest[k]--;give(k,1);showBag();drawWorkshop();});
 }
 };
 craft.onclick=()=>{drawWorkshop();workshop.hidden=false;};showBag();
 const ray=new THREE.Raycaster();const pointer=new THREE.Vector2();
 renderer.domElement.style.touchAction='none';
 let tap:{x:number;y:number;id:number}|null=null;
 renderer.domElement.addEventListener('pointerdown',e=>{if(mineMode&&e.isPrimary)tap={x:e.clientX,y:e.clientY,id:e.pointerId};});
 renderer.domElement.addEventListener('pointercancel',()=>{tap=null;});
 renderer.domElement.addEventListener('pointerup',e=>{
  if(!mineMode||!tap||tap.id!==e.pointerId)return;
  const distance=Math.hypot(e.clientX-tap.x,e.clientY-tap.y);tap=null;if(distance>12)return;
  const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(pointer,camera);
  const chestHit=ray.intersectObjects([...placedChests.values()],false)[0];
  const hit=ray.intersectObjects(blockMeshes,false).find(h=>{if(h.instanceId===undefined)return false;const b=meshBlocks.get(h.object as THREE.InstancedMesh)?.[h.instanceId];return b&&occupied.has(blockKey(b[0],b[1],b[2]));});
  if(!placingChest&&chestHit&&(!hit||chestHit.distance<hit.distance)){drawWorkshop();workshop.hidden=false;return;}
  if(!hit||hit.instanceId===undefined){status.textContent='採掘対象がありません';return;}
  const mesh=hit.object as THREE.InstancedMesh;const b=meshBlocks.get(mesh)![hit.instanceId];const [x,y,z,kind]=b;const k=blockKey(x,y,z);
  if(placingChest){
   const cy=y+1,ck=blockKey(x,cy,z);
   if(occupied.has(ck)||!(bag.CHEST>0)){status.textContent='空いている地面を選択してください';return;}
   const box=new THREE.Mesh(new THREE.BoxGeometry(.94,.88,.94),new THREE.MeshStandardMaterial({color:0xa66b29}));
   box.position.set(x,cy-.06,z);const latch=new THREE.Mesh(new THREE.BoxGeometry(.16,.22,.06),new THREE.MeshStandardMaterial({color:0xe8d6a0}));latch.position.set(0,0,.48);box.add(latch);scene.add(box);placedChests.set(ck,box);occupied.add(ck);bag.CHEST--;hasChest=true;placingChest=false;showBag();status.textContent='チェスト設置完了：タップして開く';return;
  }
  if(y===0){status.textContent='岩盤は破壊できません';return;}
  if(protectedFloor(x,y,z)){status.textContent='NPCの帰還経路を保護しています';return;}
  const required=kind==='DIAMOND_ORE'?3:kind==='IRON_ORE'?2:kind==='STONE'?1:0;
  if(pick<required){status.textContent=['','木','石','鉄'][required]+'のツルハシが必要です';return;}
  occupied.delete(k);mesh.setMatrixAt(hit.instanceId,new THREE.Matrix4().makeTranslation(0,-1000,0));mesh.instanceMatrix.needsUpdate=true;
  bag[kind]=(bag[kind]??0)+1;let top=y;while(top>=0&&!occupied.has(blockKey(x,top,z)))top--;if(heights.get(x+','+z)===y)heights.set(x+','+z,top);showBag();
  status.textContent=({LOG:'木材',STONE:'石',DIRT:'土',GRASS:'草ブロック',IRON_ORE:'鉄鉱石',DIAMOND_ORE:'ダイヤ'} as Record<string,string>)[kind]+'を1個取得';
 });
 const spawn=Math.max(...blocks.filter(b=>b[0]===16&&b[2]===16).map(b=>b[1]))+.5;
 const body:Body={x:16,y:spawn,z:16,vy:0,grounded:false};
 const avatar=new THREE.Mesh(new THREE.BoxGeometry(.6,1.8,.6),new THREE.MeshStandardMaterial({color:0xe8a4bb}));scene.add(avatar);
 const keys=new Set<string>();const allowed=['KeyW','KeyA','KeyS','KeyD','Space'];
 addEventListener('keydown',e=>{if(allowed.includes(e.code)&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();keys.add(e.code)}});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
 const pad=document.createElement('div');pad.style.cssText='position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:max(8px,env(safe-area-inset-left));display:flex;flex-wrap:wrap;max-width:95vw;gap:4px;touch-action:none';
 for(const [label,key] of [['↑','KeyW'],['←','KeyA'],['↓','KeyS'],['→','KeyD'],['Jump','Space']]){
 const button=document.createElement('button');button.textContent=label;button.style.cssText='padding:12px;min-width:44px;min-height:44px;font-size:18px;touch-action:none';
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);keys.add(key)};
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>keys.delete(key);pad.appendChild(button);
 }
 const positionToggle=document.createElement('button');positionToggle.type='button';positionToggle.style.cssText='padding:8px;min-height:44px;touch-action:manipulation';pad.appendChild(positionToggle);
 const positionDisplay=document.createElement('output');positionDisplay.setAttribute('aria-label','プレイヤー現在座標');positionDisplay.style.cssText='position:absolute;bottom:100%;left:0;margin-bottom:6px;background:#172331;color:white;padding:8px;border-radius:6px;white-space:nowrap;font:14px monospace;pointer-events:none';pad.appendChild(positionDisplay);
 let showPosition=false;try{showPosition=localStorage.getItem('dnms-player-position')==='true';}catch{}
 const updatePosition=()=>{if(!showPosition)return;const value='X: '+body.x.toFixed(1)+'  Y: '+body.y.toFixed(1)+'  Z: '+body.z.toFixed(1);if(positionDisplay.textContent!==value)positionDisplay.textContent=value;};
 const syncPosition=()=>{positionDisplay.hidden=!showPosition;positionToggle.textContent=showPosition?'座標を隠す':'座標を表示';positionToggle.setAttribute('aria-pressed',String(showPosition));updatePosition();};
 positionToggle.onclick=()=>{showPosition=!showPosition;try{localStorage.setItem('dnms-player-position',String(showPosition));}catch{}syncPosition();positionToggle.blur();};
 syncPosition();document.body.appendChild(pad);

 // Lightweight local simulation; no backend requests.
 type LocalNpc={x:number;z:number;angle:number;items:Record<string,number>;tier:number;action:string;mined:number;auto:boolean;target?:Block;stored?:Record<string,number>;returnRoute?:[number,number,number][];returning?:boolean;call?:{forced:boolean;resumeAuto:boolean;hold?:boolean};waiting?:{resumeAuto:boolean};emotion?:Emotion};
 const storageKey='dnms-local-v1';
 let npcs:LocalNpc[]=[], ticks=0;
 const heights=new Map<string,number>();
 for(const [x,y,z] of blocks){const k=x+','+z;heights.set(k,Math.max(heights.get(k)??-1,y));}
 const height=(x:number,z:number)=>(heights.get(Math.round(x)+','+Math.round(z))??-1)+.5;
 const groundSpawns=blocks.filter(([x,y,z,k])=>x>=2&&z>=2&&x<=size-3&&z<=size-3&&k!=='LOG'&&height(x,z)===y+.5); const spawnNpc=():LocalNpc=>{const [x,,z]=groundSpawns[Math.floor(Math.random()*groundSpawns.length)]??[16,0,16];return {x,z,angle:Math.random()*Math.PI*2,items:{},tier:0,action:'探索',mined:0,auto:true};};
 try{const saved=JSON.parse(localStorage.getItem(storageKey)??'null');if(saved&&Array.isArray(saved.npcs)&&saved.npcs.length>=1&&saved.npcs.length<=256&&saved.npcs.every((n:LocalNpc)=>Number.isFinite(n.x)&&Number.isFinite(n.z)&&Number.isFinite(n.angle)&&n.x>=1&&n.x<=size-2&&n.z>=1&&n.z<=size-2)&&Number.isSafeInteger(saved.ticks)&&saved.ticks>=0){npcs=saved.npcs.map((n:LocalNpc)=>({...n,items:n.items??{},tier:n.tier??0,action:n.action??'探索',mined:n.mined??0,auto:n.auto!==false}));ticks=saved.ticks;}}catch{}
 if(!npcs.length)npcs=Array.from({length:24},spawnNpc);
 const indexed=new Map<string,{mesh:THREE.InstancedMesh;i:number;b:Block}>();
 for(const [mesh,group] of meshBlocks)group.forEach((b,i)=>indexed.set(blockKey(b[0],b[1],b[2]),{mesh,i,b}));
 const placedRescue=new Set<string>();
 const placeRescue=(x:number,y:number,z:number)=>{const k=blockKey(x,y,z);if(occupied.has(k)||!occupied.has(blockKey(x,y-1,z)))return false;const b:Block=[x,y,z,'DIRT'];const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:colors.DIRT}),1);mesh.setMatrixAt(0,matrix.makeTranslation(x,y,z));mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);blockMeshes.push(mesh);meshBlocks.set(mesh,[b]);indexed.set(k,{mesh,i:0,b});occupied.add(k);heights.set(x+','+z,y);placedRescue.add(k);return true;};
 const removedNpc=new Set<string>();
 const removeNpcBlock=(k:string)=>{const v=indexed.get(k);if(!v||v.b[1]===0||!occupied.delete(k))return false;v.mesh.setMatrixAt(v.i,matrix.makeTranslation(0,-1000,0));v.mesh.instanceMatrix.needsUpdate=true;const [x,y,z]=v.b;if(heights.get(x+','+z)===y){let top=y;while(top>=0&&!occupied.has(blockKey(x,top,z)))top--;heights.set(x+','+z,top);}if(!placedRescue.delete(k))removedNpc.add(k);return true;};
 try{const saved=JSON.parse(localStorage.getItem(storageKey)??'null');if(Array.isArray(saved?.removedNpc))for(const k of saved.removedNpc)if(typeof k==='string')removeNpcBlock(k);if(Array.isArray(saved?.placedRescue))for(const k of saved.placedRescue){if(typeof k!=='string')continue;const [x,y,z]=k.split(',').map(Number);if([x,y,z].every(Number.isInteger)&&x>=1&&z>=1&&x<=size-2&&z<=size-2&&y>0&&y<64)placeRescue(x,y,z);}}catch{}
 // DNMS-LEGACY: browser-only physical safety adapter. Keep a walkable return trail.
 const routeSafe=(n:LocalNpc)=>{const route=n.returnRoute??[];return route.every(([x,y,z],i)=>Math.abs(height(x,z)-y)<.01&&(!i||Math.abs(y-route[i-1][1])<=1));};
 const protectedFloor=(x:number,y:number,z:number)=>npcs.some(n=>Math.round(n.x)===x&&Math.round(n.z)===z&&Math.abs(height(x,z)-.5-y)<.01||(n.returnRoute??[]).some(([rx,ry,rz])=>rx===x&&rz===z&&Math.abs(ry-.5-y)<.01));
 type NpcLog={tick:number;id:number;event:string;x:number;y:number;z:number;target?:Block;action:string;items:Record<string,number>;detail:string};
 const logs:NpcLog[]=[];const lastLog=new WeakMap<LocalNpc,{key:string;tick:number}>();
 const logNpc=(n:LocalNpc,event:string,detail:string='',force=false)=>{const key=event==='移動失敗'?event:event+detail;const prev=lastLog.get(n);if(!force&&prev?.key===key&&ticks-prev.tick<100)return;lastLog.set(n,{key,tick:ticks});logs.push({tick:ticks,id:npcs.indexOf(n)+1,event,x:n.x,y:height(n.x,n.z),z:n.z,target:n.target?[...n.target] as Block:undefined,action:n.action,items:{...n.items},detail});if(logs.length>5000)logs.splice(0,logs.length-5000);};
 const blockedSince=new WeakMap<LocalNpc,number>();
 // Bounded A* over reversible cardinal surface steps.
 type Cell=[number,number];
 const plans=new WeakMap<LocalNpc,{key:string;path:Cell[]}>();
 const rejected=new WeakMap<LocalNpc,Map<string,number>>();
 const reject=(n:LocalNpc)=>{if(n.target){let m=rejected.get(n);if(!m){m=new Map();rejected.set(n,m);}m.set(blockKey(n.target[0],n.target[1],n.target[2]),ticks+1200);}n.target=undefined;plans.delete(n);};
 const topKind=(x:number,z:number)=>indexed.get(blockKey(x,Math.round(height(x,z)-.5),z))?.b[3];
 const walkable=(x:number,z:number,a:number,b:number)=>a>=1&&b>=1&&a<=size-2&&b<=size-2&&height(a,b)>=.5&&(topKind(a,b)!=='LOG'||topKind(x,z)==='LOG'&&height(a,b)<=height(x,z))&&Math.abs(height(a,b)-height(x,z))<=1;
 const pathfind=(n:LocalNpc,tx:number,tz:number,reach:number,limit=4096,maxDistance=96):Cell[]|null=>{
 const sx=Math.round(n.x),sz=Math.round(n.z),start=sx+','+sz;
 const h=(x:number,z:number)=>Math.max(0,Math.abs(x-tx)+Math.abs(z-tz)-reach);
 const open:{x:number;z:number;g:number;f:number}[]=[{x:sx,z:sz,g:0,f:h(sx,sz)}],cost=new Map([[start,0]]),parent=new Map<string,string>();
 for(let visits=0;open.length&&visits<limit;visits++){
 open.sort((a,b)=>b.f-a.f);const p=open.pop()!,k=p.x+','+p.z;if(p.g!==cost.get(k))continue;
 if(Math.hypot(p.x-tx,p.z-tz)<=reach){const out:Cell[]=[];let q=k;while(q!==start){out.push(q.split(',').map(Number) as Cell);q=parent.get(q)!;}return out.reverse();}
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,z=p.z+dz,nk=x+','+z,g=p.g+1;if(g>maxDistance||!walkable(p.x,p.z,x,z)||g>=(cost.get(nk)??Infinity))continue;cost.set(nk,g);parent.set(nk,k);open.push({x,z,g,f:g+h(x,z)});}
 }return null;};
 const deposit=(n:LocalNpc)=>{const stored=n.stored??(n.stored={});for(const k of ['DIAMOND_ORE','DIRT','GRASS','STONE','IRON','LOG']){const reserve=k==='LOG'?6:k==='STONE'||k==='IRON'?3:0;const amount=Math.max(0,(n.items[k]??0)-reserve);if(amount){n.items[k]-=amount;stored[k]=(stored[k]??0)+amount;}}logNpc(n,'帰還保管',JSON.stringify(stored),true);};
 // Only remove exposed, unprotected blocks beside an isolated NPC; never remove its footing.
 const rescue=(n:LocalNpc)=>{const x=Math.round(n.x),z=Math.round(n.z),h=height(x,z);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz;if(walkable(x,z,a,b))return false;}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz;if(a<1||b<1||a>size-2||b>size-2||height(a,b)<=h+1)continue;const y=Math.round(height(a,b)-.5),v=indexed.get(blockKey(a,y,b));if(!v||y<=0||protectedFloor(a,y,b))continue;const k=v.b[3],req=k==='DIAMOND_ORE'?3:k==='IRON_ORE'?2:k==='STONE'?1:0;if(n.tier<req)continue;if(removeNpcBlock(blockKey(a,y,b))){n.items[k]=(n.items[k]??0)+1;n.mined++;logNpc(n,'救出掘削',a+','+y+','+b,true);return true;}}return false;};
 // Build a supported descending staircase from existing terrain, spending real dirt.
 const escapeHigh=(n:LocalNpc)=>{const x=Math.round(n.x),z=Math.round(n.z),h=height(x,z);if(topKind(x,z)!=='LOG')return false;const route=n.returnRoute??[];if(route.length>1)return false;
 let best:{cells:[number,number,number][];cost:number}|undefined;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const cells:[number,number,number][]=[];let prev=h,ok=false;for(let i=1;i<=8;i++){const a=x+dx*i,b=z+dz*i;if(a<1||b<1||a>size-2||b>size-2)break;const base=height(a,b);if(base>prev||topKind(a,b)==='LOG'||protectedFloor(a,Math.round(base-.5),b)||Math.hypot(body.x-a,body.z-b)<1)break;const target=Math.max(base,prev-1);for(let y=Math.round(base+.5);y<target;y++)cells.push([a,y,b]);prev=target;if(target===base){ok=true;break;}}if(ok&&(!best||cells.length<best.cost))best={cells,cost:cells.length};}
 if(!best)return false;const available=(n.items.DIRT??0)+(n.stored?.DIRT??0);if(best.cost>available)return false;for(const [a,y,b] of best.cells){if(!placeRescue(a,y,b))break;if((n.items.DIRT??0)>0)n.items.DIRT--;else n.stored!.DIRT--;logNpc(n,'救出足場建設',a+','+y+','+b,true);}return best.cost>0;};
 const npcWork=(n:LocalNpc)=>{
 if(!n.auto)return;if(n.returning)return;if(escapeHigh(n)){reject(n);n.action='救出階段を建設';return;}if(!routeSafe(n)){n.action='帰還経路異常：採掘停止';n.auto=false;return;}const a=n.items;const count=(k:string)=>a[k]??0;const take=(k:string,v:number)=>{a[k]=count(k)-v;};const give=(k:string,v:number)=>{a[k]=count(k)+v;};
 if(n.tier===0&&count('LOG')>=3){take('LOG',3);give('WOOD_PICK',1);n.tier=1;n.action='木のツルハシ作成';return;}
 if(n.tier===1&&count('STONE')>=3){take('STONE',3);give('STONE_PICK',1);n.tier=2;n.action='石のツルハシ作成';return;}
 if(n.tier===2&&count('IRON')>=3){take('IRON',3);give('IRON_PICK',1);n.tier=3;n.action='鉄のツルハシ作成';return;}
 if(n.tier>=2&&count('IRON_ORE')>0&&count('LOG')>0){take('IRON_ORE',1);take('LOG',1);give('IRON',1);n.action='鉄を精錬';return;}
 const x=Math.round(n.x),z=Math.round(n.z),y=Math.round(height(x,z)-.5);
 const wanted=wantedResource(n.tier,count('LOG'));
 const stored=n.stored??(n.stored={});
 if(shouldReturn(n.items)){if((n.returnRoute?.length??0)>1){n.returning=true;n.target=undefined;n.action='地上の出発地点へ帰還';return;}for(const k of ['DIRT','GRASS','STONE','DIAMOND_ORE','IRON','LOG']){const reserve=k==='LOG'?6:k==='STONE'||k==='IRON'?3:0;const amount=Math.max(0,count(k)-reserve);if(amount){take(k,amount);stored[k]=(stored[k]??0)+amount;}}n.action='個人倉庫へ保管';return;}
 const valid=(v:Block)=>v[1]>0&&v[3]===wanted&&occupied.has(blockKey(v[0],v[1],v[2]))&&!protectedFloor(v[0],v[1],v[2])&&(rejected.get(n)?.get(blockKey(v[0],v[1],v[2]))??0)<=ticks&&!npcs.some(o=>o!==n&&o.auto&&o.target?.[0]===v[0]&&o.target?.[1]===v[1]&&o.target?.[2]===v[2]);
 if(!n.target||!valid(n.target)||Math.hypot(n.target[0]-x,n.target[2]-z)>32){
 n.target=undefined;let best=Infinity;
 for(let dx=-32;dx<=32;dx++)for(let dz=-32;dz<=32;dz++){const d=dx*dx+dz*dz;if(d>1024||d>=best)continue;const top=heights.get((x+dx)+','+(z+dz))??-1;for(let yy=top;yy>=1;yy--){const v=indexed.get(blockKey(x+dx,yy,z+dz));if(v&&valid(v.b)){n.target=v.b;best=d;break;}}}
 }
 if(!n.target){if(rescue(n)){n.action='救出経路を掘削';return;}n.action=(names[wanted]??wanted)+'を探索';return;}
 const [tx,ty,tz]=n.target;const dist=Math.hypot(tx-n.x,tz-n.z);
 if(dist>2){n.angle=Math.atan2(tz-n.z,tx-n.x);n.action=(names[wanted]??wanted)+'へ移動';return;}
 const exposed=(xx:number,yy:number,zz:number)=>[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]].some(([i,j,l])=>!solid(xx+i,yy+j,zz+l));
 let candidate=n.target;
 if(!exposed(tx,ty,tz)){const top=heights.get(tx+','+tz)??-1;const v=indexed.get(blockKey(tx,top,tz));if(!v||top<=ty||top===0||protectedFloor(tx,top,tz)){n.action='採掘経路なし';reject(n);return;}candidate=v.b;}
 const [cx,cy,cz,kind]=candidate;const req=kind==='DIAMOND_ORE'?3:kind==='IRON_ORE'?2:kind==='STONE'?1:0;
 if(n.tier>=req&&!protectedFloor(cx,cy,cz)&&removeNpcBlock(blockKey(cx,cy,cz))){give(kind,1);n.mined++;n.action=(names[kind]??kind)+'を採掘';if(candidate===n.target)n.target=undefined;}
 else{logNpc(n,'採掘失敗', '対象 '+[cx,cy,cz,kind].join(',')+' 必要装備 '+req+' 現在 '+n.tier+' 保護 '+protectedFloor(cx,cy,cz));reject(n);n.action='別の採掘地点を探索';}
 };
 // One-time migration of the previous clustered spawn layout, retaining inventories.
 try{if(localStorage.getItem('dnms-npc-distribution-v2')!=='done'){for(const n of npcs){const p=spawnNpc();n.x=p.x;n.z=p.z;}localStorage.setItem(storageKey,JSON.stringify({npcs,ticks,removedNpc:[...removedNpc],placedRescue:[...placedRescue],chat,memory}));localStorage.setItem('dnms-npc-distribution-v2','done');}}catch{}
 const npcMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.55,1.6,.55),new THREE.MeshStandardMaterial({color:0x607fca}),256);
 npcMesh.frustumCulled=false;scene.add(npcMesh);

 const panel=document.createElement('section');panel.setAttribute('aria-label','NPC管理');
 panel.style.cssText='position:fixed;top:max(72px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));width:min(290px,calc(100vw - 24px));max-height:calc(100dvh - 160px);overflow:auto;box-sizing:border-box;background:#172331;color:white;padding:12px;border:1px solid #506174;border-radius:12px;z-index:10;font:14px system-ui,sans-serif;box-shadow:0 4px 16px #0005';
 const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
 const heading=document.createElement('strong');heading.textContent='NPC管理 · Non-Server 体験版';header.appendChild(heading);panel.appendChild(header);
 const content=document.createElement('div');content.style.cssText='display:grid;gap:8px';panel.appendChild(content);
 const button=(parent:HTMLElement,label:string,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:44px;padding:6px 10px;border:1px solid #66798a;border-radius:7px;background:#30465a;color:white;font:inherit;cursor:pointer';b.onclick=fn;parent.appendChild(b);return b;};
 const toggle=button(header,'閉じる',()=>{content.hidden=!content.hidden;content.style.display=content.hidden?'none':'grid';toggle.textContent=content.hidden?'開く':'閉じる';toggle.setAttribute('aria-expanded',String(!content.hidden));});toggle.setAttribute('aria-expanded','true');
 const info=document.createElement('div');info.style.cssText='font-size:24px;font-weight:bold';content.appendChild(info);
 const meter=document.createElement('progress');meter.max=256;meter.style.width='100%';meter.setAttribute('aria-label','NPC人数');content.appendChild(meter);
 const detail=document.createElement('div');content.appendChild(detail);
 const label=document.createElement('label');label.textContent='追加する人数';label.htmlFor='npc-add-count';content.appendChild(label);
 const input=document.createElement('input');input.id='npc-add-count';input.type='number';input.inputMode='numeric';input.min='1';input.step='1';input.value='1';input.style.cssText='min-height:44px;width:100%;box-sizing:border-box;font-size:18px';content.appendChild(input);
 const presets=document.createElement('div');presets.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:4px';content.appendChild(presets);
 // DNMS-LEGACY: offline chat adapter; authoritative social decisions belong to DNMS.
 let memory:MemoryState=newMemory();let archiving=false;const archiveOld=async()=>{if(archiving)return;archiving=true;try{await archiveExpired(memory,(name,zip)=>storeArchive('world',name,zip));save();}catch(e){console.error('MIP ZIP archive failed',e);}finally{archiving=false;}};let chat:ChatEntry[]=[];try{const saved=JSON.parse(localStorage.getItem(storageKey)??'null');if(saved?.memory&&Array.isArray(saved.memory.episodes)&&Array.isArray(saved.memory.shared)&&Array.isArray(saved.memory.logs)&&Number.isSafeInteger(saved.memory.next))memory=saved.memory;if(Array.isArray(saved?.chat))chat=saved.chat.filter((m:ChatEntry)=>Number.isSafeInteger(m.tick)&&Number.isInteger(m.from)&&typeof m.text==='string').slice(-500);}catch{}
 const chatPanel=document.createElement('section');chatPanel.style.cssText='position:fixed;left:8px;top:220px;width:min(340px,calc(100vw - 16px));max-height:45vh;z-index:30;background:#172331;color:white;padding:10px;border-radius:8px;box-sizing:border-box;display:none;gap:6px;flex-direction:column';
 const chatHeader=document.createElement('div');chatHeader.textContent='NPCチャットルーム（ローカル）';chatPanel.appendChild(chatHeader);
 button(chatHeader,'閉じる',()=>{chatPanel.style.display='none';mentions.style.display='none';});
 const chatFeed=document.createElement('div');chatFeed.setAttribute('role','log');chatFeed.style.cssText='overflow:auto;min-height:80px;max-height:25vh;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px';chatPanel.appendChild(chatFeed);
 const npcName=(id:number)=>id===0?'プレイヤー':'NPC '+String(id).padStart(3,'0');
 let renderedChat:ChatEntry|undefined;let renderedLength=-1;
 const renderChat=()=>{if(chatPanel.style.display==='none')return;const atBottom=chatFeed.scrollHeight-chatFeed.scrollTop-chatFeed.clientHeight<=12;if(!atBottom)return;if(renderedChat===chat[chat.length-1]&&renderedLength===chat.length)return;renderedChat=chat[chat.length-1];renderedLength=chat.length;chatFeed.replaceChildren();for(const m of chat.slice(-80)){const line=document.createElement('div');line.style.padding='4px 0';line.textContent='['+Math.floor(m.tick/20)+'秒] '+npcName(m.from)+(m.to===undefined?'':' → '+npcName(m.to))+'：'+m.text;chatFeed.appendChild(line);}chatFeed.scrollTop=chatFeed.scrollHeight;};
 chatFeed.style.overscrollBehavior='contain';chatFeed.style.touchAction='pan-y';
 chatFeed.addEventListener('scroll',()=>{if(chatFeed.scrollHeight-chatFeed.scrollTop-chatFeed.clientHeight<=12)renderChat();});
 for(const event of ['wheel','pointerdown','pointermove','pointerup','touchstart','touchmove','touchend'])chatPanel.addEventListener(event,e=>e.stopPropagation());
 const postChat=(from:number,text:string,to?:number)=>{if(to!==undefined)remember(memory,from,to,text);appendChat(chat,{tick:ticks,from,to,text});renderChat();};
 const chatInput=document.createElement('input');chatInput.placeholder='NPCにメッセージ';chatInput.maxLength=240;chatInput.style.cssText='min-height:36px;width:100%;box-sizing:border-box';chatPanel.appendChild(chatInput);
 const mentions=document.createElement('div');mentions.style.cssText='display:none;position:fixed;left:8px;top:72px;width:min(340px,calc(100vw - 16px));max-height:35vh;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;background:#30465a;border:1px solid #8299af;border-radius:8px;box-shadow:0 4px 16px #0006;z-index:10000;padding:4px;box-sizing:border-box';document.body.appendChild(mentions);for(const event of ['wheel','pointerdown','pointermove','pointerup','touchstart','touchmove','touchend'])mentions.addEventListener(event,e=>e.stopPropagation());
 let mentionStart=-1,mentionEnd=-1;
 const updateMentions=()=>{const end=chatInput.selectionStart??chatInput.value.length;const match=chatInput.value.slice(0,end).match(/@([^\s@]*)$/);mentions.replaceChildren();mentions.style.display='none';if(!match)return;mentionStart=end-match[0].length;mentionEnd=end;const query=match[1].toLowerCase();const candidates=[{id:0,name:'プレイヤー'},...npcs.map((_,i)=>({id:i+1,name:'NPC'+String(i+1).padStart(3,'0')}))].filter(p=>p.name.toLowerCase().includes(query));for(const p of candidates){const option=button(mentions,'@'+p.name,()=>{chatInput.setRangeText('@'+p.name+' ',mentionStart,mentionEnd,'end');mentions.style.display='none';chatInput.focus();});option.style.cssText+=';display:block;width:100%;text-align:left';}mentions.style.display=candidates.length?'block':'none';};
 chatInput.addEventListener('input',updateMentions);chatInput.addEventListener('click',updateMentions);
 const callPlans=new WeakMap<LocalNpc,{key:string;path:Cell[];retry:number}>();
 const summon=(n:LocalNpc,forced:boolean,hold=false)=>{n.call={forced,hold,resumeAuto:n.call?.resumeAuto??n.waiting?.resumeAuto??n.auto};n.waiting=undefined;n.target=undefined;n.returning=false;plans.delete(n);callPlans.delete(n);n.action=forced?'プレイヤー命令：移動開始':'プレイヤーへ移動';logNpc(n,'呼び出し',n.action,true);};
 const moveToPlayer=(n:LocalNpc,i:number)=>{const tx=Math.max(1,Math.min(size-2,Math.round(body.x))),tz=Math.max(1,Math.min(size-2,Math.round(body.z)));const gx=Math.round(n.x),gz=Math.round(n.z);if(Math.hypot(n.x-body.x,n.z-body.z)<=1.6&&Math.abs(height(n.x,n.z)-body.y)<=1.5){const resume=n.call!.resumeAuto,hold=n.call!.hold;n.call=undefined;n.waiting=hold?{resumeAuto:resume}:undefined;n.auto=hold?false:resume;callPlans.delete(n);n.action=hold?'次の指示まで待機':'プレイヤーに到着';adjust(n,'joy',8);postChat(i+1,hold?'到着しました。次の指示までここで待機します。':'到着しました。',0);logNpc(n,'呼び出し到着',n.action,true);return;}
 const key=tx+','+tz;let p=callPlans.get(n);if(!p||p.key!==key||(!p.path.length&&ticks>=p.retry)){const path=pathfind(n,tx,tz,1,65536,1024);p={key,path:path??[],retry:ticks+100};callPlans.set(n,p);if(!path){n.action='呼び出し：安全経路を再探索';adjust(n,'fear',2);if(!escapeHigh(n))rescue(n);logNpc(n,'呼び出し経路なし',key);return;}}
 if(!p.path.length)return;const [x,z]=p.path[0];const d=Math.hypot(x-n.x,z-n.z);if(d<.04){p.path.shift();return;}if(!walkable(gx,gz,x,z)&&!(gx===x&&gz===z)){callPlans.delete(n);return;}const speed=Math.min(d,n.call!.forced?.12:.07);const nx=n.x+(x-n.x)*speed/d,nz=n.z+(z-n.z)*speed/d;if(Math.abs(height(nx,nz)-height(n.x,n.z))>1){callPlans.delete(n);return;}n.x=nx;n.z=nz;n.angle=Math.atan2(z-n.z,x-n.x);n.action=n.call!.forced?'プレイヤー命令：急行中':'プレイヤーへ移動';const route=n.returnRoute??(n.returnRoute=[]);const rx=Math.round(nx),rz=Math.round(nz),last=route[route.length-1];if(!last||last[0]!==rx||last[2]!==rz){const prior=route.findIndex(v=>v[0]===rx&&v[2]===rz);if(prior>=0)route.splice(prior+1);else route.push([rx,height(rx,rz),rz]);}};
 const sendChat=()=>{const value=chatInput.value.trim();if(!value)return;const ids=recipients(value,npcs.length,Number(npcSelect.value)+1);postChat(0,value,ids.length===1?ids[0]:undefined);chatInput.value='';mentions.style.display='none';for(const id of ids){const n=npcs[id-1];if(!n)continue;if(ids.length>1)remember(memory,0,id,value);const recalled=/覚えてる|覚えていますか|記憶/.test(value)?recall(memory,id,value).filter(e=>e.text!==value):[];if(recalled.length){postChat(id,recalled.map(e=>'NPC'+String(e.from||e.to).padStart(3,'0')+'：'+e.text).join(' / '),0);continue;}const decision=decideChat(n,value);if(decision.resume){n.auto=n.waiting?.resumeAuto??n.call?.resumeAuto??n.auto;n.waiting=undefined;n.call=undefined;callPlans.delete(n);n.action='活動再開';}else if(decision.call)summon(n,decision.call==='forced',decision.hold);postChat(id,decision.reply,0);}save();};
 button(chatPanel,'MIP実行・ログ',()=>{integrate(memory,String(Math.floor(ticks/24000)));save();void archiveOld();alert(memory.logs.slice(-20).map(l=>new Date(l.at).toLocaleString()+' 統合 '+l.count+'件 / 新規 '+l.added+'件').join('\n'));});button(chatPanel,'送信',sendChat);chatInput.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')mentions.style.display='none';if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sendChat();}});chatInput.addEventListener('keyup',e=>e.stopPropagation());
 document.body.appendChild(chatPanel);button(content,'NPCチャットルーム',()=>{chatPanel.style.display=chatPanel.style.display==='none'?'flex':'none';if(chatPanel.style.display==='none')mentions.style.display='none';else updateMentions();renderChat();});
 const autoChat=()=>{const active=npcs.map((n,i)=>({n,i})).filter(p=>p.n.auto);if(active.length<2)return;const a=active[Math.floor(Math.random()*active.length)];const others=active.filter(p=>p.i!==a.i);const b=others.reduce((p,q)=>Math.hypot(p.n.x-a.n.x,p.n.z-a.n.z)<=Math.hypot(q.n.x-a.n.x,q.n.z-a.n.z)?p:q);const [first,second]=exchange(a.n,b.n);postChat(a.i+1,first,b.i+1);postChat(b.i+1,second,a.i+1);};
 let saveMessage='',paused=localStorage.getItem('dnms-world-paused')==='true';
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify({npcs,ticks,removedNpc:[...removedNpc],placedRescue:[...placedRescue],chat}));saveMessage='保存済み';}catch{saveMessage='保存失敗';}};
 const message=document.createElement('div');message.setAttribute('role','status');
 const presetButtons=[1,8,24,64].map(n=>button(presets,String(n),()=>{input.value=String(Math.min(n,256-npcs.length));refresh();}));
 const add=button(content,'NPCを追加',()=>{const n=Number(input.value);if(!Number.isInteger(n)||n<1||n>256-npcs.length)return;for(let i=0;i<n;i++)npcs.push(spawnNpc());save();drawNpcs();message.textContent=n+'人追加しました';input.value='1';refresh();});add.style.background='#26734e';
 const full=button(content,'最大256人まで増やす',()=>{input.value=String(256-npcs.length);refresh();add.click();});
 const tools=document.createElement('div');tools.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';content.appendChild(tools);
 const pause=button(tools,paused?'サーバー再開':'サーバー停止',()=>{paused=!paused;try{localStorage.setItem('dnms-world-paused',String(paused));}catch{saveMessage='停止設定の保存失敗';}pause.textContent=paused?'サーバー再開':'サーバー停止';save();refresh();});
 button(tools,'保存',()=>{save();refresh();});
 button(content,'新規世界（24人）',()=>{if(confirm('端末内のNPCと時刻を初期化しますか？')){npcs=Array.from({length:24},spawnNpc);ticks=0;chat=[];renderChat();input.value='1';save();drawNpcs();message.textContent='新規世界を作成しました';refresh();}});
 content.appendChild(message);
 const npcSelect=document.createElement('select');npcSelect.setAttribute('aria-label','管理するNPC');npcSelect.style.cssText='background:#30465a;color:white;min-height:44px;width:100%';content.appendChild(npcSelect);
 const npcDetail=document.createElement('div');npcDetail.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;background:#30465a;padding:8px';content.appendChild(npcDetail);
 const autoButton=button(content,'自動採掘切替',()=>{const n=npcs[Number(npcSelect.value)];if(n){n.auto=!n.auto;n.action=n.auto?'探索':'停止';save();refreshNpc();}});
 const refreshNpc=()=>{if(npcSelect.options.length!==npcs.length){const prev=npcSelect.value;npcSelect.replaceChildren();npcs.forEach((_,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent='NPC '+String(i+1).padStart(3,'0');npcSelect.appendChild(o);});npcSelect.value=prev!==''&&Number(prev)<npcs.length?prev:'0';}const n=npcs[Number(npcSelect.value)];if(!n)return;npcDetail.textContent='行動: '+n.action+'\n座標: '+n.x.toFixed(1)+', '+height(n.x,n.z).toFixed(1)+', '+n.z.toFixed(1)+'\n採掘数: '+n.mined+'\n装備: '+['素手','木','石','鉄'][n.tier]+'\n帰還経路: '+(n.returnRoute?.length??0)+'地点'+(n.returning?'（帰還中）':'')+'\n目的地: '+(n.target?n.target.slice(0,3).join(', '):'探索中')+'\n所持品: '+format(n.items)+'\n個人倉庫: '+format(n.stored??{})+'\n感情: '+Object.entries(feelings(n)).map(([k,v])=>({joy:'喜び',trust:'信頼',fear:'恐怖',fatigue:'疲労',anger:'怒り',sadness:'悲しみ',curiosity:'好奇心'}[k]??k)+' '+v).join(' / ');autoButton.textContent=n.auto?'自動採掘を停止':'自動採掘を開始';};
 const debug=document.createElement('pre');debug.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:200px;overflow:auto;font-size:12px;background:#101b28;padding:8px';debug.hidden=true;content.appendChild(debug);
 const updateDebug=()=>{if(debug.hidden)return;const id=Number(npcSelect.value)+1;debug.textContent=logs.filter(l=>l.id===id).slice(-15).map(l=>Math.floor(l.tick/20)+'秒 '+l.event+' '+l.detail).join('\n')||'まだログがありません';};
 button(content,'デバッグログ表示・非表示',()=>{debug.hidden=!debug.hidden;updateDebug();});
 button(content,'全NPCログをJSON出力',()=>{const blob=new Blob([JSON.stringify({version:1,ticks,npcs,logs,chat},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='dnms-npc-debug-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 npcSelect.onchange=()=>{refreshNpc();updateDebug();};
 const refresh=()=>{refreshNpc();updateDebug();const remaining=256-npcs.length;info.textContent=npcs.length+' / 256 人';meter.value=npcs.length;detail.textContent='追加可能 '+remaining+'人 | Day '+(1+Math.floor(ticks/24000))+' '+Math.floor((ticks%24000)/1000)+':'+String(Math.floor((ticks%1000)*60/1000)).padStart(2,'0')+' | '+(paused?'停止中':'稼働中')+' '+saveMessage;input.max=String(remaining);input.disabled=remaining===0;const n=Number(input.value);add.disabled=!(Number.isInteger(n)&&n>=1&&n<=remaining);full.disabled=remaining===0;presetButtons.forEach(b=>b.disabled=remaining===0);add.textContent=remaining===0?'上限に達しました':add.disabled?'人数を確認してください':n+'人追加する';};
 input.addEventListener('input',refresh);document.body.appendChild(panel);refresh();
 const drawNpcs=()=>{npcMesh.count=npcs.length;npcs.forEach((n,i)=>npcMesh.setMatrixAt(i,matrix.makeTranslation(n.x,height(n.x,n.z)+.8,n.z)));npcMesh.instanceMatrix.needsUpdate=true;};
 drawNpcs();
 let elapsed=0;
 const advanceLocal=(dt:number)=>{if(paused||document.hidden)return;elapsed+=Math.min(dt,.25);while(elapsed>=.05){elapsed-=.05;ticks++;if(ticks%24000===0){integrate(memory,String(Math.floor(ticks/24000)));save();}for(const [i,n] of npcs.entries()){if(n.call){moveToPlayer(n,i);continue;}if(n.waiting){n.action='次の指示まで待機';continue;}if((ticks+i)%200===0){tickEmotion(n);}if((ticks+i)%40===0){const before=JSON.stringify(n.items),action=n.action; npcWork(n);if(before!==JSON.stringify(n.items)){adjust(n,'joy',2);}if(before!==JSON.stringify(n.items))logNpc(n,'所持品変動',before+' → '+JSON.stringify(n.items),true);if(action!==n.action)logNpc(n,'行動変更',n.action,true);}if(!n.auto)continue;const route=n.returnRoute??(n.returnRoute=[]);const gx=Math.round(n.x),gz=Math.round(n.z);if(!route.length)route.push([gx,height(gx,gz),gz]);if(n.returning){if(!routeSafe(n)){n.auto=false;n.action='帰還経路異常：救助待ち';continue;}const p=route[route.length-1];if(Math.hypot(p[0]-n.x,p[2]-n.z)<.08){n.x=p[0];n.z=p[2];if(route.length>1)route.pop();else{n.returning=false;deposit(n);plans.delete(n);n.action='帰還完了：資源保管';}continue;}n.angle=Math.atan2(p[2]-n.z,p[0]-n.x);}else if(n.target){const d=Math.hypot(n.target[0]-n.x,n.target[2]-n.z);if(d<=2)continue;const key=n.target.slice(0,3).join(',');let plan=plans.get(n);if(!plan||plan.key!==key){const path=pathfind(n,n.target[0],n.target[2],1);if(!path){logNpc(n,'経路探索失敗','安全な経路なし',true);reject(n);rescue(n);continue;}plan={key,path:[[Math.round(n.x),Math.round(n.z)],...path]};plans.set(n,plan);logNpc(n,'経路探索成功',path.length+'地点',true);}while(plan.path.length&&Math.hypot(plan.path[0][0]-n.x,plan.path[0][1]-n.z)<.035)plan.path.shift();const p=plan.path[0];if(!p){plans.delete(n);continue;}n.angle=Math.atan2(p[1]-n.z,p[0]-n.x);}else {const choices=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dz])=>walkable(gx,gz,gx+dx,gz+dz));if(!choices.length){if((ticks+i)%40===0)rescue(n);continue;}const [dx,dz]=choices.reduce((a,b)=>Math.cos(n.angle)*a[0]+Math.sin(n.angle)*a[1]>=Math.cos(n.angle)*b[0]+Math.sin(n.angle)*b[1]?a:b);n.angle=Math.atan2(gz+dz-n.z,gx+dx-n.x);}const x=n.x+Math.cos(n.angle)*.035,z=n.z+Math.sin(n.angle)*.035;if(x<1||x>size-2||z<1||z>size-2||Math.abs(height(x,z)-height(n.x,n.z))>1){const since=blockedSince.get(n)??ticks;blockedSince.set(n,since);logNpc(n,'移動失敗','候補 '+x.toFixed(2)+','+z.toFixed(2)+' 高低差 '+(height(x,z)-height(n.x,n.z)).toFixed(1)+' 停滞 '+((ticks-since)/20).toFixed(1)+'秒');if(ticks-since>=40){plans.delete(n);blockedSince.delete(n);if(n.returning){n.auto=false;n.action='帰還経路異常：救助待ち';}else if(n.target){reject(n);n.action='停滞：別の資源を探索';}logNpc(n,'停滞検知','安全経路を再探索',true);}n.angle+=Math.PI/2+Math.random();}else{if(blockedSince.has(n)){logNpc(n,'移動再開','停滞 '+((ticks-blockedSince.get(n)!)/20).toFixed(1)+'秒',true);blockedSince.delete(n);}n.x=x;n.z=z;if(!n.returning){const rx=Math.round(x),rz=Math.round(z),last=route[route.length-1];if(last[0]!==rx||last[2]!==rz){const prior=route.findIndex(p=>p[0]===rx&&p[2]===rz);if(prior>=0)route.splice(prior+1);else route.push([rx,height(rx,rz),rz]);}if(route.length>=64){n.returning=true;n.target=undefined;n.action='安全距離上限：帰還';}}}}if(ticks%200===0){autoChat();save();}}drawNpcs();refresh();};
 const syncPanel=document.createElement('details');const syncTitle=document.createElement('summary');syncTitle.textContent='DNMS記憶同期（会話を外部送信）';const syncUrl=document.createElement('input');syncUrl.placeholder='HTTPS同期API URL';syncUrl.value=localStorage.getItem('dnms.world.sync.url')||memorySyncConfig.url;const syncToken=document.createElement('input');syncToken.type='password';syncToken.placeholder='同期専用トークン';syncToken.value=localStorage.getItem('dnms.world.sync.token')??memorySyncConfig.token;const syncStatus=document.createElement('span');const syncButton=document.createElement('button');syncButton.textContent='設定保存・同期';const syncAuto=document.createElement('input');syncAuto.type='checkbox';syncAuto.checked=(localStorage.getItem('dnms.world.sync.auto')??String(memorySyncConfig.auto))==='true';const syncAutoLabel=document.createElement('label');syncAutoLabel.append(syncAuto,document.createTextNode(' 毎日午前0時（日本時間）に自動同期'));syncAuto.onchange=()=>localStorage.setItem('dnms.world.sync.auto',String(syncAuto.checked));const syncHelp=document.createElement('small');syncHelp.textContent='DNMS中央サーバーのHTTPSアドレスと同期専用トークンを設定してください。停止中は次回起動時に同期します。';syncUrl.placeholder=memorySyncConfig.url;const syncSave=document.createElement('button');syncSave.type='button';syncSave.textContent='記憶共有設定を保存';const syncForget=document.createElement('button');syncForget.type='button';syncForget.textContent='認証トークンを削除';syncToken.autocomplete='off';syncSave.onclick=()=>{try{const u=new URL(syncUrl.value.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error('HTTPS URLを入力してください');if(syncToken.value.trim().length<32)throw Error('認証トークンは32文字以上必要です');syncToken.value=syncToken.value.trim();localStorage.setItem('dnms.world.sync.url',u.href);localStorage.setItem('dnms.world.sync.token',syncToken.value);localStorage.setItem('dnms.world.sync.auto',String(syncAuto.checked));localStorage.removeItem('dnms.world.sync.day');syncStatus.textContent='設定を保存しました（次回起動時も有効）';}catch(e){syncStatus.textContent=String(e);}};syncForget.onclick=()=>{localStorage.removeItem('dnms.world.sync.googleSession');localStorage.removeItem('dnms.world.sync.googleExpires');localStorage.removeItem('dnms.world.sync.token');syncToken.value='';syncStatus.textContent='認証トークンを削除しました';};const googleBox=document.createElement('div');const googleStart=document.createElement('button');googleStart.type='button';googleStart.textContent='Googleでログイン';const googleStatus=document.createElement('span');googleBox.append(googleStart,googleStatus);syncToken.setAttribute('aria-label','認証トークン');const showSyncToken=document.createElement('button');showSyncToken.type='button';showSyncToken.textContent='認証トークンを表示';showSyncToken.onclick=()=>{syncToken.type=syncToken.type==='password'?'text':'password';showSyncToken.textContent=syncToken.type==='password'?'認証トークンを表示':'認証トークンを隠す';};try{const saved=JSON.parse(localStorage.getItem('dnms.world.sync.googleSession')||'null');if(saved&&typeof saved.token==='string'&&saved.token.startsWith('g_')&&Number(saved.expires)>Date.now()){syncToken.value=saved.token;syncUrl.value='https://dnms-memory.nagineco.workers.dev';googleStatus.textContent='Googleログイン済み（保存された認証を復元）';}else if(syncToken.value.startsWith('g_')){if(Number(localStorage.getItem('dnms.world.sync.googleExpires'))>Date.now()){googleStatus.textContent='Googleログイン済み（保存された認証を復元）';}else{googleStatus.textContent='認証期限を確認できません。Googleで再ログインしてください';}}}catch(e){googleStatus.textContent='保存済み認証の読み込み失敗：'+String(e);}googleStart.onclick=()=>{googleStart.disabled=true;googleStatus.textContent='Google認証を読み込み中…';const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.onload=()=>{const g=(window as any).google.accounts.id;g.initialize({ux_mode:'popup',auto_select:false,client_id:'478664202380-p987sm15b3jsa4rc8df75h4ur2csmb0i.apps.googleusercontent.com',callback:async (result:{credential:string})=>{googleStatus.textContent='Google認証完了・Cloudflareからトークン取得中…';try{if(!result.credential)throw Error('Google認証情報がありません');const response=await fetch('https://dnms-memory.nagineco.workers.dev/v1/auth/google',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential:result.credential}),});const data=await response.json();if(!response.ok)throw Error('Cloudflare認証 HTTP '+response.status+' '+(data.error||''));if(typeof data.token!=='string'||!data.token.startsWith('g_'))throw Error('Invalid token');if(!Number.isFinite(Number(data.expires))||Number(data.expires)<=Date.now())throw Error('認証期限が不正です');localStorage.setItem('dnms.world.sync.googleSession',JSON.stringify({token:data.token,expires:data.expires,userId:data.userId}));localStorage.setItem('dnms.world.sync.googleExpires',String(data.expires));syncUrl.value='https://dnms-memory.nagineco.workers.dev';syncToken.value=data.token;syncAuto.checked=false;localStorage.setItem('dnms.world.sync.url',syncUrl.value);localStorage.setItem('dnms.world.sync.token',data.token);localStorage.setItem('dnms.world.sync.auto','false');localStorage.removeItem('dnms.world.sync.day');syncToken.dispatchEvent(new Event('input',{bubbles:true}));syncToken.dispatchEvent(new Event('change',{bubbles:true}));syncStatus.textContent='認証トークンを自動保存しました';syncPanel.open=true;localStorage.setItem('dnms.world.sync.googleExpires',String(data.expires));googleStatus.textContent='Googleログイン済み・認証保存完了（記憶共有は確認後に有効化）';}catch(e){googleStatus.textContent='トークン取得失敗：'+String(e);googleStart.disabled=false;}}});const googleButtonHost=document.createElement('div');googleBox.append(googleButtonHost);g.renderButton(googleButtonHost,{theme:'outline',size:'large',ux_mode:'popup'});googleStatus.textContent='下のGoogle公式ボタンからログインしてください';};script.onerror=()=>{googleStart.disabled=false;googleStatus.textContent='Google認証の読み込み失敗';};document.head.append(script);};syncPanel.append(syncTitle,syncHelp,syncUrl,syncToken,syncAutoLabel,syncSave,syncForget,syncButton,syncStatus);syncTitle.after(googleBox);syncToken.after(showSyncToken);chatPanel.append(syncPanel);
 const syncDay=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'});let syncBusy=false;let retryAt=0;
 async function syncMemory(){if(syncBusy||!syncUrl.value||!syncToken.value)return;syncBusy=true;const today=syncDay();try{const url=new URL(syncUrl.value);if(url.protocol!=='https:'||url.username||url.password)throw Error('HTTPS required');if(url.pathname==='/')url.pathname='/v1/memory/sync';const response=await fetch(url.href,{method:'POST',headers:{Authorization:'Bearer '+syncToken.value,'Content-Type':'application/json'},body:JSON.stringify({episodes:memory.episodes}),signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(!Array.isArray(data.episodes))throw Error('Invalid response');const key=(e:{at:number;from:number;to:number;text:string})=>JSON.stringify([e.at,e.from,e.to,e.text]);const seen=new Set(memory.episodes.map(key));for(const e of data.episodes){if(!e||!Number.isSafeInteger(e.at)||!Number.isInteger(e.from)||e.from<0||e.from>256||!Number.isInteger(e.to)||e.to<0||e.to>256||typeof e.text!=='string'||e.text.length>240)throw Error('Invalid episode');if(!seen.has(key(e))){const id=remember(memory,e.from,e.to,e.text,e.at);memory.shared.push({id,owner:e.from||e.to,kind:'conversation',summary:e.text.slice(0,120)});seen.add(key(e));}}save();localStorage.setItem('dnms.world.sync.day',today);syncStatus.textContent='同期成功';}catch(e){retryAt=Date.now()+60000;syncStatus.textContent='同期失敗・再試行待ち';console.warn(e);}finally{syncBusy=false;}}
 syncButton.onclick=()=>{localStorage.removeItem('dnms.world.sync.day');localStorage.setItem('dnms.world.sync.url',syncUrl.value);localStorage.setItem('dnms.world.sync.token',syncToken.value);void syncMemory();};const checkSync=()=>{if(syncAuto.checked&&Date.now()>=retryAt&&localStorage.getItem('dnms.world.sync.day')!==syncDay())void syncMemory();};setInterval(checkSync,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkSync();});checkSync();
 void archiveOld();setInterval(archiveOld,60000);addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});

 // Camera-only NPC identification overlay; use existing stable slot numbers.
 const npcLabels=document.createElement('div');
 npcLabels.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9;overflow:hidden';
 document.body.appendChild(npcLabels);
 const labelPool:HTMLDivElement[]=[];
 const labelPoint=new THREE.Vector3();
 const updateNpcLabels=()=>{
  npcLabels.hidden=mineMode;
  if(mineMode)return;
  const rect=renderer.domElement.getBoundingClientRect();
  camera.updateMatrixWorld();
  const nearby=npcs.map((n,i)=>({n,i,d:Math.hypot(n.x-body.x,height(n.x,n.z)-body.y,n.z-body.z)}))
   .filter(v=>v.d<=24).sort((a,b)=>a.d-b.d).slice(0,32);
  let used=0;
  for(const {n,i} of nearby){
   labelPoint.set(n.x,height(n.x,n.z)+1.85,n.z).project(camera);
   if(labelPoint.z< -1||labelPoint.z>1||Math.abs(labelPoint.x)>1||Math.abs(labelPoint.y)>1)continue;
   let label=labelPool[used];
   if(!label){label=document.createElement('div');label.style.cssText='position:absolute;transform:translate(-50%,-100%);white-space:nowrap;background:#142238e8;color:white;border:1px solid #9ac9ef;border-radius:5px;padding:3px 6px;font:bold 13px system-ui,sans-serif;text-shadow:0 1px 2px black';npcLabels.appendChild(label);labelPool.push(label);}
   label.hidden=false;label.textContent='NPC'+String(i+1).padStart(3,'0');
   label.style.left=(rect.left+(labelPoint.x+1)*rect.width/2)+'px';
   label.style.top=(rect.top+(1-labelPoint.y)*rect.height/2)+'px';
   used++;
  }
  for(let i=used;i<labelPool.length;i++)labelPool[i].hidden=true;
 };
 const followDelta=new THREE.Vector3();
 const clock=new THREE.Clock();
 status.textContent='採掘ON：木や地面をタップ | カメラボタンで視点操作';
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 renderer.setAnimationLoop(()=>{const dt=clock.getDelta(); advanceLocal(dt); const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3(-forward.z,0,forward.x);const move=forward.multiplyScalar(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))).addScaledVector(right,Number(keys.has('KeyD'))-Number(keys.has('KeyA'))).normalize().multiplyScalar(4);step(body,solid,move.x,move.z,keys.has('Space'),dt);avatar.position.set(body.x,body.y+.9,body.z);updatePosition();followDelta.copy(avatar.position).sub(controls.target);camera.position.add(followDelta);controls.target.copy(avatar.position);controls.update();updateNpcLabels();renderer.render(scene,camera)});
}
start().catch(e=>{status.textContent='起動失敗: '+String(e)});

if(import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext){
 window.addEventListener('load',()=>navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(console.warn));
}
