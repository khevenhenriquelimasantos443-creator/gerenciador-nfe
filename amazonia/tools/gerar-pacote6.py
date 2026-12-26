"""Pacote 6 (1.6.0): o fundo do rio. Tarrafa, filhote e ninho de tartaruga, ferrão, leite de castanha, búzio, bigode do Ipupiara,
cuia encantada e a máscara do Ipupiara (os bichos ficam em gerar-bichos.py). Texturas PROVISÓRIAS: a arte aprovada em tools/artes vale mais.
    python3 tools/gerar-pacote6.py   (depois npm run build)
"""
import importlib.util
import json
import os
import sys

sys.dont_write_bytecode = True
_pasta = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, _pasta)
spec = importlib.util.spec_from_file_location("p1", os.path.join(_pasta, "gerar-pacote1.py"))
p1 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p1)
AM = p1.AM

TARRAFA = [".......kk.......", "......krrk......", ".......kk.......", "......w..w......", ".....w.ww.w.....", "....w.w..w.w....", "...w.w.ww.w.w...", "...ww.w..w.ww...",
           "..w.ww.ww.ww.w..", "..ww.ww..ww.ww..", ".w.ww.wwww.ww.w.", ".ww.ww.ww.ww.ww.", "w.ww.ww..ww.ww.w", "k.k.k.k..k.k.k.k", "p.p.p.p..p.p.p.p", "................"]
FILHOTE = ["................", "................", "................", ".....kkkkkk.....", "....kcCcCcck....", "...kcCccccCck...", "..kccccCcccCck..", ".kkcCccccCcck...",
           "kgGkccCccccckkk.", "kgokkcccccckgGgk", "kggGkkkkkkkkggk.", ".kkk.kgGk.kgGk..", ".....kggk.kggk..", "......kk...kk...", "................", "................"]
FERRAO = ["................", ".............kk.", "............kwk.", "...........kwbk.", "..........kwbk..", ".........kwbkk..", "........kwbk.k..", ".......kwbkk....",
          "......kwbk.k....", ".....kwbkk......", "....kwbk.k......", "...kpbkk........", "..kppk..........", ".kppk...........", ".kkk............", "................"]
CUIA = ["................", "................", "................", "................", "..kkkkkkkkkkkk..", ".kLLlLLLLLlLLLk.", ".kbLLLLLLLLLLbk.", ".kbbbbbbbbbbbbk.",
        ".kbeBbbbbbbBebk.", "..kbeebbbbeebk..", "..kbbBeeeeBbbk..", "...kbbbbbbbbk...", "....kbbbbbbk....", ".....kkkkkk.....", "................", "................"]
BUZIO = ["................", "...........kk...", "..........kyk...", ".........kyYk...", "......kkkyYsk...", "....kkyYYyYsk...", "...kyYYyYYysk...", "..kyYyYYyYYsk...",
         "..kYYYyYyYysk...", ".kyYrrrYYYysk...", ".kYrdddrYyysk...", ".kYrddddrysk....", ".kyYrdddrsk.....", "..kyYrrrsk......", "...kksskk.......", ".....kk........."]
BIGODE = ["................", "..kk........kk..", ".kwwk......kwwk.", ".kwbk......kbwk.", ".kbbk......kbbk.", "..kbbk....kbbk..", "..kbbk....kbbk..", "...kbbk..kbbk...",
          "...kbsbkkbsbk...", "....kbssssbk....", ".....ktTTtk.....", ".....kTttTk.....", "......ktTk......", ".......kk.......", "................", "................"]
AREIA = ["sssSsssssssSssss", "sSssssdssssssssS", "ssssssssssSsssss", "sssdssssssssdsss"] * 4
OVOS = ["ssssssssssssssss", "sssooossssooosss", "ssoOOwossoOOwoss", "ssoOwwossoOwwoss", "ssowwwossowwwoss", "sssooosooosoosss", "ssssssoOOwosssss", "sooosoOwwoossoss",
        "oOOwoowwwosoOoos", "oOwwosooossoOwos", "owwwossssssowwos", "sooossooossooosS", "ssssoOOwosssssss", "ssssowwwosssssss", "sssssooossssSsss", "ssssssssssssssss"]
