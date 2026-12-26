// Amazônia: números e listas num lugar só. Ver docs/PLANO.md.
export const SUPERFICIE = "minecraft:overworld";
export const VERSAO = "1.7.0";
export const NS = "am";

export const PROPS = {
  chegou: "am:chegou", // jogador: já fez a chegada de barco
  missoes: "am:missoes", // jogador: JSON { feitas: string[], contagem: Record<string, number> }
  ira: "am:ira", // jogador: ira da floresta, 0 a 100
  comunidade: "am:comunidade", // mundo: "x,y,z" do centro da comunidade ribeirinha
  tepui: "am:tepui", // mundo: JSON { x, z, topo, estado } das Cabeceiras
  mapinguariVencido: "am:mapinguari_vencido", // mundo
  sede: "am:sede", // jogador: hidratação, 100 a 0
  repelente: "am:repelente_ate", // jogador: tempo absoluto do mundo em que o repelente acaba
  semSobrevivencia: "am:sem_sobrevivencia", // jogador: true = sede e mosquitos desligados (botão no Diário)
  terreiro: "am:terreiro", // mundo: "x,y,z" do terreiro da festa junina, na comunidade
  festaBlocos: "am:festa_blocos", // mundo: JSON com a decoração da festa, para tirar de manhã
  promessa: "am:promessa", // jogador: dia em que prometeu café à Matinta (ela cobra na manhã seguinte)
  panema: "am:panema_ate", // jogador: tempo absoluto do mundo em que o azar acaba
  sorte: "am:sorte_ate", // jogador: tempo absoluto do mundo em que a sorte do banho de cheiro acaba
  caca: "am:caca", // jogador: "quantidade:dia" de bichos da mata mortos (o Anhangá cobra)
  historias: "am:historias", // jogador: JSON com as lendas já encontradas
  lugar: "am:lugar:", // mundo, um por lugar (mais "cx,cz"): "x,y,z,estado" dos geoglifos e aldeias da copa
  muiraquita: "am:muiraquita_achado", // jogador: já ganhou o primeiro
  escolta: "am:escolta_ate", // jogador: tempo absoluto do mundo em que as ariranhas vão embora
  caderno: "am:caderno", // jogador: JSON com os bichos já anotados no Caderno de Campo
  bencao: "am:bencao", // jogador: dia da última bênção de uma máscara
  mascaras: "am:mascaras", // jogador: JSON com as máscaras que já deram a bênção
  norato: "am:norato", // jogador: true = já quebrou o encanto do Honorato
  encante: "am:encante", // mundo: "x,y,z,estado" da cúpula no fundo do rio
  encanteVolta: "am:encante_volta", // jogador: "x,y,z" de onde ele saiu para o Encante
  ipupiara: "am:ipupiara_vencido", // mundo: dia em que o Ipupiara foi vencido pela última vez
  respeito: "am:respeito", // jogador: -6 a 6, como ele trata as seringueiras (a Mãe da Seringueira vê)
  leite: "am:leite_ate", // jogador: tempo absoluto do mundo em que a bênção da Mãe da Seringueira acaba
  estacao: "am:estacao", // mundo: "seca" ou "chuva" (a última anunciada)
} as const;

/** Selva no Bedrock: jungle, jungle_hills, jungle_edge, jungle_mutated, jungle_edge_mutated, bamboo_jungle e bamboo_jungle_hills. */
export const ehBiomaSelva = (id: string): boolean => id.includes("jungle");

// Chegada: procura uma selva em anéis de 192 blocos, 8 pontos por anel (cada um olhando mais 8 em volta), até 3.072 blocos.
export const CHEGADA = { passo: 192, raioMax: 3072, pontosPorAnel: 8, alturaEspera: 220 } as const;

export const KIT = [
  { item: "am:diario", quantidade: 1 },
  { item: "am:facao", quantidade: 1 },
  { item: "minecraft:jungle_boat", quantidade: 1 },
  { item: "am:farinha", quantidade: 8 },
  { item: "am:cuia_agua", quantidade: 3 },
  { item: "minecraft:bread", quantidade: 4 },
] as const;

// Coleta da floresta (chance por bloco quebrado pelo jogador).
export const COLETA: Readonly<Record<string, ReadonlyArray<readonly [string, number]>>> = {
  "minecraft:jungle_leaves": [["am:acai", 0.05], ["am:castanha", 0.02], ["am:guarana", 0.02], ["am:andiroba", 0.04], ["am:palha", 0.12], ["am:cafe_grao", 0.02]],
  "minecraft:short_grass": [["am:mandioca", 0.04], ["am:maniva", 0.04], ["am:jambu", 0.03]],
  "minecraft:tall_grass": [["am:mandioca", 0.08]],
  "minecraft:fern": [["am:mandioca", 0.06]],
  "minecraft:large_fern": [["am:mandioca", 0.08]],
};
// Com o facão na mão, a coleta rende o dobro.
export const FACAO_MULTIPLICA = 2;

