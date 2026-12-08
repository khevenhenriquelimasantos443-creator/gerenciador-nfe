"""Monta o pedido ao AI Studio para refazer as texturas dos mobs do pack (docs/mobs-refazer/):
LEIAME.md e, para cada mob, <id>.png com a textura de hoje (à esquerda) e o mapa do modelo (à direita): onde fica cada
parte do corpo (cabeça, tronco, braços...) e cada face (frente, costas, lados, topo, baixo) na textura.
Não roda no build:  python3 tools/listar-mobs-refazer.py
"""
import json
import os

from PIL import Image, ImageDraw, ImageFont

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(R, "docs/mobs-refazer")
ESCALA = 8

# Modelos do próprio jogo (não estão no pacote): as caixas de UV deles, como no Minecraft.
SLIME = [("corpo", [0, 0], [8, 8, 8]), ("miolo", [0, 16], [6, 6, 6]), ("olho dir.", [32, 0], [2, 2, 2]),
         ("olho esq.", [32, 4], [2, 2, 2]), ("boca", [32, 8], [1, 1, 1])]
ARANHA = [("cabeça", [32, 4], [8, 8, 8]), ("pescoço", [0, 0], [6, 6, 6]), ("corpo", [0, 12], [10, 8, 12]),
          ("perna", [18, 0], [16, 2, 2])]

MOBS = [
    ("aldeao_lunar", "Galacticraft", None,
     "Aldeão da Vila Lunar: careca, cabeça grande e alongada (cérebro aparente), pele azul-clara, roupa de "
     "explorador espacial (macacão cinza-azulado com faixas). Pacífico."),
    ("mumia", "Pouso Forçado (deserto)", None,
     "Múmia do deserto: corpo todo enrolado em faixas de linho sujas e rasgadas, olhos vermelhos brilhando no "
     "rosto escuro, pedaços de pele seca aparecendo."),
    ("farao", "Pouso Forçado (deserto)", None,
     "Faraó Amaldiçoado (chefe): múmia de rei egípcio com toucado nemés listrado de azul e dourado, colar largo "
     "de ouro, faixas no corpo e olhos verdes brilhando. Tem de parecer chefe."),
    ("golem_areia", "Pouso Forçado (deserto)", None,
     "Golem de Areia (aparece nas tempestades de areia): corpo de blocos de arenito com rachaduras, olhos "
     "amarelos brilhando, areia escorrendo dos braços."),
    ("escorpiao", "Pouso Forçado (deserto)", ARANHA,
     "Escorpião do Deserto: usa o modelo da aranha. Carapaça marrom-areia com placas, olhos pretos pequenos, "
     "pernas articuladas mais escuras."),
    ("slime_ceu", "Tinkers' Construct", SLIME,
     "Slime-do-Céu: slime azul-celeste translúcido, como o do mod, com o miolo mais escuro dentro."),
    ("slime_ender", "Tinkers' Construct", SLIME,
     "Slime-do-Ender: slime roxo do Ender, com o miolo mais escuro e brilhos roxos."),
    ("terracubo", "Tinkers' Construct", SLIME,
     "Terracubo: slime de terra e argila marrom, com pedrinhas e o miolo de barro."),
    ("robit", "Mekanism", None,
     "Robit: robozinho do Mekanism que segue o jogador; corpo metálico cinza e branco, olho/tela azul, detalhes "
     "nas cores do Mekanism."),
    ("robo_minerador", "ComputerCraft (Mining Turtle)", None,
     "Robô Minerador: o 'turtle' do ComputerCraft: caixa de metal amarelo-claro com tela na frente e uma picareta "
     "de diamante do lado. A textura dele são seis quadrados de 12×12 (com 2 pixels de borda em volta), e cada um "
     "pinta uma peça inteira nas seis faces: parte 1 = o corpo (caixa de metal), 2 = a tampa e os encaixes, 3 = a tela, "
     "4 = o texto verde da tela, 5 = o cabo da picareta, 6 = a ponta de diamante."),
]
CORES = {"topo": (90, 170, 255), "baixo": (70, 110, 200), "frente": (255, 200, 60), "costas": (200, 120, 40),
         "dir.": (110, 200, 110), "esq.": (60, 150, 90)}


