# Prompt: artes do pacote 3 da Amazônia no Photoshop (4 blocos e 4 ícones)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop. Não precisa anexar nada.

---

Você vai desenhar no **Photoshop** as artes de um add-on de Minecraft Bedrock chamado **Amazônia: Lendas e
Sobrevivência** (sobrevivência na floresta amazônica, com bichos e lendas do folclore brasileiro). O jogo roda no
celular, então tudo precisa ser legível em tamanho pequeno.

## Como trabalhar no Photoshop
1. Um documento por arte, no **tamanho exato** pedido (16×16 px),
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
   ```
7. Faça na ordem: **blocos** e depois **ícones**.

## Paleta da floresta (sugestão)
- Verdes da mata: `#14532d`, `#15803d`, `#22c55e`
- Madeira e terra: `#3d2109`, `#6e4219`, `#9c6530`, `#c48a4e`
- Açaí: `#2a0f2e`, `#5b1f63`
- Guaraná e urucum: `#b91c1c`, `#ef4444`
- Rio: `#0c4a6e`, `#0284c7`, `#7dd3fc`
- Ouro: `#a16207`, `#eab308`, `#fef08a`
- Pele morena: `#6b4226`, `#9a6440`, `#b07a50`

- Cerâmica marajoara: `#ecdcc0` (creme), `#a83c24` (vermelho), `#2e1810` (preto-marrom), `#b8622f` (barro)

## Parte 1: blocos (4), 16×16, sem transparência, pasta `RP/textures/blocks/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `terra_preta.png` | Terra Preta | Terra quase preta, fofa, com pontinhos de carvão. Tem de emendar com ela mesma dos quatro lados. |
| `terra_preta_cacos.png` | Terra Preta com cacos | A **mesma** terra com 4 ou 5 caquinhos de cerâmica cor de barro enterrados. |
| `urna.png` | Urna Antiga | Parede de urna marajoara: fundo creme, faixas e labirintos geométricos vermelhos e pretos. Emenda dos lados. O modelo usa o canto **de cima à esquerda** em toda parte, então o desenho principal fica nas linhas 0 a 7. |
| `vaso_marajoara.png` | Vaso Marajoara | Cerâmica cor de barro com gregas (espirais quadradas) pretas e uma faixa creme. Mesmo cuidado: o principal nas linhas 0 a 7, emenda dos lados. |

## Parte 2: ícones de itens (4), 16×16, fundo transparente, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `caco.png` | Caco de Cerâmica | Pedaço quebrado de vaso cor de barro, borda irregular, com um pedaço de grega creme pintado. |
| `muiraquita.png` | Muiraquitã | Amuleto em forma de **sapo** visto de cima, pedra verde polida, brilho claro, com um cordão de fibra em cima. |
| `kit_ponte.png` | Kit de Ponte | Ponte de tábuas com cerquinha de madeira e corda, de frente. |
| `kit_casa_arvore.png` | Kit de Casa na Árvore | Casinha com teto de palha em volta de um tronco, folhas em cima e uma escada. |

## Antes de entregar
Confira o tamanho de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
