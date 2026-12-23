import { BlockCustomComponent, BlockVolume, Dimension, Player, system, world } from "@minecraft/server";
import { ANHANGA, PROPS, RUINAS } from "./config.js";
import { mudarIra } from "./curupira.js";
import { descobrir } from "./historias.js";
import { dar, tirarUm } from "./inventario.js";
import { Lugar, registrarMontador, registrarVisita } from "./lugares.js";
import { progredir } from "./missoes.js";
import { darPanema } from "./sorte.js";
import { aosPoucos, chaoFirme, coluna, por } from "./terreno.js";

/*
 * Geoglifos: desenhos gigantes no chão (valas em círculo ou quadrado), como os do Acre; um terço deles tem um círculo de
 * pedras em pé, como o de Calçoene, no Amapá. Em área alagada vira uma ilha de terra, como os tesos da ilha de Marajó. No meio, um canteiro de terra preta com cacos e três urnas.
 * Urna: quem oferece uma fruta da mata recebe cacos e o muiraquitã; quem quebra leva só cacos e pega panema.
 */
const R = 13;
const MATO = ["minecraft:jungle_log", "minecraft:jungle_leaves", "minecraft:oak_log", "minecraft:oak_leaves", "minecraft:vine", "minecraft:cocoa", "minecraft:bamboo"];

function montarGeoglifo(dim: Dimension, l: Lugar, X: number, g: number, Z: number, fim: () => void): void {
  const tarefas: Array<() => void> = [];
  // 1) Tira as copas de cima, em pedaços, para o desenho aparecer.
  for (let dx = -R; dx <= R; dx += 9)
    for (let dz = -R; dz <= R; dz += 9)
      tarefas.push(() => {
        try {
          dim.fillBlocks(new BlockVolume({ x: X + dx, y: g + 13, z: Z + dz }, { x: X + Math.min(R, dx + 8), y: g + 42, z: Z + Math.min(R, dz + 8) }), "minecraft:air", { blockFilter: { includeTypes: MATO }, ignoreChunkBoundErrors: true });
        } catch {
          // parte fora do carregado
        }
      });
  // 2) Aplaina e cava, coluna por coluna.
  for (let dx = -R; dx <= R; dx++)
    for (let dz = -R; dz <= R; dz++) {
      const r = l.forma === 1 ? Math.max(Math.abs(dx), Math.abs(dz)) : Math.hypot(dx, dz);
      if (r > R + 0.3) continue;
      const x = X + dx, z = Z + dz;
      const entrada = Math.abs(dx) <= 1 && dz > 0; // caminho de terra por cima da vala
      const vala = !entrada && r >= 8.6 && r <= 11.2, talude = !entrada && r > 11.2;
      tarefas.push(() => {
        const base = Math.min(chaoFirme(dim, x, z) ?? g, g);
        coluna(dim, x, g + 1, g + 12, z, "minecraft:air");
        coluna(dim, x, base, g - 1, z, "minecraft:dirt");
        if (vala) {
          coluna(dim, x, g - 3, g - 2, z, Math.random() < 0.4 ? "minecraft:moss_block" : "minecraft:coarse_dirt");
          coluna(dim, x, g - 1, g, z, "minecraft:air");
        } else {
          por(dim, x, g, z, entrada ? "minecraft:grass_path" : "minecraft:grass_block");
          if (talude) por(dim, x, g + 1, z, "minecraft:grass_block");
          else if (!entrada && r > 4.5 && Math.random() < 0.12) por(dim, x, g + 1, z, "minecraft:short_grass");
        }
      });
    }
  // 3) O círculo de pedras, o canteiro e as urnas.
  tarefas.push(() => {
    if (l.forma === 2)
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2, x = X + Math.round(Math.cos(a) * 6.5), z = Z + Math.round(Math.sin(a) * 6.5);
        const h = 2 + Math.floor(Math.random() * 3);
        for (let i = 1; i <= h; i++) por(dim, x, g + i, z, Math.random() < 0.5 ? "minecraft:mossy_cobblestone" : "minecraft:andesite");
      }
    const urnas = new Set(["0,0", "2,-1", "-1,2"]);
    for (let dx = -3; dx <= 3; dx++)
      for (let dz = -3; dz <= 3; dz++) {
        if (Math.abs(dx) + Math.abs(dz) > 5) continue;
        por(dim, X + dx, g, Z + dz, "am:terra_preta", { "am:cacos": Math.random() < RUINAS.chanceCacos });
        if (urnas.has(`${dx},${dz}`)) por(dim, X + dx, g + 1, Z + dz, "am:urna");
        else if (Math.random() < 0.3) por(dim, X + dx, g + 1, Z + dz, "am:roca_mandioca", { "am:estagio": 3 });
      }
  });
  aosPoucos(tarefas, RUINAS.porTick, fim);
}

const oferecida = "am:oferecida";
export const urna: BlockCustomComponent = {
  onPlayerInteract({ block, player, dimension }) {
    if (!player) return;
    if (block.permutation.getState(oferecida as never)) return player.onScreenDisplay.setActionBar({ translate: "am.urna.paz" });
    if (!tirarUm(player, ANHANGA.frutas)) return player.sendMessage({ translate: "am.urna.dica" });
    block.setPermutation(block.permutation.withState(oferecida as never, true as never));
    dar(player, "am:caco", 2 + Math.floor(Math.random() * 3));
    // O primeiro muiraquitã é certo; os outros dependem da sorte.
    if (!player.getDynamicProperty(PROPS.muiraquita) || Math.random() < RUINAS.chanceMuiraquita) {
      player.setDynamicProperty(PROPS.muiraquita, true);
      dar(player, "am:muiraquita", 1);
      player.sendMessage({ translate: "am.urna.muiraquita" });
      descobrir(player, "icamiabas");
    } else player.sendMessage({ translate: "am.urna.aceitou" });
    player.playSound("random.orb", { pitch: 0.7 });
    for (let i = 0; i < 6; i++)
      try {
        dimension.spawnParticle("minecraft:villager_happy", { x: block.x + Math.random(), y: block.y + 0.8 + Math.random() * 0.6, z: block.z + Math.random() });
      } catch {
        // enfeite
      }
  },
};

export function registrarRuinas(): void {
  registrarMontador("geoglifo", montarGeoglifo);
  registrarVisita("geoglifo", (j: Player) => {
    j.onScreenDisplay.setTitle({ translate: "am.geoglifo.titulo" }, { subtitle: { translate: "am.geoglifo.sub" }, fadeInDuration: 5, stayDuration: 60, fadeOutDuration: 20 });
    j.sendMessage({ translate: "am.geoglifo.texto" });
    progredir(j, "evento", "geoglifo", 1);
  });
  world.afterEvents.playerBreakBlock.subscribe(({ player, brokenBlockPermutation }) => {
    if (brokenBlockPermutation.type.id !== "am:urna") return;
    system.run(() => {
      player.sendMessage({ translate: "am.urna.quebrou" });
      mudarIra(player, RUINAS.iraUrna);
      darPanema(player, true);
    });
  });
}
