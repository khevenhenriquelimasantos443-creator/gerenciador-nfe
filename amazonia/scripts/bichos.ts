import { BlockCustomComponent, ItemStack, Player, system, world } from "@minecraft/server";
import { MATAPI } from "./config.js";
import { dar } from "./inventario.js";
import { fatorSorte } from "./sorte.js";

/*
 * Fase 2: o que os bichos precisam de script.
 * - Arpão: peixe morto com o arpão na mão solta o dobro.
 * - Matapi: armadilha de fibra. Dentro da água, a cada 30 s tem chance de pegar algo (até 4). Toque para esvaziar.
 */
const PEIXES = new Set(["am:piranha", "am:pirarucu", "am:tambaqui"]);

const peixes = (b: { permutation: { getState(n: never): unknown } }): number => (b.permutation.getState("am:peixes" as never) as number) ?? 0;

export const matapi: BlockCustomComponent = {
  onTick({ block }) {
    if (!block.isWaterlogged) return;
    const n = peixes(block);
    if (n >= MATAPI.max || Math.random() > MATAPI.chance) return;
    block.setPermutation(block.permutation.withState("am:peixes" as never, (n + 1) as never));
  },
  onPlayerInteract({ block, player }) {
    if (!player) return;
    if (!block.isWaterlogged) return player.sendMessage({ translate: "am.matapi.seco" });
    const n = peixes(block);
    if (n === 0) return player.sendMessage({ translate: "am.matapi.vazio" });
    const pegou = Math.max(1, Math.round(n * fatorSorte(player)));
    for (let i = 0; i < pegou; i++) {
      const r = Math.random();
      let acc = 0;
      const item = MATAPI.saque.find(([, p]) => (acc += p) > r)?.[0] ?? "am:camarao";
      dar(player, item, 1);
    }
    block.setPermutation(block.permutation.withState("am:peixes" as never, 0 as never));
    player.playSound("bucket.empty_fish");
  },
};

export function registrarBichos(): void {
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (!(j instanceof Player) || !PEIXES.has(deadEntity.typeId)) return;
    const mao = j.getComponent("minecraft:inventory")?.container?.getItem(j.selectedSlotIndex);
    if (mao?.typeId !== "am:arpao") return;
    try {
      deadEntity.dimension.spawnItem(new ItemStack(deadEntity.typeId, 1), deadEntity.location);
    } catch {
      // bicho já sumiu
    }
  });
  world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
    if (block.typeId === "am:matapi" && !block.isWaterlogged) system.run(() => player.sendMessage({ translate: "am.matapi.seco" }));
  });
}
