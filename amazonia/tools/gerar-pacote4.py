"""Pacote 4 (1.4.0): os itens e blocos dos bichos novos (os bichos em si ficam em gerar-bichos.py). Zarabatana e dardos,
cupinzeiro, pote de vaga-lumes, comidas, colar e as texturas PROVISÓRIAS (a arte aprovada em tools/artes vale mais).
    python3 tools/gerar-pacote4.py   (depois npm run build)
"""
import importlib.util
import sys

sys.dont_write_bytecode = True
import json
import os
import shutil

from PIL import Image

spec = importlib.util.spec_from_file_location("p1", os.path.join(os.path.dirname(os.path.abspath(__file__)), "gerar-pacote1.py"))
p1 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p1)
AM = p1.AM

CUPIM = ["................", "................", "................", "....kkk.........", "...kwwWk..kk....", "...kwwwk.kddk...", "...kkkkkkdhhdk..", "..k.kwwkkhk.hk..",
         ".kk..kkwwkk..k..", "kwwWk.kwwwk.....", "kwwwwkkkwwk.k...", ".kkkddhk.kkkk...", "...khhhdk.......", "....kddk........", ".....kk.........", "................"]
DARDO = ["................", "............kkk.", "...........kwwwk", "..........kwwWwk", "..........kwwwk.", ".........bkwwk..", "........bBbkk...", ".......bBb......",
         "......bBb.......", ".....bBb........", "....bBb.........", "...bBb..........", "..pPb...........", ".pPp............", ".pp.............", "................"]
ZARABATANA = ["............kkkk", "...........kttbk", "..........kttbbk", ".........krrbbk.", "........kttrbk..", ".......kttbbk...", "......kttbbk....", ".....krrbbk.....",
              "....kttrbk......", "...kttbbk.......", "..kttbbk........", ".krrbbk.........", "kttrbk..........", "kOtbk...........", "kOOk............", ".kk............."]
CARNE = ["................", "................", "......kkkkkk....", "....kkmmmmmmkk..", "...kmmMMMmmmmmk.", "..kmmMwwMMmmmmk.", "..kmMMwwwMMmmdk.", ".kmmMMwwMMmmmdk.",
         ".kmmmMMMMmmmddk.", ".kmmmmmmmmmddk..", ".kdmmmmmmdddk...", "..kddddddddk....", "...kkkkkkkk.....", "................", "................", "................"]
DENTE = ["................", "................", "...kkkkk........", "..kggGGgkk......", "..kgGwwwwwk.....", "...kwwwwwwwk....", "....kwwwwwwwk...", ".....kwwwwwwk...",
         "......kwwwwwk...", ".......kwwwwk...", "........kwwwk...", ".........kwwk...", ".........kwdk...", "..........kk....", "................", "................"]
COLAR = ["....ssssssss....", "..ss........ss..", ".s............s.", ".s............s.", "s..............s", "s..............s", "s..............s", "ss............ss",
         "kss..........ssk", "wksss......ssskw", "wk.ksskkkkssk.kw", "k..kwkwwwwkwk..k", "...kwkwwwwkwk...", "....k.kwwk.k....", "......kwwk......", ".......kk......."]
PEIXE = ["................", "................", ".......kkkk.....", ".....kkccccck...", "k..kkcccccccck..", "kk.kccccccccwck.", "kckcccccccccckk.", ".kccccccccccccck",
         ".kccccccccccccck", "kckbbbbbbbbccck.", "kk.kbbbbbbbbbkk.", "k..kkbbbbbbbk...", ".....kkbbbkk....", ".......kkk......", "................", "................"]
COSTELA = ["................", "................", "...kkkkkkkkkk...", "..kcCCccCCcccck.", ".kcCwwcCwwcCwck.", ".kccwwccwwccwcck", ".kccwwccwwccwcck", ".kdcwwdcwwdcwcdk",
           ".kdcwwdcwwdcwddk", "..kdwwddwwddwdk.", "...kwwkkwwkkwk..", "...kwwk.kwk.kwk.", "...kkkk.kkk.kk..", "................", "................", "................"]
CUPINZEIRO = ["abbabcabbbabbabb", "bbdbbbbabbbdbbcb", "babbbabbbbbbbbbb", "bbbbkkbbabbabbba", "abcbkkbbbbbbbdbb", "bbbbbbbbcbbbbbbb", "bdbbabbbbbkbbabb", "bbbbbbabbbkkbbbb",
              "abbbbbbbdbbbbbca", "bbkbbcbbbbabbbbb", "bbkkbbbbabbbbabb", "babbbbabbbbcbbbb", "bbbbdbbbbbbbkkbb", "cbabbbbbabbbkbbd", "bbbbbabbbbdbbbbb", "dbdbbbdbbbbbdbbb"]
