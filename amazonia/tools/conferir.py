"""Confere a Amazônia contra os arquivos oficiais do jogo (github.com/Mojang/bedrock-samples):
    python3 tools/conferir.py [pasta do bedrock-samples]
Itens, blocos, estados, bichos, sons, partículas, efeitos, texturas, saques, textos e componentes que não existem viram erro.
"""
import glob
import json
import os
import re
import sys

R = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OFICIAL = sys.argv[1] if len(sys.argv) > 1 else "/home/user/mojang/bedrock-samples"
if not os.path.isdir(OFICIAL):
    sys.exit(f"não achei {OFICIAL}: git clone --depth 1 https://github.com/Mojang/bedrock-samples")
erros = []
erro = lambda *a: erros.append(" ".join(map(str, a)))


def ler(p):
    s = open(p, encoding="utf-8-sig").read()
    try:
        return json.loads(s)
    except json.JSONDecodeError:
        s = re.sub(r'("(?:\\.|[^"\\])*")|//[^\n]*|/\*.*?\*/', lambda m: m.group(1) or "", s, flags=re.S)
        return json.loads(re.sub(r",(\s*[}\]])", r"\1", s))


def lista(n):
    return {x["name"]: x for x in ler(f"{OFICIAL}/metadata/vanilladata_modules/mojang-{n}.json")["data_items"]}


def achar(d, chave):
    if isinstance(d, dict):
        for k, v in d.items():
            if k == chave:
                yield v
            yield from achar(v, chave)
    elif isinstance(d, list):
        for v in d:
            yield from achar(v, chave)


BLOCOS, ITENS, BICHOS = lista("blocks"), set(lista("items")), set(lista("entities"))
EFEITOS = {e.replace("minecraft:", "") for e in lista("effects")}
SONS = set(ler(f"{OFICIAL}/resource_pack/sounds/sound_definitions.json")["sound_definitions"])
PART = {ler(p)["particle_effect"]["description"]["identifier"] for p in glob.glob(f"{OFICIAL}/resource_pack/particles/*.json")}

estados = {}
for p in glob.glob(f"{R}/BP/blocks/*.json"):
    b = ler(p)["minecraft:block"]
    d = b["description"]
    estados[d["identifier"]] = set(d.get("states", {})) | {s for t in d.get("traits", {}).values() for s in t["enabled_states"]}
nossos_itens = {ler(p)["minecraft:item"]["description"]["identifier"] for p in glob.glob(f"{R}/BP/items/*.json")}
nossos_bichos = {ler(p)["minecraft:entity"]["description"]["identifier"] for p in glob.glob(f"{R}/BP/entities/*.json")}
OVOS = {b + "_spawn_egg" for b in nossos_bichos}
tem_item = lambda i: i in ITENS or i in nossos_itens or i in estados or i in BLOCOS or i in OVOS
tem_bloco = lambda i: i in BLOCOS or i in estados

# ---------------------------------------------------------------- código
ts = "\n".join(re.sub(r"/\*.*?\*/|(?<!:)//[^\n]*", "", open(p, encoding="utf8").read(), flags=re.S) for p in sorted(glob.glob(f"{R}/scripts/*.ts")))
nossos_sons = set(ler(f"{R}/RP/sounds/sound_definitions.json")["sound_definitions"])
for m in set(re.findall(r'playSound\(\s*(?:[^"()]*\?\s*)?"([^"]+)"(?:\s*:\s*"([^"]+)")?', ts)):
    for s in filter(None, m):
        if s not in SONS and s not in nossos_sons:
            erro("som não existe:", s)
for s in set(re.findall(r'spawnParticle\("([^"]+)"', ts)) - PART:
    erro("partícula não existe:", s)
for s in set(re.findall(r'addEffect\("([^"]+)"', ts)) - EFEITOS:
    erro("efeito não existe:", s)
IGNORAR = {"minecraft:overworld", "minecraft:nether", "minecraft:the_end", "minecraft:player", "minecraft:cardinal_direction", "minecraft:vertical_half"}
for i in set(re.findall(r'"(minecraft:[a-z_]+)"', ts)) - IGNORAR:
    if i.endswith("_"):
        continue  # só um começo de nome
    if not (tem_item(i) or i in BICHOS or i in {"minecraft:inventory", "minecraft:health", "minecraft:durability", "minecraft:riding", "minecraft:equippable", "minecraft:item", "minecraft:tameable", "minecraft:projectile", "minecraft:is_tamed", "minecraft:ageable", "minecraft:is_baby", "minecraft:stripped", "minecraft:rideable", "minecraft:movement", "minecraft:variant"}) and i not in PART:
        erro("código usa nome desconhecido:", i)

