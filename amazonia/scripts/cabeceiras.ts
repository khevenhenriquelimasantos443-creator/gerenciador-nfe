import { BlockCustomComponent, BlockPermutation, BlockVolume, Dimension, Entity, Player, system, world } from "@minecraft/server";
import { CABECEIRAS, PROPS } from "./config.js";
import { dar, gastarDaMao, naMao } from "./inventario.js";

/*
 * Fase 6: as Cabeceiras e o Mapinguari.
 * - Quando a missão "cabeceiras" vira a atual, o lugar do tepui (montanha de mesa) é sorteado a ~450 blocos da
 *   comunidade (ou do jogador). Fica no fim do Diário.
 * - O tepui só é construído quando alguém chega a 96 blocos (aos poucos: algumas colunas por tick, para não travar):
 *   paredes de arenito com faixas vermelhas e musgo, topo de grama, cachoeira, escada de bambu e o santuário com o altar.
 * - No altar, o Coração da Floresta chama o Mapinguari (chefe final). Ele ruge (deixa lento e tonto), chama onças na
 *   metade da vida e flecha não entra no couro dele. Vencido: Cocar do Guardião para quem estiver perto e o fim.
 */
const SUP = "minecraft:overworld";
type Tepui = { x: number; z: number; topo?: number; estado: "marcado" | "construindo" | "pronto" };

export function tepui(): Tepui | undefined {
  const v = world.getDynamicProperty(PROPS.tepui);
  if (typeof v !== "string") return undefined;
  try {
    return JSON.parse(v) as Tepui;
  } catch {
    return undefined;
  }
}
const gravar = (t: Tepui) => world.setDynamicProperty(PROPS.tepui, JSON.stringify(t));

/** Sorteia o lugar das Cabeceiras (uma vez por mundo). */
export function marcarTepui(j: Player): void {
  if (tepui()) return;
  let ox = j.location.x, oz = j.location.z;
  const c = world.getDynamicProperty(PROPS.comunidade);
  if (typeof c === "string" && c.includes(",")) [ox, , oz] = c.split(",").map(Number);
  const a = Math.random() * Math.PI * 2;
  gravar({ x: Math.round(ox + Math.cos(a) * CABECEIRAS.distancia), z: Math.round(oz + Math.sin(a) * CABECEIRAS.distancia), estado: "marcado" });
  j.sendMessage({ translate: "am.cabeceiras.marcado" });
}

export const ondeTepui = (): string | undefined => {
  const t = tepui();
  return t ? `${t.x}, ${t.z}` : undefined;
};

/** Para as missões: "base" = a 40 blocos do centro; "topo" = a 14 blocos e no alto. */
export function noLugar(j: Player, lugar: "base" | "topo"): boolean {
  const t = tepui();
  if (!t || j.dimension.id !== SUP) return false;
  const d = Math.hypot(j.location.x - t.x, j.location.z - t.z);
  if (lugar === "base") return d <= 40;
  return t.estado === "pronto" && t.topo !== undefined && d <= 14 && j.location.y >= t.topo - 1;
}

const SOLIDO_NAO = new Set(["minecraft:air", "minecraft:water", "minecraft:flowing_water", "minecraft:jungle_leaves", "minecraft:oak_leaves", "minecraft:vine",
  "minecraft:short_grass", "minecraft:tall_grass", "minecraft:fern", "minecraft:large_fern", "minecraft:bamboo", "minecraft:seagrass", "minecraft:kelp"]);

/** Chão firme em (x, z), descendo a partir do bloco mais alto (folhas e água não contam). */
function chao(dim: Dimension, x: number, z: number): number | undefined {
  try {
    const t = dim.getTopmostBlock({ x, z });
    if (!t) return undefined;
    for (let y = t.y; y > t.y - 48; y--) {
      const b = dim.getBlock({ x, y, z });
      if (b && !SOLIDO_NAO.has(b.typeId) && !b.typeId.includes("log")) return y;
    }
    return t.y;
  } catch {
    return undefined;
  }
}

