# Relatório de bugs (1.63.3 → 1.64.0)

Cada linha é um erro confirmado antes de corrigir. **Onde** é o arquivo e a linha na versão auditada (`maquinas/`, `util/` e parecidos ficam em `scripts/`).

**Verificação:** *teste `nome`* = conferido no servidor oficial do Minecraft (26.30.5 e 26.71.1), com um jogador simulado; *leitura* = conferido lendo o código, sem teste automático; **testar no jogo** = só o jogo confirma (tela, toque, voo).

> Em construção: os PF-001 a PF-057 (fases 1 a 4) estão em `docs/PROGRESSO.md` e entram aqui na entrega.

## Fase 5: máquinas, energia e armazenamento

| ID | Gravidade | Onde (1.63.3) | O que acontecia e por quê | Correção | Verificação |
|---|---|---|---|---|---|
| PF-058 | **crítica** | `maquinas/enderio9.ts:134` | O Frasco de Alma vazio apagava baú grande, mochila, mesa do Tinkers ou robô com tudo dentro: aceitava qualquer entidade com vida | Recusa o que não é bicho, o que tem itens dentro e os chefes | leitura |
| PF-059 | **crítica** | `maquinas/enderio9.ts:470` | Baú de Vácuo sumia com o que não coube: lia a posição do item depois de apagá-lo | Guarda a posição antes | leitura |
| PF-060 | **crítica** | `maquinas/powah.ts:214` | O Orbe Energizador engolia qualquer item e devolvia outro, novo e vazio | Só aceita ingrediente de receita e guarda o item inteiro | teste `powah`; leitura |
| PF-061 | **crítica** | `maquinas/powah.ts:553` | Quebrar o Orbe perdia os itens de dentro ou o resultado | Solta tudo ao quebrar | leitura |
| PF-062 | **crítica** | `maquinas/enderio9.ts:418` | Quebrar o Obelisco de XP apagava todo o XP guardado | O XP vai no item | teste `quebra_guarda` |
| PF-063 | **crítica** | `maquinas/condutos.ts:87`, `mekanism_utilidades.ts:556` | Conduto de Itens em baú duplo sumia com 4 itens por segundo: as duas metades são o mesmo inventário | Tira da origem antes de entregar, e a outra metade não vale como destino | teste `bau_duplo` |
| PF-064 | **crítica** | `armazenamento/autocraft.ts:57` | "Fabricar" do Terminal com ×4, ×16 ou ×64 perdia o resultado | Entrega em pilhas do tamanho certo, e só gasta quando tudo fecha | teste `autofab` |
| PF-065 | **crítica** | `blocos/terminal.ts:185` | "Guardar a mochila" usava a lista lida antes do menu: duplicava ou apagava itens | Relê tudo na hora de guardar | leitura |
| PF-066 | **crítica** | `util/itens.ts:11` | Virar a página do baú grande, pôr a mochila no chão ou guardar em gaveta perdia o conteúdo de bolsa, poção, estandarte, livro e outros | Mesma correção do PF-037 (o item vai inteiro para o cofre do mundo) | testes `guardar_igual` e `guardar_grande` |
| PF-067 | **crítica** | `utilidades/baus_grandes.ts:63`, `mochila.ts:53` | Baú grande ou mochila com itens pesados passava do limite de texto do jogo | Texto salvo em pedaços (ver PF-038) | teste `guardar_grande` |
| PF-068 | **crítica** | `util/explosao.ts`, 10 arquivos | Máquina ou ferramenta de área que tirava gaveta, barril, Drive ME, Montador ou baú grande deixava o conteúdo preso na posição | O próprio bloco avisa quando some, de qualquer jeito | testes `quebra_guarda` e `quebra_jeitos` |
| PF-069 | **crítica** | `maquinas/mekanism_equipamentos.ts:339` | A Caixa de Papelão apagava o bloco com tudo dentro (nunca funcionou) | Refeita: guarda o bloco inteiro; aceita só bloco do jogo, e avisa quando não serve | teste `caixa_papelao` |
| PF-070 | **crítica** | `maquinas/mekanism_robit.ts:183` | O Robit que morria sumia para sempre, por um erro escondido | Cai como item, com a energia que tinha | teste `robit_regras` |
| PF-071 | **crítica** | `maquinas/mekanism_multiblocos.ts:660` | As Pás da Turbina sumiam quando o Rotor era quebrado | Caem junto | teste `mb_regras` |
| PF-072 | **crítica** | `maquinas/mekanism_utilidades.ts:474` | O Entrelaçador Quântico devolvia bolsa e caixa de shulker vazias, e poção virava água | Só passa item comum; o resto fica no baú | teste `mkl_qe`; leitura |
| PF-073 | **crítica** | `maquinas/mekanism_quimica.ts:53` | Quebrar máquina química perdia os cilindros, os baldes e os tanques dela | Tudo vai no item | teste `quebra_guarda` |
| PF-074 | **crítica** | `maquinas/mekanism_multiblocos.ts:475` | Aumentar ou diminuir um tanque, matriz ou reator do Mekanism apagava tudo o que havia dentro | O conteúdo passa para a estrutura nova, até onde cabe | teste `mb_regras` |
| PF-075 | **crítica** | `maquinas/mekanism_qio.ts:214` | O Exportador da QIO destruía 48 de cada 64 pérolas (itens que empilham menos de 64) | Entrega em pilhas certas, só o que cabe | teste `qio_pilhas` |
| PF-076 | **crítica** | `maquinas/mekanism_qio.ts:86` | A QIO apagava o que há dentro de caixa de shulker e bolsa | Só guarda item comum; o resto fica no baú | teste `qio_pilhas` |
| PF-077 | **crítica** | `maquinas/mekanism_robit.ts:166` | O Robit cheio sumia com o que não coube | O resto fica no chão | teste `robit_regras` |
| PF-078 | **crítica** | `maquinas/reator.ts:308` | Quebrar o Controlador do Reator apagava o combustível e a cianita | Caem em lingotes | teste `mb_regras` |
| PF-079 | **crítica** | `maquinas/mekanism_qio.ts:273` | Tirar um disco da Matriz com a mochila cheia perdia o disco com tudo | Cai no chão | teste `mkp_qio`; leitura |
| PF-080 | **crítica** | `maquinas/mekanism_equipamentos.ts:547` | Encher o Tanque de Mergulho duplicava o tanque ou apagava o peitoral vestido | Enche o tanque onde ele estiver | teste `mergulho` |
| PF-081 | alta | `tools/gerar-harvestcraft.mjs`, `scripts/harvest/gerado.ts` | 86 das 98 plantações do HarvestCraft não cresciam nem davam colheita: a lista do código só tinha as 12 da primeira versão | A lista agora sai dos próprios blocos, e o validador acusa plantação fora dela | teste `colheita_hc` (as 98) |
| PF-082 | alta | `BP/blocks/meteorito.json` | A Rocha de Meteorito posta no chão dava o saque de novo a cada quebra: ferro e diamante sem fim | Só a rocha que cai do céu tem o saque (estado novo `cl:caido`) | teste `colheita_hc` |
| PF-083 | alta | `util/explosao.ts` | Com Toque Suave, bloco que guarda conteúdo saía duas vezes: uma cheia e uma vazia | A cópia vazia do jogo é retirada | teste `quebra_jeitos` |
| PF-084 | alta | `tinkers/armas.ts`, `tinkers/tracos.ts`, `utilidades/artefatos.ts`, `quark.ts`, `xu2.ts`, `mekanism_equipamentos.ts` | Dano a mais no mesmo golpe se perdia: modificadores do Tinkers, artefatos, flechas e módulos quase não tinham efeito, porque o jogo ignora o segundo dano em 10 ticks | O extra entra no próprio golpe (`util/dano.ts`) | testes `tc_durabilidade` (Afiado V: 6 → 11) e `meka_modulos` |
| PF-085 | alta | `maquinas/mekanism_multiblocos.ts`, `f69.mjs` | As paredes de tanques e reatores do Mekanism não avisavam quando uma máquina as tirava: a estrutura seguia montada com um buraco, e o Rotor perdia as pás | As 41 peças ganharam componente; pistão também não as empurra; o build confere | teste `mb_regras` |
| PF-086 | alta | `BP/blocks/celula_powah_*.json`, `energia_extra.ts:54` | As 7 Células de Energia do Powah saíam em dobro ao quebrar: o jogo soltava uma e o script outra | Só o script solta, com a carga | testes `quebra_jeitos` e `quebra_guarda`; o build confere |
| PF-087 | alta | `maquinas/energia_extra.ts:160` | Explosão duplicava qualquer célula de energia: dois tratadores para a mesma quebra | Ficou um só | teste `explosao` |
| PF-088 | alta | `maquinas/powah.ts:444` | Reator do Powah deixava os dados no lugar: uraninita sem fim e reator de 1 bloco | Limpa tudo ao desmontar | teste `powah_reator` |
| PF-089 | alta | `maquinas/powah.ts:394` | Trocar o canal da Célula Ender com células dentro criava capacidade fantasma e apagava energia de outro canal | A capacidade muda de canal com o bloco | teste `powah` |
| PF-090 | alta | `maquinas/enderio9.ts`, `thermal.ts`, `thermal11.ts` | Tanque, dreno, crisol, motores e geradores perdiam o conteúdo ao quebrar, e a máquina nova no lugar o herdava | O conteúdo vai no item, como nos mods | teste `quebra_guarda` (todos os blocos, dois jeitos de quebrar e pôr de novo) |
| PF-091 | alta | `maquinas/powah.ts:610` | As três conversões do Powah (Zumbi, Enderman, Endermite) nunca aconteciam: o evento escolhido não existe para esses monstros | Vale tocar ou bater com o item | leitura; **testar no jogo** |
| PF-092 | alta | `blocos/terminal.ts:41` | O Terminal contava baú duplo em dobro, e "Fabricar" criava itens do nada | Cada inventário conta uma vez (`util/bau_duplo.ts`) | testes `bau_duplo` e `autofab`; leitura |
| PF-093 | alta | `utilidades/baus_grandes.ts:240` | Barril e Baú Pessoal abriam para qualquer jogador | Só o dono abre | leitura; **testar com 2 jogadores** |
| PF-094 | alta | `armazenamento/autocraft.ts:78` | Fabricação em cadeia contava o mesmo material duas vezes | O plano desconta o que cada etapa usa | teste `autofab` |
| PF-095 | alta | `utilidades/gavetas.ts:284` | Tirar melhoria da gaveta com o inventário cheio perdia a melhoria | Cai no chão | leitura |
| PF-096 | alta | todos os blocos | O pistão empurrava máquina, gaveta ou tanque, e o conteúdo ficava para trás, preso na posição antiga | Bloco que guarda algo não sai do lugar, e planta quebra, como no jogo original (`tools/gerar-pistao.mjs`) | teste `quebra_jeitos`; o build confere |
| PF-097 | alta | `util/inventario.ts:96` | 3 garrafas de vidro na mão viravam 1 garrafa de água no Condensador | Entrega uma por uma | teste `sobrevivencia` |
| PF-098 | alta | `BP/blocks/barril_residuos_radioativos.json` | O Barril de Resíduos Radioativos saía em dobro ao quebrar | Só o script solta | teste `quimica_regras` |
| PF-099 | alta | `util/maquina.ts:82`, `util/rede.ts:64` | Máquina que gasta muito refazia a busca na rede para cada 1 E e travava o jogo por instantes | A rede fica em memória e o gasto é um pedido só | testes `energia_regras` e `cabos` |
| PF-100 | alta | `maquinas/mekanism_equipamentos.ts:66` | Os módulos Fortuna, Toque Suave e Passos Gelados da Meka-Tool nunca funcionaram: o encantamento era pedido de um jeito que o jogo recusa | Aplicados de verdade, também nas ferramentas já feitas | teste `meka_modulos` |
| PF-101 | média | `maquinas/mfr.ts`, `utilidades/quark4.ts` | Máquina ou Colher de Pedreiro que põe blocos esvaziava bloco cheio (gaveta, tanque, caixa de shulker) | Só põe item comum | leitura |
| PF-102 | média | `maquinas/powah.ts:50`, `enderio.ts:90`, `enderio9.ts:237` | Geradores queimavam o combustível com a rede cheia | Só gastam se couber energia | teste `powah`; leitura |
| PF-103 | média | `maquinas/powah.ts:72` | Furnator e Magmator de nível alto geravam menos do que prometem: só entrava 1 item por ciclo | Entram quantos o ciclo pede | leitura |
| PF-104 | média | `maquinas/powah.ts:280` | Funil de Energia e Transmissor paravam na primeira bateria cheia | Passam para a próxima | leitura |
| PF-105 | média | `maquinas/enderio.ts:55` | O Triturador SAG destruía o Minério de Estanho Lunar: faltava a saída principal | Dá Estanho Bruto, como os outros minérios | teste `moinho` |
| PF-106 | média | `maquinas/enderio9.ts:148` | O Vinculador de Almas cobrava por uma receita que não faz nada | Receita recusada e fora do Catálogo | leitura |
| PF-107 | média | `maquinas/enderio9.ts:788` | O Eletroímã ligado parava de puxar ao reabrir o mundo | O estado é lido do item | leitura |
| PF-108 | média | `maquinas/enderio.ts:137` | A Âncora de Viagem apagava o destino que estava longe demais para estar carregado | Só apaga se o lugar está carregado e a âncora não está lá | leitura |
| PF-109 | média | `maquinas/powah.ts:258` | Funil e Transmissor refaziam a busca na rede para cada 1 E | Um pedido só por ciclo | leitura |
| PF-110 | média | `maquinas/espacos.ts:303` | O ícone de estado da tela da máquina podia apagar um item | O ícone nunca ocupa espaço com item | teste `maquina_espacos` |
| PF-111 | média | `armazenamento/autocraft.ts:162` | Montador Molecular: apagar um padrão com a lista velha duplicava ou sumia com padrões | Relê a lista antes | leitura |
| PF-112 | média | `armazenamento/autocraft.ts:82` | Fabricação em cadeia falhava na primeira vez | Plano feito antes, com tudo na memória | teste `autofab` |
| PF-113 | média | `armazenamento/autocraft.ts:88` | "Fabricar" sem energia bastante gastava a que havia e não fazia nada | Tudo ou nada | testes `autofab` e `energia_regras` |
| PF-114 | média | `armazenamento/jabba.ts:77` | Barril JABBA: tocar duas vezes para guardar tudo não funcionava | O segundo toque guarda todos os iguais | leitura; **testar no jogo** |
| PF-115 | média | `utilidades/gavetas.ts:331` | Controlador com melhoria de Vazio apagava o que cabia em outra gaveta | O Vazio só come o que não cabe em nenhuma | leitura |
| PF-116 | média | `armazenamento/autocraft.ts` | 8 receitas que devolvem baldes não devolviam no "Fabricar" | Os baldes voltam | teste `autofab` |
| PF-117 | média | `maquinas/mekanism_utilidades.ts:322` | O Minerador Digital dava por olhadas as posições longe demais e "terminava" sem minerar | Espera o lugar carregar | teste `mkl_minerador`; leitura |
| PF-118 | média | `maquinas/mekanism_multiblocos.ts:652` | Não dava para pôr cano, cabo ou aquecedor tocando na estrutura: o toque abria o painel | Com bloco na mão, o toque põe o bloco | leitura; **testar no jogo** |
| PF-119 | média | `maquinas/mekanism_multiblocos.ts:591` | A Matriz de Indução guardava sem limite | Respeita a capacidade e o limite de entrada | teste `mkm_inducao` |
| PF-120 | média | `maquinas/mekanism_extra.ts:48` | Biogerador, Gerador a Gás e a Calor queimavam com a rede cheia | Esperam haver espaço | teste `mekanism`; leitura |
| PF-121 | média | `maquinas/mekanism_quimica.ts:68` | O Infusor e a Câmara de Reação devolviam cilindros cheios sem usar | O que serve de entrada e de saída é contado à parte | teste `quimica_regras` |
| PF-122 | média | `maquinas/mekanism.ts:203` | O Catálogo dizia que Água Pesada dá Hidrogênio (dá Deutério) | Corrigido no Catálogo | leitura |
| PF-123 | média | `maquinas/mekanism_utilidades.ts:460` | Sair do mundo perdia o que passou por último no Entrelaçador e nos multiblocos | Grava também ao fechar o mundo | sonda no servidor; leitura |
| PF-124 | média | `maquinas/reator.ts:174` | Reator e Turbina com 2 ou mais Tomadas perdiam de 25% a 33% da energia | O que não coube numa vai para a outra | testes `refinaria` e `turbina`; leitura |
| PF-125 | média | `maquinas/turbina.ts:90` | Turbina desmontada continuava gerando | Confere a estrutura e para | teste `turbina`; leitura |
| PF-126 | média | `maquinas/mekanism_radiacao.ts:43` | A dose de radiação não zerava ao morrer | Zera | leitura |
| PF-127 | média | `maquinas/mekanism_equipamentos.ts:518` | O Teletransporte da Meka-Tool punha o jogador dentro da parede | Exige dois blocos livres | leitura; **testar no jogo** |
| PF-128 | média | `maquinas/mekanism_equipamentos.ts:454` | A Modulação Gravitacional pairava sem gastar energia | Gasta, e sem energia não paira | leitura; **testar no jogo** |
| PF-129 | média | `maquinas/mekanism_qio.ts:60` | A QIO só gravava 1 s depois: fechar o mundo perdia ou duplicava itens | Grava também ao fechar o mundo | sonda no servidor; leitura |
| PF-130 | média | `maquinas/reator.ts:97`, `turbina.ts:96` | Reator ou Turbina na borda de um chunk queimava à toa com metade descarregada | Espera a estrutura toda carregar | leitura |
| PF-131 | baixa | `maquinas/mekanism_additions.ts` | O balão prendia em baú grande, mochila e mesa (são entidades) | Só em criatura | leitura; **testar no jogo** |
| PF-132 | baixa | `maquinas/powah.ts:181` | As Hastes cobravam o segundo inteiro na última parcela | Cobram só o que falta | leitura |
| PF-133 | baixa | `maquinas/enderio9.ts:337` | O Funil de Impulso pagava antes de saber se cabia | Confere antes | leitura |
| PF-134 | baixa | `maquinas/enderio9.ts:300` | O Gerador Energizado zerava a energia juntada sem criar ninguém | Só zera se criou | leitura |
| PF-135 | baixa | `blocos/energia.ts:75` | Gerador quase cheio engolia um Bloco de Carvão e aproveitava 3 de 15 | Só aceita se couber inteiro | leitura |
| PF-136 | baixa | `maquinas/enderio9.ts:363` | Os carregadores cobravam o ciclo cheio na última carga | Cobram só o que entra | leitura |
| PF-137 | baixa | `maquinas/enderio9.ts:259` | Motor de Almas: trocar a alma perdia a antiga | Devolve o frasco com a alma antiga | leitura |
| PF-138 | baixa | `maquinas/thermal11.ts:101` | Insolador e Pirolisador apagavam o progresso já pago se a saída enchesse | Esperam a saída esvaziar | leitura |
| PF-139 | baixa | `maquinas/energia_extra.ts:104` | Tesseract com dois jogadores no menu ficava em duas frequências | Relê a frequência depois do menu | leitura |
| PF-140 | baixa | `maquinas/powah.ts:502`, `util/rede.ts:82` | Números errados na tela do Reator, da rede e do custo por operação | Contas corrigidas | teste `energia_regras` (rede) |
| PF-141 | baixa | `armazenamento/ae.ts:187` | Célula de Água cheia gastava a água à toa | Confere antes | teste `ae2` |
| PF-142 | baixa | `maquinas/mekanism_utilidades.ts:441` | Menu aberto de um bloco já quebrado criava um Teletransportador fantasma | Confere o bloco depois do menu | leitura |
| PF-143 | baixa | `maquinas/mekanism_nuclear.ts:175` | Estabilizador Dimensional novo dizia "ligado" sem carregar a área | Estado limpo ao quebrar | leitura |
| PF-144 | baixa | `maquinas/mekanism_utilidades.ts:197` | A Bomba com Filtro gastava energia sem produzir | Confere antes | teste `mkl_bomba`; leitura |
| PF-145 | baixa | `maquinas/mekanism_quimica.ts:162` | O Condensentrador gastava energia em "salmoura para salmoura" | Receita sem efeito fora | leitura |
| PF-146 | baixa | `maquinas/mekanism_quimica.ts:200` | O Liquidificador Nutricional não devolvia a tigela nem a garrafa | Devolve | leitura |
| PF-147 | baixa | `maquinas/mekanism_multiblocos.ts:678` | O segundo Hohlraum era gasto à toa | Não é mais | leitura |
| PF-148 | baixa | `maquinas/mekanism_upgrades.ts:48` | Um teto de 64 operações cortava as fábricas mais rápidas | Teto certo | teste `mku`; leitura |
| PF-149 | baixa | `maquinas/mekanism_utilidades.ts:73` | Cano ligado a duas válvulas do mesmo tanque levava o líquido para ele mesmo | O próprio tanque não vale como destino | teste `mb_regras` |
| PF-150 | baixa | `maquinas/mekanism_utilidades.ts:430` | Outro jogador tirava o aparelho da rede privada do dono só de confirmar o menu | Só o dono muda | leitura; **testar com 2 jogadores** |
| PF-151 | baixa | `maquinas/mekanism_equipamentos.ts:126` | Trocar a ferramenta com o menu da Estação aberto dava módulo de graça | Confere o item de novo | teste `mkp_meka`; leitura |
| PF-152 | baixa | `maquinas/mekanism_robit.ts:143` | Na Lua o Robit não gastava, não carregava e não pegava itens | Vale em todas as dimensões | leitura |
| PF-153 | baixa | `maquinas/mekanism_equipamentos.ts:539` | Cilindro no primeiro espaço da barra não era achado | Corrigido | leitura |
| PF-154 | baixa | `maquinas/mekanism_nuclear.ts:77`, `mekanism.ts:72` | O Aquecedor a Lenha comia o balde da lava, e o Evaporador a tigela | Devolvem | teste `mkm_maquinas`; leitura |
| PF-155 | baixa | `maquinas/sync.ts:70` | Dois jogadores no Armazém de Corpos deixavam dois corpos no mesmo lugar, e o menu aberto duplicava o inventário | Tudo é conferido de novo depois do menu | teste `guardar_corpo`; leitura |
| PF-156 | baixa | `maquinas/mekanism_qio.ts:280` | A QIO privada abria para qualquer jogador | Só o dono abre | leitura; **testar com 2 jogadores** |
| PF-157 | baixa | `maquinas/reator.ts:283` | Catálogo e avisos do Reator não mostravam 2 receitas e 10 moderadores | Registrados e textos corrigidos | leitura |
| PF-158 | baixa | `maquinas/reator.ts:46`, `turbina.ts:33` | Dois controladores na mesma caixa rendiam em dobro | Recusa mais de um, com aviso | leitura |
| PF-159 | baixa | `maquinas/mekanism_nuclear.ts`, `mekanism_equipamentos.ts:47` | A Dissipação de Laser se instalava e não fazia nada; Tosquia, Servo e Cor também, sem aviso | A Dissipação funciona, com os números do mod; a Estação avisa que as outras três não têm efeito no Bedrock | leitura; **testar no jogo** |
| PF-160 | baixa | `maquinas/mekanism_equipamentos.ts:409`, `turbina.ts:82`, `reator.ts:137` | Miudezas: carga parcial não passava, turbina sem Tomada não avisava, reator com barras em 100% gastava água | Corrigidas | leitura |
