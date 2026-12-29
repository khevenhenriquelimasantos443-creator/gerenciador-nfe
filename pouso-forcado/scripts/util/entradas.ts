import { Player, world } from "@minecraft/server";

/*
 * 1.64.0: quem está em que lugar da Lua (base, sala do chefe, vila, ruína). `entrouAgora` só responde true na passagem de fora para
 * dentro; quem sai e volta entra de novo. É por isto que chegar a um lugar já visto ainda conta para uma missão que abriu
 * depois. Fica só na memória, e um laço que já calculou a distância não gasta nada a mais.
 */
const lugares = new Map<string, Set<string>>();

export function entrouAgora(j: Player, lugar: string, estaDentro: boolean): boolean {
  let l = lugares.get(j.id);
  if (!estaDentro) {
    l?.delete(lugar);
    return false;
  }
  if (!l) lugares.set(j.id, (l = new Set()));
  if (l.has(lugar)) return false;
  l.add(lugar);
  return true;
}

export function registrarEntradas(): void {
  world.afterEvents.playerLeave.subscribe(({ playerId }) => lugares.delete(playerId));
  world.afterEvents.playerDimensionChange.subscribe(({ player }) => lugares.delete(player.id));
}
