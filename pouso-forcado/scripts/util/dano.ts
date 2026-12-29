import { Entity, EntityDamageCause, Player, system, world } from "@minecraft/server";
import { avisarErro } from "./erros.js";

/*
 * Dano a mais no golpe do jogador (1.64.0). Quem acaba de apanhar fica 10 ticks protegido: um applyDamage logo depois do
 * golpe não soma, vale só o maior dos dois. Por isso Afiado, Golpeada, o módulo de Ataque da Meka-Ferramenta e a força dos
 * arcos do Tinkers quase não faziam nada. Aqui o extra entra no próprio golpe, antes de o jogo descontar a vida:
 *   aoFerir((g) => { if (!g.projetil && ...) g.dano += 3; });
 * A função roda em contexto restrito (só pode ler) e a cada golpe de jogador: comece pela saída mais barata. Empurrão, fogo,
 * efeito e desgaste continuam no evento de depois (entityHitEntity).
 * O dano que um script dá em nome do jogador (espinho, onda, picarango) passa por `ferirPor` e não leva os extras da mão.
 */
export type Golpe = {
  readonly jogador: Player;
  readonly alvo: Entity;
  /** A flecha ou o arremesso; sem ele, foi um golpe com o que está na mão. */
  readonly projetil?: Entity;
  /** A vida do alvo antes deste golpe (dentro do evento o jogo já descontou). */
  readonly vida: number;
  dano: number;
};
const lista: ((g: Golpe) => void)[] = [];
let doScript = false;

export function aoFerir(fn: (g: Golpe) => void): void {
  if (!lista.length)
    world.beforeEvents.entityHurt.subscribe(
      (ev) => {
        if (doScript) return;
        const { damagingEntity, damagingProjectile } = ev.damageSource;
        // Projétil sem flecha do jogo (bola de neve, arremesso): quem fere é ele mesmo, e o dono está no componente.
        const dono = damagingEntity instanceof Player ? damagingEntity : damagingProjectile?.getComponent("minecraft:projectile")?.owner;
        if (!(dono instanceof Player)) return;
        const vida = (ev.hurtEntity.getComponent("minecraft:health")?.currentValue ?? 0) + ev.damage;
        const g: Golpe = { jogador: dono, alvo: ev.hurtEntity, projetil: damagingProjectile, vida, dano: ev.damage };
        for (const f of lista) {
          try {
            f(g);
          } catch (e) {
            system.run(() => avisarErro("dano extra", e)); // um extra com erro não pode tirar os outros
          }
        }
        if (g.dano !== ev.damage) ev.damage = Math.max(0, g.dano);
      },
      { allowedDamageCauses: [EntityDamageCause.entityAttack, EntityDamageCause.projectile] },
    );
  lista.push(fn);
}

/** Dano dado por um script em nome do jogador: conta como dele, sem os extras da ferramenta na mão. */
export function ferirPor(j: Player, alvo: Entity, dano: number): boolean {
  doScript = true;
  try {
    return alvo.applyDamage(dano, { cause: EntityDamageCause.entityAttack, damagingEntity: j });
  } finally {
    doScript = false;
  }
}
