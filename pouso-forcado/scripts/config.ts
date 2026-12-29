// Configuração central do add-on. Tudo que for "número de balanceamento" fica aqui.

import { DADOS_F50, ORIGEM_CONTEUDO } from "./conteudo/gerado.js";
import { ARVORES_HC, BEBIDAS_HC, COMIDAS_HC, HORTAS_HC, ITENS_HC, TEMPERATURA_HC } from "./harvest/gerado.js";

export const NS = "cl";

// Mesma versão dos manifests (mostrada no diagnóstico do chat).
export const VERSAO = "1.63.3";

// Variantes do bioma de deserto (ver README: "Por que dois arquivos de bioma").
export const BIOMAS_DESERTO = [`${NS}:deserto_seco`, `${NS}:deserto_seco_ns`] as const;

export const IDS = {
  condensadorAgua: `${NS}:condensador_agua`,
  condensadorAvancado: `${NS}:condensador_avancado`,
  peneira: `${NS}:peneira`,
  compostor: `${NS}:compostor`,
  estufa: `${NS}:estufa`,
  painelSolar: `${NS}:painel_solar`,
  gerador: `${NS}:gerador`,
  bateria: `${NS}:bateria`,
  cabo: `${NS}:cabo`,
  peneiraAutomatica: `${NS}:peneira_automatica`,
  moinho: `${NS}:moinho`,
  geradorMonstros: `${NS}:gerador_monstros`,
  diarioBordo: `${NS}:diario_bordo`,
  frutaCacto: `${NS}:fruta_cacto`,
  aguaExcelente: `${NS}:agua_excelente`,
  aguaBoa: `${NS}:agua_boa`,
  aguaSuja: `${NS}:agua_suja`,
  aguaMuitoSuja: `${NS}:agua_muito_suja`,
  aguaImpropria: `${NS}:agua_impropria`,
  idolo: `${NS}:idolo_amaldicoado`,
  faixaMumia: `${NS}:faixa_mumia`,
  coracaoFarao: `${NS}:coracao_farao`,
  montadora: `${NS}:montadora`,
  painelNave: `${NS}:painel_nave`,
  terminal: `${NS}:terminal`,
  placaCasco: `${NS}:placa_casco`,
  circuito: `${NS}:circuito`,
  celulaCombustivel: `${NS}:celula_combustivel`,
  motorNave: `${NS}:motor_nave`,
  computadorBordo: `${NS}:computador_bordo`,
  catalogo: `${NS}:catalogo`,
  organizador: `${NS}:organizador`,
  sacolaComum: `${NS}:sacola_comum`,
  sacolaBoa: `${NS}:sacola_boa`,
  sacolaOtima: `${NS}:sacola_otima`,
  sacolaEpica: `${NS}:sacola_epica`,
  sacolaLendaria: `${NS}:sacola_lendaria`,
  // Fase 12: Ex Nihilo + Ex Aliquo
  poeira: `${NS}:poeira`,
  pedrinha: `${NS}:pedrinha`,
  barrilMadeira: `${NS}:barril_madeira`,
  barrilPedra: `${NS}:barril_pedra`,
  cadinho: `${NS}:cadinho`,
  cadinhoCru: `${NS}:cadinho_cru`,
  porcelana: `${NS}:porcelana`,
  cajado: `${NS}:cajado`,
  bichoSeda: `${NS}:bicho_seda`,
  bichoSedaCozido: `${NS}:bicho_seda_cozido`,
  folhaInfestada: `${NS}:folha_infestada`,
  // Fase 13: EnviroMine
  camelPack: `${NS}:camel_pack`,
  mascara: `${NS}:mascara`,
  filtro: `${NS}:filtro`,
} as const;

// Monstros do deserto (Fase 7). Os comportamentos estão em BP/entities/*.json.
export const MONSTROS_CL = {
  mumia: `${NS}:mumia`,
  escorpiao: `${NS}:escorpiao`,
  golem: `${NS}:golem_areia`,
  farao: `${NS}:farao`,
} as const;

// Família dos monstros que o sol não queima nem apaga (golem da tempestade e o faraó).
export const FAMILIA_RESISTE_SOL = "cl_resiste_sol";

// Chaves de dynamic properties (salvas no mundo/jogador).
export const PROPS = {
  boasVindasVista: `${NS}:boas_vindas_vista`, // jogador
  naveColocada: `${NS}:nave_colocada`, // mundo
  naveChunk: `${NS}:nave_chunk`, // mundo: "cx,cz" do chunk da nave
  naveObra: `${NS}:nave_obra`, // mundo: JSON com a origem do avião enquanto ele não está montado (1.64.0)
  sementeRelevo: `${NS}:semente_relevo`, // mundo
  alturasCidades: `${NS}:alturas_cidades`, // 1.15.1: altura do chão de cada cidade no mundo normal
  piramidesPostas: `${NS}:piramides_postas`, // 1.15.0: pirâmides já postas no mundo normal ("x,z" do canto)
  tipoMundo: `${NS}:tipo_mundo`, // mundo: "plano" (o do add-on) ou "normal" (relevo desligado)
  pontos: `${NS}:pontos`, // mundo: JSON com masmorras e destroços já gerados (para as missões)
  visitados: `${NS}:visitados`, // jogador: JSON com os lugares que ele já achou
  tempestadeAte: `${NS}:tempestade_ate`, // mundo: tempo absoluto em que a tempestade acaba
  tempestadeFim: `${NS}:tempestade_fim`, // mundo: tempo absoluto em que a última tempestade acabou
  reparos: `${NS}:reparos`, // mundo: sistemas da nave já consertados, separados por vírgula
  naveLocal: `${NS}:nave_local`, // mundo: JSON { dim, x, y, z } do Painel da Nave (para a Bússola do Avião)
  final: `${NS}:final`, // mundo: dia em que a nave decolou (Fase 10); daí em diante é o modo infinito
  decolou: `${NS}:decolou`, // jogador: já viu a decolagem até o fim e ganhou a Sacola Lendária (1.64.0)
  nucleoSalto: `${NS}:nucleo_salto`, // mundo: true quando o Núcleo de Salto (da Lua, 1.6.1) foi instalado no Painel da Nave
  diarioRecebido: `${NS}:diario_recebido`, // jogador
  historiaLida: `${NS}:historia_lida`, // jogador: já viu a história do começo no Diário (1.4.0)
  missoes: `${NS}:missoes`, // jogador: JSON com o progresso (scripts/missoes/progresso.ts)
  ondaFeita: `${NS}:onda_feita`, // mundo: "dia:k" da última onda da horda
  sede: `${NS}:sede`, // jogador (até a 0.18): água de 0 a 20; migrada para "hidratacao"
  temperatura: `${NS}:temperatura`, // jogador (até a 0.18): -20 a 20; migrada para "corpo"
  hidratacao: `${NS}:hidratacao`, // jogador: hidratação do EnviroMine (0 a 100)
  corpo: `${NS}:corpo`, // jogador: temperatura do corpo em °C
  ar: `${NS}:ar`, // jogador: qualidade do ar (0 a 100)
  desidrata: `${NS}:desidrata`, // jogador: atualizações que faltam do efeito Desidratação (água salgada)
  congelamento: `${NS}:congelamento`, // jogador: nível de congelamento (0, 1, 2) e tempo no frio "nivel:tempo"
  bemAlimentado: `${NS}:bem_alimentado`, // jogador: tick absoluto até quando dura o Bem Alimentado
  regraRegen: `${NS}:regra_regen`, // mundo: regeneração natural já desligada (Hunger Overhaul)
  capsulaDia: `${NS}:capsula_dia`, // mundo: dia da última cápsula de carga
  capsulaProxima: `${NS}:capsula_proxima`, // mundo: quando cai a próxima (dia × 24000 + hora), 1.59.0
  capsulas: `${NS}:capsulas`, // mundo: JSON com as últimas cápsulas e quem já achou cada uma
  olharDesligado: `${NS}:olhar_desligado`, // jogador: esconde o "o que estou olhando" da barra de ação
  reabastecerDesligado: `${NS}:reabastecer_desligado`, // jogador: não repõe o item da mão sozinho
} as const;

// Nave caída do começo: o avião de BP/structures/cl/aviao_caido_<n>.mcstructure (tools/gerar-aviao.mjs, que
// confere estas posições). Os destroços pelo mapa continuam usando a nave pequena (cl:nave_caida).
export const NAVE = {
  estrutura: `${NS}:aviao_caido`, // pedaços _0, _1... lado a lado em x
  partes: 2, larguraParte: 48,
  tamanho: { x: 95, y: 18, z: 59 },
  deslocamento: { x: -88, y: -3, z: -2 }, // origem da estrutura em relação ao jogador (ele fica ao lado do avião)
  bau: { x: 64, y: 3, z: 34 }, // baú de suprimentos, dentro da estrutura (no porão de carga)
  painel: { x: 77, y: 3, z: 32 }, // Painel da Nave, no painel de controle da cabine
  centro: { x: 50, z: 32 }, // meio do avião, para o relevo não pôr nada em cima
  // 1.3.2: o avião está afundado 3 blocos na areia (tools/gerar-aviao.mjs): portas e asas no nível do chão.
  // Portas (metade de baixo): a dupla do lado esquerdo (norte) e a do lado direito (sul).
  portas: [{ x: 67, y: 3, z: 28 }, { x: 68, y: 3, z: 28 }, { x: 72, y: 3, z: 36 }],
  ladoDasPortas: ["north", "north", "south"],
} as const;

// O que sobrou da carga. Vai no baú da nave (ou direto para o jogador, se a nave falhar).
// 1.16.0: ferramentas do Minecraft péssimas (scripts/jogador/ferramentas_vanilla.ts). desgaste = quantas vezes o normal
// cada uso gasta; cansaco/fraqueza = nível do efeito (0 = I) na mão; duracao/intervalo em ticks.
export const FERRAMENTAS_VANILLA = { desgaste: 8, cansaco: 0, fraqueza: 0, duracao: 30, intervalo: 10, avisoTicks: 1200 } as const;

// 1.16.0: sem Condensador nem balde de início (o Condensador se faz; água no começo é a dos potes e a de cacto na
// tigela); o que precisa para a primeira peneira e o primeiro abrigo.
export const SUPRIMENTOS: ReadonlyArray<{ item: string; quantidade: number }> = [
  { item: IDS.aguaBoa, quantidade: 6 },
  { item: "minecraft:bread", quantidade: 6 },
  { item: "minecraft:torch", quantidade: 8 },
  { item: "minecraft:dirt", quantidade: 4 },
  { item: "minecraft:oak_sapling", quantidade: 2 },
  { item: "minecraft:string", quantidade: 4 },
  { item: "minecraft:stick", quantidade: 8 },
  { item: "minecraft:bowl", quantidade: 4 },
  { item: "minecraft:bone_meal", quantidade: 4 },
];

// Noite e dia (scripts/mundo/horda_noturna.ts).
export const HORDA = {
  intervaloTicks: 200, // a cada 10 s, à noite (noite mais leve: era a cada 5 s)
  porVez: 2, // monstros extras por jogador por ciclo
  limitePerto: 25, // não reforça se já houver tantos monstros por perto
  raioContagem: 48,
  distanciaMin: 12, // longe o bastante para não nascer na cara do jogador
  distanciaMax: 28,
  mobs: ["minecraft:husk", "minecraft:husk", "minecraft:zombie", "minecraft:skeleton", "minecraft:skeleton", "minecraft:spider", "minecraft:creeper", "cl:mumia", "cl:mumia"],
  // A horda vem só a cada `aCadaDias` noites (a 10ª, a 20ª...), com um aviso no fim da tarde. Nessa noite,
  // em cada uma das horas, uma onda em volta de cada jogador. Tamanho = base + porDia × dia (até max).
  onda: { aCadaDias: 10, avisoHora: 12000, horas: [14000, 17000, 20000], base: 8, porDia: 1, max: 30, distanciaMin: 8, distanciaMax: 20 },
  // De dia (manhã e tarde) nenhum monstro na superfície (1.3.7): os da noite se enterram na areia a cada
  // intervaloTicks e os que nascem somem. profundidade = até quantos blocos abaixo da superfície conta como superfície.
  sol: { intervaloTicks: 100, profundidade: 8 },
} as const;

// Mundo plano do .mcworld. Tem que bater com tools/gerar-mundo.mjs.
export const MUNDO_PLANO = {
  superficieY: 45, // primeiro bloco de ar acima da areia
  // Marca de "chunk já decorado": um bloco na 1ª camada de ardósia, no canto do chunk.
  // Deepslate reforçado não quebra no sobrevivência, então a marca não some.
  marcadorY: -63,
  marcador: "minecraft:reinforced_deepslate",
  // Como é o mundo plano em y = -63 (onde fica a marca de "chunk ainda não decorado"): ardósia nos mundos de antes da
  // 1.16.0, arenito nos novos (sem pedra no subsolo).
  pedras: ["minecraft:deepslate", "minecraft:sandstone"],
  // Assinaturas do mundo plano: estas camadas exatas, na coluna do canto do chunk. O mundo normal
  // também tem ardósia em y = -63, então só ela não basta para saber se o mundo é o plano.
  assinaturas: [
    [
      { y: 0, bloco: "minecraft:deepslate" },
      { y: 1, bloco: "minecraft:stone" },
      { y: 32, bloco: "minecraft:stone" },
      { y: 33, bloco: "minecraft:sandstone" },
      { y: 39, bloco: "minecraft:sandstone" },
    ],
    [
      { y: -40, bloco: "minecraft:sandstone" },
      { y: 0, bloco: "minecraft:sandstone" },
      { y: 1, bloco: "minecraft:sandstone" },
      { y: 32, bloco: "minecraft:sandstone" },
      { y: 39, bloco: "minecraft:sandstone" },
    ],
  ],
} as const;

// Minérios espalhados por script em cada chunk do mundo plano (scripts/mundo/minerios.ts).
// veios = quantos por chunk; tamanho = blocos por veio (aprox.); y = faixa de altura.
// Só substituem pedra, ardósia e arenito (o mapa plano é quase todo de arenito).
// 1.16.0: sem minério do Minecraft (ferro, carvão, diamante... só pela peneira, como no Crash Landing). Ficam só o
// mármore e o calcário do Chisel, que trocam pedra ou arenito.
export const MINERIOS: ReadonlyArray<{ minerio: string; bloco: string; veios: number; tamanho: number; yMin: number; yMax: number }> = [
  // Fase 23 (Chisel): mármore e calcário em veios grandes na pedra (no Chisel, veio de 32).
  { minerio: "marmore", bloco: "cl:marmore", veios: 2, tamanho: 32, yMin: 4, yMax: 40 },
  { minerio: "calcario", bloco: "cl:calcario", veios: 1, tamanho: 32, yMin: 4, yMax: 40 },
];

// Fase 25 (BuildCraft): bolsões de petróleo bem fundo, no arenito (ou na ardósia e na pedra dos mundos antigos; 1.3.2:
// nada na superfície). chance = por chunk; bolsão redondo de raio ~4 com o centro entre yMin e yMax.
export const PETROLEO = { chance: 1 / 30, raio: 4, yMin: -24, yMax: 8 } as const;

// Relevo espalhado por script conforme o jogador explora (scripts/mundo/relevo.ts).
// chance = probabilidade por chunk; tamanho = área no chão; deslocY = quanto fica enterrado.
export const RELEVO = {
  intervaloTicks: 10, // a cada 0,5 s
  raioChunks: 12, // prepara o relevo até esta distância (em chunks), carregando chunks à frente
  maxPorCiclo: 3, // chunks decorados por ciclo (6 por segundo): limita o peso
  areaLado: 4, // ticking area de 4×4 chunks para carregar os chunks distantes
  areaEsperaTicks: 200, // desiste de uma ticking area que não carregou em 10 s
  distanciaNave: 5, // chunks sem estruturas em volta do avião caído (ele tem uns 95 blocos com o rastro)
  arbustoSeco: 0.3, // chance de 1 a 3 arbustos secos (gravetos) no chunk
  cacto: { chance: 0.35, maxPorChunk: 3 }, // chance de ter cactos no chunk; até quantos
  pecas: [
    // Peças pequenas, sorteadas chunk a chunk, só nas planícies (onde não há duna).
    { estrutura: `${NS}:morro`, chance: 0.06, tamanho: 17, deslocY: 0, girar: true },
    { estrutura: `${NS}:mesa`, chance: 0.04, tamanho: 13, deslocY: 0, girar: true },
    { estrutura: `${NS}:rochas`, chance: 0.1, tamanho: 9, deslocY: 0, girar: true },
  ],
} as const;

