# Os dados lidos do código dos mods (Java) usam os nomes de item do Java. Alguns têm outro nome no Bedrock
# (tools/dados/java_bedrock.json, conferidos um a um no servidor oficial). Os importadores passam o JSON por aqui
# antes de gravar. Não rode duas vezes no mesmo arquivo: "nether_bricks" vira "nether_brick", que viraria "netherbrick".
import json, os, re

_MAPA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "dados/java_bedrock.json")))


def para_bedrock(texto):
    return re.sub(r'"minecraft:([a-z0-9_]+)"', lambda m: f'"minecraft:{_MAPA.get(m[1], m[1])}"', texto)
