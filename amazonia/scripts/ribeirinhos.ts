import { BlockCustomComponent, ItemStack, Player, system, world } from "@minecraft/server";
import { FORNO, RABETA } from "./config.js";
import { gastarDaMao, naMao } from "./inventario.js";
import { progredir } from "./missoes.js";

/*
 * Fase 4: o Forno de Farinha (casa de farinha) e o motor rabeta.
 * Forno: toque com mandioca para carregar (até 8) e com carvão ou lenha para acender. A cada 5 s torra uma mandioca:
 * sai 2 farinhas (o dobro do forno comum) e às vezes goma, que vira beiju no forno comum.
 * Rabeta: com o motor na mão, sentado num barco, o barco anda sozinho para onde você olha.
 */
const est = (b: { permutation: { getState(n: never): unknown } }, n: string): number => (b.permutation.getState(n as never) as number) ?? 0;

export const fornoFarinha: BlockCustomComponent = {
  onTick({ block, dimension }) {
    const carga = est(block, "am:carga"), lenha = est(block, "am:lenha");
    if (carga <= 0 || lenha <= 0) return;
    const gastaLenha = Math.random() < 0.5;
    block.setPermutation(block.permutation.withState("am:carga" as never, (carga - 1) as never).withState("am:lenha" as never, (gastaLenha ? lenha - 1 : lenha) as never));
    const em = { x: block.x + 0.5, y: block.y + 1.1, z: block.z + 0.5 };
    dimension.spawnItem(new ItemStack("am:farinha", FORNO.farinhaPorMandioca), em);
    if (Math.random() < FORNO.chanceGoma) dimension.spawnItem(new ItemStack("am:goma", 1), em);
    try {
      dimension.spawnParticle("minecraft:basic_smoke_particle", em);
    } catch {
      // enfeite
    }
  },
  onPlayerInteract({ block, player }) {
    if (!player) return;
    const mao = naMao(player);
    const carga = est(block, "am:carga"), lenha = est(block, "am:lenha");
    if (mao?.typeId === "am:mandioca" && carga < FORNO.maxCarga) {
      gastarDaMao(player);
      block.setPermutation(block.permutation.withState("am:carga" as never, (carga + 1) as never));
    } else if (mao && FORNO.lenha[mao.typeId] && lenha < FORNO.maxLenha) {
      gastarDaMao(player);
      block.setPermutation(block.permutation.withState("am:lenha" as never, Math.min(FORNO.maxLenha, lenha + FORNO.lenha[mao.typeId]) as never));
      player.playSound("fire.ignite");
    }
    player.onScreenDisplay.setActionBar({ translate: "am.forno.estado", with: [String(est(block, "am:carga")), String(FORNO.maxCarga), String(est(block, "am:lenha")), String(FORNO.maxLenha)] });
  },
};

const ultimo = new Map<string, { x: number; z: number }>();

function rabeta(j: Player, tick: number): void {
  const barco = j.getComponent("minecraft:riding")?.entityRidingOn;
  if (!barco || !barco.typeId.includes("boat")) return void ultimo.delete(j.id);
  const mao = naMao(j);
  if (mao?.typeId !== "am:motor_rabeta") return void ultimo.delete(j.id);
  const olhar = j.getViewDirection();
  const n = Math.hypot(olhar.x, olhar.z) || 1;
  const v = barco.getVelocity();
  if (Math.hypot(v.x, v.z) < RABETA.velocidadeMax) {
    try {
      barco.applyImpulse({ x: (olhar.x / n) * RABETA.empurrao, y: 0, z: (olhar.z / n) * RABETA.empurrao });
    } catch {
      // barco sem física neste instante
    }
  }
  if (tick % 20 !== 0) return;
  // Desgaste: 1 de durabilidade por segundo de uso. E conta a distância para a missão.
  const inv = j.getComponent("minecraft:inventory")?.container;
  const d = mao.getComponent("minecraft:durability");
  if (inv && d) {
    if (d.damage + 1 >= d.maxDurability) {
      inv.setItem(j.selectedSlotIndex, undefined);
      j.playSound("random.break");
    } else {
      d.damage += 1;
      inv.setItem(j.selectedSlotIndex, mao);
    }
  }
  const antes = ultimo.get(j.id);
  const agora = { x: j.location.x, z: j.location.z };
  if (antes) progredir(j, "navegar", undefined, Math.round(Math.hypot(agora.x - antes.x, agora.z - antes.z)));
  ultimo.set(j.id, agora);
  j.playSound("note.basedrum", { pitch: 0.5, volume: 0.4 });
}

export function registrarRibeirinhos(): void {
  let tick = 0;
  system.runInterval(() => {
    tick += 2;
    for (const j of world.getPlayers()) rabeta(j, tick);
  }, 2);
}
