# Pouso Forçado: texturas dos mobs para refazer (10 mobs)

Add-on de Minecraft Bedrock (jogado no celular) que recria o modpack Crash Landing. Estes são os mobs próprios do pack.
O modelo 3D de cada um **não muda**: só a textura (a "pele" do mob) é refeita.

## Como ler as imagens
Cada `NN-<mob>.png` tem duas metades, na mesma escala (cada pixel da textura virou um quadrado de 8×8):
- **à esquerda**, a textura de hoje;
- **à direita**, o mapa do modelo: cada retângulo é uma face de uma parte do corpo (cabeça, tronco, braço, perna...),
  na posição exata em que ela fica na textura. Cores: amarelo = frente, marrom = costas, verde = lados (direito e
  esquerdo), azul-claro = topo, azul-escuro = baixo. O nome da parte está escrito na face da frente.

Pinte cada parte **dentro do retângulo dela**, com a frente da cabeça (o rosto) no retângulo amarelo da cabeça, e
deixe transparente tudo o que fica fora dos retângulos. A textura nova tem o **mesmo tamanho** da de hoje.

## O que pedir (um mob por vez)
Faça um script Node.js (`.mjs`) igual ao das artes aprovadas: uma lista `ARTES` com `{ "path", "base64" }` e um laço que
grava cada PNG. O `base64` é a textura pronta (PNG RGBA), escrita no script.

## Estilo
- Pixel art de mob do Minecraft, legível de longe: sombra embaixo e luz em cima em cada parte, contorno sutil.
- Paleta pequena por mob, sem anti-aliasing; olhos e detalhes que brilham em cores fortes.
- Os lados e as costas também pintados (não deixar uma face lisa ou vazia).
- Não copie a arte original dos mods: desenho próprio que lembra o mob descrito.

## Regras
- **Desenhe a textura de verdade**, pixel por pixel. Não escreva código que desenha (funções, fórmulas, "fill"),
  nem repita o mesmo desenho em mobs diferentes.
- Mesmo tamanho e mesmo nome de arquivo (é o ID no jogo).
- Responda só com o script, em um bloco de código, sem explicação.

## Os mobs

### 1. Aldeão Lunar (Moon Villager): `aldeao_lunar.png`, 64×64

- Mod: Galacticraft. Modelo: `geometry.cl.aldeao_lunar`. Imagem de referência: `01-aldeao_lunar.png`.
- `path`: `RP/textures/entity/cl/aldeao_lunar.png`, PNG **64×64**.
- Como é: Aldeão da Vila Lunar: careca, cabeça grande e alongada (cérebro aparente), pele azul-clara, roupa de explorador espacial (macacão cinza-azulado com faixas). Pacífico.

### 2. Múmia (Mummy): `mumia.png`, 64×64

- Mod: Pouso Forçado (deserto). Modelo: `geometry.cl.humanoide`. Imagem de referência: `02-mumia.png`.
- `path`: `RP/textures/entity/cl/mumia.png`, PNG **64×64**.
- Como é: Múmia do deserto: corpo todo enrolado em faixas de linho sujas e rasgadas, olhos vermelhos brilhando no rosto escuro, pedaços de pele seca aparecendo.

### 3. Faraó Amaldiçoado (Cursed Pharaoh): `farao.png`, 64×64

- Mod: Pouso Forçado (deserto). Modelo: `geometry.cl.humanoide`. Imagem de referência: `03-farao.png`.
- `path`: `RP/textures/entity/cl/farao.png`, PNG **64×64**.
- Como é: Faraó Amaldiçoado (chefe): múmia de rei egípcio com toucado nemés listrado de azul e dourado, colar largo de ouro, faixas no corpo e olhos verdes brilhando. Tem de parecer chefe.

### 4. Golem de Areia (Sand Golem): `golem_areia.png`, 64×64

- Mod: Pouso Forçado (deserto). Modelo: `geometry.cl.humanoide`. Imagem de referência: `04-golem_areia.png`.
- `path`: `RP/textures/entity/cl/golem_areia.png`, PNG **64×64**.
- Como é: Golem de Areia (aparece nas tempestades de areia): corpo de blocos de arenito com rachaduras, olhos amarelos brilhando, areia escorrendo dos braços.

### 5. Escorpião do Deserto (Desert Scorpion): `escorpiao.png`, 64×32

- Mod: Pouso Forçado (deserto). Modelo: `do Minecraft`. Imagem de referência: `05-escorpiao.png`.
- `path`: `RP/textures/entity/cl/escorpiao.png`, PNG **64×32**.
- Como é: Escorpião do Deserto: usa o modelo da aranha. Carapaça marrom-areia com placas, olhos pretos pequenos, pernas articuladas mais escuras.

### 6. Slime-do-Céu (Sky Slime): `slime_ceu.png`, 64×32

- Mod: Tinkers' Construct. Modelo: `do Minecraft`. Imagem de referência: `06-slime_ceu.png`.
- `path`: `RP/textures/entity/cl/slime_ceu.png`, PNG **64×32**.
- Como é: Slime-do-Céu: slime azul-celeste translúcido, como o do mod, com o miolo mais escuro dentro.

### 7. Slime-do-Ender (Ender Slime): `slime_ender.png`, 64×32

- Mod: Tinkers' Construct. Modelo: `do Minecraft`. Imagem de referência: `07-slime_ender.png`.
- `path`: `RP/textures/entity/cl/slime_ender.png`, PNG **64×32**.
- Como é: Slime-do-Ender: slime roxo do Ender, com o miolo mais escuro e brilhos roxos.

### 8. Terracubo (Terracube): `terracubo.png`, 64×32

- Mod: Tinkers' Construct. Modelo: `do Minecraft`. Imagem de referência: `08-terracubo.png`.
- `path`: `RP/textures/entity/cl/terracubo.png`, PNG **64×32**.
- Como é: Terracubo: slime de terra e argila marrom, com pedrinhas e o miolo de barro.

### 9. Robit (Robit): `robit.png`, 32×32

- Mod: Mekanism. Modelo: `geometry.cl.robit`. Imagem de referência: `09-robit.png`.
- `path`: `RP/textures/entity/cl/robit.png`, PNG **32×32**.
- Como é: Robit: robozinho do Mekanism que segue o jogador; corpo metálico cinza e branco, olho/tela azul, detalhes nas cores do Mekanism.

### 10. Robô Minerador (Mining Turtle): `robo_minerador.png`, 64×64

- Mod: ComputerCraft (Mining Turtle). Modelo: `geometry.cl.robo_minerador`. Imagem de referência: `10-robo_minerador.png`.
- `path`: `RP/textures/entity/cl/robo_minerador.png`, PNG **64×64**.
- Como é: Robô Minerador: o 'turtle' do ComputerCraft: caixa de metal amarelo-claro com tela na frente e uma picareta de diamante do lado. A textura dele são seis quadrados de 12×12 (com 2 pixels de borda em volta), e cada um pinta uma peça inteira nas seis faces: parte 1 = o corpo (caixa de metal), 2 = a tampa e os encaixes, 3 = a tela, 4 = o texto verde da tela, 5 = o cabo da picareta, 6 = a ponta de diamante.

## Fora desta lista
- Os mobs "evoluídos" e "bebês" (zumbi, esqueleto, creeper, aranha, enderman, bruxa) usam a textura do próprio
  Minecraft; o traje espacial deles (`traje_espacial.png`) serve a seis modelos ao mesmo tempo e fica para depois.
- Aeronaves, foguete, balões, mochila e moinhos não são mobs.
