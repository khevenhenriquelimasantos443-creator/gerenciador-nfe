import { BlockPermutation, BlockVolume, Difficulty, Dimension, Entity, GameMode, Player, Vector3, WeatherType, system, world } from "@minecraft/server";
import { IDS } from "../config.js";
import { superficiePronta } from "../galacticraft/lua.js";
import { LUA } from "../galacticraft/oxigenio.js";
import { atualizar as atualizarCabo } from "../maquinas/condutos.js";
import { chunkDaNave } from "../util/aleatorio.js";
import { criarBauCom } from "../util/inventario.js";
import { DA_VITRINE, nascerDoAddon } from "../util/nascer.js";
import { emFoto } from "./hud.js";

/*
 * 1.61.0: /cl:vitrine monta cenas prontas para os prints da página do mod (precisa de trapaças ligadas).
 *   /cl:vitrine      vai para a próxima cena
 *   /cl:vitrine 1..8 vai direto: 1 o avião caído, 2 máquinas funcionando, 3 uma base, 4 a Lua, 5 o Faraó, 6 o chefe
 *                    da Lua, 7 os monstros da Lua, 8 os slimes e os filhotes (5 a 8 na 1.63.0)
 *   /cl:vitrine 0    modo foto (1.62.2): conta 3, 2, 1 e esconde os botões, a barra e a mão por 15 s
 * Deixa o dia claro, sem chuva, e o jogador no modo criativo (na Lua não falta oxigênio). As cenas 2 e 3 ficam
 * 100 blocos ao norte do avião, num chão de arenito que a própria cena abre.
 */
const CENAS = 8;
const PROP_CENA = "cl:vitrine_cena";
const PROP_ANCORA = "cl:vitrine_ancora";

const somar = (a: Vector3, x: number, y: number, z: number): Vector3 => ({ x: a.x + x, y: a.y + y, z: a.z + z });
const msg = (j: Player, chave: string, ...com: string[]) => j.sendMessage({ translate: chave, with: com });

function por(dim: Dimension, p: Vector3, id: string, estados: Record<string, string | number | boolean> = {}): void {
  try {
    dim.getBlock(p)?.setPermutation(BlockPermutation.resolve(id, estados));
  } catch (e) {
    console.warn(`[Pouso Forçado] vitrine: ${id} em ${p.x},${p.y},${p.z}: ${e}`);
  }
}
function encher(dim: Dimension, a: Vector3, b: Vector3, id: string): void {
  try {
    dim.fillBlocks(new BlockVolume(a, b), id);
  } catch (e) {
    console.warn(`[Pouso Forçado] vitrine: encher ${id}: ${e}`);
  }
}
function bau(dim: Dimension, p: Vector3, itens: Array<{ item: string; quantidade: number }>): void {
  try {
    criarBauCom(dim, p, itens);
  } catch (e) {
    console.warn(`[Pouso Forçado] vitrine: baú: ${e}`);
  }
}

/** Leva o jogador para cima de (x, z) e espera o chão carregar (até `raio` blocos em volta); `pronto` recebe a altura do bloco mais alto. */
function irPara(j: Player, dim: Dimension, x: number, z: number, pronto: (chao: number) => void, raio = 0): void {
  const pontos = raio ? [[x, z], [x - raio, z - raio], [x + raio, z - raio], [x - raio, z + raio], [x + raio, z + raio]] : [[x, z]];
  const alto = { x: x + 0.5, y: 200, z: z + 0.5 };
  j.teleport(alto, { dimension: dim });
  let tentativas = 0;
  const id = system.runInterval(() => {
    if (!j.isValid) return system.clearRun(id);
    tentativas++;
    let topo;
    try {
      const ok = pontos.every(([px, pz]) => (dim.id === LUA ? superficiePronta(dim, px, pz) : dim.isChunkLoaded({ x: px, y: 0, z: pz })));
      topo = ok ? dim.getTopmostBlock({ x, z }) : undefined;
    } catch {
      topo = undefined;
    }
    if (!topo && tentativas < 120) {
      j.teleport(alto, { dimension: dim });
      return;
    }
    system.clearRun(id);
    // Sem o terreno a cena sairia no ar, e a altura errada ficaria salva: avisa e não monta.
    if (topo) pronto(topo.y);
    else msg(j, "cl.vitrine.sem_terreno");
  }, 10);
}