VIDRO = ["wwwwwwwwwwwwwwww", "w..............w", "w.w............w", "w.w............w", "w..............w", "w..............w", "w..............w", "w..............w",
         "w..............w", "w..............w", "w..............w", "w............w.w", "w............w.w", "w..............w", "w..............w", "wwwwwwwwwwwwwwww"]
LUZ = ["yyyyyyyyyyyyyyyy", "yYYyyyyyyYYyyyyy", "yYYyyyyyyYYyyyyy", "yyyyyyyyyyyyyyyy"] * 4


def texturas():
    k = "#24180f"
    p1.arte("items", "cupim", CUPIM, {"k": "#3a2414", "w": "#f0e0bc", "W": "#fffaf0", "d": "#8a4a22", "h": "#c4783a"})
    pena = {"k": k, "w": "#f2ead6", "W": "#ffffff", "b": "#8a5a30", "B": "#b8824c"}
    p1.arte("items", "dardo", DARDO, {**pena, "p": "#5e3a1c", "P": "#8a5a30"})
    p1.arte("items", "dardo_veneno", DARDO, {**pena, "w": "#f2c81e", "W": "#fff08a", "p": "#1f9a3a", "P": "#7af05a"})
    p1.arte("items", "zarabatana", ZARABATANA, {"k": k, "t": "#c49a5a", "b": "#8a6232", "r": "#b83a24", "O": "#1a100a"})
    p1.arte("items", "carne_jacare", CARNE, {"k": "#5a2a2a", "m": "#e8a8a0", "M": "#f4c8bc", "w": "#fff0e8", "d": "#c87a74"})
    p1.arte("items", "carne_jacare_assada", CARNE, {"k": "#2e1810", "m": "#a8683a", "M": "#c88a50", "w": "#ecd0a0", "d": "#74421f"})
    p1.arte("items", "dente_jacare", DENTE, {"k": "#3a3020", "g": "#a88a5a", "G": "#c8aa74", "w": "#f6f0dc", "d": "#d4c8a4"})
    p1.arte("items", "colar_jacare", COLAR, {"k": "#3a3020", "s": "#8a5a30", "w": "#f6f0dc"})
    p1.arte("items", "tambaqui", PEIXE, {"k": "#1a1c10", "c": "#7e8a48", "b": "#2e3220", "w": "#f0d050"})
    p1.arte("items", "tambaqui_assado", COSTELA, {"k": "#2e1810", "c": "#b8743a", "C": "#dca060", "w": "#f4e8cc", "d": "#7e4820"})
    p1.arte("blocks", "cupinzeiro", CUPINZEIRO, {"a": "#a8683c", "b": "#8f5530", "c": "#b87a4c", "d": "#6e3e20", "k": "#3a1e0e"})
    p1.arte("blocks", "pote_vidro", VIDRO, {"w": "#cfe8e4"})
    p1.arte("blocks", "pote_luz", LUZ, {"y": "#d8f04a", "Y": "#fffbc0"})
    # Dardo voando: haste (linhas 0 e 1) e penugem (linhas 4 a 7).
    for nome, pena, ponta in (("dardo", "#f2ead6", "#5e3a1c"), ("dardo_veneno", "#f2c81e", "#5ae04a")):
        aprovada = os.path.join(p1.R, f"tools/artes/entity/{nome}.png")
        if os.path.exists(aprovada):
            shutil.copyfile(aprovada, os.path.join(p1.R, f"RP/textures/entity/am/{nome}.png"))
            continue
        im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
        cor = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
        for x in range(16):
            for y in range(2):
                im.putpixel((x, y), cor(ponta if x < 3 else "#8a5a30"))
            for y in range(4, 8):
                im.putpixel((x, y), cor(pena))
        im.save(os.path.join(p1.R, f"RP/textures/entity/am/{nome}.png"))


