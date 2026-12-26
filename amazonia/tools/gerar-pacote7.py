"""Pacote 7 (1.7.0): o seringal. Seringueira (corte, tigelinha e látex), muda, defumador, péla e borracha, botas, poronga, bola,
casco e máscara da Onça-boi (os bichos ficam em gerar-bichos.py). Texturas PROVISÓRIAS: a arte aprovada em tools/artes vale mais.
    python3 tools/gerar-pacote7.py   (depois npm run build)
"""
import importlib.util
import json
import os
import random
import shutil
import sys

from PIL import Image

sys.dont_write_bytecode = True
_pasta = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, _pasta)
spec = importlib.util.spec_from_file_location("p1", os.path.join(_pasta, "gerar-pacote1.py"))
p1 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p1)
AM = p1.AM

CASCA = ["aababbaacababaab", "abaabbaabaabcaab", "bbaaabacbaaabbba", "aacbaababbaaabaa", "abbaabaaabacbaab", "aabaacbaabaabbaa", "cbaabbaaabbaaaba", "aabbaaabcaabaabb",
         "abaabcaabaabbaac", "baaabaabbaaaabaa", "aabcaabaaabbaaba", "abaabbaacbaaabba", "bbaaaabaabbcaaba", "aabbacaabaaabbaa", "abaaabbaaabaacbb", "baacbaaabbaaabaa"]
TOPO = ["dddddddddddddddd", "dmmmmmmmmmmmmmmd", "dmwwwwwwwwwwwwmd", "dmwnnnnnnnnnnwmd", "dmwnwwwwwwwwnwmd", "dmwnwnnnnnnwnwmd", "dmwnwnwwwwnwnwmd", "dmwnwnwnnwnwnwmd",
        "dmwnwnwnnwnwnwmd", "dmwnwnwwwwnwnwmd", "dmwnwnnnnnnwnwmd", "dmwnwwwwwwwwnwmd", "dmwnnnnnnnnnnwmd", "dmwwwwwwwwwwwwmd", "dmmmmmmmmmmmmmmd", "dddddddddddddddd"]


def talhos(cheio):
    """O painel do seringueiro: cortes na diagonal que descem até um canal no meio."""
    l = [list(x) for x in CASCA]
    for k in range(4):
        for i in range(6):
            y = 1 + k * 3 + i // 2
            for x in (2 + i, 13 - i):
                l[y][x], l[y + 1][x] = "o", ("L" if cheio else "s")
    for y in range(2, 14):
        l[y][7] = l[y][8] = "L" if cheio else "s"
    return ["".join(x) for x in l]


MUDA = ["................", "......gg........", ".....gGGg..gg...", "..gg..gGg.gGGg..", ".gGGg.gGggGGGg..", ".gGGGgbbgGGg....", "..gGGgbbggg.....", "...ggbbbg.......",
        "....g.bb.ggg....", "..ggggbbgGGGg...", ".gGGGgbbgGGg....", "..gggbbbbgg.....", "......bb........", "......bB........", "......bb........", "......bB........"]
BARRO = ["bbbbbbbbbbbbbbbb", "bBBbbbkbBBbbbkBb", "bbbbbbbbbbbbbbbb", "dbbkbdbbbbkdbbbb", "BbbBbbbbBbbbbkbb", "kbbbbbbkbbbbbbbb", "bbbdbbbbbdbbbdbb", "bBbbbkbbbbbkbbbb",
         "bbbbbbbbbBbbbbbb", "bBbkbbbbBBbbbbkb", "bbbbdbbbbkbbdbbb", "kbbbbbkbbbbbbbbk", "kkbbkkbbbkkbbkkb", "kkkkkkkkkkkkkkkk", "kdkkkkdkkkkkdkkk", "kkkkkkkkkkkkkkkk"]
FUMO = ["aabaabbaaabbaaba", "abbaaabbabaaabba", "bbbbbbbbbbbbbbbb", "aabaabbaabbaaaba", "aaabbaaabbaaabaa", "cccccccccccccccc", "abaaabbaaabaabba", "bbaabaaabbaabaab",
        "bbbbbbbbbbbbbbbb", "aabbaaabaabbaaab", "abaaabbaabaaabba", "cccccccccccccccc", "aabaabbaaabbaaba", "abbaaabbabaaabba", "bbbbbbbbbbbbbbbb", "aabaabbaabbaaaba"]
