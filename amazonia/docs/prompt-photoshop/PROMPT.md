# Prompt: ícones e texturas da Amazônia no Photoshop

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop. Anexe a pasta `mapas-uv/` deste zip.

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
7. Faça na ordem: primeiro os **ícones**, depois os **blocos**, por último os **bichos**. Se a conversa ficar longa,
   pare ao fim de uma parte, entregue o .zip parcial e diga de onde continuar.

## Paleta da floresta (sugestão)
- Verdes da mata: `#14532d`, `#15803d`, `#22c55e`
- Madeira e terra: `#3d2109`, `#6e4219`, `#9c6530`, `#c48a4e`
- Açaí: `#2a0f2e`, `#5b1f63`
- Guaraná e urucum: `#b91c1c`, `#ef4444`
- Rio: `#0c4a6e`, `#0284c7`, `#7dd3fc`
- Ouro: `#a16207`, `#eab308`, `#fef08a`
- Pele morena: `#6b4226`, `#9a6440`, `#b07a50`

## Parte 1: ícones de itens (39), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `acai.png` | Açaí | Um cacho pequeno de frutinhas redondas roxo-escuras, quase pretas, com brilho roxo claro em cada uma, presas num galhinho marrom. |
| `acai_com_farinha.png` | Açaí com Farinha | Tigela de madeira (igual às tigelas do Minecraft) cheia de açaí roxo-escuro cremoso, com farinha amarela salpicada por cima. |
| `amuleto_mata.png` | Amuleto da Mata | Colar de linha com uma castanha no centro, uma pena de arara vermelha pendurada e uma faísca de fogo. |
| `amuleto_rio.png` | Amuleto do Rio | Colar com escamas pretas e uma escama verde-azulada no centro, brilhando como água. |
| `apito.png` | Apito de Taquara | Apito curto de bambu (taquara) verde-amarelado com um furo e um cordão. |
| `arpao.png` | Arpão | Haste de madeira na diagonal com ponta de ferro farpada em cima e uma pena vermelha amarrada atrás. |
| `beiju.png` | Beiju | Beiju dobrado ao meio, branco com manchas tostadas. |
| `cabelo_curupira.png` | Mecha de Fogo do Curupira | Mecha de cabelo em forma de chama, vermelho e laranja, com brilho amarelo na ponta. |
| `camarao.png` | Camarão Cru | Camarão de rio cinza-translúcido, curvado, com antenas compridas. |
| `camarao_assado.png` | Camarão Assado | O mesmo camarão, laranja-avermelhado. |
| `carne_capivara.png` | Carne de Capivara Crua | Pedaço de carne vermelha com gordura branca e um osso pequeno. |
| `carne_capivara_assada.png` | Carne de Capivara Assada | O mesmo pedaço, marrom-dourado, com marcas de grelha. |
| `castanha.png` | Castanha-do-pará | Duas castanhas com casca marrom-escura em formato de gomo (triangular arredondado), uma delas aberta mostrando a castanha bege por dentro. |
| `chapeu_boto.png` | Chapéu do Boto Encantado | Chapéu branco de aba com fita rosa. |
| `cocar_guardiao.png` | Cocar do Guardião | Cocar de penas vermelhas, amarelas e azuis numa faixa trançada. |
| `coracao_floresta.png` | Coração da Floresta | Coração verde brilhante feito de folhas e cipós, com uma luz dourada no meio. |
| `diario.png` | Diário da Expedição | Caderno de capa de couro marrom gasto, com uma folha verde de selva presa na capa e um elástico ou cordão vermelho. Um pouco inclinado. |
| `escama_cobra.png` | Escama da Cobra Grande | Escama grossa preta com brilho verde-escuro. |
| `escama_iara.png` | Escama da Iara | Escama grande verde-azulada brilhante, com reflexo prateado. |
| `facao.png` | Facão | Facão de lâmina larga e comprida, levemente curva, metal cinza com fio claro; cabo de madeira escura com dois rebites. Na diagonal, ponta para cima à direita, como as espadas do jogo. |
| `facao_garra.png` | Facão de Garra | O facão com a lâmina feita de garra amarelada e o cabo enrolado em pelo escuro. |
| `farinha.png` | Farinha de Mandioca | Saquinho de pano bege amarrado em cima com barbante, um pouco aberto, com farinha amarelada e granulada aparecendo na boca. |
| `garra_mapinguari.png` | Garra do Mapinguari | Garra grande, curva e amarelada, com pelo escuro na base. |
| `garrafa_saci.png` | Garrafa do Saci | Garrafa de vidro vazia com rolha de madeira amarrada por um cordão. |
| `goma.png` | Goma de Tapioca | Monte de goma de tapioca branca e úmida, granulada. |
| `guarana.png` | Guaraná | Cacho de frutinhas vermelhas abertas, cada uma mostrando o "olho": parte branca com uma semente preta no meio. Folhinha verde em cima. |
| `jambu.png` | Jambu | Ramo de jambu: folhas verdes e flores amarelas redondinhas com miolo vermelho. |
| `mandioca.png` | Mandioca Crua | Raiz comprida e grossa, casca marrom-escura rugosa, com a ponta cortada mostrando o miolo branco. Na diagonal. |
| `motor_rabeta.png` | Motor Rabeta | Motor de popa pequeno com a haste comprida (rabeta) e a hélice na ponta. |
| `oferenda.png` | Oferenda à Mata | Cesto pequeno de palha com açaí roxo, castanhas e um guaraná vermelho por cima. |
| `pena_arara.png` | Pena de Arara | Pena comprida vermelha com a ponta azul, na diagonal. |
| `piranha.png` | Piranha Crua | Peixe redondo e alto, prateado, barriga vermelha, boca aberta com dentes. |
| `piranha_assada.png` | Piranha Assada | A mesma piranha, dourada e tostada. |
| `pirarucu.png` | Pirarucu Cru | Posta grossa de peixe, carne rosada com a escama verde e vermelha na borda. |
| `pirarucu_assado.png` | Pirarucu Assado | A mesma posta, dourada, sobre uma folha de bananeira verde. |
| `saci_garrafa.png` | Saci na Garrafa | A mesma garrafa com um redemoinho vermelho e um gorrinho vermelho dentro. |
| `tacaca.png` | Tacacá | Cuia escura com caldo amarelo, camarões e folhas de jambu. |
| `tampao_cera.png` | Tampão de Cera | Duas bolinhas de cera amarela de abelha. |
| `tucupi.png` | Tucupi | Tigela de madeira com caldo amarelo. |

