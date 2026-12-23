# Pouso Forçado: ícones de blocos, rodada 2, parte 2 — o que falta (33 blocos + 3 para refazer)

Add-on de Minecraft Bedrock (jogado no celular) que recria o modpack Crash Landing. Os blocos 1 a 50 já estão prontos e
aprovados (versões 1.60.3 a 1.60.5). **Siga o mesmo estilo deles**: ícone do bloco em 3D isométrico, cada máquina com o
detalhe da frente mostrando o que ela faz.

## O que pedir
Faça um script Node.js (`.mjs`) com uma lista `ARTES` de `{ "path", "base64" }` e um laço que grava cada PNG.
- `path`: `RP/textures/items/cl/arte/blocos/<arquivo>.png`
- PNG **32×32**, fundo transparente, o bloco em 3D isométrico (topo e dois lados, o da esquerda mais claro).
- **Peça em lotes pequenos** (os de 25 vieram cortados): lote 3A (51 a 59), 3B (60 a 68), 3C (69 a 77), 3D (78 a 83) e
  3E (os 3 para refazer).

## Estilo
- Pixel art do Minecraft, legível no celular: silhueta clara, contorno escuro de 1 px, luz de cima à esquerda.
- Poucas cores por ícone, sem anti-aliasing e sem pixel semitransparente na borda.
- **Cada máquina diferente da outra:** o que ela faz tem de aparecer na frente (serra, broca, fogo, tanque, tela...).
  Máquinas do mesmo mod têm a mesma carcaça:
  - **Thermal Expansion:** metal cinza-escuro com cantos de bronze.
  - **MineFactory Reloaded:** metal claro com faixas pretas.
  - **Mekanism:** aço cinza-claro com bordas escuras.
  - **PneumaticCraft:** metal cinza-esverdeado com detalhes amarelos.
- **Móveis e utensílios** (lâmpada, lanterna, prateleira, suporte, panela, pilão, tábua, tigela): desenhe **o objeto**,
  não um cubo. Só blocos inteiros (poeira, pedreira, máquinas) são cubos.
- Não copie a arte original dos mods: desenho próprio que lembra o original.

## Regras
- **Desenhe cada ícone de verdade, um por um.** O `base64` é o PNG pronto, escrito no script. Não escreva código que
  desenha (funções, fórmulas, modelos repetidos).
- Não renomeie os arquivos (quebraria os mundos salvos). Responda só com o script, sem explicação.

## Lote 3A: blocos 51 a 59

| # | arquivo | nome | o que desenhar |
|---|---|---|---|
| 51 | `interface_camara.png` | Interface da Câmara | PneumaticCraft: bloco de parede de câmara (metal cinza-esverdeado) com uma portinhola redonda de vidro no meio. |
| 52 | `lampada.png` | Lâmpada | BiblioCraft: abajur de mesa com cúpula clara acesa e base de madeira. |
| 53 | `lanterna.png` | Lanterna | BiblioCraft: lanterna de ferro com vidro e vela acesa dentro. |
| 54 | `moinho.png` | Moinho de Vento | Moinho de vento: base de madeira com quatro pás grandes em X na frente. |
| 55 | `montadora.png` | Montadora | Bancada mecânica com um braço robótico em cima e peças em cima da mesa. |
| 56 | `motor_combustao.png` | Motor a Combustão | BuildCraft: motor com um pistão grande em cima (cobre e ferro) e uma câmara de combustão com fogo azul. |
| 57 | `painel_nave.png` | Painel da Nave | O painel do avião caído: console inclinado com tela verde, botões coloridos e alavancas. |
| 58 | `painel_solar.png` | Painel Solar | Placa solar azul-escura com grade prateada, deitada sobre uma base de metal fina. |
| 59 | `panela.png` | Panela | Panela de ferro grande com alças dos lados, sopa dentro. |

## Lote 3B: blocos 60 a 68

