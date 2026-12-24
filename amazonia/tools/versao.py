"""Troca a versão nos três manifests: python3 tools/versao.py 0.2.0 (o VERSAO de scripts/config.ts muda junto)."""
import json, re, sys, os
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
v = [int(x) for x in sys.argv[1].split(".")]
for p in ("BP/manifest.json", "RP/manifest.json", "TERRENO/manifest.json"):
    p = os.path.join(RAIZ, p)
    d = json.load(open(p, encoding="utf8"))
    d["header"]["version"] = v
    for m in d.get("modules", []):
        m["version"] = v
    for dep in d.get("dependencies", []):
        if "uuid" in dep:
            dep["version"] = v
    t = json.dumps(d, ensure_ascii=False, indent=2)
    t = re.sub(r"\[\s+(-?\d+),\s+(-?\d+),\s+(-?\d+)\s+\]", r"[\1, \2, \3]", t)
    open(p, "w", encoding="utf8").write(t + "\n")
c = os.path.join(RAIZ, "scripts/config.ts")
s = open(c, encoding="utf8").read()
open(c, "w", encoding="utf8").write(re.sub(r'VERSAO = "[\d.]+"', f'VERSAO = "{sys.argv[1]}"', s))
