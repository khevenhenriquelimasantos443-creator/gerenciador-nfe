# Prompt: artes do pacote 2 da Amazônia no Photoshop (10 blocos, 10 ícones e 4 bichos)

> Cole tudo abaixo numa conversa com o Claude que tem acesso ao Photoshop e **anexe os 4 mapas** de UV
> (`matinta_ave_uv.png`, `matinta_uv.png`, `boitata_uv.png`, `anhanga_uv.png`).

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

## Parte 1: blocos (10), 16×16, pasta `RP/textures/blocks/am/`
O pé de café e as flores aparecem no jogo cruzados: desenhe de frente, centralizado, encostando na linha de baixo, com fundo transparente.

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `pe_cafe_0.png` | Pé de Café | Arbusto de café com folhas verde-escuras brilhantes e florzinhas brancas. |
| `pe_cafe_1.png` | Pé de Café | O mesmo arbusto com grãos **verdes** encostados nos galhos. |
| `pe_cafe_2.png` | Pé de Café | O mesmo **maduro**: cachos de grãos vermelhos. |
| `vitoria_regia.png` | Vitória-Régia | A folha vista **de cima**: redonda, verde, nervuras claras saindo do centro, beirada avermelhada; cantos transparentes. |
| `vitoria_borda.png` | borda da folha | Beirada levantada da folha, vista de lado, sem transparência: linha 0 verde, linha 1 vermelho-vinho (o jogo usa só as 2 primeiras linhas; repita o desenho até embaixo). |
| `vitoria_botao.png` | botão | Botão fechado, rosa-claro, com cabinho verde. |
| `vitoria_branca.png` | flor da 1ª noite | Flor grande aberta, muitas pétalas **brancas**, miolo amarelo, cabinho verde. |
| `vitoria_rosa.png` | flor da 2ª noite | A mesma flor **rosa**. |
| `lume_barro.png` | Lume do Boitatá | Barro avermelhado com uma faixa de grafismo escuro, sem transparência. |
| `lume_brasa.png` | brasa do Lume | Brasas acesas vistas de perto: amarelo, laranja e vermelho, sem transparência. |

## Parte 2: ícones de itens (10), 16×16, pasta `RP/textures/items/am/`

| arquivo | nome no jogo | o que desenhar |
|---|---|---|
| `cafe_grao.png` | Grão de Café | Punhado de 3 ou 4 grãos de café vermelhos, maduros. |
| `cafe.png` | Café na Cuia | Cuia marrom-escura com café preto e um fio de vapor. |
| `banho_cheiro.png` | Banho de Cheiro | A mesma cuia com água esverdeada, folhas e uma flor rosa boiando. |
| `pena_matinta.png` | Pena da Matinta | Pena comprida na diagonal, preta-arroxeada, com o eixo claro. |
| `brasa_boitata.png` | Brasa do Boitatá | Carvão em brasa com uma chama dourada em cima. |
| `pelo_anhanga.png` | Pelo do Anhangá | Tufo de pelo branco amarrado com fio vermelho. |
| `amuleto_anhanga.png` | Amuleto do Anhangá | Colar de cordão com uma cabecinha de veado branca de olhos vermelhos. |
| `muda_vitoria.png` | Muda de Vitória-Régia | Folhinha redonda verde com cabo e raízes soltas. |
| `flor_naia.png` | Flor de Naiá | Flor de vitória-régia branco-azulada, com brilho de luar. |
| `colar_jaci.png` | Colar de Jaci | Colar com uma lua crescente prateada e contas de ouro. |

## Parte 3: texturas dos bichos (4), pasta `RP/textures/entity/am/`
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
| `matinta_ave.png` | 64×32 | Matinta Pereira de noite: coruja preta-arroxeada, penas marcadas no peito mais claro, bico curvo amarelado, olhos laranja brilhantes. |
| `matinta.png` | 64×64 | Matinta de dia: velha de pele morena enrugada, cabelo branco desgrenhado (`cabelo`), xale vinho (`xale` e `corcova`), vestido escuro, nariz comprido. |
| `boitata.png` | 128×64 | Boitatá: cobra feita de fogo. Cabeça amarela com labaredas quase brancas (`chama`), corpo laranja coberto de **olhinhos** amarelos acesos, cauda vermelha. |
| `anhanga.png` | 64×64 | Anhangá: veado branco fantasmagórico, sombras azuladas, galhada cor de osso (`chifre`), olhos vermelhos em brasa. |

## Antes de entregar
Confira o tamanho de cada PNG, os nomes exatos e que nenhum pixel está semitransparente.
