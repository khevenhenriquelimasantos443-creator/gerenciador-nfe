# Prompt: artes do pacote 7 da Amazônia no Photoshop (10 blocos, 9 ícones, 8 texturas de bicho e 2 peças vestidas)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop e **anexe os 10 mapas** de UV
> (`cutia_uv.png`, `anta_uv.png`, `surucucu_uv.png`, `uirapuru_uv.png`, `seringueiro_uv.png`, `mae_seringueira_uv.png`, `onca_boi_uv.png`, `bola_uv.png`, `botas_borracha_vestida_uv.png`, `poronga_vestida_uv.png`).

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
   RP/textures/models/armor/am/*.png   (botas e poronga vestidas, 64×32)
   ```
7. Faça na ordem: **blocos**, **ícones**, **bichos** e, por último, as **peças vestidas**.

## Paleta do seringal (sugestão)
- Verdes da mata: `#14532d`, `#15803d`, `#22c55e`
- Casca da seringueira: `#6c6456`, `#877f6e`, `#9a9282`
- Látex: `#e8e2d2`, `#f8f5ec`
- Borracha defumada: `#1c1610`, `#322318`, `#4a3626`, `#6e543c`
- Lata: `#868e94`, `#b4babe`, `#eef2f4`
- Barro: `#7a4022`, `#a05a34`, `#bc7448`
- Onça: `#b8742a`, `#c8842e`, `#ecd8ac`, manchas `#241610`

## Parte 1: blocos (10), 16×16, pasta `RP/textures/blocks/am/`
As 4 texturas da seringueira, o defumador, a péla, a lata e o látex são **cheias, sem transparência**. As da casca repetem em cima e embaixo
sem emenda. A muda e a máscara têm fundo **transparente**. Na máscara, os pixels das colunas 7 e 8, nas linhas 8 a 11 (contando do zero), viram um
**nariz em relevo**: desenhe ali o nariz, sem transparência.

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `seringueira.png` | Seringueira (lados) | Casca lisa cinza-clara com manchas finas de líquen. |
| `seringueira_topo.png` | Seringueira (em cima) | Anéis de madeira clara, com a casca cinza na borda. |
| `seringueira_corte.png` | Seringueira (cortada) | A mesma casca, com cortes na diagonal dos dois lados que descem até um canal no meio, com **látex branco** escorrendo. |
| `seringueira_cicatriz.png` | Seringueira (cicatrizando) | O mesmo desenho de cortes, secos e marrons, sem látex. |
| `muda_seringueira.png` | Muda de Seringueira | Muda de tronco fino com folhas de três pontas, de lado. |
| `defumador.png` | Defumador | Barro cozido avermelhado, manchado de fuligem na parte de baixo. |
| `pela.png` | Péla (no defumador) | Borracha defumada marrom-escura, com faixas das camadas. |
| `tigelinha.png` | Tigelinha (no tronco) | Lata amassada, cinza-clara. |
| `latex.png` | Látex (na tigelinha) | Leite branco-creme, quase liso. |
| `mascara_onca_boi.png` | Máscara da Onça-boi | Cara de onça de madeira pintada, com rosetas pretas, olhos vermelhos e boca com presas. |

## Parte 2: ícones de itens (9), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `faca_seringa.png` | Faca de Seringa | Faca de cabo de madeira na diagonal, com a ponta da lâmina virada em gancho. |
| `tigelinha.png` | Tigelinha | Copinho de lata vazio, visto um pouco de cima. |
| `latex.png` | Látex | O mesmo copinho, cheio de leite branco. |
| `pela_borracha.png` | Péla de Borracha | Bola oval de borracha escura atravessada por um pau. |
| `borracha.png` | Borracha | Duas mantas de borracha escura dobradas, uma em cima da outra. |
| `botas_borracha.png` | Botas de Borracha | Par de botas pretas de cano alto, friso vermelho e sola clara. |
| `poronga.png` | Poronga | Lamparina de lata para a cabeça: aro, refletor atrás e chama acesa. |
| `bola_borracha.png` | Bola de Borracha | Bola escura com as marcas das tiras de látex. |
| `casco_onca_boi.png` | Casco da Onça-boi | Casco de boi preto partido ao meio, com um pedaço de pelo de onça em cima. |

## Parte 3: texturas dos bichos (8), pasta `RP/textures/entity/am/`
Cada bicho tem um **mapa de UV** anexado (`<bicho>_uv.png`), desenhado **8 vezes maior** que a textura final:
- Cada retângulo colorido é uma face de uma parte do modelo 3D, com o nome escrito: `corpo:frente`, `cabeca:cima`...
- **"frente"** é o lado para onde o bicho olha.
- Os olhos vão em `cabeca:frente`, mais um pixel em `cabeca:leste` e `cabeca:oeste`.

Como fazer cada um:
1. Abra o mapa e reduza para o tamanho final (÷8) com **Vizinho mais próximo**.
2. Use o mapa reduzido como camada-guia com opacidade baixa.
3. Pinte cada face **exatamente dentro do seu retângulo**.
4. Apague a guia e deixe transparente o que ficou fora dos retângulos.

As partes pequenas aparecem sem nome no mapa. Pela cor, na ordem em que surgem (as cores repetem depois da 12ª):
- **cutia**: vermelho = corpo, verde = cabeca, amarelo = perna, azul = perna, laranja = perna, roxo = perna, ciano = orelha, rosa-choque = orelha, verde-limão = garupa.
- **anta**: vermelho = corpo, verde = cabeca, amarelo = perna, azul = perna, laranja = perna, roxo = perna, ciano = tromba, rosa-choque = orelha, verde-limão = orelha, rosa-claro = crina.
- **surucucu**: vermelho = cabeca, verde = corpo, amarelo = corpo, azul = corpo, laranja = corpo, roxo = corpo, ciano = cauda.
- **uirapuru**: vermelho = corpo, verde = cabeca, amarelo = bico, azul = peito, laranja = asa, roxo = asa, ciano = cauda, rosa-choque = pe, verde-limão = pe.
- **seringueiro**: vermelho = corpo, verde = cabeca, amarelo = braco, azul = braco, laranja = perna, roxo = perna, ciano = chapeu, rosa-choque = lampiao, verde-limão = bota, rosa-claro = bota, verde-petróleo = bolsa.
- **mae_seringueira**: vermelho = corpo, verde = cabeca, amarelo = braco, azul = braco, laranja = perna, roxo = perna, ciano = cabelo, rosa-choque = cabelo, verde-limão = folha, rosa-claro = folha, verde-petróleo = leite, lilás = leite.
- **onca_boi**: vermelho = corpo, verde = cabeca, amarelo = perna, azul = perna, laranja = perna, roxo = perna, ciano = cauda, rosa-choque = ponta, verde-limão = focinho, rosa-claro = orelha, verde-petróleo = orelha, lilás = casco, vermelho = casco, verde = casco, amarelo = casco.
- **bola**: vermelho = corpo, verde = corpo, amarelo = corpo.

| arquivo | tamanho final | como é |
|---|---|---|
| `cutia.png` | 64×32 | Cutia: roedor de pernas finas, pelo castanho, **garupa alaranjada**, orelhas rosadas, barriga creme. |
| `anta.png` | 64×128 | Anta: cinza-amarronzada lisa, tromba mais clara, **pontas das orelhas brancas**, crina curta escura, barriga clara. |
| `surucucu.png` | 64×64 | Surucucu-pico-de-jaca: amarelo-acastanhada com **losangos pretos** nas costas, barriga creme, olhos amarelos, cauda escura. |
| `uirapuru.png` | 64×32 | Uirapuru: passarinho pardo com **garganta e rosto ruivos**, bico e cauda escuros, pintinhas claras na nuca. |
| `seringueiro.png` | 64×64 | Seringueiro: homem de pele morena, camisa de algodão cru gasta, calça azul, botas de borracha pretas, chapéu de palha com lamparina, bolsa de couro. |
| `mae_seringueira.png` | 64×128 | Mãe da Seringueira: mulher com **pele de casca de seringueira**, cabelo comprido de folhas, vestido verde de folhas, cortes nas pernas de onde escorre látex branco. |
| `onca_boi.png` | 128×64 | Onça-boi: onça enorme com rosetas pretas, focinho creme, olhos vermelho-alaranjados, **cascos de boi pretos** no lugar das patas, ponta da cauda preta. |
| `bola.png` | 64×32 | Bola de borracha defumada: marrom bem escura, com as marcas das camadas de látex dando a volta. |

## Parte 4: peças vestidas (2), 64×32, pasta `RP/textures/models/armor/am/`
É o que aparece no corpo do jogador. Use os mapas `botas_borracha_vestida_uv.png` e `poronga_vestida_uv.png` do mesmo jeito dos bichos.

| arquivo | o que desenhar |
|---|---|
| `botas_borracha.png` | Só as **7 linhas de baixo** da perna (o cano da bota): borracha preta, friso vermelho em cima e sola clara na última linha. O resto da perna fica transparente. |
| `poronga.png` | Aro e refletor de lata, tanque de latão e chama amarela com a ponta laranja. |

## Antes de entregar
Confira o tamanho de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