LATA = ["wllllllllllllllw", "lwlllllllwllllll", "llllmllllllllmll", "lllllllmllllllll", "mmmmmmmmmmmmmmmm", "llwllllllllwllll", "lllllllwllllllll", "lllmllllllllllml",
        "llllllllmlllllll", "lwllllllllllwlll", "mmmmmmmmmmmmmmmm", "lllllmllllllllll", "llllllllllwlllll", "llmllllllllllmll", "lllllllllmllllll", "mmmmmmmmmmmmmmmm"]
LEITE = ["wwwwwwwwwwwwwwww", "wwwwxwwwwwwwwwww", "wwwwwwwwwwwxwwww", "wxwwwwwwwwwwwwww"] * 4

FACA = ["................", "..........kkkk..", ".........kwwwwk.", "........kwlkkwk.", "........kwk.kwk.", ".........k.kwlk.", "..........kwlk..", ".........kwlk...",
        "........kwlk....", ".......khkk.....", "......khHk......", ".....khHk.......", "....khHk........", "...khHk.........", "...khk..........", "....k..........."]
TIGELINHA = ["................", "................", "................", "................", "...kkkkkkkkkk...", "..kwwwllllllmk..", "..kwddddddddmk..", "..kwlldddddmmk..",
             "...kwllllllmk...", "...kwllllllmk...", "...kwlllllmmk...", "....kwllllmk....", "....kwlllmmk....", ".....kkkkkk.....", "................", "................"]
LATEX = [l.replace("d", "L") for l in TIGELINHA]
PELA = ["................", "................", "......kkkkk.....", "....kkbbbbbkk...", "...kbBBbbbbbbk..", "ss.kbBbbbbbbbk..", "hsskbbbbbbccbkss", ".hhkccbbbbbbbkhs",
        "...kbbccccbbbkh.", "...kbbbbbbbddk..", "...kbbbbbbddk...", "....kkbbdddk....", "......kkkkk.....", "................", "................", "................"]
BORRACHA = ["................", "................", "................", "......kkkkkkk...", ".....kBbbbbbbk..", "....kBbbbbbbdk..", "...kBbbbbbbdk...", "..kBbbbbbbdkk...",
            "..kkkkkkkkkbk...", "..kBbbbbbbdkk...", "...kkkkkkkkkbk..", "...kBbbbbbbddk..", "....kkkkkkkkk...", "................", "................", "................"]
BOTAS = ["................", "..kkkk....kkkk..", ".kBbbk...kBbbk..", ".kBbbk...kBbbk..", ".krrrk...krrrk..", ".kBbbk...kBbbk..", ".kBbbk...kBbbk..", ".kBbbk...kBbbk..",
         ".kBbbk...kBbbk..", ".kBbbbk..kBbbbk.", ".kBbbbbk.kBbbbbk", ".kbbbbbk.kbbbbbk", ".kssssskkkssssss", ".kkkkkkk.kkkkkkk", "................", "................"]
PORONGA = ["................", ".......kk.......", "......kfFk......", ".....kfYYfk.....", "....kkfYFfkk....", "...kwkkffkkwk...", "..kwlkooookmlk..", "..kwlkoYookmlk..",
           "..kwlkooookmlk..", "...kwkkkkkkmk...", "..kkllllllllkk..", ".kLLkkkkkkkkLLk.", ".kLk........kLk.", ".kLk........kLk.", "..kLLkkkkkkLLk..", "...kkkkkkkkkk..."]
BOLA = ["................", ".....kkkkkk.....", "...kkBBbbbbkk...", "..kBBBbbbbcbbk..", "..kBBbbbbcbbbk..", ".kBBbbbbcbbbbbk.", ".kBbbbbcbbbbbbk.", ".kbbbbcbbbbbbdk.",
        ".kccccbbbbbbbdk.", ".kbbbbcccbbbddk.", ".kbbbbbbbccbddk.", "..kbbbbbbbbcdk..", "..kkbbbbbbddck..", "...kkbbddddkk...", ".....kkkkkk.....", "................"]
CASCO = ["................", "....kkkkkkk.....", "...kppPppppk....", "...kpPppsppk....", "...kppppppsk....", "..kppsppPppk....", "..kccccccccck...", "..kcCcckccccck..",
         ".kcCccckcccCck..", ".kcCccckccccck..", ".kcccckkkcccdk..", ".kcccdk.kccddk..", ".kddddk.kddddk..", "..kkkk...kkkk...", "................", "................"]
