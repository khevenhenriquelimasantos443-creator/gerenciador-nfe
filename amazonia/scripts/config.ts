// Amazônia: números e listas num lugar só. Ver docs/PLANO.md.
export const VERSAO = "1.0.2";
export const NS = "am";

export const PROPS = {
  chegou: "am:chegou", // jogador: já fez a chegada de barco
  missoes: "am:missoes", // jogador: JSON { feitas: string[], contagem: Record<string, number> }
  ira: "am:ira", // jogador: ira da floresta, 0 a 100
  comunidade: "am:comunidade", // mundo: "x,y,z" do centro da comunidade ribeirinha
  tepui: "am:tepui", // mundo: JSON { x, z, topo, estado } das Cabeceiras
  mapinguariVencido: "am:mapinguari_vencido", // mundo
} as const;

export const SELVAS = ["minecraft:jungle", "minecraft:sparse_jungle", "minecraft:bamboo_jungle", "jungle", "sparse_jungle", "bamboo_jungle"];

// Chegada: procura uma selva em anéis de 192 blocos, 8 pontos por anel (cada um olhando mais 8 em volta), até 3.072 blocos.
export const CHEGADA = { passo: 192, raioMax: 3072, pontosPorAnel: 8, alturaEspera: 220 } as const;

export const KIT = [
  { item: "am:diario", quantidade: 1 },
  { item: "am:facao", quantidade: 1 },
  { item: "minecraft:jungle_boat", quantidade: 1 },
  { item: "am:farinha", quantidade: 8 },
  { item: "minecraft:bread", quantidade: 4 },
] as const;

// Coleta da floresta (chance por bloco quebrado pelo jogador).
export const COLETA: Readonly<Record<string, ReadonlyArray<readonly [string, number]>>> = {
  "minecraft:jungle_leaves": [["am:acai", 0.08], ["am:castanha", 0.03], ["am:guarana", 0.02]],
  "minecraft:short_grass": [["am:mandioca", 0.06], ["am:jambu", 0.03]],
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
  "am:carne_capivara": [["hunger", 15, 0]],
  "am:pirarucu_assado": [["regeneration", 4, 0]],
  "am:jambu": [["nausea", 4, 0]], // a boca formiga
  "am:tacaca": [["haste", 60, 0], ["regeneration", 5, 0]],
  "am:tucupi": [["fire_resistance", 30, 0]],
};

// Fase 2: matapi (armadilha de peixe). Tenta a cada 30 s (o tick do bloco), guarda até 4.
export const MATAPI = {
  chance: 0.35,
  max: 4,
  saque: [["am:camarao", 0.65], ["am:piranha", 0.3], ["am:pirarucu", 0.05]] as ReadonlyArray<readonly [string, number]>,
} as const;

// Ao comer: peixe e carne crus podem dar mal-estar.

// Fase 3: ira da floresta (0 a 100) e o Curupira. Ver scripts/curupira.ts.
export const IRA = {
  tronco: 1, // por tronco derrubado na selva (ou tronco de selva em qualquer lugar)
  protegido: 10, // matar onça, preguiça, macaco, boto, sucuri ou poraquê
  filhote: 15, // matar um filhote
  muda: 3, // plantar uma muda de selva (desce)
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
  boto: { chanceFesta: 0.25, iraAoMatar: 25 }, // por noite, se houver alguém perto da comunidade
  saci: { chance: 0.05, intervalo: 12000, duracao: 3600, maxRoubos: 3, alcanceGarrafa: 5 }, // de dia, na selva
  cobra: { chance: 0.06, intervalo: 18000, chanceVirar: 0.25 }, // noite, de barco
} as const;

// Fase 6: as Cabeceiras (tepui) e o Mapinguari. Ver scripts/cabeceiras.ts.
export const CABECEIRAS = { distancia: 450, raio: 20, altura: 34, colunasPorTick: 12 } as const;
