import { Player, system, world } from "@minecraft/server";
import { PANEMA, PROPS } from "./config.js";
import { contar, dar, gastarDaMao, naMao } from "./inventario.js";

/*
 * Panema é o azar de quem quebra promessa ou desrespeita a mata: colheita e pesca rendem a metade por um dia.
 * O banho de cheiro tira a panema e dá sorte (rende uma vez e meia) por 10 minutos.
 * O muiraquitã na mochila não deixa pegar panema e faz render um quarto a mais.
 */
const ate = (j: Player, prop: string): number => (j.getDynamicProperty(prop) as number | undefined) ?? 0;
export const temPanema = (j: Player): boolean => ate(j, PROPS.panema) > world.getAbsoluteTime();
const temSorte = (j: Player): boolean => ate(j, PROPS.sorte) > world.getAbsoluteTime();
export const fatorSorte = (j: Player): number => (temPanema(j) ? PANEMA.fator : temSorte(j) ? PANEMA.sorteFator : contar(j, "am:muiraquita") > 0 ? PANEMA.muiraquitaFator : 1);
export const azarOuSorte = (j: Player): string | undefined => (temPanema(j) ? "am.diario.panema" : temSorte(j) ? "am.diario.sorte" : undefined);

/** Sorte por uns minutos (a dança do galo-da-serra). Não tira a panema: para isso é o banho de cheiro. */
export function darSorte(j: Player, ticks: number): boolean {
  if (temPanema(j)) return false;
  j.setDynamicProperty(PROPS.sorte, Math.max(ate(j, PROPS.sorte), world.getAbsoluteTime() + ticks));
  return true;
}

/** `sempre`: nem o muiraquitã protege (quem quebra uma urna). */
export function darPanema(j: Player, sempre = false): void {
  if (!sempre && contar(j, "am:muiraquita") > 0) return j.sendMessage({ translate: "am.muiraquita.protegeu" });
  j.setDynamicProperty(PROPS.panema, world.getAbsoluteTime() + PANEMA.duracao);
  j.setDynamicProperty(PROPS.sorte, undefined);
  j.sendMessage({ translate: "am.panema.pegou" });
}

export function registrarSorte(): void {
  world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId !== "am:banho_cheiro") return;
    system.run(() => {
      if (naMao(j)?.typeId !== "am:banho_cheiro") return;
      gastarDaMao(j);
      dar(j, "am:cuia", 1);
      const curou = temPanema(j);
      j.setDynamicProperty(PROPS.panema, undefined);
      j.setDynamicProperty(PROPS.sorte, world.getAbsoluteTime() + PANEMA.sorteDuracao);
      for (let i = 0; i < 6; i++)
        try {
          j.dimension.spawnParticle("minecraft:villager_happy", { x: j.location.x + Math.random() - 0.5, y: j.location.y + 0.5 + Math.random() * 1.5, z: j.location.z + Math.random() - 0.5 });
        } catch {
          // enfeite
        }
      j.playSound("bucket.empty_water", { volume: 0.6, pitch: 1.2 });
      j.sendMessage({ translate: curou ? "am.banho.curou" : "am.banho.sorte" });
    });
  });
}
