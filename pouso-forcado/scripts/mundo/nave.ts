import { BlockPermutation, Dimension, Player, Vector3, system, world } from "@minecraft/server";
import { IDS, NAVE, PROPS, SUPRIMENTOS } from "../config.js";
import { avisarErro } from "../util/erros.js";
import { criarBauCom, darAoJogador } from "../util/inventario.js";

const somar = (a: Vector3, b: Vector3): Vector3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });

function darSuprimentos(jogador: Player): void {
  for (const { item, quantidade } of SUPRIMENTOS) {
    darAoJogador(jogador, item, quantidade);
  }
}

/** Põe o Painel da Nave no painel de controle da cabine, com a tela virada para o piloto (oeste). */
function porPainel(dimensao: Dimension, posicao: Vector3): void {
  dimensao.getBlock(posicao)?.setPermutation(BlockPermutation.resolve(IDS.painelNave, { "minecraft:cardinal_direction": "west" }));
}

/**
 * Portas de abeto nos vãos do casco (a estrutura não guarda o estado das portas). O nome do estado de
 * direção mudou entre versões do jogo ("direction" ou "minecraft:cardinal_direction"): usa o que existir.
 */
function porPortas(dimensao: Dimension, origem: Vector3): void {
  const NUMERO: Record<string, number> = { east: 0, south: 1, west: 2, north: 3 };
  NAVE.portas.forEach((p, i) => {
    try {
      const lado = NAVE.ladoDasPortas[i];
      let porta = BlockPermutation.resolve("minecraft:spruce_door");
      const estados = porta.getAllStates();
      if ("minecraft:cardinal_direction" in estados) porta = porta.withState("minecraft:cardinal_direction" as never, lado as never);
      else if ("direction" in estados) porta = porta.withState("direction" as never, NUMERO[lado] as never);
      // Na porta dupla, a segunda abre para o outro lado (as duas se abrem do meio).
      if (i === 1 && "door_hinge_bit" in estados) porta = porta.withState("door_hinge_bit" as never, true as never);
      const baixo = dimensao.getBlock(somar(origem, p));
      baixo?.setPermutation(porta.withState("upper_block_bit" as never, false as never));
      baixo?.above()?.setPermutation(porta.withState("upper_block_bit" as never, true as never));
    } catch (erro) {
      console.warn(`[Pouso Forçado] porta do avião: ${erro}`);
    }
  });
}

/*
 * Coloca o avião caído ao lado do jogador, uma única vez por mundo. O avião é grande (95 x 59 com o
 * rastro da queda), então a área é carregada antes ("tickingarea" temporária) e a montagem espera por ela.
 * Passados 30 s, os suprimentos vão direto para o jogador e a montagem continua tentando por 5 minutos.
 * 1.64.0: o que falta montar fica em PROPS.naveObra até o avião ficar de pé. Antes, fechar o mundo nos primeiros
 * segundos deixava o mundo sem avião, sem baú e sem Painel da Nave para sempre.
 */
const AREA = "cl_aviao";
const TENTATIVAS = { suprimentos: 30, desistir: 300 }; // uma por segundo
type Obra = Vector3 & { t: number; s?: 1 }; // origem da estrutura, quando começou e se os suprimentos já foram entregues
let montando = false;

function lerObra(): Obra | undefined {
  const v = world.getDynamicProperty(PROPS.naveObra);
  return typeof v === "string" ? (JSON.parse(v) as Obra) : undefined;
}
const gravarObra = (o: Obra | undefined): void => world.setDynamicProperty(PROPS.naveObra, o && JSON.stringify(o));

function comandoDaArea(dimensao: Dimension, comando: string): void {
  try {
    dimensao.runCommand(`tickingarea ${comando}`);
  } catch {
    // sem vaga para a área (tenta assim mesmo) ou ela já foi tirada
  }
}

export function garantirNave(jogador: Player): void {
  // Só no planeta (1.6.1): quem estiver na Lua espera voltar.
  if (montando || jogador.dimension.id !== "minecraft:overworld") return;
  if (world.getDynamicProperty(PROPS.naveColocada)) {
    const obra = lerObra();
    // Mais de 10 minutos de jogo depois, o jogador já pode ter construído ali: fica sem o avião, mas não perde a casa.
    if (obra && world.getAbsoluteTime() - obra.t < 12000) return montar(jogador, obra);
    if (obra) gravarObra(undefined);
    comandoDaArea(jogador.dimension, `remove ${AREA}`); // sobra de uma montagem interrompida numa versão antiga
    return;
  }
  world.setDynamicProperty(PROPS.naveColocada, true);
  const { x, y, z } = jogador.location;
  const origem = somar({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }, NAVE.deslocamento);
  const obra: Obra = { ...origem, t: world.getAbsoluteTime() };
  gravarObra(obra);
  // Guardado antes de tentar: o relevo só começa depois disto e evita a área do avião.
  const centro = somar(origem, { x: NAVE.centro.x, y: 0, z: NAVE.centro.z });
  world.setDynamicProperty(PROPS.naveChunk, `${Math.floor(centro.x / 16)},${Math.floor(centro.z / 16)}`);
  montar(jogador, obra);
}

function montar(jogador: Player, obra: Obra): void {
  montando = true;
  const dimensao = jogador.dimension;
  const origem = { x: obra.x, y: obra.y, z: obra.z };
  const fim = somar(origem, { x: NAVE.tamanho.x - 1, y: NAVE.tamanho.y - 1, z: NAVE.tamanho.z - 1 });
  comandoDaArea(dimensao, `add ${origem.x} ${origem.y} ${origem.z} ${fim.x} ${fim.y} ${fim.z} ${AREA} true`);
  const cantos = [origem, fim, { x: origem.x, y: origem.y, z: fim.z }, { x: fim.x, y: origem.y, z: origem.z }];
  const carregado = () =>
    cantos.every((p) => {
      try {
        return dimensao.getBlock(p) !== undefined;
      } catch {
        return false;
      }
    });
  let tentativas = 0;
  const id = system.runInterval(() => {
    const pronto = carregado();
    if (!pronto) {
      tentativas++;
      if (tentativas >= TENTATIVAS.suprimentos && !obra.s) {
        const quem = jogador.isValid ? jogador : world.getPlayers()[0];
        if (quem) {
          darSuprimentos(quem);
          obra.s = 1;
          gravarObra(obra);
        }
      }
      if (tentativas < TENTATIVAS.desistir) return;
    }
    system.clearRun(id);
    try {
      if (!pronto) throw new Error("a área do avião não carregou");
      for (let i = 0; i < NAVE.partes; i++) world.structureManager.place(`${NAVE.estrutura}_${i}`, dimensao, somar(origem, { x: i * NAVE.larguraParte, y: 0, z: 0 }));
      porPortas(dimensao, origem);
      criarBauCom(dimensao, somar(origem, NAVE.bau), obra.s ? [] : SUPRIMENTOS);
      porPainel(dimensao, somar(origem, NAVE.painel));
      world.setDynamicProperty(PROPS.naveLocal, JSON.stringify({ dim: dimensao.id, ...somar(origem, NAVE.painel) }));
    } catch (erro) {
      avisarErro("avião", erro);
      if (jogador.isValid && !obra.s) darSuprimentos(jogador);
    } finally {
      gravarObra(undefined);
      montando = false;
      comandoDaArea(dimensao, `remove ${AREA}`);
    }
  }, 20);
}