ONCA = (["..kk........kk..", ".kook......kook.", ".kaaakkkkkkaaak.", ".kaasaaaaaasaak.", "..aaasaasaasaaa.", ".asaaaaaaaaaasa.", ".aaaaaassaaaaaa.", ".aarraaaaaarraa.", ".aarRkaaaakRraa.", ".saaaakkkkaaaas.",
         "..aacckkkkccaa..", "..scccckkccccs..", "...cmmmmmmmmc...", "...cwmwmmwmwc...", "....cmmmmmmc....", ".....cccccc....."],
        {"k": "#1a120c", "o": "#4a2c18", "a": "#c8842e", "s": "#2a1a10", "r": "#ff5020", "R": "#ffd060", "c": "#ecd8ac", "m": "#4a1014", "w": "#f8f0dc"})


def vestir(nome, larg, alt, pintar):
    """Textura vestida no corpo (RP/textures/models/armor/am). A aprovada fica em tools/artes/armadura."""
    destino = os.path.join(p1.R, f"RP/textures/models/armor/am/{nome}.png")
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    aprovada = os.path.join(p1.R, f"tools/artes/armadura/{nome}.png")
    if os.path.exists(aprovada):
        return shutil.copyfile(aprovada, destino)
    im = Image.new("RGBA", (larg, alt), (0, 0, 0, 0))
    pintar(im, random.Random(nome))
    im.save(destino)


def ret(im, rnd, x, y, w, h, cor):
    c = [int(cor[i:i + 2], 16) for i in (1, 3, 5)]
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            f = 0.88 + rnd.random() * 0.2
            im.putpixel((xx, yy), tuple(min(255, int(v * f)) for v in c) + (255,))


def botas(im, rnd):
    """Perna do molde de armadura do jogo: 4x12x4 a partir de (0, 16). Cano até o joelho, friso vermelho e sola clara."""
    ret(im, rnd, 4, 16, 4, 4, "#26221f"), ret(im, rnd, 8, 16, 4, 4, "#8a6a44")
    ret(im, rnd, 0, 25, 16, 7, "#2a2623")
    ret(im, rnd, 0, 26, 16, 1, "#a83228")
    ret(im, rnd, 0, 31, 16, 1, "#8a6a44")


def poronga(im, rnd):
    ret(im, rnd, 0, 0, 36, 11, "#a8a49a")  # aro de lata em volta da cabeça
    ret(im, rnd, 0, 12, 14, 7, "#d8d4c8")  # refletor
    ret(im, rnd, 16, 12, 12, 7, "#b8862e")  # tanque de óleo
    ret(im, rnd, 32, 12, 8, 5, "#ffd060")  # chama


def texturas():
    k = "#1c1610"
    casca = {"a": "#9a9282", "b": "#877f6e", "c": "#6c6456"}
    p1.arte("blocks", "seringueira", CASCA, casca)
    p1.arte("blocks", "seringueira_topo", TOPO, {"d": "#7a7262", "m": "#a4947a", "w": "#dcc8a0", "n": "#cbb48a"})
    p1.arte("blocks", "seringueira_corte", talhos(True), {**casca, "o": "#5a3a22", "L": "#f8f4ea", "s": "#c8a478"})
    p1.arte("blocks", "seringueira_cicatriz", talhos(False), {**casca, "o": "#5e4a36", "s": "#b49a76"})
    p1.arte("blocks", "muda_seringueira", MUDA, {"g": "#1f6b34", "G": "#58b058", "b": "#8a7a5e", "B": "#6a5c44"})
    p1.arte("blocks", "defumador", BARRO, {"b": "#a05a34", "B": "#bc7448", "d": "#7a4022", "k": "#33241c"})
    p1.arte("blocks", "pela", FUMO, {"a": "#4a3626", "b": "#3a2a1e", "c": "#6a5038"})
    p1.arte("blocks", "tigelinha", LATA, {"w": "#eef0f0", "l": "#b8bcbe", "m": "#8c9296"})
    p1.arte("blocks", "latex", LEITE, {"w": "#f8f5ec", "x": "#e8e2d2"})
    p1.arte("blocks", "mascara_onca_boi", *ONCA)
    lata = {"k": "#2a2c2e", "w": "#eef2f4", "l": "#b4babe", "m": "#868e94"}
    p1.arte("items", "faca_seringa", FACA, {**lata, "h": "#8a5a30", "H": "#b07a44"})
    p1.arte("items", "tigelinha", TIGELINHA, {**lata, "d": "#5e666c"})
    p1.arte("items", "latex", LATEX, {**lata, "L": "#fbf8f0"})
    preta = {"k": k, "b": "#4a3626", "B": "#6e543c", "c": "#322318", "d": "#33251a"}
    p1.arte("items", "pela_borracha", PELA, {**preta, "s": "#b08a54", "h": "#7a5a30"})
    p1.arte("items", "borracha", BORRACHA, {**preta, "b": "#5a5048", "B": "#7e726a", "d": "#403832"})
    p1.arte("items", "botas_borracha", BOTAS, {"k": "#0e0c0b", "b": "#2e2a28", "B": "#5a5450", "r": "#b83a2e", "s": "#9a7a50"})
    p1.arte("items", "poronga", PORONGA, {**lata, "L": "#c8c4b8", "f": "#f08a20", "F": "#ffb840", "Y": "#fff0a0", "o": "#b8862e"})
    p1.arte("items", "bola_borracha", BOLA, preta)
    p1.arte("items", "casco_onca_boi", CASCO, {"k": k, "p": "#b8742a", "P": "#d49240", "s": "#2a1a10", "c": "#3a322e", "C": "#6a5e58", "d": "#26201e"})
    vestir("botas_borracha", 64, 32, botas)
    vestir("poronga", 64, 32, poronga)