/** Onde ficam as cenas 2 e 3: 100 blocos ao norte do centro do avião (ou onde o jogador estava, sem avião). */
function ancora(j: Player): { x: number; z: number } {
  const salvo = world.getDynamicProperty(PROP_ANCORA);
  if (typeof salvo === "string") {
    const [x, z] = salvo.split(",").map(Number);
    return { x, z };
  }
  const nave = chunkDaNave();
  const a = nave ? { x: nave[0] * 16 + 8, z: nave[1] * 16 + 8 - 100 } : { x: Math.floor(j.location.x), z: Math.floor(j.location.z) };
  world.setDynamicProperty(PROP_ANCORA, `${a.x},${a.z}`);
  return a;
}

/** Altura do chão de uma cena: a da primeira vez. Refeita, ela acharia o próprio telhado (ou as máquinas) e subiria. */
function alturaDaCena(n: number, y: number): number {
  const prop = `cl:vitrine_y${n}`;
  const salvo = world.getDynamicProperty(prop);
  if (typeof salvo === "number") return salvo;
  world.setDynamicProperty(prop, y);
  return y;
}

/** Abre um chão plano de arenito (3 de espessura) com ar em cima, de x0..x1 e z0..z1. */
function chao(dim: Dimension, y: number, x0: number, z0: number, x1: number, z1: number, topo = "minecraft:smooth_sandstone"): void {
  encher(dim, { x: x0, y: y + 1, z: z0 }, { x: x1, y: y + 16, z: z1 }, "minecraft:air");
  encher(dim, { x: x0, y: y - 2, z: z0 }, { x: x1, y: y - 1, z: z1 }, "minecraft:sandstone");
  encher(dim, { x: x0, y, z: z0 }, { x: x1, y, z: z1 }, topo);
}

// Os geradores das cenas recebem combustível de novo de tempos em tempos, para ficarem acesos nos prints.
const geradores: Vector3[] = [];
let reabastecer: number | undefined;
function manterAceso(p: Vector3): void {
  geradores.push(p);
  if (reabastecer !== undefined) return;
  let voltas = 0;
  reabastecer = system.runInterval(() => {
    const dim = world.getDimension("minecraft:overworld");
    for (const g of geradores) {
      try {
        const b = dim.getBlock(g);
        if (b?.typeId === IDS.gerador) b.setPermutation(b.permutation.withState("cl:combustivel" as never, 15 as never));
      } catch {
        // fora do mundo carregado
      }
    }
    if (++voltas >= 90) { // 30 min
      system.clearRun(reabastecer!);
      reabastecer = undefined;
      geradores.length = 0;
    }
  }, 400);
}

/** Uma fileira de blocos de energia em x0, x0+1, ... ligados por cabos, de frente para o sul. */
function fileira(dim: Dimension, x0: number, y: number, z: number, ids: string[]): void {
  const sul = { "minecraft:cardinal_direction": "south" };
  const direcionais = new Set([IDS.gerador, "cl:fundidora_inducao", "cl:serraria", "cl:camara_enriquecimento"]);
  ids.forEach((id, i) => {
    const p = { x: x0 + i, y, z };
    if (id === IDS.gerador) {
      por(dim, p, id, { ...sul, "cl:combustivel": 15 });
      manterAceso(p);
    } else if (id === IDS.bateria) por(dim, p, id, { "cl:carga": 15 });
    else por(dim, p, id, direcionais.has(id) ? sul : {});
  });
  ids.forEach((id, i) => {
    if (id === IDS.cabo) atualizarCabo(dim.getBlock({ x: x0 + i, y, z }));
  });
}

