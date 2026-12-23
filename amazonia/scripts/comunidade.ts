import { BlockPermutation, Dimension, Player, Vector3, system, world } from "@minecraft/server";
import { PROPS } from "./config.js";
import { criarBau } from "./inventario.js";

/*
 * Fase 4: a comunidade ribeirinha. Uma por mundo, montada perto de onde o jogador chegou, na beira d'água mais próxima
 * (até 48 blocos): três casas de palafita ligadas por uma passarela, um trapiche entrando no rio, uma escada de
 * andaime de bambu e a casa de farinha no chão, com dois pescadores e uma farinheira.
 * Coordenadas locais: u anda para a água, v anda de lado.
 */
type Dir = { x: number; z: number };

const MOLES = new Set(["minecraft:air", "minecraft:water", "minecraft:flowing_water", "minecraft:short_grass", "minecraft:tall_grass", "minecraft:fern",
  "minecraft:large_fern", "minecraft:vine", "minecraft:jungle_leaves", "minecraft:oak_leaves", "minecraft:melon_stem", "minecraft:seagrass"]);

function topo(dim: Dimension, x: number, z: number): { y: number; agua: boolean } | undefined {
  try {
    const b = dim.getTopmostBlock({ x, z });
    if (!b) return undefined;
    return { y: b.y, agua: b.typeId === "minecraft:water" || b.typeId === "minecraft:flowing_water" };
  } catch {
    return undefined;
  }
}

/** Procura a beira d'água: o último ponto de terra antes da água, em 16 direções, até 48 blocos. */
function acharMargem(dim: Dimension, c: Vector3): { margem: Vector3; dir: Dir } | undefined {
  let melhor: { margem: Vector3; dir: Dir; d: number } | undefined;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2, ax = Math.cos(a), az = Math.sin(a);
    let ultimaTerra: Vector3 | undefined;
    for (let d = 4; d <= 48; d += 2) {
      const x = Math.round(c.x + ax * d), z = Math.round(c.z + az * d);
      const t = topo(dim, x, z);
      if (!t) break;
      if (t.agua) {
        if (ultimaTerra && (!melhor || d < melhor.d)) {
          const dir = Math.abs(ax) > Math.abs(az) ? { x: Math.sign(ax), z: 0 } : { x: 0, z: Math.sign(az) };
          melhor = { margem: ultimaTerra, dir, d };
        }
        break;
      }
      ultimaTerra = { x, y: t.y, z };
    }
  }
  return melhor && { margem: melhor.margem, dir: melhor.dir };
}

