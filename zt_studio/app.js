'use strict';
const $=id=>document.getElementById(id);
const viewer=ZTStudioViewer.create($('scene'));
const engine=NubecitaCore.createEngine();engine.setAutonomous(true);
let yaw=0,pitch=0,zoom=1,paused=false,last=0,ready=false;
const status=t=>$('status').textContent=t;
fetch('/api/estado').then(r=>r.json()).then(s=>{
 $('generate').disabled=!s.motor;status(s.motor?'Motor local preparado.':'No se encuentra el motor local. Configura ZT_BLENDER.');
}).catch(()=>status('Servidor local no disponible.'));
async function load(id){
 const base='/api/proyectos/'+id+'/';
 const response=await fetch(base+'malla');if(!response.ok)throw Error('No se pudo abrir la malla.');
 const mesh=await response.json(),im=new Image();im.src=base+'imagen';await im.decode();
 viewer.set(mesh,im);ready=true;
 for(const [key,ext] of [['glb','glb'],['blend','blend']]){
  $(key).href=base+ext;$(key).download='ZT_Personaje.'+ext;$(key).hidden=false;
 }
}
async function listProjects(){
 const r=await fetch('/api/proyectos');if(!r.ok)return;
 const items=await r.json();$('projects').replaceChildren(new Option('Seleccionar proyecto',''));
 for(const x of items)$('projects').add(new Option(new Date(x.fecha*1000).toLocaleString('es')+' · '+x.id.slice(0,6),x.id));
}
listProjects().catch(()=>{});
$('projects').onchange=async()=>{if(!$('projects').value)return;try{await load($('projects').value);status('Proyecto abierto.');}catch(e){status(e.message);}};
async function generate(file){
 if(!file){status('Selecciona una imagen PNG.');return;}
 $('generate').disabled=true;$('demo').disabled=true;status('Enviando al motor local…');
 try{
  const r=await fetch('/api/proyectos?modo='+$('mode').value,{method:'POST',body:file});
  const result=await r.json();if(!r.ok)throw Error(result.error);
  let s;
  do{
   await new Promise(resolve=>setTimeout(resolve,1000));
   const q=await fetch('/api/proyectos/'+result.id);if(!q.ok)throw Error('No se pudo consultar el proyecto.');
   s=await q.json();status('Motor local · '+s.estado);
  }while(s.estado==='en cola'||s.estado==='procesando');
  if(s.estado!=='listo')throw Error('Falló la conversión. Consulta motor.log en la carpeta del proyecto.');
  await load(result.id);await listProjects();$('projects').value=result.id;status('Personaje generado y guardado localmente.');
 }catch(e){status(e.message);}finally{$('generate').disabled=false;$('demo').disabled=false;}
}
$('generate').onclick=()=>generate($('file').files[0]);
$('demo').onclick=async()=>{try{const r=await fetch('/demo.png');if(!r.ok)throw Error('Ejemplo no disponible.');await generate(await r.blob());}catch(e){status(e.message);}};
$('motion').onchange=()=>{
 if($('motion').value==='auto')engine.setAutonomous(true);
 else engine.setState($('motion').value);
};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Reanudar':'Pausar';};
$('reset').onclick=()=>{yaw=0;pitch=0;zoom=1;};
let points=new Map(),pinch=0;
const distance=()=>{const [a,b]=[...points.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
$('scene').onpointerdown=e=>{$('scene').setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=distance();};
$('scene').onpointermove=e=>{
 const p=points.get(e.pointerId);if(!p)return;
 if(points.size===1){yaw+=(e.clientX-p.x)*.012;pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.clientY-p.y)*.01));}
 p.x=e.clientX;p.y=e.clientY;
 if(points.size>1){const d=distance();if(pinch&&d)zoom=Math.max(.55,Math.min(2.3,zoom*d/pinch));pinch=d;}
};
for(const k of ['onpointerup','onpointercancel'])$('scene')[k]=e=>points.delete(e.pointerId);
$('scene').onwheel=e=>{e.preventDefault();zoom=Math.max(.55,Math.min(2.3,zoom*Math.exp(-e.deltaY*.001)));};
function frame(t){const dt=last?Math.min(.1,(t-last)/1000):0;last=t;
 const pose=paused?{}:engine.advance(dt);
 viewer.draw({yaw,pitch,zoom,pose:ready?pose:{}});requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
