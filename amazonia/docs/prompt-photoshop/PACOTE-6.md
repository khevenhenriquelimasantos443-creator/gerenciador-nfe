# Prompt: artes do pacote 6 da Amazônia no Photoshop (4 blocos, 7 ícones e 6 texturas de bicho)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop e **anexe os 6 mapas** de UV
> (`peixe_boi_uv.png`, `tartaruga_uv.png`, `arraia_uv.png`, `norato_uv.png`, `honorato_uv.png`, `ipupiara_uv.png`).

---

Você vai desenhar no **Photoshop** as artes de um add-on de Minecraft Bedrock chamado **Amazônia: Lendas e
Sobrevivência** (sobrevivência na floresta amazônica, com bichos e lendas do folclore brasileiro). O jogo roda no
celular, então tudo precisa ser legível em tamanho pequeno.

## Como trabalhar no Photoshop
1. Um documento por arte, no **tamanho exato** pedido (16×16 px nos ícones e blocos; o tamanho do mapa nos bichos),
   72 ppi, RGB 8 bits, **fundo transparente**.
2. Desenhe pixel a pixel com o **Lápis (B)** de 1 px, dureza 100%. Não use pincel suave, desfoque, sombras de camada
   nem filtros. Desligue a suavização (anti-alias) em toda ferramenta.
3. Se precisar redimensionar, use **Vizinho mais próximo (bordas duras)**. Nunca bicúbico.
4. Pixel art no estilo do Minecraft:
   - contorno escuro de 1 px;
   - luz vindo de cima à esquerda;
   - de 4 a 8 cores por ícone;
   - nenhum pixel semitransparente na borda.
5. Exporte cada uma em **PNG** (Exportar como → PNG, transparência ligada, sem metadados) com o **nome de arquivo exato**
   da lista, na pasta indicada. **Não mude nenhum nome**, porque o jogo procura por eles.
6. No fim, entregue um **.zip** com a estrutura de pastas abaixo:
   ```
   RP/textures/items/am/*.png      (ícones, 16×16)
   RP/textures/blocks/am/*.png     (blocos, 16×16)
   RP/textures/entity/am/*.png     (bichos, tamanho do mapa)
   ```
7. Faça na ordem: **blocos**, **ícones** e, por último, os **bichos**.

## Paleta da floresta (sugestão)
- Verdes da mata: `#14532d`, `#15803d`, `#22c55e`
- Madeira e terra: `#3d2109`, `#6e4219`, `#9c6530`, `#c48a4e`
- Açaí: `#2a0f2e`, `#5b1f63`
- Guaraná e urucum: `#b91c1c`, `#ef4444`
- Rio: `#0c4a6e`, `#0284c7`, `#7dd3fc`
- Ouro: `#a16207`, `#eab308`, `#fef08a`
- Pele morena: `#6b4226`, `#9a6440`, `#b07a50`
- **Novos**: areia da beira `#dccf98`, pele do Ipupiara `#2e6464`/`#c8503a`, Cobra Norato `#e4d08c`/`#8a6a2e`, encantado `#2a6a72`/`#f2c84a`

## Parte 1: blocos (4), 16×16, pasta `RP/textures/blocks/am/`
As 3 texturas do ninho são **cheias, sem transparência**, e repetem dos lados sem emenda. A máscara é um rosto de madeira pintada,
**visto de frente e centralizado**, com o fundo **transparente**. Os pixels das colunas 7 e 8, nas linhas 8 a 11 (contando do zero),
viram um **nariz em relevo**: desenhe ali o nariz, sem transparência.

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `ninho_areia.png` | Ninho de Tartaruga (lados) | Areia clara e fofa de beira de rio, com poucos grãos mais escuros. |
| `ninho_ovos.png` | Ninho de Tartaruga (em cima) | A mesma areia, com 6 ou 7 ovos brancos redondos meio enterrados. O jogo mostra só o quadrado do meio (10×10). |
| `ninho_aberto.png` | Ninho de Tartaruga (ovos abertos) | O mesmo desenho, com as cascas quebradas e os buracos escuros por onde os filhotes saíram. |
| `mascara_ipupiara.png` | Máscara do Ipupiara | Rosto verde-azulado de homem-peixe, crista vermelha, olhos amarelos, bigodes compridos cor de osso, boca com dentes pontudos. |

