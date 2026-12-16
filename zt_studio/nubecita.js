/* Nubecita Core 3.0.0: derivado de las fuentes editables, sin minificación. */
(function(globalThis){
"use strict";

// ===== matematicas.mjs =====
// Curvas periódicas, límite escalar y cuantización de presentación.
// Algoritmos extraídos de los originales sellados (véase procedencia).
const TAU = 2*Math.PI;
const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
const wave = (t,period) => Math.sin(TAU*t/period);
const swell = (t,period) => (1-Math.cos(TAU*t/period))/2;
const num = x => Number(x.toFixed(4));


// ===== pose.mjs =====
// Contrato cinemático de 27 canales; no contiene geometría.
// Algoritmos extraídos de los originales sellados (véase procedencia).
const neutral = () => ({
  x:0,y:0,r:0,sx:1,sy:1,fx:0,fy:0,fr:0,fsx:1,fsy:1,bx:0,by:0,br:0,bsx:1,bsy:1,
  gx:0,gy:0,lx:0,ly:0,rx:0,ry:0,lh:1,rh:1,lw:1,rw:1,la:0,ra:0
});
function mix(a,b,w) {
  return Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v+(b[k]-v)*w]));
}
const P = neutral();
const poseOf = patch => ({...P,...patch});
const KEYS=Object.keys(P);
const eyes=new Set(['gx','gy','lx','ly','rx','ry','lh','rh','lw','rw','la','ra']);
const parts=new Set(['fx','fy','fr','fsx','fsy','bx','by','br','bsx','bsy']);


// ===== transiciones.mjs =====
// Interpolación temporal quíntica del motor V3.
// Algoritmos extraídos de los originales sellados (véase procedencia).

const quint=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};


// ===== expresiones.mjs =====
// Poses faciales V1, cierre ocular y poses semánticas V3.
// Algoritmos extraídos de los originales sellados (véase procedencia).

const express = {
  neutral:{},
  attentive:{lh:1.23,rh:1.23,ly:-.75,ry:-.75},
  curious:{lh:1.16,rh:.79,ly:-.8,ry:.55,la:-7,ra:4,gx:1.1},
  joy:{lh:.48,rh:.48,lw:1.12,rw:1.12,ly:-.9,ry:-.9,la:-16,ra:16}
};
function blinkAt(t) {
  if(t<0||t>.235) return 1;
  if(t<.08) return 1-.956*smooth(t/.08);
  if(t<.115) return .044;
  return .044+.956*smooth((t-.115)/.12);
}
function blinkLoop(t,period,offset) { return blinkAt(((t+period-offset)%period)); }
const FR = {
  scan:{gx:3.4,gy:-.35,r:3.1,fr:2.8,br:-5.2,bx:-2.8,fx:1.3},
  compare:{gx:-3.1,lh:.71,rh:1.25,ly:.45,ry:-.8,la:7,ra:-8,r:-4.3,bx:2.5,fr:-2.1},
  reflect:{gx:-1.7,gy:.95,lh:.72,rh:.83,r:-3,sy:.978,br:2.1,by:1.1},
  focus:{gx:0,gy:1.1,lh:.67,rh:.67,la:9,ra:-9,sy:.968,sx:1.022,fsx:1.031,bsx:.961},
  attend:{gy:-1.15,lh:1.25,rh:1.25,ly:-.55,ry:-.55,y:-1.9,r:2.4,br:-2.6},
  discover:{gy:-1.45,lh:1.38,rh:1.38,y:-5.2,sx:1.083,sy:1.085,fr:-5.4,br:9.2,bx:3.7,fx:-2.2,bsx:1.11,fsy:1.055},
  joy:{lh:.45,rh:.45,la:-17,ra:17,ly:-.85,ry:-.85,y:-3.5,r:3.4,fr:3.6,br:-6.1,bsy:1.1},
  settle:{lh:.75,rh:.75,la:-8,ra:8,y:1.3,sy:.958,sx:1.04,r:1.1},
  error:{lh:.8,rh:1.14,gx:-1.7,r:-5.4,fr:-2.4,br:5.6,sx:.978,sy:.959},
  prepare:{y:2.5,sy:.922,sx:1.075,by:1.6,fr:2.1,br:-3.9},
  leftPart:{fx:-2.8,fy:-1.7,fr:-7.5,fsx:1.1,fsy:.924,bx:2.8,by:1.4,br:8.5,bsx:.902,bsy:1.08,gx:-1.5,lh:.82,rh:1.06},
  rightPart:{fx:2.6,fy:1.15,fr:6.5,fsx:.92,fsy:1.07,bx:-2.2,by:-2,br:-7.7,bsx:1.1,bsy:.912,gx:1.6,lh:1.1,rh:.82},
  tired:{y:2,lh:.48,rh:.56,gy:1.35,r:-1.8,sx:1.018,sy:.967},
  inspect:{gx:2.7,gy:.5,lh:1.02,rh:.74,r:5.2,fr:3.3,br:-4.6,bsx:1.046,bsy:.97}
};


// ===== coreografias.mjs =====
// Partituras, retenciones y evaluación de la pose objetivo.
// Algoritmos extraídos de los originales sellados (véase procedencia).