def caixas_do_modelo(mob):
    """[(osso, uv, tamanho)] do modelo do pacote, pela entidade."""
    ent = json.load(open(os.path.join(R, f"RP/entity/{mob}.entity.json"), encoding="utf8"))
    geo = list(ent["minecraft:client_entity"]["description"]["geometry"].values())[0]
    for f in os.listdir(os.path.join(R, "RP/models/entity")):
        d = json.load(open(os.path.join(R, "RP/models/entity", f), encoding="utf8"))
        for g in d.get("minecraft:geometry", []):
            if g["description"]["identifier"] == geo:
                k = 1
                if "texture_width" in g["description"]:
                    k = TAM_TEXTURA[mob][0] / g["description"]["texture_width"]
                caixas = []
                for b in g.get("bones", []):
                    for c in b.get("cubes", []):
                        if isinstance(c.get("uv"), list):
                            caixas.append((b["name"], [x * k for x in c["uv"]], [x * k for x in c["size"]]))
                        elif isinstance(c.get("uv"), dict):  # uma área por face
                            caixas.append((b["name"], {f: ([x * k for x in d["uv"]], [x * k for x in d["uv_size"]]) for f, d in c["uv"].items()}, None))
                return caixas, geo
    return [], geo


FACE = {"north": "frente", "south": "costas", "east": "esq.", "west": "dir.", "up": "topo", "down": "baixo"}


def faces(uv, tam):
    if isinstance(uv, dict):  # áreas por face (uv, uv_size; tamanho negativo = espelhado)
        r = []
        for f, ((u, v), (w, h)) in uv.items():
            x0, x1 = sorted((u, u + w))
            y0, y1 = sorted((v, v + h))
            r.append((FACE[f], x0, y0, max(0.5, x1 - x0), max(0.5, y1 - y0)))
        return r
    u, v = uv
    w, h, d = [max(1, round(x)) for x in tam]
    return [("topo", u + d, v, w, d), ("baixo", u + d + w, v, w, d), ("dir.", u, v + d, d, h),
            ("frente", u + d, v + d, w, h), ("esq.", u + d + w, v + d, d, h), ("costas", u + 2 * d + w, v + d, w, h)]


TAM_TEXTURA = {m: Image.open(os.path.join(R, f"RP/textures/entity/cl/{m}.png")).size for m, *_ in MOBS}
os.makedirs(SAIDA, exist_ok=True)
fonte = ImageFont.load_default()
SEM_ACENTO = str.maketrans("çãáâéêíóôõúÇÃÁÉÍÓÚ", "caaaeeiooouCAAEIOU")
linhas = []
for n, (mob, mod, vanilla, desc) in enumerate(MOBS, 1):
    tex = Image.open(os.path.join(R, f"RP/textures/entity/cl/{mob}.png")).convert("RGBA")
    W, H = tex.size
    caixas, geo = (vanilla, "do Minecraft") if vanilla else caixas_do_modelo(mob)
    atual = tex.resize((W * ESCALA, H * ESCALA), Image.NEAREST)
    fundo = Image.new("RGBA", atual.size, (40, 42, 48, 255))
    fundo.alpha_composite(atual)
    mapa = Image.new("RGBA", atual.size, (40, 42, 48, 255))
    dm = ImageDraw.Draw(mapa)
    vistos, rotulo = {}, {}
    for osso, uv, tam in caixas:
        for nome, x, y, w, h in faces(uv, tam):
            chave = (x, y, w, h)
            if chave in vistos:  # a mesma área em várias faces (o robô usa um quadrado para as seis)
                vistos[chave].add(nome)
                continue
            vistos[chave] = {nome}
            rotulo[chave] = (nome, osso)
    for i, ((x, y, w, h), nomes) in enumerate(vistos.items(), 1):
        nome, osso = rotulo[(x, y, w, h)]
        r = [round(x * ESCALA), round(y * ESCALA), round((x + w) * ESCALA) - 1, round((y + h) * ESCALA) - 1]
        dm.rectangle(r, fill=CORES[nome] + (150,), outline=(20, 20, 20, 255))
        if len(nomes) == 6:  # um quadrado para as seis faces da peça
            dm.text((r[0] + 2, r[1] + 1), f"parte {i}: as 6 faces", fill=(0, 0, 0, 255), font=fonte)
            continue
        if w * ESCALA >= 30 and h * ESCALA >= 12:
            dm.text((r[0] + 2, r[1] + 1), nome, fill=(0, 0, 0, 255), font=fonte)
        if nome == "frente" and w * ESCALA >= 30 and h * ESCALA >= 24:
            dm.text((r[0] + 2, r[1] + 12), osso.translate(SEM_ACENTO), fill=(0, 0, 0, 255), font=fonte)
    folha = Image.new("RGBA", (atual.width * 2 + 24, atual.height + 18), (24, 25, 28, 255))
    folha.alpha_composite(fundo, (0, 18))
    folha.alpha_composite(mapa, (atual.width + 24, 18))
    d = ImageDraw.Draw(folha)
    d.text((2, 2), f"{mob}.png hoje ({W}x{H})", fill=(255, 226, 120), font=fonte)
    d.text((atual.width + 26, 2), "mapa: onde fica cada parte", fill=(255, 226, 120), font=fonte)
    folha.save(os.path.join(SAIDA, f"{n:02d}-{mob}.png"))
    pt = en = mob
    for lang, alvo in (("pt_BR", "pt"), ("en_US", "en")):
        for l in open(os.path.join(R, f"RP/texts/{lang}.lang"), encoding="utf8"):
            if l.startswith(f"entity.cl:{mob}.name="):
                if alvo == "pt":
                    pt = l.split("=", 1)[1].strip()
                else:
                    en = l.split("=", 1)[1].strip()
    linhas.append(f"\n### {n}. {pt} ({en}): `{mob}.png`, {W}×{H}\n")
    linhas.append(f"- Mod: {mod}. Modelo: `{geo}`. Imagem de referência: `{n:02d}-{mob}.png`.")
    linhas.append(f"- `path`: `RP/textures/entity/cl/{mob}.png`, PNG **{W}×{H}**.")
    linhas.append(f"- Como é: {desc}")

