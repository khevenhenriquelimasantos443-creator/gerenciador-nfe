"""Pacote 1 (1.1.0): plantas, água, abrigo e festa. Gera itens, blocos, receitas, saques, modelos, nascimento natural e as
texturas PROVISÓRIAS (desenhos pequenos em letras, aqui embaixo). Se houver arte aprovada em tools/artes/blocks ou
tools/artes/items com o mesmo nome, ela vale mais.
    python3 tools/gerar-pacote1.py   (depois npm run build)
"""
import json
import os
import shutil
import sys
from types import SimpleNamespace

from PIL import Image

sys.dont_write_bytecode = True
import plantas3d as p3

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def w(rel, d):
    p = os.path.join(R, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")


# ---------------------------------------------------------------- texturas provisórias (16x16; '.' = transparente)
def arte(pasta, nome, linhas, cores):
    destino = os.path.join(R, f"RP/textures/{pasta}/am/{nome}.png")
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    aprovada = os.path.join(R, f"tools/artes/{pasta}/{nome}.png")
    if os.path.exists(aprovada):
        shutil.copyfile(aprovada, destino)
        return
    assert len(linhas) == 16 and all(len(x) == 16 for x in linhas), (nome, [len(x) for x in linhas])
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, l in enumerate(linhas):
        for x, c in enumerate(l):
            if c != ".":
                h = cores[c]
                im.putpixel((x, y), tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    im.save(destino)


CACHO = ["......ss........", "......ss........", ".....ssss.......", "....sbssbs......", "...bbsbsbbs.....", "..bBbbsbBbbb....", "..bbbBbbbbbBb...", ".bBbbbbBbbbbb...",
         ".bbbBbbbbBbbBb..", "..bbbbBbbbbbb...", "..bBbbbbbBbb....", "...bbbBbbbbb....", "...bBbbbbBb.....", "....bbbBbb......", ".....bBbb.......", "......bb........"]
FRUTO = [".......s........", ".......s........", "......sss.......", ".....bbbbb......", "....bBBbbbb.....", "...bBBbbbbbb....", "...bBbbbbbbb....", "..bBbbbbbbbbb...",
         "..bBbbbbbbbbb...", "..bbbbbbbbbdb...", "..bbbbbbbbbdb...", "...bbbbbbbdb....", "...bbbbbbddb....", "....bbbbddb.....", ".....bbbbb......", "................"]
OURICO = ["......ss........", "......ss........", "....bbbbbb......", "...bBBbbbbb.....", "..bBBbbbbbbb....", "..bBbbbbbbbd....", ".bBbbbbbbbbdb...", ".bbbbbbbbbbdb...",
          ".bbbbbbbbbddb...", ".bbbbbbbbbddb...", "..bbbbbbbddb....", "..bbbbbbdddb....", "...bbbdddbb.....", "....bbbbbb......", "................", "................"]
PALMINHA = ["................", "..g..........g..", ".gGg...gg...gGg.", "..gGg.gGGg.gGg..", "...gGggGGggGg...", "....gGGGGGGg....", "..ggggGGGGgggg..", ".gGGGGGggGGGGGg.",
            ".gg.g.gGGg.g.gg.", ".......bb.......", ".......bb.......", ".......bb.......", ".......bB.......", ".......bb.......", ".......bb.......", ".......bB......."]
MUDINHA = ["................", "......gg........", ".....gGGg..gg...", "..gg.gGGg.gGGg..", ".gGGg.gg.gGGg...", ".gGGGgbbgGGg....", "..gGGgbbggg.....", "...gg.bb..gg....",
           "......bbbgGGg...", "..ggg.bb.gGGg...", ".gGGGbbb..gg....", ".gGGg.bb........", "..gg..bb........", "......bB........", "......bb........", "......bB........"]
PALHA = ["aabbaaccaabbaacc", "abbaaccaabbaacca", "bbaabccabbaabcca", "baaabcaabaaabcaa", "aabcaaabbabcaaab", "abccaabbabccaabb", "dddddddddddddddd", "bbaaccaabbaaccaa",
         "baaccaabbaaccaab", "aabccaabaabccaab", "aabcaaabaabcaaab", "abcaaabbabcaaabb", "bccaabbabccaabba", "dddddddddddddddd", "accaabbaaccaabba", "ccaabbaaccaabbaa"]
BANDEIRAS = ["wwwwwwwwwwwwwwww", "rrrr.yyyy.vvvv.w", "rrrr.yyyy.vvvv.a", "rrrr.yyyy.vvvv.a", "rrrr.yyyy.vvvv.a", "rrrr.yyyy.vvvv.a", "rrrr.yyyy.vvvv.a", "rr.r.yy.y.vv.v.a", "r..r.y..y.v..v.a",
             "................", "................", "................", "................", "................", "................", "................"]
TECIDO = ["wwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwww", "rrrrrrrrrrrrrrrr", "yyyyyyyyyyyyyyyy", "rrrrrrrrrrrrrrrr", "wwwwwwwwwwwwwwww", "wawawawawawawawa", "vvvvvvvvvvvvvvvv",
          "vvvvvvvvvvvvvvvv", "awawawawawawawaw", "wwwwwwwwwwwwwwww", "rrrrrrrrrrrrrrrr", "yyyyyyyyyyyyyyyy", "rrrrrrrrrrrrrrrr", "wwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwww"]
BARRO = ["bbbbbbbbbbbbbbbb", "bBBbbbbBBbbbbbBb", "bbbbbbbbbbbbbbbb", "dbbbbdbbbbbdbbbb", "BbbBbbbbBbbbbbbb", "eeeeeeeeeeeeeeee", "ebebebebebebebeb", "eeeeeeeeeeeeeeee",
         "bbbbbbbbbbbbbbbb", "bBbbbbbbBBbbbbbb", "bbbbdbbbbbbbdbbb", "bbbbbbbbbbbbbbbb", "bbBbbbbbbBbbbbBb", "dbbbbbdbbbbbbbbb", "ddbddbdddbddbddb", "dddddddddddddddd"]
AGUA = ["aaaaaaaaaaaaaaaa", "aaabbaaaaaaaaaaa", "aabbaaaaaabbbaaa", "aaaaaaaaabbaaaaa"] * 4
TIGELA = ["................", "................", "................", "................", "...kkkkkkkkkk...", "..klllllllLlmk..", ".kmlLLlllllllmk.", ".kmmlllllllmmMk.",
          ".kmmmmmmmmmmmMk.", ".kmmmmmmmmmmMMk.", "..kmmmmmmmmMMk..", "..kmmmmmmmMMMk..", "...kmmmmmMMMk...", "....kkMMMMkk....", "......kkkk......", "................"]
CASEBRE = ["................", ".......kk.......", "......kppk......", ".....kpPppk.....", "....kpPppPpk....", "...kpPppPpppk...", "..kpPppPpppPpk..", ".kpPppPpppPpppk.",
           ".kkkkkkkkkkkkkk.", "...kt......tk...", "...ktrryyrrtk...", "...kt.rrrr.tk...", "...kt......tk...", "...kt......tk...", "...kk......kk...", "................"]
MANIVA = ["................", "...........gg...", "..........gGGg..", ".........kkgg...", "........kbbk....", ".......kbBk.....", "......kbbk......", "......kBbk......",
          ".....kbbk.......", "....kbBk........", "....kbbk........", "...kbbk.........", "..kbBk..........", "..kbbk..........", "...kk...........", "................"]


def texturas():
    s = "#5b4a2a"
    for i, (b, B) in enumerate([("#6b8f3a", "#8fb85a"), ("#7a4a6a", "#a070a0"), ("#2a0f2e", "#6b3a78")]):
        arte("blocks", f"cacho_acai_{i}", CACHO, {"s": s, "b": b, "B": B})
    for i, (b, B, d) in enumerate([("#7a9a4a", "#a0c070", "#5a7a34"), ("#8a7a3a", "#b0a05a", "#6a5a2a"), ("#7a5028", "#a87840", "#5a3818")]):
        arte("blocks", f"fruto_cupuacu_{i}", FRUTO, {"s": s, "b": b, "B": B, "d": d})
    for i, (b, B, d) in enumerate([("#5a8a3a", "#7aaa5a", "#3e6a28"), ("#7a6a38", "#9a8a58", "#5a4a28"), ("#5a3a22", "#7e5636", "#3c2414")]):
        arte("blocks", f"ourico_{i}", OURICO, {"s": s, "b": b, "B": B, "d": d})
    arte("blocks", "muda_acai", PALMINHA, {"g": "#15803d", "G": "#34b45f", "b": "#8a6a42", "B": "#6e5230"})
    arte("blocks", "muda_cupuacu", MUDINHA, {"g": "#2f6b2a", "G": "#5aa04a", "b": "#6e4a2a", "B": "#52361e"})
    arte("blocks", "muda_castanheira", MUDINHA, {"g": "#0f4d2a", "G": "#1f7a44", "b": "#4a3220", "B": "#362214"})
    arte("blocks", "telha_palha", PALHA, {"a": "#c9a24e", "b": "#b48c3c", "c": "#dcb966", "d": "#8a6a2c"})
    cor = {"w": "#f2ead6", "a": "#cfc4a8", "r": "#c8303a", "y": "#e8b430", "v": "#2f8a5a"}
    arte("blocks", "bandeirinhas", BANDEIRAS, cor)
    arte("blocks", "rede", TECIDO, cor)
    arte("blocks", "panela_barro", BARRO, {"b": "#a8582e", "B": "#c47446", "d": "#7e3e1e", "e": "#3a1c10"})
    arte("blocks", "panela_agua", AGUA, {"a": "#2f7fb8", "b": "#6fb8e0"})
    pote = {"k": "#2a1a0e", "m": "#6b4422", "M": "#4c2e16"}
    vazia = {"l": "#8a5e34", "L": "#a07444"}
    for nome, l in (("cuia", vazia), ("cuia_rio", {"l": "#7a6a3a", "L": "#96864e"}), ("cuia_agua", {"l": "#2f8fd0", "L": "#8fd0f4"}), ("creme_cupuacu", {"l": "#f0e4c4", "L": "#fffaf0"})):
        arte("items", nome, TIGELA, {**pote, **l})
    arte("items", "cupuacu", FRUTO, {"s": s, "b": "#7a5028", "B": "#a87840", "d": "#5a3818"})
    arte("items", "andiroba", OURICO, {"s": s, "b": "#8a4a2a", "B": "#b46a40", "d": "#64321a"})
    arte("items", "maniva", MANIVA, {"k": "#2e1e12", "b": "#8a6a44", "B": "#a88a5e", "g": "#1f7a3a", "G": "#4ab864"})
    arte("items", "kit_tapiri", CASEBRE, {"k": "#2e1e12", "p": "#c9a24e", "P": "#dcb966", "t": "#7a5430", "r": "#c8303a", "y": "#e8b430"})


# ---------------------------------------------------------------- itens
COMIDA = lambda n, s, extra=None: {"minecraft:food": {"nutrition": n, "saturation_modifier": s, **(extra or {})}}
BEBER = {"can_always_eat": True, "using_converts_to": "am:cuia"}
AM = "textures/items/am/"
ITENS = {
    # id: (ícone, componentes, animação)
    "maniva": (AM + "maniva", {"minecraft:block_placer": {"block": "am:roca_mandioca", "use_on": ["minecraft:grass_block", "minecraft:dirt", "minecraft:farmland", "minecraft:coarse_dirt", "minecraft:podzol", "am:terra_preta"]}}, None),
    "cupuacu": (AM + "cupuacu", COMIDA(4, 0.4), "eat"),
    "creme_cupuacu": (AM + "creme_cupuacu", {**COMIDA(7, 0.7, {"using_converts_to": "minecraft:bowl"}), "minecraft:max_stack_size": 1}, "eat"),
    "cuia": (AM + "cuia", {"minecraft:max_stack_size": 16}, None),
    "cuia_rio": (AM + "cuia_rio", {**COMIDA(0, 0.0, BEBER), "minecraft:max_stack_size": 16}, "drink"),
    "cuia_agua": (AM + "cuia_agua", {**COMIDA(0, 0.0, BEBER), "minecraft:max_stack_size": 16}, "drink"),
    "andiroba": (AM + "andiroba", {}, None),
    "repelente": ("textures/items/potion_bottle_drinkable", {**COMIDA(0, 0.0, {"can_always_eat": True, "using_converts_to": "minecraft:glass_bottle"}), "minecraft:max_stack_size": 16}, "drink"),
    "palha": ("textures/items/wheat", {}, None),
    "kit_tapiri": (AM + "kit_tapiri", {"minecraft:max_stack_size": 4}, None),
    "bolo_macaxeira": ("textures/items/pumpkin_pie", COMIDA(7, 0.6), "eat"),
    "pe_de_moleque": ("textures/items/cookie", COMIDA(4, 0.4), "eat"),
}


def itens(lista=None):
    p = os.path.join(R, "RP/textures/item_texture.json")
    tex = json.load(open(p, encoding="utf8"))
    for i, (icone, comp, anim) in (lista or ITENS).items():
        aprovada = os.path.join(R, f"tools/artes/items/{i}.png")
        if os.path.exists(aprovada):
            shutil.copyfile(aprovada, os.path.join(R, f"RP/textures/items/am/{i}.png"))
            icone = AM + i
        c = {"minecraft:icon": f"am_{i}", "minecraft:display_name": {"value": f"item.am:{i}.name"}, **comp}
        if anim:
            c["minecraft:use_animation"] = anim
            c["minecraft:use_modifiers"] = {"use_duration": 1.6 if anim == "eat" else 1.2, "movement_modifier": 0.35}
        w(f"BP/items/{i}.json", {"format_version": "1.21.60", "minecraft:item": {"description": {"identifier": f"am:{i}", "menu_category": {"category": "items"}}, "components": c}})
        tex["texture_data"][f"am_{i}"] = {"textures": icone}
    w("RP/textures/item_texture.json", tex)


# ---------------------------------------------------------------- blocos
def mat(t, metodo="opaque", **extra):
    m = {"texture": t, "render_method": metodo}
    if metodo == "alpha_test":
        m.update({"ambient_occlusion": 0.0, "face_dimming": False})
    return {"*": m, **extra}


def bloco(nome, comp, estados=None, perm=None, direcao=None, menu="items"):
    d = {"identifier": f"am:{nome}", "menu_category": {"category": menu}}
    if estados:
        d["states"] = {k: ({"values": {"min": 0, "max": v}} if isinstance(v, int) else v) for k, v in estados.items()}
    if direcao is not None:
        d["traits"] = {"minecraft:placement_direction": {"enabled_states": ["minecraft:cardinal_direction"], "y_rotation_offset": direcao}}
    b = {"description": d, "components": comp}
    if perm:
        b["permutations"] = perm
    w(f"BP/blocks/{nome}.json", {"format_version": "1.26.30", "minecraft:block": b})


GIRAR = [{"condition": f"q.block_state('minecraft:cardinal_direction') == '{d}'", "components": {"minecraft:transformation": {"rotation": [0, g, 0]}}}
         for d, g in (("north", 0), ("west", 90), ("south", 180), ("east", -90))]
TERRA = ["minecraft:grass_block", "minecraft:dirt", "minecraft:farmland", "minecraft:coarse_dirt", "minecraft:podzol", "minecraft:mud", "minecraft:dirt_with_roots", "am:terra_preta"]


def planta(textura, tique=None, comp=None, caixa=(12, 14, 12), saque=None, chao=True, cor="#3a8a3a"):
    c = {"minecraft:geometry": "minecraft:geometry.cross", "minecraft:material_instances": mat(textura, "alpha_test"), "minecraft:collision_box": False,
         "minecraft:selection_box": {"origin": [-caixa[0] / 2, 0, -caixa[2] / 2], "size": list(caixa)}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.1},
         "minecraft:destructible_by_explosion": {"explosion_resistance": 0}, "minecraft:light_dampening": 0, "minecraft:map_color": cor}
    if chao:
        c["minecraft:placement_filter"] = {"conditions": [{"allowed_faces": ["up"], "block_filter": TERRA}]}
    if tique:
        c["minecraft:tick"] = {"interval_range": tique, "looping": True}
    if comp:
        c[comp] = {}
    if saque:
        c["minecraft:loot"] = saque
    return c


def saque(nome, *linhas):
    """linhas: (item, mínimo, máximo); cada uma cai sempre."""
    w(f"BP/loot_tables/blocks/am_{nome}.json", {"pools": [{"rolls": 1, "entries": [{"type": "item", "name": i, "weight": 1, "functions": [{"function": "set_count", "count": {"min": a, "max": b}}]}]} for i, a, b in linhas]})
    return f"loot_tables/blocks/am_{nome}.json"


def geo(nome, cubos, ossos=None):
    """cubos: (osso, origem, tamanho, uv dict por face ou None = automático[, rotação, pivô])."""
    b = {}
    for osso, o, t, uv, *giro in cubos:
        if uv is None:
            u = {}
            for f, (l, a) in {"north": (t[0], t[1]), "south": (t[0], t[1]), "east": (t[2], t[1]), "west": (t[2], t[1]), "up": (t[0], t[2]), "down": (t[0], t[2])}.items():
                if l and a:
                    u[f] = {"uv": [0, 0], "uv_size": [min(16, l), min(16, a)]}
            uv = u
        b.setdefault(osso, []).append({"origin": o, "size": t, "uv": uv, **({"rotation": giro[0], "pivot": giro[1]} if giro else {})})
    w(f"RP/models/blocks/am_{nome}.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
        "description": {"identifier": f"geometry.am.{nome}", "texture_width": 16, "texture_height": 16, "visible_bounds_width": 2, "visible_bounds_height": 2, "visible_bounds_offset": [0, 0.5, 0]},
        "bones": [{"name": k, "pivot": [0, 0, 0], "cubes": v} for k, v in b.items()]}]})