dardo = lambda e: {"minecraft:projectile": {"projectile_entity": e, "minimum_critical_power": 9.0}}
ITENS = {
    "cupim": (AM + "cupim", p1.COMIDA(2, 0.2), "eat"),
    "dardo": (AM + "dardo", dardo("am:dardo_voador"), None),
    "dardo_veneno": (AM + "dardo_veneno", dardo("am:dardo_veneno_voador"), None),
    "zarabatana": (AM + "zarabatana", {
        "minecraft:max_stack_size": 1, "minecraft:hand_equipped": True, "minecraft:use_animation": "bow", "minecraft:use_modifiers": {"use_duration": 3600, "movement_modifier": 0.6},
        "minecraft:shooter": {"ammunition": [{"item": i, "use_offhand": True, "search_inventory": True, "use_in_creative": True} for i in ("am:dardo_veneno", "am:dardo")],
                              "max_draw_duration": 0.4, "scale_power_by_draw_duration": True, "charge_on_draw": False},
        "minecraft:durability": {"max_durability": 200}}, None),
    "carne_jacare": (AM + "carne_jacare", p1.COMIDA(3, 0.3), "eat"),
    "carne_jacare_assada": (AM + "carne_jacare_assada", p1.COMIDA(9, 0.8), "eat"),
    "dente_jacare": (AM + "dente_jacare", {}, None),
    "colar_jacare": (AM + "colar_jacare", {"minecraft:max_stack_size": 1, "minecraft:glint": True}, None),
    "tambaqui": (AM + "tambaqui", p1.COMIDA(2, 0.2), "eat"),
    "tambaqui_assado": (AM + "tambaqui_assado", p1.COMIDA(8, 0.7), "eat"),
}


def blocos():
    p = os.path.join(p1.R, "RP/textures/terrain_texture.json")
    ter = json.load(open(p, encoding="utf8"))
    for n in ("cupinzeiro", "pote_vidro", "pote_luz"):
        ter["texture_data"][f"am_{n}"] = {"textures": f"textures/blocks/am/{n}"}
    p1.w("RP/textures/terrain_texture.json", ter)

    # Cupinzeiro: um monte de terra dura. Aceso, solta fumaça (o bloco _fumaca) e espanta mosquito.
    p1.geo("cupinzeiro", [("monte", [-7, 0, -7], [14, 5, 14], None), ("monte", [-6, 5, -5], [11, 5, 10], None), ("monte", [-4, 10, -4], [7, 4, 7], None), ("monte", [-2, 14, -2], [3, 2, 3], None), ("monte", [3, 5, 2], [4, 3, 4], None)])
    monte = {"minecraft:geometry": "geometry.am.cupinzeiro", "minecraft:material_instances": p1.mat("am_cupinzeiro"), "minecraft:collision_box": {"origin": [-6, 0, -6], "size": [12, 14, 12]},
             "minecraft:selection_box": {"origin": [-7, 0, -7], "size": [14, 16, 14]}, "minecraft:destructible_by_mining": {"seconds_to_destroy": 1.2}, "minecraft:destructible_by_explosion": {"explosion_resistance": 1},
             "minecraft:light_dampening": 0, "minecraft:map_color": "#8f5530", "am:cupinzeiro": {}, "minecraft:loot": p1.saque("cupinzeiro", ("am:cupim", 2, 4), ("minecraft:clay_ball", 0, 2))}
    p1.bloco("cupinzeiro", monte)
    p1.bloco("cupinzeiro_fumaca", {**monte, "minecraft:light_emission": 5, "minecraft:tick": {"interval_range": [40, 40], "looping": True}}, {"am:resta": 9}, menu="none")

    # Pote de vaga-lumes: vidro transparente, tampa e o brilho dentro.
    lado = lambda l, a, m: {"uv": [0, 0], "uv_size": [l, a], "material_instance": m}
    vidro = {**{f: lado(16, 16, "vidro") for f in ("north", "south", "east", "west")}, "up": lado(16, 16, "vidro"), "down": lado(16, 16, "vidro")}
    luz = {f: lado(4, 4, "luz") for f in ("north", "south", "east", "west", "up", "down")}
    p1.geo("pote_vagalume", [("vidro", [-4, 0, -4], [8, 9, 8], vidro), ("tampa", [-3, 9, -3], [6, 2, 6], None),
                             ("luz", [-2, 2, -1], [1, 1, 1], luz), ("luz", [1, 4, 1], [1, 1, 1], luz), ("luz", [-1, 6, 1], [1, 1, 1], luz), ("luz", [1, 1, -2], [1, 1, 1], luz), ("luz", [0, 5, -2], [1, 1, 1], luz)])
    p1.bloco("pote_vagalume", {
        "minecraft:geometry": "geometry.am.pote_vagalume",
        "minecraft:material_instances": p1.mat("am_esteio", "alpha_test", vidro={"texture": "am_pote_vidro", "render_method": "alpha_test"}, luz={"texture": "am_pote_luz", "render_method": "alpha_test", "ambient_occlusion": 0.0, "face_dimming": False}),
        "minecraft:collision_box": {"origin": [-4, 0, -4], "size": [8, 11, 8]}, "minecraft:selection_box": {"origin": [-4, 0, -4], "size": [8, 11, 8]},
        "minecraft:destructible_by_mining": {"seconds_to_destroy": 0.3}, "minecraft:light_dampening": 0, "minecraft:light_emission": 13, "minecraft:map_color": "#d8f04a"})