function cenaAviao(j: Player): void {
  const nave = chunkDaNave();
  if (!nave) return msg(j, "cl.vitrine.sem_aviao");
  const cx = nave[0] * 16 + 8, cz = nave[1] * 16 + 8;
  const dim = world.getDimension("minecraft:overworld");
  irPara(j, dim, cx, cz, (chao) => {
    j.teleport({ x: cx + 30.5, y: chao + 14, z: cz + 30.5 }, { dimension: dim, facingLocation: { x: cx, y: chao - 2, z: cz } });
    msg(j, "cl.vitrine.aviao");
  });
}

function cenaMaquinas(j: Player): void {
  const dim = world.getDimension("minecraft:overworld");
  const a = ancora(j);
  irPara(j, dim, a.x, a.z, (topo) => {
    const y = alturaDaCena(2, topo);
    chao(dim, y, a.x - 9, a.z - 4, a.x + 9, a.z + 10);
    const z = a.z, m = y + 1;
    // Gerador -> bateria -> pulverizador -> fornalha de redstone -> célula, tudo no cabo.
    fileira(dim, a.x - 5, m, z, [IDS.gerador, IDS.cabo, IDS.bateria, IDS.cabo, "cl:pulverizador", IDS.cabo, "cl:fornalha_redstone", IDS.cabo, "cl:celula_energia_reforcada", IDS.cabo, "cl:fundidora_inducao"]);
    // Baú em cima (entrada) e embaixo (saída) das máquinas que trabalham.
    bau(dim, { x: a.x - 1, y: m + 1, z }, [{ item: "minecraft:cobblestone", quantidade: 64 }, { item: "minecraft:raw_iron", quantidade: 32 }]);
    bau(dim, { x: a.x - 1, y, z }, []);
    bau(dim, { x: a.x + 1, y: m + 1, z }, [{ item: "minecraft:raw_iron", quantidade: 64 }, { item: "minecraft:raw_copper", quantidade: 32 }]);
    bau(dim, { x: a.x + 1, y, z }, []);
    for (const dx of [-7, 7]) {
      por(dim, { x: a.x + dx, y: m, z }, "minecraft:oak_fence");
      por(dim, { x: a.x + dx, y: m + 1, z }, "minecraft:lantern");
    }
    j.teleport({ x: a.x + 0.5, y: y + 3, z: a.z + 8.5 }, { dimension: dim, facingLocation: { x: a.x + 0.5, y: y + 1.2, z: a.z } });
    msg(j, "cl.vitrine.maquinas");
  });
}

