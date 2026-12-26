# Amazônia: Lendas e Sobrevivência

Add-on de sobrevivência na floresta amazônica para Minecraft Bedrock 26.30+ (celular primeiro).
O plano completo está em [docs/PLANO.md](docs/PLANO.md).

## Como instalar
Abra `dist/amazonia.mcaddon` no celular. O jogo importa os packs e cria o mundo **Amazônia** na lista.

## Build
`npm install` (uma vez) e `npm run build`. Testes no servidor oficial: `python3 tools/teste/rodar.py <pasta do servidor>`.

## Novidades da 1.7.0 (pacote 7: o seringal)
- **Seringal**: barracão abandonado na mata, com defumador, baú, estrada de seringa e um seringueiro que troca. O Diário mostra o mais perto.
- **Seringueira**: corte com a Faca de Seringa, pendure a Tigelinha e colha o látex. Na chuva não corre. Depois, a árvore descansa.
- **Defumador**: em cima da fogueira, 4 látex viram uma péla, e cada péla dá 4 borrachas.
- **Botas de Borracha** (seguram a picada da surucucu, a ferroada da arraia, o choque do poraquê e metade da queda), **Poronga** (luz na
  cabeça, abastecida com andiroba) e **Bola de Borracha** (chute, quica no chão e na parede).
- **Quatro bichos**: a cutia enterra a castanha e nasce uma castanheira; a anta deixa montar em troca de fruta; a surucucu dá o bote em quem
  chega perto; o uirapuru canta, a mata cala, e quem escuta agachado ganha sorte.
- **Mãe da Seringueira**: colha 3 vezes sem ferir as árvores e ela aparece ao amanhecer. O látex dobra por 3 dias.
- **Onça-boi**, chefe em casal: uma ataca com o couro fechado, a outra deita com a guarda aberta. O casco faz a 10ª máscara (força e velocidade).
- 2 borrachas viram 1 bola de slime.
- **14 missões novas** (116 no total), 3 Histórias da Mata e 4 bichos no Caderno de Campo.
- Vale em mundo já criado; mudas de seringueira nascem sozinhas só em terreno novo. As artes novas são provisórias (pedido em
  `docs/prompt-photoshop/PACOTE-7.md`).

## Novidades da 1.6.2 (artes finais do pacote 5)
- **17 artes novas** feitas no Photoshop: 11 blocos (8 máscaras, bromélia com e sem água e Cristal da Serra), 3 ícones (pena, unha
  e manto) e 3 texturas de bichos (galo-da-serra, gavião-real e Capelobo). Todas as artes pedidas dos pacotes 1 a 6 são finais; só a
  madeira do verso das máscaras segue gerada pelo projeto.
- **Bromélia e Cristal da Serra com volume**, como a mandioca na 1.5.1. Vale também para os que já estão no mundo.

## Novidades da 1.6.1 (artes finais do pacote 6)
- **17 artes novas** feitas no Photoshop: 4 blocos (ninho de tartaruga e máscara do Ipupiara), 7 ícones e 6 texturas de bichos
  (peixe-boi, tartaruga, arraia, Cobra Norato, Honorato e Ipupiara). Vale também em mundo já criado. Só as artes do pacote 5 ainda
  são provisórias.

## Novidades da 1.6.0 (pacote 6: o fundo do rio)
- **Cobra Norato**: cobra clara e mansa, à noite, perto do rio (mais na lua cheia). Dê **Leite de Castanha** (4 castanhas e 1 cuia
  de água) ou leite de vaca e toque nela com o facão: Honorato volta a ser gente e dá o **Búzio do Encante**.
- **Encante**: a cidade no fundo do rio, numa cúpula de vidro com água em volta. Toque o búzio dentro de um rio da selva. Há uma por
  mundo, com 2 baús, e o redemoinho do lado sul leva de volta.
