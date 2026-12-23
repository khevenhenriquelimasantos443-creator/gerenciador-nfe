import { Block, Dimension, Direction, Player, Vector3, system, world } from "@minecraft/server";
import { COPA, LUGARES } from "./config.js";
import { criarBau, gastarDaMao, naMao } from "./inventario.js";
import { Lugar, registrarMontador, registrarVisita } from "./lugares.js";
import { progredir } from "./missoes.js";
import { aosPoucos, chaoAbaixo, coluna, ehAgua, ehMole, por } from "./terreno.js";

/*
 * Copa das árvores.
 * - Aldeia da copa: três casas abertas em volta de troncos gigantes, 15 blocos acima do chão, ligadas por pontes. Sobe-se pela
 *   escada do tronco central (lado sul).
 * - Kit de Ponte: de pé na beirada, olhe para o outro lado e toque: a ponte vai até o primeiro bloco firme da mesma altura.
 * - Kit de Casa na Árvore: toque no tronco de uma árvore alta e a casa aparece em volta dele, com escada.
 */
const LAJE = "minecraft:jungle_slab", CERCA = "minecraft:jungle_fence", TELHA = "am:telha_palha", TRONCO = "minecraft:jungle_log";
const laje = (dim: Dimension, x: number, y: number, z: number) => por(dim, x, y, z, LAJE, { "minecraft:vertical_half": "top" });
const chance = <T>(lista: ReadonlyArray<readonly [T, number]>): T[] => lista.filter(([, c]) => Math.random() < c).map(([v]) => v);

function montarAldeia(dim: Dimension, _l: Lugar, X: number, g: number, Z: number, fim: () => void): void {
  const D = g + LUGARES.alturaCopa;
  const casas: Array<[number, number]> = [[X - 8, Z + 7], [X + 8, Z + 7], [X - 8, Z - 9]]; // canto do tronco 2x2
  const tarefas: Array<() => void> = [];
  const [cx, cz] = casas[0];
  for (const [ax, az] of casas) {
    // Copa por cima, piso, vão livre e telhado: uma fileira por tarefa.
    for (let dx = -4; dx <= 5; dx++)
      tarefas.push(() => {
        for (let dz = -4; dz <= 5; dz++) {
          const x = ax + dx, z = az + dz, dentro = dx >= -3 && dx <= 4 && dz >= -3 && dz <= 4;
          if (Math.hypot(dx - 0.5, dz - 0.5) <= 5.2)
            for (let y = D + 7; y <= D + 9; y++)
              if ((y < D + 9 || Math.hypot(dx - 0.5, dz - 0.5) <= 3.4) && dim.getBlock({ x, y, z })?.isAir) por(dim, x, y, z, "minecraft:jungle_leaves", { persistent_bit: true });
          if (!dentro) continue;
          coluna(dim, x, D + 1, D + 4, z, "minecraft:air");
          laje(dim, x, D, z);
          por(dim, x, D + 5, z, TELHA);
          if (dx >= -1 && dx <= 2 && dz >= -1 && dz <= 2) por(dim, x, D + 6, z, TELHA);
          const bx = dx === -3 || dx === 4, bz = dz === -3 || dz === 4;
          if (bx && bz) coluna(dim, x, D + 1, D + 4, z, CERCA);
          else if (bx || bz) por(dim, x, D + 1, z, CERCA);
        }
      });
    // Tronco 2x2, do chão firme até a copa.
    tarefas.push(() => {
      const cantos = [[0, 0], [1, 0], [0, 1], [1, 1]];
      const raiz = Math.min(g - 1, ...cantos.map(([dx, dz]) => chaoAbaixo(dim, ax + dx, D - 1, az + dz) ?? g));
      for (const [dx, dz] of cantos) coluna(dim, ax + dx, raiz, D + 8, az + dz, TRONCO);
      por(dim, ax - 2, D + 4, az - 2, "minecraft:lantern", { hanging: true });
      por(dim, ax + 3, D + 4, az + 3, "minecraft:lantern", { hanging: true });
    });
  }
  // Pontes: a central liga as outras duas (uma para o leste, outra para o norte).
  const ponte = (x: number, z: number, aoLongoDeX: boolean) => {
    for (const v of [-1, 0, 1]) {
      const px = aoLongoDeX ? x : x + v, pz = aoLongoDeX ? z + v : z;
      coluna(dim, px, D + 1, D + 3, pz, "minecraft:air");
      laje(dim, px, D, pz);
      if (v) por(dim, px, D + 1, pz, CERCA);
    }
  };
  tarefas.push(() => {
    for (let x = cx + 5; x < casas[1][0] - 3; x++) ponte(x, cz, true);
    for (let z = cz - 4; z > casas[2][1] + 4; z--) ponte(cx, z, false);
    for (const [x, z] of [[cx + 4, cz], [casas[1][0] - 3, cz], [cx, cz - 3], [cx, casas[2][1] + 4]]) por(dim, x, D + 1, z, "minecraft:air");
  });
  // Escada no lado sul do tronco central, com um respiro no pé dela; móveis e baús.
  tarefas.push(() => {
    const x = cx, z = cz + 2;
    let pe = chaoAbaixo(dim, x, D - 1, z) ?? g; // na água, a escada começa logo abaixo da superfície
    while (ehAgua(dim.getBlock({ x, y: pe + 2, z })?.typeId)) pe++;
    if (ehAgua(dim.getBlock({ x, y: pe + 1, z })?.typeId)) {
      // Trapiche na altura da água, para quem chega de barco ou a nado.
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = 0; dz <= 2; dz++) {
          coluna(dim, x + dx, pe + 2, pe + 4, z + dz, "minecraft:air");
          laje(dim, x + dx, pe + 1, z + dz);
        }
      por(dim, x + 1, pe + 2, z, "minecraft:lantern");
    } else {
      for (let dx = -1; dx <= 1; dx++) for (let dz = 0; dz <= 2; dz++) coluna(dim, x + dx, Math.max(pe, chaoAbaixo(dim, x + dx, D - 1, z + dz) ?? pe) + 1, pe + 3, z + dz, "minecraft:air");
      por(dim, x + 1, (chaoAbaixo(dim, x + 1, D - 1, z) ?? pe) + 1, z, "minecraft:lantern");
    }
    for (let y = pe + 1; y <= D + 1; y++) por(dim, x, y, z, "minecraft:ladder", { facing_direction: 3 });
    por(dim, cx - 2, D + 1, cz - 1, "am:rede", { "minecraft:cardinal_direction": "east" });
    por(dim, casas[2][0] - 2, D + 1, casas[2][1], "am:rede", { "minecraft:cardinal_direction": "east" });
    por(dim, casas[2][0] + 3, D + 1, casas[2][1] - 2, "am:vaso_marajoara");
    por(dim, casas[1][0] + 3, D + 1, casas[1][1] + 3, "am:vaso_marajoara");
    criarBau(dim, { x: casas[1][0] + 3, y: D + 1, z: casas[1][1] - 2 }, [["am:kit_ponte", 2], ["am:caco", 3], ...chance<[string, number]>(COPA.bau1)]);
    criarBau(dim, { x: casas[2][0] + 3, y: D + 1, z: casas[2][1] + 1 }, [["am:farinha", 8], ["am:cuia_agua", 2], ...chance<[string, number]>(COPA.bau2)]);
    for (const [bicho, i] of [["am:arara", 0], ["am:arara", 1], ["am:macaco", 2]] as const)
      try {
        dim.spawnEntity(bicho, { x: casas[i][0] - 1.5, y: D + 1, z: casas[i][1] + 2.5 });
      } catch {
        // sem lugar
      }
  });
  aosPoucos(tarefas, 1, fim);
}

