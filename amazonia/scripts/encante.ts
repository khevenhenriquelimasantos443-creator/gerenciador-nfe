import { BlockVolume, Dimension, Entity, Player, Vector3, system, world } from "@minecraft/server";
import { ENCANTE, IPUPIARA, PROPS } from "./config.js";
import { dia } from "./clima.js";
import { descobrir } from "./historias.js";
import { criarBau, naMao } from "./inventario.js";
import { titulo } from "./lendas.js";
import { temObra } from "./lugares.js";
import { progredir } from "./missoes.js";
import { brilho } from "./rio.js";
import { aosPoucos, chaoEm, chaoFirme, coluna, por } from "./terreno.js";

/*
 * Encante (1.6.0): a cidade encantada no fundo do rio. É uma cúpula de vidro com o rio em volta, bem abaixo do leito, uma só
 * por mundo. Toque o Búzio do Encante num rio: na primeira vez a cúpula é feita ali embaixo, aos poucos; depois, qualquer rio
 * leva até ela. O redemoinho do lado sul da cúpula devolve o jogador para onde ele estava.
 *
 * Ipupiara, o guarda do Encante: o couro segura dois terços de todo golpe. A cada 8 s ele abre os braços por 1,75 s e abraça
 * quem estiver a menos de 4,5 blocos. Quem se afasta a tempo deixa ele cansado por 5 s: é a hora de bater. Volta em 3 dias.
 * Guardado no mundo: "x,y,z,estado" (y = o chão da cúpula; c = montando, p = pronto).
 */
const SUP = "minecraft:overworld";
type Lugar = { x: number; y: number; z: number; pronto: boolean };
export function encante(): Lugar | undefined {
  const v = world.getDynamicProperty(PROPS.encante);
  if (typeof v !== "string") return undefined;
  const [x, y, z, e] = v.split(",");
  return { x: Number(x), y: Number(y), z: Number(z), pronto: e === "p" };
}
const R = ENCANTE.raio;
const saida = (l: Lugar): Vector3 => ({ x: l.x + 0.5, y: l.y, z: l.z + R - 2 + 0.5 });
const chegada = (l: Lugar): Vector3 => ({ x: l.x + 0.5, y: l.y + 1, z: l.z + R - 5 + 0.5 });
export const noEncante = (j: Player, l = encante()): boolean => !!l && j.dimension.id === SUP && Math.hypot(j.location.x - l.x, j.location.z - l.z) <= R + 3 && j.location.y > l.y - 4 && j.location.y < l.y + R + 4;