ROUPA = lambda parte, protege, dura: {"minecraft:max_stack_size": 1, "minecraft:wearable": {"slot": f"slot.armor.{parte}", "protection": protege}, "minecraft:durability": {"max_durability": dura},
                                      "minecraft:enchantable": {"slot": f"armor_{parte}", "value": 9}, "minecraft:tags": {"tags": ["minecraft:is_armor"]}}
ITENS = {
    "faca_seringa": (AM + "faca_seringa", {"minecraft:max_stack_size": 1, "minecraft:hand_equipped": True, "minecraft:durability": {"max_durability": 160}, "minecraft:damage": {"value": 3}}, None),
    "tigelinha": (AM + "tigelinha", {"minecraft:max_stack_size": 16}, None),
    "latex": (AM + "latex", {}, None),
    "pela_borracha": (AM + "pela_borracha", {"minecraft:max_stack_size": 16}, None),
    "borracha": (AM + "borracha", {}, None),
    "botas_borracha": (AM + "botas_borracha", ROUPA("feet", 2, 260), None),
    "poronga": (AM + "poronga", ROUPA("head", 1, 600), None),
    "bola_borracha": (AM + "bola_borracha", {"minecraft:max_stack_size": 1}, None),
    "casco_onca_boi": (AM + "casco_onca_boi", {}, None),
}


def vestiveis():
    m = {"default": "armor", "enchanted": "armor_enchanted"}
    for nome, geometria, camada in (("botas_borracha", "geometry.player.armor.boots", "boot"), ("poronga", "geometry.am.poronga", "helmet")):
        p1.w(f"RP/attachables/am_{nome}.json", {"format_version": "1.10.0", "minecraft:attachable": {"description": {
            "identifier": f"am:{nome}", "materials": m, "textures": {"default": f"textures/models/armor/am/{nome}", "enchanted": "textures/misc/enchanted_item_glint"},
            "geometry": {"default": geometria}, "scripts": {"parent_setup": f"variable.{camada}_layer_visible = 0.0;"}, "render_controllers": ["controller.render.armor"]}}})
    # Poronga: aro na testa, refletor de lata em pé e a lamparina na frente. Os ossos têm os nomes do corpo do jogador, para acompanhar a cabeça.
    cubo = lambda o, t, uv: {"origin": o, "size": t, "uv": uv}
    p1.w("RP/models/entity/am_poronga.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
        "description": {"identifier": "geometry.am.poronga", "texture_width": 64, "texture_height": 32, "visible_bounds_width": 2, "visible_bounds_height": 3, "visible_bounds_offset": [0, 1, 0]},
        "bones": [{"name": "root", "pivot": [0, 0, 0]}, {"name": "waist", "parent": "root", "pivot": [0, 12, 0]}, {"name": "body", "parent": "waist", "pivot": [0, 24, 0]},
                  {"name": "head", "parent": "body", "pivot": [0, 24, 0], "cubes": [cubo([-4.5, 29, -4.5], [9, 2, 9], [0, 0]), cubo([-3, 29, -5.5], [6, 6, 1], [0, 12]), cubo([-1.5, 29, -8.5], [3, 3, 3], [16, 12]), cubo([-1, 32, -8], [2, 3, 2], [32, 12])]}]}]})


