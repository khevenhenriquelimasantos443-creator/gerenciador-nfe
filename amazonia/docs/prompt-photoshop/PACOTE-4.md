# Prompt: artes do pacote 4 da Amazônia no Photoshop (3 blocos, 10 ícones e 11 texturas de bicho)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop e **anexe os 7 mapas** de UV
> (`tucano_uv.png`, `tamandua_uv.png`, `ariranha_uv.png`, `jacare_uv.png`, `sapo_uv.png`, `vagalume_uv.png`, `tambaqui_uv.png`).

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
- **Bichos novos**: tucano `#17171c`/`#f28a1e`, ariranha `#5a3a24`/`#ecdcb4`, jacaré `#22261e`/`#e8b830`, vaga-lume `#d8f04a`/`#fffbc0`

## Parte 1: blocos (3), 16×16, pasta `RP/textures/blocks/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `cupinzeiro.png` | Cupinzeiro | Terra avermelhada dura e seca, com grãos e uns 4 furinhos escuros por onde os cupins entram. Sem transparência; repete nos lados sem emenda. |
| `pote_vidro.png` | Pote de Vaga-lumes | Vidro visto de frente: moldura clara de 1 px, dois risquinhos de reflexo e o **meio totalmente transparente**. |
| `pote_luz.png` | luz do pote | Amarelo-esverdeado aceso com pontos quase brancos, sem transparência (cada vaga-lume mostra só um pedaço). |

## Parte 2: ícones de itens (10), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `cupim.png` | Cupim | Três ou quatro cupins claros, de cabeça castanha, amontoados. |
| `dardo.png` | Dardo | Vareta fina na diagonal, com penugem de algodão branca em cima à direita e ponta escura embaixo à esquerda. |
| `dardo_veneno.png` | Dardo Envenenado | O mesmo dardo com penugem **amarela** e a ponta pingando **verde** aceso. |
| `zarabatana.png` | Zarabatana | Tubo comprido de bambu na diagonal, com três amarras vermelhas e a boca do tubo escura. |
| `carne_jacare.png` | Carne de Jacaré | Posta de carne **crua** rosada e clara, com brilho. |
| `carne_jacare_assada.png` | Carne de Jacaré Assada | A mesma posta assada, dourada e marrom. |
| `dente_jacare.png` | Dente de Jacaré | Dente curvo, cor de marfim, com a raiz amarronzada. |
| `colar_jacare.png` | Colar de Dentes de Jacaré | Cordão marrom aberto em cima, com o dente maior no meio e menores dos lados. |
| `tambaqui.png` | Tambaqui | Peixe alto e arredondado, de lado: verde-oliva em cima, **preto embaixo**, olho amarelo. |
| `tambaqui_assado.png` | Costela de Tambaqui | Costela de peixe assada, dourada, com três ossos claros aparecendo. |

## Parte 3: texturas dos bichos (11), pasta `RP/textures/entity/am/`
Cada bicho tem um **mapa de UV** anexado (`<bicho>_uv.png`), desenhado **8 vezes maior** que a textura final:
- Cada retângulo colorido é uma face de uma parte do modelo 3D, com o nome escrito: `corpo:frente`, `cabeca:cima`,
  `cauda:leste`...
- **"frente"** é o lado para onde o bicho olha.
- Os olhos vão em `cabeca:frente`, mais um pixel em `cabeca:leste` e `cabeca:oeste`.

Como fazer cada um:
1. Abra o mapa e reduza para o tamanho final (÷8) com **Vizinho mais próximo**.
2. Use o mapa reduzido como camada-guia com opacidade baixa.
3. Pinte cada face **exatamente dentro do seu retângulo**.
4. Apague a guia e deixe transparente o que ficou fora dos retângulos.

| arquivo | tamanho final | como é |
|---|---|---|
| `tucano.png` | 64×32 | Tucano-toco: corpo preto, peito branco, bico laranja grande com a ponta preta (`ponta`), anel azul em volta do olho, pés azulados, vermelho embaixo do rabo. |
| `tamandua.png` | 64×128 | Tamanduá-bandeira: pelo cinza-acastanhado, faixa preta com borda branca no ombro (`listra`), focinho comprido, rabo de vassoura com pelos longos (`cauda`), patas da frente claras com garras. |
| `ariranha.png` | 64×64 | Ariranha: pelo marrom-chocolate curto e molhado, mancha creme irregular na garganta (`garganta`), nariz escuro, bigodes. |
| `jacare.png` | 128×64 | Jacaré-açu: quase preto, placas nas costas (`crista`), faixas amareladas apagadas nos lados, barriga creme, olhos amarelos com pupila em fenda, dentes aparecendo na beira do `focinho`. |
| `sapo_azul.png` | 64×32 | Sapo-ponta-de-flecha **azul** vivo com manchas pretas; olhos pretos com um brilho. Use o mapa `sapo_uv.png`. |
| `sapo_amarelo.png` | 64×32 | O mesmo sapo **amarelo** com faixas pretas. Mesmo mapa. |
| `sapo_vermelho.png` | 64×32 | O mesmo sapo **vermelho** com pernas azuis. Mesmo mapa. |
| `vagalume.png` | 64×32 | Só pontos de luz: amarelo-esverdeado com o centro quase branco. |
| `tambaqui.png` | 64×32 | Tambaqui: verde-oliva em cima, preto embaixo, escamas marcadas, nadadeiras escuras, olho amarelo. |
| `dardo.png` | 16×16 | Sem mapa. Linhas 0 e 1 inteiras: vareta marrom com os 3 primeiros pixels escuros (ponta). Linhas 4 a 7 inteiras: algodão branco. O resto transparente. |
| `dardo_veneno.png` | 16×16 | Igual ao `dardo.png`, com a ponta **verde** e o algodão **amarelo**. |

## Antes de entregar
Confira o tamanho de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
