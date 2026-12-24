import { BlockCustomComponent, Player, system, world } from "@minecraft/server";
import { MANTO, SERRA } from "./config.js";
import { tepui } from "./cabeceiras.js";
import { estaChovendo } from "./clima.js";
import { contar, dar, gastarDaMao, naMao } from "./inventario.js";
import { chaoPerto } from "./lendas.js";
import { progredir } from "./missoes.js";

/*
 * Pacote 5 (1.5.0): a Serra.
 * - No mapa que vem no add-on ela é um bioma de verdade (am:serra, do pack TERRENO). Nos outros mundos, vale a volta das Cabeceiras.
 * - Galo-da-serra e gavião-real moram aqui (o que cada um faz fica em fauna.ts).
 * - Bromélia: guarda água limpa da chuva; com a cuia, dá para beber.
 * - Manto do Gavião: na mão, durante a queda, plana para onde o jogador olha.
 */
const SUP = "minecraft:overworld";

export function naSerra(j: Player): boolean {
  if (j.dimension.id !== SUP) return false;
  try {
    if (j.dimension.getBiome(j.location).id === "am:serra") return true;
  } catch {
    return false;
  }
  const t = tepui();
  return !!t && t.estado !== "marcado" && Math.hypot(j.location.x - t.x, j.location.z - t.z) <= SERRA.perto;
}

function trazerBichos(j: Player): void {
  for (const [id, max] of Object.entries(SERRA.bichos)) {
    if (Math.random() > SERRA.chanceBicho || j.dimension.getEntities({ type: id, location: j.location, maxDistance: 48 }).length >= max) continue;
    const p = chaoPerto(j, 16);
    if (p) j.dimension.spawnEntity(id, p);
  }
}

// ---------------------------------------------------------------- bromélia
export const bromelia: BlockCustomComponent = {
  onTick({ block }) {
    if (block.permutation.getState("am:cheia" as never) === (true as never)) return;
    if (estaChovendo() || Math.random() < SERRA.chanceEncher) block.setPermutation(block.permutation.withState("am:cheia" as never, true as never));
  },
  onPlayerInteract({ block, player }) {
    if (!player) return;
    const cheia = (block.permutation.getState("am:cheia" as never) as unknown) === true;
    if (!cheia || naMao(player)?.typeId !== "am:cuia") return player.onScreenDisplay.setActionBar({ translate: cheia ? "am.bromelia.dica" : "am.bromelia.vazia" });
    gastarDaMao(player);
    dar(player, "am:cuia_agua", 1);
    block.setPermutation(block.permutation.withState("am:cheia" as never, false as never));
    player.playSound("bucket.fill_water", { volume: 0.6, pitch: 1.4 });
    progredir(player, "evento", "bromelia", 1);
  },
};

// ---------------------------------------------------------------- manto
const voando = new Map<string, { x: number; z: number }>(); // jogador -> onde o voo começou
const comManto = new Set<string>();

function planar(j: Player): void {
  const p = j.location, v = j.getVelocity(), inicio = voando.get(j.id);
  const caindo = !j.isOnGround && !j.isInWater && !j.isClimbing && !j.isFlying && !j.isGliding && !j.getComponent("minecraft:riding");
  if (!caindo || (!inicio && v.y > -0.25)) {
    if (!inicio) return;
    voando.delete(j.id);
    if (Math.hypot(p.x - inicio.x, p.z - inicio.z) >= MANTO.minimo) progredir(j, "evento", "planar", 1);
    return;
  }
  if (!inicio) {
    voando.set(j.id, { x: p.x, z: p.z });
    j.playSound("mob.enderdragon.flap", { volume: 0.4, pitch: 1.5 });
  }
  j.addEffect("slow_falling", 12, { amplifier: 0, showParticles: false });
  const d = j.getViewDirection(), l = Math.hypot(d.x, d.z);
  if (l < 0.05) return;
  // Completa o que falta para a velocidade do voo, para não acelerar sem fim.
  j.applyImpulse({ x: (d.x / l) * MANTO.frente - v.x, y: Math.max(0, MANTO.queda - v.y), z: (d.z / l) * MANTO.frente - v.z });
}

export function registrarSerra(): void {
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (naSerra(j)) trazerBichos(j);
  }, 600);
  // Quem está com o manto na mão é conferido a cada meio segundo; só para esses roda o voo.
  system.runInterval(() => {
    comManto.clear();
    for (const j of world.getPlayers()) if (contar(j, "am:manto_gaviao") > 0 && naMao(j)?.typeId === "am:manto_gaviao") comManto.add(j.id);
  }, 10);
  system.runInterval(() => {
    if (!comManto.size && !voando.size) return;
    for (const j of world.getPlayers())
      if (comManto.has(j.id)) planar(j);
      else voando.delete(j.id);
  }, 3);
}