CASCAS = ["ssssssssssssssss", "ssswsssssswsssss", "sswddwssswddwsss", "ssddddsssddddsss", "sssddsssssddssss", "ssssssswssssssss", "sssssswddwssswss", "sswssddddddswdds",
          "swddssddddssddds", "sddddssddsssddss", "ssddssssssssssss", "ssssswsssswsssss", "sssswddwswddwsss", "ssssddddsddddsss", "sssssddssSddssSs", "ssssssssssssssss"]
IPUPIARA = (["......cccc......", ".....cccccc.....", "...ggcRccRcgg...", "..gggggccggggg..", "..ggGgggggGggg..", ".gggggggggggggg.", ".ggooogggggooogg", ".ggoykgggggkyogg", ".gggooggssggoogg", "..ggggssssssggg.",
             ".b.ggsnssnssgg.b", ".bb.gmmmmmmmg.bb", "..b.gmwmwmwmg.b.", "..bb.gmmmmmg.bb.", "...b..ggggg..b..", "..bb...ggg...bb."],
            {"c": "#c8503a", "R": "#e87850", "g": "#2e6464", "G": "#4a8a84", "o": "#163434", "y": "#f8e860", "k": "#0c1a1a", "s": "#6a9a90", "n": "#1c3e3e", "b": "#e8d8a8", "m": "#3a1014", "w": "#f4ecd8"})


def texturas():
    k = "#24180f"
    p1.arte("items", "tarrafa", TARRAFA, {"k": "#5a4630", "r": "#8a6a40", "w": "#dcd4bc", "p": "#6a6e74"})
    p1.arte("items", "filhote_tartaruga", FILHOTE, {"k": "#22200f", "c": "#5a6a34", "C": "#83964a", "g": "#7c8450", "G": "#a4ac70", "o": "#101008"})
    p1.arte("items", "ferrao_arraia", FERRAO, {"k": "#3a2a1a", "w": "#fff8e4", "b": "#d8c8a0", "p": "#7a3a6a"})
    cuia = {"k": k, "b": "#8a5a2e", "B": "#b07a40", "e": "#5a3818"}
    p1.arte("items", "leite_castanha", CUIA, {**cuia, "L": "#f6eedc", "l": "#ffffff"})
    p1.arte("items", "cuia_encantada", CUIA, {**cuia, "b": "#2a6a72", "B": "#4aa0a0", "e": "#f2c84a", "k": "#10282c", "L": "#5ac8f0", "l": "#d8f8ff"})
    p1.arte("items", "buzio", BUZIO, {"k": "#4a2a1c", "y": "#f0dcb4", "Y": "#d8a878", "s": "#a87450", "r": "#e89a94", "d": "#b85a60"})
    p1.arte("items", "bigode_ipupiara", BIGODE, {"k": "#1c2a2a", "w": "#fff4d0", "b": "#e0cc98", "s": "#6a9a90", "t": "#2e6464", "T": "#4a8a84"})
    areia = {"s": "#dccf98", "S": "#ece2b4", "d": "#c4b47c"}
    p1.arte("blocks", "ninho_areia", AREIA, areia)
    p1.arte("blocks", "ninho_ovos", OVOS, {**areia, "o": "#a89a6a", "O": "#ffffff", "w": "#ece6d4"})
    p1.arte("blocks", "ninho_aberto", CASCAS, {**areia, "w": "#f8f4e8", "d": "#6a5a34"})
    p1.arte("blocks", "mascara_ipupiara", *IPUPIARA)


BEBER = lambda n, vira, pilha: {"minecraft:food": {"nutrition": n, "saturation_modifier": 0.3 if n else 0.0, "can_always_eat": True, "using_converts_to": vira}, "minecraft:max_stack_size": pilha}
ITENS = {
    "tarrafa": (AM + "tarrafa", {"minecraft:max_stack_size": 1, "minecraft:durability": {"max_durability": 96}}, None),
    "filhote_tartaruga": (AM + "filhote_tartaruga", {"minecraft:max_stack_size": 16}, None),
    "ferrao_arraia": (AM + "ferrao_arraia", {}, None),
    "leite_castanha": (AM + "leite_castanha", BEBER(2, "am:cuia", 16), "drink"),
    "buzio": (AM + "buzio", {"minecraft:max_stack_size": 1, "minecraft:glint": True}, None),
    "bigode_ipupiara": (AM + "bigode_ipupiara", {}, None),
    "cuia_encantada": (AM + "cuia_encantada", {**BEBER(0, "am:cuia_encantada", 1), "minecraft:glint": True}, "drink"),
}


