"""Monta o pedido para desenhar no Photoshop todos os ícones que hoje são desenhos de IA (AI Studio, Antigravity,
ChatGPT), em lotes de 40: docs/prompt-photoshop/PROMPT.md, lotes/lote-NN.md e lotes/lote-NN.png (o desenho de hoje,
numerado, para mostrar o que é cada coisa). Os ícones que são a arte original dos mods ficam de fora.
Antes, rode tools/listar-icones-todos.py (ele marca de onde vem cada desenho).
    python3 tools/gerar-pedido-photoshop.py
"""
import glob
import json
import os
import re
import shutil

from PIL import Image, ImageDraw, ImageFont

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(R, "docs/prompt-photoshop")
POR_LOTE = 40

todos = json.load(open(os.path.join(R, "docs/icones-todos/icones.json"), encoding="utf8"))
origem = {(x["tipo"], x["id"]): x["o"] for x in todos}

ger = open(os.path.join(R, "scripts/conteudo/gerado.ts"), encoding="utf8").read()
ORIGEM = json.loads(re.search(r"export const ORIGEM_CONTEUDO[^=]*= (\{.*?\});", ger, re.S).group(1))
cat = open(os.path.join(R, "scripts/catalogo/gerado.ts"), encoding="utf8").read()
ITENS = json.loads(re.search(r"export const ITENS[^=]*= (\{.*?\n\});", cat, re.S).group(1))
tex = json.load(open(os.path.join(R, "RP/textures/item_texture.json"), encoding="utf8"))["texture_data"]

# Descrições já escritas nos pedidos anteriores (a mais nova vale).
desc = {}
for f in ["docs/prompt-icones.md", "docs/icones-chatgpt/LEIAME.md", "docs/icones-refazer-2/LEIAME.md", "docs/icones-refazer-2/LOTE-3.md"]:
    p = os.path.join(R, f)
    if not os.path.exists(p):
        continue
    for linha in open(p, encoding="utf8"):
        if not linha.startswith("|"):
            continue
        c = [x.strip() for x in linha.strip().strip("|").split("|")]
        for i, x in enumerate(c):
            m = re.fullmatch(r"`([a-z0-9_]+)(?:\.png)?`", x)
            if m:
                resto = [y for y in c[i + 1:] if y]
                if len(resto) >= 3 and "deu errado" not in resto[-1] and "LOTE-3" in f and len(resto) == 3:
                    desc[m.group(1)] = resto[1] + " (da última vez saiu errado: " + resto[2] + ")"
                elif resto:
                    desc[m.group(1)] = resto[-1] if len(resto) > 1 else resto[0]
                break

lista = []
for f in sorted(os.listdir(os.path.join(R, "BP/items"))):
    d = json.load(open(os.path.join(R, "BP/items", f), encoding="utf8"))["minecraft:item"]
    iid = d["description"]["identifier"]
    nome = iid.split(":", 1)[1]
    if iid.startswith("cl:gui_") or origem.get(("item", nome), "mod") == "mod":
        continue
    ic = d["components"].get("minecraft:icon")
    chave = ic if isinstance(ic, str) else (ic or {}).get("texture") or ((ic or {}).get("textures") or {}).get("default")
    t = (tex.get(chave) or {}).get("textures")
    t = t if isinstance(t, str) else (t[0] if t else None)
    if not t or not os.path.exists(os.path.join(R, "RP", t + ".png")):
        continue
    mod = ORIGEM.get(iid) or ("Pam's HarvestCraft" if str(chave).startswith("clhc_") else "Pouso Forçado e outros")
    lista.append({"id": nome, "pt": ITENS.get(iid, {}).get("pt", nome), "mod": mod, "tipo": "item", "path": "RP/" + t + ".png", "o": origem[("item", nome)]})
