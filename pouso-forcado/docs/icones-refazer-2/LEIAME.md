# Pouso Forçado: ícones para refazer, rodada 2 (11 itens e 83 blocos)

Add-on de Minecraft Bedrock (jogado no celular) que recria o modpack Crash Landing. Estes ícones já foram pedidos uma vez
e nenhuma versão ficou boa. Cada um tem agora a **descrição do que desenhar**. Nas imagens `parte-1.png` e `parte-2.png`,
cada número tem dois desenhos: **à esquerda o de hoje** e **à direita o que veio na última tentativa** (não repita esse).

> **A Parte 1 já está pronta** (entrou na versão 1.60.2). Peça só a **Parte 2 (os 83 blocos)**, em lotes de 25.

## O que pedir (uma parte por vez; se for grande, em lotes de 25)
Faça um script Node.js (`.mjs`) com uma lista `ARTES` de `{ "path", "base64" }` e um laço que grava cada PNG.
- **Parte 1 (itens):** `path`: `RP/textures/items/cl/arte/<arquivo>.png`; PNG **16×16**, fundo transparente.
- **Parte 2 (blocos):** `path`: `RP/textures/items/cl/arte/blocos/<arquivo>.png`; PNG **32×32**, fundo transparente, o
  bloco em 3D isométrico (topo e dois lados, o da esquerda mais claro). Esse ícone aparece no Catálogo e nos menus.

## Estilo
- Pixel art do Minecraft, legível no celular: silhueta clara, contorno escuro de 1 px, luz de cima à esquerda.
- Poucas cores por ícone, sem anti-aliasing e sem pixel semitransparente na borda.
- **Cada máquina diferente da outra:** o que ela faz tem de aparecer na frente (serra, broca, fogo, tanque, tela...).
  Nada de um cubo genérico só trocando a cor. Máquinas do mesmo mod têm a mesma carcaça (descrita abaixo) e mudam o
  detalhe da frente; níveis da mesma coisa (células, cubos de energia) têm o mesmo formato e mudam a cor.
- Não copie a arte original dos mods: desenho próprio que lembra o original.

## Regras
- **Desenhe cada ícone de verdade, um por um.** O `base64` é o PNG pronto, escrito no script. Não escreva código que
  desenha (funções, fórmulas, modelos repetidos).
- Não renomear arquivos nem IDs (quebraria os mundos salvos). Responda só com o script, sem explicação.

## Parte 1: itens (11, 16×16)
O número 0 da imagem é um modelo: `semente_abacaxi.png`, a semente do jeito que as outras do jogo já são.

| # | arquivo | nome | o que desenhar |
|---|---|---|---|
| 1 | `motor_nave.png` | Motor da Nave | Peça mais importante do pack: o motor a jato do avião que caiu, que o jogador conserta para ir embora. Turbina de metal cinza-azulado vista de lado, um pouco inclinada: entrada de ar redonda na frente com as pás do ventilador visíveis, corpo cilíndrico com anéis e rebites, bocal de saída atrás com brilho laranja de calor. Tem de parecer valioso e de alta tecnologia, não um cano. |
| 2 | `semente_alho.png` | Sementes de Alho | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da cabeça de alho (branca, com gomos) e alguns dentes soltos. |
| 3 | `semente_amendoim.png` | Sementes de Amendoim | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da vagem de amendoim bege (casca enrugada, dois caroços). |
| 4 | `semente_arroz.png` | Sementes de Arroz | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da espiga de arroz dourada curvada, com grãos pendurados. |
| 5 | `semente_cebola.png` | Sementes de Cebola | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da cebola roxa redonda, com a ponta e as raízes. |
| 6 | `semente_feijao.png` | Sementes de Feijão | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da vagem verde aberta com três feijões marrons. |
| 7 | `semente_fruta_cacto.png` | Sementes de Fruta do Cacto | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da fruta do cacto (figo-da-índia) rosa com pontinhos amarelos. |
| 8 | `semente_milho.png` | Sementes de Milho | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da espiga de milho amarela com a palha verde. |
| 9 | `semente_pimenta.png` | Sementes de Pimenta | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da pimenta vermelha comprida e curvada, com cabinho verde. |
| 10 | `semente_pimentao.png` | Sementes de Pimentão | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da pimentão verde gordinho, com cabinho. |
| 11 | `semente_tomate.png` | Sementes de Tomate | Pacotinho de sementes de papel pardo, igual aos das outras sementes do HarvestCraft já no jogo (veja `semente_abacaxi.png` na parte 1, número 0): o pacote de frente, dobrado em cima, com o desenho da tomate vermelho redondo com as folhinhas verdes em cima. |