// ---------------------------------------------------------------- a obra
const VIDRO = "minecraft:glass", PEDRA = "minecraft:prismarine", TIJOLO = "minecraft:prismarine_bricks", ESCURO = "minecraft:dark_prismarine", LUZ = "minecraft:sea_lantern", OURO = "minecraft:yellow_glazed_terracotta";
function montar(dim: Dimension, X: number, Y: number, Z: number, fim: () => void): void {
  const casca = R + 4; // vidro em R+1, água até R+3, pedra em R+4
  const altura = (r: number, d2: number): number => (d2 > r * r ? -1 : Math.floor(Math.sqrt(r * r - d2)));
  // Primeiro toda a pedra; só depois água, vidro e ar: assim a água nunca escorre para uma caverna ao lado.
  const tarefas: Array<() => void> = [], miolo: Array<() => void> = [];
  for (let dx = -casca; dx <= casca; dx++)
    for (let dz = -casca; dz <= casca; dz++) {
      const d2 = dx * dx + dz * dz, fora = altura(casca + 0.4, d2);
      if (fora < 0) continue;
      const agua = altura(R + 3.4, d2), vidro = altura(R + 1.4, d2), dentro = altura(R + 0.4, d2);
      const x = X + dx, z = Z + dz;
      tarefas.push(() => coluna(dim, x, Y - 2, Y + fora, z, PEDRA));
      miolo.push(() => {
        if (agua >= 0) coluna(dim, x, Y, Y + agua, z, "minecraft:water");
        if (vidro >= 0) coluna(dim, x, Y, Y + vidro, z, VIDRO);
        if (dentro < 0) return;
        por(dim, x, Y, z, d2 <= 4 ? ESCURO : d2 <= 36 && (dx === 0 || dz === 0 || Math.abs(dx) === Math.abs(dz)) ? TIJOLO : Math.round(Math.sqrt(d2)) === 7 ? OURO : "minecraft:sand");
        coluna(dim, x, Y + 1, Y + dentro, z, "minecraft:air");
        if (d2 > 100 && (dx * 7 + dz * 13) % 11 === 0) por(dim, x, Y, z, LUZ);
        if (agua > dentro && (dx * 5 + dz * 3) % 17 === 0) por(dim, x, Y + fora, z, LUZ); // luz do outro lado da água
      });
    }
  tarefas.push(...miolo);
  // Quatro torres nas diagonais, com luz em cima; os baús ficam dentro das duas do norte.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    tarefas.push(() => {
      const cx = X + sx * 7, cz = Z + sz * 6;
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          const canto = dx !== 0 && dz !== 0;
          if (canto) coluna(dim, cx + dx, Y + 1, Y + 3, cz + dz, TIJOLO);
          por(dim, cx + dx, Y + 4, cz + dz, canto ? ESCURO : OURO);
        }
      por(dim, cx, Y + 5, cz, LUZ);
    });
  tarefas.push(() => {
    // O redemoinho de volta: um poço de um bloco de água no chão, no lado sul.
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) por(dim, X + dx, Y, Z + R - 2 + dz, dx || dz ? ESCURO : "minecraft:water");
    criarBau(dim, { x: X - 7, y: Y + 1, z: Z - 6 }, [["minecraft:prismarine_crystals", 4], ["am:muiraquita", 1], ["minecraft:gold_ingot", 6], ["am:caco", 4]]);
    criarBau(dim, { x: X + 7, y: Y + 1, z: Z - 6 }, [["minecraft:prismarine_crystals", 3], ["minecraft:emerald", 8], ["minecraft:diamond", 2], ["am:escama_iara", 1]]);
  });
  aosPoucos(tarefas, ENCANTE.colunasPorTick, fim);
}

