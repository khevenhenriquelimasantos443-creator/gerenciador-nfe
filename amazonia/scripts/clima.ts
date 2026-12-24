import { BlockVolume, Player, WeatherType, system, world } from "@minecraft/server";
import { ESTACAO, FAUNA, FESTA, MOSQUITO, PROPS } from "./config.js";
import { ehNoite, naSelva } from "./curupira.js";
import { ehAgua } from "./terreno.js";

/*
 * O clima da floresta: estação seca e chuvosa, mosquitos e os sons do mato.
 * A estação sai do dia do mundo (sem guardar nada): 8 dias de seca e 4 de chuva. Na chuvosa chove em boa parte do tempo,
 * as plantas crescem o dobro e há mais mosquito.
 */
const SUP = "minecraft:overworld";
export const dia = (): number => Math.floor(world.getAbsoluteTime() / 24000);
export const chuvosa = (): boolean => dia() % ESTACAO.ciclo >= ESTACAO.seca;
/** Dias até a próxima festa junina (0 = hoje à noite). */
export const diasParaFesta = (): number => (FESTA.aCada - 1 - (dia() % FESTA.aCada) + FESTA.aCada) % FESTA.aCada;

let chovendo = false;
export const estaChovendo = (): boolean => chovendo;

export const sobrevivencia = (j: Player): boolean => !j.getDynamicProperty(PROPS.semSobrevivencia);

function estacao(): void {
  const agora = chuvosa() ? "chuva" : "seca";
  const antes = world.getDynamicProperty(PROPS.estacao);
  if (antes !== agora) {
    world.setDynamicProperty(PROPS.estacao, agora);
    if (antes !== undefined) world.sendMessage({ translate: `am.estacao.${agora}` });
  }
  if (agora === "chuva" && !chovendo && Math.random() < ESTACAO.chanceChuva) world.getDimension(SUP).setWeather(WeatherType.Rain, 3600);
}

// ---------------------------------------------------------------- mosquitos
export const repelenteAte = (j: Player): number => (j.getDynamicProperty(PROPS.repelente) as number | undefined) ?? 0;

function aguaPorPerto(j: Player): boolean {
  const { x, y, z } = j.location;
  for (const r of [2, 5])
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      for (const dy of [0, -1, -2])
        try {
          if (ehAgua(j.dimension.getBlock({ x: x + Math.cos(a) * r, y: y + dy, z: z + Math.sin(a) * r })?.typeId)) return true;
        } catch {
          // fora do carregado
        }
    }
  return false;
}
/** Fumaça espanta mosquito: fogueira acesa por perto, ou um cupinzeiro soltando fumaça (alcança o dobro). */
function fogoPorPerto(j: Player): boolean {
  const r = MOSQUITO.raioFogo, { x, y, z } = j.location;
  try {
    const v = new BlockVolume({ x: x - r, y: y - 2, z: z - r }, { x: x + r, y: y + 2, z: z + r });
    const R = FAUNA.raioFumaca, longe = new BlockVolume({ x: x - R, y: y - 4, z: z - R }, { x: x + R, y: y + 4, z: z + R });
    if (j.dimension.containsBlock(longe, { includeTypes: ["am:cupinzeiro_fumaca"] }, true)) return true;
    return j.dimension.containsBlock(v, { includeTypes: ["minecraft:campfire", "minecraft:soul_campfire", "am:rede", "am:lume_boitata"] }, true);
  } catch {
    return false;
  }
}
function mosquitos(j: Player): void {
  if (!sobrevivencia(j) || !naSelva(j) || !(ehNoite() || chovendo)) return;
  if (Math.random() > MOSQUITO.chance * (chuvosa() ? 1.5 : 1) || !aguaPorPerto(j)) return;
  if (repelenteAte(j) > world.getAbsoluteTime() || fogoPorPerto(j)) return;
  j.playSound("am.mosquito", { volume: 0.8 });
  j.addEffect("weakness", 300, { amplifier: 0, showParticles: false });
  j.addEffect("hunger", 100, { amplifier: 0, showParticles: false });
  j.onScreenDisplay.setActionBar({ translate: "am.mosquito.picada" });
}

export function registrarClima(): void {
  world.afterEvents.weatherChange.subscribe((e) => {
    if (e.dimension === SUP || e.dimension === "overworld") chovendo = e.newWeather !== WeatherType.Clear;
  });
  world.afterEvents.itemCompleteUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId !== "am:repelente") return;
    j.setDynamicProperty(PROPS.repelente, world.getAbsoluteTime() + MOSQUITO.repelenteTicks);
    j.sendMessage({ translate: "am.repelente.passou" });
  });
  system.runInterval(() => {
    estacao();
    for (const j of world.getPlayers()) {
      if (j.dimension.id !== SUP) continue;
      mosquitos(j);
      // Sons do mato: cigarra de dia, sapo e grilo à noite.
      if (Math.random() < 0.45 && naSelva(j)) j.playSound(ehNoite() ? "am.mata_noite" : "am.mata_dia", { volume: 0.5, pitch: 0.94 + Math.random() * 0.12 });
    }
  }, 600);
}
