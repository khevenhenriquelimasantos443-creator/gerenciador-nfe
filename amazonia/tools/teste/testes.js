// Testes com jogador simulado (GameTest) no servidor Bedrock. Não vão no add-on.
// tools/teste/rodar.py junta este arquivo a uma cópia do BP já compilado, então aqui dá para importar os scripts de verdade.
import { BlockVolume, Direction, GameMode, ItemStack, system, world } from "@minecraft/server";
import { register } from "@minecraft/server-gametest";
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
  jungle_log: "O", ladder: "H", telha_palha: "^", chest: "B", rede: "R", vaso_marajoara: "V", lantern: "i", jungle_leaves: "*", vine: "'", water: "~" };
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
  const chave = `am:lugar:${Math.floor(x / 256)},${Math.floor(z / 256)}`;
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
