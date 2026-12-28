import { Block, BlockComponentPlayerInteractEvent, BlockCustomComponent, Dimension, ItemStack, Player, system } from "@minecraft/server";
import { DADOS_F65 } from "../conteudo/gerado.js";
import { gravar, ler } from "../util/dados.js";
import { IDS, NS, PENEIRA, PENEIRA_SORTEIO, PENEIRA_TOQUES } from "../config.js";
import { aviso } from "../jogador/hud.js";
import { registrarAcao } from "../missoes/progresso.js";
import { definirEstado, lerEstado } from "../util/blocos.js";
import { quebrado } from "../util/explosao.js";
import { gastarDaMao, itemNaMao, soltarEmCima } from "../util/inventario.js";

/*
 * Peneira (como a do Ex Nihilo): toque nela com terra, cascalho, areia, poeira, cascalho do Nether ou
 * pedra do End na mão para carregar 1 bloco; depois cada toque peneira um pouco (PENEIRA_TOQUES toques, no máximo 1 a cada
 * 4 ticks: segurar o dedo conta como vários). No fim, cada linha da tabela PENEIRA (config.ts) é
 * sorteada à parte e o que sair pula em cima da peneira.
 * Estados: cl:carga = o que está na malha (0 = nada; ver CARGAS); cl:progresso = toques dados.
 * Sem tick: só custa alguma coisa quando o jogador toca.
 */
const CASCALHO_NETHER = `${NS}:cascalho_nether`;
export const CARGAS = ["", "minecraft:dirt", "minecraft:gravel", "minecraft:sand", IDS.poeira, CASCALHO_NETHER, "minecraft:end_stone"] as const;
const SOM: Readonly<Record<string, string>> = {
  "minecraft:dirt": "dig.grass", "minecraft:gravel": "dig.gravel", [CASCALHO_NETHER]: "dig.netherrack", "minecraft:end_stone": "dig.stone",
};
const ultimoToque = new Map<string, number>(); // no máximo 1 toque a cada 4 ticks por jogador

// 1.46.0 (Ex Nihilo: Sequentia): as malhas. Para cada achado da tabela do mod, vale a chance da melhor malha até a que
// está na peneira.
const MALHAS = ["string", "flint", "iron", "diamond", "emerald", "netherite"] as const;
const ITEM_MALHA: Readonly<Record<string, number>> = {
  "cl:malha_barbante": 0, "cl:malha_silex": 1, "cl:malha_ferro": 2, "cl:malha_diamante": 3, "cl:malha_esmeralda": 4, "cl:malha_netherita": 5,
};
const MALHA_ITEM = Object.fromEntries(Object.entries(ITEM_MALHA).map(([k, v]) => [v, k])) as Record<number, string>;
// 1.64.0: as linhas repetidas da mesma malha são sorteios à parte, como no mod (a terra tem 6 de pedrinha).
type Achado2 = { item: string; n: number; sorteios: number[][] }; // as chances em cada nível de malha ([] = nada próprio)
const TABELA = (() => {
  const t: Record<string, Record<string, Achado2>> = {};
  const fonte = DADOS_F65.peneira as unknown as Record<string, Record<string, [string, number, number][]>>;
  for (const [entrada, porMalha] of Object.entries(fonte))
    for (const [malha, lista] of Object.entries(porMalha)) {
      const nivel = MALHAS.indexOf(malha as (typeof MALHAS)[number]);
      for (const [item, n, chance] of lista) {
        const k = `${item}|${n}`;
        const a = ((t[entrada] ??= {})[k] ??= { item, n, sorteios: MALHAS.map(() => []) });
        a.sorteios[nivel].push(chance);
      }
    }
  return Object.fromEntries(Object.entries(t).map(([e, m]) => [e, Object.values(m)]));
})();
// O cascalho do Nether do pack solta mais coisas que o do Sequentia: com malha, a tabela sem malha continua valendo.
const SOMA = new Set<string>([CASCALHO_NETHER]);

export type Linha = { item: string; n: number; chance: number };
/** O que sai de um bloco com a malha `nivel` (0 = barbante ... 5 = netherita): cada linha é um sorteio à parte. */
export function linhasComMalha(bloco: string, nivel: number): Linha[] {
  const r: Linha[] = SOMA.has(bloco) ? (PENEIRA[bloco] ?? []).map((a) => ({ item: a.item, n: 1, chance: a.chance })) : [];
  for (const a of TABELA[bloco] ?? []) {
    let k = nivel;
    while (k >= 0 && !a.sorteios[k].length) k--;
    if (k >= 0) for (const chance of a.sorteios[k]) r.push({ item: a.item, n: a.n, chance });
  }
  return r;
}
/** As malhas (níveis e item) que mudam alguma coisa neste bloco, para o Catálogo. */
export function malhasDe(bloco: string): Array<{ nivel: number; malha: string }> {
  const niveis = MALHAS.map((_, k) => k).filter((k) => (TABELA[bloco] ?? []).some((a) => a.sorteios[k].length) || (k === 0 && SOMA.has(bloco)));
  return niveis.map((nivel) => ({ nivel, malha: MALHA_ITEM[nivel] }));
}

const PRONTAS = new Map<string, Linha[]>(); // as linhas de cada bloco e malha, montadas uma vez
function peneirarComMalha(bloco: string, nivel: number, soltar: (item: string, qtd: number) => void): boolean {
  const chave = `${bloco}|${nivel}`;
  let linhas = PRONTAS.get(chave);
  if (!linhas) PRONTAS.set(chave, (linhas = linhasComMalha(bloco, nivel)));
  let achou = false;
  for (const { item, n, chance } of linhas) {
    if (Math.random() >= chance) continue;
    soltar(item, n);
    achou = true;
  }
  return sortearListas(bloco, soltar) || achou;
}

