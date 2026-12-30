"""Prepara filas para la hoja Usuarios con una contraseña temporal por persona.
Uso: python3 app/herramientas/crear_usuarios.py personas.csv
personas.csv: Usuario,Nombre,Rol,Contrato,Tienda   (Rol: Colaborador/Encargado/Jefe de tienda/Gerente/Dueño · Contrato: Full/Part; el dueño va sin contrato ni tienda)
Escribe:
  - app/herramientas/usuarios_filas.local.json  -> filas para pegar en la hoja Usuarios
  - app/herramientas/claves_temporales.local.txt -> usuario y clave temporal de cada uno (NO se sube a git)"""
import csv, hashlib, json, os, secrets, sys, datetime
AQUI = os.path.dirname(os.path.abspath(__file__))
PALABRAS = ["gelato","cono","vespa","limon","fresa","coco","lucuma","pistacho","cafe","menta","oreo","mango"]
filas, claves = [], []
ahora = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    usuario = r["Usuario"].strip().lower()
    clave = secrets.choice(PALABRAS) + str(secrets.randbelow(900) + 100)
    sal = secrets.token_hex(8)
    contrato = r["Contrato"].strip().capitalize()
    horas = 48 if contrato == "Full" else 24 if contrato else ""
    filas.append([usuario, r["Nombre"].strip(), r["Rol"].strip() or "Colaborador", contrato, horas, r["Tienda"].strip(),
                  True, True, sal, hashlib.sha256((sal + clave).encode()).hexdigest(), ahora, ""])
    claves.append(f"{usuario}\t{clave}\t{r['Nombre'].strip()}")
json.dump(filas, open(os.path.join(AQUI, "usuarios_filas.local.json"), "w"), ensure_ascii=False)
open(os.path.join(AQUI, "claves_temporales.local.txt"), "w").write("usuario\tclave temporal\tnombre\n" + "\n".join(claves) + "\n")
print(len(filas), "usuarios listos")