// Efeitos ao comer (duração em segundos).
export const AO_COMER: Readonly<Record<string, ReadonlyArray<readonly [string, number, number]>>> = {
  "am:guarana": [["speed", 30, 0], ["haste", 30, 0]],
  "am:mandioca": [["nausea", 10, 0], ["poison", 3, 0]], // mandioca crua (brava) faz mal: asse no forno para virar farinha
  "am:acai_com_farinha": [["regeneration", 5, 0]],
  "am:castanha": [["absorption", 20, 0]],
  "am:piranha": [["hunger", 15, 0]],
  "am:pirarucu": [["hunger", 15, 0]],
  "am:tambaqui": [["hunger", 15, 0]],
  "am:tambaqui_assado": [["regeneration", 5, 0]],
  "am:carne_jacare": [["hunger", 15, 0]],
  "am:carne_jacare_assada": [["strength", 30, 0]],
  "am:carne_capivara": [["hunger", 15, 0]],
  "am:pirarucu_assado": [["regeneration", 4, 0]],
  "am:jambu": [["nausea", 4, 0]], // a boca formiga
  "am:tacaca": [["haste", 60, 0], ["regeneration", 5, 0]],
  "am:tucupi": [["fire_resistance", 30, 0]],
  "am:cupuacu": [["speed", 15, 0]],
  "am:cafe": [["haste", 120, 0], ["speed", 60, 0]],
  "am:creme_cupuacu": [["regeneration", 8, 0]],
  "am:bolo_macaxeira": [["absorption", 60, 0]],
  "am:pe_de_moleque": [["speed", 60, 0]],
  "am:leite_castanha": [["regeneration", 6, 0]],
};

// Fase 2: matapi (armadilha de peixe). Tenta a cada 30 s (o tick do bloco), guarda até 4.
export const MATAPI = {
  chance: 0.35,
  max: 4,
  saque: [["am:camarao", 0.6], ["am:piranha", 0.25], ["am:tambaqui", 0.1], ["am:pirarucu", 0.05]] as ReadonlyArray<readonly [string, number]>,
} as const;

// Fase 3: ira da floresta (0 a 100) e o Curupira. Ver scripts/curupira.ts.
export const IRA = {
  tronco: 1, // por tronco derrubado na selva (ou tronco de selva em qualquer lugar)
  protegido: 10, // matar onça, preguiça, macaco, boto, sucuri, poraquê, tucano, tamanduá, ariranha ou sapo
  filhote: 15, // matar um filhote
  muda: 3, // plantar uma muda de selva (desce)
  mudaNativa: 5, // plantar açaizeiro, castanheira, cupuaçuzeiro ou guaraná (desce)
  ferirSeringueira: 6, // cortar por cima da ferida
  oferenda: 30, // usar uma oferenda (desce)
  calmaPorMinuto: 1, // desce sozinha
  depoisDoCurupira: 40, // vencer o Curupira deixa a ira em no máximo isto
  colheitaComRaiva: 0.5, // a partir de 50, a chance de frutos cai para a metade
  chancePredador: 0.2, // a partir de 50, por reação (a cada 30 s, à noite, na selva)
  chanceCurupira: 0.25, // a partir de 75, por reação
  intervaloCurupira: 6000, // ticks (5 min) entre duas vindas do Curupira
} as const;

// Fase 4: Forno de Farinha e motor rabeta. Ver scripts/ribeirinhos.ts.
export const FORNO = {
  maxCarga: 8, // mandiocas dentro
  maxLenha: 8,
  lenha: { "minecraft:coal": 4, "minecraft:charcoal": 4, "minecraft:jungle_log": 2, "minecraft:oak_log": 2, "minecraft:stick": 1 } as Readonly<Record<string, number>>,
  farinhaPorMandioca: 2,
  chanceGoma: 0.3,
} as const;
export const RABETA = { empurrao: 0.05, velocidadeMax: 0.7 } as const;

