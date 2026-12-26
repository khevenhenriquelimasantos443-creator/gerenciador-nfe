// Testes com jogador simulado (GameTest) no servidor Bedrock. Não vão no add-on.
// tools/teste/rodar.py junta este arquivo a uma cópia do BP já compilado, então aqui dá para importar os scripts de verdade.
import { BlockPermutation, BlockVolume, Direction, GameMode, ItemStack, system, world } from "@minecraft/server";
import { register } from "@minecraft/server-gametest";
import { marcarTepui, tepui } from "./cabeceiras.js";
import { maisPerto } from "./lugares.js";
import { temPanema } from "./sorte.js";
import { chaoEm, ehAgua, ehMole } from "./terreno.js";

const log = (m) => console.warn(`[TESTE] ${m}`);
const quantos = (j, id) => {
  const inv = j.getComponent("minecraft:inventory").container;
  let n = 0;
  for (let s = 0; s < inv.size; s++) if (inv.getItem(s)?.typeId === id) n += inv.getItem(s).amount;
  return n;
};
function teste(nome, ticks, fn) {
  register("am", nome, (t) => void fn(t).then(() => t.succeed(), (e) => t.fail(`${e} ${e?.stack ?? ""}`))).structureName("pouso:vazio").maxTicks(ticks);
}
const exigir = (ok, msg) => {
  if (!ok) throw new Error(msg);
};
const dim = () => world.getDimension("minecraft:overworld");
/** Jogador simulado não carrega o terreno em volta: uma área de tique vai atrás dele. */
function robo(t) {
  const j = t.spawnSimulatedPlayer({ x: 1, y: 2, z: 1 }, "Robo", GameMode.Survival);
  let ultimo = "", paradas = 0;
  const id = system.runInterval(() => {
    if (!j.isValid) return system.clearRun(id);
    const x = Math.floor(j.location.x), z = Math.floor(j.location.z);
    if (`${x >> 4},${z >> 4}` === ultimo || dim().isChunkLoaded({ x, y: 0, z })) return;
    ultimo = `${x >> 4},${z >> 4}`;
    for (const c of ["tickingarea remove segue", `tickingarea add circle ${x} 64 ${z} 4 segue true`])
      try {
        dim().runCommand(c);
      } catch {
        // ainda não existia
      }
    log(`terreno segue o robô: ${x}, ${z} (parada ${++paradas})`);
  }, 2);
  return j;
}
const mao = (j, id, n = 1) => {
  j.getComponent("minecraft:inventory").container.setItem(0, new ItemStack(id, n));
  j.selectedSlotIndex = 0;
};
async function ate(cond, ticks, msg) {
  for (let i = 0; i < ticks; i += 10) {
    const r = cond();
    if (r) return r;
    await system.waitTicks(10);
  }
  throw new Error(`demorou: ${typeof msg === "function" ? msg() : msg}`);
}
const achar = (id, x, y, z, r) => [...dim().getBlocks(new BlockVolume({ x: x - r, y: y - 6, z: z - r }, { x: x + r, y: y + 24, z: z + r }), { includeTypes: [id] }, true).getBlockLocationIterator()];
const LETRA = { air: " ", grass_block: ",", short_grass: ",", dirt: ".", coarse_dirt: "v", moss_block: "v", grass_path: "=", terra_preta: "T", urna: "U", roca_mandioca: "m", mossy_cobblestone: "#", andesite: "#", jungle_slab: "-", jungle_fence: "+",
  jungle_log: "O", ladder: "H", telha_palha: "^", chest: "B", rede: "R", vaso_marajoara: "V", lantern: "i", jungle_leaves: "*", vine: "'", water: "~", seringueira: "S", defumador: "D", campfire: "F", jungle_planks: "p", crafting_table: "c", barrel: "b", jungle_stairs: "s" };
const letra = (b) => (b ? LETRA[b.typeId.split(":")[1]] ?? "?" : "!");
/** Mapa visto de cima: o bloco mais alto entre y0 e y1. */
function mapa(titulo, x, z, r, y0, y1) {
  log(titulo);
  for (let dz = -r; dz <= r; dz++) {
    let l = "";
    for (let dx = -r; dx <= r; dx++) {
      let c = " ";
      for (let y = y1; y >= y0 && c === " "; y--) c = letra(dim().getBlock({ x: x + dx, y, z: z + dz }));
      l += c;
    }
    log(`|${l}|`);
  }
}

/** Leva o robô até o lugar mais perto desse tipo e espera ficar pronto. */
async function ir(t, tipo) {
  const j = robo(t);
  // A vila vem primeiro: os lugares guardam distância dela.
  await ate(() => String(world.getDynamicProperty("am:comunidade")).includes(","), 1500, "a vila");
  const onde = maisPerto(j, tipo);
  exigir(onde, `nenhum ${tipo} por perto`);
  const [x, z] = onde.split(",").map(Number);
  log(`${tipo} em ${x}, ${z}`);
  dim().runCommand(`tickingarea add circle ${x} 64 ${z} 4 ${tipo} true`);
  await ate(() => dim().isChunkLoaded({ x, y: 0, z }) && dim().isChunkLoaded({ x: x + 40, y: 0, z }), 600, "carregar o terreno");
  j.addEffect("resistance", 20000, { amplifier: 4 });
  j.addEffect("slow_falling", 20000);
  j.teleport({ x: x + 40, y: 130, z });
  const chave = tipo === "seringal" ? `am:lugar:s:${Math.floor(x / 384)},${Math.floor(z / 384)}` : `am:lugar:${Math.floor(x / 256)},${Math.floor(z / 256)}`;
  const inicio = system.currentTick;
  const v = await ate(() => {
    const s = world.getDynamicProperty(chave);
    exigir(!s?.startsWith("ruim"), `o lugar foi recusado: ${s}`);
    return typeof s === "string" && /,[pv]$/.test(s) && s;
  }, 1500, `montar ${tipo}: ${world.getDynamicProperty(chave)}`);
  log(`pronto em ${system.currentTick - inicio} ticks: ${v}`);
  const [X, Y, Z] = v.split(",").map(Number);
  return { j, chave, X, Y, Z };
}

teste("geoglifo", 3600, async (t) => {
  const { j, chave, X, Y, Z } = await ir(t, "geoglifo");
  mapa("de cima", X, Z, 15, Y - 4, Y + 12);
  const urnas = achar("am:urna", X, Y, Z, 5);
  exigir(urnas.length === 3, `urnas: ${urnas.length}`);
  exigir(achar("am:terra_preta", X, Y, Z, 5).length >= 35, "pouca terra preta");
  const rocas = achar("am:roca_mandioca", X, Y, Z, 5).length;
  log(`roças: ${rocas}`);
  const u = urnas.find((p) => p.x === X && p.z === Z);
  j.teleport({ x: X + 0.5, y: Y + 1, z: Z - 0.5 });
  await ate(() => world.getDynamicProperty(chave).endsWith(",v"), 200, "contar a visita");
  exigir(JSON.parse(j.getDynamicProperty("am:missoes") ?? "{}").contagem?.geoglifo, "a missão não contou");
  // Sem fruta: só a dica. Com fruta: cacos e o primeiro muiraquitã.
  j.interactWithBlock(t.relativeBlockLocation(u), Direction.North);
  await system.waitTicks(10);
  exigir(!quantos(j, "am:caco"), "deu caco sem oferta");
  j.getComponent("minecraft:inventory").container.setItem(4, new ItemStack("am:acai", 2));
  j.interactWithBlock(t.relativeBlockLocation(u), Direction.North);
  await system.waitTicks(10);
  exigir(quantos(j, "am:acai") === 1, "não gastou uma fruta");
  exigir(quantos(j, "am:caco") >= 2 && quantos(j, "am:muiraquita") === 1, `cacos ${quantos(j, "am:caco")}, muiraquitã ${quantos(j, "am:muiraquita")}`);
  j.interactWithBlock(t.relativeBlockLocation(u), Direction.North);
  await system.waitTicks(10);
  exigir(quantos(j, "am:acai") === 1, "aceitou oferta duas vezes");
  exigir(!temPanema(j), "panema sem motivo");
  // Quebrar uma urna: panema mesmo com o muiraquitã.
  const outra = urnas.find((p) => p !== u);
  j.teleport({ x: outra.x + 0.5, y: Y + 1, z: outra.z - 0.6 });
  await system.waitTicks(5);
  j.breakBlock(t.relativeBlockLocation(outra), Direction.North);
  await ate(() => temPanema(j), 200, "panema ao quebrar a urna");
  exigir(achar("am:roca_mandioca", X, Y, Z, 5).length >= rocas - 1, "a roça caiu da terra preta");
  log("PASSOU geoglifo");
});

teste("copa", 3600, async (t) => {
  const { j, chave, X, Y, Z } = await ir(t, "copa");
  const D = Y + 15;
  mapa("piso", X, Z, 15, D, D + 2);
  mapa("de cima", X, Z, 15, D, D + 14);
  const escada = achar("minecraft:ladder", X, Y, Z, 16).sort((a, b) => a.y - b.y);
  if (escada.length < 5) {
    const e = escada[0] ?? { x: X - 8, y: Y, z: Z + 9 };
    for (let y = D + 6; y > Y - 8; y--) log(`${y - D}: ${dim().getBlock({ x: e.x, y, z: e.z })?.typeId}`);
  }
  exigir(escada.length >= 5, `escada: ${escada.length}`);
  exigir(achar("minecraft:chest", X, Y, Z, 16).length === 2, "baús");
  const [pe] = escada, topo = escada[escada.length - 1];
  log(`escada de ${pe.y} a ${topo.y}, piso ${D}; pé em ${dim().getBlock({ ...pe, y: pe.y - 1 }).typeId}`);
  exigir(topo.y === D + 1 && escada.length === topo.y - pe.y + 1, "escada com buraco");
  // Sobe a escada de verdade, empurrando contra o tronco (que fica ao norte).
  j.removeEffect("slow_falling");
  j.teleport({ x: pe.x + 0.5, y: pe.y + 1, z: pe.z + 1.5 });
  await system.waitTicks(5);
  j.move(0, -1, 1);
  let alto = j.location.y;
  for (let i = 0; i < 30 && alto < D + 0.9; i++) {
    await system.waitTicks(10);
    alto = Math.max(alto, j.location.y);
  }
  if (alto < D + 0.9) {
    const l = j.location;
    log(`parou em ${(l.x - pe.x).toFixed(2)}, ${(l.y - D).toFixed(2)}, ${(l.z - pe.z).toFixed(2)}`);
    for (let y = Math.floor(l.y) + 3; y >= Math.floor(l.y) - 1; y--) log(`${y - D}: ${[-1, 0, 1].map((d) => dim().getBlock({ x: pe.x + d, y, z: pe.z })?.typeId)}`);
  }
  log(`subiu até ${(alto - D).toFixed(1)} do piso`);
  exigir(alto >= D + 0.9, "não conseguiu subir a escada");
  j.stopMoving();
  // Atravessa a ponte da casa central para a do leste.
  j.teleport({ x: X - 8 + 3.5, y: D + 1, z: Z + 7.5 });
  await system.waitTicks(10);
  j.moveToLocation(t.relativeLocation({ x: X + 8 - 1.5, y: D + 1, z: Z + 7.5 }), { speed: 0.8 });
  await ate(() => j.location.x > X + 5, 400, () => `atravessar: x ${j.location.x - X}, y ${j.location.y - D}, z ${j.location.z - Z}, vida ${j.getComponent("minecraft:health").currentValue}; perto: ${dim().getEntities({ location: j.location, maxDistance: 3 }).map((e) => e.typeId)}`);
  exigir(Math.abs(j.location.y - (D + 1)) < 0.6, `caiu da ponte: ${j.location.y - D}`);
  await ate(() => world.getDynamicProperty(chave).endsWith(",v"), 200, "contar a visita");
  log("PASSOU copa");
});