def dardos():
    """O dardo voando: um bicho projétil próprio, com o modelo de uma haste fina."""
    for nome, tex, dano in (("dardo_voador", "dardo", 4), ("dardo_veneno_voador", "dardo_veneno", 1)):
        p1.w(f"BP/entities/{nome}.json", {"format_version": "1.21.50", "minecraft:entity": {
            "description": {"identifier": f"am:{nome}", "is_spawnable": False, "is_summonable": True},
            "components": {"minecraft:type_family": {"family": ["projectile"]}, "minecraft:collision_box": {"width": 0.2, "height": 0.2}, "minecraft:physics": {}, "minecraft:pushable": {"is_pushable": False, "is_pushable_by_piston": True},
                           "minecraft:conditional_bandwidth_optimization": {"default_values": {"max_optimized_distance": 80.0, "max_dropped_ticks": 7, "use_motion_prediction_hints": True}},
                           "minecraft:projectile": {"anchor": 1, "offset": [0, -0.1, 0], "gravity": 0.025, "power": 2.4, "uncertainty_base": 0.6, "uncertainty_multiplier": 0, "hit_sound": "bow.hit",
                                                    "on_hit": {"impact_damage": {"damage": [dano, dano], "power_multiplier": 0.0, "knockback": False, "semi_random_diff_damage": False, "destroy_on_hit": True}, "remove_on_hit": {}}}}}})
        p1.w(f"RP/entity/am_{nome}.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": {
            "identifier": f"am:{nome}", "materials": {"default": "entity_alphatest"}, "textures": {"default": f"textures/entity/am/{tex}"}, "geometry": {"default": "geometry.am.dardo"},
            "animations": {"voar": "animation.am.dardo.voar"}, "scripts": {"animate": ["voar"]}, "render_controllers": ["controller.render.default"]}}})
    haste = {"uv": [0, 0], "uv_size": [9, 1]}
    ponta = {"uv": [0, 0], "uv_size": [1, 1]}
    pena = {f: {"uv": [0, 4], "uv_size": [2, 2]} for f in ("north", "south", "east", "west", "up", "down")}
    p1.w("RP/models/entity/am_dardo.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
        "description": {"identifier": "geometry.am.dardo", "texture_width": 16, "texture_height": 16, "visible_bounds_width": 2, "visible_bounds_height": 1, "visible_bounds_offset": [0, 0, 0]},
        "bones": [{"name": "body", "pivot": [0, 0, 0], "cubes": [{"origin": [-0.25, -0.25, -4], "size": [0.5, 0.5, 9], "uv": {"east": haste, "west": haste, "up": ponta, "down": ponta, "north": ponta, "south": ponta}},
                                                                 {"origin": [-1, -1, 4], "size": [2, 2, 2], "uv": pena}]}]}]})
    p1.w("RP/animations/am_dardo.animation.json", {"format_version": "1.8.0", "animations": {"animation.am.dardo.voar": {"loop": True, "bones": {"body": {"rotation": ["-query.target_x_rotation", "-query.target_y_rotation", 0]}}}}})


def assar(cru, pronto):
    p1.w(f"BP/recipes/{pronto}.json", {"format_version": "1.20.10", "minecraft:recipe_furnace": {"description": {"identifier": f"am:{pronto}"}, "tags": ["furnace", "smoker", "campfire", "soul_campfire"], "input": f"am:{cru}", "output": f"am:{pronto}"}})


def receitas():
    p1.forma("zarabatana", ["  B", " BS", "B  "], {"B": "minecraft:bamboo", "S": "minecraft:string"}, "am:zarabatana")
    p1.solta("dardo", ["minecraft:bamboo", "minecraft:stick", "minecraft:feather"], "am:dardo", 8)
    p1.solta("dardo_arara", ["minecraft:bamboo", "minecraft:stick", "am:pena_arara"], "am:dardo", 12)
    p1.solta("dardo_linha", ["minecraft:bamboo", "minecraft:stick", "minecraft:string"], "am:dardo", 6)
    p1.forma("colar_jacare", ["S S", "DDD", " D "], {"S": "minecraft:string", "D": "am:dente_jacare"}, "am:colar_jacare")
    assar("carne_jacare", "carne_jacare_assada")
    assar("tambaqui", "tambaqui_assado")


if __name__ == "__main__":
    texturas()
    p1.itens(ITENS)
    blocos()
    dardos()
    receitas()
    p1.natureza([("cupinzeiro", {}, 7, 1)])
    print("pacote 4 gerado")