def blocos():
    p = os.path.join(p1.R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    for n in ("ninho_areia", "ninho_ovos", "ninho_aberto", "mascara_ipupiara"):
        ter["texture_data"][f"am_{n}"] = {"textures": f"textures/blocks/am/{n}"}
    p1.w("RP/textures/terrain_texture.json", ter)
    # Ninho: monte de areia em dois degraus, com os ovos à mostra em cima.
    f = lambda l, a, m=None: {"uv": [0, 0], "uv_size": [l, a], **({"material_instance": m} if m else {})}
    monte = lambda l, a, topo: {**{k: f(l, a) for k in ("north", "south", "east", "west")}, "up": f(l, l, topo), "down": f(l, l)}
    p1.geo("ninho", [("corpo", [-7, 0, -7], [14, 2, 14], monte(14, 2, None)), ("corpo", [-5, 2, -5], [10, 2, 10], {**monte(10, 2, "topo"), "up": {"uv": [3, 3], "uv_size": [10, 10], "material_instance": "topo"}})])
    mat = lambda topo: {"*": {"texture": "am_ninho_areia", "render_method": "opaque"}, "topo": {"texture": topo, "render_method": "opaque"}}
    p1.bloco("ninho_tartaruga", {"minecraft:geometry": "geometry.am.ninho", "minecraft:material_instances": mat("am_ninho_ovos"), "minecraft:collision_box": {"origin": [-7, 0, -7], "size": [14, 3, 14]},
                                 "minecraft:selection_box": {"origin": [-7, 0, -7], "size": [14, 5, 14]}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.6}, "minecraft:light_dampening": 0, "minecraft:map_color": "#dccf98",
                                 "minecraft:loot": p1.saque("ninho_tartaruga", ("minecraft:sand", 1, 1)), "minecraft:tick": {"interval_range": [600, 1000], "looping": True}, "am:ninho": {}},
             {"am:aberto": [False, True]}, [{"condition": "q.block_state('am:aberto') == true", "components": {"minecraft:material_instances": mat("am_ninho_aberto")}}])
    # A máscara é igual às outras (gerar-pacote5.py), com o rosto do Ipupiara.
    molde = json.load(open(os.path.join(p1.R, "BP/blocks/mascara_capelobo.json"), encoding="utf8"))
    p1.w("BP/blocks/mascara_ipupiara.json", json.loads(json.dumps(molde).replace("mascara_capelobo", "mascara_ipupiara")))


def receitas():
    p1.forma("tarrafa", ["LCL", "LLL", "P P"], {"L": "minecraft:string", "C": "minecraft:stick", "P": "minecraft:clay_ball"}, "am:tarrafa")
    p1.solta("leite_castanha", ["am:castanha"] * 4 + ["am:cuia_agua"], "am:leite_castanha")
    p1.solta("dardo_ferrao", ["am:ferrao_arraia"] + ["am:dardo"] * 4, "am:dardo_veneno", 4)
    p1.solta("cuia_encantada", ["am:cuia", "am:bigode_ipupiara", "minecraft:prismarine_crystals"], "am:cuia_encantada")
    p1.solta("buzio", ["minecraft:nautilus_shell", "am:escama_iara", "am:escama_cobra"], "am:buzio")  # para quem perdeu o do Honorato
    p1.forma("mascara_ipupiara", ["TTT", "TXT", "G G"], {"T": "minecraft:jungle_planks", "X": "am:bigode_ipupiara", "G": "minecraft:stick"}, "am:mascara_ipupiara")


if __name__ == "__main__":
    texturas()
    p1.itens(ITENS)
    blocos()
    p1.p3.icones(p1, {"mascara_ipupiara": "mascara_ipupiara"})
    receitas()
    print("pacote 6 gerado")
