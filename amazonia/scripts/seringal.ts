import { Block, BlockCustomComponent, Dimension, Direction, EquipmentSlot, ItemStack, Player, system, world } from "@minecraft/server";
import { IRA, PROPS, SERINGA } from "./config.js";
import { temFogo } from "./agua.js";
import { estaChovendo } from "./clima.js";
import { ehNoite, mudarIra, naSelva } from "./curupira.js";
import { vez } from "./historias.js";
import { criarBau, dar, gastarDaMao, naMao } from "./inventario.js";
import { chaoPerto, titulo } from "./lendas.js";
import { Lugar, registrarMontador, registrarVisita } from "./lugares.js";
import { progredir } from "./missoes.js";
import { seringueiraAdulta } from "./plantas.js";
import { darPanema, fatorSorte } from "./sorte.js";
import { aosPoucos, chaoAbaixo, chaoEm, coluna, por } from "./terreno.js";

/*
 * Pacote 7 (1.7.0): o seringal.
 * - Seringueira: corte a casca com a Faca de Seringa, pendure a Tigelinha e espere o leite encher (na chuva não corre). Depois da
 *   colheita a árvore descansa até a casca fechar. Cada árvore aguenta um corte de cada vez.
 * - Defumador em cima do fogo: cada mão de látex engrossa a péla; com quatro, está pronta.
 * - Mãe da Seringueira: quem colhe sem ferir as árvores a encontra ao amanhecer, e o leite dobra por 3 dias.
 * - Seringal: barracão abandonado com defumador, estrada de seringa e um seringueiro que ficou.
 * Estados do bloco: am:corte (0 inteira, 1 escorrendo, 2 tigelinha cheia, 3 cicatrizando), am:lado (face do corte) e am:tigela.
 */
const ARVORE = "am:seringueira", SUP = "minecraft:overworld";
const est = (b: Block, n: string): number => (b.permutation.getState(n as never) as unknown as number) ?? 0;
const comTigela = (b: Block): boolean => (b.permutation.getState("am:tigela" as never) as unknown as boolean) === true;
function definir(b: Block, estados: Record<string, number | boolean>): void {
  let p = b.permutation;
  for (const [k, v] of Object.entries(estados)) p = p.withState(k as never, v as never);
  b.setPermutation(p);
}
const LADO: Partial<Record<Direction, number>> = { [Direction.North]: 0, [Direction.West]: 1, [Direction.South]: 2, [Direction.East]: 3 };
const aviso = (j: Player, chave: string, com: string[] = []) => j.onScreenDisplay.setActionBar({ translate: chave, with: com });

/** O pedaço do tronco (até 8 blocos acima ou abaixo) que já tem corte. */
function cortado(b: Block): Block | undefined {
  for (const s of [1, -1])
    for (let k = s === 1 ? 0 : -1; Math.abs(k) <= 8; k += s) {
      const v = b.dimension.getBlock({ x: b.x, y: b.y + k, z: b.z });
      if (v?.typeId !== ARVORE) break;
      if (est(v, "am:corte") > 0) return v;
    }
  return undefined;
}

// ---------------------------------------------------------------- respeito (o que a Mãe da Seringueira vê)
const respeito = (j: Player): number => (j.getDynamicProperty(PROPS.respeito) as number | undefined) ?? 0;
const mudarRespeito = (j: Player, v: number) => j.setDynamicProperty(PROPS.respeito, Math.max(-SERINGA.respeito, Math.min(SERINGA.respeito, v)));
export const leiteDobrado = (j: Player): boolean => ((j.getDynamicProperty(PROPS.leite) as number | undefined) ?? 0) > world.getAbsoluteTime();

/** Gasta 1 da ferramenta na mão; ela quebra no fim. */
function gastarFerramenta(j: Player): void {
  const c = j.getComponent("minecraft:inventory")?.container, s = naMao(j), d = s?.getComponent("minecraft:durability");
  if (!c || !s || !d) return;
  if (d.damage + 1 >= d.maxDurability) {
    c.setItem(j.selectedSlotIndex, undefined);
    j.playSound("random.break");
    return;
  }
  d.damage += 1;
  c.setItem(j.selectedSlotIndex, s);
}

