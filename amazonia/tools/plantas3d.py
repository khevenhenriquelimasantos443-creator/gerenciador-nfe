"""Modelos com volume para a roça, os pés e os frutos (1.5.1). Antes eram duas folhas cruzadas, que de lado e de cima pareciam rasgadas.
Cada modelo usa pedaços da própria textura do estágio (a aprovada, se houver), escolhidos onde ela é cheia: arte nova não pede ajuste aqui.
Usado por gerar-pacote1.py (roça, guaraná, frutos), gerar-pacote2.py (café) e gerar-pacote5.py (bromélia e cristal).
"""
import os

from PIL import Image


def janela(im, w, h):
    """(u, v, w, h) do pedaço w x h mais cheio e com menos contorno escuro; empate fica com o mais perto do meio."""
    p = im.load()
    luz = lambda c: c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1
    cheios = sorted(luz(p[x, y]) for x in range(16) for y in range(16) if p[x, y][3] > 127)
    escuro = cheios[len(cheios) // 6]
    melhor = None
    for v in range(17 - h):
        for u in range(17 - w):
            cs = [p[x, y] for x in range(u, u + w) for y in range(v, v + h)]
            nota = (sum(c[3] < 128 for c in cs) * 10 + sum(c[3] > 127 and luz(c) <= escuro for c in cs), abs(u + w / 2 - 8) + abs(v + h / 2 - 8))
            if melhor is None or nota < melhor[0]:
                melhor = (nota, (u, v, w, h))
    return melhor[1]


def caixa(o, t, lado, topo=None):
    f = lambda r: {"uv": [r[0], r[1]], "uv_size": [r[2], r[3]]}
    return ("corpo", o, t, {**{k: f(lado) for k in ("north", "south", "east", "west")}, "up": f(topo or lado), "down": f(topo or lado)})


def bola(im, larg, alt, y):
    """Fruto ou copa arredondada: três caixas encaixadas, a mais larga no meio."""
    r = []
    for dl, da in ((0, -2), (-2, 0), (-4, 2)):
        w, h = larg + dl, alt + da
        if w < 2 or h < 2:
            continue
        r.append(caixa([-w / 2, y - da / 2, -w / 2], [w, h, w], janela(im, min(w, 10), min(h, 10)), janela(im, min(w, 8), min(w, 8))))
    return r


def folhas(uv, y, n, desvio, cai, raio, comp=None):
    """n folhas em volta do caule, caídas `cai` graus."""
    u, v, w, h = uv
    f = {"uv": [u, v], "uv_size": [w, h]}
    return [("corpo", [raio, y, -h / 2], [comp or w, 0, h], {"up": f, "down": f}, [0, desvio + i * 360 / n, -cai], [0, y, 0]) for i in range(n)]


def cruz(uv, y, w, h):
    f = {"uv": uv[:2], "uv_size": uv[2:]}
    return [("corpo", [-w / 2, y, 0], [w, h, 0], {"north": f, "south": f}, [0, g, 0], [0, y, 0]) for g in (45, -45)]


def roca(im, n):
    """Mandioca: caule fino, folhas de mão aberta em volta, coroa em cima; madura, com a raiz saindo do monte de terra."""
    lado = {1: (0, 8, 6, 5), 2: (0, 4, 6, 5), 3: (0, 2, 5, 5)}[n]
    coroa = {1: (5, 4, 7, 5), 2: (5, 0, 8, 5), 3: (4, 0, 8, 4)}[n]
    caule = {1: (8, 10, 1, 5), 2: (8, 7, 1, 7), 3: (7, 5, 1, 5)}[n]
    alto = {1: 6, 2: 10, 3: 11}[n]
    c = [caixa([-0.75, -1, -0.75], [1.5, alto + 1, 1.5], caule, (caule[0], caule[1], 1, 1))]
    c += folhas(lado, alto - 0.5, 4, 0, 18, 0.5)
    if n > 1:
        c += folhas(lado, alto - 4, 4, 45, 28, 0.5)
    c += cruz(list(coroa), alto - 1, coroa[2], coroa[3])
    if n == 3:
        c.append(caixa([-4, -1, -4], [8, 2.5, 8], (4, 13, 8, 2), (4, 13, 8, 3)))
        for g in (20, 140, 260):
            c.append(("corpo", [1.5, 0.6, -1], [4.5, 1.8, 2], {k: {"uv": [5, 13], "uv_size": [4, 2]} for k in ("north", "south", "east", "west", "up", "down")}, [0, g, -14], [0, 1, 0]))
    return c


def fruto(im, larg, alt):
    """Pendurado no alto do bloco (galho ou folha em cima)."""
    y = 14 - alt
    alto = next(v for v in range(16) if any(im.getpixel((x, v))[3] > 127 for x in range(16)))
    cabo = next((x, alto, 1, 1) for x in (8, 7, 9, 6, 10, 5) if im.getpixel((x, alto))[3] > 127)
    return bola(im, larg, alt, y) + [caixa([-0.75, 13, -0.75], [1.5, 3, 1.5], cabo)]


def pe(im):
    """Arbusto: miolo com volume e, por fora, a planta inteira em cruz, para o contorno ser de folha e não de caixa."""
    return bola(im, 9, 8, 5) + cruz([0, 0, 16, 16], -0.5, 17, 16)


def bromelia(im):
    """Roseta de folhas em dois andares, copo no meio (a água é o miolo da arte, que muda quando seca) e a flor em pé."""
    copo = (6, 9, 4, 2)
    im = im.copy()
    im.paste((0, 0, 0, 0), (5, 0, 11, 12))  # folha só sai da parte verde: nem flor, nem água
    lado = janela(im, 5, 3)
    c = [caixa([-3, 0, -3], [6, 5, 6], janela(im, 5, 3), copo)]
    c += folhas(lado, 0.8, 6, 0, -18, 2, 7)
    c += folhas(lado, 2.5, 6, 30, -42, 1.8, 6)
    c += [("corpo", o, t, u, [0, g, 0], [0, 0, 0]) for g in (45, -45) for _, o, t, u in [("", [-3, 5, 0], [6, 7, 0], {k: {"uv": [5, 0], "uv_size": [6, 6]} for k in ("north", "south")})]]
    return c


def cristal(im):
    """Torrão de arenito com cinco pontas de cristal inclinadas para fora."""
    pedra = lambda o, t: caixa(o, t, (4, 13, min(8, t[0]), 2), (4, 13, min(8, t[0]), 3))
    c = [pedra([-4.5, 0, -4.5], [9, 2, 9]), pedra([-5.5, 0, -2.5], [4, 3, 5]), pedra([1, 0, -5.5], [4.5, 2.6, 4]), pedra([-1, 0, 1.5], [6, 3, 4])]
    c += [caixa([-1.5, 1, -1.5], [3, 10, 3], (7, 2, 3, 8), (7, 5, 3, 3)), caixa([-0.75, 11, -0.75], [1.5, 2, 1.5], (8, 2, 1, 2), (8, 2, 1, 1))]
    for i, (g, alto, cai) in enumerate(((20, 7, 30), (110, 5, 38), (200, 6, 32), (290, 4.5, 40))):
        for _, o, t, u in (caixa([1, 1, -1], [2, alto, 2], (2, 7, 3, 3), (2, 7, 2, 2)), caixa([1.5, 1 + alto, -0.5], [1, 1.2, 1], (3, 7, 1, 1))):
            c.append(("corpo", o, t, u, [0, g, -cai], [0, 1, 0]))
    return c


def modelar(p1, bloco, textura, estagios):
    """estagios: {n: função(im) -> cubos}; grava uma geometria por estágio e troca a cruz do bloco (n = 0 é o estado de fábrica)."""
    import json
    q = os.path.join(p1.R, f"BP/blocks/{bloco}.json")
    d = json.load(open(q, encoding="utf8"))
    b = d["minecraft:block"]
    for n, fazer in estagios.items():
        im = Image.open(os.path.join(p1.R, f"RP/textures/blocks/am/{textura}_{n}.png")).convert("RGBA")
        p1.geo(f"{bloco}_{n}", fazer(im))
        alvo = b["components"] if n == 0 else b["permutations"][n - 1]["components"]
        alvo["minecraft:geometry"] = f"geometry.am.{bloco}_{n}"
    p1.w(f"BP/blocks/{bloco}.json", d)


def modelo_unico(p1, bloco, textura, fazer):
    """Um modelo só para o bloco inteiro (os estados trocam apenas a textura)."""
    import json
    p1.geo(bloco, fazer(Image.open(os.path.join(p1.R, f"RP/textures/blocks/am/{textura}.png")).convert("RGBA")))
    d = json.load(open(os.path.join(p1.R, f"BP/blocks/{bloco}.json"), encoding="utf8"))
    d["minecraft:block"]["components"]["minecraft:geometry"] = f"geometry.am.{bloco}"
    p1.w(f"BP/blocks/{bloco}.json", d)


def icones(p1, blocos):
    """Ícone plano na mochila: um item com o mesmo ID do bloco, como a muda do próprio jogo. blocos: {nome: textura}."""
    import json
    p = os.path.join(p1.R, "RP/textures/item_texture.json")
    tex = json.load(open(p, encoding="utf8"))
    for nome, textura in blocos.items():
        tex["texture_data"][f"am_bloco_{nome}"] = {"textures": f"textures/blocks/am/{textura}"}
        p1.w(f"BP/items/{nome}.json", {"format_version": "1.21.60", "minecraft:item": {"description": {"identifier": f"am:{nome}", "menu_category": {"category": "items"}}, "components": {
            "minecraft:icon": f"am_bloco_{nome}", "minecraft:display_name": {"value": f"tile.am:{nome}.name"}, "minecraft:block_placer": {"block": f"am:{nome}", "replace_block_item": True}}}})
    p1.w("RP/textures/item_texture.json", tex)