// ---------------------------------------------------------------- kits
const aviso = (j: Player, chave: string) => j.onScreenDisplay.setActionBar({ translate: chave });
const cede = (b: Block | undefined): boolean => !!b && (ehMole(b.typeId) || ehAgua(b.typeId)) && !/_log|_wood/.test(b.typeId);

function montarPonte(j: Player): void {
  const dim = j.dimension, o = j.getViewDirection();
  const dir = Math.abs(o.x) > Math.abs(o.z) ? { x: Math.sign(o.x) || 1, z: 0 } : { x: 0, z: Math.sign(o.z) || 1 };
  const x0 = Math.floor(j.location.x), z0 = Math.floor(j.location.z), y = Math.floor(j.location.y - 0.1);
  if (!j.isOnGround) return aviso(j, "am.ponte.chao");
  const em = (u: number, v: number, dy: number): Vector3 => ({ x: x0 + dir.x * u - dir.z * v, y: y + dy, z: z0 + dir.z * u + dir.x * v });
  let de = 0, ate = 0;
  for (let u = 1; u <= COPA.ponteMax + 3; u++) {
    const b = dim.getBlock(em(u, 0, 0));
    if (!b) return aviso(j, "am.ponte.longe");
    if (cede(b)) {
      if (!de) de = u;
    } else if (de) {
      ate = u - 1;
      break;
    } else if (u >= 4) return aviso(j, "am.ponte.vao");
  }
  if (!de) return aviso(j, "am.ponte.vao");
  if (!ate || ate - de + 1 > COPA.ponteMax) return aviso(j, "am.ponte.longe");
  gastarDaMao(j);
  for (let u = de; u <= ate; u++)
    for (const v of [-1, 0, 1]) {
      for (let dy = 1; dy <= 3; dy++) {
        const p = em(u, v, dy), b = dim.getBlock(p);
        if (b && !b.isAir && cede(b)) por(dim, p.x, p.y, p.z, "minecraft:air");
      }
      const p = em(u, v, 0);
      if (!cede(dim.getBlock(p))) continue;
      laje(dim, p.x, p.y, p.z);
      if (v && dim.getBlock(em(u, v, 1))?.isAir) por(dim, p.x, p.y + 1, p.z, CERCA);
    }
  // Abre a cerca que estiver na passagem, dos dois lados.
  for (const u of [...Array(de).keys(), ate + 1, ate + 2]) {
    const p = em(u, 0, 1);
    if (dim.getBlock(p)?.typeId.endsWith("_fence")) por(dim, p.x, p.y, p.z, "minecraft:air");
  }
  j.playSound("dig.wood");
  j.sendMessage({ translate: "am.ponte.pronta" });
  progredir(j, "evento", "ponte", 1);
}