## Parte 2: ícones de itens (7), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `tarrafa.png` | Tarrafa | Rede de pesca redonda aberta em leque, corda em cima e pesinhos de barro na borda. |
| `filhote_tartaruga.png` | Filhote de Tartaruga | Tartaruguinha de lado, casco verde-oliva, olho grande. |
| `ferrao_arraia.png` | Ferrão de Arraia | Ferrão serrilhado na diagonal, cor de osso, com a base arroxeada. |
| `leite_castanha.png` | Leite de Castanha | A mesma cuia da Cuia de Água, cheia de leite branco. |
| `buzio.png` | Búzio do Encante | Concha grande em espiral, creme e dourada, com a abertura rosada. |
| `bigode_ipupiara.png` | Bigode do Ipupiara | Dois fios grossos e curvos cor de osso, presos num pedaço de pele verde-azulada. |
| `cuia_encantada.png` | Cuia Encantada | Cuia azul-petróleo com desenhos dourados e água azul brilhando. |

## Parte 3: texturas dos bichos (6), pasta `RP/textures/entity/am/`
Cada bicho tem um **mapa de UV** anexado (`<bicho>_uv.png`), desenhado **8 vezes maior** que a textura final:
- Cada retângulo colorido é uma face de uma parte do modelo 3D, com o nome escrito: `corpo:frente`, `cabeca:cima`,
  `nadadeira:leste`...
- **"frente"** é o lado para onde o bicho olha.
- Os olhos vão em `cabeca:frente`, mais um pixel em `cabeca:leste` e `cabeca:oeste`.

Como fazer cada um:
1. Abra o mapa e reduza para o tamanho final (÷8) com **Vizinho mais próximo**.
2. Use o mapa reduzido como camada-guia com opacidade baixa.
3. Pinte cada face **exatamente dentro do seu retângulo**.
4. Apague a guia e deixe transparente o que ficou fora dos retângulos.

As partes pequenas aparecem sem nome no mapa. Pela cor, na ordem em que surgem (as cores repetem depois da 12ª):
- **peixe_boi**: vermelho = corpo, verde = cabeca, amarelo = cauda, azul = focinho, laranja = nadadeira, roxo = nadadeira, ciano = remo, rosa-choque = peito.
- **tartaruga**: vermelho = corpo, verde = cabeca, amarelo = perna, azul = perna, laranja = perna, roxo = perna, ciano = casco.
- **arraia**: vermelho = corpo, verde = aba, amarelo = aba, azul = orbita, laranja = orbita, roxo = cauda, ciano = cauda, rosa-choque = ferrao.
- **norato**: vermelho = cabeca, verde = corpo, amarelo = corpo, azul = corpo, laranja = corpo, roxo = corpo, ciano = corpo, rosa-choque = corpo, verde-limão = cauda, rosa-claro = coroa.
- **honorato**: vermelho = corpo, verde = cabeca, amarelo = braco, azul = braco, laranja = perna, roxo = perna, ciano = cabelo, rosa-choque = cabelo, verde-limão = colar.
- **ipupiara**: vermelho = corpo, verde = crista, amarelo = cabeca, azul = focinho, laranja = crista, roxo = bigode, ciano = bigode, rosa-choque = braco, verde-limão = braco, rosa-claro = mao, verde-petróleo = mao, lilás = perna, vermelho = perna, verde = pe, amarelo = pe, azul = cauda.

| arquivo | tamanho final | como é |
|---|---|---|
| `peixe_boi.png` | 64×64 | Peixe-boi da Amazônia: cinza-escuro liso, focinho mais claro com pelinhos, olhos pequenos, **mancha rosada no peito**, cauda redonda. |
| `tartaruga.png` | 64×64 | Tartaruga-da-amazônia: casco largo marrom-oliva com placas marcadas, cabeça cinza com manchas amarelas, barriga amarelada. |
| `arraia.png` | 64×64 | Arraia de água doce: disco marrom com **pintas alaranjadas em anel**, barriga creme, olhos amarelos, ferrão claro na cauda. |
| `norato.png` | 128×64 | Cobra Norato: cobra clara, dourada e creme, com desenhos marrons finos, olhos azuis mansos e uma coroa pálida na cabeça. |
| `honorato.png` | 64×64 | Honorato: homem ribeirinho jovem, pele morena, cabelo preto, camisa de algodão cru, colar dourado, calça azul, descalço. |
| `ipupiara.png` | 128×64 | Ipupiara: homem-marinho enorme, pele de peixe verde-azulada com escamas, crista vermelha, barriga clara, olhos amarelos, bigodes cor de osso, mãos e pés escuros. |

## Antes de entregar
Confira o tamanho de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