teste("kits", 2400, async (t) => {
  const j = robo(t);
  await system.waitTicks(20);
  // Casa: um tronco de 18 blocos numa área limpa, alta, perto do teste.
  const p = t.worldBlockLocation({ x: 3, y: 1, z: 20 }), y = 150;
  dim().fillBlocks(new BlockVolume({ x: p.x - 8, y, z: p.z - 8 }, { x: p.x + 8, y, z: p.z + 24 }), "minecraft:grass_block");
  dim().fillBlocks(new BlockVolume({ x: p.x, y: y + 1, z: p.z }, { x: p.x, y: y + 18, z: p.z }), "minecraft:jungle_log");
  await system.waitTicks(5);
  j.teleport({ x: p.x + 0.5, y: y + 1, z: p.z + 3.5 }, { facingLocation: { x: p.x + 0.5, y: y + 2.5, z: p.z + 0.5 } });
  mao(j, "am:kit_casa_arvore");
  await system.waitTicks(10);
  j.lookAtBlock(t.relativeBlockLocation({ x: p.x, y: y + 2, z: p.z }));
  await system.waitTicks(10);
  j.useItemInSlot(0);
  await system.waitTicks(10);
  exigir(!quantos(j, "am:kit_casa_arvore"), "a casa não foi montada");
  const D = y + 1 + 13;
  mapa("piso da casa", p.x, p.z, 5, D, D + 1);
  exigir(achar("minecraft:ladder", p.x, y + 5, p.z, 5).length === 15, `escada da casa: ${achar("minecraft:ladder", p.x, y + 5, p.z, 5).length}`);
  exigir(achar("am:telha_palha", p.x, D, p.z, 5).length === 48, "telhado");
  // Ponte: da casa até um muro 12 blocos ao sul. Antes, sem muro: recusa e não gasta.
  mao(j, "am:kit_ponte", 2);
  j.teleport({ x: p.x + 1.5, y: D + 1, z: p.z + 2.5 }, { rotation: { x: 10, y: 0 } });
  j.setRotation({ x: 10, y: 0 });
  await system.waitTicks(10);
  j.useItemInSlot(0);
  await system.waitTicks(15);
  exigir(quantos(j, "am:kit_ponte") === 2, "gastou o kit sem ter onde prender");
  dim().fillBlocks(new BlockVolume({ x: p.x - 3, y: D, z: p.z + 14 }, { x: p.x + 3, y: D, z: p.z + 16 }), "minecraft:stone");
  j.useItemInSlot(0);
  await system.waitTicks(15);
  exigir(quantos(j, "am:kit_ponte") === 1, "a ponte não foi montada");
  mapa("ponte", p.x + 1, p.z + 9, 8, D, D + 1);
  exigir([4, 8, 13].every((d) => dim().getBlock({ x: p.x + 1, y: D, z: p.z + d }).typeId === "minecraft:jungle_slab"), "ponte incompleta");
  exigir(dim().getBlock({ x: p.x + 1, y: D + 1, z: p.z + 3 }).isAir, "a cerca ficou na frente da ponte");
  const c = JSON.parse(j.getDynamicProperty("am:missoes") ?? "{}").contagem ?? {};
  exigir(c.ponte && c.casa_arvore, `missões: ${JSON.stringify(c)}`);
  log("PASSOU kits");
});

// Mede o que chaoEm e getTopmostBlock dizem em pontos de água e de terra.
teste("chao", 1200, async (t) => {
  robo(t);
  await system.waitTicks(60);
  let agua = 0, errado = 0;
  for (let x = -40; x <= 40; x += 8)
    for (let z = -40; z <= 40; z += 8) {
      const top = dim().getTopmostBlock({ x, z }), c = chaoEm(dim(), x, z);
      // A superfície de verdade: de cima para baixo, bloco a bloco.
      let y = 200;
      while (y > 0 && ehMole(dim().getBlock({ x, y, z })?.typeId ?? "minecraft:air")) y--;
      const real = dim().getBlock({ x, y, z });
      if (ehAgua(real.typeId)) agua++;
      if (c?.y !== y) {
        errado++;
        if (errado < 8) log(`(${x}, ${z}) topo ${top?.typeId} ${top?.y}; chaoEm ${c?.y} ${c?.id}; de verdade ${y} ${real.typeId}`);
      }
    }
  // Um tanque de água funda, no alto: a superfície é a água, não o fundo.
  const q = (r, y0, y1, id) => dim().fillBlocks(new BlockVolume({ x: 20 - r, y: y0, z: 20 - r }, { x: 20 + r, y: y1, z: 20 + r }), id);
  q(3, 180, 186, "minecraft:stone");
  q(2, 181, 186, "minecraft:water");
  const top = dim().getTopmostBlock({ x: 20, z: 20 }), c = chaoEm(dim(), 20, 20);
  log(`tanque: topo ${top?.typeId} ${top?.y}; chaoEm ${c?.y} ${c?.id} (certo: 186 água)`);
  if (c?.y !== 186 || !c.agua) errado++;
  log(`colunas de água: ${agua}/121; erradas: ${errado}; semente ${world.seed}`);
  exigir(!errado, "chaoEm errou");
  log("PASSOU chao");
});

// A chegada e a vila, como para quem acabou de criar o mundo.
teste("vila", 3600, async (t) => {
  const j = robo(t);
  const v = await ate(() => {
    const s = world.getDynamicProperty("am:comunidade");
    return typeof s === "string" && s.includes(",") && s;
  }, 2400, `a vila: ${world.getDynamicProperty("am:comunidade")}`);
  const [x, y, z] = v.split(",").map(Number);
  await system.waitTicks(200);
  log(`vila em ${v}; robô em ${Object.values(j.location).map(Math.floor)}`);
  mapa("de cima", x, z, 30, y - 6, y + 14);
  const pe = chaoEm(dim(), Math.floor(j.location.x), Math.floor(j.location.z));
  exigir(!pe.agua && !j.isInWater, `chegou fora do chão seco: ${JSON.stringify(pe)}`);
  const gente = dim().getEntities({ location: { x, y, z }, maxDistance: 48 }).filter((e) => /pescador|farinheira/.test(e.typeId));
  log(`moradores: ${gente.map((e) => `${e.typeId} ${Math.floor(e.location.y) - y}`).join(", ")}`);
  for (const e of gente.filter((e) => /farinheira/.test(e.typeId))) {
    const l = { x: Math.floor(e.location.x), y: Math.floor(e.location.y), z: Math.floor(e.location.z) };
    log(`farinheira em ${l.x}, ${l.y}, ${l.z} (centro da vila ${x}, ${z}); coluna de cima para baixo:`);
    log([...Array(14).keys()].map((k) => dim().getBlock({ x: l.x, y: l.y + 11 - k, z: l.z })?.typeId.replace(/^\w+:/, "")).join(" "));
  }
  exigir(gente.length >= 3, "faltam moradores");
  exigir(gente.every((e) => !e.isInWater), "morador na água");
  log("PASSOU vila");
});

// Que blocos da mata param a busca do chão antes da hora? (há ar ou folha até 6 blocos embaixo)
teste("mata", 2400, async (t) => {
  robo(t);
  const conta = {};
  for (const [cx, cz] of [[0, 0], [300, 0], [0, 300], [300, 300]]) {
    dim().runCommand(`tickingarea add circle ${cx} 64 ${cz} 3 m${cx}_${cz} true`);
    await ate(() => dim().isChunkLoaded({ x: cx + 30, y: 0, z: cz + 30 }) && dim().isChunkLoaded({ x: cx - 30, y: 0, z: cz - 30 }), 600, "carregar");
    await system.waitTicks(40);
    for (let x = cx - 28; x <= cx + 28; x += 2) {
      for (let z = cz - 28; z <= cz + 28; z += 2) {
        const c = chaoEm(dim(), x, z);
        if (!c || c.agua) continue;
        for (let k = 1; k <= 6; k++) {
          const b = dim().getBlock({ x, y: c.y - k, z });
          if (b && ehMole(b.typeId)) {
            const n = `${c.id}${k > 2 ? " (teto alto)" : ""}`;
            conta[n] = (conta[n] ?? 0) + 1;
            break;
          }
        }
      }
      await system.waitTicks(1);
    }
  }
  log(`param a busca: ${JSON.stringify(conta)}`);
  log("PASSOU mata");
});