function construir(dim: Dimension, t: Tepui): void {
  const g = chao(dim, t.x, t.z);
  if (g === undefined) return;
  t.estado = "construindo";
  const T = g + CABECEIRAS.altura;
  t.topo = T + 1;
  gravar(t);
  const R = CABECEIRAS.raio;
  const raio = (ang: number) => R + 3 * Math.sin(3 * ang) + 2 * Math.sin(5 * ang + 1);
  const fill = (x: number, y0: number, y1: number, z: number, id: string) => {
    if (y1 < y0) return;
    try {
      dim.fillBlocks(new BlockVolume({ x, y: y0, z }, { x, y: y1, z }), id);
    } catch {
      // fora do carregado
    }
  };
  const por = (x: number, y: number, z: number, id: string, estados: Record<string, string | number | boolean> = {}) => {
    try {
      dim.getBlock({ x, y, z })?.setPermutation(BlockPermutation.resolve(id, estados));
    } catch {
      // fora do carregado
    }
  };
  // A lista de colunas; cada tick faz algumas.
  const colunas: Array<() => void> = [];
  for (let dx = -R - 6; dx <= R + 6; dx++)
    for (let dz = -R - 6; dz <= R + 6; dz++) {
      const r = Math.hypot(dx, dz), lim = raio(Math.atan2(dz, dx));
      if (r > lim) continue;
      const x = t.x + dx, z = t.z + dz;
      colunas.push(() => {
        const base = (chao(dim, x, z) ?? g) - 2;
        const casca = r > lim - 3;
        // Limpa árvores no topo e acima.
        fill(x, T + 1, T + 12, z, "minecraft:air");
        if (casca) {
          fill(x, base, T - 1, z, "minecraft:sandstone");
          for (let y = base + 3; y < T; y += 6) fill(x, y, Math.min(T - 1, y + 1), z, "minecraft:red_sandstone");
          if (r > lim - 1 && Math.random() < 0.25) {
            const y = base + Math.floor(Math.random() * (T - base));
            fill(x, y, Math.min(T - 1, y + 2), z, "minecraft:mossy_cobblestone");
          }
        } else fill(x, T - 3, T - 1, z, "minecraft:sandstone");
        fill(x, T, T, z, "minecraft:grass_block");
        if (!casca && Math.random() < 0.04) por(x, T + 1, z, "minecraft:jungle_sapling");
        else if (Math.random() < 0.25) por(x, T + 1, z, "minecraft:short_grass");
      });
    }
  // Depois das colunas: santuário, cachoeira e escada.
  const final = () => {
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      fill(t.x + dx, T + 1, T + 6, t.z + dz, "minecraft:air");
      por(t.x + dx, T, t.z + dz, "minecraft:mossy_stone_bricks");
    }
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
      fill(t.x + dx, T + 1, T + 4, t.z + dz, "minecraft:mossy_stone_bricks");
      por(t.x + dx, T + 5, t.z + dz, "minecraft:soul_lantern");
    }
    por(t.x, T + 1, t.z, "am:altar");
    // Cachoeira: três fontes logo depois da borda, no lado leste; a água desce pela parede.
    const borda = Math.floor(raio(0)) + 1;
    for (let dz = -1; dz <= 1; dz++) {
      fill(t.x + borda - 2, T, T, t.z + dz, "minecraft:water");
      por(t.x + borda, T, t.z + dz, "minecraft:water");
    }
    // Escada de bambu (andaime) colada na parede oeste, do chão ao topo.
    const ox = t.x - Math.floor(raio(Math.PI)) - 2;
    const pe = (chao(dim, ox, t.z) ?? g) + 1;
    fill(ox, pe, T + 1, t.z, "minecraft:scaffolding");
    fill(ox + 1, T + 1, T + 1, t.z, "minecraft:air");
    fill(ox + 1, T, T, t.z, "minecraft:mossy_cobblestone"); // degrau entre a escada e a beira
    t.estado = "pronto";
    gravar(t);
    for (const j of dim.getPlayers({ location: { x: t.x, y: T, z: t.z }, maxDistance: 160 })) j.sendMessage({ translate: "am.cabeceiras.pronto" });
  };
  let i = 0;
  const id = system.runInterval(() => {
    const fim = Math.min(colunas.length, i + CABECEIRAS.colunasPorTick);
    for (; i < fim; i++) colunas[i]();
    if (i >= colunas.length) {
      system.clearRun(id);
      final();
    }
  }, 1);
}