def blocos():
    p = os.path.join(p1.R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    for n in ("seringueira", "seringueira_topo", "seringueira_corte", "seringueira_cicatriz", "muda_seringueira", "defumador", "pela", "tigelinha", "latex", "mascara_onca_boi"):
        ter["texture_data"][f"am_{n}"] = {"textures": f"textures/blocks/am/{n}"}
    p1.w("RP/textures/terrain_texture.json", ter)
    f = lambda l, a, m=None: {"uv": [0, 0], "uv_size": [l, a], **({"material_instance": m} if m else {})}
    cheio = lambda l, a, p, m: {**{k: f(l, a, m) for k in ("north", "south")}, **{k: f(p, a, m) for k in ("east", "west")}, "up": f(l, p, m), "down": f(l, p, m)}

    # Tronco da seringueira. A frente (norte) recebe o painel de cortes; a tigelinha fica pendurada nela.
    tronco = {**{k: f(16, 16) for k in ("south", "east", "west")}, "north": f(16, 16, "frente"), "up": f(16, 16, "topo"), "down": f(16, 16, "topo")}
    copo = [("tigela", [-2.5, 1, -12.5], [5, 4, 0.5], cheio(5, 4, 1, "lata")), ("tigela", [-2.5, 1, -8.5], [5, 4, 0.5], cheio(5, 4, 1, "lata")), ("tigela", [-2.5, 1, -12], [0.5, 4, 3.5], cheio(1, 4, 4, "lata")),
            ("tigela", [2, 1, -12], [0.5, 4, 3.5], cheio(1, 4, 4, "lata")), ("tigela", [-2, 1, -12], [4, 0.5, 3.5], cheio(4, 1, 4, "lata")), ("leite", [-2, 1.5, -12], [4, 2.6, 3.5], cheio(4, 3, 4, "leite"))]
    p1.geo("seringueira", [("tronco", [-8, 0, -8], [16, 16, 16], tronco), *copo])
    m = lambda frente: {"*": {"texture": "am_seringueira", "render_method": "opaque"}, "topo": {"texture": "am_seringueira_topo", "render_method": "opaque"}, "frente": {"texture": frente, "render_method": "opaque"},
                        "lata": {"texture": "am_tigelinha", "render_method": "opaque"}, "leite": {"texture": "am_latex", "render_method": "opaque"}}
    p1.bloco("seringueira", {"minecraft:geometry": {"identifier": "geometry.am.seringueira", "bone_visibility": {"tigela": "q.block_state('am:tigela') == true", "leite": "q.block_state('am:tigela') == true && q.block_state('am:corte') == 2"}},
                             "minecraft:material_instances": m("am_seringueira"), "minecraft:destructible_by_mining": {"seconds_to_destroy": 2.0, "item_specific_speeds": [{"item": {"tags": "q.any_tag('minecraft:is_axe')"}, "destroy_speed": 6.0}]}, "minecraft:destructible_by_explosion": {"explosion_resistance": 2},
                             "minecraft:flammable": {"catch_chance_modifier": 5, "destroy_chance_modifier": 5}, "minecraft:map_color": "#9a9282", "minecraft:tick": {"interval_range": [500, 900], "looping": True}, "am:seringueira": {}},
             {"am:corte": 3, "am:lado": 3, "am:tigela": [False, True]},
             [{"condition": f"q.block_state('am:lado') == {i}", "components": {"minecraft:transformation": {"rotation": [0, g, 0]}}} for i, g in ((1, 90), (2, 180), (3, -90))]
             + [{"condition": f"q.block_state('am:corte') == {i}", "components": {"minecraft:material_instances": m(t)}} for i, t in ((1, "am_seringueira_corte"), (2, "am_seringueira_corte"), (3, "am_seringueira_cicatriz"))])
    p1.bloco("muda_seringueira", p1.planta("am_muda_seringueira", [900, 1800], "am:muda"))

    # Defumador: boião de barro com a boca estreita; a péla gira num pau, em cima da fumaça, e engorda a cada mão de látex.
    c8 = lambda t, mm=None: {k: f(min(16, a), min(16, b), mm) for k, (a, b) in {"north": (t[0], t[1]), "south": (t[0], t[1]), "east": (t[2], t[1]), "west": (t[2], t[1]), "up": (t[0], t[2]), "down": (t[0], t[2])}.items()}
    cubo = lambda osso, o, t, mm=None: (osso, o, t, c8(t, mm))
    pelas = [cubo(f"pela{i}", [-l / 2, 13 - a / 2, -a / 2], [l, a, a], "pela") for i, (l, a) in enumerate(((4, 3), (5, 5), (6, 6), (7, 8)), 1)]
    p1.geo("defumador", [cubo("corpo", [-7, 0, -7], [14, 3, 14]), cubo("corpo", [-5, 3, -5], [10, 3, 10]), cubo("corpo", [-3, 6, -3], [6, 2, 6]), cubo("corpo", [-8, 0, -1], [1, 14, 2], "pau"), cubo("corpo", [7, 0, -1], [1, 14, 2], "pau"),
                         cubo("pau", [-7, 12.5, -0.5], [14, 1, 1], "pau"), *pelas])
    p1.bloco("defumador", {"minecraft:geometry": {"identifier": "geometry.am.defumador", "bone_visibility": {f"pela{i}": f"q.block_state('am:pela') == {i}" for i in range(1, 5)}},
                           "minecraft:material_instances": {"*": {"texture": "am_defumador", "render_method": "opaque"}, "pau": {"texture": "am_esteio", "render_method": "opaque"}, "pela": {"texture": "am_pela", "render_method": "opaque"}},
                           "minecraft:collision_box": {"origin": [-7, 0, -7], "size": [14, 8, 14]}, "minecraft:selection_box": {"origin": [-8, 0, -7], "size": [16, 16, 14]}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.8},
                           "minecraft:light_dampening": 0, "minecraft:map_color": "#a05a34", "minecraft:tick": {"interval_range": [60, 100], "looping": True}, "am:defumador": {}}, {"am:pela": 4})
    # A máscara é igual às outras (gerar-pacote5.py), com a cara da Onça-boi.
    molde = json.load(open(os.path.join(p1.R, "BP/blocks/mascara_capelobo.json"), encoding="utf8"))
    p1.w("BP/blocks/mascara_onca_boi.json", json.loads(json.dumps(molde).replace("mascara_capelobo", "mascara_onca_boi")))


