"""Gera os bichos da fase 2 da Amazônia: comportamento (BP), entidade do cliente, modelo, animações,
regras de nascimento, drops e uma textura PROVISÓRIA desenhada por cores (até a arte de verdade chegar).
Também gera os mapas de UV em docs/artes-fase2/ para o pedido de arte.

Rodar: python3 tools/gerar-bichos.py   (depois npm run build)
"""
import json
import os
import random
import shutil

from PIL import Image, ImageDraw

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def w(rel, dados):
    p = os.path.join(RAIZ, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)
        f.write("\n")


# ---------------------------------------------------------------- modelos
# Cada cubo: (osso, origem, tamanho, parte). A parte escolhe a cor na textura provisória e o rótulo no mapa de UV.
# Ossos: (nome, pai, pivô). Frente do bicho = -z (como os do Minecraft).

def quadrupede(corpo, cabeca, perna, extras=(), altura_perna=None):
    """corpo/cabeca/perna = (largura, altura, comprimento)."""
    cw, ch, cd = corpo
    pw, ph, pd = perna
    hp = altura_perna if altura_perna is not None else ph
    ossos = [("body", None, [0, hp + ch / 2, 0]), ("head", None, [0, hp + ch - 1, -cd / 2])]
    cubos = [("body", [-cw / 2, hp, -cd / 2], [cw, ch, cd], "corpo")]
    hw, hh, hd = cabeca
    cubos.append(("head", [-hw / 2, hp + ch - hh + 1, -cd / 2 - hd + 1], [hw, hh, hd], "cabeca"))
    px, pz = cw / 2 - pw, cd / 2 - pd
    for i, (sx, sz) in enumerate([(-1, 1), (1, 1), (-1, -1), (1, -1)]):
        x = -cw / 2 if sx < 0 else cw / 2 - pw
        z = pz if sz > 0 else -cd / 2
        ossos.append((f"leg{i}", None, [x + pw / 2, hp, z + pd / 2]))
        cubos.append((f"leg{i}", [x, 0, z], [pw, ph, pd], "perna"))
    for e in extras:
        if len(e) == 3:
            ossos.append(e)
        else:
            cubos.append(e)
    return ossos, cubos


def peixe(corpo, cabeca, cauda, nadadeira=None):
    cw, ch, cd = corpo
    y0 = 0
    ossos = [("body", None, [0, ch / 2, 0]), ("tail", "body", [0, ch / 2, cd / 2])]
    cubos = [("body", [-cw / 2, y0, -cd / 2], [cw, ch, cd], "corpo")]
    hw, hh, hd = cabeca
    cubos.append(("body", [-hw / 2, (ch - hh) / 2, -cd / 2 - hd], [hw, hh, hd], "cabeca"))
    tw, th, td = cauda
    cubos.append(("tail", [-tw / 2, (ch - th) / 2, cd / 2], [tw, th, td], "cauda"))
    if nadadeira:
        nw, nh, nd = nadadeira
        cubos.append(("body", [-nw / 2, ch, -nd / 2], [nw, nh, nd], "nadadeira"))
    return ossos, cubos


def corrente(cabeca, segmento, n, parte_seg="corpo"):
    """Cobra/enguia: cabeça + n segmentos encadeados (seg0 é pai do seg1...)."""
    sw, sh, sd = segmento
    hw, hh, hd = cabeca
    ossos, cubos = [("head", None, [0, sh / 2, 0])], [("head", [-hw / 2, 0, -hd], [hw, hh, hd], "cabeca")]
    pai = "head"
    for i in range(n):
        nome = f"seg{i}"
        z0 = i * sd
        ossos.append((nome, pai, [0, sh / 2, z0]))
        cubos.append((nome, [-sw / 2, 0, z0], [sw, sh, sd], "cauda" if i == n - 1 else parte_seg))
        pai = nome
    return ossos, cubos


BICHOS = {}

# Capivara: corpo de barril, cabeça quadrada, pernas curtas.
o, c = quadrupede((10, 9, 16), (7, 7, 9), (3, 5, 3))
c.append(("head", [-3.5, 13, -13], [2, 2, 1], "orelha"))
c.append(("head", [1.5, 13, -13], [2, 2, 1], "orelha"))
BICHOS["capivara"] = dict(ossos=o, cubos=c, cores={"corpo": "#8a5a3b", "cabeca": "#7d5134", "perna": "#5e3c25", "orelha": "#4a2f1d", "barriga": "#6b4428"},
                          olhos="#1a120c", anim="quadrupede")

# Onça-pintada: comprida, cauda longa, pintas.
o, c = quadrupede((8, 8, 18), (7, 6, 7), (3, 8, 3))
o.append(("tail", "body", [0, 15, 9]))
c.append(("tail", [-1, 13, 9], [2, 2, 12], "cauda"))
BICHOS["onca"] = dict(ossos=o, cubos=c, cores={"corpo": "#d9a441", "cabeca": "#d29a3a", "perna": "#c99437", "cauda": "#d9a441", "barriga": "#f2e2b8"},
                      olhos="#3a6b1a", pintas="#2a1d12", anim="quadrupede")

# Preguiça: corpo peludo, braços compridos com garras, máscara clara no rosto.
o, c = quadrupede((9, 7, 11), (6, 5, 5), (2, 7, 2))
BICHOS["preguica"] = dict(ossos=o, cubos=c, cores={"corpo": "#8b7b64", "cabeca": "#d8c7a6", "perna": "#7a6a55", "barriga": "#9c8c74"},
                          olhos="#2a1d12", mascara=True, anim="quadrupede_lento")

# Macaco-prego: pequeno, cauda enrolada, boné escuro na cabeça.
o, c = quadrupede((5, 6, 8), (5, 5, 5), (2, 6, 2))
o.append(("tail", "body", [0, 11, 4]))
c.append(("tail", [-0.5, 10, 4], [1, 1, 9], "cauda"))
c.append(("head", [-2.5, 13, -8], [5, 1, 5], "bone"))
BICHOS["macaco"] = dict(ossos=o, cubos=c, cores={"corpo": "#6b4a2e", "cabeca": "#e6c9a8", "perna": "#5a3d25", "cauda": "#5a3d25", "bone": "#2b1d12", "barriga": "#8a6a48"},
                        olhos="#1a120c", anim="quadrupede")

# Arara: em pé, asas dos lados, rabo comprido.
o = [("body", None, [0, 6, 0]), ("head", "body", [0, 11, -1]), ("wing0", "body", [-2, 10, 0]), ("wing1", "body", [2, 10, 0]), ("tail", "body", [0, 4, 2])]
c = [("body", [-2, 3, -2], [4, 8, 4], "corpo"), ("head", [-1.5, 11, -3], [3, 3, 4], "cabeca"), ("head", [-1, 10.5, -5], [2, 2, 2], "bico"),
     ("wing0", [-3, 4, -1.5], [1, 6, 4], "asa"), ("wing1", [2, 4, -1.5], [1, 6, 4], "asa"), ("tail", [-1, 0, 2], [2, 1, 9], "cauda"),
     ("body", [-1.5, 0, -0.5], [1, 3, 1], "pe"), ("body", [0.5, 0, -0.5], [1, 3, 1], "pe")]
BICHOS["arara"] = dict(ossos=o, cubos=c, cores={"corpo": "#c8202a", "cabeca": "#d4262f", "bico": "#e8e0c8", "asa": "#1f5fbf", "cauda": "#2a6fd0", "pe": "#3a3a3a", "barriga": "#b01c25"},
                       olhos="#101010", faixa_asa="#f2c230", anim="ave")

# Boto-cor-de-rosa: rosto comprido, nadadeira em cima, cauda.
o, c = peixe((8, 7, 18), (6, 6, 5), (10, 1, 5), nadadeira=(2, 2, 5))
c.append(("body", [-1, 1.5, -9 - 5 - 6], [2, 2, 6], "bico"))
BICHOS["boto"] = dict(ossos=o, cubos=c, cores={"corpo": "#e8a3b1", "cabeca": "#eaa9b6", "cauda": "#d98d9d", "nadadeira": "#d98d9d", "bico": "#f0b8c3", "barriga": "#f4c8d0"},
                      olhos="#3a2a2a", anim="golfinho")

# Piranha: peixe alto e chato, barriga vermelha, dentes.
o, c = peixe((2, 6, 6), (2, 5, 2), (1, 5, 3))
BICHOS["piranha"] = dict(ossos=o, cubos=c, cores={"corpo": "#8a9aa0", "cabeca": "#7d8d93", "cauda": "#6e7d83", "barriga": "#c8402a"},
                         olhos="#d0302a", dentes=True, anim="peixe")

# Pirarucu: peixe enorme e comprido, escamas vermelhas para o rabo.
o, c = peixe((6, 7, 26), (5, 5, 6), (1, 7, 6), nadadeira=(1, 2, 8))
BICHOS["pirarucu"] = dict(ossos=o, cubos=c, cores={"corpo": "#5a6b58", "cabeca": "#4f5f4d", "cauda": "#a02a2a", "nadadeira": "#7a2a2a", "barriga": "#8a3a30"},
                          olhos="#e0c040", escamas="#a02a2a", anim="peixe")

# Poraquê (peixe-elétrico): enguia comprida e escura, barriga laranja.
o, c = corrente((3, 3, 4), (3, 4, 7), 4)
BICHOS["poraque"] = dict(ossos=o, cubos=c, cores={"corpo": "#3d3a2a", "cabeca": "#35321f", "cauda": "#2e2b1d", "barriga": "#c87a2a"},
                         olhos="#e0e0a0", anim="enguia")

# Sucuri: cobra grande, verde-oliva com manchas pretas.
o, c = corrente((5, 3, 6), (4, 4, 8), 6)
BICHOS["sucuri"] = dict(ossos=o, cubos=c, cores={"corpo": "#4f5a2a", "cabeca": "#46501f", "cauda": "#46501f", "barriga": "#c9b87a"},
                        olhos="#d0b020", pintas="#151a08", anim="cobra")

# Fase 4: ribeirinhos (gente do tamanho do jogador).
def pessoa(cores, enfeites):
    o = [("body", None, [0, 24, 0]), ("head", None, [0, 24, 0]), ("arm0", "body", [-5, 22, 0]), ("arm1", "body", [5, 22, 0]),
         ("leg0", None, [-2, 12, 0]), ("leg1", None, [2, 12, 0])]
    c = [("body", [-4, 12, -2], [8, 12, 4], "corpo"), ("head", [-4, 24, -4], [8, 8, 8], "cabeca"),
         ("arm0", [-8, 12, -2], [4, 12, 4], "braco"), ("arm1", [4, 12, -2], [4, 12, 4], "braco"),
         ("leg0", [-4, 0, -2], [4, 12, 4], "perna"), ("leg1", [0, 0, -2], [4, 12, 4], "perna"), *enfeites]
    return dict(ossos=o, cubos=c, cores=cores, olhos="#2a1a10", anim="bipede")


BICHOS["pescador"] = pessoa({"corpo": "#3f6fa8", "cabeca": "#a8714a", "braco": "#a8714a", "perna": "#6b5a3a", "chapeu": "#d8b860", "barriga": "#3f6fa8"},
                            [("head", [-6, 31, -6], [12, 1, 12], "chapeu"), ("head", [-4, 32, -4], [8, 3, 8], "chapeu")])
BICHOS["farinheira"] = pessoa({"corpo": "#c84a6a", "cabeca": "#9a6440", "braco": "#9a6440", "perna": "#e0c090", "lenco": "#f0e0a0", "barriga": "#c84a6a"},
                              [("head", [-4.5, 29, -4.5], [9, 3, 9], "lenco")])

# Fase 5: lendas.
# Iara: mulher da cintura para cima, cauda de peixe, cabelo preto comprido.
o = [("body", None, [0, 12, 0]), ("head", "body", [0, 22, 0]), ("arm0", "body", [-5.5, 21, 0]), ("arm1", "body", [5.5, 21, 0]),
     ("tail0", "body", [0, 12, 0]), ("tail1", "tail0", [0, 6, 0])]
c = [("body", [-4, 12, -2], [8, 10, 4], "corpo"), ("head", [-4, 22, -4], [8, 8, 8], "cabeca"), ("head", [-4.5, 15, 1], [9, 15, 3], "cabelo"),
     ("arm0", [-7, 12, -1.5], [3, 10, 3], "braco"), ("arm1", [4, 12, -1.5], [3, 10, 3], "braco"),
     ("tail0", [-3.5, 6, -2], [7, 6, 4], "cauda"), ("tail1", [-2.5, 1, -1.5], [5, 5, 3], "cauda"), ("tail1", [-5, 0, -1], [10, 1, 3], "nadadeira")]
BICHOS["iara"] = dict(ossos=o, cubos=c, cores={"corpo": "#b07a50", "cabeca": "#b07a50", "cabelo": "#1a1410", "braco": "#b07a50", "cauda": "#2f8a7a",
                                               "nadadeira": "#4ab0a0", "barriga": "#3a8a6a"}, olhos="#3ad0c0", escamas="#4ab0a0", anim="sereia")
# Boto Encantado: moço de terno branco e chapéu branco.
BICHOS["boto_encantado"] = pessoa({"corpo": "#f0f0ea", "cabeca": "#c89080", "braco": "#f0f0ea", "perna": "#f0f0ea", "chapeu": "#ffffff", "faixa": "#e8a3b1", "barriga": "#f0f0ea"},
                                  [("head", [-6, 31, -6], [12, 1, 12], "chapeu"), ("head", [-4, 32, -4], [8, 3, 8], "chapeu"), ("head", [-4.5, 31.5, -4.5], [9, 1, 9], "faixa")])
# Saci: uma perna só, gorro vermelho e cachimbo.
o = [("body", None, [0, 24, 0]), ("head", None, [0, 24, 0]), ("arm0", "body", [-5, 22, 0]), ("arm1", "body", [5, 22, 0]), ("leg0", None, [0, 12, 0])]
c = [("body", [-4, 12, -2], [8, 12, 4], "corpo"), ("head", [-4, 24, -4], [8, 8, 8], "cabeca"),
     ("head", [-4.5, 31, -4.5], [9, 2, 9], "gorro"), ("head", [-3.5, 33, -3.5], [7, 2, 7], "gorro"), ("head", [-2, 35, -1], [4, 3, 4], "gorro"),
     ("head", [2, 26, -7], [1, 1, 4], "cachimbo"), ("head", [2, 26, -8], [2, 2, 1], "cachimbo"),
     ("arm0", [-8, 12, -2], [4, 12, 4], "braco"), ("arm1", [4, 12, -2], [4, 12, 4], "braco"), ("leg0", [-2, 0, -2], [4, 12, 4], "perna")]
