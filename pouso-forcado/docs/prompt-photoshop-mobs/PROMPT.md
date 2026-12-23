# Prompt: mobs do Pouso Forçado no Photoshop (10 texturas)

> Cole este texto numa conversa com o Claude que tem acesso ao Photoshop e anexe a pasta `referencias/`.

---

Você vai pintar no **Photoshop** as texturas ("peles") dos mobs de um add-on de Minecraft Bedrock chamado **Pouso
Forçado**, que recria o modpack *Crash Landing*: um avião cai no deserto e o jogador sobrevive entre múmias, escorpiões,
golens de areia, slimes de outros mundos, robôs e aldeões da Lua. O jogo roda no celular, então cada mob precisa ser
reconhecível de longe.

O **modelo 3D de cada mob não muda**: você só pinta a textura, que é um arquivo plano com todas as faces do modelo.

## Como ler as imagens de referência
Cada `referencias/NN-<mob>.png` tem duas metades na mesma escala (cada pixel da textura virou um quadrado de 8×8):
- **à esquerda**, a textura de hoje;
- **à direita**, o **mapa do modelo**: cada retângulo é uma face de uma parte do corpo, na posição exata em que ela fica
  na textura.

As cores do mapa indicam a face:

| Cor | Face |
|---|---|
| amarelo | frente |
| marrom | costas |
| verde | lados (direito e esquerdo) |
| azul-claro | topo |
| azul-escuro | baixo |

O nome da parte está escrito na face da frente.

## Como trabalhar no Photoshop
1. Crie o documento no **tamanho exato** da tabela, 72 ppi, RGB 8 bits e **fundo transparente**.
2. Abra a metade direita da referência (o mapa), reduza 8 vezes com **Vizinho mais próximo** e use como camada-guia com
   opacidade baixa.
3. Pinte com o **Lápis (B)** de 1 px, sem suavização (anti-alias), sem pincel suave e sem filtros. Pinte cada parte
   **dentro do retângulo dela**: o rosto vai na frente (amarelo) da cabeça. Pinte também os lados e as costas, sem
   deixar nenhuma face lisa ou vazia.
4. Apague a guia. Tudo o que ficou fora dos retângulos fica **transparente**.
5. Siga o estilo dos mobs do Minecraft:
   - sombra embaixo e luz em cima em cada parte;
   - poucas cores por mob;
   - olhos e detalhes que brilham em cores fortes;
   - nenhum pixel semitransparente.
6. Exporte em **PNG** (Exportar como → PNG, transparência ligada) **no caminho e com o nome exatos** da tabela. Não mude
   nenhum nome, porque o jogo procura por eles.
7. Entregue um **.zip** com a pasta `RP/textures/entity/cl/` e as 10 texturas.

## Os mobs

| # | arquivo | tamanho | nome | mod | referência | como é |
|---|---|---|---|---|---|---|
| 1 | `RP/textures/entity/cl/aldeao_lunar.png` | 64×64 | Aldeão Lunar | Galacticraft | `referencias/01-aldeao_lunar.png` | Aldeão da Vila Lunar: careca, cabeça grande e alongada (cérebro aparente), pele azul-clara, roupa de explorador espacial (macacão cinza-azulado com faixas). Pacífico. |
| 2 | `RP/textures/entity/cl/mumia.png` | 64×64 | Múmia | Pouso Forçado (deserto) | `referencias/02-mumia.png` | Múmia do deserto: corpo todo enrolado em faixas de linho sujas e rasgadas, olhos vermelhos brilhando no rosto escuro, pedaços de pele seca aparecendo. |
| 3 | `RP/textures/entity/cl/farao.png` | 64×64 | Faraó Amaldiçoado | Pouso Forçado (deserto) | `referencias/03-farao.png` | Faraó Amaldiçoado (chefe): múmia de rei egípcio com toucado nemés listrado de azul e dourado, colar largo de ouro, faixas no corpo e olhos verdes brilhando. Tem de parecer chefe. |
| 4 | `RP/textures/entity/cl/golem_areia.png` | 64×64 | Golem de Areia | Pouso Forçado (deserto) | `referencias/04-golem_areia.png` | Golem de Areia (aparece nas tempestades de areia): corpo de blocos de arenito com rachaduras, olhos amarelos brilhando, areia escorrendo dos braços. |
| 5 | `RP/textures/entity/cl/escorpiao.png` | 64×32 | Escorpião do Deserto | Pouso Forçado (deserto) | `referencias/05-escorpiao.png` | Escorpião do Deserto: usa o modelo da aranha. Carapaça marrom-areia com placas, olhos pretos pequenos, pernas articuladas mais escuras. |
| 6 | `RP/textures/entity/cl/slime_ceu.png` | 64×32 | Slime-do-Céu | Tinkers' Construct | `referencias/06-slime_ceu.png` | Slime-do-Céu: slime azul-celeste translúcido, como o do mod, com o miolo mais escuro dentro. |
| 7 | `RP/textures/entity/cl/slime_ender.png` | 64×32 | Slime-do-Ender | Tinkers' Construct | `referencias/07-slime_ender.png` | Slime-do-Ender: slime roxo do Ender, com o miolo mais escuro e brilhos roxos. |
| 8 | `RP/textures/entity/cl/terracubo.png` | 64×32 | Terracubo | Tinkers' Construct | `referencias/08-terracubo.png` | Terracubo: slime de terra e argila marrom, com pedrinhas e o miolo de barro. |
| 9 | `RP/textures/entity/cl/robit.png` | 32×32 | Robit | Mekanism | `referencias/09-robit.png` | Robit: robozinho do Mekanism que segue o jogador; corpo metálico cinza e branco, olho/tela azul, detalhes nas cores do Mekanism. |
| 10 | `RP/textures/entity/cl/robo_minerador.png` | 64×64 | Robô Minerador | ComputerCraft (Mining Turtle) | `referencias/10-robo_minerador.png` | Robô Minerador: o 'turtle' do ComputerCraft: caixa de metal amarelo-claro com tela na frente e uma picareta de diamante do lado. A textura dele são seis quadrados de 12×12 (com 2 pixels de borda em volta), e cada um pinta uma peça inteira nas seis faces: parte 1 = o corpo (caixa de metal), 2 = a tampa e os encaixes, 3 = a tela, 4 = o texto verde da tela, 5 = o cabo da picareta, 6 = a ponta de diamante. |

## Regras
- Arte própria: lembre o mob descrito, mas não copie a textura de nenhum mod nem do Minecraft.
- Antes de entregar, confira:
  - o tamanho de cada PNG;
  - que nenhum pixel está semitransparente;
  - que tudo o que fica fora dos retângulos do mapa está transparente;
  - que os nomes estão exatos.
