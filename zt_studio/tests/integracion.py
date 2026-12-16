"""Prueba real de API y motor. ZT_BLENDER debe apuntar al ejecutable instalado."""
import json, os, socket, struct, subprocess, sys, tempfile, time, urllib.request, urllib.error
from pathlib import Path
APP=Path(__file__).resolve().parents[1]
def main():
    with tempfile.TemporaryDirectory() as tmp:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
        env={**os.environ,"ZT_PORT":str(port),"ZT_PROJECTS":tmp}
        proc=subprocess.Popen([sys.executable,str(APP/"servidor.py")],env=env,stdout=subprocess.DEVNULL)
        base=f"http://127.0.0.1:{port}"
        def get(path):
            return urllib.request.urlopen(base+path,timeout=15).read()
        try:
            for _ in range(100):
                try:get("/api/estado");break
                except OSError:time.sleep(.1)
            assert json.loads(get("/api/estado"))["motor"]
            req=urllib.request.Request(base+"/api/proyectos?modo=auto",data=(APP/"demo.png").read_bytes(),
                headers={"Origin":base,"Content-Type":"image/png"})
            job=json.load(urllib.request.urlopen(req))["id"]
            for _ in range(300):
                state=json.loads(get("/api/proyectos/"+job))["estado"]
                if state not in ("en cola","procesando"):break
                time.sleep(1)
            assert state=="listo", (Path(tmp)/job/"motor.log").read_text()
            glb=get("/api/proyectos/"+job+"/glb")
            assert glb[:4]==b"glTF" and struct.unpack_from("<I",glb,8)[0]==len(glb)
            length=struct.unpack_from("<I",glb,12)[0]
            doc=json.loads(glb[20:20+length])
            assert doc.get("animations") and doc.get("images") and doc.get("meshes")
            mesh=json.loads(get("/api/proyectos/"+job+"/malla"))
            assert len(mesh["p"])==len(mesh["m"])*9
            assert get("/api/proyectos/"+job+"/blend")
            assert json.loads(get("/api/proyectos"))[0]["id"]==job
            bad=urllib.request.Request(base+"/api/proyectos",data=b"bad",headers={"Origin":"https://example.org"})
            try:urllib.request.urlopen(bad);raise AssertionError("Origen aceptado")
            except urllib.error.HTTPError as e:assert e.code==403
            print("OK: conversión, animación, textura, malla, archivos, listado y origen local.")
        finally:
            proc.terminate();proc.wait(timeout=10)
if __name__=="__main__":main()
