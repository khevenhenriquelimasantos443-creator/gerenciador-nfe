"""Pedido para refazer os ícones que ficaram de fora da troca de 1.60 (docs/icones-refazer-2/): os 11 itens em que nem o
AI Studio nem o Antigravity acertaram (motor da nave e 10 sementes) e os 83 ícones de bloco, cada um com a descrição
do que desenhar. As imagens mostram o ícone de hoje e o que o Antigravity fez (para não repetir).
Não roda no build:  python3 tools/listar-icones-refazer2.py <pasta das PNG do Antigravity: .../RP/textures/items/cl/arte>
"""
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(R, "docs/icones-refazer-2")
AG = sys.argv[1] if len(sys.argv) > 1 else ""

PACOTE = ("Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo "
          "(veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da ")
ITENS = [
    ("motor_nave", "Peça mais importante do pack: o motor a jato do avião que caiu, que o jogador conserta para ir "
     "embora. Turbina de metal cinza-azulado vista de lado, um pouco inclinada: entrada de ar redonda na frente com as "
     "pás do ventilador visíveis, corpo cilíndrico com anéis e rebites, bocal de saída atrás com brilho laranja de "
     "calor. Tem de parecer valioso e de alta tecnologia, não um cano."),
    ("semente_alho", PACOTE + "cabeça de alho (branca, com gomos) e alguns dentes soltos."),
    ("semente_amendoim", PACOTE + "vagem de amendoim bege (casca enrugada, dois caroços)."),
    ("semente_arroz", PACOTE + "espiga de arroz dourada curvada, com grãos pendurados."),
    ("semente_cebola", PACOTE + "cebola roxa redonda, com a ponta e as raízes."),
    ("semente_feijao", PACOTE + "vagem verde aberta com três feijões marrons."),
    ("semente_fruta_cacto", PACOTE + "fruta do cacto (figo-da-índia) rosa com pontinhos amarelos."),
    ("semente_milho", PACOTE + "espiga de milho amarela com a palha verde."),
    ("semente_pimenta", PACOTE + "pimenta vermelha comprida e curvada, com cabinho verde."),
    ("semente_pimentao", PACOTE + "pimentão verde gordinho, com cabinho."),
    ("semente_tomate", PACOTE + "tomate vermelho redondo com as folhinhas verdes em cima."),
]