function sangrar(j: Player, b: Block, face: Direction): void {
  const lado = LADO[face];
  if (lado === undefined) return aviso(j, "am.seringa.lado");
  const outro = cortado(b);
  if (outro) {
    if (est(outro, "am:corte") !== 3) return aviso(j, "am.seringa.ja_corre");
    if (!j.isSneaking) return aviso(j, "am.seringa.descansa");
    // Insistiu, agachado: corta por cima da ferida.
    definir(outro, { "am:corte": 0, "am:tigela": false });
    mudarIra(j, IRA.ferirSeringueira);
    mudarRespeito(j, respeito(j) - 4);
    j.sendMessage({ translate: "am.seringa.feriu" });
  }
  definir(b, { "am:corte": 1, "am:lado": lado, "am:tigela": false });
  gastarFerramenta(j);
  j.playSound("dig.wood", { pitch: 1.5 });
  aviso(j, "am.seringa.cortou");
  progredir(j, "evento", "sangrar", 1);
}

function colher(j: Player, b: Block): void {
  const n = Math.max(1, Math.round(SERINGA.latex * fatorSorte(j))) * (leiteDobrado(j) ? 2 : 1);
  definir(b, { "am:corte": 3, "am:tigela": false });
  dar(j, "am:latex", n);
  dar(j, "am:tigelinha", 1);
  j.playSound("bucket.fill_water", { volume: 0.5, pitch: 0.8 });
  aviso(j, "am.seringa.colheu", [String(n)]);
  mudarRespeito(j, respeito(j) + 1);
}

export const seringueira: BlockCustomComponent = {
  onTick({ block: b, dimension }) {
    const corte = b.typeId === ARVORE ? est(b, "am:corte") : 0;
    if (corte === 0 || corte === 2) return;
    if (corte === 3) {
      if (Math.random() < SERINGA.chanceFechar) definir(b, { "am:corte": 0 });
    } else if (!comTigela(b)) {
      if (Math.random() < SERINGA.chanceSecar) definir(b, { "am:corte": 3 }); // sem tigelinha, o leite escorre e seca
    } else if (!estaChovendo() && Math.random() < SERINGA.chanceEncher) {
      definir(b, { "am:corte": 2 });
      dimension.playSound("bubble.pop", b.center(), { volume: 0.5, pitch: 0.7 });
    }
  },
  onPlayerInteract({ block: b, player: j, face }) {
    if (!j || b.typeId !== ARVORE) return;
    const mao = naMao(j)?.typeId, corte = est(b, "am:corte");
    if (corte === 2) return colher(j, b);
    if (mao === "am:tigelinha" && corte === 1 && !comTigela(b)) {
      gastarDaMao(j);
      definir(b, { "am:tigela": true });
      j.playSound("random.orb", { volume: 0.4, pitch: 0.7 });
      return aviso(j, estaChovendo() ? "am.seringa.chuva" : "am.seringa.pendurou");
    }
    if (mao === "am:faca_seringa") return sangrar(j, b, face);
    aviso(j, corte === 0 ? "am.seringa.dica" : corte === 3 ? "am.seringa.fechando" : comTigela(b) ? (estaChovendo() ? "am.seringa.chuva" : "am.seringa.enchendo") : "am.seringa.sem_tigela");
  },
};

// ---------------------------------------------------------------- defumador
export const defumador: BlockCustomComponent = {
  onTick({ block: b, dimension }) {
    if (!temFogo(b)) return;
    try {
      dimension.spawnParticle("minecraft:campfire_smoke_particle", { x: b.x + 0.5, y: b.y + 0.6, z: b.z + 0.5 });
    } catch {
      // enfeite
    }
  },
  onPlayerInteract({ block: b, player: j }) {
    if (!j || b.typeId !== "am:defumador") return;
    const n = est(b, "am:pela");
    if (n >= 4) {
      definir(b, { "am:pela": 0 });
      dar(j, "am:pela_borracha", 1);
      j.playSound("random.pop", { pitch: 0.6 });
      return progredir(j, "evento", "defumar", 1);
    }
    if (naMao(j)?.typeId !== "am:latex") return aviso(j, temFogo(b) ? "am.defumador.dica" : "am.defumador.sem_fogo", [String(n)]);
    if (!temFogo(b)) return aviso(j, "am.defumador.sem_fogo", [String(n)]);
    gastarDaMao(j);
    definir(b, { "am:pela": n + 1 });
    j.playSound("random.fizz", { volume: 0.4, pitch: 0.7 });
    aviso(j, n === 3 ? "am.defumador.pronta" : "am.defumador.camada", [String(n + 1)]);
  },
};

