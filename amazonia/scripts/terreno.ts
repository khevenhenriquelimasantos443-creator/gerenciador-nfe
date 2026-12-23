import { BlockPermutation, BlockVolume, Dimension, Vector3, system } from "@minecraft/server";

/*
 * O chão de verdade na selva. dimension.getTopmostBlock devolve o bloco mais alto, que na floresta é a copa das
 * árvores: aqui a busca desce por folha, tronco, cipó e planta até a terra ou a água.
 */
const MOLE = /(_leaves|_log|_wood|vine|_sapling|bamboo|short_grass|tall_grass|fern|cocoa|melon_block|flower|dandelion|poppy|bush|kelp|seagrass|leaf_litter|snow_layer|scaffolding|mushroom|orchid|tulip|daisy|allium|bluet)/;
export const ehAgua = (id: string | undefined): boolean => id === "minecraft:water" || id === "minecraft:flowing_water";
export const ehMole = (id: string): boolean => id === "minecraft:air" || MOLE.test(id) || (id.startsWith("am:") && /muda_|pe_|roca_|cacho_|fruto_|ourico/.test(id));

export type Chao = { y: number; agua: boolean; id: string };

/** Chão ou superfície da água na coluna (x, z); undefined se não estiver carregada. */
export function chaoEm(dim: Dimension, x: number, z: number): Chao | undefined {
  try {
    const t = dim.getTopmostBlock({ x, z });
    if (!t) return undefined;
    for (let y = t.y; y > t.y - 64; y--) {
      const b = dim.getBlock({ x, y, z });
      if (!b) return undefined;
      if (ehAgua(b.typeId)) return { y, agua: true, id: b.typeId };
      if (!ehMole(b.typeId)) return { y, agua: false, id: b.typeId };
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/** Há espaço de pé (2 blocos livres) em cima do chão? */
export function livreEm(dim: Dimension, x: number, y: number, z: number): boolean {
  try {
    return [0, 1].every((d) => dim.getBlock({ x, y: y + d, z })?.isAir === true);
  } catch {
    return false;
  }
}

/** Um lugar de pé, no chão, perto de (x, z): procura em volta, para não ficar dentro de tronco ou água. */
export function lugarDePe(dim: Dimension, x: number, z: number, raio = 12): Vector3 | undefined {
  for (let r = 0; r <= raio; r++)
    for (let dx = -r; dx <= r; dx++)
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const c = chaoEm(dim, x + dx, z + dz);
        if (c && !c.agua && livreEm(dim, x + dx, c.y + 1, z + dz)) return { x: x + dx, y: c.y + 1, z: z + dz };
      }
  return undefined;
}

export function por(dim: Dimension, x: number, y: number, z: number, id: string, estados: Record<string, string | number | boolean> = {}): void {
  try {
    dim.getBlock({ x, y, z })?.setPermutation(BlockPermutation.resolve(id, estados));
  } catch {
    // fora do carregado ou bloco que não existe nesta versão
  }
}

export function coluna(dim: Dimension, x: number, y0: number, y1: number, z: number, id: string): void {
  if (y1 < y0) return;
  try {
    dim.fillBlocks(new BlockVolume({ x, y: y0, z }, { x, y: y1, z }), id);
  } catch {
    // fora do carregado
  }
}

/** Faz uma lista grande de tarefas aos poucos, para não travar o celular. */
export function aosPoucos(tarefas: Array<() => void>, porTick: number, fim?: () => void): void {
  let i = 0;
  const id = system.runInterval(() => {
    const ate = Math.min(tarefas.length, i + porTick);
    for (; i < ate; i++) tarefas[i]();
    if (i < tarefas.length) return;
    system.clearRun(id);
    fim?.();
  }, 1);
}
