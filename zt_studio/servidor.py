"""Servidor local ZT LIVING STUDIO. Solo escucha en loopback."""
import json, os, re, shutil, subprocess, threading, uuid
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs

APP=Path(__file__).resolve().parent
WORKSPACE=APP.parents[1]
ENGINE=Path(os.environ.get("ZT_BLENDER",str(WORKSPACE/"zt-studio-install"/"blender"))).resolve()
PROJECTS=Path(os.environ.get("ZT_PROJECTS",str(Path.home()/".zt-living-studio"/"proyectos"))).resolve()
PROJECTS.mkdir(parents=True,exist_ok=True)
SLOT=threading.Semaphore(1)
JOBS={}
LOCK=threading.Lock()
MAX=20*1024*1024

def run_job(j,folder,mode):
    with SLOT:
        with LOCK:JOBS[j]="procesando"
        try:
            with (folder/"motor.log").open("w") as log:
                subprocess.run([str(ENGINE),"-b","-t","4","--factory-startup","--disable-autoexec",
                    "--python-exit-code","1","--python",str(APP/"convertir.py"),"--",
                    str(folder/"entrada.png"),str(folder),mode],stdout=log,stderr=subprocess.STDOUT,
                    timeout=300,check=True,cwd=folder)
            if not (folder/"personaje.glb").is_file():raise RuntimeError("Falta GLB")
            state="listo"
        except Exception:state="error"
        with LOCK:JOBS[j]=state

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def trusted(self):
        host=self.headers.get("Host","")
        if not re.fullmatch(r"(localhost|127\.0\.0\.1)(:\d+)?",host):return False
        origin=self.headers.get("Origin")
        return not origin or origin=="http://"+host
    def send(self,status,data,ctype):
        self.send_response(status)
        self.send_header("Content-Type",ctype)
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)
    def reply(self,status,obj):
        self.send(status,json.dumps(obj).encode(),"application/json; charset=utf-8")
    def do_GET(self):
        if not self.trusted():return self.reply(403,{"error":"Acceso local únicamente."})
        path=urlsplit(self.path).path
        static={"/":("index.html","text/html; charset=utf-8"),"/app.js":("app.js","text/javascript"),
                "/visor.js":("visor.js","text/javascript"),"/nubecita.js":("nubecita.js","text/javascript"),
                "/estilo.css":("estilo.css","text/css"),"/demo.png":("demo.png","image/png")}
        if path in static:
            name,typ=static[path];return self.send(200,(APP/name).read_bytes(),typ)
        if path=="/api/estado":return self.reply(200,{"motor":ENGINE.is_file() and os.access(ENGINE,os.X_OK)})
        if path=="/api/proyectos":
            items=[{"id":f.name,"fecha":f.stat().st_mtime} for f in PROJECTS.iterdir()
                   if f.is_dir() and re.fullmatch(r"[a-f0-9]{32}",f.name) and (f/"resultado.json").is_file()]
            return self.reply(200,sorted(items,key=lambda x:x["fecha"],reverse=True))
        m=re.fullmatch(r"/api/proyectos/([a-f0-9]{32})(?:/(malla|glb|blend|imagen|resultado))?",path)
        if m:
            folder=PROJECTS/m[1]
            if not folder.is_dir():return self.reply(404,{"error":"Proyecto no encontrado."})
            if not m[2]:
                with LOCK:state=JOBS.get(m[1],"listo" if (folder/"resultado.json").exists() else "error")
                return self.reply(200,{"estado":state})
            names={"malla":("malla.json","application/json"),"glb":("personaje.glb","model/gltf-binary"),
                   "blend":("personaje.blend","application/octet-stream"),"imagen":("entrada.png","image/png"),
                   "resultado":("resultado.json","application/json")}
            name,typ=names[m[2]]
            if (folder/name).is_file():return self.send(200,(folder/name).read_bytes(),typ)
        return self.reply(404,{"error":"Ruta desconocida."})
    def do_POST(self):
        if not self.trusted() or not self.headers.get("Origin"):return self.reply(403,{"error":"Solicitud no autorizada."})
        url=urlsplit(self.path)
        if url.path!="/api/proyectos":return self.reply(404,{"error":"Ruta desconocida."})
        mode=parse_qs(url.query).get("modo",["auto"])[0]
        if mode not in ("auto","fondo","alfa"):return self.reply(400,{"error":"Modo inválido."})
        try:size=int(self.headers.get("Content-Length","0"))
        except ValueError:size=0
        if not 8<size<=MAX:return self.reply(400,{"error":"El PNG debe pesar hasta 20 MB."})
        data=self.rfile.read(size)
        if len(data)!=size or not data.startswith(b"\x89PNG\r\n\x1a\n"):
            return self.reply(400,{"error":"Se requiere un PNG válido."})
        if not ENGINE.is_file():return self.reply(503,{"error":"Motor local no encontrado. Configura ZT_BLENDER."})
        j=uuid.uuid4().hex;folder=PROJECTS/j;folder.mkdir()
        (folder/"entrada.png").write_bytes(data)
        (folder/"orden.json").write_text(json.dumps({"modo":mode,"motor":str(ENGINE)}))
        with LOCK:JOBS[j]="en cola"
        threading.Thread(target=run_job,args=(j,folder,mode),daemon=True).start()
        return self.reply(202,{"id":j})

if __name__=="__main__":
    port=int(os.environ.get("ZT_PORT","8765"))
    print(f"ZT LIVING STUDIO local http://127.0.0.1:{port}",flush=True)
    ThreadingHTTPServer(("127.0.0.1",port),Handler).serve_forever()
