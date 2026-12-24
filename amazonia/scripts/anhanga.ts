import { Entity, Player, system, world } from "@minecraft/server";
import { ANHANGA, PROPS } from "./config.js";
import { dia } from "./clima.js";
import { ehNoite, mudarIra, naSelva, pontoPerto } from "./curupira.js";
import { vez } from "./historias.js";
import { contar, dar, tirarUm } from "./inventario.js";
import { chaoPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";
import { darPanema } from "./sorte.js";

/*
 * Anhangá: o veado branco de olhos de fogo que protege a caça. Aparece para quem mata bichos da mata demais (5, a conta
 * desce 2 por dia) e, de vez em quando, só passa à noite. Não morre: quem bate nele se perde em visões e, no terceiro
 * golpe, pega panema. Oferecer fruta acalma: zera a conta da caça, baixa a ira e ele deixa um tufo de pelo.
 * O Amuleto do Anhangá (no inventário) faz onça, sucuri, piranha e poraquê não atacarem primeiro.
 */
const SUP = "minecraft:overworld";
const NASCEU = "am:nasceu", GOLPES = "am:golpes", BRAVO = "am:bravo";
const CACA = new Set(["am:capivara", "am:macaco", "am:preguica", "am:arara", "am:onca", "am:boto", "am:tucano", "am:tamandua", "am:ariranha", "am:galo_da_serra", "am:gaviao_real", "minecraft:parrot", "minecraft:ocelot", "minecraft:panda", "minecraft:pig", "minecraft:chicken"]);
export const AMIGO = "am_amigo"; // etiqueta do jogador, lida pelo filtro has_tag dos bichos

export function caca(j: Player): number {
  const [n, d] = String(j.getDynamicProperty(PROPS.caca) ?? "0:0").split(":").map(Number);
  return Math.max(0, n - ANHANGA.perdePorDia * Math.max(0, dia() - d));
}
const definirCaca = (j: Player, n: number) => j.setDynamicProperty(PROPS.caca, `${n}:${dia()}`);

function tentar(j: Player): void {
  if (!naSelva(j)) return;
  const bravo = caca(j) >= ANHANGA.limite;
  if (!bravo && !ehNoite()) return;
  if (Math.random() > (bravo ? ANHANGA.chanceBravo : vez(j, "anhanga", ANHANGA.chancePasseio))) return;
  if (j.dimension.getEntities({ type: "am:anhanga", location: j.location, maxDistance: 96 }).length) return;
  const p = chaoPerto(j, 14);
  if (!p || !podeVir("anhanga", j, ANHANGA.intervalo)) return;
  const a = j.dimension.spawnEntity("am:anhanga", p);
  a.setDynamicProperty(NASCEU, world.getAbsoluteTime());
  a.setDynamicProperty(BRAVO, bravo);
  j.playSound("am.anhanga");
  titulo(j, bravo ? "anhanga_bravo" : "anhanga");
}

function castigar(j: Player, a: Entity): void {
  const n = ((a.getDynamicProperty(GOLPES) as number | undefined) ?? 0) + 1;
  a.setDynamicProperty(GOLPES, n);
  j.addEffect("blindness", 60, { amplifier: 0, showParticles: false });
  j.addEffect("nausea", 160, { amplifier: 0, showParticles: false });
  if ((j.getComponent("minecraft:health")?.currentValue ?? 20) > ANHANGA.dano) j.applyDamage(ANHANGA.dano);
  j.playSound("am.anhanga");
  if (n >= ANHANGA.golpes) {
    a.remove();
    j.sendMessage({ translate: "am.anhanga.castigo" });
    return darPanema(j);
  }
  const p = pontoPerto(j, 7, 180);
  if (p) a.teleport(p, { facingLocation: j.location });
  j.sendMessage({ translate: "am.anhanga.visao" });
}

function oferecer(j: Player, a: Entity): void {
  if (!a.isValid) return;
  if (!tirarUm(j, ANHANGA.frutas)) return j.sendMessage({ translate: "am.anhanga.sem" });
  try {
    j.dimension.spawnParticle("minecraft:heart_particle", { x: a.location.x, y: a.location.y + 1.8, z: a.location.z });
  } catch {
    // enfeite
  }
  a.remove();
  definirCaca(j, 0);
  mudarIra(j, -ANHANGA.calmaIra);
  dar(j, "am:pelo_anhanga", 1);
  j.playSound("random.orb", { pitch: 0.7 });
  j.sendMessage({ translate: "am.anhanga.aceitou" });
  progredir(j, "evento", "anhanga", 1);
}

export function registrarAnhanga(): void {
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (!(j instanceof Player) || !CACA.has(deadEntity.typeId)) return;
    const n = caca(j) + 1;
    definirCaca(j, n);
    if (n === ANHANGA.limite - 1) j.sendMessage({ translate: "am.anhanga.aviso" });
  });
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
    if (hitEntity.typeId === "am:anhanga" && damagingEntity instanceof Player && hitEntity.isValid) castigar(damagingEntity, hitEntity);
  });
  world.afterEvents.projectileHitEntity.subscribe((e) => {
    const a = e.getEntityHit().entity;
    if (a?.isValid && a.typeId === "am:anhanga" && e.source instanceof Player) castigar(e.source, a);
  });
  world.afterEvents.playerInteractWithEntity.subscribe(({ player, target }) => {
    if (target.typeId === "am:anhanga") system.run(() => oferecer(player, target));
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (j.dimension.id === SUP) tentar(j);
  }, 600);
  system.runInterval(() => {
    for (const j of world.getPlayers()) {
      const tem = contar(j, "am:amuleto_anhanga") > 0;
      if (tem !== j.hasTag(AMIGO)) tem ? j.addTag(AMIGO) : j.removeTag(AMIGO);
    }
    for (const a of world.getDimension(SUP).getEntities({ type: "am:anhanga" })) {
      try {
        a.dimension.spawnParticle("minecraft:endrod", { x: a.location.x, y: a.location.y + 1, z: a.location.z });
      } catch {
        // enfeite
      }
      const bravo = a.getDynamicProperty(BRAVO) === true;
      const perto = a.dimension.getPlayers({ location: a.location, maxDistance: 32 });
      if (world.getAbsoluteTime() - ((a.getDynamicProperty(NASCEU) as number | undefined) ?? 0) > ANHANGA.duracao) {
        a.remove();
        for (const j of perto) {
          j.sendMessage({ translate: bravo ? "am.anhanga.castigo" : "am.anhanga.foi" });
          if (bravo) {
            definirCaca(j, 0);
            darPanema(j);
          }
        }
        continue;
      }
      if (bravo && Math.random() < 0.15) for (const j of perto) j.addEffect("nausea", 100, { amplifier: 0, showParticles: false });
      if (perto[0] && Math.random() < 0.3) perto[0].onScreenDisplay.setActionBar({ translate: "am.anhanga.dica" });
    }
  }, 40);
}
