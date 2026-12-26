import { BlockCustomComponent, Dimension, Entity, ItemStack, Player, Vector3, system, world } from "@minecraft/server";
import { MATAPI, RIO } from "./config.js";
import { chuvosa } from "./clima.js";
import { ehNoite, mudarIra, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { dar, gastarDaMao, naMao, tirarUm } from "./inventario.js";
import { aguaPerto, podeVir } from "./lendas.js";
import { atual, progredir } from "./missoes.js";
import { avisarBotas, deBotas, gastarBotas } from "./seringal.js";
import { fatorSorte } from "./sorte.js";
import { chaoEm, ehAgua, livreEm } from "./terreno.js";

/*
 * Pacote 6 (1.6.0): os bichos do rio e a tarrafa.
 * - Tarrafa: toque olhando para a água. Pega os peixes que estiverem embaixo e, uma vez por ponto do rio, mais alguns.
 * - Peixe-boi: ganhou planta, deixa você respirar debaixo d'água por 3 minutos.
 * - Tartaruga-da-amazônia: à noite (mais na seca), ela deixa um ninho na beira do rio. Quando os ovos abrem, toque para
 *   pegar os filhotes e solte cada um na água: a mata agradece.
 * - Arraia: fica no fundo e ferroa quem pisa. Agachado (arrastando o pé), ela se afasta. O ferrão envenena 4 dardos.
 */
const DESCANSO = "am:descanso";
const agora = () => world.getAbsoluteTime();
export function brilho(dim: Dimension, id: string, p: Vector3, n = 1, espalha = 0): void {
  for (let i = 0; i < n; i++)
    try {
      dim.spawnParticle(id, { x: p.x + (Math.random() - 0.5) * espalha, y: p.y + Math.random() * 0.4, z: p.z + (Math.random() - 0.5) * espalha });
    } catch {
      // fora do carregado
    }
}
/** A água para onde o jogador olha, até `d` blocos. */
export function aguaNaMira(j: Player, d: number): Vector3 | undefined {
  try {
    const b = j.getBlockFromViewDirection({ maxDistance: d, includeLiquidBlocks: true, includePassableBlocks: true })?.block;
    if (b && (ehAgua(b.typeId) || b.isWaterlogged)) return b.center();
  } catch {
    // fora do carregado
  }
  return j.isInWater ? { x: j.location.x, y: j.location.y + 0.5, z: j.location.z } : undefined;
}

// ---------------------------------------------------------------- tarrafa
const PESCADO: Readonly<Record<string, string>> = {
  "am:piranha": "am:piranha", "am:tambaqui": "am:tambaqui", "am:pirarucu": "am:pirarucu",
  "minecraft:cod": "minecraft:cod", "minecraft:salmon": "minecraft:salmon", "minecraft:tropicalfish": "minecraft:tropical_fish", "minecraft:pufferfish": "minecraft:pufferfish",
};
const pescado = new Map<string, number>(); // "x,z" do ponto -> tick em que foi pescado
function sortear(): string {
  let r = Math.random();
  for (const [item, chance] of MATAPI.saque) if ((r -= chance) < 0) return item;
  return "am:camarao";
}
function gastarTarrafa(j: Player): void {
  const c = j.getComponent("minecraft:inventory")?.container, s = c?.getItem(j.selectedSlotIndex), d = s?.getComponent("minecraft:durability");
  if (!c || !s || !d || s.typeId !== "am:tarrafa") return;
  if (d.damage + 1 >= d.maxDurability) {
    c.setItem(j.selectedSlotIndex, undefined);
    j.playSound("random.break");
    return;
  }
  d.damage += 1;
  c.setItem(j.selectedSlotIndex, s);
}
function jogarTarrafa(j: Player): void {
  const p = aguaNaMira(j, RIO.alcanceTarrafa);
  if (!p) return j.onScreenDisplay.setActionBar({ translate: "am.tarrafa.agua" });
  const dim = j.dimension;
  gastarTarrafa(j);
  j.playSound("random.bow", { pitch: 0.6 });
  // A rede abre num círculo na água e fecha um segundo depois.
  for (let a = 0; a < 12; a++) brilho(dim, "minecraft:water_splash_particle", { x: p.x + Math.cos((a * Math.PI) / 6) * 2, y: p.y + 0.5, z: p.z + Math.sin((a * Math.PI) / 6) * 2 }, 2, 0.4);
  system.runTimeout(() => {
    if (!j.isValid) return;
    const pegou: string[] = [];
    for (const e of dim.getEntities({ location: p, maxDistance: RIO.raioTarrafa })) {
      const item = PESCADO[e.typeId];
      if (!item || pegou.length >= 3) continue;
      e.remove();
      pegou.push(item);
    }
    const ponto = `${Math.floor(p.x / 8)},${Math.floor(p.z / 8)}`, gasto = system.currentTick - (pescado.get(ponto) ?? -1e9) < RIO.descansoPonto;
    if (!gasto) {
      if (pescado.size > 200) pescado.clear();
      pescado.set(ponto, system.currentTick);
      const n = Math.max(1, Math.round((1 + Math.floor(Math.random() * 3)) * fatorSorte(j)));
      for (let i = 0; i < n; i++) pegou.push(sortear());
      if (Math.random() < RIO.chanceAchado) pegou.push(RIO.achados[Math.floor(Math.random() * RIO.achados.length)]);
    }
    j.playSound("random.splash");
    if (!pegou.length) return j.onScreenDisplay.setActionBar({ translate: "am.tarrafa.gasto" });
    for (const item of pegou) dar(j, item, 1);
    j.onScreenDisplay.setActionBar({ translate: "am.tarrafa.pegou", with: [String(pegou.length)] });
    progredir(j, "evento", "tarrafa", 1);
  }, 20);
}

// ---------------------------------------------------------------- peixe-boi
function peixeBoi(j: Player, e: Entity): void {
  if (((e.getDynamicProperty(DESCANSO) as number | undefined) ?? 0) > agora()) return j.sendMessage({ translate: "am.peixe_boi.cheio" });
  if (!tirarUm(j, RIO.plantas)) return j.sendMessage({ translate: "am.peixe_boi.dica" });
  e.setDynamicProperty(DESCANSO, agora() + RIO.descansoPeixeBoi);
  j.addEffect("water_breathing", RIO.folego * 20, { amplifier: 0 });
  j.addEffect("regeneration", 200, { amplifier: 0 });
  brilho(e.dimension, "minecraft:heart_particle", { x: e.location.x, y: e.location.y + 1, z: e.location.z }, 3, 1);
  j.playSound("mob.dolphin.eat", { pitch: 0.6 });
  mudarIra(j, -RIO.calma);
  j.sendMessage({ translate: "am.peixe_boi.comeu" });
  progredir(j, "evento", "peixe_boi", 1);
}

// ---------------------------------------------------------------- tartaruga
const PRAIA = /^minecraft:(sand|red_sand|gravel|clay|mud|dirt|coarse_dirt|grass_block|podzol)$/;
/** Um ponto seco com a água logo ao lado, a 10–22 blocos. */
function beira(j: Player): Vector3 | undefined {
  const a = aguaPerto(j);
  if (!a) return undefined;
  const x0 = Math.floor(a.x), z0 = Math.floor(a.z);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    for (let d = 1; d <= 8; d++) {
      const x = x0 + dx * d, z = z0 + dz * d, c = chaoEm(j.dimension, x, z);
      if (!c) break;
      if (c.agua) continue;
      if (PRAIA.test(c.id) && Math.abs(c.y - a.y) < 3 && livreEm(j.dimension, x, c.y + 1, z)) return { x, y: c.y + 1, z };
      break;
    }
  return undefined;
}
function desovar(j: Player): void {
  if (!ehNoite() || !naSelva(j) || Math.random() > vez(j, "tartaruga", RIO.chanceNinho * (chuvosa() ? 0.5 : 1))) return;
  const p = beira(j);
  if (!p || !podeVir("ninho", j, atual(j)?.id === "tartaruga" ? RIO.intervaloNinho / 6 : RIO.intervaloNinho)) return;
  j.dimension.getBlock(p)?.setType("am:ninho_tartaruga");
  if (!j.dimension.getEntities({ type: "am:tartaruga", location: j.location, maxDistance: 40 }).length) j.dimension.spawnEntity("am:tartaruga", { x: p.x + 0.5, y: p.y + 0.2, z: p.z + 0.5 });
  j.playSound("mob.turtle.ambient", { pitch: 0.7 });
  j.sendMessage({ translate: "am.ninho.veio", with: [`${p.x}, ${p.z}`] });
}
const aberto = (b: { permutation: { getState(n: never): unknown } }): boolean => b.permutation.getState("am:aberto" as never) === true;
export const ninho: BlockCustomComponent = {
  onTick({ block }) {
    if (block.typeId === "am:ninho_tartaruga" && !aberto(block) && Math.random() < RIO.chanceAbrir) block.setPermutation(block.permutation.withState("am:aberto" as never, true as never));
  },
  onPlayerInteract({ block, player: j }) {
    if (!j || block.typeId !== "am:ninho_tartaruga") return;
    if (!aberto(block)) return j.sendMessage({ translate: "am.ninho.espere" });
    block.setType("minecraft:air");
    dar(j, "am:filhote_tartaruga", RIO.filhotes);
    j.playSound("mob.turtle_baby.born");
    j.sendMessage({ translate: "am.ninho.abriu" });
  },
};
function soltarFilhote(j: Player): void {
  const p = aguaNaMira(j, 6);
  if (!p) return j.onScreenDisplay.setActionBar({ translate: "am.filhote.agua" });
  gastarDaMao(j);
  const t = j.dimension.spawnEntity("am:tartaruga", p);
  t.triggerEvent("am:filhote");
  brilho(j.dimension, "minecraft:villager_happy", p, 4, 1);
  j.playSound("random.splash", { pitch: 1.6 });
  mudarIra(j, -RIO.calmaFilhote);
  j.onScreenDisplay.setActionBar({ translate: "am.filhote.solto" });
  progredir(j, "evento", "tartaruga", 1);
}

// ---------------------------------------------------------------- arraia
const ferroada = new Map<string, number>(); // jogador -> tick da última
function pisarNaArraia(j: Player): void {
  if (!j.isInWater || system.currentTick - (ferroada.get(j.id) ?? -1e9) < 60) return;
  const a = j.dimension.getEntities({ type: "am:arraia", location: j.location, maxDistance: 1.6 })[0];
  if (!a) return;
  ferroada.set(j.id, system.currentTick);
  if (deBotas(j)) {
    gastarBotas(j);
    return avisarBotas(j);
  }
  if (j.isSneaking) {
    const dx = a.location.x - j.location.x, dz = a.location.z - j.location.z, d = Math.hypot(dx, dz) || 1;
    a.applyImpulse({ x: (dx / d) * 0.5, y: 0.05, z: (dz / d) * 0.5 });
    return j.onScreenDisplay.setActionBar({ translate: "am.arraia.fugiu" });
  }
  j.applyDamage(3, { cause: "entityAttack" as never, damagingEntity: a });
  j.addEffect("poison", 100, { amplifier: 0 });
  j.addEffect("slowness", 100, { amplifier: 1 });
  j.sendMessage({ translate: "am.arraia.ferrou" });
}

// ----------------------------------------------------------------
export function registrarRio(): void {
  world.afterEvents.dataDrivenEntityTrigger.subscribe(
    ({ entity: e }) => {
      if (!e.isValid || e.typeId !== "am:peixe_boi") return;
      const j = e.dimension.getPlayers({ location: e.location, maxDistance: 8, closest: 1 })[0];
      if (j) peixeBoi(j, e);
    },
    { eventTypes: ["am:toque"] },
  );
  // O toque pode chegar por dois eventos: vale só o primeiro.
  const ultimo = new Map<string, number>();
  const usar = (j: Player) => {
    const id = j.isValid ? naMao(j)?.typeId : undefined, espera = id === "am:tarrafa" ? RIO.esperaTarrafa : 6;
    if ((id !== "am:tarrafa" && id !== "am:filhote_tartaruga") || system.currentTick - (ultimo.get(j.id) ?? -1e9) < espera) return;
    ultimo.set(j.id, system.currentTick);
    if (id === "am:tarrafa") jogarTarrafa(j);
    else soltarFilhote(j);
  };
  world.afterEvents.itemUse.subscribe(({ source }) => void system.run(() => usar(source)));
  world.afterEvents.playerInteractWithBlock.subscribe(({ player }) => usar(player));
  world.afterEvents.playerBreakBlock.subscribe(({ player: j, brokenBlockPermutation: b }) => {
    if (b.type.id !== "am:ninho_tartaruga") return;
    mudarIra(j, RIO.iraNinho);
    j.sendMessage({ translate: "am.ninho.quebrou" });
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) pisarNaArraia(j);
  }, 10);
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (j.dimension.id === "minecraft:overworld") desovar(j);
  }, 600);
}
