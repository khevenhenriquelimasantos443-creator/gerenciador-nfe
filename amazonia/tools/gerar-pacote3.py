"""Pacote 3 (1.3.0): geoglifos, cerâmica, muiraquitã, terra preta e a copa das árvores. Itens, blocos, receitas e texturas
PROVISÓRIAS (a arte aprovada em tools/artes vale mais).
    python3 tools/gerar-pacote3.py   (depois npm run build)
"""
import importlib.util
import sys

sys.dont_write_bytecode = True
import json
import os

spec = importlib.util.spec_from_file_location("p1", os.path.join(os.path.dirname(os.path.abspath(__file__)), "gerar-pacote1.py"))
p1 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p1)
AM = p1.AM

CACO = ["................", "................", "......kkkk......", "....kkbBBbkk....", "...kbBBbbbbbk...", "...kbrrbbrrbk...", "..kbrbbrrbbrk...", "..kbrbrbbrbrbk..",
        "..kbbrbbbbrbbk..", "...kbbrrrrbbk...", "...kdbbbbbbk....", "....kdbbkbk.....", ".....kdk.kk.....", "......k.........", "................", "................"]
MUIRAQUITA = ["......ssss......", ".....s....s.....", ".....s....s.....", "......s..s......", ".....kkkkkk.....", "....kGwggwGk....", "....kgkggkgk....", "...kGGggggGGk...",
              "..kGgkggggkgGk..", "..kgkkggggkkgk..", "..kk.kgddgk.kk..", "...kkkgddgkkk...", "..kGgkgddgkgGk..", "..kggkkggkkggk..", "...kkk.kk.kkk...", "................"]
KIT_PONTE = ["................", "................", ".kk..........kk.", ".kBk........kBk.", ".kbkss....sskbk.", ".kbk..ssss..kbk.", ".kbk........kbk.", ".kbkkkkkkkkkkbk.",
             ".kbBbkBbkBbkbbk.", ".kbbbkbbkbbkbbk.", ".kkkkkkkkkkkkkk.", ".kbk........kbk.", ".kbk........kbk.", ".kdk........kdk.", ".kkk........kkk.", "................"]
KIT_CASA = ["......gggg......", "....ggGGGGgg....", "...gGGkkkkGGg...", "..gGkkppPpkkGg..", "..gkpPppppPpkg..", ".gkpppPppPpppkg.", ".kkkkkkkkkkkkkk.", "..kb..kBbk..bk..",
            "..kb..kBbk..bk..", ".kkkkkkBbkkkkkk.", ".kbBbbkBbkbBbbk.", ".kkkkkkBbkkkkkk.", "......kBbktt....", "......kBbk......", "......kBbktt....", ".....kkBbkk....."]
TERRA = ["aabaacaabaaabaaa", "abaaaaabcaaaacab", "aaacabaaaabaaaaa", "baaaaaacaaaabaac", "aacabaaaabacaaaa", "aaaaacabaaaaaaba", "cabaaaaaaacaabaa", "aaaacaabaaaaaaac",
         "abaaaaaaacabaaaa", "aaacabacaaaaacab", "acaaaaaaabaaaaaa", "aaabaacaaaacabaa", "baaaaaaabaaaaaac", "aacaabaaaacaabaa", "aaaaaacabaaaaaaa", "abacaaaaaaabacab"]
COM_CACOS = {2: ("....", 3, "rRe"), 3: ("", 2, "RrRe"), 4: ("", 3, "ee"), 9: ("", 10, "rRr"), 10: ("", 9, "RrRe"), 11: ("", 11, "ee"), 13: ("", 4, "Rr"), 14: ("", 4, "re"), 6: ("", 12, "wr"), 7: ("", 12, "ee")}
URNA = ["cccccccccccccccc", "cdcdcdcdcdcdcdcd", "rrrrrrrrrrrrrrrr", "crrrccccccrrrccc", "crcrcrrrrcrcrcrr", "crcccrccrcrcccrc", "crrrrrcrrcrrrrrc", "cccccccccccccccc",
        "rrrrrrrrrrrrrrrr", "ckcckcckcckcckcc", "kckkckkckkckkckk", "ckcckcckcckcckcc", "rrrrrrrrrrrrrrrr", "cccccccccccccccc", "cdccdccdccdccdcc", "dddddddddddddddd"]