// Pacote 4: um palco no alto, os bichos novos em volta, e cada um fazendo o que promete.
const evento = (j, id) => JSON.parse(j.getDynamicProperty("am:missoes") ?? "{}").contagem?.[id];
async function palco(t, agua = false) {
  const j = robo(t), o = t.worldBlockLocation({ x: 1, y: 2, z: 1 }), y = o.y + 40;
  dim().runCommand(`fill ${o.x - 12} ${y - 5} ${o.z - 12} ${o.x + 12} ${y} ${o.z + 12} grass_block`);
  dim().runCommand(`fill ${o.x - 12} ${y + 1} ${o.z - 12} ${o.x + 12} ${y + 8} ${o.z + 12} air`);
  if (agua) dim().runCommand(`fill ${o.x - 10} ${y - 4} ${o.z + 2} ${o.x + 10} ${y} ${o.z + 11} water`);
  dim().runCommand("gamerule domobspawning false");
  j.teleport({ x: o.x + 0.5, y: y + 1, z: o.z + 0.5 });
  await system.waitTicks(20);
  const na = (dx, dy, dz) => ({ x: o.x + dx + 0.5, y: y + 1 + dy, z: o.z + dz + 0.5 });
  const bicho = (id, dx = 0, dz = 2, dy = 0) => dim().spawnEntity(id, na(dx, dy, dz));
  const dar = (slot, id, n = 1) => j.getComponent("minecraft:inventory").container.setItem(slot, id && new ItemStack(id, n));
  return { j, na, bicho, dar, y };
}
const tocar = async (j, e) => {
  e.teleport({ x: j.location.x, y: j.location.y, z: j.location.z + 1.6 });
  await system.waitTicks(1);
  j.lookAtEntity(e);
  await system.waitTicks(2);
  exigir(j.interactWithEntity(e), `o toque em ${e.typeId} não pegou`);
  await system.waitTicks(8);
};

teste("fauna", 1600, async (t) => {
  const { j, na, bicho, dar } = await palco(t);
  // Tucano: sem fruta não acontece nada; com fruta, a muda aparece e ele descansa.
  const tuc = bicho("am:tucano");
  await tocar(j, tuc);
  exigir(!evento(j, "semente"), "semente sem fruta");
  dar(5, "am:acai", 3);
  await tocar(j, tuc);
  exigir(quantos(j, "am:acai") === 2, `tucano não comeu: ${quantos(j, "am:acai")}`);
  await ate(() => evento(j, "semente"), 200, "o tucano soltar a muda");
  if (!quantos(j, "am:muda_acai")) await ate(() => dim().getEntities({ type: "minecraft:item" }).some((e) => e.getComponent("minecraft:item").itemStack.typeId === "am:muda_acai") || quantos(j, "am:muda_acai"), 100, "a muda no chão");
  await tocar(j, tuc);
  exigir(quantos(j, "am:acai") === 2, "o tucano comeu de barriga cheia");
  tuc.remove();
  // Tamanduá, com o cupim na mochila e depois na mão.
  const tam = bicho("am:tamandua");
  dar(6, "am:cupim", 4);
  await tocar(j, tam);
  exigir(quantos(j, "am:cupim") === 3 && evento(j, "tamandua") === 1, `tamanduá: ${quantos(j, "am:cupim")} cupins, evento ${evento(j, "tamandua")}`);
  dar(6);
  mao(j, "am:cupim", 3);
  await tocar(j, tam);
  log(`cupim na mão: sobraram ${quantos(j, "am:cupim")}, evento ${evento(j, "tamandua")}`);
  exigir(quantos(j, "am:cupim") === 2, "com o cupim na mão, gastou errado");
  exigir(evento(j, "tamandua") === 2, "com o cupim na mão, a missão não contou");
  tam.remove();
  mao(j, "minecraft:stick");
  // Ariranha: um peixe, e a etiqueta de escolta. Bater nela desfaz.
  const ari = bicho("am:ariranha");
  dar(7, "am:piranha", 2);
  await tocar(j, ari);
  exigir(quantos(j, "am:piranha") === 1 && j.hasTag("am_escolta") && evento(j, "ariranha") === 1, `a escolta não começou: ${quantos(j, "am:piranha")} ${j.hasTag("am_escolta")} ${evento(j, "ariranha")} ${ari.isValid && JSON.stringify(ari.location)} ${JSON.stringify(j.location)} ${j.getDynamicProperty("am:escolta_ate")} ${world.getAbsoluteTime()}`);
  j.attackEntity(ari);
  await system.waitTicks(10);
  exigir(!j.hasTag("am_escolta"), "bater na ariranha não acabou com a escolta");
  dim().getEntities({ type: "am:ariranha" }).forEach((e) => e.remove());
  // Sapo: envenena a mão; com dardos, envenena os dardos (4 por vez) e descansa.
  const sap = bicho("am:sapo");
  await tocar(j, sap);
  exigir(j.getEffect("poison"), "o sapo não envenenou a mão");
  dar(8, "am:dardo", 6);
  await tocar(j, sap);
  exigir(quantos(j, "am:dardo") === 2 && quantos(j, "am:dardo_veneno") === 4, `dardos ${quantos(j, "am:dardo")}/${quantos(j, "am:dardo_veneno")}`);
  await tocar(j, sap);
  exigir(quantos(j, "am:dardo") === 2, "o sapo deu veneno sem descansar");
  sap.remove();
  // Cupinzeiro: aceso com tocha, vira fumaça.
  const c = na(2, 0, 0);
  dim().setBlockType(c, "am:cupinzeiro");
  dar(9, "minecraft:torch", 2);
  j.interactWithBlock(t.relativeBlockLocation(dim().getBlock(c).location), Direction.West);
  await system.waitTicks(10);
  exigir(dim().getBlock(c).typeId === "am:cupinzeiro_fumaca" && quantos(j, "minecraft:torch") === 1, `cupinzeiro: ${dim().getBlock(c).typeId}`);
  await system.waitTicks(100);
  // Vaga-lumes: de noite, com frasco, viram pote; de dia, somem.
  dim().runCommand("time set midnight");
  await system.waitTicks(5);
  const v = bicho("am:vagalume", 0, 2, 1);
  dar(10, "minecraft:glass_bottle");
  await tocar(j, v);
  exigir(!v.isValid && quantos(j, "am:pote_vagalume") === 1, "o pote de vaga-lumes não veio");
  const v2 = bicho("am:vagalume", 3, 3, 1);
  await system.waitTicks(60);
  exigir(v2.isValid, "o vaga-lume sumiu de noite");
  dim().runCommand("time set noon");
  await ate(() => !v2.isValid, 100, "o vaga-lume dormir de dia");
  // O caderno confere a cada 3 segundos: os três ficam por perto até lá.
  dim().runCommand("time set midnight");
  for (const id of ["am:tucano", "am:tamandua", "am:vagalume"]) bicho(id, 0, 3, 1);
  await system.waitTicks(80);
  const cad = JSON.parse(j.getDynamicProperty("am:caderno") ?? "[]");
  log(`caderno: ${cad.join(", ")}`);
  exigir(["tucano", "tamandua", "vagalume"].every((b) => cad.includes(b)), "o caderno não anotou");
  log("PASSOU fauna");
});

teste("zarabatana", 1200, async (t) => {
  const { j, na, bicho, dar } = await palco(t, true);
  mao(j, "am:zarabatana");
  dar(5, "am:dardo", 5);
  const atirar = async (alvo) => {
    j.lookAtLocation(t.relativeLocation({ x: alvo.location.x, y: alvo.location.y + 0.9, z: alvo.location.z }));
    await system.waitTicks(3);
    const p = alvo.location;
    j.useItemInSlot(0);
    for (let i = 0; i < 15; i++) {
      await system.waitTicks(1);
      alvo.teleport(p); // o alvo não foge da mira
    }
    j.stopUsingItem();
    await system.waitTicks(15);
  };
  // Dardo comum: gasta um e machuca.
  const cap = bicho("minecraft:cow", 0, -7);
  cap.addEffect("slowness", 2000, { amplifier: 9 });
  await system.waitTicks(5);
  const vida = (e) => e.getComponent("minecraft:health").currentValue;
  const antes = vida(cap);
  await atirar(cap);
  exigir(quantos(j, "am:dardo") === 4, `dardos: ${quantos(j, "am:dardo")}`);
  log(`vaca: ${antes} -> ${vida(cap)}`);
  exigir(vida(cap) < antes, "o dardo não machucou");
  cap.remove();
  // Dardo envenenado: a onça para, quase sem dano.
  dar(5);
  dar(6, "am:dardo_veneno", 4);
  const on = bicho("am:onca", 0, -7);
  await atirar(on);
  log(`onça: vida ${vida(on)}, lentidão ${on.getEffect("slowness")?.amplifier}, fraqueza ${on.getEffect("weakness")?.amplifier}, veneno ${quantos(j, "am:dardo_veneno")}`);
  exigir(on.getEffect("slowness")?.amplifier === 9 && vida(on) >= 28, "a onça não ficou paralisada");
  exigir(evento(j, "zarabatana") === 1, "a missão da zarabatana não contou");
  on.remove();
  // Ceva: fruta na água vira tambaqui.
  const a = na(0, -1, 6);
  exigir(dim().getBlock(a).typeId.includes("water"), "sem água no palco");
  dim().spawnItem(new ItemStack("am:guarana", 2), a);
  await ate(() => dim().getEntities({ type: "am:tambaqui" }).length === 2, 300, "o tambaqui vir");
  // Jacaré: ataca na água, mas não quem está com a escolta.
  j.teleport(na(0, -2, 6));
  j.addTag("am_escolta");
  j.setDynamicProperty("am:escolta_ate", world.getAbsoluteTime() + 6000);
  const ja = bicho("am:jacare", 4, 6, -2);
  let mordidas = 0; // só as do jacaré: na água o robô também pode sufocar
  world.afterEvents.entityHurt.subscribe((e) => {
    if (e.hurtEntity.id === j.id && e.damageSource.damagingEntity?.typeId === "am:jacare") mordidas++;
  });
  j.addEffect("water_breathing", 2000);
  await system.waitTicks(100);
  exigir(!mordidas, "o jacaré atacou quem tem escolta");
  j.setDynamicProperty("am:escolta_ate", 0);
  await ate(() => mordidas, 400, () => `o jacaré atacar (está a ${Math.hypot(ja.location.x - j.location.x, ja.location.z - j.location.z).toFixed(1)})`);
  log(`o jacaré mordeu: vida ${vida(j)}`);
  j.addEffect("instant_health", 1, { amplifier: 4 });
  ja.remove();
  dar(7, "am:colar_jacare");
  await ate(() => j.getEffect("resistance") && j.getEffect("strength"), 100, "o colar na água");
  log("PASSOU zarabatana");
});

