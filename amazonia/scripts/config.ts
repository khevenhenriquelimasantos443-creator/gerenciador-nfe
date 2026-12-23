// Amazônia: números e listas num lugar só. Ver docs/PLANO.md.
export const VERSAO = "0.2.0";
export const NS = "am";

export const PROPS = {
  chegou: "am:chegou", // jogador: já fez a chegada de barco
  missoes: "am:missoes", // jogador: JSON { feitas: string[], contagem: Record<string, number> }
} as const;

export const SELVAS = ["minecraft:jungle", "minecraft:sparse_jungle", "minecraft:bamboo_jungle", "jungle", "sparse_jungle", "bamboo_jungle"];

// Chegada: procura uma selva em anéis de 256 blocos, 8 pontos por anel, até 3.072 blocos.
export const CHEGADA = { passo: 256, raioMax: 3072, pontosPorAnel: 8, alturaEspera: 220 } as const;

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
  "minecraft:short_grass": [["am:mandioca", 0.06]],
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
};

// Fase 2: matapi (armadilha de peixe). Tenta a cada 30 s (o tick do bloco), guarda até 4.
export const MATAPI = {
  chance: 0.35,
  max: 4,
  saque: [["am:camarao", 0.65], ["am:piranha", 0.3], ["am:pirarucu", 0.05]] as ReadonlyArray<readonly [string, number]>,
} as const;

// Ao comer: peixe e carne crus podem dar mal-estar.