// ---------------------------------------------------------------- Mãe da Seringueira
/** O comecinho do dia. */
const amanhecer = (): boolean => {
  const t = world.getTimeOfDay();
  return t >= 23000 || t < 2500;
};
const visita = new Map<string, number>(); // jogador -> dia da última tentativa que deu certo
export function trazerMae(j: Player): boolean {
  const p = chaoPerto(j, 8);
  if (!p) return false;
  j.dimension.spawnEntity("am:mae_seringueira", p);
  titulo(j, "mae_seringueira");
  j.playSound("beacon.activate", { volume: 0.5, pitch: 1.4 });
  return true;
}
function tentarMae(j: Player): void {
  const hoje = Math.floor((world.getAbsoluteTime() + 1000) / 24000);
  if (!amanhecer() || visita.get(j.id) === hoje || respeito(j) < SERINGA.respeitoMinimo || leiteDobrado(j)) return;
  if (Math.random() > vez(j, "mae_seringueira", SERINGA.chanceMae) || j.dimension.getEntities({ type: "am:mae_seringueira", location: j.location, maxDistance: 96 }).length) return;
  if (trazerMae(j)) visita.set(j.id, hoje);
}
function abencoar(j: Player): void {
  if (respeito(j) < 0) return j.sendMessage({ translate: "am.mae.magoada" });
  if (leiteDobrado(j)) return j.sendMessage({ translate: "am.mae.ja" });
  j.setDynamicProperty(PROPS.leite, world.getAbsoluteTime() + SERINGA.bencao);
  mudarRespeito(j, 0);
  j.addEffect("regeneration", 200, { amplifier: 0 });
  j.playSound("random.levelup", { pitch: 0.7 });
  j.sendMessage({ translate: "am.mae.bencao" });
  progredir(j, "evento", "mae_seringueira", 1);
}

// ---------------------------------------------------------------- o lugar
/** Um ponto da estrada de seringa, com a árvore. Mata um pedaço de tronco comum que esteja no caminho. */
function arvoreDoSeringal(dim: Dimension, x: number, z: number, i: number): void {
  const c = chaoEm(dim, x, z);
  if (!c || c.agua) return;
  seringueiraAdulta(dim, x, c.y + 1, z, true);
  // Cada uma numa fase: a primeira com a tigelinha cheia, as outras inteiras ou cicatrizando.
  const estado = i === 0 ? { "am:corte": 2, "am:tigela": true } : i % 2 === 0 ? { "am:corte": 3, "am:tigela": false } : undefined;
  if (estado) por(dim, x, c.y + 2, z, ARVORE, { ...estado, "am:lado": i % 4 });
}

