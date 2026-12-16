/* Visor local de sólidos ZT. WebGL 2 y alternativa Canvas. */
(function(G){
'use strict';
function create(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
 let ctx=null,mesh=null,img=null,resource=null,lastCPU=0;
 if(!gl)ctx=canvas.getContext('2d');
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
 }
 let prog;
 if(gl){
  prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`#version 300 es
  in vec3 p;in vec3 n;in vec2 uv;in float mat;
  uniform vec3 ang;uniform vec3 scale;uniform vec3 offset;uniform float aspect;uniform float dist;
  out vec3 N;out vec2 U;out float M;
  vec3 rot(vec3 v){float a=ang.x,b=ang.y,c=ang.z;
   v=vec3(v.x,cos(a)*v.y-sin(a)*v.z,sin(a)*v.y+cos(a)*v.z);
   v=vec3(cos(b)*v.x+sin(b)*v.z,v.y,-sin(b)*v.x+cos(b)*v.z);
   return vec3(cos(c)*v.x-sin(c)*v.y,sin(c)*v.x+cos(c)*v.y,v.z);}
  void main(){vec3 v=rot(p*scale)+offset;N=rot(n);U=uv;M=mat;
   float z=dist-v.z;gl_Position=vec4(v.x*2.35/aspect,v.y*2.35,z*.99-.2,z);}`));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;in vec3 N;in vec2 U;in float M;uniform sampler2D image;out vec4 color;
  void main(){vec3 n=normalize(N),l=normalize(vec3(-.5,.8,1.2));
   vec3 base=M<.5?texture(image,clamp(U,0.,1.)).rgb:vec3(.46,.32,.16);
   float d=max(dot(n,l),0.);float s=pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),24.);
   color=vec4(base*(.32+.70*d)+vec3(.24)*s,1.);}`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 }
 function set(data,image){
  mesh=data;img=image;
  if(gl){
   if(resource){gl.deleteVertexArray(resource.vao);resource.bufs.forEach(b=>gl.deleteBuffer(b));gl.deleteTexture(resource.tex);}
   const vao=gl.createVertexArray(),bufs=[];gl.bindVertexArray(vao);gl.useProgram(prog);
   const mats=new Float32Array(data.m.length*3);data.m.forEach((m,i)=>mats.fill(m,i*3,i*3+3));
   for(const [name,arr,size] of [['p',data.p,3],['n',data.n,3],['uv',data.uv,2],['mat',mats,1]]){
    const b=gl.createBuffer();bufs.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);
   }
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   resource={vao,bufs,tex};
  }else{
   const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.drawImage(image,0,0,128,128);
   resource={colors:g.getImageData(0,0,128,128).data};
  }
 }
 function draw({yaw=0,pitch=0,zoom=1,pose={}}={}){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const ang=[pitch,yaw,(pose.r||0)*Math.PI/180],sc=[pose.sx||1,pose.sy||1,1],off=[(pose.x||0)*.008,-(pose.y||0)*.008,0];
  const dist=Math.max(3.1,2.8/(w/h))/zoom;
  if(gl){
   gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   if(!mesh)return;
   gl.enable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(resource.vao);gl.bindTexture(gl.TEXTURE_2D,resource.tex);
   const loc=n=>gl.getUniformLocation(prog,n);
   gl.uniform3fv(loc('ang'),ang);gl.uniform3fv(loc('scale'),sc);gl.uniform3fv(loc('offset'),off);
   gl.uniform1f(loc('aspect'),w/h);gl.uniform1f(loc('dist'),dist);gl.drawArrays(gl.TRIANGLES,0,mesh.p.length/3);
  }else if(ctx){
   if(performance.now()-lastCPU<85)return;lastCPU=performance.now();ctx.clearRect(0,0,w,h);if(!mesh)return;
   const [a,b,c]=ang,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),ss=Math.sin(c);
   function rot(x,y,z){let Y=ca*y-sa*z,Z=sa*y+ca*z,X=cb*x+sb*Z;Z=-sb*x+cb*Z;return [cc*X-ss*Y,ss*X+cc*Y,Z];}
   const pts=[],tris=[];
   for(let i=0;i<mesh.p.length;i+=3){
    const v=rot(mesh.p[i]*sc[0],mesh.p[i+1]*sc[1],mesh.p[i+2]),z=dist-v[2];
    pts.push([w/2+(v[0]+off[0])*2.35/z*h/2,h/2-(v[1]+off[1])*2.35/z*h/2,v[2]]);
   }
   for(let i=0;i<pts.length;i+=3)tris.push([i,(pts[i][2]+pts[i+1][2]+pts[i+2][2])/3]);
   tris.sort((a,b)=>a[1]-b[1]);
   for(const [i] of tris){
    let u=0,v=0;for(let j=0;j<3;j++){u+=mesh.uv[(i+j)*2]/3;v+=mesh.uv[(i+j)*2+1]/3;}
    const k=(Math.min(127,Math.max(0,Math.floor(v*128)))*128+Math.min(127,Math.max(0,Math.floor(u*128))))*4;
    const col=resource.colors;ctx.fillStyle=mesh.m[i/3]?'#785531':`rgb(${col[k]},${col[k+1]},${col[k+2]})`;
    ctx.beginPath();ctx.moveTo(...pts[i].slice(0,2));ctx.lineTo(...pts[i+1].slice(0,2));ctx.lineTo(...pts[i+2].slice(0,2));ctx.closePath();ctx.fill();
   }
  }
 }
 return {set,draw,hardware:!!gl};
}
G.ZTStudioViewer={create};
})(globalThis);
