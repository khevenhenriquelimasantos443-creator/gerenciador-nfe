import { BlockCustomComponent, Player, WeatherType, system, world } from "@minecraft/server";
import { ehNoite } from "./curupira.js";
import { gastarDaMao, naMao } from "./inventario.js";
import { progredir } from "./missoes.js";
import { ehMole, chaoEm, por, ehTronco } from "./terreno.js";

/*
 * Rede de dormir e tapiri (abrigo de palha).
 * Rede: à noite, sem monstro por perto, passa a noite e cura um pouco. De dia só marca o lugar de renascer.
 * Kit de Tapiri: toque no chão e o abrigo aparece pronto (4 esteios, teto de palha, rede e fogueira).
 */
export const rede: BlockCustomComponent = {
  onPlayerInteract({ block, player, dimension }) {
    if (!player || dimension.id !== "minecraft:overworld") return;
    player.setSpawnPoint({ dimension, x: block.x, y: block.y, z: block.z });
    if (!ehNoite()) return player.sendMessage({ translate: "am.rede.dia" });
    const perigo = dimension.getEntities({ location: block.location, maxDistance: 8, families: ["monster"] }).length
      + dimension.getEntities({ location: block.location, maxDistance: 8, families: ["predador"] }).length;
    if (perigo) return player.sendMessage({ translate: "am.rede.perigo" });
    if (dimension.getEntities({ type: "am:matinta_ave", location: block.location, maxDistance: 64 }).length) return player.sendMessage({ translate: "am.rede.matinta" });
    // Com mais gente no mundo, todos precisam estar perto de uma rede (senão a noite pularia para quem está explorando).
    if (dimension.getPlayers().some((o) => o.id !== player.id && Math.hypot(o.location.x - block.x, o.location.z - block.z) > 16))
      return player.sendMessage({ translate: "am.rede.outros" });
    for (const j of dimension.getPlayers()) j.camera.fade({ fadeTime: { fadeInTime: 1, holdTime: 1.5, fadeOutTime: 1.5 }, fadeColor: { red: 0, green: 0, blue: 0.03 } });
    system.runTimeout(() => {
      world.setAbsoluteTime((Math.floor(world.getAbsoluteTime() / 24000) + 1) * 24000);
      world.gameRules.doInsomnia = false; // o jogo não sabe que você dormiu na rede: sem isto viriam fantasmas
      dimension.setWeather(WeatherType.Clear, 6000);
      if (!player.isValid) return;
      const vida = player.getComponent("minecraft:health");
      vida?.setCurrentValue(Math.min(vida.effectiveMax, vida.currentValue + 6));
      player.sendMessage({ translate: "am.rede.dormiu" });
      progredir(player, "evento", "dormir", 1);
    }, 35);
  },
};

function montarTapiri(j: Player): void {
  const dim = j.dimension;
  const alvo = j.getBlockFromViewDirection({ maxDistance: 7 })?.block;
  if (!alvo) return j.sendMessage({ translate: "am.tapiri.longe" });
  // u: para longe do jogador; v: para o lado. Chão de 5 x 4.
  const o = j.getViewDirection();
  const dir = Math.abs(o.x) > Math.abs(o.z) ? { x: Math.sign(o.x) || 1, z: 0 } : { x: 0, z: Math.sign(o.z) || 1 };
  const P = (u: number, v: number) => ({ x: alvo.x + dir.x * u - dir.z * v, z: alvo.z + dir.z * u + dir.x * v });
  const y = chaoEm(dim, alvo.x, alvo.z)?.y ?? alvo.y;
  for (let u = 0; u <= 3; u++)
    for (let v = -2; v <= 2; v++) {
      const { x, z } = P(u, v);
      for (let dy = 1; dy <= 4; dy++) {
        const b = dim.getBlock({ x, y: y + dy, z });
        if (!b || !ehMole(b.typeId) || ehTronco(b.typeId)) return j.sendMessage({ translate: "am.tapiri.espaco" });
      }
    }
  gastarDaMao(j);
  for (let u = 0; u <= 3; u++)
    for (let v = -2; v <= 2; v++) {
      const { x, z } = P(u, v);
      for (let dy = 1; dy <= 3; dy++) por(dim, x, y + dy, z, "minecraft:air");
      const chao = dim.getBlock({ x, y, z });
      if (!chao || ehMole(chao.typeId) || chao.isLiquid) por(dim, x, y, z, "minecraft:dirt");
      por(dim, x, y + 3, z, "am:telha_palha"); // teto
      if (u === 3) por(dim, x, y + 2, z, "am:telha_palha"); // o fundo desce mais
      if ((u === 0 || u === 3) && Math.abs(v) === 2) for (let dy = 1; dy <= 2; dy++) por(dim, x, y + dy, z, "minecraft:stripped_jungle_log");
    }
  const r = P(2, 0), lado = dir.x !== 0 ? "north" : "east";
  por(dim, r.x, y + 1, r.z, "am:rede", { "minecraft:cardinal_direction": lado });
  const f = P(-1, 1), cf = chaoEm(dim, f.x, f.z);
  if (cf && !cf.agua) por(dim, f.x, cf.y + 1, f.z, "minecraft:campfire");
  j.playSound("dig.wood");
  j.sendMessage({ translate: "am.tapiri.pronto" });
  progredir(j, "evento", "tapiri", 1);
}

export function registrarAbrigo(): void {
  const ultimo = new Map<string, number>();
  const usar = (j: Player) => {
    if (naMao(j)?.typeId !== "am:kit_tapiri" || system.currentTick - (ultimo.get(j.id) ?? -99) < 10) return;
    ultimo.set(j.id, system.currentTick);
    montarTapiri(j);
  };
  world.afterEvents.itemUse.subscribe(({ source }) => void system.run(() => usar(source)));
  world.afterEvents.playerInteractWithBlock.subscribe(({ player }) => usar(player));
}
