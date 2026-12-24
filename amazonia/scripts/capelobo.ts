import { Entity, Player, system, world } from "@minecraft/server";
import { CAPELOBO } from "./config.js";
import { ehNoite } from "./curupira.js";
import { vez } from "./historias.js";
import { chaoPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";
import { naSerra } from "./serra.js";

/*
 * Capelobo (1.5.0): corpo de gente, focinho de tamanduá, pés redondos. Ronda a Serra à noite.
 * O couro segura três quartos de todo golpe. A cada 10 s ele para e grita: aí o umbigo fica à mostra por 4,5 s, e é nele
 * que a pancada entra (o dobro do dano). Os grupos de componentes estão em tools/gerar-bichos.py. Vai embora ao amanhecer.
 */
const SUP = "minecraft:overworld";
const muda = new Map<string, number>(); // capelobo -> tick da próxima mudança
const gritando = new Set<string>();

function tentar(j: Player): void {
  if (Math.random() > vez(j, "capelobo", CAPELOBO.chance) || j.dimension.getEntities({ type: "am:capelobo", location: j.location, maxDistance: 96 }).length) return;
  const p = chaoPerto(j, 14);
  if (!p || !podeVir("capelobo", j, CAPELOBO.intervalo)) return;
  j.dimension.spawnEntity("am:capelobo", p);
  j.playSound("am.capelobo");
  titulo(j, "capelobo");
}

function cuidar(c: Entity): void {
  const perto = c.dimension.getPlayers({ location: c.location, maxDistance: 32 });
  if (!ehNoite()) {
    for (const j of perto) j.sendMessage({ translate: "am.capelobo.foi" });
    muda.delete(c.id);
    gritando.delete(c.id);
    return c.remove();
  }
  const quando = muda.get(c.id);
  if (quando === undefined) return void muda.set(c.id, system.currentTick + CAPELOBO.avanco);
  if (system.currentTick < quando) {
    if (gritando.has(c.id)) {
      for (const j of perto) j.onScreenDisplay.setActionBar({ translate: "am.capelobo.umbigo" });
      try {
        const f = c.getViewDirection();
        c.dimension.spawnParticle("minecraft:critical_hit_emitter", { x: c.location.x + f.x * 0.4, y: c.location.y + 1.1, z: c.location.z + f.z * 0.4 });
      } catch {
        // enfeite
      }
    }
    return;
  }
  if (gritando.delete(c.id)) {
    c.triggerEvent("am:avancar");
    muda.set(c.id, system.currentTick + CAPELOBO.avanco);
    return;
  }
  if (!perto.length) return;
  gritando.add(c.id);
  c.triggerEvent("am:gritar");
  muda.set(c.id, system.currentTick + CAPELOBO.grito);
  for (const j of perto) {
    j.playSound("am.capelobo");
    if (Math.hypot(j.location.x - c.location.x, j.location.z - c.location.z) <= CAPELOBO.alcanceGrito) j.addEffect("nausea", 80, { amplifier: 0, showParticles: false });
  }
}

export function registrarCapelobo(): void {
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    if (deadEntity.typeId !== "am:capelobo") return;
    muda.delete(deadEntity.id);
    gritando.delete(deadEntity.id);
    if (damageSource.damagingEntity instanceof Player) progredir(damageSource.damagingEntity, "evento", "capelobo", 1);
  });
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: c }) => {
    if (c.typeId === "am:capelobo" && j instanceof Player && !gritando.has(c.id)) j.onScreenDisplay.setActionBar({ translate: "am.capelobo.couro" });
  });
  system.runInterval(() => {
    if (ehNoite()) for (const j of world.getPlayers()) if (naSerra(j)) tentar(j);
  }, 600);
  system.runInterval(() => {
    for (const c of world.getDimension(SUP).getEntities({ type: "am:capelobo" })) cuidar(c);
  }, 10);
}