- **Ipupiara**, o chefe do Encante: fuja quando ele abrir os braços e bata quando ele cansar. Volta em 3 dias. O bigode dele faz a
  **Cuia Encantada** (água que não acaba) e a 9ª máscara (respirar e enxergar debaixo d'água).
- **Tarrafa**: rede de pesca. Pega os peixes que estiverem na água e mais alguns; cada ponto do rio descansa 2 minutos.
- **Peixe-boi**: dê uma planta e respire debaixo d'água por 3 minutos. **Tartaruga-da-amazônia**: faz ninhos à noite na beira do
  rio; solte os filhotes na água e a ira da mata cai. **Arraia**: ande agachado na água para não ser ferroado; o ferrão envenena 4
  dardos.
- **8 missões novas** (102 no total), 3 Histórias da Mata e 3 bichos no Caderno de Campo.
- Vale em mundo já criado. As artes novas são provisórias (pedido em `docs/prompt-photoshop/PACOTE-6.md`).

## Novidades da 1.5.1 (artes finais do pacote 4 e plantas com volume)
- **Plantas consertadas**: mandioca, guaraná, café, açaí, cupuaçu e ouriço de castanha eram duas folhas cruzadas, com buracos e
  aparência de papel de lado. Agora têm volume, com as mesmas artes (`tools/plantas3d.py`). Vale para as que já estão plantadas.
- **Ícones planos** na mochila para mudas, pés, bromélia, cristal, bandeirinhas e máscaras.
- **24 artes novas** feitas no Photoshop: 3 blocos (cupinzeiro e pote de vaga-lumes), 10 ícones e 11 texturas de bichos (tucano,
  tamanduá, ariranha, jacaré-açu, os 3 sapos, vaga-lume, tambaqui e os 2 dardos). Vale também em mundo já criado. Só as artes do
  pacote 5 ainda são provisórias.

## Novidades da 1.5.0 (pacote 5: a Serra)
- **Sem monstros do Minecraft na superfície**: zumbi, esqueleto, creeper, aranha, bruxa, enderman, slime, afogado, phantom e
  patrulhas não nascem mais no mundo normal, nem de noite nem em caverna. Continuam: as lendas, os bichos da mata que atacam,
  o Nether, o End e os geradores de masmorra. A **linha** agora sai da palha (3 palhas = 1 linha).
- **Mapa novo**: selva com rios e lagos de verdade e a **Serra**, um bioma de pedra a uns 600 blocos ao norte do começo. As
  Cabeceiras ficam lá, num lugar fixo.
- **Cabeceiras**: três cachoeiras, um poço e uma **gruta de cristal** atrás da cachoeira do leste, com baú.
- **Galo-da-serra**: dê uma fruta e ele dança: 5 minutos de sorte. **Gavião-real**: dê carne ou peixe cru e ele deixa penas.
- **Manto do Gavião** (4 penas, 1 cristal, 3 linhas): pule de um lugar alto com ele na mão e plane para onde olhar.
- **Bromélia**: toque com a cuia vazia e tire água limpa. **Cristal da Serra**: ilumina.
- **Capelobo** (à noite, na Serra): o couro segura quase todo golpe. Quando ele para e grita, bata no umbigo: vale o dobro.
- **8 máscaras de parede**, uma por lenda, feitas com o troféu dela. Tocar numa máscara dá uma bênção por dia.
- **8 missões novas** (94 no total), o Capelobo nas Histórias da Mata e 2 bichos no Caderno de Campo.
- Mundo já criado também recebe tudo, menos o terreno da Serra: lá, os bichos novos e o Capelobo aparecem em volta das
  Cabeceiras, que ganham as cachoeiras e a gruta quando você chega perto.
- As artes novas são provisórias (pedido em `docs/prompt-photoshop/PACOTE-5.md`).

## Novidades da 1.4.1 (artes finais do pacote 3)
- **8 artes novas** feitas no Photoshop: Terra Preta (com e sem cacos), Urna Antiga, Vaso Marajoara, Caco, Muiraquitã, Kit de
  Ponte e Kit de Casa na Árvore. Vale também em mundo já criado. Só as artes do pacote 4 ainda são provisórias.

## Novidades da 1.4.0 (pacote 4: mais bichos)
- **Tucano**: dê açaí, cupuaçu, guaraná ou café e ele solta a **muda** da fruta. **Tamanduá-bandeira**: manso, gosta de cupim.
- **Ariranhas**: dê um peixe e a família protege você na água por 5 minutos (jacaré, piranha e poraquê não atacam); às vezes
  uma traz peixe.
- **Jacaré-açu**: caça na água. À noite, os **olhos vermelhos** denunciam onde ele está. Os dentes viram o **Colar de Dentes de
  Jacaré** (força e resistência na água e no barco).
- **Sapo-ponta-de-flecha** (azul, amarelo ou vermelho): toque com dardos na mochila para envenenar até 4, sem ferir o sapo.
- **Zarabatana**: segure e solte. O dardo comum machuca; o envenenado **paralisa por 8 segundos** (nas lendas, só deixa lento).
- **Vaga-lumes** à noite na selva: com um frasco de vidro viram o **Pote de Vaga-lumes** (luz 13).
- **Tambaqui**: jogue uma fruta na água e ele vem. **Costela de Tambaqui** assada.
- **Cupinzeiro**: quebrado dá cupim (e pode morder); aceso com tocha ou isqueiro, a fumaça espanta mosquito por uns 10 minutos.
- **Caderno de Campo** (botão no Diário): 17 bichos para anotar, cada um com a vida real, o uso no jogo e pistas dos que faltam.
- **11 missões novas** (86 no total). O bicho que a missão pede aparece por perto de tempos em tempos.
- Todos os bichos ganharam **voz** (sons do próprio jogo, com outro tom).
- Vale em mundo já criado; o cupinzeiro só nasce em terreno novo.
- As artes novas são provisórias (pedido em `docs/prompt-photoshop/PACOTE-4.md`).

## Novidades da 1.3.1 (artes finais dos pacotes 1 e 2)
- **60 artes novas** feitas no Photoshop: 34 blocos, 22 ícones e 4 bichos (Matinta de dia e de noite, Boitatá e Anhangá).
  Roça, guaraná, repelente, palha, bolo e pé de moleque deixaram de usar texturas do próprio Minecraft.
- Vale também em mundo já criado. Só as 8 artes do pacote 3 ainda são provisórias.

## Novidades da 1.3.0 (pacote 3: os povos antigos e a copa)
- **Geoglifos**: desenhos gigantes no chão (valas em círculo ou quadrado, às vezes com um círculo de pedras). Em área
  alagada viram uma ilha de terra, como os tesos de Marajó. O **Diário mostra o mais perto** que você ainda não visitou.
- **Urnas antigas**: ofereça uma fruta da mata e receba cacos; a primeira oferta sempre dá o **Muiraquitã** (na mochila: não
  pega panema e a colheita rende 25% a mais). Quebrar a urna dá panema e sobe a ira.
- **Terra preta**: mandioca, guaraná, café e mudas nativas crescem o dobro nela. Pegue no geoglifo ou faça com 1 caco,
  carvão vegetal, farinha de osso e 4 terras. **Vaso Marajoara**: 4 cacos e 2 argilas.
- **Aldeia da copa**: três casas a 15 blocos do chão, em volta de troncos gigantes, ligadas por pontes, com redes e baús.
- **Kit de Ponte** (até 24 blocos) e **Kit de Casa na Árvore**: um toque e está pronto.
- **8 missões novas** (75 no total) e a história das **Icamiabas** nas Histórias da Mata.
- **Mundo novo com semente escolhida**: rio largo, serra e começo em terra firme. Antes a semente era sorteada a cada versão e
  muitas começavam no meio de um lago enorme.
- **Consertos** (achados rodando pela primeira vez no servidor oficial do Minecraft): o add-on não enxergava rio nem lago, então a
  vila podia nascer no fundo da água e a vitória-régia não aparecia sozinha; a chegada agora procura terra seca; roça
  arrancada deixava um erro.
- Geoglifos e aldeias aparecem também em mundo antigo, longe da vila e de construções. A semente nova só vale em mundo novo.
- As artes novas são provisórias (pedido em `docs/prompt-photoshop/PACOTE-3.md`).

## Novidades da 1.2.0 (pacote 2: mais lendas)
- **Matinta Pereira** (à noite, na selva): um pássaro escuro assobia perto de você e não deixa dormir na rede. Toque nele e
  **prometa café**: de manhã uma velha vem cobrar. Pague com café, bolo de macaxeira ou peixe assado e ganhe a **Pena da
  Matinta** (sobe acima da copa e desce planando). Quem não paga, ou mata o pássaro, pega **panema**.
- **Panema**: azar por um dia, com colheita e matapi rendendo a metade. O **Banho de Cheiro** (água fervida, jambu e
  andiroba) tira a panema e dá sorte por 10 minutos.
- **Boitatá** (à noite, sem chuva, ou quando alguém põe fogo na mata): cobra de fogo que queima e cega. **Agache e fique
  parado por 8 segundos** e ele vai embora deixando uma brasa; ou enfrente-o: a água o machuca. A brasa vira o **Lume do
  Boitatá**, que ilumina, ferve a panela e espanta mosquito. Pôr fogo na mata agora sobe a ira.
- **Anhangá**: o veado branco de olhos de fogo aparece para quem mata bichos demais (5; a conta desce 2 por dia). Nenhuma
  arma o fere: **ofereça uma fruta** e ele perdoa. O pelo dele faz o **Amuleto do Anhangá**: onça, sucuri, piranha e
  poraquê não atacam primeiro.
- **Vitória-régia**: folha gigante que aguenta você em cima. Nasce na água da selva e na frente da vila; a flor abre à
  noite. Na **lua cheia** ela dá a **Flor de Naiá**, que vira o **Colar de Jaci** (cura ao luar, sem sede à noite).
- **Pé de café**: na mata, na vila, com a farinheira ou das folhas da selva.
- **Histórias da Mata**: livro dentro do Diário com as 10 lendas, a história de cada uma e como lidar com ela.
- **11 missões novas** (67 no total). O Diário mostra os dias até a lua cheia e as missões sem pressa. Quando a missão é
  encontrar uma lenda, ela aparece até 4 vezes mais.
- **4 sons novos**: assobio da Matinta, Boitatá, Anhangá e luar.
- Vale em mundo antigo: só os pés de café da vila e do mato precisam de vila ou terreno novo.
- As artes novas são provisórias (pedido em `docs/prompt-photoshop/PACOTE-2.md`).

## Novidades da 1.1.0 (pacote 1: viver na floresta)
- **Plantas de verdade**: roça de **mandioca** (plante a maniva; cresce em 4 estágios), pé de **guaraná** e árvores
  nativas que crescem de muda: **açaizeiro**, **cupuaçuzeiro** e **castanheira** gigante. O fruto fica na árvore: toque
  no maduro para colher e ele volta a crescer. Nascem espalhadas na selva nova. Muda nativa acalma mais a mata.
- **Água e sede**: a água do rio pode fazer mal. Encha a **cuia**, ferva na **panela de barro** em cima da fogueira e beba.
  Sol forte e corrida dão mais sede; chuva dá menos e enche a panela sozinha. A sede enfraquece, mas não mata.
- **Mosquitos** à noite perto da água: **repelente de andiroba**, fogueira ou rede espantam.
- **Estações**: 8 dias de seca e 4 de chuva (as plantas crescem o dobro e há mais mosquito).
- **Rede de dormir** (passa a noite e cura) e **Kit de Tapiri**: um toque e o abrigo de palha aparece pronto.
- **Festa junina** na comunidade a cada 5 dias, à noite: fogueira, bandeirinhas, música, roda, bolo de macaxeira e pé de
  moleque. O moço de branco sempre aparece. O Diário mostra quantos dias faltam.
- **Sons próprios**: mata de dia e de noite, assobio do Curupira, canto da Iara, mosquito, motor rabeta, Mapinguari e festa.
- **A vila** ganhou terreiro, roça e quintal, e abre uma **lagoa** se não houver água por perto.
- **10 missões novas** (56 no total). A sede e os mosquitos podem ser desligados no Diário.
- **Consertos**: os peixes afundavam e quase não nasciam; o boto não aparecia ao tirar o chapéu do moço; você e a vila
  podiam ficar em cima da copa das árvores; as bordas da selva não contavam como selva; dois sons não existiam; o Saci não
  rouba mais ferramentas (voltavam sem encantamento).
- Vila, plantas do mato e lagoa novas só aparecem em **mundo novo** ou em lugar ainda não visitado.

## Novidades da 1.0.2 (mundo só de selva)
- O mundo que vem no `.mcaddon` agora é **só de selva** (bioma único no arquivo do mundo): você já nasce na floresta.
  Se a sua versão do jogo ignorar o bioma único, a chegada procura a selva **bem mais rápido** (cada parada olha 9 pontos
  em volta e espera menos).
- O boto também nasce na água da selva (num mundo só de selva não há rios).
- Mundos já criados não mudam: para o mundo só de selva, importe o `.mcaddon` de novo e entre no mundo novo.

## Novidades da 1.0.1 (artes próprias)
- **Todas as artes são próprias agora**: 39 ícones de itens, 5 texturas de blocos (matapi, Forno de Farinha e altar) e
  as texturas dos 18 bichos, lendas e moradores, desenhadas no Photoshop. Os originais ficam em `tools/artes/`
  (o gerador dos bichos usa a arte aprovada no lugar da provisória).
- Ícone próprio dos packs, com o Coração da Floresta.

## Novidades da 1.0.0 (fase 6: as Cabeceiras e o Mapinguari — o jogo completo)
- **As Cabeceiras**: quando a missão começa, o Diário mostra onde fica uma montanha de mesa (tepui) a ~450 blocos da
  comunidade. Ela é construída aos poucos quando você chega perto: 34 blocos de altura, paredes de arenito com faixas
  vermelhas e musgo, topo de grama, cachoeira, escada de bambu no lado oeste e o santuário com o altar.
- **Coração da Floresta**: mecha do Curupira + escama da Iara + escama da Cobra Grande + chapéu do Boto + castanha.
- **Mapinguari** (chefe final, pode matar): use o Coração no altar. Gigante, um olho só, boca na barriga; ruge (deixa
  lento e tonto), chama onças na metade da vida e flecha não entra no couro dele. Solta garras.
- **Facão de Garra** (facão + 2 garras): dano 9, 1.800 de durabilidade.
- **Cocar do Guardião** (ao vencer o Mapinguari): a ira da floresta não sobe mais e você ganha 2 corações.
- **6 missões novas**: são 46 no total, do barco até o Guardião da Floresta.

## Novidades da 0.5.0 (fase 5: lendas)
- **Iara** (à noite, perto do rio; chefe, pode matar): o canto puxa você para a água e deixa tonto. O **Tampão de
  Cera** (2 favos de mel) protege. Vencida, solta a Escama da Iara.
- **Boto Encantado** (em 1 de cada 4 noites, se você estiver perto da comunidade): um moço de branco aparece para a
  festa. Converse: **tirar o chapéu** revela o boto (você ganha o Chapéu do Boto, que deixa mais rápido à noite);
  **dançar** dá velocidade e regeneração. Matar o moço sobe 25 de ira. Ao amanhecer, ele pula no rio.
- **Saci** (de dia, na selva, num redemoinho): rouba até 3 itens da mochila (nunca da barra) e foge. Com a **Garrafa do
  Saci** (garrafa, graveto e linha) bem perto dele, você o prende e recebe tudo de volta. O **Saci na Garrafa** realiza
  um pedido: zera a ira da floresta e cura. Se ele sumir sozinho, larga o que pegou onde estava.
- **Cobra Grande** (à noite, de barco no rio; chefe, pode matar): gigante, deixa lento e pode virar o barco. Solta
  escamas.
- **Amuleto do Rio** (2 escamas da Cobra Grande, escama da Iara e linha): na água, você respira e enxerga.
- **8 missões novas** no Diário.

## Novidades da 0.4.0 (fase 4: ribeirinhos)
- **Comunidade ribeirinha**: uma por mundo, montada na beira d'água mais perto da chegada (mundos antigos ganham a
  comunidade perto de onde você está ao entrar). Três casas de palafita com telhado de palha, passarela, trapiche,
  escada de andaime de bambu e a casa de farinha no chão. As coordenadas ficam no fim do Diário.
