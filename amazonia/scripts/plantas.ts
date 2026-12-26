import { Block, BlockCustomComponent, Dimension, ItemStack, world } from "@minecraft/server";
import { IRA, PLANTAS } from "./config.js";
import { chuvosa } from "./clima.js";
import { mudarIra } from "./curupira.js";
import { fatorSorte } from "./sorte.js";
import { coluna, ehAgua, ehMole, ehTronco, por } from "./terreno.js";

/*
 * Plantas de verdade: a roça de mandioca (planta com a maniva), o pé de guaraná e as mudas nativas (açaizeiro,
 * castanheira e cupuaçuzeiro), que viram árvore. Os frutos ficam na árvore: toque no maduro para colher; ele volta a crescer.
 */
const estagio = (b: Block, nome: string): number => (b.permutation.getState(nome as never) as unknown as number) ?? 0;
/** O tique ainda pode chegar depois que a planta saiu dali: aí o bloco é ar e não tem o estado. */
const mudar = (b: Block, nome: string, v: number) => {
  if (b.permutation.getState(nome as never) !== undefined) b.setPermutation(b.permutation.withState(nome as never, v as never));
};
/** Chance de crescer: o dobro na estação chuvosa e o dobro em cima de terra preta. */
const sorte = (chance: number, b: Block) => Math.random() < chance * (chuvosa() ? 2 : 1) * (b.below()?.typeId === "am:terra_preta" ? 2 : 1);

export const roca: BlockCustomComponent = {
  onTick({ block }) {
    const n = estagio(block, "am:estagio");
    if (n < 3 && sorte(PLANTAS.chanceRoca, block)) mudar(block, "am:estagio", n + 1);
  },
};

/** Fruto na árvore e pé de guaraná: maduro no estágio 2. */
export const fruto: BlockCustomComponent = {
  onTick({ block }) {
    const n = estagio(block, "am:maduro");
    if (n < 2 && sorte(PLANTAS.chanceFruto, block)) mudar(block, "am:maduro", n + 1);
  },
  onPlayerInteract({ block, player, dimension }) {
    if (!player) return;
    const c = PLANTAS.colheita[block.typeId];
    if (!c || estagio(block, "am:maduro") < 2) return player.onScreenDisplay.setActionBar({ translate: "am.planta.verde" });
    const [item, min, max] = c;
    const n = Math.max(1, Math.round((min + Math.floor(Math.random() * (max - min + 1))) * fatorSorte(player)));
    dimension.spawnItem(new ItemStack(item, n), { ...block.center(), y: block.y + 0.2 });
    mudar(block, "am:maduro", 0);
    player.playSound("block.sweet_berry_bush.pick");
  },
};

// ---------------------------------------------------------------- árvores
const FOLHA = "minecraft:jungle_leaves", TRONCO = "minecraft:jungle_log";
/** Põe folha só onde está vazio (persistente: não some sem tronco perto). */
function folha(dim: Dimension, x: number, y: number, z: number): void {
  const b = dim.getBlock({ x, y, z });
  if (b?.isAir) por(dim, x, y, z, FOLHA, { persistent_bit: true });
}
function pendurar(dim: Dimension, x: number, y: number, z: number, id: string): void {
  if (dim.getBlock({ x, y, z })?.isAir) por(dim, x, y, z, id, { "am:maduro": Math.floor(Math.random() * 2) });
}
/** O tronco cabe? Só atravessa ar, folha, cipó e planta (nunca uma construção). */
function cabe(dim: Dimension, x: number, y: number, z: number, altura: number, largura = 1): boolean {
  for (let dy = 0; dy <= altura; dy++)
    for (let dx = 0; dx < largura; dx++)
      for (let dz = 0; dz < largura; dz++) {
        if (!dx && !dy && !dz) continue; // a própria muda
        const b = dim.getBlock({ x: x + dx, y: y + dy, z: z + dz });
        if (!b || !ehMole(b.typeId) || ehAgua(b.typeId) || ehTronco(b.typeId)) return false;
      }
  return true;
}

function acaizeiro(dim: Dimension, x: number, y: number, z: number): boolean {
  const h = 7 + Math.floor(Math.random() * 4);
  if (!cabe(dim, x, y, z, h + 1)) return false;
  for (let i = 0; i < h; i++) por(dim, x, y + i, z, TRONCO);
  const t = y + h;
  folha(dim, x, t, z);
  folha(dim, x, t + 1, z);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    folha(dim, x + dx, t, z + dz);
    folha(dim, x + dx * 2, t, z + dz * 2);
    folha(dim, x + dx * 3, t - 1, z + dz * 3); // palma caída
  }
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) folha(dim, x + dx, t, z + dz);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) pendurar(dim, x + dx, t - 1, z + dz, "am:cacho_acai");
  return true;
}

