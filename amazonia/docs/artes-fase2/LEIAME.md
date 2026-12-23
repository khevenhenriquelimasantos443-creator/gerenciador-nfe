# Amazônia: Lendas e Sobrevivência — artes da fase 2 (10 bichos, 10 itens e 1 bloco)

Add-on de Minecraft Bedrock, jogado no celular, sobre sobreviver na floresta amazônica.

## O que pedir (em lotes; um lote por vez)
Faça um script Node.js (`.mjs`) com uma lista `ARTES` de `{ "path", "base64" }` e um laço que grava cada PNG.

**Lote A: texturas dos bichos.** `path`: `RP/textures/entity/am/<bicho>.png`.
- Cada bicho tem um mapa `<bicho>_uv.png` nesta pasta (8× maior): cada retângulo é uma face de uma parte do modelo,
  com o nome da parte e da face (`corpo:frente`, `cabeca:cima`...). Pinte cada face no mesmo lugar e no **tamanho
  real** (o PNG final tem o tamanho do mapa dividido por 8: 64×32 ou 64×64). "frente" é o lado para onde o bicho olha.
- Os olhos vão na face `cabeca:frente` (e um pixel em `cabeca:leste`/`cabeca:oeste`).

**Lote B: ícones (16×16).** `path`: `RP/textures/items/am/<arquivo>.png`.
**Lote C: bloco (16×16).** `path`: `RP/textures/blocks/am/matapi.png`.

## Estilo
- Pixel art do Minecraft: poucas cores, sem anti-aliasing, luz de cima. Texturas dos bichos com pelo, penas ou
  escamas em pixel, como os bichos do jogo.
- **Desenhe cada arte de verdade, uma por uma.** O `base64` é o PNG pronto, escrito no script. Não escreva código que
  desenha (funções, fórmulas, modelos repetidos). Não mude os nomes dos arquivos. Responda só com o script.

## Lote A: bichos

| bicho | mapa | como é |
|---|---|---|
| `capivara` | `capivara_uv.png` | Pelo marrom-avermelhado curto e áspero, focinho quadrado mais escuro, olhos pequenos no alto da cabeça, orelhas pequenas e redondas. |
| `onca` | `onca_uv.png` | Amarelo-dourado com rosetas pretas (anéis abertos com o miolo mais escuro), barriga e queixo creme, olhos verde-amarelados, cauda com anéis pretos na ponta. |
| `preguica` | `preguica_uv.png` | Pelo cinza-amarronzado comprido e desgrenhado; rosto claro com uma faixa escura passando pelos olhos (máscara); garras compridas claras na ponta das pernas. |
| `macaco` | `macaco_uv.png` | Macaco-prego: corpo marrom, rosto e peito bege claro, "boné" de pelo preto no alto da cabeça (`bone`), cauda marrom-escura. |
| `arara` | `arara_uv.png` | Arara-vermelha: corpo e cabeça vermelho vivo, rosto branco em volta do olho, bico claro em cima e preto embaixo; asas com faixa amarela em cima, verde no meio e azul na ponta; rabo comprido vermelho e azul. |
| `boto` | `boto_uv.png` | Rosa, mais claro na barriga, com manchas cinza-rosadas no dorso; bico comprido e fino; olhos pequenos. |
| `piranha` | `piranha_uv.png` | Prata-acinzentada com pintinhas escuras, barriga e garganta vermelho-alaranjadas, olho vermelho, dentes brancos triangulares na frente. |
| `pirarucu` | `pirarucu_uv.png` | Escamas grandes verde-oliva na frente que ficam vermelhas na metade de trás e no rabo (a borda de cada escama mais escura); cabeça achatada. |
| `poraque` | `poraque_uv.png` | Enguia marrom-escura quase preta, lisa, com a barriga laranja; olhos pequenos claros. |
| `sucuri` | `sucuri_uv.png` | Verde-oliva com manchas ovais pretas pelo dorso, laterais com manchas de anel, barriga amarelo-creme; olhos amarelos no alto da cabeça. |

