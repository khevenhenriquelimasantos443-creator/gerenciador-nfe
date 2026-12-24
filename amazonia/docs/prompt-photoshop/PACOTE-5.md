# Prompt: artes do pacote 5 da Amazônia no Photoshop (11 blocos, 3 ícones e 3 texturas de bicho)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop e **anexe os 3 mapas** de UV
> (`galo_da_serra_uv.png`, `gaviao_real_uv.png`, `capelobo_uv.png`).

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
- **Novos**: galo-da-serra `#f2701e`, gavião `#3a3f4a`/`#ecebe4`, Capelobo `#33251d`/`#e07a8a`, cristal `#a8d8f8`

## Parte 1: blocos (11), 16×16, pasta `RP/textures/blocks/am/`
As 8 máscaras são rostos de madeira pintada, **vistos de frente e centralizados**, para pendurar na parede. O fundo em volta do
rosto fica **transparente**. Os pixels das colunas 7 e 8, nas linhas 8 a 11 (contando do zero), viram um **nariz em relevo**: desenhe
ali o nariz ou o focinho, sem transparência.

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `mascara_curupira.png` | Máscara do Curupira | Rosto verde de menino, cabelo de fogo espetado, dentes à mostra, pintura amarela nas bochechas. |
| `mascara_iara.png` | Máscara da Iara | Rosto verde-água sereno, cabelo escuro comprido, tiara dourada, boca rosada. |
| `mascara_cobra.png` | Máscara da Cobra Grande | Cabeça de cobra verde com escamas douradas, olhos amarelos de fenda, boca aberta com presas e língua. |
| `mascara_matinta.png` | Máscara da Matinta | Velha de capuz preto, olhos vermelhos e um bico de pássaro escuro no meio do rosto. |
| `mascara_boitata.png` | Máscara do Boitatá | Rosto de cobra em brasa, coroa de chamas, olhos quase brancos, boca com fogo dentro. |
| `mascara_anhanga.png` | Máscara do Anhangá | Cabeça de veado branco, galhada marrom, olhos de fogo, focinho preto. |
| `mascara_mapinguari.png` | Máscara do Mapinguari | Pelo castanho, **um olho só** no meio, boca enorme com dentes. |
| `mascara_capelobo.png` | Máscara do Capelobo | Pelo marrom-escuro, focinho comprido de tamanduá até embaixo, ponta da língua rosa, olhos amarelos. |
| `bromelia_cheia.png` | Bromélia (com água) | Folhas verdes em roseta, flor vermelha em pé e, no meio, **água azul** brilhando. Fundo transparente. |
| `bromelia_vazia.png` | Bromélia (sem água) | O mesmo desenho, com o meio **verde-escuro** e seco. |
| `cristal_serra.png` | Cristal da Serra | Três pontas de cristal azul-claro saindo de um torrão de arenito. Fundo transparente. |

## Parte 2: ícones de itens (3), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `pena_gaviao.png` | Pena de Gavião-real | Pena comprida na diagonal, cinza-clara com faixas escuras. |
| `unha_capelobo.png` | Unha do Capelobo | Garra grande e curva, cor de osso, com pelo escuro na base. |
| `manto_gaviao.png` | Manto do Gavião | Capa aberta de penas cinza e brancas, em camadas, com gola dourada. |

## Parte 3: texturas dos bichos (3), pasta `RP/textures/entity/am/`
Cada bicho tem um **mapa de UV** anexado (`<bicho>_uv.png`), desenhado **8 vezes maior** que a textura final:
- Cada retângulo colorido é uma face de uma parte do modelo 3D, com o nome escrito: `corpo:frente`, `cabeca:cima`,
  `asa:leste`...
- **"frente"** é o lado para onde o bicho olha.
- Os olhos vão em `cabeca:frente`, mais um pixel em `cabeca:leste` e `cabeca:oeste`.

Como fazer cada um:
1. Abra o mapa e reduza para o tamanho final (÷8) com **Vizinho mais próximo**.
2. Use o mapa reduzido como camada-guia com opacidade baixa.
3. Pinte cada face **exatamente dentro do seu retângulo**.
4. Apague a guia e deixe transparente o que ficou fora dos retângulos.

As partes pequenas aparecem sem nome no mapa. Pela cor, na ordem em que surgem (as cores repetem depois da 12ª):
- **galo_da_serra**: vermelho = corpo, verde = cabeca, amarelo = bico, azul = crista, laranja = asa, roxo = asa, ciano = cauda, rosa-choque = pe, verde-limão = pe.
- **gaviao_real**: vermelho = corpo, verde = peito, amarelo = cabeca, azul = bico, laranja = penacho, roxo = penacho, ciano = asa, rosa-choque = asa, verde-limão = cauda, rosa-claro = pe, verde-petróleo = pe, lilás = garra, vermelho = garra.
- **capelobo**: vermelho = corpo, verde = umbigo, amarelo = juba, azul = cabeca, laranja = focinho, roxo = orelha, ciano = orelha, rosa-choque = braco, verde-limão = braco, rosa-claro = garra, verde-petróleo = garra, lilás = perna, vermelho = perna, verde = pe, amarelo = pe.

| arquivo | tamanho final | como é |
|---|---|---|
| `galo_da_serra.png` | 64×32 | Galo-da-serra macho: laranja vivo no corpo todo, crista laranja em meia-lua que cobre o bico, asas e rabo pretos com um risco branco, olho amarelo, pés alaranjados. |
| `gaviao_real.png` | 64×64 | Gavião-real: costas e asas cinza-escuras, cabeça cinza-clara com penacho duplo, faixa preta no peito, barriga branca, pernas amarelas grossas com garras pretas, bico escuro de gancho. |
| `capelobo.png` | 64×64 | Capelobo: corpo de gente coberto de pelo marrom-escuro, focinho comprido de tamanduá, olhos amarelos, garras claras, pés redondos e escuros. No meio da barriga, um **umbigo rosado bem visível**: é nele que o jogador precisa acertar. |

## Antes de entregar
Confira o tamanho de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