function cupuacuzeiro(dim: Dimension, x: number, y: number, z: number): boolean {
  if (!cabe(dim, x, y, z, 5)) return false;
  for (let i = 0; i < 4; i++) por(dim, x, y + i, z, TRONCO);
  for (let dy = 3; dy <= 5; dy++) {
    const r = dy === 5 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.abs(dx) + Math.abs(dz) < r * 2) folha(dim, x + dx, y + dy, z + dz);
  }
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1]]) pendurar(dim, x + dx, y + 2, z + dz, "am:fruto_cupuacu");
  return true;
}

function castanheira(dim: Dimension, x: number, y: number, z: number): boolean {
  const h = 15 + Math.floor(Math.random() * 5);
  if (!cabe(dim, x, y, z, h, 2)) return false;
  for (let i = 0; i < h; i++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) por(dim, x + dx, y + i, z + dz, TRONCO);
  for (let dy = -2; dy <= 2; dy++) {
    const r = dy === 2 ? 2 : dy === -2 ? 3 : 4;
    for (let dx = -r; dx <= r + 1; dx++)
      for (let dz = -r; dz <= r + 1; dz++) if (Math.hypot(dx - 0.5, dz - 0.5) <= r + 0.3) folha(dim, x + dx, y + h + dy, z + dz);
  }
  for (const [dx, dz] of [[2, 0], [-1, 1], [0, 2], [1, -1], [3, 2]]) pendurar(dim, x + dx, y + h - 3, z + dz, "am:ourico");
  return true;
}

/** Seringueira: tronco reto e copa alta. `forcar`: a do seringal, que abre o próprio lugar. */
export function seringueiraAdulta(dim: Dimension, x: number, y: number, z: number, forcar = false): boolean {
  const h = 6 + Math.floor(Math.random() * 3);
  if (forcar) coluna(dim, x, y, y + h + 1, z, "minecraft:air");
  else if (!cabe(dim, x, y, z, h + 2)) return false;
  for (let i = 0; i < h; i++) por(dim, x, y + i, z, "am:seringueira");
  for (let dy = -1; dy <= 2; dy++) {
    const r = dy === 2 ? 1 : dy === -1 ? 1 : 2;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.abs(dx) + Math.abs(dz) < r * 2 || r === 1) folha(dim, x + dx, y + h + dy, z + dz);
  }
  return true;
}

const ARVORES: Readonly<Record<string, (d: Dimension, x: number, y: number, z: number) => boolean>> = {
  "am:muda_acai": acaizeiro,
  "am:muda_cupuacu": cupuacuzeiro,
  "am:muda_castanheira": castanheira,
  "am:muda_seringueira": (d, x, y, z) => seringueiraAdulta(d, x, y, z),
};
export const NATIVAS = new Set([...Object.keys(ARVORES), "am:pe_guarana"]);

export const muda: BlockCustomComponent = {
  onTick({ block, dimension }) {
    if (sorte(PLANTAS.chanceMuda, block)) ARVORES[block.typeId]?.(dimension, block.x, block.y, block.z);
  },
  /** Farinha de osso: cresce na hora em 1 de cada 3 vezes. */
  onPlayerInteract({ block, player, dimension }) {
    const inv = player?.getComponent("minecraft:inventory")?.container;
    const mao = player && inv?.getItem(player.selectedSlotIndex);
    if (!player || !inv || mao?.typeId !== "minecraft:bone_meal") return;
    if (mao.amount > 1) {
      mao.amount -= 1;
      inv.setItem(player.selectedSlotIndex, mao);
    } else inv.setItem(player.selectedSlotIndex, undefined);
    player.playSound("item.bone_meal.use");
    if (Math.random() < 0.34 && !ARVORES[block.typeId]?.(dimension, block.x, block.y, block.z)) player.onScreenDisplay.setActionBar({ translate: "am.planta.sem_espaco" });
  },
};

export function registrarPlantas(): void {
  world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
    if (NATIVAS.has(block.typeId)) mudarIra(player, -IRA.mudaNativa);
  });
}