/** O chão da cúpula: a primeira altura sem nada construído, com folga até o fundo do rio. */
function altura(dim: Dimension, x: number, z: number): number | "raso" | "obra" {
  let raso = true;
  const fundo = Math.min(...[[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([dx, dz]) => chaoFirme(dim, x + dx, z + dz) ?? -64));
  for (const y of ENCANTE.alturas) {
    if (y + R + 4 > fundo - 4) continue;
    raso = false;
    if (!temObra(dim, x, y, z, R + 4)) return y;
  }
  return raso ? "raso" : "obra";
}

// ---------------------------------------------------------------- ir e voltar
const indo = new Set<string>();
function redemoinho(j: Player, n: number): void {
  const p = j.location;
  for (let a = 0; a < 8; a++) {
    const g = n * 0.5 + (a * Math.PI) / 4, r = 2.4 - (a % 4) * 0.5;
    brilho(j.dimension, "minecraft:water_splash_particle", { x: p.x + Math.cos(g) * r, y: p.y + 0.3, z: p.z + Math.sin(g) * r });
  }
}
function tocarBuzio(j: Player): void {
  if (indo.has(j.id)) return;
  const l0 = encante();
  if (noEncante(j, l0)) return j.onScreenDisplay.setActionBar({ translate: "am.encante.saida" });
  if (j.dimension.id !== SUP) return j.onScreenDisplay.setActionBar({ translate: "am.buzio.rio" });
  const x = Math.floor(j.location.x), z = Math.floor(j.location.z), dim = j.dimension;
  let bioma = "";
  try {
    bioma = dim.getBiome(j.location).id;
  } catch {
    // descarregou agora
  }
  const barco = !!j.getComponent("minecraft:riding");
  if (!(j.isInWater || (barco && chaoEm(dim, x, z)?.agua)) || !/jungle|river/.test(bioma)) return j.onScreenDisplay.setActionBar({ translate: "am.buzio.rio" });
  if (!l0?.pronto) {
    // Primeira vez, ou obra que parou no meio (o jogo fechou): faz ali embaixo, ou termina a que ficou.
    const onde = l0 ?? { x, z, y: altura(dim, x, z) };
    if (typeof onde.y === "string") return j.sendMessage({ translate: `am.buzio.${onde.y}` });
    const Y = onde.y;
    if (l0 && !dim.isChunkLoaded({ x: l0.x, y: 0, z: l0.z })) return j.sendMessage({ translate: "am.buzio.longe", with: [`${l0.x}, ${l0.z}`] });
    world.setDynamicProperty(PROPS.encante, `${onde.x},${Y},${onde.z},c`);
    montar(dim, onde.x, Y, onde.z, () => {
      // Se todos saíram de perto no meio da obra, ela fica como "montando" e o próximo toque ali termina.
      if (dim.isChunkLoaded({ x: onde.x, y: 0, z: onde.z })) world.setDynamicProperty(PROPS.encante, `${onde.x},${Y},${onde.z},p`);
    });
    j.sendMessage({ translate: "am.buzio.abrindo" });
  }
  indo.add(j.id);
  j.playSound("am.buzio");
  const inicio = system.currentTick;
  const id = system.runInterval(() => {
    const passou = system.currentTick - inicio;
    if (!j.isValid || passou > 1200) {
      system.clearRun(id);
      return void indo.delete(j.id);
    }
    redemoinho(j, passou);
    const l = encante();
    if (passou < ENCANTE.redemoinho || !l?.pronto) return;
    system.clearRun(id);
    indo.delete(j.id);
    j.getComponent("minecraft:riding")?.entityRidingOn.getComponent("minecraft:rideable")?.ejectRider(j);
    const p = j.location;
    j.setDynamicProperty(PROPS.encanteVolta, `${Math.floor(p.x)},${Math.ceil(p.y)},${Math.floor(p.z)}`);
    j.addEffect("resistance", 60, { amplifier: 4, showParticles: false });
    j.teleport(chegada(l), { dimension: dim, facingLocation: { x: l.x + 0.5, y: l.y + 2, z: l.z + 0.5 } });
    j.playSound("random.splash", { pitch: 0.6 });
    titulo(j, "encante");
    descobrir(j, "encante");
    progredir(j, "evento", "encante", 1);
  }, 4);
}
function voltar(j: Player): void {
  const v = j.getDynamicProperty(PROPS.encanteVolta);
  const [x, y, z] = typeof v === "string" ? v.split(",").map(Number) : [NaN, NaN, NaN];
  const p = Number.isFinite(x) ? { x: x + 0.5, y, z: z + 0.5 } : (j.getSpawnPoint() ?? world.getDefaultSpawnLocation());
  j.addEffect("water_breathing", 200, { amplifier: 0, showParticles: false });
  j.teleport({ x: p.x, y: p.y > 300 ? 100 : p.y, z: p.z }, { dimension: world.getDimension(SUP) });
  j.addEffect("slow_falling", 200, { amplifier: 0, showParticles: false });
  j.playSound("random.splash");
}

// ---------------------------------------------------------------- Ipupiara
type Fase = { nome: "solto" | "armando" | "cansado"; ate: number };
const fases = new Map<string, Fase>();
function chamar(j: Player, l: Lugar): void {
  if (Math.hypot(j.location.x - l.x, j.location.z - l.z) > 8) return;
  const dim = j.dimension;
  if (dim.getEntities({ type: "am:ipupiara", location: l, maxDistance: R + 8 }).length) return;
  const vencido = world.getDynamicProperty(PROPS.ipupiara);
  if (typeof vencido === "number" && dia() - vencido < IPUPIARA.volta) return;
  dim.spawnEntity("am:ipupiara", { x: l.x + 0.5, y: l.y + 1, z: l.z - 5.5 });
  j.playSound("am.ipupiara");
  titulo(j, "ipupiara");
}
function mudarFase(b: Entity, nome: Fase["nome"], ticks: number): void {
  fases.set(b.id, { nome, ate: system.currentTick + ticks });
  b.triggerEvent(nome === "armando" ? "am:armar" : nome === "cansado" ? "am:cansar" : "am:soltar");
}
function cuidar(b: Entity, l: Lugar): void {
  const perto = b.dimension.getPlayers({ location: b.location, maxDistance: 32 }).filter((j) => noEncante(j, l));
  if (!perto.length) {
    // Todos saíram (ou morreram): ele volta inteiro na próxima visita.
    fases.delete(b.id);
    return b.remove();
  }
  const f = fases.get(b.id);
  if (!f) return void fases.set(b.id, { nome: "solto", ate: system.currentTick + IPUPIARA.solto });
  const falta = f.ate - system.currentTick, p = b.location;
  if (f.nome === "armando")
    for (let a = 0; a < 10; a++) brilho(b.dimension, "minecraft:critical_hit_emitter", { x: p.x + Math.cos((a * Math.PI) / 5) * IPUPIARA.alcance, y: p.y + 0.2, z: p.z + Math.sin((a * Math.PI) / 5) * IPUPIARA.alcance });
  if (falta > 0) {
    if (f.nome !== "solto") for (const j of perto) j.onScreenDisplay.setActionBar({ translate: `am.ipupiara.${f.nome}` });
    return;
  }
  if (f.nome === "solto") {
    // Só abre os braços se alguém estiver por perto.
    if (!perto.some((j) => Math.hypot(j.location.x - p.x, j.location.z - p.z) < 7)) return;
    for (const j of perto) j.playSound("am.ipupiara", { volume: 0.7, pitch: 1.2 });
    return mudarFase(b, "armando", IPUPIARA.armando);
  }
  if (f.nome === "cansado") return mudarFase(b, "solto", IPUPIARA.solto);
  let pegou = false;
  for (const j of perto) {
    if (Math.hypot(j.location.x - p.x, j.location.z - p.z) > IPUPIARA.alcance || Math.abs(j.location.y - p.y) > 3) continue;
    pegou = true;
    j.applyDamage(IPUPIARA.abraco, { cause: "entityAttack" as never, damagingEntity: b });
    j.addEffect("slowness", 60, { amplifier: 2 });
    j.sendMessage({ translate: "am.ipupiara.abracou" });
  }
  mudarFase(b, pegou ? "solto" : "cansado", pegou ? IPUPIARA.solto : IPUPIARA.cansado);
}

export function registrarEncante(): void {
  const ultimo = new Map<string, number>();
  const usar = (j: Player) => {
    if (!j.isValid || naMao(j)?.typeId !== "am:buzio" || system.currentTick - (ultimo.get(j.id) ?? -1e9) < 10) return;
    ultimo.set(j.id, system.currentTick);
    tocarBuzio(j);
  };
  world.afterEvents.itemUse.subscribe(({ source }) => void system.run(() => usar(source)));
  world.afterEvents.playerInteractWithBlock.subscribe(({ player }) => usar(player));
  world.afterEvents.entityDie.subscribe(({ deadEntity: b, damageSource }) => {
    if (b.typeId !== "am:ipupiara") return;
    fases.delete(b.id);
    world.setDynamicProperty(PROPS.ipupiara, dia());
    const j = damageSource.damagingEntity;
    if (j instanceof Player) progredir(j, "evento", "ipupiara", 1);
  });
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: b }) => {
    if (b.typeId === "am:ipupiara" && j instanceof Player && fases.get(b.id)?.nome === "solto") j.onScreenDisplay.setActionBar({ translate: "am.ipupiara.couro" });
  });
  system.runInterval(() => {
    const l = encante();
    if (!l?.pronto) return;
    const dentro = world.getPlayers().filter((j) => noEncante(j, l));
    if (dentro.length || fases.size) for (const b of world.getDimension(SUP).getEntities({ type: "am:ipupiara", location: l, maxDistance: R + 8 })) cuidar(b, l);
    const s = saida(l);
    for (const j of dentro) {
      if (Math.hypot(j.location.x - s.x, j.location.z - s.z) < 0.9 && j.location.y < l.y + 0.9) voltar(j);
      else if (system.currentTick % 20 < 5) {
        brilho(j.dimension, "minecraft:water_splash_particle", { x: s.x, y: s.y + 1, z: s.z }, 4, 0.8);
        chamar(j, l);
      }
    }
  }, 5);
}