const LADO: Readonly<Record<string, readonly [number, number, number]>> = { [Direction.North]: [0, -1, 2], [Direction.South]: [0, 1, 3], [Direction.West]: [-1, 0, 4], [Direction.East]: [1, 0, 5] };
function montarCasa(j: Player): void {
  const dim = j.dimension, alvo = j.getBlockFromViewDirection({ maxDistance: 7 });
  const t = alvo?.block;
  if (!t || !t.typeId.endsWith("_log")) return aviso(j, "am.casa.tronco");
  const lado = LADO[alvo.face];
  if (!lado) return aviso(j, "am.casa.lado");
  const [lx, lz, vira] = lado, ex = t.x + lx, ez = t.z + lz;
  const log = (y: number) => dim.getBlock({ x: t.x, y, z: t.z })?.typeId.endsWith("_log") === true;
  let topo = t.y;
  while (topo < t.y + 40 && log(topo + 1)) topo++;
  const pe = (chaoAbaixo(dim, ex, t.y, ez) ?? t.y - 1) + 1;
  const D = Math.min(topo - 1, pe + COPA.casaAltura);
  if (D - pe < COPA.casaMinimo) return aviso(j, "am.casa.baixa");
  // A escada precisa de tronco atrás e de caminho livre.
  for (let y = pe; y <= D + 1; y++) if (!cede(dim.getBlock({ x: ex, y, z: ez }))) return aviso(j, "am.casa.espaco");
  // Nada construído no lugar da casa.
  for (let dx = -3; dx <= 3; dx++)
    for (let dz = -3; dz <= 3; dz++)
      for (let dy = 0; dy <= 4; dy++) {
        const b = dim.getBlock({ x: t.x + dx, y: D + dy, z: t.z + dz });
        if (!b || (!cede(b) && !/_log|_wood/.test(b.typeId))) return aviso(j, "am.casa.espaco");
      }
  gastarDaMao(j);
  const livre = (x: number, y: number, z: number) => cede(dim.getBlock({ x, y, z }));
  for (let dx = -3; dx <= 3; dx++)
    for (let dz = -3; dz <= 3; dz++) {
      const x = t.x + dx, z = t.z + dz, bx = Math.abs(dx) === 3, bz = Math.abs(dz) === 3;
      for (let dy = 1; dy <= 3; dy++) if (livre(x, D + dy, z)) por(dim, x, D + dy, z, bx && bz ? CERCA : "minecraft:air");
      if (livre(x, D, z)) laje(dim, x, D, z);
      if (livre(x, D + 4, z)) por(dim, x, D + 4, z, TELHA);
      if (bx !== bz && livre(x, D + 1, z)) por(dim, x, D + 1, z, CERCA);
    }
  for (let y = pe; y <= D + 1; y++) por(dim, ex, y, ez, "minecraft:ladder", { facing_direction: vira });
  if (livre(t.x + 2, D + 3, t.z + 2)) por(dim, t.x + 2, D + 3, t.z + 2, "minecraft:lantern", { hanging: true });
  j.playSound("dig.wood");
  j.sendMessage({ translate: "am.casa.pronta" });
  progredir(j, "evento", "casa_arvore", 1);
}

export function registrarCopa(): void {
  registrarMontador("copa", montarAldeia);
  registrarVisita("copa", (j) => {
    j.onScreenDisplay.setTitle({ translate: "am.copa.titulo" }, { subtitle: { translate: "am.copa.sub" }, fadeInDuration: 5, stayDuration: 60, fadeOutDuration: 20 });
    progredir(j, "evento", "copa", 1);
  });
  // O toque pode chegar por dois eventos: vale só o primeiro.
  const ultimo = new Map<string, number>();
  const usar = (j: Player) => {
    const kit = naMao(j)?.typeId;
    if ((kit !== "am:kit_ponte" && kit !== "am:kit_casa_arvore") || system.currentTick - (ultimo.get(j.id) ?? -99) < 10) return;
    ultimo.set(j.id, system.currentTick);
    if (kit === "am:kit_ponte") montarPonte(j);
    else montarCasa(j);
  };
  world.afterEvents.itemUse.subscribe(({ source }) => void system.run(() => usar(source)));
  world.afterEvents.playerInteractWithBlock.subscribe(({ player }) => usar(player));
}
