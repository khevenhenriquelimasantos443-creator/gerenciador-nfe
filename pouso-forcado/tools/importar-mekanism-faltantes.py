# 1.63.2: as receitas de bancada do Mekanism 10.7 que tinham ficado de fora. O importador (importar-mekanism-completo.py)
# só aceitava resultado "mekanism:..." e pulava todo o Mekanism Generators (turbina, reatores de fissão e de fusão), então
# essas peças só saíam no criativo. Lê o mod (aidancbrady e equipe, MIT) e grava tools/dados/conteudo/mekanism_faltantes.json
# com toda receita cujo resultado existe no pack e ainda não tinha receita.
# Uso: python3 tools/importar-mekanism-faltantes.py <pasta do Mekanism clonado (1.21.x)>
import glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ids_bedrock import para_bedrock  # noqa: E402
from mek_mapa import TODOS, simples  # noqa: E402

# O que as três unidades pedem e o pack não tem: gás em cilindro no lugar do balde de hidrogênio; areia das almas; e, sem
# o Misturador de Pigmentos e a Máquina de Pintura, a Base de Tinta e o Conta-Gotas.
TROCA = {"mekanism:hydrogen_bucket": "cl:cilindro_hidrogenio", "minecraft:soul_fire_base_blocks": "minecraft:soul_sand",
         "mekanism:pigment_mixer": "cl:base_tinta", "mekanism:painting_machine": "cl:conta_gotas"}
_simples = simples
simples = lambda x: _simples(x) or (TROCA.get(x.get("item") or x.get("tag")) if isinstance(x, dict) else None)  # noqa: E731

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SAIDA = os.path.join(R, "tools/dados/conteudo/mekanism_faltantes.json")
GEN = os.path.join(sys.argv[1], "src/datagen/generated")
tem = set()
for arq in glob.glob(os.path.join(R, "BP/recipes/*.json")):
    if os.path.basename(arq).startswith("c_mkf_"):
        continue
    corpo = next(v for k, v in json.load(open(arq)).items() if k.startswith("minecraft:recipe"))
    res = corpo.get("result", corpo.get("output"))
    for r in res if isinstance(res, list) else [res]:
        tem.add(r if isinstance(r, str) else r["item"])
receitas, faltou = [], []
for mod in ("mekanism", "mekanismgenerators"):
    pasta = os.path.join(GEN, mod, "data", mod, "recipe")
    for arq in sorted(glob.glob(pasta + "/**/*.json", recursive=True)):
        j = json.load(open(arq))
        rid = j.get("result", {}).get("id", "") if isinstance(j.get("result"), dict) else ""
        nome = rid.split(":", 1)[-1]
        if not rid.startswith("mekanism") or nome not in TODOS or f"cl:{TODOS[nome]}" in tem or not ("pattern" in j or "ingredients" in j):
            if rid.startswith("mekanismgenerators:") and nome not in TODOS:
                faltou.append(f"{nome}: fora do pack")
            continue
        r = {"id": "mkf_" + re.sub(r"[^a-z0-9_]", "_", os.path.relpath(arq, pasta)[:-5]), "resultado": f"cl:{TODOS[nome]}"}
        if j["result"].get("count", 1) > 1:
            r["qtd"] = j["result"]["count"]
        if "pattern" in j:
            chave = {k: simples(v) for k, v in j["key"].items()}
            ruim = [j["key"][k] for k, v in chave.items() if v is None]
            r.update(tipo="shaped", padrao=j["pattern"], chave=chave)
        else:
            ings = [simples(i) for i in j["ingredients"]]
            ruim = [j["ingredients"][k] for k, v in enumerate(ings) if v is None]
            r.update(tipo="shapeless", ingredientes=ings)
        if ruim:
            faltou.append(f"{nome}: sem {ruim}")
            continue
        receitas.append(r)
open(SAIDA, "w", encoding="utf-8").write(para_bedrock(json.dumps(receitas, ensure_ascii=False, indent=1)) + "\n")
print(f"mekanism (faltantes): {len(receitas)} receitas")
print("\n".join(faltou))
