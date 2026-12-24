"""Roda os testes da Amazônia no servidor Bedrock oficial (Linux), um servidor por teste, ao mesmo tempo:
    npm run build && python3 tools/teste/rodar.py <pasta do servidor> [teste ...]
Baixe o servidor em https://www.minecraft.net/download/server/bedrock (allow-list=false, online-mode=false).
As versões "beta" abaixo acompanham a versão do servidor (hoje 1.26.71).
"""
import json
import os
import re
import shutil
import subprocess
import sys
import threading

A = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
BETA = {"@minecraft/server": "2.13.0-beta", "@minecraft/server-ui": "2.5.0-beta", "@minecraft/server-gametest": "1.0.0-beta"}


def preparar(origem, nome, i, semente=None):
    sem = "" if semente is None else f", {semente}"
    d = f"{origem.rstrip('/')}_am_{nome}"
    if not os.path.isdir(d):
        shutil.copytree(origem, d, ignore=shutil.ignore_patterns("worlds", "ContentLog*"))
    p = os.path.join(d, "server.properties")
    s = open(p).read()
    s = re.sub(r"(?m)^server-port=.*", f"server-port={19200 + i * 2}", s)
    s = re.sub(r"(?m)^server-portv6=.*", f"server-portv6={19201 + i * 2}", s)
    open(p, "w").write(s)
    mundo = re.search(r"(?m)^level-name=(.*)", s).group(1)
    M = os.path.join(d, "worlds", mundo)
    shutil.rmtree(M, ignore_errors=True)
    os.makedirs(M)
    subprocess.run(["node", "--input-type=module", "-e", f"import {{ gerarLevelDat }} from '{A}/tools/gerar-mundo.mjs'; import {{ writeFileSync }} from 'node:fs'; writeFileSync('{M}/level.dat', gerarLevelDat('Teste', true{sem}))"], check=True)
    bp = os.path.join(M, "behavior_packs/bp0")
    shutil.copytree(os.path.join(A, "BP"), bp)
    shutil.copytree(os.path.join(A, "RP"), os.path.join(M, "resource_packs/rp0"))
    shutil.copytree(os.path.join(A, "tools/teste/estruturas"), os.path.join(bp, "structures"), dirs_exist_ok=True)
    shutil.copyfile(os.path.join(A, "tools/teste/testes.js"), os.path.join(bp, "scripts/testes.js"))
    with open(os.path.join(bp, "scripts/main.js"), "a") as f:
        f.write('\nimport "./testes.js";\n')
    m = json.load(open(os.path.join(bp, "manifest.json"), encoding="utf8"))
    m["dependencies"] = [x for x in m["dependencies"] if "module_name" not in x] + [{"module_name": k, "version": v} for k, v in BETA.items()]
    json.dump(m, open(os.path.join(bp, "manifest.json"), "w"))
    shutil.copytree(os.path.join(A, "TERRENO"), os.path.join(M, "behavior_packs/bp1"))
    for qs, arq in ((("BP", "TERRENO"), "world_behavior_packs.json"), (("RP",), "world_resource_packs.json")):
        hs = [json.load(open(os.path.join(A, q, "manifest.json"), encoding="utf8"))["header"] for q in qs]
        json.dump([{"pack_id": h["uuid"], "version": h["version"]} for h in hs], open(os.path.join(M, arq), "w"))
    return d


def rodar(d, nome, limite, saida):
    p = subprocess.Popen(["./bedrock_server"], cwd=d, env={"LD_LIBRARY_PATH": ".", "PATH": "/usr/bin:/bin"}, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    fim, linhas = threading.Event(), []

    def comando():
        p.stdin.write(f"execute positioned 0 100 0 run gametest run am:{nome}\n")
        p.stdin.flush()

    def ler():
        for l in p.stdout:
            linhas.append(re.sub(r"^\[[^\]]*\] ", "", l.rstrip()))
            if "Server started" in l:
                threading.Timer(1, lambda: (p.stdin.write("tickingarea add circle 0 100 0 3 teste true\n"), p.stdin.flush())).start()
                threading.Timer(8, comando).start()
            if re.search(r"onTestPassed|onTestFailed|Could not find test|test.*(passed|failed)", l, re.I):
                threading.Timer(1, fim.set).start()

    threading.Thread(target=ler, daemon=True).start()
    fim.wait(limite)
    try:
        p.stdin.write("stop\n")
        p.stdin.flush()
        p.wait(15)
    except Exception:
        p.kill()
    saida[nome] = linhas


if __name__ == "__main__":
    srv, nomes = sys.argv[1], sys.argv[2:] or ["geoglifo", "copa", "kits", "chao", "vila", "fauna", "zarabatana"]
    pastas = [preparar(srv, n, i) for i, n in enumerate(nomes)]
    saida = {}
    ts = [threading.Thread(target=rodar, args=(d, n, 170, saida)) for d, n in zip(pastas, nomes)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    ruim = 0
    for n in nomes:
        ok = any(f"PASSOU {n}" in l for l in saida[n])
        ruim += not ok
        print(f"===== {n}: {'passou' if ok else 'FALHOU'}")
        print("\n".join(l[:900] for l in saida[n] if re.search(r"\[TESTE\]|error|fail|warn", l, re.I) and "ExperimentalGameplay" not in l))
    sys.exit(ruim)
