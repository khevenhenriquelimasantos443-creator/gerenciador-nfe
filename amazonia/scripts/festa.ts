import { Dimension, Vector3, system, world } from "@minecraft/server";
import { FESTA, PROPS } from "./config.js";
import { dia, diasParaFesta } from "./clima.js";
import { ehNoite } from "./curupira.js";
import { dar } from "./inventario.js";
import { progredir } from "./missoes.js";
import { por } from "./terreno.js";

/*
 * Festa junina na comunidade: a cada 5 dias, à noite, com gente por perto. Acende a fogueira no terreiro, pendura as
 * bandeirinhas, chama os ribeirinhos para a roda, toca música e dá comida. O moço de branco sempre aparece.
 * De manhã a decoração sai (a lista do que foi posto fica guardada no mundo, para tirar mesmo se o jogo fechar no meio).
 */
const SUP = "minecraft:overworld";
const lerXYZ = (prop: string): Vector3 | undefined => {
  const v = world.getDynamicProperty(prop);
  if (typeof v !== "string" || !v.includes(",")) return undefined;
  const [x, y, z] = v.split(",").map(Number);
  return { x, y, z };
};
type Posto = [number, number, number, string];
const postos = (): Posto[] => {
  try {
    return JSON.parse((world.getDynamicProperty(PROPS.festaBlocos) as string | undefined) ?? "[]") as Posto[];
  } catch {
    return [];
  }
};

let festaDoDia = -1;

function decorar(dim: Dimension, t: Vector3): void {
  const lista: Posto[] = [];
  const pendurar = (x: number, y: number, z: number, id: string, estados: Record<string, string> = {}) => {
    if (!dim.getBlock({ x, y, z })?.isAir) return; // nunca troca o que já existe
    por(dim, x, y, z, id, estados);
    lista.push([x, y, z, id]);
  };
  // Fogueira: toras cruzadas com o fogo em cima, no meio do terreiro.
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pendurar(t.x + dx, t.y + 1, t.z + dz, "minecraft:jungle_log");
  pendurar(t.x, t.y + 1, t.z, "minecraft:campfire");
  // Bandeirinhas: em volta do terreiro, entre os quatro postes (4 blocos do centro).
  for (let i = -3; i <= 3; i++) {
    pendurar(t.x + i, t.y + 3, t.z - 4, "am:bandeirinhas", { "minecraft:cardinal_direction": "north" });
    pendurar(t.x + i, t.y + 3, t.z + 4, "am:bandeirinhas", { "minecraft:cardinal_direction": "north" });
    pendurar(t.x - 4, t.y + 3, t.z + i, "am:bandeirinhas", { "minecraft:cardinal_direction": "east" });
    pendurar(t.x + 4, t.y + 3, t.z + i, "am:bandeirinhas", { "minecraft:cardinal_direction": "east" });
  }
  world.setDynamicProperty(PROPS.festaBlocos, JSON.stringify(lista));
}

function limpar(dim: Dimension): void {
  const lista = postos();
  if (!lista.length) return;
  const resta = lista.filter(([x, y, z, id]) => {
    try {
      const b = dim.getBlock({ x, y, z });
      if (!b) return true; // longe: tira quando alguém voltar
      if (b.typeId === id) b.setType("minecraft:air");
      return false;
    } catch {
      return true;
    }
  });
  world.setDynamicProperty(PROPS.festaBlocos, resta.length ? JSON.stringify(resta) : undefined);
}

export function registrarFesta(): void {
  system.runInterval(() => {
    const dim = world.getDimension(SUP);
    if (!ehNoite() || diasParaFesta() !== 0) return limpar(dim);
    const t = lerXYZ(PROPS.terreiro) ?? lerXYZ(PROPS.comunidade);
    if (!t) return;
    const gente = dim.getPlayers({ location: t, maxDistance: FESTA.alcance });
    if (!gente.length || !dim.getBlock(t)) return;
    if (festaDoDia !== dia()) {
      festaDoDia = dia();
      const jaTinha = postos().length > 0;
      if (world.getDynamicProperty(PROPS.terreiro) && !jaTinha) decorar(dim, t);
      if (!dim.getEntities({ type: "am:boto_encantado", location: t, maxDistance: 96 }).length)
        dim.spawnEntity("am:boto_encantado", { x: t.x + 2.5, y: t.y + 1, z: t.z + 2.5 });
      if (!jaTinha)
        for (const j of gente) {
          j.onScreenDisplay.setTitle({ translate: "am.lenda.festa" }, { subtitle: { translate: "am.lenda.festa.sub" }, fadeInDuration: 5, stayDuration: 70, fadeOutDuration: 20 });
          dar(j, "am:bolo_macaxeira", 2);
          dar(j, "am:pe_de_moleque", 3);
          j.sendMessage({ translate: "am.festa.comida" });
          progredir(j, "evento", "festa", 1);
        }
    }
    // Roda em volta da fogueira: quem mora ali chega mais perto; e a música, para quem está no terreiro.
    let k = 0;
    for (const r of dim.getEntities({ families: ["ribeirinho"], location: t, maxDistance: 48 })) {
      const a = (k++ / 3) * Math.PI * 2 + system.currentTick / 400;
      if (Math.hypot(r.location.x - t.x, r.location.z - t.z) > 6)
        r.tryTeleport({ x: t.x + 0.5 + Math.cos(a) * 2.8, y: t.y + 1, z: t.z + 0.5 + Math.sin(a) * 2.8 }, { facingLocation: { x: t.x, y: t.y + 1, z: t.z }, checkForBlocks: true });
    }
    for (const j of dim.getPlayers({ location: t, maxDistance: 40 })) j.playSound("am.festa", { volume: 0.7, location: { x: t.x, y: t.y + 1, z: t.z } });
  }, 320); // a música tem 16 s
}
