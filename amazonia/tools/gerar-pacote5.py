"""Pacote 5 (1.5.0): a Serra. Bromélia, cristal, manto, unha, pena, as 8 máscaras de parede e a linha de palha
(os bichos ficam em gerar-bichos.py; o terreno do mapa, em gerar-terreno.py). Texturas PROVISÓRIAS: a arte aprovada em tools/artes vale mais.
    python3 tools/gerar-pacote5.py   (depois npm run build)
"""
import importlib.util
import json
import os
import sys

sys.dont_write_bytecode = True
from PIL import Image

spec = importlib.util.spec_from_file_location("p1", os.path.join(os.path.dirname(os.path.abspath(__file__)), "gerar-pacote1.py"))
p1 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p1)
AM = p1.AM

PENA = ["................", "...........kkk..", "..........kwwwk.", ".........kwwswk.", "........kddsddk.", ".......kwwswwk..", "......kwwswwk...", ".....kddsddk....",
        "....kwwswwk.....", "....kwswwk......", "...kdsddk.......", "...kswwk........", "..kskkk.........", "..sk............", ".s..............", "................"]
UNHA = ["................", "...kkkk.........", "..khhmmkk.......", "..khmmmmmk......", "..kmmbbbmmk.....", "...kkbwbbbbk....", ".....kbwbbbbk...", "......kbwbbbk...",
        ".......kbwbbbk..", "........kbwbbk..", ".........kbbbk..", ".........kbbk...", "..........kbk...", "..........kk....", "................", "................"]
MANTO = ["................", "....kkkkkkkk....", "...kggggggggk...", "..kwggkkkkggwk..", "..kwwgk..kgwwk..", ".kddwwk..kwwddk.", ".kdddwwkkwwdddk.", ".kwdddwwwwdddwk.",
         "kwwwdddwwdddwwwk", "kddwwwddddwwwddk", "kdddwwwwwwwwdddk", "kwdddwwwwwwdddwk", "kwwdkddwwddkdwwk", ".kwk.kwddwk.kwk.", "..k...kwwk...k..", ".......kk......."]
BROMELIA = ["................", "................", ".......r........", "......rRr.......", ".....rRYRr......", "..g...rRr...g...", "..Gg..rRr..gG...", "...Gg.gRg.gG....",
            "g...GggggggG...g", "Gg...GgWWgG...gG", ".GGg.GWwwWG.gGG.", "...GGgGWWGgGG...", ".....GGggGG.....", "......GGGG......", ".......GG.......", "................"]
CRISTAL = ["................", ".......W........", "......Wcc.......", "......Wcc.......", "..W...Wccd......", "..Wc..Wccd..W...", "..Wc..Wccd.Wc...", "..Wcd.Wccd.Wcd..",
           "...cd.Wccd.Wcd..", "...Wc.Wccd.cd...", "...WcdWccdWcd...", "....cdWccdcd....", "....WcWccdcd....", ".....sssssss....", "....sSsSssSss...", "................"]
MADEIRA = ["bbbbdbbbbbdbbbbb", "bBbbdbbBbbdbbBbb", "bBbbdbbBbbdbbBbb", "bbbbdbbbbbdbbbbb"] * 4