// 1.64.0: o que o mundo infinito ganha das features (tools/gerar-geracao.py) e o mapa pronto não tinha, porque o jogo não
// roda features em mundo plano (scripts/mundo/natural.ts). chance = por chunk; os números são os das features, menos onde diz.
export const NATURAL_PLANO = {
  // Veios no arenito: o corindo do Quark (cada cor em 1 de cada 12 chunks) e as pedras jaspe e xisto. veios = quantos por
  // chunk (a parte quebrada é a chance de mais um).
  veios: [
    ...["vermelho", "laranja", "amarelo", "verde", "azul", "anil", "violeta", "branco", "preto"].map((cor) => (
      { bloco: `${NS}:corindo_${cor}`, veios: 1 / 12, tamanho: 48, yMin: -40, yMax: 30 })),
    { bloco: `${NS}:jaspe`, veios: 1, tamanho: 48, yMin: 0, yMax: 38 },
    { bloco: `${NS}:xisto`, veios: 1, tamanho: 48, yMin: 0, yMax: 38 },
  ],
  // Moitas na areia: a horta árida do HarvestCraft 2 e as plantas selvagens de praia e de deserto do Farmer's Delight.
  plantas: [
    { bloco: `${NS}:horta_arida`, chance: 1 / 20, tentativas: 32, espalha: 6 },
    { bloco: `${NS}:repolho_selvagem`, chance: 1 / 30, tentativas: 6, espalha: 3 },
    { bloco: `${NS}:beterraba_marinha`, chance: 1 / 30, tentativas: 6, espalha: 3 },
    { bloco: `${NS}:arbusto_arenoso`, chance: 1 / 30, tentativas: 6, espalha: 3 },
  ],
  // Ilhas de slime (BP/structures/cl/ilha_slime_<tipo>_<0 a 4>). As de sangue (Nether) e de ender (End) ficam no céu daqui.
  ilhas: [
    { tipo: "ceu", chance: 0.0007, y: [100, 116] },
    { tipo: "terra", chance: 0.0005, y: [76, 90] },
    { tipo: "sangue", chance: 0.0005, y: [76, 90] },
    { tipo: "ender", chance: 0.0005, y: [100, 116] },
  ],
  // Geodos de slime: metade para fora da areia (não há caverna para achar um enterrado); raio até 7, para caber no chunk.
  geodos: [
    { tipo: "terra", chance: 1 / 400, fora: "minecraft:clay", raio: 7 },
    { tipo: "ceu", chance: 1 / 400, fora: "minecraft:mossy_cobblestone", raio: 6 },
    { tipo: "icor", chance: 1 / 400, fora: "minecraft:netherrack", raio: 6 },
    { tipo: "ender", chance: 1 / 400, fora: "minecraft:end_stone", raio: 7 },
  ],
  geodoBrotos: 0.083, // da camada de cristal, quantos são brotos (os que dão cachos)
  geodoCachos: 0.35, // dos brotos, quantos já nascem com um cacho
} as const;

// Estruturas raras (scripts/mundo/raras.ts): o mapa é dividido em quadrados de "celula" chunks
// e cada quadrado tem no máximo UMA, num chunk sorteado lá dentro (com "chance" de existir).
// Assim ficam espalhadas ao acaso, sem amontoar. O chão em volta fica plano (sem dunas).
// 242 chunks = 3.872 blocos: 15 de cada tipo a cada 15.000 × 15.000 blocos.
// Para achar: /cl:templo e /cl:destrocos (scripts/jogador/comandos.ts).
// Geração natural (1.15.0, mundo normal): o jogo põe as estruturas pelas features (BP/features, BP/feature_rules,
// geradas por tools/gerar-geracao.py). As raras ficam numa grade fixa de "celula" chunks com o canto no chunk
// "desloc" de cada célula (a mesma conta no script acha a mais perto para os comandos e as missões). O jogo gira a
// estrutura ao acaso, então o centro é o que vale.
export const NATIVO = {
  templo: { estrutura: `${NS}:templo_soterrado_n`, celula: 96, desloc: [37, 21], tamanho: 15, deslocY: -3 },
  destrocos: { estrutura: `${NS}:nave_caida_n`, celula: 96, desloc: [70, 58], tamanho: 17, deslocY: -2 },
  // As pirâmides (83×83) são grandes demais para a feature: o script põe a variante v (pedaços de 64) uma vez, quando
  // alguém chega a "perto" blocos (scripts/mundo/templo_yung.ts).
  piramides: [
    { celula: 240, desloc: [60, 150] },
    { celula: 240, desloc: [170, 40] },
    { celula: 240, desloc: [200, 200] },
  ],
  pertoPiramide: 160,
  cidadeLongeDeRaras: 10, // chunks: cidade (por script) não nasce em cima de uma estrutura rara nativa
  alturaCidade: 64, // no mundo normal a cidade aplaina o chão nesta altura
} as const;

// Pirâmide do YUNG's Better Desert Temples (1.14.0, scripts/mundo/templo_yung.ts): 83×83, uma por quadrado de
// "celula" chunks; o centro fica "profundidade" blocos abaixo da areia (no mod: 4 a 24). Para achar: /cl:piramide.
export const TEMPLO_YUNG_MUNDO = { celula: 300, chance: 1, distNave: 12, profundidade: 14 } as const;

export const RARAS = [
  {
    tipo: "templo",
    estrutura: `${NS}:templo_soterrado`,
    celula: 242,
    chance: 1,
    tamanho: 15,
    deslocY: -3,
    bau: { x: 7, y: 1, z: 7 },
    saque: "templo",
  },
  {
    tipo: "destrocos",
    estrutura: `${NS}:nave_caida`, // a mesma estrutura da sua nave, com outro saque
    celula: 242,
    chance: 1,
    tamanho: 17, // a nave tem 13×17
    deslocY: -2,
    bau: { x: 6, y: 2, z: 8 },
    saque: "destrocos",
    ponto: "destrocos",
  },
] as const;
export const RARAS_BORDA_PLANA = 20; // blocos sem duna em volta de cada estrutura rara

// Dunas por ruído contínuo (scripts/mundo/dunas.ts). Escalas em blocos.
export const DUNAS = {
  escalaCampo: 260, // tamanho dos campos de dunas e das planícies entre eles
  campoMin: -0.15, // abaixo disso: planície lisa
  campoMax: 0.25, // acima disso: campo de dunas completo
  escalaCrista: 34, // distância entre cristas (na direção do vento)
  comprimentoCrista: 110, // comprimento das cristas
  alturaMin: 3,
  alturaMax: 10,
  planoNave: 40, // raio plano em volta da nave (blocos); as dunas sobem nos 40 seguintes
} as const;

// Saque do baú do templo soterrado: cada linha entra com a chance indicada.
export const TEMPLO_SAQUE: ReadonlyArray<{ item: string; min: number; max: number; chance: number }> = [
  { item: "minecraft:bone", min: 2, max: 5, chance: 0.9 },
  { item: "minecraft:stick", min: 2, max: 6, chance: 0.7 },
  { item: "minecraft:rotten_flesh", min: 1, max: 4, chance: 0.6 },
  { item: "minecraft:string", min: 1, max: 3, chance: 0.5 },
  { item: "minecraft:iron_nugget", min: 1, max: 5, chance: 0.35 },
  { item: "minecraft:bread", min: 1, max: 2, chance: 0.3 },
  { item: "minecraft:dirt", min: 1, max: 3, chance: 0.25 },
  { item: "minecraft:oak_sapling", min: 1, max: 1, chance: 0.15 },
  { item: "minecraft:bucket", min: 1, max: 1, chance: 0.08 },
];

// O intervalo do condensador é definido no JSON do bloco (minecraft:tick, 600 ticks = 30 s).
// Mantido aqui só como referência para textos e testes.
export const CONDENSADOR_SEGUNDOS = 30;

// ---- Fase 3: máquinas (scripts/blocos/) ----

// Peneira (scripts/blocos/peneira.ts): carrega 1 bloco e, depois de PENEIRA_TOQUES toques, sorteia cada linha da tabela.
export type Achado = { item: string; chance: number; max?: number };
// Fase 12: as tabelas do Ex Nihilo (chance = 1/raridade; cada linha é sorteada à parte e solta 1 item).
// Terra, cascalho, areia e poeira, como no Ex Nihilo 1.29 (Crash Landing). Os pedaços de minério
// (quebrado/triturado/em pó) têm a mesma raridade nos três: ferro 1/5, ouro 1/32, cobre 1/18.
const pedacos = (estagio: string): Achado[] => [
  { item: `${NS}:ferro_${estagio}`, chance: 1 / 5 },
  { item: `${NS}:ouro_${estagio}`, chance: 1 / 32 },
  { item: `${NS}:cobre_${estagio}`, chance: 1 / 18 },
  { item: `${NS}:estanho_${estagio}`, chance: 1 / 18 }, // Fase 16 (Ex Aliquo: estanho, como o cobre)
  { item: `${NS}:aluminio_${estagio}`, chance: 1 / 18 }, // 1.6.0 (Ex Aliquo: alumínio, para o Galacticraft)
  { item: `${NS}:osmio_${estagio}`, chance: 1 / 24 }, // 1.7.0 (Ex Aliquo: ósmio, para o Mekanism)
  { item: `${NS}:zinco_${estagio}`, chance: 1 / 24 }, // 1.9.0 (Ex Aliquo: zinco, para o latão do Create)
];
export const PENEIRA: Readonly<Record<string, ReadonlyArray<Achado>>> = {
  // 1.3.0: sem Nether, o que é do Nether sai do cascalho do Nether (netherrack martelado).
  [`${NS}:cascalho_nether`]: [
    { item: "minecraft:quartz", chance: 1 / 4 },
    { item: "minecraft:quartz", chance: 1 / 8 },
    { item: "minecraft:glowstone_dust", chance: 1 / 12 },
    { item: "minecraft:gunpowder", chance: 1 / 16 },
    { item: "minecraft:nether_wart", chance: 1 / 50 },
    { item: "minecraft:netherite_scrap", chance: 1 / 500 }, // bem raro
  ],
  // 1.64.0: sem o End, a flor do coro sai da pedra do End (barril com lava + pó de glowstone). As chances são as da
  // menor malha que dá cada uma no Ex Nihilo: Sequentia.
  "minecraft:end_stone": [
    { item: "minecraft:chorus_flower", chance: 1 / 100 },
    { item: "minecraft:ender_pearl", chance: 1 / 200 },
  ],
  "minecraft:dirt": [
    { item: `${NS}:pedrinha`, chance: 1 },
    { item: `${NS}:pedrinha`, chance: 1 },
    { item: `${NS}:pedrinha`, chance: 1 / 2 },
    { item: `${NS}:pedrinha`, chance: 1 / 2 },
    { item: `${NS}:pedrinha`, chance: 1 / 3 },
    { item: `${NS}:pedrinha`, chance: 1 / 3 },
    // Fase 14: sementes do HarvestCraft no lugar das do jogo (como no Crash Landing).
    { item: `${NS}:semente_milho`, chance: 1 / 15 },
    { item: `${NS}:semente_tomate`, chance: 1 / 15 },
    { item: "minecraft:short_grass", chance: 1 / 15 },
    { item: `${NS}:semente_cebola`, chance: 1 / 32 },
    { item: `${NS}:semente_alho`, chance: 1 / 32 },
    { item: `${NS}:semente_canhamo`, chance: 1 / 32 }, // 1.13.0: cânhamo do Immersive Engineering
    { item: `${NS}:semente_feijao`, chance: 1 / 32 },
    { item: `${NS}:semente_repolho`, chance: 1 / 32 }, // 1.64.0: não saía de lugar nenhum no mapa plano
    { item: "minecraft:sugar_cane", chance: 1 / 32 },
    { item: `${NS}:semente_pimenta`, chance: 1 / 64 },
    { item: `${NS}:semente_pimentao`, chance: 1 / 64 },
    { item: `${NS}:semente_arroz`, chance: 1 / 64 },
    { item: `${NS}:semente_amendoim`, chance: 1 / 64 },
    { item: "minecraft:oak_sapling", chance: 1 / 64 },
    { item: "minecraft:spruce_sapling", chance: 1 / 90 },
    { item: "minecraft:birch_sapling", chance: 1 / 90 },
    { item: "minecraft:acacia_sapling", chance: 1 / 90 },
  ],
  "minecraft:gravel": [
    { item: "minecraft:flint", chance: 1 / 4 },
    { item: "minecraft:coal", chance: 1 / 8 },
    { item: "minecraft:lapis_lazuli", chance: 1 / 20 },
    { item: "minecraft:diamond", chance: 1 / 128 },
    { item: `${NS}:cristal_certus`, chance: 1 / 40 }, // Fase 18 (Applied Energistics)
    // 1.19.0 (Powah!): uraninita, que no mod nasce como minério (aqui todo minério sai da peneira).
    { item: `${NS}:uraninita_bruta_pobre`, chance: 1 / 30 },
    { item: `${NS}:uraninita_bruta`, chance: 1 / 60 },
    { item: `${NS}:uraninita_bruta_densa`, chance: 1 / 160 },
    // 1.64.0 (Mekanism): chumbo, urânio e fluorita, que no mod nascem no chão e no mapa plano não existiam. Brutos com 1/4
    // da chance do pedaço de ósmio (4 pedaços = 1 bruto); a fluorita, 2,7 vezes o chumbo (os números de geração do mod).
    { item: `${NS}:chumbo_bruto`, chance: 1 / 96 },
    { item: `${NS}:uranio_bruto`, chance: 1 / 96 },
    { item: `${NS}:fluorita`, chance: 1 / 36 },
    { item: "minecraft:emerald", chance: 1 / 150 },
    ...pedacos("quebrado"),
  ],
  "minecraft:sand": [
    { item: "minecraft:cocoa_beans", chance: 1 / 32 },
    { item: "minecraft:cactus", chance: 1 / 32 },
    { item: `${NS}:semente_fruta_cacto`, chance: 1 / 32 },
    { item: "minecraft:jungle_sapling", chance: 1 / 64 },
    { item: `${NS}:muda_tamareira`, chance: 1 / 64 }, // 1.2.0: tamareira do HarvestCraft
    { item: "minecraft:brown_mushroom", chance: 1 / 128 }, // no Ex Nihilo: esporos
    ...pedacos("triturado"),
  ],
  [`${NS}:poeira`]: [
    { item: "minecraft:bone_meal", chance: 1 / 5 },
    { item: "minecraft:redstone", chance: 1 / 8 },
    { item: "minecraft:gunpowder", chance: 1 / 15 },
    { item: "minecraft:glowstone_dust", chance: 1 / 16 },
    { item: "minecraft:blaze_powder", chance: 1 / 20 },
    { item: `${NS}:po_yellorium`, chance: 1 / 40 }, // Fase 22 (Big Reactors: só pela peneira de poeira)
    ...pedacos("po"),
  ],
};
// 1.64.0: o que no mod nasce noutros biomas (o mapa pronto é só deserto), com ou sem malha: por bloco peneirado, sai no
// máximo um item de cada lista. As hortas e as mudas são do HarvestCraft 2; as plantas selvagens, do Farmer's Delight.
export const PENEIRA_SORTEIO: Readonly<Record<string, ReadonlyArray<{ itens: readonly string[]; chance: number }>>> = {
  "minecraft:dirt": [
    {
      itens: [
        ...HORTAS_HC.filter((h) => h !== `${NS}:horta_arida`), // a árida nasce na areia (scripts/mundo/natural.ts)
        ...["tomateiro_selvagem", "cebola_selvagem", "cenoura_selvagem", "batata_selvagem", "arroz_selvagem"].map((x) => `${NS}:${x}`),
        "minecraft:sunflower",
      ],
      chance: 1 / 16,
    },
    { itens: Object.keys(ARVORES_HC), chance: 1 / 10 },
  ],
};
// Toques para peneirar um bloco: no Ex Nihilo cada clique soma 0,075 (14 cliques), no máximo
// 1 a cada 4 ticks. Segurar o dedo na peneira conta como vários toques.
export const PENEIRA_TOQUES = 14;