function cenaBase(j: Player): void {
  const dim = world.getDimension("minecraft:overworld");
  const a0 = ancora(j);
  const a = { x: a0.x + 40, z: a0.z };
  irPara(j, dim, a.x, a.z, (topo) => {
    const y = alturaDaCena(3, topo);
    const R = 14;
    chao(dim, y, a.x - R, a.z - R, a.x + R, a.z + R);
    const m = y + 1;
    // Cerca com lanternas em volta.
    for (let i = -R; i <= R; i++)
      for (const [x, z] of [[a.x + i, a.z - R], [a.x + i, a.z + R], [a.x - R, a.z + i], [a.x + R, a.z + i]]) {
        if (z === a.z + R && Math.abs(x - a.x) <= 1) continue; // entrada
        por(dim, { x, y: m, z }, "minecraft:oak_fence");
        if ((i + R) % 7 === 0) por(dim, { x, y: m + 1, z }, "minecraft:lantern");
      }
    // Plantação (sudoeste): terra arada com água no meio, trigo maduro e plantas do Harvestcraft.
    encher(dim, { x: a.x - 12, y, z: a.z + 3 }, { x: a.x - 3, y, z: a.z + 12 }, "minecraft:farmland");
    encher(dim, { x: a.x - 12, y, z: a.z + 7 }, { x: a.x - 3, y, z: a.z + 7 }, "minecraft:water");
    for (let x = a.x - 12; x <= a.x - 3; x++)
      for (let z = a.z + 3; z <= a.z + 12; z++) {
        if (z === a.z + 7) continue;
        const linha = z - a.z - 3;
        const planta = linha <= 1 ? "cl:planta_tomate" : linha <= 3 ? "cl:planta_milho" : linha >= 8 ? "cl:planta_abacaxi" : "";
        if (planta) por(dim, { x, y: m, z }, planta, { "cl:estagio": 2 });
        else por(dim, { x, y: m, z }, "minecraft:wheat", { growth: 7 });
      }
    // Linha de máquinas no meio, de frente para o sul.
    fileira(dim, a.x - 10, m, a.z, [IDS.gerador, IDS.cabo, IDS.bateria, IDS.cabo, "cl:pulverizador", IDS.cabo, "cl:fornalha_redstone", IDS.cabo,
      "cl:fundidora_inducao", IDS.cabo, "cl:serraria", IDS.cabo, "cl:camara_enriquecimento", IDS.cabo, "cl:celula_energia_basica", IDS.cabo,
      "cl:celula_energia_reforcada", IDS.cabo, "cl:cubo_energia_basico", IDS.cabo, IDS.gerador]);
    bau(dim, { x: a.x - 6, y: m + 1, z: a.z }, [{ item: "minecraft:cobblestone", quantidade: 64 }]);
    bau(dim, { x: a.x - 4, y: m + 1, z: a.z }, [{ item: "minecraft:raw_iron", quantidade: 64 }]);
    // Painéis solares (nordeste) ligados por cabos até a linha de máquinas.
    for (let x = a.x + 4; x <= a.x + 12; x++)
      for (let z = a.z - 12; z <= a.z - 4; z++) por(dim, { x, y: m, z }, (z - a.z) % 2 === 0 ? IDS.cabo : IDS.painelSolar);
    for (let z = a.z - 3; z < a.z; z++) por(dim, { x: a.x + 8, y: m, z }, IDS.cabo);
    for (let x = a.x + 4; x <= a.x + 12; x++) for (let z = a.z - 12; z < a.z; z++) {
      const b = dim.getBlock({ x, y: m, z });
      if (b?.typeId === IDS.cabo) atualizarCabo(b);
    }
    // Baús, bancada e fornalha (sudeste) e condensadores de água.
    for (let x = a.x + 2; x <= a.x + 7; x++) por(dim, { x, y: m, z: a.z + 4 }, x <= a.x + 4 ? "minecraft:chest" : x === a.x + 5 ? "minecraft:crafting_table" : "minecraft:barrel");
    por(dim, { x: a.x + 8, y: m, z: a.z + 4 }, "minecraft:lit_furnace", { "minecraft:cardinal_direction": "south" });
    for (let x = a.x + 9; x <= a.x + 12; x += 1) por(dim, { x, y: m, z: a.z + 9 }, "cl:condensador_agua", { "cl:cheio": true });
    // Abrigo de abeto (noroeste), aberto para o sul.
    const [hx0, hz0, hx1, hz1] = [a.x - 12, a.z - 12, a.x - 5, a.z - 6];
    encher(dim, { x: hx0, y: m, z: hz0 }, { x: hx1, y: m + 3, z: hz1 }, "minecraft:spruce_planks");
    encher(dim, { x: hx0 + 1, y: m, z: hz0 + 1 }, { x: hx1 - 1, y: m + 3, z: hz1 - 1 }, "minecraft:air");
    for (const [x, z] of [[hx0, hz0], [hx1, hz0], [hx0, hz1], [hx1, hz1]]) encher(dim, { x, y: m, z }, { x, y: m + 3, z }, "minecraft:stripped_spruce_log");
    encher(dim, { x: hx0 + 2, y: m + 1, z: hz1 }, { x: hx1 - 2, y: m + 2, z: hz1 }, "minecraft:glass");
    encher(dim, { x: hx0 - 1, y: m + 4, z: hz0 - 1 }, { x: hx1 + 1, y: m + 4, z: hz1 + 1 }, "minecraft:spruce_slab");
    encher(dim, { x: hx1, y: m, z: hz0 + 2 }, { x: hx1, y: m + 1, z: hz0 + 2 }, "minecraft:air"); // porta
    por(dim, { x: hx0 + 2, y: m + 2, z: hz0 + 1 }, "cl:lampada", { "cl:aceso": true });
    j.teleport({ x: a.x + 10.5, y: y + 16, z: a.z + 26.5 }, { dimension: dim, facingLocation: { x: a.x, y, z: a.z - 2 } });
    msg(j, "cl.vitrine.base");
  });
}