// Mede o que nasce sozinho na selva: cupinzeiros no terreno e bichos em volta do robô, em um minuto (com a regra ligada).
teste("nascem", 3000, async (t) => {
  const j = robo(t);
  const o = t.worldBlockLocation({ x: 1, y: 2, z: 1 });
  dim().runCommand(`tickingarea add ${o.x - 70} 0 ${o.z - 70} ${o.x + 70} 0 ${o.z + 70} mata true`);
  await ate(() => [-68, 0, 68].every((x) => [-68, 0, 68].every((z) => dim().isChunkLoaded({ x: o.x + x, y: 0, z: o.z + z }))), 1200, "carregar");
  let n = 0;
  for (let x = -64; x < 64; x += 16)
    for (let z = -64; z < 64; z += 16) {
      const v = new BlockVolume({ x: o.x + x, y: 58, z: o.z + z }, { x: o.x + x + 15, y: 110, z: o.z + z + 15 });
      n += [...dim().getBlocks(v, { includeTypes: ["am:cupinzeiro"] }, true).getBlockLocationIterator()].length;
      await system.waitTicks(1);
    }
  log(`cupinzeiros em 128x128 blocos: ${n}`);
  const c = chaoEm(dim(), o.x + 20, o.z + 20);
  j.teleport({ x: o.x + 20, y: c.y + 1, z: o.z + 20 });
  j.addEffect("resistance", 20000, { amplifier: 4 });
  j.addEffect("water_breathing", 20000);
  world.gameRules.doMobSpawning = true; // o GameTest desliga
  const vistos = new Map();
  for (let i = 0; i < 60; i++) {
    for (const e of dim().getEntities()) vistos.set(e.id, e.typeId);
    await system.waitTicks(20);
  }
  const conta = {};
  for (const id of vistos.values()) conta[id] = (conta[id] ?? 0) + 1;
  log(`regra ${world.gameRules.doMobSpawning} dificuldade ${world.getDifficulty()} bioma ${dim().getBiome(j.location).id} robô ${JSON.stringify(j.location)} hora ${world.getTimeOfDay()}`);
  log(`nasceram: ${JSON.stringify(conta)}; caderno ${j.getDynamicProperty("am:caderno")}`);
  log("PASSOU nascem");
});

// Mede a semente: quanto há de terra em volta do começo, e se a água, a aldeia da copa e o geoglifo estão perto.
teste("mundo", 2400, async (t) => {
  await system.waitTicks(20);
  for (const [i, [x, z]] of [[-144, -144], [0, -144], [-144, 0], [0, 0]].entries()) dim().runCommand(`tickingarea add ${x} 0 ${z} ${x + 143} 0 ${z + 143} q${i} true`);
  await ate(() => [-140, 0, 140].every((x) => [-140, 0, 140].every((z) => dim().isChunkLoaded({ x, y: 0, z }))), 1500, "carregar");
  await system.waitTicks(40);
  let terra = 0, total = 0, agua = 999, alto = 0;
  const linhas = [];
  for (let z = -144; z < 144; z += 12) {
    let l = "";
    for (let x = -144; x < 144; x += 6) {
      const c = chaoEm(dim(), x, z);
      if (!c) {
        l += " ";
        continue;
      }
      total++;
      if (c.agua) agua = Math.min(agua, Math.hypot(x, z));
      else terra++;
      alto = Math.max(alto, c.y);
      l += c.agua ? "~" : c.y < 70 ? "." : c.y < 90 ? "o" : "^";
    }
    linhas.push(l);
    await system.waitTicks(1);
  }
  const c = chaoEm(dim(), 0, 0);
  log(`SEMENTE ${world.seed} terra ${Math.round((terra / total) * 100)}% começo ${c?.agua ? "água" : "seco"} ${c?.y} água a ${Math.round(agua)} pico ${alto}`);
  linhas.forEach((l) => log(`|${l}|`));
  log("PASSOU mundo");
});

// ---------------------------------------------------------------- pacote 5
teste("serra", 3400, async (t) => {
  const j = robo(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 400, "a chegada");
  marcarTepui(j);
  const m = tepui();
  exigir(m.x === -228 && m.z === -620, `as Cabeceiras não ficaram no lugar do mapa: ${JSON.stringify(m)} semente ${world.seed} bioma ${dim().getBiome(j.location).id}`);
  j.addEffect("resistance", 20000, { amplifier: 4 });
  j.teleport({ x: m.x + 45, y: 200, z: m.z });
  j.addEffect("slow_falling", 400);
  dim().runCommand(`tickingarea add ${m.x - 40} 0 ${m.z - 40} ${m.x + 40} 0 ${m.z + 40} tep true`);
  await ate(() => dim().isChunkLoaded({ x: m.x, y: 0, z: m.z }), 800, "carregar a Serra");
  log(`bioma do lugar: ${dim().getBiome({ x: m.x, y: 145, z: m.z })?.id}`);
  await ate(() => tepui().gruta, 1600, () => `o tepui ficar pronto: ${JSON.stringify(tepui())} robô ${JSON.stringify(j.location)}`);
  await system.waitTicks(200); // a água desce
  const T = tepui().topo - 1;
  // Corte leste-oeste pelo meio: cachoeira, poço, gruta.
  const L = { ...LETRA, sandstone: "S", red_sandstone: "R", stone: "s", cristal_serra: "c", bromelia: "b", moss_block: "m", mossy_stone_bricks: "M", altar: "A", flowing_water: "~", scaffolding: "H", soul_lantern: "i", dirt: "." };
  for (let y = T + 4; y >= T - 40; y--) {
    let l = "";
    for (let x = m.x - 27; x <= m.x + 34; x++) {
      const b = dim().getBlock({ x, y, z: m.z });
      l += L[b.typeId.split(":")[1]] ?? "?";
    }
    log(`${y} |${l}|`);
  }
  const caixa = (id, x0, y0, z0, x1, y1, z1) => [...dim().getBlocks(new BlockVolume({ x: x0, y: y0, z: z0 }, { x: x1, y: y1, z: z1 }), { includeTypes: id }, true).getBlockLocationIterator()];
  const bau = caixa(["minecraft:chest"], m.x - 12, T - 45, m.z - 12, m.x + 12, T - 5, m.z + 12)[0];
  exigir(bau, "a gruta ficou sem baú");
  const agua = caixa(["minecraft:water", "minecraft:flowing_water"], m.x - 11, bau.y, m.z - 11, m.x + 11, bau.y + 9, m.z + 11).length;
  const cr = caixa(["am:cristal_serra"], m.x - 12, bau.y, m.z - 12, m.x + 12, bau.y, m.z + 12).length;
  const topo = caixa(["am:bromelia", "am:cristal_serra"], m.x - 26, T + 1, m.z - 26, m.x + 26, T + 1, m.z + 26).length;
  log(`gruta: ${agua} de água, ${cr} cristais; topo: ${topo} bromélias e cristais`);
  exigir(agua === 0 && cr >= 8 && topo >= 10, "a gruta alagou ou faltou cristal");
  // As três cachoeiras chegam até embaixo?
  for (const a of [0, 2.1, 4.2]) {
    const x = Math.round(m.x + Math.cos(a) * 23), z = Math.round(m.z + Math.sin(a) * 23);
    const n = caixa(["minecraft:water", "minecraft:flowing_water"], x - 6, T - 30, z - 6, x + 6, T, z + 6).length;
    log(`cachoeira ${a}: ${n} blocos de água`);
    exigir(n >= 25, "uma cachoeira não desceu");
  }
  // De pé na gruta e na saída dela: tem passagem?
  for (let x = m.x + 8; x < m.x + 23; x++) exigir(["minecraft:air", "am:cristal_serra", "minecraft:water", "minecraft:flowing_water"].includes(dim().getBlock({ x, y: bau.y, z: m.z }).typeId), `passagem fechada em ${x - m.x}: ${dim().getBlock({ x, y: bau.y, z: m.z }).typeId}`);
  // Tepui de um mundo antigo (pronto, sem a gruta): ganha a gruta sem estragar o altar nem o que alguém construiu.
  const casa = { x: m.x + 3, y: bau.y, z: m.z + 3 };
  dim().getBlock(casa).setType("minecraft:oak_planks");
  world.setDynamicProperty("am:tepui", JSON.stringify({ ...tepui(), gruta: undefined }));
  j.teleport({ x: m.x + 2, y: T + 2, z: m.z + 6 });
  await ate(() => tepui().gruta, 300, "o tepui antigo ganhar a gruta");
  await system.waitTicks(10);
  exigir(dim().getBlock(casa).typeId === "minecraft:oak_planks" && dim().getBlock({ x: m.x, y: T + 1, z: m.z }).typeId === "am:altar", "a gruta estragou construção");
  log("PASSOU serra");
});

teste("serra_bichos", 1200, async (t) => {
  const { j, na, bicho, dar } = await palco(t);
  const g = bicho("am:galo_da_serra");
  await tocar(j, g);
  exigir(!evento(j, "galo"), "dançou sem fruta");
  dar(5, "am:acai", 2);
  await tocar(j, g);
  exigir(quantos(j, "am:acai") === 1 && evento(j, "galo") === 1 && j.getDynamicProperty("am:sorte_ate") > world.getAbsoluteTime(), `galo: ${quantos(j, "am:acai")} ${evento(j, "galo")}`);
  await system.waitTicks(90);
  exigir(g.isValid, "o galo sumiu na dança");
  g.remove();
  const v = bicho("am:gaviao_real");
  dar(6, "minecraft:beef", 2);
  await tocar(j, v);
  exigir(quantos(j, "am:pena_gaviao") === 2 && quantos(j, "minecraft:beef") === 1, `gavião: ${quantos(j, "am:pena_gaviao")} penas`);
  await tocar(j, v);
  exigir(quantos(j, "minecraft:beef") === 1, "o gavião comeu de papo cheio");
  j.attackEntity(v);
  await system.waitTicks(20);
  v.isValid && v.remove();
  const c = na(2, 0, 0);
  dim().setBlockPermutation(c, BlockPermutation.resolve("am:bromelia", { "am:cheia": true }));
  mao(j, "am:cuia");
  const tinha = quantos(j, "am:cuia_agua"); // o kit do começo já traz algumas
  j.interactWithBlock(t.relativeBlockLocation(dim().getBlock(c).location), Direction.West);
  await system.waitTicks(10);
  exigir(quantos(j, "am:cuia_agua") === tinha + 1 && dim().getBlock(c).permutation.getState("am:cheia") === false && evento(j, "bromelia") === 1, `bromélia: ${quantos(j, "am:cuia_agua")} ${evento(j, "bromelia")}`);
  log("PASSOU serra_bichos");
});