- **Pescadores e farinheira** com tela de troca: compram peixe, camarão, mandioca, açaí e castanha por esmeralda;
  vendem matapi, arpão, barco, motor rabeta, jambu, farinha, tucupi, tacacá, beiju, oferenda e o Forno de Farinha.
- **Forno de Farinha** (cobre, tijolos e fornalha): toque com mandioca (até 8) e com carvão ou lenha. Torra uma a cada
  5 s: 2 farinhas por mandioca e às vezes goma.
- **Comidas**: jambu (do mato; a boca formiga), goma, beiju (goma assada), tucupi (2 mandiocas + tigela) e tacacá
  (tucupi + camarão assado + jambu + goma), a comida mais forte da floresta.
- **Motor Rabeta** (ferro, redstone e graveto, ou do pescador): com ele na mão, num barco, o barco anda sozinho para
  onde você olha. Gasta 1 de durabilidade por segundo (600 no total).
- **8 missões novas** no Diário.

## Novidades da 0.3.0 (fase 3: a ira da floresta e o Curupira)
- **Ira da floresta** (0 a 100, aparece no Diário e na tela quando muda). Sobe 1 por tronco derrubado na selva,
  10 por bicho protegido morto (onça, preguiça, macaco, boto, sucuri, poraquê) e 15 por filhote. Desce 3 por muda de
  selva plantada, 30 por oferenda e 1 por minuto sozinha.
