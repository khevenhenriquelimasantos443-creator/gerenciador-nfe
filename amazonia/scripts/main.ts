import { system, world } from "@minecraft/server";
import { VERSAO } from "./config.js";
import { matapi, registrarBichos } from "./bichos.js";
import { altar, registrarCabeceiras } from "./cabeceiras.js";
import { registrarChegada } from "./chegada.js";
import { registrarComunidade } from "./comunidade.js";
import { registrarLendas } from "./lendas.js";
import { fornoFarinha, registrarRibeirinhos } from "./ribeirinhos.js";
import { registrarCurupira } from "./curupira.js";
import { registrarFloresta } from "./floresta.js";
import { registrarMissoes } from "./missoes.js";

registrarChegada();
registrarFloresta();
registrarMissoes();
registrarBichos();
registrarCurupira();
registrarComunidade();
registrarRibeirinhos();
registrarLendas();
registrarCabeceiras();
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("am:matapi", matapi);
  blockComponentRegistry.registerCustomComponent("am:forno_farinha", fornoFarinha);
  blockComponentRegistry.registerCustomComponent("am:altar", altar);
});
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) player.sendMessage(`§7[Amazônia ${VERSAO}]`);
});