// Compostor de terra: restos valem pontos; com 8 pontos ele decompõe por COMPOSTOR_SEGUNDOS
// (minecraft:tick no JSON) e vira 1 terra.
export const COMPOSTOR_PONTOS: Readonly<Record<string, number>> = {
  "minecraft:rotten_flesh": 2,
  "minecraft:wheat": 2,
  "minecraft:apple": 2,
  "minecraft:bread": 3,
  "minecraft:carrot": 1,
  "minecraft:potato": 1,
  "minecraft:beetroot": 1,
  "minecraft:melon_slice": 1,
  "minecraft:pumpkin": 4,
  "minecraft:wheat_seeds": 1,
  "minecraft:beetroot_seeds": 1,
  "minecraft:pumpkin_seeds": 1,
  "minecraft:melon_seeds": 1,
  "minecraft:oak_leaves": 1,
  "minecraft:birch_leaves": 1,
  "minecraft:acacia_leaves": 1,
  "minecraft:oak_sapling": 1,
  "minecraft:birch_sapling": 1,
  "minecraft:acacia_sapling": 1,
  "minecraft:cactus": 1,
  "minecraft:sugar_cane": 1,
  "minecraft:deadbush": 1,
  "minecraft:stick": 1,
};
export const COMPOSTOR_CHEIO = 8;
export const COMPOSTOR_SEGUNDOS = 20;

// Condensador Avançado: 1 balde a cada 10 s, guarda até 4.
export const CONDENSADOR_AVANCADO = { capacidade: 4, segundos: 10 } as const;

// Estufa: a cada 10 s (minecraft:tick no JSON) molha a terra arada e acelera plantas em volta.
export const ESTUFA = {
  raio: 4, // blocos para cada lado (área 9×9)
  yAbaixo: 1, // da camada abaixo da estufa...
  yAcima: 2, // ...até 2 acima
  chanceCrescer: 0.5, // por planta, por ciclo
} as const;

// Fases 15 e 16: Tinkers' Construct + Iguana Tweaks (scripts/tinkers/). Materiais, peças e ferramentas
// ficam em tools/dados/conteudo/tinkers.mjs (gerados para DADOS_F15).
// Varal (Drying Rack do Tinkers, scripts/tinkers/varal.ts): o que pendura, no que vira e em quanto tempo.
export const VARAL = {
  ganchos: 4,
  // 5 min cada. Carne podre vira couro; as carnes cruas viram charque (o "jerky" do Tinkers), que não estraga.
  receitas: {
    "minecraft:rotten_flesh": { resultado: "minecraft:leather", ticks: 6000 },
    ...Object.fromEntries(
      ["beef", "porkchop", "chicken", "mutton", "rabbit", "cod", "salmon"].map((c) => [`minecraft:${c}`, { resultado: `${NS}:charque`, ticks: 6000 }]),
    ),
  } as Readonly<Record<string, { resultado: string; ticks: number }>>,
} as const;

export const TINKERS = {
  iguanaDurabilidade: 0.5, // Iguana: metade da durabilidade do TC
  xpBase: 100, // XP para o nível 2; cada nível pede ×1,35
  xpFator: 1.35,
  nivelMax: 6,
  espacosIniciais: 1,
  niveisComEspaco: [2, 4, 6], // +1 espaço para modificador
  consertoPorItem: 0.25, // cada item do material conserta 25% da durabilidade
  metais: ["ferro", "cobre", "bronze", "aco", "ouro_rosa", "bronze_ametista", "osmio", "ferro_porco", "cobalto", "aco_slime", "hepatizon", "manyullyn", "slime_rainha", "slime_brasa", "slime_cavaleiro"],
  // Item -> material (Construtor de Peças e conserto). Tábuas de qualquer madeira = madeira.
  materialDeItem: {
    "minecraft:cobblestone": "pedra", "minecraft:stone": "pedra", "minecraft:cobbled_deepslate": "pedra", "minecraft:mossy_cobblestone": "pedra",
    "minecraft:flint": "silex", "minecraft:cactus": "cacto", "minecraft:bone": "osso", "minecraft:obsidian": "obsidiana",
    "minecraft:iron_ingot": "ferro", "minecraft:copper_ingot": "cobre", "cl:lingote_bronze": "bronze", "cl:lingote_aco": "aco",
    "cl:lingote_ouro_rosa": "ouro_rosa", "cl:lingote_bronze_ametista": "bronze_ametista",
    // 1.26.0 (Tinkers 3 completo): os itens de material do TC3 (tools/materials).
    "minecraft:andesite": "pedra", "minecraft:diorite": "pedra", "minecraft:granite": "pedra", "minecraft:blackstone": "pedra", "minecraft:calcite": "pedra",
    "minecraft:basalt": "silex", "minecraft:deepslate": "silex", "minecraft:popped_chorus_fruit": "coro", "cl:tijolo_refratario": "pedra_refrataria",
    "cl:tijolo_chamuscado": "pedra_chamuscada", "minecraft:end_stone": "pedra_branca", "cl:osso_necrotico": "osso_necrotico", "cl:osso_blaze": "osso_blaze",
    "cl:osso_venenoso": "osso_venenoso", "cl:nahuatl": "nahuatl", "cl:tabuas_tratadas": "madeira_tratada", "minecraft:string": "corda",
    "minecraft:leather": "couro", "minecraft:rabbit_hide": "couro", "minecraft:vine": "trepadeira", "minecraft:weeping_vines": "trepadeira_chorona",
    "minecraft:twisting_vines": "trepadeira_retorcida",
    "cl:lingote_osmio": "osmio", "cl:lingote_cobalto": "cobalto", "cl:lingote_ferro_porco": "ferro_porco", "cl:lingote_hepatizon": "hepatizon",
    "cl:lingote_manyullyn": "manyullyn", "cl:lingote_slime_rainha": "slime_rainha", "cl:lingote_aco_slime": "aco_slime", "cl:lingote_slime_brasa": "slime_brasa",
    "cl:lingote_slime_cavaleiro": "slime_cavaleiro",
    // 1.27.0: madeiras e trepadeiras de slime.
    "cl:tabuas_verdecoracao": "madeira_slime", "cl:tabuas_raizceu": "madeira_slime", "cl:tabuas_cogusangue": "madeira_slime", "cl:tabuas_cascaender": "madeira_slime",
    "cl:trepadeira_slime_ceu": "trepadeira_slime_ceu", "cl:trepadeira_slime_ender": "trepadeira_slime_ender",
  } as Readonly<Record<string, string>>,
  consertoCom: {
    pedra: "minecraft:cobblestone", silex: "minecraft:flint", cacto: "minecraft:cactus", osso: "minecraft:bone", obsidiana: "minecraft:obsidian",
    ferro: "minecraft:iron_ingot", cobre: "minecraft:copper_ingot", bronze: "cl:lingote_bronze", aco: "cl:lingote_aco",
    ouro_rosa: "cl:lingote_ouro_rosa", bronze_ametista: "cl:lingote_bronze_ametista",
    // 1.26.0 (Tinkers 3 completo)
    coro: "minecraft:popped_chorus_fruit", pedra_refrataria: "cl:tijolo_refratario", pedra_chamuscada: "cl:tijolo_chamuscado", madeira_slime: "cl:tabuas_verdecoracao",
    osso_venenoso: "cl:osso_venenoso", osso_necrotico: "cl:osso_necrotico", osmio: "cl:lingote_osmio", ferro_porco: "cl:lingote_ferro_porco", cobalto: "cl:lingote_cobalto",
    aco_slime: "cl:lingote_aco_slime", nahuatl: "cl:nahuatl", madeira_slime_revestida: "cl:lingote_latao", pedra_branca: "minecraft:end_stone",
    hepatizon: "cl:lingote_hepatizon", manyullyn: "cl:lingote_manyullyn", slime_rainha: "cl:lingote_slime_rainha", osso_blaze: "cl:osso_blaze",
    slime_brasa: "cl:lingote_slime_brasa", slime_cavaleiro: "cl:lingote_slime_cavaleiro", madeira_tratada: "cl:tabuas_tratadas",
  } as Readonly<Record<string, string>>,
  // Iguana: nível de mineração que cada bloco pede (os outros: 0).
  nivelBloco: {
    ...Object.fromEntries(["iron_ore", "deepslate_iron_ore", "copper_ore", "deepslate_copper_ore", "lapis_ore", "deepslate_lapis_ore", "raw_iron_block", "raw_copper_block"].map((b) => [`minecraft:${b}`, 1])),
    ...Object.fromEntries(["gold_ore", "deepslate_gold_ore", "redstone_ore", "lit_redstone_ore", "deepslate_redstone_ore", "lit_deepslate_redstone_ore", "diamond_ore", "deepslate_diamond_ore", "emerald_ore", "deepslate_emerald_ore", "raw_gold_block"].map((b) => [`minecraft:${b}`, 2])),
    ...Object.fromEntries(["obsidian", "crying_obsidian", "ancient_debris", "respawn_anchor"].map((b) => [`minecraft:${b}`, 3])),
    [`${NS}:meteorito`]: 2, // 1.2.0
    [`${NS}:minerio_cobalto`]: 2, // 1.26.0: o cobalto pede ferramenta de ferro (TC3)
  } as Readonly<Record<string, number>>,
  // 1.30.0 (Tinkers completo, parte 5): os modificadores do TC3 (recipes/tools/modifiers): quanto pede cada nível
  // (needed_per_level), nível máximo e tipo de espaço (melhoria; habilidade = 1 espaço de habilidade; livre = sem espaço).
  // "itens": receita de vários itens (com mais de 3 itens diferentes, só na Bigorna); "niveis": receita de cada nível.
  modificadores: {
    pressa: { item: "minecraft:redstone", qtd: 45, max: 5 }, // Pressa: Haste com a ferramenta na mão
    reforco: { item: "minecraft:diamond", qtd: 1, max: 1, durabilidade: 500 }, // Diamante
    esmeralda: { item: "minecraft:emerald", qtd: 1, max: 1, fator: 0.5 },
    netherita: { item: "minecraft:netherite_ingot", qtd: 1, max: 1, fator: 0.2 },
    musgo: { item: "cl:bola_musgo", qtd: 3, max: 1, segundos: 15 }, // +1 de durabilidade a cada 15 s (do pack de antes)
    sorte: { item: "minecraft:lapis_block", qtd: 2, max: 3, chance: 1 / 3, tipo: "habilidade", niveis: [
      [["minecraft:copper_ingot", 2], ["minecraft:cornflower", 1], ["minecraft:lapis_block", 2]],
      [["minecraft:gold_ingot", 2], ["minecraft:golden_carrot", 1], ["minecraft:ender_pearl", 2]],
      [["cl:lingote_ouro_rosa", 2], ["minecraft:rabbit_foot", 1], ["minecraft:diamond", 1], ["minecraft:name_tag", 1]],
    ] }, // Fortuna (a cada nível, 1/3 de chance de um drop a mais)
    repulsao: { item: "minecraft:piston", qtd: 1, max: 2, forca: 0.8, itens: [["minecraft:piston", 1], ["minecraft:slime", 1]] },
    artropodes: { item: "minecraft:fermented_spider_eye", qtd: 15, max: 5, dano: 2.5 },
    obsidiana: { item: "minecraft:obsidian", qtd: 4, max: 5, chance: 0.1 }, // Reforçado: 10% por nível de não gastar
    afiado: { item: "minecraft:quartz", qtd: 36, max: 5, dano: 1 },
    fogo: { item: "minecraft:blaze_powder", qtd: 25, max: 5, segundos: 3 },
    golpeada: { item: "minecraft:glistering_melon_slice", qtd: 5, max: 5 },
    antiaquatico: { item: "minecraft:pufferfish", qtd: 1, max: 5 },
    magnetico: { item: "minecraft:compass", qtd: 1, max: 1 },
    decapitacao: { item: "cl:osso_necrotico", qtd: 2, max: 1, itens: [["cl:osso_necrotico", 2], ["minecraft:lightning_rod", 1], ["minecraft:tnt", 1]] },
    alma: { item: "minecraft:echo_shard", qtd: 1, max: 1 },
    slime: { item: "minecraft:slime_ball", qtd: 1, max: 1, tipo: "livre" }, // Slime extra: cada bola dá 25
    autofundir: { item: "minecraft:blast_furnace", qtd: 1, max: 1, tipo: "habilidade",
      itens: [["minecraft:raw_iron", 1], ["minecraft:blast_furnace", 1], ["minecraft:iron_ingot", 1], ["minecraft:coal_block", 2]] },
    seda: { item: "cl:pano_sedoso", qtd: 5, max: 1, tipo: "habilidade" },
    expandido: { item: "minecraft:piston", qtd: 2, max: 1, tipo: "habilidade", // cada nível pede 1 espaço (TC3), e as ferramentas têm 1
      itens: [["minecraft:piston", 2], ["cl:lingote_bronze_ametista", 1], ["cl:bola_slime_icor", 2]] },
    derreter: { item: "minecraft:blaze_rod", qtd: 2, max: 1, tipo: "habilidade", itens: [["minecraft:blaze_rod", 2], ["cl:fusor", 1], ["minecraft:lava_bucket", 2]] },
    inquebravel: { item: "minecraft:shulker_shell", qtd: 2, max: 1, tipo: "habilidade",
      itens: [["minecraft:shulker_shell", 2], ["minecraft:dragon_breath", 1], ["minecraft:netherite_ingot", 2]] },
    brilho: { item: "minecraft:glowstone", qtd: 1, max: 1, tipo: "habilidade", itens: [["minecraft:glowstone", 1], ["minecraft:daylight_detector", 1], ["minecraft:shroomlight", 1]] },
  },

  // Fortuna (lápis): o que cada minério solta a mais.
  fortuna: {
    "minecraft:coal_ore": "minecraft:coal", "minecraft:deepslate_coal_ore": "minecraft:coal",
    "minecraft:diamond_ore": "minecraft:diamond", "minecraft:deepslate_diamond_ore": "minecraft:diamond",
    "minecraft:emerald_ore": "minecraft:emerald", "minecraft:deepslate_emerald_ore": "minecraft:emerald",
    "minecraft:redstone_ore": "minecraft:redstone", "minecraft:lit_redstone_ore": "minecraft:redstone", "minecraft:deepslate_redstone_ore": "minecraft:redstone",
    "minecraft:lit_deepslate_redstone_ore": "minecraft:redstone",
    "minecraft:lapis_ore": "minecraft:lapis_lazuli", "minecraft:deepslate_lapis_ore": "minecraft:lapis_lazuli",
    "minecraft:copper_ore": "minecraft:raw_copper", "minecraft:deepslate_copper_ore": "minecraft:raw_copper",
    "minecraft:iron_ore": "minecraft:raw_iron", "minecraft:deepslate_iron_ore": "minecraft:raw_iron",
    "minecraft:gold_ore": "minecraft:raw_gold", "minecraft:deepslate_gold_ore": "minecraft:raw_gold",
    // 1.64.0: os do add-on que soltam item (os da Lua são os únicos que existem no mundo do pack).
    "cl:minerio_queijo": "cl:coalhada_queijo", "cl:minerio_safira_lunar": "cl:safira_lunar", "cl:minerio_cobalto": "cl:cobalto_bruto",
    "cl:minerio_chumbo": "cl:chumbo_bruto", "cl:minerio_chumbo_profundo": "cl:chumbo_bruto", "cl:minerio_estanho": "cl:estanho_bruto", "cl:minerio_estanho_profundo": "cl:estanho_bruto",
    "cl:minerio_osmio": "cl:osmio_bruto", "cl:minerio_osmio_profundo": "cl:osmio_bruto", "cl:minerio_uranio": "cl:uranio_bruto", "cl:minerio_uranio_profundo": "cl:uranio_bruto",
    "cl:minerio_fluorita": "cl:fluorita", "cl:minerio_fluorita_profundo": "cl:fluorita",
  } as Readonly<Record<string, string>>,
  // Ferramenta montada caída no chão não some: renasce a cada tantos ticks (o jogo apaga item com 5 min).
  renascerTicks: 4 * 60 * 20,
} as const;