- **A mata reage** (na selva, à noite): a partir de 25, assobios; de 50, frutos pela metade e onças e sucuris rondando;
  de 75, o **Curupira** vem atrás de você.
- **Curupira** (chefe, pode matar): rápido, aparece atrás de quem foge, cega por instantes e deixa lento. Vencido, a ira
  cai para 40 e ele solta a **Mecha de Fogo**. De dia, com a mata calma, ele vai embora.
- **Oferenda à Mata** (farinha + 2 açaís + guaraná + castanha): use para baixar 30 de ira.
- **Apito de Taquara** (2 bambus): à noite na selva, chama o Curupira para o desafio.
- **Amuleto da Mata** (mecha de fogo + castanha + linha + pena de arara): no inventário, a ira sobe só pela metade.
- **6 missões novas** no Diário.

## Novidades da 0.2.0 (fase 2: bichos)
- **10 bichos** que nascem na selva e nos rios quentes: arara-vermelha (voa), capivara (anda em bando, cruza com cana
  ou melancia), onça-pintada (caça capivara e macaco; à noite ataca quem chega perto), preguiça (bem devagar, sobe em
  árvore), macaco-prego (sobe em árvore, cruza com açaí), boto-cor-de-rosa, piranha (ataca quem está na água),
  pirarucu (gigante), poraquê (choque que deixa lento) e sucuri (anda e nada, aperta e deixa lento).