function cenaLua(j: Player): void {
  const dim = world.getDimension(LUA);
  const a = ancora(j);
  irPara(j, dim, a.x, a.z, (chaoLua) => {
    j.teleport({ x: a.x + 0.5, y: chaoLua + 1, z: a.z + 0.5 }, { dimension: dim });
    msg(j, "cl.vitrine.lua");
  });
}

// ---------- Bichos parados (cenas 5 a 8) ----------
// Cada bicho volta ao lugar a cada tick, de frente para a câmera (só a cabeça se mexe). Custo: um teleporte por bicho por
// tick, só enquanto a cena existe.
type Ator = { e: Entity; p: Vector3 };
let atores: Ator[] = [];
let segurando: number | undefined;
function limparAtores(): void {
  const velhos = atores;
  atores = [];
  for (const { e } of velhos) if (e.isValid) e.remove();
  if (segurando !== undefined) system.clearRun(segurando);
  segurando = undefined;
}
/** Põe os bichos ([id, dx, dz, evento]) em volta de (x, y, z), virados para o sul (+z). */
function porAtores(dim: Dimension, x: number, y: number, z: number, lista: ReadonlyArray<[string, number, number, string?]>): void {
  limparAtores();
  for (const [id, dx, dz, evento] of lista) {
    const p = { x: x + dx + 0.5, y, z: z + dz + 0.5 };
    try {
      const e = nascerDoAddon(dim, id, p, evento);
      e.addTag(DA_VITRINE);
      e.addEffect("fire_resistance", 20000000, { showParticles: false });
      if (id.startsWith("cl:creeper")) e.triggerEvent("cl:parar"); // senão explode quando a câmera chega perto
      e.teleport(p, { rotation: { x: 0, y: 0 } });
      atores.push({ e, p });
    } catch (erro) {
      console.warn(`[Pouso Forçado] vitrine: ${id}: ${erro}`);
    }
  }
  segurando = system.runInterval(() => {
    atores = atores.filter(({ e }) => e.isValid);
    for (const { e, p } of atores) {
      try {
        e.teleport(p, { rotation: { x: 0, y: 0 } });
      } catch {
        // chunk descarregando
      }
    }
    if (!atores.length) limparAtores();
  }, 1);
}
/** Bicho de cena que voltou de um mundo fechado ou de um chunk descarregado: sai (a cena põe outro). */
export function registrarVitrine(): void {
  world.afterEvents.entityLoad.subscribe(({ entity }) => {
    if (entity.hasTag(DA_VITRINE) && !atores.some(({ e }) => e.id === entity.id)) entity.remove();
  });
}

type Salao = { parede: string; piso: string; coluna: string; teto: string; luz: string };
/** Um salão aberto para o sul: fundo, dois lados, colunas e teto (o teto também protege do sol). */
function salao(dim: Dimension, x: number, y: number, z: number, m: Salao): void {
  chao(dim, y, x - 11, z - 8, x + 11, z + 11, "minecraft:smooth_sandstone");
  encher(dim, { x: x - 9, y, z: z - 6 }, { x: x + 9, y, z: z + 10 }, m.piso);
  encher(dim, { x: x - 9, y: y + 1, z: z - 6 }, { x: x + 9, y: y + 8, z: z - 6 }, m.parede);
  for (const dx of [-9, 9]) encher(dim, { x: x + dx, y: y + 1, z: z - 6 }, { x: x + dx, y: y + 8, z: z + 3 }, m.parede);
  encher(dim, { x: x - 9, y: y + 9, z: z - 6 }, { x: x + 9, y: y + 9, z: z + 3 }, m.teto);
  for (const dx of [-6, -3, 3, 6]) {
    encher(dim, { x: x + dx, y: y + 1, z: z - 5 }, { x: x + dx, y: y + 8, z: z - 5 }, m.coluna);
    por(dim, { x: x + dx, y: y + 9, z: z - 1 }, m.luz);
  }
  // Luz invisível na frente dos bichos, para o rosto não ficar no escuro.
  for (const dx of [-5, 0, 5]) por(dim, { x: x + dx, y: y + 6, z: z + 2 }, "minecraft:light_block_15");
}