function montarSeringal(dim: Dimension, _l: Lugar, X: number, g: number, Z: number, fim: () => void): void {
  const TABUA = "minecraft:jungle_planks", ESTEIO = "minecraft:stripped_jungle_log", CERCA = "minecraft:jungle_fence", TELHA = "am:telha_palha";
  const t: Array<() => void> = [];
  // Clareira do barracão (x de -7 a 6, z de -4 a 4): limpa por cima e enche por baixo, uma coluna de cada vez.
  for (let dx = -7; dx <= 7; dx++)
    for (let dz = -5; dz <= 5; dz++)
      t.push(() => {
        const x = X + dx, z = Z + dz, h = chaoAbaixo(dim, x, g + 3, z) ?? g;
        coluna(dim, x, g + 1, g + 24, z, "minecraft:air");
        if (h < g) coluna(dim, x, Math.max(h + 1, g - 8), g - 1, z, "minecraft:dirt");
        por(dim, x, g, z, Math.random() < 0.22 ? "minecraft:coarse_dirt" : "minecraft:grass_block");
      });
  // Barracão: 7 por 5, com varanda do lado sul e telhado de palha em três degraus.
  for (let dx = -6; dx <= 0; dx++)
    t.push(() => {
      for (let dz = -3; dz <= 2; dz++) {
        const x = X + dx, z = Z + dz, dentro = dz <= 1, bx = dx === -6 || dx === 0, bz = dz === -3 || dz === 1;
        por(dim, x, g + 1, z, TABUA);
        if (dentro && bx && bz) coluna(dim, x, g + 2, g + 4, z, ESTEIO);
        else if (dentro && (bx || bz)) {
          coluna(dim, x, g + 2, g + 4, z, TABUA);
          if ((bx && dz === -1) || (dz === -3 && dx === -3)) por(dim, x, g + 3, z, CERCA); // janela
          if (dz === 1 && dx === -3) coluna(dim, x, g + 2, g + 3, z, "minecraft:air"); // porta
        } else if (!dentro && bx) coluna(dim, x, g + 2, g + 4, z, CERCA);
      }
      for (let dz = -4; dz <= 3; dz++) por(dim, X + dx, g + 5, Z + dz, TELHA);
      for (let dz = -3; dz <= 2; dz++) if (dx > -6 && dx < 0) por(dim, X + dx, g + 6, Z + dz, TELHA);
      for (let dz = -2; dz <= 1; dz++) if (dx > -5 && dx < -1) por(dim, X + dx, g + 7, Z + dz, TELHA);
    });
  t.push(() => {
    for (let dz = -4; dz <= 3; dz++) for (const dx of [-7, 1]) por(dim, X + dx, g + 5, Z + dz, TELHA);
    por(dim, X - 3, g + 1, Z + 3, "minecraft:jungle_stairs", { weirdo_direction: 3 });
    por(dim, X - 5, g + 2, Z - 1, "am:rede", { "minecraft:cardinal_direction": "east" });
    por(dim, X - 1, g + 2, Z - 2, "minecraft:crafting_table");
    por(dim, X - 5, g + 2, Z - 2, "minecraft:barrel");
    por(dim, X - 1, g + 4, Z, "minecraft:lantern", { hanging: true });
    criarBau(dim, { x: X - 1, y: g + 2, z: Z - 1 }, [["am:faca_seringa", 1], ["am:tigelinha", 4], ["am:latex", 3], ["am:muda_seringueira", 2], ["am:andiroba", 3], ["am:farinha", 6]]);
  });
  // Casinha da defumação: quatro esteios, telhado e o defumador em cima da fogueira.
  t.push(() => {
    const cx = X + 4, cz = Z - 1;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) coluna(dim, cx + dx, g + 1, g + 3, cz + dz, ESTEIO);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) por(dim, cx + dx, g + 4, cz + dz, TELHA);
    por(dim, cx, g + 5, cz, TELHA);
    por(dim, cx, g + 1, cz, "minecraft:campfire");
    por(dim, cx, g + 2, cz, "am:defumador", { "am:pela": 1 });
  });
  // Estrada de seringa: volta com oito árvores e a trilha de terra batida entre elas.
  const pontos: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    pontos.push([Math.round(X + Math.cos(a) * 14), Math.round(Z + Math.sin(a) * 13)]);
  }
  for (let k = 0; k < 64; k++)
    t.push(() => {
      const a = (k / 64) * Math.PI * 2, x = Math.round(X + Math.cos(a) * 11), z = Math.round(Z + Math.sin(a) * 10), c = chaoEm(dim, x, z);
      if (c && !c.agua && /grass_block|dirt|podzol|mud/.test(c.id)) {
        por(dim, x, c.y, z, "minecraft:grass_path");
        coluna(dim, x, c.y + 1, c.y + 2, z, "minecraft:air");
      }
    });
  pontos.forEach(([x, z], i) => t.push(() => arvoreDoSeringal(dim, x, z, i)));
  t.push(() => {
    try {
      dim.spawnEntity("am:seringueiro", { x: X - 2.5, y: g + 2, z: Z + 2.5 });
    } catch {
      // sem lugar
    }
  });
  aosPoucos(t, 3, fim);
}

export function registrarSeringal(): void {
  registrarMontador("seringal", montarSeringal);
  registrarVisita("seringal", (j) => {
    titulo(j, "seringal");
    progredir(j, "evento", "seringal", 1);
  });
  world.afterEvents.playerBreakBlock.subscribe(({ player: j, block, brokenBlockPermutation: p }) => {
    if (p.type.id === "am:defumador") {
      const n = (p.getState("am:pela" as never) as unknown as number) ?? 0;
      if (n > 0) j.dimension.spawnItem(n >= 4 ? new ItemStack("am:pela_borracha", 1) : new ItemStack("am:latex", n), block.center());
    }
    if (p.type.id !== ARVORE) return;
    if (p.getState("am:tigela" as never) === (true as never)) j.dimension.spawnItem(new ItemStack("am:tigelinha", 1), block.center());
    if (p.getState("am:corte" as never) === (2 as never)) j.dimension.spawnItem(new ItemStack("am:latex", 1), block.center());
    if (naSelva(j)) mudarIra(j, IRA.tronco);
    if (respeito(j) > 0) mudarRespeito(j, 0);
  });
  world.afterEvents.dataDrivenEntityTrigger.subscribe(
    ({ entity: e }) => {
      if (!e.isValid || e.typeId !== "am:mae_seringueira") return;
      const j = e.dimension.getPlayers({ location: e.location, maxDistance: 8, closest: 1 })[0];
      if (j) abencoar(j);
    },
    { eventTypes: ["am:conversa"] },
  );
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: j, hitEntity: e }) => {
    if (e.typeId !== "am:mae_seringueira" || !(j instanceof Player) || !e.isValid) return;
    e.remove();
    mudarRespeito(j, -4);
    j.sendMessage({ translate: "am.mae.bateu" });
    darPanema(j);
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) if (j.dimension.id === SUP && naSelva(j)) tentarMae(j);
    if (amanhecer()) return;
    for (const e of world.getDimension(SUP).getEntities({ type: "am:mae_seringueira" })) e.remove();
  }, 300);
}