# Máscaras: rosto (r), sombra (s), enfeite (e), olho (o), boca (b), pena/chifre (p). Cada uma com o seu desenho.
CARAS = {
    "curupira": (["..p..p.pp.p..p..", "..pp.pppppp.pp..", ".pppppppppppppp.", ".ppppppppppppppp", ".pprrrrrrrrrrpp.", "..prrrrrrrrrrp..", "...reerrrreer...", "...rowrrrrwor...", "...rrrrssrrrr...", "...rgrrssrrgr...", "...rgrrrrrrgr...", "...rrbbbbbbrr...", "....rbwbbwbr....", "....srrrrrrs....", ".....ssrrss.....", ".......ss......."],
                 {"p": "#e8501e", "r": "#4e8a3a", "e": "#2a5420", "o": "#1a1208", "w": "#f6f0dc", "s": "#3a6a2a", "g": "#f2c81e", "b": "#3a1a10"}),
    "iara": (["......pppp......", "....pppppppp....", "...pppeeeeppp...", "..pppeyyyyeppp..", "..pprrrrrrrrpp..", "..prrrrrrrrrrp..", "..preerrrreerp..", "..prowrrrrworp..", "..prrrrssrrrrp..", "..prrrrssrrrrp..", "..ppgrrrrrrgpp..", "..pprrbbbbrrpp..", "...pprrrrrrpp...", "...psrrrrrrsp...", "....pssrrssp....", ".....p.ss.p....."],
             {"p": "#1e4a5a", "r": "#7ac8b0", "e": "#f2c84a", "y": "#fff0a0", "o": "#10303a", "w": "#f0fff8", "s": "#569a88", "g": "#f0a0b0", "b": "#c84a6a"}),
    "cobra": (["......rrrr......", "....rrerrerr....", "...rrreerrerr...", "..rrerrrrrrerr..", "..rrrrrrrrrrrr..", ".rroorrrrrroorr.", ".rrowwrrrrwworr.", ".rrroorrrroorrr.", ".serrrrrrrrrres.", "..srrrsrrsrrrs..", "..rrrrrrrrrrrr..", "..bbbbbbbbbbbb..", "..bwwbbbbbbwwb..", "...bwbbpbbbwb...", "....sbbpbbbs....", "......p.p......."],
              {"r": "#4a7a34", "e": "#c8b04a", "o": "#f2d020", "w": "#141008", "s": "#32561e", "b": "#5a1e1a", "p": "#e83a3a"}),
    "matinta": (["....pppppppp....", "..pppppppppppp..", ".pppppppppppppp.", ".pppprrrrrrpppp.", ".ppprrrrrrrrppp.", ".pprrrrrrrrrrpp.", ".ppoooorroooopp.", ".pprowoeeoworpp.", ".pprrrreerrrrpp.", ".ppsrrreerrrspp.", ".pprsrreerrsrpp.", "..prrrreerrrrp..", "..pprbbeebbrpp..", "...psrreerrsp...", "....psseessp....", ".......ee......."],
                {"p": "#22202a", "r": "#b8a88a", "e": "#3a3440", "o": "#2a2028", "w": "#f04a3a", "s": "#8a7a62", "b": "#5a2a2a"}),
    "boitata": ([".p....pp....p...", ".pp..pYYp..pp...", "..pppYYYYpppp...", "..pYYrrrrYYYp...", ".pYrrrrrrrrYYp..", ".prrrrrrrrrrYp..", "..rreerrrreerr..", "..rowwerrewwor..", "..rrwwrrrrwwrr..", "...rrrrssrrrr...", "...srrrssrrrs...", "...rbbbbbbbbr...", "...rbYwbbwYbr...", "....sbbYYbbs....", ".....ssrrss.....", ".......ss......."],
                {"p": "#e83a10", "Y": "#ffd040", "r": "#c8481e", "e": "#5a1408", "o": "#fff4b0", "w": "#fffbe0", "s": "#8a2a10", "b": "#3a0e08"}),
    "anhanga": (["e..e........e..e", "e..e........e..e", ".e.ee......ee.e.", ".eee.e....e.eee.", "...ee......ee...", "....ee....ee....", "..rrrerrrrerrr..", ".srrrrrrrrrrrrs.", "...roorrrroor...", "...rowrrrrwor...", "....rrrrrrrr....", "....srrrrrrs....", ".....rrrrrr.....", ".....rkkkkr.....", ".....srkkrs.....", "......ssss......"],
                {"e": "#a88a5a", "r": "#f0ece0", "s": "#c4bca8", "o": "#e8301a", "w": "#ffb040", "k": "#2a2420"}),
    "mapinguari": (["..pppppppppppp..", ".pppppppppppppp.", ".pprrrrrrrrrrpp.", "pprrrrrrrrrrrrpp", "pprrrwwwwwwrrrpp", "pprrwwoooowwrrpp", "pprrwwokkowwrrpp", "pprrrwwwwwwrrrpp", ".prrrrrrrrrrrrp.", ".psbbbbbbbbbbsp.", ".prbwbwbbwbwbrp.", ".prbbbbbbbbbbrp.", ".psbbwbwwbwbbsp.", "..psbbbbbbbbsp..", "...ppssrrsspp...", ".....pppppp....."],
                   {"p": "#5a2e1a", "r": "#8a4a28", "w": "#f6f0dc", "o": "#d84a1a", "k": "#140a06", "s": "#6a3820", "b": "#3a0e0e"}),
    "capelobo": (["..ee........ee..", "..eppppppppppe..", ".pppppppppppppp.", ".pprrrrrrrrrrpp.", ".prrrrrrrrrrrrp.", ".prroorrrroorrp.", ".prrowrrrrworrp.", ".pprrrsnnsrrrpp.", "..pprrsnnsrrpp..", "...pprsnnsrpp...", "....ppsnnspp....", ".....psnnsp.....", "......snns......", "......snns......", "......skks......", ".......bb......."],
                 {"e": "#2a1e16", "p": "#241a14", "r": "#4a382b", "o": "#ffd030", "w": "#fff4c0", "s": "#5a4636", "n": "#8a7058", "k": "#120c08", "b": "#e07a8a"}),
}
TROFEU = {"curupira": "am:cabelo_curupira", "iara": "am:escama_iara", "cobra": "am:escama_cobra", "matinta": "am:pena_matinta", "boitata": "am:brasa_boitata", "anhanga": "am:pelo_anhanga",
          "mapinguari": "am:garra_mapinguari", "capelobo": "am:unha_capelobo"}


