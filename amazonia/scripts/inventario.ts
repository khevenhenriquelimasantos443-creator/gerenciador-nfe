import { Dimension, ItemStack, Player, Vector3 } from "@minecraft/server";

export function dar(j: Player, item: string, quantidade: number): void {
  const c = j.getComponent("minecraft:inventory")?.container;
  const sobra = c ? c.addItem(new ItemStack(item, quantidade)) : new ItemStack(item, quantidade);
  if (sobra) j.dimension.spawnItem(sobra, j.location);
}

export function contar(j: Player, item: string): number {
  const c = j.getComponent("minecraft:inventory")?.container;
  if (!c) return 0;
  let n = 0;
  for (let i = 0; i < c.size; i++) {
    const s = c.getItem(i);
    if (s?.typeId === item) n += s.amount;
  }
  return n;
}

/** Põe um baú em `p` com estes itens (cada um num espaço). */
export function criarBau(dim: Dimension, p: Vector3, itens: Array<[string, number]>): void {
  try {
    const b = dim.getBlock(p);
    if (!b) return;
    b.setType("minecraft:chest");
    const c = b.getComponent("minecraft:inventory")?.container;
    itens.forEach(([item, n], i) => c?.setItem(i, new ItemStack(item, n)));
  } catch {
    // fora do mundo carregado
  }
}

/** Tira 1 do item na mão. */
export function gastarDaMao(j: Player): void {
  const c = j.getComponent("minecraft:inventory")?.container;
  const s = c?.getItem(j.selectedSlotIndex);
  if (!c || !s) return;
  if (s.amount > 1) {
    s.amount -= 1;
    c.setItem(j.selectedSlotIndex, s);
  } else c.setItem(j.selectedSlotIndex, undefined);
}

export const naMao = (j: Player) => j.getComponent("minecraft:inventory")?.container?.getItem(j.selectedSlotIndex);

/** Tira 1 do primeiro item da lista que o jogador tiver; devolve qual foi. */
export function tirarUm(j: Player, aceitos: readonly string[]): string | undefined {
  const c = j.getComponent("minecraft:inventory")?.container;
  if (!c) return undefined;
  for (const id of aceitos)
    for (let i = 0; i < c.size; i++) {
      const s = c.getItem(i);
      if (s?.typeId !== id) continue;
      if (s.amount > 1) {
        s.amount -= 1;
        c.setItem(i, s);
      } else c.setItem(i, undefined);
      return id;
    }
  return undefined;
}