export function construirComunidade(j: Player): void {
  if (world.getDynamicProperty(PROPS.comunidade)) return;
  const dim = j.dimension;
  if (dim.id !== "minecraft:overworld") return;
  world.setDynamicProperty(PROPS.comunidade, "construindo");
  const achado = acharMargem(dim, j.location);
  let S: Vector3, dir: Dir;
  if (achado) ({ margem: S, dir } = achado);
  else {
    const r = (j.getRotation().y * Math.PI) / 180;
    const vx = -Math.sin(r), vz = Math.cos(r);
    dir = Math.abs(vx) > Math.abs(vz) ? { x: Math.sign(vx), z: 0 } : { x: 0, z: Math.sign(vz) };
    const x = Math.floor(j.location.x + dir.x * 16), z = Math.floor(j.location.z + dir.z * 16);
    S = { x, y: topo(dim, x, z)?.y ?? Math.floor(j.location.y), z };
  }
  const perp = { x: -dir.z, z: dir.x };
  const P = (u: number, v: number) => ({ x: S.x + dir.x * u + perp.x * v, z: S.z + dir.z * u + perp.z * v });
  const agua = topo(dim, P(3, 0).x, P(3, 0).z);
  const fy = Math.max(S.y, agua?.y ?? S.y) + 3; // piso das palafitas

  const por = (x: number, y: number, z: number, id: string, estados: Record<string, string | number | boolean> = {}) => {
    try {
      dim.getBlock({ x, y, z })?.setPermutation(BlockPermutation.resolve(id, estados));
    } catch {
      // fora do mundo carregado
    }
  };
  const porUV = (u: number, y: number, v: number, id: string, estados: Record<string, string | number | boolean> = {}) => {
    const p = P(u, v);
    por(p.x, y, p.z, id, estados);
  };
  /** Esteio: tronco do piso até o chão firme (no máximo 12 blocos). */
  const esteio = (u: number, v: number, de: number) => {
    const p = P(u, v);
    for (let y = de; y > de - 12; y--) {
      const b = dim.getBlock({ x: p.x, y, z: p.z });
      if (b && !MOLES.has(b.typeId)) break;
      por(p.x, y, p.z, "minecraft:stripped_jungle_log");
    }
  };

  // Passarela (u = -2, de v -13 a 13) e trapiche (v = 0, de u -2 a 12), no nível do piso, com esteios.
  for (let v = -13; v <= 13; v++) {
    porUV(-2, fy, v, "minecraft:jungle_planks");
    if (v % 3 === 0) esteio(-2, v, fy - 1);
  }
  for (let u = -1; u <= 12; u++) {
    porUV(u, fy, 0, "minecraft:jungle_planks");
    if (u % 3 === 0) {
      esteio(u, 0, fy - 1);
      porUV(u, fy + 1, -1, "minecraft:jungle_fence");
      porUV(u, fy + 1, 1, "minecraft:jungle_fence");
    }
  }
  porUV(12, fy + 2, -1, "minecraft:lantern");
  porUV(12, fy + 2, 1, "minecraft:lantern");
  porUV(12, fy + 1, -1, "minecraft:jungle_fence");
  porUV(12, fy + 1, 1, "minecraft:jungle_fence");
  // Escada de andaime de bambu do chão até a ponta da passarela.
  {
    const p = P(-2, -14);
    const chao = topo(dim, p.x, p.z)?.y ?? fy - 3;
    for (let y = chao + 1; y <= fy; y++) por(p.x, y, p.z, "minecraft:scaffolding");
  }
  // Casas de palafita.
  for (const cv of [-9, 0, 9]) {
    const cu = -6;
    for (let u = cu - 3; u <= cu + 3; u++) for (let v = cv - 3; v <= cv + 3; v++) for (let y = fy + 1; y <= fy + 6; y++) porUV(u, y, v, "minecraft:air");
    for (let u = cu - 2; u <= cu + 2; u++)
      for (let v = cv - 2; v <= cv + 2; v++) {
        porUV(u, fy, v, "minecraft:jungle_planks");
        const borda = Math.abs(u - cu) === 2 || Math.abs(v - cv) === 2;
        if (borda) for (let y = fy + 1; y <= fy + 3; y++) porUV(u, y, v, Math.abs(u - cu) === 2 && Math.abs(v - cv) === 2 ? "minecraft:stripped_jungle_log" : "minecraft:jungle_planks");
      }
    for (const [du, dv] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) esteio(cu + du, cv + dv, fy - 1);
    porUV(cu + 3, fy, cv, "minecraft:jungle_planks"); // degrau até a passarela
    porUV(cu + 2, fy + 1, cv, "minecraft:air"); // porta virada para a passarela
    porUV(cu + 2, fy + 2, cv, "minecraft:air");
    porUV(cu, fy + 2, cv - 2, "minecraft:glass_pane");
    porUV(cu, fy + 2, cv + 2, "minecraft:glass_pane");
    porUV(cu - 2, fy + 2, cv, "minecraft:glass_pane");
    // Telhado de palha (fardos de feno) em três degraus.
    for (let u = cu - 3; u <= cu + 3; u++) for (let v = cv - 3; v <= cv + 3; v++) porUV(u, fy + 4, v, "minecraft:hay_block");
    for (let u = cu - 2; u <= cu + 2; u++) for (let v = cv - 1; v <= cv + 1; v++) porUV(u, fy + 5, v, "minecraft:hay_block");
    for (let u = cu - 1; u <= cu + 1; u++) porUV(u, fy + 6, cv, "minecraft:hay_block");
    porUV(cu - 1, fy + 1, cv - 1, "minecraft:white_wool"); // rede de dormir (por enquanto, lã)
    porUV(cu - 1, fy + 1, cv + 1, "minecraft:barrel");
  }
  // Casa de farinha, no chão.
  {
    const cu = -14, cv = 0;
    const c = P(cu, cv);
    const g = topo(dim, c.x, c.z)?.y ?? S.y;
    for (let u = cu - 3; u <= cu + 3; u++) for (let v = cv - 3; v <= cv + 3; v++) for (let y = g + 1; y <= g + 5; y++) porUV(u, y, v, "minecraft:air");
    for (let u = cu - 2; u <= cu + 2; u++) for (let v = cv - 2; v <= cv + 2; v++) porUV(u, g, v, "minecraft:jungle_planks");
    for (const [du, dv] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) for (let y = g + 1; y <= g + 3; y++) porUV(cu + du, y, cv + dv, "minecraft:jungle_log");
    for (let u = cu - 3; u <= cu + 3; u++) for (let v = cv - 3; v <= cv + 3; v++) porUV(u, g + 4, v, "minecraft:hay_block");
    porUV(cu, g + 1, cv, "am:forno_farinha");
    porUV(cu, g + 1, cv - 1, "minecraft:barrel");
    const b = P(cu - 1, cv + 1);
    criarBau(dim, { x: b.x, y: g + 1, z: b.z }, [["am:mandioca", 16], ["minecraft:charcoal", 8], ["minecraft:bowl", 4]]);
    const f = P(cu + 1, cv);
    dim.spawnEntity("am:farinheira", { x: f.x + 0.5, y: g + 1, z: f.z + 0.5 });
  }
  for (const v of [-5, 5]) {
    const p = P(-2, v);
    dim.spawnEntity("am:pescador", { x: p.x + 0.5, y: fy + 1, z: p.z + 0.5 });
  }
  const centro = P(-2, 0);
  world.setDynamicProperty(PROPS.comunidade, `${centro.x},${fy},${centro.z}`);
  j.sendMessage({ translate: "am.comunidade.perto", with: [String(centro.x), String(centro.z)] });
}

/** "x, z" da comunidade, para o Diário. */
export function ondeComunidade(): string | undefined {
  const v = world.getDynamicProperty(PROPS.comunidade);
  if (typeof v !== "string" || !v.includes(",")) return undefined;
  const [x, , z] = v.split(",");
  return `${x}, ${z}`;
}

export function registrarComunidade(): void {
  // Mundos de antes da 0.4.0: quem já chegou ganha a comunidade perto de onde está.
  world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
    if (!initialSpawn || !player.getDynamicProperty(PROPS.chegou) || world.getDynamicProperty(PROPS.comunidade)) return;
    system.runTimeout(() => {
      if (!player.isValid) return;
      try {
        construirComunidade(player);
      } catch (e) {
        console.warn(`[Amazônia] comunidade: ${e}`);
      }
    }, 200);
  });
}