// Fase 16: fundição do Tinkers' Construct (scripts/tinkers/fundicao.ts). Metal em mB: 144 = 1 lingote.
export const FUNDICAO = {
  maxCamadas: 4,
  capacidadePorCamada: 2592, // 18 lingotes por camada (interior 3x3)
  derretePorSegundo: 4, // itens por segundo
  lavaPorItem: 10, // mB de lava por item derretido
  tanqueMax: 4000, // mB por tanque (4 baldes)
  ouroParaMolde: 288,
  bacia: 1296,
  // Item -> [metal, mB]. Minério e pedaços dobram (288 por minério), como no TC. Peças de metal: custo × 144.
  valores: {
    "minecraft:iron_ingot": ["ferro", 144],
    "minecraft:iron_nugget": ["ferro", 16],
    "minecraft:iron_block": ["ferro", 1296],
    "minecraft:raw_iron": ["ferro", 288],
    "minecraft:raw_iron_block": ["ferro", 2592],
    "minecraft:iron_ore": ["ferro", 288],
    "minecraft:deepslate_iron_ore": ["ferro", 288],
    "cl:ferro_quebrado": ["ferro", 72],
    "cl:ferro_triturado": ["ferro", 72],
    "cl:ferro_po": ["ferro", 72],
    "cl:po_ferro": ["ferro", 144],
    "minecraft:gold_ingot": ["ouro", 144],
    "minecraft:gold_nugget": ["ouro", 16],
    "minecraft:gold_block": ["ouro", 1296],
    "minecraft:raw_gold": ["ouro", 288],
    "minecraft:raw_gold_block": ["ouro", 2592],
    "minecraft:gold_ore": ["ouro", 288],
    "minecraft:deepslate_gold_ore": ["ouro", 288],
    "cl:ouro_quebrado": ["ouro", 72],
    "cl:ouro_triturado": ["ouro", 72],
    "cl:ouro_po": ["ouro", 72],
    "cl:po_ouro": ["ouro", 144],
    "minecraft:copper_ingot": ["cobre", 144],
    "minecraft:copper_block": ["cobre", 1296],
    "minecraft:raw_copper": ["cobre", 288],
    "minecraft:raw_copper_block": ["cobre", 2592],
    "minecraft:copper_ore": ["cobre", 288],
    "minecraft:deepslate_copper_ore": ["cobre", 288],
    "cl:cobre_quebrado": ["cobre", 72],
    "cl:cobre_triturado": ["cobre", 72],
    "cl:cobre_po": ["cobre", 72],
    "cl:po_cobre": ["cobre", 144],
    "cl:lingote_estanho": ["estanho", 144],
    "cl:bloco_estanho": ["estanho", 1296],
    "cl:estanho_quebrado": ["estanho", 72],
    "cl:estanho_triturado": ["estanho", 72],
    "cl:estanho_po": ["estanho", 72],
    "cl:po_estanho": ["estanho", 144],
    "cl:lingote_bronze": ["bronze", 144],
    "cl:bloco_bronze": ["bronze", 1296],
    "cl:lingote_aco": ["aco", 144],
    "cl:bloco_aco": ["aco", 1296],
    // 1.24.0 (Tinkers 3): ametista e as ligas novas
    "minecraft:amethyst_shard": ["ametista", 144],
    "minecraft:amethyst_block": ["ametista", 576],
    "cl:lingote_ouro_rosa": ["ouro_rosa", 144],
    "cl:lingote_bronze_ametista": ["bronze_ametista", 144],
  } as Readonly<Record<string, readonly [string, number]>>,
  lingote: { ferro: "minecraft:iron_ingot", ouro: "minecraft:gold_ingot", cobre: "minecraft:copper_ingot", estanho: "cl:lingote_estanho", bronze: "cl:lingote_bronze", aco: "cl:lingote_aco",
    ouro_rosa: "cl:lingote_ouro_rosa", bronze_ametista: "cl:lingote_bronze_ametista" } as Readonly<Record<string, string>>,
  pepita: { ferro: "minecraft:iron_nugget", ouro: "minecraft:gold_nugget" } as Readonly<Record<string, string>>,
  bloco: { ferro: "minecraft:iron_block", ouro: "minecraft:gold_block", cobre: "minecraft:copper_block", estanho: "cl:bloco_estanho", bronze: "cl:bloco_bronze", aco: "cl:bloco_aco" } as Readonly<Record<string, string>>,
  // Ligas: bronze = 3 cobre + 1 estanho -> 4 (em passos de 48 mB); aço = 144 mB de ferro + 1 carvão jogado dentro.
  bronze: { cobre: 36, estanho: 12, sai: 48 },
  // 1.24.0 (Tinkers 3, smeltery/alloys): Ouro Rosa = 1 cobre + 1 ouro -> 2; Bronze de Ametista = 1 cobre + 1 ametista -> 1.
  ouroRosa: { cobre: 72, ouro: 72, sai: 144 },
  bronzeAmetista: { cobre: 144, ametista: 144, sai: 144 },
  acoCom: ["minecraft:coal", "minecraft:charcoal"],
} as const;

// Fase 17: Thermal Expansion (scripts/maquinas/thermal.ts). Ciclo de 5 s; custo em cE (100 cE = 1 E = 4.000 RF).
export const THERMAL = {
  // Pulverizador: 4.000 RF por minério (1 E). Minério -> 2 pós de metal (cada um = 1 lingote), com chance de secundário.
  pulverizador: {
    "minecraft:raw_iron": [["cl:po_ferro", 2, 1], ["cl:po_ouro", 1, 0.1]],
    "minecraft:iron_ore": [["cl:po_ferro", 2, 1], ["cl:po_ouro", 1, 0.1]],
    "minecraft:deepslate_iron_ore": [["cl:po_ferro", 2, 1], ["cl:po_ouro", 1, 0.1]],
    "minecraft:raw_gold": [["cl:po_ouro", 2, 1], ["cl:po_cobre", 1, 0.1]],
    "minecraft:gold_ore": [["cl:po_ouro", 2, 1], ["cl:po_cobre", 1, 0.1]],
    "minecraft:deepslate_gold_ore": [["cl:po_ouro", 2, 1], ["cl:po_cobre", 1, 0.1]],
    "minecraft:raw_copper": [["cl:po_cobre", 2, 1], ["cl:po_estanho", 1, 0.1]],
    "minecraft:copper_ore": [["cl:po_cobre", 2, 1], ["cl:po_estanho", 1, 0.1]],
    "minecraft:deepslate_copper_ore": [["cl:po_cobre", 2, 1], ["cl:po_estanho", 1, 0.1]],
    "minecraft:cobblestone": [["minecraft:gravel", 1, 1]],
    "minecraft:stone": [["minecraft:gravel", 1, 1]],
    "minecraft:gravel": [["minecraft:sand", 1, 1], ["minecraft:flint", 1, 0.1]],
    "minecraft:sand": [["cl:poeira", 1, 1]],
    "minecraft:sandstone": [["minecraft:sand", 2, 1]],
    "minecraft:bone": [["minecraft:bone_meal", 6, 1]],
    "minecraft:white_wool": [["minecraft:string", 4, 1]],
    "minecraft:glowstone": [["minecraft:glowstone_dust", 4, 1]],
    "cl:cristal_certus": [["cl:po_certus", 1, 1]],
    "cl:cristal_fluix": [["cl:po_fluix", 1, 1]],
  } as Readonly<Record<string, ReadonlyArray<readonly [string, number, number]>>>,
  pulverizadorCE: 100,
  // Fornalha de Redstone: 1.600 RF por item (40 cE), 2 itens por ciclo. 4 pedaços/pós de minério = 1 lingote.
  fornalha: {
    "minecraft:raw_iron": "minecraft:iron_ingot",
    "minecraft:raw_gold": "minecraft:gold_ingot",
    "minecraft:raw_copper": "minecraft:copper_ingot",
    "minecraft:iron_ore": "minecraft:iron_ingot",
    "minecraft:deepslate_iron_ore": "minecraft:iron_ingot",
    "minecraft:gold_ore": "minecraft:gold_ingot",
    "minecraft:deepslate_gold_ore": "minecraft:gold_ingot",
    "minecraft:copper_ore": "minecraft:copper_ingot",
    "minecraft:deepslate_copper_ore": "minecraft:copper_ingot",
    "minecraft:sand": "minecraft:glass",
    "minecraft:red_sand": "minecraft:glass",
    "minecraft:cobblestone": "minecraft:stone",
    "minecraft:stone": "minecraft:smooth_stone",
    "minecraft:clay_ball": "minecraft:brick",
    "minecraft:clay": "minecraft:hardened_clay",
    "minecraft:cactus": "minecraft:green_dye",
    "minecraft:potato": "minecraft:baked_potato",
    "minecraft:beef": "minecraft:cooked_beef",
    "minecraft:porkchop": "minecraft:cooked_porkchop",
    "minecraft:chicken": "minecraft:cooked_chicken",
    "minecraft:mutton": "minecraft:cooked_mutton",
    "minecraft:rabbit": "minecraft:cooked_rabbit",
    "minecraft:cod": "minecraft:cooked_cod",
    "minecraft:salmon": "minecraft:cooked_salmon",
    "minecraft:kelp": "minecraft:dried_kelp",
    "cl:po_ferro": "minecraft:iron_ingot", "cl:po_ouro": "minecraft:gold_ingot", "cl:po_cobre": "minecraft:copper_ingot", "cl:po_estanho": "cl:lingote_estanho",
    // 1.51.0: o chumbo do Mekanism.
    "cl:po_chumbo": "cl:lingote_chumbo", "cl:chumbo_bruto": "cl:lingote_chumbo", "cl:minerio_chumbo": "cl:lingote_chumbo", "cl:minerio_chumbo_profundo": "cl:lingote_chumbo",
    // 1.52.0: urânio, ósmio e estanho do Mekanism.
    "cl:po_uranio": "cl:lingote_uranio", "cl:uranio_bruto": "cl:lingote_uranio", "cl:minerio_uranio": "cl:lingote_uranio", "cl:minerio_uranio_profundo": "cl:lingote_uranio",
    "cl:po_osmio": "cl:lingote_osmio", "cl:osmio_bruto": "cl:lingote_osmio", "cl:minerio_osmio": "cl:lingote_osmio", "cl:minerio_osmio_profundo": "cl:lingote_osmio",
    "cl:estanho_bruto": "cl:lingote_estanho", "cl:minerio_estanho": "cl:lingote_estanho", "cl:minerio_estanho_profundo": "cl:lingote_estanho",
    "cl:argamassa": "cl:tijolo_refratario",
    "cl:cadinho_cru": "cl:cadinho",
    "cl:bicho_seda": "cl:bicho_seda_cozido",
    "cl:agua_impropria": "cl:agua_boa",
    "cl:agua_muito_suja": "cl:agua_boa",
    "cl:agua_suja": "cl:agua_boa",
    "minecraft:potion": "cl:agua_boa",
    "minecraft:oak_log": "minecraft:charcoal",
    "minecraft:spruce_log": "minecraft:charcoal",
    "minecraft:birch_log": "minecraft:charcoal",
    "minecraft:jungle_log": "minecraft:charcoal",
    "minecraft:acacia_log": "minecraft:charcoal",
    "minecraft:dark_oak_log": "minecraft:charcoal",
    "minecraft:mangrove_log": "minecraft:charcoal",
    "minecraft:cherry_log": "minecraft:charcoal",
  } as Readonly<Record<string, string>>,
  fornalhaCE: 40,
  fornalhaPorCiclo: 2,
  // Fundidora de Indução: duas entradas -> lingotes. Minério + areia rende o dobro (3.200 RF).
  fundidora: [
    { entra: [["minecraft:copper_ingot", 3], ["cl:lingote_estanho", 1]], sai: ["cl:lingote_bronze", 4], ce: 40 },
    { entra: [["minecraft:iron_ingot", 1], ["minecraft:coal", 1]], sai: ["cl:lingote_aco", 1], ce: 40 },
    { entra: [["minecraft:iron_ingot", 1], ["minecraft:charcoal", 1]], sai: ["cl:lingote_aco", 1], ce: 40 },
    { entra: [["minecraft:raw_iron", 1], ["minecraft:sand", 1]], sai: ["minecraft:iron_ingot", 2], ce: 80 },
    { entra: [["minecraft:raw_gold", 1], ["minecraft:sand", 1]], sai: ["minecraft:gold_ingot", 2], ce: 80 },
    { entra: [["minecraft:raw_copper", 1], ["minecraft:sand", 1]], sai: ["minecraft:copper_ingot", 2], ce: 80 },
  ] as ReadonlyArray<{ entra: ReadonlyArray<readonly [string, number]>; sai: readonly [string, number]; ce: number }>,
  // Serraria: tora -> 6 tábuas + serragem (800 RF = 20 cE).
  serraria: {
    "minecraft:oak_log": "minecraft:oak_planks", "minecraft:stripped_oak_log": "minecraft:oak_planks",
    "minecraft:spruce_log": "minecraft:spruce_planks", "minecraft:stripped_spruce_log": "minecraft:spruce_planks",
    "minecraft:birch_log": "minecraft:birch_planks", "minecraft:stripped_birch_log": "minecraft:birch_planks",
    "minecraft:jungle_log": "minecraft:jungle_planks", "minecraft:stripped_jungle_log": "minecraft:jungle_planks",
    "minecraft:acacia_log": "minecraft:acacia_planks", "minecraft:stripped_acacia_log": "minecraft:acacia_planks",
    "minecraft:dark_oak_log": "minecraft:dark_oak_planks", "minecraft:stripped_dark_oak_log": "minecraft:dark_oak_planks",
    "minecraft:mangrove_log": "minecraft:mangrove_planks", "minecraft:stripped_mangrove_log": "minecraft:mangrove_planks",
    "minecraft:cherry_log": "minecraft:cherry_planks", "minecraft:stripped_cherry_log": "minecraft:cherry_planks",
  } as Readonly<Record<string, string>>,
  serrariaCE: 20,
  serragemChance: 0.25,
  extrusoraPorCiclo: 1, // pedregulho por ciclo, sem energia
  precipitadorBolas: 4, // bolas de neve por ciclo
  precipitadorCE: 50,
  dinamo: { porCiclo: 2, max: 400, combustivel: { "minecraft:redstone": 16, "minecraft:redstone_block": 144 } as Readonly<Record<string, number>> },
} as const;

