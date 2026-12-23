# Prompt: artes do pacote 1 da Amazônia no Photoshop (24 blocos e 12 ícones)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop.

---

Você vai desenhar no **Photoshop** as artes de um add-on de Minecraft Bedrock chamado **Amazônia: Lendas e
Sobrevivência** (sobrevivência na floresta amazônica, com bichos e lendas do folclore brasileiro). O jogo roda no
celular, então tudo precisa ser legível em tamanho pequeno.

## Como trabalhar no Photoshop
1. Um documento por arte, no **tamanho exato** pedido (16×16 px nos ícones e blocos),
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
7. Faça primeiro os **blocos**, depois os **ícones**.

## Paleta da floresta (sugestão)
- Verdes da mata: `#14532d`, `#15803d`, `#22c55e`
- Madeira e terra: `#3d2109`, `#6e4219`, `#9c6530`, `#c48a4e`
- Açaí: `#2a0f2e`, `#5b1f63`
- Guaraná e urucum: `#b91c1c`, `#ef4444`
- Rio: `#0c4a6e`, `#0284c7`, `#7dd3fc`
- Ouro: `#a16207`, `#eab308`, `#fef08a`
- Pele morena: `#6b4226`, `#9a6440`, `#b07a50`

## Parte 1: blocos (24), 16×16, pasta `RP/textures/blocks/am/`
As plantas e os frutos aparecem no jogo cruzados em X: desenhe de frente, centralizado, com fundo transparente. As mudas e a roça encostam na linha de baixo; os frutos encostam na linha de **cima**.

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `muda_acai.png` | Muda de Açaizeiro | Muda de palmeira açaí: caule fino e folhas de palma verdes, em leque. |
| `muda_cupuacu.png` | Muda de Cupuaçuzeiro | Muda de árvore com folhas compridas e largas, verde-médio. |
| `muda_castanheira.png` | Muda de Castanheira | Muda de castanheira, caule escuro e folhas verde-escuras. |
| `cacho_acai_0.png` | Cacho de Açaí | Cacho de açaí pendurado no galho (de cima para baixo), bolinhas **verdes**. |
| `cacho_acai_1.png` | Cacho de Açaí | O mesmo cacho, ficando **roxo**. |
| `cacho_acai_2.png` | Cacho de Açaí | O mesmo cacho **maduro**: roxo quase preto, com brilho. |
| `fruto_cupuacu_0.png` | Cupuaçu no Pé | Cupuaçu pequeno e verde pendurado pelo cabinho. |
| `fruto_cupuacu_1.png` | Cupuaçu no Pé | O mesmo, maior, marrom-esverdeado. |
| `fruto_cupuacu_2.png` | Cupuaçu no Pé | O mesmo **maduro**: oval grande, casca marrom aveludada. |
| `ourico_0.png` | Ouriço de Castanha | Ouriço da castanheira (fruto redondo e duro), verde. |
| `ourico_1.png` | Ouriço de Castanha | O mesmo, marrom-esverdeado. |
| `ourico_2.png` | Ouriço de Castanha | O mesmo **maduro**: marrom-escuro, casca rachada. |
| `roca_mandioca_0.png` | Roça de Mandioca | Mandioca recém-plantada: estaquinha com 2 folhas. |
| `roca_mandioca_1.png` | Roça de Mandioca | Mandioca baixa, folhas em forma de mão aberta. |
| `roca_mandioca_2.png` | Roça de Mandioca | Mandioca média, talos avermelhados. |
| `roca_mandioca_3.png` | Roça de Mandioca | Mandioca **pronta**: planta cheia, talos vermelhos, raiz marrom aparecendo no chão. |
| `pe_guarana_0.png` | Pé de Guaraná | Arbusto de guaraná só com folhas. |
| `pe_guarana_1.png` | Pé de Guaraná | O mesmo com frutinhas verdes. |
| `pe_guarana_2.png` | Pé de Guaraná | O mesmo **maduro**: cachos vermelhos com frutos abertos que parecem olhinhos. |
| `telha_palha.png` | Telhado de Palha | Bloco cheio, sem transparência, que se repete: palha seca trançada em camadas. |
| `bandeirinhas.png` | Bandeirinhas | Barbante em cima (linha 0) e bandeirinhas de festa junina coloridas até a metade; resto transparente. Tem de emendar dos lados. |
| `rede.png` | Rede de Dormir | Tecido de rede listrado (branco, vermelho, amarelo e verde), sem transparência. |
| `panela_barro.png` | Panela de Barro | Barro avermelhado com uma faixa de grafismo escuro, sem transparência. |
| `panela_agua.png` | panela_agua | Água azul limpa vista de cima, sem transparência. |

## Parte 2: ícones de itens (12), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `maniva.png` | Maniva (Muda de Mandioca) | Pedaço de caule de mandioca na diagonal, com um broto verde na ponta. |
| `cupuacu.png` | Cupuaçu | Cupuaçu inteiro, casca marrom, com um pedaço aberto mostrando a polpa branca. |
| `creme_cupuacu.png` | Creme de Cupuaçu | Tigela de madeira com creme branco-amarelado. |
| `cuia.png` | Cuia | Cuia vazia: tigela de casca de fruto, marrom-escura e lisa. |
| `cuia_rio.png` | Cuia de Água do Rio | A mesma cuia com água **barrenta**, esverdeada. |
| `cuia_agua.png` | Cuia de Água Limpa | A mesma cuia com água **azul limpa**. |
| `andiroba.png` | Semente de Andiroba | Duas sementes de andiroba, marrom-avermelhadas e angulosas. |
| `repelente.png` | Repelente de Andiroba | Garrafinha de vidro com óleo dourado e uma folha no rótulo. |
| `palha.png` | Palha | Feixe de tiras de palha seca amarrado. |
| `kit_tapiri.png` | Kit de Tapiri | Abrigo pequeno: teto de palha, dois esteios e uma rede. |
| `bolo_macaxeira.png` | Bolo de Macaxeira | Fatia de bolo amarelo com casca dourada. |
| `pe_de_moleque.png` | Pé de Moleque | Quadradinho marrom de rapadura com castanhas. |

## Antes de entregar
Confira o tamanho (16×16) de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