function cenaFarao(j: Player): void {
  const dim = world.getDimension("minecraft:overworld");
  const a0 = ancora(j);
  const x = a0.x - 40, z = a0.z;
  irPara(j, dim, x, z, (topo) => {
    const y = alturaDaCena(5, topo);
    salao(dim, x, y, z, { parede: "minecraft:cut_sandstone", piso: "minecraft:smooth_sandstone", coluna: "minecraft:chiseled_sandstone", teto: "minecraft:sandstone", luz: "minecraft:glowstone" });
    porAtores(dim, x, y + 1, z, [["cl:farao", 0, -2], ["cl:mumia", -3, 0], ["cl:mumia", 3, 0], ["cl:golem_areia", -6, -1], ["cl:golem_areia", 6, -1]]);
    j.teleport({ x: x + 0.5, y: y + 1, z: z + 8.5 }, { dimension: dim, facingLocation: { x: x + 0.5, y: y + 3.2, z: z - 1.5 } });
    msg(j, "cl.vitrine.farao");
  }, 12);
}

function cenaChefeLua(j: Player): void {
  const dim = world.getDimension("minecraft:overworld");
  const a0 = ancora(j);
  const x = a0.x - 75, z = a0.z;
  irPara(j, dim, x, z, (topo) => {
    const y = alturaDaCena(6, topo);
    const tijolo = "cl:tijolo_lunar";
    salao(dim, x, y, z, { parede: tijolo, piso: tijolo, coluna: tijolo, teto: tijolo, luz: "minecraft:glowstone" });
    porAtores(dim, x, y + 1, z, [["cl:esqueleto_chefe", 0, -2], ["cl:esqueleto_evoluido", -4, 0], ["cl:esqueleto_evoluido", 4, 0]]);
    j.teleport({ x: x + 0.5, y: y + 1, z: z + 8.5 }, { dimension: dim, facingLocation: { x: x + 0.5, y: y + 3, z: z - 1.5 } });
    msg(j, "cl.vitrine.chefe_lua");
  }, 12);
}

function cenaMonstrosLua(j: Player): void {
  const dim = world.getDimension(LUA);
  const a = ancora(j);
  const x = a.x + 40, z = a.z;
  irPara(j, dim, x, z, (topo) => {
    const y = alturaDaCena(7, topo);
    // Um pedaço plano de Solo Lunar no terreno de verdade.
    encher(dim, { x: x - 11, y: y + 1, z: z - 5 }, { x: x + 11, y: y + 14, z: z + 11 }, "minecraft:air");
    encher(dim, { x: x - 11, y: y - 3, z: z - 5 }, { x: x + 11, y: y - 1, z: z + 11 }, "cl:terra_lunar");
    encher(dim, { x: x - 11, y, z: z - 5 }, { x: x + 11, y, z: z + 11 }, "cl:solo_lunar");
    porAtores(dim, x, y + 1, z, [
      ["cl:zumbi_evoluido", -7, 0], ["cl:creeper_evoluido", -4, 1], ["cl:enderman_evoluido", -1, -1],
      ["cl:aranha_evoluida", 2, 2], ["cl:bruxa_evoluida", 5, 1], ["cl:esqueleto_evoluido", 8, 0],
    ]);
    j.teleport({ x: x + 0.5, y: y + 1, z: z + 9.5 }, { dimension: dim, facingLocation: { x: x + 0.5, y: y + 2.4, z: z + 0.5 } });
    msg(j, "cl.vitrine.monstros_lua");
  }, 12);
}