// ---------------------------------------------------------------- botas e poronga
/** Está com as botas de borracha nos pés? */
export const deBotas = (j: Player): boolean => j.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Feet)?.typeId === "am:botas_borracha";

/** Gasta a peça vestida; `guardar` = nunca quebra (a poronga só apaga). Devolve quanto ainda resta. */
function gastarVestido(j: Player, lugar: EquipmentSlot, quanto: number, guardar: boolean): number {
  const eq = j.getComponent("minecraft:equippable"), s = eq?.getEquipment(lugar), d = s?.getComponent("minecraft:durability");
  if (!eq || !s || !d) return 0;
  const novo = d.damage + quanto;
  if (novo >= d.maxDurability && !guardar) {
    eq.setEquipment(lugar, undefined);
    j.playSound("random.break");
    return 0;
  }
  d.damage = Math.max(0, Math.min(d.maxDurability - 1, novo));
  eq.setEquipment(lugar, s);
  return d.maxDurability - 1 - d.damage;
}

/** Botas: seguram a picada da surucucu, o choque do poraquê e metade da queda. A arraia é conferida em rio.ts. */
function protegerPes(): void {
  world.beforeEvents.entityHurt.subscribe(
    (ev) => {
      const j = ev.hurtEntity;
      if (!(j instanceof Player) || !deBotas(j)) return;
      const de = ev.damageSource.damagingEntity?.typeId, queda = ev.damageSource.cause === "fall";
      if (queda) ev.damage *= SERINGA.queda;
      else if (de === "am:surucucu" || de === "am:poraque") ev.cancel = true;
      else return;
      system.run(() => {
        if (!j.isValid) return;
        gastarVestido(j, EquipmentSlot.Feet, 1, false);
        if (!queda) avisarBotas(j);
      });
    },
    { entityFilter: { type: "minecraft:player" } },
  );
  world.afterEvents.entityHurt.subscribe(({ hurtEntity: j, damageSource }) => {
    if (!(j instanceof Player) || damageSource.damagingEntity?.typeId !== "am:surucucu") return;
    j.addEffect("poison", 140, { amplifier: 0 });
    j.sendMessage({ translate: "am.surucucu.picou" });
  }, { entityTypes: ["minecraft:player"] });
}
export function avisarBotas(j: Player): void {
  j.playSound("random.pop", { pitch: 0.5 });
  aviso(j, "am.botas.seguraram");
  progredir(j, "evento", "botas", 1);
}
export const gastarBotas = (j: Player): number => gastarVestido(j, EquipmentSlot.Feet, 2, false);

const apagada = new Set<string>();
function poronga(j: Player): void {
  const s = j.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Head);
  if (s?.typeId !== "am:poronga") return void apagada.delete(j.id);
  let luz = 15;
  try {
    luz = j.dimension.getLightLevel({ x: j.location.x, y: j.location.y + 1, z: j.location.z });
  } catch {
    // fora do carregado
  }
  const deDia = !ehNoite() && luz > 7;
  if (deDia) return;
  const d = s.getComponent("minecraft:durability");
  if (!d || d.damage >= d.maxDurability - 1) {
    if (!apagada.has(j.id)) j.sendMessage({ translate: "am.poronga.apagou" });
    return void apagada.add(j.id);
  }
  apagada.delete(j.id);
  gastarVestido(j, EquipmentSlot.Head, 1, true);
  j.addEffect("night_vision", 300, { amplifier: 0, showParticles: false });
  progredir(j, "evento", "poronga", 1);
}
/** Óleo de andiroba na mão, poronga na cabeça: usar enche o tanque. */
function abastecer(j: Player): void {
  if (naMao(j)?.typeId !== "am:andiroba") return;
  const d = j.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Head);
  if (d?.typeId !== "am:poronga" || !(d.getComponent("minecraft:durability")?.damage ?? 0)) return;
  gastarDaMao(j);
  gastarVestido(j, EquipmentSlot.Head, -SERINGA.oleo, true);
  j.playSound("bucket.fill_water", { volume: 0.4, pitch: 1.6 });
  aviso(j, "am.poronga.cheia");
}

export function registrarBorracha(): void {
  protegerPes();
  world.afterEvents.itemUse.subscribe(({ source: j, itemStack }) => {
    if (itemStack.typeId === "am:andiroba") system.run(() => abastecer(j));
  });
  system.runInterval(() => {
    for (const j of world.getPlayers()) poronga(j);
  }, 40);
}