// Fase 18: Applied Energistics 1 + ExtraCells (scripts/armazenamento/ae.ts) e AutoPackager (scripts/maquinas/empacotador.ts).
export const AE = {
  maxTipos: 63,
  alcanceSemFio: 32, // blocos do Ponto de Acesso
  aguaMax: 768, // garrafas na Célula de Água (256 baldes)
} as const;
// AutoPackager: compacta 2x2 e 3x3 (primeiro 2x2... aqui pela tabela). 1.000 RF (25 cE) por compactação.
export const EMPACOTADOR = {
  ce: 25,
  porCiclo: 8,
  receitas: [
    ["minecraft:iron_ingot", 9, "minecraft:iron_block"],
    ["minecraft:gold_ingot", 9, "minecraft:gold_block"],
    ["minecraft:copper_ingot", 9, "minecraft:copper_block"],
    ["minecraft:diamond", 9, "minecraft:diamond_block"],
    ["minecraft:emerald", 9, "minecraft:emerald_block"],
    ["minecraft:lapis_lazuli", 9, "minecraft:lapis_block"],
    ["minecraft:redstone", 9, "minecraft:redstone_block"],
    ["minecraft:coal", 9, "minecraft:coal_block"],
    ["minecraft:iron_nugget", 9, "minecraft:iron_ingot"],
    ["minecraft:gold_nugget", 9, "minecraft:gold_ingot"],
    ["minecraft:wheat", 9, "minecraft:hay_block"],
    ["minecraft:bone_meal", 9, "minecraft:bone_block"],
    ["minecraft:slime_ball", 9, "minecraft:slime"],
    ["minecraft:dried_kelp", 9, "minecraft:dried_kelp_block"],
    ["minecraft:melon_slice", 9, "minecraft:melon_block"],
    ["minecraft:raw_iron", 9, "minecraft:raw_iron_block"],
    ["minecraft:raw_gold", 9, "minecraft:raw_gold_block"],
    ["minecraft:raw_copper", 9, "minecraft:raw_copper_block"],
    ["cl:lingote_bronze", 9, "cl:bloco_bronze"],
    ["cl:lingote_aco", 9, "cl:bloco_aco"],
    ["cl:lingote_estanho", 9, "cl:bloco_estanho"],
    ["cl:lingote_yellorium", 9, "cl:bloco_yellorium"],
    ["cl:barra_grafite", 9, "cl:bloco_grafite"],
    ["minecraft:snowball", 4, "minecraft:snow"],
    ["minecraft:sand", 4, "minecraft:sandstone"],
    ["minecraft:clay_ball", 4, "minecraft:clay"],
    ["minecraft:glowstone_dust", 4, "minecraft:glowstone"],
    ["minecraft:quartz", 4, "minecraft:quartz_block"],
    ["minecraft:string", 4, "minecraft:white_wool"],
    ["cl:pedrinha", 4, "minecraft:cobblestone"],
    ["minecraft:brick", 4, "minecraft:brick_block"],
    ["cl:tijolo_refratario", 4, "cl:tijolos_refratarios"],
  ] as ReadonlyArray<readonly [string, number, string]>,
} as const;

// Fase 19: MineFactory Reloaded (scripts/maquinas/mfr.ts). Ciclo de 5 s; custos em cE (100 cE = 1 E = 4.000 RF).
// Área: quadrado de lado 2 × alcance + 1 na frente da máquina (o Esgoto fica no meio da área dele).
export const MFR = {
  alcanceBase: 1,
  alcanceMax: 5, // com o Upgrade de Alcance +4 ou +5 (limite do celular)
  plantarCE: 4, plantarPorCiclo: 9,
  colherCE: 6, colherPorCiclo: 16, arvoreMax: 64,
  adubarCE: 24,
  ordenharCE: 8,
  triturarCE: 80, triturarDano: 8, triturarMax: 3, xpACada: 3,
  quebrarCE: 10, colocarCE: 10,
  esgotoPorAnimal: 25, esgotoMax: 4000, esgotoPorFertilizante: 100, compostarCE: 20,
  resinaColheita: 0.25, // colheitadeira em tora ou cacto
  resinaMao: 0.1, // quebrando tora ou cacto à mão
  sementes: {
    "minecraft:wheat_seeds": "minecraft:wheat", "minecraft:carrot": "minecraft:carrots", "minecraft:potato": "minecraft:potatoes",
    "minecraft:beetroot_seeds": "minecraft:beetroot", "minecraft:melon_seeds": "minecraft:melon_stem", "minecraft:pumpkin_seeds": "minecraft:pumpkin_stem",
  } as Readonly<Record<string, string>>,
  mudas: ["oak_sapling", "spruce_sapling", "birch_sapling", "jungle_sapling", "acacia_sapling", "dark_oak_sapling", "cherry_sapling"].map((m) => `minecraft:${m}`),
  maduras: ["minecraft:wheat", "minecraft:carrots", "minecraft:potatoes", "minecraft:beetroot"],
  inteiras: ["minecraft:melon_block", "minecraft:pumpkin"], // colhe o bloco todo (o caule fica)
} as const;

// Fase 20: PneumaticCraft (scripts/maquinas/pneumatic.ts). Ar em mL; pressão (bar) = ar ÷ volume.
export const PNEUMATIC = {
  mlPorSegundo: 200, // compressor queimando (10 mL/t no PneumaticCraft)
  volumeCompressor: 5000,
  // 1.44.0 (PneumaticCraft: Repressurized 8.2, PneumaticValues e data/pneumaticcraft/recipe/pneumaticcraft_fuels):
  mlPorSegundoAvancado: 1000, // Compressor de Ar Avançado: 50 mL/t
  volumeCompressorAvancado: 10000,
  // Compressor Líquido: [mL de ar por balde, taxa de queima]
  liquidos: {
    "cl:balde_biodiesel": [1000000, 0.8], "cl:balde_combustivel": [1000000, 0.8], "cl:balde_petroleo": [200000, 0.25], "cl:balde_etanol": [400000, 1],
  } as Readonly<Record<string, readonly [number, number]>>,
  volumeTubo: 1000,
  volumeTuboAvancado: 4000,
  volumePorBlocoInterno: 16000, // câmara de pressão
  perigo: { comum: 5, avancado: 20 }, // acima disso os tubos podem estourar
  critico: { comum: 7, avancado: 25 }, // o compressor não passa disso
  chanceExplosao: 0.05, // por segundo, acima do perigo
  maxBlocosRede: 128,
  combustivel: {
    "minecraft:coal": 80, "minecraft:charcoal": 80, "minecraft:coal_block": 800, "minecraft:blaze_rod": 120, "minecraft:lava_bucket": 1000,
    "minecraft:oak_log": 15, "minecraft:birch_log": 15, "minecraft:acacia_log": 15, "minecraft:spruce_log": 15, "minecraft:oak_planks": 15, "minecraft:stick": 5, "minecraft:dried_kelp_block": 200,
  } as Readonly<Record<string, number>>, // segundos de queima
  // Receitas da câmara: tudo jogado dentro (ou pela interface); "bar" é a pressão mínima.
  receitas: [
    { entra: [["minecraft:iron_ingot", 1]], sai: ["cl:lingote_ferro_comprimido", 1], bar: 2 },
    { entra: [["minecraft:iron_block", 1]], sai: ["cl:bloco_ferro_comprimido", 1], bar: 2 },
    { entra: [["minecraft:coal_block", 8]], sai: ["minecraft:diamond", 1], bar: 4 },
    { entra: [["cl:folha_plastico", 1], ["minecraft:copper_ingot", 1]], sai: ["cl:placa_circuito_vazia", 1], bar: 1.5 },
    { entra: [["minecraft:redstone", 1], ["cl:lingote_ferro_comprimido", 1]], sai: ["cl:transistor", 1], bar: 1 },
    { entra: [["minecraft:redstone", 1], ["minecraft:clay_ball", 1], ["cl:lingote_ferro_comprimido", 1]], sai: ["cl:capacitor", 1], bar: 1 },
    // 1.44.0: receitas novas da câmara do PneumaticCraft: Repressurized 8.2 (data/pneumaticcraft/recipe/pressure_chamber).
    { entra: [["minecraft:packed_ice", 4]], sai: ["minecraft:blue_ice", 1], bar: 2.5 },
    { entra: [["minecraft:ice", 4]], sai: ["minecraft:packed_ice", 1], bar: 2 },
    { entra: [["minecraft:snow", 4]], sai: ["minecraft:ice", 1], bar: 1.5 },
    { entra: [["minecraft:stone", 1]], sai: ["cl:pedra_comprimida", 1], bar: 1 },
    { entra: [["minecraft:wheat", 1]], sai: ["cl:farinha", 3], bar: 1.5 },
    { entra: [["minecraft:gold_ingot", 1], ["minecraft:redstone", 2]], sai: ["cl:pa_turbina_pneumatica", 1], bar: 1 },
  ] as ReadonlyArray<{ entra: ReadonlyArray<readonly [string, number]>; sai: readonly [string, number]; bar: number }>,
} as const;

// Fase 21: Sync (scripts/maquinas/sync.ts).
export const SYNC = {
  custoCE: 600, // 6 E = 24.000 RF (48.000 PW no Sync)
  amostraSangue: 4, // 2 corações
  esteira: { "minecraft:pig": 25, "minecraft:wolf": 50 } as Readonly<Record<string, number>>, // cE por ciclo de 5 s
} as const;

// Fase 22: Big Reactors (scripts/maquinas/reator.ts). Ciclo de 5 s; fórmula fechada no lugar da simulação de calor.
// Energia por ciclo = barras × base × moderador × (1 − inserção), com combustível; ×2 com refrigeração.
export const REATOR = {
  ladoMin: 3,
  ladoMax: 7,
  base: 6.75, // E por barra de combustível por ciclo (3x3x3 com 1 barra ≈ 270 RF/t)
  consumo: 10, // mB de combustível por barra por ciclo (1 lingote = 1.000 mB)
  porBarra: 4000, // mB de combustível que cabem por barra
  moderador: {
    "minecraft:air": 1.1, "minecraft:water": 1.33, "cl:bloco_grafite": 2.0,
    // 1.36.0: os moderadores do Extreme Reactors 2.4 (a "moderação" de ReactorGameData.java).
    "minecraft:iron_block": 1.40, "minecraft:gold_block": 1.45, "minecraft:diamond_block": 1.50, "minecraft:emerald_block": 1.50,
    "minecraft:netherite_block": 1.65, "minecraft:copper_block": 1.40, "minecraft:glass": 1.10, "cl:bloco_bronze": 1.41, "cl:bloco_aco": 1.42,
    "cl:bloco_estanho": 1.38,
  } as Readonly<Record<string, number>>,
  combustivel: { "cl:lingote_yellorium": 1000, "cl:lingote_blutonio": 1000 } as Readonly<Record<string, number>>,
  refrigeracaoCiclos: 10, // 1 balde de água a cada 10 ciclos dobra a energia
  bufferMax: 200, // E guardados no reator sem tomada
  reprocessadorCE: 50,
} as const;

// 1.36.0: turbina do Extreme Reactors 2.4 (scripts/maquinas/turbina.ts). Bobinas: [eficiência, bônus] de
// TurbineGameData.java; cada pá passa até 25 mB/t; o vapor rende 10 RF por mB na eficiência 1. O reator em
// refrigeração ativa manda vapor em vez de energia: 1 mB para cada 2 RF que daria (com as pás e boas bobinas, a
// turbina tira bem mais que o reator sozinho, como no mod).
export const TURBINA = {
  ladoMin: 3,
  ladoMax: 9,
  mbPorPa: 25,
  rfPorMb: 10,
  vaporPorRf: 0.5,
  bobinas: {
    "minecraft:iron_block": [1.0, 1.0], "minecraft:copper_block": [1.2, 1.0], "cl:bloco_estanho": [1.1, 1.0], "cl:bloco_bronze": [1.4, 1.0],
    "cl:bloco_aco": [1.5, 1.0], "cl:bloco_cobalto": [1.2, 1.0], "minecraft:gold_block": [2.0, 1.0], "minecraft:netherite_block": [2.2, 1.02],
    "cl:bloco_manyullyn": [3.5, 1.0], "cl:bloco_ludicrita": [5.23, 1.03939], "cl:bloco_ridiculita": [7.47, 1.2055], "cl:bloco_inanita": [9.76, 1.3],
  } as Readonly<Record<string, readonly [number, number]>>,
} as const;

// Fase 14: plantações do HarvestCraft (scripts/blocos/plantacao.ts). A cada minecraft:tick (30 a 60 s)
// a planta sobe 1 estágio (0 → 2) com chance = base × HO × bioma × água; com luz menor que luzMin não cresce.
export const PLANTACAO = {
  chance: 0.5,
  hungerOverhaul: 0.25, // HO: plantações crescem 4× mais devagar
  biomaErrado: 0.5, // fora do deserto para a fruta do cacto; no deserto para as outras
  terraSeca: 0.5, // terra arada sem água
  luzMin: 9,
  colheita: [1, 3], // HO: colheita menor (na colheita com a mão e ao quebrar madura)
  farinhaOsso: 1 / 3, // chance de subir 1 estágio (no Difícil não funciona, como no HO)
} as const;

// ---- Fase 4: comida e vida ----

// Sede = hidratação do EnviroMine (scripts/jogador/sede.ts): 0 a 100, conferida a cada 30 ticks.
// O mundo todo é deserto: conta sempre como bioma seco (e "seco de dia").
export const SEDE = {
  max: 100,
  // 1.1.0: a água do corpo cai mais devagar (uns 30 min de jogo de 100 a 0 parado; ~19 min suando ao sol).
  porAtualizacao: { base: 0.03, seco: 0.02, secoDia: 0.03, suor: 0.05, correndo: 0.03, efeitoFome: 0.1 },
  fracaAbaixoDe: 10, // fraqueza, fadiga e lentidão
  danoEmZero: 4, // por atualização (1,5 s)
  // Comidas que também mexem na hidratação (EnviroMine): as águas ficam em AGUAS.
  bebidas: {
    "minecraft:milk_bucket": 10,
    "minecraft:honey_bottle": 10,
    [`${NS}:fruta_cacto`]: 10, // fruta suculenta do deserto (valor de projeto, entre a maçã e o leite)
    "minecraft:melon_slice": 5,
    "minecraft:sweet_berries": 5,
    ...BEBIDAS_HC, // sopas e sucos do HarvestCraft
    "minecraft:apple": 5,
    "minecraft:carrot": 5,
    "minecraft:golden_carrot": 5,
    "minecraft:mushroom_stew": 5,
    "minecraft:beetroot_soup": 5,
    "minecraft:rabbit_stew": 5,
    "minecraft:pumpkin_pie": 5,
    "minecraft:golden_apple": 10,
    "minecraft:rotten_flesh": -5,
    "minecraft:spider_eye": -5,
    "minecraft:poisonous_potato": -5,
  } as Readonly<Record<string, number>>,
} as const;

// Fruta do cacto: chance de cair ao quebrar um cacto.
export const FRUTA_CACTO_CHANCE = 0.3;

// Cápsulas de carga (scripts/mundo/capsulas.ts): 1.59.0: uma a cada 10 dias, numa hora sorteada (de dia ou de
// noite), a partir do dia 1, perto de um jogador. Trazem um casal de animais e um barril com o que está abaixo.
export const CAPSULA = {
  intervaloDias: 10,
  primeiroDia: 1,
  distanciaMin: 20,
  distanciaMax: 48,
  achouRaio: 5, // chegar a tantos blocos dela conta como "encontrada"
  animais: ["minecraft:cow", "minecraft:sheep", "minecraft:chicken", "minecraft:pig", "minecraft:rabbit"], // 1.64.0: o coelho
  saque: [
    { item: "minecraft:glass_bottle", min: 2, max: 4, chance: 0.9 },
    { item: "cl:agua_boa", min: 1, max: 3, chance: 0.6 },
    { item: "cl:agua_excelente", min: 1, max: 1, chance: 0.15 },
    { item: "minecraft:bread", min: 2, max: 4, chance: 0.7 },
    { item: "minecraft:carrot", min: 1, max: 3, chance: 0.45 },
    { item: "minecraft:potato", min: 1, max: 3, chance: 0.45 },
    { item: "minecraft:sweet_berries", min: 2, max: 4, chance: 0.35 },
    { item: "minecraft:melon_seeds", min: 1, max: 2, chance: 0.35 },
    { item: "minecraft:pumpkin_seeds", min: 1, max: 2, chance: 0.3 },
    { item: "minecraft:beetroot_seeds", min: 2, max: 4, chance: 0.35 },
    { item: "minecraft:egg", min: 2, max: 4, chance: 0.3 },
    { item: "minecraft:apple", min: 1, max: 3, chance: 0.3 },
    { item: "minecraft:birch_sapling", min: 1, max: 2, chance: 0.25 },
    { item: "minecraft:string", min: 2, max: 5, chance: 0.4 },
    { item: "minecraft:lead", min: 1, max: 2, chance: 0.4 },
    { item: "minecraft:iron_ingot", min: 1, max: 3, chance: 0.3 },
    { item: "minecraft:copper_ingot", min: 2, max: 5, chance: 0.3 },
    { item: "minecraft:name_tag", min: 1, max: 1, chance: 0.05 },
    { item: "minecraft:diamond", min: 1, max: 1, chance: 0.03 },
  ],
} as const;

