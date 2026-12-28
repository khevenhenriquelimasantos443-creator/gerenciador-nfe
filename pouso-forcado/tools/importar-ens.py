# 1.46.0: Ex Nihilo: Sequentia (o mais novo, branch 1.21; NovaMachina, CC BY-NC-SA 4.0, inclusive a arte) para a fase 65:
# a tabela da peneira por malha (data/exnihilosequentia/recipe/sifting) em tools/dados/ens.json e a arte das malhas.
# Os pedaços de minério viram os do pack (do cascalho: quebrado; da areia: triturado; da poeira: em pó). O chumbo e o
# urânio não têm pedaços no pack: sai o minério bruto, com 1/4 da chance (no mod, 4 pedaços = 1 bruto).
# 1.64.0: a pedrinha se chama "stone_pebble" no mod (o nome errado deixava a terra com malha sem pedrinha nenhuma); o
# cascalho do Nether e a pedra do End; e, como a peneira daqui não segura água, a areia e a lama molhadas do mod entram
# na areia (prismarinho) e na terra (propágulo de mangue).
# Uso: python3 tools/importar-ens.py <clone do Ex Nihilo: Sequentia (1.21)>
import json, subprocess, sys
from io import BytesIO
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
E = Path(sys.argv[1] if len(sys.argv) > 1 else sys.exit("uso: python3 tools/importar-ens.py <clone do Ex Nihilo: Sequentia>"))
ARVORE = subprocess.run(["git", "-C", str(E), "ls-tree", "-r", "--name-only", "HEAD"], capture_output=True, check=True, text=True).stdout.split()
EXISTE = {f"cl:{p.stem}" for p in (RAIZ / "BP/items").glob("*.json")}
ENTRADA = {"minecraft:dirt": "minecraft:dirt", "minecraft:gravel": "minecraft:gravel", "minecraft:sand": "minecraft:sand", "exnihilosequentia:dust": "cl:poeira",
           "exnihilosequentia:crushed_netherrack": "cl:cascalho_nether", "exnihilosequentia:crushed_end_stone": "minecraft:end_stone"}
# (bloco do mod, molhado) que entra num bloco do pack só com estes itens
SO_ISTO = {("minecraft:sand", True): ("minecraft:sand", {"minecraft:prismarine_shard", "minecraft:prismarine_crystals"}),
           ("minecraft:mud", True): ("minecraft:dirt", {"minecraft:mangrove_propagule"}),
           ("minecraft:soul_sand", False): ("cl:cascalho_nether", {"minecraft:ghast_tear"})}
ESTAGIO = {"minecraft:gravel": "quebrado", "minecraft:sand": "triturado", "exnihilosequentia:dust": "po", "exnihilosequentia:crushed_netherrack": "quebrado"}
METAL = {"iron": "ferro", "gold": "ouro", "copper": "cobre", "tin": "estanho", "aluminum": "aluminio", "osmium": "osmio", "zinc": "zinco", "lead": "chumbo", "uranium": "uranio"}
OUTROS = {"exnihilosequentia:stone_pebble": "cl:pedrinha", "exnihilosequentia:crimson_nylium_spores": "minecraft:crimson_nylium",
          "exnihilosequentia:warped_nylium_spores": "minecraft:warped_nylium"}
MALHAS = ["string", "flint", "iron", "diamond", "emerald", "netherite"]


def mostrar(p):
    return subprocess.run(["git", "-C", str(E), "show", f"HEAD:{p}"], capture_output=True, check=True).stdout


def item(res, entrada):
    """(item do pack, multiplicador da chance) ou None."""
    i = res["id"]
    if i.endswith("_pieces") and i.startswith("exnihilosequentia:"):
        m = METAL.get(i.split(":")[1][: -len("_pieces")])
        est = ESTAGIO.get(entrada)
        if not m or not est:
            return None
        if f"cl:{m}_{est}" in EXISTE:
            return f"cl:{m}_{est}", 1
        return (f"cl:{m}_bruto", 1 / 4) if f"cl:{m}_bruto" in EXISTE else None
    if i in OUTROS:
        return OUTROS[i], 1
    return (i, 1) if i.startswith("minecraft:") else None


tabela = {}
for p in ARVORE:
    if "/recipe/sifting/" not in p or not p.endswith(".json"):
        continue
    r = json.loads(mostrar(p))
    entrada = r.get("input") if isinstance(r.get("input"), str) else (r.get("input") or {}).get("item")
    so_isto = SO_ISTO.get((entrada, bool(r.get("waterlogged"))))
    if so_isto:
        destino, itens = so_isto
        if r["result"]["id"] not in itens:
            continue
    elif r.get("waterlogged") or entrada not in ENTRADA:
        continue
    else:
        destino = ENTRADA[entrada]
    alvo = item(r["result"], entrada)
    if not alvo:
        continue
    n = r["result"].get("count", 1)
    # Cada linha de "rolls" é um sorteio à parte no mod (SieveBlockEntity), inclusive as repetidas.
    for rolo in r["rolls"]:
        tabela.setdefault(destino, {}).setdefault(rolo["mesh"], []).append([alvo[0], n, round(rolo["chance"] * alvo[1], 5)])
(RAIZ / "tools/dados/ens.json").write_text(json.dumps({"malhas": MALHAS, "peneira": tabela}, ensure_ascii=False, indent=1), encoding="utf-8")

ARTE = RAIZ / "RP/textures/items/cl/arte"
PT = {"string": "barbante", "flint": "silex", "iron": "ferro", "diamond": "diamante", "emerald": "esmeralda", "netherite": "netherita"}
usados = []
for m in MALHAS:
    p = next(x for x in ARVORE if x.endswith(f"textures/item/{m}_mesh.png"))
    Image.open(BytesIO(mostrar(p))).convert("RGBA").save(ARTE / f"malha_{PT[m]}.png")
    usados.append(f"malha_{PT[m]}")
arq = RAIZ / "docs/licencas/usados.json"
todos = json.loads(arq.read_text(encoding="utf-8")) if arq.exists() else {}
todos["exnihilo_sequentia"] = sorted(set(todos.get("exnihilo_sequentia", [])) | set(usados))
arq.write_text(json.dumps(todos, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
(RAIZ / "docs/licencas/exnihilo_sequentia.txt").write_bytes(mostrar("LICENSE"))
print("ex nihilo sequentia:", {k: {m: len(v) for m, v in t.items()} for k, t in tabela.items()})
