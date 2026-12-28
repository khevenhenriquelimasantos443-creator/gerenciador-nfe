import { BlockVolume, Dimension, EntityInitializationCause, GameMode, Player, Vector3, system, world } from "@minecraft/server";
import { CAPSULA, PROPS } from "../config.js";
import { registrarAcao } from "../missoes/progresso.js";
import { criarBauCom } from "../util/inventario.js";
import { intervalo } from "../util/perfil.js";
import { nascerDoAddon } from "../util/nascer.js";

/*
 * Cápsulas de carga: pedaços da nave que ainda estavam em órbita.
 * - 1.59.0: uma a cada CAPSULA.intervaloDias dias (de CAPSULA.primeiroDia em diante), numa hora sorteada do dia
 *   (pode ser de noite), cai perto de um jogador: aviso na tela, rastro de fogo descendo e impacto (explosão que não
 *   quebra blocos). A hora marcada fica em PROPS.capsulaProxima (dia × 24000 + hora); dormir ou /time não a perde.
 * - A cápsula é uma gaiola pequena de ardósia e barras de ferro com um barril de saque
 *   (CAPSULA.saque) e um casal de animais (vaca, ovelha, galinha, porco ou coelho) do lado.
 *   Os animais não nascem sozinhos neste planeta: a cápsula é o jeito de começar um rebanho.
 * - Chegar perto conta como "encontrada" (missões), uma vez para cada jogador (1.64.0: antes só o primeiro a chegar
 *   ganhava). As últimas 10 e quem já achou cada uma ficam em PROPS.capsulas.
 * - Só cai onde a gaiola inteira cabe no ar (1.64.0): nunca em cima de baú, máquina ou parede de quem joga.
 * - Para testar: /scriptevent cl:capsula (com trapaças) derruba uma perto de você.
 * Custo: uma checagem a cada 10 s; a queda roda por ~3 s.
 */
type Capsula = { x: number; y: number; z: number; q?: string[] }; // q = jogadores que já acharam

function lerCapsulas(): Capsula[] {
  const v = world.getDynamicProperty(PROPS.capsulas);
  try {
    return typeof v === "string" ? (JSON.parse(v) as Capsula[]) : [];
  } catch {
    return [];
  }
}

function salvarCapsulas(lista: Capsula[]): void {
  world.setDynamicProperty(PROPS.capsulas, JSON.stringify(lista.slice(-10)));
}

function sortear<T>(lista: ReadonlyArray<T>): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

/** A gaiola 3 × 3 × 4 e os dois animais do lado sul cabem no ar, com chão firme embaixo de tudo? */
function cabeCapsula(dimensao: Dimension, p: Vector3): boolean {
  try {
    if (dimensao.containsBlock(new BlockVolume({ x: p.x - 1, y: p.y, z: p.z - 1 }, { x: p.x + 1, y: p.y + 3, z: p.z + 2 }), { excludeTypes: ["minecraft:air"] })) return false;
    return !dimensao.containsBlock(new BlockVolume({ x: p.x - 1, y: p.y - 1, z: p.z - 1 }, { x: p.x + 1, y: p.y - 1, z: p.z + 2 }), { includeTypes: ["minecraft:air", "minecraft:water", "minecraft:lava"] });
  } catch {
    return false; // uma ponta caiu num chunk ainda não carregado
  }
}

/** Acha um ponto no chão, carregado, entre as distâncias da config. */
function acharPouso(jogador: Player): Vector3 | undefined {
  const dimensao = jogador.dimension;
  for (let tentativa = 0; tentativa < 24; tentativa++) {
    const angulo = Math.random() * Math.PI * 2;
    const d = CAPSULA.distanciaMin + Math.random() * (CAPSULA.distanciaMax - CAPSULA.distanciaMin);
    const x = Math.floor(jogador.location.x + Math.cos(angulo) * d);
    const z = Math.floor(jogador.location.z + Math.sin(angulo) * d);
    if (!dimensao.isChunkLoaded({ x, y: jogador.location.y, z })) continue;
    const topo = dimensao.getTopmostBlock({ x, z });
    if (!topo || topo.isLiquid) continue;
    const p = { x, y: topo.y + 1, z };
    if (cabeCapsula(dimensao, p)) return p;
  }
  return undefined;
}

function particula(dimensao: Dimension, id: string, local: Vector3): void {
  try {
    dimensao.spawnParticle(id, local);
  } catch {
    // partícula é só enfeite
  }
}

/** Monta a gaiola: base 3×3 de ardósia, barras de ferro em volta (sul aberto), barril no meio, teto. */
function montar(dimensao: Dimension, p: Vector3): void {
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      dimensao.getBlock({ x: p.x + dx, y: p.y, z: p.z + dz })?.setType("minecraft:polished_deepslate");
      dimensao.getBlock({ x: p.x + dx, y: p.y + 3, z: p.z + dz })?.setType("minecraft:polished_deepslate_slab");
      if (dx === 0 && dz === 0) continue;
      const aberto = dz === 1 && dx === 0; // entrada pelo sul
      for (let dy = 1; dy <= 2; dy++) {
        dimensao.getBlock({ x: p.x + dx, y: p.y + dy, z: p.z + dz })?.setType(aberto ? "minecraft:air" : "minecraft:iron_bars");
      }
    }
  }
  dimensao.getBlock({ x: p.x, y: p.y + 2, z: p.z })?.setType("minecraft:lantern");
  const saque = CAPSULA.saque
    .filter((l) => Math.random() < l.chance)
    .map((l) => ({ item: l.item, quantidade: l.min + Math.floor(Math.random() * (l.max - l.min + 1)) }));
  criarBauCom(dimensao, { x: p.x, y: p.y + 1, z: p.z }, saque, "minecraft:barrel");

  // Um casal de animais saindo pela abertura.
  const animal = sortear(CAPSULA.animais);
  for (let i = 0; i < 2; i++) nascerDoAddon(dimensao, animal, { x: p.x + 0.5 + (i - 0.5), y: p.y + 1, z: p.z + 2.5 });
}

