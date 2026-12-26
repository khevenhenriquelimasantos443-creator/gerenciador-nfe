import { Entity, Player, Vector3, system, world } from "@minecraft/server";
import { BOLA } from "./config.js";
import { dar, gastarDaMao, naMao } from "./inventario.js";
import { progredir } from "./missoes.js";

/*
 * Bola de borracha (1.7.0): os povos da Amazônia já jogavam com bola de látex. Use o item para pôr a bola no chão; tocar ou
 * bater chuta para onde se olha; agachado, pega de volta. Ela quica no chão e nas paredes.
 * O script só acompanha a bola enquanto ela está em movimento depois de um chute.
 */
type Chute = { de: Vector3; j: Player; v: Vector3; parada: number };
const rolando = new Map<string, Chute>();

function chutar(j: Player, b: Entity): void {
  const d = j.getViewDirection(), l = Math.hypot(d.x, d.z) || 1, f = j.isSprinting ? BOLA.forte : BOLA.chute;
  const v = { x: (d.x / l) * f, y: BOLA.alto + Math.max(0, d.y) * 0.4, z: (d.z / l) * f };
  b.clearVelocity();
  b.applyImpulse(v);
  j.dimension.playSound("random.pop", b.location, { pitch: 0.5 });
  rolando.set(b.id, { de: { ...b.location }, j, v, parada: 0 });
}

/** O atrito do jogo para tudo em 3 blocos: aqui a bola perde só um pouco de velocidade por tique e volta ao bater. */
function quicar(b: Entity, c: Chute): void {
  const v = b.getVelocity(), freio = b.isInWater ? BOLA.agua : BOLA.freio;
  const eixo = (ia: number, agora: number): number => (Math.abs(ia) > 0.08 && Math.abs(agora) < 0.01 ? -ia * BOLA.quique : ia * freio);
  const x = eixo(c.v.x, v.x), z = eixo(c.v.z, v.z);
  const chao = c.v.y < -0.12 && b.isOnGround ? -c.v.y * BOLA.quique : 0;
  if (chao || x * c.v.x < 0 || z * c.v.z < 0) b.dimension.playSound("random.pop", b.location, { volume: 0.4, pitch: 0.4 });
  b.applyImpulse({ x: x - v.x, y: chao ? chao - v.y : 0, z: z - v.z });
  c.v = { x, y: chao || v.y, z };
}

export function registrarBola(): void {
  const ultimo = new Map<string, number>(); // o toque e a batida podem vir juntos
  const tocar = (j: Player, b: Entity) => {
    if (system.currentTick - (ultimo.get(j.id) ?? -1e9) < 4) return;
    ultimo.set(j.id, system.currentTick);
    if (!j.isSneaking) return chutar(j, b);
    rolando.delete(b.id);
    b.remove();
    dar(j, "am:bola_borracha", 1);
  };
  world.afterEvents.dataDrivenEntityTrigger.subscribe(
    ({ entity: b }) => {
      const j = b.isValid && b.typeId === "am:bola" ? b.dimension.getPlayers({ location: b.location, maxDistance: 8, closest: 1 })[0] : undefined;
      if (j) tocar(j, b);
    },
    { eventTypes: ["am:toque"] },
  );
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: b }) => {
    if (b.typeId === "am:bola" && j instanceof Player && b.isValid) tocar(j, b);
  });
  world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId !== "am:bola_borracha") return;
    system.run(() => {
      if (naMao(j)?.typeId !== "am:bola_borracha") return;
      const d = j.getViewDirection(), l = Math.hypot(d.x, d.z) || 1, p = { x: j.location.x + (d.x / l) * 1.5, y: j.location.y + 0.3, z: j.location.z + (d.z / l) * 1.5 };
      if (!j.dimension.getBlock(p)?.isAir) return j.onScreenDisplay.setActionBar({ translate: "am.bola.espaco" });
      gastarDaMao(j);
      j.dimension.spawnEntity("am:bola", p);
      j.onScreenDisplay.setActionBar({ translate: "am.bola.dica" });
    });
  });
  system.runInterval(() => {
    if (!rolando.size) return;
    for (const [id, c] of rolando) {
      const b = world.getEntity(id);
      if (!b?.isValid) {
        rolando.delete(id);
        continue;
      }
      if (Math.hypot(c.v.x, c.v.z) > 0.04 || !b.isOnGround) {
        c.parada = 0;
        quicar(b, c);
        continue;
      }
      if (++c.parada < 8) continue;
      rolando.delete(id);
      const longe = Math.hypot(b.location.x - c.de.x, b.location.z - c.de.z);
      if (!c.j.isValid) continue;
      c.j.onScreenDisplay.setActionBar({ translate: "am.bola.distancia", with: [longe.toFixed(1)] });
      if (longe >= BOLA.missao) progredir(c.j, "evento", "bola", 1);
    }
  }, 1);
}
