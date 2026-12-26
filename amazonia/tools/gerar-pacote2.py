"""Pacote 2 (1.2.0): Matinta Pereira, Boitatá, Anhangá e vitória-régia. Itens, blocos, receitas, café nativo e as
texturas PROVISÓRIAS. Usa as funções do pacote 1. Arte aprovada em tools/artes/{blocks,items} vale mais.
    python3 tools/gerar-pacote2.py   (depois npm run build)
"""
import importlib.util
import json
import os
import shutil

_s = importlib.util.spec_from_file_location("p1", os.path.join(os.path.dirname(os.path.abspath(__file__)), "gerar-pacote1.py"))
p1 = importlib.util.module_from_spec(_s)
_s.loader.exec_module(p1)
AM = p1.AM

CAFEZAL = ["................", "......gg........", "....gGGgg.gg....", "..ggGGgbgGGGg...", ".gGGgbGGGgbGGg..", ".gGgGGGgbGGgGg..", "..ggbGgGGGGbg...", ".gGGGgbgGGgGGg..",
           ".gGgbGGGbgGGbg..", "..gGGGgGGGgGg...", "...ggbgtgbgg....", ".....ggtgg......", ".......t........", ".......tT.......", ".......t........", "......tTt......."]
FOLHA = ["...rrrrrrrrrr...", ".rrgggGggGgggrr.", ".rgGgggnnggggGr.", "rggggGgnnggGgggr", "rgGnggggnggggngr", "rgggnngGngGnnggr", "rGggggnnnnnggggr", "rggnnnnnbnnnnnGr",
         "rgGgggnnnnnggggr", "rggGgnngnGgnnGgr", "rggnnggGngggnngr", "rGgggGggnggGgggr", "rrggggGgnnggggrr", ".rgGgggnnggGggr.", ".rrggggnGggggrr.", "...rrrrrrrrrr..."]
BOTAO = ["................", "................", "................", "................", "................", "................", ".......pp.......", "......pPPp......",
         "......pPPp......", ".....gpPPpg.....", ".....gpPPpg.....", ".....ggppgg.....", "......gggg......", ".......gg.......", ".......gg.......", ".......gg......."]
FLOR = ["................", "................", "................", ".......pp.......", "...pp.pPPp.pp...", "...pPppPPppPp...", "....pPPPPPPp....", ".pp.pPPccPPp.pp.",
        ".pPPpPccccPpPPp.", "..pPPPcCCcPPPp..", "...pPPPccPPPp...", "....pppPPppp....", ".....gggggg.....", ".......gg.......", ".......gg.......", ".......gg......."]
GRAO = ["................", "................", ".....rrr........", "....rRRrr..rrr..", "....rRrrr.rRRrr.", "....rrrrd.rRrrr.", ".....rrd..rrrrd.", "...........rrd..",
        "...rrr..rrr.....", "..rRRrrrRRrr....", "..rRrrrrRrrr....", "..rrrrdrrrrd....", "...rrd..rrd.....", "................", "................", "................"]
TIGELA = p1.TIGELA
PENA = ["................", "............kk..", "..........kkPk..", ".........kPPak..", "........kPPak...", ".......kPPaPk...", "......kPPaPk....", ".....kPPaPPk....",
        "....kPPaPPk.....", "....kPaPPk......", "...kPaPPk.......", "...kaPkk........", "..kakk..........", "..kk............", ".kk.............", "................"]
BRASA = ["................", "......l.........", ".....ll...l.....", ".....lyl..ll....", "....lyyl.lyl....", "...lyywyllyl....", "...lywwwyyyl....", "..loywwwwyol....",
         "..kooywwyook....", "..kkooyyookk....", ".krkkooookkrk...", ".kkrkkookkrkk...", "..kkkrkkrkkk....", "...kkkkkkkk.....", "................", "................"]
PELO = ["................", "....w....w......", "...ww.w..ww..w..", "...wWwww.wWwww..", "..wwWWwwwWWwW...", "..wWWWWwWWWWw...", "...wWWWWWWWw....", "...wWWWWWWWw....",
        "....wWWWWWw.....", ".....rrrrr......", ".....rRRRr......", ".....rrrrr......", "....wWWWWWw.....", "....wWwWwWw.....", ".....w.w.w......", "................"]