def receitas():
    ferro, pau = "minecraft:iron_ingot", "minecraft:stick"
    p1.forma("faca_seringa", ["FF", " G"], {"F": ferro, "G": pau}, "am:faca_seringa")
    p1.solta("tigelinha", [ferro], "am:tigelinha", 4)
    p1.solta("muda_seringueira", ["am:latex", "minecraft:jungle_sapling"], "am:muda_seringueira")
    p1.forma("defumador", ["G G", "BGB", "BBB"], {"B": "minecraft:clay_ball", "G": pau}, "am:defumador")
    p1.forma("defumador_lama", ["G G", "BGB", "BBB"], {"B": "minecraft:mud", "G": pau}, "am:defumador")
    p1.solta("borracha", ["am:pela_borracha"], "am:borracha", 4)
    p1.forma("botas_borracha", ["B B", "B B"], {"B": "am:borracha"}, "am:botas_borracha")
    p1.forma("poronga", [" T ", "FAF"], {"T": "minecraft:torch", "F": ferro, "A": "am:andiroba"}, "am:poronga")
    p1.solta("bola_borracha", ["am:pela_borracha", "am:latex"], "am:bola_borracha")
    p1.solta("bola_slime", ["am:borracha", "am:borracha"], "minecraft:slime_ball")  # sem slimes no mundo, a borracha faz as vezes
    p1.solta("tabuas_seringueira", ["am:seringueira"], "minecraft:jungle_planks", 4)
    p1.forma("mascara_onca_boi", ["TTT", "TXT", "G G"], {"T": "minecraft:jungle_planks", "X": "am:casco_onca_boi", "G": pau}, "am:mascara_onca_boi")


if __name__ == "__main__":
    texturas()
    p1.itens(ITENS)
    vestiveis()
    blocos()
    p1.p3.icones(p1, {"mascara_onca_boi": "mascara_onca_boi", "muda_seringueira": "muda_seringueira"})
    receitas()
    p1.natureza([("muda_seringueira", {}, 5, 2)])
    print("pacote 7 gerado")
