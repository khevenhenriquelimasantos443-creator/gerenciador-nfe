# ANTIGA (textos da 1.10.0). O site de hoje é feito por tools/gerar-pagina-nova.py.
# Montava a wiki do modpack a partir de docs/wiki/wiki.fonte.html, em duas saídas (só a primeira continua):
# - docs/wiki/wiki.html: a página publicada como Artifact (sem <html>/<head>, que o Artifact põe); os botões de
#   download apontam para os arquivos no GitHub;
# - docs/wiki/site/index.html: o site da Vercel (documento completo e leve): as imagens e os downloads vêm
#   direto deste repositório no GitHub (que é público); as fotos do jogo ficam em docs/wiki/site/img/.
#   Na Vercel vão só ele e o vercel.json (endereços curtos /baixar e /mundo). Ver "Wiki" no README.
# Trocas na fonte:
# - "@icone/<caminho>" vira o PNG embutido de RP/textures/items/cl/<caminho>.png (ícones do próprio pack);
# - "@img/<nome>" vira uma imagem do jogo embutida: o logo do menu (PNG), o fundo da troca de dimensão e as
#   faces do panorama (JPEG).
# Tudo fica dentro de um arquivo só, para abrir no celular e publicar como página. Roda à mão depois de mudar
# a fonte ou as imagens (precisa de Python + Pillow):
#   python3 tools/gerar-wiki.py
import base64, io, os, re
from PIL import Image

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FONTE = os.path.join(R, "docs/wiki/wiki.fonte.html")
SAIDA = os.path.join(R, "docs/wiki/wiki.html")
SITE = os.path.join(R, "docs/wiki/site/index.html")
GITHUB = "https://github.com/khevenhenriquelimasantos443-creator/gerenciador-nfe/raw/claude/dazzling-bell-twympv/pouso-forcado/dist/"
RAW = "https://raw.githubusercontent.com/khevenhenriquelimasantos443-creator/gerenciador-nfe/claude/dazzling-bell-twympv/pouso-forcado/"
IMG_SITE = os.path.join(R, "docs/wiki/site/img")
ARQUIVOS = {"mcaddon": "pouso-forcado.mcaddon", "mcworld": "pouso-forcado.mcworld"}
PANORAMA = os.path.join(R, "RP_menu/textures/ui")


def jpeg(im, largura, qualidade=82):
    im = im.convert("RGB")
    if im.width > largura:
        im = im.resize((largura, round(im.height * largura / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=qualidade, optimize=True, progressive=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def foto(nome):
    if nome == "logo":  # o logo do menu, com fundo transparente
        return "data:image/png;base64," + base64.b64encode(open(os.path.join(PANORAMA, "title.png"), "rb").read()).decode()
    if nome == "fundo":
        return jpeg(Image.open(os.path.join(R, "RP/textures/ui/cl/fundo_carregamento.png")), 1280)
    m = re.fullmatch(r"pano(\d)", nome)
    if m:  # faixa do meio de uma face do panorama (o horizonte)
        im = Image.open(os.path.join(PANORAMA, f"panorama_{m.group(1)}.png"))
        n = im.width
        return jpeg(im.crop((0, n // 4, n, n * 3 // 4)), 640)
    raise SystemExit(f"gerar-wiki: imagem desconhecida @img/{nome}")


def icone(caminho):
    arq = os.path.join(R, "RP/textures/items/cl", caminho + ".png")
    if not os.path.exists(arq):
        raise SystemExit(f"gerar-wiki: falta o ícone {arq}")
    return "data:image/png;base64," + base64.b64encode(open(arq, "rb").read()).decode()


def versao():
    m = re.search(r'VERSAO = "([0-9.]+)"', open(os.path.join(R, "scripts/config.ts"), encoding="utf-8").read())
    return m.group(1)


def tamanho(chave):
    mb = os.path.getsize(os.path.join(R, "dist", ARQUIVOS[chave])) / 1024 / 1024
    return f"{mb:.1f} MB".replace(".", ",")


def endereco(tipo, nome):
    """No site, a imagem vem do GitHub: os ícones e o logo estão no pack; as fotos são salvas em JPEG aqui."""
    if tipo == "icone":
        return RAW + f"RP/textures/items/cl/{nome}.png"
    if nome == "logo":
        return RAW + "RP_menu/textures/ui/title.png"
    os.makedirs(IMG_SITE, exist_ok=True)
    dados = base64.b64decode(foto(nome).split(",", 1)[1])
    open(os.path.join(IMG_SITE, f"{nome}.jpg"), "wb").write(dados)
    return RAW + f"docs/wiki/site/img/{nome}.jpg"


def montar(base_download, embutir=True):
    texto = open(FONTE, encoding="utf-8").read()
    cache = {}

    def troca(m):
        chave = m.group(0)
        if chave not in cache:
            if not embutir:
                cache[chave] = endereco(m.group(1), m.group(2))
            else:
                cache[chave] = icone(m.group(2)) if m.group(1) == "icone" else foto(m.group(2))
        return cache[chave]

    texto = re.sub(r"@(icone|img)/([a-z0-9_/]+)", troca, texto)
    texto = re.sub(r"@baixar/(\w+)", lambda m: base_download + ARQUIVOS[m.group(1)], texto)
    texto = re.sub(r"@tamanho/(\w+)", lambda m: tamanho(m.group(1)), texto)
    return texto.replace("@versao", versao()), len(cache)


def main():
    texto, n = montar(GITHUB)
    open(SAIDA, "w", encoding="utf-8").write(texto)
    # 1.63.2: o site (docs/wiki/site/index.html) agora é a página nova, feita por tools/gerar-pagina-nova.py.
    print(f"wiki: {n} imagens; {os.path.getsize(SAIDA) // 1024} KB em docs/wiki/wiki.html")


if __name__ == "__main__":
    main()