## Parte 2: blocos (83, 32×32 isométrico)

| # | arquivo | nome | o que desenhar |
|---|---|---|---|
| 1 | `armazem_corpos.png` | Armazém de Corpos | Sync: cápsula alta de vidro em pé (como um tubo de hibernação) com moldura de metal branco e luz verde; dentro, a silhueta escura de um corpo. |
| 2 | `assadeira.png` | Assadeira | Utensílio de cozinha: forma retangular de metal raso (assadeira) vista de cima em perspectiva, borda brilhante. |
| 3 | `barril_armazenamento.png` | Barril de Armazenamento | JABBA: barril de madeira escura com aros de ferro e uma plaquinha na frente mostrando um item; parece um barril de guardar, não de vinho. |
| 4 | `barril_madeira.png` | Barril de Madeira | Barril de madeira aberto em cima (para compostagem e líquidos), tábuas marrons com dois aros de ferro. |
| 5 | `barril_pedra.png` | Barril de Pedra | O mesmo barril aberto, mas de pedra cinza, com aros de ferro. |
| 6 | `bateria.png` | Bateria | Bloco de bateria: caixa de metal com uma barra de carga verde na frente e dois polos em cima (vermelho + e preto -). |
| 7 | `bloco_maquina.png` | Bloco de Máquina | MineFactory: o bloco-base das máquinas: caixa de metal claro vazia com treliça e cantos reforçados, sem detalhe colorido. |
| 8 | `cabide_armadura.png` | Cabide de Armadura | BiblioCraft: suporte de madeira em pé, em forma de T, com um peitoral de ferro pendurado. |
| 9 | `cabo.png` | Cabo de Cobre | Pedaço de cabo de energia: cilindro de cobre deitado com a ponta laranja aparecendo e isolamento escuro. |
| 10 | `cacarola.png` | Caçarola | Caçarola: panela funda de metal com tampa e um cabo comprido. |
| 11 | `cadinho.png` | Cadinho | Ex Nihilo: pote de porcelana branca, largo e baixo, com lava brilhando dentro. |
| 12 | `caixa_entrega.png` | Caixa de Entrega | Hardcore Questing Mode: caixa de madeira com tampa e um ponto de exclamação amarelo na frente. |
| 13 | `celula_energia_basica.png` | Célula de Energia Básica | Thermal Expansion, célula de chumbo: cubo de metal cinza-escuro com o centro de cada face mostrando energia em vermelho fraco; o nível mais simples. |
| 14 | `celula_energia_redstone.png` | Célula de Energia Redstone | Thermal Expansion, célula de redstone: mesmo formato, metal cinza com o centro vermelho-vivo brilhando. |
| 15 | `celula_energia_reforcada.png` | Célula de Energia Reforçada | Thermal Expansion, célula reforçada: mesmo formato, metal prateado (invar) e centro vermelho; mais robusta que a básica. |
| 16 | `celula_energia_ressonante.png` | Célula de Energia Ressonante | Thermal Expansion, célula ressonante: mesmo formato, metal roxo-escuro com o centro azul-ciano brilhando; o nível mais alto. |
| 17 | `colheitadeira.png` | Colheitadeira | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma lâmina de serra circular na frente (corta árvores e plantas). |
| 18 | `colocador_blocos.png` | Colocador de Blocos | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e um braço mecânico segurando um bloco na frente. |
| 19 | `compostadora.png` | Compostadora | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma janela mostrando adubo marrom e um cano em cima. |
| 20 | `compostor.png` | Compostor de Terra | Compostor de terra: caixote de madeira aberto cheio de folhas e terra marrom. |
| 21 | `compressor_ar.png` | Compressor de Ar | PneumaticCraft: máquina verde-acinzentada com um manômetro redondo na frente e canos amarelos em cima. |
| 22 | `condensador_agua.png` | Condensador de Água | Caixa de metal com vidro na frente mostrando água azul e gotas escorrendo. |
| 23 | `condensador_avancado.png` | Condensador Avançado | O mesmo condensador, mas de metal escuro com detalhes dourados e água mais clara; versão melhor. |
| 24 | `construtor_corpos.png` | Construtor de Corpos | Sync: cabine de vidro alta com braços mecânicos dentro e luz azul; parece uma máquina de montar gente. |
| 25 | `cubo_energia_avancado.png` | Cubo de Energia Avançado | Máquina do Mekanism: aço cinza-claro com bordas escuras e cristal de energia vermelho no centro de cada face (nível avançado). |
| 26 | `cubo_energia_basico.png` | Cubo de Energia Básico | Máquina do Mekanism: aço cinza-claro com bordas escuras e cristal de energia cinza no centro de cada face (nível básico). |
| 27 | `cubo_energia_definitivo.png` | Cubo de Energia Ultimate | Máquina do Mekanism: aço cinza-claro com bordas escuras e cristal de energia roxo no centro de cada face (nível máximo). |
| 28 | `cubo_energia_elite.png` | Cubo de Energia Elite | Máquina do Mekanism: aço cinza-claro com bordas escuras e cristal de energia azul-ciano no centro de cada face (nível elite). |
| 29 | `dinamo_redstone.png` | Dínamo de Redstone | Thermal Expansion: dínamo, base cinza baixa com um cilindro vermelho de redstone em cima e bobinas de cobre. |
| 30 | `empacotador.png` | Empacotador Automático | AutoPackager: máquina de madeira e ferro com uma esteira saindo pela frente e um pacote amarrado em cima. |
| 31 | `esgoto.png` | Esgoto | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma grade de bueiro em cima com gosma marrom-esverdeada. |
| 32 | `espremedor.png` | Espremedor | Utensílio: espremedor de frutas de vidro com o cone no meio e suco laranja embaixo. |
| 33 | `estante.png` | Estante | BiblioCraft: estante de madeira com livros coloridos em duas prateleiras. |
| 34 | `esteira.png` | Esteira | MineFactory: esteira rolante baixa e comprida, de borracha preta com setas amarelas e laterais de metal. |
| 35 | `esteira_animal.png` | Esteira de Animal | Sync: esteira de correr (como de academia) de madeira, baixa, com laterais e uma barra na frente. |
| 36 | `estrutura_maquina.png` | Estrutura de Máquina | Thermal Expansion: a estrutura vazia das máquinas: moldura de metal cinza com vidro e um vão no meio. |
| 37 | `estufa.png` | Estufa | Estufa: caixa de vidro com moldura de madeira e plantas verdes dentro. |
| 38 | `expositor.png` | Expositor | BiblioCraft: vitrine de madeira com tampo de vidro e uma espada dentro. |
| 39 | `extrusora_ignea.png` | Extrusora Ígnea | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e lava (laranja) de um lado e água (azul) do outro na frente, pedregulho saindo no meio. |
| 40 | `fertilizadora.png` | Fertilizadora | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e um borrifador verde na frente e um saco de adubo. |
| 41 | `folha_infestada.png` | Folha Infestada | Bloco de folhas coberto de teia branca de bicho-da-seda. |
| 42 | `fornalha_redstone.png` | Fornalha de Redstone | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e boca de fornalha na frente com fogo laranja e detalhes vermelhos de redstone. |
| 43 | `frigideira.png` | Frigideira | Frigideira de ferro vista de cima em perspectiva, cabo comprido. |
| 44 | `fundidora_inducao.png` | Fundidora de Indução | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e dois funis em cima e metal derretido laranja na janela da frente. |
| 45 | `gerador.png` | Gerador a Carvão | Gerador a carvão: caixa de metal com uma grade de fogo na frente (brasas laranja) e uma chaminé pequena. |
| 46 | `gerador_blaze.png` | Gerador de Blazes | Gaiola escura de ferro (como o gerador de monstros do jogo) com uma chama amarela de blaze girando dentro. |
| 47 | `gerador_monstros.png` | Gerador de Monstros | Gaiola de ferro escura com um pequeno monstro (zumbi) e faíscas dentro. |
| 48 | `idolo_amaldicoado.png` | Ídolo Amaldiçoado | Estátua egípcia pequena de ouro sobre um pedestal de arenito, olhos verdes brilhando; acorda o Faraó. |
| 49 | `infusor_metalurgico.png` | Infusor Metalúrgico | Máquina do Mekanism: aço cinza-claro com bordas escuras e janela na frente mostrando metal laranja-cobre derretendo e dois tanques laterais. |
| 50 | `infusor_quimico.png` | Infusor Químico | Máquina do Mekanism: aço cinza-claro com bordas escuras e dois tanques de vidro coloridos (amarelo e verde) dos lados e um cano no meio. |
| 51 | `interface_camara.png` | Interface da Câmara | PneumaticCraft: bloco de parede de câmara (metal cinza-esverdeado) com uma portinhola redonda de vidro no meio. |
| 52 | `lampada.png` | Lâmpada | BiblioCraft: abajur de mesa com cúpula clara acesa e base de madeira. |
| 53 | `lanterna.png` | Lanterna | BiblioCraft: lanterna de ferro com vidro e vela acesa dentro. |
| 54 | `moinho.png` | Moinho de Vento | Moinho de vento: base de madeira com quatro pás grandes em X na frente. |
| 55 | `montadora.png` | Montadora | Bancada mecânica com um braço robótico em cima e peças em cima da mesa. |
| 56 | `motor_combustao.png` | Motor a Combustão | BuildCraft: motor com um pistão grande em cima (cobre e ferro) e uma câmara de combustão com fogo azul. |
| 57 | `painel_nave.png` | Painel da Nave | O painel do avião caído: console inclinado com tela verde, botões coloridos e alavancas. |
| 58 | `painel_solar.png` | Painel Solar | Placa solar azul-escura com grade prateada, deitada sobre uma base de metal fina. |
| 59 | `panela.png` | Panela | Panela de ferro grande com alças dos lados, sopa dentro. |
| 60 | `pedreira.png` | Pedreira | BuildCraft: máquina amarela e preta (listras de perigo) com uma broca apontando para baixo. |
| 61 | `peneira.png` | Peneira | Ex Nihilo: peneira de madeira sobre pés, com tela de barbante no meio e cascalho em cima. |
| 62 | `peneira_automatica.png` | Peneira Automática | A mesma peneira, mas com moldura de metal e engrenagens dos lados. |
| 63 | `pilao.png` | Pilão | Pilão de pedra com o socador de madeira apoiado dentro. |
| 64 | `plantadeira.png` | Plantadeira | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma muda verde saindo de um buraco em cima. |
| 65 | `poeira.png` | Poeira | Bloco de poeira (Ex Nihilo): areia muito fina, bege-claro, quase branco, com grão finíssimo. |
| 66 | `ponto_acesso.png` | Ponto de Acesso Sem Fio | Applied Energistics: antena com uma bola de cristal azul em cima, base escura com cabos. |
| 67 | `prateleira.png` | Prateleira | BiblioCraft: prateleira de madeira com potes e itens. |
| 68 | `precipitador_glacial.png` | Precipitador Glacial | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e janela azul-clara com gelo e neve, cristais de gelo saindo em cima. |
| 69 | `pulverizador.png` | Pulverizador | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e dentes de triturar e pó cinza na janela da frente. |
| 70 | `quebrador_blocos.png` | Quebrador de Blocos | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e uma broca com ponta de diamante na frente. |
| 71 | `rancheiro.png` | Rancheiro | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e um balde de leite e uma tesoura na frente (cuida dos animais). |
| 72 | `refinaria.png` | Refinaria | BuildCraft: tanques de vidro com petróleo preto e combustível amarelo, ligados por canos. |
| 73 | `separador_eletrolitico.png` | Separador Eletrolítico | Máquina do Mekanism: aço cinza-claro com bordas escuras e dois tanques de vidro (hidrogênio branco e oxigênio azul) e eletrodos no meio. |
| 74 | `serraria.png` | Serraria | Máquina do Thermal Expansion: carcaça de metal cinza-escuro com cantos de bronze e uma serra circular na frente e tábuas. |
| 75 | `suporte_ferramentas.png` | Suporte de Ferramentas | BiblioCraft: suporte de parede de madeira com uma picareta e uma espada penduradas. |
| 76 | `tabua_corte.png` | Tábua de Corte | Tábua de cortar de madeira com uma faca em cima. |
| 77 | `terminal.png` | Terminal de Armazenamento | Terminal do armazenamento do pack: monitor de metal escuro com uma tela azul cheia de quadradinhos de itens. |
| 78 | `tesseract.png` | Tesseract | Thermal Expansion: cubo de metal escuro com um portal roxo e ciano girando no centro de cada face. |
| 79 | `tigela_mistura.png` | Tigela de Mistura | Tigela grande de cerâmica com uma colher de pau dentro. |
| 80 | `torre_defesa.png` | Torre de Defesa | Torre de defesa: base de metal com um canhão giratório em cima e luz vermelha de mira. |
| 81 | `triturador_monstros.png` | Triturador de Monstros | Máquina do MineFactory Reloaded: caixa de metal claro com faixas pretas e lâminas giratórias vermelhas e uma grade na frente. |
| 82 | `tubo_pressao.png` | Tubo de Pressão | PneumaticCraft: pedaço de cano de pressão deitado, metal amarelo-claro com anéis e a ponta aberta. |
| 83 | `tubo_pressao_avancado.png` | Tubo de Pressão Avançado | O mesmo cano, mas vermelho com faixas pretas (aguenta mais pressão). |