const SCORE = {
  attention:{span:1.85,keys:[[0],[.46,'attend'],[1.04,'attend'],[1.85]]},
  inquiry:{span:2.62,keys:[[0],[.39,'inspect'],[.80,'inspect'],[1.26,'compare'],[1.76,'compare'],[2.62]]},
  ponder:{span:2.76,keys:[[0],[.51,'reflect'],[1.42,'reflect'],[2.07,'focus'],[2.76]]},
  inspect:{span:2.50,keys:[[0],[.4,'scan'],[.77,'scan'],[1.22,'inspect'],[1.56,'inspect'],[2.50]]},
  align:{span:2.46,keys:[[0],[.36,'prepare'],[.81,'leftPart'],[1.01,'leftPart'],[1.51,'rightPart'],[1.81,'rightPart'],[2.46]]},
  paired:{span:2.26,keys:[[0],[.31,'prepare'],[.78,'leftPart'],[1.19,'rightPart'],[1.72,'settle'],[2.26]]},
  progress:{span:1.71,keys:[[0],[.23,'prepare'],[.52,'attend'],[.76,'leftPart'],[1.12,'settle'],[1.71]]},
  find:{span:2.36,keys:[[0],[.23,'prepare'],[.51,'discover'],[.7,'discover'],[1.04,'joy'],[1.55,'joy'],[1.86,'settle'],[2.36]]},
  delight:{span:2.38,keys:[[0],[.32,'prepare'],[.65,'discover'],[1.0,'joy'],[1.46,'joy'],[1.89,'settle'],[2.38]]},
  doubt:{span:2.36,keys:[[0],[.48,'compare'],[1.14,'compare'],[1.63,'reflect'],[2.36]]},
  error:{span:2.05,keys:[[0],[.35,'error'],[.67,'error'],[1.08,'reflect'],[1.54,'attend'],[2.05]]},
  release:{span:2.40,keys:[[0],[.49,'settle'],[.86,'joy'],[1.41,'joy'],[1.94,'settle'],[2.40]]},
  rest:{span:2.93,keys:[[0],[.58,'tired'],[1.77,'tired'],[2.35,'attend'],[2.93]]}
};
function keyPose(name,u) {
  const s=SCORE[name], k=s.keys;
  if(u<0||u>s.span)return P;
  for(let i=1;i<k.length;i++)if(u<=k[i][0]){
    const a=k[i-1],b=k[i], f=quint((u-a[0])/(b[0]-a[0]));
    return mix(a[1]?poseOf(FR[a[1]]):P,b[1]?poseOf(FR[b[1]]):P,f);
  }
  return P;
}


// ===== estados.mjs =====
// Doce señales públicas y el recorrido de la improvisación.
// Algoritmos extraídos de los originales sellados (véase procedencia).
const SIGNALS={
  reposo:['Reposo',['rest','attention','inquiry'],'rest'],
  escuchando:['Escuchando',['attention','inquiry','inspect'],'attention'],
  pensando:['Pensando',['ponder','doubt','rest'],'ponder'],
  buscando:['Buscando',['inspect','inquiry','align'],'inspect'],
  investigando:['Investigando',['inquiry','ponder','doubt','inspect'],'inquiry'],
  ejecutando:['Ejecutando',['align','paired','progress','attention'],'align'],
  esperando:['Esperando',['rest','attention','ponder'],'rest'],
  descubrimiento:['Descubrimiento',['find','delight','inspect'],'find'],
  progreso:['Progreso',['progress','paired','attention'],'progress'],
  exito:['Éxito',['delight','release','attention'],'delight'],
  error:['Error',['error','doubt','rest'],'error'],
  finalizacion:['Finalización',['release','rest','attention'],'release']
};
const keyOf=s=>typeof s==='string'?s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase():'';
const queue=['reposo','escuchando','buscando','investigando','pensando','descubrimiento','ejecutando','progreso','esperando','exito','finalizacion'];


// ===== personalidad.mjs =====
// Perfiles, rangos y esquema validado de configuración JSON.
// Algoritmos extraídos de los originales sellados (véase procedencia).
const THEMES = {
  calm:['Tranquila',.74,.80,.36,['rest','release','attention']],
  curious:['Curiosa',1,1,.61,['inquiry','inspect','find']],
  cheerful:['Alegre',1.08,1.03,.70,['delight','find','progress']],
  focused:['Concentrada',.76,.92,.46,['ponder','align','inspect']],
  playful:['Juguetona',1.16,1.09,.85,['paired','delight','doubt']]
};
const FIELDS={
  amplitude:['Amplitud',0,1.6,1,.05],velocity:['Velocidad de los gestos',.35,1.8,1,.05],
  elasticity:['Elasticidad',0,1.35,.70,.05],expression:['Expresividad ocular',0,1.5,1,.05],
  spontaneity:['Espontaneidad',0,1,.62,.02],coordination:['Coordinación',0,1,.67,.01],
  emotion:['Intensidad emocional',0,1,.55,.02],energy:['Energía de partida',0,1,.68,.02]
};
const baseProfile=()=>({personality:'curious',...Object.fromEntries(Object.entries(FIELDS).map(([k,x])=>[k,x[3]]))});
function config(raw,base){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('El perfil debe ser un objeto JSON.');
  const next={...base};
  for(const key of Object.keys(raw)){
    if(key==='personality'){
      if(!Object.hasOwn(THEMES,raw[key]))throw new TypeError('Personalidad no reconocida.');
    }else if(!Object.hasOwn(FIELDS,key)||typeof raw[key]!=='number'||!Number.isFinite(raw[key])||raw[key]<FIELDS[key][1]||raw[key]>FIELDS[key][2]){
      throw new TypeError('Parámetro no válido: '+key);
    }
    next[key]=raw[key];
  }
  return next;
}
function importProfile(raw){
  if(typeof raw==='string') {
    if(raw.length>8192)throw new TypeError('Perfil demasiado grande.');
    raw=JSON.parse(raw);
  }
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schema!=='nubecita.personality/1'||!Object.hasOwn(raw,'profile'))throw new TypeError('El JSON no contiene un perfil Nubecita válido.');
  return config(raw.profile,baseProfile());
}


// ===== fisica.mjs =====
// Respuesta elástica amortiguada y límites de articulaciones.
// Algoritmos extraídos de los originales sellados (véase procedencia).

