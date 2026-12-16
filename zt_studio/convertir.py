"""Conversión local de siluetas 2D a sólidos texturizados. Ejecutar en Blender."""
import bpy, numpy as np, sys, json, math
from pathlib import Path
from collections import deque

src, out, mode = sys.argv[sys.argv.index("--")+1:]
out=Path(out)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
image=bpy.data.images.load(src,check_existing=False)
w,h=image.size
if not w or not h or w*h>40_000_000:
    raise ValueError("Imagen vacía o mayor de 40 megapíxeles.")
pixels=np.empty(w*h*4,dtype=np.float32)
image.pixels.foreach_get(pixels)
pixels=pixels.reshape(h,w,4)
# Muestreo con borde exterior transparente, conservando la proporción.
nx=max(12,round(128*w/max(w,h)))
ny=max(12,round(128*h/max(w,h)))
xs=np.linspace(-1,nx+1,nx+3)
ys=np.linspace(-1,ny+1,ny+3)
u,v=np.meshgrid(xs/nx,ys/ny)
ix=np.clip(np.rint(u*(w-1)).astype(int),0,w-1)
iy=np.clip(np.rint(v*(h-1)).astype(int),0,h-1)
sample=pixels[iy,ix]
alpha=sample[:,:,3].copy()
outside=(u<0)|(u>1)|(v<0)|(v>1)
if mode=="fondo" or (mode=="auto" and float(np.min(alpha[~outside]))>.98):
    rgb=sample[:,:,:3]
    corners=np.array([rgb[1,1],rgb[1,-2],rgb[-2,1],rgb[-2,-2]])
    bg=np.median(corners,axis=0)
    similar=np.linalg.norm(rgb-bg,axis=2)<.16
    seen=outside.copy()
    q=deque(map(tuple,np.argwhere(outside)))
    while q:
        y,x=q.popleft()
        for yy,xx in ((y-1,x),(y+1,x),(y,x-1),(y,x+1)):
            if 0<=yy<seen.shape[0] and 0<=xx<seen.shape[1] and not seen[yy,xx] and similar[yy,xx]:
                seen[yy,xx]=True;q.append((yy,xx))
    alpha=np.where(seen,0.,1.)
alpha[outside]=0
if not np.any(alpha>.5):
    raise ValueError("No se detectó una silueta. Prueba con una imagen transparente.")
# Distancia aproximada al borde para redondear el volumen.
inside=alpha>.5
dist=np.zeros_like(alpha)
eroded=inside.copy()
for i in range(1,17):
    dist[eroded]=i
    pad=np.pad(eroded,1)
    eroded=eroded & pad[:-2,1:-1] & pad[2:,1:-1] & pad[1:-1,:-2] & pad[1:-1,2:]
dist=np.maximum(0,dist-.5)
# Recorte de cada triángulo por el nivel alfa 0,5.
verts2=[]; lookup={}; tris=[]
def vertex(x,y,d):
    key=(round(float(x),6),round(float(y),6))
    if key not in lookup:
        lookup[key]=len(verts2);verts2.append((key[0],key[1],float(d)))
    return lookup[key]
def clip(points):
    result=[]
    for a,b in zip(points,points[1:]+points[:1]):
        if a[2]>=.5: result.append(a)
        if (a[2]>=.5)!=(b[2]>=.5):
            t=(.5-a[2])/(b[2]-a[2])
            result.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.5,0.))
    if len(result)<3:return
    ids=[vertex(p[0],p[1],p[3]) for p in result]
    for j in range(1,len(ids)-1):
        if len({ids[0],ids[j],ids[j+1]})==3:tris.append((ids[0],ids[j],ids[j+1]))
for y in range(alpha.shape[0]-1):
    for x in range(alpha.shape[1]-1):
        def pt(xx,yy):return (u[yy,xx],v[yy,xx],alpha[yy,xx],dist[yy,xx])
        a,b,c,d=pt(x,y),pt(x+1,y),pt(x+1,y+1),pt(x,y+1)
        clip([a,b,c]);clip([a,c,d])
