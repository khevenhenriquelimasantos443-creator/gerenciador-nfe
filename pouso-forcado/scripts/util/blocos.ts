import { Block, ItemStack } from "@minecraft/server";

// Os tipos do @minecraft/server só conhecem estados vanilla; estes helpers
// fazem o cast para estados próprios ("cl:...") num lugar só.
type Estado = boolean | number | string;

export function lerEstado<T extends Estado>(bloco: Block, nome: string): T {
  return bloco.permutation.getState(nome as never) as unknown as T;
}

export function definirEstado(bloco: Block, nome: string, valor: Estado): void {
  bloco.setPermutation(bloco.permutation.withState(nome as never, valor as never));
}

/**
 * O bloco inteiro como item ("Toque Suave" das máquinas), ou nada quando tirá-lo assim perderia ou dobraria coisas: o que tem
 * inventário e os do add-on que não são minério (o que eles guardam cai pelo script da quebra, junto com o próprio bloco).
 * Nesses casos, quebre com `setblock … air destroy`.
 */
export function blocoComoItem(b: Block): ItemStack | undefined {
  if (b.typeId.startsWith("cl:") ? !b.typeId.startsWith("cl:minerio_") : b.getComponent("minecraft:inventory")) return undefined;
  return b.getItemStack(1, false);
}

/** Os 6 vizinhos do bloco. Ignora posições fora do mundo/chunk não carregado. */
export function vizinhos(bloco: Block): Block[] {
  const lista: Block[] = [];
  const passos = [() => bloco.above(), () => bloco.below(), () => bloco.north(), () => bloco.south(), () => bloco.east(), () => bloco.west()];
  for (const passo of passos) {
    try {
      const b = passo();
      if (b) lista.push(b);
    } catch {
      // chunk vizinho descarregado: só ignora
    }
  }
  return lista;
}