const bounce=(x,elasticity)=>{
  if(x<0||x>=1.08)return 0;
  const envelope=quint(x/.067)*quint((1.08-x)/.21)*Math.exp(-(5.4-elasticity*1.9)*x);
  return envelope*Math.sin(17*x)*elasticity;
};
function restrict(out){
  for(const k of KEYS) {
    if(k.endsWith('sx')||k.endsWith('sy'))out[k]=clamp(out[k],.79,1.22);
    else if(['lh','rh'].includes(k))out[k]=clamp(out[k],.044,1.57);
    else if(['lw','rw'].includes(k))out[k]=clamp(out[k],.74,1.28);
    else if(eyes.has(k))out[k]=clamp(out[k],k.endsWith('a')?-23:-4.2,k.endsWith('a')?23:4.2);
    else if(k.endsWith('r'))out[k]=clamp(out[k],-16,16);
    else out[k]=clamp(out[k],-9,9);
  }
  return out;
}


// ===== sesion.mjs =====
// Gestor original por instancia: reloj, intención, memoria, interacción, transiciones y API; se conserva el cierre léxico.
// Algoritmos extraídos de los originales sellados (véase procedencia).

function createEngine({render=()=>{},onState=()=>{},random=Math.random}={}){
  let clock=0, active='reposo', stateAt=0, phase=0, nextGuide=2.8, auto=false;
  let from={...P}, frame={...P}, profile=baseProfile(), preferred=profile;
  let history=[], clip=null, nextClip=1.2, progress=0, progressVisual=0, touched=-999;
  let ptx=0,pty=0,px=0,py=0,vx=0,vy=0,kick=-999, force=0;
  let pulse=0, eyelidAt=3.8, driftAt=0, driftNext=2.8, ds=[0,0,0,0], dn=[0,0,0,0];
  const rnd=(a,b)=>a+(b-a)*clamp(random(),0,.99999999);
  const effective=()=>clamp(profile.energy*(1-.35*(1-Math.exp(-(clock-stateAt)/105)))+.16*Math.exp(-Math.max(0,clock-touched)/3),0,1);
  const snapshot=()=>({state:active,autonomous:auto,time:clock,stateTime:clock-stateAt,energy:effective(),progress,gesture:clip?.name??null,recent:[...history],profile:{...preferred}});
  function addClip(name){
    const theme=THEMES[profile.personality];
    const e=effective();
    const variable=profile.spontaneity;
    const scale=(profile.velocity*theme[2]*(.79+.36*e))*(1+rnd(-.19,.19)*variable);
    clip={at:clock,name,rate:scale,velocity:profile.velocity,elapsed:0,amp:1+rnd(-.19,.17)*variable,lag:rnd(.13,.33)};
    history=[...history,name].slice(-4);
    nextClip=clock+SCORE[name].span/scale+rnd(1,4.5)*(1.3-variable*.72)*(1.25-e*.45);
  }
  function choose(){
    const terminal=['exito','error','finalizacion','descubrimiento'].includes(active);
    const base=terminal&&clock-stateAt>9?['rest','attention','ponder']:SIGNALS[active][1];
    const theme=THEMES[profile.personality];
    const optional=theme[4].filter(k=>base.includes(k)||['reposo','escuchando','progreso','descubrimiento','exito','finalizacion'].includes(active));
    const scope=[...new Set([...base,...optional])];
    let pool=scope.filter(k=>!history.includes(k));
    if(!pool.length)pool=scope.filter(k=>k!==history.at(-1));
    if(!pool.length)pool=scope;
    const picker=pool.map(k=>[k,(base.includes(k)?1.5:.58)+(theme[4].includes(k)?.66:0)]);
    let q=rnd(0,picker.reduce((a,b)=>a+b[1],0));
    return picker.find(x=>(q-=x[1])<=0)?.[0]??pool[0];
  }
  function setState(raw, options={}){
    const key=keyOf(raw);
    if(!Object.hasOwn(SIGNALS,key))throw new RangeError('Estado desconocido: '+raw);
    if(!options||typeof options!=='object')throw new TypeError('Opciones no válidas.');
    const val=options.progress;
    if(val!==undefined&&(typeof val!=='number'||!Number.isFinite(val)||val<0||val>1))throw new RangeError('El progreso debe estar entre 0 y 1.');
    const tweaks={};
    for(const k of ['energy','emotion'])if(options[k]!==undefined)tweaks[k]=options[k];
    preferred=config(tweaks,preferred);
    if(options.automatic!==true)auto=false;
    const retrigger=key!==active||options.replay===true||!clip||(val!==undefined&&val>=1&&progress<1);
    if(val!==undefined)progress=val;
    else if(active!==key&&key==='progreso')progress=0;
    if(retrigger){
      from={...frame};active=key;stateAt=clock;
      const initial=SIGNALS[key][2];
      addClip(options.automatic===true&&history.includes(initial)?choose():initial);
    }
    onState(snapshot());return snapshot();
  }
  function setAutonomous(v=true){
    auto=Boolean(v);phase=0;nextGuide=clock+2.9;
    if(auto)setState('reposo',{automatic:true,replay:true});
    else onState(snapshot());
    return snapshot();
  }
  function interact(x,y,pressed=false){
    if(!Number.isFinite(x)||!Number.isFinite(y))throw new TypeError('La interacción requiere coordenadas numéricas.');
    ptx=clamp(x,-1,1); pty=clamp(y,-1,1); touched=clock;
    if(pressed){kick=clock;force=.55+.45*effective();}
  }
  function release(){ptx=0;pty=0;}
  function sample(dt){
    clock+=dt;
    if(auto&&clock>=nextGuide){
      phase=(phase+1)%queue.length;
      setState(queue[phase],{automatic:true,...(queue[phase]==='progreso'?{progress:.63}:{})});
      nextGuide=clock+rnd(3.25,8.8)*(1.24-effective()*.43);
    }
    const ease=1-Math.exp(-dt*7);
    progressVisual+=(progress-progressVisual)*(1-Math.exp(-dt*4));
    profile={...profile,personality:preferred.personality};
    for(const k of Object.keys(FIELDS))profile[k]+=ease*(preferred[k]-profile[k]);
    if(clock>=driftNext){
      ds=dn;dn=[rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(-1,1)];
      driftAt=clock;driftNext=clock+rnd(1.5,4.6);
    }
    if(clock>=nextClip&&(clip.elapsed>=SCORE[clip.name].span||clock-clip.at>10))addClip(choose());
    const until=clock-eyelidAt;
    if(until>.33)eyelidAt=clock+rnd(2.9,6.9);
    const lid=blinkAt(until);
    for(let rem=dt;rem>1e-8;){
      const h=Math.min(rem,.012);rem-=h;
      vx+=(89*(ptx-px)-17.5*vx)*h;vy+=(89*(pty-py)-17.5*vy)*h;px+=vx*h;py+=vy*h;
    }
    const theme=THEMES[profile.personality], e=effective(), sp=profile.spontaneity*theme[3];
    const d=quint((clock-driftAt)/(driftNext-driftAt)), q=ds.map((x,i)=>x+(dn[i]-x)*d);
    const a=profile.amplitude*theme[1]*(.56+.53*e), emo=.60+.72*profile.emotion;
    pulse=(pulse+dt*(.16+.066*e+q[3]*sp*.052)*profile.velocity)%1;
    const breathe=(1+Math.sin(TAU*pulse))/2;
    const rate=clip.rate*profile.velocity/clip.velocity;
    clip.elapsed+=dt*rate;
    const main=keyPose(clip.name,clip.elapsed);
    const trailing=keyPose(clip.name,clip.elapsed-clip.lag*(1-profile.coordination)*rate);
    let out=poseOf({
      y:-2.1*breathe*a+q[1]*.85*a*sp, x:q[0]*.65*a*sp, r:q[2]*2.3*a*sp,
      sx:1+breathe*.027*a, sy:1+breathe*.035*a,
      gx:1.28*q[0]*sp,gy:.72*q[1]*sp
    });
    for(const k of KEYS){
      const level=eyes.has(k)?profile.expression*emo:parts.has(k)?a*(.63+.48*profile.coordination):a*emo;
      const target=k.startsWith('b')?trailing[k]:main[k];
      out[k]+=(target-P[k])*level*clip.amp;
    }
    if(active==='progreso'){
      out.gy-=progressVisual*1.05*profile.expression;
      out.fy-=progressVisual*1.4*a;out.bsx+=progressVisual*.035*a;
    }
    const impuls=bounce(clock-kick-.108,profile.elasticity)*force*a;
    const anticip=clock-kick;
    const pre=anticip>=0&&anticip<.108?Math.sin(Math.PI*anticip/.108)*profile.elasticity*force*.9:0;
    out.y+=pre*2.1-impuls*7.7;out.sx+=pre*.039-impuls*.073;out.sy-=pre*.05-impuls*.091;
    out.br-=impuls*5.8;out.fr+=impuls*3.2;
    out.gx+=px*3.35*profile.expression;out.gy+=py*2.1*profile.expression;
    out.x+=px*4.2*a;out.y+=py*3.2*a;out.r+=px*4.9*a;
    out.lh=Math.max(.044,out.lh*lid);out.rh=Math.max(.044,out.rh*lid);
    frame=restrict(mix(from,out,quint((clock-stateAt)/.48)));
  }
  function advance(dt){
    if(!Number.isFinite(dt)||dt<0||dt>.25)throw new RangeError('advance(dt): usa segundos entre 0 y 0,25.');
    sample(dt);render({...frame},snapshot());return {...frame};
  }
  addClip('rest');
  return Object.freeze({
    advance, setState, setAutonomous, interact, release, getState:snapshot,
    getPose:()=>({...frame}),
    configure(patch){preferred=config(patch,preferred);return {...preferred};},
    exportProfile:()=>({schema:'nubecita.personality/1',profile:{...preferred}}),
    importProfile(raw){preferred=importProfile(raw);return {...preferred};}
  });
}