BICHOS["saci"] = dict(ossos=o, cubos=c, cores={"corpo": "#3a2418", "cabeca": "#3a2418", "gorro": "#d01818", "cachimbo": "#6b4a2a", "braco": "#3a2418",
                                               "perna": "#3a2418", "barriga": "#c8c0a0"}, olhos="#f0e0a0", anim="bipede")
# Cobra Grande (Boiúna): sucuri gigante, preta, com olhos que brilham.
o, c = corrente((9, 7, 12), (8, 8, 14), 8)
BICHOS["cobra_grande"] = dict(ossos=o, cubos=c, cores={"corpo": "#1a1d18", "cabeca": "#151812", "cauda": "#151812", "barriga": "#3a3020"},
                              olhos="#f0e040", pintas="#2a4020", anim="cobra")

# Fase 6: Mapinguari, o chefe final. Gigante peludo, um olho só, boca na barriga, pés virados para trás.
o = [("body", None, [0, 22, 0]), ("head", None, [0, 30, 0]), ("arm0", "body", [-8, 28, 0]), ("arm1", "body", [8, 28, 0]),
     ("leg0", None, [-3, 14, 0]), ("leg1", None, [3, 14, 0])]
c = [("body", [-7, 14, -4], [14, 16, 8], "corpo"), ("body", [-3, 18, -4.5], [6, 4, 1], "boca"), ("head", [-5, 30, -5], [10, 9, 10], "cabeca"),
     ("arm0", [-11, 6, -3], [4, 23, 6], "braco"), ("arm1", [7, 6, -3], [4, 23, 6], "braco"),
     ("arm0", [-11, 4, -4], [4, 2, 3], "garra"), ("arm1", [7, 4, -4], [4, 2, 3], "garra"),
     ("leg0", [-6, 1, -3], [5, 13, 6], "perna"), ("leg1", [1, 1, -3], [5, 13, 6], "perna"),
     ("leg0", [-6, 0, -3], [5, 1, 9], "pe"), ("leg1", [1, 0, -3], [5, 1, 9], "pe")]
BICHOS["mapinguari"] = dict(ossos=o, cubos=c, cores={"corpo": "#4a3a2a", "cabeca": "#3f3022", "braco": "#4a3a2a", "garra": "#e8e0c8", "perna": "#3f3022",
                                                     "pe": "#2a2018", "boca": "#3a0a0a", "barriga": "#5a4a36"},
                            olhos="#e03020", ciclope=True, pintas="#2e241a", anim="bipede")

# Pacote 2: Matinta Pereira (pássaro da noite e a velha), Boitatá e Anhangá.
o = [("body", None, [0, 6, 0]), ("head", "body", [0, 11, -1]), ("wing0", "body", [-3, 10, 0]), ("wing1", "body", [3, 10, 0]), ("tail", "body", [0, 4, 2])]
c = [("body", [-3, 3, -2.5], [6, 8, 5], "corpo"), ("head", [-3, 11, -4], [6, 5, 6], "cabeca"), ("head", [-0.5, 11.5, -5.5], [1, 2, 2], "bico"),
     ("head", [-3, 16, -2], [1, 2, 1], "pena"), ("head", [2, 16, -2], [1, 2, 1], "pena"),
     ("wing0", [-4, 3, -2], [1, 8, 5], "asa"), ("wing1", [3, 3, -2], [1, 8, 5], "asa"), ("tail", [-2, 1, 2], [4, 1, 7], "cauda"),
     ("body", [-2, 0, -0.5], [1, 3, 1], "pe"), ("body", [1, 0, -0.5], [1, 3, 1], "pe")]
BICHOS["matinta_ave"] = dict(ossos=o, cubos=c, cores={"corpo": "#2a2430", "cabeca": "#332c3a", "bico": "#8a7a50", "pena": "#1c1822", "asa": "#1f1a26", "cauda": "#1c1822", "pe": "#6a5a3a",
                                                      "barriga": "#4a4250"}, olhos="#ff5a1a", anim="ave")
BICHOS["matinta"] = pessoa({"corpo": "#3a3040", "cabeca": "#8a6448", "braco": "#3a3040", "perna": "#2a2230", "xale": "#5a1f2a", "cabelo": "#c8c4bc", "corcova": "#5a1f2a", "nariz": "#7a5238", "barriga": "#2a2230"},
                           [("head", [-4.5, 26, 1], [9, 5, 4], "cabelo"), ("head", [-4.5, 31, -4.5], [9, 2, 9], "xale"), ("body", [-4.5, 18, 1], [9, 5, 3], "corcova"),
                            ("head", [-0.5, 26, -5.5], [1, 2, 2], "nariz")])
o, c = corrente((7, 6, 8), (6, 6, 10), 7)
c.append(("head", [-3.5, 6, -5], [2, 3, 2], "chama"))
c.append(("head", [1.5, 6, -5], [2, 3, 2], "chama"))
BICHOS["boitata"] = dict(ossos=o, cubos=c, cores={"corpo": "#f08a1a", "cabeca": "#ffb020", "cauda": "#c8401a", "chama": "#fff0a0", "barriga": "#ffd860"},
                         olhos="#ffffff", pintas="#ffe060", anim="cobra", brilho=True)
o, c = quadrupede((6, 7, 14), (5, 6, 7), (2, 11, 2))
c += [("head", [-3, 19, -9], [1, 6, 1], "chifre"), ("head", [2, 19, -9], [1, 6, 1], "chifre"), ("head", [-5, 22, -9], [2, 1, 1], "chifre"), ("head", [3, 22, -9], [2, 1, 1], "chifre"),
      ("head", [-3, 22, -11], [1, 1, 2], "chifre"), ("head", [2, 22, -11], [1, 1, 2], "chifre"), ("body", [-1, 15, 7], [2, 3, 1], "rabo")]
BICHOS["anhanga"] = dict(ossos=o, cubos=c, cores={"corpo": "#eef0f4", "cabeca": "#f6f8fa", "perna": "#dfe3ea", "chifre": "#c8b890", "rabo": "#ffffff", "barriga": "#ffffff"},
                         olhos="#ff3a10", anim="quadrupede", brilho=True)

# Pacote 4 (1.4.0): tucano, tamanduá-bandeira, ariranha, jacaré-açu, sapo-ponta-de-flecha, vaga-lumes e tambaqui.
o = [("body", None, [0, 6, 0]), ("head", "body", [0, 10, -1]), ("wing0", "body", [-2, 9, 0]), ("wing1", "body", [2, 9, 0]), ("tail", "body", [0, 4, 2])]
c = [("body", [-2, 3, -2], [4, 7, 5], "corpo"), ("body", [-1.5, 6, -3], [3, 4, 1], "peito"), ("head", [-2, 10, -3], [4, 4, 4], "cabeca"), ("head", [-1, 10, -9], [2, 3, 6], "bico"), ("head", [-1, 10, -10], [2, 2, 1], "ponta"),
     ("wing0", [-3, 4, -1.5], [1, 5, 5], "asa"), ("wing1", [2, 4, -1.5], [1, 5, 5], "asa"), ("tail", [-1.5, 2, 2], [3, 1, 5], "cauda"),
     ("body", [-1.5, 0, -0.5], [1, 3, 1], "pe"), ("body", [0.5, 0, -0.5], [1, 3, 1], "pe")]
BICHOS["tucano"] = dict(ossos=o, cubos=c, cores={"corpo": "#17171c", "peito": "#f6f2e4", "cabeca": "#1c1c22", "bico": "#f28a1e", "ponta": "#1a1410", "asa": "#121217", "cauda": "#17171c", "pe": "#4a78a8", "barriga": "#c8302a"},
                        olhos="#4ab0e8", anim="ave")

o, c = quadrupede((7, 8, 16), (4, 5, 5), (3, 6, 3))
o += [("tail", "body", [0, 11, 8])]
c += [("head", [-1, 10, -19], [2, 3, 7], "focinho"), ("body", [-4, 9, -7], [8, 3, 7], "listra"), ("tail", [-1.5, 4, 8], [3, 9, 13], "cauda"),
      ("head", [-2, 15, -8], [1, 1, 1], "orelha"), ("head", [1, 15, -8], [1, 1, 1], "orelha")]
BICHOS["tamandua"] = dict(ossos=o, cubos=c, cores={"corpo": "#5e5348", "cabeca": "#7a6c5c", "focinho": "#6b5d4e", "listra": "#1c1816", "cauda": "#4a4038", "perna": "#3a322c", "orelha": "#2a2420", "barriga": "#3a322c"},
                          olhos="#0e0b0a", anim="quadrupede_lento")

o, c = quadrupede((6, 5, 16), (6, 5, 5), (2, 3, 2))
o += [("tail", "body", [0, 6, 8])]
c += [("head", [-2, 4, -13], [4, 2, 1], "focinho"), ("head", [-2, 3, -11], [4, 1, 3], "garganta"), ("tail", [-1.5, 5, 8], [3, 2, 11], "cauda")]
BICHOS["ariranha"] = dict(ossos=o, cubos=c, cores={"corpo": "#5a3a24", "cabeca": "#643f28", "focinho": "#7a5238", "garganta": "#ecdcb4", "cauda": "#4c301d", "perna": "#442a19", "barriga": "#6e4a30"},
                          olhos="#120c08", anim="rasteiro")

o, c = quadrupede((10, 6, 20), (8, 5, 6), (3, 3, 4))
o += [("tail", "body", [0, 6, 10]), ("tail2", "tail", [0, 6, 21])]
c += [("head", [-3, 5, -24], [6, 3, 9], "focinho"), ("body", [-2, 9, -9], [4, 1, 18], "crista"), ("head", [-3, 10, -13], [2, 1, 2], "orbita"), ("head", [1, 10, -13], [2, 1, 2], "orbita"),
      ("tail", [-3, 4, 10], [6, 4, 11], "cauda"), ("tail2", [-1.5, 4, 21], [3, 4, 11], "cauda")]
BICHOS["jacare"] = dict(ossos=o, cubos=c, cores={"corpo": "#22261e", "cabeca": "#262b21", "focinho": "#2c3226", "crista": "#14170f", "orbita": "#30372a", "cauda": "#1e221a", "perna": "#1a1e16", "barriga": "#d8cc9a"},
                        olhos="#e8b830", pintas="#3c4430", anim="rasteiro")

# Sapo: três cores (variantes) com o mesmo mapa de UV.
o, c = quadrupede((5, 3, 5), (5, 3, 3), (1, 1, 2))
c += [("head", [-2.5, 5, -4], [1, 1, 1], "olho"), ("head", [1.5, 5, -4], [1, 1, 1], "olho"), ("leg0", [-3.5, 0, 0], [1, 2, 3], "coxa"), ("leg1", [2.5, 0, 0], [1, 2, 3], "coxa")]
SAPO = lambda cor, cab, perna, barriga, pinta: {"corpo": cor, "cabeca": cab, "perna": perna, "coxa": perna, "olho": "#0c0c0c", "barriga": barriga, "_pintas": pinta}
BICHOS["sapo"] = dict(ossos=o, cubos=c, cores=SAPO("#1f6fe0", "#2f86f0", "#1a4aa8", "#3a90f0", "#0a1430"), olhos="#0c0c0c", pintas="#0a1430", anim="quadrupede",
                      variantes={"sapo_azul": SAPO("#1f6fe0", "#2f86f0", "#1a4aa8", "#3a90f0", "#0a1430"), "sapo_amarelo": SAPO("#f2c81e", "#ffd83a", "#1c1810", "#e0b020", "#1c1810"),
                                 "sapo_vermelho": SAPO("#d8301e", "#e84428", "#2a3a8a", "#c02a1a", "#301008")})

# Vaga-lumes: um enxame de pontinhos de luz (um bicho só, para pesar pouco).
o = [(f"v{i}", None, p) for i, p in enumerate(([0, 8, 0], [6, 12, 3], [-6, 5, -3], [3, 15, -6], [-4, 13, 6], [7, 4, -5]))]
c = [(on, [p[0] - 0.5, p[1] - 0.5, p[2] - 0.5], [1, 1, 1], "luz") for on, _, p in o]
BICHOS["vagalume"] = dict(ossos=o, cubos=c, cores={"corpo": "#e8ff70", "luz": "#e8ff70"}, olhos="#e8ff70", anim="enxame", brilho=True)

o, c = peixe((3, 9, 11), (3, 7, 3), (1, 7, 4), nadadeira=(1, 2, 5))
BICHOS["tambaqui"] = dict(ossos=o, cubos=c, cores={"corpo": "#6e7a3e", "cabeca": "#5e6a36", "cauda": "#2a2c1c", "nadadeira": "#2a2c1c", "barriga": "#1c1e14"},
                          olhos="#e8c040", anim="peixe")

# Pacote 5 (1.5.0): a serra. Galo-da-serra, gavião-real (harpia) e o Capelobo.
o = [("body", None, [0, 6, 0]), ("head", "body", [0, 9, -2]), ("wing0", "body", [-2.5, 9, 0]), ("wing1", "body", [2.5, 9, 0]), ("tail", "body", [0, 5, 3])]
c = [("body", [-2.5, 3, -2.5], [5, 6, 6], "corpo"), ("head", [-1.5, 9, -4], [3, 3, 4], "cabeca"), ("head", [-0.5, 9.5, -5], [1, 1, 1], "bico"), ("head", [-0.5, 10, -5.5], [1, 5, 6], "crista"),
     ("wing0", [-3.5, 4, -1.5], [1, 4, 5], "asa"), ("wing1", [2.5, 4, -1.5], [1, 4, 5], "asa"), ("tail", [-1.5, 4, 3], [3, 1, 3], "cauda"),
     ("body", [-1.5, 0, 0], [1, 3, 1], "pe"), ("body", [0.5, 0, 0], [1, 3, 1], "pe")]
BICHOS["galo_da_serra"] = dict(ossos=o, cubos=c, cores={"corpo": "#f2701a", "cabeca": "#f67a1e", "crista": "#ff8a24", "bico": "#e8b030", "asa": "#26201e", "cauda": "#1c1816", "pe": "#e0a030", "barriga": "#e85c10"},
                               olhos="#f6e060", anim="ave")
o = [("body", None, [0, 9, 0]), ("head", "body", [0, 16, -2]), ("wing0", "body", [-4, 15, 0]), ("wing1", "body", [4, 15, 0]), ("tail", "body", [0, 8, 3])]
c = [("body", [-4, 6, -3], [8, 10, 7], "corpo"), ("body", [-3, 7, -4], [6, 6, 1], "peito"), ("head", [-3, 16, -5], [6, 5, 6], "cabeca"), ("head", [-1, 16.5, -7], [2, 3, 2], "bico"),
     ("head", [-3, 21, 0], [2, 3, 1], "penacho"), ("head", [1, 21, 0], [2, 3, 1], "penacho"),
     ("wing0", [-5, 5, -2], [1, 10, 9], "asa"), ("wing1", [4, 5, -2], [1, 10, 9], "asa"), ("tail", [-2.5, 5, 4], [5, 1, 10], "cauda"),
     ("body", [-3, 1, -1], [2, 5, 2], "pe"), ("body", [1, 1, -1], [2, 5, 2], "pe"), ("body", [-3.5, 0, -3], [3, 1, 4], "garra"), ("body", [0.5, 0, -3], [3, 1, 4], "garra")]
