import { BlockComponentPlayerInteractEvent, BlockComponentTickEvent, BlockCustomComponent, Player } from "@minecraft/server";
import { CAMEL, CONDENSADOR_AVANCADO } from "../config.js";
import { aviso } from "../jogador/hud.js";
import { definirEstado, lerEstado, vizinhos } from "../util/blocos.js";
import { aguaDoCondensador, beberDireto } from "../jogador/aguas.js";
import { acharCamel, aguaDoCamel } from "../jogador/ambiente.js";
import { registrarAcao } from "../missoes/progresso.js";
import { consumir } from "../util/rede.js";
import { creditar } from "./energia.js";
import { encherUmBalde, itemNaMao, temBaldeVazio, trocarDaMao } from "../util/inventario.js";

/*
 * Condensador de Água
 * - A cada ciclo (minecraft:tick no JSON, 30 s) produz 1 balde de água.
 * - Se houver baú/barril/funil adjacente com balde vazio, entrega lá automaticamente.
 * - Senão, guarda (máx. 1, estado cl:cheio) até o jogador interagir com um balde vazio no inventário.
 * - Para beber (sede): mão vazia bebe direto; tigelas ou garrafas na mão levam até 3 doses.
 * - Agachado com a mão vazia e o Camel Pack em uso: a água guardada (1 balde = 3 garrafas = 75)
 *   vai para o pack. Só o condensador comum (água limpa); o avançado dá água fria, que o pack não aceita.
 *   O condensador dá água boa; o avançado, excelente (aguas.ts).
 * O tick só roda em chunks carregados, então o custo é 1 checagem a cada 30 s por condensador.
 */
const CHEIO = "cl:cheio";

function entregarEmBauAdjacente(e: BlockComponentTickEvent): boolean {
  for (const vizinho of vizinhos(e.block)) {
    const container = vizinho.getComponent("minecraft:inventory")?.container;
    if (encherUmBalde(container)) return true;
  }
  return false;
}

function avisar(jogador: Player, chave: string): void {
  aviso(jogador, chave);
}

/**
 * Tira a água guardada: mão vazia bebe direto; tigelas/garrafas na mão enchem até 3;
 * senão enche um balde vazio do inventário. Avisa se não der.
 */
function retirarAgua(jogador: Player, qualidade: string): boolean {
  if (!itemNaMao(jogador) && jogador.isSneaking && qualidade === aguaDoCondensador.comum) {
    const camel = acharCamel(jogador);
    if (camel) {
      const agua = aguaDoCamel(camel.pack);
      if (agua >= CAMEL.capacidade) {
        avisar(jogador, "cl.camel.cheio");
        return false;
      }
      const nova = Math.min(CAMEL.capacidade, agua + 3 * CAMEL.porGarrafa);
      camel.gravar(nova);
      jogador.sendMessage({ translate: "cl.camel.encheu", with: [String(nova), String(CAMEL.capacidade)] });
      registrarAcao(jogador, "camel_encher");
      return true;
    }
  }
  if (!itemNaMao(jogador)) return beberDireto(jogador, qualidade);
  if (trocarDaMao(jogador, "minecraft:bowl", qualidade)) return true;
  // 1.64.0: a garrafa leva a água do condensador, como no caldeirão (a garrafa de água do jogo é a salgada e não empilha).
  if (trocarDaMao(jogador, "minecraft:glass_bottle", qualidade)) return true;
  const container = jogador.getComponent("minecraft:inventory")?.container;
  if (encherUmBalde(container, jogador.selectedSlotIndex)) return true;
  avisar(jogador, "cl.condensador.sem_balde");
  return false;
}

export const condensadorAgua: BlockCustomComponent = {
  onTick(e) {
    if (entregarEmBauAdjacente(e)) return;
    if (!lerEstado<boolean>(e.block, CHEIO)) {
      definirEstado(e.block, CHEIO, true);
    }
  },

  onPlayerInteract(e: BlockComponentPlayerInteractEvent) {
    const jogador = e.player;
    if (!jogador) return;

    if (!lerEstado<boolean>(e.block, CHEIO)) {
      avisar(jogador, "cl.condensador.condensando");
      return;
    }

    if (!retirarAgua(jogador, aguaDoCondensador.comum)) return;
    definirEstado(e.block, CHEIO, false);
    e.dimension.playSound("bucket.fill_water", e.block.center());
    avisar(jogador, "cl.condensador.coletado");
  },
};


/*
 * Condensador Avançado: mesmo funcionamento, mas 1 balde a cada 10 s (minecraft:tick no JSON)
 * e guarda até CONDENSADOR_AVANCADO.capacidade baldes no estado cl:nivel.
 * Com energia (bateria ligada, Fase 5), gasta 1 E por ciclo e produz em dobro.
 */
const NIVEL = "cl:nivel";

const temLugar = (e: BlockComponentTickEvent): boolean =>
  lerEstado<number>(e.block, NIVEL) < CONDENSADOR_AVANCADO.capacidade || vizinhos(e.block).some((v) => temBaldeVazio(v.getComponent("minecraft:inventory")?.container));

/** Um balde de água: no baú ao lado ou no tanque. Falso se não coube em nenhum dos dois. */
function produzirBalde(e: BlockComponentTickEvent): boolean {
  if (entregarEmBauAdjacente(e)) return true;
  const nivel = lerEstado<number>(e.block, NIVEL);
  if (nivel >= CONDENSADOR_AVANCADO.capacidade) return false;
  definirEstado(e.block, NIVEL, nivel + 1);
  return true;
}

export const condensadorAvancado: BlockCustomComponent = {
  onTick(e) {
    if (!produzirBalde(e)) return;
    // 1.64.0: só gasta energia pelo segundo balde se houver onde pôr (balde vazio ao lado ou lugar no tanque).
    if (!temLugar(e) || !consumir(e.block)) return;
    creditar(e.block, "turbo");
    produzirBalde(e);
  },

  onPlayerInteract(e: BlockComponentPlayerInteractEvent) {
    const jogador = e.player;
    if (!jogador) return;
    const nivel = lerEstado<number>(e.block, NIVEL);
    if (nivel <= 0) {
      avisar(jogador, "cl.condensador.condensando");
      return;
    }
    if (!retirarAgua(jogador, aguaDoCondensador.avancado)) return;
    definirEstado(e.block, NIVEL, nivel - 1);
    e.dimension.playSound("bucket.fill_water", e.block.center());
    avisar(jogador, "cl.condensador.coletado");
  },
};