AMULETO = ["....ss....ss....", "...s........s...", "..s..........s..", "..s..........s..", "..s..........s..", "...s........s...", "....s......s....", ".....sbbbbs.....",
           ".....bWWWWb.....", "....bWrWWrWb....", "....bWWWWWWb....", "....bWWWWWWb....", ".....bWWWWb.....", "......bWWb......", ".......bb.......", "................"]
COLAR = ["....ss....ss....", "...s........s...", "..s..........s..", "..s..........s..", "..y..........y..", "...s........s...", "....y......y....", ".....sywwys.....",
         ".....wWWWWw.....", "....wWWwwWWw....", "....wWww.wWw....", "....wWWw.wWw....", "....wWWWwWWw....", ".....wWWWWw.....", "......wwww......", "................"]
MUDA_V = ["................", "................", "......gggg......", "....ggGGGGgg....", "...gGGGnnGGGg...", "...gGGnGGnGGg...", "....ggGGGGgg....", "......gggg......",
          ".......tt.......", "......tt........", "......tt........", ".....rttr.......", "....r.tt.r......", "...r.r.t..r.....", "....r..r.r......", "................"]
BRASEIRO = ["bbbbbbbbbbbbbbbb", "bBBbbbbBBbbbbbBb", "eeeeeeeeeeeeeeee", "bbbbbbbbbbbbbbbb", "bBbbbbbbBBbbbbbb", "dddddddddddddddd"] + ["bbbbbbbbbbbbbbbb"] * 10
FOGO = ["yoyyowyyoyywoyyo", "oywwyyoyywwyyooy", "ywwwyoooywwwyoyy", "yywyyorroyywyyoy", "oyyyorrrroyyyyoo", "ooyyyorroyyywwyo", "yoyywyyooyywwwyy", "yyywwwyyoyyywyyo"] * 2


def texturas():
    v = {"g": "#3f7a34", "G": "#5a9a48", "t": "#6b4a2a", "T": "#8a6238"}
    for i, b in enumerate(("#f4f0e0", "#7aa03a", "#c02a2a")):  # flor branca, grão verde, grão vermelho
        p1.arte("blocks", f"pe_cafe_{i}", CAFEZAL, {**v, "b": b})
    p1.arte("blocks", "vitoria_regia", FOLHA, {"r": "#8a3a4a", "g": "#4a8a3a", "G": "#62a64c", "n": "#86bc62", "b": "#b8d888"})
    p1.arte("blocks", "vitoria_borda", ["cccccccccccccccc", "rrrrrrrrrrrrrrrr", "rRrrrRrrrRrrrRrr", "dddddddddddddddd"] * 4, {"c": "#6aa04c", "r": "#8a3a4a", "R": "#a85464", "d": "#5e2632"})
    p1.arte("blocks", "vitoria_botao", BOTAO, {"p": "#c86a86", "P": "#f0c0cc", "g": "#4a7a3a"})
    p1.arte("blocks", "vitoria_branca", FLOR, {"p": "#d8d4e0", "P": "#ffffff", "c": "#f0d060", "C": "#d89a30", "g": "#4a7a3a"})
    p1.arte("blocks", "vitoria_rosa", FLOR, {"p": "#c04878", "P": "#f08ab0", "c": "#f0c050", "C": "#c87a28", "g": "#4a7a3a"})
    p1.arte("blocks", "lume_barro", BRASEIRO, {"b": "#a8582e", "B": "#c87848", "e": "#6e3418", "d": "#7e3e1e"})
    p1.arte("blocks", "lume_brasa", FOGO, {"y": "#ffb020", "o": "#f07018", "w": "#fff0a0", "r": "#c03a14"})
    p1.arte("items", "cafe_grao", GRAO, {"r": "#b02828", "R": "#e06a5a", "d": "#701818"})
    p1.arte("items", "cafe", TIGELA, {"k": "#3a2414", "l": "#2a1408", "L": "#6a4224", "m": "#8a5a30", "M": "#6a4222"})
    p1.arte("items", "banho_cheiro", TIGELA, {"k": "#3a2414", "l": "#7ab86a", "L": "#f0a0c0", "m": "#8a5a30", "M": "#6a4222"})
    p1.arte("items", "pena_matinta", PENA, {"k": "#120e18", "P": "#3a3048", "a": "#8a7aa0"})
    p1.arte("items", "brasa_boitata", BRASA, {"l": "#ff9a20", "y": "#ffd040", "w": "#fff8d0", "o": "#e85a14", "k": "#3a2018", "r": "#c03a14"})
    p1.arte("items", "pelo_anhanga", PELO, {"w": "#c4c8d4", "W": "#f8faff", "r": "#8a2a1a", "R": "#c84a2a"})
    p1.arte("items", "amuleto_anhanga", AMULETO, {"s": "#7a5a34", "b": "#8a8ea0", "W": "#f4f6fc", "r": "#ff3a10"})
    p1.arte("items", "muda_vitoria", MUDA_V, {"g": "#3a7030", "G": "#5a9a48", "n": "#8ac068", "t": "#7a4a3a", "r": "#c0a070"})
    p1.arte("items", "flor_naia", FLOR, {"p": "#a8b8f0", "P": "#f4f8ff", "c": "#fff0a0", "C": "#f0d060", "g": "#4a7a5a"})
    p1.arte("items", "colar_jaci", COLAR, {"s": "#8a6a3a", "y": "#e8b83a", "w": "#a8b8e0", "W": "#f0f4ff"})