def com_material(m, faces):
    return {f: {"uv": [0, 0], "uv_size": s, "material_instance": m} for f, s in faces.items()}


def blocos():
    p = os.path.join(R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    t = ter["texture_data"]
    B = "textures/blocks/am/"
    for n in ("muda_acai", "muda_cupuacu", "muda_castanheira", "telha_palha", "bandeirinhas", "rede", "panela_barro", "panela_agua"):
        t[f"am_{n}"] = {"textures": B + n}
    for n in ("cacho_acai", "fruto_cupuacu", "ourico"):
        for i in range(3):
            t[f"am_{n}_{i}"] = {"textures": f"{B}{n}_{i}"}
    for i in range(4):
        t[f"am_roca_{i}"] = {"textures": f"textures/blocks/potatoes_stage_{i}"}
    for i in range(3):
        t[f"am_guarana_{i}"] = {"textures": f"textures/blocks/sweet_berry_bush_stage{i + 1}"}
    for prefixo, quantos, chave in (("roca_mandioca", 4, "am_roca"), ("pe_guarana", 3, "am_guarana")):
        for i in range(quantos):
            aprovada = os.path.join(R, f"tools/artes/blocks/{prefixo}_{i}.png")
            if os.path.exists(aprovada):
                shutil.copyfile(aprovada, os.path.join(R, f"RP/textures/blocks/am/{prefixo}_{i}.png"))
                t[f"{chave}_{i}"] = {"textures": f"{B}{prefixo}_{i}"}
    t["am_esteio"] = {"textures": "textures/blocks/stripped_jungle_log"}
    w("RP/textures/terrain_texture.json", ter)

    # Roça de mandioca: verde devolve a maniva; madura dá raiz e mais manivas.
    verde = saque("roca_verde", ("am:maniva", 1, 1))
    madura = saque("roca_madura", ("am:mandioca", 2, 4), ("am:maniva", 1, 2))
    bloco("roca_mandioca", planta("am_roca_0", [600, 1200], "am:roca", (14, 10, 14), verde), {"am:estagio": 3},
          [{"condition": f"q.block_state('am:estagio') == {i}", "components": {"minecraft:material_instances": mat(f"am_roca_{i}", "alpha_test"), **({"minecraft:loot": madura} if i == 3 else {})}} for i in (1, 2, 3)], menu="none")
    # Pé de guaraná e frutos das árvores: 3 estágios, colhidos com um toque.
    bloco("pe_guarana", planta("am_guarana_0", [600, 1200], "am:fruto", (14, 14, 14)), {"am:maduro": 2},
          [{"condition": f"q.block_state('am:maduro') == {i}", "components": {"minecraft:material_instances": mat(f"am_guarana_{i}", "alpha_test")}} for i in (1, 2)])
    for nome, item, a, b in (("cacho_acai", "am:acai", 1, 2), ("fruto_cupuacu", "am:cupuacu", 1, 1), ("ourico", "am:castanha", 1, 2)):
        nada = saque(f"{nome}_verde", ("minecraft:stick", 0, 1))
        cheio = saque(f"{nome}_maduro", (item, a, b))
        bloco(nome, planta(f"am_{nome}_0", [600, 1200], "am:fruto", (12, 16, 12), nada, chao=False), {"am:maduro": 2},
              [{"condition": f"q.block_state('am:maduro') == {i}", "components": {"minecraft:material_instances": mat(f"am_{nome}_{i}", "alpha_test"), **({"minecraft:loot": cheio} if i == 2 else {})}} for i in (1, 2)], menu="none")
    for nome in ("muda_acai", "muda_cupuacu", "muda_castanheira"):
        bloco(nome, planta(f"am_{nome}", [900, 1800], "am:muda"))

    # Volume (ver plantas3d.py). O estágio 0 da roça continua em cruz, como a muda do jogo.
    eu = SimpleNamespace(R=R, w=w, geo=geo)
    p3.modelar(eu, "roca_mandioca", "roca_mandioca", {n: (lambda im, n=n: p3.roca(im, n)) for n in (1, 2, 3)})
    p3.modelar(eu, "pe_guarana", "pe_guarana", {n: p3.pe for n in range(3)})
    p3.modelar(eu, "cacho_acai", "cacho_acai", {0: lambda im: p3.fruto(im, 6, 7), 1: lambda im: p3.fruto(im, 7, 9), 2: lambda im: p3.fruto(im, 7, 10)})
    p3.modelar(eu, "fruto_cupuacu", "fruto_cupuacu", {0: lambda im: p3.fruto(im, 4, 5), 1: lambda im: p3.fruto(im, 5, 7), 2: lambda im: p3.fruto(im, 6, 9)})
    p3.modelar(eu, "ourico", "ourico", {0: lambda im: p3.fruto(im, 5, 5), 1: lambda im: p3.fruto(im, 6, 6), 2: lambda im: p3.fruto(im, 8, 8)})
    p3.icones(eu, {"muda_acai": "muda_acai", "muda_cupuacu": "muda_cupuacu", "muda_castanheira": "muda_castanheira", "pe_guarana": "pe_guarana_2", "bandeirinhas": "bandeirinhas"})

    # Telha de palha
    bloco("telha_palha", {"minecraft:geometry": "minecraft:geometry.full_block", "minecraft:material_instances": mat("am_telha_palha"), "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.5},
                          "minecraft:destructible_by_explosion": {"explosion_resistance": 0.5}, "minecraft:flammable": {"catch_chance_modifier": 30, "destroy_chance_modifier": 60}, "minecraft:map_color": "#c9a24e"})
    # Bandeirinhas: um plano fino no alto do bloco, dos dois lados.
    geo("bandeirinhas", [("corpo", [-8, 0, 0], [16, 16, 0], {"north": {"uv": [0, 0], "uv_size": [16, 16]}, "south": {"uv": [0, 0], "uv_size": [16, 16]}})])
    bloco("bandeirinhas", {"minecraft:geometry": "geometry.am.bandeirinhas", "minecraft:material_instances": mat("am_bandeirinhas", "alpha_test"), "minecraft:collision_box": False,
                           "minecraft:selection_box": {"origin": [-8, 7, -2], "size": [16, 9, 4]}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.1}, "minecraft:light_dampening": 0, "minecraft:map_color": "#c8303a"},
          perm=GIRAR, direcao=180)
    # Rede: dois esteios e o pano fazendo barriga (deitada de leste a oeste).
    esteio = com_material("esteio", {"north": [2, 14], "south": [2, 14], "east": [2, 14], "west": [2, 14], "up": [2, 2]})
    pano = lambda larg: {f: {"uv": [0, 0], "uv_size": s} for f, s in {"north": [larg, 1], "south": [larg, 1], "up": [larg, 12], "down": [larg, 12]}.items()}
    geo("rede", [("esteios", [-8, 0, -1], [2, 14, 2], esteio), ("esteios", [6, 0, -1], [2, 14, 2], esteio),
                 ("pano", [-6, 8, -4], [2, 1, 8], None), ("pano", [4, 8, -4], [2, 1, 8], None), ("pano", [-4, 6, -5], [2, 1, 10], None), ("pano", [2, 6, -5], [2, 1, 10], None), ("pano", [-2, 5, -6], [4, 1, 12], pano(4))])
    bloco("rede", {"minecraft:geometry": "geometry.am.rede", "minecraft:material_instances": mat("am_rede", esteio={"texture": "am_esteio", "render_method": "opaque"}),
                   "minecraft:collision_box": {"origin": [-8, 0, -6], "size": [16, 7, 12]}, "minecraft:selection_box": {"origin": [-8, 0, -6], "size": [16, 14, 12]}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.4},
                   "minecraft:light_dampening": 0, "minecraft:map_color": "#f2ead6", "am:rede": {}}, perm=GIRAR, direcao=180)
    # Panela de barro: bojo, boca e a água dentro (aparece quando tem).
    geo("panela_barro", [("bojo", [-6, 0, -6], [12, 8, 12], None), ("boca", [-7, 8, -7], [14, 2, 2], None), ("boca", [-7, 8, 5], [14, 2, 2], None), ("boca", [-7, 8, -5], [2, 2, 10], None), ("boca", [5, 8, -5], [2, 2, 10], None),
                         ("agua", [-5, 8, -5], [10, 1, 10], com_material("agua", {"up": [10, 10]}))])
    bloco("panela_barro", {"minecraft:geometry": {"identifier": "geometry.am.panela_barro", "bone_visibility": {"agua": "q.block_state('am:agua') > 0"}},
                           "minecraft:material_instances": mat("am_panela_barro", agua={"texture": "am_panela_agua", "render_method": "opaque"}),
                           "minecraft:collision_box": {"origin": [-7, 0, -7], "size": [14, 10, 14]}, "minecraft:selection_box": {"origin": [-7, 0, -7], "size": [14, 10, 14]}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.6},
                           "minecraft:light_dampening": 0, "minecraft:map_color": "#a8582e", "minecraft:tick": {"interval_range": [200, 200], "looping": True}, "am:panela": {}},
          {"am:agua": 4, "am:fervida": [False, True]})