if not tris:raise ValueError("Silueta insuficiente.")
edges={}
for tri in tris:
    for a,b in zip(tri,tri[1:]+tri[:1]):
        k=tuple(sorted((a,b)))
        if k in edges:edges[k]=None
        else:edges[k]=(a,b)
boundary=[e for e in edges.values() if e is not None]
n=len(verts2); scale=2/max(w,h)
def coord(x,y,d,sign):
    t=min(1,max(0,d/10))
    depth=.018+.16*math.sqrt(max(0,1-(1-t)**2))
    return ((x-.5)*w*scale,-sign*depth,(y-.5)*h*scale)
verts=[coord(x,y,d,sign) for sign in (1,-1) for x,y,d in verts2]
faces=tris+[tuple(i+n for i in reversed(f)) for f in tris]+[(a,a+n,b+n,b) for a,b in boundary]
mesh=bpy.data.meshes.new("ZT Silueta");mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new("ZT Personaje",mesh);bpy.context.collection.objects.link(obj)
mat=bpy.data.materials.new("ZT Imagen");mat.use_nodes=True
bs=mat.node_tree.nodes.get("Principled BSDF");bs.inputs["Roughness"].default_value=.36
tex=mat.node_tree.nodes.new("ShaderNodeTexImage");tex.image=image
mat.node_tree.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
rim=bpy.data.materials.new("ZT Bordes");rim.diffuse_color=(.19,.115,.055,1);rim.use_nodes=True
rim.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.19,.115,.055,1)
obj.data.materials.append(mat);obj.data.materials.append(rim)
uv=mesh.uv_layers.new(name="Imagen")
for p in mesh.polygons:
    p.use_smooth=True
    p.material_index=0 if p.index<2*len(tris) else 1
    for li in p.loop_indices:
        vi=mesh.loops[li].vertex_index % n
        uv.data[li].uv=verts2[vi][:2]
root=bpy.data.objects.new("ZT Movimiento",None);bpy.context.collection.objects.link(root);obj.parent=root
# Animación de flotación y giro exportable.
for frame in range(1,98,4):
    t=(frame-1)/96*2*math.pi
    root.location=(.08*math.sin(t),0,.09*math.sin(2*t))
    root.rotation_euler=(0,.09*math.sin(t),.38*math.sin(t))
    root.scale=(1+.025*math.sin(2*t),1,1-.025*math.sin(2*t))
    for prop in ("location","rotation_euler","scale"):root.keyframe_insert(data_path=prop,frame=frame)
bpy.context.scene.frame_end=97;bpy.context.scene.frame_set(1)
bpy.ops.object.select_all(action="DESELECT");obj.select_set(True);bpy.context.view_layer.objects.active=obj
image.pack()
bpy.ops.wm.save_as_mainfile(filepath=str(out/"personaje.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"personaje.glb"),export_format="GLB",export_animations=True)
# Geometría de visualización, en ejes glTF.
mesh.calc_loop_triangles()
positions=[];normals=[];uvs=[];materials=[]
for tri in mesh.loop_triangles:
    for li in tri.loops:
        vtx=mesh.vertices[mesh.loops[li].vertex_index]
        x,y,z=vtx.co; positions.extend((x,z,-y))
        x,y,z=vtx.normal; normals.extend((x,z,-y))
        u,v=uv.data[li].uv;uvs.extend((u,1-v))
    materials.append(mesh.polygons[tri.polygon_index].material_index)
(out/"malla.json").write_text(json.dumps({"p":positions,"n":normals,"uv":uvs,"m":materials},separators=(",",":")))
(out/"resultado.json").write_text(json.dumps({"vertices":len(verts),"triangulos":len(mesh.loop_triangles),"motor":bpy.app.version_string,"modo":mode}))