BICHOS["gaviao_real"] = dict(ossos=o, cubos=c, cores={"corpo": "#3a3e46", "peito": "#eceae2", "cabeca": "#a4a8ae", "penacho": "#4a4e56", "bico": "#22242a", "asa": "#2e323a", "cauda": "#5a5e66", "pe": "#e8c040", "garra": "#26221c", "barriga": "#eceae2"},
                             olhos="#f0b020", pintas="#2a2e36", anim="ave")
# Capelobo: corpo de gente coberto de pelo, focinho de tamanduá, pé redondo de garrafa e o umbigo à mostra (o ponto fraco).
o = [("body", None, [0, 20, 0]), ("head", None, [0, 25, -1]), ("arm0", "body", [-6.5, 23, 0]), ("arm1", "body", [6.5, 23, 0]), ("leg0", None, [-2.5, 12, 0]), ("leg1", None, [2.5, 12, 0])]
c = [("body", [-5, 12, -3], [10, 13, 6], "corpo"), ("body", [-1, 15, -3.5], [2, 2, 1], "umbigo"), ("body", [-4, 18, 3], [8, 7, 2], "juba"), ("head", [-3, 25, -5], [6, 6, 7], "cabeca"),
     ("head", [-1.5, 25, -14], [3, 3, 9], "focinho"), ("head", [-4, 30, -1], [2, 2, 1], "orelha"), ("head", [2, 30, -1], [2, 2, 1], "orelha"),
     ("arm0", [-8, 9, -2], [3, 15, 4], "braco"), ("arm1", [5, 9, -2], [3, 15, 4], "braco"), ("arm0", [-8, 6, -3], [3, 3, 2], "garra"), ("arm1", [5, 6, -3], [3, 3, 2], "garra"),
     ("leg0", [-4, 3, -2], [3, 9, 4], "perna"), ("leg1", [1, 3, -2], [3, 9, 4], "perna"), ("leg0", [-4.5, 0, -2], [4, 3, 4], "pe"), ("leg1", [0.5, 0, -2], [4, 3, 4], "pe")]
BICHOS["capelobo"] = dict(ossos=o, cubos=c, cores={"corpo": "#3c2c22", "umbigo": "#f0a080", "juba": "#241a14", "cabeca": "#4a382b", "focinho": "#6a5442", "orelha": "#2a1e16", "braco": "#3c2c22", "garra": "#e8dcc0",
                                                   "perna": "#32241c", "pe": "#181210", "barriga": "#3c2c22"}, olhos="#ffd030", pintas="#241a14", anim="capelobo")

# Curupira (fase 3): menino de cabelo de fogo e pés virados para trás (o pé sai para +z, para trás).
o = [("body", None, [0, 15, 0]), ("head", "body", [0, 20, 0]), ("arm0", "body", [-5.5, 19, 0]), ("arm1", "body", [5.5, 19, 0]),
     ("leg0", None, [-2, 10, 0]), ("leg1", None, [2, 10, 0])]
c = [("body", [-4, 10, -2], [8, 10, 4], "corpo"), ("head", [-4, 20, -4], [8, 8, 8], "cabeca"), ("head", [-4.5, 26, -4.5], [9, 4, 9], "cabelo"),
     ("head", [-1.5, 30, -1.5], [3, 3, 3], "chama"),
     ("arm0", [-7, 10, -1.5], [3, 10, 3], "braco"), ("arm1", [4, 10, -1.5], [3, 10, 3], "braco"),
     ("leg0", [-3.5, 1, -1.5], [3, 9, 3], "perna"), ("leg1", [0.5, 1, -1.5], [3, 9, 3], "perna"),
     ("leg0", [-3.5, 0, -1.5], [3, 1, 6], "pe"), ("leg1", [0.5, 0, -1.5], [3, 1, 6], "pe")]
BICHOS["curupira"] = dict(ossos=o, cubos=c, cores={"corpo": "#3a6b2a", "cabeca": "#a86a3c", "cabelo": "#e04a1a", "chama": "#ffb020", "braco": "#a86a3c",
                                                   "perna": "#a86a3c", "pe": "#8a5430", "barriga": "#2f5a22"},
                          olhos="#40e060", anim="bipede")


# ---------------------------------------------------------------- UV e textura provisória
# Pacote 6 (1.6.0): o fundo do rio. Peixe-boi, tartaruga-da-amazônia, arraia, Cobra Norato, Honorato e Ipupiara.
o, c = peixe((10, 9, 18), (7, 7, 6), (5, 5, 6))
o += [("nad0", "body", [-5, 3, -5]), ("nad1", "body", [5, 3, -5]), ("remo", "tail", [0, 4.5, 15])]
c += [("body", [-2.5, 1, -17], [5, 4, 2], "focinho"), ("nad0", [-9, 2, -7], [4, 1, 5], "nadadeira"), ("nad1", [5, 2, -7], [4, 1, 5], "nadadeira"), ("remo", [-5, 4, 15], [10, 1, 7], "remo"), ("body", [-3, -0.5, -4], [6, 1, 6], "peito")]
BICHOS["peixe_boi"] = dict(ossos=o, cubos=c, cores={"corpo": "#5c6468", "cabeca": "#666e72", "cauda": "#565e62", "focinho": "#7e8688", "nadadeira": "#4a5256", "remo": "#4a5256", "peito": "#e8c8c4", "barriga": "#8a8c8c"},
                           olhos="#0c0c0c", anim="golfinho")

o, c = quadrupede((12, 4, 14), (4, 4, 5), (4, 2, 4))
c += [("body", [-4, 6, -5], [8, 2, 10], "casco")]
BICHOS["tartaruga"] = dict(ossos=o, cubos=c, cores={"corpo": "#5a5232", "cabeca": "#6a6a48", "perna": "#4e5038", "casco": "#4a4226", "barriga": "#d8c88a"}, olhos="#101010", pintas="#3a3620", anim="rasteiro")

o = [("body", None, [0, 1, 0]), ("wing0", "body", [-4, 1, 0]), ("wing1", "body", [4, 1, 0]), ("tail", "body", [0, 1, 6]), ("tail2", "tail", [0, 1, 14])]
c = [("body", [-4, 0, -6], [8, 2, 12], "corpo"), ("wing0", [-9, 0.5, -4.5], [5, 1, 9], "aba"), ("wing1", [4, 0.5, -4.5], [5, 1, 9], "aba"), ("body", [-3, 2, -4], [2, 1, 2], "orbita"), ("body", [1, 2, -4], [2, 1, 2], "orbita"),
     ("tail", [-1, 0.5, 6], [2, 1, 8], "cauda"), ("tail2", [-0.5, 0.5, 14], [1, 1, 6], "cauda"), ("tail", [-0.5, 1.5, 10], [1, 1, 3], "ferrao")]
BICHOS["arraia"] = dict(ossos=o, cubos=c, cores={"corpo": "#6a4e30", "aba": "#7a5c3a", "orbita": "#2a1c10", "cauda": "#4e3822", "ferrao": "#f0e8d0", "barriga": "#e8dcc0"}, olhos="#f0d060", pintas="#d8a850", anim="arraia")

o, c = corrente((7, 5, 9), (6, 6, 11), 8)
c += [("head", [-1.5, 5, -6], [3, 2, 3], "coroa")]
BICHOS["norato"] = dict(ossos=o, cubos=c, cores={"corpo": "#d8c078", "cabeca": "#e4d08c", "cauda": "#b8984e", "coroa": "#f8f0c8", "barriga": "#f4ecd0"}, olhos="#3a8ad0", pintas="#8a6a2e", anim="cobra")
BICHOS["honorato"] = pessoa({"corpo": "#e8e0c8", "cabeca": "#8a5a3a", "braco": "#8a5a3a", "perna": "#4a6a7a", "cabelo": "#17120e", "colar": "#d8b040", "barriga": "#e8e0c8"},
                            [("head", [-4.5, 30, -4.5], [9, 3, 9], "cabelo"), ("head", [-4.5, 25, 2], [9, 5, 3], "cabelo"), ("body", [-3, 20, -2.6], [6, 3, 1], "colar")])

# Ipupiara: gente do fundo do rio, de pele de peixe, bigodes compridos e cauda nas costas. Pés de nadadeira.
o = [("body", None, [0, 22, 0]), ("head", "body", [0, 28, -2]), ("arm0", "body", [-7, 26, 0]), ("arm1", "body", [7, 26, 0]), ("leg0", None, [-3, 12, 0]), ("leg1", None, [3, 12, 0]), ("tail", "body", [0, 13, 4])]
c = [("body", [-6, 12, -4], [12, 15, 8], "corpo"), ("body", [-1, 14, 4], [2, 14, 3], "crista"), ("head", [-5, 26, -8], [10, 8, 9], "cabeca"), ("head", [-4, 26, -10], [8, 3, 2], "focinho"), ("head", [-1, 34, -6], [2, 3, 7], "crista"),
     ("head", [-8, 22, -10], [3, 6, 1], "bigode"), ("head", [5, 22, -10], [3, 6, 1], "bigode"),
     ("arm0", [-10, 9, -2.5], [4, 18, 5], "braco"), ("arm1", [6, 9, -2.5], [4, 18, 5], "braco"), ("arm0", [-11, 6, -3], [5, 3, 6], "mao"), ("arm1", [6, 6, -3], [5, 3, 6], "mao"),
     ("leg0", [-5.5, 1, -2.5], [5, 11, 5], "perna"), ("leg1", [0.5, 1, -2.5], [5, 11, 5], "perna"), ("leg0", [-6.5, 0, -6], [6, 1, 9], "pe"), ("leg1", [0.5, 0, -6], [6, 1, 9], "pe"), ("tail", [-2, 6, 4], [4, 8, 4], "cauda")]
BICHOS["ipupiara"] = dict(ossos=o, cubos=c, cores={"corpo": "#2e5a5a", "cabeca": "#346666", "focinho": "#6a9088", "crista": "#c8503a", "bigode": "#e8d8a8", "braco": "#2a5252", "mao": "#1c3a3c", "perna": "#264a4c", "pe": "#1c3a3c", "cauda": "#264a4c", "barriga": "#a8c0a0"},
                          olhos="#f8e860", escamas="#4a8480", anim="ipupiara")


# Pacote 7 (1.7.0): o seringal. Cutia, anta, surucucu, uirapuru, seringueiro, Mãe da Seringueira, Onça-boi e a bola de borracha.
o, c = quadrupede((5, 5, 9), (4, 4, 5), (1, 4, 2))
c += [("head", [-2, 10, -6.5], [1, 2, 1], "orelha"), ("head", [1, 10, -6.5], [1, 2, 1], "orelha"), ("body", [-2, 5, 4.5], [4, 3, 1], "garupa")]
BICHOS["cutia"] = dict(ossos=o, cubos=c, cores={"corpo": "#7a4a26", "cabeca": "#6e4224", "perna": "#3c2616", "orelha": "#c89078", "garupa": "#c8641e", "barriga": "#c8a070"}, olhos="#120c08", anim="quadrupede")

o, c = quadrupede((12, 11, 20), (7, 8, 9), (4, 7, 4))
c += [("head", [-1.5, 11, -21], [3, 4, 3], "tromba"), ("head", [-4, 18, -13], [2, 3, 1], "orelha"), ("head", [2, 18, -13], [2, 3, 1], "orelha"), ("body", [-1, 18, -10], [2, 1, 10], "crina")]
BICHOS["anta"] = dict(ossos=o, cubos=c, cores={"corpo": "#5a4636", "cabeca": "#66503e", "perna": "#3a2c22", "tromba": "#76604c", "orelha": "#e8e0d0", "crina": "#2a1e16", "barriga": "#7a6450"}, olhos="#0e0a08", anim="quadrupede")

o, c = corrente((4, 3, 6), (3, 3, 8), 6)
BICHOS["surucucu"] = dict(ossos=o, cubos=c, cores={"corpo": "#c08a4a", "cabeca": "#a8743a", "cauda": "#6e5230", "barriga": "#ecdcb4"}, olhos="#f0c030", pintas="#1e130a", anim="cobra")

o = [("body", None, [0, 3, 0]), ("head", "body", [0, 6, -1]), ("wing0", "body", [-2, 5.5, 0]), ("wing1", "body", [2, 5.5, 0]), ("tail", "body", [0, 4, 2])]
c = [("body", [-2, 2, -2], [4, 4, 5], "corpo"), ("head", [-1.5, 5, -4], [3, 3, 3], "cabeca"), ("head", [-0.5, 5.5, -6], [1, 1, 2], "bico"), ("body", [-1.5, 3, -2.5], [3, 3, 1], "peito"),
     ("wing0", [-3, 2.5, -1], [1, 3, 4], "asa"), ("wing1", [2, 2.5, -1], [1, 3, 4], "asa"), ("tail", [-1, 4, 3], [2, 1, 4], "cauda"), ("body", [-1.5, 0, 0], [1, 2, 1], "pe"), ("body", [0.5, 0, 0], [1, 2, 1], "pe")]
BICHOS["uirapuru"] = dict(ossos=o, cubos=c, cores={"corpo": "#6a4426", "cabeca": "#b4501e", "peito": "#d06a26", "bico": "#2a2420", "asa": "#4e321c", "cauda": "#3e2816", "pe": "#8a7a6a", "barriga": "#a89078"}, olhos="#101010", anim="ave")

BICHOS["seringueiro"] = pessoa({"corpo": "#d8cfb4", "cabeca": "#8a5a3c", "braco": "#8a5a3c", "perna": "#46566a", "bota": "#1e1c1c", "chapeu": "#6e5a34", "lampiao": "#c89a3a", "bolsa": "#5a4024", "barriga": "#d8cfb4"},
                               [("head", [-4.5, 30, -4.5], [9, 3, 9], "chapeu"), ("head", [-1.5, 30, -6.5], [3, 4, 2], "lampiao"), ("leg0", [-4.5, 0, -2.5], [5, 6, 5], "bota"), ("leg1", [-0.5, 0, -2.5], [5, 6, 5], "bota"), ("body", [4, 13, -2.5], [2, 5, 5], "bolsa")])