for f in sorted(os.listdir(os.path.join(R, "BP/blocks"))):
    d = json.load(open(os.path.join(R, "BP/blocks", f), encoding="utf8"))["minecraft:block"]
    bid = d["description"]["identifier"]
    nome = bid.split(":", 1)[1]
    info = ITENS.get(bid, {})
    if not info.get("icone") or origem.get(("bloco", nome), "mod") == "mod":
        continue
    rel = "RP/" + info["icone"] + ".png"
    if not os.path.exists(os.path.join(R, rel)):
        continue
    lista.append({"id": nome, "pt": info.get("pt", nome), "mod": ORIGEM.get(bid, "Pouso Forçado e outros"), "tipo": "bloco", "path": rel, "o": origem[("bloco", nome)]})

for x in lista:
    x["tam"] = (32, 32) if x["tipo"] == "bloco" else (16, 16)  # padrão: blocos 32×32 isométricos, itens 16×16
# Ordem: primeiro os blocos que ainda têm o desenho do ChatGPT (faltam), depois os outros blocos, depois os itens por mod.
lista.sort(key=lambda x: (0 if x["tipo"] == "bloco" and x["o"] == "chatgpt" else 1 if x["tipo"] == "bloco" else 2, x["mod"], x["pt"].lower()))
lotes = [lista[i:i + POR_LOTE] for i in range(0, len(lista), POR_LOTE)]

if os.path.exists(SAIDA):
    shutil.rmtree(SAIDA)
os.makedirs(os.path.join(SAIDA, "lotes"))


try:
    FONTE = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
except OSError:
    FONTE = ImageFont.load_default()


