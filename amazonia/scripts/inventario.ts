import { ItemStack, Player } from "@minecraft/server";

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