BICHOS["mae_seringueira"] = pessoa({"corpo": "#3e6a34", "cabeca": "#9c8468", "braco": "#8c765c", "perna": "#7c6850", "cabelo": "#2e4a22", "folha": "#5a9a44", "leite": "#f6f2e6", "barriga": "#3e6a34"},
                                   [("head", [-4.5, 30, -4.5], [9, 3, 9], "cabelo"), ("head", [-4.5, 14, 2], [9, 16, 3], "cabelo"), ("head", [-5, 32, -5], [10, 2, 10], "folha"), ("body", [-5, 9, -3], [10, 4, 6], "folha"),
                                    ("leg0", [-3.5, 3, -2.5], [3, 5, 1], "leite"), ("leg1", [0.5, 3, -2.5], [3, 5, 1], "leite")])

# Onça-boi: onça do tamanho de um touro, com cascos no lugar das patas.
o, c = quadrupede((11, 11, 24), (9, 8, 9), (4, 11, 4))
o.append(("tail", "body", [0, 20, 12]))
c += [("tail", [-1, 19, 12], [2, 2, 14], "cauda"), ("tail", [-1.5, 18.5, 26], [3, 3, 3], "ponta"), ("head", [-2.5, 15, -22], [5, 4, 3], "focinho"), ("head", [-4.5, 23, -16], [3, 2, 1], "orelha"), ("head", [1.5, 23, -16], [3, 2, 1], "orelha")]
for i, (x, z) in enumerate([(-6, 7.5), (1, 7.5), (-6, -12.5), (1, -12.5)]):
    c.append((f"leg{i}", [x, 0, z], [5, 3, 5], "casco"))
BICHOS["onca_boi"] = dict(ossos=o, cubos=c, cores={"corpo": "#b8742a", "cabeca": "#c08032", "perna": "#a4662a", "cauda": "#b8742a", "ponta": "#1e140e", "focinho": "#e8d8b4", "orelha": "#2a1c12", "casco": "#1a1614", "barriga": "#ecd8ac"},
                          olhos="#ff5020", pintas="#241610", anim="onca_boi")

BICHOS["bola"] = dict(ossos=[("body", None, [0, 4, 0])], cubos=[("body", [-4, 1, -3], [8, 6, 6], "corpo"), ("body", [-3, 1, -4], [6, 6, 8], "corpo"), ("body", [-3, 0, -3], [6, 8, 6], "corpo")],
                      cores={"corpo": "#3a2c22"}, anim="bola")


def box_uv_tamanho(s):
    w_, h_, d_ = [max(1, int(round(x))) for x in s]
    return 2 * (d_ + w_), d_ + h_


def empacotar(cubos):
    """Prateleiras: devolve uv por cubo e o tamanho da textura (largura 64 ou 128)."""
    larg = 64 if max(box_uv_tamanho(s)[0] for _, _, s, _ in cubos) <= 64 else 128
    if sum(box_uv_tamanho(s)[0] * box_uv_tamanho(s)[1] for _, _, s, _ in cubos) > larg * 60:
        larg = 128
    x = y = alt = 0
    uvs = []
    for _, _, s, _ in cubos:
        bw, bh = box_uv_tamanho(s)
        if x + bw > larg:
            x, y, alt = 0, y + alt, 0
        uvs.append([x, y])
        x += bw
        alt = max(alt, bh)
    altura = 32
    while altura < y + alt:
        altura *= 2
    return uvs, larg, altura


def hexrgb(h, f=1.0):
    h = h.lstrip("#")
    return tuple(max(0, min(255, int(int(h[i:i + 2], 16) * f))) for i in (0, 2, 4)) + (255,)


def faces(uv, s):
    """Regiões (x, y, w, h) de cada face no layout de caixa do Minecraft."""
    w_, h_, d_ = [max(1, int(round(x))) for x in s]
    u, v = uv
    return {
        "cima": (u + d_, v, w_, d_), "baixo": (u + d_ + w_, v, w_, d_),
        "leste": (u, v + d_, d_, h_), "frente": (u + d_, v + d_, w_, h_),
        "oeste": (u + d_ + w_, v + d_, d_, h_), "tras": (u + 2 * d_ + w_, v + d_, w_, h_),
    }


def pintar(nome, b, cubos, uvs, larg, alt):
    rnd = random.Random(nome)
    img = Image.new("RGBA", (larg, alt), (0, 0, 0, 0))
    px = img.load()
    for (osso, _, s, parte), uv in zip(cubos, uvs):
        base = b["cores"].get(parte, b["cores"]["corpo"])
        for face, (x0, y0, fw, fh) in faces(uv, s).items():
            cor = b["cores"].get("barriga", base) if face == "baixo" and parte in ("corpo", "cauda") else base
            for yy in range(fh):
                for xx in range(fw):
                    f = 0.9 + rnd.random() * 0.15
                    if face in ("cima",):
                        f += 0.05
                    px[x0 + xx, y0 + yy] = hexrgb(cor, f)
            # Pintas (onça, sucuri) e escamas (pirarucu).
            if b.get("pintas") and parte in ("corpo", "cauda", "cabeca") and face != "baixo":
                for _ in range(max(1, fw * fh // 10)):
                    xx, yy = x0 + rnd.randrange(fw), y0 + rnd.randrange(fh)
                    px[xx, yy] = hexrgb(b["pintas"])
            if b.get("escamas") and parte == "corpo" and face in ("leste", "oeste"):
                for yy in range(fh):
                    for xx in range(fw):
                        if (xx + yy) % 3 == 0 and xx > fw // 2:
                            px[x0 + xx, y0 + yy] = hexrgb(b["escamas"], 0.9 + rnd.random() * 0.2)
            if b.get("faixa_asa") and parte == "asa" and face in ("leste", "oeste"):
                for xx in range(fw):
                    px[x0 + xx, y0] = hexrgb(b["faixa_asa"])
                    if fh > 2:
                        px[x0 + xx, y0 + 1] = hexrgb(b["faixa_asa"])
        if parte == "boca":
            x0, y0, fw, fh = faces(uv, s)["frente"]
            for xx in range(fw):
                for yy in range(fh):
                    px[x0 + xx, y0 + yy] = hexrgb("#f4f0e0" if yy in (0, fh - 1) and xx % 2 == 0 else "#3a0a0a")
        # Olhos e rosto na frente da cabeça.
        if parte == "cabeca":
            x0, y0, fw, fh = faces(uv, s)["frente"]
            ey = y0 + max(0, fh // 3)
            if b.get("mascara") and fw >= 4:
                for xx in range(fw):
                    px[x0 + xx, ey] = hexrgb("#4a3a2a")
            if b.get("ciclope"):
                cx = x0 + fw // 2
                for dx in (-1, 0):
                    for dy in (0, 1):
                        px[cx + dx, ey + dy] = hexrgb(b["olhos"])
            elif fw >= 3:
                px[x0, ey] = hexrgb(b["olhos"])
                px[x0 + fw - 1, ey] = hexrgb(b["olhos"])
            else:
                px[x0, ey] = hexrgb(b["olhos"])
            if b.get("dentes"):
                for xx in range(fw):
                    px[x0 + xx, y0 + fh - 1] = hexrgb("#f4f4f0")
            for lado in ("leste", "oeste") if not b.get("ciclope") else ():
                lx, ly, lw, lh = faces(uv, s)[lado]
                px[lx + (lw - 1 if lado == "leste" else 0), ly + max(0, lh // 3)] = hexrgb(b["olhos"])
    return img


def mapa_uv(nome, cubos, uvs, larg, alt):
    """Imagem para o pedido de arte: cada parte em uma cor, com o nome, em escala 8x."""
    E = 8
    img = Image.new("RGB", (larg * E, alt * E), (30, 30, 30))
    d = ImageDraw.Draw(img)
    paleta = ["#e6194b", "#3cb44b", "#ffe119", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#bcf60c", "#fabebe", "#008080", "#e6beff"]
    for i, ((osso, _, s, parte), uv) in enumerate(zip(cubos, uvs)):
        cor = paleta[i % len(paleta)]
        for face, (x0, y0, fw, fh) in faces(uv, s).items():
            d.rectangle([x0 * E, y0 * E, (x0 + fw) * E - 1, (y0 + fh) * E - 1], outline="white", fill=cor)
            if fw * E >= 40 and fh * E >= 14:
                d.text((x0 * E + 2, y0 * E + 2), f"{parte}:{face}", fill="black")
    img.save(os.path.join(RAIZ, f"docs/artes-fase2/{nome}_uv.png"))


# ---------------------------------------------------------------- animações
def animacoes(nome, tipo, ossos):
    nomes = {o[0] for o in ossos}
    a = {}
    if "head" in nomes and tipo not in ("enguia", "cobra"):
        a[f"animation.am.{nome}.olhar"] = {"loop": True, "bones": {"head": {"rotation": ["query.target_x_rotation", "query.target_y_rotation", 0]}}}
    if tipo == "sereia":
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {
            "tail0": {"rotation": ["math.sin(query.life_time * 200) * 12", 0, 0]},
            "tail1": {"rotation": ["math.sin(query.life_time * 200 - 60) * 25", 0, 0]},
            "arm0": {"rotation": [0, 0, "-10 - math.sin(query.life_time * 120) * 8"]},
            "arm1": {"rotation": [0, 0, "10 + math.sin(query.life_time * 120) * 8"]}}}
    elif tipo == "bipede":
        m = lambda s: {"rotation": [f"{s}math.cos(query.modified_distance_moved * 38.17) * 70.0 * query.modified_move_speed", 0, 0]}
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"leg0": m(""), "leg1": m("-"), "arm0": m("-"), "arm1": m("")}}
    elif tipo == "capelobo":  # como gente; quando grita (variante 1), joga os braços e a cabeça para trás e mostra o umbigo
        m = lambda s: f"{s}math.cos(query.modified_distance_moved * 38.17) * 60.0 * query.modified_move_speed"
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {
            "leg0": {"rotation": [m(""), 0, 0]}, "leg1": {"rotation": [m("-"), 0, 0]},
            "arm0": {"rotation": [f"query.variant == 1 ? -160 : ({m('-')} - 20)", 0, "query.variant == 1 ? 25 + math.sin(query.life_time * 900) * 6 : 0"]},
            "arm1": {"rotation": [f"query.variant == 1 ? -160 : ({m('')} - 20)", 0, "query.variant == 1 ? -25 - math.sin(query.life_time * 900) * 6 : 0"]},
            "body": {"rotation": ["query.variant == 1 ? -12 : 8", 0, 0]}}}
    elif tipo == "ipupiara":  # variante 1: abre os braços para agarrar; variante 2: cansado, curvado e com os braços caídos
        m = lambda s: f"{s}math.cos(query.modified_distance_moved * 38.17) * 50.0 * query.modified_move_speed"
        v = lambda abre, cansa, normal: f"query.variant == 1 ? ({abre}) : (query.variant == 2 ? ({cansa}) : ({normal}))"
        ofega = "math.sin(query.life_time * 400)"
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {
            "leg0": {"rotation": [m(""), 0, 0]}, "leg1": {"rotation": [m("-"), 0, 0]},
            "arm0": {"rotation": [v("-80", "-10", m("-") + " - 15"), v("55", "0", "0"), v("0", "4", "4")]},
            "arm1": {"rotation": [v("-80", "-10", m("") + " - 15"), v("-55", "0", "0"), v("0", "-4", "-4")]},
            "body": {"rotation": [v("-6", f"32 + {ofega} * 4", "8"), 0, 0]}, "tail": {"rotation": [20, "math.sin(query.life_time * 160) * 14", 0]}}}
    elif tipo == "arraia":  # as abas ondulam; a cauda acompanha
        bate = lambda s: {"rotation": [0, 0, f"{s}math.sin(query.life_time * 260) * (8 + 18 * query.modified_move_speed)"]}
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"wing0": bate(""), "wing1": bate("-"), "tail": {"rotation": [0, "math.sin(query.life_time * 160) * 12", 0]}, "tail2": {"rotation": [0, "math.sin(query.life_time * 160 - 60) * 16", 0]}}}
    elif tipo == "onca_boi":  # variante 2: deitada, descansando; variante 1: furiosa
        perna = lambda s, dobra: {"rotation": [f"query.variant == 2 ? {dobra} : {s}math.cos(query.modified_distance_moved * 30) * 55.0 * query.modified_move_speed", 0, 0], "position": [0, "query.variant == 2 ? -7 : 0", 0]}
        desce = {"position": [0, "query.variant == 2 ? -7 : 0", 0]}
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"leg0": perna("", -80), "leg3": perna("", -80), "leg1": perna("-", -80), "leg2": perna("-", -80), "body": desce,
                                           "head": {**desce, "rotation": ["query.variant == 2 ? 22 + math.sin(query.life_time * 120) * 3 : 0", 0, 0]},
                                           "tail": {"rotation": ["query.variant == 2 ? -20 : -45", "math.sin(query.life_time * 150) * (query.variant == 1 ? 30 : 12)", 0]}}}
        del a[f"animation.am.{nome}.olhar"]
    elif tipo == "bola":
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"body": {"rotation": ["query.modified_distance_moved * 110", 0, 0]}}}
    elif tipo.startswith("quadrupede"):
        k = "20.0" if tipo == "quadrupede_lento" else "38.17"
        perna = lambda s: {"rotation": [f"{s}math.cos(query.modified_distance_moved * {k}) * 60.0 * query.modified_move_speed", 0, 0]}
        ossos_anim = {"leg0": perna(""), "leg3": perna(""), "leg1": perna("-"), "leg2": perna("-")}
        if "tail" in nomes:
            ossos_anim["tail"] = {"rotation": [-20, "math.sin(query.life_time * 120) * 12", 0]}
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": ossos_anim}
    elif tipo == "rasteiro":  # corpo baixo: a cauda só vai de um lado para o outro
        perna = lambda s: {"rotation": [f"{s}math.cos(query.modified_distance_moved * 38.17) * 45.0 * query.modified_move_speed", 0, 0]}
        rabo = lambda atraso: {"rotation": [0, f"math.sin(query.life_time * 140 - {atraso}) * (6 + 16 * query.modified_move_speed)", 0]}
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"leg0": perna(""), "leg3": perna(""), "leg1": perna("-"), "leg2": perna("-"),
                                                                   "tail": rabo(0), **({"tail2": rabo(60)} if "tail2" in nomes else {})}}
    elif tipo == "enxame":
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {o[0]: {
            "position": [f"math.sin(query.life_time * {50 + 13 * i} + {i * 70}) * 5", f"math.sin(query.life_time * {70 + 9 * i} + {i * 40}) * 4", f"math.cos(query.life_time * {45 + 11 * i} + {i * 95}) * 5"],
            "scale": f"math.clamp(0.4 + math.sin(query.life_time * {110 + 17 * i} + {i * 80}), 0, 1)"} for i, o in enumerate(ossos)}}
    elif tipo == "ave":
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {
            "wing0": {"rotation": [0, 0, "query.is_on_ground ? 0 : -math.abs(math.sin(query.life_time * 1300)) * 70"]},
            "wing1": {"rotation": [0, 0, "query.is_on_ground ? 0 : math.abs(math.sin(query.life_time * 1300)) * 70"]},
            "tail": {"rotation": [20, 0, 0]}}}
    elif tipo == "golfinho":
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"tail": {"rotation": ["math.sin(query.life_time * 300) * 20", 0, 0]},
                                                                   "body": {"rotation": ["query.target_x_rotation", 0, 0]}}}
    elif tipo == "peixe":
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": {"tail": {"rotation": [0, "math.sin(query.life_time * 600) * 25", 0]},
                                                                   "body": {"rotation": [0, "math.sin(query.life_time * 600 + 90) * 5", "query.is_in_water ? 0 : 90"]}}}
    else:  # enguia, cobra: onda pelos segmentos
        vel = "500" if tipo == "enguia" else "250"
        b = {}
        for o in ossos:
            if o[0].startswith("seg"):
                i = int(o[0][3:])
                b[o[0]] = {"rotation": [0, f"math.sin(query.life_time * {vel} - {i * 50}) * (8 + 14 * query.modified_move_speed)", 0]}
        a[f"animation.am.{nome}.andar"] = {"loop": True, "bones": b}
    return a