def texturas():
    k = "#24180f"
    p1.arte("items", "pena_gaviao", PENA, {"k": "#1c1e24", "w": "#d8dade", "d": "#4a4e58", "s": "#8a7a5a"})
    p1.arte("items", "unha_capelobo", UNHA, {"k": k, "h": "#5a4636", "m": "#3c2c22", "b": "#d8c8a4", "w": "#fff8e4"})
    p1.arte("items", "manto_gaviao", MANTO, {"k": "#1c1e24", "g": "#c8a040", "w": "#c8ccd2", "d": "#4a4e58"})
    folha = {"g": "#5aa83a", "G": "#347a2a", "r": "#d8283a", "R": "#f0506a", "Y": "#ffd050"}
    p1.arte("blocks", "bromelia_cheia", BROMELIA, {**folha, "W": "#4aa0e0", "w": "#b8e8ff"})
    p1.arte("blocks", "bromelia_vazia", BROMELIA, {**folha, "W": "#24501e", "w": "#1a3a16"})
    p1.arte("blocks", "cristal_serra", CRISTAL, {"W": "#f4fbff", "c": "#a8d8f8", "d": "#6a9ad0", "s": "#c0a878", "S": "#e0cca0"})
    p1.arte("blocks", "mascara_madeira", MADEIRA, {"b": "#6e4a2a", "B": "#8a6238", "d": "#4e321a"})
    for n, (linhas, cores) in CARAS.items():
        p1.arte("blocks", f"mascara_{n}", linhas, cores)


ITENS = {
    "pena_gaviao": (AM + "pena_gaviao", {}, None),
    "unha_capelobo": (AM + "unha_capelobo", {}, None),
    "manto_gaviao": (AM + "manto_gaviao", {"minecraft:max_stack_size": 1, "minecraft:glint": True}, None),
}