function cenaCriaturas(j: Player): void {
  const dim = world.getDimension("minecraft:overworld");
  const a0 = ancora(j);
  const x = a0.x + 75, z = a0.z;
  irPara(j, dim, x, z, (topo) => {
    const y = alturaDaCena(8, topo);
    chao(dim, y, x - 9, z - 6, x + 9, z + 9);
    // Tenda listrada: os filhotes de esqueleto pegam fogo no sol.
    for (const [dx, dz] of [[-7, -4], [7, -4], [-7, 3], [7, 3]]) encher(dim, { x: x + dx, y: y + 1, z: z + dz }, { x: x + dx, y: y + 4, z: z + dz }, "minecraft:oak_fence");
    for (let dx = -7; dx <= 7; dx++) encher(dim, { x: x + dx, y: y + 5, z: z - 4 }, { x: x + dx, y: y + 5, z: z + 3 }, dx % 2 ? "minecraft:orange_wool" : "minecraft:white_wool");
    for (const dx of [-4, 0, 4]) por(dim, { x: x + dx, y: y + 4, z: z + 2 }, "minecraft:light_block_15");
    porAtores(dim, x, y + 1, z, [
      ["cl:slime_ceu", -5, -2, "spawn_large"], ["cl:slime_ender", 0, -2, "spawn_large"], ["cl:terracubo", 5, -2, "spawn_large"],
      ["cl:aldeao_lunar", -3, -2], ["cl:aldeao_lunar", 3, -2],
      ["cl:creeper_bebe", -4, 1], ["cl:esqueleto_bebe", -2, 1], ["cl:robit", 0, 1], ["cl:esqueleto_errante_bebe", 2, 1], ["cl:enderman_bebe", 4, 1],
    ]);
    j.teleport({ x: x + 0.5, y: y + 1, z: z + 6.5 }, { dimension: dim, facingLocation: { x: x + 0.5, y: y + 1.6, z: z + 0.5 } });
    msg(j, "cl.vitrine.criaturas");
  }, 10);
}

const FOTO = { contagem: 3, segundos: 15 } as const;
/** Esconde a interface por alguns segundos. A câmera livre fica no lugar dos olhos do jogador: assim a mão também some. */
function foto(j: Player): void {
  if (emFoto.has(j.id)) return;
  const { id } = j;
  emFoto.add(id);
  j.onScreenDisplay.setActionBar(" ");
  for (let s = FOTO.contagem; s >= 1; s--)
    system.runTimeout(() => {
      if (j.isValid) j.onScreenDisplay.setTitle(`§e${s}`, { fadeInDuration: 0, stayDuration: 14, fadeOutDuration: 2 });
    }, (FOTO.contagem - s) * 20);
  const inicio = FOTO.contagem * 20, fim = inicio + FOTO.segundos * 20;
  system.runTimeout(() => {
    if (!j.isValid) return;
    j.addEffect("invisibility", FOTO.segundos * 20, { showParticles: false });
    j.camera.setCamera("minecraft:free", { location: j.getHeadLocation(), rotation: j.getRotation() });
    j.onScreenDisplay.hideAllExcept([]);
  }, inicio);
  system.runTimeout(() => {
    emFoto.delete(id);
    if (!j.isValid) return;
    j.onScreenDisplay.resetHudElementsVisibility();
    j.camera.clear();
    j.removeEffect("invisibility");
    msg(j, "cl.vitrine.foto_fim");
  }, fim);
}

const FAZER = [cenaAviao, cenaMaquinas, cenaBase, cenaLua, cenaFarao, cenaChefeLua, cenaMonstrosLua, cenaCriaturas];

export function vitrine(j: Player, cena?: number): void {
  if (cena === 0) return foto(j);
  let n = cena;
  if (n === undefined) {
    const ultima = j.getDynamicProperty(PROP_CENA);
    n = typeof ultima === "number" ? (ultima % CENAS) + 1 : 1;
  }
  if (n < 1 || n > CENAS) return msg(j, "cl.vitrine.uso");
  j.setDynamicProperty(PROP_CENA, n);
  try {
    j.setGameMode(GameMode.Creative);
    if (world.getDifficulty() === Difficulty.Peaceful) world.setDifficulty(Difficulty.Easy); // no Pacífico os monstros somem
    world.setTimeOfDay(6000);
    world.getDimension("minecraft:overworld").setWeather(WeatherType.Clear, 24000 * 3);
  } catch {
    // segue sem isso
  }
  limparAtores();
  msg(j, "cl.vitrine.indo", String(n));
  FAZER[n - 1](j);
}