teste("capelobo", 1400, async (t) => {
  const { j, bicho } = await palco(t);
  dim().runCommand("time set midnight");
  j.addEffect("resistance", 20000, { amplifier: 4 });
  const c = bicho("am:capelobo", 0, 6);
  await system.waitTicks(20);
  const vida = () => c.getComponent("minecraft:health").currentValue, grita = () => c.getComponent("minecraft:variant")?.value === 1;
  const cheia = vida();
  c.applyDamage(20, { cause: "entityAttack", damagingEntity: j });
  await system.waitTicks(12);
  const couro = cheia - vida();
  await ate(grita, 400, "o Capelobo gritar");
  await system.waitTicks(12);
  const antes = vida(), onde = { ...c.location };
  c.applyDamage(20, { cause: "entityAttack", damagingEntity: j });
  await system.waitTicks(12);
  const umbigo = antes - vida();
  log(`vida ${cheia}; golpe de 20: no couro ${couro}, no umbigo ${umbigo}; andou gritando ${Math.hypot(c.location.x - onde.x, c.location.z - onde.z).toFixed(1)}`);
  exigir(couro === 5 && umbigo === 40, "o dano do Capelobo está errado");
  await ate(() => !grita(), 200, "o Capelobo voltar a atacar");
  await system.waitTicks(20);
  const depois = vida();
  c.applyDamage(20, { cause: "entityAttack", damagingEntity: j });
  await system.waitTicks(12);
  exigir(depois - vida() === 5, `o couro não voltou: ${depois} -> ${vida()}`);
  c.applyDamage(999, { cause: "entityAttack", damagingEntity: j });
  c.isValid && c.applyDamage(999, { cause: "entityAttack", damagingEntity: j });
  await system.waitTicks(30);
  exigir(evento(j, "capelobo") === 1, "a missão do Capelobo não contou");
  const unhas = quantos(j, "am:unha_capelobo") + dim().getEntities({ type: "minecraft:item" }).filter((e) => e.getComponent("minecraft:item").itemStack.typeId === "am:unha_capelobo").length;
  exigir(unhas > 0, "o Capelobo não deixou unha");
  const c2 = bicho("am:capelobo", 0, 6);
  await system.waitTicks(20);
  dim().runCommand("time set day");
  await ate(() => !c2.isValid, 100, "o Capelobo sumir de dia");
  log("PASSOU capelobo");
});