// Temperatura do corpo do EnviroMine (scripts/jogador/temperatura.ts), em °C. A cada 30 ticks o corpo
// anda em direção à temperatura do ar com passo velocidade × (|corpo − ar| / 10, se a diferença > 10).
export const TEMPERATURA = {
  normal: 37,
  // 1.1.0: mais leve que o EnviroMine. O sol esquenta menos (50 °C) e a sombra refresca de verdade (36 °C);
  // um corpo acima de 37 °C esfria rápido fora do sol (descidaQuente), a água esfria bem mais.
  ar: { dia: 50, noiteDivisor: 9, sombra: -14, agua: -5, dormindo: 5, correndo: 2, chamasMin: 75 },
  velocidade: { subida: 0.001, subidaSeco: 0.004, descida: 0.001, descidaQuente: 0.01, descidaAgua: 0.05, correndoMin: 0.01, chamas: 0.1, fonteForte: 5 },
  suor: { aPartirDe: 38.02, hidratacaoMin: 75, esfria: 0.01 },
  // Fontes de calor (pega a maior; cai com a distância: t × (1 − d²/75)). Fonte mais quente que o ar:
  // ar = (ar + fonte)/2; passando de ar + 5, o corpo esquenta 5× mais rápido.
  fontes: {
    "minecraft:lava": 200, "minecraft:flowing_lava": 200, "minecraft:fire": 100, "minecraft:soul_fire": 100,
    "minecraft:campfire": 100, "minecraft:soul_campfire": 100, "minecraft:torch": 75, "minecraft:lit_furnace": 75,
    "minecraft:lit_blast_furnace": 75, "minecraft:lit_smoker": 75, "minecraft:netherrack": 50, "minecraft:magma": 75,
    [`${NS}:gerador`]: 75,
  } as Readonly<Record<string, number>>,
  raioFontes: { h: 4, v: 2 },
  quedaDistancia: 75,
  // Calor da terra (abaixo de 16 blocos da superfície): o EnviroMine soma 20 × (1 − Y/48) em biomas quentes.
  geotermico: 20,
  // Armadura por peça: soma (°C) e multiplicador; ferro esquenta ao sol, diamante refresca.
  armadura: {
    leather: { soma: [1, 1, 1], mult: [1, 1, 1] },
    iron: { soma: [-0.5, 0, 2.5], mult: [1, 1, 1.1] },
    golden: { soma: [0, 0, 0], mult: [1, 1, 1.2] },
    diamond: { soma: [0, 0, 0], mult: [1.1, 1, 0.9] },
  } as Readonly<Record<string, { soma: readonly [number, number, number]; mult: readonly [number, number, number] }>>, // [noite, sombra, sol]
  insolacao: [39, 41, 43],
  hipotermia: [35, 32, 30],
  danoExtremo: 4, // no nível III, com 50% de chance por atualização
  congelamento: { arMax: 10, corpoMax: 35, corpoSempre: 30, nivel1: 120, nivel2: 240, chanceSoltar: 1 / 20 },
  // Comida e bebida (°C): sopa/torta/carne cozida/batata assada esquentam; frutas refrescam.
  comida: {
    "minecraft:mushroom_stew": 0.05, "minecraft:beetroot_soup": 0.05, "minecraft:rabbit_stew": 0.05, "minecraft:pumpkin_pie": 0.05,
    "minecraft:cooked_beef": 0.05, "minecraft:cooked_porkchop": 0.05, "minecraft:cooked_chicken": 0.05, "minecraft:cooked_mutton": 0.05,
    "minecraft:baked_potato": 0.05, "minecraft:melon_slice": -0.01, "minecraft:carrot": -0.01, "minecraft:apple": -0.01, "minecraft:golden_carrot": -0.01,
    ...TEMPERATURA_HC,
  } as Readonly<Record<string, number>>,
  comidaTeto: 40,
} as const;

// Qualidades de água (scripts/jogador/aguas.ts), com os números do EnviroMine (hidratação 0 a 100):
//   excelente = água fria (+25, esfria 0,1 °C até 30,1); boa = limpa (+25, esfria 0,05 até 37,05);
//   suja = suja (+25, Fome e Veneno 25%); muito suja = pior que a suja (valor de projeto);
//   imprópria = SALGADA (+10 e depois Desidratação: −1 por atualização por 30 s, ≈ −20).
// "direto" = beber direto do condensador ou da poça (EnviroMine: +10, salgada +5).
// A garrafa de água do jogo (minecraft:potion) vem de fonte de água: no Crash Landing toda fonte é salgada.
export type Efeito = { id: string; segundos: number; chance: number; nivel?: number };
export type Agua = { agua: number; direto: number; esfria: number; piso: number; efeitos: ReadonlyArray<Efeito>; desidrata?: number };
const SALGADA: Agua = { agua: 10, direto: 5, esfria: 0, piso: 37, efeitos: [], desidrata: 20 };
export const AGUAS: Readonly<Record<string, Agua>> = {
  [`${NS}:agua_excelente`]: { agua: 25, direto: 10, esfria: 1, piso: 30.1, efeitos: [{ id: "regeneration", segundos: 5, chance: 1 }] },
  [`${NS}:agua_boa`]: { agua: 25, direto: 10, esfria: 0.5, piso: 37.05, efeitos: [] },
  [`${NS}:agua_suja`]: { agua: 25, direto: 10, esfria: 0.2, piso: 37, efeitos: [{ id: "hunger", segundos: 30, chance: 0.25 }, { id: "poison", segundos: 10, chance: 0.25 }] },
  [`${NS}:agua_muito_suja`]: {
    agua: 15, direto: 5, esfria: 0, piso: 37,
    efeitos: [{ id: "nausea", segundos: 10, chance: 0.8 }, { id: "poison", segundos: 10, chance: 0.5 }, { id: "hunger", segundos: 30, chance: 0.5 }],
  },
  [`${NS}:agua_impropria`]: SALGADA,
  "minecraft:potion": SALGADA,
};

// Beber direto de uma poça/fonte de água (agachado dentro da água, 1 gole a cada 2 s): é salgada.
export const POCA = SALGADA;

// Husks e zumbis carregam cantis velhos: chance de soltar água ruim ao morrer.
export const AGUA_DOS_MONSTROS: ReadonlyArray<{ item: string; chance: number }> = [
  { item: "cl:agua_muito_suja", chance: 0.06 },
  { item: "cl:agua_impropria", chance: 0.05 },
];

// ---- Fase 5: energia (scripts/util/rede.ts e scripts/blocos/energia.ts) ----
// Unidades de energia ("E") ficam guardadas nas baterias. Geradores mandam para a bateria
// mais próxima que tenha espaço; máquinas puxam da mais próxima que tenha carga.
// "Próxima" = encostada ou ligada por cabos (até rede.maxBlocos blocos de cabo).
export const ENERGIA = {
  // Na tela a energia aparece em RF (Redstone Flux, como no Thermal Expansion). Por dentro, a bateria
  // guarda "unidades" de 4.000 RF: o ciclo das máquinas é de 100 ticks, então 1 unidade por ciclo
  // = 40 RF/t (um painel solar), 2 = 80 RF/t (o gerador, igual ao Steam Dynamo), e o carvão (4 ciclos
  // de 2) dá 32.000 RF, como no Thermal Expansion 3.
  rfPorUnidade: 4000,
  ticksPorCiclo: 100,
  bateriaMax: 15, // E por bateria (o jogo aceita no máximo 16 valores por estado de bloco: 0 a 15)
  painelPorCiclo: 1, // E a cada 5 s, de dia, com céu aberto em cima do painel
  geradorPorCiclo: 2, // E a cada 5 s, gastando 1 de combustível
  // Moinho de vento: dia e noite, se os 4 lados estiverem livres (ar). Mais alto = mais vento.
  moinho: [
    { yMin: 75, porCiclo: 3 },
    { yMin: 60, porCiclo: 2 },
    { yMin: 50, porCiclo: 1 },
  ],
  geradorMax: 15, // combustível guardado no gerador (mesmo limite de 16 valores: 0 a 15)
  combustivel: {
    "minecraft:coal": 4,
    "minecraft:charcoal": 4,
    "minecraft:coal_block": 15,
    "minecraft:oak_log": 2,
    "minecraft:birch_log": 2,
    "minecraft:acacia_log": 2,
    "minecraft:oak_planks": 1,
    "minecraft:birch_planks": 1,
    "minecraft:acacia_planks": 1,
    "minecraft:stick": 1,
    "minecraft:dried_kelp_block": 8,
  } as Readonly<Record<string, number>>,
  peneiraPorE: 2, // a peneira automática peneira 2 blocos por E (a cada 5 s)
  rede: { maxBlocos: 64 },
  avisoRaio: 24, // jogador a até tantos blocos de uma máquina automática ganha o progresso das missões
} as const;

// ---- Fase 6: exploração e perigos ----

export type LinhaSaque = { item: string; min: number; max: number; chance: number };

// Cidades abandonadas (scripts/mundo/cidade.ts). O mapa é dividido em células de
// "celula" × "celula" chunks; cada célula tem uma cidade (menos a da nave) de
// (2·raio+1)² chunks, cada chunk um quarteirão: prédio, ruína ou, no centro, a torre de rádio.
export const CIDADE = {
  celula: 40, // chunks (640 blocos)
  raio: 3, // chunks em volta do centro (cidade de 7×7 chunks, 112×112 blocos)
  margem: 6, // a cidade fica inteira dentro da célula
  distanciaNave: 18, // nenhuma cidade a menos de tantos chunks da nave
  bordaPlana: 32, // blocos sem dunas em volta da cidade
  andaresMin: 2,
  andaresMax: 9, // perto do centro; diminui para as bordas
  chanceRuina: 0.2, // quarteirão só com escombros
  chanceBauPorAndar: 0.4,
  chanceMoveis: 0.6, // andar com móveis largados
  parede: "minecraft:cracked_stone_bricks",
  piso: "minecraft:stone_bricks",
  remendos: ["minecraft:stone_bricks", "minecraft:mossy_stone_bricks", "minecraft:cobblestone", "minecraft:andesite"],
  entulho: ["minecraft:cobblestone", "minecraft:gravel", "minecraft:cracked_stone_bricks", "minecraft:stone_brick_slab"],
  carpetes: ["minecraft:brown_carpet", "minecraft:gray_carpet", "minecraft:light_gray_carpet", "minecraft:red_carpet", "minecraft:white_carpet"],
  // Chão: o resto é areia.
  chao: {
    arenito: 0.35,
    pedra: 0.1,
    blocosArenito: ["minecraft:sandstone", "minecraft:smooth_sandstone", "minecraft:cut_sandstone"],
    blocosPedra: ["minecraft:polished_andesite", "minecraft:cracked_stone_bricks", "minecraft:cobblestone"],
  },
} as const;

export const CIDADE_SAQUE: ReadonlyArray<LinhaSaque> = [
  { item: "minecraft:iron_ingot", min: 1, max: 4, chance: 0.5 },
  { item: "minecraft:copper_ingot", min: 2, max: 6, chance: 0.5 },
  { item: "minecraft:redstone", min: 2, max: 6, chance: 0.4 },
  { item: "minecraft:glass_bottle", min: 1, max: 3, chance: 0.4 },
  { item: "cl:agua_boa", min: 1, max: 2, chance: 0.4 },
  { item: "cl:agua_suja", min: 1, max: 3, chance: 0.3 },
  { item: "minecraft:bread", min: 1, max: 3, chance: 0.35 },
  { item: "minecraft:paper", min: 2, max: 6, chance: 0.3 },
  { item: "cl:circuito", min: 1, max: 1, chance: 0.12 },
  { item: "minecraft:book", min: 1, max: 2, chance: 0.15 },
  { item: "minecraft:torch", min: 4, max: 10, chance: 0.35 },
  { item: "minecraft:leather_helmet", min: 1, max: 1, chance: 0.1 },
  { item: "minecraft:iron_pickaxe", min: 1, max: 1, chance: 0.05 },
  { item: "minecraft:gold_ingot", min: 1, max: 2, chance: 0.1 },
  { item: "minecraft:diamond", min: 1, max: 1, chance: 0.03 },
  // Fase 22 (Big Reactors): controlador e tomada só se acham nas ruínas, não têm receita.
  { item: "cl:controlador_reator", min: 1, max: 1, chance: 0.04 },
  { item: "cl:tomada_energia", min: 1, max: 1, chance: 0.05 },
];
export const TORRE_SAQUE: ReadonlyArray<LinhaSaque> = [
  { item: "minecraft:diamond", min: 1, max: 3, chance: 1 },
  { item: "minecraft:iron_ingot", min: 4, max: 8, chance: 1 },
  { item: "minecraft:redstone", min: 8, max: 16, chance: 1 },
  { item: "minecraft:golden_apple", min: 1, max: 1, chance: 0.5 },
  { item: "cl:agua_excelente", min: 2, max: 3, chance: 1 },
  { item: "cl:controlador_reator", min: 1, max: 1, chance: 0.5 },
  { item: "cl:tomada_energia", min: 1, max: 2, chance: 0.5 },
];

// Masmorras (scripts/mundo/masmorra.ts): salas escondidas no subsolo com gerador de monstros.
export const MASMORRA = {
  chance: 0.04, // por chunk (fora das cidades)
  chanceFunda: 0.35, // das masmorras, quantas ficam na ardósia (mais perigosas e mais ricas)
  chancePoco: 0.5, // das comuns, quantas têm um poço até a superfície (anel de arenito entalhado)
  yComum: [12, 26],
  yFunda: [-45, -25],
} as const;
export const MASMORRA_SAQUE: ReadonlyArray<LinhaSaque> = [
  { item: "minecraft:bone", min: 2, max: 6, chance: 0.8 },
  { item: "minecraft:iron_ingot", min: 2, max: 5, chance: 0.6 },
  { item: "minecraft:gold_ingot", min: 1, max: 3, chance: 0.35 },
  { item: "minecraft:redstone", min: 2, max: 6, chance: 0.4 },
  { item: "minecraft:saddle", min: 1, max: 1, chance: 0.15 },
  { item: "minecraft:name_tag", min: 1, max: 1, chance: 0.1 },
  { item: "minecraft:melon_seeds", min: 2, max: 4, chance: 0.25 },
  { item: "cl:agua_boa", min: 1, max: 2, chance: 0.4 },
  { item: "minecraft:diamond", min: 1, max: 2, chance: 0.08 },
];
// Sorteios a mais nos baús das estruturas: um item da lista ou nada (peso "vazio"). No mundo infinito, pelas tabelas de
// saque (tools/gerar-geracao.py); nos baús que o script põe, por sortearBau (util/aleatorio.ts).
// 1.30.0: as ferramentas antigas do Tinkers 3 na pirâmide. 1.31.0: os artefatos do Artifacts (o mod põe nos baús
// das masmorras, minas, templos e pirâmides).
const ARTEFATOS_SAQUE = Object.keys(DADOS_F50.artefatos).map((id) => `${NS}:${id}`).concat([`${NS}:guarda_chuva`, `${NS}:almofada_pum`, `${NS}:bife_eterno`]);
export const SAQUE_SORTEIO: Readonly<Record<string, ReadonlyArray<{ itens: readonly string[]; vazio: number }>>> = {
  cl_piramide: [
    { itens: ["picareta_guerra", "placa_batalha", "lavador", "machado_minotauro", "panela_fusao"].map((x) => `${NS}:${x}`), vazio: 17 },
    { itens: ARTEFATOS_SAQUE, vazio: ARTEFATOS_SAQUE.length * 3 },
  ],
  cl_templo: [{ itens: ARTEFATOS_SAQUE, vazio: ARTEFATOS_SAQUE.length * 3 }],
  // 1.40.0: as sementes de Lírio Ender do Extra Utilities 2 vêm das masmorras.
  cl_masmorra: [{ itens: ARTEFATOS_SAQUE, vazio: ARTEFATOS_SAQUE.length * 5 }, { itens: [`${NS}:semente_lirio_ender`], vazio: 3 }],
  // 1.64.0: na funda, o que no jogo só há no Nether, no End e nas Câmaras de Julgamento.
  cl_masmorra_funda: [
    { itens: ARTEFATOS_SAQUE, vazio: ARTEFATOS_SAQUE.length * 2 },
    { itens: [`${NS}:semente_lirio_ender`], vazio: 2 },
    { itens: ["minecraft:netherite_upgrade_smithing_template", "minecraft:elytra", "minecraft:ancient_debris", "minecraft:breeze_rod"], vazio: 8 },
  ],
  cl_destrocos: [{ itens: ARTEFATOS_SAQUE, vazio: ARTEFATOS_SAQUE.length * 9 }],
};
export const MASMORRA_FUNDA_SAQUE: ReadonlyArray<LinhaSaque> = [
  { item: "minecraft:diamond", min: 1, max: 3, chance: 0.6 },
  { item: "minecraft:gold_ingot", min: 2, max: 6, chance: 0.7 },
  { item: "minecraft:iron_ingot", min: 4, max: 8, chance: 0.8 },
  { item: "minecraft:emerald", min: 1, max: 3, chance: 0.4 },
  { item: "minecraft:golden_apple", min: 1, max: 1, chance: 0.3 },
  { item: "minecraft:enchanted_golden_apple", min: 1, max: 1, chance: 0.02 },
  { item: "cl:agua_excelente", min: 1, max: 2, chance: 0.5 },
];