def folha(lote, n):
    Z, cw = 6, 230
    ch = 32 * Z // 2 + 40
    cols = 5
    img = Image.new("RGB", (cols * cw, ((len(lote) + cols - 1) // cols) * ch), (46, 50, 58))
    d = ImageDraw.Draw(img)
    for i, x in enumerate(lote):
        px, py = (i % cols) * cw, (i // cols) * ch
        im = Image.open(os.path.join(R, x["path"])).convert("RGBA")
        lado = 96
        im = im.resize((lado, lado), Image.NEAREST)
        img.paste(im, (px + 8, py + 6), im)
        d.text((px + 112, py + 8), f"#{i + 1}", fill=(250, 210, 90), font=FONTE)
        d.text((px + 112, py + 24), x["id"][:16], fill=(220, 220, 220), font=FONTE)
        d.text((px + 8, py + lado + 12), x["pt"][:30], fill=(235, 235, 235), font=FONTE)
    img.save(os.path.join(SAIDA, f"lotes/lote-{n:02d}.png"))


for n, lote in enumerate(lotes, 1):
    linhas = [f"# Lote {n:02d} de {len(lotes)}\n\nA imagem `lote-{n:02d}.png` mostra o desenho de hoje de cada um (com o número), só para mostrar o que é.\n"
              "Desenhe de novo, melhor, no estilo combinado. Salve cada PNG **no caminho exato** da coluna `arquivo`.\n\n"
              "| # | arquivo | tamanho | nome | mod | o que desenhar |\n|---|---|---|---|---|---|\n"]
    for i, x in enumerate(lote, 1):
        w, h = x["tam"]
        tipo = "bloco em 3D isométrico" if x["tipo"] == "bloco" else "item"
        o = desc.get(x["id"]) or f"{tipo} \"{x['pt']}\" do {x['mod']}: desenhe como o objeto aparece no mod (veja o desenho de hoje na imagem)."
        linhas.append(f"| {i} | `{x['path']}` | {w}×{h} | {x['pt']} | {x['mod']} | {o} |\n")
    open(os.path.join(SAIDA, f"lotes/lote-{n:02d}.md"), "w", encoding="utf8").write("".join(linhas))
    folha(lote, n)

resumo = "\n".join(f"| {n:02d} | {len(l)} | {', '.join(sorted({x['mod'] for x in l}))[:90]} |" for n, l in enumerate(lotes, 1))
nb = sum(1 for x in lista if x["tipo"] == "bloco")
ni = len(lista) - nb
open(os.path.join(SAIDA, "PROMPT.md"), "w", encoding="utf8").write(f"""# Prompt: ícones do Pouso Forçado no Photoshop ({len(lista)} ícones em {len(lotes)} lotes)

> Cole este texto numa conversa com o Claude que tem acesso ao Photoshop. Junto, mande **um lote por vez**: o
> `lotes/lote-NN.md` e a imagem `lotes/lote-NN.png`. Quando ele terminar e entregar o .zip, comece o próximo lote numa
> conversa nova (com este mesmo texto).

---

Você vai desenhar no **Photoshop** ícones de um add-on de Minecraft Bedrock chamado **Pouso Forçado**, que recria o
modpack *Crash Landing*: um avião cai num deserto e o jogador sobrevive com máquinas, comida e magia de vários mods
(Mekanism, Thermal Expansion, Pam's HarvestCraft, Tinkers' Construct e outros). O jogo roda no celular, então tudo
precisa ser legível em tamanho pequeno.

Neste lote há uma tabela com: o **arquivo** (caminho exato onde salvar), o **tamanho** em pixels, o **nome** no jogo, o
**mod** de onde vem e **o que desenhar**. A imagem do lote mostra o desenho de hoje de cada um, numerado. Use só para
entender o que é: **faça um desenho novo e melhor**, não copie.

## Como trabalhar no Photoshop
1. Crie um documento por ícone no **tamanho exato** da tabela, 72 ppi, RGB 8 bits e **fundo transparente**. Os itens
   são de 16×16 e os blocos de 32×32.
2. Desenhe pixel a pixel com o **Lápis (B)** de 1 px, dureza 100%. Não use pincel suave, desfoque, sombras de camada
   nem filtros, e desligue a suavização (anti-alias) em toda ferramenta.
3. Se precisar redimensionar, use **Vizinho mais próximo (bordas duras)**.
4. Siga o estilo do Minecraft:
   - contorno escuro de 1 px;
   - luz vindo de cima à esquerda;
   - de 4 a 8 cores por ícone;
   - nenhum pixel semitransparente na borda.
5. Para **blocos** (32×32), desenhe o bloco em **3D isométrico** mostrando o topo e dois lados (o lado esquerdo mais
   claro). Cada máquina precisa mostrar na frente o que faz (serra, broca, fogo, tanque, tela...), e nunca um cubo
   genérico com outra cor. Máquinas do mesmo mod usam a mesma carcaça:
   - **Thermal Expansion:** metal cinza-escuro com cantos de bronze.
   - **MineFactory Reloaded:** metal claro com faixas pretas.
   - **Mekanism:** aço cinza-claro com bordas escuras.
   - **PneumaticCraft:** metal cinza-esverdeado com detalhes amarelos.

   Móveis e utensílios (lâmpada, prateleira, panela, pilão...) são desenhados como **o objeto**, não como cubo.
6. Para **itens** (16×16), desenhe o objeto inteiro, inclinado na diagonal quando for ferramenta ou arma, como as
   espadas do jogo. Itens da mesma família (ex.: as peças de ferramenta do Tinkers em cada material, as sementes do
   HarvestCraft) têm **o mesmo formato** e mudam só a cor ou o desenho do meio.
7. Exporte cada um em **PNG** (Exportar como → PNG, transparência ligada, sem metadados) **no caminho e com o nome
   exatos** da coluna `arquivo`. Não mude nenhum nome, porque o jogo procura por eles e mudar quebra os mundos salvos.
8. Entregue um **.zip** com as pastas como na coluna `arquivo` (`RP/textures/...`). Se o lote ficar longo demais, pare
   num ponto, entregue o .zip parcial e diga o número de onde continuar.

## Regras
- Arte própria: lembre o objeto do mod original, mas não copie a textura de nenhum mod nem do Minecraft.
- Antes de entregar, confira:
  - o tamanho de cada PNG;
  - que nenhum pixel da borda está semitransparente;
  - que todo arquivo da tabela foi feito e está com o nome exato.

## Os lotes ({nb} blocos e {ni} itens)

O **lote 01 é o mais urgente**: são os blocos que ainda têm o desenho antigo.

| lote | ícones | mods |
|---|---|---|
{resumo}
""")
print(f"{len(lista)} ícones ({nb} blocos, {ni} itens) em {len(lotes)} lotes")