Itens que vêm em par cru/assado (capivara, piranha, pirarucu, camarão): o assado é **o mesmo desenho**, só que tostado e dourado.

## Parte 2: blocos (5), 16×16, pasta `RP/textures/blocks/am/`

Estas texturas se repetem nas faces do bloco: as bordas precisam se encaixar quando a textura é posta lado a lado.

| arquivo | o que desenhar |
|---|---|
| `matapi.png` | Textura de 16×16 que se repete nos 6 lados: fibra de bambu trançada (tiras bege e marrom-claras cruzadas) com frestas escuras entre elas, como um cesto de pesca. |
| `forno_farinha_lado.png` | Lado do forno de barro e tijolo, com a boca de fogo escura embaixo. |
| `forno_farinha_topo.png` | Topo: tacho redondo de cobre cheio de farinha amarelada. |
| `altar_lado.png` | Pedra antiga cinza com musgo e desenhos gravados (grafismos indígenas). |
| `altar_topo.png` | Pedra com musgo e um círculo gravado no centro, com uma folha verde brilhando. |

## Parte 3: texturas dos bichos (18), pasta `RP/textures/entity/am/`

Cada bicho tem um **mapa de UV** anexado (`mapas-uv/<bicho>_uv.png`), desenhado **8 vezes maior** que a textura final:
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
| `arara.png` | 64×32 | Arara-vermelha: corpo e cabeça vermelho vivo, rosto branco em volta do olho, bico claro em cima e preto embaixo; asas com faixa amarela em cima, verde no meio e azul na ponta; rabo comprido vermelho e azul. |
| `boto.png` | 64×64 | Rosa, mais claro na barriga, com manchas cinza-rosadas no dorso; bico comprido e fino; olhos pequenos. |
| `boto_encantado.png` | 64×128 | Moço de terno branco impecável, sapatos brancos, chapéu branco de aba (`chapeu`) com fita rosa (`faixa`), pele rosada. |
| `capivara.png` | 64×64 | Pelo marrom-avermelhado curto e áspero, focinho quadrado mais escuro, olhos pequenos no alto da cabeça, orelhas pequenas e redondas. |
| `cobra_grande.png` | 128×128 | Cobra Grande: serpente gigante preta com manchas verde-escuras, barriga marrom-escura, olhos amarelos brilhantes. |
| `curupira.png` | 64×64 | Curupira: menino indígena da lenda, pele morena, cabelo vermelho-alaranjado em labaredas (`cabelo` e `chama` em tons de fogo), olhos verdes brilhando, tanga de folhas verdes (`corpo`), pés virados para trás (`pe`). |
| `farinheira.png` | 64×64 | Farinheira: pele morena, blusa rosa com avental branco sujo de farinha, saia clara, lenço amarelo-claro na cabeça (`lenco`). |
| `iara.png` | 64×64 | Iara: mulher indígena, pele morena, cabelo preto liso muito comprido (`cabelo`), top de conchas no peito, olhos verde-água brilhantes; da cintura para baixo cauda de peixe verde-azulada com escamas (`cauda`) e nadadeira clara (`nadadeira`). |
| `macaco.png` | 64×32 | Macaco-prego: corpo marrom, rosto e peito bege claro, "boné" de pelo preto no alto da cabeça (`bone`), cauda marrom-escura. |
| `mapinguari.png` | 128×128 | Mapinguari: gigante peludo marrom-escuro (pelo desgrenhado), UM olho vermelho no meio da testa, boca enorme com dentes na barriga (`boca`), garras claras e compridas (`garra`), pés virados para trás (`pe`). |
| `onca.png` | 64×64 | Amarelo-dourado com rosetas pretas (anéis abertos com o miolo mais escuro), barriga e queixo creme, olhos verde-amarelados, cauda com anéis pretos na ponta. |
| `pescador.png` | 64×64 | Pescador ribeirinho: pele morena, camisa azul de botão gasta, bermuda marrom, pés descalços, chapéu de palha de aba larga (`chapeu`). |
| `piranha.png` | 64×32 | Prata-acinzentada com pintinhas escuras, barriga e garganta vermelho-alaranjadas, olho vermelho, dentes brancos triangulares na frente. |
| `pirarucu.png` | 64×64 | Escamas grandes verde-oliva na frente que ficam vermelhas na metade de trás e no rabo (a borda de cada escama mais escura); cabeça achatada. |
| `poraque.png` | 64×32 | Enguia marrom-escura quase preta, lisa, com a barriga laranja; olhos pequenos claros. |
| `preguica.png` | 64×32 | Pelo cinza-amarronzado comprido e desgrenhado; rosto claro com uma faixa escura passando pelos olhos (máscara); garras compridas claras na ponta das pernas. |
| `saci.png` | 64×64 | Saci: menino negro de uma perna só, sorriso maroto, short vermelho, gorro vermelho pontudo (`gorro`), cachimbo de barro (`cachimbo`). |
| `sucuri.png` | 64×64 | Verde-oliva com manchas ovais pretas pelo dorso, laterais com manchas de anel, barriga amarelo-creme; olhos amarelos no alto da cabeça. |

## Regras finais
- Arte própria. Não copie texturas do Minecraft nem de outros mods.
- Para as lendas, use o folclore brasileiro (Curupira de cabelo de fogo e pés virados para trás, Saci de uma perna só
  com gorro vermelho, Iara metade peixe, Mapinguari com um olho só e a boca na barriga). Retrate os personagens
  indígenas e ribeirinhos com respeito, sem caricatura.
- Confira antes de entregar:
  - o tamanho de cada PNG;
  - que nenhum pixel na borda está semitransparente;
  - que os nomes estão exatamente como na lista.