# ---------------------------------------------------------------- comportamento
SEM_AMULETO = {"test": "has_tag", "subject": "other", "operator": "!=", "value": "am_amigo"}  # ver scripts/anhanga.ts
SEM_ESCOLTA = {"test": "has_tag", "subject": "other", "operator": "!=", "value": "am_escolta"}  # ariranhas do seu lado: ver scripts/fauna.ts
ARA_PLAYER_NOITE = {"all_of": [{"test": "is_family", "subject": "other", "value": "player"}, {"test": "is_daytime", "value": False}, SEM_AMULETO]}


def comum(nome, vida, caixa, familias):
    return {
        "minecraft:type_family": {"family": ["am_bicho", nome, *familias]},
        "minecraft:health": {"value": vida, "max": vida},
        "minecraft:collision_box": {"width": caixa[0], "height": caixa[1]},
        "minecraft:physics": {}, "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
        "minecraft:nameable": {}, "minecraft:despawn": {"despawn_from_distance": {}},
        "minecraft:loot": {"table": f"loot_tables/entities/am_{nome}.json"},
        "minecraft:behavior.look_at_player": {"priority": 8, "look_distance": 6, "probability": 0.02},
        "minecraft:behavior.random_look_around": {"priority": 9},
    }


def terrestre(vel, escala=1.0, nada=True, escala_pulo=True):
    c = {"minecraft:movement": {"value": vel}, "minecraft:movement.basic": {}, "minecraft:jump.static": {},
         "minecraft:navigation.walk": {"can_path_over_water": True, "avoid_water": False, "can_swim": nada, "avoid_damage_blocks": True},
         "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": True, "breathes_water": False},
         "minecraft:behavior.float": {"priority": 0}, "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 1.0}}
    if escala != 1.0:
        c["minecraft:scale"] = {"value": escala}
    return c


def aquatico(vel, ar=False):
    # Sem has_gravity: false o peixe afunda (é assim nos peixes do jogo).
    return {"minecraft:physics": {"has_gravity": False}, "minecraft:movement": {"value": vel}, "minecraft:underwater_movement": {"value": vel}, "minecraft:movement.sway": {"sway_amplitude": 0.0},
            "minecraft:navigation.generic": {"is_amphibious": False, "can_path_over_water": False, "can_swim": True, "can_walk": False, "can_breach": ar, "can_sink": False},
            "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": ar, "breathes_water": True, "generates_bubbles": False},
            "minecraft:behavior.swim_idle": {"priority": 5, "idle_time": 5.0, "success_rate": 0.1},
            "minecraft:behavior.random_swim": {"priority": 4, "speed_multiplier": 1.0, "xz_dist": 16, "y_dist": 4, "interval": 0}}


def caca(dano, raio, alvos, efeito=None, pulo=False, vel_ataque=1.2):
    c = {"minecraft:attack": {"damage": dano}, "minecraft:behavior.hurt_by_target": {"priority": 1},
         "minecraft:behavior.melee_box_attack": {"priority": 2, "speed_multiplier": vel_ataque, "track_target": True},
         "minecraft:behavior.nearest_attackable_target": {"priority": 3, "must_see": True, "reselect_targets": True, "within_radius": raio,
                                                          "entity_types": [{"filters": f, "max_dist": raio} for f in alvos]}}
    if efeito:
        c["minecraft:attack"].update({"effect_name": efeito[0], "effect_duration": efeito[1]})
    if pulo:
        c["minecraft:behavior.leap_at_target"] = {"priority": 3, "yd": 0.4, "must_be_on_ground": True}
    return c


def familia(f):
    return {"test": "is_family", "subject": "other", "value": f}


def reproducao(nome, itens):
    return {
        "component_groups": {
            "am:filhote": {"minecraft:is_baby": {}, "minecraft:scale": {"value": 0.5},
                           "minecraft:ageable": {"duration": 1200, "feed_items": itens, "grow_up": {"event": "minecraft:ageable_grow_up", "target": "self"}},
                           "minecraft:behavior.follow_parent": {"priority": 5, "speed_multiplier": 1.1}},
            "am:adulto": {"minecraft:breedable": {"require_tame": False, "breed_items": itens,
                                                  "breeds_with": {"mate_type": f"am:{nome}", "baby_type": f"am:{nome}", "breed_event": {"event": "minecraft:entity_born", "target": "baby"}}},
                          "minecraft:behavior.breed": {"priority": 3, "speed_multiplier": 1.0},
                          "minecraft:behavior.tempt": {"priority": 4, "speed_multiplier": 1.2, "items": itens}},
        },
        "events": {
            "minecraft:entity_spawned": {"randomize": [{"weight": 90, "add": {"component_groups": ["am:adulto"]}}, {"weight": 10, "add": {"component_groups": ["am:filhote"]}}]},
            "minecraft:entity_born": {"add": {"component_groups": ["am:filhote"]}},
            "minecraft:ageable_grow_up": {"remove": {"component_groups": ["am:filhote"]}, "add": {"component_groups": ["am:adulto"]}},
        },
    }


def anfibio(vel, ar=True):
    """Anda e nada (sucuri, ariranha, jacaré); volta para a água sozinho."""
    return {"minecraft:movement": {"value": vel}, "minecraft:underwater_movement": {"value": vel}, "minecraft:movement.amphibious": {"max_turn": 15}, "minecraft:jump.static": {},
            "minecraft:navigation.generic": {"is_amphibious": True, "can_path_over_water": True, "can_swim": True, "can_walk": True, "can_breach": ar, "can_sink": False},
            "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": True, "breathes_water": True, "generates_bubbles": False},
            "minecraft:behavior.random_swim": {"priority": 5, "speed_multiplier": 1.0, "xz_dist": 14, "y_dist": 3, "interval": 20},
            "minecraft:behavior.move_to_water": {"priority": 6, "search_range": 16, "search_height": 5, "search_count": 1, "goal_radius": 0.1},
            "minecraft:behavior.random_stroll": {"priority": 7, "speed_multiplier": 0.8}}


def panico(vel=1.4):
    return {"minecraft:behavior.panic": {"priority": 1, "speed_multiplier": vel}}


SELVA = {"test": "has_biome_tag", "value": "jungle"}
RIO_QUENTE = {"all_of": [{"test": "has_biome_tag", "value": "river"}, {"test": "has_biome_tag", "operator": "!=", "value": "frozen"}]}

COMPORTAMENTO = {
    "capivara": dict(c={**comum("capivara", 12, (0.9, 0.9), ["mob", "presa"]), **terrestre(0.22), **panico()}, rep=["minecraft:sugar_cane", "minecraft:melon_slice"],
                     spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=12, grupo=(2, 5), dens=8)),
    "onca": dict(c={**comum("onca", 30, (0.8, 0.9), ["mob", "predador"]), **terrestre(0.3),
                    **caca(6, 10, [ARA_PLAYER_NOITE, familia("presa")], pulo=True)},
                 spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=2, grupo=(1, 1), dens=1)),
    "preguica": dict(c={**comum("preguica", 10, (0.7, 0.8), ["mob"]), **terrestre(0.05, nada=True),
                        "minecraft:can_climb": {}},
                     spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=4, grupo=(1, 1), dens=3)),
    "macaco": dict(c={**comum("macaco", 8, (0.5, 0.7), ["mob", "presa"]), **terrestre(0.3), **panico(1.6), "minecraft:can_climb": {}},
                   rep=["am:acai", "minecraft:melon_slice"],
                   spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=8, grupo=(2, 4), dens=6)),
    "arara": dict(c={**comum("arara", 6, (0.5, 0.9), ["mob", "ave"]),
                     "minecraft:movement": {"value": 0.4}, "minecraft:flying_speed": {"value": 0.4}, "minecraft:movement.fly": {}, "minecraft:can_fly": {},
                     "minecraft:navigation.fly": {"can_path_over_water": True, "can_path_from_air": True},
                     "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0},
                     "minecraft:behavior.random_fly": {"priority": 2, "xz_dist": 15, "y_dist": 1, "y_offset": 0, "speed_multiplier": 1.0, "can_land_on_trees": True, "avoid_damage_blocks": True},
                     "minecraft:behavior.float": {"priority": 0}, **panico(1.5)},
                  spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=8, grupo=(2, 3), dens=6)),
    "boto": dict(c={**comum("boto", 20, (0.9, 0.6), ["mob", "aquatico"]), **aquatico(0.13, ar=True), **panico(1.6)},
                 spawn=dict(pop="water_animal", onde="water", bioma={"any_of": [RIO_QUENTE, SELVA]}, peso=3, grupo=(1, 2), dens=2)),
    "piranha": dict(c={**comum("piranha", 4, (0.4, 0.4), ["mob", "aquatico", "peixe"]), **aquatico(0.16),
                       **caca(3, 10, [{"all_of": [familia("player"), {"test": "in_water", "subject": "other", "value": True}, SEM_AMULETO, SEM_ESCOLTA]}, familia("presa")], vel_ataque=1.6)},
                    spawn=dict(pop="water_animal", onde="water", bioma={"any_of": [SELVA, RIO_QUENTE]}, peso=10, grupo=(3, 6), dens=10)),
    "pirarucu": dict(c={**comum("pirarucu", 20, (0.8, 0.6), ["mob", "aquatico", "peixe"]), **aquatico(0.1), **panico(1.5)},
                     spawn=dict(pop="water_animal", onde="water", bioma={"any_of": [SELVA, RIO_QUENTE]}, peso=4, grupo=(1, 1), dens=3)),
    "poraque": dict(c={**comum("poraque", 10, (0.5, 0.4), ["mob", "aquatico", "peixe"]), **aquatico(0.1),
                       **caca(4, 3, [{"all_of": [familia("player"), {"test": "in_water", "subject": "other", "value": True}, SEM_AMULETO, SEM_ESCOLTA]}], efeito=("slowness", 3))},
                    spawn=dict(pop="water_animal", onde="water", bioma={"any_of": [SELVA, RIO_QUENTE]}, peso=2, grupo=(1, 1), dens=2)),
    "sucuri": dict(c={**comum("sucuri", 40, (0.9, 0.5), ["mob", "predador"]), "minecraft:movement": {"value": 0.15}, "minecraft:underwater_movement": {"value": 0.15},
                      "minecraft:movement.amphibious": {"max_turn": 15}, "minecraft:jump.static": {},
                      "minecraft:navigation.generic": {"is_amphibious": True, "can_path_over_water": True, "can_swim": True, "can_walk": True, "can_breach": False, "can_sink": False},
                      "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": True, "breathes_water": True},
                      "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 1.0},
                      "minecraft:behavior.random_swim": {"priority": 6, "speed_multiplier": 1.0, "xz_dist": 10, "y_dist": 3, "interval": 20},
                      **caca(5, 6, [{"all_of": [familia("player"), SEM_AMULETO]}, familia("presa")], efeito=("slowness", 4))},
                   spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=2, grupo=(1, 1), dens=1)),
}

AGUA_DA_MATA = {"any_of": [SELVA, RIO_QUENTE]}
TOCAR = lambda texto: {"minecraft:interact": {"interactions": [{"on_interact": {"filters": familia("player"), "event": "am:toque", "target": "self"}, "interact_text": texto}]}}
TOQUE = {"am:toque": {}}  # quem age é o script, em scripts/fauna.ts
_arara = COMPORTAMENTO["arara"]["c"]
COMPORTAMENTO["tucano"] = dict(c={**_arara, **comum("tucano", 6, (0.5, 0.9), ["mob", "ave"]), **TOCAR("action.interact.feed")}, eventos=TOQUE,
                               spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=6, grupo=(1, 2), dens=4))
# Tamanduá: manso, mas quem bate leva o abraço (as garras).
COMPORTAMENTO["tamandua"] = dict(c={**comum("tamandua", 24, (0.9, 1.0), ["mob"]), **terrestre(0.16), **{k: v for k, v in caca(8, 8, []).items() if "nearest" not in k},
                                    **TOCAR("action.interact.feed")},
                                 eventos=TOQUE, spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=4, grupo=(1, 1), dens=2))
_ariranha = caca(4, 10, [familia("jacare"), familia("peixe")], vel_ataque=1.4)
_ariranha["minecraft:behavior.hurt_by_target"]["alert_same_type"] = True  # mexeu com uma, mexeu com a família
_ariranha["minecraft:behavior.nearest_attackable_target"]["attack_interval"] = 20  # sem isto, acabam com os peixes do rio
COMPORTAMENTO["ariranha"] = dict(c={**comum("ariranha", 20, (0.7, 0.6), ["mob"]), **anfibio(0.2), **_ariranha, **TOCAR("action.interact.feed")}, eventos=TOQUE,
                                 spawn=dict(pop="water_animal", onde="water", bioma=AGUA_DA_MATA, peso=4, grupo=(2, 4), dens=4))
COMPORTAMENTO["jacare"] = dict(c={**comum("jacare", 45, (1.2, 0.7), ["mob", "predador"]), **anfibio(0.14), "minecraft:scale": {"value": 1.15}, "minecraft:knockback_resistance": {"value": 0.6},
                                  **caca(8, 7, [{"all_of": [familia("player"), SEM_AMULETO, SEM_ESCOLTA]}, familia("presa")], vel_ataque=1.7)},
                               spawn=dict(pop="water_animal", onde="water", bioma=AGUA_DA_MATA, peso=2, grupo=(1, 1), dens=2))
