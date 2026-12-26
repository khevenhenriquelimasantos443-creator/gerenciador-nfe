import { Block, BlockCustomComponent, GameMode, Player, system, world } from "@minecraft/server";
import { PANELA, PROPS, SEDE } from "./config.js";
import { ehNoite, naSelva } from "./curupira.js";
import { estaChovendo, sobrevivencia } from "./clima.js";
import { contar, dar, gastarDaMao, naMao } from "./inventario.js";
import { ehAgua } from "./terreno.js";

/*
 * Água e sede. A sede vai de 100 a 0; calor (sol na selva) e corrida gastam mais, chuva gasta menos. A barra só aparece
 * quando muda de dezena ou está baixa. Dá para desligar no Diário.
 * Cuia: toque na água com ela para encher. A água do rio pode fazer mal; na panela de barro em cima do fogo ela ferve.
 */
export const sede = (j: Player): number => (j.getDynamicProperty(PROPS.sede) as number | undefined) ?? 100;

function mostrar(j: Player, v: number): void {
  const cheios = Math.ceil(v / 10), cor = v <= SEDE.fraqueza ? "§c" : v <= SEDE.aviso ? "§6" : "§b";
  j.onScreenDisplay.setActionBar({ rawtext: [{ translate: "am.sede.barra" }, { text: ` ${cor}${"▮".repeat(cheios)}§8${"▯".repeat(10 - cheios)}` }] });
}
export function mudarSede(j: Player, delta: number, sempreMostrar = false): void {
  const antes = sede(j), depois = Math.max(0, Math.min(100, antes + delta));
  j.setDynamicProperty(PROPS.sede, depois);
  if (sempreMostrar || depois <= SEDE.aviso || Math.ceil(antes / 10) !== Math.ceil(depois / 10)) mostrar(j, depois);
}

/** Debaixo do céu: a luz do céu no lugar é a máxima (a copa das árvores faz sombra). */
export function aCeuAberto(j: Player): boolean {
  try {
    return j.dimension.getSkyLightLevel({ x: j.location.x, y: j.location.y + 1, z: j.location.z }) >= 15;
  } catch {
    return false;
  }
}

function gastarSede(j: Player, volta: number): void {
  const modo = j.getGameMode();
  if (!sobrevivencia(j) || modo === GameMode.Creative || modo === GameMode.Spectator) return;
  let gasto: number = SEDE.porCiclo;
  if (ehNoite() && contar(j, "am:colar_jaci") > 0) return;
  const chuva = estaChovendo();
  if (chuva) gasto *= SEDE.chuva;
  else if (!ehNoite() && naSelva(j) && aCeuAberto(j)) gasto *= SEDE.sol;
  if (j.isSprinting) gasto *= SEDE.correndo;
  if (j.isInWater) gasto = 0;
  mudarSede(j, -gasto);
  const v = sede(j);
  if (v <= SEDE.fraqueza) {
    j.addEffect("weakness", 140, { amplifier: 0, showParticles: false });
    j.addEffect("mining_fatigue", 140, { amplifier: 0, showParticles: false });
  }
  // Sem água nenhuma: perde meio coração a cada 10 s, mas a sede sozinha não mata.
  if (v <= 0 && volta % 2 === 0 && (j.getComponent("minecraft:health")?.currentValue ?? 20) > 2) j.applyDamage(1);
}

// ---------------------------------------------------------------- cuia
const ultimaCuia = new Map<string, number>();
function encherCuia(j: Player): void {
  if (system.currentTick - (ultimaCuia.get(j.id) ?? -99) < 6) return; // o toque pode chegar por dois eventos
  if (naMao(j)?.typeId !== "am:cuia") return;
  const alvo = j.getBlockFromViewDirection({ includeLiquidBlocks: true, maxDistance: 6 })?.block;
  if (!alvo || !ehAgua(alvo.typeId)) return;
  ultimaCuia.set(j.id, system.currentTick);
  gastarDaMao(j);
  dar(j, "am:cuia_rio", 1);
  j.playSound("bucket.fill_water", { volume: 0.6, pitch: 1.3 });
}