// Fase 5: lendas. Chances por tentativa (a cada 30 s); intervalos em ticks. Ver scripts/lendas.ts.
export const LENDAS = {
  iara: { chance: 0.08, intervalo: 12000, alcance: 20, puxao: 0.35 }, // noite, perto do rio
  boto: { iraAoMatar: 25 }, // aparece em toda noite de festa (ver FESTA)
  saci: { chance: 0.05, intervalo: 12000, duracao: 3600, maxRoubos: 3, alcanceGarrafa: 5 }, // de dia, na selva
  cobra: { chance: 0.06, intervalo: 18000, chanceVirar: 0.25 }, // noite, de barco
} as const;

// Fase 6: as Cabeceiras (tepui) e o Mapinguari. Ver scripts/cabeceiras.ts.
export const CABECEIRAS = {
  distancia: 450, raio: 20, altura: 34, colunasPorTick: 12,
  // No mapa que vem no add-on, as Cabeceiras ficam num lugar medido dentro da Serra (a mesma SEMENTE de tools/gerar-mundo.mjs).
  mapa: { semente: "136", x: -228, z: -620 },
} as const;

// Pacote 1 (1.1.0). Plantas: cada tentativa de crescer vem do tick do bloco (30 a 60 s); na estação chuvosa cresce o dobro.
export const PLANTAS = {
  chanceRoca: 0.35, // mandioca: 4 estágios
  chanceMuda: 0.25, // muda virar árvore
  chanceFruto: 0.3, // fruto na árvore: 3 estágios
  colheita: {
    "am:cacho_acai": ["am:acai", 3, 5],
    "am:fruto_cupuacu": ["am:cupuacu", 1, 1],
    "am:ourico": ["am:castanha", 3, 6],
    "am:pe_guarana": ["am:guarana", 2, 4],
    "am:pe_cafe": ["am:cafe_grao", 2, 4],
  } as Readonly<Record<string, readonly [string, number, number]>>,
} as const;

// Sede: 100 (cheio) a 0. Conferida a cada 5 s. Parada na sombra, dura uns 25 minutos.
export const SEDE = {
  porCiclo: 0.35,
  sol: 1.8, // de dia, na selva, a céu aberto e sem chuva: calor
  correndo: 1.5,
  chuva: 0.5,
  aviso: 30, // daqui para baixo a barra aparece sempre
  fraqueza: 15, // daqui para baixo: fraqueza e cansaço
  aoRenascer: 60,
  chanceMalEstar: 0.4, // beber água do rio sem ferver
  bebidas: {
    "am:cuia_agua": 40, "am:cuia_rio": 40, "am:cuia_encantada": 40, "am:leite_castanha": 30, "minecraft:potion": 35, "minecraft:milk_bucket": 30, "am:tacaca": 25, "am:tucupi": 15, "am:cafe": 15,
    "am:cupuacu": 12, "am:creme_cupuacu": 15, "am:acai_com_farinha": 10, "am:acai": 4, "am:guarana": 4, "minecraft:melon_slice": 8,
    "minecraft:apple": 5, "minecraft:mushroom_stew": 12, "minecraft:rabbit_stew": 12, "minecraft:beetroot_soup": 12, "minecraft:sweet_berries": 3,
  } as Readonly<Record<string, number>>,
} as const;
export const PANELA = { max: 4 } as const;

// Mosquitos: à noite (ou chovendo), na selva, perto de água. Conferido a cada 30 s.
export const MOSQUITO = { chance: 0.35, repelenteTicks: 12000, raioFogo: 5 } as const;

// Estações: a cada 12 dias do jogo, 8 de seca e 4 de chuva. Festa junina: a cada 5 dias, à noite, na comunidade.
export const ESTACAO = { ciclo: 12, seca: 8, chanceChuva: 0.5 } as const;
export const FESTA = { aCada: 5, alcance: 96 } as const;

// Pacote 2 (1.2.0): mais lendas. As chances valem para cada conferência de 30 s; quando a missão é a da lenda, multiplica.
export const VEZ_DA_MISSAO = 4;
export const PANEMA = { duracao: 24000, fator: 0.5, sorteDuracao: 12000, sorteFator: 1.5, muiraquitaFator: 1.25 } as const;
export const MATINTA = {
  chance: 0.05, intervalo: 24000, assobioTicks: 200, // à noite, na selva
  espera: 4800, // quanto a velha espera pelo café, de manhã
  chancePanemaEnxotar: 0.5,
  aceita: ["am:cafe", "am:bolo_macaxeira", "am:pirarucu_assado", "am:piranha_assada"] as readonly string[],
} as const;
export const BOITATA = {
  chance: 0.03, chanceFogo: 0.5, intervalo: 18000, // à noite, sem chuva; ou ao pôr fogo na mata
  iraFogo: 8,
  duracao: 6000, // vai embora depois de 5 minutos (ou ao amanhecer)
  calmaMeiosSegundos: 16, // agachado e parado: 8 s
  fogoSegundos: 4,
} as const;
export const ANHANGA = {
  limite: 5, perdePorDia: 2, // caça: 5 bichos da mata chamam o Anhangá; a conta desce 2 por dia
  chanceBravo: 0.5, chancePasseio: 0.02, intervalo: 12000, duracao: 3000,
  golpes: 3, dano: 3, calmaIra: 20,
  frutas: ["am:oferenda", "am:cupuacu", "am:acai", "am:guarana", "am:castanha"] as readonly string[],
} as const;
export const VITORIA = { chanceNascer: 0.15, longe: 28, minimo: 3, maximo: 6, chanceBotao: 0.35 } as const;