# ---------------------------------------------------------------- receitas e nascimento natural
def solta(n, ing, res, qtd=1):
    w(f"BP/recipes/{n}.json", {"format_version": "1.20.10", "minecraft:recipe_shapeless": {"description": {"identifier": f"am:{n}"}, "tags": ["crafting_table"], "ingredients": [{"item": x} for x in ing], "unlock": {"context": "AlwaysUnlocked"}, "result": {"item": res, "count": qtd}}})


def forma(n, desenho, chave, res, qtd=1):
    w(f"BP/recipes/{n}.json", {"format_version": "1.20.10", "minecraft:recipe_shaped": {"description": {"identifier": f"am:{n}"}, "tags": ["crafting_table"], "pattern": desenho, "key": {k: {"item": v} for k, v in chave.items()}, "unlock": {"context": "AlwaysUnlocked"}, "result": {"item": res, "count": qtd}}})


def receitas():
    solta("cuia", ["minecraft:cocoa_beans", "minecraft:cocoa_beans"], "am:cuia")
    solta("cuia_tigela", ["minecraft:bowl"], "am:cuia")
    forma("panela_barro", ["C C", "CCC"], {"C": "minecraft:clay_ball"}, "am:panela_barro")
    forma("panela_lama", ["C C", "CCC"], {"C": "minecraft:mud"}, "am:panela_barro")
    solta("creme_cupuacu", ["am:cupuacu", "am:castanha", "minecraft:sugar", "minecraft:bowl"], "am:creme_cupuacu")
    solta("repelente", ["am:andiroba", "am:andiroba", "am:andiroba", "minecraft:glass_bottle"], "am:repelente")
    forma("telha_palha", ["PP", "PP"], {"P": "am:palha"}, "am:telha_palha", 2)
    solta("palha", ["minecraft:jungle_leaves"], "am:palha", 2)
    forma("rede", ["S S", "LLL"], {"S": "minecraft:stick", "L": "minecraft:string"}, "am:rede")
    solta("rede_la", ["minecraft:stick", "minecraft:stick", "minecraft:white_wool"], "am:rede")
    forma("kit_tapiri", ["TTT", "LRL", "L L"], {"T": "am:telha_palha", "L": "minecraft:jungle_log", "R": "am:rede"}, "am:kit_tapiri")
    solta("bolo_macaxeira", ["am:mandioca", "am:mandioca", "minecraft:sugar", "minecraft:egg"], "am:bolo_macaxeira")
    solta("pe_de_moleque", ["am:castanha", "am:farinha", "minecraft:sugar"], "am:pe_de_moleque", 2)
    forma("bandeirinhas", ["LLL", "PPP"], {"L": "minecraft:string", "P": "minecraft:paper"}, "am:bandeirinhas", 6)
    # Mudas: do fruto, como na vida real.
    solta("muda_acai", ["am:acai", "am:acai", "minecraft:dirt"], "am:muda_acai")
    solta("muda_cupuacu", ["am:cupuacu", "minecraft:dirt"], "am:muda_cupuacu")
    solta("muda_castanheira", ["am:castanha", "am:castanha", "minecraft:dirt"], "am:muda_castanheira")
    solta("pe_guarana", ["am:guarana", "am:guarana", "minecraft:dirt"], "am:pe_guarana")


