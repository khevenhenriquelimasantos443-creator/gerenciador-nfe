import { Dimension, Entity, Player, Vector3, system, world } from "@minecraft/server";
import { ehBiomaSelva, IRA, PROPS } from "./config.js";
import { contar } from "./inventario.js";
import { lugarDePe } from "./terreno.js";

/*
 * Fase 3: a ira da floresta (0 a 100, por jogador) e o Curupira.
 * Sobe: derrubar tronco (na selva, ou tronco de selva em qualquer lugar), matar bicho protegido ou filhote.
 * Desce: plantar muda de selva, oferenda, e sozinha com o tempo.
 * Reações (só na selva, à noite, a cada 30 s): 25 assobios; 50 menos frutos e predadores rondando;
 * 75 o Curupira vem (chefe; pode matar). Vencer o Curupira derruba a ira para 40.
 * O Amuleto da Mata (no inventário) corta pela metade o que a ira sobe.
 */
const NIVEIS = [25, 50, 75] as const;
const PROTEGIDOS = new Set(["am:onca", "am:preguica", "am:macaco", "am:boto", "am:sucuri", "am:poraque", "am:tucano", "am:tamandua", "am:ariranha", "am:sapo", "am:galo_da_serra", "am:gaviao_real", "am:peixe_boi", "am:tartaruga", "am:cutia", "am:anta", "am:uirapuru"]);

export const ira = (j: Player): number => {
  const v = j.getDynamicProperty(PROPS.ira);
  return typeof v === "number" ? v : 0;
};

function barra(v: number): string {
  const cheios = Math.round(v / 10);
  const cor = v >= 75 ? "§4" : v >= 50 ? "§c" : v >= 25 ? "§6" : "§2";
  return `${cor}${"▮".repeat(cheios)}§8${"▯".repeat(10 - cheios)}§r ${Math.round(v)}`;
}

/** Muda a ira; mostra a barra e avisa quando passa de um nível. */
export function mudarIra(j: Player, delta: number, mostrar = true): void {
  if (delta > 0 && contar(j, "am:cocar_guardiao") > 0) delta = 0; // o Guardião da Floresta não desperta a ira
  if (delta > 0 && contar(j, "am:amuleto_mata") > 0) delta /= 2;
  const antes = ira(j);
  const depois = Math.max(0, Math.min(100, antes + delta));
  if (depois === antes) return;
  j.setDynamicProperty(PROPS.ira, depois);
  if (mostrar) j.onScreenDisplay.setActionBar({ rawtext: [{ translate: "am.ira.barra" }, { text: ` ${barra(depois)}` }] });
  for (const n of NIVEIS) {
    if (antes < n && depois >= n) j.sendMessage({ translate: `am.ira.sobe_${n}` });
    if (antes >= n && depois < n) j.sendMessage({ translate: "am.ira.acalma" });
  }
}

export const textoIra = (j: Player) => barra(ira(j));

export function naSelva(j: Player): boolean {
  try {
    return j.dimension.id === "minecraft:overworld" && j.location.y > 5 && ehBiomaSelva(j.dimension.getBiome(j.location).id);
  } catch {
    return false;
  }
}
export const ehNoite = () => {
  const t = world.getTimeOfDay();
  return t >= 13000 && t <= 23000;
};

/** Um ponto no chão a `dist` blocos do jogador, num ângulo (graus) a partir de para onde ele olha. */
export function pontoPerto(j: Player, dist: number, angulo: number): Vector3 | undefined {
  const r = j.getRotation();
  const a = ((r.y + angulo) * Math.PI) / 180;
  const x = Math.floor(j.location.x - Math.sin(a) * dist), z = Math.floor(j.location.z + Math.cos(a) * dist);
  const p = lugarDePe(j.dimension, x, z, 4);
  return p && { x: p.x + 0.5, y: p.y, z: p.z + 0.5 };
}

const curupiraPerto = (dim: Dimension, p: Vector3) => dim.getEntities({ type: "am:curupira", location: p, maxDistance: 96 });

export function chamarCurupira(j: Player): boolean {
  if (curupiraPerto(j.dimension, j.location).length) return false;
  const p = pontoPerto(j, 12, 180); // atrás do jogador
  if (!p) return false;
  j.dimension.spawnEntity("am:curupira", p);
  j.onScreenDisplay.setTitle({ translate: "am.curupira.titulo" }, { subtitle: { translate: "am.curupira.sub" }, fadeInDuration: 5, stayDuration: 60, fadeOutDuration: 20 });
  j.playSound("am.assobio", { volume: 1 });
  return true;
}

const ultimaVinda = new Map<string, number>();

