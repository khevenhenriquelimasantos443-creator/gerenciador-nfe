import { Entity, Player, system, world } from "@minecraft/server";
import { ONCA_BOI, SUPERFICIE } from "./config.js";
import { ehNoite, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { chaoPerto, podeVir, titulo } from "./lendas.js";
import { progredir } from "./missoes.js";

/*
 * Onça-boi (1.7.0): onça com cascos de boi, que caça em casal, macho e fêmea. Uma ataca com o couro fechado (segura três quartos
 * do golpe) enquanto a outra deita, recupera a vida e fica com a guarda aberta: é nela que se bate. A cada 8 s elas trocam.
 * Quando uma cai, a outra fica furiosa: mais rápida, mas sem couro duro. Vão embora ao amanhecer.
 * Os grupos de componentes estão em tools/gerar-bichos.py; a variante diz a fase (0 caçando, 1 furiosa, 2 descansando).
 */
const TIPO = "am:onca_boi";
const fase = (e: Entity): number => e.getComponent("minecraft:variant")?.value ?? 0;

export function chamarCasal(j: Player): boolean {
  const a = chaoPerto(j, 16), b = a && chaoPerto(j, 18);
  if (!a || !b) return false;
  j.dimension.spawnEntity(TIPO, a);
  const par = j.dimension.spawnEntity(TIPO, b);
  system.runTimeout(() => {
    if (par.isValid) par.triggerEvent("am:descansar");
  }, 2);
  titulo(j, "onca_boi");
  j.playSound("am.onca_boi");
  return true;
}

function tentar(j: Player): void {
  if (Math.random() > vez(j, "onca_boi", ONCA_BOI.chance) || j.dimension.getEntities({ type: TIPO, location: j.location, maxDistance: 96 }).length) return;
  if (podeVir("onca_boi", j, ONCA_BOI.intervalo)) chamarCasal(j);
}

let troca = 0; // tick da próxima troca de turno
function cuidar(todas: Entity[]): void {
  if (!ehNoite()) {
    for (const e of todas) {
      for (const j of e.dimension.getPlayers({ location: e.location, maxDistance: 32 })) j.onScreenDisplay.setActionBar({ translate: "am.onca_boi.foi" });
      e.remove();
    }
    return;
  }
  const vira = system.currentTick >= troca;
  if (vira) troca = system.currentTick + ONCA_BOI.turno;
  const vistas = new Set<string>();
  for (const e of todas) {
    if (vistas.has(e.id)) continue;
    vistas.add(e.id);
    const par = todas.find((x) => !vistas.has(x.id) && fase(x) !== 1 && Math.hypot(x.location.x - e.location.x, x.location.z - e.location.z) < 64);
    if (!par || fase(e) === 1) {
      if (fase(e) !== 1) {
        e.triggerEvent("am:enfurecer"); // ficou só
        for (const j of e.dimension.getPlayers({ location: e.location, maxDistance: 32 })) {
          j.playSound("am.onca_boi", { pitch: 1.2 });
          j.sendMessage({ translate: "am.onca_boi.viuva" });
        }
      }
      continue;
    }
    vistas.add(par.id);
    if (vira || fase(e) === fase(par)) {
      const [caca, dorme] = fase(e) === 2 ? [e, par] : [par, e];
      caca.triggerEvent("am:cacar");
      dorme.triggerEvent("am:descansar");
      for (const j of e.dimension.getPlayers({ location: dorme.location, maxDistance: 24 })) j.onScreenDisplay.setActionBar({ translate: "am.onca_boi.deitou" });
      continue;
    }
    const dorme = fase(e) === 2 ? e : par, v = dorme.getComponent("minecraft:health");
    if (v && v.currentValue < v.effectiveMax) v.setCurrentValue(Math.min(v.effectiveMax, v.currentValue + ONCA_BOI.cura));
    try {
      dorme.dimension.spawnParticle("minecraft:critical_hit_emitter", { x: dorme.location.x, y: dorme.location.y + 1.2, z: dorme.location.z });
    } catch {
      // enfeite
    }
  }
}

export function registrarOncaBoi(): void {
  world.afterEvents.entityDie.subscribe(({ deadEntity: e, damageSource }) => {
    if (e.typeId !== TIPO || !(damageSource.damagingEntity instanceof Player)) return;
    // Só vale quando a segunda cai.
    if (e.dimension.getEntities({ type: TIPO, location: e.location, maxDistance: 64 }).some((x) => x.id !== e.id && (x.getComponent("minecraft:health")?.currentValue ?? 0) > 0)) return;
    progredir(damageSource.damagingEntity, "evento", "onca_boi", 1);
  });
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: e }) => {
    if (e.typeId === TIPO && j instanceof Player && fase(e) === 0) j.onScreenDisplay.setActionBar({ translate: "am.onca_boi.couro" });
  });
  system.runInterval(() => {
    if (ehNoite()) for (const j of world.getPlayers()) if (naSelva(j)) tentar(j);
  }, 600);
  system.runInterval(() => {
    const todas = world.getDimension(SUPERFICIE).getEntities({ type: TIPO });
    if (todas.length) cuidar(todas);
  }, 10);
}