// Pacote 3 (1.3.0): geoglifos, terra preta e a copa das árvores. Ver scripts/lugares.ts, ruinas.ts e copa.ts.
export const LUGARES = {
  celula: 256, margem: 48, // um lugar por quadrado de 256 blocos, a pelo menos 48 da beirada
  montar: 52, // o lugar é montado quando alguém chega a esta distância
  visita: 13, // conta como visitado
  longeDaVila: 90, // também das Cabeceiras
  alturaCopa: 15, // piso da aldeia, acima do chão
} as const;
export const RUINAS = { porTick: 10, chanceCacos: 0.4, chanceMuiraquita: 0.15, iraUrna: 10 } as const;
export const COPA = {
  ponteMax: 24, casaAltura: 13, casaMinimo: 5,
  bau1: [[["am:kit_casa_arvore", 1], 0.5], [["am:guarana", 4], 0.7], [["minecraft:emerald", 3], 0.6], [["am:pena_arara", 3], 0.7], [["minecraft:gold_ingot", 2], 0.4]],
  bau2: [[["am:cafe_grao", 4], 0.7], [["am:repelente", 1], 0.6], [["am:castanha", 6], 0.8], [["minecraft:iron_ingot", 4], 0.6], [["am:oferenda", 1], 0.5], [["minecraft:diamond", 1], 0.2]],
} as { ponteMax: number; casaAltura: number; casaMinimo: number; bau1: ReadonlyArray<readonly [[string, number], number]>; bau2: ReadonlyArray<readonly [[string, number], number]> };

// Pacote 4 (1.4.0): tucano, tamanduá, ariranha, jacaré-açu, sapo, vaga-lumes, tambaqui e cupinzeiro. Ver scripts/fauna.ts.
export const FAUNA = {
  sementes: { "am:acai": "am:muda_acai", "am:cupuacu": "am:muda_cupuacu", "am:guarana": "am:pe_guarana", "am:cafe_grao": "am:pe_cafe" } as Readonly<Record<string, string>>,
  descansoTucano: 2400, digestao: 80, // ticks
  calmaIra: 2, // cuidar de um bicho protegido acalma um pouco a mata
  peixes: ["am:piranha", "am:tambaqui", "am:camarao", "am:pirarucu", "minecraft:cod", "minecraft:salmon", "minecraft:tropical_fish"] as readonly string[],
  escolta: 6000, chancePresente: 0.4, // 5 minutos; o presente é sorteado a cada 30 s
  dardosPorSapo: 4, descansoSapo: 1200,
  paralisia: 160, // 8 s
  enxames: 2, chanceEnxame: 0.35,
  ceva: ["am:acai", "am:cupuacu", "am:guarana", "am:castanha", "minecraft:melon_slice", "minecraft:sweet_berries", "minecraft:apple"] as readonly string[],
  chanceTrazer: 0.6,
  chanceApagar: 1 / 30, // por conferência de 2 s, em 10 passos: uns 10 minutos de fumaça
  chanceMordida: 0.4,
  raioFumaca: 10,
} as const;

