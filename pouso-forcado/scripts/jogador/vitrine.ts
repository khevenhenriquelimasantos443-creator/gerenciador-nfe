import { BlockPermutation, BlockVolume, Dimension, GameMode, Player, Vector3, WeatherType, system, world } from "@minecraft/server";
import { IDS } from "../config.js";
import { superficiePronta } from "../galacticraft/lua.js";
import { LUA } from "../galacticraft/oxigenio.js";
import { atualizar as atualizarCabo } from "../maquinas/condutos.js";
import { chunkDaNave } from "../util/aleatorio.js";
import { criarBauCom } from "../util/inventario.js";
import { emFoto } from "./hud.js";

/*
 * 1.61.0: /cl:vitrine monta cenas prontas para os prints da página do mod (precisa de trapaças ligadas).
 *   /cl:vitrine      vai para a próxima cena
 *   /cl:vitrine 1..4 vai direto: 1 o avião caído, 2 máquinas funcionando, 3 uma base, 4 a Lua
 *   /cl:vitrine 0    modo foto (1.62.2): conta 3, 2, 1 e esconde os botões, a barra e a mão por 15 s
 * Deixa o dia claro, sem chuva, e o jogador no modo criativo (na Lua não falta oxigênio). As cenas 2 e 3 ficam
 * 100 blocos ao norte do avião, num chão de arenito que a própria cena abre.
 */
const CENAS = 4;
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

/** Leva o jogador para cima de (x, z) e espera o chão carregar; `pronto` recebe a altura do bloco mais alto. */
function irPara(j: Player, dim: Dimension, x: number, z: number, pronto: (chao: number) => void): void {
  const alto = { x: x + 0.5, y: 200, z: z + 0.5 };
  j.teleport(alto, { dimension: dim });
  let tentativas = 0;
  const id = system.runInterval(() => {
    if (!j.isValid) return system.clearRun(id);
    tentativas++;
    let topo;
    try {
      const ok = dim.id === LUA ? superficiePronta(dim, x, z) : dim.isChunkLoaded({ x, y: 0, z });
      topo = ok ? dim.getTopmostBlock({ x, z }) : undefined;
    } catch {
      topo = undefined;
    }
    if (!topo && tentativas < 120) {
      j.teleport(alto, { dimension: dim });
      return;
    }
    system.clearRun(id);
    pronto(topo ? topo.y : 64);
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
  const direcionais = new Set([IDS.gerador, "cl:fundidora_inducao", "cl:serraria", "cl:compressor_ar"]);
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
  irPara(j, dim, a.x, a.z, (y) => {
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
  irPara(j, dim, a.x, a.z, (y) => {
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
      "cl:fundidora_inducao", IDS.cabo, "cl:serraria", IDS.cabo, "cl:compressor_ar", IDS.cabo, "cl:celula_energia_basica", IDS.cabo,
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

const FAZER = [cenaAviao, cenaMaquinas, cenaBase, cenaLua];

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
    world.setTimeOfDay(6000);
    world.getDimension("minecraft:overworld").setWeather(WeatherType.Clear, 24000 * 3);
  } catch {
    // segue sem isso
  }
  msg(j, "cl.vitrine.indo", String(n));
  FAZER[n - 1](j);
}