// Destroços de outras naves (peça do relevo com saque "destrocos").
export const DESTROCOS_SAQUE: ReadonlyArray<LinhaSaque> = [
  { item: "minecraft:iron_ingot", min: 2, max: 6, chance: 0.8 },
  { item: "minecraft:copper_ingot", min: 3, max: 8, chance: 0.7 },
  { item: "minecraft:redstone", min: 3, max: 8, chance: 0.6 },
  { item: "minecraft:glass", min: 2, max: 6, chance: 0.5 },
  { item: "cl:agua_boa", min: 2, max: 4, chance: 1 }, // 1.16.0: sempre água (sem balde: o condensador se faz)
  // 1.16.0: o que falta no começo (comida, linha da peneira, tochas, garrafas para a água de cacto, farinha de osso).
  { item: "minecraft:bread", min: 2, max: 4, chance: 0.6 },
  { item: "minecraft:string", min: 2, max: 4, chance: 0.5 },
  { item: "minecraft:torch", min: 4, max: 8, chance: 0.5 },
  { item: "minecraft:glass_bottle", min: 1, max: 3, chance: 0.5 },
  { item: "minecraft:bone_meal", min: 2, max: 6, chance: 0.4 },
  { item: "minecraft:gold_ingot", min: 1, max: 2, chance: 0.2 },
  { item: "cl:circuito", min: 1, max: 2, chance: 0.5 }, // placas de outra nave
  { item: "cl:placa_casco", min: 1, max: 3, chance: 0.4 },
  { item: "cl:cristal_certus", min: 1, max: 3, chance: 0.35 }, // Fase 18 (Applied Energistics)
];

// Gerador de Monstros (scripts/blocos/gerador_monstros.ts): bloco das cidades e masmorras.
export const GERADOR_MONSTROS = {
  raioJogador: 20, // só funciona com jogador a até tantos blocos
  limitePerto: 5, // não põe mais se já houver tantos monstros a até 10 blocos
  porVez: [1, 2],
  mobs: ["minecraft:husk", "cl:mumia", "cl:mumia", "minecraft:skeleton", "minecraft:spider"],
  // abaixo de y = 0. 1.64.0: o Esqueleto Wither (sem Nether, a estrela do Nether e tudo que a usa não tinham de onde sair)
  mobsFundo: ["minecraft:skeleton", "minecraft:stray", "minecraft:cave_spider", "minecraft:creeper", "cl:mumia", "minecraft:wither_skeleton"],
  blazes: ["minecraft:blaze"], // Gerador de Blazes (1.3.0)
  saque: [
    { item: "minecraft:iron_ingot", min: 1, max: 3, chance: 1 },
    { item: "minecraft:gold_nugget", min: 2, max: 6, chance: 0.8 },
    { item: "minecraft:redstone", min: 2, max: 4, chance: 0.6 },
  ] as ReadonlyArray<LinhaSaque>,
} as const;

// Golem de Areia (scripts/mundo/monstros.ts): só existe durante a tempestade de areia.
export const GOLEM_AREIA = {
  chancePorCiclo: 0.12, // a cada 2 s, por jogador ao ar livre na tempestade
  maxPerto: 2, // golens a até 48 blocos do jogador
  distanciaMin: 14,
  distanciaMax: 26,
  areiaAoDesmoronar: [2, 5], // blocos de areia que caem quando ele desmorona no fim da tempestade
} as const;

// Faraó Amaldiçoado, o chefe (scripts/mundo/farao.ts). Acorda ao tocar no Ídolo Amaldiçoado à noite.
export const FARAO = {
  raioAlvo: 28, // só age com jogador a até tantos blocos
  invocarCadaTicks: 240, // chama múmias
  invocarQtd: 3,
  maxServos: 8, // não chama mais se já houver tantos servos a até 20 blocos
  rajadaCadaTicks: 140, // rajada de areia: empurra, cega e fere quem está perto
  rajadaRaio: 7,
  rajadaDano: 5,
  tempestadeAbaixoDe: 0.5, // fração da vida: abaixo disso ele chama uma tempestade de areia (uma vez)
  noiteInicio: 13000,
  noiteFim: 23000,
} as const;

// Montadora (scripts/blocos/montadora.ts): máquina de energia que faz as peças da nave.
// Puxa os ingredientes do baú/funil EM CIMA e põe a peça no baú/funil EMBAIXO (ou solta do lado).
// Gasta 1 E a cada 5 s até juntar "energia" E; a primeira receita completa da lista é a que sai.
export type ReceitaMontadora = { resultado: string; quantidade: number; energia: number; ingredientes: ReadonlyArray<{ item: string; qtd: number }> };
export const MONTADORA: ReadonlyArray<ReceitaMontadora> = [
  {
    resultado: IDS.motorNave, quantidade: 1, energia: 15,
    ingredientes: [{ item: IDS.coracaoFarao, qtd: 1 }, { item: "minecraft:iron_block", qtd: 4 }, { item: IDS.circuito, qtd: 4 }, { item: IDS.bateria, qtd: 1 }],
  },
  {
    resultado: IDS.computadorBordo, quantidade: 1, energia: 12,
    ingredientes: [{ item: IDS.circuito, qtd: 6 }, { item: "minecraft:diamond", qtd: 1 }, { item: "minecraft:glass", qtd: 4 }, { item: "minecraft:gold_ingot", qtd: 4 }],
  },
  {
    resultado: IDS.celulaCombustivel, quantidade: 1, energia: 3,
    ingredientes: [{ item: "minecraft:coal", qtd: 4 }, { item: IDS.aguaBoa, qtd: 1 }, { item: "minecraft:iron_ingot", qtd: 1 }],
  },
  {
    resultado: IDS.circuito, quantidade: 1, energia: 2,
    ingredientes: [{ item: "minecraft:redstone", qtd: 2 }, { item: "minecraft:gold_ingot", qtd: 1 }, { item: "minecraft:copper_ingot", qtd: 1 }],
  },
  {
    resultado: IDS.placaCasco, quantidade: 1, energia: 2,
    ingredientes: [{ item: "minecraft:iron_ingot", qtd: 3 }, { item: "minecraft:copper_ingot", qtd: 2 }],
  },
  // Fase 18 (Applied Energistics): os processadores saíam daqui; desde a 1.22.0 (AE2 de hoje) saem do Inscritor.
];

// Os 4 sistemas da nave (scripts/mundo/reparo.ts), consertados no Painel da Nave.
export const SISTEMAS_NAVE: ReadonlyArray<{ id: string; pecas: ReadonlyArray<{ item: string; qtd: number }> }> = [
  { id: "casco", pecas: [{ item: IDS.placaCasco, qtd: 12 }, { item: "minecraft:glass", qtd: 8 }] },
  { id: "computador", pecas: [{ item: IDS.computadorBordo, qtd: 1 }] },
  { id: "combustivel", pecas: [{ item: IDS.celulaCombustivel, qtd: 8 }] },
  { id: "motor", pecas: [{ item: IDS.motorNave, qtd: 1 }] },
];

// Terminal de Armazenamento (scripts/blocos/terminal.ts): rede de baús tipo Applied Energistics.
export const ARMAZENAMENTO = {
  conteineres: ["minecraft:chest", "minecraft:trapped_chest", "minecraft:barrel"], // o que entra na rede
  maxConteineres: 48,
  maxBlocos: 160, // cabos/blocos de energia percorridos na busca
  energiaPorUso: 1, // E gasto ao abrir o terminal
  porPagina: 40, // itens por página na lista
} as const;

// Tempestade de areia (scripts/mundo/tempestade.ts).
export const TEMPESTADE = {
  chancePorMinuto: 1 / 45, // a qualquer hora (dia ou noite): em média uma a cada ~45 min de jogo
  pausaMinutos: 15, // depois de uma tempestade, pelo menos tanto tempo sem outra
  duracaoTicks: 15 * 60 * 20, // 1.16.1: 15 minutos (eram 25)
  sedeMultiplicador: 1.5, // a água do corpo cai mais rápido durante a tempestade
} as const;

// ---- Fase 11: Diário 2.0, Catálogo, organizador ----

// Sacolas de recompensa (como no Hardcore Questing Mode): ao abrir, sorteia um grupo pelo peso do
// nível do grupo naquele tipo de sacola e entrega todos os itens do grupo.
// Pesos por nível de grupo (colunas: comum, boa, ótima, épica, lendária), iguais aos do HQM.
export const SACOLAS = [IDS.sacolaComum, IDS.sacolaBoa, IDS.sacolaOtima, IDS.sacolaEpica, IDS.sacolaLendaria] as const;
export const SACOLA_PESOS: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  lixo: [50, 50, 50, 5, 0],
  simples: [50, 50, 50, 30, 10],
  comum: [20, 30, 40, 30, 20],
  incomum: [5, 10, 15, 20, 25],
  raro: [3, 6, 12, 18, 21],
  unico: [1, 2, 3, 4, 30],
};
export const SACOLA_GRUPOS: ReadonlyArray<{ nivel: keyof typeof SACOLA_PESOS; itens: ReadonlyArray<{ item: string; quantidade: number }> }> = [
  { nivel: "lixo", itens: [{ item: "minecraft:rotten_flesh", quantidade: 4 }, { item: "minecraft:stick", quantidade: 8 }] },
  { nivel: "lixo", itens: [{ item: "minecraft:deadbush", quantidade: 2 }, { item: "minecraft:sand", quantidade: 16 }] },
  { nivel: "lixo", itens: [{ item: "minecraft:bone", quantidade: 3 }, { item: "minecraft:string", quantidade: 2 }] },
  { nivel: "simples", itens: [{ item: "minecraft:bread", quantidade: 4 }, { item: IDS.aguaSuja, quantidade: 3 }] },
  { nivel: "simples", itens: [{ item: "minecraft:torch", quantidade: 16 }, { item: "minecraft:coal", quantidade: 4 }] },
  { nivel: "simples", itens: [{ item: "minecraft:glass_bottle", quantidade: 4 }, { item: IDS.aguaBoa, quantidade: 2 }] },
  { nivel: "comum", itens: [{ item: "minecraft:iron_ingot", quantidade: 4 }, { item: "minecraft:copper_ingot", quantidade: 6 }] },
  { nivel: "comum", itens: [{ item: IDS.aguaBoa, quantidade: 4 }, { item: "minecraft:bread", quantidade: 6 }] },
  { nivel: "comum", itens: [{ item: "minecraft:redstone", quantidade: 8 }, { item: "minecraft:gold_nugget", quantidade: 6 }] },
  { nivel: "incomum", itens: [{ item: "minecraft:gold_ingot", quantidade: 4 }, { item: "minecraft:redstone", quantidade: 12 }] },
  { nivel: "incomum", itens: [{ item: IDS.circuito, quantidade: 2 }, { item: IDS.placaCasco, quantidade: 2 }] },
  { nivel: "incomum", itens: [{ item: IDS.aguaExcelente, quantidade: 2 }, { item: "minecraft:golden_apple", quantidade: 1 }] },
  { nivel: "raro", itens: [{ item: "minecraft:diamond", quantidade: 2 }, { item: "minecraft:iron_block", quantidade: 1 }] },
  { nivel: "raro", itens: [{ item: IDS.circuito, quantidade: 4 }, { item: IDS.celulaCombustivel, quantidade: 1 }] },
  { nivel: "raro", itens: [{ item: "minecraft:emerald", quantidade: 3 }, { item: "minecraft:name_tag", quantidade: 1 }] },
  { nivel: "unico", itens: [{ item: "minecraft:diamond", quantidade: 5 }, { item: "minecraft:enchanted_golden_apple", quantidade: 1 }] },
  { nivel: "unico", itens: [{ item: "minecraft:iron_block", quantidade: 4 }, { item: IDS.computadorBordo, quantidade: 1 }] },
];

// Catálogo (estilo JEI): de que "mod" vem cada item, para o filtro "@" da busca.
// Os itens do add-on sem entrada aqui são "Pouso Forçado"; os "minecraft:" são "Minecraft".
// As próximas fases (Ex Nihilo, Tinkers...) põem os seus itens aqui.
export const ORIGEM_MOD: Record<string, string> = {};
export const CATALOGO = { porPagina: 24 } as const;
// Mods na ordem em que o jogo os apresenta: tela inicial do Catálogo e grupos do inventário criativo
// (tools/gerar-grupos.mjs lê daqui). Mods pequenos entram no mod que eles completam.
export const JUNTA_MODS: Readonly<Record<string, string>> = { "Ex Aliquo": "Ex Nihilo", ExtraCells: "Applied Energistics", AutoPackager: "JABBA" };
export const MODS: ReadonlyArray<{ mod: string; icones: ReadonlyArray<string> }> = [
  { mod: "Pouso Forçado", icones: [`${NS}:painel_nave`, `${NS}:sacola_comum`] },
  { mod: "Ex Nihilo", icones: [`${NS}:peneira`, `${NS}:martelo_madeira`, `${NS}:bicho_seda`] },
  { mod: "EnviroMine", icones: [`${NS}:camel_pack`, `${NS}:filtro`] },
  { mod: "Pam's HarvestCraft", icones: [`${NS}:panela`, `${NS}:alho`, `${NS}:semente_alho`] },
  { mod: "Hardcore Questing Mode", icones: [`${NS}:caixa_entrega`] },
  { mod: "Tinkers' Construct", icones: [`${NS}:estacao_ferramentas`, `${NS}:picareta_bronze`] },
  { mod: "Thermal Expansion", icones: [`${NS}:pulverizador`] },
  { mod: "Mekanism", icones: [`${NS}:camara_purificacao`] },
  { mod: "BuildCraft", icones: [`${NS}:pedreira`] },
  { mod: "JABBA", icones: [`${NS}:barril_armazenamento`] },
  { mod: "Applied Energistics", icones: [`${NS}:controlador_me`] },
  { mod: "MineFactory Reloaded", icones: [`${NS}:colheitadeira`] },
  { mod: "PneumaticCraft", icones: [`${NS}:compressor_ar`] },
  { mod: "Sync", icones: [`${NS}:construtor_corpos`] },
  { mod: "Big Reactors", icones: [`${NS}:controlador_reator`] },
  { mod: "Chisel", icones: [`${NS}:cinzel`, `${NS}:marmore_entalhado`] },
  { mod: "BiblioCraft", icones: [`${NS}:estante`, `${NS}:lampada_amarela`] },
  { mod: "ChickenChunks", icones: [`${NS}:carregador_chunks`] },
  { mod: "OpenBlocks", icones: [`${NS}:elevador`] },
  { mod: "Mekanism Generators", icones: [`${NS}:gerador_eolico`, `${NS}:gerador_calor`] },
  { mod: "Mekanism Additions", icones: [`${NS}:plastico_vermelho`, `${NS}:balao_azul`] },
  { mod: "Mekanism Tools", icones: [`${NS}:mk_paxel_osmio`, `${NS}:mk_picareta_osmio`] },
  { mod: "Ender IO", icones: [`${NS}:fundidora_ligas`, `${NS}:aco_negro`] },
  { mod: "Create", icones: [`${NS}:engrenagem`, `${NS}:manivela`] },
  { mod: "Farmer's Delight", icones: [`${NS}:panela_cozinha`, `${NS}:faca_ferro`] },
  { mod: "Immersive Engineering", icones: [`${NS}:forno_coque`, `${NS}:martelo_engenheiro`] },
  { mod: "Immersive Aircraft", icones: [`${NS}:biplano`, `${NS}:dirigivel`] },
  { mod: "Powah!", icones: [`${NS}:furnator_inicial`, `${NS}:orbe_energizador`] },
  { mod: "Quark", icones: [`${NS}:jaspe_tijolos`, `${NS}:picarango`] },
  { mod: "Waystones", icones: [`${NS}:pedra_caminho`, `${NS}:pedra_viagem`] },
  { mod: "Backpacks", icones: [`${NS}:mochila`] },
  { mod: "Sophisticated Backpacks", icones: [`${NS}:melhoria_ima`, `${NS}:melhoria_base`] },
  { mod: "ComputerCraft", icones: [`${NS}:robo_minerador`, `${NS}:computador`] },
  { mod: "Extra Utilities", icones: [`${NS}:varinha_construtor`, `${NS}:lixeira`] },
  { mod: "Galacticraft", icones: [`${NS}:foguete_t1`, `${NS}:bancada_nasa`] },
];