// ===== legado-v1.mjs =====
// Los 18 modos originales; pose(id, t) es independiente de la interfaz.
// Algoritmos extraídos de los originales sellados (véase procedencia).

const MODES = {
  idle: ['Reposo','Respiración, un balanceo corto y un parpadeo discreto.','4,8 s · ascenso máx. 4 u · giro ±2° · escala hasta 1,045×.'],
  listen: ['Escucha','Se inclina hacia delante y abre un poco los ojos. Solo representa la actitud de escucha.','3,2 s · giro base +4° y oscilación ±1,5° · ojos hasta 1,27× de alto.'],
  process: ['Procesamiento','Las dos piezas alternan el giro mientras la nube pulsa como un conjunto.','1,65 s · escala 1–1,06× · giros locales ±4° y ±6° a contrafase.'],
  search: ['Búsqueda','La mirada recorre izquierda y derecha; la pieza posterior acompaña con un pequeño retraso.','3,6 s · mirada ±3,6 u · giro trasero ±4° con retraso de 0,24 s.'],
  research: ['Investigación','Se detiene un momento en cada lado, como si comparara dos pistas.','4,8 s · mirada entre −3,2 y +3,2 u · 0,75–1,04× de altura ocular.'],
  work: ['Ejecución','Las piezas se alternan, con un rebote corto y una compresión suave al volver.','1,28 s · ascenso máx. 4,2 u · giro local ±5° / ±7° · deformación hasta +4% / −4%.'],
  done: ['Finalización','Un pequeño salto y una sonrisa hecha con los ojos. Termina en una postura tranquila.','Gesto de 1,25 s · ascenso aprox. 8 u · escala pico ≈1,11×.'],
  look: ['Ojos · posición y seguimiento','La mirada dibuja una elipse. Los triángulos permanecen quietos.','3,4 s · desplazamiento ±3,6 u horizontal y ±1,5 u vertical.'],
  blink: ['Ojos · parpadeo','Un parpadeo completo, aislado para ver el cierre y la apertura.','Cada 1,8 s · 80 ms de cierre, 35 ms cerrados, 120 ms de apertura.'],
  express: ['Ojos · expresiones','Alterna atención, curiosidad, alegría y expresión neutra.','4,8 s · 1,2 s por expresión · transiciones de 350 ms.'],
  wink: ['Ojos · guiño','Solo el ojo izquierdo se cierra. El derecho permanece abierto.','Cada 2,4 s · 80 ms de cierre, 35 ms cerrado, 120 ms de apertura.'],
  joint: ['Triángulos · movimiento conjunto','Las piezas viajan como un solo cuerpo, sin cambiar su posición relativa.','3,6 s · recorrido ±5 u, ascenso 4 u y giro conjunto ±7°.'],
  front: ['Triángulos · pieza delantera','Se mueve la pieza delantera con sus ojos. La trasera permanece fija.','2,6 s · desplazamiento ±4 u · giro local ±11° · ascenso 2 u.'],
  back: ['Triángulos · pieza trasera','Se mueve la pieza trasera. La delantera permanece fija.','2,9 s · desplazamiento ±5 u · giro local ±14° · descenso 3 u.'],
  scale: ['Cuerpo · expansión y contracción','Ambas piezas crecen y se contraen en torno al centro del conjunto.','2,8 s · escala uniforme 0,88–1,12×.'],
  squash: ['Cuerpo · deformación elástica','El ancho y la altura se oponen para dar una sensación elástica.','2,8 s · ancho 0,84–1,16×; alto 0,87–1,13×.'],
  rotate: ['Cuerpo · rotación','Giro pendular alrededor del centro, sin desplazamiento.','3,2 s · ±22°.'],
  transition: ['Prueba · transiciones','Alterna tres estados; permite observar cómo un gesto se mezcla con el siguiente.','1,7 s por estado · mezcla de 420 ms con curva cúbica suave.']
};
const GROUPS = [
  ['Estados de Dot (recreados)', ['idle','listen','process','search','research','work','done']],
  ['Gestos y movimientos aislados', ['look','blink','express','wink','joint','front','back','scale','squash','rotate','transition']]
];
const DECK = [['idle',2.8],['listen',2.5],['search',3.6],['research',4.8],['process',2.5],['work',2.56],['done',2.0]];
function pose(id,t) {
  const p=neutral();
  switch(id) {
    case 'idle':
      p.y=-4*swell(t,4.8); p.r=2*wave(t,4.8); p.sx=p.sy=1+.045*swell(t,4.8);
      p.lh=p.rh=blinkLoop(t,5.3,3.5); break;
    case 'listen':
      p.r=4+1.5*wave(t,3.2); p.y=-1-2*swell(t,3.2); p.bx=.75*wave(t-.12,3.2);
      Object.assign(p,express.attentive); p.lh=p.rh=(1.23+.04*wave(t,3.2))*blinkLoop(t,5.1,3.6); break;
    case 'process':
      p.fr=4*wave(t,1.65); p.br=-6*wave(t,1.65); p.sx=p.sy=1+.06*swell(t,1.65);
      p.gy=.65*wave(t,1.65); p.lh=p.rh=(1-.12*swell(t,1.65))*blinkLoop(t,4.7,3.4); break;
    case 'search':
      p.gx=3.6*wave(t,3.6); p.gy=-.8*swell(t,3.6); p.br=4*wave(t-.24,3.6);
      p.r=2.5*wave(t,3.6); p.lh=p.rh=blinkLoop(t,5.2,3.7); break;
    case 'research': {
      const cycle=t%4.8, sign=cycle<2.4?1:-1, side=cycle%2.4;
      const f= side<.55?smooth(side/.55):side<1.7?1:1-smooth((side-1.7)/.7);
      p.gx=sign*3.2*f; p.fr=sign*4.2*f; p.br=-sign*2.5*f;
      p.lh=(1+(.04-(sign<0?.29:0))*f)*blinkLoop(t,5.4,4);
      p.rh=(1+(.04-(sign>0?.29:0))*f)*blinkLoop(t,5.4,4); break;
    }
    case 'work': {
      const s=wave(t,1.28); p.y=-4.2*swell(t,1.28); p.fr=5*s; p.br=-7*s;
      p.fy=-1.5*s; p.by=1.75*s; p.sx=1+.04*s; p.sy=1-.04*s;
      p.gy=-.7*s; p.lh=p.rh=blinkLoop(t,4.9,3.7); break;
    }
    case 'done': {
      const u=clamp(t/1.25); const e=t<.58?smooth(t/.58):1-smooth((t-.58)/.67);
      const spring=Math.sin(Math.PI*u); p.y=-8*spring; p.r=4*Math.sin(TAU*u)*spring;
      p.sx=p.sy=1+.11*spring; return mix(p,{...p,...express.joy},e);
    }
    case 'look': p.gx=3.6*wave(t,3.4); p.gy=1.5*Math.cos(TAU*t/3.4); break;
    case 'blink': p.lh=p.rh=blinkLoop(t,1.8,.52); break;
    case 'wink': p.lh=blinkLoop(t,2.4,.66); break;
    case 'express': {
      const sequence=['neutral','attentive','curious','joy'];
      const index=Math.floor((t%4.8)/1.2);
      return mix({...p,...express[sequence[index]]},{...p,...express[sequence[(index+1)%4]]},
        smooth(((t%1.2)-.85)/.35));
    }
    case 'joint': p.x=5*wave(t,3.6); p.y=-4*swell(t,3.6); p.r=7*wave(t,3.6); break;
    case 'front': p.fx=4*wave(t,2.6); p.fy=-2*swell(t,2.6); p.fr=11*wave(t,2.6); break;
    case 'back': p.bx=5*wave(t,2.9); p.by=3*swell(t,2.9); p.br=14*wave(t,2.9); break;
    case 'scale': p.sx=p.sy=1+.12*wave(t,2.8); break;
    case 'squash': p.sx=1+.16*wave(t,2.8); p.sy=1-.13*wave(t,2.8); break;
    case 'rotate': p.r=22*wave(t,3.2); break;
    case 'transition': {
      const trio=['idle','listen','process'];
      const offset=t%1.7, i=Math.floor(t/1.7)%3;
      const before=i===0&&t<1.7 ? neutral() : pose(trio[(i+2)%3],1.7);
      return mix(before,pose(trio[i],offset),smooth(offset/.42));
    }
  }
  p.lh=Math.max(.044,p.lh);
  p.rh=Math.max(.044,p.rh);
  return p;
}