TE = "Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e "
MFR = "Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e "
MK = "Máquina do Mekanism: aço cinza-claro com bordas escuras e "
BLOCOS = {
    "armazem_corpos": "Sync: cápsula alta de vidro em pé (como um tubo de hibernação) com moldura de metal branco e luz verde; dentro, a silhueta escura de um corpo.",
    "assadeira": "Utensílio de cozinha: forma retangular de metal raso (assadeira) vista de cima em perspectiva, borda brilhante.",
    "barril_armazenamento": "JABBA: barril de madeira escura com aros de ferro e uma plaquinha na frente mostrando um item; parece um barril de guardar, não de vinho.",
    "barril_madeira": "Barril de madeira aberto em cima (para compostagem e líquidos), tábuas marrons com dois aros de ferro.",
    "barril_pedra": "O mesmo barril aberto, mas de pedra cinza, com aros de ferro.",
    "bateria": "Bloco de bateria: caixa de metal com uma barra de carga verde na frente e dois polos em cima (vermelho + e preto -).",
    "bloco_maquina": "MineFactory: o bloco-base das máquinas: caixa de metal claro vazia com treliça e cantos reforçados, sem detalhe colorido.",
    "cabide_armadura": "BiblioCraft: suporte de madeira em pé, em forma de T, com um peitoral de ferro pendurado.",
    "cabo": "Pedaço de cabo de energia: cilindro de cobre deitado com a ponta laranja aparecendo e isolamento escuro.",
    "cacarola": "Caçarola: panela funda de metal com tampa e um cabo comprido.",
    "cadinho": "Ex Nihilo: pote de porcelana branca, largo e baixo, com lava brilhando dentro.",
    "caixa_entrega": "Hardcore Questing Mode: caixa de madeira com tampa e um ponto de exclamação amarelo na frente.",
    "celula_energia_basica": "Thermal Expansion, célula de chumbo: cubo de metal cinza-escuro com o centro de cada face mostrando energia em vermelho fraco; o nível mais simples.",
    "celula_energia_redstone": "Thermal Expansion, célula de redstone: mesmo formato, metal cinza com o centro vermelho-vivo brilhando.",
    "celula_energia_reforcada": "Thermal Expansion, célula reforçada: mesmo formato, metal prateado (invar) e centro vermelho; mais robusta que a básica.",
    "celula_energia_ressonante": "Thermal Expansion, célula ressonante: mesmo formato, metal roxo-escuro com o centro azul-ciano brilhando; o nível mais alto.",
    "colheitadeira": MFR + "uma lâmina de serra circular na frente (corta árvores e plantas).",
    "colocador_blocos": MFR + "um braço mecânico segurando um bloco na frente.",
    "compostadora": MFR + "uma janela mostrando adubo marrom e um cano em cima.",
    "compostor": "Compostor de terra: caixote de madeira aberto cheio de folhas e terra marrom.",
    "compressor_ar": "PneumaticCraft: máquina verde-acinzentada com um manômetro redondo na frente e canos amarelos em cima.",
    "condensador_agua": "Caixa de metal com vidro na frente mostrando água azul e gotas escorrendo.",
    "condensador_avancado": "O mesmo condensador, mas de metal escuro com detalhes dourados e água mais clara; versão melhor.",
    "construtor_corpos": "Sync: cabine de vidro alta com braços mecânicos dentro e luz azul; parece uma máquina de montar gente.",
    "cubo_energia_avancado": MK + "cristal de energia vermelho no centro de cada face (nível avançado).",
    "cubo_energia_basico": MK + "cristal de energia cinza no centro de cada face (nível básico).",
    "cubo_energia_definitivo": MK + "cristal de energia roxo no centro de cada face (nível máximo).",
    "cubo_energia_elite": MK + "cristal de energia azul-ciano no centro de cada face (nível elite).",
    "dinamo_redstone": "Thermal Expansion: dínamo, base cinza baixa com um cilindro vermelho de redstone em cima e bobinas de cobre.",
    "empacotador": "AutoPackager: máquina de madeira e ferro com uma esteira saindo pela frente e um pacote amarrado em cima.",
    "esgoto": MFR + "uma grade de bueiro em cima com gosma marrom-esverdeada.",
    "espremedor": "Utensílio: espremedor de frutas de vidro com o cone no meio e suco laranja embaixo.",
    "estante": "BiblioCraft: estante de madeira com livros coloridos em duas prateleiras.",
    "esteira": "MineFactory: esteira rolante baixa e comprida, de borracha preta com setas amarelas e laterais de metal.",
    "esteira_animal": "Sync: esteira de correr (como de academia) de madeira, baixa, com laterais e uma barra na frente.",
    "estrutura_maquina": "Thermal Expansion: a estrutura vazia das máquinas: moldura de metal cinza com vidro e um vão no meio.",
    "estufa": "Estufa: caixa de vidro com moldura de madeira e plantas verdes dentro.",
    "expositor": "BiblioCraft: vitrine de madeira com tampo de vidro e uma espada dentro.",
    "extrusora_ignea": TE + "lava (laranja) de um lado e água (azul) do outro na frente, pedregulho saindo no meio.",
    "fertilizadora": MFR + "um borrifador verde na frente e um saco de adubo.",
    "folha_infestada": "Bloco de folhas coberto de teia branca de bicho-da-seda.",
    "fornalha_redstone": TE + "boca de fornalha na frente com fogo laranja e detalhes vermelhos de redstone.",
    "frigideira": "Frigideira de ferro vista de cima em perspectiva, cabo comprido.",
    "fundidora_inducao": TE + "dois funis em cima e metal derretido laranja na janela da frente.",
    "gerador": "Gerador a carvão: caixa de metal com uma grade de fogo na frente (brasas laranja) e uma chaminé pequena.",
    "gerador_blaze": "Gaiola escura de ferro (como o gerador de monstros do jogo) com uma chama amarela de blaze girando dentro.",
    "gerador_monstros": "Gaiola de ferro escura com um pequeno monstro (zumbi) e faíscas dentro.",
    "idolo_amaldicoado": "Estátua egípcia pequena de ouro sobre um pedestal de arenito, olhos verdes brilhando; acorda o Faraó.",
    "infusor_metalurgico": MK + "janela na frente mostrando metal laranja-cobre derretendo e dois tanques laterais.",
    "infusor_quimico": MK + "dois tanques de vidro coloridos (amarelo e verde) dos lados e um cano no meio.",
    "interface_camara": "PneumaticCraft: bloco de parede de câmara (metal cinza-esverdeado) com uma portinhola redonda de vidro no meio.",
    "lampada": "BiblioCraft: abajur de mesa com cúpula clara acesa e base de madeira.",
    "lanterna": "BiblioCraft: lanterna de ferro com vidro e vela acesa dentro.",
    "moinho": "Moinho de vento: base de madeira com quatro pás grandes em X na frente.",
    "montadora": "Bancada mecânica com um braço robótico em cima e peças em cima da mesa.",
    "motor_combustao": "BuildCraft: motor com um pistão grande em cima (cobre e ferro) e uma câmara de combustão com fogo azul.",
    "painel_nave": "O painel do avião caído: console inclinado com tela verde, botões coloridos e alavancas.",
    "painel_solar": "Placa solar azul-escura com grade prateada, deitada sobre uma base de metal fina.",
    "panela": "Panela de ferro grande com alças dos lados, sopa dentro.",
    "pedreira": "BuildCraft: máquina amarela e preta (listras de perigo) com uma broca apontando para baixo.",
    "peneira": "Ex Nihilo: peneira de madeira sobre pés, com tela de barbante no meio e cascalho em cima.",
    "peneira_automatica": "A mesma peneira, mas com moldura de metal e engrenagens dos lados.",
    "pilao": "Pilão de pedra com o socador de madeira apoiado dentro.",
    "plantadeira": MFR + "uma muda verde saindo de um buraco em cima.",
    "poeira": "Bloco de poeira (Ex Nihilo): areia muito fina, bege-claro, quase branco, com grão finíssimo.",
    "ponto_acesso": "Applied Energistics: antena com uma bola de cristal azul em cima, base escura com cabos.",
    "prateleira": "BiblioCraft: prateleira de madeira com potes e itens.",
    "precipitador_glacial": TE + "janela azul-clara com gelo e neve, cristais de gelo saindo em cima.",
    "pulverizador": TE + "dentes de triturar e pó cinza na janela da frente.",
    "quebrador_blocos": MFR + "uma broca com ponta de diamante na frente.",
    "rancheiro": MFR + "um balde de leite e uma tesoura na frente (cuida dos animais).",
    "refinaria": "BuildCraft: tanques de vidro com petróleo preto e combustível amarelo, ligados por canos.",
    "separador_eletrolitico": MK + "dois tanques de vidro (hidrogênio branco e oxigênio azul) e eletrodos no meio.",
    "serraria": TE + "uma serra circular na frente e tábuas.",
    "suporte_ferramentas": "BiblioCraft: suporte de parede de madeira com uma picareta e uma espada penduradas.",
    "tabua_corte": "Tábua de cortar de madeira com uma faca em cima.",
    "terminal": "Terminal do armazenamento do pack: monitor de metal escuro com uma tela azul cheia de quadradinhos de itens.",
    "tesseract": "Thermal Expansion: cubo de metal escuro com um portal roxo e ciano girando no centro de cada face.",
    "tigela_mistura": "Tigela grande de cerâmica com uma colher de pau dentro.",
    "torre_defesa": "Torre de defesa: base de metal com um canhão giratório em cima e luz vermelha de mira.",
    "triturador_monstros": MFR + "lâminas giratórias vermelhas e uma grade na frente.",
    "tubo_pressao": "PneumaticCraft: pedaço de cano de pressão deitado, metal amarelo-claro com anéis e a ponta aberta.",
    "tubo_pressao_avancado": "O mesmo cano, mas vermelho com faixas pretas (aguenta mais pressão).",
}