/** Derruba uma perto do jogador. `aoCair` só é chamado com a cápsula já montada no chão. */
export function derrubarCapsula(jogador: Player, aoCair?: () => void): boolean {
  const pouso = acharPouso(jogador);
  if (!pouso) return false;
  const dimensao = jogador.dimension;
  for (const j of world.getPlayers()) {
    j.onScreenDisplay.setTitle(
      { translate: "cl.capsula.titulo" },
      {
        subtitle: { translate: "cl.capsula.subtitulo" },
        fadeInDuration: 10,
        stayDuration: 80,
        fadeOutDuration: 20,
      },
    );
    j.playSound("random.fuse");
  }
  // Rastro de fogo descendo do céu em ~3 s; depois o impacto.
  const altura = 60;
  let passo = 0;
  const id = intervalo("cápsulas", () => {
    const y = pouso.y + altura - passo * 3;
    particula(dimensao, "minecraft:large_explosion", { x: pouso.x + 0.5, y, z: pouso.z + 0.5 });
    particula(dimensao, "minecraft:campfire_smoke_particle", { x: pouso.x + 0.5, y: y + 2, z: pouso.z + 0.5 });
    particula(dimensao, "minecraft:basic_flame_particle", { x: pouso.x + 0.5, y: y + 1, z: pouso.z + 0.5 });
    passo++;
    if (y > pouso.y + 2) return;
    system.clearRun(id);
    try {
      dimensao.createExplosion({ x: pouso.x + 0.5, y: pouso.y + 1, z: pouso.z + 0.5 }, 2, { breaksBlocks: false, causesFire: false });
      particula(dimensao, "minecraft:huge_explosion_emitter", pouso);
      montar(dimensao, pouso);
      salvarCapsulas([...lerCapsulas(), pouso]);
      aoCair?.();
    } catch (erro) {
      console.warn(`[Pouso Forçado] cápsula: ${erro}`);
    }
  }, 3);
  return true;
}

function procurarEncontradas(): void {
  const lista = lerCapsulas();
  if (lista.length === 0) return;
  let mudou = false;
  for (const j of world.getPlayers()) {
    if (j.dimension.id !== "minecraft:overworld") continue;
    for (const c of lista) {
      if (c.q?.includes(j.id) || Math.hypot(j.location.x - c.x, j.location.y - c.y, j.location.z - c.z) > CAPSULA.achouRaio) continue;
      (c.q ??= []).push(j.id);
      mudou = true;
      j.sendMessage({ rawtext: [{ text: "§6[Diário de Bordo]§r " }, { translate: "cl.capsula.encontrada" }] });
      registrarAcao(j, "capsula");
    }
  }
  if (mudou) salvarCapsulas(lista);
}

export function registrarCapsulas(): void {
  intervalo("cápsulas", () => {
    procurarEncontradas();
    const dia = world.getDay();
    const agora = dia * 24000 + world.getTimeOfDay();
    let prox = world.getDynamicProperty(PROPS.capsulaProxima);
    if (typeof prox !== "number") {
      // Mundo novo ou de antes da 1.59.0: 10 dias depois da última (ou no primeiro dia), numa hora sorteada.
      const ultima = world.getDynamicProperty(PROPS.capsulaDia);
      const alvo = typeof ultima === "number" ? ultima + CAPSULA.intervaloDias : CAPSULA.primeiroDia;
      prox = Math.max(agora, alvo * 24000 + Math.floor(Math.random() * 24000));
      world.setDynamicProperty(PROPS.capsulaProxima, prox);
    }
    if (agora < prox) return;
    const jogadores = world
      .getPlayers({ excludeGameModes: [GameMode.Spectator] })
      .filter((j) => j.dimension.id === "minecraft:overworld");
    if (jogadores.length === 0) return;
    // 1.64.0: a próxima só é marcada com esta no chão. Fechar o mundo durante a queda perdia a cápsula por 10 dias.
    derrubarCapsula(sortear(jogadores), () => {
      world.setDynamicProperty(PROPS.capsulaDia, dia);
      world.setDynamicProperty(PROPS.capsulaProxima, (dia + CAPSULA.intervaloDias) * 24000 + Math.floor(Math.random() * 24000));
    });
  }, 200);

  system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity }) => {
    if (id !== "cl:capsula" || !(sourceEntity instanceof Player)) return;
    if (!derrubarCapsula(sourceEntity)) sourceEntity.sendMessage("§c[Pouso Forçado] Sem lugar carregado para a cápsula cair.");
  });

  // Filhotes contam para a missão do rebanho (jogador a até 10 blocos).
  world.afterEvents.entitySpawn.subscribe(({ entity, cause }) => {
    if (cause !== EntityInitializationCause.Born) return;
    try {
      const perto = entity.dimension.getPlayers({ location: entity.location, maxDistance: 10 });
      for (const j of perto) registrarAcao(j, "procriar");
    } catch {
      // entidade já sumiu
    }
  });
}
