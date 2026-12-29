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

## Fase 5: bancada, Tinkers, PneumaticCraft, Create, Farmer's Delight e outras máquinas

| ID | Gravidade | Onde (1.63.3) | O que acontecia e por quê | Correção | Verificação |
|---|---|---|---|---|---|
| PF-161 | **crítica** | receitas de bancada (95) | Usar na bancada um bloco CHEIO (baú grande, caixa, gaveta, tanque, célula de energia) apagava o que ele levava: a receita casa só pelo tipo, e o item novo nascia vazio | Ao subir de nível o conteúdo passa para o novo, como no Mekanism; se vira outra coisa, a receita é desfeita e um aviso pede para esvaziar. No Fabricador movido a redstone não há como | teste `bancada_cheia`; **testar no jogo** |
| PF-162 | **crítica** | `armazenamento/jabba.ts`, `utilidades/xu2.ts`, `maquinas/enderio9.ts` | Na bancada, o Carrinho com um baú, o Laço com um bicho e o Gerador Quebrado com alma também perdiam o que levavam (e o jetpack e a bateria, a carga) | Carrinho, alma e carga passam para o item novo; o Laço com bicho não vira ingrediente | teste `bancada_cheia`; **testar no jogo** |
| PF-163 | **crítica** | `tinkers/mesas.ts:142`, `tinkers/ferramenta.ts:122` | Montar certas ferramentas de Cacto ou Obsidiana gastava as peças e não dava nada: o item não existe | A bancada só oferece o que existe | leitura |
| PF-164 | **crítica** | `tinkers/fundicao.ts:440` | Molde com metal que não tem aquela peça gastava o metal e apagava o molde (27 combinações) | A torneira só despeja o que existe | teste `fundicao_regras` |
| PF-165 | **crítica** | `tinkers/tracos.ts:206`, `tinkers/ferramenta.ts:383` | Autofundir, Magnético e parecidos mexiam em todo item perto do bloco quebrado: fundiam ou levavam o que já estava no chão | Só valem para o que acabou de cair daquele bloco | teste `tc_area` |
| PF-166 | **crítica** | `tinkers/extras_tc.ts:212` | A Mochila de Porco apagava o Robit com o inventário e devolvia um animal "novo": sem dono, sela, baú, cor ou vida | Guarda o animal inteiro e recusa o Robit | teste `porco` |
| PF-167 | **crítica** | `tinkers/fundicao.ts:678` | Quebrar Fusor, Ligador, Aquecedor ou Controlador apagava o metal, os itens e o combustível, ou os deixava para o próximo bloco no lugar | Sai em itens o que dá; o Tanque leva a lava nele | teste `fundicao_regras` |
| PF-168 | **crítica** | `tinkers/ferramenta.ts:117` | Ferramenta quebrada ficava a 1 ponto de sumir de vez no próximo golpe | A barra nunca chega ao fim; as antigas são consertadas ao carregar | teste `tc_durabilidade` |
| PF-169 | **crítica** | `tinkers/ferramenta.ts:261` | A Marreta quebrava o Baú do Tesouro da Lua: sem o Núcleo de Salto não há como zerar | Uma lista só do que ninguém quebra (`INTOCAVEIS`) | teste `tc_area` |
| PF-170 | **crítica** | `maquinas/pneumatic.ts:278` | A Interface da Câmara de Pressão apagava o que não cabia no baú: lia a posição depois de apagar o item | O que não cabe fica na câmara | teste `ar_regras` |
| PF-171 | **crítica** | `maquinas/mfr.ts:175` | Colheitadeira sem energia no meio da passada perdia o que já tinha colhido | Entrega e para | leitura |
| PF-172 | **crítica** | `maquinas/create.ts:235` | Lavar 64 Ferros Triturados dava 64 pepitas em vez de 576 | Solta quantas pilhas precisar | teste `create_regras` |
| PF-173 | **crítica** | `maquinas/immersive.ts:308` | Quebrar o Moinho de Vento apagava as velas de lona | Voltam com ele | leitura |
| PF-174 | **crítica** | `maquinas/farmers.ts:110` | A Panela aceitava ferramenta encantada, mochila ou livro e devolvia um novo, de fábrica | Só entra ingrediente | teste `cozinha_regras` |
| PF-175 | **crítica** | `maquinas/farmers.ts`, `maquinas/farmers_novo.ts:109` | Quebrar Cesto, Panela, Fogão ou Tábua não soltava nada do que tinham | Soltam tudo | teste `cozinha_regras` |
| PF-176 | **crítica** | `maquinas/pneumatic.ts:286` | A Interface despejava o baú inteiro na câmara sem pressão, e em 5 minutos o jogo apagava tudo | Só põe o que a pressão de agora transforma, aos poucos | teste `ar_regras` |
| PF-177 | **crítica** | `maquinas/buildcraft.ts:187` | A Pedreira quebrava baú e caixa de shulker: o conteúdo caía no buraco ou sumia | Contorna o que tem inventário | leitura |
| PF-178 | alta | `tinkers/ferramenta.ts:262` | Arenito contava como terra: a Marreta pulava quase tudo no deserto | Usa as etiquetas de ferramenta do jogo | teste `tc_area` |
| PF-179 | alta | `tinkers/ferramenta.ts:396`, `tinkers/tracos.ts:294` | Colher com Foice ou área perdia a colheita das plantas do add-on, o saque do meteorito e o dos geradores | A quebra por script avisa os mesmos sistemas que a do jogador | testes `tc_area` e `colheita_hc` |
| PF-180 | alta | `tinkers/ferramenta.ts:381` | Autofundir com Magnético não fundia: o ímã levava antes | Funde e depois puxa | leitura |
| PF-181 | alta | `maquinas/farmers.ts:115` | Pôr e tirar um balde da Panela dava um balde a mais por volta | O vazio só volta com o prato pronto | teste `cozinha_regras` |
| PF-182 | alta | `maquinas/pneumatic.ts:157`, `maquinas/fora_tela.ts` | Não dava para desligar o compressor de ar: a janela de espaços cobria o toque, e o tubo explodia | Os três compressores ligam e desligam com a mão vazia, como diz o aviso | teste `ar_regras`; **testar no jogo** |
| PF-183 | alta | `maquinas/immersive.ts:51` | Forno de Coque e Alto-Forno na divisa de dois chunks se desmontavam quando o jogador se afastava | Pedaço não carregado não conta como falta de tijolo | leitura |
| PF-184 | média | `galacticraft/maquinas.ts`, `utilidades/cctweaked.ts` | Compressor, Coletor, Distribuidor, Carregador de Combustível e Alto-falante deixavam no lugar o carvão aceso, o oxigênio, o combustível ou a nota: a próxima máquina posta ali nascia com eles | O que não vai no item sai com o bloco; o validador acusa dado novo que ninguém apaga | teste `restos_bloco` (os 250 blocos que gravam algo) |
| PF-185 | média | `maquinas/buildcraft8.ts:246` | O Enchedor no modo Limpar apagava a caixa de shulker com tudo dentro | Contorna o que tem inventário, como a Pedreira | leitura |
| PF-186 | média | `tinkers/mesas.ts:326`, `config.ts:580` | Sorte II e III e Expandido II eram impossíveis: cada nível cobrava 1 dos espaços de habilidade, e só existe 1 | Só o primeiro nível cobra, como no mod | leitura |
| PF-187 | média | `tinkers/mesas.ts:142` | Ferramenta que pede duas peças iguais saía com uma | Conta as iguais | leitura |
| PF-188 | média | `tinkers/ferramenta.ts:410` | Arma quebrada batia com todos os bônus | Quebrada, não dá bônus | teste `tc_durabilidade` |
| PF-189 | média | `tinkers/ferramenta.ts:266` | Expandido não funcionava na Pá, no Machado e na Foice | Cada ferramenta usa a etiqueta dela | leitura |
| PF-190 | média | `tinkers/tracos.ts:106` | Golpeada e Ruína dos Artrópodes ignoravam os monstros do add-on | A família do bicho também conta | leitura; **testar no jogo** |
| PF-191 | média | `tinkers/tracos.ts` | Oito traços apareciam na ferramenta e não faziam nada | A ferramenta mostra "(sem efeito no Bedrock)" ao lado deles | leitura |
| PF-192 | média | `tinkers/fundicao.ts:558` | Bloco de Slime travava o Fusor para sempre | Não entra, e o que estava preso sai | teste `fundicao_regras` |
| PF-193 | média | `tinkers/fundicao.ts:515` | No Fusor e no Ligador só saía o primeiro metal: a liga ficava presa atrás da sobra | Sai o metal que a mesa aceita | teste `fundicao_regras` |
| PF-194 | média | `tinkers/mesas.ts:29`, `tinkers/fundicao.ts:67`, `tinkers/extras_tc.ts:25` | Nomes crus nos menus ("item.minecraft:redstone.name") | Usam o nome do jogo | leitura; **testar no jogo** |
| PF-195 | média | `tinkers/ferramenta.ts:370`, `config.ts:608` | A Sorte só contava minérios que não existem neste mundo | Vale para os minérios do add-on | leitura |
| PF-196 | média | `tinkers/fundicao.ts:257` | Fundição sem lava ou cheia parava sem dizer nada | Avisa, com os textos que já existiam | leitura; **testar no jogo** |
| PF-197 | média | `tinkers/ferramenta.ts:175` | Inquebrável e Remendo da mesa de encantamentos não valiam nas ferramentas | Valem | leitura; **testar no jogo** |
| PF-198 | média | `maquinas/buildcraft8.ts:96` | O Poço de Mineração sem baú apagava o que cavava, e com o baú quase cheio duplicava | Sem baú, sobe para cima dele; só sobe o que não coube | leitura |
| PF-199 | média | `maquinas/pneumatic.ts:106` | Tirar tubos com ar fazia a pressão disparar e o compressor explodir | O ar do tubo sai com ele | teste `ar_regras` |
| PF-200 | média | `maquinas/immersive12.ts:147` | Refinaria e Campânula gastavam energia com a saída cheia | Conferem antes | leitura |
| PF-201 | média | `maquinas/mfr.ts:217` | A Fertilizadora cobrava por cada bloco olhado: horta madura gastava sem parar | Cobra só pela planta que vai crescer | teste `mfr_regras` |
| PF-202 | média | `maquinas/create.ts:141` | Rotação acima de 64 RPM só aumentava o estresse: nenhuma máquina ficava mais rápida | O trabalho acompanha o RPM | teste `create_regras` |
| PF-203 | média | `maquinas/farmers_novo.ts:29` | Torta posta onde outra foi quebrada nascia com as fatias da antiga | As porções saem com o bloco | teste `cozinha_regras` |
| PF-204 | média | `maquinas/farmers_novo.ts:119` | O Cesto enchia com 27 itens soltos, não 27 pilhas | Soma nas pilhas iguais | teste `cozinha_regras` |
| PF-205 | média | `maquinas/buildcraft8.ts:220` | Enchedor posto no lugar de um antigo retomava sozinho a obra antiga e apagava o que foi construído | A obra sai com o bloco | teste `restos_bloco` |
| PF-206 | média | `blocos/plantacao.ts`, `maquinas/farmers_novo.ts`, `utilidades/quark4.ts` | Cesto de Bambu perdia o conteúdo na segunda quebra, o banquete sumia sem dar a sobra e o Cocho perdia a ração com o inventário cheio | Corrigidos | teste `cozinha_regras`; leitura |
| PF-207 | média | `maquinas/decoracao.ts:245`, `maquinas/mekanism_nuclear.ts:125` | No limite de 10 áreas do jogo, o Carregador de Chunks, a Âncora e o Estabilizador diziam "ligado" sem carregar nada | Conferem a resposta do comando e avisam | teste `mfr_regras`; leitura |
| PF-208 | baixa | `tools/gerar-conteudo.mjs`, `tools/gerar-harvestcraft.mjs` | 29 receitas engoliam o balde, a garrafa ou o cilindro | Devolvem o vazio (por isso têm posição fixa na bancada), e o validador acusa receita nova que não devolva | script |
| PF-209 | baixa | `tinkers/fundicao.ts:458` | Peça de material com nome composto (Ouro Rosa…) não dava molde: 208 das 432 | O nome é lido inteiro | teste `fundicao_regras` |
| PF-210 | baixa | `tinkers/extras_tc.ts:54` | A Enciclopédia mostrava só a receita do primeiro nível | Mostra a de cada nível | leitura |
| PF-211 | baixa | `tinkers/ferramenta.ts:105` | A descrição não contava o nível de mineração do Diamante e da Netherita | Conta | leitura |
| PF-212 | baixa | `tinkers/tracos.ts:324` | Brilho punha uma luz ao abrir baú ou porta | Só ao tocar em bloco sem tela | leitura; **testar no jogo** |
| PF-213 | baixa | `tinkers/ferramenta.ts:229` | Ferramenta com Renascer podia sumir do chão ao recarregar o chunk | Ao recarregar, ela renasce na hora, com a idade zerada | leitura |
| PF-214 | baixa | `tinkers/ferramenta.ts:392` | Com 1 ponto de vida a ferramenta quebrava a área inteira | Para quando acaba | teste `tc_durabilidade` |
| PF-215 | baixa | `RP/texts/pt_BR.lang:5071` | O livro ensinava uma liga que pede água, que nenhum item derrete | Texto corrigido | leitura |
| PF-216 | baixa | `tinkers/fundicao.ts:285`, `tinkers/mesas.ts:330` | Modificador com garrafa ou balde não devolvia o vazio | Devolve | leitura |
| PF-217 | baixa | `tinkers/ferramenta.ts:472` | Vinculada à Alma pegava a ferramenta de outro jogador que morresse perto, e sair na tela de morte a perdia | Só a do dono, guardada no mundo até ele renascer | leitura; **testar com 2 jogadores** |
| PF-218 | baixa | `tinkers/ferramenta.ts:289` | O Martelo de Veio não seguia redstone acesa | Compara sem o "aceso" | leitura |
| PF-219 | baixa | `maquinas/pneumatic.ts:269` | A Interface punha e tirava Ferro Comprimido e gelo sem parar | Fica o que ainda serve a uma receita | teste `ar_regras` |
| PF-220 | baixa | `maquinas/pneumatic.ts:94` | Trocar o combustível do Compressor Líquido mudava o rendimento do que restava | Cada um rende o seu | teste `ar_regras` |
| PF-221 | baixa | `maquinas/create.ts:198` | Lavar lã branca dava lã branca sem fim (e a missão contava) | Lavam as 15 cores | teste `create_regras` |
| PF-222 | baixa | `maquinas/farmers.ts:91` | A Panela pedia "tigela ou garrafa" para a Abóbora Recheada, que sai na abóbora | O aviso diz o recipiente certo | leitura |
| PF-223 | baixa | `maquinas/farmers_novo.ts:190` | A Ração não devolvia a tigela e valia em lobo selvagem | Devolve, e só em bicho domado | teste `cozinha_regras`; **testar no jogo** |
| PF-224 | baixa | `maquinas/decoracao.ts:92` | Cinzel com 1 uso convertia até 128 blocos | Para quando acaba | teste `mfr_regras` |
| PF-225 | baixa | `maquinas/buildcraft.ts:148`, `maquinas/buildcraft8.ts:36` | Pedreira e Poço tiravam a marca de terreno pronto no fundo do mundo | Está na lista do que ninguém quebra | leitura |
| PF-226 | baixa | `maquinas/immersive12.ts:204` | A Campânula parava se a primeira semente do baú não tinha o solo dela | Procura o primeiro par que serve | leitura |
| PF-227 | baixa | `maquinas/create.ts:53` | Eixos continuavam girando sem nada que os movesse | A rede vizinha é recalculada | teste `create_regras`; **testar no jogo** |
| PF-228 | baixa | `maquinas/buildcraft8.ts`, `maquinas/immersive12.ts`, `maquinas/create.ts`, `maquinas/decoracao.ts:123` | Doze dados de máquina ficavam no lugar ao quebrar (o Poço novo começava fundo, o óleo sumia) | O óleo e o combustível vão no item; o resto sai | testes `quebra_guarda` e `restos_bloco` |
| PF-229 | baixa | `maquinas/farmers.ts:222` | Faca em trigo verde dava palha sem fim | Só no maduro | teste `cozinha_regras` |
| PF-230 | baixa | `maquinas/farmers_novo.ts:119` | Cesto cheio regravava a lista inteira a cada segundo | Só grava se mudou | leitura |
| PF-231 | baixa | `maquinas/mfr.ts:255` | O Triturador contava a morte de monstro que sobreviveu ao golpe | Conta quem morreu | teste `mfr_regras` |