const poseV1=pose;

// ===== legado-v2-datos.mjs =====
// Los 15 modos adicionales V2 y sus constantes.
// Algoritmos extraídos de los originales sellados (véase procedencia).
const extra = {
  auto:['Demo autónoma continua','Combina gestos cortos, miradas y pausas sin un orden fijo. Tu personalidad elegida cambia la frecuencia y el carácter.','Gestos nuevos cada 2,6–9 s, según personalidad; mezcla suave al cambiar.'],
  spontaneous:['Espontaneidad','Micromovimientos suaves con amplitud, velocidad, duración, inclinación y parpadeo variables.','Respiración de 3–6 s aprox.; giro de hasta ±3°.'],
  spring:['Elasticidad e inercia','Una breve anticipación, un impulso, rebotes decrecientes y recuperación del contorno.','Anticipación de 180 ms; amortiguación exponencial durante 1,10 s.'],
  coordinated:['Triángulos · coordinación orgánica','Los triángulos se acompañan, se alternan y se estiran sin perder la superposición.','Retardo variable de 120–380 ms; giros y escalas acotados.'],
  waitResearch:['Espera larga · investigación','Simula minutos alternando observación, concentración, revisión y descansos. No investiga realmente.','Cambia de fase paulatinamente. Usa la línea de tiempo para saltar minutos.'],
  waitWork:['Espera larga · ejecución','Simula ciclos de avance, comprobación, descanso y recuperación. No ejecuta trabajos reales.','Cambia de fase paulatinamente. Usa la línea de tiempo para saltar minutos.'],
  touch:['Interacción táctil','Toca la nube y arrastra el dedo. La mirada te sigue, la nube se inclina y vuelve con inercia. Enter o Espacio simulan un toque.','Seguimiento amortiguado; el desplazamiento de la cara está limitado.'],
  curious:['Ojos · curiosidad','Un ojo se abre más; una inclinación acompaña la mirada.','Expresión de 2,8 s, con entrada y salida suaves.'],
  surprise:['Ojos · sorpresa','Los dos ojos se abren al tiempo que sube el cuerpo.','Expresión de 2,8 s, con un gesto de unos 1,5 s.'],
  focus:['Ojos · concentración','La mirada baja y se estrecha mientras el cuerpo se aquieta.','Expresión de 2,8 s, con entrada y salida suaves.'],
  happy:['Ojos · alegría','Los ojos se arquean y acompañan un ascenso leve.','Expresión de 2,8 s, con entrada y salida suaves.'],
  doubt:['Ojos · duda','Mirada lateral, asimetría en los ojos y una inclinación que tarda en resolverse.','Expresión de 2,8 s, con entrada y salida suaves.'],
  satisfied:['Ojos · satisfacción','Una inclinación breve y ojos relajados al volver al centro.','Expresión de 2,8 s, con entrada y salida suaves.'],
  tired:['Ojos · cansancio','El cierre tarda más, baja la mirada y el cuerpo se recoge.','Expresión de 2,8 s, con un cierre adicional de 600 ms.'],
  attentive:['Ojos · atención','Los ojos se levantan y abren sin un sobresalto.','Expresión de 2,8 s, con entrada y salida suaves.']
};
const moods={
  calm:{a:.65,v:.82,gap:[5.8,9],pool:['attentive','satisfied','tired','curious']},
  curious:{a:1,v:1.04,gap:[3.6,6.2],pool:['curious','attentive','surprise','doubt']},
  cheerful:{a:1.08,v:1.08,gap:[3.5,5.7],pool:['happy','satisfied','attentive','surprise']},
  focused:{a:.74,v:.9,gap:[4.8,8.6],pool:['focus','doubt','attentive','satisfied']},
  playful:{a:1.2,v:1.15,gap:[2.6,5.2],pool:['happy','curious','surprise','doubt','elastic']}
};
const face2={
  curious:{lh:1.25,rh:.79,ly:-.8,ry:.4,gx:2.5,r:5,la:-8,ra:5},
  surprise:{lh:1.46,rh:1.46,lw:1.06,rw:1.06,gy:-1.55,y:-4,sx:1.05,sy:1.07},
  focus:{lh:.73,rh:.73,lw:1.1,rw:1.1,gy:1.1,la:8,ra:-8,y:.5},
  happy:{lh:.47,rh:.47,ly:-.8,ry:-.8,la:-17,ra:17,y:-3,r:-3,sx:1.035,sy:1.03},
  doubt:{lh:.72,rh:1.18,ry:-.75,gx:-2.6,r:-5,la:3,ra:11},
  satisfied:{lh:.6,rh:.6,la:-9,ra:9,y:1.1,r:3,sy:.976},
  tired:{lh:.43,rh:.43,gy:1.35,y:2.5,r:-2,sx:1.015,sy:.964},
  attentive:{lh:1.24,rh:1.24,gy:-.7,y:-1.5,r:2.8}
};