VASO = ["kkkkkkkkkkkkkkkk", "bbbbbbbbbbbbbbbb", "bkkkbbkkkbbkkkbb", "bkbbbbkbbbbkbbbb", "bkbkkbkbkkbkbkkb", "bkbbkbkbbkbkbbkb", "bkkkkbkkkkbkkkkb", "bbbbbbbbbbbbbbbb",
        "wwwwwwwwwwwwwwww", "bwbbwbbwbbwbbwbb", "wbwwbwwbwwbwwbww", "bbbbbbbbbbbbbbbb", "kkkkkkkkkkkkkkkk", "bbbbbbbbbbbbbbbb", "dbbdbbdbbdbbdbbd", "dddddddddddddddd"]


def texturas():
    terra = {"a": "#2a1d16", "b": "#3a2a1f", "c": "#17100c", "r": "#a8582e", "R": "#c87848", "e": "#6e3418", "w": "#e6d8bc"}
    cacos = list(TERRA)
    for y, (_, x, s) in COM_CACOS.items():
        cacos[y] = cacos[y][:x] + s + cacos[y][x + len(s):]
    p1.arte("blocks", "terra_preta", TERRA, terra)
    p1.arte("blocks", "terra_preta_cacos", cacos, terra)
    p1.arte("blocks", "urna", URNA, {"c": "#e6d8bc", "d": "#c4b08a", "r": "#a83c24", "k": "#3a2018"})
    p1.arte("blocks", "vaso_marajoara", VASO, {"b": "#b8622f", "k": "#2e1810", "w": "#ecdcc0", "d": "#7e3e1e"})
    p1.arte("items", "caco", CACO, {"k": "#3a1c10", "b": "#b8622f", "B": "#dc8a52", "r": "#ecdcc0", "d": "#7e3e1e"})
    p1.arte("items", "muiraquita", MUIRAQUITA, {"k": "#0e3a28", "g": "#2f9a68", "G": "#66cc96", "w": "#eafff2", "d": "#1f7850", "s": "#8a6a3a"})
    madeira = {"k": "#2e1a0c", "b": "#8a5a30", "B": "#b8824c", "d": "#5e3a1c", "s": "#d8c090"}
    p1.arte("items", "kit_ponte", KIT_PONTE, madeira)
    p1.arte("items", "kit_casa_arvore", KIT_CASA, {**madeira, "g": "#2f6a28", "G": "#4f9a40", "p": "#c9a24e", "P": "#e8c878", "t": "#d8c090"})


ITENS = {
    "caco": (AM + "caco", {}, None),
    "muiraquita": (AM + "muiraquita", {"minecraft:max_stack_size": 1, "minecraft:glint": True}, None),
    "kit_ponte": (AM + "kit_ponte", {"minecraft:max_stack_size": 16}, None),
    "kit_casa_arvore": (AM + "kit_casa_arvore", {"minecraft:max_stack_size": 4}, None),
}


def pote(textura, saque, caixa=(12, 15, 12), quebrar=0.8):
    return {"minecraft:material_instances": p1.mat(textura), "minecraft:collision_box": {"origin": [-caixa[0] / 2, 0, -caixa[2] / 2], "size": list(caixa)},
            "minecraft:selection_box": {"origin": [-caixa[0] / 2, 0, -caixa[2] / 2], "size": list(caixa)}, "minecraft:destructible_by_mining": {"seconds_to_destroy": quebrar},
            "minecraft:light_dampening": 0, "minecraft:map_color": "#b8622f", **({"minecraft:loot": saque} if saque else {})}