textos = {}
for f in ("pt_BR", "en_US"):
    linhas = [l.split("=", 1) for l in open(f"{R}/RP/texts/{f}.lang", encoding="utf8").read().splitlines() if "=" in l and not l.startswith("#")]
    chaves = [k for k, _ in linhas]
    for k in {k for k in chaves if chaves.count(k) > 1}:
        erro(f, "texto repetido:", k)
    textos[f] = dict(linhas)
for k in textos["pt_BR"].keys() ^ textos["en_US"].keys():
    erro("texto só em um idioma:", k)
T = textos["pt_BR"]
for k in set(re.findall(r'"(am\.[a-z_]+(?:\.[a-z_]+)+)"', ts)):
    if k not in T and k not in nossos_sons:
        erro("texto não existe:", k)
for i in set(re.findall(r'\{ id: "([a-z_]+)"[^\n]*objetivo:', ts)):
    for k in (f"am.missao.{i}", f"am.missao.{i}.dica"):
        if k not in T:
            erro("missão sem texto:", k)
for m in re.findall(r'"(am:[a-z_]+)"', ts):
    if not (tem_item(m) or m in nossos_bichos) and not re.search(rf'(?:PROPS|: "{m}"|registerCustomComponent|const [A-Z]+ = "{m}"|"{m}",? ?(?://|system|\)))', ts):
        if m not in {"am:nasceu", "am:roubado"} and m not in {s for e in estados.values() for s in e}:
            erro("código usa am: desconhecido:", m)

# ---------------------------------------------------------------- blocos e itens
item_tex = ler(f"{R}/RP/textures/item_texture.json")["texture_data"]
ter_tex = ler(f"{R}/RP/textures/terrain_texture.json")["texture_data"]


def tem_textura(t):
    return any(os.path.exists(f"{base}/{t}{e}") for base in (f"{R}/RP", f"{OFICIAL}/resource_pack") for e in (".png", ".tga"))


for nome, tab in (("item", item_tex), ("bloco", ter_tex)):
    for k, v in tab.items():
        t = v["textures"]
        for x in t if isinstance(t, list) else [t]:
            x = x["path"] if isinstance(x, dict) else x
            if not tem_textura(x):
                erro(f"textura de {nome} não existe:", k, x)
geos = {g["description"]["identifier"] for p in glob.glob(f"{R}/RP/models/**/*.json", recursive=True) for g in ler(p).get("minecraft:geometry", [])}
registrados = set(re.findall(r'registerCustomComponent\("(am:[a-z_]+)"', ts)) | set(re.findall(r'\["(am:[a-z_]+)", \w+\]', ts))
vistos = {}
for p in glob.glob(f"{R}/BP/blocks/*.json"):
    b = ler(p)["minecraft:block"]
    i = b["description"]["identifier"]
    if f"tile.{i}.name" not in T:
        erro("bloco sem nome:", i)
    for comp in [b["components"], *[x["components"] for x in b.get("permutations", [])]]:
        for k in comp:
            if k.startswith("am:") and k not in registrados:
                erro(i, "usa componente não registrado", k)
        for inst in comp.get("minecraft:material_instances", {}).values():
            if inst["texture"] not in ter_tex:
                erro(i, "usa textura não registrada", inst["texture"])
        g = comp.get("minecraft:geometry")
        g = g["identifier"] if isinstance(g, dict) else g
        if g and not g.startswith("minecraft:") and g not in geos:
            erro(i, "usa modelo que não existe", g)
        if "minecraft:loot" in comp and not os.path.exists(f"{R}/BP/{comp['minecraft:loot']}"):
            erro(i, "usa saque que não existe", comp["minecraft:loot"])
    for x in b.get("permutations", []):
        for s in re.findall(r"block_state\('([^']+)'\)", x["condition"]):
            if s not in estados[i]:
                erro(i, "condição com estado desconhecido", s)
for p in glob.glob(f"{R}/BP/items/*.json"):
    it = ler(p)["minecraft:item"]
    i, c = it["description"]["identifier"], it["components"]
    ic = c["minecraft:icon"]
    ic = ic if isinstance(ic, str) else ic.get("texture") or ic["textures"]["default"]
    if ic not in item_tex:
        erro(i, "usa ícone não registrado", ic)
    n = c.get("minecraft:display_name", {}).get("value", f"item.{i}.name")
    if n not in T:
        erro("item sem nome:", i, n)
    bp = c.get("minecraft:block_placer")
    if bp:
        for x in [bp["block"], *bp.get("use_on", [])]:
            if not tem_bloco(x):
                erro(i, "planta em bloco que não existe:", x)
    conv = c.get("minecraft:food", {}).get("using_converts_to")
    if conv and not tem_item(conv):
        erro(i, "vira item que não existe:", conv)

