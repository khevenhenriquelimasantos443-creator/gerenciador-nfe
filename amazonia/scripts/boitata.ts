import { Entity, Player, system, world } from "@minecraft/server";
import { BOITATA } from "./config.js";
import { estaChovendo } from "./clima.js";
import { ehNoite, mudarIra, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { dar } from "./inventario.js";
import { chaoPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";

/*
 * Boitatá: a cobra de fogo que guarda a mata de quem a queima. Vem à noite (sem chuva) ou quando alguém põe fogo na selva.
 * Persegue quem corre; queima e ofusca. Agachado e parado por 8 s, ele se acalma, vai embora e deixa uma brasa.
 * Também dá para enfrentar: água o machuca.
 */
const SUP = "minecraft:overworld";
const NASCEU = "am:nasceu";
const paradoHa = new Map<string, number>(); // jogador -> meios segundos agachado e parado
const calmo = new Set<string>(); // boitatás calmos

function chamar(j: Player): boolean {
  if (j.dimension.getEntities({ type: "am:boitata", location: j.location, maxDistance: 96 }).length) return false;
  const p = chaoPerto(j, 12);
  if (!p || !podeVir("boitata", j, BOITATA.intervalo)) return false;
  j.dimension.spawnEntity("am:boitata", p).setDynamicProperty(NASCEU, world.getAbsoluteTime());
  j.playSound("am.boitata");
  titulo(j, "boitata");
  return true;
}

function cuidar(b: Entity): void {
  const { x, y, z } = b.location, dim = b.dimension;
  try {
    dim.spawnParticle("minecraft:basic_flame_particle", { x: x + Math.random() - 0.5, y: y + 0.4 + Math.random() * 0.5, z: z + Math.random() - 0.5 });
  } catch {
    // enfeite
  }
  const perto = dim.getPlayers({ location: b.location, maxDistance: 24 });
  if (!ehNoite() && world.getAbsoluteTime() - ((b.getDynamicProperty(NASCEU) as number | undefined) ?? 0) > 1200 || world.getAbsoluteTime() - ((b.getDynamicProperty(NASCEU) as number | undefined) ?? 0) > BOITATA.duracao) {
    for (const j of perto) j.sendMessage({ translate: "am.boitata.foi" });
    calmo.delete(b.id);
    return b.remove();
  }
  const j = perto[0];
  if (!j) return;
  const n = paradoHa.get(j.id) ?? 0;
  if (n >= 2 && !calmo.has(b.id)) {
    calmo.add(b.id);
    b.triggerEvent("am:acalmar");
  } else if (n < 2 && calmo.delete(b.id)) b.triggerEvent("am:enfurecer");
  if (n < BOITATA.calmaMeiosSegundos) {
    if (n >= 2) j.onScreenDisplay.setActionBar({ rawtext: [{ translate: "am.boitata.calma" }, { text: ` §6${"▮".repeat(Math.ceil(n / 2))}§8${"▯".repeat(Math.max(0, BOITATA.calmaMeiosSegundos / 2 - Math.ceil(n / 2)))}` }] });
    else if (system.currentTick % 100 < 10) j.onScreenDisplay.setActionBar({ translate: "am.boitata.dica" });
    return;
  }
  calmo.delete(b.id);
  b.remove();
  paradoHa.delete(j.id);
  dar(j, "am:brasa_boitata", 1);
  j.playSound("random.fizz");
  j.sendMessage({ translate: "am.boitata.acalmou" });
  progredir(j, "evento", "boitata", 1);
}

export function registrarBoitata(): void {
  world.afterEvents.playerInteractWithBlock.subscribe(({ player: j, block, itemStack, beforeItemStack }) => {
    const id = (beforeItemStack ?? itemStack)?.typeId;
    if (id !== "minecraft:flint_and_steel" && id !== "minecraft:fire_charge") return;
    if (/campfire|candle|tnt|^am:/.test(block.typeId) || !naSelva(j)) return;
    mudarIra(j, BOITATA.iraFogo);
    if (Math.random() < BOITATA.chanceFogo) system.runTimeout(() => void (j.isValid && chamar(j)), 60);
  });
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
    if (damagingEntity.typeId !== "am:boitata" || !hitEntity.isValid) return;
    hitEntity.setOnFire(BOITATA.fogoSegundos, true);
    if (hitEntity instanceof Player) hitEntity.addEffect("blindness", 50, { amplifier: 0, showParticles: false });
  });
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    if (deadEntity.typeId !== "am:boitata") return;
    calmo.delete(deadEntity.id);
    if (damageSource.damagingEntity instanceof Player) progredir(damageSource.damagingEntity, "evento", "boitata", 1);
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (ehNoite() && !estaChovendo() && naSelva(j) && Math.random() < vez(j, "boitata", BOITATA.chance)) chamar(j);
  }, 600);
  system.runInterval(() => {
    const todos = world.getDimension(SUP).getEntities({ type: "am:boitata" });
    if (!todos.length) return;
    for (const j of world.getPlayers()) {
      const v = j.getVelocity();
      paradoHa.set(j.id, j.isSneaking && Math.hypot(v.x, v.z) < 0.03 ? (paradoHa.get(j.id) ?? 0) + 1 : 0);
    }
    for (const b of todos) cuidar(b);
  }, 10);
}