## Lote B: ícones

| arquivo | nome | o que desenhar |
|---|---|---|
| `pena_arara.png` | Pena de Arara | Pena comprida vermelha com a ponta azul, na diagonal. |
| `carne_capivara.png` | Carne de Capivara Crua | Pedaço de carne vermelha com gordura branca e um osso pequeno. |
| `carne_capivara_assada.png` | Carne de Capivara Assada | O mesmo pedaço, marrom-dourado, com marcas de grelha. |
| `piranha.png` | Piranha Crua | Peixe redondo e alto, prateado, barriga vermelha, boca aberta com dentes. |
| `piranha_assada.png` | Piranha Assada | A mesma piranha, dourada e tostada. |
| `pirarucu.png` | Pirarucu Cru | Posta grossa de peixe, carne rosada com a escama verde e vermelha na borda. |
| `pirarucu_assado.png` | Pirarucu Assado | A mesma posta, dourada, sobre uma folha de bananeira verde. |
| `camarao.png` | Camarão Cru | Camarão de rio cinza-translúcido, curvado, com antenas compridas. |
| `camarao_assado.png` | Camarão Assado | O mesmo camarão, laranja-avermelhado. |
| `arpao.png` | Arpão | Haste de madeira na diagonal com ponta de ferro farpada em cima e uma pena vermelha amarrada atrás. |

## Lote C: bloco

| arquivo | nome | o que desenhar |
|---|---|---|
| `matapi.png` | Matapi | Textura de 16×16 que se repete nos 6 lados: fibra de bambu trançada (tiras bege e marrom-claras cruzadas) com frestas escuras entre elas, como um cesto de pesca. |

## Lote D (fase 3): Curupira e 4 ícones

| arquivo | o que desenhar |
|---|---|
| `RP/textures/entity/am/curupira.png` (mapa `curupira_uv.png`) | Curupira: menino indígena da lenda, pele morena, cabelo vermelho-alaranjado em labaredas (`cabelo` e `chama` em tons de fogo), olhos verdes brilhando, tanga de folhas verdes (`corpo`), pés virados para trás (`pe`). |
| `RP/textures/items/am/oferenda.png` | Cesto pequeno de palha com açaí roxo, castanhas e um guaraná vermelho por cima. |
| `RP/textures/items/am/apito.png` | Apito curto de bambu (taquara) verde-amarelado com um furo e um cordão. |
| `RP/textures/items/am/cabelo_curupira.png` | Mecha de cabelo em forma de chama, vermelho e laranja, com brilho amarelo na ponta. |
| `RP/textures/items/am/amuleto_mata.png` | Colar de linha com uma castanha no centro, uma pena de arara vermelha pendurada e uma faísca de fogo. |

## Lote E (fase 4): ribeirinhos, forno e 6 ícones

| arquivo | o que desenhar |
|---|---|
| `RP/textures/entity/am/pescador.png` (mapa `pescador_uv.png`) | Pescador ribeirinho: pele morena, camisa azul de botão gasta, bermuda marrom, pés descalços, chapéu de palha de aba larga (`chapeu`). |
| `RP/textures/entity/am/farinheira.png` (mapa `farinheira_uv.png`) | Farinheira: pele morena, blusa rosa com avental branco sujo de farinha, saia clara, lenço amarelo-claro na cabeça (`lenco`). |
| `RP/textures/blocks/am/forno_farinha_lado.png` | Lado do forno de barro e tijolo, com a boca de fogo escura embaixo. |
| `RP/textures/blocks/am/forno_farinha_topo.png` | Topo: tacho redondo de cobre cheio de farinha amarelada. |
| `RP/textures/items/am/jambu.png` | Ramo de jambu: folhas verdes e flores amarelas redondinhas com miolo vermelho. |
| `RP/textures/items/am/goma.png` | Monte de goma de tapioca branca e úmida, granulada. |
| `RP/textures/items/am/beiju.png` | Beiju dobrado ao meio, branco com manchas tostadas. |
| `RP/textures/items/am/tucupi.png` | Tigela de madeira com caldo amarelo. |
| `RP/textures/items/am/tacaca.png` | Cuia escura com caldo amarelo, camarões e folhas de jambu. |
| `RP/textures/items/am/motor_rabeta.png` | Motor de popa pequeno com a haste comprida (rabeta) e a hélice na ponta. |

