import { Dimension, Entity, Vector3 } from "@minecraft/server";

/**
 * Mobs que o próprio add-on põe no mundo (cápsulas, Geradores de Monstros, Faraó e múmias, Golem de Areia,
 * slime do barril, o que sai do Frasco de Alma, do Laço e do Gerador Energizado) levam esta marca: a regra do
 * dia (scripts/mundo/horda_noturna.ts) não mexe neles.
 * Os monstros da horda não levam: de manhã eles vão embora como os outros.
 */
export const DO_ADDON = "cl:do_addon";
/** Bichos parados das cenas do /cl:vitrine (scripts/jogador/vitrine.ts). */
export const DA_VITRINE = "cl:da_vitrine";

export function nascerDoAddon(dimensao: Dimension, id: string, local: Vector3, evento?: string): Entity {
  const e = dimensao.spawnEntity(id, local, evento ? { spawnEvent: evento } : undefined);
  e.addTag(DO_ADDON);
  return e;
}