def blocos():
    p = os.path.join(p1.R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    for n in ("bromelia_cheia", "bromelia_vazia", "cristal_serra", "mascara_madeira", *(f"mascara_{c}" for c in CARAS)):
        ter["texture_data"][f"am_{n}"] = {"textures": f"textures/blocks/am/{n}"}
    p1.w("RP/textures/terrain_texture.json", ter)
    chao = {"minecraft:placement_filter": {"conditions": [{"allowed_faces": ["up"]}]}}
    cruz = {"minecraft:geometry": "minecraft:geometry.cross", "minecraft:collision_box": False, "minecraft:destructible_by_explosion": {"explosion_resistance": 0}, "minecraft:light_dampening": 0, **chao}
    p1.bloco("bromelia", {**cruz, "minecraft:material_instances": p1.mat("am_bromelia_vazia", "alpha_test"), "minecraft:selection_box": {"origin": [-7, 0, -7], "size": [14, 14, 14]},
                          "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.2}, "minecraft:map_color": "#5aa83a", "minecraft:tick": {"interval_range": [600, 1200], "looping": True}, "am:bromelia": {}},
             {"am:cheia": [False, True]}, [{"condition": "q.block_state('am:cheia') == true", "components": {"minecraft:material_instances": p1.mat("am_bromelia_cheia", "alpha_test")}}])
    p1.bloco("cristal_serra", {**cruz, "minecraft:material_instances": p1.mat("am_cristal_serra", "alpha_test"), "minecraft:selection_box": {"origin": [-6, 0, -6], "size": [12, 15, 12]},
                               "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.6}, "minecraft:map_color": "#a8d8f8", "minecraft:light_emission": 9})
    # Máscara de parede: o rosto é um plano recortado; atrás, uma placa de madeira menor; no meio, o nariz.
    rosto = {"uv": [0, 0], "uv_size": [16, 16], "material_instance": "rosto"}
    costas = {"uv": [16, 0], "uv_size": [-16, 16], "material_instance": "rosto"}
    nariz = lambda l, a: {"uv": [7, 8], "uv_size": [l, a], "material_instance": "rosto"}
    p1.geo("mascara", [("mascara", [-8, 0, 5.5], [16, 16, 0], {"north": rosto, "south": costas}), ("mascara", [-4, 3, 5.6], [8, 9, 2.4], None),
                       ("mascara", [-1, 4, 4], [2, 4, 1.5], {f: nariz(2, 4) for f in ("north", "east", "west", "up", "down")})])
    girar = [{"condition": f"q.block_state('minecraft:block_face') == '{d}'", "components": {"minecraft:transformation": {"rotation": [0, g, 0]}}} for d, g in (("north", 0), ("west", 90), ("south", 180), ("east", -90))]
    for n in CARAS:
        nome = f"mascara_{n}"
        p1.bloco(nome, {"minecraft:geometry": "geometry.am.mascara", "minecraft:collision_box": False, "minecraft:selection_box": {"origin": [-7, 0, 4], "size": [14, 16, 4]},
                        "minecraft:material_instances": p1.mat("am_mascara_madeira", "alpha_test", rosto={"texture": f"am_{nome}", "render_method": "alpha_test", "ambient_occlusion": 0.0, "face_dimming": False}),
                        "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.5}, "minecraft:light_dampening": 0, "minecraft:map_color": "#8a6238", "am:mascara": {},
                        "minecraft:placement_filter": {"conditions": [{"allowed_faces": ["north", "south", "east", "west"]}]}}, perm=girar)
        q = os.path.join(p1.R, f"BP/blocks/{nome}.json")
        d = json.load(open(q, encoding="utf8"))
        d["minecraft:block"]["description"]["traits"] = {"minecraft:placement_position": {"enabled_states": ["minecraft:block_face"]}}
        p1.w(f"BP/blocks/{nome}.json", d)


def receitas():
    p1.solta("linha_palha", ["am:palha"] * 3, "minecraft:string")  # sem aranha no Overworld, a linha vem da palha
    p1.forma("manto_gaviao", ["PCP", "PLP", "L L"], {"P": "am:pena_gaviao", "C": "am:cristal_serra", "L": "minecraft:string"}, "am:manto_gaviao")
    for n, item in TROFEU.items():
        p1.forma(f"mascara_{n}", ["TTT", "TXT", "G G"], {"T": "minecraft:jungle_planks", "X": item, "G": "minecraft:stick"}, f"am:mascara_{n}")


if __name__ == "__main__":
    texturas()
    p1.itens(ITENS)
    blocos()
    p1.p3.modelo_unico(p1, "bromelia", "bromelia_cheia", p1.p3.bromelia)
    p1.p3.modelo_unico(p1, "cristal_serra", "cristal_serra", p1.p3.cristal)
    p1.p3.icones(p1, {"bromelia": "bromelia_cheia", "cristal_serra": "cristal_serra", **{f"mascara_{n}": f"mascara_{n}" for n in CARAS}})
    receitas()
    chao = ["minecraft:grass_block", "minecraft:dirt", "minecraft:sandstone", "minecraft:stone"]
    p1.natureza([("bromelia", {"am:cheia": True}, 2, 2), ("cristal_serra", {}, 3, 2)], bioma="am_serra", chao=chao)
    print("pacote 5 gerado")