def nomes():
    cat = open(os.path.join(R, "scripts/catalogo/gerado.ts"), encoding="utf8").read()
    return json.loads(re.search(r"export const ITENS[^=]*= (\{.*?\n\});", cat, re.S).group(1))


def folha(lista, sub, arq, extra=None):
    fonte = ImageFont.load_default()
    S, cols = 64, 5
    cw, ch = 2 * (S + 6) + 14, S + 18
    itens = ([extra] if extra else []) + lista
    linhas = (len(itens) + cols - 1) // cols
    im = Image.new("RGB", (cols * cw, linhas * ch), (52, 55, 62))
    d = ImageDraw.Draw(im)
    for i, (num, n, caminhos) in enumerate(itens):
        x, y = (i % cols) * cw, (i // cols) * ch
        for j, p in enumerate(caminhos):
            if p and os.path.exists(p):
                a = Image.open(p).convert("RGBA").resize((S, S), Image.NEAREST)
                im.paste(a, (x + j * (S + 6), y), a)
        d.text((x + 2, y + S + 3), f"{num}. {n[:20]}", fill=(255, 226, 120), font=fonte)
    im.save(os.path.join(SAIDA, arq))


os.makedirs(SAIDA, exist_ok=True)
N = nomes()
arte = os.path.join(R, "RP/textures/items/cl/arte")
folha([(i, n, [os.path.join(arte, f"{n}.png"), os.path.join(AG, f"{n}.png")]) for i, (n, _) in enumerate(ITENS, 1)], "", "parte-1.png",
      extra=(0, "semente_abacaxi (modelo)", [os.path.join(arte, "semente_abacaxi.png")]))
blocos = list(BLOCOS)
folha([(i, n, [os.path.join(arte, "blocos", f"{n}.png"), os.path.join(AG, "blocos", f"{n}.png")]) for i, n in enumerate(blocos, 1)], "blocos/", "parte-2.png")

L = [f"""# Pouso Forçado: ícones para refazer, rodada 2 ({len(ITENS)} itens e {len(blocos)} blocos)

Add-on de Minecraft Bedrock (jogado no celular) que recria o modpack Crash Landing. Estes ícones já foram pedidos uma vez
e nenhuma versão ficou boa. Cada um tem agora a **descrição do que desenhar**. Nas imagens `parte-1.png` e `parte-2.png`,
cada número tem dois desenhos: **à esquerda o de hoje** e **à direita o que veio na última tentativa** (não repita esse).

> **A Parte 1 já está pronta** (entrou na versão 1.60.2). Peça só a **Parte 2 (os 83 blocos)**, em lotes de 25.

## O que pedir (uma parte por vez; se for grande, em lotes de 25)
Faça um script Node.js (`.mjs`) com uma lista `ARTES` de `{{ "path", "base64" }}` e um laço que grava cada PNG.
- **Parte 1 (itens):** `path`: `RP/textures/items/cl/arte/<arquivo>.png`; PNG **16×16**, fundo transparente.
- **Parte 2 (blocos):** `path`: `RP/textures/items/cl/arte/blocos/<arquivo>.png`; PNG **32×32**, fundo transparente, o
  bloco em 3D isométrico (topo e dois lados, o da esquerda mais claro). Esse ícone aparece no Catálogo e nos menus.

## Estilo
- Pixel art do Minecraft, legível no celular: silhueta clara, contorno escuro de 1 px, luz de cima à esquerda.
- Poucas cores por ícone, sem anti-aliasing e sem pixel semitransparente na borda.
- **Cada máquina diferente da outra:** o que ela faz tem de aparecer na frente (serra, broca, fogo, tanque, tela...).
  Nada de um cubo genérico só trocando a cor. Máquinas do mesmo mod têm a mesma carcaça (descrita abaixo) e mudam o
  detalhe da frente; níveis da mesma coisa (células, cubos de energia) têm o mesmo formato e mudam a cor.
- Não copie a arte original dos mods: desenho próprio que lembra o original.

## Regras
- **Desenhe cada ícone de verdade, um por um.** O `base64` é o PNG pronto, escrito no script. Não escreva código que
  desenha (funções, fórmulas, modelos repetidos).
- Não renomear arquivos nem IDs (quebraria os mundos salvos). Responda só com o script, sem explicação.

## Parte 1: itens ({len(ITENS)}, 16×16)
O número 0 da imagem é um modelo: `semente_abacaxi.png`, a semente do jeito que as outras do jogo já são.

| # | arquivo | nome | o que desenhar |
|---|---|---|---|"""]
for i, (n, desc) in enumerate(ITENS, 1):
    L.append(f"| {i} | `{n}.png` | {N.get('cl:' + n, {}).get('pt', n)} | {desc} |")
L.append(f"\n## Parte 2: blocos ({len(blocos)}, 32×32 isométrico)\n\n| # | arquivo | nome | o que desenhar |\n|---|---|---|---|")
for i, n in enumerate(blocos, 1):
    L.append(f"| {i} | `{n}.png` | {N.get('cl:' + n, {}).get('pt', n)} | {BLOCOS[n]} |")
open(os.path.join(SAIDA, "LEIAME.md"), "w", encoding="utf8").write("\n".join(L) + "\n")
print(f"{len(ITENS)} itens e {len(blocos)} blocos em {SAIDA}")