// ---------------------------------------------------------------- altar e Mapinguari
export const altar: BlockCustomComponent = {
  onPlayerInteract({ block, player }) {
    if (!player) return;
    if (naMao(player)?.typeId !== "am:coracao_floresta") return player.sendMessage({ translate: "am.altar.dica" });
    if (block.dimension.getEntities({ type: "am:mapinguari", location: block.location, maxDistance: 96 }).length)
      return player.sendMessage({ translate: "am.altar.ja" });
    gastarDaMao(player);
    const p = { x: block.x + 0.5, y: block.y + 1, z: block.z + 6.5 };
    for (const j of block.dimension.getPlayers({ location: block.location, maxDistance: 64 }))
      j.onScreenDisplay.setTitle({ translate: "am.mapinguari.titulo" }, { subtitle: { translate: "am.mapinguari.sub" }, fadeInDuration: 5, stayDuration: 70, fadeOutDuration: 20 });
    try {
      block.dimension.spawnEntity("minecraft:lightning_bolt", p);
    } catch {
      // sem raio
    }
    system.runTimeout(() => {
      try {
        const m = block.dimension.spawnEntity("am:mapinguari", p);
        m.setDynamicProperty("am:chamou_oncas", false);
      } catch {
        // fora do carregado
      }
    }, 40);
  },
};

function furia(m: Entity): void {
  const jogadores = m.dimension.getPlayers({ location: m.location, maxDistance: 16 });
  if (jogadores.length && Math.random() < 0.3) {
    for (const j of jogadores) {
      j.addEffect("slowness", 80, { amplifier: 1 });
      j.addEffect("nausea", 100, { amplifier: 0 });
      j.playSound("mob.ravager.roar", { volume: 1.5, pitch: 0.6 });
    }
  }
  const vida = m.getComponent("minecraft:health");
  if (vida && vida.currentValue < vida.effectiveMax / 2 && !m.getDynamicProperty("am:chamou_oncas")) {
    m.setDynamicProperty("am:chamou_oncas", true);
    for (let k = 0; k < 2; k++)
      try {
        m.dimension.spawnEntity("am:onca", { x: m.location.x + (k ? 3 : -3), y: m.location.y, z: m.location.z });
      } catch {
        // sem lugar
      }
    for (const j of jogadores) j.sendMessage({ translate: "am.mapinguari.oncas" });
  }
}

export function registrarCabeceiras(): void {
  world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
    if (deadEntity.typeId !== "am:mapinguari") return;
    world.setDynamicProperty(PROPS.mapinguariVencido, true);
    for (const j of deadEntity.dimension.getPlayers({ location: deadEntity.location, maxDistance: 64 })) {
      dar(j, "am:cocar_guardiao", 1);
      j.onScreenDisplay.setTitle({ translate: "am.fim.titulo" }, { subtitle: { translate: "am.fim.sub" }, fadeInDuration: 10, stayDuration: 120, fadeOutDuration: 30 });
      j.playSound("ui.toast.challenge_complete");
      j.sendMessage({ translate: "am.fim.texto" });
    }
  });
  // A cada 5 s: constrói o tepui quando alguém chega perto; o Mapinguari ruge.
  system.runInterval(() => {
    const t = tepui();
    const dim = world.getDimension(SUP);
    if (t && t.estado === "marcado" && dim.getPlayers({ location: { x: t.x, y: 64, z: t.z }, maxDistance: 96 }).length) {
      try {
        if (dim.isChunkLoaded({ x: t.x, y: 0, z: t.z })) construir(dim, t);
      } catch (e) {
        console.warn(`[Amazônia] tepui: ${e}`);
      }
    }
    for (const m of dim.getEntities({ type: "am:mapinguari" })) furia(m);
    // Cocar do Guardião: 2 corações a mais enquanto estiver no inventário.
    for (const j of world.getPlayers()) {
      const inv = j.getComponent("minecraft:inventory")?.container;
      if (!inv) continue;
      for (let i = 0; i < inv.size; i++)
        if (inv.getItem(i)?.typeId === "am:cocar_guardiao") {
          j.addEffect("health_boost", 140, { amplifier: 0, showParticles: false });
          break;
        }
    }
  }, 100);
}