- **Comida:** carne de capivara, piranha, pirarucu e camarão, crus e assados (forno, defumador ou fogueira). Cru dá
  fome. Pirarucu assado é a comida mais forte do jogo.
- **Arpão** (ferro + graveto + pena de arara): peixe pego com ele solta o dobro.
- **Matapi** (bambu + linha): armadilha colocada dentro da água; a cada 30 s pode pegar camarão, piranha ou, raramente,
  pirarucu (guarda até 4). Toque para esvaziar.
- **10 missões novas** no Diário, incluindo "avistar" bichos.
- Os bichos estão com modelo e textura provisórios (cores lisas). O pedido de arte está em `docs/artes-fase2/`.
- Nome do add-on: **Amazônia: Lendas e Sobrevivência**.

## Novidades da 0.1.0 (fase 1, começo)
- **Chegada de barco:** no primeiro login a tela escurece ("Subindo o rio...") e o jogo procura uma selva perto
  (até ~3.000 blocos). Você desce lá com o Diário, um facão, uma canoa de selva, farinha e pão.
- **Diário da Expedição:** 8 missões em ordem, com recompensa (açaí, mandioca, farinha, açaí com farinha, castanha,
  guaraná e replantar a floresta).
- **Comidas da floresta:** açaí, castanha-do-pará e guaraná caem das folhas de selva; mandioca sai do mato e das
  samambaias (o facão dobra a chance). Mandioca crua faz mal; no forno ou na fogueira vira farinha.
  Açaí com farinha = tigela + 3 açaís + farinha.
- **Facão:** 2 lingotes de ferro + graveto. Corta mato, bambu e cipó muito rápido.
- Os ícones ainda são emprestados do Minecraft; o pedido das artes está em `docs/artes-fase1/LEIAME.md`.