// ===== legado-v2.mjs =====
// Sesión portable de los 33 modos. Conserva las fórmulas V2; el anfitrión sustituye al panel de control.
// Algoritmos extraídos de los originales sellados (véase procedencia).

// El anfitrión administra tiempo y toque; las funciones internas V2 se copian literalmente.
function createLegacyEngine({seed: initialSeed=(Math.random()*4294967296)>>>0, render=()=>{}}={}){
  let seed=initialSeed>>>0, mode='idle', time=0, moodKey='curious', moodFrom={curious:1}, moodChanged=-999;
  let finger={on:false,down:false,pid:null,x:0,y:0,at:-999}, follow={x:0,y:0,vx:0,vy:0};
  function rand(i,k=0) {
   let z=(seed ^ Math.imul(i+17,0x85ebca77) ^ Math.imul(k+7,0x27d4eb2d))>>>0;
   z=Math.imul(z^(z>>>16),0x7feb352d); z=Math.imul(z^(z>>>15),0x846ca68b);
   return ((z^(z>>>16))>>>0)/4294967296;
  }
  const lerp=(a,b,x)=>a+(b-a)*x;
  function drift(q,period,channel){
   const k=Math.floor(q/period);
   return lerp(rand(k,channel),rand(k+1,channel),smooth(q/period-k))*2-1;
  }
  function gate(q,d,rise=.34,fall=.55){
   return smooth(q/rise)*smooth((d-q)/fall);
  }
  function breathe(q,m) {
   const p=neutral(), u=q*m.v, d=drift(u,3.7,1), rate=.215;
   const cyclic=Math.sin(TAU*(u*rate+.18*d));
   const phase=(cyclic+1)/2, a=m.a*(1+.32*drift(u,5.3,2));
   p.y=-3.1*a*phase+.72*drift(u,3.1,3);
   p.r=a*(1.65*drift(u,3.9,4)+.7*cyclic);
   p.sx=1+.030*a*phase; p.sy=1+.037*a*phase;
   p.gx=a*1.3*drift(u,2.5,5); p.gy=.6*drift(u,4.3,6);
   const pos=u%4.8, h=4.8*Math.floor(u/4.8);
   const blink=blinkAt(pos-(.55+3.2*rand(Math.floor(h),9)));
   const fade=gate(pos,4.8,.3,.3);
   p.lh=p.rh=lerp(1,blink,fade);
   return p;
  }
  // Impulso discreto: anticipación y tren de rebotes con decaimiento exponencial.
  function elastic(age,a) {
   let p=neutral();
   if(age<0||age>=1.28)return p;
   if(age<.18){
     const pre=Math.sin(Math.PI*age/.18);
     p.y=2.1*a*pre; p.sx=1+.060*a*pre;p.sy=1-.073*a*pre;
     return p;
   }
   const x=age-.18, w=Math.exp(-4.7*x)*Math.sin(17.7*x)*smooth(x/.049)*smooth((1.10-x)/.21)*a;
   p.y=-9*w;p.r=6*w; p.sx=1-.11*w;p.sy=1+.14*w;
   p.fr=4*w;p.br=-7*w;p.by=2.5*w;p.lh=p.rh=1+.19*w;
   return p;
  }
  function coordinate(q,m){
   const p=breathe(q,m); const u=q*m.v;
   const lag=.25+.13*drift(u,5,13);
   const a=(.73+.21*drift(u,3.4,14))*m.a;
   const angle=TAU*(u/2.9+.08*drift(u,4.2,15));
   const f=Math.sin(angle), b=Math.sin(angle-TAU*lag/2.9);
   const balance=(1+drift(u,5.4,16))/2;
   p.fr=5*a*f; p.br=7*a*lerp(b,-b,balance);
   p.fx=2.4*a*f;p.bx=-3.1*a*b;p.fy=-2.4*a*f;p.by=1.8*a*b;
   p.fsx=1+.071*a*f;p.fsy=1-.066*a*f;p.bsx=1+.082*a*b;p.bsy=1-.072*a*b;
   return p;
  }
  function layer(a,b){
   const z=neutral();
   for(const k in z) z[k]=a[k]+b[k]-z[k];
   z.lh=clamp(z.lh,.044,1.55);z.rh=clamp(z.rh,.044,1.55);
   return z;
  }
  function expression2(name,q,d=2.8,st=1) {
   const z=neutral();
   if(name==='elastic')return elastic(q,st);
   let amt=gate(q,d,.35,name==='tired'?.75:.55)*st;
   if(name==='surprise')amt*=smooth((1.65-q)/.55);
   const p=mix(z,{...z,...face2[name]},amt);
   if(name==='tired' && q>1.1 && q<1.7){
     const close=Math.sin(Math.PI*(q-1.1)/.6);
     p.lh=Math.max(.044,p.lh-.36*close);p.rh=Math.max(.044,p.rh-.36*close);
   }
   return p;
  }
  // Agenda sembrada y cacheada: no se recorren todos los eventos de una sesión en cada cuadro.
  const agenda2=new Map();
  function autonomic(q,m,p){
   const cacheKey=seed+':'+m.gap.join(',')+':'+m.pool.join(',');
   if(!agenda2.has(cacheKey)){
     if(agenda2.size>20)agenda2.clear();
     agenda2.set(cacheKey,[]);
   }
   const events=agenda2.get(cacheKey);
   let last=events.at(-1), end=last?last.position+last.duration:0;
   while(end<=q){
     const i=events.length, duration=lerp(m.gap[0],m.gap[1],rand(i,32));
     const options=m.pool.filter(s=>s!==last?.name);
     const name=options[Math.floor(rand(i,33)*options.length)];
     last={position:end,duration,name,i};
     events.push(last);end+=duration;
   }
   let lo=0,hi=events.length;
   while(lo<hi){
     const j=(lo+hi)>>1;
     if(events[j].position<=q-4)lo=j+1;else hi=j;
   }
   for(let j=lo;j<events.length&&events[j].position<=q;j++){
     const s=events[j], offset=q-s.position-(.28+.5*rand(s.i,34));
     const len=1.38+1.25*rand(s.i,35), gain=.67+.25*rand(s.i,36);
     if(offset>0&&offset<len)p=layer(p,expression2(s.name,offset,len,gain));
   }
   return p;
  }
  // Escala de minutos: fases superpuestas con ventanas variables, no un bucle corto.
  const phasesR=[['Explora','curious',20],['Contrasta','focus',32],['Toma perspectiva','doubt',23],['Vuelve a enfocar','attentive',28],['Descanso breve','tired',17],['Revisa','satisfied',36]];
  const phasesW=[['Se prepara','attentive',17],['Avanza','focus',33],['Comprueba','doubt',21],['Retoma','attentive',28],['Descanso breve','tired',16],['Cierra un paso','satisfied',34]];
  function waitPhase(q,working) {
   const list=working?phasesW:phasesR;
   let start=0,i=0;
   while(true){
     const entry=list[i%list.length], duration=entry[2]*(.76+.48*rand(i,working?43:41));
     if(q<start+duration)return {entry,i,offset:q-start,duration};
     start+=duration;i++;
   }
  }
  function organic(id2,q,key) {
   const m=moods[key], state=breathe(q,m);
   if(id2==='auto')return autonomic(q,m,coordinate(q,m));
   if(id2==='spontaneous')return state;
   if(id2==='coordinated')return coordinate(q,m);
   if(id2==='spring')return layer(state,elastic(q%3.15,m.a));
   if(id2==='waitResearch'||id2==='waitWork'){
     const working=id2==='waitWork', w=waitPhase(q,working);
     const emphasis=gate(w.offset,w.duration,2.3,2.3);
     const p=working?mix(state,coordinate(q,m),.55*emphasis):state;
     const n=autonomic(q,{...m,gap:[6,10]},p);
     return layer(n,mix(neutral(),{...neutral(),...face2[w.entry[1]]},.47*emphasis));
   }
   if(id2==='touch'){
     const p=layer(state,elastic(q-finger.at,.8));
     p.gx=3.8*clamp(follow.x,-1,1);p.gy=2.55*clamp(follow.y,-1,1);
     p.x+=4.7*follow.x;p.y+=3.4*follow.y;p.r+=5.6*follow.x;
     p.br-=3.3*follow.x;
     return p;
   }
   return layer(state,expression2(id2,q%2.8,2.8,1));
  }
  function moodWeights(q){
   const a=smooth((q-moodChanged)/.65);
   if(a===1)return {[moodKey]:1};
   const w=Object.fromEntries(Object.entries(moodFrom).map(([k,v])=>[k,v*(1-a)]));
   w[moodKey]=(w[moodKey]||0)+a;
   return w;
  }
  function followStep(dt){
   // Paso pequeño y amortiguación crítica aproximada; el blanco vuelve a (0,0) al soltar.
   const stiffness=105,damping=19;
   for(let left=dt;left>1e-8;){
     const h=Math.min(left,.008);left-=h;
     for(const k of ['x','y']){
       const v='v'+k, target=finger.on?finger[k]:0;
       follow[v]+=((target-follow[k])*stiffness-follow[v]*damping)*h;
       follow[k]+=follow[v]*h;
     }
   }
  }

  function sample(k, q){
    if(!Number.isFinite(q)||q<0)throw new RangeError('Tiempo legado inválido.');
    if(!Object.hasOwn(extra,k)){if(!Object.hasOwn(MODES,k))throw new RangeError('Modo legado desconocido.');return poseV1(k,q);}
    let combined=null,total=0;
    for(const [key,w] of Object.entries(moodWeights(q))) if(w>0){
      const p=organic(k,q,key);
      combined=combined?mix(combined,p,w/(total+w)):p;total+=w;
    }
    return combined;
  }
  const snapshot=()=>({mode,time,mood:moodKey,seed});
  return Object.freeze({
    sample, getState:snapshot, getPose:()=>sample(mode,time),
    setMode(k){
      if(!Object.hasOwn(MODES,k)&&!Object.hasOwn(extra,k))throw new RangeError('Modo legado desconocido.');
      if(k!==mode){finger={on:false,down:false,pid:null,x:0,y:0,at:-999};follow={x:0,y:0,vx:0,vy:0};}
      mode=k;time=0;moodChanged=-999;finger.at=-999;return snapshot();
    },
    setMood(key){if(!Object.hasOwn(moods,key))throw new RangeError('Personalidad desconocida.');
      moodFrom=moodWeights(time);moodKey=key;moodChanged=time;return snapshot();
    },
    setSeed(value){if(!Number.isInteger(value)||value<0||value>0xffffffff)throw new RangeError('Semilla inválida.');
      seed=value>>>0;return snapshot();
    },
    advance(dt){if(!Number.isFinite(dt)||dt<0||dt>.25)throw new RangeError('dt fuera de rango.');
      if(mode==='touch')followStep(dt);time+=dt;const p=sample(mode,time);render({...p},snapshot());return p;
    },
    interact(x,y,tap=false){if(!Number.isFinite(x)||!Number.isFinite(y))throw new TypeError('Toque inválido.');
      finger.x=clamp(x,-1,1);finger.y=clamp(y,-1,1);finger.on=true;if(tap)finger.at=time;
    },
    release(){finger.on=false;}
  });
}