// ---------------------------------------------------------------- panela de barro
const est = (b: Block, n: string) => b.permutation.getState(n as never) as unknown;
const FOGO = new Set(["minecraft:campfire", "minecraft:soul_campfire", "minecraft:fire", "minecraft:soul_fire", "minecraft:lava", "minecraft:magma", "minecraft:lit_furnace", "am:forno_farinha", "am:lume_boitata"]);
/** Fogo aceso logo abaixo do bloco (panela e defumador). */
export function temFogo(b: Block): boolean {
  const f = b.below();
  return !!f && FOGO.has(f.typeId) && f.permutation.getState("extinguished" as never) !== (true as never);
}
function definir(b: Block, agua: number, fervida: boolean): void {
  b.setPermutation(b.permutation.withState("am:agua" as never, agua as never).withState("am:fervida" as never, (fervida && agua > 0) as never));
}
export const panela: BlockCustomComponent = {
  onTick({ block, dimension }) {
    const agua = est(block, "am:agua") as number, fervida = est(block, "am:fervida") as boolean;
    if (agua > 0 && !fervida && temFogo(block)) {
      definir(block, agua, true);
      dimension.playSound("bubble.pop", block.center());
      return;
    }
    // Água da chuva é limpa: enche sozinha a céu aberto.
    if (estaChovendo() && agua < PANELA.max && (agua === 0 || fervida) && (block.above()?.getSkyLightLevel() ?? 0) >= 15) definir(block, agua + 1, true);
  },
  onPlayerInteract({ block, player }) {
    if (!player) return;
    const agua = est(block, "am:agua") as number, fervida = est(block, "am:fervida") as boolean;
    const mao = naMao(player)?.typeId;
    if ((mao === "am:cuia_rio" || mao === "am:cuia_agua") && agua < PANELA.max) {
      gastarDaMao(player);
      dar(player, "am:cuia", 1);
      definir(block, agua + 1, mao === "am:cuia_agua" && (agua === 0 || fervida));
      player.playSound("bucket.empty_water", { volume: 0.6, pitch: 1.3 });
    } else if (mao === "am:cuia" && agua > 0) {
      gastarDaMao(player);
      dar(player, fervida ? "am:cuia_agua" : "am:cuia_rio", 1);
      definir(block, agua - 1, fervida);
      player.playSound("bucket.fill_water", { volume: 0.6, pitch: 1.3 });
    } else
      player.onScreenDisplay.setActionBar({
        translate: agua === 0 ? "am.panela.vazia" : fervida ? "am.panela.boa" : temFogo(block) ? "am.panela.fervendo" : "am.panela.crua",
        with: [String(agua), String(PANELA.max)],
      });
  },
};

export function registrarAgua(): void {
  world.afterEvents.itemUse.subscribe(({ source }) => void system.run(() => encherCuia(source)));
  world.afterEvents.playerInteractWithBlock.subscribe(({ player, block }) => {
    if (block.typeId !== "am:panela_barro") encherCuia(player);
  });
  world.afterEvents.itemCompleteUse.subscribe(({ source: j, itemStack }) => {
    const v = SEDE.bebidas[itemStack.typeId];
    if (!v) return;
    mudarSede(j, v, true);
    if (itemStack.typeId === "am:cuia_rio" && Math.random() < SEDE.chanceMalEstar) {
      j.addEffect("nausea", 160, { amplifier: 0 });
      j.addEffect("hunger", 400, { amplifier: 0 });
      j.sendMessage({ translate: "am.agua.mal" });
    }
  });
  world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
    if (!initialSpawn && sede(player) < SEDE.aoRenascer) player.setDynamicProperty(PROPS.sede, SEDE.aoRenascer);
  });
  let volta = 0;
  system.runInterval(() => {
    volta++;
    for (const j of world.getPlayers()) gastarSede(j, volta);
  }, 100);
}