// "O que estou olhando" (estilo WAILA), na barra de ação, junto com o painel de água e temperatura.
export const OLHAR = { distanciaBloco: 6, distanciaEntidade: 8 } as const;

// ---- Fase 12: Ex Nihilo + Ex Aliquo (scripts/blocos/barril.ts, cadinho.ts, nihilo.ts) ----

export const METAIS_NIHILO = ["ferro", "ouro", "cobre"] as const;
export const ESTAGIOS_NIHILO = ["quebrado", "triturado", "po"] as const;
export const BRUTO_DO_METAL: Readonly<Record<string, string>> = { ferro: "minecraft:raw_iron", ouro: "minecraft:raw_gold", cobre: "minecraft:raw_copper" };

// Martelo: quebra o bloco e dá o próximo da cadeia pedra -> cascalho -> areia -> poeira.
// Durabilidade igual à das ferramentas do mesmo material (cobre: Ex Aliquo).
export const MARTELOS: Readonly<Record<string, number>> = {
  [`${NS}:martelo_madeira`]: 59,
  [`${NS}:martelo_pedra`]: 131,
  [`${NS}:martelo_cobre`]: 190,
  [`${NS}:martelo_ferro`]: 250,
  [`${NS}:martelo_ouro`]: 32,
  [`${NS}:martelo_diamante`]: 1561,
};
export const MARTELO: Readonly<Record<string, ReadonlyArray<Achado>>> = {
  "minecraft:cobblestone": [{ item: "minecraft:gravel", chance: 1 }],
  "minecraft:gravel": [{ item: "minecraft:sand", chance: 1 }],
  "minecraft:sand": [{ item: `${NS}:poeira`, chance: 1 }],
  "minecraft:red_sand": [{ item: `${NS}:poeira`, chance: 1 }],
  "minecraft:sandstone": [{ item: "minecraft:sand", chance: 1 }],
  "minecraft:stone": [1, 0.75, 0.75, 0.5, 0.25, 0.05].map((chance) => ({ item: `${NS}:pedrinha`, chance })),
  // 1.3.0: o netherrack (barril com lava + redstone) vira cascalho do Nether, como no Ex Nihilo.
  "minecraft:netherrack": [{ item: `${NS}:cascalho_nether`, chance: 1 }],
};

// Barril (madeira ou pedra): compostagem e "receitas" com 1.000 mB de água ou lava.
// Valores de compostagem do Ex Nihilo: o barril enche de 0 a 1; cheio, vira terra em 1.000 ticks.
const valores = (v: number, ids: string[]) => Object.fromEntries(ids.map((id) => [id.includes(":") ? id : `minecraft:${id}`, v]));
export const BARRIL_COMPOSTO: Readonly<Record<string, number>> = {
  ...valores(0.125, ["oak_sapling", "spruce_sapling", "birch_sapling", "jungle_sapling", "acacia_sapling", "dark_oak_sapling", "cherry_sapling",
    "oak_leaves", "spruce_leaves", "birch_leaves", "jungle_leaves", "acacia_leaves", "dark_oak_leaves"]),
  ...valores(0.1, ["rotten_flesh", "dandelion", "poppy", "brown_mushroom", "red_mushroom", "apple", "cactus", "waterlily", "vine", `${NS}:fruta_cacto`, "deadbush"]),
  ...valores(0.08, ["spider_eye", "wheat", "carrot", "potato", "baked_potato", "poisonous_potato", "short_grass", "egg", "sugar_cane"]),
  ...valores(0.16, ["bread", "pumpkin_pie"]),
  ...valores(0.2, ["porkchop", "cooked_porkchop", "beef", "cooked_beef", "chicken", "cooked_chicken", "mutton", "cooked_mutton"]),
  ...valores(0.15, ["cod", "salmon", "cooked_cod", "cooked_salmon"]),
  ...valores(1 / 6, ["melon_block", "pumpkin", "lit_pumpkin"]),
  ...valores(0.04, ["melon_slice", "string", `${NS}:bicho_seda`, `${NS}:bicho_seda_cozido`]),
};
export const BARRIL = {
  compostoTicks: 1000, // cheio -> terra
  leiteTicks: 1000, // água + leite -> slime pronto; mais 1000 e nasce um slime
  // Item na mão com o barril cheio de água/lava: vira o bloco na hora.
  receitas: [
    { fluido: "agua", item: `${NS}:poeira`, vira: "minecraft:clay" },
    { fluido: "lava", item: "minecraft:redstone", vira: "minecraft:netherrack" },
    { fluido: "lava", item: "minecraft:glowstone_dust", vira: "minecraft:end_stone" },
  ],
  // Barril cheio com um bloco de fluido em cima.
  encontro: [
    { fluido: "lava", acima: ["minecraft:water", "minecraft:flowing_water"], vira: "minecraft:obsidian" },
    { fluido: "agua", acima: ["minecraft:lava", "minecraft:flowing_lava"], vira: "minecraft:cobblestone" },
  ],
} as const;

// Cadinho (porcelana): derrete pedra em lava e gelo/neve/folhas em água. Capacidade 10.000 entre
// o sólido na fila e o líquido; não mistura fluidos. Calor = bloco logo abaixo, em mB por tick.
export const CADINHO = {
  capacidade: 10000,
  entradas: {
    "minecraft:cobblestone": { fluido: "lava", rende: 250, ocupa: 2000 },
    "minecraft:stone": { fluido: "lava", rende: 250, ocupa: 2000 },
    "minecraft:gravel": { fluido: "lava", rende: 250, ocupa: 2000 },
    "minecraft:netherrack": { fluido: "lava", rende: 1000, ocupa: 2000 },
    "minecraft:snow": { fluido: "agua", rende: 500, ocupa: 2000 },
    "minecraft:ice": { fluido: "agua", rende: 1000, ocupa: 2000 },
    // Crash Landing: folhas viram água (valor do pack não encontrado; 8 folhas = 1 balde).
    "minecraft:oak_leaves": { fluido: "agua", rende: 125, ocupa: 1000 },
    "minecraft:birch_leaves": { fluido: "agua", rende: 125, ocupa: 1000 },
    "minecraft:acacia_leaves": { fluido: "agua", rende: 125, ocupa: 1000 },
    "minecraft:spruce_leaves": { fluido: "agua", rende: 125, ocupa: 1000 },
    "minecraft:jungle_leaves": { fluido: "agua", rende: 125, ocupa: 1000 },
  } as Readonly<Record<string, { fluido: "lava" | "agua"; rende: number; ocupa: number }>>,
  calor: {
    "minecraft:torch": 0.1,
    "minecraft:lava": 0.2,
    "minecraft:flowing_lava": 0.1,
    "minecraft:lit_furnace": 0.15,
    "minecraft:fire": 0.3,
    "minecraft:soul_fire": 0.3,
    "minecraft:campfire": 0.2, // não existia no 1.6.4: entre a lava e o fogo
    "minecraft:magma": 0.1,
    [`${NS}:gerador`]: 0.15, // como as fontes de calor do Ex Aliquo: o gerador aceso
  } as Readonly<Record<string, number>>,
} as const;

// Cajado e bicho-da-seda: folhas com o cajado soltam bicho 1/100 (folha infestada: 1/15). O bicho
// infesta a folha em 2.000 ticks; passou de 60%, espalha para uma folha vizinha a cada ~100 ticks.
// Quebrar a folha infestada dá linha (chance = infestação × 0,4, e mais uma com × 0,1).
export const SEDA = { chanceFolha: 1 / 100, chanceInfestada: 1 / 15, linha1: 0.4, linha2: 0.1, espalhaAPartir: 6, durabilidadeCajado: 64 } as const;
// Cajados (1.2.0): multiplicador da chance do bicho-da-seda. Osso dura 256 usos; ouro dura 32 e acha o dobro.
export const CAJADOS: Readonly<Record<string, number>> = { [`${NS}:cajado`]: 1, [`${NS}:cajado_osso`]: 1, [`${NS}:cajado_ouro`]: 2 };
// 1.57.1: também as folhas novas do jogo (mangue, carvalho pálido, azaleia florida) e as de slime do Tinkers.
export const FOLHAS: ReadonlyArray<string> = [
  ...["oak_leaves", "spruce_leaves", "birch_leaves", "jungle_leaves", "acacia_leaves", "dark_oak_leaves", "cherry_leaves", "azalea_leaves",
    "azalea_leaves_flowered", "mangrove_leaves", "pale_oak_leaves"].map((n) => `minecraft:${n}`),
  ...["ceu", "ender", "icor", "sangue", "terra"].map((n) => `${NS}:folhas_slime_${n}`),
];

for (const id of [
  IDS.poeira, IDS.pedrinha, IDS.barrilMadeira, IDS.barrilPedra, IDS.cadinho, IDS.cadinhoCru, IDS.porcelana, IDS.cajado, IDS.bichoSeda,
  IDS.bichoSedaCozido, IDS.folhaInfestada, ...Object.keys(MARTELOS).filter((m) => !m.endsWith("cobre")),
  ...METAIS_NIHILO.flatMap((m) => ESTAGIOS_NIHILO.map((e) => `${NS}:${m}_${e}`)),
]) ORIGEM_MOD[id] = "Ex Nihilo";
ORIGEM_MOD[`${NS}:martelo_cobre`] = "Ex Aliquo";

// ---- Fase 13: EnviroMine + Hunger Overhaul ----

// Qualidade do ar (scripts/jogador/ar.ts), 0 a 100. Com céu, perto da superfície: +2 por atualização.
// No subsolo sem céu: o pior entre lava −1, fogo −0,5, tocha/fornalha acesa −0,25 (num raio pequeno);
// folhas por perto +0,1 cada. Durante a tempestade de areia, ao ar livre, o ar também cai (extensão).
export const AR = {
  regen: 2,
  fontes: { "minecraft:lava": -1, "minecraft:flowing_lava": -1, "minecraft:fire": -0.5, "minecraft:soul_fire": -0.5, "minecraft:campfire": -0.5, "minecraft:torch": -0.25, "minecraft:lit_furnace": -0.25 } as Readonly<Record<string, number>>,
  folha: 0.1,
  fracaoSolida: 0.8, // o EnviroMine multiplica a perda pela fração de blocos sólidos em volta
  tempestade: -0.5, // valor de projeto: areia no ar (≈ 5 min ao ar livre até zerar; abrigado, volta)
  lento: 25,
  muitoLento: 10,
  danoEmZero: 4,
  // Máscara de gás e filtros (EnviroMine 1.7): carga 1000; cada filtro +500; gasta 100 − ar.
  mascaraCarga: 1000,
  filtroCarga: 500,
} as const;

// Camel Pack (EnviroMine): vestido no peito, guarda 100 de água limpa (4 garrafas de 25) e dá +1 de
// hidratação por atualização quando ela passa de 1 abaixo do máximo (e −0,1 °C se o corpo ≥ 37,1).
export const CAMEL = { capacidade: 100, porGarrafa: 25, porAtualizacao: 1, esfria: 0.1 } as const;

// Hunger Overhaul (scripts/jogador/fome.ts).
export const FOME = {
  // Comida do jogo com os valores do HO (fome / modificador de saturação; saturação = fome × mod × 2).
  comidas: {
    "minecraft:apple": [1, 0.05], "minecraft:bread": [3, 0.2], "minecraft:porkchop": [1, 0.05], "minecraft:cooked_porkchop": [2, 0.15],
    "minecraft:cod": [1, 0.05], "minecraft:salmon": [1, 0.05], "minecraft:cooked_cod": [2, 0.1], "minecraft:cooked_salmon": [2, 0.1],
    "minecraft:cookie": [1, 0.05], "minecraft:melon_slice": [1, 0.05], "minecraft:beef": [1, 0.05], "minecraft:cooked_beef": [2, 0.15],
    "minecraft:chicken": [1, 0.05], "minecraft:cooked_chicken": [2, 0.15], "minecraft:rotten_flesh": [1, 0.05], "minecraft:baked_potato": [2, 0.15],
    "minecraft:poisonous_potato": [1, 0.05], "minecraft:pumpkin_pie": [3, 0.15], "minecraft:mushroom_stew": [2, 0.1], "minecraft:carrot": [1, 0.05],
    "minecraft:potato": [1, 0.05], "minecraft:mutton": [1, 0.05], "minecraft:cooked_mutton": [2, 0.15], "minecraft:rabbit": [1, 0.05],
    "minecraft:cooked_rabbit": [2, 0.15], "minecraft:beetroot": [1, 0.05], "minecraft:beetroot_soup": [2, 0.1], "minecraft:rabbit_stew": [3, 0.15],
    "minecraft:sweet_berries": [1, 0.05],
    ...COMIDAS_HC, // HarvestCraft: max(fome da 1.12 / 4, 1), saturação 0,1
  } as Readonly<Record<string, readonly [number, number]>>,
  efeitos: {
    "minecraft:chicken": { id: "hunger", segundos: 30, chance: 0.15 },
    "minecraft:poisonous_potato": { id: "poison", segundos: 5, chance: 0.3 },
  } as Readonly<Record<string, Efeito>>,
  // Regeneração: só com fome ≥ 7, sem gastar fome; 1 de vida a cada
  // 80 × dif × bemAlimentado × (1 + vidaFaltando × 0,05 × dif)^1,5 ticks. Levar dano zera o contador.
  regenFomeMin: 7,
  regenBase: 80,
  dificuldade: { facil: 0.75, normal: 1, dificil: 1.5 },
  bemAlimentadoMult: 0.75,
  // Gasto constante: +0,01 de exaustão a cada 10 ticks.
  exaustaoPorSegundo: 0.02,
  // Fome ao renascer: 20 − (dif − 1) × 4 (Normal 16, Difícil 12).
  renascer: { facil: 20, normal: 16, dificil: 12 },
  // Efeitos de status baixo (modificador m: Fácil 1, Normal 2, Difícil 3).
  modificador: { facil: 1, normal: 2, dificil: 3 },
  // Animais: cruzar e ovos 4× mais lentos; a vaca só dá leite de novo depois de 20 min.
  cruzaTicks: 4 * 5 * 60 * 20,
  leiteTicks: 20 * 60 * 20,
  chanceOvo: 0.25,
  comidaDeCruza: {
    "minecraft:cow": ["minecraft:wheat"], "minecraft:sheep": ["minecraft:wheat"], "minecraft:mooshroom": ["minecraft:wheat"],
    "minecraft:pig": ["minecraft:carrot", "minecraft:potato", "minecraft:beetroot"],
    "minecraft:chicken": ["minecraft:wheat_seeds", "minecraft:pumpkin_seeds", "minecraft:melon_seeds", "minecraft:beetroot_seeds"],
  } as Readonly<Record<string, ReadonlyArray<string>>>,
} as const;

for (const id of [IDS.camelPack, IDS.mascara, IDS.filtro]) ORIGEM_MOD[id] = "EnviroMine";
for (const id of ITENS_HC) ORIGEM_MOD[id] = "Pam's HarvestCraft";
Object.assign(ORIGEM_MOD, ORIGEM_CONTEUDO); // Fases 15+