// ===== index.mjs =====
// Punto de entrada ESM sin DOM. Para file://, usar el paquete clásico de dist/.
function readonlyRegistry(o){
  if(o!==null && typeof o==='object' && !Object.isFrozen(o)){
    for(const v of Object.values(o))readonlyRegistry(v);
    Object.freeze(o);
  }
  return o;
}
for(const data of [FR,SCORE,SIGNALS,THEMES,FIELDS,KEYS,MODES,extra])readonlyRegistry(data);
const legacyModes=readonlyRegistry({...MODES,...extra});
const version='3.0.0';
const publicKeyPose=(name,t)=>{
  if(!Object.hasOwn(SCORE,name)||typeof t!=='number'||!Number.isFinite(t))throw new TypeError('Partitura o tiempo no válidos.');
  return {...keyPose(name,t)};
};
const NubecitaCore=Object.freeze({
  version,createEngine,createLegacyEngine,poseV1,legacyModes,FR,SCORE,SIGNALS,THEMES,FIELDS,KEYS,
  keyPose:publicKeyPose,neutral,keyOf,baseProfile,signals:SIGNALS,themes:THEMES,fields:FIELDS
});
Object.defineProperty(globalThis,'NubecitaCore',{value:NubecitaCore,enumerable:true});
})(globalThis);