ITENS = {
    "cafe_grao": (AM + "cafe_grao", {}, None),
    "cafe": (AM + "cafe", {**p1.COMIDA(1, 0.2, p1.BEBER), "minecraft:max_stack_size": 16}, "drink"),
    "banho_cheiro": (AM + "banho_cheiro", {"minecraft:max_stack_size": 16}, None),
    "pena_matinta": (AM + "pena_matinta", {"minecraft:max_stack_size": 16}, None),
    "brasa_boitata": (AM + "brasa_boitata", {"minecraft:fuel": {"duration": 800.0}}, None),
    "pelo_anhanga": (AM + "pelo_anhanga", {}, None),
    "amuleto_anhanga": (AM + "amuleto_anhanga", {"minecraft:max_stack_size": 1}, None),
    "muda_vitoria": (AM + "muda_vitoria", {}, None),
    "flor_naia": (AM + "flor_naia", {"minecraft:glint": True}, None),
    "colar_jaci": (AM + "colar_jaci", {"minecraft:max_stack_size": 1, "minecraft:glint": True}, None),
}


def blocos():
    p = os.path.join(p1.R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    for n in ("pe_cafe_0", "pe_cafe_1", "pe_cafe_2", "vitoria_regia", "vitoria_borda", "vitoria_botao", "vitoria_branca", "vitoria_rosa", "lume_barro", "lume_brasa"):
        ter["texture_data"][f"am_{n}"] = {"textures": f"textures/blocks/am/{n}"}
    p1.w("RP/textures/terrain_texture.json", ter)

    p1.bloco("pe_cafe", p1.planta("am_pe_cafe_0", [600, 1200], "am:fruto", (14, 14, 14)), {"am:maduro": 2},
             [{"condition": f"q.block_state('am:maduro') == {i}", "components": {"minecraft:material_instances": p1.mat(f"am_pe_cafe_{i}", "alpha_test")}} for i in (1, 2)])

    # Vitória-régia: folha de 24x24 (maior que o bloco), borda levantada e a flor em cruz no meio, uma por estado.
    cheio = {"uv": [0, 0], "uv_size": [16, 16]}
    borda = {"uv": [0, 0], "uv_size": [16, 2], "material_instance": "borda"}
    ponta = {"uv": [0, 0], "uv_size": [1, 2], "material_instance": "borda"}
    cubos = [("folha", [-12, 0, -12], [24, 1, 24], {"up": cheio, "down": cheio, "north": {**borda, "uv_size": [16, 1]}, "south": {**borda, "uv_size": [16, 1]}, "east": {**borda, "uv_size": [16, 1]}, "west": {**borda, "uv_size": [16, 1]}})]
    topo = {"uv": [0, 0], "uv_size": [16, 1], "material_instance": "borda"}
    for z in (-12, 11):
        cubos.append(("folha", [-12, 1, z], [24, 2, 1], {"north": borda, "south": borda, "east": ponta, "west": ponta, "up": topo}))
    for x in (-12, 11):
        cubos.append(("folha", [x, 1, -11], [1, 2, 22], {"east": borda, "west": borda, "up": {**topo, "uv_size": [1, 16]}}))
    for osso in ("botao", "branca", "rosa"):
        f = {**cheio, "material_instance": osso}
        cubos.append((osso, [-6, 1, 0], [12, 12, 0], {"north": f, "south": f}))
        cubos.append((osso, [0, 1, -6], [0, 12, 12], {"east": f, "west": f}))
    p1.geo("vitoria_regia", cubos)
    flor = lambda n: {"texture": f"am_vitoria_{n}", "render_method": "alpha_test", "ambient_occlusion": 0.0, "face_dimming": False}
    p1.bloco("vitoria_regia", {
        "minecraft:geometry": {"identifier": "geometry.am.vitoria_regia", "bone_visibility": {o: f"q.block_state('am:flor') == {i}" for i, o in enumerate(("botao", "branca", "rosa"), 1)}},
        "minecraft:material_instances": p1.mat("am_vitoria_regia", "alpha_test", borda={"texture": "am_vitoria_borda", "render_method": "alpha_test"}, botao=flor("botao"), branca=flor("branca"), rosa=flor("rosa")),
        "minecraft:collision_box": {"origin": [-8, 0, -8], "size": [16, 1, 16]}, "minecraft:selection_box": {"origin": [-8, 0, -8], "size": [16, 4, 16]},
        "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.2}, "minecraft:light_dampening": 0, "minecraft:map_color": "#4a8a3a",
        "minecraft:loot": p1.saque("vitoria_regia", ("am:muda_vitoria", 1, 1)), "minecraft:tick": {"interval_range": [600, 1200], "looping": True}, "am:vitoria": {}},
        {"am:flor": 3}, [{"condition": "q.block_state('am:flor') >= 2", "components": {"minecraft:light_emission": 5}}], menu="none")

    # Lume do Boitatá: um braseiro de barro que nunca apaga. Ilumina, ferve a panela em cima dele e espanta mosquito.
    lado = lambda l, a, m=None: {"uv": [0, 0], "uv_size": [l, a], **({"material_instance": m} if m else {})}
    p1.geo("lume_boitata", [("pe", [-3, 0, -3], [6, 2, 6], None), ("bojo", [-6, 2, -6], [12, 5, 12], None),
                            ("brasa", [-5, 7, -5], [10, 2, 10], {**{f: lado(10, 2, "brasa") for f in ("north", "south", "east", "west")}, "up": lado(10, 10, "brasa")}),
                            ("brasa", [-3, 9, -3], [6, 2, 6], {**{f: lado(6, 2, "brasa") for f in ("north", "south", "east", "west")}, "up": lado(6, 6, "brasa")})])
    p1.bloco("lume_boitata", {
        "minecraft:geometry": "geometry.am.lume_boitata",
        "minecraft:material_instances": p1.mat("am_lume_barro", brasa={"texture": "am_lume_brasa", "render_method": "opaque", "ambient_occlusion": 0.0, "face_dimming": False}),
        "minecraft:collision_box": {"origin": [-6, 0, -6], "size": [12, 9, 12]}, "minecraft:selection_box": {"origin": [-6, 0, -6], "size": [12, 11, 12]},
        "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.6}, "minecraft:light_dampening": 0, "minecraft:light_emission": 15, "minecraft:map_color": "#f08a1a"})


def receitas():
    s = p1.solta
    s("cafe", ["am:cafe_grao", "am:cafe_grao", "am:cuia_agua"], "am:cafe")
    s("pe_cafe", ["am:cafe_grao", "am:cafe_grao", "minecraft:dirt"], "am:pe_cafe")
    s("banho_cheiro", ["am:cuia_agua", "am:jambu", "am:andiroba"], "am:banho_cheiro")
    p1.forma("lume_boitata", [" B ", "CCC"], {"B": "am:brasa_boitata", "C": "minecraft:clay_ball"}, "am:lume_boitata", 2)
    p1.forma("lume_lama", [" B ", "CCC"], {"B": "am:brasa_boitata", "C": "minecraft:mud"}, "am:lume_boitata", 2)
    p1.forma("amuleto_anhanga", [" S ", "CPC"], {"S": "minecraft:string", "C": "am:castanha", "P": "am:pelo_anhanga"}, "am:amuleto_anhanga")
    p1.forma("colar_jaci", ["S S", "GFG"], {"S": "minecraft:string", "G": "minecraft:gold_ingot", "F": "am:flor_naia"}, "am:colar_jaci")


if __name__ == "__main__":
    texturas()
    p1.itens(ITENS)
    blocos()
    p1.p3.modelar(p1, "pe_cafe", "pe_cafe", {n: p1.p3.pe for n in range(3)})
    p1.p3.icones(p1, {"pe_cafe": "pe_cafe_2"})
    receitas()
    p1.natureza([("pe_cafe", {"am:maduro": 2}, 9, 2)])
    print("pacote 2 gerado")