def natureza(lista=None, bioma="jungle", chao=("minecraft:grass_block", "minecraft:dirt", "minecraft:podzol")):
    """Mudas espalhadas na selva pelo próprio jogo, antes das árvores (depois, o "chão" seria a copa). Elas viram árvore quando alguém passa por perto. 1 chance em `raro` por chunk."""
    for nome, estados, raro, grupo in lista or (("muda_acai", {}, 5, 2), ("muda_cupuacu", {}, 9, 1), ("muda_castanheira", {}, 16, 1), ("pe_guarana", {"am:maduro": 2}, 7, 2), ("roca_mandioca", {"am:estagio": 3}, 8, 3)):
        w(f"BP/features/{nome}_nat.json", {"format_version": "1.13.0", "minecraft:single_block_feature": {
            "description": {"identifier": f"am:{nome}_nat"}, "places_block": {"name": f"am:{nome}", "states": estados} if estados else f"am:{nome}",
            "enforce_placement_rules": False, "enforce_survivability_rules": False,
            "may_attach_to": {"bottom": list(chao)}, "may_replace": ["minecraft:air", "minecraft:short_grass", "minecraft:fern"]}})
        w(f"BP/feature_rules/{nome}_nat_regra.json", {"format_version": "1.13.0", "minecraft:feature_rules": {
            "description": {"identifier": f"am:{nome}_nat_regra", "places_feature": f"am:{nome}_nat"},
            "conditions": {"placement_pass": "before_surface_pass", "minecraft:biome_filter": [{"test": "has_biome_tag", "operator": "==", "value": bioma}]},
            "distribution": {"iterations": grupo, "scatter_chance": {"numerator": 1, "denominator": raro}, "x": {"distribution": "uniform", "extent": [0, 16]},
                             "y": "query.heightmap(variable.worldx, variable.worldz)", "z": {"distribution": "uniform", "extent": [0, 16]}}}})


def main():
    texturas()
    itens()
    blocos()
    receitas()
    natureza()
    print("pacote 1 gerado")


if __name__ == "__main__":
    main()
