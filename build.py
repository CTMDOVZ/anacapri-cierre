import base64, re, os
F="fonts/"
faces=[("Limelight","limelight-latin-400-normal.woff2",400),
       ("Poiret One","poiret-one-latin-400-normal.woff2",400),
       ("Nunito","nunito-latin-400-normal.woff2",400),
       ("Nunito","nunito-latin-700-normal.woff2",700),
       ("Nunito","nunito-latin-800-normal.woff2",800)]
css="".join('@font-face{font-family:"%s";font-style:normal;font-weight:%d;font-display:swap;src:url(data:font/woff2;base64,%s) format("woff2")}\n'%(n,w,base64.b64encode(open(F+p,"rb").read()).decode()) for n,p,w in faces)
s=open("src.html").read().replace("%%FONTS%%",css)
def img(m): return "data:image/webp;base64,"+base64.b64encode(open("img/%s.webp"%m.group(1),"rb").read()).decode()
s=re.sub(r"%%IMG:(\w+)%%",img,s)
assert "%%" not in s
open("index.html","w").write(s)
print(os.path.getsize("index.html")//1024,"KB")