COMPORTAMENTO["sapo"] = dict(c={**comum("sapo", 3, (0.4, 0.4), ["mob"]), **terrestre(0.14), **panico(1.5), "minecraft:variant": {"value": 0}, **TOCAR("am.botao.veneno")},
                             grupos={f"am:cor{i}": {"minecraft:variant": {"value": i}} for i in range(3)},
                             eventos={**TOQUE, "minecraft:entity_spawned": {"randomize": [{"weight": 1, "add": {"component_groups": [f"am:cor{i}"]}} for i in range(3)]}},
                             spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=6, grupo=(1, 3), dens=4))
_vaga = {k: v for k, v in _arara.items() if "panic" not in k and "float" not in k}
COMPORTAMENTO["vagalume"] = dict(c={**_vaga, **comum("vagalume", 1, (1.0, 1.0), ["inseto"]), "minecraft:movement": {"value": 0.08}, "minecraft:flying_speed": {"value": 0.08},
                                    "minecraft:physics": {"has_gravity": False}, "minecraft:pushable": {"is_pushable": False, "is_pushable_by_piston": False}, **TOCAR("am.botao.pegar"),
                                    "minecraft:behavior.random_fly": {"priority": 2, "xz_dist": 6, "y_dist": 1, "y_offset": 0, "speed_multiplier": 1.0, "can_land_on_trees": False, "avoid_damage_blocks": True}},
                                 eventos=TOQUE, spawn=None)
COMPORTAMENTO["tambaqui"] = dict(c={**comum("tambaqui", 10, (0.6, 0.6), ["mob", "aquatico", "peixe"]), **aquatico(0.11), **panico(1.5)},
                                 spawn=dict(pop="water_animal", onde="water", bioma=AGUA_DA_MATA, peso=6, grupo=(1, 3), dens=5))


def sem_despawn(c):
    c = dict(c)
    c.pop("minecraft:despawn", None)
    return c


COMPORTAMENTO["curupira"] = dict(c={**sem_despawn(comum("curupira", 80, (0.6, 1.8), ["mob", "lenda", "monster"])), **terrestre(0.38),
                                    **caca(6, 32, [familia("player")], efeito=("slowness", 2), vel_ataque=1.3),
                                    "minecraft:boss": {"name": "Curupira", "hud_range": 30, "should_darken_sky": False},
                                    "minecraft:fire_immune": {}, "minecraft:knockback_resistance": {"value": 0.6},
                                    "minecraft:follow_range": {"value": 40, "max": 48}, "minecraft:scale": {"value": 0.9},
                                    "minecraft:experience_reward": {"on_death": "50"}},
                                 spawn=None)

def ribeirinho(nome):
    c = sem_despawn(comum(nome, 20, (0.6, 1.9), ["ribeirinho", "pessoa"]))
    c.pop("minecraft:loot")
    c.update({
        **terrestre(0.5), "minecraft:persistent": {}, **panico(0.8),
        "minecraft:navigation.walk": {"can_path_over_water": True, "can_open_doors": True, "avoid_water": True, "avoid_damage_blocks": True},
        "minecraft:home": {"restriction_radius": 16},
        "minecraft:economy_trade_table": {"display_name": f"entity.am:{nome}.name", "table": f"trading/am_{nome}.json", "new_screen": True,
                                          "persist_trades": True, "convert_trades_economy": False},
        "minecraft:trade_resupply": {},
        "minecraft:behavior.trade_with_player": {"priority": 1},
        "minecraft:behavior.look_at_trading_player": {"priority": 2},
    })
    c["minecraft:behavior.random_stroll"] = {"priority": 6, "speed_multiplier": 0.6}
    return dict(c=c, spawn=None)


COMPORTAMENTO["pescador"] = ribeirinho("pescador")
COMPORTAMENTO["farinheira"] = ribeirinho("farinheira")


def troca(quer, qtd_quer, da, qtd_da, usos=12):
    return {"wants": [{"item": quer, "quantity": qtd_quer}], "gives": [{"item": da, "quantity": qtd_da}], "trader_exp": 2, "max_uses": usos, "reward_exp": True}


ESM = "minecraft:emerald"
TROCAS = {
    "pescador": [troca("am:piranha", 6, ESM, 1), troca("am:camarao", 10, ESM, 1), troca("am:pirarucu", 2, ESM, 2), troca("am:tambaqui", 4, ESM, 1),
                 troca(ESM, 2, "am:matapi", 1), troca(ESM, 4, "am:arpao", 1, 4), troca(ESM, 1, "minecraft:jungle_boat", 1, 4),
                 troca(ESM, 10, "am:motor_rabeta", 1, 2), troca(ESM, 1, "am:jambu", 4),
                 troca(ESM, 1, "am:cuia", 3), troca(ESM, 2, "am:rede", 1, 4), troca(ESM, 5, "am:zarabatana", 1, 2)],
    "seringueiro": [troca("am:pela_borracha", 1, ESM, 2), troca("am:latex", 8, ESM, 1), troca("am:farinha", 10, ESM, 1), troca(ESM, 1, "am:tigelinha", 4), troca(ESM, 3, "am:faca_seringa", 1, 4), troca(ESM, 2, "am:muda_seringueira", 1),
                    troca(ESM, 5, "am:poronga", 1, 2), troca(ESM, 2, "am:andiroba", 6), troca(ESM, 4, "am:bola_borracha", 1, 4), troca(ESM, 6, "am:defumador", 1, 2)],
    "farinheira": [troca("am:mandioca", 12, ESM, 1), troca("am:acai", 10, ESM, 1), troca("am:castanha", 8, ESM, 1),
                   troca(ESM, 1, "am:farinha", 8), troca(ESM, 2, "am:tucupi", 1, 8), troca(ESM, 3, "am:tacaca", 1, 6),
                   troca(ESM, 2, "am:beiju", 3), troca(ESM, 3, "am:oferenda", 1, 4), troca(ESM, 6, "am:forno_farinha", 1, 2),
                   troca("am:cupuacu", 4, ESM, 1), troca(ESM, 2, "am:panela_barro", 1, 4), troca(ESM, 1, "am:maniva", 6), troca(ESM, 2, "am:muda_cupuacu", 1), troca(ESM, 2, "am:repelente", 2),
                   troca("am:cafe_grao", 8, ESM, 1), troca(ESM, 1, "am:pe_cafe", 1), troca(ESM, 3, "am:banho_cheiro", 1, 6)],
}

def lenda(nome, vida, chefe=None):
    c = sem_despawn(comum(nome, vida, (0.6, 1.8), ["mob", "lenda"]))
    c["minecraft:persistent"] = {}
    if chefe:
        c["minecraft:boss"] = {"name": chefe, "hud_range": 30, "should_darken_sky": False}
    return c


COMPORTAMENTO["iara"] = dict(c={**lenda("iara", 60, "Iara"), **aquatico(0.14), "minecraft:knockback_resistance": {"value": 0.5},
                                **caca(5, 14, [{"all_of": [familia("player"), {"test": "in_water", "subject": "other", "value": True}]}], efeito=("nausea", 4), vel_ataque=1.4)},
                             spawn=None)
COMPORTAMENTO["boto_encantado"] = dict(c={**lenda("boto_encantado", 30), **terrestre(0.45),
                                          "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 0.6},
                                          "minecraft:interact": {"interactions": [{"on_interact": {"filters": familia("player"), "event": "am:conversa", "target": "self"},
                                                                                   "interact_text": "action.interact.talk"}]}},
                                       spawn=None, eventos={"am:conversa": {}})
COMPORTAMENTO["saci"] = dict(c={**lenda("saci", 20), **terrestre(0.42), "minecraft:fire_immune": {},
                                "minecraft:behavior.avoid_mob_type": {"priority": 2, "entity_types": [{"filters": familia("player"), "max_dist": 5,
                                                                                                        "walk_speed_multiplier": 1.3, "sprint_speed_multiplier": 1.6}]}},
                             spawn=None)
COMPORTAMENTO["cobra_grande"] = dict(c={**lenda("cobra_grande", 150, "Cobra Grande"), "minecraft:scale": {"value": 1.6},
                                        "minecraft:collision_box": {"width": 1.4, "height": 0.9},
                                        "minecraft:movement": {"value": 0.18}, "minecraft:underwater_movement": {"value": 0.2},
                                        "minecraft:movement.amphibious": {"max_turn": 10}, "minecraft:jump.static": {},
                                        "minecraft:navigation.generic": {"is_amphibious": True, "can_path_over_water": True, "can_swim": True, "can_walk": True, "can_breach": True, "can_sink": False},
                                        "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": True, "breathes_water": True},
                                        "minecraft:behavior.random_swim": {"priority": 6, "speed_multiplier": 1.0, "xz_dist": 16, "y_dist": 3, "interval": 20},
                                        "minecraft:knockback_resistance": {"value": 0.9},
                                        **caca(8, 24, [familia("player"), familia("presa")], efeito=("slowness", 3), vel_ataque=1.3)},
                                     spawn=None)

COMPORTAMENTO["mapinguari"] = dict(c={**lenda("mapinguari", 300, "Mapinguari"), **terrestre(0.22), "minecraft:scale": {"value": 1.5},
                                      "minecraft:collision_box": {"width": 1.4, "height": 3.2}, "minecraft:fire_immune": {},
                                      "minecraft:knockback_resistance": {"value": 1.0},
                                      "minecraft:damage_sensor": {"triggers": [{"cause": "projectile", "deals_damage": "no"}, {"cause": "fall", "deals_damage": "no"}]},
                                      "minecraft:follow_range": {"value": 48, "max": 64},
                                      "minecraft:experience_reward": {"on_death": "200"},
                                      **caca(12, 32, [familia("player")], efeito=("slowness", 3), vel_ataque=1.2)},
                                   spawn=None)

CONVERSA = lambda texto: {"minecraft:interact": {"interactions": [{"on_interact": {"filters": familia("player"), "event": "am:conversa", "target": "self"}, "interact_text": texto}]}}
COMPORTAMENTO["matinta_ave"] = dict(c={**lenda("matinta_ave", 12), "minecraft:collision_box": {"width": 0.7, "height": 1.1},
                                       "minecraft:movement": {"value": 0.3}, "minecraft:flying_speed": {"value": 0.3}, "minecraft:movement.fly": {}, "minecraft:can_fly": {},
                                       "minecraft:navigation.fly": {"can_path_over_water": True, "can_path_from_air": True},
                                       "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0},
                                       "minecraft:behavior.random_fly": {"priority": 4, "xz_dist": 6, "y_dist": 1, "y_offset": 0, "speed_multiplier": 1.0, "can_land_on_trees": True, "avoid_damage_blocks": True},
                                       "minecraft:behavior.look_at_player": {"priority": 2, "look_distance": 16, "probability": 0.4},
                                       "minecraft:behavior.float": {"priority": 0}, **CONVERSA("action.interact.talk")},
                                    spawn=None, eventos={"am:conversa": {}})
COMPORTAMENTO["matinta"] = dict(c={**lenda("matinta", 30), **terrestre(0.25), "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 0.5},
                                   "minecraft:behavior.look_at_player": {"priority": 2, "look_distance": 10, "probability": 0.5}, **CONVERSA("action.interact.talk")},
                                spawn=None, eventos={"am:conversa": {}})
# Boitatá: bravo por padrão; o script troca o grupo quando o jogador fica agachado e parado.
_caca = caca(5, 28, [familia("player")], vel_ataque=1.35)
COMPORTAMENTO["boitata"] = dict(c={**lenda("boitata", 70, "Boitatá"), **terrestre(0.3, nada=True), "minecraft:collision_box": {"width": 1.0, "height": 0.8}, "minecraft:scale": {"value": 1.3},
                                   "minecraft:fire_immune": {}, "minecraft:knockback_resistance": {"value": 0.6}, "minecraft:attack": _caca["minecraft:attack"],
                                   "minecraft:follow_range": {"value": 32, "max": 40}, "minecraft:experience_reward": {"on_death": "40"},
                                   "minecraft:hurt_on_condition": {"damage_conditions": [{"filters": {"test": "in_contact_with_water"}, "cause": "drowning", "damage_per_tick": 1}]}},
                                spawn=None, grupos={"am:bravo": {k: v for k, v in _caca.items() if k != "minecraft:attack"}},
                                eventos={"minecraft:entity_spawned": {"add": {"component_groups": ["am:bravo"]}}, "am:enfurecer": {"add": {"component_groups": ["am:bravo"]}},
                                         "am:acalmar": {"remove": {"component_groups": ["am:bravo"]}}})
COMPORTAMENTO["anhanga"] = dict(c={**lenda("anhanga", 40), **terrestre(0.25), "minecraft:collision_box": {"width": 0.8, "height": 1.5}, "minecraft:fire_immune": {},
                                   "minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": "no"}]}, "minecraft:knockback_resistance": {"value": 1.0},
                                   "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 0.6},
                                   "minecraft:behavior.look_at_player": {"priority": 2, "look_distance": 20, "probability": 0.5}, **CONVERSA("action.interact.feed")},
                                spawn=None, eventos={"am:conversa": {}})

# Pacote 5 (1.5.0): a serra. No mapa novo nascem no bioma am:serra; nos outros, o script traz para perto das Cabeceiras (scripts/serra.ts).
NA_SERRA = {"test": "has_biome_tag", "value": "am_serra"}
COMPORTAMENTO["galo_da_serra"] = dict(c={**_arara, **comum("galo_da_serra", 6, (0.5, 0.8), ["mob", "ave"]), **TOCAR("action.interact.feed")}, eventos=TOQUE,
                                      spawn=dict(pop="animal", onde="surface", bioma=NA_SERRA, peso=10, grupo=(2, 4), dens=6))
COMPORTAMENTO["gaviao_real"] = dict(c={**{k: v for k, v in _arara.items() if "panic" not in k}, **comum("gaviao_real", 24, (0.8, 1.3), ["mob", "ave", "predador"]), "minecraft:movement": {"value": 0.5}, "minecraft:flying_speed": {"value": 0.5},
                                       "minecraft:behavior.random_fly": {"priority": 5, "xz_dist": 20, "y_dist": 4, "y_offset": 2, "speed_multiplier": 1.0, "can_land_on_trees": True, "avoid_damage_blocks": True},
                                       **{k: v for k, v in caca(5, 16, []).items() if "nearest" not in k}, **TOCAR("action.interact.feed")}, eventos=TOQUE,
                                    spawn=dict(pop="animal", onde="surface", bioma=NA_SERRA, peso=4, grupo=(1, 1), dens=2))
