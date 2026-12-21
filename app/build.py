"""Arma app/dist/index.html (un solo archivo con fuentes, imágenes, CSS y JS) y lo copia a apps-script/Index.html.
Uso: python3 app/build.py   (desde la raíz del repo o desde app/)"""
import base64, glob, os, re, json
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
def leer(p): return open(p, encoding="utf-8").read()
cfg = json.load(open(os.path.join(AQUI, "config.json")))
faces = [("Limelight","limelight-latin-400-normal.woff2",400), ("Poiret One","poiret-one-latin-400-normal.woff2",400),
         ("Nunito","nunito-latin-400-normal.woff2",400), ("Nunito","nunito-latin-700-normal.woff2",700), ("Nunito","nunito-latin-800-normal.woff2",800)]
fuentes = "".join('@font-face{font-family:"%s";font-style:normal;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2")}\n'
                  % (n, w, base64.b64encode(open(os.path.join(RAIZ, "fonts", p), "rb").read()).decode()) for n, p, w in faces)
css = "\n".join(leer(p) for p in sorted(glob.glob(os.path.join(AQUI, "src", "css", "*.css"))))
js = "\n".join(leer(p) for p in sorted(glob.glob(os.path.join(AQUI, "src", "js", "*.js"))))
s = leer(os.path.join(AQUI, "src", "index.html")).replace("%%FONTS%%", fuentes).replace("%%CSS%%", css).replace("%%JS%%", js)
s = s.replace("%%API%%", cfg["api"])
cache = {}
def img(m):
    n = m.group(1)
    if n not in cache: cache[n] = "data:image/webp;base64," + base64.b64encode(open(os.path.join(RAIZ, "img", n + ".webp"), "rb").read()).decode()
    return cache[n]
s = re.sub(r"%%IMG:(\w+)%%", img, s)
assert "%%" not in s, "Quedó un marcador sin reemplazar"
os.makedirs(os.path.join(AQUI, "dist"), exist_ok=True)
for destino in (os.path.join(AQUI, "dist", "index.html"), os.path.join(AQUI, "apps-script", "Index.html")):
    open(destino, "w", encoding="utf-8").write(s)
print(len(s)//1024, "KB")