// Pacote 5 (1.5.0): a Serra, o Capelobo, o manto e as máscaras. Ver scripts/serra.ts, capelobo.ts e mascaras.ts.
export const SERRA = {
  perto: 80, // nos mundos sem a Serra, vale a volta das Cabeceiras
  bichos: { "am:galo_da_serra": 3, "am:gaviao_real": 1 } as Readonly<Record<string, number>>, // quantos o script traz, a cada 30 s
  chanceBicho: 0.5,
  carnes: ["minecraft:beef", "minecraft:porkchop", "minecraft:mutton", "minecraft:chicken", "minecraft:rabbit", "am:carne_capivara", "am:carne_jacare", "am:pirarucu", "am:tambaqui", "am:piranha"] as readonly string[],
  penas: 2, descansoGaviao: 6000, sorteDanca: 6000,
  chanceEncher: 0.35, // bromélia, a cada 30 a 60 s; na chuva, sempre
} as const;
export const MANTO = { frente: 0.55, queda: -0.13, minimo: 20 } as const; // blocos por tick; a missão pede um voo de 20 blocos
export const CAPELOBO = {
  chance: 0.12, intervalo: 18000, // à noite, na Serra
  avanco: 200, grito: 90, // ticks: 10 s atacando, 4,5 s com o umbigo à mostra
  alcanceGrito: 12,
} as const;
/** O que cada máscara dá a quem toca nela: efeito, segundos e força. A do Curupira acalma a mata. */
export const MASCARAS: Readonly<Record<string, ReadonlyArray<readonly [string, number, number]>>> = {
  "am:mascara_curupira": [],
  "am:mascara_iara": [["water_breathing", 600, 0]],
  "am:mascara_cobra": [["strength", 480, 0]],
  "am:mascara_matinta": [["night_vision", 600, 0]],
  "am:mascara_boitata": [["fire_resistance", 600, 0]],
  "am:mascara_anhanga": [["speed", 480, 0]],
  "am:mascara_mapinguari": [["resistance", 480, 0]],
  "am:mascara_capelobo": [["jump_boost", 480, 0], ["haste", 480, 0]],
  "am:mascara_ipupiara": [["conduit_power", 480, 0]],
  "am:mascara_onca_boi": [["strength", 300, 0], ["speed", 300, 0]],
};
export const CALMA_MASCARA = 15;

// Pacote 6 (1.6.0): o fundo do rio. Ver scripts/rio.ts, norato.ts e encante.ts.
export const RIO = {
  alcanceTarrafa: 9, raioTarrafa: 3.5, esperaTarrafa: 50,
  descansoPonto: 2400, // ticks até o mesmo ponto do rio (8x8) dar peixe de novo
  chanceAchado: 0.12, achados: ["am:caco", "minecraft:clay_ball", "minecraft:gold_nugget", "minecraft:string", "minecraft:nautilus_shell"] as readonly string[],
  plantas: ["minecraft:seagrass", "minecraft:kelp", "minecraft:waterlily", "am:jambu", "minecraft:melon_slice", "minecraft:wheat", "am:acai"] as readonly string[],
  folego: 180, descansoPeixeBoi: 2400, calma: 2, // segundos de fôlego; ticks de descanso
  chanceNinho: 0.12, intervaloNinho: 12000, chanceAbrir: 0.5, filhotes: 3, calmaFilhote: 3, iraNinho: 10,
} as const;
export const NORATO = { chance: 0.06, intervalo: 12000 } as const; // à noite, perto do rio; na lua cheia, o triplo
export const ENCANTE = { raio: 12, alturas: [-40, -24, -8] as readonly number[], colunasPorTick: 12, redemoinho: 60 } as const;
export const IPUPIARA = {
  volta: 3, // dias
  solto: 160, armando: 35, cansado: 100, // ticks
  alcance: 4.5, abraco: 12,
} as const;

// Pacote 7 (1.7.0): o seringal. Ver scripts/seringal.ts, bola.ts, mata7.ts e onca_boi.ts.
export const SERINGAL = { celula: 384, margem: 40, afastado: 66 } as const; // um por quadrado de 384 blocos, longe dos outros lugares
export const SERINGA = {
  latex: 2, // por tigelinha cheia
  chanceEncher: 0.6, chanceSecar: 0.4, chanceFechar: 0.16, // por tique do bloco (25 a 45 s): enche em 1 min, fecha em uns 4
  respeito: 6, respeitoMinimo: 3, chanceMae: 0.2, bencao: 72000, // três dias de leite dobrado
  queda: 0.5, oleo: 200, // andiroba: um terço do tanque da poronga
} as const;
export const ONCA_BOI = { chance: 0.05, intervalo: 24000, turno: 160, cura: 1 } as const; // à noite, na selva; turnos de 8 s
export const BOLA = { chute: 0.38, forte: 0.55, alto: 0.42, quique: 0.65, freio: 0.97, agua: 0.88, missao: 8 } as const; // blocos por tique
export const MATA7 = {
  chanceMuda: 0.25, descansoAnta: 1200,
  chanceUirapuru: 0.04, intervaloUirapuru: 24000, duracaoUirapuru: 3600, ouvir: 6, sorte: 6000, calma: 10, // ouvir: segundos agachado
} as const;