# Capelobo: o couro segura quase todo golpe. Quando ele para e grita, o umbigo fica à mostra e a pancada vale o dobro.
_caca = caca(9, 32, [familia("player")], efeito=("slowness", 2), vel_ataque=1.35)
_couro = lambda x: {"minecraft:damage_sensor": {"triggers": [{"cause": "fall", "deals_damage": "no"}, {"cause": "all", "deals_damage": "yes", "damage_multiplier": x}]}}
COMPORTAMENTO["capelobo"] = dict(c={**lenda("capelobo", 120, "Capelobo"), **terrestre(0.27), "minecraft:collision_box": {"width": 0.9, "height": 2.2}, "minecraft:scale": {"value": 1.15}, "minecraft:knockback_resistance": {"value": 0.8},
                                    "minecraft:attack": _caca["minecraft:attack"], "minecraft:follow_range": {"value": 40, "max": 48}, "minecraft:experience_reward": {"on_death": "80"}},
                                 spawn=None,
                                 grupos={"am:fechado": {**{k: v for k, v in _caca.items() if k != "minecraft:attack"}, **_couro(0.25), "minecraft:variant": {"value": 0}},
                                         "am:gritando": {**_couro(2.0), "minecraft:variant": {"value": 1}, "minecraft:movement": {"value": 0.0}}},
                                 eventos={"minecraft:entity_spawned": {"add": {"component_groups": ["am:fechado"]}},
                                          "am:gritar": {"remove": {"component_groups": ["am:fechado"]}, "add": {"component_groups": ["am:gritando"]}},
                                          "am:avancar": {"remove": {"component_groups": ["am:gritando"]}, "add": {"component_groups": ["am:fechado"]}}})

# Pacote 6 (1.6.0): o fundo do rio. Ver scripts/rio.ts, norato.ts e encante.ts.
COMPORTAMENTO["peixe_boi"] = dict(c={**comum("peixe_boi", 30, (1.1, 0.8), ["mob", "aquatico"]), **aquatico(0.06, ar=True), **panico(1.8), "minecraft:scale": {"value": 1.25}, **TOCAR("action.interact.feed")}, eventos=TOQUE,
                                  spawn=dict(pop="water_animal", onde="water", bioma=AGUA_DA_MATA, peso=2, grupo=(1, 2), dens=2))
COMPORTAMENTO["tartaruga"] = dict(c={**comum("tartaruga", 24, (0.9, 0.5), ["mob"]), **anfibio(0.09), **panico(1.2)},
                                  grupos={"am:filhote": {"minecraft:is_baby": {}, "minecraft:scale": {"value": 0.35}, "minecraft:ageable": {"duration": 2400, "grow_up": {"event": "am:crescer", "target": "self"}}}},
                                  eventos={"am:filhote": {"add": {"component_groups": ["am:filhote"]}}, "am:crescer": {"remove": {"component_groups": ["am:filhote"]}}},
                                  spawn=dict(pop="water_animal", onde="water", bioma=AGUA_DA_MATA, peso=3, grupo=(1, 2), dens=3))
COMPORTAMENTO["arraia"] = dict(c={**comum("arraia", 10, (0.9, 0.3), ["mob", "aquatico"]), **aquatico(0.05), "minecraft:physics": {"has_gravity": True}},
                               spawn=dict(pop="water_animal", onde="water", bioma=AGUA_DA_MATA, peso=2, grupo=(1, 1), dens=2))
_manso = {"minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": "no"}]}, "minecraft:knockback_resistance": {"value": 1.0}}
COMPORTAMENTO["norato"] = dict(c={**lenda("norato", 60), **anfibio(0.12), **_manso, "minecraft:collision_box": {"width": 1.1, "height": 0.8}, "minecraft:scale": {"value": 1.3},
                                  "minecraft:behavior.look_at_player": {"priority": 2, "look_distance": 16, "probability": 0.5}, **CONVERSA("action.interact.talk")},
                               spawn=None, eventos={"am:conversa": {}})
COMPORTAMENTO["honorato"] = dict(c={**lenda("honorato", 40), **terrestre(0.4), **_manso, "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 0.5},
                                    "minecraft:behavior.look_at_player": {"priority": 2, "look_distance": 12, "probability": 0.5}, **CONVERSA("action.interact.talk")},
                                 spawn=None, eventos={"am:conversa": {}})
# Ipupiara: o abraço dele quebra os ossos. Ele abre os braços (grupo am:armando) e agarra quem estiver perto; se não pegar ninguém, cansa e fica aberto.
_caca = caca(9, 24, [familia("player")], efeito=("slowness", 2), vel_ataque=1.3)
_parado = {"minecraft:movement": {"value": 0.0}}
COMPORTAMENTO["ipupiara"] = dict(c={**lenda("ipupiara", 180, "Ipupiara"), **terrestre(0.27), "minecraft:collision_box": {"width": 1.0, "height": 2.4}, "minecraft:scale": {"value": 1.2}, "minecraft:knockback_resistance": {"value": 1.0},
                                    "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": True, "breathes_water": True},
                                    "minecraft:attack": _caca["minecraft:attack"], "minecraft:follow_range": {"value": 32, "max": 40}, "minecraft:experience_reward": {"on_death": "120"}},
                                 spawn=None,
                                 grupos={"am:solto": {**{k: v for k, v in _caca.items() if k != "minecraft:attack"}, **_couro(0.35), "minecraft:variant": {"value": 0}},
                                         "am:armando": {**_couro(0.35), **_parado, "minecraft:variant": {"value": 1}},
                                         "am:cansado": {**_couro(1.75), **_parado, "minecraft:variant": {"value": 2}}},
                                 eventos={"minecraft:entity_spawned": {"add": {"component_groups": ["am:solto"]}},
                                          "am:armar": {"remove": {"component_groups": ["am:solto", "am:cansado"]}, "add": {"component_groups": ["am:armando"]}},
                                          "am:cansar": {"remove": {"component_groups": ["am:solto", "am:armando"]}, "add": {"component_groups": ["am:cansado"]}},
                                          "am:soltar": {"remove": {"component_groups": ["am:armando", "am:cansado"]}, "add": {"component_groups": ["am:solto"]}}})

# Pacote 7 (1.7.0): o seringal. Ver scripts/seringal.ts, bola.ts, mata7.ts e onca_boi.ts.
COMPORTAMENTO["cutia"] = dict(c={**comum("cutia", 8, (0.5, 0.6), ["mob", "presa"]), **terrestre(0.32), **panico(1.6), **TOCAR("action.interact.feed")}, eventos=TOQUE,
                              spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=6, grupo=(1, 2), dens=4))
# Anta: ganhou fruta, deixa montar por 2 minutos (o temporizador do próprio jogo tira o grupo).
COMPORTAMENTO["anta"] = dict(c={**comum("anta", 40, (1.2, 1.3), ["mob"]), **terrestre(0.2), "minecraft:scale": {"value": 1.1}, "minecraft:knockback_resistance": {"value": 0.6}, "minecraft:variable_max_auto_step": {"base_value": 1.1, "controlled_value": 1.1, "jump_prevented_value": 0.6}},
                             grupos={"am:arisca": TOCAR("action.interact.feed"),
                                     "am:amiga": {"minecraft:rideable": {"seat_count": 1, "family_types": ["player"], "interact_text": "action.interact.mount", "seats": [{"position": [0.0, 1.15, 0.1]}]}, "minecraft:input_ground_controlled": {}, "minecraft:movement": {"value": 0.3},
                                                  "minecraft:timer": {"looping": False, "time": 120, "time_down_event": {"event": "am:cansar", "target": "self"}}}},
                             eventos={**TOQUE, "minecraft:entity_spawned": {"add": {"component_groups": ["am:arisca"]}}, "am:amansar": {"remove": {"component_groups": ["am:arisca"]}, "add": {"component_groups": ["am:amiga"]}},
                                      "am:cansar": {"remove": {"component_groups": ["am:amiga"]}, "add": {"component_groups": ["am:arisca"]}}},
                             spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=3, grupo=(1, 1), dens=2))
COMPORTAMENTO["surucucu"] = dict(c={**comum("surucucu", 14, (0.7, 0.4), ["mob"]), **terrestre(0.16), **caca(4, 4, [{"all_of": [familia("player"), SEM_AMULETO]}], vel_ataque=1.4)},
                                 spawn=dict(pop="animal", onde="surface", bioma=SELVA, peso=2, grupo=(1, 1), dens=1))
COMPORTAMENTO["uirapuru"] = dict(c={**_arara, **comum("uirapuru", 4, (0.4, 0.5), ["mob", "ave", "lenda"]), "minecraft:movement": {"value": 0.25}, "minecraft:flying_speed": {"value": 0.25}}, spawn=None)
COMPORTAMENTO["seringueiro"] = ribeirinho("seringueiro")
COMPORTAMENTO["mae_seringueira"] = dict(c={**lenda("mae_seringueira", 40), **terrestre(0.2), **_manso, "minecraft:behavior.random_stroll": {"priority": 6, "speed_multiplier": 0.4},
                                           "minecraft:behavior.look_at_player": {"priority": 2, "look_distance": 16, "probability": 0.6}, **CONVERSA("action.interact.talk")},
                                        spawn=None, eventos={"am:conversa": {}})
# Onça-boi: anda em casal. Uma caça com o couro fechado enquanto a outra descansa, com a guarda aberta; o script troca os turnos. A viúva fica furiosa.
_caca = caca(9, 32, [familia("player")], vel_ataque=1.45)
_avanca = {k: v for k, v in _caca.items() if k != "minecraft:attack"}
_fases = ["am:cacando", "am:descansando", "am:furiosa"]
_fase = lambda n: {"remove": {"component_groups": [f for f in _fases if f != n]}, "add": {"component_groups": [n]}}
COMPORTAMENTO["onca_boi"] = dict(c={**lenda("onca_boi", 90, "Onça-boi"), **terrestre(0.29), "minecraft:collision_box": {"width": 1.3, "height": 1.6}, "minecraft:scale": {"value": 1.1}, "minecraft:knockback_resistance": {"value": 0.9},
                                    "minecraft:attack": _caca["minecraft:attack"], "minecraft:follow_range": {"value": 40, "max": 48}, "minecraft:experience_reward": {"on_death": "60"}},
                                 spawn=None,
                                 grupos={"am:cacando": {**_avanca, **_couro(0.25), "minecraft:variant": {"value": 0}}, "am:descansando": {**_couro(1.5), **_parado, "minecraft:variant": {"value": 2}},
                                         "am:furiosa": {**_avanca, **_couro(1.0), "minecraft:movement": {"value": 0.33}, "minecraft:variant": {"value": 1}}},
                                 eventos={"minecraft:entity_spawned": {"add": {"component_groups": ["am:cacando"]}}, "am:cacar": _fase("am:cacando"), "am:descansar": _fase("am:descansando"), "am:enfurecer": _fase("am:furiosa")})
COMPORTAMENTO["bola"] = dict(c={"minecraft:type_family": {"family": ["bola", "inanimate"]}, "minecraft:health": {"value": 1, "max": 1}, "minecraft:collision_box": {"width": 0.5, "height": 0.5}, "minecraft:physics": {}, "minecraft:persistent": {},
                                "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True}, "minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": "no"}]}, "minecraft:breathable": {"breathes_air": True, "breathes_water": True, "total_supply": 15, "suffocate_time": 0},
                                "minecraft:buoyant": {"apply_gravity": True, "base_buoyancy": 1.05, "simulate_waves": True, "liquid_blocks": ["minecraft:water", "minecraft:flowing_water"]}, **TOCAR("am.botao.chutar")},
                             spawn=None, eventos=TOQUE)

LOOT = {
    "onca_boi": [("am:casco_onca_boi", 1, 2, 1.0)],
    "arraia": [("am:ferrao_arraia", 1, 1, 1.0)],
    "ipupiara": [("am:bigode_ipupiara", 2, 3, 1.0)],
    "jacare": [("am:carne_jacare", 1, 3, 1.0), ("am:dente_jacare", 1, 3, 1.0)],
    "tambaqui": [("am:tambaqui", 1, 2, 1.0)],
    "boitata": [("am:brasa_boitata", 2, 3, 1.0)],
    "capivara": [("am:carne_capivara", 1, 3, 1.0), ("minecraft:leather", 0, 1, 1.0)],
    "arara": [("am:pena_arara", 0, 2, 1.0)],
    "piranha": [("am:piranha", 1, 1, 1.0)],
    "pirarucu": [("am:pirarucu", 1, 2, 1.0)],
    "curupira": [("am:cabelo_curupira", 1, 2, 1.0)],
    "iara": [("am:escama_iara", 1, 2, 1.0)],
    "cobra_grande": [("am:escama_cobra", 3, 5, 1.0)],
    "mapinguari": [("am:garra_mapinguari", 2, 3, 1.0)],
    "capelobo": [("am:unha_capelobo", 2, 3, 1.0)],
}
OVO = {"cutia": ("#7a4a26", "#c8641e"), "anta": ("#5a4636", "#e8e0d0"), "surucucu": ("#c08a4a", "#1e130a"), "uirapuru": ("#6a4426", "#d06a26"), "seringueiro": ("#d8cfb4", "#46566a"),
       "mae_seringueira": ("#3e6a34", "#f6f2e6"), "onca_boi": ("#b8742a", "#1a1614"), "bola": ("#3a2c22", "#6a5442"),
       "peixe_boi": ("#5c6468", "#e8c8c4"), "tartaruga": ("#5a5232", "#d8c88a"), "arraia": ("#6a4e30", "#d8a850"), "norato": ("#d8c078", "#3a8ad0"), "honorato": ("#e8e0c8", "#17120e"), "ipupiara": ("#2e5a5a", "#c8503a"),
       "galo_da_serra": ("#f2701a", "#26201e"), "gaviao_real": ("#3a3e46", "#eceae2"), "capelobo": ("#3c2c22", "#f0a080"),
       "tucano": ("#17171c", "#f28a1e"), "tamandua": ("#5e5348", "#1c1816"), "ariranha": ("#5a3a24", "#ecdcb4"), "jacare": ("#22261e", "#e8b830"), "sapo": ("#1f6fe0", "#f2c81e"),
       "vagalume": ("#1a2a18", "#e8ff70"), "tambaqui": ("#6e7a3e", "#1c1e14"),
       "matinta_ave": ("#2a2430", "#ff5a1a"), "matinta": ("#3a3040", "#c8c4bc"), "boitata": ("#f08a1a", "#fff0a0"), "anhanga": ("#eef0f4", "#ff3a10"),
       "capivara": ("#8a5a3b", "#5e3c25"), "onca": ("#d9a441", "#2a1d12"), "preguica": ("#8b7b64", "#d8c7a6"), "macaco": ("#6b4a2e", "#e6c9a8"),
       "arara": ("#c8202a", "#1f5fbf"), "boto": ("#e8a3b1", "#f4c8d0"), "piranha": ("#8a9aa0", "#c8402a"), "pirarucu": ("#5a6b58", "#a02a2a"),
       "poraque": ("#3d3a2a", "#c87a2a"), "sucuri": ("#4f5a2a", "#151a08"), "curupira": ("#e04a1a", "#3a6b2a"), "pescador": ("#3f6fa8", "#d8b860"), "farinheira": ("#c84a6a", "#f0e0a0"),
       "iara": ("#2f8a7a", "#1a1410"), "boto_encantado": ("#f0f0ea", "#e8a3b1"), "saci": ("#3a2418", "#d01818"), "cobra_grande": ("#1a1d18", "#f0e040"), "mapinguari": ("#4a3a2a", "#e03020")}