## Lote F (fase 5): lendas e 7 ícones

| arquivo | o que desenhar |
|---|---|
| `RP/textures/entity/am/iara.png` (mapa `iara_uv.png`) | Iara: mulher indígena, pele morena, cabelo preto liso muito comprido (`cabelo`), top de conchas no peito, olhos verde-água brilhantes; da cintura para baixo cauda de peixe verde-azulada com escamas (`cauda`) e nadadeira clara (`nadadeira`). |
| `RP/textures/entity/am/boto_encantado.png` (mapa `boto_encantado_uv.png`) | Moço de terno branco impecável, sapatos brancos, chapéu branco de aba (`chapeu`) com fita rosa (`faixa`), pele rosada. |
| `RP/textures/entity/am/saci.png` (mapa `saci_uv.png`) | Saci: menino negro de uma perna só, sorriso maroto, short vermelho, gorro vermelho pontudo (`gorro`), cachimbo de barro (`cachimbo`). |
| `RP/textures/entity/am/cobra_grande.png` (mapa `cobra_grande_uv.png`) | Cobra Grande: serpente gigante preta com manchas verde-escuras, barriga marrom-escura, olhos amarelos brilhantes. |
| `RP/textures/items/am/tampao_cera.png` | Duas bolinhas de cera amarela de abelha. |
| `RP/textures/items/am/escama_iara.png` | Escama grande verde-azulada brilhante, com reflexo prateado. |
| `RP/textures/items/am/chapeu_boto.png` | Chapéu branco de aba com fita rosa. |
| `RP/textures/items/am/garrafa_saci.png` | Garrafa de vidro vazia com rolha de madeira amarrada por um cordão. |
| `RP/textures/items/am/saci_garrafa.png` | A mesma garrafa com um redemoinho vermelho e um gorrinho vermelho dentro. |
| `RP/textures/items/am/escama_cobra.png` | Escama grossa preta com brilho verde-escuro. |
| `RP/textures/items/am/amuleto_rio.png` | Colar com escamas pretas e uma escama verde-azulada no centro, brilhando como água. |

## Lote G (fase 6): Mapinguari, altar e 4 ícones

| arquivo | o que desenhar |
|---|---|
| `RP/textures/entity/am/mapinguari.png` (mapa `mapinguari_uv.png`) | Mapinguari: gigante peludo marrom-escuro (pelo desgrenhado), UM olho vermelho no meio da testa, boca enorme com dentes na barriga (`boca`), garras claras e compridas (`garra`), pés virados para trás (`pe`). |
| `RP/textures/blocks/am/altar_lado.png` | Pedra antiga cinza com musgo e desenhos gravados (grafismos indígenas). |
| `RP/textures/blocks/am/altar_topo.png` | Pedra com musgo e um círculo gravado no centro, com uma folha verde brilhando. |
| `RP/textures/items/am/coracao_floresta.png` | Coração verde brilhante feito de folhas e cipós, com uma luz dourada no meio. |
| `RP/textures/items/am/garra_mapinguari.png` | Garra grande, curva e amarelada, com pelo escuro na base. |
| `RP/textures/items/am/facao_garra.png` | O facão com a lâmina feita de garra amarelada e o cabo enrolado em pelo escuro. |
| `RP/textures/items/am/cocar_guardiao.png` | Cocar de penas vermelhas, amarelas e azuis numa faixa trançada. |
