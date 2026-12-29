import { Dimension, Entity, EntityDamageCause, EquipmentSlot, ItemStack, Player, Vector3, system, world } from "@minecraft/server";
import { DADOS_F47 } from "../conteudo/gerado.js";
import { registrarAcao } from "../missoes/progresso.js";
import { aoFerir } from "../util/dano.js";
import { intervalo } from "../util/perfil.js";

/*
 * Armaduras, escudos, arcos e arremessáveis do Tinkers' Construct 3 (1.28.0, Tinkers completo parte 3).
 * - Escudo (Viajante ou Placa) na mão secundária: agachado, Resistência I (Viajante) ou II (Placa); cada golpe tomado
 *   assim gasta o escudo.
 * - Botas de Slime: caindo rápido, Resistência total até tocar o chão (sem dano de queda) e quica de volta.
 * - Slimélitros: caindo (sem agachar), plana para a frente devagar.
 * - Arco Longo e Besta: a flecha que acerta leva o dano a mais da velocidade do braço do arco (TC3); o jogo gasta o arco.
 * - Shuriken, Machado de Arremesso e Dardo: o dano do material da cabeça; o machado e o dardo caem no chão para pegar.
 *   (1.64.0: esses danos somam no próprio golpe, por util/dano.ts; antes valia só o maior entre a flecha e o extra.)
 * Custo: só quem usa (laço de 2 ticks só para quem está de Botas de Slime ou Slimélitros; o resto, eventos).
 */
const ARCOS = DADOS_F47.arcos as unknown as Readonly<Record<string, { vel: number; tier: number }>>;
const ARREM = DADOS_F47.arremessos as unknown as Readonly<Record<string, { dano: number }>>;
const equip = (j: Player, s: EquipmentSlot) => j.getComponent("minecraft:equippable")?.getEquipment(s);

function gastar(j: Player, slot: EquipmentSlot, n = 1): void {
  const eq = j.getComponent("minecraft:equippable");
  const i = eq?.getEquipment(slot);
  const d = i?.getComponent("minecraft:durability");
  if (!eq || !i || !d) return;
  if (d.damage + n >= d.maxDurability) {
    eq.setEquipment(slot, undefined);
    j.playSound("random.break");
    return;
  }
  d.damage += n;
  eq.setEquipment(slot, i);
}

/** "cl:arco_longo_ferro" -> ["arco_longo", "ferro"]. */
function arcoDe(id: string | undefined): [string, string] | undefined {
  for (const t of ["arco_longo", "besta"]) if (id?.startsWith(`cl:${t}_`)) return [t, id.slice(t.length + 4)];
  return undefined;
}
function arremessoDe(id: string | undefined): [string, string] | undefined {
  for (const t of ["machado_arremesso", "shuriken", "dardo"]) if (id?.startsWith(`cl:${t}_`)) return [t, id.slice(t.length + 4)];
  return undefined;
}

// Quem acabou de arremessar o quê (o projétil nasce logo depois do uso).
const lancou = new Map<string, { id: string; tick: number }>();
// O projétil some ao acertar: o que ele carrega fica anotado aqui também (id do projétil -> id do item).
const noAr = new Map<string, string>();
const itemDo = (p: Entity): string | undefined => noAr.get(p.id) ?? (p.isValid ? (p.getDynamicProperty("cl:item") as string | undefined) : undefined);
// Quem está de Botas de Slime / Slimélitros (refeito a cada 1 s).
const comBotas = new Set<string>(), comAsas = new Set<string>();
const velAntes = new Map<string, number>();

