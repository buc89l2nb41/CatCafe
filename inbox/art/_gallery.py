from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
ROOT=os.path.dirname(os.path.abspath(__file__))
def pngs():
    out=[]
    for dp, ds, fs in os.walk(ROOT):
        ds[:]=[d for d in ds if not d.startswith(".") and not d.startswith("_")]
        for f in sorted(fs):
            if f.lower().endswith(".png") and not f.startswith("_"):
                out.append(os.path.relpath(os.path.join(dp,f), ROOT).replace("\\","/"))
    return out
PAGE="""<!doctype html><meta charset=utf-8><title>골목 고양이 찻집 그림</title><style>body{margin:0;background:#2a2420;color:#fffaf2;font:15px sans-serif}h1,h2{padding:12px 16px;margin:0}h2{background:#3a322c}.grid{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.card{width:220px}.card img{width:220px;height:180px;object-fit:contain;background:repeating-conic-gradient(#d9d3cc 0 25%,#fff 0 50%) 0 0/20px 20px;border-radius:8px}.card p{margin:4px 0 0;font-size:12px;word-break:break-all}</style><h1>그림 확인</h1><p style=padding:0\ 16px>바둑판은 투명 배경입니다. 새로고침하면 방금 저장한 그림이 더 보입니다.</p>"""
class H(BaseHTTPRequestHandler):
    def do_GET(self):
        path=self.path.split("?")[0]
        if path in ("/","/index.html"):
            parts={}
            for rel in pngs():
                g=rel.split("/")[0] if "/" in rel else ""
                parts.setdefault(g,[]).append(rel)
            body=[PAGE]
            for g in sorted(parts):
                body.append("<h2>"+g+" ("+str(len(parts[g]))+")</h2><div class=grid>")
                for rel in parts[g]:
                    body.append("<div class=card><img src=/"+rel+"><p>"+rel+"</p></div>")
                body.append("</div>")
            data="".join(body).encode("utf-8")
            self.send_response(200); self.send_header("Content-Type","text/html; charset=utf-8"); self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        rel=path.lstrip("/").replace("/",os.sep)
        fp=os.path.normpath(os.path.join(ROOT, rel))
        if not fp.startswith(ROOT) or not os.path.isfile(fp):
            self.send_error(404); return
        data=open(fp,"rb").read()
        self.send_response(200); self.send_header("Content-Type","image/png"); self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data)
    def log_message(self, fmt, *args): pass
print("http://localhost:8787", flush=True)
ThreadingHTTPServer(("127.0.0.1",8787), H).serve_forever()
