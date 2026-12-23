import { Entity, Player, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { MATINTA, PROPS } from "./config.js";
import { dia } from "./clima.js";
import { ehNoite, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { dar, gastarDaMao, naMao, tirarUm } from "./inventario.js";
import { chaoPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";
import { darPanema } from "./sorte.js";

/*
 * Matinta Pereira: à noite, um pássaro escuro assobia perto do jogador e não deixa dormir na rede. Toque nele e prometa
 * café: ele se cala, e de manhã uma velha vem buscar. Quem paga ganha a Pena da Matinta; quem não paga pega panema.
 * Enxotar às vezes funciona. Matar o pássaro dá panema.
 */
const SUP = "minecraft:overworld";
const DONO = "am:dono", ATE = "am:ate"; // na velha: id do jogador e até quando ela espera

function tentar(j: Player): void {
  if (!ehNoite() || !naSelva(j) || j.getDynamicProperty(PROPS.promessa) !== undefined || Math.random() > vez(j, "matinta", MATINTA.chance)) return;
  if (j.dimension.getEntities({ type: "am:matinta_ave", location: j.location, maxDistance: 96 }).length) return;
  const p = chaoPerto(j, 8);
  if (!p || !podeVir("matinta", j, MATINTA.intervalo)) return;
  j.dimension.spawnEntity("am:matinta_ave", { ...p, y: p.y + 2 });
  j.playSound("am.matinta");
  titulo(j, "matinta");
}

/** De manhã, depois da promessa: a velha aparece para buscar o café. */
function cobrar(j: Player): void {
  const v = j.getDynamicProperty(PROPS.promessa);
  if (typeof v !== "number" || dia() <= v || ehNoite() || world.getTimeOfDay() > 11000) return;
  if (j.dimension.getEntities({ type: "am:matinta", location: j.location, maxDistance: 96 }).length) return;
  const p = chaoPerto(j, 6);
  if (!p) return;
  const m = j.dimension.spawnEntity("am:matinta", p);
  m.setDynamicProperty(DONO, j.id);
  m.setDynamicProperty(ATE, world.getAbsoluteTime() + MATINTA.espera);
  j.sendMessage({ translate: "am.matinta.chegou" });
}

function esperar(m: Entity): void {
  const dono = world.getPlayers().find((j) => j.id === m.getDynamicProperty(DONO));
  const devendo = dono && dono.getDynamicProperty(PROPS.promessa) !== undefined;
  if (devendo && world.getAbsoluteTime() < ((m.getDynamicProperty(ATE) as number | undefined) ?? 0)) return;
  if (dono && devendo) {
    dono.setDynamicProperty(PROPS.promessa, undefined);
    dono.sendMessage({ translate: "am.matinta.quebrou" });
    darPanema(dono);
  }
  if (dono || world.getAbsoluteTime() > ((m.getDynamicProperty(ATE) as number | undefined) ?? 0)) m.remove();
}

function falarComAve(j: Player, ave: Entity): void {
  new ActionFormData()
    .title({ translate: "entity.am:matinta_ave.name" })
    .body({ translate: "am.matinta.fala", with: ["\n"] })
    .button({ translate: "am.matinta.prometer" })
    .button({ translate: "am.matinta.enxotar" })
    .button({ translate: "am.matinta.calar" })
    .show(j)
    .then((r) => {
      if (r.canceled || !ave.isValid || r.selection === 2) return;
      ave.remove();
      if (r.selection === 0) {
        j.setDynamicProperty(PROPS.promessa, dia());
        j.sendMessage({ translate: "am.matinta.prometeu" });
      } else if (Math.random() < MATINTA.chancePanemaEnxotar) {
        j.sendMessage({ translate: "am.matinta.praga" });
        darPanema(j);
      } else j.sendMessage({ translate: "am.matinta.foi" });
    })
    .catch(() => undefined);
}

function falarComVelha(j: Player, velha: Entity): void {
  if (velha.getDynamicProperty(DONO) !== j.id) return j.sendMessage({ translate: "am.matinta.outro" });
  new ActionFormData()
    .title({ translate: "entity.am:matinta.name" })
    .body({ translate: "am.matinta.cobra" })
    .button({ translate: "am.matinta.entregar" })
    .button({ translate: "am.matinta.esperar" })
    .show(j)
    .then((r) => {
      if (r.canceled || r.selection !== 0 || !velha.isValid || j.getDynamicProperty(PROPS.promessa) === undefined) return;
      const deu = tirarUm(j, MATINTA.aceita);
      if (!deu) return j.sendMessage({ translate: "am.matinta.sem" });
      if (deu === "am:cafe") dar(j, "am:cuia", 1);
      j.setDynamicProperty(PROPS.promessa, undefined);
      velha.remove();
      dar(j, "am:pena_matinta", 2);
      dar(j, "minecraft:emerald", 3);
      j.playSound("random.levelup");
      j.sendMessage({ translate: "am.matinta.pagou" });
      progredir(j, "evento", "promessa", 1);
    })
    .catch(() => undefined);
}

export function registrarMatinta(): void {
  world.afterEvents.playerInteractWithEntity.subscribe(({ player, target }) => {
    if (target.typeId === "am:matinta_ave") system.run(() => falarComAve(player, target));
    else if (target.typeId === "am:matinta") system.run(() => falarComVelha(player, target));
  });
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (!(j instanceof Player) || (deadEntity.typeId !== "am:matinta_ave" && deadEntity.typeId !== "am:matinta")) return;
    j.setDynamicProperty(PROPS.promessa, undefined);
    j.sendMessage({ translate: "am.matinta.praga" });
    darPanema(j);
  });
  // Pena da Matinta: sobe pela copa como pássaro e desce planando.
  world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId !== "am:pena_matinta") return;
    system.run(() => {
      if (naMao(j)?.typeId !== "am:pena_matinta") return;
      gastarDaMao(j);
      j.addEffect("levitation", 80, { amplifier: 4, showParticles: false });
      j.addEffect("slow_falling", 600, { amplifier: 0, showParticles: false });
      j.playSound("am.matinta", { pitch: 1.3, volume: 0.7 });
    });
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) {
      if (j.dimension.id !== SUP) continue;
      tentar(j);
      cobrar(j);
    }
  }, 600);
  let tick = 0;
  system.runInterval(() => {
    tick += 40;
    const dim = world.getDimension(SUP);
    for (const m of dim.getEntities({ type: "am:matinta" })) esperar(m);
    for (const a of dim.getEntities({ type: "am:matinta_ave" })) {
      const perto = dim.getPlayers({ location: a.location, maxDistance: 48 });
      if (!ehNoite()) {
        for (const j of perto) j.sendMessage({ translate: "am.matinta.foi" });
        a.remove();
        continue;
      }
      const j = perto[0];
      if (!j) continue;
      if (Math.hypot(a.location.x - j.location.x, a.location.z - j.location.z) > 16) {
        const p = chaoPerto(j, 6);
        if (p) a.teleport({ ...p, y: p.y + 2 });
      }
      if (tick % MATINTA.assobioTicks !== 0) continue;
      for (const o of perto) {
        o.playSound("am.matinta", { location: a.location, volume: 1 });
        o.addEffect("mining_fatigue", 60, { amplifier: 0, showParticles: false });
        o.onScreenDisplay.setActionBar({ translate: "am.matinta.assobio" });
      }
    }
  }, 40);
}
