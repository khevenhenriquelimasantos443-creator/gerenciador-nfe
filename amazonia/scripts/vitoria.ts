import { BlockCustomComponent, BlockVolume, Dimension, Player, system, world } from "@minecraft/server";
import { VITORIA } from "./config.js";
import { aCeuAberto } from "./agua.js";
import { ehNoite, naSelva } from "./curupira.js";
import { descobrir } from "./historias.js";
import { contar, dar, gastarDaMao, naMao } from "./inventario.js";
import { progredir } from "./missoes.js";
import { ehAgua, chaoEm, por } from "./terreno.js";

/*
 * Vitória-régia: folha gigante que flutua e aguenta gente em cima. Dá um botão que abre à noite (branco numa noite, rosa na
 * outra) e fecha de dia. Colhida aberta, dá uma muda; nas noites de lua cheia, dá a Flor de Naiá, a moça que se jogou no
 * lago por amor a Jaci, a lua. O Colar de Jaci cura ao luar e segura a sede à noite.
 * am:flor: 0 sem flor, 1 botão, 2 branca aberta, 3 rosa aberta.
 */
const PAD = "am:vitoria_regia";
/** 0 na lua cheia e nas noites vizinhas; senão, quantos dias faltam. */
export function diasParaLuaCheia(): number {
  const f = Number(world.getMoonPhase());
  return f === 0 || f === 1 || f === 7 ? 0 : 7 - f;
}

/** Põe a folha na água da superfície em (x, y da água, z). */
export function porVitoria(dim: Dimension, x: number, y: number, z: number): boolean {
  try {
    if (!ehAgua(dim.getBlock({ x, y, z })?.typeId) || !dim.getBlock({ x, y: y + 1, z })?.isAir) return false;
    // A folha é maior que o bloco: as vizinhas ficam a pelo menos 2 blocos.
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (dim.getBlock({ x: x + i, y: y + 1, z: z + k })?.typeId === PAD) return false;
    por(dim, x, y + 1, z, PAD, { "am:flor": Math.random() < 0.4 ? 1 : 0 });
    return true;
  } catch {
    return false;
  }
}

export const vitoria: BlockCustomComponent = {
  onTick({ block }) {
    if (!ehAgua(block.below()?.typeId)) return void block.setType("minecraft:air"); // secou embaixo
    const f = (block.permutation.getState("am:flor" as never) as unknown as number) ?? 0;
    let n = f;
    if (f === 0 && Math.random() < VITORIA.chanceBotao) n = 1;
    else if (f === 1 && ehNoite()) n = world.getDay() % 2 === 0 ? 2 : 3;
    else if (f >= 2 && !ehNoite()) n = 1;
    if (n !== f) block.setPermutation(block.permutation.withState("am:flor" as never, n as never));
  },
  onPlayerInteract({ block, player, dimension }) {
    if (!player || naMao(player)?.typeId === "am:muda_vitoria") return;
    const f = (block.permutation.getState("am:flor" as never) as unknown as number) ?? 0;
    if (f < 2) return player.onScreenDisplay.setActionBar({ translate: f === 1 ? "am.vitoria.botao" : "am.vitoria.sem" });
    block.setPermutation(block.permutation.withState("am:flor" as never, 0 as never));
    player.playSound("block.sweet_berry_bush.pick");
    if (ehNoite() && diasParaLuaCheia() === 0) {
      dar(player, "am:flor_naia", 1);
      player.playSound("am.jaci");
      player.sendMessage({ translate: "am.vitoria.naia" });
      try {
        dimension.spawnParticle("minecraft:endrod", { ...block.center(), y: block.y + 0.8 });
      } catch {
        // enfeite
      }
      descobrir(player, "naia");
    } else dar(player, "am:muda_vitoria", 1);
  },
};

const ultimo = new Map<string, number>();
function plantar(j: Player): void {
  if (naMao(j)?.typeId !== "am:muda_vitoria" || system.currentTick - (ultimo.get(j.id) ?? -99) < 6) return;
  const alvo = j.getBlockFromViewDirection({ includeLiquidBlocks: true, maxDistance: 7 })?.block;
  if (!alvo || !ehAgua(alvo.typeId)) return;
  ultimo.set(j.id, system.currentTick);
  if (!porVitoria(j.dimension, alvo.x, alvo.y, alvo.z)) return j.onScreenDisplay.setActionBar({ translate: "am.vitoria.espaco" });
  gastarDaMao(j);
  j.playSound("random.splash", { volume: 0.4, pitch: 1.4 });
  progredir(j, "evento", "vitoria", 1);
}

/** De vez em quando, um grupo de folhas aparece na água da selva, longe da vista (serve também para mundos antigos). */
function espalhar(j: Player): void {
  if (!naSelva(j) || Math.random() > VITORIA.chanceNascer) return;
  const a = Math.random() * Math.PI * 2;
  const x = Math.floor(j.location.x + Math.cos(a) * VITORIA.longe), z = Math.floor(j.location.z + Math.sin(a) * VITORIA.longe);
  const c = chaoEm(j.dimension, x, z);
  if (!c?.agua) return;
  try {
    const r = 14;
    if (j.dimension.containsBlock(new BlockVolume({ x: x - r, y: c.y, z: z - r }, { x: x + r, y: c.y + 1, z: z + r }), { includeTypes: [PAD] }, true)) return;
  } catch {
    return;
  }
  const n = VITORIA.minimo + Math.floor(Math.random() * (VITORIA.maximo - VITORIA.minimo + 1));
  for (let i = 0; i < n; i++) porVitoria(j.dimension, x + Math.floor(Math.random() * 11) - 5, c.y, z + Math.floor(Math.random() * 11) - 5);
}

export function registrarVitoria(): void {
  world.afterEvents.itemUse.subscribe(({ source }) => void system.run(() => plantar(source)));
  world.afterEvents.playerInteractWithBlock.subscribe(({ player }) => plantar(player));
  system.runInterval(() => {
    for (const j of world.getPlayers()) espalhar(j);
  }, 600);
  system.runInterval(() => {
    if (!ehNoite()) return;
    for (const j of world.getPlayers()) if (contar(j, "am:colar_jaci") > 0 && aCeuAberto(j)) j.addEffect("regeneration", 120, { amplifier: 0, showParticles: false });
  }, 60);
}