/** Escudos (e, 1.30.0, a Placa de Batalha e a Panela de Fusão das ferramentas antigas) na mão secundária. */
const ehEscudo = (id: string) => id.startsWith("cl:escudo_") || id === "cl:placa_batalha" || id === "cl:panela_fusao";
export function registrarArmas(): void {
  intervalo("tc_armas", () => {
    comBotas.clear();
    comAsas.clear();
    for (const j of world.getPlayers()) {
      if (equip(j, EquipmentSlot.Feet)?.typeId === "cl:botas_slime") comBotas.add(j.id);
      if (equip(j, EquipmentSlot.Chest)?.typeId === "cl:slimelitros") comAsas.add(j.id);
      // Escudo na mão secundária, agachado.
      const esc = equip(j, EquipmentSlot.Offhand)?.typeId;
      if (esc && ehEscudo(esc) && j.isSneaking) j.addEffect("resistance", 30, { amplifier: esc === "cl:escudo_viajante" ? 0 : 1, showParticles: false });
    }
  }, 20);
  intervalo("tc_slime_armadura", () => {
    if (!comBotas.size && !comAsas.size) return;
    for (const j of world.getPlayers()) {
      if (!comBotas.has(j.id) && !comAsas.has(j.id)) continue;
      const v = j.getVelocity();
      if (comBotas.has(j.id)) {
        const antes = velAntes.get(j.id) ?? 0;
        if (v.y < -0.6) j.addEffect("resistance", 10, { amplifier: 4, showParticles: false });
        if (j.isOnGround && antes < -0.6 && !j.isSneaking) {
          j.applyKnockback({ x: v.x, z: v.z }, Math.min(1.4, -antes * 0.8));
          j.playSound("mob.slime.big", { volume: 0.6 });
          registrarAcao(j, "tc_quicar");
        }
        velAntes.set(j.id, v.y);
      }
      if (comAsas.has(j.id) && !j.isOnGround && v.y < -0.15 && !j.isSneaking) {
        const d = j.getViewDirection();
        j.addEffect("slow_falling", 10, { amplifier: 0, showParticles: false });
        j.applyKnockback({ x: d.x * 0.7, z: d.z * 0.7 }, -0.05);
      }
    }
  }, 2);
  // Escudo: o golpe tomado agachado gasta o escudo.
  world.afterEvents.entityHurt.subscribe(({ hurtEntity, damageSource }) => {
    if (!(hurtEntity instanceof Player) || !hurtEntity.isSneaking || damageSource.cause === EntityDamageCause.fall) return;
    const esc = equip(hurtEntity, EquipmentSlot.Offhand)?.typeId;
    if (esc && ehEscudo(esc)) gastar(hurtEntity, EquipmentSlot.Offhand);
  });
  // Arremesso: guarda o que foi lançado; o projétil leva o material.
  world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
    if (arremessoDe(itemStack.typeId)) lancou.set(source.id, { id: itemStack.typeId, tick: system.currentTick });
  });
  world.afterEvents.entitySpawn.subscribe(({ entity }) => {
    if (!entity.typeId.endsWith("_proj") || !entity.typeId.startsWith("cl:")) return;
    try {
      const dono = entity.getComponent("minecraft:projectile")?.owner;
      const l = dono && lancou.get(dono.id);
      if (l && system.currentTick - l.tick <= 5) {
        entity.setDynamicProperty("cl:item", l.id);
        noAr.set(entity.id, l.id);
        system.runTimeout(() => noAr.delete(entity.id), 1200); // caiu no vazio ou descarregou
      }
    } catch {
      // já sumiu
    }
  });
  aoFerir((g) => {
    if (!g.projetil) return;
    if (g.projetil.typeId === "minecraft:arrow") {
      const a = arcoDe(equip(g.jogador, EquipmentSlot.Mainhand)?.typeId);
      const d = a && ARCOS[a[1]];
      if (d) g.dano += Math.max(0, Math.round(6 * d.vel + d.tier * 0.5 + (a[0] === "besta" ? 2 : 0)));
      return;
    }
    const r = arremessoDe(itemDo(g.projetil));
    if (r) g.dano += Math.round((ARREM[r[1]]?.dano ?? 1) * (r[0] === "shuriken" ? 1 : 1.5));
  });
  world.afterEvents.projectileHitEntity.subscribe((ev) => {
    const p = ev.projectile, item = itemDo(p);
    if (!item) return;
    if (item.startsWith("cl:shuriken_") && ev.source instanceof Player) registrarAcao(ev.source, "tc_shuriken");
    devolver(p, item, ev.location, ev.dimension);
  });
  world.afterEvents.projectileHitBlock.subscribe((ev) => {
    const item = itemDo(ev.projectile);
    if (item) devolver(ev.projectile, item, ev.location, ev.dimension);
  });
}

/** Machado de arremesso e dardo caem no chão para pegar de volta; o shuriken, metade das vezes. */
function devolver(p: Entity, item: string, onde: Vector3, dim: Dimension): void {
  noAr.delete(p.id);
  const r = arremessoDe(item);
  if (!r || (r[0] === "shuriken" && Math.random() < 0.5)) return;
  system.run(() => {
    try {
      dim.spawnItem(new ItemStack(item, 1), onde);
      if (p.isValid) p.remove();
    } catch {
      // fora do mundo carregado
    }
  });
}
