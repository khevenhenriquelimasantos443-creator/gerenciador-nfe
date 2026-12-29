# Roda os testes do servidor (tools/teste/BP/scripts/testes.js) em vários servidores ao mesmo tempo. Uso, em pouso-forcado/ e
# depois do `npm run build`:
#   python3 tools/rodar-testes.py <pasta do servidor Bedrock> <pasta de trabalho> [teste ...]
# As duas pastas ficam FORA do repositório. Sem nome de teste, roda todos. Opções por variável de ambiente:
#   SERVIDORES=4   quantos servidores ao mesmo tempo (cada um usa uns 600 MB de memória)
#   PORTA=22000    primeira porta (usa duas por servidor)
#   API=2.9.0-beta,2.2.0-beta   versões beta de @minecraft/server e server-ui (o padrão é o do servidor 26.70+; estas são da 26.30)
#   MANTER=1       não apaga as cópias do servidor no fim (cada uma ocupa uns 180 MB)
# Registros em <pasta de trabalho>/<teste>.txt e o resumo em resultado.json.
import json, os, queue, re, shutil, subprocess, sys, threading, time

if len(sys.argv) < 3: sys.exit("uso: python3 tools/rodar-testes.py <pasta do servidor> <pasta de trabalho> [teste ...]")
BDS, TRAB, *ESCOLHA = [os.path.abspath(a) if i < 2 else a for i, a in enumerate(sys.argv[1:])]
FONTE = open("tools/teste/BP/scripts/testes.js", encoding="utf8").read()
T = {n: int(t.replace("_", "")) for n, t in re.findall(r'^teste\("(\w+)", ([\d_]+)', FONTE, re.M)}
for n in ESCOLHA:
    if n not in T: sys.exit(f"não existe o teste {n!r}")
PORTA, QTD = int(os.environ.get("PORTA", 22000)), int(os.environ.get("SERVIDORES", 4))
fila, trava, ruins, RES = queue.Queue(), threading.Lock(), [], {}
for n in sorted(ESCOLHA or T, key=lambda n: -T[n]): fila.put(n)


def um(pasta, n):
    env = dict(os.environ)
    if n == "aviao": env["COM_AVIAO"] = "1"
    if n in ("piramide_normal", "perfil_relevo"): env["MUNDO_INFINITO"] = "1"
    if n == "relevo_plano": env["COM_RELEVO"] = "1"
    subprocess.run(["node", "tools/testar-servidor.mjs", pasta], env=env, stdout=subprocess.DEVNULL, check=True)
    p = subprocess.Popen(["./bedrock_server"], cwd=pasta, env={"LD_LIBRARY_PATH": ".", "PATH": "/usr/bin:/bin"},
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    fim, linhas, r = threading.Event(), [], ["TEMPO ESGOTADO"]

    def mandar(c):
        p.stdin.write(c + "\n"); p.stdin.flush()

    def ler():
        for l in p.stdout:
            linhas.append(l)
            # Antes de 6 s do "Server started" o gametest run falha à toa.
            if "Server started" in l: threading.Timer(6, mandar, [f"execute positioned 0 46 0 run gametest run pouso:{n}"]).start()
            if "Exiting program" in l:
                r[0] = "SERVIDOR NÃO ABRIU"; fim.set()
            m = re.search(r"onTest(Passed|Failed)", l)
            if m:
                r[0] = "passou" if m[1] == "Passed" else "FALHOU " + l.strip()[:260]
                threading.Timer(1, fim.set).start()
        if r[0] == "TEMPO ESGOTADO": r[0] = "SERVIDOR CAIU"
        fim.set()

    threading.Thread(target=ler, daemon=True).start()
    if not fim.wait(min(T[n] / 20 * 2 + 45, 420)): linhas.append("== limite de tempo do testador\n")
    try:
        mandar("stop"); p.wait(12)
    except Exception:
        p.kill()
    open(f"{TRAB}/{n}.txt", "w", encoding="utf8").write("".join(linhas))
    return r[0]


def copiar(de, para):
    # O programa do servidor tem 250 MB e ninguém escreve nele: um atalho no lugar da cópia.
    if os.path.basename(de) != "bedrock_server": return shutil.copy2(de, para)
    if os.path.lexists(para): os.remove(para)
    try: os.link(de, para)
    except OSError: shutil.copy2(de, para)


def trabalhar(i):
    pasta = f"{TRAB}/servidor{i}"
    shutil.copytree(BDS, pasta, symlinks=True, ignore=shutil.ignore_patterns("worlds", "ContentLog*"), dirs_exist_ok=True, copy_function=copiar)
    s = open(pasta + "/server.properties").read()
    for chave, valor in {"server-port": PORTA + i * 2, "server-portv6": PORTA + 1 + i * 2, "content-log-file-enabled": "true",
                         "content-log-console-output-enabled": "true", "allow-cheats": "true",
                         # sem isto, cada servidor também tenta abrir as portas 19132 e 19133, e o segundo não sobe
                         "enable-lan-visibility": "false",
                         # na 26.30, o raknet exige IPv6 na máquina (sem ele, diz que a porta está em uso)
                         "transport": "nethernet"}.items():
        s = re.sub(rf"(?m)^{chave}=.*", f"{chave}={valor}", s)
    open(pasta + "/server.properties", "w").write(s)
    while True:
        try: n = fila.get_nowait()
        except queue.Empty: return
        t = time.time(); r = um(pasta, n); d = time.time() - t
        with trava:
            RES[n] = [r, round(d)]
            json.dump(RES, open(f"{TRAB}/resultado.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
            print(f"{n}: {r} ({d:.0f}s)", flush=True)
            if r != "passou": ruins.append(n)


os.makedirs(TRAB, exist_ok=True)
ts = [threading.Thread(target=trabalhar, args=(i,)) for i in range(QTD)]
[t.start() for t in ts]; [t.join() for t in ts]
if not os.environ.get("MANTER"):
    for i in range(QTD): shutil.rmtree(f"{TRAB}/servidor{i}", ignore_errors=True)
print(f"FIM. {len(RES) - len(ruins)} de {len(RES)} passaram. Não passaram:", ruins or "nenhum")
sys.exit(1 if ruins else 0)