/** As listas de "um item ou nada" (hortas e mudas da terra, PENEIRA_SORTEIO), com ou sem malha. */
function sortearListas(bloco: string, soltar: (item: string, qtd: number) => void): boolean {
  let achou = false;
  for (const { itens, chance } of PENEIRA_SORTEIO[bloco] ?? []) {
    if (Math.random() >= chance) continue;
    soltar(itens[Math.floor(Math.random() * itens.length)], 1);
    achou = true;
  }
  return achou;
}

/** Sorteia a tabela de um bloco (sem malha) e solta em cima da peneira. Retorna se saiu alguma coisa. */
export function peneirar(bloco: string, soltar: (item: string, qtd: number) => void): boolean {
  let achou = false;
  for (const { item, chance, max = 1 } of PENEIRA[bloco] ?? []) {
    if (Math.random() >= chance) continue;
    soltar(item, 1 + Math.floor(Math.random() * max));
    achou = true;
  }
  return sortearListas(bloco, soltar) || achou;
}

/** Um toque numa peneira carregada; no fim, sorteia (com a malha, se tiver). Retorna se terminou. */
function avancar(dim: Dimension, b: Block, jogador: Player | undefined): boolean {
  const carga = lerEstado<number>(b, "cl:carga");
  if (!carga) return false;
  const progresso = lerEstado<number>(b, "cl:progresso") + 1;
  if (progresso < PENEIRA_TOQUES) {
    definirEstado(b, "cl:progresso", progresso);
    return false;
  }
  const bloco = CARGAS[carga];
  definirEstado(b, "cl:carga", 0);
  definirEstado(b, "cl:progresso", 0);
  const nivel = ler<number | undefined>("malha", b, undefined);
  const soltar = (item: string, qtd: number) => {
    soltarEmCima(dim, b.location, item, qtd);
    if (item === "minecraft:diamond" && nivel !== undefined && jogador) registrarAcao(jogador, "ens_diamante");
  };
  const achou = nivel !== undefined ? peneirarComMalha(bloco, nivel, soltar) : peneirar(bloco, soltar);
  if (!achou && jogador) aviso(jogador, "cl.peneira.nada");
  if (jogador) registrarAcao(jogador, "peneirar");
  return true;
}

export const peneira: BlockCustomComponent = {
  onPlayerInteract(e: BlockComponentPlayerInteractEvent) {
    const jogador = e.player;
    if (!jogador) return;
    const agora = system.currentTick;
    if (agora - (ultimoToque.get(jogador.id) ?? -10) < 4) return;
    ultimoToque.set(jogador.id, agora);
    const mao = itemNaMao(jogador);
    // Malhas: tocar com uma põe (devolvendo a antiga); agachado de mão vazia tira.
    if (mao && ITEM_MALHA[mao.typeId] !== undefined) {
      const antiga = ler<number | undefined>("malha", e.block, undefined);
      gastarDaMao(jogador);
      if (antiga !== undefined) soltarEmCima(e.dimension, e.block.location, MALHA_ITEM[antiga], 1);
      gravar("malha", e.block, ITEM_MALHA[mao.typeId]);
      aviso(jogador, { translate: "cl.peneira.malha", with: { rawtext: [{ translate: new ItemStack(mao.typeId, 1).localizationKey }] } }, 2);
      if (ITEM_MALHA[mao.typeId] >= 2) registrarAcao(jogador, "ens_malha");
      return;
    }
    if (!mao && jogador.isSneaking) {
      const antiga = ler<number | undefined>("malha", e.block, undefined);
      if (antiga !== undefined) {
        gravar("malha", e.block, undefined);
        soltarEmCima(e.dimension, e.block.location, MALHA_ITEM[antiga], 1);
      } else aviso(jogador, "cl.peneira.sem_malha", 2);
      return;
    }
    const carga = lerEstado<number>(e.block, "cl:carga");
    if (carga === 0) {
      const k = mao ? CARGAS.indexOf(mao.typeId as (typeof CARGAS)[number]) : -1;
      if (k <= 0) {
        aviso(jogador, "cl.peneira.como");
        return;
      }
      gastarDaMao(jogador);
      definirEstado(e.block, "cl:carga", k);
      definirEstado(e.block, "cl:progresso", 0);
      e.dimension.playSound(SOM[CARGAS[k]] ?? "dig.sand", e.block.center());
      return;
    }
    e.dimension.playSound(SOM[CARGAS[carga]] ?? "dig.sand", e.block.center(), { volume: 0.5, pitch: 1.2 });
    avancar(e.dimension, e.block, jogador);
    // Peneiras em grupo (Sequentia): as carregadas até 2 blocos também andam.
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++) {
        if (!dx && !dz) continue;
        const v = e.dimension.getBlock({ x: e.block.x + dx, y: e.block.y, z: e.block.z + dz });
        if (v?.typeId === e.block.typeId) avancar(e.dimension, v, jogador);
      }
  },
};

/** Quebrar a peneira devolve a malha (1.64.0: ela sumia, e a próxima peneira posta ali já vinha com ela). */
export function registrarPeneira(): void {
  quebrado(({ block, dimension, brokenBlockPermutation }) => {
    if (brokenBlockPermutation.type.id !== IDS.peneira) return;
    const nivel = ler<number | undefined>("malha", block, undefined);
    if (nivel === undefined) return;
    gravar("malha", block, undefined);
    soltarEmCima(dimension, block.location, MALHA_ITEM[nivel], 1);
  });
}
