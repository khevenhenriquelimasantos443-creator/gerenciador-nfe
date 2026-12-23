import { world } from "@minecraft/server";
import { VERSAO } from "./config.js";
import { registrarChegada } from "./chegada.js";
import { registrarFloresta } from "./floresta.js";
import { registrarMissoes } from "./missoes.js";

registrarChegada();
registrarFloresta();
registrarMissoes();
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) player.sendMessage(`§7[Amazônia ${VERSAO}]`);
});