## Fase 6: veículos, Lua, mobs e mundo

| ID | Gravidade | Onde (1.63.3) | O que acontecia e por quê | Correção | Verificação |
|---|---|---|---|---|---|
| PF-232 | **crítica** | `tools/dados/conteudo/f27.mjs:25`, `galacticraft/base.ts:373` | O Baú do Tesouro quebrava em 30 s com a mão (ou junto com a parede, na Marreta) e não soltava nada: sumia o único Núcleo de Salto e a nave nunca mais ia para casa | O baú é inquebrável, como no Galacticraft, e na Base da história volta fechado enquanto o Núcleo não saiu (conserta os mundos já afetados) | teste `base_regras` |
| PF-233 | alta | `missoes/lista.ts:875` | Compressor, traje, foguete e Rumo à Lua só abriam depois de trazer safira e basalto da Lua: quem seguia o Diário nunca via as missões do foguete | Safira e basalto vêm depois da chegada. O validador acusa missão de antes da Lua que peça coisa de lá | script (`tools/validar.mjs`) |
| PF-234 | alta | `galacticraft/foguete.ts:145-191`, `galacticraft/foguete.ts:269` | Sair do jogo na contagem, na subida ou na descida duplicava o foguete e o combustível | O foguete em viagem leva a marca de quem viaja; o que sobra de uma viagem interrompida some, e quem volta recebe um só, com o combustível que ainda tinha | teste `foguete_regras`; **testar no jogo** |
| PF-235 | alta | `galacticraft/foguete.ts:145`, `galacticraft/foguete.ts:194` | Dois jogadores no mesmo foguete viravam dois foguetes | Em uso, ninguém mais o lança, recolhe ou abastece, e um aviso explica | teste `foguete_regras`; **testar no jogo** |
| PF-236 | alta | `utilidades/aeronaves.ts:308-328` | Abastecer aeronave com lava devolvia o balde vazio na hora, e recolher devolvia o balde cheio: balde de graça a cada vez | Como no Immersive Aircraft, o balde vazio só volta quando a lava dele entra no motor | teste `aeronave_combustivel` |
| PF-237 | alta | `galacticraft/lua.ts:383` | Os monstros da Lua nasciam sem limite: 200 vivos em volta de um jogador em 3 minutos (no planeta, 8 a 12), porque o jogo não conta os que o script põe | Limite próprio de 10 num raio de 72 blocos. Medido depois: 10 a 17 vivos | teste `lua_monstros` |
| PF-238 | média | `mundo/reparo.ts:72-77` | As missões do conserto só contavam com a missão aberta, e só para quem instalou: consertar fora da ordem (ou com amigos) travava o capítulo final | Abrir o Painel da Nave conta o que já está feito | teste `missao_vestida` |
| PF-239 | média | `galacticraft/base.ts:454`, `galacticraft/vila.ts:290` | Achar a Base, a Vila ou a Ruína antes de a missão abrir não contava nunca mais | Cada chegada conta; o aviso é que só aparece na primeira | teste `base_regras` |
| PF-240 | média | `utilidades/jetpacks.ts:76-91` | Trocar no ar um jetpack vazio por outro igual cheio gravava a carga do vazio no cheio (e o contrário enchia de graça) | Cada um fica com a sua carga, menos o que gastou | teste `jetpack_troca` |
| PF-241 | média | `galacticraft/base.ts:471-489` | Depois de reabrir o mundo, a morte do chefe de outra masmorra contava como a da Base da história: ela ficava sem chefe e a chave caía longe | O dono do chefe é a masmorra mais perto dele | leitura |
| PF-242 | média | `galacticraft/lua.ts:323-353` | Meteoro da Lua abria cratera na base do jogador e trocava baú e máquina por rocha | Só cai onde o terreno é todo natural | teste `lua_monstros` |
| PF-243 | média | `galacticraft/foguete.ts:270` | Cair da conexão na viagem e voltar logo deixava sem o foguete e sem gastar oxigênio | Entrar no mundo sempre encerra a viagem antiga e devolve o foguete | teste `foguete_regras` |
| PF-244 | média | `utilidades/aeronaves.ts:57-81` | As aeronaves gastavam 20 vezes menos combustível do que a tela diz | O gasto fica na memória e é gravado a cada segundo; só reabastece com alguém a bordo, como no mod | teste `aeronave_combustivel` |
| PF-245 | média | `mundo/relevo.ts:168` | Com dois jogadores longe um do outro, as dunas e os morros do mapa pronto só apareciam em volta do primeiro | Cada rodada começa por um jogador diferente | leitura |
| PF-246 | média | `galacticraft/base.ts:320` | No Pacífico o jogo recusa o chefe: a sala dava erro a cada segundo e não dizia nada | Um aviso pede para sair do Pacífico, e a sala não é marcada como vencida | teste `base_regras` |
| PF-247 | baixa | `mundo/reparo.ts:109-138` | Voltar das receitas no Painel da Nave tirava o botão de decolar, e a tela dizia que a nave estava pronta sem o Núcleo | O painel vai junto, e pronta quer dizer com o Núcleo | leitura; **testar no jogo** |
| PF-248 | baixa | `galacticraft/base.ts:383-390` | Sair do mundo nos 10 s depois de chegar deixava a Lua sem a Base da história | A Base é sorteada também para quem já está lá | leitura |
| PF-249 | baixa | `galacticraft/base.ts:482-488` | A chave do chefe sumia em 5 minutos no chão, e ele não voltava | Chave e Núcleo não somem no chão; chave perdida aparece de novo na sala | teste `base_regras` |
| PF-250 | baixa | `galacticraft/base.ts:319-328` | O chefe levado para fora da sala nascia de novo: duas chaves e a missão contada duas vezes | Procura o chefe na masmorra toda; um segundo não dá chave nem conta | teste `base_regras` |
| PF-251 | baixa | `galacticraft/lua.ts:209-213`, `galacticraft/vila.ts:190-227` | Num morro, o fundo do terreno, feito depois, cobria o andar de baixo da vila e o baú da ruína | O fundo daquela área é feito antes | leitura |
| PF-252 | baixa | `galacticraft/vila.ts:230-250` | Fechar o mundo enquanto a vila era posta deixava ela pela metade para sempre | A obra recomeça | teste `lua_vila` |
| PF-253 | baixa | `galacticraft/lua.ts:159-175` | A vila podia começar com a área ainda carregando e falhar | Exige a área carregada | leitura |
| PF-254 | baixa | `galacticraft/maquinas.ts:245` | Com duas plataformas vizinhas, o Carregador de Combustível só via um foguete, mesmo cheio | Abastece o primeiro que falta | teste `foguete_regras` |
| PF-255 | baixa | `galacticraft/foguete.ts:235` | Com o foguete na mão, baú, porta e máquina não abriam | O toque só é usado na plataforma | leitura; **testar no jogo** |
| PF-256 | baixa | `missoes/progresso.ts:76` | A missão do traje não contava a peça vestida | O que está no corpo conta nas missões de ter | teste `missao_vestida` |
| PF-257 | baixa | `galacticraft/foguete.ts:136-141` | Se o destino não carregasse em 60 s, a tela ficava presa na cena | A viagem é desfeita e o foguete volta com o tanque de antes | leitura |
| PF-258 | baixa | `tools/gerar-evoluidos.mjs`, `BP/entities/zumbi_evoluido.json` | O filhote do Zumbi Evoluído e o cavaleiro não contavam na missão dos evoluídos | Ficam com as famílias do adulto | leitura |
| PF-259 | baixa | `galacticraft/base.ts:393` | A área de carregamento da Base ficava aberta depois que todos saíam da Lua | Fecha quando não há ninguém lá | leitura |
| PF-260 | baixa | `galacticraft/foguete.ts:136` | Na volta ao mapa pronto, as dunas nasciam depois do pouso e podiam cobrir o foguete | O pouso espera o terreno em volta | leitura |
| PF-261 | baixa | `galacticraft/maquinas.ts:150-250` | Máquinas da Lua gravavam dados a cada ciclo sem mudar nada, e o balde vazio caía ao lado do baú cheio | Grava só quando muda, e espera haver lugar | leitura |
