import { system, world } from "@minecraft/server";
import { VERSAO } from "./config.js";
import { matapi, registrarBichos } from "./bichos.js";
import { registrarChegada } from "./chegada.js";
import { registrarCurupira } from "./curupira.js";
import { registrarFloresta } from "./floresta.js";
import { registrarMissoes } from "./missoes.js";

registrarChegada();
registrarFloresta();
registrarMissoes();
registrarBichos();
registrarCurupira();
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("am:matapi", matapi);
});
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) player.sendMessage(`§7[Amazônia ${VERSAO}]`);
});