def blocos():
    p = os.path.join(p1.R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    for n in ("terra_preta", "terra_preta_cacos", "urna", "vaso_marajoara"):
        ter["texture_data"][f"am_{n}"] = {"textures": f"textures/blocks/am/{n}"}
    p1.w("RP/textures/terrain_texture.json", ter)

    p1.bloco("terra_preta", {"minecraft:geometry": "minecraft:geometry.full_block", "minecraft:material_instances": p1.mat("am_terra_preta"), "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.6},
                             "minecraft:destructible_by_explosion": {"explosion_resistance": 0.5}, "minecraft:map_color": "#2a1d16"},
             {"am:cacos": [False, True]},
             [{"condition": "q.block_state('am:cacos') == true", "components": {"minecraft:material_instances": p1.mat("am_terra_preta_cacos"), "minecraft:loot": p1.saque("terra_preta_cacos", ("am:terra_preta", 1, 1), ("am:caco", 1, 2))}}])
    # Urna funerária marajoara: bojo largo, ombro, boca e tampa.
    p1.geo("urna", [("bojo", [-5, 0, -5], [10, 2, 10], None), ("bojo", [-6, 2, -6], [12, 7, 12], None), ("ombro", [-4, 9, -4], [8, 3, 8], None), ("tampa", [-5, 12, -5], [10, 2, 10], None), ("tampa", [-1, 14, -1], [2, 1, 2], None)])
    p1.bloco("urna", {"minecraft:geometry": "geometry.am.urna", **pote("am_urna", p1.saque("urna", ("am:caco", 1, 2))), "am:urna": {}}, {"am:oferecida": [False, True]}, menu="none")
    # Vaso marajoara: pé estreito, bojo e boca aberta.
    p1.geo("vaso_marajoara", [("pe", [-3, 0, -3], [6, 1, 6], None), ("bojo", [-5, 1, -5], [10, 7, 10], None), ("gola", [-3, 8, -3], [6, 3, 6], None),
                              ("boca", [-4, 11, -4], [8, 1, 1], None), ("boca", [-4, 11, 3], [8, 1, 1], None), ("boca", [-4, 11, -3], [1, 1, 6], None), ("boca", [3, 11, -3], [1, 1, 6], None)])
    p1.bloco("vaso_marajoara", {"minecraft:geometry": "geometry.am.vaso_marajoara", **pote("am_vaso_marajoara", None, (10, 12, 10), 0.4)})


def receitas():
    p1.solta("terra_preta", ["am:caco", "minecraft:charcoal", "minecraft:bone_meal", "minecraft:dirt", "minecraft:dirt", "minecraft:dirt", "minecraft:dirt"], "am:terra_preta", 4)
    p1.forma("vaso_marajoara", ["K K", "KCK", " C "], {"K": "am:caco", "C": "minecraft:clay_ball"}, "am:vaso_marajoara")
    p1.forma("vaso_lama", ["K K", "KCK", " C "], {"K": "am:caco", "C": "minecraft:mud"}, "am:vaso_marajoara")
    p1.forma("kit_ponte", ["S S", "PPP"], {"S": "minecraft:string", "P": "minecraft:jungle_planks"}, "am:kit_ponte")
    p1.forma("kit_ponte_cipo", ["S S", "PPP"], {"S": "minecraft:vine", "P": "minecraft:jungle_planks"}, "am:kit_ponte")
    p1.forma("kit_casa_arvore", ["TTT", "PPP", "EEE"], {"T": "am:telha_palha", "P": "minecraft:jungle_planks", "E": "minecraft:ladder"}, "am:kit_casa_arvore")


if __name__ == "__main__":
    texturas()
    p1.itens(ITENS)
    blocos()
    receitas()
    print("pacote 3 gerado")
