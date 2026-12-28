import { BlockVolume, Dimension, ListBlockVolume, StructureRotation, system, Vector3, world } from "@minecraft/server";
import { MUNDO_PLANO, NATURAL_PLANO, NS } from "../config.js";
import { rng, sementeDe } from "../util/aleatorio.js";
import { cidadeDoChunk } from "./cidade.js";
import { talvezMasmorra } from "./masmorra.js";
import { porVeios } from "./minerios.js";

/*
 * 1.64.0: o que a geração natural põe no mundo infinito por features (tools/gerar-geracao.py) e nunca aparecia no mapa
 * pronto, porque o jogo não roda features em mundo plano: ilhas e geodos de slime do Tinkers 3, cristais de corindo,
 * jaspe e xisto do Quark, a horta árida do HarvestCraft 2 e as plantas selvagens do Farmer's Delight que são de areia.
 * O que no mod é do Nether ou do End fica no deserto, porque aqui não se vai a nenhum dos dois. O resto (plantas de outros
 * biomas, minérios) sai da peneira (config.ts).
 * O relevo (relevo.ts) chama isto uma vez por chunk novo, com um sorteio só daqui: o resto do relevo não muda.
 * Custo: 3 fillBlocks por chunk; a ilha e o geodo, uma vez a cada centenas de chunks.
 */
const SAL = 171;
const GIROS = [StructureRotation.None, StructureRotation.Rotate90, StructureRotation.Rotate180, StructureRotation.Rotate270];
type Tipo = "terra" | "ceu" | "sangue" | "ender" | "icor";
export interface Naturais {
  sorte: () => number;
  ilha?: { estrutura: string; tamanho: number; altura: number; y: number; giro: StructureRotation };
  geodo?: { tipo: Tipo; fora: string; raio: number };
}

/** O primeiro da lista em que a rolagem cai (no máximo um por chunk). */
function rolar<T extends { chance: number }>(lista: ReadonlyArray<T>, sorte: () => number): T | undefined {
  let r = sorte();
  return lista.find((x) => (r -= x.chance) < 0);
}

function ilhaDe({ tipo, y }: (typeof NATURAL_PLANO.ilhas)[number], forma: number, altura: number, giro: StructureRotation): Naturais["ilha"] {
  const estrutura = `${NS}:ilha_slime_${tipo}_${forma}`, t = world.structureManager.get(estrutura)?.size;
  return t && { estrutura, tamanho: Math.max(t.x, t.z), altura: t.y, y: y[0] + Math.floor(altura * (y[1] - y[0] + 1)), giro };
}

/** O que este chunk tem, decidido antes de mexer em qualquer bloco (a ilha precisa da área toda carregada). */
export function naturaisDoChunk(cx: number, cz: number, semente: number, nave: [number, number]): Naturais {
  const sorte = rng(sementeDe(semente, cx, cz, SAL));
  const r: Naturais = { sorte };
  const ilha = rolar(NATURAL_PLANO.ilhas, sorte);
  const forma = Math.floor(sorte() * 5), giro = GIROS[Math.floor(sorte() * 4)], altura = sorte();
  const geodo = rolar(NATURAL_PLANO.geodos, sorte);
  if (ilha) {
    // Longe das cidades: os prédios chegam à altura da ilha.
    const cidade = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1], [2, 2]].some(([dx, dz]) => cidadeDoChunk(cx + dx, cz + dz, semente, nave));
    if (!cidade) r.ilha = ilhaDe(ilha, forma, altura, giro);
  } else if (geodo) r.geodo = geodo;
  return r;
}

export function porNaturais(dim: Dimension, x0: number, z0: number, n: Naturais): void {
  if (n.ilha) {
    const { estrutura, tamanho, altura, y, giro } = n.ilha;
    const area = new BlockVolume({ x: x0, y, z: z0 }, { x: x0 + tamanho - 1, y: y + altura - 1, z: z0 + tamanho - 1 });
    // Como no mod: só no ar livre (nada de cortar uma construção).
    if (!dim.containsBlock(area, { excludeTypes: ["minecraft:air"] })) world.structureManager.place(estrutura, dim, { x: x0, y, z: z0 }, { rotation: giro });
  }
  if (n.geodo) porGeodo(dim, x0, z0, n.geodo, n.sorte);
  porPlantas(dim, x0, z0, n.sorte);
}

/** Os veios no subsolo saem em todos os chunks, inclusive embaixo das cidades. */
export const porVeiosNaturais = (dim: Dimension, x0: number, z0: number, sorte: () => number): void => porVeios(dim, x0, z0, sorte, NATURAL_PLANO.veios);