NOMES = {"cutia": ("Cutia", "Agouti"), "anta": ("Anta", "Tapir"), "surucucu": ("Surucucu", "Bushmaster"), "uirapuru": ("Uirapuru", "Musician Wren"), "seringueiro": ("Seringueiro", "Rubber Tapper"),
         "mae_seringueira": ("Mãe da Seringueira", "Mother of the Rubber Tree"), "onca_boi": ("Onça-boi", "Ox-hoofed Jaguar"), "bola": ("Bola de Borracha", "Rubber Ball"),
         "peixe_boi": ("Peixe-boi", "Amazonian Manatee"), "tartaruga": ("Tartaruga-da-amazônia", "Giant River Turtle"), "arraia": ("Arraia-de-fogo", "Freshwater Stingray"),
         "norato": ("Cobra Norato", "Cobra Norato"), "honorato": ("Honorato", "Honorato"), "ipupiara": ("Ipupiara", "Ipupiara"),
         "galo_da_serra": ("Galo-da-serra", "Cock-of-the-rock"), "gaviao_real": ("Gavião-real", "Harpy Eagle"), "capelobo": ("Capelobo", "Capelobo"),
         "tucano": ("Tucano", "Toucan"), "tamandua": ("Tamanduá-bandeira", "Giant Anteater"), "ariranha": ("Ariranha", "Giant Otter"), "jacare": ("Jacaré-açu", "Black Caiman"),
         "sapo": ("Sapo-ponta-de-flecha", "Poison Dart Frog"), "vagalume": ("Vaga-lumes", "Fireflies"), "tambaqui": ("Tambaqui", "Tambaqui"),
         "matinta_ave": ("Matinta Pereira", "Matinta Pereira"), "matinta": ("Velha Matinta", "Old Matinta"), "boitata": ("Boitatá", "Boitatá"), "anhanga": ("Anhangá", "Anhangá"),
         "capivara": ("Capivara", "Capybara"), "onca": ("Onça-pintada", "Jaguar"), "preguica": ("Preguiça", "Sloth"), "macaco": ("Macaco-prego", "Capuchin Monkey"),
         "arara": ("Arara-vermelha", "Scarlet Macaw"), "boto": ("Boto-cor-de-rosa", "Pink River Dolphin"), "piranha": ("Piranha", "Piranha"),
         "pirarucu": ("Pirarucu", "Arapaima"), "poraque": ("Poraquê", "Electric Eel"), "sucuri": ("Sucuri", "Anaconda"), "curupira": ("Curupira", "Curupira"), "pescador": ("Pescador Ribeirinho", "Riverside Fisher"),
         "farinheira": ("Farinheira", "Flour Maker"), "iara": ("Iara", "Iara"), "boto_encantado": ("Moço de Branco", "Man in White"),
         "saci": ("Saci", "Saci"), "cobra_grande": ("Cobra Grande", "Great Serpent"), "mapinguari": ("Mapinguari", "Mapinguari")}


# bicho: (parado, machucado, morte, passo, tom, volume)
_P = ("fish.hurt", "fish.death", None)
VOZES = {
    "cutia": ("rabbit.idle", "rabbit.hurt", "rabbit.death", "rabbit.hop", 0.7, 0.5), "anta": ("sniffer.idle", "sniffer.hurt", "sniffer.death", "sniffer.step", 1.4, 0.5), "surucucu": (None, "cat.hiss", "spider.death", None, 0.6, 0.6),
    "uirapuru": (None, "parrot.hurt", "parrot.death", "parrot.step", 1.6, 0.4), "onca_boi": ("ravager.ambient", "ravager.hurt", "ravager.death", "ravager.step", 1.1, 0.8),
    "peixe_boi": ("dolphin.idle_water", "dolphin.hurt", "dolphin.death", None, 0.5, 0.5), "tartaruga": ("turtle.ambient", "turtle.hurt", "turtle.death", "turtle.step", 0.8, 0.5), "arraia": (None, *_P, 0.5, 0.5),
    "norato": ("cat.hiss", "cat.hiss", "spider.death", None, 0.7, 0.4), "ipupiara": ("drowned.say_water", "drowned.hurt_water", "drowned.death_water", "drowned.step", 0.5, 1.0),
    "capivara": ("pig.say", "pig.hurt", "pig.death", "pig.step", 1.3, 0.5), "onca": ("polarbear.idle", "polarbear.hurt", "polarbear.death", "wolf.step", 0.8, 0.8),
    "preguica": ("panda.idle", "panda.hurt", "panda.death", None, 1.3, 0.4), "macaco": ("fox.ambient", "fox.hurt", "fox.death", None, 1.5, 0.7),
    "arara": ("parrot.idle", "parrot.hurt", "parrot.death", "parrot.step", 0.8, 0.9), "boto": ("dolphin.idle_water", "dolphin.hurt", "dolphin.death", None, 1.1, 0.7),
    "piranha": (None, *_P, 1.2, 0.5), "pirarucu": (None, *_P, 0.6, 0.6), "poraque": (None, *_P, 0.8, 0.5), "tambaqui": (None, *_P, 0.8, 0.6),
    "sucuri": ("cat.hiss", "cat.hiss", "spider.death", None, 0.5, 0.5), "tucano": ("frog.ambient", "parrot.hurt", "parrot.death", "parrot.step", 0.6, 0.8),
    "tamandua": ("sniffer.sniffsniff", "sniffer.hurt", "sniffer.death", "wolf.step", 1.2, 0.5), "ariranha": ("dolphin.play", "fox.hurt", "fox.death", None, 1.4, 0.7),
    "jacare": ("hoglin.ambient", "hoglin.hurt", "hoglin.death", None, 0.5, 0.7), "sapo": ("frog.ambient", "frog.hurt", "frog.death", None, 1.6, 0.5),
    "galo_da_serra": ("chicken.say", "parrot.hurt", "parrot.death", "parrot.step", 0.6, 0.6), "gaviao_real": ("parrot.idle", "parrot.hurt", "parrot.death", "parrot.step", 0.5, 1.0),
    "capelobo": ("ravager.ambient", "ravager.hurt", "ravager.death", "ravager.step", 1.3, 0.8),
}


def loot(nome):
    pools = [{"rolls": 1, "entries": [{"type": "item", "name": item, "weight": 1,
                                       "functions": [{"function": "set_count", "count": {"min": mn, "max": mx}},
                                                     {"function": "looting_enchant", "count": {"min": 0, "max": 1}}]}]}
             for item, mn, mx, _ in LOOT.get(nome, [])]
    return {"pools": pools}


def spawn_rule(nome, s):
    cond = {"minecraft:weight": {"default": s["peso"]}, "minecraft:herd": {"min_size": s["grupo"][0], "max_size": s["grupo"][1]},
            "minecraft:biome_filter": s["bioma"]}
    if s["onde"] == "surface":
        cond["minecraft:spawns_on_surface"] = {}
        cond["minecraft:brightness_filter"] = {"min": 7, "max": 15, "adjust_for_weather": False}
        cond["minecraft:density_limit"] = {"surface": s["dens"]}
    else:
        # Como o bacalhau do jogo: as duas chaves, e o limite se chama "surface" (não existe "underwater").
        cond["minecraft:spawns_on_surface"] = {}
        cond["minecraft:spawns_underwater"] = {}
        cond["minecraft:density_limit"] = {"surface": s["dens"]}
    return {"format_version": "1.8.0", "minecraft:spawn_rules": {"description": {"identifier": f"am:{nome}", "population_control": s["pop"]}, "conditions": [cond]}}


def main():
    os.makedirs(os.path.join(RAIZ, "docs/artes-fase2"), exist_ok=True)
    os.makedirs(os.path.join(RAIZ, "RP/textures/entity/am"), exist_ok=True)
    langs = {"pt": [], "en": []}
    for nome, b in BICHOS.items():
        uvs, larg, alt = empacotar(b["cubos"])
        ossos = []
        for on, pai, piv in b["ossos"]:
            osso = {"name": on, "pivot": piv, "cubes": []}
            if pai:
                osso["parent"] = pai
            ossos.append(osso)
        por_nome = {o["name"]: o for o in ossos}
        for (osso, origem, tam, _), uv in zip(b["cubos"], uvs):
            por_nome[osso]["cubes"].append({"origin": origem, "size": tam, "uv": uv})
        ossos = [o for o in ossos if o["cubes"] or any(x.get("parent") == o["name"] for x in ossos)]
        maior = max(max(abs(v) for v in cb[1]) + max(cb[2]) for cb in b["cubos"]) / 16
        w(f"RP/models/entity/am_{nome}.geo.json", {"format_version": "1.12.0", "minecraft:geometry": [{
            "description": {"identifier": f"geometry.am.{nome}", "texture_width": larg, "texture_height": alt,
                            "visible_bounds_width": round(maior * 2 + 1, 1), "visible_bounds_height": round(maior * 2 + 1, 1), "visible_bounds_offset": [0, 0.5, 0]},
            "bones": ossos}]})
        anims = animacoes(nome, b["anim"], b["ossos"])
        w(f"RP/animations/am_{nome}.animation.json", {"format_version": "1.8.0", "animations": anims})
        apelidos = {k.split(".")[-1]: k for k in anims}
        cores = b.get("variantes") or {nome: None}  # variantes: várias texturas, escolhidas por query.variant
        texs = {"default": f"textures/entity/am/{nome}"} if not b.get("variantes") else {f"v{i}": f"textures/entity/am/{t}" for i, t in enumerate(cores)}
        controle = "controller.render.am_brilho" if b.get("brilho") else f"controller.render.am_{nome}" if b.get("variantes") else "controller.render.default"
        if b.get("variantes"):
            w(f"RP/render_controllers/am_{nome}.render_controllers.json", {"format_version": "1.8.0", "render_controllers": {controle: {
                "arrays": {"textures": {"Array.cores": [f"Texture.v{i}" for i in range(len(cores))]}}, "geometry": "Geometry.default",
                "materials": [{"*": "Material.default"}], "textures": ["Array.cores[query.variant]"]}}})
        w(f"RP/entity/am_{nome}.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": {
            "identifier": f"am:{nome}", "materials": {"default": "entity_alphatest"}, "textures": texs,
            "geometry": {"default": f"geometry.am.{nome}"}, "animations": apelidos, "scripts": {"animate": list(apelidos)},
            "render_controllers": [controle], "spawn_egg": {"base_color": OVO[nome][0], "overlay_color": OVO[nome][1]}}}})
        # Arte aprovada (tools/artes/entity/) vale mais que a provisória desenhada aqui.
        for tex, cor in cores.items():
            aprovada = os.path.join(RAIZ, f"tools/artes/entity/{tex}.png")
            if os.path.exists(aprovada) and Image.open(aprovada).size == (larg, alt):
                shutil.copyfile(aprovada, os.path.join(RAIZ, f"RP/textures/entity/am/{tex}.png"))
                continue
            if os.path.exists(aprovada):
                print(f"AVISO: {tex}: a arte aprovada tem outro tamanho (o modelo mudou); usando a provisória")
            visual = {**b, "cores": cor, "pintas": cor["_pintas"]} if cor else b
            pintar(tex, visual, b["cubos"], uvs, larg, alt).save(os.path.join(RAIZ, f"RP/textures/entity/am/{tex}.png"))
        mapa_uv(nome, b["cubos"], uvs, larg, alt)
        comp = COMPORTAMENTO[nome]
        ent = {"description": {"identifier": f"am:{nome}", "is_spawnable": True, "is_summonable": True}, "components": comp["c"]}
        if comp.get("eventos"):
            ent["events"] = comp["eventos"]
        if comp.get("grupos"):
            ent["component_groups"] = comp["grupos"]
        if comp.get("rep"):
            r = reproducao(nome, comp["rep"])
            ent["component_groups"] = r["component_groups"]
            ent["events"] = {**r["events"], **comp.get("eventos", {})}
        w(f"BP/entities/{nome}.json", {"format_version": "1.21.50", "minecraft:entity": ent})
        if comp.get("spawn"):
            w(f"BP/spawn_rules/{nome}.json", spawn_rule(nome, comp["spawn"]))
        if "minecraft:loot" in comp["c"]:
            w(f"BP/loot_tables/entities/am_{nome}.json", loot(nome))
        pt, en = NOMES[nome]
        langs["pt"] += [f"entity.am:{nome}.name={pt}", f"item.spawn_egg.entity.am:{nome}.name=Ovo de {pt}"]
        langs["en"] += [f"entity.am:{nome}.name={en}", f"item.spawn_egg.entity.am:{nome}.name={en} Spawn Egg"]
    # Lendas que brilham no escuro (como o vex do jogo).
    w("RP/render_controllers/am_brilho.render_controllers.json", {"format_version": "1.8.0", "render_controllers": {"controller.render.am_brilho": {
        "geometry": "Geometry.default", "materials": [{"*": "Material.default"}], "textures": ["Texture.default"], "ignore_lighting": True}}})
    # Sons: vozes do próprio jogo, com o tom mudado para cada bicho.
    w("RP/sounds.json", {"entity_sounds": {"entities": {f"am:{n}": {"volume": v, "pitch": [t, round(t * 1.2, 2)], "events": {
        **({"ambient": f"mob.{a}"} if a else {}), "hurt": f"mob.{m}", "death": f"mob.{d}", **({"step": f"mob.{p}"} if p else {})}} for n, (a, m, d, p, t, v) in VOZES.items()}}})
    for nome, trocas in TROCAS.items():
        w(f"BP/trading/am_{nome}.json", {"tiers": [{"total_exp_required": 0, "trades": trocas}]})
    for arq, lingua in (("RP/texts/pt_BR.lang", "pt"), ("RP/texts/en_US.lang", "en")):
        p = os.path.join(RAIZ, arq)
        texto = open(p, encoding="utf8").read()
        INI, FIM = "## Bichos (gerado por tools/gerar-bichos.py)", "## fim Bichos"
        if INI in texto:
            texto = texto[:texto.index(INI)] + texto[texto.index(FIM) + len(FIM) + 1:]
        open(p, "w", encoding="utf8").write(texto.rstrip("\n") + "\n\n" + INI + "\n" + "\n".join(langs[lingua]) + "\n" + FIM + "\n")
    print(f"bichos: {len(BICHOS)}")


if __name__ == "__main__":
    main()
