"""Monstros do jogo (zumbi, esqueleto, creeper, aranha...) não nascem sozinhos no Overworld: python3 tools/gerar-sem-monstros.py
Um pack pode trocar a regra de nascimento de um bicho do jogo escrevendo outra com o mesmo nome; aqui, uma regra sem nenhuma condição.
Ficam como estão: Nether e End, os guardiões do monumento, os blocos geradores das masmorras e as lendas e bichos da Amazônia.
As patrulhas de saqueadores têm regra própria (pillager_patrol) e também não vêm. A linha, que vinha da aranha, sai da palha (gerar-pacote5.py).
"""
import json
import os
import re
import shutil
import sys

R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OFICIAL = sys.argv[1] if len(sys.argv) > 1 else "/home/user/mojang/bedrock-samples"
SEM = ["bogged", "camel_husk", "cave_spider", "creeper", "drowned", "frostbite", "husk", "parched", "phantom", "skeleton", "slime", "spider", "stray", "witch", "zombie", "zombie_horse"]

pasta = f"{R}/BP/spawn_rules/sem_monstros"
shutil.rmtree(pasta, ignore_errors=True)
os.makedirs(pasta)


def regra(nome, condicoes, grupo="monster"):
    d = {"format_version": "1.8.0", "minecraft:spawn_rules": {"description": {"identifier": f"minecraft:{nome}", "population_control": grupo}, "conditions": condicoes}}
    with open(f"{pasta}/{nome}.json", "w", encoding="utf8") as h:
        json.dump(d, h, ensure_ascii=False, indent=2)
        h.write("\n")


for n in SEM:
    regra(n, [])
regra("pillager_patrol", [], "pillager")
# Enderman: só sai a condição do Overworld (a única com a etiqueta "monster"); no Nether e no End ele continua.
s = open(f"{OFICIAL}/behavior_pack/spawn_rules/enderman.json", encoding="utf-8-sig").read()
conds = json.loads(re.sub(r"(?m)^\s*//.*$", "", s))["minecraft:spawn_rules"]["conditions"]
fica = [c for c in conds if '"value": "monster"' not in json.dumps(c["minecraft:biome_filter"])]
assert len(fica) == len(conds) - 1 == 3
regra("enderman", fica)
print(f"sem monstros no Overworld: {len(SEM) + 2} regras")