/**
 * Geodo de slime: a casca, uma camada de calcita e outra de cristal com alguns brotos (8,3%, que dão cachos para sempre:
 * scripts/tinkers/slime.ts), oco por dentro. No mod fica nas cavernas; aqui não há caverna, então metade aparece na areia.
 */
function porGeodo(dim: Dimension, x0: number, z0: number, g: NonNullable<Naturais["geodo"]>, sorte: () => number): void {
  const cx = x0 + 8, cz = z0 + 8, r = g.raio;
  const chao = dim.getTopmostBlock({ x: cx, z: cz });
  if (chao?.typeId !== "minecraft:sand") return; // já tem outra coisa ali
  const cy = chao.y + 1;
  const camadas: Vector3[][] = [[], [], [], []]; // casca, calcita, cristal, ar
  for (let dx = -r; dx <= r; dx++)
    for (let dy = -r; dy <= r; dy++)
      for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dy, dz) + (sorte() - 0.5) * 0.3;
        if (d > r + 0.3) continue;
        camadas[d > r - 1.2 ? 0 : d > r - 2.2 ? 1 : d > r - 3.2 ? 2 : 3].push({ x: cx + dx, y: cy + dy, z: cz + dz });
      }
  const cristal = `${NS}:bloco_cristal_slime_${g.tipo}`, broto = `${NS}:cristal_slime_brotando_${g.tipo}`, cacho = `${NS}:cacho_cristal_slime_${g.tipo}`;
  [g.fora, "minecraft:calcite", cristal, "minecraft:air"].forEach((bloco, k) => dim.fillBlocks(new ListBlockVolume(camadas[k]), bloco));
  for (const p of camadas[2]) {
    if (sorte() >= NATURAL_PLANO.geodoBrotos) continue;
    const b = dim.getBlock(p);
    b?.setType(broto);
    if (sorte() >= NATURAL_PLANO.geodoCachos) continue;
    const livre = b && [b.above(), b.below(), b.north(), b.south(), b.east(), b.west()].find((l) => l?.isAir);
    livre?.setType(cacho);
  }
}

/** Moitas na areia: cada tipo tem a sua chance por chunk e várias tentativas em volta de um ponto. */
function porPlantas(dim: Dimension, x0: number, z0: number, sorte: () => number): void {
  for (const { bloco, chance, tentativas, espalha } of NATURAL_PLANO.plantas) {
    if (sorte() >= chance) continue;
    const mx = x0 + 4 + Math.floor(sorte() * 8), mz = z0 + 4 + Math.floor(sorte() * 8);
    for (let i = 0; i < tentativas; i++) {
      const x = mx + Math.round((sorte() + sorte() - 1) * espalha), z = mz + Math.round((sorte() + sorte() - 1) * espalha);
      if (x < x0 || x > x0 + 15 || z < z0 || z > z0 + 15) continue; // o chunk do lado pode ainda não ter as dunas
      const topo = dim.getTopmostBlock({ x, z });
      const acima = topo?.typeId === "minecraft:sand" && topo.y >= MUNDO_PLANO.superficieY - 1 ? topo.above() : undefined;
      if (acima?.isAir) acima.setType(bloco);
    }
  }
}

/**
 * Para os testes no servidor (só com cheats): /scriptevent cl:teste_natural <ilha|geodo|masmorra> <número> <x> <z> põe um no
 * chunk x, z. Ilha: tipo × 5 + forma; geodo: a ordem de NATURAL_PLANO; masmorra: a funda (scripts/mundo/masmorra.ts).
 */
export function registrarNatural(): void {
  system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: j }) => {
    if (id !== "cl:teste_natural" || !j) return;
    const [oque, ...numeros] = message.split(" "), [n, cx, cz] = numeros.map(Number);
    const x0 = cx * 16, z0 = cz * 16;
    let k = 0;
    if (oque === "masmorra") talvezMasmorra(j.dimension, x0, z0, () => (k++ < 2 ? 0 : Math.random())); // 0 e 0: tem, e é a funda
    else if (oque === "geodo") porGeodo(j.dimension, x0, z0, NATURAL_PLANO.geodos[n], Math.random);
    else porNaturais(j.dimension, x0, z0, { sorte: () => 0.99, ilha: ilhaDe(NATURAL_PLANO.ilhas[Math.floor(n / 5)], n % 5, 0, GIROS[n % 4]) });
  });
}