| # | arquivo | nome | o que desenhar |
|---|---|---|---|
| 60 | `pedreira.png` | Pedreira | BuildCraft: máquina amarela e preta (listras de perigo) com uma broca apontando para baixo. |
| 61 | `peneira.png` | Peneira | Ex Nihilo: peneira de madeira sobre pés, com tela de barbante no meio e cascalho em cima. |
| 62 | `peneira_automatica.png` | Peneira Automática | A mesma peneira, mas com moldura de metal e engrenagens dos lados. |
| 63 | `pilao.png` | Pilão | Pilão de pedra com o socador de madeira apoiado dentro. |
| 64 | `plantadeira.png` | Plantadeira | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma muda verde saindo de um buraco em cima. |
| 65 | `poeira.png` | Poeira | Bloco de poeira (Ex Nihilo): areia muito fina, bege-claro, quase branco, com grão finíssimo. |
| 66 | `ponto_acesso.png` | Ponto de Acesso Sem Fio | Applied Energistics: antena com uma bola de cristal azul em cima, base escura com cabos. |
| 67 | `prateleira.png` | Prateleira | BiblioCraft: prateleira de madeira com potes e itens. |
| 68 | `precipitador_glacial.png` | Precipitador Glacial | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e janela azul-clara com gelo e neve, cristais de gelo saindo em cima. |

## Lote 3C: blocos 69 a 77

| # | arquivo | nome | o que desenhar |
|---|---|---|---|
| 69 | `pulverizador.png` | Pulverizador | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e dentes de triturar e pó cinza na janela da frente. |
| 70 | `quebrador_blocos.png` | Quebrador de Blocos | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma broca com ponta de diamante na frente. |
| 71 | `rancheiro.png` | Rancheiro | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e um balde de leite e uma tesoura na frente (cuida dos animais). |
| 72 | `refinaria.png` | Refinaria | BuildCraft: tanques de vidro com petróleo preto e combustível amarelo, ligados por canos. |
| 73 | `separador_eletrolitico.png` | Separador Eletrolítico | Máquina do Mekanism: aço cinza-claro com bordas escuras e dois tanques de vidro (hidrogênio branco e oxigênio azul) e eletrodos no meio. |
| 74 | `serraria.png` | Serraria | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e uma serra circular na frente e tábuas. |
| 75 | `suporte_ferramentas.png` | Suporte de Ferramentas | BiblioCraft: suporte de parede de madeira com uma picareta e uma espada penduradas. |
| 76 | `tabua_corte.png` | Tábua de Corte | Tábua de cortar de madeira com uma faca em cima. |
| 77 | `terminal.png` | Terminal de Armazenamento | Terminal do armazenamento do pack: monitor de metal escuro com uma tela azul cheia de quadradinhos de itens. |

## Lote 3D: blocos 78 a 83

| # | arquivo | nome | o que desenhar |
|---|---|---|---|
| 78 | `tesseract.png` | Tesseract | Thermal Expansion: cubo de metal escuro com um portal roxo e ciano girando no centro de cada face. |
| 79 | `tigela_mistura.png` | Tigela de Mistura | Tigela grande de cerâmica com uma colher de pau dentro. |
| 80 | `torre_defesa.png` | Torre de Defesa | Torre de defesa: base de metal com um canhão giratório em cima e luz vermelha de mira. |
| 81 | `triturador_monstros.png` | Triturador de Monstros | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e lâminas giratórias vermelhas e uma grade na frente. |
| 82 | `tubo_pressao.png` | Tubo de Pressão | PneumaticCraft: pedaço de cano de pressão deitado, metal amarelo-claro com anéis e a ponta aberta. |
| 83 | `tubo_pressao_avancado.png` | Tubo de Pressão Avançado | O mesmo cano, mas vermelho com faixas pretas (aguenta mais pressão). |

## Lote 3E: refazer (a versão anterior saiu ruim)

| # | arquivo | nome | o que desenhar | o que deu errado da última vez |
|---|---|---|---|---|
| 29 | `dinamo_redstone.png` | Dínamo de Redstone | Thermal Expansion: base retangular baixa de metal cinza-escuro com cantos de bronze (a metade de baixo do bloco); em cima, um cilindro de cobre deitado com bobinas (anéis alaranjados) e um núcleo vermelho de redstone brilhando no meio; uma faísca vermelha saindo. Tem de parecer máquina, sólida. | Saiu uma bola vermelha solta, sem base e sem cara de máquina. |
| 32 | `espremedor.png` | Espremedor | Espremedor de laranja de vidro transparente (azul-claro) visto um pouco de cima: prato redondo com borda, um cone estriado branco no centro, bico de um lado, suco laranja no fundo do prato e meia laranja ao lado. | Saiu um pote laranja que não lembra um espremedor. |
| 41 | `folha_infestada.png` | Folha Infestada | Cubo isométrico de folhas verdes normais (como as folhas do Minecraft, verde-escuro e verde-médio) coberto por fios de teia branca cruzando as faces e alguns casulos brancos ovais grudados; a folha tem de continuar aparecendo por baixo da teia. | Saiu um ruído de pixels brancos e verdes, sem cara de folha. |