cab = f"""# Pouso Forçado: texturas dos mobs para refazer ({len(MOBS)} mobs)

Add-on de Minecraft Bedrock (jogado no celular) que recria o modpack Crash Landing. Estes são os mobs próprios do pack.
O modelo 3D de cada um **não muda**: só a textura (a "pele" do mob) é refeita.

## Como ler as imagens
Cada `NN-<mob>.png` tem duas metades, na mesma escala (cada pixel da textura virou um quadrado de 8×8):
- **à esquerda**, a textura de hoje;
- **à direita**, o mapa do modelo: cada retângulo é uma face de uma parte do corpo (cabeça, tronco, braço, perna...),
  na posição exata em que ela fica na textura. Cores: amarelo = frente, marrom = costas, verde = lados (direito e
  esquerdo), azul-claro = topo, azul-escuro = baixo. O nome da parte está escrito na face da frente.

Pinte cada parte **dentro do retângulo dela**, com a frente da cabeça (o rosto) no retângulo amarelo da cabeça, e
deixe transparente tudo o que fica fora dos retângulos. A textura nova tem o **mesmo tamanho** da de hoje.

## O que pedir (um mob por vez)
Faça um script Node.js (`.mjs`) igual ao das artes aprovadas: uma lista `ARTES` com `{{ "path", "base64" }}` e um laço que
grava cada PNG. O `base64` é a textura pronta (PNG RGBA), escrita no script.

## Estilo
- Pixel art de mob do Minecraft, legível de longe: sombra embaixo e luz em cima em cada parte, contorno sutil.
- Paleta pequena por mob, sem anti-aliasing; olhos e detalhes que brilham em cores fortes.
- Os lados e as costas também pintados (não deixar uma face lisa ou vazia).
- Não copie a arte original dos mods: desenho próprio que lembra o mob descrito.

## Regras
- **Desenhe a textura de verdade**, pixel por pixel. Não escreva código que desenha (funções, fórmulas, "fill"),
  nem repita o mesmo desenho em mobs diferentes.
- Mesmo tamanho e mesmo nome de arquivo (é o ID no jogo).
- Responda só com o script, em um bloco de código, sem explicação.

## Os mobs
"""
nota = """
## Fora desta lista
- Os mobs "evoluídos" e "bebês" (zumbi, esqueleto, creeper, aranha, enderman, bruxa) usam a textura do próprio
  Minecraft; o traje espacial deles (`traje_espacial.png`) serve a seis modelos ao mesmo tempo e fica para depois.
- Aeronaves, foguete, balões, mochila e moinhos não são mobs.
"""
open(os.path.join(SAIDA, "LEIAME.md"), "w", encoding="utf8").write(cab + "\n".join(linhas) + "\n" + nota)
print(f"{len(MOBS)} mobs em {SAIDA}")