# ---------------------------------------------------------------- receitas, saques, trocas e natureza
formas = {}
for p in glob.glob(f"{R}/BP/recipes/*.json"):
    r = ler(p)
    corpo = next(v for k, v in r.items() if k.startswith("minecraft:recipe"))
    usados = [x for x in [*achar(corpo, "item"), corpo.get("input"), corpo.get("output")] if isinstance(x, str)]
    for x in usados:
        if not tem_item(x):
            erro("receita", os.path.basename(p), "usa item que não existe:", x)
    if "ingredients" in corpo:
        formas.setdefault((tuple(corpo["tags"]), tuple(sorted(x["item"] for x in corpo["ingredients"]))), []).append(os.path.basename(p))
    if "pattern" in corpo:
        for l in set("".join(corpo["pattern"])) - {" "} ^ set(corpo["key"]):
            erro("receita", os.path.basename(p), "desenho e legenda não batem:", l)
for k, v in formas.items():
    if len(v) > 1:
        erro("receitas iguais:", v)
for pasta in ("loot_tables", "trading"):
    for p in glob.glob(f"{R}/BP/{pasta}/**/*.json", recursive=True):
        d = ler(p)
        for x in [*achar(d, "name"), *achar(d, "item")]:
            if isinstance(x, str) and not tem_item(x):
                erro(pasta, os.path.basename(p), "usa item que não existe:", x)
feats = set()
for p in glob.glob(f"{R}/BP/features/*.json"):
    f = next(v for k, v in ler(p).items() if k != "format_version")
    n = f["description"]["identifier"]
    feats.add(n)
    if n.split(":")[1] != os.path.basename(p)[:-5]:
        erro("o nome da feature tem de ser o do arquivo:", p)
    b = f.get("places_block")
    if b:
        i = b["name"] if isinstance(b, dict) else b
        for x in [i, *[y for g in f.get("may_attach_to", {}).values() if isinstance(g, list) for y in g], *f.get("may_replace", [])]:
            if not tem_bloco(x):
                erro(n, "usa bloco que não existe:", x)
        for s in b.get("states", {}) if isinstance(b, dict) else {}:
            if s not in estados.get(i, ()):
                erro(n, "usa estado que não existe:", s)
for p in glob.glob(f"{R}/BP/feature_rules/*.json"):
    d = ler(p)["minecraft:feature_rules"]["description"]
    if d["places_feature"] not in feats or d["identifier"].split(":")[1] != os.path.basename(p)[:-5]:
        erro("regra de natureza errada:", p)

# ---------------------------------------------------------------- bichos: componentes que o jogo usa de verdade
oficiais = set()
for p in glob.glob(f"{OFICIAL}/behavior_pack/entities/*.json"):
    e = ler(p)["minecraft:entity"]
    for g in [e["components"], *e.get("component_groups", {}).values()]:
        oficiais |= set(g)
for p in glob.glob(f"{R}/BP/entities/*.json"):
    e = ler(p)["minecraft:entity"]
    i = e["description"]["identifier"]
    for g in [e["components"], *e.get("component_groups", {}).values()]:
        for k in set(g) - oficiais:
            erro(i, "componente que nenhum bicho do jogo usa:", k)
        if "minecraft:navigation.generic" in g and g["minecraft:navigation.generic"].get("can_walk") is False and g.get("minecraft:physics", {}).get("has_gravity") is not False:
            i == "am:arraia" or erro(i, "peixe com gravidade: afunda")  # a arraia vive no fundo
    if f"entity.{i}.name" not in T:
        erro("bicho sem nome:", i)
    for t in achar(e, "table"):
        if isinstance(t, str) and not os.path.exists(f"{R}/BP/{t}"):
            erro(i, "tabela não existe:", t)
chaves_nasc = {k for p in glob.glob(f"{OFICIAL}/behavior_pack/spawn_rules/*.json") for c in ler(p)["minecraft:spawn_rules"].get("conditions", []) for k in c}
for p in glob.glob(f"{R}/BP/spawn_rules/*.json"):
    for c in ler(p)["minecraft:spawn_rules"]["conditions"]:
        for k in set(c) - chaves_nasc:
            erro(os.path.basename(p), "regra de nascimento desconhecida:", k)
        for k in set(c.get("minecraft:density_limit", {})) - {"surface", "underground"}:
            erro(os.path.basename(p), "limite de população desconhecido:", k)
for p in glob.glob(f"{R}/RP/entity/*.json"):
    d = ler(p)["minecraft:client_entity"]["description"]
    for t in d["textures"].values():
        if not tem_textura(t):
            erro(d["identifier"], "textura não existe:", t)
    for g in d["geometry"].values():
        if g not in geos:
            erro(d["identifier"], "modelo não existe:", g)

print("\n".join(erros) or "tudo certo", f"\n{len(estados)} blocos, {len(nossos_itens)} itens, {len(nossos_bichos)} bichos, {len(T)} textos conferidos; {len(erros)} erro(s)")
sys.exit(1 if erros else 0)