function reagir(j: Player): void {
  const v = ira(j);
  if (v < 25 || !naSelva(j) || !ehNoite()) return;
  if (Math.random() < 0.3) j.playSound("am.assobio", { pitch: 0.85 + Math.random() * 0.3, volume: 0.6 });
  if (v >= 50 && Math.random() < IRA.chancePredador) {
    const p = pontoPerto(j, 18, Math.random() * 360);
    if (p) j.dimension.spawnEntity(Math.random() < 0.6 ? "am:onca" : "am:sucuri", p);
  }
  if (v >= 75 && Math.random() < IRA.chanceCurupira) {
    const agora = system.currentTick;
    if (agora - (ultimaVinda.get(j.id) ?? -1e9) < IRA.intervaloCurupira) return;
    if (chamarCurupira(j)) ultimaVinda.set(j.id, agora);
  }
}

/** O Curupira: se o jogador se afasta, aparece atrás dele; às vezes cega por um instante; some de dia se a mata se acalmou. */
function cuidarDoCurupira(c: Entity): void {
  const jogadores = c.dimension.getPlayers({ location: c.location, maxDistance: 64 });
  if (!jogadores.length) return;
  const j = jogadores[0];
  if (!ehNoite() && ira(j) < 75 && Math.random() < 0.2) {
    j.sendMessage({ translate: "am.curupira.foi" });
    c.remove();
    return;
  }
  const dx = j.location.x - c.location.x, dz = j.location.z - c.location.z;
  if (dx * dx + dz * dz > 14 * 14) {
    const p = pontoPerto(j, 6, 180);
    if (p) {
      c.teleport(p, { facingLocation: j.location });
      j.playSound("am.assobio", { pitch: 1.2, volume: 1 });
    }
  } else if (Math.random() < 0.1) {
    j.addEffect("blindness", 40, { amplifier: 0, showParticles: false });
  }
}

export function registrarCurupira(): void {
  world.afterEvents.playerBreakBlock.subscribe(({ player, brokenBlockPermutation }) => {
    const id = brokenBlockPermutation.type.id;
    if (!id.endsWith("_log") || id.startsWith("minecraft:stripped")) return;
    if (id === "minecraft:jungle_log" || naSelva(player)) mudarIra(player, IRA.tronco);
  });
  world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
    if (block.typeId === "minecraft:jungle_sapling") mudarIra(player, -IRA.muda);
  });
  world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
    const j = damageSource.damagingEntity;
    if (!(j instanceof Player)) return;
    if (deadEntity.typeId === "am:curupira") {
      j.setDynamicProperty(PROPS.ira, Math.min(ira(j), IRA.depoisDoCurupira));
      j.sendMessage({ translate: "am.curupira.vencido" });
      return;
    }
    let filhote = false;
    try {
      filhote = !!deadEntity.getComponent("minecraft:is_baby");
    } catch {
      filhote = false;
    }
    if (filhote && deadEntity.typeId.startsWith("am:")) mudarIra(j, IRA.filhote);
    else if (PROTEGIDOS.has(deadEntity.typeId)) mudarIra(j, IRA.protegido);
  });
  world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId === "am:oferenda") {
      system.run(() => {
        const inv = j.getComponent("minecraft:inventory")?.container;
        const mao = inv?.getItem(j.selectedSlotIndex);
        if (!inv || mao?.typeId !== "am:oferenda") return;
        if (mao.amount > 1) {
          mao.amount -= 1;
          inv.setItem(j.selectedSlotIndex, mao);
        } else inv.setItem(j.selectedSlotIndex, undefined);
        mudarIra(j, -IRA.oferenda);
        j.playSound("random.orb", { pitch: 0.8 });
        j.sendMessage({ translate: "am.oferenda.aceita" });
      });
    } else if (itemStack.typeId === "am:apito") {
      system.run(() => {
        if (!naSelva(j) || !ehNoite()) return j.sendMessage({ translate: "am.apito.nao" });
        if (!chamarCurupira(j)) j.sendMessage({ translate: "am.apito.ja" });
      });
    }
  });
  // A ira baixa sozinha, devagar; e a mata reage a cada 30 s.
  let volta = 0;
  system.runInterval(() => {
    volta++;
    for (const j of world.getPlayers()) {
      if (volta % 2 === 0) mudarIra(j, -IRA.calmaPorMinuto, false);
      reagir(j);
    }
  }, 600);
  system.runInterval(() => {
    for (const dim of [world.getDimension("minecraft:overworld")])
      for (const c of dim.getEntities({ type: "am:curupira" })) cuidarDoCurupira(c);
  }, 40);
}