teste("manto", 1200, async (t) => {
  const { j, na } = await palco(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada, que também teleporta");
  const cair = async (item) => {
    mao(j, item);
    await system.waitTicks(15);
    const p = na(0, 20, -10);
    j.getComponent("minecraft:health").resetToMaxValue();
    j.teleport(p, { rotation: { x: 10, y: 0 } });
    const t0 = system.currentTick;
    let vmax = 0;
    await ate(() => {
      const v = j.getVelocity();
      vmax = Math.max(vmax, Math.hypot(v.x, v.z));
      return system.currentTick - t0 > 10 && (j.isOnGround || j.isInWater);
    }, 700, () => `cair com ${item}: ${JSON.stringify(j.location)}`);
    return { longe: Math.hypot(j.location.x - p.x, j.location.z - p.z), desceu: p.y - j.location.y, ticks: system.currentTick - t0, vmax, vida: j.getComponent("minecraft:health").currentValue };
  };
  const a = await cair("am:manto_gaviao");
  log(`com manto: ${JSON.stringify(a)}`);
  exigir(a.longe > 50 && a.vida === 20 && a.vmax < 1.2, "o manto não planou direito");
  await system.waitTicks(20);
  exigir(evento(j, "planar") === 1, "a missão de planar não contou");
  log("PASSOU manto");
});

teste("mascara", 900, async (t) => {
  const { j, na, dar } = await palco(t);
  const p = na(0, 0, 4), c = dim().getBlock(p);
  c.setType("minecraft:stone");
  const lados = { North: "north", South: "south", East: "east", West: "west" };
  dar(0, "am:mascara_iara", 8);
  j.selectedSlotIndex = 0;
  for (const [d, s] of Object.entries(lados)) {
    j.teleport({ North: na(0, 0, 2), South: na(0, 0, 6), East: na(2, 0, 4), West: na(-2, 0, 4) }[d]);
    await system.waitTicks(5);
    j.useItemInSlotOnBlock(0, t.relativeBlockLocation(c.location), Direction[d]);
    await system.waitTicks(8);
    const v = d === "North" ? c.north() : d === "South" ? c.south() : d === "East" ? c.east() : c.west();
    exigir(v.typeId === "am:mascara_iara" && v.permutation.getState("minecraft:block_face") === s, `máscara no lado ${d}: ${v.typeId} ${JSON.stringify(v.permutation.getAllStates())}`);
  }
  await system.waitTicks(10);
  j.teleport(na(0, 0, 1));
  await system.waitTicks(5);
  dar(0);
  exigir(j.interactWithBlock(t.relativeBlockLocation(c.north().location), Direction.North), "o toque não pegou");
  await system.waitTicks(10);
  exigir(j.getEffect("water_breathing") && evento(j, "mascara") === 1, "a bênção não veio");
  c.north().setPermutation(BlockPermutation.resolve("am:mascara_cobra", { "minecraft:block_face": "north" }));
  j.interactWithBlock(t.relativeBlockLocation(c.north().location), Direction.North);
  await system.waitTicks(10);
  exigir(!j.getEffect("strength"), "duas bênçãos no mesmo dia");
  dim().runCommand("time add 24000");
  await system.waitTicks(5);
  j.interactWithBlock(t.relativeBlockLocation(c.north().location), Direction.North);
  await system.waitTicks(10);
  exigir(j.getEffect("strength"), "no dia seguinte, a bênção não veio");
  c.north().setPermutation(BlockPermutation.resolve("am:mascara_ipupiara", { "minecraft:block_face": "north" }));
  dim().runCommand("time add 24000");
  await system.waitTicks(5);
  j.interactWithBlock(t.relativeBlockLocation(c.north().location), Direction.North);
  await system.waitTicks(10);
  exigir(j.getEffect("conduit_power"), "a máscara do Ipupiara não deu a bênção");
  log("PASSOU mascara");
});

// De noite, com o nascimento natural ligado por 60 s: só os bichos da Amazônia, nenhum monstro do jogo.
teste("monstros", 2400, async (t) => {
  const j = robo(t), o = t.worldBlockLocation({ x: 1, y: 2, z: 1 });
  dim().runCommand(`tickingarea add ${o.x - 70} 0 ${o.z - 70} ${o.x + 70} 0 ${o.z + 70} mata true`);
  await ate(() => [-68, 0, 68].every((x) => [-68, 0, 68].every((z) => dim().isChunkLoaded({ x: o.x + x, y: 0, z: o.z + z }))), 1200, "carregar");
  const c = chaoEm(dim(), o.x + 20, o.z + 20);
  j.teleport({ x: o.x + 20, y: c.y + 1, z: o.z + 20 });
  j.addEffect("resistance", 20000, { amplifier: 4 });
  j.addEffect("water_breathing", 20000);
  world.setTimeOfDay(15000);
  world.gameRules.doMobSpawning = true;
  const v = new Map();
  for (let i = 0; i < 60; i++) {
    for (const e of dim().getEntities()) v.set(e.id, e.typeId);
    await system.waitTicks(20);
  }
  const n = {};
  for (const id of v.values()) n[id] = (n[id] ?? 0) + 1;
  log(`nasceram de noite: ${JSON.stringify(n)}`);
  const ruins = Object.keys(n).filter((x) => /zombie|skeleton|creeper|spider|witch|enderman|slime|drowned|phantom|pillager|bogged|stray|husk/.test(x));
  exigir(!ruins.length && Object.keys(n).some((x) => x.startsWith("am:")), `nasceu monstro: ${ruins}`);
  log("PASSOU monstros");
});

// Item com o mesmo ID do bloco (ícone plano): planta, colhe e quebra como antes.
teste("plantas", 900, async (t) => {
  const { j, na, dar } = await palco(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada");
  j.teleport(na(0, 0, 0));
  await system.waitTicks(10);
  let x = -4;
  for (const id of ["am:muda_acai", "am:muda_cupuacu", "am:muda_castanheira", "am:pe_guarana", "am:pe_cafe", "am:bromelia", "am:cristal_serra", "am:maniva"]) {
    const c = dim().getBlock(na(x, -1, 2));
    dar(0, id, 4);
    j.selectedSlotIndex = 0;
    j.useItemInSlotOnBlock(0, t.relativeBlockLocation(c.location), Direction.Up);
    await system.waitTicks(5);
    const b = c.above(), certo = id === "am:maniva" ? "am:roca_mandioca" : id;
    exigir(b.typeId === certo && quantos(j, id) >= 3, `${id}: ficou ${b.typeId}, sobraram ${quantos(j, id)}`);
    if (id === "am:pe_guarana") {
      b.setPermutation(b.permutation.withState("am:maduro", 2));
      j.interactWithBlock(t.relativeBlockLocation(b.location), Direction.Up);
      await system.waitTicks(5);
      exigir(b.permutation.getState("am:maduro") === 0, "o guaraná não foi colhido");
    }
    dim().runCommand(`setblock ${b.x} ${b.y} ${b.z} air destroy`);
    await system.waitTicks(5);
    const caiu = dim().getEntities({ type: "minecraft:item", location: b.center(), maxDistance: 3 }).map((e) => e.getComponent("minecraft:item").itemStack.typeId);
    log(`${id} quebrado: ${caiu}`);
    exigir(b.isAir && (caiu.includes(id) || quantos(j, id) >= 4), `${id} não voltou para a mochila`);
    x++;
  }
  log("PASSOU plantas");
});

// Pacote 6: tarrafa, peixe-boi, ninho de tartaruga e arraia.
teste("rio", 1600, async (t) => {
  const { j, na, bicho, dar } = await palco(t, true);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada");
  j.teleport(na(0, 0, 0));
  j.addEffect("resistance", 20000, { amplifier: 1 });
  await system.waitTicks(10);
  const itens = () => { const c = j.getComponent("minecraft:inventory").container; let n = 0; for (let i = 0; i < c.size; i++) n += c.getItem(i)?.amount ?? 0; return n; };
  // Tarrafa: pega o peixe que está na água e mais o do ponto; a segunda no mesmo ponto só pega o que estiver lá.
  const agua = na(0, -1, 6);
  exigir(dim().getBlock(agua).typeId.includes("water"), "sem água no palco");
  dar(0, "am:tarrafa");
  j.selectedSlotIndex = 0;
  const olhar = () => j.lookAtLocation(t.relativeLocation({ x: agua.x, y: agua.y + 0.6, z: agua.z }));
  olhar();
  await system.waitTicks(10);
  dim().spawnEntity("am:tambaqui", agua);
  let antes = itens();
  j.useItemInSlot(0);
  await system.waitTicks(40);
  const rede = j.getComponent("minecraft:inventory").container.getItem(0), dur = rede?.getComponent("minecraft:durability"), gasto = dur?.damage;
  log(`primeira rede: +${itens() - antes}, tambaqui ${quantos(j, "am:tambaqui")}, gasto ${gasto}`);
  exigir(gasto === 1, "a tarrafa não gastou");
  exigir(itens() - antes >= 2 && quantos(j, "am:tambaqui") >= 1, "a tarrafa não pegou");
  exigir(evento(j, "tarrafa") === 1, "a missão da tarrafa não contou");
  await system.waitTicks(20);
  antes = itens();
  olhar();
  j.useItemInSlot(0);
  await system.waitTicks(40);
  exigir(itens() === antes, `o ponto pescado deu ${itens() - antes}`);
  // Peixe-boi.
  dar(1, "am:jambu", 2);
  const pb = bicho("am:peixe_boi", 0, 6, -1);
  j.teleport(na(0, 0, 3));
  await system.waitTicks(10);
  pb.triggerEvent("am:toque");
  await system.waitTicks(10);
  exigir(j.getEffect("water_breathing")?.duration > 3000 && quantos(j, "am:jambu") === 1 && evento(j, "peixe_boi") === 1, "o peixe-boi não respondeu");
  pb.remove();
  // Ninho: fechado não dá nada; aberto dá 3 filhotes, que viram tartarugas na água.
  const chao = dim().getBlock(na(2, -1, 0)), b = chao.above();
  b.setType("am:ninho_tartaruga");
  j.selectedSlotIndex = 5;
  j.interactWithBlock(t.relativeBlockLocation(b.location), Direction.Up);
  await system.waitTicks(5);
  exigir(b.typeId === "am:ninho_tartaruga" && quantos(j, "am:filhote_tartaruga") === 0, "o ninho fechado abriu");
  b.setPermutation(b.permutation.withState("am:aberto", true));
  j.interactWithBlock(t.relativeBlockLocation(b.location), Direction.Up);
  await system.waitTicks(5);
  exigir(b.isAir && quantos(j, "am:filhote_tartaruga") === 3, "o ninho aberto não deu filhotes");
  const inv = j.getComponent("minecraft:inventory").container;
  let k = 0;
  while (inv.getItem(k)?.typeId !== "am:filhote_tartaruga") k++;
  inv.setItem(k, undefined);
  dar(0, "am:filhote_tartaruga", 3);
  j.selectedSlotIndex = 0;
  const livre = na(-7, -1, 4); // longe do acampamento da chegada, que fica em cima do palco
  j.teleport(na(-7, 0, 0));
  await system.waitTicks(5);
  j.lookAtLocation(t.relativeLocation({ x: livre.x, y: livre.y + 0.6, z: livre.z }));
  await system.waitTicks(10);
  j.useItemInSlot(0);
  await system.waitTicks(10);
  const f = dim().getEntities({ type: "am:tartaruga" })[0];
  log(`filhote: ${!!f}, bebê ${f?.hasComponent("minecraft:is_baby")}, restam ${quantos(j, "am:filhote_tartaruga")}`);
  exigir(f?.hasComponent("minecraft:is_baby") && quantos(j, "am:filhote_tartaruga") === 2 && evento(j, "tartaruga") === 1, "o filhote não foi solto");
  // Arraia: ferroa quem pisa, não quem anda agachado.
  j.addEffect("water_breathing", 2000);
  j.teleport(na(-7, -2, 7));
  j.isSneaking = true;
  await system.waitTicks(10);
  const junto = () => dim().spawnEntity("am:arraia", { x: j.location.x + 0.6, y: j.location.y, z: j.location.z });
  const longe = (e) => Math.hypot(e.location.x - j.location.x, e.location.y - j.location.y, e.location.z - j.location.z).toFixed(1);
  let a = junto();
  await system.waitTicks(25);
  log(`agachado ${j.isSneaking}, na água ${j.isInWater}: arraia a ${longe(a)} blocos, veneno ${!!j.getEffect("poison")}`);
  exigir(j.isInWater && !j.getEffect("poison") && Number(longe(a)) > 1, "a arraia não se afastou de quem estava agachado");
  a.remove();
  j.isSneaking = false;
  await system.waitTicks(70);
  a = junto();
  await ate(() => j.getEffect("poison"), 60, () => `a arraia ferroar (a ${longe(a)} blocos, na água ${j.isInWater}, agachado ${j.isSneaking})`);
  a.kill();
  log("PASSOU rio");
});

// Cobra Norato, o Encante (a cúpula inteira) e o Ipupiara.
teste("encante", 3600, async (t) => {
  const { j, na, bicho, dar } = await palco(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada");
  dim().runCommand("time set midnight");
  j.teleport(na(0, 0, 0));
  j.addEffect("resistance", 20000, { amplifier: 3 });
  await system.waitTicks(10);
  const n = bicho("am:norato", 0, 4);
  n.triggerEvent("am:conversa");
  await system.waitTicks(5);
  exigir(n.isValid && n.getDynamicProperty("am:leite") !== true, "a cobra aceitou sem leite");
  dar(1, "am:leite_castanha", 1);
  n.triggerEvent("am:conversa");
  await system.waitTicks(5);
  exigir(n.getDynamicProperty("am:leite") === true && quantos(j, "am:leite_castanha") === 0, "a cobra não bebeu");
  dar(0, "am:facao");
  j.selectedSlotIndex = 0;
  n.triggerEvent("am:conversa");
  await system.waitTicks(10);
  exigir(!n.isValid && dim().getEntities({ type: "am:honorato" }).length === 1 && quantos(j, "am:buzio") === 1 && evento(j, "norato") === 1, "o encanto não quebrou");
  // Procura água de verdade, na selva ou no rio.
  const o = j.location;
  dim().runCommand(`tickingarea add circle ${Math.floor(o.x)} 64 ${Math.floor(o.z)} 4 perto true`);
  await system.waitTicks(60);
  let p;
  for (let r = 8; r <= 60 && !p; r += 4)
    for (let a = 0; a < 16 && !p; a++) {
      const x = Math.floor(o.x + Math.cos(a * 0.3927) * r), z = Math.floor(o.z + Math.sin(a * 0.3927) * r), c = chaoEm(dim(), x, z);
      if (c?.agua && c.y > 55 && /jungle|river/.test(dim().getBiome({ x, y: c.y, z }).id)) p = { x: x + 0.5, y: c.y + 0.2, z: z + 0.5 };
    }
  if (!p) {
    const x = Math.floor(o.x) + 30, z = Math.floor(o.z), c = chaoEm(dim(), x, z);
    dim().fillBlocks(new BlockVolume({ x: x - 2, y: c.y - 1, z: z - 2 }, { x: x + 2, y: c.y, z: z + 2 }), "minecraft:water");
    p = { x: x + 0.5, y: c.y + 0.2, z: z + 0.5 };
    log("sem água por perto: fiz uma poça");
  }
  log(`rio em ${JSON.stringify(p)}, bioma ${dim().getBiome(p).id}`);
  dar(0, "am:buzio");
  j.teleport(p);
  await system.waitTicks(15);
  const inicio = system.currentTick;
  j.useItemInSlot(0);
  const v = await ate(() => /p$/.test(world.getDynamicProperty("am:encante") ?? "") && world.getDynamicProperty("am:encante"), 900, () => `a cúpula: ${world.getDynamicProperty("am:encante")}`);
  await ate(() => j.location.y < 20, 100, "ir para o Encante");
  const [X, Y, Z] = v.split(",").map(Number);
  log(`Encante em ${v}, pronto em ${system.currentTick - inicio} ticks; robô em ${JSON.stringify(j.location)}`);
  exigir(evento(j, "encante") === 1, "a missão do Encante não contou");
  await system.waitTicks(60);
  // Nada de água dentro (só o redemoinho) nem vidro faltando; por fora, a pedra fecha tudo.
  let dentro = 0, furos = 0, vazou = 0;
  for (let dx = -17; dx <= 17; dx++) {
    for (let dz = -17; dz <= 17; dz++)
      for (let dy = 0; dy <= 17; dy++) {
        const d = Math.hypot(dx, dz, dy), b = dim().getBlock({ x: X + dx, y: Y + dy, z: Z + dz });
        if (d <= 12 && dy > 0 && ehAgua(b?.typeId)) dentro++;
        if (d > 13.6 && d <= 14.9 && !ehAgua(b?.typeId)) furos++;
        if (d > 16.9 && d <= 17.6 && dy < 17 && ehAgua(b?.typeId)) vazou++;
      }
    await system.waitTicks(1);
  }
  log(`água dentro ${dentro}, falhas na água ${furos}, água fora ${vazou}; chão ${dim().getBlock({ x: X, y: Y, z: Z }).typeId}, centro ${dim().getBlock({ x: X, y: Y + 3, z: Z }).typeId}`);
  exigir(!dentro && !vazou && furos < 20, "a cúpula vaza");
  mapa("Encante visto de cima (chão):", X, Z, 14, Y, Y + 1);
  const bau = dim().getBlock({ x: X - 7, y: Y + 1, z: Z - 6 });
  exigir(bau.typeId === "minecraft:chest" && bau.getComponent("minecraft:inventory").container.getItem(0), "sem baú");
  // Ipupiara: vem quando se chega ao meio.
  j.teleport({ x: X + 0.5, y: Y + 1, z: Z + 3.5 });
  const i = await ate(() => dim().getEntities({ type: "am:ipupiara" })[0], 100, "o Ipupiara vir");
  const vida = () => i.getComponent("minecraft:health").currentValue, fase = () => i.getComponent("minecraft:variant")?.value;
  const golpe = async () => {
    await system.waitTicks(12);
    const a = vida();
    i.applyDamage(20, { cause: "entityAttack", damagingEntity: j });
    await system.waitTicks(3);
    return a - vida();
  };
  const couro = await golpe();
  let abracos = 0;
  world.afterEvents.entityHurt.subscribe((e) => {
    if (e.hurtEntity.id === j.id && e.damageSource.damagingEntity?.id === i.id) abracos++;
  });
  await ate(() => fase() === 1, 400, "ele abrir os braços");
  j.teleport({ x: i.location.x + 1.5, y: Y + 1, z: i.location.z });
  const antes = abracos;
  await ate(() => fase() !== 1, 80, "ele fechar os braços");
  exigir(abracos > antes && fase() === 0, `quem ficou perto não foi abraçado (fase ${fase()})`);
  await ate(() => fase() === 1, 400, "ele abrir os braços de novo");
  j.teleport({ x: X + 0.5 - Math.sign(i.location.x - X || 1) * 8, y: Y + 1, z: Z + 0.5 });
  await ate(() => fase() === 2, 80, "ele cansar");
  const cansado = await golpe();
  log(`golpe de 20: no couro ${couro}, cansado ${cansado}`);
  exigir(Math.round(couro) === 7 && Math.round(cansado) === 35, "o dano do Ipupiara está errado");
  await ate(() => fase() === 0, 160, "ele voltar a atacar");
  for (let k = 0; k < 6 && i.isValid; k++) {
    i.applyDamage(400, { cause: "entityAttack", damagingEntity: j });
    await system.waitTicks(12);
  }
  await system.waitTicks(20);
  exigir(evento(j, "ipupiara") === 1, "a missão do Ipupiara não contou");
  const bigode = quantos(j, "am:bigode_ipupiara") + dim().getEntities({ type: "minecraft:item" }).filter((e) => e.getComponent("minecraft:item").itemStack.typeId === "am:bigode_ipupiara").length;
  exigir(bigode > 0, "ele não deixou o bigode");
  j.teleport({ x: X + 0.5, y: Y + 1, z: Z + 2.5 });
  await system.waitTicks(60);
  exigir(!dim().getEntities({ type: "am:ipupiara" }).some((e) => e.isValid && e.getComponent("minecraft:health").currentValue > 0), "ele voltou cedo demais");
  // Volta pelo redemoinho.
  j.teleport({ x: X + 0.5, y: Y + 0.2, z: Z + 10.5 });
  await ate(() => j.location.y > 50, 100, "voltar pelo redemoinho");
  log(`de volta em ${JSON.stringify(j.location)}`);
  exigir(Math.hypot(j.location.x - p.x, j.location.z - p.z) < 4, "voltou para o lugar errado");
  log("PASSOU encante");
});

// ---------------------------------------------------------------- pacote 7
const est = (b, n) => dim().getBlock(b).permutation.getState(n);
teste("seringal", 3600, async (t) => {
  const { j, chave, X, Y, Z } = await ir(t, "seringal");
  await system.waitTicks(20);
  mapa("de cima (sem telhado)", X, Z, 17, Y, Y + 4);
  const troncos = achar("am:seringueira", X, Y, Z, 17), pes = new Set(troncos.map((p) => `${p.x},${p.z}`));
  log(`troncos ${troncos.length} em ${pes.size} árvores; folhas ${achar("minecraft:jungle_leaves", X, Y + 6, Z, 17).length}`);
  exigir(pes.size >= 5, "poucas seringueiras");
  exigir(achar("am:defumador", X, Y, Z, 8).length === 1 && achar("minecraft:campfire", X, Y, Z, 8).length === 1, "sem defumador");
  const bau = achar("minecraft:chest", X, Y, Z, 8);
  exigir(bau.length === 1 && dim().getBlock(bau[0]).getComponent("minecraft:inventory").container.getItem(0)?.typeId === "am:faca_seringa", "baú errado");
  exigir(dim().getEntities({ type: "am:seringueiro", location: { x: X, y: Y, z: Z }, maxDistance: 16 }).length === 1, "sem seringueiro");
  j.teleport({ x: X - 2.5, y: Y + 2, z: Z + 2.5 });
  await ate(() => world.getDynamicProperty(chave).endsWith(",v"), 200, "contar a visita");
  exigir(evento(j, "seringal") === 1, "a missão não contou");
  const cheia = troncos.find((p) => est(p, "am:corte") === 2);
  exigir(cheia && est(cheia, "am:tigela") === true, "nenhuma tigelinha cheia");
  j.teleport({ x: cheia.x + 0.5, y: cheia.y, z: cheia.z - 1.2 });
  await system.waitTicks(5);
  j.interactWithBlock(t.relativeBlockLocation(cheia), Direction.North);
  await system.waitTicks(10);
  exigir(quantos(j, "am:latex") === 2 && quantos(j, "am:tigelinha") === 1 && est(cheia, "am:corte") === 3, `colheita: ${quantos(j, "am:latex")} látex, corte ${est(cheia, "am:corte")}`);
  log("PASSOU seringal");
});

teste("borracha", 1600, async (t) => {
  const { j, na, bicho, dar } = await palco(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada");
  dim().runCommand("weather clear");
  dim().runCommand("time set noon");
  j.teleport(na(-7, 0, 0));
  const toca = async (p, lado = Direction.North) => {
    j.interactWithBlock(t.relativeBlockLocation(dim().getBlock(p).location), lado);
    await system.waitTicks(6);
  };
  const usar = (id, n = 1) => { dar(0, id, n); j.selectedSlotIndex = 0; };
  // Seis árvores de dois blocos; o corte vai no de baixo.
  const arvores = [-9, -8, -7, -6, -5, -4].map((x) => na(x, 0, 2));
  for (const p of arvores) for (const y of [0, 1]) dim().getBlock({ ...p, y: p.y + y }).setType("am:seringueira");
  for (const [i, p] of arvores.entries()) {
    usar("am:faca_seringa");
    await toca(p);
    exigir(est(p, "am:corte") === 1 && est(p, "am:lado") === 0, `corte ${i}: ${est(p, "am:corte")} lado ${est(p, "am:lado")}`);
    if (i === 0) {
      const faca = j.getComponent("minecraft:inventory").container.getItem(0);
      exigir(faca?.getComponent("minecraft:durability")?.damage === 1, "a faca não gastou");
      await toca({ ...p, y: p.y + 1 });
      exigir(est({ ...p, y: p.y + 1 }, "am:corte") === 0, "cortou duas vezes a mesma árvore");
    }
    usar("am:tigelinha", 2);
    await toca(p);
    exigir(est(p, "am:tigela") === true && quantos(j, "am:tigelinha") === 1, "não pendurou");
  }
  exigir(evento(j, "sangrar") >= 6, "a missão da sangria não contou");
  dar(0, undefined);
  // Defumador: sem fogo não aceita; com fogo, quatro camadas.
  const d = na(-7, 0, -2), fogo = na(-7, -1, -2);
  dim().getBlock(d).setType("am:defumador");
  usar("am:latex", 6);
  await toca(d, Direction.South);
  exigir(est(d, "am:pela") === 0 && quantos(j, "am:latex") === 6, "defumou sem fogo");
  dim().setBlockType(fogo, "minecraft:campfire");
  await system.waitTicks(4);
  for (let i = 0; i < 4; i++) await toca(d, Direction.South);
  exigir(est(d, "am:pela") === 4 && quantos(j, "am:latex") === 2, `péla ${est(d, "am:pela")}, látex ${quantos(j, "am:latex")}`);
  await toca(d, Direction.South);
  exigir(quantos(j, "am:pela_borracha") === 1 && evento(j, "defumar") === 1, "não tirou a péla");
  // Botas: a surucucu não machuca, a queda machuca metade.
  const vida = j.getComponent("minecraft:health"), eq = j.getComponent("minecraft:equippable");
  for (const e of j.getEffects()) j.removeEffect(e.typeId);
  const cobra = bicho("am:surucucu", 6, 6);
  const golpe = async (n, o) => { vida.setCurrentValue(20); const a = vida.currentValue; j.applyDamage(n, o); await system.waitTicks(14); return a - vida.currentValue; };
  const semBotas = await golpe(4, { cause: "entityAttack", damagingEntity: cobra }), veneno = !!j.getEffect("poison");
  j.removeEffect("poison");
  const quedaSem = await golpe(8, { cause: "fall" });
  eq.setEquipment("Feet", new ItemStack("am:botas_borracha", 1));
  const comBotas = await golpe(4, { cause: "entityAttack", damagingEntity: cobra }), veneno2 = !!j.getEffect("poison");
  const quedaCom = await golpe(8, { cause: "fall" });
  log(`surucucu: sem botas ${semBotas} (veneno ${veneno}), com botas ${comBotas} (veneno ${veneno2}); queda de 8: ${quedaSem} e ${quedaCom}`);
  exigir(semBotas > 0 && veneno && comBotas === 0 && !veneno2 && quedaCom < quedaSem, "as botas não protegeram");
  exigir(evento(j, "botas") === 1, "a missão das botas não contou");
  // A cobra de verdade ataca quem chega perto.
  eq.setEquipment("Feet", undefined);
  vida.setCurrentValue(20);
  cobra.teleport({ x: j.location.x + 1, y: j.location.y, z: j.location.z });
  await ate(() => vida.currentValue < 20, 200, "a surucucu dar o bote");
  cobra.remove();
  // Poronga: no escuro dá visão noturna e gasta; vazia, apaga; andiroba enche.
  dim().runCommand("time set midnight");
  const lampiao = new ItemStack("am:poronga", 1);
  eq.setEquipment("Head", lampiao);
  await ate(() => j.getEffect("night_vision"), 120, "a poronga acender");
  const gasto = () => { const s = eq.getEquipment("Head"); return s.getComponent("minecraft:durability").damage; };
  exigir(gasto() >= 1 && evento(j, "poronga") >= 1, "a poronga não gastou");
  lampiao.getComponent("minecraft:durability").damage = 599;
  eq.setEquipment("Head", lampiao);
  j.removeEffect("night_vision");
  await system.waitTicks(90);
  exigir(!j.getEffect("night_vision") && eq.getEquipment("Head"), "poronga vazia: acesa ou quebrou");
  usar("am:andiroba", 2);
  await system.waitTicks(2);
  j.useItemInSlot(0);
  await system.waitTicks(20);
  exigir(quantos(j, "am:andiroba") === 1 && gasto() < 420, `abastecer: ${quantos(j, "am:andiroba")} andirobas, gasto ${gasto()}`);
  // O leite enche com o tique do próprio bloco.
  await ate(() => arvores.some((p) => est(p, "am:corte") === 2), 1000, "uma tigelinha encher");
  const cheia = arvores.find((p) => est(p, "am:corte") === 2), tinha = quantos(j, "am:latex");
  j.teleport({ x: cheia.x, y: cheia.y, z: cheia.z - 1.6 });
  await system.waitTicks(4);
  await toca(cheia);
  exigir(quantos(j, "am:latex") > tinha && est(cheia, "am:corte") === 3, "não colheu");
  log("PASSOU borracha");
});

teste("bola", 1000, async (t) => {
  const { j, na, dar } = await palco(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada");
  dim().runCommand(`fill ${Math.floor(na(-9, 0, 0).x)} ${na(0, 0, 0).y} ${Math.floor(na(0, 0, -10).z)} ${Math.floor(na(9, 0, 0).x)} ${na(0, 6, 0).y} ${Math.floor(na(0, 0, 11).z)} air`);
  dim().runCommand(`fill ${Math.floor(na(-9, 0, 0).x)} ${na(0, 0, 0).y - 1} ${Math.floor(na(0, 0, 11).z)} ${Math.floor(na(-4, 0, 0).x)} ${na(0, 0, 0).y - 1} ${Math.floor(na(0, 0, 30).z)} grass_block`);
  dim().runCommand(`fill ${Math.floor(na(-9, 0, 0).x)} ${na(0, 0, 0).y} ${Math.floor(na(0, 0, 11).z)} ${Math.floor(na(-4, 0, 0).x)} ${na(0, 0, 0).y + 4} ${Math.floor(na(0, 0, 30).z)} air`);
  j.teleport(na(-7, 0, -10), { rotation: { x: 0, y: 0 } });
  j.lookAtLocation(t.relativeLocation(na(-7, 1, 10)));
  dar(0, "am:bola_borracha");
  j.selectedSlotIndex = 0;
  await system.waitTicks(10);
  j.useItemInSlot(0);
  await system.waitTicks(20);
  const bola = () => dim().getEntities({ type: "am:bola" })[0];
  exigir(bola() && !quantos(j, "am:bola_borracha"), "a bola não foi para o chão");
  const de = { ...bola().location }, chao = de.y;
  j.lookAtLocation(t.relativeLocation({ x: de.x, y: de.y + 1.2, z: de.z + 8 }));
  await system.waitTicks(2);
  bola().triggerEvent("am:toque");
  let alto = 0, desceu = false, quique = 0;
  const alturas = [];
  for (let i = 0; i < 160; i++) {
    await system.waitTicks(1);
    const h = bola().location.y - chao;
    alturas.push(h.toFixed(1));
    if (!desceu) alto = Math.max(alto, h);
    if (alto > 0.4 && h < 0.1) desceu = true;
    if (desceu) quique = Math.max(quique, h);
  }
  const p = bola().location, longe = Math.hypot(p.x - de.x, p.z - de.z);
  log(`chute: ${longe.toFixed(1)} blocos, altura ${alto.toFixed(1)}, quique ${quique.toFixed(1)}; ${alturas.slice(0, 60).join(" ")}`);
  exigir(longe >= 9 && quique > 0.15, "chute fraco ou sem quique");
  j.isSneaking = true;
  j.teleport({ x: p.x, y: p.y, z: p.z - 1.5 });
  await system.waitTicks(8);
  bola().triggerEvent("am:toque");
  await system.waitTicks(8);
  exigir(!bola() && quantos(j, "am:bola_borracha") === 1, "não pegou a bola de volta");
  log(`missão da bola: ${evento(j, "bola") ?? 0}`);
  log("PASSOU bola");
});

teste("mata7", 1600, async (t) => {
  const { j, na, bicho, dar } = await palco(t);
  await ate(() => j.getDynamicProperty("am:chegou"), 200, "a chegada");
  dim().runCommand("time set noon");
  j.teleport(na(-7, 0, 0));
  await system.waitTicks(5);
  // Cutia: enterra a castanha e nasce a muda.
  const c = bicho("am:cutia", -6, 2);
  c.triggerEvent("am:toque");
  await system.waitTicks(5);
  exigir(!evento(j, "cutia"), "plantou sem castanha");
  dar(5, "am:castanha", 3);
  c.triggerEvent("am:toque");
  await system.waitTicks(5);
  exigir(quantos(j, "am:castanha") === 2, "a cutia não pegou a castanha");
  await ate(() => evento(j, "cutia"), 500, "a cutia enterrar");
  exigir(achar("am:muda_castanheira", Math.floor(j.location.x), Math.floor(j.location.y), Math.floor(j.location.z), 20).length, "sem muda");
  c.remove();
  // Anta: com fruta, deixa montar.
  const a = bicho("am:anta", -7, 3);
  exigir(!a.getComponent("minecraft:rideable"), "a anta já nasce mansa");
  dar(6, "am:cupuacu", 2);
  a.triggerEvent("am:toque");
  await system.waitTicks(10);
  exigir(quantos(j, "am:cupuacu") === 1 && a.getComponent("minecraft:rideable"), "a anta não amansou");
  exigir(a.getComponent("minecraft:rideable").addRider(j), "não montou");
  await ate(() => evento(j, "anta"), 200, "contar o passeio");
  a.triggerEvent("am:cansar");
  await system.waitTicks(10);
  exigir(!a.getComponent("minecraft:rideable"), "a anta não cansou");
  a.remove();
  // Uirapuru: agachado e perto, ele canta e dá sorte.
  j.teleport(na(-7, 0, 0));
  const u = bicho("am:uirapuru", -7, 3);
  j.isSneaking = true;
  await ate(() => evento(j, "uirapuru"), 300, "ouvir o uirapuru");
  exigir(!u.isValid && j.getDynamicProperty("am:sorte_ate") > world.getAbsoluteTime(), "uirapuru sem sorte");
  j.isSneaking = false;
  // Mãe da Seringueira: abençoa quem respeita; o leite dobra.
  j.setDynamicProperty("am:respeito", 4);
  dim().runCommand("time set 23500");
  const m = bicho("am:mae_seringueira", -7, 3);
  m.triggerEvent("am:conversa");
  await system.waitTicks(10);
  exigir(evento(j, "mae_seringueira") === 1 && j.getDynamicProperty("am:leite_ate") > world.getAbsoluteTime(), "sem bênção");
  dim().runCommand("time set noon");
  await ate(() => !m.isValid, 400, "a Mãe ir embora de dia");
  // Muda de seringueira cresce com farinha de osso.
  const p = na(-7, 0, 4);
  dim().runCommand(`fill ${Math.floor(p.x) - 3} ${p.y} ${Math.floor(p.z) - 3} ${Math.floor(p.x) + 3} ${p.y + 14} ${Math.floor(p.z) + 3} air`);
  dim().getBlock(p).setType("am:muda_seringueira");
  j.teleport(na(-7, 0, 2));
  dar(0, "minecraft:bone_meal", 40);
  j.selectedSlotIndex = 0;
  await system.waitTicks(4);
  for (let i = 0; i < 30 && dim().getBlock(p).typeId !== "am:seringueira"; i++) {
    j.interactWithBlock(t.relativeBlockLocation(dim().getBlock(p).location), Direction.North);
    await system.waitTicks(4);
  }
  exigir(dim().getBlock(p).typeId === "am:seringueira", `a muda não cresceu: ${dim().getBlock(p).typeId}`);
  log("PASSOU mata7");
});

teste("onca_boi", 1600, async (t) => {
  const { j, bicho } = await palco(t);
  dim().runCommand("time set midnight");
  j.addEffect("resistance", 20000, { amplifier: 4 });
  const a = bicho("am:onca_boi", 0, 6), b = bicho("am:onca_boi", 4, 6);
  const fase = (e) => e.getComponent("minecraft:variant")?.value, vida = (e) => e.getComponent("minecraft:health").currentValue;
  await ate(() => [fase(a), fase(b)].sort().join() === "0,2", 100, () => `os turnos: ${fase(a)} ${fase(b)}`);
  const golpe = async (e) => { const v = vida(e); e.applyDamage(8, { cause: "entityAttack", damagingEntity: j }); await system.waitTicks(1); return v - vida(e); };
  const caca = fase(a) === 0 ? a : b, dorme = caca === a ? b : a;
  const g1 = await golpe(caca), g2 = await golpe(dorme);
  log(`golpe de 8: caçando ${g1}, deitada ${g2}`);
  exigir(g1 === 2 && g2 === 12, "o dano da Onça-boi está errado");
  const onde = { ...dorme.location };
  await system.waitTicks(40);
  log(`deitada recuperou para ${vida(dorme)}; andou ${Math.hypot(dorme.location.x - onde.x, dorme.location.z - onde.z).toFixed(1)}`);
  await ate(() => fase(caca) === 2 && fase(dorme) === 0, 250, "a troca de turno");
  caca.applyDamage(900, { cause: "entityAttack", damagingEntity: j });
  await ate(() => fase(dorme) === 1, 100, "a viúva ficar furiosa");
  exigir(!evento(j, "onca_boi"), "contou antes da hora");
  await system.waitTicks(12);
  const g3 = await golpe(dorme);
  exigir(g3 === 8, `viúva: ${g3}`);
  await system.waitTicks(12);
  dorme.applyDamage(900, { cause: "entityAttack", damagingEntity: j });
  await ate(() => evento(j, "onca_boi"), 60, "contar a vitória");
  await system.waitTicks(20);
  const cascos = dim().getEntities({ type: "minecraft:item" }).filter((e) => e.getComponent("minecraft:item").itemStack.typeId === "am:casco_onca_boi").length + quantos(j, "am:casco_onca_boi");
  exigir(cascos >= 1, "sem casco");
  log("PASSOU onca_boi");
});
