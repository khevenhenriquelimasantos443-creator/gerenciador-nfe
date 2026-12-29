// Testes com jogador simulado (GameTest) para o servidor Bedrock. Não vão no add-on.
// Rodar no console do servidor (tools/testar-servidor.mjs explica):
//   execute positioned <x> 46 <z> run gametest run pouso:<nome>
// Cada teste usa a estrutura pouso:vazio (8x6x8, chão de pedra em y 0). Coordenadas relativas a ela.
import { BlockPermutation, BlockVolume, Direction, EnchantmentTypes, EquipmentSlot, GameMode, ItemStack, Potions, system, world } from "@minecraft/server";
import { register } from "@minecraft/server-gametest";

const log = (m) => console.warn(`[TESTE] ${m}`);
const quantos = (j, id) => {
  const inv = j.getComponent("minecraft:inventory").container;
  let n = 0;
  for (let s = 0; s < inv.size; s++) if (inv.getItem(s)?.typeId === id) n += inv.getItem(s).amount;
  return n;
};
function teste(nome, ticks, fn) {
  register("pouso", nome, (t) => {
    try {
      fn(t)?.catch?.((e) => t.fail(`${e}`)); // a função pode ser async (com await t.idle(ticks))
    } catch (e) {
      t.fail(`${e}`);
    }
  })
    .structureName("pouso:vazio")
    .maxTicks(ticks);
}
// Pergunta algo ao espião, que roda dentro do add-on (tools/teste/espiao.js): dados salvos e funções que daqui não se veem.
const perguntas = new Map();
system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id !== "espiao:resposta") return;
  const [n, r] = JSON.parse(message);
  perguntas.get(n)?.(r);
  perguntas.delete(n);
});
const espiar = (codigo, j) => new Promise((certo, errado) => {
  const n = perguntas.size + Math.random();
  perguntas.set(n, (r) => (r.erro ? errado(new Error(`espião: ${r.erro} em ${codigo.slice(0, 80)}`)) : certo(r.v)));
  system.sendScriptEvent("espiao:pergunta", JSON.stringify([n, j?.id, codigo]));
});
// O chão da estrutura fica em y 1: o robô nasce em cima dele (em y 1 ele às vezes sufocava dentro da pedra).
const robo = (t, pos = { x: 1, y: 1, z: 1 }) => t.spawnSimulatedPlayer({ ...pos, y: Math.max(pos.y, 2) }, "Robo", GameMode.Survival);

// O avião aparece com o primeiro jogador: procura o painel, o baú e as portas em volta.
teste("aviao", 1200, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const p0 = { x: Math.floor(j.location.x), y: Math.floor(j.location.y), z: Math.floor(j.location.z) };
  t.runAfterDelay(400, () => {
    const dim = world.getDimension("overworld");
    const achados = { painel: [], bau: [], portas: 0, lanternas: 0 };
    for (let x = p0.x - 95; x <= p0.x + 10; x++)
      for (let z = p0.z - 5; z <= p0.z + 60; z++)
        for (let y = p0.y - 2; y <= p0.y + 6; y++) {
          const b = dim.getBlock({ x, y, z });
          if (!b) continue;
          if (b.typeId === "cl:painel_nave") achados.painel.push(`${x - p0.x},${y - p0.y},${z - p0.z} ${b.permutation.getState("minecraft:cardinal_direction")}`);
          if (b.typeId === "minecraft:chest") {
            const c = b.getComponent("inventory").container;
            const itens = [];
            for (let k = 0; k < c.size; k++) if (c.getItem(k)) itens.push(`${c.getItem(k).typeId.replace("minecraft:", "")}×${c.getItem(k).amount}`);
            achados.bau.push(`${x - p0.x},${y - p0.y},${z - p0.z} ${itens.join(" ")}`);
          }
          if (b.typeId === "minecraft:spruce_door") achados.portas++;
        }
    log(`avião: ${JSON.stringify(achados)}`);
    t.assert(achados.painel.length === 1, "painel da nave");
    t.assert(achados.bau.length === 1, "baú de suprimentos");
    t.assert(achados.portas === 6, `portas: ${achados.portas} metades (esperava 6)`);
    t.succeed();
  });
});

// 1.16.0: ferramenta do Minecraft na mão dá Cansaço e cada bloco gasta 8; o subsolo do mundo plano novo é arenito.
teste("vanilla", 400, (t) => {
  const j = robo(t, { x: 1.5, y: 1, z: 1.5 });
  j.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("minecraft:iron_pickaxe", 1));
  j.selectedSlotIndex = 0;
  t.setBlockType("minecraft:sandstone", { x: 3, y: 1, z: 1 });
  const dim = world.getDimension("overworld");
  const p = t.worldBlockLocation({ x: 0, y: 0, z: 0 });
  const camadas = [-60, -20, 0, 20, 39, 40, 44].map((y) => `${y}:${dim.getBlock({ x: p.x - 20, y, z: p.z - 20 })?.typeId.replace("minecraft:", "")}`);
  log(`vanilla: camadas ${camadas.join(" ")}`);
  t.runAfterDelay(30, () => {
    const ef = j.getEffect("mining_fatigue");
    log(`vanilla: cansaço=${ef ? `${ef.amplifier}/${ef.duration}` : "nenhum"}`);
    t.assert(!!ef, "sem cansaço com a picareta de ferro");
    j.lookAtBlock({ x: 3, y: 1, z: 1 });
    j.breakBlock({ x: 3, y: 1, z: 1 }, Direction.North);
  });
  t.runAfterDelay(300, () => {
    const i = j.getComponent("minecraft:inventory").container.getItem(0);
    const d = i?.getComponent("minecraft:durability");
    log(`vanilla: bloco=${t.getBlock({ x: 3, y: 1, z: 1 }).typeId} dano=${d?.damage}/${d?.maxDurability}`);
    t.assert(t.getBlock({ x: 3, y: 1, z: 1 }).isAir, "não quebrou o arenito");
    t.assert(d && d.damage >= 8, "não gastou 8");
    t.succeed();
  });
});

// Medição de desempenho: 3 jogadores parados por ~6 min; o relatório sai com /scriptevent cl:teste_perfil.
teste("perfil", 7400, (t) => {
  const js = [robo(t, { x: 1.5, y: 1, z: 1.5 }), robo(t, { x: 5.5, y: 1, z: 1.5 }), robo(t, { x: 3.5, y: 1, z: 5.5 })];
  t.runAfterDelay(7300, () => {
    log(`perfil: ${js.length} jogadores`);
    t.succeed();
  });
});

// 1.17.0: testado que a geração natural (feature rules) não roda na dimensão da Lua (gerador vazio, bioma ocean).

// 1.18.0: Powah! — Furnator queima carvão do baú, a energia vai pelo cabo para a célula, e a haste leva para o Orbe,
// que faz Aço Energizado de ferro e ouro.
teste("powah", 700, (t) => {
  const j = robo(t, { x: 4.5, y: 1, z: 5.5 });
  t.setBlockType("cl:furnator_nitro", { x: 1, y: 1, z: 1 });
  t.setBlockType("minecraft:chest", { x: 1, y: 2, z: 1 });
  t.getBlock({ x: 1, y: 2, z: 1 }).getComponent("inventory").container.addItem(new ItemStack("minecraft:coal", 16));
  t.setBlockType("cl:cabo_powah_nitro", { x: 2, y: 1, z: 1 });
  t.setBlockType("cl:celula_powah_basico", { x: 3, y: 1, z: 1 });
  t.setBlockType("cl:cabo_powah_nitro", { x: 4, y: 1, z: 1 });
  t.setBlockType("cl:haste_energizadora_basico", { x: 4, y: 1, z: 2 });
  t.setBlockType("cl:orbe_energizador", { x: 4, y: 1, z: 4 });
  const inv = j.getComponent("minecraft:inventory").container;
  ["minecraft:iron_ingot", "minecraft:gold_ingot"].forEach((id, k) => {
    t.runAfterDelay(10 + k * 10, () => {
      inv.setItem(0, new ItemStack(id, 1));
      j.selectedSlotIndex = 0;
      j.lookAtBlock({ x: 4, y: 1, z: 4 });
      log(`powah: tocou o orbe com ${id}: ${j.interactWithBlock({ x: 4, y: 1, z: 4 }, Direction.North)}`);
    });
  });
  t.runAfterDelay(600, () => {
    const carvao = noBau(bau(t, { x: 1, y: 2, z: 1 }), "minecraft:coal");
    inv.setItem(0, undefined);
    j.lookAtBlock({ x: 4, y: 1, z: 4 });
    log(`powah: tocou o orbe de mão vazia: ${j.interactWithBlock({ x: 4, y: 1, z: 4 }, Direction.North)}`);
    t.runAfterDelay(5, () => {
      const aco = quantos(j, "cl:aco_energizado");
      log(`powah: carvão no baú=${carvao}/16 aço energizado=${aco}`);
      t.assert(carvao < 16, "o Furnator não queimou");
      t.assert(aco === 2, "o Orbe não fez o aço");
      t.succeed();
    });
  });
});

// 1.19.0: Reator do Powah! montado pelo robô (36 blocos), com uraninita e água; o Funil carrega uma bateria na rede.
teste("powah_reator", 700, (t) => {
  const j = robo(t, { x: 2.5, y: 2, z: 5.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  t.setBlockType("cl:cabo_powah_basico", { x: 4, y: 2, z: 2 });
  t.setBlockType("cl:celula_powah_basico", { x: 5, y: 2, z: 2 });
  t.setBlockType("cl:cabo_powah_basico", { x: 5, y: 3, z: 2 });
  t.setBlockType("cl:funil_energia_basico", { x: 6, y: 3, z: 2 });
  t.setBlockType("minecraft:chest", { x: 6, y: 2, z: 2 });
  bau(t, { x: 6, y: 2, z: 2 }).addItem(new ItemStack("cl:bateria_pw_inicial", 1));
  // O núcleo posto direto; tocar nele com 35 Reatores no inventário monta o resto (como pôr o bloco à mão).
  t.setBlockType("cl:reator_basico", { x: 2, y: 2, z: 2 });
  t.runAfterDelay(5, () => {
    inv.setItem(1, new ItemStack("cl:reator_basico", 35));
    inv.setItem(0, undefined);
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 2, y: 2, z: 2 });
    j.interactWithBlock({ x: 2, y: 2, z: 2 }, Direction.North);
  });
  ["cl:uraninita", "cl:uraninita", "cl:uraninita", "cl:uraninita", "minecraft:water_bucket"].forEach((id, k) => t.runAfterDelay(20 + k * 5, () => {
    inv.setItem(0, new ItemStack(id, 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 2, y: 2, z: 2 });
    j.interactWithBlock({ x: 2, y: 2, z: 2 }, Direction.North);
  }));
  t.runAfterDelay(650, () => {
    let partes = 0;
    for (let x = 1; x <= 3; x++) for (let y = 2; y <= 5; y++) for (let z = 1; z <= 3; z++) if (t.getBlock({ x, y, z }).typeId === "cl:reator_basico") partes++;
    const c = bau(t, { x: 6, y: 2, z: 2 });
    let b;
    for (let k = 0; k < c.size; k++) if (c.getItem(k)) b = c.getItem(k);
    log(`powah_reator: baú ${t.getBlock({ x: 6, y: 2, z: 2 }).typeId} funil ${t.getBlock({ x: 6, y: 3, z: 2 }).typeId} item ${b?.typeId}`);
    log(`powah_reator: blocos do reator=${partes} sobraram no inventário=${quantos(j, "cl:reator_basico")} bateria=${JSON.stringify(b?.getLore())}`);
    t.assert(partes === 36, "o reator não montou");
    t.assert(!!(b && b.getLore()[0] && !b.getLore()[0].startsWith("§70 RF")), "a bateria não carregou");
    t.succeed();
  });
});

teste("varal", 200, (t) => {
  const j = robo(t);
  t.setBlockType("cl:varal", { x: 3, y: 1, z: 1 });
  j.giveItem(new ItemStack("minecraft:rotten_flesh", 3), true);
  t.runAfterDelay(10, () => {
    j.lookAtBlock({ x: 3, y: 1, z: 1 });
    j.interactWithBlock({ x: 3, y: 1, z: 1 }, Direction.North);
    j.interactWithBlock({ x: 3, y: 1, z: 1 }, Direction.North);
    t.runAfterDelay(10, () => {
      const n = t.getBlock({ x: 3, y: 1, z: 1 }).permutation.getState("cl:pendurado");
      log(`varal: pendurado=${n}, carne na mão=${quantos(j, "minecraft:rotten_flesh")}`);
      t.assert(n === 2, `esperava 2 pendurados, veio ${n}`);
      t.succeed();
    });
  });
});

teste("cinzel", 200, (t) => {
  const j = robo(t);
  t.setBlockType("cl:marmore", { x: 3, y: 1, z: 1 });
  j.giveItem(new ItemStack("cl:cinzel", 1), true);
  t.runAfterDelay(10, () => {
    j.useItemInSlotOnBlock(j.selectedSlotIndex, { x: 3, y: 1, z: 1 }, Direction.North);
    t.runAfterDelay(10, () => {
      const id = t.getBlock({ x: 3, y: 1, z: 1 }).typeId;
      log(`cinzel: ${id}`);
      t.assert(id === "cl:marmore_liso", `virou ${id}`);
      t.succeed();
    });
  });
});

teste("caldeirao", 200, (t) => {
  const j = robo(t);
  t.setBlockType("minecraft:magma", { x: 3, y: 1, z: 1 });
  t.setBlockPermutation(BlockPermutation.resolve("minecraft:cauldron", { fill_level: 6, cauldron_liquid: "water" }), { x: 3, y: 2, z: 1 });
  j.giveItem(new ItemStack("minecraft:glass_bottle", 2), true);
  t.runAfterDelay(10, () => {
    j.useItemInSlotOnBlock(j.selectedSlotIndex, { x: 3, y: 2, z: 1 }, Direction.Up);
    t.runAfterDelay(10, () => {
      const boa = quantos(j, "cl:agua_boa"), salgada = quantos(j, "minecraft:potion");
      log(`caldeirão: água boa=${boa}, garrafa do jogo=${salgada}, nível=${t.getBlock({ x: 3, y: 2, z: 1 }).permutation.getState("fill_level")}`);
      t.assert(boa === 1, "não deu água boa");
      t.succeed();
    });
  });
});

teste("nether", 200, (t) => {
  const j = robo(t);
  t.setBlockType("minecraft:obsidian", { x: 3, y: 1, z: 1 });
  j.giveItem(new ItemStack("minecraft:flint_and_steel", 1), true);
  t.runAfterDelay(10, () => {
    j.useItemInSlotOnBlock(j.selectedSlotIndex, { x: 3, y: 1, z: 1 }, Direction.Up);
    t.runAfterDelay(10, () => {
      const cima = t.getBlock({ x: 3, y: 2, z: 1 }).typeId;
      log(`nether: em cima da obsidiana = ${cima}`);
      t.assert(cima === "minecraft:air", `acendeu: ${cima}`);
      t.succeed();
    });
  });
});

teste("estante", 200, (t) => {
  const j = robo(t);
  t.setBlockType("cl:estante", { x: 3, y: 1, z: 1 });
  j.giveItem(new ItemStack("minecraft:book", 3), true);
  t.runAfterDelay(10, () => {
    j.interactWithBlock({ x: 3, y: 1, z: 1 }, Direction.North);
    t.runAfterDelay(10, () => {
      const n = quantos(j, "minecraft:book");
      log(`estante: livros na mão = ${n}`);
      t.assert(n === 2, `esperava 2 livros, ficou ${n}`);
      t.succeed();
    });
  });
});

teste("lampada", 200, (t) => {
  const j = robo(t);
  t.setBlockType("cl:lampada_azul", { x: 3, y: 1, z: 1 });
  t.runAfterDelay(10, () => {
    j.interactWithBlock({ x: 3, y: 1, z: 1 }, Direction.North);
    t.runAfterDelay(10, () => {
      const aceso = t.getBlock({ x: 3, y: 1, z: 1 }).permutation.getState("cl:aceso");
      log(`lâmpada azul: aceso=${aceso}`);
      t.assert(aceso === true, "não acendeu");
      t.succeed();
    });
  });
});

teste("torre", 400, (t) => {
  world.setTimeOfDay(18000);
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x: 1, y: 1, z: 1 });
  t.setBlockType("cl:torre_defesa", { x: 2, y: 1, z: 1 });
  const z = t.spawn("minecraft:husk", { x: 6, y: 1, z: 6 });
  const vida0 = z.getComponent("health").currentValue;
  t.runAfterDelay(100, () => {
    const viva = z.isValid;
    const vida = viva ? z.getComponent("health").currentValue : 0;
    log(`torre: husk ${vida0} -> ${vida} (vivo: ${viva}); carga da bateria = ${t.getBlock({ x: 1, y: 1, z: 1 }).permutation.getState("cl:carga")}`);
    world.setTimeOfDay(6000);
    t.assert(vida < vida0, "a torre não atirou");
    t.succeed();
  });
});

teste("saco", 300, (t) => {
  world.setTimeOfDay(15000);
  for (const m of world.getDimension("overworld").getEntities({ families: ["monster"] })) m.remove();
  const j = robo(t);
  t.runAfterDelay(10, () => {
    j.useItem(new ItemStack("cl:saco_dormir", 1));
    t.runAfterDelay(60, () => {
      const hora = world.getTimeOfDay();
      log(`saco de dormir: hora = ${hora}`);
      t.assert(hora < 2000, `não pulou a noite (${hora})`);
      t.succeed();
    });
  });
});

teste("celula", 400, (t) => {
  const j = robo(t);
  t.setBlockType("cl:celula_energia_basica", { x: 3, y: 1, z: 1 });
  t.runAfterDelay(10, () => {
    j.breakBlock({ x: 3, y: 1, z: 1 }, Direction.North);
    t.runAfterDelay(240, () => {
      log(`célula: o bloco agora é ${t.getBlock({ x: 3, y: 1, z: 1 }).typeId}`);
      const n = world.getDimension("overworld").getEntities({ type: "minecraft:item", location: t.worldBlockLocation({ x: 3, y: 1, z: 1 }), maxDistance: 4 })
        .filter((e) => e.getComponent("item").itemStack.typeId === "cl:celula_energia_basica").length;
      const mochila = quantos(j, "cl:celula_energia_basica");
      log(`célula quebrada: ${n} no chão, ${mochila} na mochila do robô`);
      t.assert(n + mochila === 1, `esperava 1 célula, veio ${n + mochila}`);
      t.succeed();
    });
  });
});

teste("ferro_comprimido", 300, (t) => {
  t.spawnItem(new ItemStack("minecraft:iron_ingot", 10), { x: 4, y: 1.5, z: 4 });
  t.runAfterDelay(20, () => {
    t.spawn("minecraft:tnt", { x: 4, y: 1, z: 4 });
    t.runAfterDelay(120, () => {
      const itens = world.getDimension("overworld").getEntities({ type: "minecraft:item", location: t.worldBlockLocation({ x: 4, y: 1, z: 4 }), maxDistance: 10 }).map((e) => e.getComponent("item").itemStack);
      log(`depois da explosão: ${itens.map((i) => `${i.typeId} x${i.amount}`).join(", ") || "nada"}`);
      t.assert(itens.some((i) => i.typeId === "cl:lingote_ferro_comprimido"), "não virou ferro comprimido");
      t.succeed();
    });
  });
});

// 1.3.0 ---------------------------------------------------------------
const bau = (t, pos) => t.getBlock(pos).getComponent("inventory").container;
const noBau = (c, id) => {
  let n = 0;
  for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === id) n += c.getItem(s).amount;
  return n;
};

teste("refinaria", 400, (t) => {
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x: 1, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 2, y: 1, z: 1 });
  t.setBlockType("cl:refinaria", { x: 2, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 2, y: 3, z: 1 });
  bau(t, { x: 2, y: 3, z: 1 }).addItem(new ItemStack("cl:balde_petroleo", 1));
  t.runAfterDelay(250, () => {
    const n = noBau(bau(t, { x: 2, y: 1, z: 1 }), "cl:balde_combustivel");
    log(`refinaria: combustível no baú de baixo = ${n}`);
    t.assert(n === 1, "não refinou");
    t.succeed();
  });
});

teste("pedreira", 400, (t) => {
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x: 2, y: 1, z: 0 });
  t.setBlockPermutation(BlockPermutation.resolve("cl:pedreira", { "minecraft:cardinal_direction": "north" }), { x: 3, y: 1, z: 0 });
  t.setBlockType("minecraft:chest", { x: 3, y: 2, z: 0 });
  t.setBlockType("minecraft:cobblestone", { x: 3, y: 1, z: 2 });
  t.setBlockType("minecraft:iron_ore", { x: 4, y: 1, z: 3 });
  t.runAfterDelay(250, () => {
    const c = bau(t, { x: 3, y: 2, z: 0 });
    const pedra = noBau(c, "minecraft:cobblestone"), ferro = noBau(c, "minecraft:raw_iron");
    const pb = t.getBlock({ x: 3, y: 1, z: 0 });
    log(`pedreira: pedra=${pedra} ferro bruto=${ferro}; bloco em (3,1,2) = ${t.getBlock({ x: 3, y: 1, z: 2 }).typeId}; virada=${pb.permutation.getState("minecraft:cardinal_direction")} em ${pb.x},${pb.y},${pb.z}; (3,1,2) mundo=${JSON.stringify(t.worldBlockLocation({ x: 3, y: 1, z: 2 }))}`);
    t.assert(pedra + ferro >= 4, "a pedreira não cavou");
    t.succeed();
  });
});

teste("elevador", 200, (t) => {
  t.setBlockType("cl:elevador", { x: 2, y: 1, z: 2 });
  t.setBlockType("cl:elevador", { x: 2, y: 4, z: 2 });
  const j = robo(t, { x: 2.5, y: 2, z: 2.5 });
  t.runAfterDelay(20, () => {
    const y0 = j.location.y;
    const em = world.getDimension("overworld").getBlock({ x: Math.floor(j.location.x), y: Math.floor(j.location.y - 0.1), z: Math.floor(j.location.z) });
    log(`elevador: em cima de ${em?.typeId}, no chão=${j.isOnGround}`);
    let pulou = 0;
    const id = system.runInterval(() => { if (j.isJumping) pulou++; }, 1);
    t.runAfterDelay(15, () => system.clearRun(id));
    j.jump();
    t.runAfterDelay(16, () => log(`elevador: isJumping visto em ${pulou} ticks`));
    t.runAfterDelay(20, () => {
      log(`elevador: y ${y0.toFixed(1)} -> ${j.location.y.toFixed(1)}`);
      t.assert(j.location.y - y0 > 2.5, "não subiu");
      t.succeed();
    });
  });
});

teste("tumulo", 200, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  t.runAfterDelay(10, () => {
    j.giveItem(new ItemStack("minecraft:diamond", 5), false);
    j.giveItem(new ItemStack("minecraft:iron_ingot", 7), false);
    const onde = { x: Math.floor(j.location.x), y: Math.floor(j.location.y), z: Math.floor(j.location.z) };
    j.kill();
    t.runAfterDelay(20, () => {
      const b = world.getDimension("overworld").getBlock(onde);
      log(`túmulo: bloco onde morreu = ${b?.typeId}`);
      t.assert(b?.typeId === "cl:tumulo", "não fez túmulo");
      t.succeed();
    });
  });
});

// 1.3.2: o petróleo é "líquido": sem colisão, pega com balde e despeja com o balde cheio.
teste("petroleo", 300, (t) => {
  t.setBlockType("cl:petroleo", { x: 3, y: 1, z: 3 });
  t.setBlockType("cl:petroleo", { x: 3, y: 2, z: 3 });
  t.setBlockType("cl:petroleo", { x: 5, y: 1, z: 1 });
  const caiu = robo(t, { x: 3, y: 4, z: 3 });
  const j = robo(t, { x: 1, y: 1, z: 1 });
  j.giveItem(new ItemStack("minecraft:bucket", 1), true);
  t.runAfterDelay(40, () => {
    const y = caiu.location.y - t.worldBlockLocation({ x: 0, y: 0, z: 0 }).y;
    log(`petróleo: robô que caiu em cima está em y ${y.toFixed(2)} (em cima do petróleo ficaria em 3)`);
    j.lookAtBlock({ x: 5, y: 1, z: 1 });
    j.useItemInSlotOnBlock(j.selectedSlotIndex, { x: 5, y: 1, z: 1 }, Direction.West);
    t.runAfterDelay(10, () => {
      const pegou = quantos(j, "cl:balde_petroleo"), bloco = t.getBlock({ x: 5, y: 1, z: 1 }).typeId;
      log(`petróleo: balde cheio=${pegou}, bloco agora=${bloco}`);
      // Nesta área de teste a altura 1 é o chão de pedra: despeja em cima dele, na altura 2.
      j.lookAtBlock({ x: 5, y: 1, z: 2 });
      j.useItemInSlotOnBlock(j.selectedSlotIndex, { x: 5, y: 1, z: 2 }, Direction.Up);
      t.runAfterDelay(10, () => {
        const despejou = t.getBlock({ x: 5, y: 2, z: 2 }).typeId;
        log(`petróleo: despejou=${despejou}, balde vazio=${quantos(j, "minecraft:bucket")}`);
        t.assert(y < 2.5, `não afundou no petróleo (y ${y})`);
        t.assert(pegou === 1 && bloco === "minecraft:air", "o balde não pegou o petróleo");
        t.assert(despejou === "cl:petroleo", "o balde não despejou");
        t.succeed();
      });
    });
  });
});

// 1.3.7: de dia nada nasce na superfície (só o que o add-on põe); o camelo-zumbi some sempre.
teste("dia", 200, (t) => {
  world.setTimeOfDay(6000);
  const solto = t.spawn("minecraft:husk", { x: 2, y: 2, z: 2 });
  const doAddon = t.spawn("minecraft:husk", { x: 5, y: 2, z: 5 });
  doAddon.addTag("cl:do_addon");
  const camelo = t.spawn("minecraft:camel_husk", { x: 4, y: 2, z: 2 });
  const coelho = t.spawn("minecraft:rabbit", { x: 2, y: 2, z: 5 });
  t.runAfterDelay(20, () => {
    log(`dia: husk solto=${solto.isValid} husk do add-on=${doAddon.isValid} camelo-zumbi=${camelo.isValid} coelho=${coelho.isValid}`);
    t.assert(!solto.isValid, "o husk que nasceu de dia ficou");
    t.assert(doAddon.isValid, "sumiu o husk posto pelo add-on");
    t.assert(!camelo.isValid, "o camelo-zumbi ficou");
    t.succeed();
  });
});

// 1.6.0: a Lua (terreno gerado por script) e o oxigênio. O jogador simulado não carrega chunks na dimensão nova,
// então o teste abre uma ticking area lá. Sem oxigênio no tanque (dados de item são de cada pacote, o teste não
// consegue encher), quem está de máscara e equipamento sufoca: 2 de dano a cada 5 s.
teste("lua", 600, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const eq = j.getComponent("minecraft:equippable");
  eq.setEquipment("Head", new ItemStack("cl:mascara_oxigenio", 1));
  eq.setEquipment("Chest", new ItemStack("cl:equipamento_oxigenio", 1));
  j.getComponent("minecraft:inventory").container.setItem(9, new ItemStack("cl:tanque_oxigenio_leve", 1));
  const lua = world.getDimension("cl:lua");
  try { lua.runCommand("tickingarea add -16 0 -16 31 0 31 lua_teste true"); } catch (e) { log(`tickingarea: ${e}`); }
  j.teleport({ x: 8.5, y: 120, z: 8.5 }, { dimension: lua });
  const vida0 = j.getComponent("health").currentValue;
  let sufocou = 0;
  const ouvinte = world.afterEvents.entityHurt.subscribe((ev) => {
    if (ev.hurtEntity.id === j.id && (ev.damageSource.cause === "suffocation" || ev.damageSource.cause === "drowning")) sufocou += ev.damage;
  });
  t.runAfterDelay(300, () => {
    world.afterEvents.entityHurt.unsubscribe(ouvinte);
    const carregado = lua.isChunkLoaded({ x: 8, y: 0, z: 8 });
    const topo = carregado ? lua.getTopmostBlock({ x: 8, z: 8 }) : undefined;
    const fundo = carregado ? lua.getBlock({ x: 0, y: 0, z: 0 })?.typeId : undefined;
    let minerios = 0;
    if (carregado) for (let y = 1; y < 60; y++) for (let x = 0; x < 16; x++) { const b = lua.getBlock({ x, y, z: 4 })?.typeId ?? ""; if (b.startsWith("cl:minerio")) minerios++; }
    // 1.41.0: os bolsões novos do Galacticraft 5 (basalto, ardósia e safira lunar) no chunk inteiro.
    const gc5 = {};
    if (carregado) for (let y = 1; y < 45; y++) for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
      const b = lua.getBlock({ x, y, z })?.typeId ?? "";
      if (b === "cl:basalto_lunar" || b === "cl:ardosia_lunar" || b === "cl:minerio_safira_lunar") gc5[b] = (gc5[b] ?? 0) + 1;
    }
    log(`lua: gc5 ${JSON.stringify(gc5)}`);
    const vida = j.getComponent("health").currentValue;
    log(`lua: carregado=${carregado} topo=${topo?.typeId}@${topo?.y} fundo=${fundo} vida ${vida0}->${vida} sufocou=${sufocou} pos y=${j.location.y.toFixed(1)} minérios numa fatia=${minerios} pulo=${!!j.getEffect("jump_boost")} queda lenta=${!!j.getEffect("slow_falling")}`);
    // 1.17.0: o céu com os planetas acompanha o jogador; os evoluídos novos nascem na Lua.
    const ceu = lua.getEntities({ type: "cl:ceu_lua" });
    const novos = ["cl:enderman_evoluido", "cl:bruxa_evoluida"].map((id) => {
      try {
        const e = lua.spawnEntity(id, { x: j.location.x + 3, y: j.location.y + 1, z: j.location.z });
        return `${id}=${e.isValid}`;
      } catch (err) {
        return `${id}=erro ${err}`;
      }
    });
    log(`lua: céu=${ceu.length} a ${ceu[0] ? Math.hypot(ceu[0].location.x - j.location.x, ceu[0].location.z - j.location.z).toFixed(1) : "-"} blocos; novos: ${novos.join(" ")}`);
    t.assert(ceu.length === 1, "sem o céu da Lua");
    t.assert(topo && topo.y > 40 && topo.y < 100, "sem chão na Lua");
    t.assert(fundo === "minecraft:bedrock", "chunk sem a rocha matriz");
    t.assert(sufocou >= 4, "sem oxigênio e não sufocou");
    try { lua.runCommand("tickingarea remove lua_teste"); } catch {}
    j.teleport({ x: 3, y: 47, z: 3 }, { dimension: world.getDimension("overworld") });
    t.succeed();
  });
});

// 1.6.0: o Compressor faz placa comprimida com carvão; o foguete fica de pé no meio da plataforma 3×3.
teste("compressor", 400, (t) => {
  t.setBlockType("cl:compressor", { x: 1, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 1, y: 3, z: 1 });
  t.setBlockType("minecraft:chest", { x: 1, y: 1, z: 1 });
  const cima = t.getBlock({ x: 1, y: 3, z: 1 }).getComponent("inventory").container;
  cima.addItem(new ItemStack("minecraft:coal", 1));
  cima.addItem(new ItemStack("minecraft:iron_ingot", 2));
  for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) t.setBlockType("cl:plataforma_lancamento", { x, y: 1, z });
  const j = robo(t, { x: 2, y: 2, z: 5 });
  j.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("cl:foguete_t1", 1));
  j.selectedSlotIndex = 0;
  t.runAfterDelay(20, () => j.useItemInSlotOnBlock(0, { x: 4, y: 1, z: 4 }, Direction.Up));
  t.runAfterDelay(260, () => {
    const baixo = t.getBlock({ x: 1, y: 1, z: 1 }).getComponent("inventory").container;
    let placa = 0;
    for (let s = 0; s < baixo.size; s++) if (baixo.getItem(s)?.typeId === "cl:placa_ferro") placa += baixo.getItem(s).amount;
    const centro = t.worldLocation({ x: 5.5, y: 1.2, z: 5.5 });
    const f = j.dimension.getEntities({ type: "cl:foguete", location: centro, maxDistance: 1 })[0];
    log(`compressor: placas=${placa}; foguete=${!!f} item na mão=${quantos(j, "cl:foguete_t1")}`);
    t.assert(placa === 1, "o compressor não fez a placa");
    t.assert(f && quantos(j, "cl:foguete_t1") === 0, "o foguete não ficou no meio da plataforma");
    f?.remove();
    t.succeed();
  });
});

// 1.6.0: a viagem de foguete: lança da plataforma (pelo comando de teste), vai para a Lua, pousa e volta.
teste("viagem", 2400, (t) => {
  for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) t.setBlockType("cl:plataforma_lancamento", { x, y: 1, z });
  const j = robo(t, { x: 6, y: 2, z: 3 });
  j.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("cl:foguete_t1", 1));
  try { const c = t.worldLocation({ x: 3, y: 0, z: 3 }); world.getDimension("cl:lua").runCommand(`tickingarea add ${c.x - 16} 0 ${c.z - 16} ${c.x + 16} 0 ${c.z + 16} lua_viagem true`); } catch (e) { log(`tickingarea: ${e}`); }
  t.runAfterDelay(20, () => j.useItemInSlotOnBlock(0, { x: 3, y: 1, z: 3 }, Direction.Up));
  t.runAfterDelay(40, () => {
    const n = j.dimension.getEntities({ type: "cl:foguete", location: j.location, maxDistance: 8 }).length;
    log(`viagem: foguetes perto=${n}`);
    j.runCommand("scriptevent cl:teste_foguete");
  });
  t.runAfterDelay(800, () => {
    const lua = world.getDimension("cl:lua");
    const fl = lua.getEntities({ type: "cl:foguete" });
    log(`viagem: depois de 760 ticks dim=${j.dimension.id} y=${j.location.y.toFixed(1)} foguetes na Lua=${fl.length} ${fl.map((f) => f.location.y.toFixed(1))}`);
    t.assert(j.dimension.id === "cl:lua", "não chegou na Lua");
    t.assert(fl.length === 1, "o foguete não pousou na Lua");
    j.runCommand("scriptevent cl:teste_foguete");
  });
  t.runAfterDelay(1600, () => {
    log(`viagem: volta dim=${j.dimension.id} y=${j.location.y.toFixed(1)} foguetes no planeta=${world.getDimension("overworld").getEntities({ type: "cl:foguete" }).length}`);
    t.assert(j.dimension.id === "minecraft:overworld", "não voltou ao planeta");
    for (const f of world.getDimension("overworld").getEntities({ type: "cl:foguete" })) f.remove();
    try { world.getDimension("cl:lua").runCommand("tickingarea remove lua_viagem"); } catch {}
    t.succeed();
  });
});

// 1.6.1: a base lunar (posta ao lado pelo comando de teste), o chefe, a chave e o Baú do Tesouro; e o zumbi comum
// que nasce na Lua vira o evoluído.
teste("base", 1400, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const lua = world.getDimension("cl:lua");
  try { lua.runCommand("tickingarea add 940 0 -60 1060 0 80 lua_base true"); } catch (e) { log(`tickingarea: ${e}`); }
  j.teleport({ x: 1000.5, y: 120, z: 0.5 }, { dimension: lua });
  t.runAfterDelay(200, () => {
    j.runCommand("scriptevent cl:teste_base");
    const z = lua.spawnEntity("minecraft:zombie", { x: 1000.5, y: 100, z: 5.5 });
    t.runAfterDelay(5, () => log(`base: zumbi comum ainda existe=${z.isValid}; evoluídos perto=${lua.getEntities({ type: "cl:zumbi_evoluido", location: { x: 1000.5, y: 100, z: 5.5 }, maxDistance: 6 }).length}`));
  });
  t.runAfterDelay(500, () => {
    const cx = 1006, cz = 0;
    const tij = lua.getBlock({ x: cx + 5, y: 26, z: cz })?.typeId, escada = lua.getBlock({ x: cx, y: 30, z: cz })?.typeId, bau = lua.getBlock({ x: cx, y: 27, z: cz + 41 })?.typeId;
    const baus = [lua.getBlock({ x: cx - 31, y: 27, z: cz - 3 })?.typeId, lua.getBlock({ x: cx - 31, y: 27, z: cz + 3 })?.typeId];
    log(`base: parede=${tij} escada=${escada} tesouro=${bau} baús=${baus}`);
    t.assert(tij === "cl:tijolo_lunar", "a masmorra não foi construída");
    t.assert(bau === "cl:bau_tesouro", "sem o Baú do Tesouro");
    j.teleport({ x: cx + 0.5, y: 27, z: cz + 34.5 }, { dimension: lua });
  });
  t.runAfterDelay(560, () => {
    const chefes = lua.getEntities({ type: "cl:esqueleto_chefe" });
    log(`base: chefes=${chefes.length} vida=${chefes[0]?.getComponent("health")?.currentValue}`);
    t.assert(chefes.length === 1, "o chefe não acordou");
    const morreu = chefes[0].kill();
    log(`base: kill()=${morreu}`);
  });
  t.runAfterDelay(620, () => {
    const itens = lua.getEntities({ type: "minecraft:item" });
    const chaves = itens.filter((e) => e.getComponent("item")?.itemStack.typeId === "cl:chave_masmorra");
    const naMao = quantos(j, "cl:chave_masmorra");
    log(`base: chave no chão=${chaves.length} no inventário=${naMao}; areia solta na Lua=${itens.filter((e) => e.getComponent("item")?.itemStack.typeId === "minecraft:sand").length}`);
    t.assert(chaves.length + naMao === 1, "o chefe não deixou a chave");
    if (!naMao) j.getComponent("minecraft:inventory").container.setItem(1, new ItemStack("cl:chave_masmorra", 1));
    j.teleport({ x: 1006.5, y: 27, z: 39.5 }, { dimension: lua, facingLocation: { x: 1006.5, y: 27.5, z: 41.5 } });
  });
  t.runAfterDelay(640, () => j.interactWithBlock(t.relativeBlockLocation({ x: 1006, y: 27, z: 41 }), Direction.North));
  t.runAfterDelay(680, () => {
    log(`base: núcleo=${quantos(j, "cl:nucleo_salto")} chave=${quantos(j, "cl:chave_masmorra")}`);
    t.assert(quantos(j, "cl:nucleo_salto") === 1, "o baú não deu o Núcleo de Salto");
    try { lua.runCommand("tickingarea remove lua_base"); } catch {}
    j.teleport({ x: 3, y: 47, z: 3 }, { dimension: world.getDimension("overworld") });
    t.succeed();
  });
});

// 1.7.0: Gerador a Calor carregando a bateria, Triturador fazendo biocombustível e o desgaste da picareta de ósmio.
teste("mekanism", 500, (t) => {
  const pos0 = t.setBlockType;
  t.setBlockType = (tipo, p) => { try { pos0.call(t, tipo, p); } catch (e) { log(`não pôs ${tipo} em ${JSON.stringify(p)}: ${e}`); throw e; } };
  const bat = (pos, carga) => {
    t.setBlockType("cl:bateria", pos);
    const b = t.getBlock(pos);
    b.setPermutation(b.permutation.withState("cl:carga", carga));
  };
  bat({ x: 1, y: 1, z: 1 }, 0);
  t.setBlockType("cl:gerador_calor", { x: 2, y: 1, z: 1 });
  t.setBlockType("minecraft:chest", { x: 2, y: 2, z: 1 });
  t.getBlock({ x: 2, y: 2, z: 1 }).getComponent("inventory").container.addItem(new ItemStack("minecraft:coal", 2));
  t.setBlockType("minecraft:chest", { x: 5, y: 1, z: 2 });
  t.setBlockType("cl:triturador_mk", { x: 5, y: 2, z: 2 });
  t.setBlockType("minecraft:chest", { x: 5, y: 3, z: 2 });
  t.getBlock({ x: 5, y: 3, z: 2 }).getComponent("inventory").container.addItem(new ItemStack("minecraft:wheat", 2));
  bat({ x: 6, y: 2, z: 2 }, 15);
  t.setBlockType("minecraft:cobblestone", { x: 3, y: 1, z: 5 });
  const j = robo(t, { x: 3, y: 1, z: 6 });
  j.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("cl:mk_picareta_osmio", 1));
  j.selectedSlotIndex = 0;
  t.runAfterDelay(20, () => j.breakBlock({ x: 3, y: 1, z: 5 }));
  t.runAfterDelay(460, () => {
    const carga = t.getBlock({ x: 1, y: 1, z: 1 }).permutation.getState("cl:carga");
    const baixo = t.getBlock({ x: 5, y: 1, z: 2 }).getComponent("inventory").container;
    let bio = 0;
    for (let s = 0; s < baixo.size; s++) if (baixo.getItem(s)?.typeId === "cl:biocombustivel") bio += baixo.getItem(s).amount;
    const pic = j.getComponent("minecraft:inventory").container.getItem(0);
    const dano = pic?.getComponent("durability")?.damage;
    log(`mekanism: bateria do gerador a calor=${carga} biocombustível=${bio} picareta=${pic?.typeId} desgaste=${dano} pedra=${t.getBlock({ x: 3, y: 1, z: 5 }).typeId}`);
    t.assert(carga >= 2, "o Gerador a Calor não carregou a bateria");
    t.assert(bio >= 4, "o Triturador não fez biocombustível");
    t.assert(dano === 1, `a picareta gastou ${dano} (esperava 1)`);
    t.succeed();
  });
});

// 1.8.0: Fundidora de Ligas (Aço Elétrico), Moinho SAG (carvão pulverizado) e Gerador Stirling carregando a bateria.
teste("enderio", 400, (t) => {
  const bat = (pos, carga) => {
    t.setBlockType("cl:bateria", pos);
    const b = t.getBlock(pos);
    b.setPermutation(b.permutation.withState("cl:carga", carga));
  };
  const maquina = (x, z, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) t.getBlock({ x, y: 3, z }).getComponent("inventory").container.addItem(new ItemStack(i, n));
  };
  maquina(1, 1, "cl:fundidora_ligas", [["minecraft:iron_ingot", 1], ["cl:po_carvao", 1], ["cl:silicio", 1]]);
  bat({ x: 2, y: 2, z: 1 }, 15);
  maquina(5, 1, "cl:moinho_sag", [["minecraft:coal", 1]]);
  bat({ x: 6, y: 2, z: 1 }, 15);
  maquina(3, 5, "cl:gerador_stirling", [["minecraft:coal", 1]]);
  bat({ x: 4, y: 2, z: 5 }, 0);
  const conta = (x, z, id) => {
    const c = t.getBlock({ x, y: 1, z }).getComponent("inventory").container;
    let n = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === id) n += c.getItem(s).amount;
    return n;
  };
  t.runAfterDelay(380, () => {
    const aco = conta(1, 1, "cl:aco_eletrico"), po = conta(5, 1, "cl:po_carvao"), carga = t.getBlock({ x: 4, y: 2, z: 5 }).permutation.getState("cl:carga");
    log(`enderio: aço elétrico=${aco} carvão pulverizado=${po} bateria do Stirling=${carga}`);
    t.assert(aco === 1, "a Fundidora de Ligas não fez o Aço Elétrico");
    t.assert(po >= 1, "o Moinho SAG não moeu o carvão");
    t.assert(carga >= 1, "o Gerador Stirling não carregou a bateria");
    t.succeed();
  });
});

// 1.20.0: Ender IO 9. Fundição (Almário), Triturador com esfera, Fatiar e Emendar, Crisol (Hootch), Frasco de Alma
// num zumbi, Motor de Almas com a alma do zumbi, Tanque, Estação Agrícola e o fogo na rocha matriz (Grãos do Infinito).
teste("enderio9", 760, (t) => {
  const j = robo(t, { x: 3.5, y: 1, z: 2.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const bat = (pos, carga) => {
    t.setBlockType("cl:bateria", pos);
    const b = t.getBlock(pos);
    b.setPermutation(b.permutation.withState("cl:carga", carga));
  };
  const maquina = (x, z, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) bau(t, { x, y: 3, z }).addItem(new ItemStack(i, n));
  };
  maquina(1, 1, "cl:fundidora_ligas", [["minecraft:soul_sand", 1], ["minecraft:gold_ingot", 1]]);
  maquina(3, 1, "cl:moinho_sag", [["minecraft:iron_ore", 1], ["cl:esfera_aco_negro", 1]]);
  maquina(5, 1, "cl:fatiar_emendar", [["cl:almario", 2], ["minecraft:zombie_head", 1], ["cl:silicio", 2], ["minecraft:redstone", 1]]);
  bat({ x: 2, y: 2, z: 1 }, 15);
  bat({ x: 4, y: 2, z: 1 }, 15);
  // Balde não empilha: 4 baldes de água em 4 entradas.
  maquina(1, 4, "cl:crisol_fermentacao", [["minecraft:water_bucket", 1], ["minecraft:water_bucket", 1], ["minecraft:water_bucket", 1], ["minecraft:water_bucket", 1],
    ["minecraft:wheat_seeds", 4], ["minecraft:wheat", 4], ["minecraft:bucket", 1]]);
  maquina(3, 4, "cl:motor_almas", [["cl:balde_destilado_nutrientes", 1]]);
  bat({ x: 4, y: 2, z: 4 }, 0);
  t.setBlockType("cl:tanque_fluido", { x: 5, y: 1, z: 3 });
  // Estação Agrícola: trigo maduro em terra arada do lado, no mesmo nível.
  maquina(6, 6, "cl:estacao_agricola", []);
  bat({ x: 7, y: 2, z: 6 }, 15);
  t.setBlockType("minecraft:farmland", { x: 5, y: 1, z: 6 });
  t.setBlockPermutation(BlockPermutation.resolve("minecraft:wheat", { growth: 7 }), { x: 5, y: 2, z: 6 });
  // Fogo em rocha matriz: 80% de chance de 1 a 3 grãos em cada uma.
  const rochas = [{ x: 1, y: 1, z: 6 }, { x: 2, y: 1, z: 6 }, { x: 3, y: 1, z: 6 }];
  for (const r of rochas) t.setBlockType("minecraft:bedrock", r);
  // Conta na hora em que caem: o fogo da rocha do lado pode queimar o que saiu da primeira.
  let graos = 0;
  const ouvirGraos = world.afterEvents.entitySpawn.subscribe(({ entity: e }) => {
    if (!e.isValid || e.typeId !== "minecraft:item") return;
    const i = e.getComponent("minecraft:item").itemStack, { x, y, z } = e.location, o = t.worldLocation({ x: 2, y: 2, z: 6 });
    if (i.typeId === "cl:graos_infinito" && Math.hypot(x - o.x, y - o.y, z - o.z) < 5) graos += i.amount;
  });
  rochas.forEach((r, k) => t.runAfterDelay([5, 70, 90][k], () => {
    inv.setItem(0, new ItemStack("minecraft:flint_and_steel", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock(r);
    log(`enderio9: fogo na rocha ${k}: ${j.useItemInSlotOnBlock(0, r, Direction.Up)}`);
  }));
  // Frasco de Alma num zumbi; depois a alma vai para o Motor de Almas. De noite: o pack tira os monstros que nascem de dia.
  world.getDimension("overworld").runCommand("time set 18000");
  const zumbi = t.spawn("minecraft:zombie", { x: 6, y: 1, z: 2 });
  t.runAfterDelay(20, () => {
    inv.setItem(0, new ItemStack("cl:frasco_alma", 1));
    j.selectedSlotIndex = 0;
    j.lookAtEntity(zumbi);
    // No celular, tocar num monstro bate nele: o frasco pega a alma com a batida.
    log(`enderio9: frasco no zumbi: ${j.attackEntity(zumbi)}`);
  });
  t.runAfterDelay(30, () => {
    let slot = -1;
    for (let s = 0; s < inv.size; s++) if (inv.getItem(s)?.typeId === "cl:frasco_alma_cheio") slot = s;
    log(`enderio9: frasco cheio no slot ${slot}`);
    if (slot < 0) return;
    inv.swapItems(slot, 0, inv);
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 3, y: 2, z: 4 });
    log(`enderio9: frasco no motor: ${j.interactWithBlock({ x: 3, y: 2, z: 4 }, Direction.North)}`);
  });
  // Tanque: balde de água entra, balde vazio tira de volta.
  t.runAfterDelay(40, () => {
    inv.setItem(0, new ItemStack("minecraft:water_bucket", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 5, y: 1, z: 3 });
    j.interactWithBlock({ x: 5, y: 1, z: 3 }, Direction.North);
  });
  t.runAfterDelay(50, () => {
    const vazio = quantos(j, "minecraft:bucket");
    inv.setItem(0, new ItemStack("minecraft:bucket", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 5, y: 1, z: 3 });
    j.interactWithBlock({ x: 5, y: 1, z: 3 }, Direction.North);
    log(`enderio9: baldes vazios depois de pôr a água no tanque: ${vazio}`);
  });
  let aguaDeVolta = 0;
  t.runAfterDelay(60, () => (aguaDeVolta = quantos(j, "minecraft:water_bucket")));
  t.runAfterDelay(720, () => {
    const dim = t.getDimension();
    world.afterEvents.entitySpawn.unsubscribe(ouvirGraos);
    const r = {
      almario: noBau(bau(t, { x: 1, y: 1, z: 1 }), "cl:almario"),
      ferroBruto: noBau(bau(t, { x: 3, y: 1, z: 1 }), "minecraft:raw_iron"),
      zLogic: noBau(bau(t, { x: 5, y: 1, z: 1 }), "cl:controlador_logico_z"),
      hootch: noBau(bau(t, { x: 1, y: 1, z: 4 }), "cl:balde_hootch"),
      motor: t.getBlock({ x: 4, y: 2, z: 4 }).permutation.getState("cl:carga"),
      aguaDeVolta,
      trigo: noBau(bau(t, { x: 6, y: 1, z: 6 }), "minecraft:wheat"),
      graos,
      rochas: rochas.map((r) => t.getBlock(r).typeId + "/" + t.getBlock({ ...r, y: 2 }).typeId).join(" "),
      zumbiSumiu: !zumbi.isValid,
    };
    log(`enderio9: ${JSON.stringify(r)}`);
    t.assert(r.almario >= 1, "a Fundição não fez Almário");
    t.assert(r.ferroBruto >= 1, "o Triturador SAG não moeu o minério");
    t.assert(r.zLogic === 1, "o Fatiar e Emendar não fez o Controlador Lógico Z");
    t.assert(r.hootch >= 1, "o Crisol não fez Hootch");
    t.assert(r.zumbiSumiu, "o Frasco de Alma não pegou o zumbi");
    t.assert(r.motor >= 1, "o Motor de Almas não gerou");
    t.assert(r.aguaDeVolta === 1, "o Tanque não guardou e devolveu a água");
    t.assert(r.trigo >= 1, "a Estação Agrícola não colheu");
    t.assert(r.graos >= 1, "o fogo na rocha matriz não deu Grãos do Infinito");
    t.succeed();
  });
});

// 1.21.0: Mekanism 10. Enriquecimento (minério ×2), Purificação com cilindro de oxigênio (×3 em aglomerados),
// Injeção com cilindro de ácido (×4 em estilhaços), Triturador (aglomerado → pó sujo), Serraria (tora → 6 tábuas),
// Infusor (ósmio + 2 redstone → circuito) e Compressor de Ósmio (glowstone + lingote de ósmio → refinado).
teste("mekanism10", 500, (t) => {
  const bat = (pos) => {
    t.setBlockType("cl:bateria", pos);
    const b = t.getBlock(pos);
    b.setPermutation(b.permutation.withState("cl:carga", 15));
  };
  const maquina = (x, z, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) bau(t, { x, y: 3, z }).addItem(new ItemStack(i, n));
  };
  maquina(1, 1, "cl:camara_enriquecimento", [["minecraft:iron_ore", 1]]);
  maquina(3, 1, "cl:camara_purificacao", [["minecraft:iron_ore", 1], ["cl:cilindro_oxigenio", 1]]);
  maquina(5, 1, "cl:camara_injecao", [["minecraft:iron_ore", 1], ["cl:cilindro_acido", 1]]);
  bat({ x: 2, y: 2, z: 1 });
  bat({ x: 4, y: 2, z: 1 });
  bat({ x: 6, y: 2, z: 1 });
  maquina(1, 4, "cl:triturador_mk", [["cl:torrao_ferro", 1]]);
  maquina(3, 4, "cl:serraria_precisao", [["minecraft:oak_log", 1]]);
  maquina(5, 4, "cl:infusor_metalurgico", [["cl:lingote_osmio", 1], ["minecraft:redstone", 2]]);
  bat({ x: 2, y: 2, z: 4 });
  bat({ x: 4, y: 2, z: 4 });
  bat({ x: 6, y: 2, z: 4 });
  maquina(1, 6, "cl:compressor_osmio", [["minecraft:glowstone_dust", 1], ["cl:lingote_osmio", 1]]);
  bat({ x: 2, y: 2, z: 6 });
  t.runAfterDelay(460, () => {
    const r = {
      po: noBau(bau(t, { x: 1, y: 1, z: 1 }), "cl:po_ferro"),
      aglomerado: noBau(bau(t, { x: 3, y: 1, z: 1 }), "cl:torrao_ferro"),
      estilhaco: noBau(bau(t, { x: 5, y: 1, z: 1 }), "cl:fragmento_ferro"),
      poSujo: noBau(bau(t, { x: 1, y: 1, z: 4 }), "cl:po_sujo_ferro"),
      tabuas: noBau(bau(t, { x: 3, y: 1, z: 4 }), "minecraft:oak_planks"),
      circuito: noBau(bau(t, { x: 5, y: 1, z: 4 }), "cl:circuito_controle_basico"),
      refinado: noBau(bau(t, { x: 1, y: 1, z: 6 }), "cl:lingote_glowstone_refinado"),
    };
    log(`mekanism10: ${JSON.stringify(r)}`);
    t.assert(r.po === 2, "a Câmara de Enriquecimento não dobrou o minério");
    t.assert(r.aglomerado === 3, "a Purificação não fez 3 aglomerados");
    t.assert(r.estilhaco === 4, "a Injeção não fez 4 estilhaços");
    t.assert(r.poSujo === 1, "o Triturador não fez o pó sujo");
    t.assert(r.tabuas === 6, "a Serraria não fez 6 tábuas");
    t.assert(r.circuito === 1, "o Infusor não fez o circuito");
    t.assert(r.refinado === 1, "o Compressor de Ósmio não fez o lingote refinado");
    t.succeed();
  });
});

// 1.22.0: AE2 de hoje. Inscritor (prensa + ouro = circuito lógico; circuito + redstone + silício impresso = Processador
// Lógico; prensa + bloco de ferro = cópia), Carregador (certus → carregado) e Fluix na água.
teste("ae2", 500, (t) => {
  const bat = (pos) => {
    t.setBlockType("cl:bateria", pos);
    const b = t.getBlock(pos);
    b.setPermutation(b.permutation.withState("cl:carga", 15));
  };
  const maquina = (x, z, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) bau(t, { x, y: 3, z }).addItem(new ItemStack(i, n));
  };
  maquina(1, 1, "cl:inscritor", [["cl:prensa_logica", 1], ["minecraft:gold_ingot", 1]]);
  maquina(3, 1, "cl:inscritor", [["cl:circuito_logico_impresso", 1], ["minecraft:redstone", 1], ["cl:silicio_impresso", 1]]);
  maquina(5, 1, "cl:inscritor", [["cl:prensa_calculo", 1], ["minecraft:iron_block", 1]]);
  bat({ x: 2, y: 2, z: 1 });
  bat({ x: 4, y: 2, z: 1 });
  bat({ x: 6, y: 2, z: 1 });
  maquina(1, 4, "cl:carregador_ae", [["cl:cristal_certus", 1]]);
  bat({ x: 2, y: 2, z: 4 });
  // Água presa num buraco: os três itens caem nela.
  t.setBlockType("minecraft:water", { x: 5, y: 1, z: 5 });
  t.runAfterDelay(20, () => {
    for (const id of ["cl:cristal_certus_carregado", "minecraft:redstone", "minecraft:quartz"]) t.spawnItem(new ItemStack(id, 1), { x: 5.5, y: 1.5, z: 5.5 });
  });
  t.runAfterDelay(460, () => {
    const fluix = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 5.5, y: 1.5, z: 5.5 }), maxDistance: 3 })
      .map((e) => e.getComponent("minecraft:item").itemStack).filter((p) => p.typeId === "cl:cristal_fluix").reduce((n, p) => n + p.amount, 0);
    const r = {
      circuito: noBau(bau(t, { x: 1, y: 1, z: 1 }), "cl:circuito_logico_impresso"),
      prensaFicou: noBau(bau(t, { x: 1, y: 3, z: 1 }), "cl:prensa_logica"),
      processador: noBau(bau(t, { x: 3, y: 1, z: 1 }), "cl:processador_basico"),
      copia: noBau(bau(t, { x: 5, y: 1, z: 1 }), "cl:prensa_calculo"),
      carregado: noBau(bau(t, { x: 1, y: 1, z: 4 }), "cl:cristal_certus_carregado"),
      fluix,
    };
    log(`ae2: ${JSON.stringify(r)}`);
    t.assert(r.circuito === 1 && r.prensaFicou === 1, "o Inscritor não imprimiu o circuito (ou gastou a prensa)");
    t.assert(r.processador === 1, "o Inscritor não fez o Processador Lógico");
    t.assert(r.copia === 1, "o Inscritor não copiou a prensa");
    t.assert(r.carregado === 1, "o Carregador não carregou o certus");
    t.assert(r.fluix === 2, "não virou Fluix na água");
    t.succeed();
  });
});

// 1.24.0: Tinkers 3. A Marreta quebra 3×3 na face mirada; o Machado Largo derruba a árvore inteira.
teste("tinkers3", 200, (t) => {
  const j = robo(t, { x: 4.5, y: 1, z: 1.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  for (let x = 3; x <= 5; x++) for (let y = 2; y <= 4; y++) t.setBlockType("minecraft:stone", { x, y, z: 4 });
  for (let y = 1; y <= 4; y++) t.setBlockType("minecraft:oak_log", { x: 1, y, z: 2 });
  t.runAfterDelay(10, () => {
    inv.setItem(0, new ItemStack("cl:marreta_ferro", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 4, y: 3, z: 4 });
    log(`tinkers3: marreta: ${j.breakBlock({ x: 4, y: 3, z: 4 }, Direction.North)}`);
  });
  t.runAfterDelay(60, () => {
    inv.setItem(0, new ItemStack("cl:machado_largo_ferro", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 1, y: 1, z: 2 });
    log(`tinkers3: machado largo: ${j.breakBlock({ x: 1, y: 1, z: 2 }, Direction.East)}`);
  });
  t.runAfterDelay(160, () => {
    let pedra = 0, toras = 0;
    for (let x = 3; x <= 5; x++) for (let y = 2; y <= 4; y++) if (t.getBlock({ x, y, z: 4 }).typeId === "minecraft:stone") pedra++;
    for (let y = 1; y <= 4; y++) if (t.getBlock({ x: 1, y, z: 2 }).typeId === "minecraft:oak_log") toras++;
    log(`tinkers3: pedra que sobrou=${pedra}/9 toras que sobraram=${toras}/4`);
    t.assert(pedra === 0, "a Marreta não quebrou 3×3");
    t.assert(toras === 0, "o Machado Largo não derrubou a árvore");
    t.succeed();
  });
});

world.afterEvents.entityDie.subscribe(({ deadEntity: e, damageSource: d }) => {
  if (e.typeId === "minecraft:player") log(`morreu: ${d.cause} por ${d.damagingEntity?.typeId ?? "-"} em ${Math.round(e.location.x)},${Math.round(e.location.y)},${Math.round(e.location.z)}`);
});
// 1.25.0: Sophisticated Backpacks 3.26 (o toque vai por scriptevent: o jogador simulado não dispara o evento de tocar
// numa entidade). Mochila no chão: tocar com 8 lingotes de cobre sobe para a de Cobre (45);
// agachado e tocando vai para a página 2; o que passa do espaço 45 cai no chão; bater guarda tudo na Mochila de Cobre.
teste("mochila_niveis", 160, (t) => {
  const j = robo(t, { x: 2, y: 1, z: 2 });
  const inv = j.getComponent("inventory").container;
  let m;
  t.runAfterDelay(5, () => {
    inv.setItem(0, new ItemStack("cl:mochila", 1));
    j.selectedSlotIndex = 0;
    j.isSneaking = true; // desde a 1.31.0, usar abre o menu na mão; agachado põe no chão
    j.useItemInSlot(0);
  });
  t.runAfterDelay(20, () => {
    j.isSneaking = false;
    m = t.getDimension().getEntities({ type: "cl:mochila", location: j.location, maxDistance: 4 })[0];
    t.assert(!!m, "a mochila não foi para o chão");
    const c = m.getComponent("inventory").container;
    for (let k = 0; k < 27; k++) c.setItem(k, new ItemStack("minecraft:dirt", 1));
    inv.setItem(1, new ItemStack("minecraft:copper_ingot", 8));
    j.selectedSlotIndex = 1;
    j.runCommand("scriptevent cl:teste_mochila_tocar");
  });
  t.runAfterDelay(35, () => {
    log(`mochila_niveis: cobre que sobrou=${quantos(j, "minecraft:copper_ingot")}`);
    j.selectedSlotIndex = 2;
    j.isSneaking = true;
    j.runCommand("scriptevent cl:teste_mochila_tocar");
  });
  t.runAfterDelay(50, () => {
    j.isSneaking = false;
    const c = m.getComponent("inventory").container;
    let n = 0;
    for (let k = 0; k < c.size; k++) if (c.getItem(k)) n++;
    log(`mochila_niveis: página 2 com ${n} itens`);
    t.assert(n === 0, "não trocou de página");
    c.setItem(5, new ItemStack("minecraft:diamond", 1));
    c.setItem(20, new ItemStack("minecraft:emerald", 1)); // espaço 48 de 45: cai no chão
  });
  t.runAfterDelay(60, () => j.attackEntity(m));
  t.runAfterDelay(80, () => {
    let lore = "nada";
    for (let k = 0; k < inv.size; k++) if (inv.getItem(k)?.typeId === "cl:mochila_cobre") lore = JSON.stringify(inv.getItem(k).getLore());
    const esmeralda = t.getDimension().getEntities({ type: "minecraft:item", location: j.location, maxDistance: 6 }).some((e) => e.getComponent("item")?.itemStack.typeId === "minecraft:emerald");
    log(`mochila_niveis: mochila de cobre ${lore}, esmeralda no chão=${esmeralda || quantos(j, "minecraft:emerald") > 0}`);
    t.assert(quantos(j, "minecraft:copper_ingot") === 0, "não gastou o cobre");
    t.assert(lore.includes("28/45"), "a Mochila de Cobre não guardou as 2 páginas");
    t.assert(esmeralda || quantos(j, "minecraft:emerald") > 0, "o que passou do espaço sumiu");
    t.succeed();
  });
});

// 1.25.0: Mochila de Ferro (2 melhorias) com Fornalha e Reposição: a barra é completada da mochila e o minério bruto vira
// lingote com o carvão de dentro (10 s por item).
teste("mochila_fornalha", 600, (t) => {
  const j = robo(t, { x: 2, y: 1, z: 2 });
  const inv = j.getComponent("inventory").container;
  const lore = () => JSON.stringify(inv.getItem(8)?.getLore() ?? []);
  t.runAfterDelay(3, () => inv.setItem(0, new ItemStack("minecraft:cobblestone", 10)));
  t.runAfterDelay(5, () => j.runCommand("scriptevent cl:teste_mochila fornalha,recarga cl:mochila_ferro"));
  t.runAfterDelay(60, () => log(`mochila_fornalha: depois da reposição pedregulho=${inv.getItem(0)?.amount} mochila=${lore()}`));
  t.runAfterDelay(520, () => {
    log(`mochila_fornalha: mochila=${lore()} pedregulho na barra=${inv.getItem(0)?.amount} vivo=${j.isValid && j.getComponent("health")?.currentValue}`);
    t.assert(inv.getItem(8)?.typeId === "cl:mochila_ferro", "sumiu a mochila");
    t.assert(inv.getItem(0)?.amount === 15, "a Reposição não completou a barra");
    // 2 melhorias + ferro + pão (o pedregulho foi para a barra, o carvão queimou e o minério virou lingote).
    t.assert(lore().includes("4/54"), "a Fornalha não fundiu os 2 minérios");
    t.succeed();
  });
});

// 1.26.0: Tinkers completo. Martelo de Mineração de cobalto quebra o veio de ferro inteiro; Chibanca ara a terra;
// Kama colhe e replanta o trigo; Foice corta a grama em 3×3×3.
teste("tinkers3_completo", 300, (t) => {
  const j = robo(t, { x: 1.5, y: 1, z: 1.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const veio = [[3, 2, 5], [4, 2, 5], [5, 2, 5], [4, 3, 5], [4, 2, 6]];
  for (const [x, y, z] of veio) t.setBlockType("minecraft:iron_ore", { x, y, z });
  t.setBlockType("minecraft:dirt", { x: 2, y: 1, z: 3 });
  t.setBlockType("minecraft:farmland", { x: 3, y: 1, z: 2 });
  t.setBlockPermutation(BlockPermutation.resolve("minecraft:wheat", { growth: 7 }), { x: 3, y: 2, z: 2 });
  for (let x = 7; x <= 9; x++) for (let z = 1; z <= 3; z++) {
    t.setBlockType("minecraft:grass_block", { x, y: 1, z });
    t.setBlockPermutation(BlockPermutation.resolve("minecraft:short_grass"), { x, y: 2, z });
  }
  t.runAfterDelay(10, () => {
    inv.setItem(0, new ItemStack("cl:martelo_veio_cobalto", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 4, y: 2, z: 5 });
    log(`tinkers3_completo: martelo de mineração ${j.breakBlock({ x: 4, y: 2, z: 5 }, Direction.North)}`);
  });
  t.runAfterDelay(100, () => {
    inv.setItem(1, new ItemStack("cl:chibanca_ferro", 1));
    j.lookAtBlock({ x: 2, y: 1, z: 3 });
    log(`tinkers3_completo: chibanca ${j.useItemInSlotOnBlock(1, { x: 2, y: 1, z: 3 }, Direction.Up)}`);
  });
  t.runAfterDelay(120, () => {
    inv.setItem(2, new ItemStack("cl:kama_ferro", 1));
    j.lookAtBlock({ x: 3, y: 2, z: 2 });
    log(`tinkers3_completo: kama ${j.useItemInSlotOnBlock(2, { x: 3, y: 2, z: 2 }, Direction.Up)}`);
  });
  t.runAfterDelay(140, () => {
    inv.setItem(3, new ItemStack("cl:foice_ferro", 1));
    j.selectedSlotIndex = 3;
    j.teleport(t.worldLocation({ x: 5.5, y: 2, z: 2.5 }));
    j.lookAtBlock({ x: 7, y: 2, z: 2 });
    log(`tinkers3_completo: foice ${j.breakBlock({ x: 7, y: 2, z: 2 }, Direction.West)}`);
  });
  t.runAfterDelay(200, () => {
    const ferro = veio.filter(([x, y, z]) => t.getBlock({ x, y, z }).typeId === "minecraft:iron_ore").length;
    const arada = t.getBlock({ x: 2, y: 1, z: 3 }).typeId;
    const trigo = t.getBlock({ x: 3, y: 2, z: 2 });
    const fase = trigo.typeId === "minecraft:wheat" ? trigo.permutation.getState("growth") : trigo.typeId;
    let grama = 0;
    for (let x = 7; x <= 9; x++) for (let z = 1; z <= 3; z++) if (t.getBlock({ x, y: 2, z }).typeId === "minecraft:short_grass") grama++;
    const colhido = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 3, y: 2, z: 2 }), maxDistance: 3 }).map((e) => e.getComponent("item")?.itemStack.typeId);
    log(`tinkers3_completo: ferro que sobrou=${ferro}/5 terra=${arada} trigo=${fase} itens=${JSON.stringify(colhido)} grama que sobrou=${grama}/9`);
    log(`tinkers3_completo: lore martelo=${JSON.stringify(inv.getItem(0)?.getLore())}`);
    t.assert(ferro === 0, "o Martelo de Mineração não quebrou o veio");
    t.assert(arada === "minecraft:farmland", "a Chibanca não arou");
    t.assert(fase === 0, "a Kama não colheu e replantou");
    t.assert(grama <= 1, "a Foice não cortou em área");
    t.succeed();
  });
});

// 1.26.0: Fundição com o Tinkers 3. Peça de pedra na Mesa + argila derretida = peça de pedra carbonizada (material
// composto); 3 lingotes de cobalto + 1 sucata de netherita = Manyullyn, que sai como lingote no molde.
teste("tinkers3_fundicao", 500, (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 7.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  for (let x = 3; x <= 5; x++) for (let z = 2; z <= 4; z++) t.setBlockType("cl:tijolos_refratarios", { x, y: 1, z });
  const anel = [];
  for (let k = -1; k <= 1; k++) anel.push([4 + k, 1], [4 + k, 5], [2, 3 + k], [6, 3 + k]);
  for (const [x, z] of anel) t.setBlockType("cl:tijolos_refratarios", { x, y: 2, z });
  t.setBlockPermutation(BlockPermutation.resolve("cl:controlador_fundicao", { "minecraft:cardinal_direction": "south" }), { x: 4, y: 2, z: 1 });
  t.setBlockType("cl:tanque_refratario", { x: 2, y: 2, z: 3 });
  t.setBlockType("cl:dreno_fundicao", { x: 6, y: 2, z: 3 });
  t.setBlockType("cl:torneira", { x: 7, y: 2, z: 3 });
  t.setBlockType("cl:mesa_fundicao", { x: 7, y: 1, z: 3 });
  const usar = (slot, item, pos) => {
    inv.setItem(slot, item ? new ItemStack(item, 1) : undefined);
    j.selectedSlotIndex = slot;
    j.lookAtBlock(pos);
    return j.interactWithBlock(pos, Direction.Up);
  };
  t.runAfterDelay(5, () => log(`tinkers3_fundicao: lava ${usar(0, "minecraft:lava_bucket", { x: 2, y: 2, z: 3 })}`));
  t.runAfterDelay(15, () => log(`tinkers3_fundicao: controlador ${usar(1, undefined, { x: 4, y: 2, z: 1 })}`));
  t.runAfterDelay(25, () => {
    t.spawnItem(new ItemStack("minecraft:clay_ball", 1), { x: 4.5, y: 2.5, z: 3.5 });
    log(`tinkers3_fundicao: peça na mesa ${usar(2, "cl:peca_cabeca_picareta_pedra", { x: 7, y: 1, z: 3 })}`);
  });
  t.runAfterDelay(90, () => log(`tinkers3_fundicao: torneira ${usar(3, undefined, { x: 7, y: 2, z: 3 })}`));
  t.runAfterDelay(110, () => {
    log(`tinkers3_fundicao: pegar ${usar(4, undefined, { x: 7, y: 1, z: 3 })}`);
    t.spawnItem(new ItemStack("cl:lingote_cobalto", 3), { x: 4.5, y: 2.5, z: 3.5 });
    t.spawnItem(new ItemStack("minecraft:netherite_scrap", 1), { x: 4.5, y: 2.5, z: 3.5 });
  });
  t.runAfterDelay(200, () => log(`tinkers3_fundicao: molde ${usar(5, "cl:molde_lingote", { x: 7, y: 1, z: 3 })}`));
  t.runAfterDelay(210, () => log(`tinkers3_fundicao: torneira 2 ${usar(6, undefined, { x: 7, y: 2, z: 3 })}`));
  t.runAfterDelay(230, () => log(`tinkers3_fundicao: pegar 2 ${usar(7, undefined, { x: 7, y: 1, z: 3 })}`));
  t.runAfterDelay(250, () => {
    const peca = quantos(j, "cl:peca_cabeca_picareta_pedra_refrataria");
    const many = quantos(j, "cl:lingote_manyullyn");
    log(`tinkers3_fundicao: peça carbonizada=${peca} manyullyn=${many}`);
    t.assert(peca === 1, "o material composto não saiu");
    t.assert(many === 1, "a liga Manyullyn não saiu");
    t.succeed();
  });
});

// 1.27.0: mundo dos slimes. Com tique aleatório rápido, a muda de Raízes-do-Céu vira árvore e a drusa brota cristal;
// o Slime-do-Céu nasce; a ilha de slime carrega.
teste("tinkers3_slime", 2400, (t) => {
  t.setBlockType("cl:grama_slime_ceu", { x: 2, y: 1, z: 2 });
  t.setBlockType("cl:muda_slime_ceu", { x: 2, y: 2, z: 2 });
  // 9 drusas espaçadas (cada uma tem 1 chance em 3 a cada 30-90 s).
  const drusas = [];
  for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) drusas.push({ x: 4 + a * 2, y: 3, z: 1 + b * 2 });
  for (const d of drusas) t.setBlockType("cl:cristal_slime_brotando_terra", d);
  let slime;
  const j = robo(t, { x: 2.5, y: 2, z: 4.5 });
  t.runAfterDelay(5, () => {
    slime = t.spawn("cl:slime_ceu", { x: 1, y: 2, z: 6 });
    log(`tinkers3_slime: slime do céu ${slime?.isValid}`);
  });
  // Farinha de osso na muda (até crescer).
  for (let k = 0; k < 10; k++)
    t.runAfterDelay(20 + k * 8, () => {
      if (t.getBlock({ x: 2, y: 2, z: 2 }).typeId !== "cl:muda_slime_ceu") return;
      j.getComponent("inventory").container.setItem(0, new ItemStack("minecraft:bone_meal", 1));
      j.selectedSlotIndex = 0;
      j.lookAtBlock({ x: 2, y: 2, z: 2 });
      j.interactWithBlock({ x: 2, y: 2, z: 2 }, Direction.Up);
    });
  t.runAfterDelay(2300, () => {
    let troncos = 0, folhas = 0;
    for (let y = 2; y <= 14; y++) for (let x = 0; x <= 4; x++) for (let z = 0; z <= 4; z++) {
      const id = t.getBlock({ x, y, z }).typeId;
      if (id === "cl:tronco_raizceu") troncos++;
      if (id === "cl:folhas_slime_ceu") folhas++;
    }
    let cachos = 0;
    for (let x = 3; x <= 7; x++) for (let y = 2; y <= 4; y++) for (let z = 0; z <= 6; z++) if (t.getBlock({ x, y, z }).typeId === "cl:cacho_cristal_slime_terra") cachos++;
    log(`tinkers3_slime: troncos=${troncos} folhas=${folhas} cachos=${cachos}`);
    t.assert(troncos >= 5 && folhas >= 10, "a muda de slime não virou árvore");
    t.assert(cachos >= 1, "a drusa não brotou cristal");
    t.succeed();
  });
});

// 1.28.0: armas do Tinkers 3. O robô veste o Peitoral de Placa de cobalto, joga um Shuriken e atira com o Arco Longo.
teste("tinkers3_armas", 160, (t) => {
  const j = robo(t, { x: 2.5, y: 1, z: 2.5 });
  const inv = j.getComponent("inventory").container;
  t.runAfterDelay(5, () => {
    j.getComponent("equippable").setEquipment(EquipmentSlot.Chest, new ItemStack("cl:peitoral_placa_cobalto", 1));
    inv.setItem(0, new ItemStack("cl:shuriken_ferro", 4));
    inv.setItem(1, new ItemStack("cl:arco_longo_ferro", 1));
    inv.setItem(2, new ItemStack("minecraft:arrow", 8));
    j.selectedSlotIndex = 0;
    j.lookAtLocation(t.worldLocation({ x: 6.5, y: 2, z: 6.5 }));
    log(`tinkers3_armas: shuriken ${j.useItemInSlot(0)}`);
  });
  let viu = false;
  const ouvir = world.afterEvents.entitySpawn.subscribe(({ entity }) => {
    if (entity.typeId === "cl:shuriken_proj") viu = true;
  });
  t.runAfterDelay(30, () => {
    j.selectedSlotIndex = 1;
    log(`tinkers3_armas: arco ${j.useItemInSlot(1)}`);
  });
  t.runAfterDelay(60, () => j.stopUsingItem());
  let flecha = false;
  t.runAfterDelay(63, () => { flecha = t.getDimension().getEntities({ type: "minecraft:arrow", location: j.location, maxDistance: 30 }).length > 0; });
  t.runAfterDelay(80, () => {
    const peito = j.getComponent("equippable").getEquipment(EquipmentSlot.Chest)?.typeId;
    const arco = inv.getItem(1);
    world.afterEvents.entitySpawn.unsubscribe(ouvir);
    log(`tinkers3_armas: peito=${peito} shuriken voou=${viu} shurikens=${quantos(j, "cl:shuriken_ferro")} flecha=${flecha} arco gasto=${arco?.getComponent("durability")?.damage} flechas=${quantos(j, "minecraft:arrow")}`);
    t.assert(peito === "cl:peitoral_placa_cobalto", "não vestiu a armadura");
    t.assert(viu, "o shuriken não voou");
    t.assert(flecha || quantos(j, "minecraft:arrow") < 8, "o arco não atirou");
    t.succeed();
  });
});

// 1.29.0: Fusor + Aquecedor derretem ferro e a torneira enche o molde de lingote; dois Fusores (cobre e estanho) no
// Ligador fazem bronze.
teste("tinkers3_fusor", 400, (t) => {
  const j = robo(t, { x: 3.5, y: 1, z: 2.5 });
  const inv = j.getComponent("inventory").container;
  t.setBlockType("cl:aquecedor", { x: 1, y: 1, z: 1 });
  t.setBlockType("cl:fusor", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:torneira", { x: 2, y: 2, z: 1 });
  t.setBlockType("cl:mesa_fundicao", { x: 2, y: 1, z: 1 });
  for (const x of [4, 6]) {
    t.setBlockType("cl:aquecedor", { x, y: 1, z: 4 });
    t.setBlockType("cl:fusor", { x, y: 2, z: 4 });
  }
  t.setBlockType("cl:ligador", { x: 5, y: 2, z: 4 });
  t.setBlockType("cl:torneira", { x: 5, y: 2, z: 5 });
  t.setBlockType("cl:mesa_fundicao", { x: 5, y: 1, z: 5 });
  const tocar = (item, pos) => {
    // Com item: no espaço 0; de mão vazia: o espaço 8 (para não apagar o que já recolheu).
    if (item) inv.setItem(0, new ItemStack(item, 1));
    j.selectedSlotIndex = item ? 0 : 8;
    j.lookAtBlock(pos);
    j.interactWithBlock(pos, Direction.Up);
  };
  const passos = [
    ["minecraft:coal_block", { x: 1, y: 1, z: 1 }], ["cl:molde_lingote", { x: 2, y: 1, z: 1 }], ["minecraft:iron_ingot", { x: 1, y: 2, z: 1 }],
    ["minecraft:coal_block", { x: 4, y: 1, z: 4 }], ["minecraft:coal_block", { x: 6, y: 1, z: 4 }], ["cl:molde_lingote", { x: 5, y: 1, z: 5 }],
    ["minecraft:copper_ingot", { x: 4, y: 2, z: 4 }], ["minecraft:copper_ingot", { x: 4, y: 2, z: 4 }], ["minecraft:copper_ingot", { x: 4, y: 2, z: 4 }],
    ["cl:lingote_estanho", { x: 6, y: 2, z: 4 }],
  ];
  passos.forEach(([item, pos], k) => t.runAfterDelay(5 + k * 4, () => tocar(item, pos)));
  t.runAfterDelay(160, () => tocar(undefined, { x: 2, y: 2, z: 1 }));
  t.runAfterDelay(170, () => tocar(undefined, { x: 5, y: 2, z: 5 }));
  t.runAfterDelay(190, () => tocar(undefined, { x: 2, y: 1, z: 1 }));
  t.runAfterDelay(200, () => tocar(undefined, { x: 5, y: 1, z: 5 }));
  t.runAfterDelay(220, () => {
    const ferro = quantos(j, "minecraft:iron_ingot"), bronze = quantos(j, "cl:lingote_bronze");
    log(`tinkers3_fusor: ferro=${ferro} bronze=${bronze} moldes=${quantos(j, "cl:molde_lingote")}`);
    t.assert(ferro >= 1, "o Fusor não derreteu o ferro");
    t.assert(bronze >= 1, "o Ligador não fez bronze");
    t.succeed();
  });
});

// 1.30.0: Tinkers parte 5. Autofundir (habilidade de 4 itens: só na Bigorna) faz o minério de ferro sair lingote;
// Expandido abre a picareta em 3×3; Mochila de Porco guarda a vaca; Estacas Punji ferem o porco; Picareta de Guerra
// atira flecha; Cajado do Ender teleporta; Baú de Peças guarda a peça e solta ao quebrar.
teste("tinkers3_extras", 420, (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 1.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const dim = t.getDimension();
  const pôr = (id, p) => { try { t.setBlockType(id, p); } catch (e) { log(`tinkers3_extras: não pôs ${id} em ${JSON.stringify(p)}: ${e}`); } };
  pôr("minecraft:iron_ore", { x: 1, y: 3, z: 4 });
  for (let x = 4; x <= 6; x++) for (let y = 2; y <= 4; y++) pôr("minecraft:stone", { x, y, z: 4 });
  pôr("minecraft:stone", { x: 1, y: 2, z: 7 });
  pôr("cl:bau_pecas", { x: 3, y: 2, z: 7 });
  pôr("cl:estacas_punji", { x: 7, y: 2, z: 1 });
  const vaca = t.spawn("minecraft:cow", { x: 1.5, y: 2, z: 3.5 });
  const porco = t.spawn("minecraft:pig", { x: 7.5, y: 2, z: 1.5 });
  let porcoVida = 99;
  const ouvir = system.runInterval(() => {
    try {
      if (porco.isValid) porcoVida = Math.min(porcoVida, porco.getComponent("health").currentValue);
    } catch { /* */ }
  }, 2);
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`tinkers3_extras: ${c} -> ${e}`); } };
  t.runAfterDelay(4, () => {
    inv.setItem(4, new ItemStack("cl:mochila_porco", 1));
    j.selectedSlotIndex = 4;
    j.lookAtEntity(vaca);
    log(`tinkers3_extras: mochila de porco ${j.useItemInSlot(4)}`);
  });
  t.runAfterDelay(12, () => {
    inv.setItem(0, new ItemStack("cl:picareta_cobalto", 1));
    for (const [id, n, k] of [["minecraft:raw_iron", 1, 10], ["minecraft:blast_furnace", 1, 11], ["minecraft:iron_ingot", 1, 12], ["minecraft:coal_block", 2, 13],
      ["minecraft:piston", 2, 14], ["cl:lingote_bronze_ametista", 1, 15], ["cl:bola_slime_icor", 2, 16]]) inv.setItem(k, new ItemStack(id, n));
    j.selectedSlotIndex = 0;
    cmd("scriptevent cl:teste_tc_mod autofundir");
  });
  t.runAfterDelay(14, () => cmd("scriptevent cl:teste_tc_mod autofundir bigorna"));
  t.runAfterDelay(16, () => cmd("scriptevent cl:teste_tc_mod expandido bigorna"));
  t.runAfterDelay(20, () => {
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 1, y: 3, z: 4 });
    log(`tinkers3_extras: quebrar minério ${j.breakBlock({ x: 1, y: 3, z: 4 }, Direction.North)}`);
  });
  let lingote = [];
  t.runAfterDelay(70, () => {
    lingote = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 1.5, y: 3.5, z: 4.5 }), maxDistance: 3 }).map((e) => e.getComponent("item")?.itemStack.typeId);
    inv.setItem(1, new ItemStack("cl:picareta_cobalto", 1));
    j.selectedSlotIndex = 1;
    cmd("scriptevent cl:teste_tc_mod expandido bigorna");
  });
  t.runAfterDelay(74, () => {
    j.teleport(t.worldLocation({ x: 5.5, y: 2, z: 1.5 }));
    j.selectedSlotIndex = 1;
    j.lookAtBlock({ x: 5, y: 3, z: 4 });
    log(`tinkers3_extras: quebrar parede ${j.breakBlock({ x: 5, y: 3, z: 4 }, Direction.North)}`);
  });
  let pedra = -1, flechas = -1, pos;
  t.runAfterDelay(140, () => {
    pedra = 0;
    for (let x = 4; x <= 6; x++) for (let y = 2; y <= 4; y++) if (t.getBlock({ x, y, z: 4 }).typeId === "minecraft:stone") pedra++;
    inv.setItem(5, new ItemStack("cl:picareta_guerra", 1));
    inv.setItem(6, new ItemStack("minecraft:arrow", 4));
    j.selectedSlotIndex = 5;
    j.lookAtLocation(t.worldLocation({ x: 5.5, y: 3, z: 7 }));
    log(`tinkers3_extras: picareta de guerra ${j.useItemInSlot(5)}`);
  });
  t.runAfterDelay(150, () => {
    flechas = quantos(j, "minecraft:arrow");
    j.teleport(t.worldLocation({ x: 1.5, y: 2, z: 1.5 }));
    inv.setItem(2, new ItemStack("cl:cajado_ender", 1));
    j.selectedSlotIndex = 2;
    j.lookAtBlock({ x: 1, y: 2, z: 7 });
  });
  t.runAfterDelay(152, () => log(`tinkers3_extras: cajado ${j.useItemInSlot(2)}`));
  let pecas = -1;
  t.runAfterDelay(170, () => {
    pos = t.relativeLocation(j.location);
    j.teleport(t.worldLocation({ x: 3.5, y: 2, z: 5.5 }));
    inv.setItem(3, new ItemStack("cl:peca_cabo_ferro", 2));
    j.selectedSlotIndex = 3;
    j.lookAtBlock({ x: 3, y: 2, z: 7 });
    j.interactWithBlock({ x: 3, y: 2, z: 7 }, Direction.North);
  });
  t.runAfterDelay(180, () => {
    pecas = quantos(j, "cl:peca_cabo_ferro");
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 3, y: 2, z: 7 });
    j.breakBlock({ x: 3, y: 2, z: 7 }, Direction.North);
  });
  t.runAfterDelay(380, () => {
    system.clearRun(ouvir);
    // O baú fica na beira da área: a peça às vezes pula para fora e cai no chão lá embaixo.
    const soltou = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 3.5, y: 2.5, z: 7.5 }), maxDistance: 32 }).map((e) => e.getComponent("item")?.itemStack.typeId);
    const pegou = quantos(j, "cl:peca_cabo_ferro"); // o robô às vezes recolhe o que caiu do baú
    const lore = inv.getItem(4)?.getLore() ?? [];
    log(`tinkers3_extras: drops minério=${JSON.stringify(lingote)} pedra que sobrou=${pedra}/9 vaca guardada=${!vaca.isValid} lore=${JSON.stringify(lore)} porco vida=${porcoVida} flechas=${flechas} pos=${JSON.stringify(pos)} peças no robô=${pecas} recolheu=${pegou} soltou=${JSON.stringify(soltou)} bau=${t.getBlock({ x: 3, y: 2, z: 7 }).typeId}`);
    t.assert(lingote.includes("minecraft:iron_ingot"), "Autofundir não fundiu o minério");
    t.assert(pedra <= 1, "Expandido não abriu a área");
    t.assert(!vaca.isValid && lore.length > 0, "a Mochila de Porco não guardou a vaca");
    t.assert(porcoVida < 10, "as Estacas Punji não feriram");
    t.assert(flechas === 3, "a Picareta de Guerra não atirou");
    t.assert(pos && pos.z > 6, "o Cajado do Ender não teleportou");
    t.assert(pecas === 0 && (soltou.includes("cl:peca_cabo_ferro") || pegou === 2), "o Baú de Peças não guardou/soltou");
    t.succeed();
  });
});

// 1.31.0: Artefatos (Visão Noturna e Força pelos óculos e pela luva; Pantufas de Coelho tiram o dano de queda;
// Frasco de Antídoto corta o veneno para 5 s; Aquecedor de Picareta funde o minério) e a mochila que guarda na mão.
teste("artefatos", 400, (t) => {
  const j = robo(t, { x: 2.5, y: 2, z: 2.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`artefatos: ${c} -> ${e}`); } };
  t.setBlockType("minecraft:iron_ore", { x: 2, y: 2, z: 5 });
  const equipar = (id, k) => t.runAfterDelay(4 + k * 3, () => {
    inv.setItem(0, new ItemStack(`cl:${id}`, 1));
    j.selectedSlotIndex = 0;
    cmd(`scriptevent cl:teste_artefato ${id}`);
  });
  ["oculos_visao_noturna", "luva_forca", "pantufas_coelho", "frasco_antidoto", "aquecedor_picareta"].forEach(equipar);
  let efeitos = {};
  t.runAfterDelay(50, () => {
    cmd("scriptevent cl:teste_artefato lista");
    efeitos = { visao: !!j.getEffect("night_vision"), forca: !!j.getEffect("strength") };
    j.addEffect("poison", 600, { amplifier: 0 });
  });
  let veneno = -1;
  t.runAfterDelay(72, () => (veneno = j.getEffect("poison")?.duration ?? -1));
  t.runAfterDelay(73, () => {
    j.removeEffect("poison");
    j.getComponent("health").resetToMaxValue();
    j.teleport(t.worldLocation({ x: 2.5, y: 14, z: 2.5 }));
  });
  let vida = -1;
  t.runAfterDelay(115, () => {
    vida = j.getComponent("health").currentValue;
    inv.setItem(1, new ItemStack("minecraft:iron_pickaxe", 1));
    j.selectedSlotIndex = 1;
    j.lookAtBlock({ x: 2, y: 2, z: 5 });
    j.breakBlock({ x: 2, y: 2, z: 5 }, Direction.North);
    quandoQuebrar(0);
  });
  let drops = [];
  // O robô às vezes demora mais para quebrar: espera o minério sair (até 9 s).
  const quandoQuebrar = (n) => (n < 90 && t.getBlock({ x: 2, y: 2, z: 5 }).typeId === "minecraft:iron_ore" ? t.runAfterDelay(2, () => quandoQuebrar(n + 1)) : t.runAfterDelay(15, guardar));
  const guardar = () => {
    drops = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 2.5, y: 2.5, z: 5.5 }), maxDistance: 3 }).map((e) => e.getComponent("item")?.itemStack.typeId);
    // Mochila na mão: guarda o que está fora da barra rápida.
    inv.setItem(2, new ItemStack("cl:mochila", 1));
    inv.setItem(12, new ItemStack("minecraft:cobblestone", 40));
    inv.setItem(20, new ItemStack("minecraft:cobblestone", 30));
    j.selectedSlotIndex = 2;
    cmd("scriptevent cl:teste_mochila_mao");
    t.runAfterDelay(10, conferir);
  };
  const conferir = () => {
    const pedra = quantos(j, "minecraft:cobblestone");
    const lore = inv.getItem(2)?.getLore() ?? [];
    log(`artefatos: efeitos=${JSON.stringify(efeitos)} veneno=${veneno} vida depois da queda=${vida} drops=${JSON.stringify(drops)} lingote no robô=${quantos(j, "minecraft:iron_ingot")} cru=${quantos(j, "minecraft:raw_iron")} minério=${t.getBlock({ x: 2, y: 2, z: 5 }).typeId} pedra no robô=${pedra} mochila=${JSON.stringify(lore)}`);
    t.assert(efeitos.visao && efeitos.forca, "óculos/luva sem efeito");
    t.assert(veneno > 0 && veneno <= 100, "o Frasco de Antídoto não cortou o veneno");
    t.assert(vida >= 20, "as Pantufas de Coelho não tiraram o dano de queda");
    t.assert(drops.includes("minecraft:iron_ingot") || quantos(j, "minecraft:iron_ingot") > 0, "o Aquecedor de Picareta não fundiu");
    t.assert(pedra === 0 && lore.join("").includes("2/27"), "a mochila da mão não guardou");
    t.succeed();
  };
});

// 1.32.0: Iron Chests (o baú de ferro vira entidade com páginas, bater guarda com tudo, a melhoria troca o baú normal
// sem esvaziar) e Storage Drawers (gaveta guarda e tira, compactadora, controlador, quebrar guarda no item).
teste("armazenamento", 420, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 2.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const dim = t.getDimension();
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`armazenamento: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const ent = () => dim.getEntities({ type: "cl:bau_grande", location: t.worldLocation({ x: 2.5, y: 2, z: 4.5 }), maxDistance: 1.5 })[0];
  t.setBlockType("minecraft:chest", { x: 5, y: 2, z: 4 });
  t.setBlockType("cl:gaveta", { x: 2, y: 2, z: 6 });
  t.setBlockType("cl:controlador_gavetas", { x: 3, y: 2, z: 6 });
  t.setBlockType("cl:gaveta_compactadora", { x: 5, y: 2, z: 6 });
  const r = {};
  t.runAfterDelay(4, () => {
    inv.setItem(0, new ItemStack("cl:bau_ferro", 1));
    j.selectedSlotIndex = 0;
    j.lookAtBlock({ x: 2, y: 1, z: 4 });
    r.pos = j.useItemInSlotOnBlock(0, { x: 2, y: 1, z: 4 }, Direction.Up);
  });
  t.runAfterDelay(10, () => {
    const m = ent();
    r.entidade = !!m;
    m?.getComponent("inventory").container.setItem(0, new ItemStack("minecraft:diamond", 5));
    cmd("scriptevent cl:teste_bau pagina");
  });
  t.runAfterDelay(14, () => {
    r.pagina2Vazia = !ent()?.getComponent("inventory").container.getItem(0);
    cmd("scriptevent cl:teste_bau recolher");
  });
  t.runAfterDelay(18, () => {
    r.recolheu = !ent() && t.getBlock({ x: 2, y: 2, z: 4 }).typeId === "minecraft:air";
    r.lore = JSON.stringify(inv.getItem(0)?.getLore() ?? inv.getItem(1)?.getLore());
    // Põe de novo: volta com os diamantes.
    for (let k = 0; k < 9; k++) if (inv.getItem(k)?.typeId === "cl:bau_ferro") j.selectedSlotIndex = k;
    j.lookAtBlock({ x: 2, y: 1, z: 4 });
    j.useItemInSlotOnBlock(j.selectedSlotIndex, { x: 2, y: 1, z: 4 }, Direction.Up);
  });
  t.runAfterDelay(26, () => {
    r.voltou = ent()?.getComponent("inventory").container.getItem(0)?.amount ?? 0;
    // Melhoria no baú normal com 3 diamantes.
    t.getBlock({ x: 5, y: 2, z: 4 }).getComponent("inventory").container.setItem(0, new ItemStack("minecraft:diamond", 3));
    inv.setItem(3, new ItemStack("cl:melhoria_bau_madeira_cobre", 1));
    j.selectedSlotIndex = 3;
    j.lookAtBlock({ x: 5, y: 2, z: 4 });
    j.useItemInSlotOnBlock(3, { x: 5, y: 2, z: 4 }, Direction.Up);
  });
  // O robô não dispara o toque num baú do jogo: a mesma função pelo scriptevent, de cima do baú.
  t.runAfterDelay(29, () => {
    if (t.getBlock({ x: 5, y: 2, z: 4 }).typeId !== "minecraft:chest") return;
    j.teleport(t.worldLocation({ x: 5.5, y: 3, z: 4.5 }));
    cmd("scriptevent cl:teste_bau melhorar cl:melhoria_bau_madeira_cobre");
  });
  t.runAfterDelay(34, () => {
    r.melhorado = t.getBlock({ x: 5, y: 2, z: 4 }).typeId;
    const m = dim.getEntities({ type: "cl:bau_grande", location: t.worldLocation({ x: 5.5, y: 2, z: 4.5 }), maxDistance: 1.5 })[0];
    r.diamantesNoCobre = m?.getComponent("inventory").container.getItem(0)?.amount ?? 0;
    // Gaveta: guarda 64 pedregulhos e tira 64.
    inv.setItem(4, new ItemStack("minecraft:cobblestone", 64));
    j.selectedSlotIndex = 4;
    const g = w({ x: 2, y: 2, z: 6 });
    cmd(`scriptevent cl:teste_gaveta por ${g.x} ${g.y} ${g.z} 0`);
  });
  t.runAfterDelay(38, () => {
    r.guardou = quantos(j, "minecraft:cobblestone") === 0;
    const g = w({ x: 2, y: 2, z: 6 });
    cmd(`scriptevent cl:teste_gaveta tirar ${g.x} ${g.y} ${g.z} 0`);
  });
  t.runAfterDelay(42, () => {
    r.tirou = quantos(j, "minecraft:cobblestone");
    // Compactadora: 18 pepitas viram 2 lingotes.
    inv.setItem(5, new ItemStack("minecraft:iron_nugget", 18));
    j.selectedSlotIndex = 5;
    const g = w({ x: 5, y: 2, z: 6 });
    cmd(`scriptevent cl:teste_gaveta por ${g.x} ${g.y} ${g.z} 0`);
    cmd(`scriptevent cl:teste_gaveta tirar ${g.x} ${g.y} ${g.z} 1`);
  });
  t.runAfterDelay(46, () => {
    r.lingotes = quantos(j, "minecraft:iron_ingot");
    // Controlador: com o item na mão, guarda na gaveta ligada (vazia).
    inv.setItem(6, new ItemStack("minecraft:cobblestone", 30));
    j.selectedSlotIndex = 6;
    const c = w({ x: 3, y: 2, z: 6 });
    cmd(`scriptevent cl:teste_gaveta controlador ${c.x} ${c.y} ${c.z}`);
  });
  t.runAfterDelay(50, () => {
    r.controlador = quantos(j, "minecraft:cobblestone");
    // Mais 64 na gaveta (94): a batida de quebrar tira uma pilha (como no mod) e o resto vai no item.
    for (let k = 0; k < 9; k++) if (inv.getItem(k)?.typeId === "minecraft:cobblestone") j.selectedSlotIndex = k;
    const g = w({ x: 2, y: 2, z: 6 });
    cmd(`scriptevent cl:teste_gaveta por ${g.x} ${g.y} ${g.z} 0`);
  });
  t.runAfterDelay(54, () => {
    j.selectedSlotIndex = 8;
    j.lookAtBlock({ x: 2, y: 2, z: 6 });
    j.breakBlock({ x: 2, y: 2, z: 6 }, Direction.North);
  });
  t.runAfterDelay(400, () => {
    const caiu = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 2.5, y: 2.5, z: 6.5 }), maxDistance: 3 }).map((e) => e.getComponent("item")?.itemStack);
    const gav = caiu.find((i) => i?.typeId === "cl:gaveta") ?? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => inv.getItem(k)).find((i) => i?.typeId === "cl:gaveta");
    r.gavetaItem = gav ? JSON.stringify(gav.getLore()) : "nada";
    r.bloco = t.getBlock({ x: 2, y: 2, z: 6 }).typeId;
    log(`armazenamento: ${JSON.stringify(r)}`);
    t.assert(r.entidade && r.pagina2Vazia, "o baú de ferro não virou baú com páginas");
    t.assert(r.recolheu && r.voltou === 5, "o baú não guardou/devolveu o que tinha");
    t.assert(r.melhorado === "cl:bau_cobre" && r.diamantesNoCobre === 3, "a melhoria não trocou o baú sem esvaziar");
    t.assert(r.guardou && r.tirou === 64, "a gaveta não guardou/tirou");
    t.assert(r.lingotes === 2, "a compactadora não compactou");
    t.assert(r.controlador === 64, "o controlador não guardou");
    t.assert(r.gavetaItem.includes("30"), "a gaveta quebrada não guardou o que tinha");
    t.succeed();
  });
});

// 1.33.0: Jetpack de Ferro carregado sobe e gasta RF; Mega Tocha tira o zumbi que nasce; Lanterna Sinalizadora põe
// luzes; morrer deixa um Túmulo que devolve tudo.
teste("jetpack_tocha_tumulo", 300, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const dim = t.getDimension();
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`jetpack: ${c} -> ${e}`); } };
  const r = {};
  t.setBlockType("cl:tocha_mega", { x: 6, y: 2, z: 6 });
  t.setBlockType("cl:lanterna_feral", { x: 1, y: 2, z: 6 });
  t.runAfterDelay(4, () => {
    j.getComponent("equippable").setEquipment(EquipmentSlot.Chest, new ItemStack("cl:jetpack_ferro", 1));
    cmd("scriptevent cl:teste_jetpack carregar");
    const z = t.spawn("minecraft:zombie", { x: 6.5, y: 2, z: 2.5 });
    t.runAfterDelay(3, () => (r.zumbiSumiu = !z.isValid));
  });
  t.runAfterDelay(30, () => {
    r.y0 = j.location.y;
    cmd("scriptevent cl:teste_jetpack voar 30");
  });
  t.runAfterDelay(58, () => {
    r.subiu = Math.round((j.location.y - r.y0) * 10) / 10;
  });
  t.runAfterDelay(90, () => {
    r.lore = JSON.stringify(j.getComponent("equippable").getEquipment(EquipmentSlot.Chest)?.getLore());
    r.vida = j.getComponent("health").currentValue;
    let luzes = 0;
    for (let x = -6; x <= 8; x++) for (let y = 1; y <= 9; y++) for (let z = -6; z <= 12; z++) {
      try {
        if (dim.getBlock(t.worldBlockLocation({ x, y, z }))?.typeId.startsWith("minecraft:light_block")) luzes++;
      } catch { /* */ }
    }
    r.luzes = luzes;
    // Túmulo: o robô morre com 10 terras.
    j.getComponent("equippable").setEquipment(EquipmentSlot.Chest, undefined);
    inv.setItem(0, new ItemStack("minecraft:dirt", 10));
    j.teleport(t.worldLocation({ x: 3.5, y: 2, z: 3.5 }));
  });
  t.runAfterDelay(96, () => j.kill());
  t.runAfterDelay(110, () => {
    for (let x = 0; x <= 7; x++) for (let y = 1; y <= 5; y++) for (let z = 0; z <= 7; z++)
      if (t.getBlock({ x, y, z }).typeId === "cl:tumulo") r.tumulo = t.worldBlockLocation({ x, y, z });
    try { j.respawn(); } catch (e) { log(`jetpack: respawn ${e}`); }
  });
  t.runAfterDelay(140, () => {
    if (!r.tumulo) return;
    const p = { x: r.tumulo.x - t.worldBlockLocation({ x: 0, y: 0, z: 0 }).x, y: r.tumulo.y - t.worldBlockLocation({ x: 0, y: 0, z: 0 }).y, z: r.tumulo.z - t.worldBlockLocation({ x: 0, y: 0, z: 0 }).z };
    j.teleport(t.worldLocation({ x: p.x + 0.5, y: p.y, z: p.z - 1.5 }));
    j.lookAtBlock(p);
    j.interactWithBlock(p, Direction.North);
  });
  t.runAfterDelay(150, () => {
    r.terra = quantos(j, "minecraft:dirt");
    log(`jetpack_tocha_tumulo: ${JSON.stringify(r)}`);
    t.assert(r.subiu > 3, "o jetpack não subiu");
    t.assert(r.lore && !r.lore.includes("800.000 / 800.000"), "o jetpack não gastou RF");
    t.assert(r.zumbiSumiu, "a Mega Tocha não segurou o zumbi");
    t.assert(r.luzes > 0, "a Lanterna Sinalizadora não pôs luz");
    t.assert(r.tumulo && r.terra === 10, "o túmulo não guardou/devolveu");
    t.succeed();
  });
});

// 1.34.0: Farmer's Delight 1.3.0: torta servida em 4 fatias, banquete servido com tigela, sidra dá absorção, presunto
// do porco abatido com faca, armário abre como baú, tora na tábua com machado dá casca, rede de segurança sem dano.
teste("farmers2", 320, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 1.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const dim = t.getDimension();
  const r = {};
  t.setBlockType("cl:torta_maca", { x: 3, y: 2, z: 3 });
  t.setBlockType("cl:frango_assado", { x: 4, y: 2, z: 3 });
  t.setBlockType("cl:armario_carvalho", { x: 1, y: 2, z: 3 });
  t.setBlockType("cl:tabua_cortar", { x: 6, y: 2, z: 3 });
  t.setBlockType("cl:rede_seguranca", { x: 2, y: 2, z: 6 });
  const tocar = (pos, item) => {
    if (item) inv.setItem(0, new ItemStack(item, 1));
    j.selectedSlotIndex = item ? 0 : 8;
    j.lookAtBlock(pos);
    j.interactWithBlock(pos, Direction.Up);
  };
  for (let k = 0; k < 4; k++) t.runAfterDelay(5 + k * 4, () => tocar({ x: 3, y: 2, z: 3 }));
  t.runAfterDelay(24, () => {
    r.fatias = quantos(j, "cl:fatia_torta_maca");
    r.tortaAcabou = t.getBlock({ x: 3, y: 2, z: 3 }).typeId === "minecraft:air";
    tocar({ x: 4, y: 2, z: 3 }, "minecraft:bowl");
  });
  t.runAfterDelay(30, () => {
    r.prato = quantos(j, "cl:prato_frango_assado");
    tocar({ x: 1, y: 2, z: 3 });
  });
  t.runAfterDelay(36, () => {
    r.armario = dim.getEntities({ type: "cl:bau_grande", location: t.worldLocation({ x: 1.5, y: 2, z: 3.5 }), maxDistance: 1.5 }).length;
    tocar({ x: 6, y: 2, z: 3 }, "minecraft:oak_log");
  });
  t.runAfterDelay(42, () => tocar({ x: 6, y: 2, z: 3 }, "minecraft:iron_axe"));
  t.runAfterDelay(50, () => {
    r.casca = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 6.5, y: 2.5, z: 3.5 }), maxDistance: 2 }).map((e) => e.getComponent("item")?.itemStack.typeId);
    // Presunto: porco abatido pelo robô com faca.
    inv.setItem(1, new ItemStack("cl:faca_ferro", 1));
    j.selectedSlotIndex = 1;
    const porco = t.spawn("minecraft:pig", { x: 5.5, y: 2, z: 5.5 });
    t.runAfterDelay(2, () => porco.isValid && porco.applyDamage(100, { cause: "entityAttack", damagingEntity: j }));
  });
  t.runAfterDelay(60, () => {
    r.presunto = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 5.5, y: 2, z: 5.5 }), maxDistance: 3 }).some((e) => e.getComponent("item")?.itemStack.typeId === "cl:presunto") || quantos(j, "cl:presunto") > 0;
    // Sidra: absorção.
    inv.setItem(2, new ItemStack("cl:sidra_maca", 1));
    j.selectedSlotIndex = 2;
    j.useItemInSlot(2);
  });
  t.runAfterDelay(110, () => {
    j.stopUsingItem();
    r.absorcao = !!j.getEffect("absorption");
    j.getComponent("health").resetToMaxValue();
    j.teleport(t.worldLocation({ x: 2.5, y: 14, z: 6.5 }));
  });
  t.runAfterDelay(170, () => {
    r.vida = j.getComponent("health").currentValue;
    log(`farmers2: ${JSON.stringify(r)}`);
    t.assert(r.fatias === 4 && r.tortaAcabou, "a torta não serviu 4 fatias");
    t.assert(r.prato === 1, "o banquete não serviu com a tigela");
    t.assert(r.armario === 1, "o armário não virou baú");
    t.assert(r.casca.includes("cl:casca_arvore"), "a tábua não deu casca com o machado");
    t.assert(r.presunto, "o porco não deu presunto");
    t.assert(r.vida >= 19, "a rede de segurança não segurou a queda");
    t.succeed();
  });
});

// 1.35.0: Waystones 26: Placa de Dobra ligada por fragmento leva de uma à outra; Pergaminho em Branco se vincula à
// Pedra do Caminho e leva até ela.
teste("waystones2", 260, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const r = {};
  t.setBlockType("cl:placa_dobra", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:placa_dobra", { x: 6, y: 2, z: 6 });
  t.setBlockType("cl:pedra_caminho_musgo", { x: 6, y: 2, z: 1 });
  const tocar = (pos, item, slot = 0) => {
    if (item) inv.setItem(slot, new ItemStack(item, 1));
    j.selectedSlotIndex = item ? slot : 8;
    j.lookAtBlock(pos);
    j.interactWithBlock(pos, Direction.Up);
  };
  t.runAfterDelay(5, () => tocar({ x: 1, y: 2, z: 1 }, "cl:fragmento_dormente"));
  t.runAfterDelay(10, () => {
    for (let k = 0; k < 9; k++) if (inv.getItem(k)?.typeId === "cl:fragmento_sintonizado") j.selectedSlotIndex = k;
    r.fragmento = inv.getItem(j.selectedSlotIndex)?.typeId;
    j.lookAtBlock({ x: 6, y: 2, z: 6 });
    j.interactWithBlock({ x: 6, y: 2, z: 6 }, Direction.Up);
  });
  t.runAfterDelay(15, () => j.teleport(t.worldLocation({ x: 1.5, y: 2.2, z: 1.5 })));
  t.runAfterDelay(75, () => {
    r.depoisPlaca = t.relativeLocation(j.location);
    j.teleport(t.worldLocation({ x: 4.5, y: 2, z: 1.5 }));
    tocar({ x: 6, y: 2, z: 1 }); // ativa a pedra
  });
  t.runAfterDelay(82, () => tocar({ x: 6, y: 2, z: 1 }, "cl:pergaminho_vazio", 1));
  t.runAfterDelay(90, () => {
    for (let k = 0; k < 9; k++) if (inv.getItem(k)?.typeId === "cl:pergaminho_vinculado") (r.slot = k), (r.lore = JSON.stringify(inv.getItem(k).getLore()));
    j.teleport(t.worldLocation({ x: 1.5, y: 2, z: 6.5 }));
  });
  t.runAfterDelay(95, () => r.slot !== undefined && j.useItemInSlot(r.slot));
  t.runAfterDelay(110, () => {
    r.depoisPergaminho = t.relativeLocation(j.location);
    log(`waystones2: ${JSON.stringify(r)}`);
    t.assert(r.fragmento === "cl:fragmento_sintonizado", "a placa não sintonizou o fragmento");
    t.assert(!!r.depoisPlaca && Math.abs(r.depoisPlaca.x - 6.5) < 1 && Math.abs(r.depoisPlaca.z - 6.5) < 1, "a Placa de Dobra não levou à outra");
    t.assert(!!r.lore && r.lore.includes("@"), "o pergaminho não se vinculou");
    t.assert(!!r.depoisPergaminho && Math.abs(r.depoisPergaminho.x - 6.5) <= 1.5 && Math.abs(r.depoisPergaminho.z - 1.5) <= 1.5, "o pergaminho não levou à pedra");
    t.succeed();
  });
});

// 1.36.0: Extreme Reactors: turbina 5×5×4 (mancal, eixo, 4 pás, 4 bobinas de ferro) monta e transforma vapor em RF.
teste("turbina", 160, (t) => {
  const j = robo(t, { x: 6.5, y: 2, z: 6.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`turbina: ${c} -> ${e}`); } };
  for (let x = 1; x <= 5; x++) for (let y = 2; y <= 5; y++) for (let z = 1; z <= 5; z++) {
    const borda = x === 1 || x === 5 || y === 2 || y === 5 || z === 1 || z === 5;
    try { t.setBlockType(borda ? "cl:carcaca_turbina" : "minecraft:air", { x, y, z }); } catch { /* já era ar */ }
  }
  t.setBlockType("cl:mancal_rotor", { x: 3, y: 2, z: 3 });
  t.setBlockType("cl:controlador_turbina", { x: 3, y: 3, z: 1 });
  t.setBlockType("cl:tomada_turbina", { x: 1, y: 3, z: 3 });
  t.setBlockType("cl:porta_fluido_turbina", { x: 5, y: 3, z: 3 });
  t.setBlockType("cl:eixo_rotor", { x: 3, y: 3, z: 3 });
  t.setBlockType("cl:eixo_rotor", { x: 3, y: 4, z: 3 });
  for (const [x, z] of [[2, 3], [4, 3], [3, 2], [3, 4]]) {
    t.setBlockType("cl:pa_rotor", { x, y: 4, z });
    t.setBlockType("minecraft:iron_block", { x, y: 3, z });
  }
  const w = (p) => t.worldBlockLocation(p);
  t.runAfterDelay(10, () => {
    const c = w({ x: 3, y: 3, z: 1 }), p = w({ x: 5, y: 3, z: 3 });
    cmd(`scriptevent cl:teste_turbina validar ${c.x} ${c.y} ${c.z}`);
    cmd(`scriptevent cl:teste_turbina vapor ${p.x} ${p.y} ${p.z} 5000`);
  });
  t.runAfterDelay(14, () => {
    const c = w({ x: 3, y: 3, z: 1 });
    cmd(`scriptevent cl:teste_turbina ciclo ${c.x} ${c.y} ${c.z}`);
  });
  t.runAfterDelay(20, () => t.succeed());
});

// 1.37.0: Quark 4.1. Colher de Pedreiro, Bolsa de Sementes (3×3), Cocho (vacas procriam), Caixa de Monstros, Nuvem
// Engarrafada, Banquinho, Lâmpada de Cristal com redstone e a Barra de Ferro empurrada pelo pistão.
teste("quark4", 300, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const dim = t.getDimension();
  const w = (p) => t.worldBlockLocation(p);
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`quark4: ${c} -> ${e}`); } };
  const ev = (acao, p) => { const q = w(p); cmd(`scriptevent cl:teste_qk4 ${acao} ${q.x} ${q.y} ${q.z}`); };
  const r = {};
  t.setBlockType("minecraft:stone", { x: 1, y: 2, z: 1 });
  for (let x = 4; x <= 6; x++) for (let z = 1; z <= 3; z++) t.setBlockType("minecraft:farmland", { x, y: 2, z });
  t.setBlockType("cl:cocho", { x: 1, y: 2, z: 6 });
  t.setBlockType("cl:banquinho_vermelho", { x: 0, y: 2, z: 3 });
  t.setBlockType("cl:lampada_cristal_azul", { x: 7, y: 2, z: 5 });
  t.setBlockType("minecraft:redstone_block", { x: 7, y: 3, z: 5 });
  t.setBlockPermutation(BlockPermutation.resolve("minecraft:piston", { facing_direction: 1 }), { x: 5, y: 2, z: 6 });
  t.setBlockType("cl:barra_ferro", { x: 5, y: 3, z: 6 });
  t.setBlockType("minecraft:oak_planks", { x: 5, y: 4, z: 6 });
  const passos = [
    () => {
      inv.setItem(0, new ItemStack("cl:colher_pedreiro", 1));
      inv.setItem(1, new ItemStack("minecraft:cobblestone", 10));
      ev("colher", { x: 1, y: 2, z: 1 });
    },
    () => {
      r.colher = t.getBlock({ x: 1, y: 3, z: 1 }).typeId;
      r.pedras = quantos(j, "minecraft:cobblestone");
      inv.setItem(0, new ItemStack("cl:bolsa_sementes", 1));
      inv.setItem(2, new ItemStack("minecraft:wheat_seeds", 20));
      ev("bolsa", { x: 0, y: 0, z: 0 });
    },
    () => {
      r.sementesFora = quantos(j, "minecraft:wheat_seeds");
      j.isSneaking = true;
      ev("plantar", { x: 5, y: 2, z: 2 });
    },
    () => {
      j.isSneaking = false;
      let trigo = 0;
      for (let x = 4; x <= 6; x++) for (let z = 1; z <= 3; z++) if (t.getBlock({ x, y: 3, z }).typeId === "minecraft:wheat") trigo++;
      r.trigo = trigo;
      inv.setItem(0, new ItemStack("minecraft:wheat", 10));
      j.lookAtBlock({ x: 1, y: 2, z: 6 });
      j.interactWithBlock({ x: 1, y: 2, z: 6 }, Direction.Up);
      t.spawn("minecraft:cow", { x: 2.5, y: 2, z: 6.5 });
      t.spawn("minecraft:cow", { x: 1.5, y: 2, z: 5.5 });
    },
    () => {
      r.trigoMao = quantos(j, "minecraft:wheat");
      ev("cocho", { x: 1, y: 2, z: 6 });
    },
    () => {
      r.vacas = dim.getEntities({ type: "minecraft:cow", location: t.worldLocation({ x: 2, y: 2, z: 6 }), maxDistance: 6 }).length;
      r.lampada = t.getBlock({ x: 7, y: 2, z: 5 }).permutation.getState("cl:acesa");
      ev("sentar", { x: 0, y: 2, z: 3 });
    },
    () => {
      r.sentou = !!j.getComponent("minecraft:riding");
      try { j.getComponent("minecraft:riding")?.entityRidingOn?.getComponent("rideable")?.ejectRiders(); } catch { /* */ }
      t.setBlockType("minecraft:redstone_block", { x: 6, y: 2, z: 6 });
    },
    () => {
      t.setBlockType("cl:caixa_monstros", { x: 3, y: 2, z: 0 });
      ev("caixa", { x: 3, y: 2, z: 0 });
      inv.setItem(0, new ItemStack("cl:nuvem_engarrafada", 2));
      j.lookAtBlock({ x: 3, y: 4, z: 7 });
    },
    () => ev("nuvem", { x: 0, y: 0, z: 0 }),
  ];
  passos.forEach((f, i) => t.runAfterDelay(4 + i * 6, f));
  t.runAfterDelay(110, () => {
    r.caixa = t.getBlock({ x: 3, y: 2, z: 0 }).typeId;
    r.monstros = dim.getEntities({ tags: ["cl:caixa_monstros"], location: t.worldLocation({ x: 3, y: 2, z: 1 }), maxDistance: 12 }).length;
    let nuvens = 0;
    for (let x = -3; x <= 10; x++) for (let y = 0; y <= 8; y++) for (let z = -3; z <= 10; z++) { try { if (dim.getBlock(t.worldBlockLocation({ x, y, z }))?.typeId === "cl:nuvem") nuvens++; } catch { /* */ } }
    r.nuvens = nuvens;
    r.garrafas = quantos(j, "minecraft:glass_bottle");
    r.barra = [t.getBlock({ x: 5, y: 3, z: 6 }).typeId, t.getBlock({ x: 5, y: 4, z: 6 }).typeId, t.getBlock({ x: 5, y: 5, z: 6 }).typeId];
    r.tabua = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 5, y: 5, z: 6 }), maxDistance: 4 }).map((e) => e.getComponent("item").itemStack.typeId);
    log(`quark4: ${JSON.stringify(r)}`);
    t.assert(r.barra[1] === "cl:barra_ferro" && r.barra[2] === "minecraft:air" && r.tabua.includes("minecraft:oak_planks"), "a barra de ferro não quebrou a tábua");
    t.assert(r.colher === "minecraft:cobblestone" && r.pedras === 9, "a colher de pedreiro não pôs o bloco");
    t.assert(r.sementesFora === 0 && r.trigo === 9, "a bolsa não guardou/plantou 3×3");
    t.assert(r.trigoMao === 0 && r.vacas >= 3, "o cocho não fez as vacas procriarem");
    t.assert(r.caixa === "minecraft:air" && r.monstros >= 5, "a caixa de monstros não abriu");
    t.assert(r.nuvens === 1 && r.garrafas === 1, "a nuvem engarrafada não pôs a nuvem");
    t.assert(!!r.sentou, "o banquinho não sentou");
    t.assert(r.lampada === true, "a lâmpada de cristal não acendeu");
    t.succeed();
  });
});

// 1.38.0: Immersive Engineering 12.4. Cada máquina com baú em cima e embaixo e uma bateria cheia do lado; os
// geradores com uma célula vazia.
teste("ie12", 800, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 7.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`ie12: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const maquina = (id, x, z, itens, energia = "bateria") => {
    t.setBlockType("minecraft:chest", { x, y: 2, z });
    t.setBlockType(id, { x, y: 3, z });
    t.setBlockType("minecraft:chest", { x, y: 4, z });
    const c = t.getBlock({ x, y: 4, z }).getComponent("inventory").container;
    for (const [i, n] of itens) c.addItem(new ItemStack(i, n));
    if (energia === "bateria") t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x: x + 1, y: 3, z });
    else if (energia) t.setBlockType(energia, { x: x + 1, y: 3, z });
  };
  const saida = (x, z) => {
    const c = t.getBlock({ x, y: 2, z }).getComponent("inventory").container;
    const r = {};
    for (let s = 0; s < c.size; s++) { const i = c.getItem(s); if (i) r[i.typeId.replace(/^(minecraft|cl):/, "")] = (r[i.typeId.replace(/^(minecraft|cl):/, "")] ?? 0) + i.amount; }
    return r;
  };
  maquina("cl:prensa_metal", 0, 0, [["cl:molde_chapa", 1], ["minecraft:iron_ingot", 2]]);
  maquina("cl:triturador_ie", 2, 0, [["minecraft:sandstone", 4]]);
  maquina("cl:serraria_ie", 4, 0, [["minecraft:oak_log", 2]]);
  maquina("cl:espremedor_ie", 6, 0, [["minecraft:wheat_seeds", 16]]);
  maquina("cl:fermentador", 0, 3, [["minecraft:honey_bottle", 1]]);
  maquina("cl:refinaria_ie", 2, 3, [["cl:po_salitre", 1], ["cl:balde_oleo_vegetal", 1], ["cl:balde_etanol", 1]]);
  maquina("cl:campanula", 4, 3, [["minecraft:wheat_seeds", 1], ["minecraft:dirt", 1]]);
  maquina("cl:gerador_diesel", 0, 6, [["cl:balde_biodiesel", 1]], "cl:celula_powah_basico");
  // Termelétrico: lava em cima, gelo compacto embaixo, célula do lado.
  t.setBlockType("cl:gerador_termeletrico", { x: 5, y: 3, z: 6 });
  t.setBlockType("minecraft:packed_ice", { x: 5, y: 2, z: 6 });
  t.setBlockType("minecraft:lava", { x: 5, y: 4, z: 6 });
  t.setBlockType("cl:celula_powah_basico", { x: 6, y: 3, z: 6 });
  t.runAfterDelay(680, () => {
    for (const [x, z] of [[6, 0], [0, 3], [0, 6], [5, 6]]) { const p = w({ x, y: 3, z }); cmd(`scriptevent cl:teste_ie12 ${p.x} ${p.y} ${p.z}`); }
  });
  t.runAfterDelay(685, () => {
    const r = { prensa: saida(0, 0), tritura: saida(2, 0), serra: saida(4, 0), ferm: saida(0, 3), refino: saida(2, 3), campanula: saida(4, 3), diesel: saida(0, 6) };
    log(`ie12: ${JSON.stringify(r)}`);
    t.assert(r.prensa.placa_ferro === 2, "a prensa não fez as chapas");
    t.assert(r.tritura.sand >= 8, "o triturador não moeu o arenito");
    t.assert(r.serra.oak_planks === 12 && r.serra.serragem === 4, "a serraria não serrou");
    t.assert(r.ferm.glass_bottle === 1, "o fermentador não devolveu a garrafa");
    t.assert(r.refino.balde_biodiesel === 2, "a refinaria não fez biodiesel");
    t.assert(r.campanula.wheat >= 2, "a campânula não colheu");
    t.assert(r.diesel.bucket === 1, "o gerador a diesel não queimou o biodiesel");
    t.succeed();
  });
});

// 1.9.0: Create. Roda d'Água com água encostada gira o eixo e a Mó (trigo → farinha); a Manivela tocada pelo robô
// gira a Prensa (ferro → chapa); sobrecarga: Rodas Trituradoras (8 SU/RPM) numa Roda d'Água sozinha (32 SU/RPM) não param.
teste("create", 700, (t) => {
  const maquina = (x, z, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) t.getBlock({ x, y: 3, z }).getComponent("inventory").container.addItem(new ItemStack(i, n));
  };
  for (let x = 1; x <= 3; x++) t.setBlockType("minecraft:cobblestone", { x, y: 1, z: 1 });
  for (const p of [{ x: 0, y: 2, z: 1 }, { x: 1, y: 2, z: 0 }, { x: 1, y: 2, z: 2 }]) t.setBlockType("minecraft:cobblestone", p); // a água fica presa
  t.setBlockType("minecraft:water", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:roda_dagua", { x: 2, y: 2, z: 1 });
  t.setBlockType("cl:eixo", { x: 3, y: 2, z: 1 });
  maquina(4, 1, "cl:mo", [["minecraft:wheat", 8]]);
  t.setBlockType("cl:manivela", { x: 2, y: 2, z: 5 });
  maquina(3, 5, "cl:prensa_mecanica", [["minecraft:iron_ingot", 8]]);
  const j = robo(t, { x: 1, y: 1, z: 6 });
  let toques = 0;
  const id = system.runInterval(() => {
    try {
      j.lookAtBlock({ x: 2, y: 2, z: 5 });
      j.interactWithBlock({ x: 2, y: 2, z: 5 }, Direction.West);
      toques++;
    } catch {}
  }, 30);
  const conta = (x, z, item) => {
    const c = t.getBlock({ x, y: 1, z }).getComponent("inventory").container;
    let n = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === item) n += c.getItem(s).amount;
    return n;
  };
  t.runAfterDelay(200, () => log(`create: eixo girando=${t.getBlock({ x: 3, y: 2, z: 1 }).permutation.getState("cl:girando")}`));
  t.runAfterDelay(660, () => {
    system.clearRun(id);
    const farinha = conta(4, 1, "cl:farinha"), chapas = conta(3, 5, "cl:chapa_ferro"), gira = t.getBlock({ x: 3, y: 2, z: 1 }).permutation.getState("cl:girando");
    log(`create: farinha=${farinha} chapas=${chapas} eixo girando=${gira} toques=${toques}`);
    t.assert(gira === true, "o eixo não ficou girando");
    t.assert(farinha >= 1, "a Mó não fez farinha");
    t.assert(chapas >= 1, "a Prensa não fez chapa com a Manivela");
    t.succeed();
  });
});

// 1.10.0: Pedras do Caminho (ativar duas e voltar à última com o Pergaminho de Retorno).
teste("waystone", 300, (t) => {
  t.setBlockType("cl:pedra_caminho", { x: 1, y: 1, z: 1 });
  t.setBlockType("cl:pedra_caminho", { x: 6, y: 1, z: 6 });
  const j = robo(t, { x: 1, y: 1, z: 2 });
  t.runAfterDelay(20, () => j.interactWithBlock({ x: 1, y: 1, z: 1 }, Direction.South));
  t.runAfterDelay(40, () => j.teleport(t.worldLocation({ x: 6.5, y: 1, z: 5.5 })));
  t.runAfterDelay(60, () => j.interactWithBlock({ x: 6, y: 1, z: 6 }, Direction.North));
  t.runAfterDelay(80, () => j.teleport(t.worldLocation({ x: 1.5, y: 1, z: 4.5 })));
  t.runAfterDelay(100, () => {
    j.setItem(new ItemStack("cl:pergaminho_retorno", 1), 0, true);
    j.useItemInSlot(0);
  });
  t.runAfterDelay(140, () => {
    const p = t.relativeLocation(j.location);
    log(`waystone: robô em ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} pergaminhos=${quantos(j, "cl:pergaminho_retorno")}`);
    t.assert(Math.hypot(p.x - 6.5, p.z - 6.5) < 2.5, "o Pergaminho de Retorno não levou à última pedra ativada");
    t.assert(quantos(j, "cl:pergaminho_retorno") === 0, "o pergaminho não foi gasto");
    t.succeed();
  });
});

// 1.46.0: Ex Nihilo: Sequentia. A malha de ferro entra na peneira; tocar uma peneira também peneira a vizinha
// carregada; agachado de mão vazia, a malha volta.
teste("ens", 300, (t) => {
  const j = robo(t, { x: 2.5, y: 2, z: 4.5 });
  t.setBlockType("cl:peneira", { x: 2, y: 2, z: 2 });
  t.setBlockType("cl:peneira", { x: 3, y: 2, z: 2 });
  const toca = (x) => { j.lookAtBlock({ x, y: 2, z: 2 }); j.interactWithBlock({ x, y: 2, z: 2 }, Direction.Up); };
  t.runAfterDelay(5, () => { j.setItem(new ItemStack("cl:malha_ferro", 1), 0, true); toca(2); });
  t.runAfterDelay(12, () => { j.setItem(new ItemStack("minecraft:gravel", 2), 0, true); toca(2); });
  t.runAfterDelay(18, () => toca(3));
  for (let k = 0; k < 14; k++) t.runAfterDelay(26 + k * 6, () => toca(2));
  t.runAfterDelay(120, () => {
    const r = { carga2: t.getBlock({ x: 2, y: 2, z: 2 }).permutation.getState("cl:carga"), carga3: t.getBlock({ x: 3, y: 2, z: 2 }).permutation.getState("cl:carga") };
    j.getComponent("inventory").container.setItem(0, undefined);
    j.selectedSlotIndex = 0;
    j.isSneaking = true;
    toca(2);
    t.runAfterDelay(4, () => {
      j.isSneaking = false;
      r.malhaVoltou = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 2.5, y: 3, z: 2.5 }), maxDistance: 3 }).some((e) => e.getComponent("item").itemStack.typeId === "cl:malha_ferro");
      log(`ens: ${JSON.stringify(r)}`);
      t.assert(r.carga2 === 0 && r.carga3 === 0, "a peneira em grupo não peneirou as duas");
      t.assert(r.malhaVoltou, "a malha não voltou");
      t.succeed();
    });
  });
});

// 1.45.0: Chisel 1.18. O Cinzel de Diamante no modo painel troca 9 arenitos de uma vez; o Cinzel Automático transforma
// o arenito do baú de cima na variante escolhida.
teste("ch18", 200, (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 6.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`ch18: ${c} -> ${e}`); } };
  for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) t.setBlockType("minecraft:sandstone", { x, y: 2, z });
  t.setBlockType("minecraft:chest", { x: 6, y: 2, z: 6 });
  t.setBlockType("cl:cinzel_automatico", { x: 6, y: 3, z: 6 });
  t.setBlockType("minecraft:chest", { x: 6, y: 4, z: 6 });
  t.getBlock({ x: 6, y: 4, z: 6 }).getComponent("inventory").container.addItem(new ItemStack("minecraft:sandstone", 4));
  t.runAfterDelay(5, () => {
    j.setItem(new ItemStack("cl:cinzel_diamante", 1), 0, true);
    cmd("scriptevent cl:teste_ch modo painel");
  });
  t.runAfterDelay(8, () => { const p = t.worldBlockLocation({ x: 3, y: 2, z: 3 }); cmd(`scriptevent cl:teste_ch cinzelar ${p.x} ${p.y} ${p.z}`); });
  t.runAfterDelay(12, () => {
    j.setItem(new ItemStack("cl:arenito_ch_trancado", 1), 0, true);
    j.lookAtBlock({ x: 6, y: 3, z: 6 });
    j.interactWithBlock({ x: 6, y: 3, z: 6 }, Direction.West);
  });
  t.runAfterDelay(120, () => {
    const tipos = {};
    for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) { const id = t.getBlock({ x, y: 2, z }).typeId; tipos[id] = (tipos[id] ?? 0) + 1; }
    const c = t.getBlock({ x: 6, y: 2, z: 6 }).getComponent("inventory").container;
    let feitos = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === "cl:arenito_ch_trancado") feitos += c.getItem(s).amount;
    const dur = j.getComponent("inventory").container.getItem(0);
    log(`ch18: painel=${JSON.stringify(tipos)} auto=${feitos}`);
    const [[id, n]] = Object.entries(tipos);
    t.assert(Object.keys(tipos).length === 1 && n === 9 && id !== "minecraft:sandstone", "o cinzel de diamante não fez o painel 3×3");
    t.assert(feitos === 4, "o Cinzel Automático não converteu");
    t.succeed();
  });
});

// 1.44.0: PneumaticCraft: Repressurized. O Compressor Avançado faz 5× o ar do comum; o Líquido queima biodiesel e
// devolve o balde.
teste("pnc", 200, (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 6.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`pnc: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const comp = (id, x, z, item) => {
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    t.getBlock({ x, y: 3, z }).getComponent("inventory").container.addItem(item);
  };
  comp("cl:compressor_ar", 1, 1, new ItemStack("minecraft:coal", 1));
  comp("cl:compressor_ar_avancado", 4, 1, new ItemStack("minecraft:coal", 1));
  comp("cl:compressor_liquido", 7, 1, new ItemStack("cl:balde_biodiesel", 1));
  t.runAfterDelay(110, () => { for (const x of [1, 4, 7]) { const p = w({ x, y: 2, z: 1 }); cmd(`scriptevent cl:teste_pnc ${p.x} ${p.y} ${p.z}`); } });
  t.runAfterDelay(115, () => {
    const balde = t.getBlock({ x: 7, y: 3, z: 1 }).getComponent("inventory").container.getItem(0)?.typeId;
    log(`pnc: balde=${balde}`);
    t.assert(balde === "minecraft:bucket", "o Compressor Líquido não devolveu o balde");
    t.succeed();
  });
});

// 1.43.0: BuildCraft 8. Motor Stirling com redstone queima carvão; Poço de Mineração cava até a rocha-mãe; Comporta
// enche o buraco mais fundo; Enchedor enche a área entre dois Marcos com pedregulho.
teste("bc8", 300, (t) => {
  const j = robo(t, { x: 7.5, y: 2, z: 0.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`bc8: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const bau = (p, itens) => { t.setBlockType("minecraft:chest", p); const c = t.getBlock(p).getComponent("inventory").container; for (const i of itens) c.addItem(i); return c; };
  // Motor Stirling: redstone embaixo, célula do lado.
  t.setBlockType("minecraft:redstone_block", { x: 0, y: 2, z: 0 });
  t.setBlockType("cl:motor_stirling", { x: 0, y: 3, z: 0 });
  bau({ x: 0, y: 4, z: 0 }, [new ItemStack("minecraft:coal", 1)]);
  t.setBlockType("cl:celula_powah_basico", { x: 1, y: 3, z: 0 });
  // Poço: duas pedras e a rocha-mãe embaixo.
  t.setBlockType("minecraft:bedrock", { x: 3, y: 1, z: 3 });
  t.setBlockType("minecraft:stone", { x: 3, y: 2, z: 3 });
  t.setBlockType("minecraft:stone", { x: 3, y: 3, z: 3 });
  t.setBlockType("cl:poco_mineracao", { x: 3, y: 4, z: 3 });
  bau({ x: 3, y: 5, z: 3 }, []);
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x: 4, y: 4, z: 3 });
  // Comporta: balde de água em cima, buraco de 2 embaixo.
  for (let x = 5; x <= 7; x++) for (let y = 2; y <= 3; y++) for (let z = 5; z <= 7; z++) if (x !== 6 || z !== 6) t.setBlockType("minecraft:stone", { x, y, z });
  t.setBlockType("cl:comporta", { x: 6, y: 4, z: 6 });
  bau({ x: 6, y: 5, z: 6 }, [new ItemStack("minecraft:water_bucket", 1)]);
  // Enchedor e os dois marcos.
  t.setBlockType("cl:enchedor", { x: 1, y: 3, z: 6 });
  bau({ x: 1, y: 4, z: 6 }, [new ItemStack("minecraft:cobblestone", 32)]);
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x: 0, y: 3, z: 6 });
  t.setBlockType("cl:marco", { x: 2, y: 2, z: 5 });
  t.setBlockType("cl:marco", { x: 4, y: 3, z: 7 });
  t.runAfterDelay(10, () => { const p = w({ x: 1, y: 3, z: 6 }); cmd(`scriptevent cl:teste_bc8 obra encher ${p.x} ${p.y} ${p.z}`); });
  t.runAfterDelay(160, () => {
    for (const [x, y, z] of [[0, 3, 0], [3, 4, 3], [1, 3, 6]]) { const p = w({ x, y, z }); cmd(`scriptevent cl:teste_bc8 ver - ${p.x} ${p.y} ${p.z}`); }
  });
  t.runAfterDelay(165, () => {
    const r = {};
    r.carvao = t.getBlock({ x: 0, y: 4, z: 0 }).getComponent("inventory").container.emptySlotsCount === 27;
    r.cavou = [t.getBlock({ x: 3, y: 3, z: 3 }).typeId, t.getBlock({ x: 3, y: 2, z: 3 }).typeId, t.getBlock({ x: 3, y: 1, z: 3 }).typeId];
    const c = t.getBlock({ x: 3, y: 5, z: 3 }).getComponent("inventory").container;
    r.pedrasNoBau = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)) r.pedrasNoBau += c.getItem(s).amount;
    r.agua = t.getBlock({ x: 6, y: 2, z: 6 }).typeId;
    let cheios = 0;
    for (let x = 2; x <= 4; x++) for (let y = 2; y <= 3; y++) for (let z = 5; z <= 7; z++) if (t.getBlock({ x, y, z }).typeId === "minecraft:cobblestone") cheios++;
    r.cheios = cheios;
    log(`bc8: ${JSON.stringify(r)}`);
    t.assert(r.carvao, "o Motor Stirling não pegou o carvão");
    t.assert(r.cavou[0] === "minecraft:air" && r.cavou[1] === "minecraft:air" && r.cavou[2] === "minecraft:bedrock" && r.pedrasNoBau >= 2, "o Poço de Mineração não cavou");
    t.assert(r.agua.includes("water"), "a Comporta não encheu o buraco");
    t.assert(r.cheios === 16, "o Enchedor não encheu a área");
    t.succeed();
  });
});

// 1.42.0: Thermal 11. Dínamos Stirling, Lapidário e de Desencantamento queimam e mandam energia para a célula; o
// Pirolisador faz coque; o Insolador com água encostada vai juntando energia para a colheita.
teste("th11", 300, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 6.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`th11: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const maquina = (id, x, z, itens, energia) => {
    t.setBlockType("minecraft:chest", { x, y: 2, z });
    t.setBlockType(id, { x, y: 3, z });
    t.setBlockType("minecraft:chest", { x, y: 4, z });
    const c = t.getBlock({ x, y: 4, z }).getComponent("inventory").container;
    for (const i of itens) c.addItem(i);
    if (energia === "bateria") t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x, y: 3, z: z + 1 });
    else t.setBlockType(energia, { x, y: 3, z: z + 1 });
  };
  const livro = new ItemStack("minecraft:enchanted_book", 1);
  try { livro.getComponent("enchantable").addEnchantment({ type: EnchantmentTypes.get("sharpness"), level: 3 }); } catch (e) { log(`th11: livro ${e}`); }
  maquina("cl:dinamo_stirling", 0, 0, [new ItemStack("minecraft:coal", 2)], "cl:celula_powah_basico");
  maquina("cl:dinamo_lapidario", 2, 0, [new ItemStack("minecraft:diamond", 1)], "cl:celula_powah_basico");
  maquina("cl:dinamo_desencantamento", 4, 0, [livro], "cl:celula_powah_basico");
  maquina("cl:pirolisador", 6, 0, [new ItemStack("minecraft:coal", 1)], "bateria");
  maquina("cl:insolador", 2, 4, [new ItemStack("minecraft:wheat_seeds", 1)], "bateria");
  t.setBlockType("minecraft:water", { x: 3, y: 3, z: 4 });
  t.runAfterDelay(200, () => {
    for (const [x, z] of [[0, 0], [2, 0], [4, 0], [6, 0], [2, 4]]) { const p = w({ x, y: 3, z }); cmd(`scriptevent cl:teste_th11 ${p.x} ${p.y} ${p.z}`); }
  });
  t.runAfterDelay(205, () => {
    const saida = (x, z) => { const c = t.getBlock({ x, y: 2, z }).getComponent("inventory").container; const r = []; for (let s = 0; s < c.size; s++) if (c.getItem(s)) r.push(c.getItem(s).typeId); return r; };
    const r = { desenc: saida(4, 0), piro: saida(6, 0), carvao: (() => { const c = t.getBlock({ x: 0, y: 4, z: 0 }).getComponent("inventory").container; let n = 0; for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === "minecraft:coal") n += c.getItem(s).amount; return n; })() };
    log(`th11: ${JSON.stringify(r)}`);
    t.assert(r.carvao === 1, "o dínamo Stirling não queimou o carvão");
    t.assert(r.desenc.includes("minecraft:book"), "o dínamo de desencantamento não devolveu o livro");
    t.assert(r.piro.includes("cl:coque"), "o pirolisador não fez coque");
    t.succeed();
  });
});

// 1.40.0: Extra Utilities 2. Espinhos de diamante matam o zumbi e os de madeira deixam o porco com 1 de vida; Lírio
// Ender e Orquídea Vermelha maduros dão pérola e redstone; o laço dourado pega e solta a vaca; Tocha Magnum protege.
teste("xu2", 300, (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 4.5 });
  const dim = t.getDimension();
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`xu2: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const ev = (acao, a, p) => { const q = w(p); cmd(`scriptevent cl:teste_xu2 ${acao} ${a} ${q.x} ${q.y} ${q.z}`); };
  const r = {};
  t.setBlockType("cl:espinho_diamante", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:espinho_madeira", { x: 3, y: 2, z: 1 });
  for (const [x, z] of [[2, 1], [4, 1], [3, 0], [3, 2]]) t.setBlockType("minecraft:oak_fence", { x, y: 3, z }); // o porco não sai
  t.setBlockType("minecraft:redstone_ore", { x: 7, y: 1, z: 1 });
  t.setBlockType("cl:tocha_magnum", { x: 0, y: 2, z: 7 });
  let zumbi, porco;
  t.runAfterDelay(4, () => {
    zumbi = t.spawn("minecraft:zombie", { x: 1.5, y: 3, z: 1.5 });
    porco = t.spawn("minecraft:pig", { x: 3.5, y: 3, z: 1.5 });
    ev("plantar", "cl:semente_lirio_ender", { x: 5, y: 1, z: 1 });
    ev("plantar", "cl:orquidea_vermelha", { x: 7, y: 1, z: 1 });
  });
  t.runAfterDelay(8, () => {
    r.lirio = t.getBlock({ x: 5, y: 2, z: 1 }).typeId;
    r.orquidea = t.getBlock({ x: 7, y: 2, z: 1 }).typeId;
    ev("estagio", "3", { x: 5, y: 2, z: 1 });
  });
  t.runAfterDelay(10, () => ev("farinha", "-", { x: 5, y: 2, z: 1 }));
  t.runAfterDelay(12, () => {
    r.lirioDepoisFarinha = t.getBlock({ x: 5, y: 2, z: 1 }).permutation.getState("cl:estagio");
    ev("estagio", "7", { x: 5, y: 2, z: 1 });
    ev("estagio", "6", { x: 7, y: 2, z: 1 });
  });
  t.runAfterDelay(14, () => {
    j.interactWithBlock({ x: 5, y: 2, z: 1 }, Direction.Up);
    j.interactWithBlock({ x: 7, y: 2, z: 1 }, Direction.Up);
    // Laço: vaca perto do robô.
    t.spawn("minecraft:cow", { x: 4.5, y: 2, z: 6.5 });
    j.setItem(new ItemStack("cl:laco_dourado", 1), 0, true);
  });
  t.runAfterDelay(18, () => {
    const itens = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 6, y: 2, z: 1.5 }), maxDistance: 3 }).map((e) => e.getComponent("item").itemStack.typeId);
    r.perola = itens.includes("minecraft:ender_pearl");
    r.redstone = itens.includes("minecraft:redstone");
    r.lirioReplantou = t.getBlock({ x: 5, y: 2, z: 1 }).permutation.getState("cl:estagio");
    cmd("scriptevent cl:teste_xu2 pegar minecraft:cow 0 0 0");
  });
  t.runAfterDelay(22, () => {
    r.vacasDepoisPegar = dim.getEntities({ type: "minecraft:cow", location: t.worldLocation({ x: 4.5, y: 2, z: 6.5 }), maxDistance: 6 }).length;
    r.lore = JSON.stringify(j.getComponent("inventory").container.getItem(0)?.getLore());
    ev("soltar", "-", { x: 6, y: 1, z: 6 });
    const longe = t.worldLocation({ x: 30, y: 2, z: 7 }), muitoLonge = t.worldLocation({ x: 80, y: 2, z: 7 });
    cmd(`scriptevent cl:teste_xu2 protegido - ${longe.x} ${longe.y} ${longe.z}`);
    cmd(`scriptevent cl:teste_xu2 protegido - ${muitoLonge.x} ${muitoLonge.y} ${muitoLonge.z}`);
  });
  t.runAfterDelay(25, () => (r.vacasDepoisSoltar = dim.getEntities({ type: "minecraft:cow", location: t.worldLocation({ x: 6.5, y: 2, z: 6.5 }), maxDistance: 4 }).length));
  t.runAfterDelay(160, () => {
    r.zumbiVivo = zumbi.isValid;
    r.porcoVida = porco.isValid ? porco.getComponent("health").currentValue : -1;
    log(`xu2: ${JSON.stringify(r)}`);
    t.assert(r.lirio === "cl:lirio_ender_planta" && r.orquidea === "cl:orquidea_planta", "não plantou o lírio/orquídea");
    t.assert(r.lirioDepoisFarinha === 2, "a farinha não fez o lírio voltar um estágio");
    t.assert(r.perola && r.redstone && r.lirioReplantou === 0, "o lírio/orquídea maduros não deram pérola/redstone");
    t.assert(r.vacasDepoisPegar === 0 && r.vacasDepoisSoltar === 1, "o laço não pegou/soltou a vaca");
    t.assert(!r.zumbiVivo, "os espinhos de diamante não mataram o zumbi");
    t.assert(r.porcoVida === 1, "os espinhos de madeira não deixaram o porco com 1 de vida");
    t.succeed();
  });
});

// 1.39.0: CC: Tweaked. Robô Avançado com machado corta uma árvore e replanta; outro robô com enxada colhe 3×3 e, com
// espada, derruba um zumbi; Monitor com texto; Impressora faz páginas e um livro.
teste("cct", 500, (t) => {
  const j = robo(t, { x: 3, y: 2, z: 0 });
  const dim = t.getDimension();
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`cct: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const r = {};
  // Árvore à frente do robô A e o baú atrás dele.
  t.setBlockType("minecraft:dirt", { x: 3, y: 1, z: 3 });
  for (let y = 2; y <= 5; y++) t.setBlockType("minecraft:oak_log", { x: 3, y, z: 3 });
  // Plantação do robô B (altura 3, terra arada na 2) e a plataforma dele.
  for (let x = 4; x <= 6; x++) for (let z = 2; z <= 4; z++) {
    t.setBlockType("minecraft:farmland", { x, y: 2, z });
    t.setBlockPermutation(BlockPermutation.resolve("minecraft:wheat", { growth: 7 }), { x, y: 3, z });
  }
  for (let x = 4; x <= 6; x++) for (let z = 0; z <= 1; z++) t.setBlockType("minecraft:stone", { x, y: 3, z });
  t.setBlockType("minecraft:chest", { x: 6, y: 4, z: 0 });
  t.setBlockType("cl:monitor", { x: 0, y: 2, z: 6 });
  t.runAfterDelay(10, () => {
    j.setItem(new ItemStack("cl:robo_avancado", 1), 0, true);
    j.lookAtBlock({ x: 3, y: 1, z: 1 });
    j.useItemInSlotOnBlock(0, { x: 3, y: 1, z: 1 }, Direction.Up);
  });
  t.runAfterDelay(20, () => {
    t.setBlockType("minecraft:chest", { x: 3, y: 2, z: 0 });
    j.teleport(t.worldLocation({ x: 1.5, y: 2, z: 1.5 }));
    const a = dim.getEntities({ type: "cl:robo_minerador", location: t.worldLocation({ x: 3.5, y: 2, z: 1.5 }), maxDistance: 2 })[0];
    if (!a) return t.fail("o robô avançado não apareceu");
    a.getComponent("inventory").container.addItem(new ItemStack("minecraft:oak_sapling", 2));
    cmd("scriptevent cl:teste_robo equipar minecraft:diamond_axe");
    cmd("scriptevent cl:teste_robo abastecer 200000");
    // Monitor e impressora.
    const m = w({ x: 0, y: 2, z: 6 });
    cmd(`scriptevent cl:teste_cct monitor ${m.x} ${m.y} ${m.z} Ola|mundo`);
    j.setItem(new ItemStack("minecraft:paper", 3), 1, false);
    j.setItem(new ItemStack("minecraft:black_dye", 3), 2, false);
    j.setItem(new ItemStack("minecraft:leather", 1), 3, false);
    cmd("scriptevent cl:teste_cct imprimir Pagina um#linha 1|linha 2");
    cmd("scriptevent cl:teste_cct imprimir Pagina dois#oi");
  });
  t.runAfterDelay(26, () => {
    r.ferramentaVolta = quantos(j, "minecraft:diamond_pickaxe");
    r.paginas = quantos(j, "cl:pagina_impressa");
    cmd("scriptevent cl:teste_cct livro");
    cmd("scriptevent cl:teste_robo lenhador 4");
  });
  t.runAfterDelay(30, () => {
    r.livro = quantos(j, "cl:livro_impresso");
    const ents = dim.getEntities({ type: "cl:texto_monitor", location: t.worldLocation({ x: 0.5, y: 2, z: 6.5 }), maxDistance: 2 });
    r.monitor = ents.map((e) => e.nameTag);
  });
  t.runAfterDelay(120, () => {
    let troncos = 0;
    for (let y = 2; y <= 5; y++) if (t.getBlock({ x: 3, y, z: 3 }).typeId === "minecraft:oak_log") troncos++;
    r.troncos = troncos;
    r.muda = t.getBlock({ x: 3, y: 2, z: 3 }).typeId;
    const c = t.getBlock({ x: 3, y: 2, z: 0 }).getComponent("inventory").container;
    let toras = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === "minecraft:oak_log") toras += c.getItem(s).amount;
    r.toras = toras;
    // Robô B (comum) com enxada.
    dim.spawnEntity("cl:robo_minerador", t.worldLocation({ x: 6.5, y: 4, z: 1.5 }));
    j.teleport(t.worldLocation({ x: 7.5, y: 4, z: 0.5 }));
  });
  t.runAfterDelay(125, () => {
    cmd("scriptevent cl:teste_robo equipar minecraft:diamond_hoe");
    cmd("scriptevent cl:teste_robo abastecer 500");
    cmd("scriptevent cl:teste_robo agricultor 3");
  });
  t.runAfterDelay(230, () => {
    let novas = 0;
    for (let x = 4; x <= 6; x++) for (let z = 2; z <= 4; z++) {
      const b = t.getBlock({ x, y: 3, z });
      if (b.typeId === "minecraft:wheat" && b.permutation.getState("growth") === 0) novas++;
    }
    r.replantou = novas;
    const c = t.getBlock({ x: 6, y: 4, z: 0 }).getComponent("inventory").container;
    let trigo = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === "minecraft:wheat") trigo += c.getItem(s).amount;
    r.trigo = trigo;
    cmd("scriptevent cl:teste_robo equipar minecraft:diamond_sword");
    r.zumbi = t.spawn("minecraft:zombie", { x: 5.5, y: 4, z: 1.5 });
    cmd("scriptevent cl:teste_robo guarda 1");
  });
  t.runAfterDelay(320, () => {
    r.zumbiVivo = r.zumbi.isValid;
    delete r.zumbi;
    log(`cct: ${JSON.stringify(r)}`);
    t.assert(r.ferramentaVolta === 1, "a picareta não voltou ao trocar pelo machado");
    t.assert(r.troncos === 0 && r.muda === "minecraft:oak_sapling" && r.toras >= 4, "o robô lenhador não cortou e replantou");
    t.assert(r.replantou === 9 && r.trigo >= 9, "o robô agricultor não colheu e replantou");
    t.assert(!r.zumbiVivo, "o robô guarda não derrubou o zumbi");
    t.assert(r.monitor.length === 1 && r.monitor[0] === "Ola\nmundo", "o monitor não mostrou o texto");
    t.assert(r.paginas === 2 && r.livro === 1, "a impressora não fez as páginas e o livro");
    t.succeed();
  });
});

// 1.10.0: Robô Minerador: pôr com o item, abastecer com carvão e fazer um túnel de 4 numa parede de pedregulho.
teste("robo", 600, (t) => {
  // Nesta área o chão de pedra fica na altura 1: o robô anda na altura 2.
  for (let x = 2; x <= 4; x++) for (let z = 2; z <= 5; z++) for (let y = 2; y <= 3; y++) t.setBlockType("minecraft:cobblestone", { x, y, z });
  const j = robo(t, { x: 3, y: 2, z: 0 });
  t.runAfterDelay(10, () => {
    j.setItem(new ItemStack("cl:robo_minerador", 1), 0, true);
    j.lookAtBlock({ x: 3, y: 1, z: 1 });
    j.useItemInSlotOnBlock(0, { x: 3, y: 1, z: 1 }, Direction.Up);
  });
  t.runAfterDelay(30, () => {
    j.teleport(t.worldLocation({ x: 6.5, y: 2, z: 1.5 }));
    t.setBlockType("minecraft:chest", { x: 3, y: 2, z: 0 });
    const r = t.getDimension().getEntities({ type: "cl:robo_minerador", location: t.worldLocation({ x: 3.5, y: 2, z: 1.5 }), maxDistance: 3 })[0];
    if (!r) return t.fail("o robô não apareceu");
  });
  // O jogador simulado não dispara o toque em entidade (abastecer): o comando de teste põe 160 (2 carvões).
  t.runAfterDelay(50, () => j.runCommand("scriptevent cl:teste_robo tunel 4 160"));
  t.runAfterDelay(560, () => {
    let ar = 0;
    for (let x = 2; x <= 4; x++) for (let z = 2; z <= 5; z++) for (let y = 2; y <= 3; y++) if (t.getBlock({ x, y, z }).isAir) ar++;
    const c = t.getBlock({ x: 3, y: 2, z: 0 }).getComponent("inventory").container;
    let pedras = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === "minecraft:cobblestone") pedras += c.getItem(s).amount;
    const r = t.getDimension().getEntities({ type: "cl:robo_minerador", location: t.worldLocation({ x: 3.5, y: 2, z: 1.5 }), maxDistance: 2 }).length;
    log(`robo: blocos cavados=${ar}/24 pedregulho no baú=${pedras} robô de volta=${r}`);
    t.assert(ar === 24, "o túnel não ficou aberto");
    t.assert(pedras >= 20, "o robô não despejou o pedregulho no baú de trás");
    t.assert(r === 1, "o robô não voltou ao ponto de partida");
    t.succeed();
  });
});

// 1.10.0: Mochila: usar o item põe a mochila no chão; bater nela guarda tudo de volta no item (e usar de novo devolve).
teste("mochila", 300, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const achar = () => t.getDimension().getEntities({ type: "cl:mochila", location: j.location, maxDistance: 4 })[0];
  t.runAfterDelay(10, () => {
    j.setItem(new ItemStack("cl:mochila", 1), 0, true);
    j.isSneaking = true; // agachado põe no chão; em pé abre a mochila
    j.useItemInSlot(0);
  });
  t.runAfterDelay(30, () => {
    const m = achar();
    if (!m) return t.fail("a mochila não apareceu no chão");
    m.getComponent("inventory").container.setItem(4, new ItemStack("minecraft:diamond", 5));
    j.attackEntity(m);
  });
  t.runAfterDelay(60, () => {
    const inv = j.getComponent("inventory").container;
    let lore = "";
    for (let s = 0; s < inv.size; s++) if (inv.getItem(s)?.typeId === "cl:mochila") lore = inv.getItem(s).getLore().join("|");
    log(`mochila: guardada=${quantos(j, "cl:mochila")} lore=${lore} no chão=${!!achar()}`);
    t.assert(quantos(j, "cl:mochila") === 1 && !achar(), "bater não guardou a mochila");
    j.selectedSlotIndex = 0;
    for (let s = 0; s < inv.size; s++) if (inv.getItem(s)?.typeId === "cl:mochila" && s !== 0) inv.moveItem(s, 0, inv);
    j.useItemInSlot(0);
  });
  t.runAfterDelay(90, () => {
    const m = achar();
    const d = m?.getComponent("inventory").container.getItem(4);
    log(`mochila: de novo no chão=${!!m} diamantes=${d?.amount ?? 0}`);
    t.assert(d?.typeId === "minecraft:diamond" && d.amount === 5, "o que estava na mochila se perdeu");
    t.succeed();
  });
});

// 1.10.0: Extra Utilities: Lixeira apaga itens jogados, Varinha copia a camada, Regador molha a terra, Bloco Angelical no ar.
teste("extrautils", 300, (t) => {
  t.setBlockType("cl:lixeira", { x: 1, y: 1, z: 1 });
  t.spawnItem(new ItemStack("minecraft:dirt", 8), { x: 1.5, y: 2.2, z: 1.5 });
  for (let x = 3; x <= 5; x++) t.setBlockType("minecraft:cobblestone", { x, y: 1, z: 1 });
  t.setBlockType("minecraft:farmland", { x: 3, y: 1, z: 5 });
  t.setBlockType("minecraft:wheat", { x: 3, y: 2, z: 5 });
  const j = robo(t, { x: 4, y: 1, z: 3 });
  t.runAfterDelay(10, () => {
    j.setItem(new ItemStack("minecraft:cobblestone", 9), 1, false);
    j.setItem(new ItemStack("cl:varinha_construtor", 1), 0, true);
    j.lookAtBlock({ x: 4, y: 1, z: 1 });
    j.useItemInSlotOnBlock(0, { x: 4, y: 1, z: 1 }, Direction.Up);
  });
  t.runAfterDelay(30, () => {
    j.setItem(new ItemStack("cl:regador", 1), 0, true);
    j.lookAtBlock({ x: 3, y: 2, z: 5 });
    j.useItemInSlotOnBlock(0, { x: 3, y: 2, z: 5 }, Direction.Up);
  });
  t.runAfterDelay(50, () => {
    j.setItem(new ItemStack("cl:bloco_angelical", 1), 0, true);
    j.lookAtLocation(t.worldLocation({ x: 4, y: 4, z: 6 }));
    log(`extrautils: usou o bloco angelical=${j.useItemInSlot(0)}`);
  });
  t.runAfterDelay(80, () => {
    let cima = 0;
    for (let x = 3; x <= 5; x++) if (t.getBlock({ x, y: 2, z: 1 }).typeId === "minecraft:cobblestone") cima++;
    const terra = t.getBlock({ x: 3, y: 1, z: 5 }).permutation.getState("moisturized_amount");
    const itens = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 1.5, y: 2, z: 1.5 }), maxDistance: 2 }).length;
    const anjos = t.getDimension().getBlocks(new BlockVolume(t.worldBlockLocation({ x: 0, y: 1, z: 0 }), t.worldBlockLocation({ x: 7, y: 5, z: 7 })), { includeTypes: ["cl:bloco_angelical"] }, true).getCapacity();
    log(`extrautils: varinha=${cima}/3 pedregulho sobrando=${quantos(j, "minecraft:cobblestone")} terra molhada=${terra} itens na lixeira=${itens} bloco angelical=${anjos}`);
    t.assert(cima === 3, "a Varinha do Construtor não copiou a camada");
    t.assert(quantos(j, "minecraft:cobblestone") === 6, "a Varinha não gastou os blocos");
    t.assert(terra === 7, "o Regador não molhou a terra");
    t.assert(itens === 0, "a Lixeira não apagou o item");
    t.assert(anjos === 1, "o Bloco Angelical não ficou no ar");
    t.succeed();
  });
});

// 1.10.0: redemoinho de poeira (Weather2) em cima do robô: ele é jogado para o alto.
teste("redemoinho", 200, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  let y0 = 0, maior = 0;
  t.runAfterDelay(10, () => {
    y0 = j.location.y;
    j.runCommand("scriptevent cl:teste_redemoinho");
  });
  const id = system.runInterval(() => { if (y0) maior = Math.max(maior, j.location.y - y0); }, 1);
  t.runAfterDelay(120, () => {
    system.clearRun(id);
    log(`redemoinho: subiu ${maior.toFixed(2)} blocos`);
    t.assert(maior > 0.5, "o redemoinho não levantou o robô");
    t.succeed();
  });
});

// 1.11.0: Conduto de Itens (tocar põe no modo "tira"; leva do baú A ao baú B) e Balão (cai devagar).
teste("additions", 200, (t) => {
  t.setBlockType("minecraft:chest", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:conduto_item", { x: 2, y: 2, z: 1 });
  t.setBlockType("cl:conduto_item", { x: 3, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 2, z: 1 });
  t.setBlockType("cl:plastico_vermelho", { x: 1, y: 2, z: 4 });
  t.getBlock({ x: 1, y: 2, z: 1 }).getComponent("inventory").container.addItem(new ItemStack("minecraft:cobblestone", 8));
  const j = robo(t, { x: 2, y: 2, z: 3 });
  t.runAfterDelay(10, () => j.interactWithBlock({ x: 2, y: 2, z: 1 }, Direction.South));
  t.runAfterDelay(20, () => {
    j.setItem(new ItemStack("cl:balao_azul", 1), 0, true);
    j.useItemInSlot(0);
  });
  t.runAfterDelay(120, () => {
    const c = t.getBlock({ x: 4, y: 2, z: 1 }).getComponent("inventory").container;
    let n = 0;
    for (let s = 0; s < c.size; s++) if (c.getItem(s)?.typeId === "minecraft:cobblestone") n += c.getItem(s).amount;
    const balao = t.getDimension().getEntities({ type: "cl:balao", location: j.location, maxDistance: 4 }).length;
    const cai = !!j.getEffect("slow_falling");
    log(`additions: itens movidos=${n} extrai=${t.getBlock({ x: 2, y: 2, z: 1 }).permutation.getState("cl:extrai")} balão=${balao} queda lenta=${cai} plástico=${t.getBlock({ x: 1, y: 2, z: 4 }).typeId}`);
    t.assert(n >= 4, "o Conduto de Itens não levou os itens");
    t.assert(balao === 1 && cai, "o balão não ficou preso no robô");
    t.succeed();
  });
});

// 1.12.0: Panela (2 tomates no magma = molho), Tábua (repolho + faca), colheita com toque e Picarango.
teste("farmers", 400, (t) => {
  t.setBlockType("minecraft:magma", { x: 2, y: 1, z: 2 });
  t.setBlockType("cl:panela_cozinha", { x: 2, y: 2, z: 2 });
  t.setBlockType("cl:tabua_cortar", { x: 5, y: 2, z: 2 });
  t.setBlockType("minecraft:farmland", { x: 2, y: 1, z: 5 });
  t.setBlockPermutation(BlockPermutation.resolve("minecraft:wheat", { growth: 7 }), { x: 2, y: 2, z: 5 });
  t.setBlockType("minecraft:cobblestone", { x: 6, y: 3, z: 6 });
  const j = robo(t, { x: 3, y: 2, z: 3 });
  const usar = (item, n, pos, face) => {
    j.setItem(new ItemStack(item, n), 0, true);
    j.interactWithBlock(pos, face);
  };
  t.runAfterDelay(10, () => usar("cl:tomate", 1, { x: 2, y: 2, z: 2 }, Direction.Up));
  t.runAfterDelay(20, () => usar("cl:tomate", 1, { x: 2, y: 2, z: 2 }, Direction.Up));
  t.runAfterDelay(30, () => usar("cl:repolho", 1, { x: 5, y: 2, z: 2 }, Direction.Up));
  t.runAfterDelay(40, () => usar("cl:faca_ferro", 1, { x: 5, y: 2, z: 2 }, Direction.Up));
  t.runAfterDelay(50, () => {
    j.setItem(new ItemStack("minecraft:wheat_seeds", 1), 0, true);
    j.lookAtBlock({ x: 2, y: 2, z: 5 });
    j.useItemInSlotOnBlock(0, { x: 2, y: 2, z: 5 }, Direction.Up);
  });
  t.runAfterDelay(70, () => {
    j.setItem(new ItemStack("cl:picarango", 1), 1, true);
    j.lookAtBlock({ x: 6, y: 3, z: 6 });
  });
  t.runAfterDelay(75, () => j.useItemInSlot(1));
  t.runAfterDelay(200, () => usar("minecraft:bowl", 1, { x: 2, y: 2, z: 2 }, Direction.Up));
  t.runAfterDelay(240, () => {
    const folhas = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 5.5, y: 2.5, z: 2.5 }), maxDistance: 3 }).filter((e) => e.getComponent("item").itemStack.typeId === "cl:folha_repolho").length + quantos(j, "cl:folha_repolho");
    const trigo = t.getBlock({ x: 2, y: 2, z: 5 });
    log(`farmers: molho=${quantos(j, "cl:molho_tomate")} folhas=${folhas} trigo=${trigo.typeId} crescimento=${trigo.permutation.getState("growth")} pedra=${t.getBlock({ x: 6, y: 3, z: 6 }).typeId} picarango=${quantos(j, "cl:picarango")}`);
    t.assert(quantos(j, "cl:molho_tomate") === 1, "a Panela não fez o molho de tomate");
    t.assert(folhas >= 1, "a Tábua não cortou o repolho");
    t.assert(trigo.typeId === "minecraft:wheat" && trigo.permutation.getState("growth") === 0, "a colheita com toque não replantou");
    t.assert(t.getBlock({ x: 6, y: 3, z: 6 }).isAir && quantos(j, "cl:picarango") === 1, "o Picarango não quebrou o bloco ou não voltou");
    t.succeed();
  });
});

// Quais causas de dano o jogo aplica de verdade num jogador fora de bloco/água.
teste("danos", 100, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const r = {};
  for (const c of ["suffocation", "drowning", "temperature", "freezing", "starve", "fire", "magic"]) r[c] = j.applyDamage(1, { cause: c });
  log(`danos: ${JSON.stringify(r)}`);
  t.succeed();
});

// Depuração: o que chega dos eventos de interação e de quebra.
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
  if (ev.player.name === "Robo") log(`tocou na entidade: ${ev.target.typeId} com ${ev.itemStack?.typeId ?? "mão"}`);
});
world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
  if (ev.player.name === "Robo") log(`tocou (depois) na entidade: ${ev.target.typeId} com ${ev.itemStack?.typeId ?? "mão"}`);
});
world.afterEvents.itemUse.subscribe((ev) => {
  if (ev.source.name === "Robo") log(`usou: ${ev.itemStack.typeId}`);
});
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  if (ev.player.name === "Robo") log(`interagiu: ${ev.itemStack?.typeId ?? "mão"} em ${ev.block.typeId} primeiro=${ev.isFirstEvent}`);
});
world.afterEvents.entityDie.subscribe((ev) => { if (ev.deadEntity.typeId === "cl:esqueleto_chefe") log(`morreu: ${ev.deadEntity.typeId} causa=${ev.damageSource.cause}`); });
world.afterEvents.playerBreakBlock.subscribe((ev) => {
  if (ev.player.name === "Robo") log(`quebrou: ${ev.brokenBlockPermutation.type.id} modo=${ev.player.getGameMode()}`);
});
system.run(() => log("pacote de testes carregado"));

// 1.13.0: Forno de Coque montado com o Martelo, Moinho de Vento num Dínamo e as aeronaves (o voo é pelo scriptevent,
// porque o jogador simulado não monta).
teste("immersive", 2200, (t) => {
  let giroPas = 0;
  for (let x = 1; x <= 3; x++) for (let y = 1; y <= 3; y++) for (let z = 1; z <= 3; z++) t.setBlockType("cl:tijolo_coque", { x, y, z });
  t.setBlockType("cl:dinamo_cinetico", { x: 6, y: 6, z: 7 });
  t.setBlockType("cl:moinho_vento", { x: 6, y: 6, z: 6 });
  const j = robo(t, { x: 5, y: 1, z: 2 });
  const usar = (item, n, pos, face) => {
    j.setItem(new ItemStack(item, n), 0, true);
    j.interactWithBlock(pos, face);
  };
  t.runAfterDelay(5, () => {
    j.setItem(new ItemStack("cl:martelo_engenheiro", 1), 0, true);
    j.lookAtBlock({ x: 3, y: 2, z: 2 });
  });
  t.runAfterDelay(12, () => j.useItemInSlotOnBlock(0, { x: 3, y: 2, z: 2 }, Direction.East));
  t.runAfterDelay(20, () => {
    log(`immersive: boca=${t.getBlock({ x: 3, y: 2, z: 2 }).typeId}`);
    usar("minecraft:coal", 1, { x: 3, y: 2, z: 2 }, Direction.East);
  });
  t.runAfterDelay(30, () => {
    log(`immersive: carvão na mão depois de pôr=${quantos(j, "minecraft:coal")}`);
    j.setItem(new ItemStack("cl:girocoptero", 1), 1, true);
    j.setItem(new ItemStack("cl:quadricoptero", 1), 2, true);
    j.lookAtBlock({ x: 5, y: 0, z: 5 });
  });
  t.runAfterDelay(40, () => j.useItemInSlotOnBlock(1, { x: 5, y: 0, z: 5 }, Direction.Up));
  t.runAfterDelay(45, () => j.lookAtBlock({ x: 1, y: 0, z: 6 }));
  t.runAfterDelay(55, () => j.useItemInSlotOnBlock(2, { x: 1, y: 0, z: 6 }, Direction.Up));
  t.runAfterDelay(60, () => {
    const n = t.getDimension().getEntities({ families: ["aeronave"], location: j.location, maxDistance: 10 }).length;
    log(`immersive: aeronaves postas=${n}`);
    j.runCommand("scriptevent cl:teste_aeronave girocoptero 200");
  });
  t.runAfterDelay(280, () => j.runCommand("scriptevent cl:teste_aeronave quadricoptero 120 8"));
  t.runAfterDelay(250, () => {
    const pas = t.getDimension().getEntities({ type: "cl:pas_moinho", location: t.worldLocation({ x: 6.5, y: 6.5, z: 6.5 }), maxDistance: 2 })[0];
    const ocupados = [];
    for (let h = -4; h <= 4; h++) for (let w = -4; w <= 4; w++) {
      const b = t.getBlock({ x: 6 + w, y: 6 + h, z: 6 });
      if ((h || w) && b && !b.isAir) ocupados.push(`${w},${h}:${b.typeId}`);
    }
    giroPas = pas?.getProperty("cl:giro") ?? 0;
    log(`immersive: pás=${!!pas} giro=${pas?.getProperty("cl:giro")} disco=${ocupados.slice(0, 8).join(" ")}`);
  });
  t.runAfterDelay(1960, () => j.getComponent("inventory").container.setItem(0, undefined));
  t.runAfterDelay(1970, () => j.interactWithBlock({ x: 3, y: 2, z: 2 }, Direction.East));
  t.runAfterDelay(1990, () => {
    log(`immersive: coque=${quantos(j, "cl:coque")}`);
    t.assert(t.getBlock({ x: 3, y: 2, z: 2 }).typeId === "cl:forno_coque", "o Martelo não montou o Forno de Coque");
    t.assert(quantos(j, "cl:coque") === 1, "o Forno de Coque não fez coque");
    t.assert(giroPas > 0, "o Moinho de Vento não girou");
    t.succeed();
  });
});

// 1.14.0: o pedaço do templo do YUNG's carrega e só tem blocos conhecidos.
teste("yung", 600, (t) => {
  const dim = t.getDimension();
  const o = { x: 400, y: 10, z: 104 };
  t.runAfterDelay(5, () => {
    world.structureManager.place("cl:templo_yung_0_0_0", dim, o);
    const conta = {};
    for (let x = 0; x < 64; x++) for (let y = 0; y < 63; y++) for (let z = 0; z < 64; z++) {
      const b = dim.getBlock({ x: o.x + x, y: o.y + y, z: o.z + z });
      if (b) conta[b.typeId] = (conta[b.typeId] ?? 0) + 1;
    }
    const top = Object.entries(conta).sort((a, b) => b[1] - a[1]);
    log(`yung: ${top.length} tipos: ${top.slice(0, 40).map(([k, v]) => `${k.replace("minecraft:", "")}=${v}`).join(" ")}`);
    const ruins = top.filter(([k]) => /unknown|info_update|reserved|structure_void/.test(k));
    t.assert(ruins.length === 0, `blocos desconhecidos: ${JSON.stringify(ruins)}`);
    t.succeed();
  });
});

// 1.14.0: melhorias da mochila (compactação avançada, ímã e depósito).
teste("mochila_sb", 400, (t) => {
  const j = robo(t, { x: 2, y: 1, z: 2 });
  const inv = () => j.getComponent("inventory").container;
  const conteudo = () => {
    const i = inv().getItem(8);
    return i ? JSON.stringify(i.getLore()) : "sem mochila";
  };
  t.runAfterDelay(5, () => j.runCommand("scriptevent cl:teste_mochila compactacao_avancada"));
  t.runAfterDelay(50, () => {
    log(`mochila_sb: compactação lore=${conteudo()}`);
    j.runCommand("clear @s cl:mochila");
    j.runCommand("scriptevent cl:teste_mochila ima");
    t.spawnItem(new ItemStack("minecraft:diamond", 3), { x: 4.5, y: 2, z: 2.5 });
  });
  t.runAfterDelay(100, () => {
    log(`mochila_sb: ímã diamantes=${quantos(j, "minecraft:diamond")}`);
    j.runCommand("clear @s cl:mochila");
    j.runCommand("scriptevent cl:teste_mochila deposito");
    t.setBlockType("minecraft:chest", { x: 2, y: 1, z: 4 });
  });
  t.runAfterDelay(110, () => {
    j.selectedSlotIndex = 8;
    j.isSneaking = true;
    j.lookAtBlock({ x: 2, y: 1, z: 4 });
  });
  t.runAfterDelay(120, () => j.useItemInSlotOnBlock(8, { x: 2, y: 1, z: 4 }, Direction.North));
  t.runAfterDelay(140, () => {
    const bau = t.getBlock({ x: 2, y: 1, z: 4 }).getComponent("inventory").container;
    let n = 0;
    for (let s = 0; s < bau.size; s++) n += bau.getItem(s)?.amount ?? 0;
    log(`mochila_sb: baú=${n} mochila=${conteudo()}`);
    t.assert(quantos(j, "minecraft:diamond") === 3, "o ímã não puxou os diamantes");
    t.assert(n >= 18, "o depósito não guardou no baú");
    t.succeed();
  });
});

// 1.15.0: no mundo normal, o jogo põe as raras nos cantos da grade (NATIVO em config.ts) com baú de saque.
teste("nativo", 400, (t) => {
  t.runAfterDelay(200, () => {
    const dim = t.getDimension();
    const r = {};
    for (const [nome, ox, oz, lado] of [["templo", 592, 336, 16], ["destrocos", 1120, 928, 18], ["piramide", 960, 2400, 84], ["brilho", 576, 320, 48]]) {
      const c = {};
      for (let x = ox - 2; x < ox + lado + 2; x += nome === "piramide" ? 3 : 1)
        for (let z = oz - 2; z < oz + lado + 2; z += nome === "piramide" ? 3 : 1) {
          const topo = dim.getTopmostBlock({ x, z });
          if (!topo) { c.descarregado = (c.descarregado ?? 0) + 1; continue; }
          for (let y = topo.y - 50; y <= topo.y; y++) {
            const b = dim.getBlock({ x, y, z });
            if (b && /chest|terracotta|concrete|cut_sandstone|marco|gerador|glowstone/.test(b.typeId)) c[b.typeId.replace("minecraft:", "")] = (c[b.typeId.replace("minecraft:", "")] ?? 0) + 1;
          }
        }
      r[nome] = c;
    }
    log(`nativo: ${JSON.stringify(r)}`);
    t.succeed();
  });
});

// 1.15.0: no mundo normal, o script põe a pirâmide quando alguém chega perto.
teste("piramide_normal", 1400, (t) => {
  const j = robo(t, { x: 2, y: 2, z: 2 });
  j.setGameMode(GameMode.Creative); // senão morre da queda e renasce longe
  // O robô não segura os chunks carregados: uma área fixa segura a pirâmide para a conferência.
  t.runAfterDelay(900, () => t.getDimension().runCommand("tickingarea add 960 0 2400 1042 0 2482 piramide_teste true"));
  t.runAfterDelay(20, () => j.teleport({ x: 1001, y: 120, z: 2441 }));
  t.runAfterDelay(1300, () => {
    const dim = t.getDimension();
    const c = {};
    for (let x = 960; x < 1043; x += 2) for (let z = 2400; z < 2483; z += 2) {
      const topo = dim.getTopmostBlock({ x, z });
      if (!topo) { c.descarregado = (c.descarregado ?? 0) + 1; continue; }
      for (let y = topo.y - 60; y <= topo.y; y++) {
        const b = dim.getBlock({ x, y, z });
        if (b && /chest|terracotta|cut_sandstone|mob_spawner/.test(b.typeId)) c[b.typeId.replace("minecraft:", "")] = (c[b.typeId.replace("minecraft:", "")] ?? 0) + 1;
      }
    }
    const farao = dim.getEntities({ type: "cl:farao", location: { x: 1001, y: 60, z: 2441 }, maxDistance: 80 }).length;
    dim.runCommand("tickingarea remove piramide_teste");
    log(`piramide_normal: ${JSON.stringify(c)} farao=${farao}`);
    t.assert((c.blue_terracotta ?? 0) > 50, "a pirâmide não foi posta");
    t.succeed();
  });
});

// Custo do relevo do mundo plano: o jogador anda por chunks novos e o relatório de perfil sai no log.
teste("perfil_relevo", 1300, (t) => {
  const j = robo(t, { x: 2, y: 2, z: 2 });
  const passos = [[2000, 2000], [2100, 2000], [2200, 2000], [2300, 2000], [2400, 2000]];
  passos.forEach(([x, z], k) => t.runAfterDelay(20 + k * 220, () => j.teleport({ x, y: 50, z })));
  t.runAfterDelay(1150, () => j.runCommand("scriptevent cl:teste_perfil"));
  t.runAfterDelay(1180, () => t.succeed());
});

// 1.15.1: o spawner do Minecraft com o mob escolhido (cidades e masmorras).
teste("spawner", 700, (t) => {
  const j = robo(t, { x: 1, y: 2, z: 1 });
  j.setGameMode(GameMode.Creative);
  t.runAfterDelay(5, () => world.structureManager.place("cl:spawner_minecraft_husk", t.getDimension(), t.worldLocation({ x: 5, y: 2, z: 5 })));
  t.runAfterDelay(600, () => {
    const b = t.getBlock({ x: 5, y: 2, z: 5 });
    const n = t.getDimension().getEntities({ type: "minecraft:husk", location: t.worldLocation({ x: 5, y: 2, z: 5 }), maxDistance: 8 }).length;
    log(`spawner: bloco=${b.typeId} husks=${n}`);
    t.assert(b.typeId === "minecraft:mob_spawner", "não pôs o spawner");
    t.succeed();
  });
});

// 1.63.2: toda tabela de saque do add-on é sorteada pelo jogo (até 300 vezes cada, parando quando sai um item): um id errado ou uma
// tabela quebrada aparece aqui. A lista é das tabelas com sorteio em BP/loot_tables.
const TABELAS = ["cl/escorpiao", "cl/esqueleto_chefe", "cl/farao", "cl/golem_areia", "cl/minerio_cobalto", "cl/minerio_queijo", "cl/minerio_safira_lunar", "cl/mumia", "cl/hc/horta_arida", "cl/hc/horta_gelada", "cl/hc/horta_sombria", "cl/hc/horta_tropical", "cl/hc/horta_umida", "cl/hc/horta_ventosa", "cl/hc/planta_abacaxi", "cl/hc/planta_abobora_inverno", "cl/hc/planta_abobrinha", "cl/hc/planta_agave", "cl/hc/planta_alcachofra", "cl/hc/planta_alface", "cl/hc/planta_alfafa", "cl/hc/planta_algodao", "cl/hc/planta_alho", "cl/hc/planta_alho_poro", "cl/hc/planta_amaranto", "cl/hc/planta_amendoim", "cl/hc/planta_amora", "cl/hc/planta_amora_artica", "cl/hc/planta_amora_preta", "cl/hc/planta_araruta", "cl/hc/planta_arroz", "cl/hc/planta_aspargo", "cl/hc/planta_aveia", "cl/hc/planta_babosa", "cl/hc/planta_baga_cera", "cl/hc/planta_batata_doce", "cl/hc/planta_berinjela", "cl/hc/planta_brocolis", "cl/hc/planta_cabaca", "cl/hc/planta_cacto_barril", "cl/hc/planta_cafe", "cl/hc/planta_canhamo", "cl/hc/planta_canola", "cl/hc/planta_castanha_dagua", "cl/hc/planta_cebola", "cl/hc/planta_cebolinha", "cl/hc/planta_centeio", "cl/hc/planta_cevada", "cl/hc/planta_chia", "cl/hc/planta_cogumelo_branco", "cl/hc/planta_couve", "cl/hc/planta_couve_bruxelas", "cl/hc/planta_couve_chinesa", "cl/hc/planta_couve_flor", "cl/hc/planta_couve_rabano", "cl/hc/planta_ervilha", "cl/hc/planta_espinafre", "cl/hc/planta_feijao", "cl/hc/planta_folha_cha", "cl/hc/planta_folha_tempero", "cl/hc/planta_framboesa", "cl/hc/planta_fruta_cacto", "cl/hc/planta_gengibre", "cl/hc/planta_gergelim", "cl/hc/planta_goji", "cl/hc/planta_grao_de_bico", "cl/hc/planta_guarana", "cl/hc/planta_inhame", "cl/hc/planta_iuca", "cl/hc/planta_jicama", "cl/hc/planta_juta", "cl/hc/planta_kenaf", "cl/hc/planta_kiwi", "cl/hc/planta_lentilha", "cl/hc/planta_linho", "cl/hc/planta_lotus", "cl/hc/planta_mandioca", "cl/hc/planta_melao", "cl/hc/planta_milho", "cl/hc/planta_mirtilo", "cl/hc/planta_morango", "cl/hc/planta_mostarda", "cl/hc/planta_nabo", "cl/hc/planta_nabo_sueco", "cl/hc/planta_oxicoco", "cl/hc/planta_painco", "cl/hc/planta_palma", "cl/hc/planta_papiro", "cl/hc/planta_pastinaca", "cl/hc/planta_pepino", "cl/hc/planta_pimenta", "cl/hc/planta_pimentao", "cl/hc/planta_quiabo", "cl/hc/planta_quinoa", "cl/hc/planta_rabanete", "cl/hc/planta_repolho", "cl/hc/planta_ruibarbo", "cl/hc/planta_sabugueiro", "cl/hc/planta_salsao", "cl/hc/planta_sisal", "cl/hc/planta_soja", "cl/hc/planta_sorgo", "cl/hc/planta_taboa", "cl/hc/planta_tomate", "cl/hc/planta_tomatilho", "cl/hc/planta_trufa", "cl/hc/planta_tupinambo", "cl/hc/planta_urtiga", "cl/hc/planta_uva", "cl/hc/planta_uva_do_monte", "cl/hc/planta_uva_verde", "cl/hc/planta_zimbro", "cl/fd/arbusto_arenoso", "cl/fd/arroz_selvagem", "cl/fd/batata_selvagem", "cl/fd/beterraba_marinha", "cl/fd/cebola_selvagem", "cl/fd/cenoura_selvagem", "cl/fd/colonia_cogumelo_marrom", "cl/fd/colonia_cogumelo_vermelho", "cl/fd/repolho_selvagem", "cl/fd/tomateiro_selvagem", "cl/tc3/cacho_cristal_slime_ceu", "cl/tc3/cacho_cristal_slime_ender", "cl/tc3/cacho_cristal_slime_icor", "cl/tc3/cacho_cristal_slime_terra", "cl/tc3/capim_slime_ceu", "cl/tc3/capim_slime_ender", "cl/tc3/capim_slime_icor", "cl/tc3/capim_slime_sangue", "cl/tc3/capim_slime_terra", "cl/tc3/folhas_slime_ceu", "cl/tc3/folhas_slime_ender", "cl/tc3/folhas_slime_icor", "cl/tc3/folhas_slime_sangue", "cl/tc3/folhas_slime_terra", "cl/tc3/grama_slime_ceu", "cl/tc3/grama_slime_ender", "cl/tc3/grama_slime_icor", "cl/tc3/grama_slime_sangue", "cl/tc3/grama_slime_terra", "cl/tc3/slime_ceu", "cl/tc3/slime_ender", "cl/tc3/terracubo", "cl/mk/minerio_chumbo", "cl/mk/minerio_estanho", "cl/mk/minerio_fluorita", "cl/mk/minerio_osmio", "cl/mk/minerio_uranio", "cl/quark/caixa_monstros", "chests/cl_destrocos", "chests/cl_masmorra", "chests/cl_masmorra_funda", "chests/cl_piramide", "chests/cl_ruinas_lua", "chests/cl_templo"];
teste("bau_saque", 200, (t) => {
  t.setBlockType("minecraft:barrel", { x: 4, y: 2, z: 2 });
  t.runAfterDelay(10, () => {
    const c = t.getBlock({ x: 4, y: 2, z: 2 }).getComponent("inventory").container;
    const p = t.worldBlockLocation({ x: 4, y: 2, z: 2 }), dim = t.getDimension();
    const ruins = [];
    let itens = 0;
    for (const tab of TABELAS) {
      let n = 0, erro = "";
      for (let k = 0; k < 300 && !n; k++) {
        try { dim.runCommand(`loot insert ${p.x} ${p.y} ${p.z} loot "${tab}"`); } catch (e) { erro = String(e); }
        n = c.size - c.emptySlotsCount;
        c.clearAll();
      }
      itens += n;
      if (!n) ruins.push(`${tab} ${erro}`);
    }
    log(`bau_saque: ${TABELAS.length} tabelas, ${itens} itens, vazias=${JSON.stringify(ruins).slice(0, 900)}`);
    t.assert(ruins.length === 0, `tabelas sem item: ${ruins.length}`);
    t.succeed();
  });
});

// 1.47.0: Pam's HarvestCraft 2. Quebrar a horta dá uma colheita; farinha de osso espalha a horta; o fruto maduro dá a
// laranja e volta à flor; a muda vira macieira com frutos; a árvore do mundo (feature) nasce com frutos pendurados.
teste("hc2", 300, (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 1.5 });
  const dim = t.getDimension();
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`hc2: ${c} -> ${e}`); } };
  for (let x = 0; x <= 7; x++) for (let z = 0; z <= 7; z++) t.setBlockType("minecraft:grass_block", { x, y: 1, z });
  t.setBlockType("cl:horta_ventosa", { x: 1, y: 2, z: 4 });
  t.setBlockType("cl:horta_sombria", { x: 4, y: 2, z: 4 });
  t.setBlockType("cl:muda_maca", { x: 6, y: 2, z: 6 });
  t.setBlockPermutation(BlockPermutation.resolve("cl:fruto_laranja", { "cl:estagio": 2 }), { x: 6, y: 4, z: 1 });
  t.runAfterDelay(5, () => { j.lookAtBlock({ x: 1, y: 2, z: 4 }); log(`hc2: quebrar horta ${j.breakBlock({ x: 1, y: 2, z: 4 }, Direction.Up)}`); });
  for (let k = 0; k < 10; k++) t.runAfterDelay(15 + k * 4, () => {
    j.setItem(new ItemStack("minecraft:bone_meal", 1), 0, true);
    j.lookAtBlock({ x: 4, y: 2, z: 4 });
    j.interactWithBlock({ x: 4, y: 2, z: 4 }, Direction.Up);
  });
  t.runAfterDelay(60, () => {
    j.getComponent("inventory").container.setItem(0, undefined);
    j.lookAtBlock({ x: 6, y: 4, z: 1 });
    j.interactWithBlock({ x: 6, y: 4, z: 1 }, Direction.West);
  });
  t.runAfterDelay(64, () => { const p = t.worldBlockLocation({ x: 6, y: 2, z: 6 }); cmd(`scriptevent cl:teste_hc2 crescer ${p.x} ${p.y} ${p.z}`); });
  t.runAfterDelay(68, () => {
    try {
      dim.placeFeature("cl:hc2_arvore_cereja", t.worldBlockLocation({ x: 1, y: 2, z: 7 }), true);
      dim.placeFeature("cl:hc2_horta_ventosa_tufo", t.worldBlockLocation({ x: 3, y: 2, z: 2 }), true);
    } catch (e) {
      log(`hc2: placeFeature falhou: ${e}`);
    }
  });
  t.runAfterDelay(90, () => {
    const itens = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 1.5, y: 2.5, z: 4.5 }), maxDistance: 2.5 }).map((e) => e.getComponent("item").itemStack.typeId);
    let hortas = 0, silvestres = 0;
    for (let x = 0; x <= 7; x++) for (let z = 0; z <= 7; z++) for (let y = 1; y <= 3; y++) {
      const id = t.getBlock({ x, y, z }).typeId;
      if (id === "cl:horta_sombria") hortas++;
      if (id === "cl:horta_ventosa") silvestres++;
    }
    const contar = (id, cx, cz) => {
      const o = t.worldBlockLocation({ x: cx, y: 2, z: cz });
      let n = 0;
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = 0; dy <= 12; dy++) if (dim.getBlock({ x: o.x + dx, y: o.y + dy, z: o.z + dz })?.typeId === id) n++;
      return n;
    };
    const r = {
      itens, hortas, silvestres, laranjas: quantos(j, "cl:laranja"), estagio: t.getBlock({ x: 6, y: 4, z: 1 }).permutation.getState("cl:estagio"),
      macieira: t.getBlock({ x: 6, y: 3, z: 6 }).typeId, macas: contar("cl:fruto_maca", 6, 6),
      cerejeira: t.getBlock({ x: 1, y: 3, z: 7 }).typeId, cerejas: contar("cl:fruto_cereja", 1, 7),
    };
    log(`hc2: ${JSON.stringify(r)}`);
    t.assert(itens.length === 1 && itens[0].startsWith("cl:"), "a horta não deu uma colheita");
    t.assert(hortas >= 2, "a farinha de osso não espalhou a horta");
    t.assert(r.laranjas === 1 && r.estagio === 0, "o fruto maduro não deu a laranja nem voltou à flor");
    t.assert(r.macieira.endsWith("_log") && r.macas >= 1, "a muda não virou macieira com frutos");
    t.assert(r.cerejeira.endsWith("_log") && r.cerejas >= 1, "a árvore do mundo não nasceu com frutos");
    t.assert(silvestres >= 1, "a horta do mundo não nasceu");
    t.succeed();
  });
});

// 1.49.0: Mekanism completo, parte 1. Oxidador (enxofre → dióxido), Câmara de Dissolução (minério + ácido → pasta suja),
// Lavador (pasta suja + água → limpa), Cristalizador (pasta limpa → cristais), Infusor (H2 + Cl2 → HCl), Condensentrador
// (água → vapor), Câmara de Reação (biocombustível + água + H2 → substrato) e o Tanque de Químico (guarda e devolve).
teste("mkq", 1400, (t) => {
  const j = robo(t, { x: 7.5, y: 2, z: 7.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`mkq: ${c} -> ${e}`); } };
  // Duas baterias cheias ao lado de cada máquina (o gasto do Mekanism esvazia uma bateria em 7 ciclos).
  const bat = (pos) => {
    for (const p of [pos, { ...pos, z: pos.z + 1 }]) {
      t.setBlockType("cl:bateria", p);
      const b = t.getBlock(p);
      b.setPermutation(b.permutation.withState("cl:carga", 15));
    }
  };
  const maquina = (x, z, id, itens, energia = true) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) for (let k = 0; k < n; k++) bau(t, { x, y: 3, z }).addItem(new ItemStack(i, 1));
    if (energia) bat({ x: x + 1, y: 2, z });
  };
  maquina(0, 0, "cl:oxidador_quimico", [["cl:po_enxofre", 10], ["cl:cilindro_vazio", 1]]);
  maquina(2, 0, "cl:camara_dissolucao", [["minecraft:iron_ore", 1], ["cl:cilindro_acido_sulfurico", 1]]);
  maquina(4, 0, "cl:lavador_quimico", [["cl:cilindro_pasta_suja_ferro", 1], ["minecraft:water_bucket", 5]]);
  maquina(6, 0, "cl:cristalizador_quimico", [["cl:cilindro_pasta_limpa_ferro", 1]]);
  maquina(0, 3, "cl:infusor_quimico", [["cl:cilindro_hidrogenio", 1], ["cl:cilindro_cloro", 1]]);
  maquina(2, 3, "cl:condensentrador_rotativo", [["minecraft:water_bucket", 1], ["cl:cilindro_vazio", 1]]);
  maquina(4, 3, "cl:camara_reacao_pressurizada", [["cl:biocombustivel", 2], ["minecraft:water_bucket", 1], ["cl:cilindro_hidrogenio", 1]]);
  maquina(6, 3, "cl:tanque_quimico_basico", [["cl:cilindro_oxigenio", 2]], false);
  t.runAfterDelay(300, () => bau(t, { x: 6, y: 3, z: 3 }).addItem(new ItemStack("cl:cilindro_vazio", 1)));
  t.runAfterDelay(1300, () => {
    for (const [x, z] of [[0, 3], [2, 3], [4, 0]]) { const p = t.worldBlockLocation({ x, y: 2, z }); cmd(`scriptevent cl:teste_mkq estado ${p.x} ${p.y} ${p.z}`); }
  });
  t.runAfterDelay(1320, () => {
    const r = {
      so2: noBau(bau(t, { x: 0, y: 1, z: 0 }), "cl:cilindro_dioxido_enxofre"),
      suja: noBau(bau(t, { x: 2, y: 1, z: 0 }), "cl:cilindro_pasta_suja_ferro"),
      limpa: noBau(bau(t, { x: 4, y: 1, z: 0 }), "cl:cilindro_pasta_limpa_ferro"),
      cristais: noBau(bau(t, { x: 6, y: 1, z: 0 }), "cl:cristal_ferro"),
      hcl: noBau(bau(t, { x: 0, y: 1, z: 3 }), "cl:cilindro_acido"),
      vapor: noBau(bau(t, { x: 2, y: 1, z: 3 }), "cl:cilindro_vapor_agua"),
      substrato: noBau(bau(t, { x: 4, y: 1, z: 3 }), "cl:substrato"),
      oxigenioDeVolta: noBau(bau(t, { x: 6, y: 1, z: 3 }), "cl:cilindro_oxigenio"),
    };
    log(`mkq: ${JSON.stringify(r)}`);
    t.assert(r.so2 === 1, "o Oxidador não encheu o cilindro de dióxido de enxofre");
    t.assert(r.suja === 1, "a Câmara de Dissolução não fez a pasta suja");
    t.assert(r.limpa === 1, "o Lavador não fez a pasta limpa");
    t.assert(r.cristais === 5, "o Cristalizador não fez 5 cristais");
    t.assert(r.hcl === 1, "o Infusor não fez o cloreto de hidrogênio");
    t.assert(r.vapor === 1, "o Condensentrador não fez o vapor");
    t.assert(r.substrato === 1, "a Câmara de Reação não fez o substrato");
    t.assert(r.oxigenioDeVolta === 1, "o Tanque de Químico não encheu o cilindro vazio");
    t.succeed();
  });
});

// 1.50.0: Mekanism completo, parte 2. A Câmara de Enriquecimento com 8 Melhorias de Velocidade (e 8 de Energia, senão
// cada operação gasta 10×, como no mod) faz 10 operações num ciclo; o Instalador de Nível Básico a troca pela Fábrica de Enriquecimento Básica (3 por ciclo) sem perder as melhorias;
// o Combinador com o Gerador de Pedra não precisa de pedregulho.
teste("mku", 400, (t) => {
  const j = robo(t, { x: 7.5, y: 2, z: 7.5 });
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`mku: ${c} -> ${e}`); } };
  const bat = (pos) => {
    for (const p of [pos, { ...pos, z: pos.z + 1 }]) {
      t.setBlockType("cl:bateria", p);
      const b = t.getBlock(p);
      b.setPermutation(b.permutation.withState("cl:carga", 15));
    }
  };
  const maquina = (x, z, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z });
    t.setBlockType(id, { x, y: 2, z });
    t.setBlockType("minecraft:chest", { x, y: 3, z });
    for (const [i, n] of itens) bau(t, { x, y: 3, z }).addItem(new ItemStack(i, n));
    bat({ x: x + 1, y: 2, z });
  };
  maquina(0, 0, "cl:camara_enriquecimento", [["minecraft:iron_ore", 30]]);
  maquina(3, 0, "cl:camara_enriquecimento", [["minecraft:iron_ore", 30]]);
  maquina(0, 4, "cl:combinador", [["minecraft:raw_iron", 8]]);
  const em = (x, z) => { const p = t.worldBlockLocation({ x, y: 2, z }); return `${p.x} ${p.y} ${p.z}`; };
  t.runAfterDelay(5, () => {
    for (let k = 0; k < 8; k++) cmd(`scriptevent cl:teste_mku instalar cl:melhoria_velocidade ${em(0, 0)}`);
    for (let k = 0; k < 8; k++) cmd(`scriptevent cl:teste_mku instalar cl:melhoria_energia ${em(0, 0)}`);
    cmd(`scriptevent cl:teste_mku subir cl:instalador_nivel_basico ${em(3, 0)}`);
    cmd(`scriptevent cl:teste_mku instalar cl:melhoria_gerador_pedra ${em(0, 4)}`);
  });
  t.runAfterDelay(12, () => cmd(`scriptevent cl:teste_mku ver ${em(0, 0)}`));
  t.runAfterDelay(240, () => {
    const r = {
      rapida: noBau(bau(t, { x: 0, y: 1, z: 0 }), "cl:po_ferro"),
      fabrica: t.getBlock({ x: 3, y: 2, z: 0 }).typeId,
      daFabrica: noBau(bau(t, { x: 3, y: 1, z: 0 }), "cl:po_ferro"),
      minerio: noBau(bau(t, { x: 0, y: 1, z: 4 }), "minecraft:iron_ore"),
    };
    log(`mku: ${JSON.stringify(r)}`);
    t.assert(r.fabrica === "cl:fabrica_enriquecimento_basica", "o Instalador de Nível não fez a fábrica");
    // 2 ciclos de 5 s: a de 8 velocidades faz ~20 operações (40 pós); a fábrica, 6 (12 pós).
    t.assert(r.rapida >= 30, "a Melhoria de Velocidade não acelerou a máquina");
    t.assert(r.daFabrica >= 8 && r.daFabrica <= 16, "a Fábrica Básica não fez 3 operações por ciclo");
    t.assert(r.minerio === 1, "o Gerador de Pedra não supriu o pedregulho");
    t.succeed();
  });
});

// ---------- 1.51.0: Mekanism completo, parte 3 ----------
const bateriasEm = (t, ...ps) => {
  for (const p of ps) {
    t.setBlockType("cl:bateria", p);
    const b = t.getBlock(p);
    b.setPermutation(b.permutation.withState("cl:carga", 15));
  }
};
const emMundo = (t, p) => { const w = t.worldBlockLocation(p); return `${w.x} ${w.y} ${w.z}`; };
const comando = (j, nome) => (c) => { try { j.runCommand(c); } catch (e) { log(`${nome}: ${c} -> ${e}`); } };

// Caixa Básica: 4.096 de um item; a 65ª pilha de 64 não entra.
teste("mkl_caixa", 300, (t) => {
  const j = robo(t, { x: 4.5, y: 1, z: 4.5 });
  const cmd = comando(j, "mkl_caixa");
  t.setBlockType("cl:caixa_basica", { x: 2, y: 1, z: 2 });
  const inv = () => j.getComponent("minecraft:inventory").container;
  for (let k = 0; k < 65; k++)
    t.runAfterDelay(5 + 3 * k, () => {
      inv().setItem(j.selectedSlotIndex, new ItemStack("minecraft:cobblestone", 64));
      cmd(`scriptevent cl:teste_gaveta por ${emMundo(t, { x: 2, y: 1, z: 2 })} 0`);
    });
  t.runAfterDelay(5 + 3 * 65 + 5, () => {
    const mao = inv().getItem(j.selectedSlotIndex);
    log(`mkl_caixa: sobrou na mão ${mao?.amount}`);
    t.assert(mao?.amount === 64, "a Caixa Básica não parou em 4.096");
    t.succeed();
  });
});

// Cano Mecânico (água entre tanques de fluido) e Tubo Pressurizado (oxigênio entre tanques de químico).
teste("mkl_cano", 400, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkl_cano");
  const linha = (z, tanque, ponte, cheio, vazio) => {
    // tanque A (x 0) - ponte (x 1, tira) - ponte (x 2) - tanque B (x 3); baús em cima e embaixo dos tanques
    for (const x of [0, 3]) {
      t.setBlockType("minecraft:chest", { x, y: 1, z });
      t.setBlockType(tanque, { x, y: 2, z });
      t.setBlockType("minecraft:chest", { x, y: 3, z });
    }
    t.setBlockType(ponte, { x: 1, y: 2, z });
    t.setBlockType(ponte, { x: 2, y: 2, z });
    bau(t, { x: 0, y: 3, z }).addItem(new ItemStack(cheio, 5));
    bau(t, { x: 3, y: 3, z }).addItem(new ItemStack(vazio, 3));
  };
  linha(0, "cl:tanque_fluido_basico", "cl:cano_mecanico_basico", "minecraft:water_bucket", "minecraft:bucket");
  linha(4, "cl:tanque_quimico_basico", "cl:tubo_pressurizado_basico", "cl:cilindro_oxigenio", "cl:cilindro_vazio");
  t.runAfterDelay(30, () => {
    cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 1, y: 2, z: 0 })}`);
    cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 1, y: 2, z: 4 })}`);
  });
  t.runAfterDelay(200, () => {
    const r = { agua: noBau(bau(t, { x: 3, y: 1, z: 0 }), "minecraft:water_bucket"), oxigenio: noBau(bau(t, { x: 3, y: 1, z: 4 }), "cl:cilindro_oxigenio") };
    log(`mkl_cano: ${JSON.stringify(r)}`);
    t.assert(r.agua >= 1, "o Cano Mecânico não levou a água ao outro tanque");
    t.assert(r.oxigenio >= 1, "o Tubo Pressurizado não levou o oxigênio ao outro tanque");
    t.succeed();
  });
});

// Transportador Logístico (baú -> baú) e Classificador (só o ferro passa).
teste("mkl_transportador", 300, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkl_transportador");
  t.setBlockType("minecraft:chest", { x: 0, y: 1, z: 0 });
  t.setBlockType("cl:transportador_logistico_elite", { x: 1, y: 1, z: 0 });
  t.setBlockType("cl:transportador_logistico_elite", { x: 2, y: 1, z: 0 });
  t.setBlockType("minecraft:chest", { x: 3, y: 1, z: 0 });
  bau(t, { x: 0, y: 1, z: 0 }).addItem(new ItemStack("minecraft:cobblestone", 64));
  // Classificador virado para o norte: tira do baú ao sul (z 5) e põe no baú ao norte (z 3).
  t.setBlockPermutation(BlockPermutation.resolve("cl:classificador_logistico", { "minecraft:cardinal_direction": "north" }), { x: 5, y: 1, z: 4 });
  t.setBlockType("minecraft:chest", { x: 5, y: 1, z: 5 });
  t.setBlockType("minecraft:chest", { x: 5, y: 1, z: 3 });
  bau(t, { x: 5, y: 1, z: 5 }).addItem(new ItemStack("minecraft:cobblestone", 16));
  bau(t, { x: 5, y: 1, z: 5 }).addItem(new ItemStack("minecraft:iron_ingot", 5));
  t.runAfterDelay(10, () => {
    cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 1, y: 1, z: 0 })}`);
    cmd(`scriptevent cl:teste_mkl classificar minecraft:iron_ingot ${emMundo(t, { x: 5, y: 1, z: 4 })}`);
  });
  t.runAfterDelay(120, () => {
    const r = {
      levou: noBau(bau(t, { x: 3, y: 1, z: 0 }), "minecraft:cobblestone"),
      ferro: noBau(bau(t, { x: 5, y: 1, z: 3 }), "minecraft:iron_ingot"),
      pedra: noBau(bau(t, { x: 5, y: 1, z: 3 }), "minecraft:cobblestone"),
    };
    log(`mkl_transportador: ${JSON.stringify(r)}`);
    t.assert(r.levou >= 32, "o Transportador Logístico Elite não levou os itens");
    t.assert(r.ferro === 5 && r.pedra === 0, "o Classificador não separou pelo filtro");
    t.succeed();
  });
});

// Bomba Elétrica: água (fonte infinita, não some) e lava (some); baldes vazios no baú de cima voltam cheios.
teste("mkl_bomba", 300, (t) => {
  robo(t, { x: 7.5, y: 1, z: 7.5 });
  // Caixa de pedra em volta da água e da lava: sem ela a água vaza por baixo do piso e a lava vira obsidiana.
  for (const x of [1, 5]) for (const [a, b, c] of [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) t.setBlockType("minecraft:stone", { x: x + a, y: b, z: 1 + c });
  t.setBlockType("minecraft:water", { x: 1, y: 0, z: 1 });
  t.setBlockType("cl:bomba_eletrica", { x: 1, y: 1, z: 1 });
  t.setBlockType("minecraft:chest", { x: 1, y: 2, z: 1 });
  bateriasEm(t, { x: 2, y: 1, z: 1 }, { x: 0, y: 1, z: 1 });
  bau(t, { x: 1, y: 2, z: 1 }).addItem(new ItemStack("minecraft:bucket", 2));
  t.setBlockType("minecraft:lava", { x: 5, y: 0, z: 1 });
  t.setBlockType("cl:bomba_eletrica", { x: 5, y: 1, z: 1 });
  t.setBlockType("minecraft:chest", { x: 5, y: 2, z: 1 });
  bateriasEm(t, { x: 6, y: 1, z: 1 }, { x: 4, y: 1, z: 1 });
  bau(t, { x: 5, y: 2, z: 1 }).addItem(new ItemStack("minecraft:bucket", 1));
  t.runAfterDelay(150, () => {
    const r = {
      agua: noBau(bau(t, { x: 1, y: 2, z: 1 }), "minecraft:water_bucket"),
      aguaFica: t.getBlock({ x: 1, y: 0, z: 1 }).typeId,
      lava: noBau(bau(t, { x: 5, y: 2, z: 1 }), "minecraft:lava_bucket"),
      lavaSome: t.getBlock({ x: 5, y: 0, z: 1 }).typeId,
    };
    log(`mkl_bomba: ${JSON.stringify(r)}`);
    t.assert(r.agua === 2 && r.aguaFica === "minecraft:water", "a Bomba não encheu os baldes de água (ou apagou a fonte infinita)");
    t.assert(r.lava === 1 && r.lavaSome !== "minecraft:lava", "a Bomba não tirou a lava");
    t.succeed();
  });
});

// Minerador Digital: filtro de minério de ferro, raio 1, 3 camadas embaixo; guarda no baú de cima.
teste("mkl_minerador", 600, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkl_minerador");
  t.setBlockType("cl:minerador_digital", { x: 3, y: 4, z: 3 });
  t.setBlockType("minecraft:chest", { x: 3, y: 5, z: 3 });
  bateriasEm(t, { x: 4, y: 4, z: 3 }, { x: 4, y: 4, z: 4 }, { x: 4, y: 4, z: 2 });
  t.setBlockType("minecraft:iron_ore", { x: 3, y: 3, z: 3 });
  t.setBlockType("minecraft:iron_ore", { x: 2, y: 1, z: 2 });
  t.setBlockType("minecraft:stone", { x: 4, y: 2, z: 3 });
  t.runAfterDelay(5, () => cmd(`scriptevent cl:teste_mkl minerar minecraft:iron_ore ${emMundo(t, { x: 3, y: 4, z: 3 })}`));
  t.runAfterDelay(400, () => {
    const r = {
      ferro: noBau(bau(t, { x: 3, y: 5, z: 3 }), "minecraft:raw_iron"),
      a: t.getBlock({ x: 3, y: 3, z: 3 }).typeId,
      b: t.getBlock({ x: 2, y: 1, z: 2 }).typeId,
      pedra: t.getBlock({ x: 4, y: 2, z: 3 }).typeId,
    };
    log(`mkl_minerador: ${JSON.stringify(r)}`);
    t.assert(r.ferro >= 2 && r.a === "minecraft:air" && r.b === "minecraft:air", "o Minerador Digital não minerou o ferro");
    t.assert(r.pedra === "minecraft:stone", "o Minerador Digital minerou fora do filtro");
    t.succeed();
  });
});

// Teletransportador: duas molduras na mesma frequência; o robô entra numa e sai na outra.
teste("mkl_tp", 300, (t) => {
  const moldura = (cx) => {
    t.setBlockType("cl:teletransportador", { x: cx, y: 1, z: 2 });
    for (let y = 1; y <= 4; y++) for (const x of [cx - 1, cx + 1]) t.setBlockType("cl:moldura_teletransportador", { x, y, z: 2 });
    t.setBlockType("cl:moldura_teletransportador", { x: cx, y: 4, z: 2 });
    bateriasEm(t, { x: cx, y: 1, z: 1 });
  };
  moldura(1);
  moldura(5);
  const j = robo(t, { x: 7.5, y: 1, z: 6.5 });
  const cmd = comando(j, "mkl_tp");
  t.runAfterDelay(5, () => {
    cmd(`scriptevent cl:teste_mkl freq teste ${emMundo(t, { x: 1, y: 1, z: 2 })}`);
    cmd(`scriptevent cl:teste_mkl freq teste ${emMundo(t, { x: 5, y: 1, z: 2 })}`);
  });
  t.runAfterDelay(15, () => j.teleport(t.worldLocation({ x: 1.5, y: 2, z: 2.5 })));
  t.runAfterDelay(80, () => {
    const p = t.relativeLocation(j.location);
    log(`mkl_tp: robô em ${JSON.stringify({ x: p.x.toFixed(1), y: p.y.toFixed(1), z: p.z.toFixed(1) })}`);
    t.assert(Math.floor(p.x) === 5 && Math.floor(p.z) === 2, "o Teletransportador não levou o robô ao outro");
    t.succeed();
  });
});

// Entrelaçador Quântico: itens entram num e saem no outro da mesma frequência; Carregador de Chão; Cabo Universal.
teste("mkl_qe", 300, (t) => {
  const j = robo(t, { x: 6.5, y: 2, z: 6.5 });
  const cmd = comando(j, "mkl_qe");
  // Os dois com baú em cima e embaixo: o que entra num sai no outro.
  for (const x of [0, 3]) {
    t.setBlockType("minecraft:chest", { x, y: 1, z: 0 });
    t.setBlockType("cl:entrelacador_quantico", { x, y: 2, z: 0 });
    t.setBlockType("minecraft:chest", { x, y: 3, z: 0 });
  }
  bau(t, { x: 0, y: 3, z: 0 }).addItem(new ItemStack("minecraft:diamond", 10));
  // Carregador de Chão com o robô em cima, segurando um Teletransportador Portátil vazio.
  t.setBlockType("cl:carregador_chao", { x: 6, y: 1, z: 6 });
  bateriasEm(t, { x: 7, y: 1, z: 6 }, { x: 5, y: 1, z: 6 });
  // Cabo Universal: bateria - cabo - cabo - Câmara de Enriquecimento.
  t.setBlockType("minecraft:chest", { x: 0, y: 1, z: 5 });
  t.setBlockType("cl:camara_enriquecimento", { x: 0, y: 2, z: 5 });
  t.setBlockType("minecraft:chest", { x: 0, y: 3, z: 5 });
  bau(t, { x: 0, y: 3, z: 5 }).addItem(new ItemStack("minecraft:iron_ore", 4));
  t.setBlockType("cl:cabo_universal_basico", { x: 1, y: 2, z: 5 });
  t.setBlockType("cl:cabo_universal_basico", { x: 2, y: 2, z: 5 });
  bateriasEm(t, { x: 3, y: 2, z: 5 });
  t.runAfterDelay(5, () => {
    cmd(`scriptevent cl:teste_mkl freq teste ${emMundo(t, { x: 0, y: 2, z: 0 })}`);
    cmd(`scriptevent cl:teste_mkl freq teste ${emMundo(t, { x: 3, y: 2, z: 0 })}`);
    j.getComponent("minecraft:inventory").container.setItem(j.selectedSlotIndex, new ItemStack("cl:teletransportador_portatil", 1));
  });
  t.runAfterDelay(160, () => {
    const it = j.getComponent("minecraft:inventory").container.getItem(j.selectedSlotIndex);
    const r = {
      diamantes: noBau(bau(t, { x: 3, y: 1, z: 0 }), "minecraft:diamond"),
      voltou: noBau(bau(t, { x: 0, y: 1, z: 0 }), "minecraft:diamond"),
      carga: Number((it?.getLore()[0] ?? "0").replace(/§./g, "").split(" ")[0].replace(/\./g, "")) || 0, // a descrição "x / y RF"
      po: noBau(bau(t, { x: 0, y: 1, z: 5 }), "cl:po_ferro"),
    };
    log(`mkl_qe: ${JSON.stringify(r)}`);
    t.assert(r.diamantes === 10, "o Entrelaçador Quântico não passou os itens");
    t.assert(r.carga > 0, "o Carregador de Chão não carregou o item");
    t.assert(r.po >= 2, "o Cabo Universal não levou energia à máquina");
    t.succeed();
  });
});

// ---------- 1.52.0: Mekanism completo, parte 4 ----------
/** Caixa oca de `parede` de a até b (relativo), com `dentro` por (x,y,z) e trocas pontuais. */
const caixaOca = (t, a, b, parede, trocas = {}) => {
  for (let x = a.x; x <= b.x; x++)
    for (let y = a.y; y <= b.y; y++)
      for (let z = a.z; z <= b.z; z++) {
        const borda = x === a.x || x === b.x || y === a.y || y === b.y || z === a.z || z === b.z;
        const k = `${x},${y},${z}`;
        if (trocas[k]) t.setBlockType(trocas[k], { x, y, z });
        else if (borda) t.setBlockType(parede, { x, y, z });
      }
};
const cargaBat = (t, p) => t.getBlock(p).permutation.getState("cl:carga");

// Tanque Dinâmico 3×3×3: forma, guarda água e o Cano tira para um Tanque de Fluido.
teste("mkm_tanque", 300, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkm_tanque");
  caixaOca(t, { x: 0, y: 1, z: 0 }, { x: 2, y: 3, z: 2 }, "cl:tanque_dinamico", { "2,2,1": "cl:valvula_dinamica" });
  t.setBlockType("cl:cano_mecanico_basico", { x: 3, y: 2, z: 1 });
  t.setBlockType("cl:tanque_fluido_basico", { x: 4, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 3, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 1, z: 1 });
  bau(t, { x: 4, y: 3, z: 1 }).addItem(new ItemStack("minecraft:bucket", 2));
  t.runAfterDelay(5, () => cmd(`scriptevent cl:teste_mb formar ${emMundo(t, { x: 2, y: 2, z: 1 })}`));
  t.runAfterDelay(10, () => {
    cmd(`scriptevent cl:teste_mb por mb 5000 water ${emMundo(t, { x: 2, y: 2, z: 1 })}`);
    cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 3, y: 2, z: 1 })}`);
  });
  t.runAfterDelay(120, () => {
    const agua = noBau(bau(t, { x: 4, y: 1, z: 1 }), "minecraft:water_bucket");
    log(`mkm_tanque: ${agua} baldes`);
    t.assert(agua >= 1, "o Tanque Dinâmico não formou ou não deu a água pelo Cano");
    t.succeed();
  });
});

// Reator de Fissão 3×4×3 (1 conjunto + barra) e Turbina Industrial 5×5×5 ligada a uma bateria.
teste("mkm_fissao", 400, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkm_fissao");
  caixaOca(t, { x: 0, y: 1, z: 0 }, { x: 2, y: 4, z: 2 }, "cl:revestimento_fissao",
    { "1,2,1": "cl:conjunto_combustivel_fissao", "1,3,1": "cl:conjunto_barras_controle", "2,2,1": "cl:porta_fissao" });
  // Tubo (tira) da porta para um Tanque de Químico com cilindro vazio: o primeiro que sai é o vapor.
  t.setBlockType("cl:tubo_pressurizado_basico", { x: 3, y: 2, z: 1 });
  t.setBlockType("cl:tanque_quimico_basico", { x: 4, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 3, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 1, z: 1 });
  bau(t, { x: 4, y: 3, z: 1 }).addItem(new ItemStack("cl:cilindro_vazio", 2));
  const porta = () => emMundo(t, { x: 2, y: 2, z: 1 });
  t.runAfterDelay(5, () => cmd(`scriptevent cl:teste_mb formar ${porta()}`));
  t.runAfterDelay(10, () => {
    cmd(`scriptevent cl:teste_mb por comb 1000 ${porta()}`);
    cmd(`scriptevent cl:teste_mb por agua 100000 ${porta()}`);
    cmd(`scriptevent cl:teste_mb ligar 0.1 ${porta()}`);
    cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 3, y: 2, z: 1 })}`);
  });
  t.runAfterDelay(150, () => cmd(`scriptevent cl:teste_mb ver ${porta()}`));
  t.runAfterDelay(160, () => {
    const vapor = noBau(bau(t, { x: 4, y: 1, z: 1 }), "cl:cilindro_vapor");
    log(`mkm_fissao: ${vapor} cilindros de vapor`);
    t.assert(vapor >= 1, "o Reator de Fissão não fez vapor");
    t.succeed();
  });
});
teste("mkm_turbina", 300, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkm_turbina");
  const tr = { "3,2,3": "cl:rotor_turbina", "3,3,3": "cl:complexo_rotacional", "3,4,3": "cl:bobina_eletromagnetica", "1,2,3": "cl:valvula_turbina_mk", "3,5,3": "cl:ventilacao_turbina" };
  for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) if (x !== 3 || z !== 3) tr[`${x},3,${z}`] = "cl:dispersor_pressao";
  caixaOca(t, { x: 1, y: 1, z: 1 }, { x: 5, y: 5, z: 5 }, "cl:revestimento_turbina_mk", tr);
  t.setBlockType("cl:bateria", { x: 0, y: 2, z: 3 });
  const valvula = () => emMundo(t, { x: 1, y: 2, z: 3 });
  t.runAfterDelay(5, () => cmd(`scriptevent cl:teste_mb pas 2 ${emMundo(t, { x: 3, y: 2, z: 3 })}`));
  t.runAfterDelay(8, () => cmd(`scriptevent cl:teste_mb formar ${valvula()}`));
  t.runAfterDelay(12, () => cmd(`scriptevent cl:teste_mb por vapor 200000 ${valvula()}`));
  t.runAfterDelay(80, () => cmd(`scriptevent cl:teste_mb ver ${valvula()}`));
  t.runAfterDelay(90, () => {
    const c = cargaBat(t, { x: 0, y: 2, z: 3 });
    log(`mkm_turbina: bateria ${c}`);
    t.assert(c > 0, "a Turbina Industrial não gerou energia");
    t.succeed();
  });
});

// Matriz de Indução 4×3×3 (célula + provedor) alimentando uma Câmara de Enriquecimento.
teste("mkm_inducao", 300, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkm_inducao");
  caixaOca(t, { x: 0, y: 1, z: 0 }, { x: 3, y: 3, z: 2 }, "cl:revestimento_inducao",
    { "1,2,1": "cl:celula_inducao_basico", "2,2,1": "cl:provedor_inducao_basico", "3,2,1": "cl:porta_inducao" });
  t.setBlockType("minecraft:chest", { x: 4, y: 1, z: 1 });
  t.setBlockType("cl:camara_enriquecimento", { x: 4, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 3, z: 1 });
  bau(t, { x: 4, y: 3, z: 1 }).addItem(new ItemStack("minecraft:iron_ore", 4));
  const porta = () => emMundo(t, { x: 3, y: 2, z: 1 });
  t.runAfterDelay(5, () => cmd(`scriptevent cl:teste_mb formar ${porta()}`));
  t.runAfterDelay(10, () => cmd(`scriptevent cl:teste_mb por e 100 ${porta()}`));
  t.runAfterDelay(160, () => {
    const po = noBau(bau(t, { x: 4, y: 1, z: 1 }), "cl:po_ferro");
    log(`mkm_inducao: ${po} pós`);
    t.assert(po >= 2, "a Matriz de Indução não deu energia à máquina");
    t.succeed();
  });
});

// Caldeira Térmica 3×5×3 com Aquecedor Resistivo: água vira vapor (Tubo tira para um tanque).
teste("mkm_caldeira", 400, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkm_caldeira");
  caixaOca(t, { x: 0, y: 1, z: 0 }, { x: 2, y: 5, z: 2 }, "cl:revestimento_caldeira",
    { "1,2,1": "cl:elemento_superaquecimento", "1,3,1": "cl:dispersor_pressao", "2,4,1": "cl:valvula_caldeira" });
  t.setBlockType("cl:aquecedor_resistivo", { x: 1, y: 2, z: 3 });
  bateriasEm(t, { x: 1, y: 1, z: 3 }, { x: 2, y: 2, z: 3 });
  t.setBlockType("cl:tubo_pressurizado_basico", { x: 3, y: 4, z: 1 });
  t.setBlockType("cl:tanque_quimico_basico", { x: 4, y: 4, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 5, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 3, z: 1 });
  bau(t, { x: 4, y: 5, z: 1 }).addItem(new ItemStack("cl:cilindro_vazio", 2));
  const valvula = () => emMundo(t, { x: 2, y: 4, z: 1 });
  t.runAfterDelay(5, () => cmd(`scriptevent cl:teste_mb formar ${valvula()}`));
  t.runAfterDelay(10, () => {
    cmd(`scriptevent cl:teste_mb por agua 16000 ${valvula()}`);
    cmd(`scriptevent cl:teste_nuc calor 1000 ${emMundo(t, { x: 1, y: 2, z: 3 })}`);
    cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 3, y: 4, z: 1 })}`);
  });
  t.runAfterDelay(60, () => cmd(`scriptevent cl:teste_nuc aquecer ${emMundo(t, { x: 1, y: 2, z: 3 })}`));
  t.runAfterDelay(200, () => cmd(`scriptevent cl:teste_mb ver ${valvula()}`));
  t.runAfterDelay(210, () => {
    const vapor = noBau(bau(t, { x: 4, y: 3, z: 1 }), "cl:cilindro_vapor");
    log(`mkm_caldeira: ${vapor} cilindros de vapor`);
    t.assert(vapor >= 1, "a Caldeira Térmica não fez vapor com o aquecedor");
    t.succeed();
  });
});

// Centrífuga Isotópica (hexafluoreto → combustível físsil) e Liquidificador Nutricional (pão → pasta).
teste("mkm_maquinas", 1300, (t) => {
  robo(t, { x: 7.5, y: 1, z: 7.5 });
  const maq = (x, id, itens) => {
    t.setBlockType("minecraft:chest", { x, y: 1, z: 0 });
    t.setBlockType(id, { x, y: 2, z: 0 });
    t.setBlockType("minecraft:chest", { x, y: 3, z: 0 });
    for (const [i, n] of itens) bau(t, { x, y: 3, z: 0 }).addItem(new ItemStack(i, n));
    bateriasEm(t, { x, y: 2, z: 1 }, { x, y: 1, z: 1 });
  };
  maq(0, "cl:centrifuga_isotopica", [["cl:cilindro_hexafluoreto_uranio", 2], ["cl:cilindro_vazio", 2]]);
  maq(3, "cl:liquidificador_nutricional", [["minecraft:bread", 8], ["minecraft:bucket", 1]]);
  t.runAfterDelay(1150, () => {
    const r = { fissil: noBau(bau(t, { x: 0, y: 1, z: 0 }), "cl:cilindro_combustivel_fissil"), pasta: noBau(bau(t, { x: 3, y: 1, z: 0 }), "cl:balde_pasta_nutritiva") };
    log(`mkm_maquinas: ${JSON.stringify(r)}`);
    t.assert(r.fissil >= 1, "a Centrífuga Isotópica não fez combustível físsil");
    t.assert(r.pasta >= 1, "o Liquidificador Nutricional não fez pasta");
    t.succeed();
  });
});

// Radiação: sem proteção dá fome; com a roupa Hazmat completa, nada.
teste("mkm_radiacao", 300, (t) => {
  const j = robo(t, { x: 2.5, y: 1, z: 2.5 });
  const h = robo(t, { x: 5.5, y: 1, z: 2.5 });
  const eq = h.getComponent("minecraft:equippable");
  eq.setEquipment(EquipmentSlot.Head, new ItemStack("cl:mascara_hazmat", 1));
  eq.setEquipment(EquipmentSlot.Chest, new ItemStack("cl:jaleco_hazmat", 1));
  eq.setEquipment(EquipmentSlot.Legs, new ItemStack("cl:calca_hazmat", 1));
  eq.setEquipment(EquipmentSlot.Feet, new ItemStack("cl:botas_hazmat", 1));
  t.runAfterDelay(5, () => comando(j, "mkm_radiacao")("scriptevent cl:teste_rad 20000"));
  t.runAfterDelay(140, () => {
    const r = { semRoupa: !!j.getEffect("hunger"), comRoupa: !!h.getEffect("hunger") };
    log(`mkm_radiacao: ${JSON.stringify(r)}`);
    t.assert(r.semRoupa, "a radiação não fez efeito sem proteção");
    t.assert(!r.comRoupa, "a roupa Hazmat não protegeu");
    t.succeed();
  });
});

// ---------- 1.53.0: Mekanism completo, parte 5 ----------
// Meka-Tool: a Unidade de Energia dobra a capacidade (16 MJ → 32 MJ = 12.800.000 RF).
teste("mkp_meka", 200, (t) => {
  const j = robo(t, { x: 3.5, y: 1, z: 3.5 });
  const cmd = comando(j, "mkp_meka");
  j.getComponent("minecraft:inventory").container.setItem(j.selectedSlotIndex, new ItemStack("cl:ferramenta_meka", 1));
  t.runAfterDelay(5, () => cmd("scriptevent cl:teste_equip mod cl:modulo_energia"));
  t.runAfterDelay(10, () => cmd("scriptevent cl:teste_equip carregar"));
  t.runAfterDelay(20, () => {
    const i = j.getComponent("minecraft:inventory").container.getItem(j.selectedSlotIndex);
    const lore = i?.getLore()[0] ?? "";
    log(`mkp_meka: ${lore}`);
    t.assert(lore.replace(/[.,\s]/g, "").includes("/12800000"), "a Unidade de Energia não dobrou a capacidade da Meka-Tool");
    t.succeed();
  });
});

// QIO: o Importador puxa o baú de trás para a frequência; o Exportador põe os diamantes no outro baú.
teste("mkp_qio", 300, (t) => {
  const j = robo(t, { x: 7.5, y: 1, z: 7.5 });
  const cmd = comando(j, "mkp_qio");
  const norte = (id, p) => t.setBlockPermutation(BlockPermutation.resolve(id, { "minecraft:cardinal_direction": "north" }), p);
  t.setBlockType("cl:matriz_unidades_qio", { x: 6, y: 1, z: 0 });
  norte("cl:importador_qio", { x: 1, y: 1, z: 0 });
  t.setBlockType("minecraft:chest", { x: 1, y: 1, z: 1 });
  bau(t, { x: 1, y: 1, z: 1 }).addItem(new ItemStack("minecraft:diamond", 10));
  bau(t, { x: 1, y: 1, z: 1 }).addItem(new ItemStack("minecraft:cobblestone", 10));
  norte("cl:exportador_qio", { x: 4, y: 1, z: 0 });
  t.setBlockType("minecraft:chest", { x: 4, y: 1, z: 1 });
  t.runAfterDelay(5, () => {
    cmd(`scriptevent cl:teste_qio freq teste ${emMundo(t, { x: 6, y: 1, z: 0 })}`);
    cmd(`scriptevent cl:teste_qio disco cl:unidade_qio_base ${emMundo(t, { x: 6, y: 1, z: 0 })}`);
    cmd(`scriptevent cl:teste_qio freq teste ${emMundo(t, { x: 1, y: 1, z: 0 })}`);
    cmd(`scriptevent cl:teste_qio freq teste ${emMundo(t, { x: 4, y: 1, z: 0 })}`);
    cmd(`scriptevent cl:teste_qio filtro minecraft:diamond ${emMundo(t, { x: 4, y: 1, z: 0 })}`);
  });
  t.runAfterDelay(200, () => {
    const r = { diamantes: noBau(bau(t, { x: 4, y: 1, z: 1 }), "minecraft:diamond"), pedra: noBau(bau(t, { x: 4, y: 1, z: 1 }), "minecraft:cobblestone"),
      sobrou: noBau(bau(t, { x: 1, y: 1, z: 1 }), "minecraft:diamond") + noBau(bau(t, { x: 1, y: 1, z: 1 }), "minecraft:cobblestone") };
    log(`mkp_qio: ${JSON.stringify(r)}`);
    t.assert(r.sobrou === 0, "o Importador não puxou tudo para a QIO");
    t.assert(r.diamantes === 10 && r.pedra === 0, "o Exportador não pôs só os diamantes do filtro");
    t.succeed();
  });
});

// Robit: nasce no Carregador de Chão (item usado nele) e pega o item que cai perto.
teste("mkp_robit", 300, (t) => {
  t.setBlockType("cl:carregador_chao", { x: 3, y: 1, z: 3 });
  bateriasEm(t, { x: 4, y: 1, z: 3 });
  const j = robo(t, { x: 2.5, y: 1, z: 3.5 });
  j.getComponent("minecraft:inventory").container.setItem(j.selectedSlotIndex, new ItemStack("cl:robit", 1));
  t.runAfterDelay(10, () => comando(j, "mkp_robit")(`scriptevent cl:teste_robit nascer ${emMundo(t, { x: 3, y: 1, z: 3 })}`));
  t.runAfterDelay(30, () => t.spawnItem(new ItemStack("minecraft:emerald", 3), { x: 3.5, y: 2.5, z: 4.5 }));
  t.runAfterDelay(120, () => {
    const robits = t.getDimension().getEntities({ type: "cl:robit", location: t.worldLocation({ x: 3, y: 2, z: 3 }), maxDistance: 10 });
    const soltos = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 3, y: 2, z: 4 }), maxDistance: 4 });
    log(`mkp_robit: robits=${robits.length} itens_no_chao=${soltos.length}`);
    t.assert(robits.length === 1, "o Robit não nasceu no Carregador");
    t.assert(soltos.length === 0, "o Robit não pegou o item do chão");
    for (const r of robits) r.remove();
    t.succeed();
  });
});

// 1.53.2: uma explosão no lugar da gaveta cheia devolve o conteúdo (antes sumia) e os outros tratadores não quebram.
// 1.54.1: quatro gavetas cheias, para pegar o saque normal do jogo (sorteado): tem de sobrar UMA gaveta com conteúdo por gaveta, sem vazias de sobra.
teste("explosao", 300, (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 6.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  const dim = t.getDimension();
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`explosao: ${c} -> ${e}`); } };
  const w = (p) => t.worldBlockLocation(p);
  const POS = [{ x: 2, y: 2, z: 1 }, { x: 2, y: 2, z: 2 }, { x: 2, y: 2, z: 3 }, { x: 2, y: 2, z: 4 }];
  for (const p of POS) t.setBlockType("cl:gaveta", p);
  t.setBlockType("cl:cabo", { x: 5, y: 2, z: 2 });
  POS.forEach((p, k) => t.runAfterDelay(4 + k * 3, () => {
    inv.setItem(0, new ItemStack("minecraft:iron_ingot", 64));
    j.selectedSlotIndex = 0;
    const g = w(p);
    cmd(`scriptevent cl:teste_gaveta por ${g.x} ${g.y} ${g.z} 0`);
  }));
  t.runAfterDelay(22, () => {
    t.assert(quantos(j, "minecraft:iron_ingot") === 0, "o ferro não entrou nas gavetas");
    dim.createExplosion(t.worldLocation({ x: 3.5, y: 2.5, z: 2.5 }), 6, { breaksBlocks: true });
  });
  t.runAfterDelay(70, () => {
    // Cada gaveta cheia vira UM item de gaveta com tudo dentro (como quebrar à mão): sem ferro solto, sem gaveta vazia de sobra.
    const itens = dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 3.5, y: 2.5, z: 2.5 }), maxDistance: 14 });
    const stacks = itens.map((e) => e.getComponent("minecraft:item").itemStack);
    // O robô fica a uns 2 blocos da última gaveta e às vezes pega o item dela do chão: conta o que está com ele também.
    for (let i = 0; i < inv.size; i++) { const it = inv.getItem(i); if (it?.typeId === "cl:gaveta") stacks.push(it); }
    const gavetas = stacks.filter((i) => i.typeId === "cl:gaveta");
    const solto = stacks.filter((i) => i.typeId === "minecraft:iron_ingot").reduce((n, i) => n + i.amount, 0);
    const cheias = gavetas.filter((i) => (i.getLore() ?? []).some((l) => l.includes("64"))).length;
    // A explosão do jogo é sorteada (raios): uma gaveta mais longe pode ficar de pé, com o conteúdo dentro.
    const ficaram = POS.filter((p) => t.getBlock(p)?.typeId === "cl:gaveta").length;
    log(`explosao: ${gavetas.length} item(ns) de gaveta soltos, ${cheias} com os 64 lingotes, ${ficaram} de pé: ${JSON.stringify(gavetas.map((i) => i.getLore()))} ferro solto=${solto}`);
    t.assert(cheias + ficaram === POS.length, `só ${cheias} de ${POS.length - ficaram} gavetas quebradas guardaram os 64 lingotes`);
    t.assert(gavetas.length === POS.length - ficaram, `a explosão soltou ${gavetas.length} gavetas (era para ser ${POS.length - ficaram}, as que levam o conteúdo)`);
    t.assert(solto === 0, `${solto} lingotes soltos (deviam estar dentro das gavetas)`);
    t.succeed();
  });
});

// 1.55.0: voar rápido na Lua (como no criativo) não pode deixar chunk vazio debaixo do jogador; quem cai abaixo da rocha
// matriz volta para o chão.
teste("lua_voo", 760, (t) => {
  const j = t.spawnSimulatedPlayer({ x: 1, y: 2, z: 1 }, "Voador", GameMode.Creative);
  const lua = world.getDimension("cl:lua");
  const X0 = 4000, Z = 4008.5, Y = 96, PASSOS = 300;
  // O jogador simulado não carrega chunks sozinho (o celular carrega): a faixa do voo fica carregada, mas sem nada
  // gerado. O que se mede é o gerador acompanhando o jogador.
  try { lua.runCommand(`tickingarea add ${X0 - 16} 0 4000 ${X0 + 400} 0 4015 lua_voo true`); } catch (e) { log(`tickingarea: ${e}`); }
  j.teleport({ x: X0, y: Y, z: Z }, { dimension: lua });
  let tick = 0, vazios = 0, semChunk = 0, comChao = 0;
  const passo = 1.2; // blocos por tick = 24 por segundo, mais rápido que voar correndo no criativo
  t.runAfterDelay(120, () => {
    const id = system.runInterval(() => {
      tick++;
      if (tick > PASSOS) return system.clearRun(id);
      const x = X0 + tick * passo;
      try { j.teleport({ x, y: Y, z: Z }, { dimension: lua }); } catch {}
      if (tick < 4) return;
      // olha a coluna de 1 tick atrás (o laço do terreno roda depois do teleporte)
      const px = Math.floor(x - passo), pz = Math.floor(Z);
      if (!lua.isChunkLoaded({ x: px, y: 0, z: pz })) { semChunk++; return; }
      const topo = lua.getTopmostBlock({ x: px, z: pz });
      if (!topo || topo.y < 30) vazios++; else comChao++;
    }, 1);
  });
  t.runAfterDelay(450, () => {
    // rede de segurança: abaixo da rocha matriz, volta para o chão
    j.teleport({ x: X0 + 100.5, y: -6, z: Z }, { dimension: lua });
  });
  t.runAfterDelay(480, () => {
    const y = j.location.y;
    log(`lua_voo: ${tick} ticks, ${comChao} com chão, ${vazios} sem chão, ${semChunk} com o chunk ainda não carregado; depois da queda y=${y.toFixed(1)}`);
    try { lua.runCommand("tickingarea remove lua_voo"); } catch {}
    t.assert(comChao > 200, `poucos ticks com chão medidos (${comChao})`);
    t.assert(vazios === 0, `${vazios} ticks sem chão debaixo do jogador`);
    t.assert(y > 40, `não voltou para o chão (y=${y.toFixed(1)})`);
    t.succeed();
  });
});

// 1.55.0: os braços dos cabos. (A) Posto pelo jogador: liga na máquina do Thermal, no Cabo do Powah!, no baú e na fábrica
// do Mekanism, e não liga na pedra nem no ar. (B) Cabo antigo (posto sem evento, como num mundo de antes): refaz os braços
// quando a energia do gerador passa por ele.
teste("cabos", 400, (t) => {
  const j = t.spawnSimulatedPlayer({ x: 4, y: 2, z: 3 }, "Eletricista", GameMode.Creative);
  t.setBlockType("cl:pulverizador", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:cabo_powah_basico", { x: 3, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 2, y: 2, z: 2 });
  t.setBlockType("minecraft:stone", { x: 2, y: 3, z: 1 });
  t.setBlockType("cl:fabrica_compressao_elite", { x: 2, y: 1, z: 1 });
  // (B)
  t.setBlockType("cl:gerador", { x: 1, y: 2, z: 5 });
  t.setBlockType("cl:cabo", { x: 2, y: 2, z: 5 });
  t.setBlockType("cl:bateria", { x: 3, y: 2, z: 5 });
  t.setBlockType("minecraft:stone", { x: 2, y: 3, z: 5 });
  const g = t.getBlock({ x: 1, y: 2, z: 5 });
  g.setPermutation(g.permutation.withState("cl:combustivel", 15));
  const estados = (b) => ["cl:n", "cl:s", "cl:l", "cl:o", "cl:cima", "cl:baixo"].map((e) => `${e.slice(3)}=${b.permutation.getState(e)}`).join(" ");
  t.runAfterDelay(10, () => {
    j.getComponent("minecraft:inventory").container.setItem(0, new ItemStack("cl:cabo", 4));
    j.selectedSlotIndex = 0;
    const ok = j.useItemInSlotOnBlock(0, { x: 2, y: 3, z: 1 }, Direction.Down);
    log(`cabos: pôs o cabo=${ok}`);
  });
  t.runAfterDelay(20, () => {
    const c = t.getBlock({ x: 2, y: 2, z: 1 });
    log(`cabos A: ${c.typeId} ${estados(c)}; powah o=${t.getBlock({ x: 3, y: 2, z: 1 }).permutation.getState("cl:o")}`);
    t.assert(c.typeId === "cl:cabo", "o cabo não foi posto");
    const s = (e) => c.permutation.getState(e);
    t.assert(s("cl:o") === true, "não ligou no Pulverizador");
    t.assert(s("cl:l") === true, "não ligou no Cabo do Powah!");
    t.assert(s("cl:s") === true, "não ligou no baú");
    t.assert(s("cl:baixo") === true, "não ligou na Fábrica do Mekanism");
    t.assert(s("cl:cima") === false && s("cl:n") === false, "ligou na pedra ou no ar");
    t.assert(t.getBlock({ x: 3, y: 2, z: 1 }).permutation.getState("cl:o") === true, "o Cabo do Powah! não ligou no Cabo");
  });
  t.runAfterDelay(260, () => {
    const c = t.getBlock({ x: 2, y: 2, z: 5 });
    log(`cabos B: ${estados(c)}; combustível ${t.getBlock({ x: 1, y: 2, z: 5 }).permutation.getState("cl:combustivel")}`);
    t.assert(c.permutation.getState("cl:o") === true && c.permutation.getState("cl:l") === true, "o cabo antigo não refez os braços com a energia passando");
    t.assert(c.permutation.getState("cl:cima") === false, "o cabo antigo ligou na pedra");
    t.succeed();
  });
});

// 1.55.0: a Vila Lunar (peças do Galacticraft 5 com os Aldeões Lunares), as Ruínas Lunares e outra masmorra (girada).
teste("lua_vila", 1900, (t) => {
  const j = t.spawnSimulatedPlayer({ x: 1, y: 2, z: 1 }, "Explorador", GameMode.Creative);
  const lua = world.getDimension("cl:lua");
  const X = 6000, Z = 6000;
  // O robô não carrega chunks: áreas de carregamento para conferir a vila, as ruínas e o baú da masmorra depois.
  for (const [n, a, c] of [["t_vila", [X + 20, Z - 70], [X + 160, Z + 70]], ["t_ruina", [X - 110, Z - 40], [X - 20, Z + 50]], ["t_masm", [X - 445, Z - 8], [X - 428, Z + 8]]])
    try { lua.runCommand(`tickingarea add ${a[0]} 0 ${a[1]} ${c[0]} 0 ${c[1]} ${n} true`); } catch (e) { log(`lua_vila: ${n} ${e}`); }
  j.teleport({ x: X, y: 110, z: Z }, { dimension: lua });
  let aldeoes = 0, estanho = 0, baus = 0, velhos = [];
  // 1.64.0: como se o jogo tivesse fechado no meio da obra (e: 3, com aldeões já postos): ela recomeça sem deixar os de antes.
  t.runAfterDelay(35, () => espiar(`world.setDynamicProperty("cl:sitio_lua:teste_vila", '{"e":3,"a":true}')`));
  t.runAfterDelay(38, () => { velhos = [0, 2].map((k) => { try { return lua.spawnEntity("cl:aldeao_lunar", { x: X + 90 + k, y: 100, z: Z + 6 }); } catch (e) { log(`lua_vila: aldeão ${e}`); } }).filter(Boolean); });
  t.runAfterDelay(40, () => j.runCommand("scriptevent cl:teste_vila vila 0 90"));
  let obra, sobraram;
  t.runAfterDelay(630, () => {
    sobraram = velhos.filter((e) => e.isValid).length;
    espiar(`world.getDynamicProperty("cl:sitio_lua:teste_vila")`).then((v) => (obra = v));
  });
  t.runAfterDelay(640, () => {
    aldeoes = lua.getEntities({ type: "cl:aldeao_lunar", location: { x: X + 90, y: 80, z: Z }, maxDistance: 120 }).length;
    for (let x = X + 80; x <= X + 100; x++) for (let z = Z - 10; z <= Z + 10; z++) {
      try {
        const topo = lua.getTopmostBlock({ x, z });
        if (topo?.typeId === "cl:decoracao_estanho" || topo?.typeId === "cl:decoracao_estanho_detalhada") estanho++;
      } catch {}
    }
    log(`lua_vila: vila com ${aldeoes} aldeões e ${estanho} colunas de estanho no centro`);
    j.runCommand("scriptevent cl:teste_vila ruina 1 -70");
  });
  t.runAfterDelay(1060, () => {
    for (let x = X - 70 - 30; x <= X - 70 + 40; x++) for (let z = Z - 30; z <= Z + 40; z++) {
      try {
        const topo = lua.getTopmostBlock({ x, z });
        if (!topo) continue;
        for (let y = topo.y - 12; y <= topo.y; y++) if (lua.getBlock({ x, y, z })?.typeId === "minecraft:chest") baus++;
      } catch {}
    }
    log(`lua_vila: ${baus} baús nas ruínas`);
    // a masmorra fica longe da vila
    j.teleport({ x: X - 400, y: 110, z: Z }, { dimension: lua });
    j.runCommand("scriptevent cl:teste_masmorra 1");
  });
  t.runAfterDelay(1850, () => {
    // girada 1/4 de volta: a sala do chefe fica a oeste e o baú do tesouro olha para leste
    const bx = X - 400 + 6, bz = Z;
    let bau;
    try { bau = lua.getBlock({ x: bx - 41, y: 27, z: bz }); } catch {}
    log(`lua_vila: baú do tesouro=${bau?.typeId} ${bau?.permutation.getState("minecraft:cardinal_direction")}`);
    for (const n of ["t_vila", "t_ruina", "t_masm"]) try { lua.runCommand(`tickingarea remove ${n}`); } catch {}
    log(`lua_vila: obra retomada: ${obra}, aldeões de antes=${velhos.length}, ficaram=${sobraram}`);
    t.assert(velhos.length === 2 && sobraram === 0 && JSON.parse(obra).e === 1, `obra retomada: ${obra}, ficaram ${sobraram} de ${velhos.length} aldeões`);
    t.assert(aldeoes >= 2 && aldeoes <= 10, `${aldeoes} aldeões lunares na vila`);
    t.assert(estanho >= 4, "sem a Decoração de Estanho no centro da vila");
    t.assert(baus >= 1, "ruínas sem baú");
    t.assert(bau?.typeId === "cl:bau_tesouro" && bau.permutation.getState("minecraft:cardinal_direction") === "east", "masmorra girada sem o baú do tesouro no lugar");
    t.succeed();
  });
});

// 1.55.0: a tela da máquina: o texto tem o estado, a energia da rede, a entrada e a saída; o toque não quebra nada.
teste("tela_maquina", 200, (t) => {
  const j = robo(t, { x: 3, y: 2, z: 1 });
  t.setBlockType("cl:pulverizador", { x: 1, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 1, y: 3, z: 1 });
  t.setBlockType("minecraft:chest", { x: 1, y: 1, z: 1 });
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 10 }), { x: 2, y: 2, z: 1 });
  t.getBlock({ x: 1, y: 3, z: 1 }).getComponent("inventory").container.addItem(new ItemStack("minecraft:cobblestone", 8));
  const linhas = [];
  const ouvir = system.afterEvents.scriptEventReceive.subscribe(() => {});
  t.runAfterDelay(10, () => {
    const p = t.worldBlockLocation({ x: 1, y: 2, z: 1 });
    j.runCommand(`scriptevent cl:teste_tela ${p.x} ${p.y} ${p.z}`);
    try { j.interactWithBlock({ x: 1, y: 2, z: 1 }); } catch (e) { linhas.push(`toque: ${e}`); }
  });
  t.runAfterDelay(150, () => {
    system.afterEvents.scriptEventReceive.unsubscribe(ouvir);
    log(`tela_maquina: ${linhas.join(" ")}`);
    t.succeed();
  });
});

// 1.55.0: a Masmorra dos Esqueletos do YUNG's Better Dungeons: posta 40 blocos ao lado e 20 abaixo, com os
// geradores de esqueletos e os baús do mod.
teste("masmorra_yung", 300, (t) => {
  const j = robo(t, { x: 1, y: 2, z: 1 });
  const dim = t.getDimension();
  const p0 = { x: Math.floor(j.location.x), y: Math.floor(j.location.y), z: Math.floor(j.location.z) };
  try { dim.runCommand(`tickingarea add ${p0.x + 18} ${p0.y - 40} ${p0.z - 22} ${p0.x + 62} ${p0.y} ${p0.z + 22} t_yung true`); } catch (e) { log(`masmorra_yung: ${e}`); }
  t.runAfterDelay(20, () => j.runCommand("scriptevent cl:teste_masmorra_yung 0"));
  t.runAfterDelay(260, () => {
    let geradores = 0, baus = 0, tijolos = 0;
    for (let x = p0.x + 22; x <= p0.x + 58; x++) for (let z = p0.z - 18; z <= p0.z + 18; z++) for (let y = p0.y - 36; y <= p0.y - 6; y++) {
      let id;
      try { id = dim.getBlock({ x, y, z })?.typeId; } catch { continue; }
      if (id === "minecraft:mob_spawner") geradores++;
      else if (id === "minecraft:chest" || id === "minecraft:barrel") baus++;
      else if (id === "minecraft:stone_bricks" || id === "minecraft:mossy_stone_bricks" || id === "minecraft:cracked_stone_bricks") tijolos++;
    }
    try { dim.runCommand("tickingarea remove t_yung"); } catch {}
    log(`masmorra_yung: ${geradores} geradores, ${baus} baús, ${tijolos} tijolos`);
    t.assert(geradores >= 2, `só ${geradores} geradores de esqueletos`);
    t.assert(baus >= 2, `só ${baus} baús`);
    t.assert(tijolos >= 500, "sem as paredes de tijolo de pedra");
    t.succeed();
  });
});

// 1.57.0: as máquinas com espaços. O toque de mão vazia põe a entidade com a tela; o minério posto na entrada é
// processado e o pó vai para a saída (com bateria carregada ao lado).
teste("maquina_espacos", 400, (t) => {
  const j = robo(t, { x: 3, y: 2, z: 1 });
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 10 }), { x: 2, y: 2, z: 1 });
  const dim = t.getDimension();
  let c;
  t.runAfterDelay(10, () => {
    // O robô põe a máquina (o toque de mão vazia do robô não dispara evento no servidor de testes).
    const pos = { x: 1, y: 1, z: 1 };
    j.lookAtBlock(pos);
    const pôs = j.useItemOnBlock(new ItemStack("cl:pulverizador", 1), pos, Direction.Up);
    log(`maquina_espacos: pôs=${pôs} bloco=${t.getBlock({ x: 1, y: 2, z: 1 }).typeId}`);
  });
  t.runAfterDelay(30, () => {
    const p = t.worldBlockLocation({ x: 1, y: 2, z: 1 });
    const m = dim.getEntities({ type: "cl:maquina_tela", location: { x: p.x + 0.5, y: p.y, z: p.z + 0.5 }, maxDistance: 1 })[0];
    t.assert(!!m, "a máquina não ganhou os espaços");
    c = m.getComponent("inventory").container;
    c.setItem(0, new ItemStack("minecraft:raw_iron", 4));
  });
  t.runAfterDelay(380, () => {
    const saida = [5, 6, 7, 14, 15, 16, 23, 24, 25].map((s) => c.getItem(s)).filter(Boolean);
    const sobra = c.getItem(0)?.amount ?? 0;
    log(`maquina_espacos: entrada=${sobra} saída=${saida.map((i) => `${i.typeId}x${i.amount}`).join(",")} enfeite=${c.getItem(3)?.typeId}`);
    t.assert(sobra < 4, "a máquina não usou a entrada");
    t.assert(saida.length > 0, "nada na saída");
    t.succeed();
  });
});

// 1.63.0: cenas 5 a 8 do /cl:vitrine (chefes e bichos parados), a mesma altura ao refazer, e o modo foto (0).
teste("vitrine", 4800, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const bichos = () => ["overworld", "cl:lua"].flatMap((d) => world.getDimension(d).getEntities({ tags: ["cl:da_vitrine"] }))
    .map((e) => ({ id: e.typeId.slice(3), x: +e.location.x.toFixed(1), y: +e.location.y.toFixed(1), z: +e.location.z.toFixed(1), r: Math.round(e.getRotation().y), vida: e.getComponent("minecraft:health")?.currentValue, fogo: !!e.getComponent("minecraft:onfire") }));
  const cena = (n) => j.runCommand(`cl:vitrine ${n}`);
  // O jogador simulado não carrega o terreno em volta dele: áreas fixas em cada cena (âncora = onde ele nasceu).
  const ax = Math.floor(j.location.x), az = Math.floor(j.location.z);
  for (const [dim, dx, nome] of [["overworld", -40, "vt5"], ["overworld", -75, "vt6"], ["overworld", 75, "vt8"], ["cl:lua", 40, "vt7"]])
    world.getDimension(dim).runCommand(`tickingarea add ${ax + dx - 16} 0 ${az - 16} ${ax + dx + 16} 0 ${az + 16} ${nome} true`);
  const passos = [[5, 5], [6, 3], [7, 6], [8, 10], [5, 5]];
  const alturas = {};
  let k = 0;
  const proximo = () => {
    if (k >= passos.length) {
      cena(0);
      t.runAfterDelay(80, () => log(`vitrine: foto invisível=${!!j.getEffect("invisibility")}`));
      return t.runAfterDelay(400, () => {
        t.assert(!j.getEffect("invisibility"), "a invisibilidade não saiu");
        t.succeed();
      });
    }
    const [n, esperado] = passos[k++];
    cena(n);
    const t0 = system.currentTick;
    const espera = system.runInterval(() => {
      if (!bichos().length && system.currentTick - t0 < 1300) return;
      system.clearRun(espera);
      t.runAfterDelay(60, conferir);
    }, 10);
    const conferir = () => {
      const b = bichos(), l = j.location, olhos = j.getHeadLocation();
      const cabeca = j.dimension.getBlock(olhos)?.typeId;
      log(`vitrine ${n}: ${system.currentTick - t0} ticks, jogador ${j.dimension.id} ${l.x.toFixed(1)},${l.y.toFixed(1)},${l.z.toFixed(1)} rot ${JSON.stringify(j.getRotation())} cabeça em ${cabeca}`);
      for (const x of b) log(`vitrine ${n}:   ${JSON.stringify(x)}`);
      t.assert(b.length === esperado, `cena ${n}: ${b.length} bichos (esperava ${esperado})`);
      const y = Math.min(...b.map((x) => x.y));
      t.assert(alturas[n] === undefined || alturas[n] === y, `cena ${n} subiu: ${alturas[n]} -> ${y}`);
      alturas[n] = y;
      proximo();
    };
  };
  t.runAfterDelay(20, proximo);
});

// 1.63.3: o creeper das cenas não explode com o jogador encostado nele (na 1.63.2 ele abria uma cratera e matava o vizinho).
teste("vitrine_creeper", 1600, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const dim = world.getDimension("overworld");
  const ax = Math.floor(j.location.x) + 75, az = Math.floor(j.location.z);
  dim.runCommand(`tickingarea add ${ax - 16} 0 ${az - 16} ${ax + 16} 0 ${az + 16} vtc true`);
  t.runAfterDelay(20, () => j.runCommand("cl:vitrine 8"));
  const bichos = () => dim.getEntities({ tags: ["cl:da_vitrine"] });
  const fim = system.runInterval(() => {
    const c = bichos().find((e) => e.typeId === "cl:creeper_bebe");
    if (!c) return;
    system.clearRun(fim);
    j.setGameMode(GameMode.Survival);
    // O jogador simulado não fica de pé onde o terreno não carregou para ele: volta para o lado do creeper a cada tick.
    const p = { x: c.location.x, y: c.location.y, z: c.location.z + 1.5 };
    const perto = system.runInterval(() => j.teleport(p, { dimension: dim, facingLocation: { x: p.x, y: p.y + 1, z: p.z - 1.5 } }), 1);
    t.runAfterDelay(140, () => {
      system.clearRun(perto);
      const ids = bichos().map((e) => e.typeId.slice(3));
      log(`vitrine_creeper: ${ids.length} bichos: ${ids.join(" ")}`);
      t.assert(ids.length === 10, `sobraram ${ids.length} de 10 bichos`);
      t.succeed();
    });
  }, 10);
});

// 1.63.1: na cena 3 do /cl:vitrine a fileira de máquinas fica toda ligada (sem buraco nos cabos).
teste("vitrine3", 2400, (t) => {
  const j = robo(t, { x: 3, y: 1, z: 3 });
  const dim = world.getDimension("overworld");
  const ax = Math.floor(j.location.x) + 40, az = Math.floor(j.location.z);
  dim.runCommand(`tickingarea add ${ax - 16} 0 ${az - 16} ${ax + 16} 0 ${az + 16} vt3 true`);
  t.runAfterDelay(20, () => j.runCommand("cl:vitrine 3"));
  const fim = system.runInterval(() => {
    // A cena põe os geradores nas duas pontas da fileira por último.
    const ponta = dim.isChunkLoaded({ x: ax + 10, y: 0, z: az }) ? dim.getTopmostBlock({ x: ax + 10, z: az }) : undefined;
    if (ponta?.typeId !== "cl:gerador") return;
    const em = (x) => dim.getBlock({ x, y: ponta.y, z: az });
    system.clearRun(fim);
    t.runAfterDelay(20, () => {
      const fila = [], soltos = [];
      for (let x = ax - 10; x <= ax + 10; x++) {
        const b = em(x), cabo = b.typeId === "cl:cabo";
        fila.push(b.typeId.slice(3));
        if (cabo && !(b.permutation.getState("cl:l") && b.permutation.getState("cl:o"))) soltos.push(x - ax);
      }
      log(`vitrine 3: ${fila.join(" ")}; soltos: ${soltos.join(",") || "nenhum"}`);
      t.assert(fila.filter((b) => b === "cabo").length === 10 && !soltos.length, "cabo solto na fileira");
      t.succeed();
    });
  }, 10);
});

// 1.64.0: os 4 filhotes nascem (na 26.30 dois não carregavam), o Esqueleto Errante bebê atira de longe, o Enderman bebê foge da
// flecha, nenhum adulto some na troca e a marca cl:do_addon passa para o filhote.
teste("filhotes", 900, (t) => {
  const dim = world.getDimension("overworld");
  world.setTimeOfDay(18000);
  const j = robo(t, { x: 6, y: 1, z: 6 });
  j.addEffect("resistance", 2000, { amplifier: 4 });
  const em = (p) => t.worldLocation(p);
  const flechas = {};
  const ouvir = world.afterEvents.entitySpawn.subscribe(({ entity }) => {
    if (entity.typeId !== "minecraft:arrow") return;
    system.run(() => {
      const de = entity.isValid ? entity.getComponent("minecraft:projectile")?.owner?.typeId ?? "?" : "?";
      flechas[de] = (flechas[de] ?? 0) + 1;
    });
  });
  const nasceu = {};
  for (const id of ["cl:creeper_bebe", "cl:esqueleto_bebe", "cl:enderman_bebe"]) {
    const e = dim.spawnEntity(id, em({ x: 1.5, y: 2, z: 1.5 }));
    nasceu[id] = e.isValid && e.getComponent("minecraft:scale")?.value;
    e.remove();
  }
  const errante = dim.spawnEntity("cl:esqueleto_errante_bebe", em({ x: 1.5, y: 2, z: 1.5 }));
  nasceu["cl:esqueleto_errante_bebe"] = errante.isValid && errante.getComponent("minecraft:scale")?.value;
  log(`filhotes: escala ${JSON.stringify(nasceu)}`);
  // Neve fofa: o filhote do Esqueleto Errante é imune ao frio, como o adulto; a Múmia, não (prova que o frio machuca).
  const frio = {}, lugar = { "cl:esqueleto_errante_bebe": 1, "cl:mumia": 4 };
  Object.entries(lugar).forEach(([id, x]) => {
    for (const y of [1, 2]) t.setBlockType("minecraft:powder_snow", { x, y, z: 6 });
    const e = dim.spawnEntity(id, em({ x: x + 0.5, y: 1, z: 6.5 }));
    e.addTag("cl:do_addon");
    frio[id] = { e, antes: e.getComponent("minecraft:health").currentValue };
  });
  const tremer = system.runInterval(() => {
    for (const [id, f] of Object.entries(frio)) if (f.e.isValid) f.e.teleport(em({ x: lugar[id] + 0.5, y: 1.1, z: 6.5 }));
  }, 5);
  t.assert(Object.values(nasceu).every((v) => v === 0.5), `escala: ${JSON.stringify(nasceu)}`);
  t.runAfterDelay(300, () => {
    log(`filhotes: flechas ${JSON.stringify(flechas)}`);
    system.clearRun(tremer);
    const vidas = Object.fromEntries(Object.entries(frio).map(([id, f]) => [id, [f.antes, f.e.isValid ? f.e.getComponent("minecraft:health").currentValue : 0]]));
    log(`filhotes: vida na neve fofa ${JSON.stringify(vidas)}`);
    for (const f of Object.values(frio)) if (f.e.isValid) f.e.remove();
    for (const x of Object.values(lugar)) for (const y of [1, 2]) t.setBlockType("minecraft:air", { x, y, z: 6 });
    t.assert(vidas["cl:mumia"][0] > vidas["cl:mumia"][1], "o frio não machucou nem a Múmia: o teste não prova nada");
    t.assert(vidas["cl:esqueleto_errante_bebe"][0] === vidas["cl:esqueleto_errante_bebe"][1], "o filhote sentiu o frio");
    t.assert((flechas["cl:esqueleto_errante_bebe"] ?? 0) > 0, "o Esqueleto Errante bebê não atirou");
    if (errante.isValid) errante.remove();
    // A flecha no Enderman bebê: ele se teletransporta e não leva dano (como o adulto).
    const e = dim.spawnEntity("cl:enderman_bebe", em({ x: 4, y: 2, z: 4 }));
    const p0 = e.location, vida0 = e.getComponent("minecraft:health").currentValue;
    const f = dim.spawnEntity("minecraft:arrow", { x: p0.x, y: p0.y + 0.7, z: p0.z - 2 });
    f.getComponent("minecraft:projectile").shoot({ x: 0, y: 0, z: 1.5 });
    t.runAfterDelay(20, () => {
      const p1 = e.isValid ? e.location : p0, andou = Math.hypot(p1.x - p0.x, p1.z - p0.z);
      const vida1 = e.isValid ? e.getComponent("minecraft:health").currentValue : 0;
      log(`filhotes: enderman andou ${andou.toFixed(1)} blocos, vida ${vida0} -> ${vida1}`);
      t.assert(andou > 2 && vida1 === vida0, "o Enderman bebê não fugiu da flecha");
      e.remove();
      // 30 Creepers com a marca: todos continuam (adulto ou filhote) e todos com a marca.
      const nascidos = [];
      for (let i = 0; i < 30; i++) {
        const c = dim.spawnEntity("minecraft:creeper", em({ x: 1.5 + (i % 5), y: 2, z: 1.5 }));
        c.addTag("cl:do_addon");
        c.addTag("cl:teste_filhote");
        nascidos.push(c);
      }
      t.runAfterDelay(10, () => {
        const todos = [...dim.getEntities({ tags: ["cl:teste_filhote"] })];
        const bebes = todos.filter((c) => c.typeId === "cl:creeper_bebe").length, marca = todos.filter((c) => c.hasTag("cl:do_addon")).length;
        log(`filhotes: ${todos.length} de 30 creepers, ${bebes} filhotes, ${marca} com a marca`);
        for (const c of todos) c.remove();
        world.afterEvents.entitySpawn.unsubscribe(ouvir);
        t.assert(todos.length === 30 && marca === 30, "adulto sumiu ou filhote sem a marca");
        t.assert(bebes > 0, "nenhum filhote em 30");
        t.succeed();
      });
    });
  });
});

// 1.64.0: os capítulos dos mods abrem (até a 1.63.3, 37 dos 49 citavam um capítulo em "requer" e nunca abriam). A faca na mão só
// vale depois da Bancada, que abre o capítulo do Farmer's Delight.
teste("missoes", 900, (t) => {
  const j = robo(t, { x: 1.5, y: 1, z: 1.5 });
  const inv = j.getComponent("minecraft:inventory").container;
  for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) t.setBlockType("minecraft:dirt", { x, y: 1, z });
  const por = (id, pos) => {
    const it = new ItemStack(id, 1);
    j.giveItem(it, true);
    return j.useItemOnBlock(it, pos, Direction.Up, { x: 0.5, y: 1, z: 0.5 });
  };
  const sementes = () => quantos(j, "cl:semente_repolho");
  t.runAfterDelay(20, () => inv.setItem(8, new ItemStack("cl:faca_silex", 1)));
  t.runAfterDelay(120, () => {
    log(`missoes: antes da Bancada, sementes=${sementes()}`);
    t.assert(sementes() === 0, "o capítulo abriu antes da hora");
    log(`missoes: muda plantada ${por("minecraft:oak_sapling", { x: 4, y: 1, z: 4 })} ${t.getBlock({ x: 4, y: 2, z: 4 }).typeId}`);
    j.setGameMode(GameMode.Creative);
  });
  for (let k = 0; k < 4; k++) {
    t.runAfterDelay(140 + k * 20, () => t.setBlockType("minecraft:oak_log", { x: 3, y: 2, z: 1 }));
    t.runAfterDelay(145 + k * 20, () => j.breakBlock({ x: 3, y: 2, z: 1 }, Direction.West));
  }
  t.runAfterDelay(240, () => {
    log(`missoes: sementes de trigo da Lenha=${quantos(j, "minecraft:wheat_seeds")}`);
    j.setGameMode(GameMode.Survival);
    log(`missoes: bancada ${por("minecraft:crafting_table", { x: 6, y: 1, z: 2 })} ${t.getBlock({ x: 6, y: 2, z: 2 }).typeId}`);
  });
  t.runAfterDelay(340, () => {
    log(`missoes: depois da Bancada, sementes=${sementes()}`);
    t.assert(sementes() === 4, "o capítulo do Farmer's Delight não abriu (ou deu a recompensa mais de uma vez)");
  });
  t.runAfterDelay(500, () => {
    log(`missoes: mais 8 s com a faca, sementes=${sementes()}`);
    t.assert(sementes() === 4, "a recompensa veio de novo");
    t.succeed();
  });
});

// 1.64.0: a peneira com malha. 25 peneiras em grupo (um toque anda todas): a terra dá pedrinha, o Cascalho do Nether e a Pedra do End
// entram, e quebrar a peneira devolve a malha. A Peneira Automática não gasta energia sem nada para peneirar.
teste("peneira_malhas", 1100, (t) => {
  const j = robo(t, { x: 6.5, y: 2, z: 6.5 });
  const dim = t.getDimension();
  const lugares = [];
  for (let x = 1; x <= 5; x++) for (let z = 1; z <= 5; z++) lugares.push({ x, y: 2, z });
  const meio = { x: 3, y: 2, z: 3 };
  const toca = (p) => { j.lookAtBlock(p); j.interactWithBlock(p, Direction.Up); };
  const carregar = (carga) => lugares.forEach((p) => t.setBlockPermutation(BlockPermutation.resolve("cl:peneira", { "cl:carga": carga, "cl:progresso": 0 }), p));
  const recolher = () => {
    const r = {};
    for (const e of dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 3.5, y: 3, z: 3.5 }), maxDistance: 12 })) {
      const it = e.getComponent("item").itemStack;
      r[it.typeId] = (r[it.typeId] ?? 0) + it.amount;
      e.remove();
    }
    return r;
  };
  carregar(0);
  lugares.forEach((p, k) => t.runAfterDelay(5 + k * 5, () => { j.setItem(new ItemStack("cl:malha_ferro", 1), 0, true); toca(p); }));
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 10 }), { x: 7, y: 2, z: 2 });
  t.setBlockType("cl:peneira_automatica", { x: 7, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 7, y: 3, z: 1 });
  t.getBlock({ x: 7, y: 3, z: 1 }).getComponent("inventory").container.setItem(0, new ItemStack("minecraft:stick", 1));
  // 1 terra, 2 cascalho, 3 areia, 4 poeira, 5 cascalho do Nether (4 vezes, pelo cobalto raro), 6 pedra do End.
  const achou = {}, sobrou = [];
  [1, 2, 3, 4, 5, 5, 5, 5, 6].forEach((carga, k) => {
    const inicio = 140 + k * 80;
    t.runAfterDelay(inicio, () => { recolher(); carregar(carga); j.getComponent("inventory").container.setItem(0, undefined); });
    for (let n = 0; n < 15; n++) t.runAfterDelay(inicio + 4 + n * 5, () => toca(meio));
    t.runAfterDelay(inicio + 78, () => {
      for (const [id, n] of Object.entries(recolher())) (achou[carga] ??= {})[id] = (achou[carga][id] ?? 0) + n;
      sobrou.push(lugares.filter((p) => t.getBlock(p).permutation.getState("cl:carga") !== 0).length); // a Pedra do End quase nunca dá algo
    });
  });
  t.runAfterDelay(880, () => {
    for (const [c, r] of Object.entries(achou)) log(`peneira_malhas: carga ${c} ${JSON.stringify(r)}`);
    const carga = t.getBlock({ x: 7, y: 2, z: 2 }).permutation.getState("cl:carga");
    log(`peneira_malhas: bateria da automática=${carga}`);
    j.setGameMode(GameMode.Creative);
    j.breakBlock({ x: 1, y: 2, z: 1 }, Direction.Up);
    t.runAfterDelay(20, () => {
      const chao = recolher();
      log(`peneira_malhas: quebrada ${t.getBlock({ x: 1, y: 2, z: 1 }).typeId} soltou ${JSON.stringify(chao)}`);
      t.assert((achou[1]?.["cl:pedrinha"] ?? 0) > 0, "a terra com malha não deu pedrinha");
      for (const c of [2, 3, 4, 5]) t.assert(Object.keys(achou[c] ?? {}).length > 0, `a carga ${c} não deu nada`);
      t.assert(sobrou.every((n) => n === 0), `peneiras que não terminaram: ${JSON.stringify(sobrou)}`);
      t.assert((achou[5]?.["cl:cobalto_bruto"] ?? 0) > 0, "o Cascalho do Nether não deu cobalto");
      t.assert(chao["cl:malha_ferro"] === 1, "a malha não voltou");
      t.assert(carga === 10, "a Peneira Automática gastou energia à toa");
      t.succeed();
    });
  });
});

// 1.64.0: o que o jogo põe por features no mundo infinito e não existia no mapa pronto: as 20 ilhas e os 4 geodos de slime, e a sala funda com
// a Orquídea Vermelha, a Caixa de Monstros e o gerador de Esqueletos Wither. Longe do robô, onde o relevo ainda não mexeu.
teste("natural", 1300, (t) => {
  const j = robo(t, { x: 1, y: 2, z: 1 });
  j.setGameMode(GameMode.Creative);
  const dim = t.getDimension();
  const p0 = { x: Math.floor(j.location.x), z: Math.floor(j.location.z) };
  const cx = Math.floor(p0.x / 16) + 30, cz = Math.floor(p0.z / 16) + 30;
  const cantos = (x, z, l) => ({ from: { x: x * 16, y: -64, z: z * 16 }, to: { x: (x + l) * 16 - 1, y: 200, z: (z + l) * 16 - 1 } });
  const contar = (x, z, l, y1, y2, serve) => {
    const r = {};
    for (let bx = x * 16; bx < (x + l) * 16; bx++) for (let bz = z * 16; bz < (z + l) * 16; bz++) for (let y = y1; y <= y2; y++) {
      const id = dim.getBlock({ x: bx, y, z: bz })?.typeId;
      if (id && serve.test(id)) r[id] = (r[id] ?? 0) + 1;
    }
    return r;
  };
  const mandar = (m) => j.runCommand(`scriptevent cl:teste_natural ${m}`);
  const ruins = [];
  world.tickingAreaManager.createTickingArea("t_natural", { dimension: dim, ...cantos(cx, cz, 10) }).then(() => {
    log("natural: área pronta");
    const TIPOS = ["ceu", "terra", "sangue", "ender"];
    // Uma ilha a cada 20 ticks, em quadrados de 2×2 chunks.
    for (let n = 0; n < 20; n++) {
      const x = cx + (n % 5) * 2, z = cz + Math.floor(n / 5) * 2;
      t.runAfterDelay(5 + n * 20, () => mandar(`ilha ${n} ${x} ${z}`));
      t.runAfterDelay(15 + n * 20, () => {
        const y = [100, 76, 76, 100][Math.floor(n / 5)];
        const r = contar(x, z, 2, y, y + 24, /^cl:/), total = Object.values(r).reduce((a, b) => a + b, 0);
        if (n % 5 === 0) log(`natural: ilha ${TIPOS[Math.floor(n / 5)]} ${JSON.stringify(r)}`);
        if (total < 50) ruins.push(`ilha ${n}: ${total} blocos`);
      });
    }
    ["terra", "ceu", "icor", "ender"].forEach((tipo, n) => {
      const x = cx + n * 2, z = cz + 8;
      t.runAfterDelay(420 + n * 20, () => mandar(`geodo ${n} ${x} ${z}`));
      t.runAfterDelay(430 + n * 20, () => {
        const r = contar(x, z, 1, 30, 60, /cristal|calcite|clay|mossy|netherrack|end_stone/);
        log(`natural: geodo ${tipo} ${JSON.stringify(r)}`);
        if (!(r[`cl:bloco_cristal_slime_${tipo}`] > 20) || !(r[`cl:cristal_slime_brotando_${tipo}`] > 0) || !(r["minecraft:calcite"] > 50)) ruins.push(`geodo ${tipo}`);
      });
    });
    // A sala funda: y -45 a -25.
    const mx = cx + 8, mz = cz + 8;
    let sala;
    t.runAfterDelay(500, () => mandar(`masmorra 0 ${mx} ${mz}`));
    t.runAfterDelay(540, () => {
      sala = contar(mx, mz, 1, -48, -18, /spawner|chest|caixa_monstros|orquidea|redstone_ore/);
      log(`natural: sala funda ${JSON.stringify(sala)}`);
      let y = -48;
      while (y < -18 && dim.getBlock({ x: mx * 16 + 7, y, z: mz * 16 + 7 })?.typeId !== "minecraft:mob_spawner") y++;
      dim.setBlockType({ x: mx * 16 + 9, y, z: mz * 16 + 9 }, "minecraft:air");
      world.structureManager.place("cl:spawner_minecraft_wither_skeleton", dim, { x: mx * 16 + 7, y, z: mz * 16 + 7 });
      j.teleport({ x: mx * 16 + 9.5, y, z: mz * 16 + 9.5 });
    });
    t.runAfterDelay(1150, () => {
      const wither = dim.getEntities({ type: "minecraft:wither_skeleton", location: { x: mx * 16 + 7, y: -35, z: mz * 16 + 7 }, maxDistance: 40 }).length;
      const depois = contar(mx, mz, 1, -48, -18, /caixa_monstros|orquidea|redstone_ore/);
      log(`natural: esqueletos wither=${wither}, sala 30 s depois ${JSON.stringify(depois)}, ruins=${JSON.stringify(ruins)}`);
      world.tickingAreaManager.removeTickingArea("t_natural");
      t.assert(!ruins.length, `faltou: ${ruins.join(", ")}`);
      t.assert(sala["cl:orquidea_planta"] === 1 && sala["cl:caixa_monstros"] === 1 && sala["minecraft:chest"] === 2 && sala["minecraft:mob_spawner"] === 2, `sala funda: ${JSON.stringify(sala)}`);
      t.assert(depois["cl:orquidea_planta"] === 1, "a Orquídea não se segurou");
      t.assert(wither > 0, "o gerador não fez nenhum Esqueleto Wither");
      t.succeed();
    });
  }).catch((e) => t.fail(`${e}`));
});

// 1.64.0: o relevo do mapa pronto, com o avião longe: 100 chunks em volta da Masmorra dos Esqueletos mais perto. Tudo tem de ficar marcado,
// com os veios de jaspe, xisto e corindo, e a masmorra tem de aparecer sozinha (a missão dela era impossível ali).
teste("relevo_plano", 1700, (t) => {
  const j = robo(t, { x: 1, y: 2, z: 1 });
  j.setGameMode(GameMode.Creative);
  const dim = t.getDimension();
  let m;
  t.runAfterDelay(100, () => {
    j.runCommand("scriptevent cl:teste_masmorra_yung perto");
    t.runAfterDelay(5, () => {
      m = { x: Math.floor(j.location.x), z: Math.floor(j.location.z) };
      const cx = Math.floor(m.x / 16) - 5, cz = Math.floor(m.z / 16) - 5;
      log(`relevo_plano: masmorra em ${JSON.stringify(m)}`);
      world.tickingAreaManager.createTickingArea("t_relevo", { dimension: dim, from: { x: cx * 16, y: -64, z: cz * 16 }, to: { x: cx * 16 + 159, y: 100, z: cz * 16 + 159 } }).catch((e) => t.fail(`${e}`));
    });
  });
  const segura = system.runInterval(() => { try { if (m && j.isValid) j.teleport({ x: m.x + 0.5, y: 75, z: m.z + 0.5 }); } catch { /* o teste acabou */ } }, 10);
  const r = {};
  let marcados = 0;
  // Um chunk por tick, para não travar o servidor.
  for (let k = 0; k < 100; k++) t.runAfterDelay(1500 + k, () => {
    const x0 = (Math.floor(m.x / 16) - 5 + (k % 10)) * 16, z0 = (Math.floor(m.z / 16) - 5 + Math.floor(k / 10)) * 16;
    if (dim.getBlock({ x: x0, y: -63, z: z0 })?.typeId === "minecraft:reinforced_deepslate") marcados++;
    for (let x = x0; x < x0 + 16; x++) for (let z = z0; z < z0 + 16; z++) for (let y = -62; y <= 60; y++) {
      const id = dim.getBlock({ x, y, z })?.typeId;
      if (id && /^cl:|spawner|chest|stone_bricks/.test(id)) r[id] = (r[id] ?? 0) + 1;
    }
  });
  t.runAfterDelay(1610, () => {
    system.clearRun(segura);
    world.tickingAreaManager.removeTickingArea("t_relevo");
    log(`relevo_plano: ${marcados} de 100 chunks prontos ${JSON.stringify(r)}`);
    t.assert(marcados === 100, `só ${marcados} chunks prontos`);
    t.assert((r["cl:jaspe"] ?? 0) > 500 && (r["cl:xisto"] ?? 0) > 500, "faltam os veios de jaspe ou de xisto");
    t.assert(Object.keys(r).some((id) => id.startsWith("cl:corindo_")), "nenhum corindo em 100 chunks");
    t.assert((r["minecraft:mob_spawner"] ?? 0) >= 2 && (r["minecraft:stone_bricks"] ?? 0) + (r["minecraft:mossy_stone_bricks"] ?? 0) > 300, "a masmorra não apareceu");
    t.succeed();
  });
});

// 1.64.0: na Mesa de Fundição, osso + veneno = Osso Venenoso; e a mesa não aceita mais uma ferramenta (voltava nova e sem encantos).
teste("mesa_fundicao", 400, (t) => {
  const j = robo(t, { x: 3.5, y: 1, z: 2.5 });
  const inv = j.getComponent("inventory").container;
  t.setBlockType("cl:aquecedor", { x: 1, y: 1, z: 1 });
  t.setBlockType("cl:fusor", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:torneira", { x: 2, y: 2, z: 1 });
  t.setBlockType("cl:mesa_fundicao", { x: 2, y: 1, z: 1 });
  const mesa = { x: 2, y: 1, z: 1 }, torneira = { x: 2, y: 2, z: 1 };
  const tocar = (item, pos) => {
    if (item) inv.setItem(0, item);
    j.selectedSlotIndex = item ? 0 : 8;
    j.lookAtBlock(pos);
    j.interactWithBlock(pos, Direction.Up);
  };
  const picareta = new ItemStack("minecraft:diamond_pickaxe", 1);
  picareta.getComponent("durability").damage = 500;
  t.runAfterDelay(5, () => tocar(picareta, mesa));
  let naMao;
  t.runAfterDelay(12, () => { naMao = inv.getItem(0)?.typeId; inv.setItem(0, undefined); });
  t.runAfterDelay(15, () => tocar(new ItemStack("minecraft:coal_block", 1), { x: 1, y: 1, z: 1 }));
  t.runAfterDelay(20, () => tocar(new ItemStack("minecraft:spider_eye", 1), { x: 1, y: 2, z: 1 }));
  t.runAfterDelay(25, () => tocar(new ItemStack("minecraft:bone", 1), mesa));
  t.runAfterDelay(200, () => tocar(undefined, torneira));
  t.runAfterDelay(230, () => tocar(undefined, mesa));
  t.runAfterDelay(250, () => {
    log(`mesa_fundicao: na mão depois do toque=${naMao} osso venenoso=${quantos(j, "cl:osso_venenoso")} osso=${quantos(j, "minecraft:bone")}`);
    t.assert(naMao === "minecraft:diamond_pickaxe", "a mesa engoliu a picareta");
    t.assert(quantos(j, "cl:osso_venenoso") === 1, "não saiu o Osso Venenoso");
    t.succeed();
  });
});

// 1.64.0: o Moinho SAG com a esfera. Pedra Luminosa (4 pós) nunca rende mais de 4, e carvão rende 1 pó (os dois davam volta sem fim).
teste("moinho", 1500, (t) => {
  t.getDimension();
  const por = (x, itens) => {
    t.setBlockType("cl:moinho_sag", { x, y: 2, z: 2 });
    t.setBlockType("minecraft:barrel", { x, y: 1, z: 2 });
    t.setBlockType("minecraft:barrel", { x, y: 3, z: 2 });
    t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }), { x, y: 2, z: 3 });
    const c = t.getBlock({ x, y: 3, z: 2 }).getComponent("inventory").container;
    itens.forEach(([id, n], k) => c.setItem(k, new ItemStack(id, n)));
  };
  const saiu = (x) => {
    const c = t.getBlock({ x, y: 1, z: 2 }).getComponent("inventory").container, r = {};
    for (let s = 0; s < c.size; s++) if (c.getItem(s)) r[c.getItem(s).typeId] = (r[c.getItem(s).typeId] ?? 0) + c.getItem(s).amount;
    return r;
  };
  por(1, [["minecraft:glowstone", 8], ["cl:esfera_liga_vibrante", 1]]);
  por(4, [["minecraft:coal", 8], ["cl:esfera_liga_vibrante", 1]]);
  t.runAfterDelay(1400, () => {
    const a = saiu(1), b = saiu(4);
    log(`moinho: 8 pedras luminosas=${JSON.stringify(a)}, 8 carvões=${JSON.stringify(b)}`);
    t.assert((a["minecraft:glowstone_dust"] ?? 0) >= 24 && a["minecraft:glowstone_dust"] <= 32, "a pedra luminosa rendeu fora de 3 a 4 pós");
    t.assert(b["cl:po_carvao"] === 8 && Object.keys(b).length === 1, "o carvão rendeu mais (ou menos) de 1 pó");
    t.succeed();
  });
});

// ---------- 1.64.0: o que está guardado volta igual ----------
// Itens com algo que o JSON não descreve: bolsa com 7 diamantes, poção de resistência ao fogo, cama vermelha, 9 estandartes
// e 5 flechas com efeito. `porEspeciais` põe nos espaços 9 a 13; `faltaDosEspeciais` diz o que o jogador não tem igual.
const ESPECIAIS = [["bed", 1, 14], ["banner", 9, 4], ["arrow", 5, 13]];
function porEspeciais(j) {
  const inv = j.getComponent("minecraft:inventory").container;
  const bolsa = new ItemStack("minecraft:bundle", 1);
  bolsa.getComponent("minecraft:inventory").container.addItem(new ItemStack("minecraft:diamond", 7));
  inv.setItem(9, bolsa);
  j.runCommand("replaceitem entity @s slot.inventory 1 potion 1 12");
  ESPECIAIS.forEach(([id, n, d], k) => j.runCommand(`replaceitem entity @s slot.inventory ${k + 2} ${id} ${n} ${d}`));
}
function faltaDosEspeciais(j) {
  const inv = j.getComponent("minecraft:inventory").container, falta = [];
  let bolsa = false, pocao = false;
  for (let k = 0; k < inv.size; k++) {
    const i = inv.getItem(k); // guardado numa variável: ler a bolsa numa expressão só derruba o jogo
    if (i?.typeId === "minecraft:bundle") {
      const dentro = i.getComponent("minecraft:inventory").container.getItem(0);
      bolsa ||= dentro?.typeId === "minecraft:diamond" && dentro.amount === 7;
    }
    if (i?.typeId === "minecraft:potion") {
      const c = i.getComponent("minecraft:potion");
      pocao ||= c.potionEffectType.id === "minecraft:fire_resistance";
    }
  }
  if (!bolsa) falta.push("bolsa com 7 diamantes");
  if (!pocao) falta.push("poção de resistência ao fogo");
  for (const [id, n, d] of ESPECIAIS) {
    let ok = 0;
    try { ok = j.runCommand(`testfor @s[hasitem={item=${id},data=${d},quantity=${n}}]`).successCount; } catch { /* não tem */ }
    if (!ok) falta.push(`${id}:${d}×${n}`);
  }
  return falta;
}
/** Pega do chão, em volta do jogador, o que caiu. */
function catar(j, raio = 5) {
  const inv = j.getComponent("minecraft:inventory").container;
  for (const e of j.dimension.getEntities({ type: "minecraft:item", location: j.location, maxDistance: raio })) {
    const i = e.getComponent("minecraft:item")?.itemStack;
    if (i && !inv.addItem(i)) e.remove();
  }
}

// Prateleira (móvel), Túmulo e Cesto.
teste("guardar_igual", 400, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container, r = {};
  const P = { x: 3, y: 2, z: 1 }, P2 = { x: 5, y: 2, z: 1 }, C = { x: 1, y: 2, z: 5 };
  t.setBlockType("cl:prateleira", P);
  t.setBlockType("cl:prateleira", P2);
  t.setBlockType("cl:cesto", C);
  const tocar = (b, slot) => { j.selectedSlotIndex = 0; if (slot !== undefined) inv.moveItem(slot, 0, inv); j.lookAtBlock(b); j.interactWithBlock(b, Direction.South); };
  t.runAfterDelay(10, () => porEspeciais(j));
  [9, 10, 11, 12].forEach((s, k) => t.runAfterDelay(16 + k * 8, () => tocar(P, s)));
  t.runAfterDelay(48, () => tocar(P2, 13));
  t.runAfterDelay(56, () => (r.naPrateleira = faltaDosEspeciais(j).length));
  [0, 1, 2, 3].forEach((k) => t.runAfterDelay(60 + k * 8, () => { if (inv.getItem(0)) inv.moveItem(0, 20 + k, inv); tocar(P); }));
  t.runAfterDelay(92, () => { if (inv.getItem(0)) inv.moveItem(0, 24, inv); tocar(P2); });
  t.runAfterDelay(104, () => {
    r.movel = faltaDosEspeciais(j);
    r.onde = { x: Math.floor(j.location.x), y: Math.floor(j.location.y), z: Math.floor(j.location.z) };
    j.kill();
  });
  t.runAfterDelay(130, () => {
    const b = j.dimension.getBlock(r.onde);
    r.tumulo = b?.typeId;
    r.chao = t.getDimension().getEntities({ type: "minecraft:item", location: r.onde, maxDistance: 5 }).length;
    j.respawn();
  });
  t.runAfterDelay(160, () => {
    const o = t.worldBlockLocation({ x: 0, y: 0, z: 0 }), p = { x: r.onde.x - o.x, y: r.onde.y - o.y, z: r.onde.z - o.z };
    r.vazio = inv.emptySlotsCount === inv.size;
    j.teleport(t.worldLocation({ x: p.x + 0.5, y: p.y, z: p.z + 2.5 }));
    j.lookAtBlock(p);
    j.interactWithBlock(p, Direction.South);
  });
  t.runAfterDelay(180, () => {
    catar(j);
    r.doTumulo = faltaDosEspeciais(j);
    // Cesto: tudo jogado em cima dele.
    for (let k = 0; k < inv.size; k++) {
      const i = inv.getItem(k);
      if (!i) continue;
      t.spawnItem(i, { x: C.x + 0.5, y: C.y + 1.2, z: C.z + 0.5 });
      inv.setItem(k, undefined);
    }
  });
  t.runAfterDelay(260, () => {
    r.noCesto = t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation({ x: C.x + 0.5, y: C.y + 1, z: C.z + 0.5 }), maxDistance: 2 }).length;
    j.teleport(t.worldLocation({ x: 2.5, y: 2, z: 5.5 }));
    j.lookAtBlock(C);
    r.quebrou = j.breakBlock(C, Direction.East);
  });
  t.runAfterDelay(380, () => {
    catar(j);
    r.doCesto = faltaDosEspeciais(j);
    log(`guardar_igual: ${JSON.stringify(r)}`);
    t.assert(r.naPrateleira === 5, "a prateleira não guardou os cinco itens");
    t.assert(!r.movel.length, `a prateleira devolveu diferente: ${r.movel}`);
    t.assert(r.tumulo === "cl:tumulo" && r.chao === 0 && r.vazio, "o Túmulo não guardou tudo");
    t.assert(!r.doTumulo.length, `o Túmulo devolveu diferente: ${r.doTumulo}`);
    t.assert(r.noCesto === 0, "o Cesto não guardou tudo");
    t.assert(!r.doCesto.length, `o Cesto devolveu diferente: ${r.doCesto}`);
    t.succeed();
  });
});

// Mochila e baú grande: os itens especiais e 26 espadas com texto grande (o conteúdo passa de 32.767 letras) trocam de
// página, viram item e voltam. Antes, passar do limite de texto apagava a página.
const ESPADA = "minecraft:netherite_sword";
function encherDeEspadas(c, de, ate) {
  for (let k = de; k < ate; k++) {
    const e = new ItemStack(ESPADA, 1);
    e.nameTag = `Espada ${k} ${"x".repeat(200)}`;
    e.setLore(Array.from({ length: 20 }, (_, n) => `linha ${n} ${"y".repeat(35)}`));
    e.getComponent("minecraft:enchantable").addEnchantment({ type: EnchantmentTypes.get("sharpness"), level: 5 });
    c.setItem(k, e);
  }
}
const espadasInteiras = (c) => {
  let n = 0;
  for (let k = 0; k < c.size; k++) {
    const e = c.getItem(k);
    if (e?.typeId === ESPADA && e.nameTag?.startsWith("Espada ") && e.getLore().length === 20 && e.getComponent("minecraft:enchantable").getEnchantment("sharpness")?.level === 5) n++;
  }
  return n;
};
teste("guardar_grande", 300, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), r = {};
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`guardar_grande: ${c} -> ${e}`); } };
  const noChao = (tipo) => dim.getEntities({ type: tipo, location: j.location, maxDistance: 5, closest: 1 })[0];
  const caixa = (tipo) => noChao(tipo)?.getComponent("minecraft:inventory").container;
  const encher = (c) => { porEspeciais(j); for (let k = 0; k < 5; k++) inv.moveItem(9 + k, k, c); encherDeEspadas(c, 5, 27); };
  const conferir = (c, nome) => {
    if (!c) return void (r[nome] = "sumiu");
    const inteiras = espadasInteiras(c);
    for (let k = 0; k < 5; k++) c.moveItem(k, 9 + k, inv);
    r[nome] = [inteiras, faltaDosEspeciais(j)];
    for (let k = 0; k < 5; k++) inv.moveItem(9 + k, k, c);
  };
  // Mochila de netherita (120 espaços): duas páginas cheias.
  t.runAfterDelay(10, () => {
    inv.setItem(0, new ItemStack("cl:mochila_netherite", 1));
    j.selectedSlotIndex = 0;
    j.isSneaking = true;
    j.useItemInSlot(0);
  });
  t.runAfterDelay(20, () => { encher(caixa("cl:mochila")); cmd("scriptevent cl:teste_mochila_tocar"); });
  t.runAfterDelay(26, () => { r.mochilaPagina2 = caixa("cl:mochila")?.emptySlotsCount; encherDeEspadas(caixa("cl:mochila"), 0, 27); });
  for (let k = 0; k < 4; k++) t.runAfterDelay(30 + k * 4, () => cmd("scriptevent cl:teste_mochila_tocar"));
  t.runAfterDelay(50, () => { conferir(caixa("cl:mochila"), "mochilaTroca"); });
  t.runAfterDelay(54, () => { j.isSneaking = false; j.attackEntity(noChao("cl:mochila")); });
  t.runAfterDelay(70, () => {
    // O Diário de Bordo ocupou o espaço 0 enquanto a mochila estava no chão.
    for (let k = 1; k < inv.size; k++) if (inv.getItem(k)?.typeId === "cl:mochila_netherite") inv.swapItems(k, 0, inv);
    r.mochilaLore = inv.getItem(0)?.getLore().join("|");
    j.isSneaking = true;
    j.useItemInSlot(0);
  });
  t.runAfterDelay(80, () => { conferir(caixa("cl:mochila"), "mochilaVolta"); cmd("scriptevent cl:teste_mochila_tocar"); });
  t.runAfterDelay(86, () => {
    r.mochilaPag2 = espadasInteiras(caixa("cl:mochila") ?? inv);
    noChao("cl:mochila")?.remove();
    j.isSneaking = false;
    // Baú de Diamante (108 espaços).
    inv.setItem(0, new ItemStack("cl:bau_diamante", 1));
    j.lookAtBlock({ x: 3, y: 1, z: 5 });
    r.bau = j.useItemInSlotOnBlock(0, { x: 3, y: 1, z: 5 }, Direction.Up);
  });
  t.runAfterDelay(96, () => { encher(caixa("cl:bau_grande")); cmd("scriptevent cl:teste_bau pagina"); });
  t.runAfterDelay(102, () => { encherDeEspadas(caixa("cl:bau_grande"), 0, 27); });
  for (let k = 0; k < 3; k++) t.runAfterDelay(106 + k * 4, () => cmd("scriptevent cl:teste_bau pagina"));
  t.runAfterDelay(122, () => { conferir(caixa("cl:bau_grande"), "bauTroca"); });
  t.runAfterDelay(126, () => cmd("scriptevent cl:teste_bau recolher"));
  t.runAfterDelay(132, () => {
    r.bauLore = inv.getItem(0)?.getLore()[0];
    j.lookAtBlock({ x: 3, y: 1, z: 5 });
    j.useItemInSlotOnBlock(0, { x: 3, y: 1, z: 5 }, Direction.Up);
  });
  t.runAfterDelay(142, () => { conferir(caixa("cl:bau_grande"), "bauVolta"); cmd("scriptevent cl:teste_bau pagina"); });
  t.runAfterDelay(148, () => {
    r.bauPag2 = espadasInteiras(caixa("cl:bau_grande") ?? inv);
    log(`guardar_grande: ${JSON.stringify(r)}`);
    noChao("cl:bau_grande")?.remove();
    const certo = JSON.stringify([22, []]);
    for (const k of ["mochilaTroca", "mochilaVolta", "bauTroca", "bauVolta"]) t.assert(JSON.stringify(r[k]) === certo, `${k}: ${JSON.stringify(r[k])}`);
    t.assert(r.mochilaPagina2 === 27, "a página 2 da mochila não abriu vazia");
    t.assert(r.mochilaPag2 === 27 && r.bauPag2 === 27, "a página 2 não voltou com as 27 espadas");
    t.succeed();
  });
});

// Sync: o corpo de agora fica no armazém com tudo e volta igual. Vinculada à Alma: a ferramenta sai do chão e volta ao renascer.
teste("guardar_corpo", 300, (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container, eq = j.getComponent("minecraft:equippable"), r = {};
  const cmd = (c) => { try { j.runCommand(c); } catch (e) { log(`guardar_corpo: ${c} -> ${e}`); } };
  const A = t.worldBlockLocation({ x: 1, y: 2, z: 1 }), B = t.worldBlockLocation({ x: 6, y: 2, z: 6 });
  t.setBlockType("cl:armazem_corpos", { x: 1, y: 2, z: 1 });
  t.setBlockType("cl:armazem_corpos", { x: 6, y: 2, z: 6 });
  t.runAfterDelay(10, () => {
    porEspeciais(j);
    eq.setEquipment(EquipmentSlot.Head, new ItemStack("minecraft:diamond_helmet", 1));
    eq.setEquipment(EquipmentSlot.Offhand, new ItemStack("minecraft:shield", 1));
    cmd(`scriptevent cl:teste_corpo novo ${A.x} ${A.y} ${A.z}`);
    cmd(`scriptevent cl:teste_corpo trocar ${B.x} ${B.y} ${B.z}`);
  });
  t.runAfterDelay(20, () => {
    r.vazio = inv.emptySlotsCount === inv.size && !eq.getEquipment(EquipmentSlot.Head) && !eq.getEquipment(EquipmentSlot.Offhand);
    r.foi = Math.hypot(j.location.x - A.x - 0.5, j.location.z - A.z - 0.5) < 2;
    cmd(`scriptevent cl:teste_corpo trocar ${A.x} ${A.y} ${A.z}`);
  });
  t.runAfterDelay(30, () => {
    r.falta = faltaDosEspeciais(j);
    r.vestido = [eq.getEquipment(EquipmentSlot.Head)?.typeId, eq.getEquipment(EquipmentSlot.Offhand)?.typeId].join();
    // Tira os corpos: quebra os armazéns (o corpo que sobrou está vazio) e prepara a ferramenta.
    inv.clearAll();
    for (const s of [EquipmentSlot.Head, EquipmentSlot.Offhand]) eq.setEquipment(s, undefined);
    j.teleport(t.worldLocation({ x: 2.5, y: 2, z: 1.5 }));
    j.lookAtBlock({ x: 1, y: 2, z: 1 });
    r.quebrou = j.breakBlock({ x: 1, y: 2, z: 1 }, Direction.East);
  });
  t.runAfterDelay(170, () => {
    r.armazem = t.getBlock({ x: 1, y: 2, z: 1 }).typeId;
    inv.clearAll();
    inv.setItem(0, new ItemStack("cl:picareta_ferro", 1));
    inv.setItem(20, new ItemStack("minecraft:echo_shard", 1)); // o que a Vinculada à Alma pede
    j.selectedSlotIndex = 0;
    cmd("scriptevent cl:teste_tc_mod alma bigorna");
  });
  t.runAfterDelay(176, () => {
    r.lore = inv.getItem(0)?.getLore().length;
    r.texto = JSON.stringify(inv.getItem(0)?.getRawLore());
    for (let k = 1; k < inv.size; k++) inv.setItem(k, undefined);
    r.onde = j.location;
    // O armazém quebrado deixou o próprio bloco no chão: com ele por perto, a morte abre um Túmulo de verdade.
    const soltos = j.dimension.getEntities({ type: "minecraft:item", location: r.onde, maxDistance: 6 });
    r.antes = soltos.map((e) => e.getComponent("minecraft:item").itemStack.typeId).join();
    for (const e of soltos) e.remove();
    j.kill();
  });
  t.runAfterDelay(200, () => {
    r.noChao = j.dimension.getEntities({ type: "minecraft:item", location: r.onde, maxDistance: 5 }).length;
    r.tumulo = j.dimension.getBlock(r.onde)?.typeId;
    j.respawn();
  });
  t.runAfterDelay(230, () => {
    const i = inv.getItem(0);
    r.voltou = i?.typeId;
    r.igual = JSON.stringify(i?.getRawLore()) === r.texto;
    log(`guardar_corpo: ${JSON.stringify(r)}`);
    t.assert(r.vazio && r.foi, "o corpo novo não estava vazio, ou o robô não foi para ele");
    t.assert(!r.falta.length, `o corpo devolveu diferente: ${r.falta}`);
    t.assert(r.vestido === "minecraft:diamond_helmet,minecraft:shield", "a armadura não voltou");
    t.assert(r.lore > 0 && r.noChao === 0 && r.tumulo !== "cl:tumulo", "a ferramenta Vinculada à Alma ficou no chão ou no Túmulo");
    t.assert(r.voltou === "cl:picareta_ferro" && r.igual, "a ferramenta Vinculada à Alma não voltou igual");
    t.succeed();
  });
});

// 1.64.0: consertos da sobrevivência. Garrafas no condensador, dobro do Condensador Avançado, barril com restos de 0,1, poção que
// não é água, ovos, tigela do Camel Pack e organizador na fornalha.
teste("sobrevivencia", 1400, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container, r = {};
  const usarEm = (slot, p) => { j.selectedSlotIndex = slot; j.lookAtBlock(p); j.useItemInSlotOnBlock(slot, p, Direction.Up); };
  // O que demora começa já: o barril (50 s) e o Condensador Avançado (10 s).
  t.setBlockType("cl:barril_madeira", { x: 1, y: 2, z: 1 });
  t.setBlockPermutation(BlockPermutation.resolve("cl:condensador_avancado", { "cl:nivel": 4 }), { x: 6, y: 2, z: 6 });
  t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 5 }), { x: 5, y: 2, z: 6 });
  t.setBlockType("minecraft:chest", { x: 7, y: 2, z: 6 });
  for (let k = 0; k < 8; k++) t.getBlock({ x: 7, y: 2, z: 6 }).getComponent("minecraft:inventory").container.setItem(k, new ItemStack("minecraft:bucket", 1));
  await t.idle(20);
  inv.clearAll();
  inv.setItem(1, new ItemStack("minecraft:rotten_flesh", 10));
  for (let k = 0; k < 10; k++) { usarEm(1, { x: 1, y: 2, z: 1 }); await t.idle(12); }
  r.restosNaMao = quantos(j, "minecraft:rotten_flesh");
  // Condensador cheio e 3 garrafas de vidro: 3 doses de água boa, nenhuma garrafa perdida.
  t.setBlockPermutation(BlockPermutation.resolve("cl:condensador_agua", { "cl:cheio": true }), { x: 3, y: 2, z: 1 });
  inv.setItem(2, new ItemStack("minecraft:glass_bottle", 3));
  usarEm(2, { x: 3, y: 2, z: 1 });
  await t.idle(5);
  r.condensador = [quantos(j, "cl:agua_boa"), quantos(j, "minecraft:glass_bottle"), quantos(j, "minecraft:potion")];
  // Organizador na fornalha: nada muda de lugar.
  t.setBlockType("minecraft:furnace", { x: 5, y: 2, z: 1 });
  const forno = t.getBlock({ x: 5, y: 2, z: 1 }).getComponent("minecraft:inventory").container;
  forno.setItem(2, new ItemStack("minecraft:stick", 3));
  inv.setItem(3, new ItemStack("cl:organizador", 1));
  usarEm(3, { x: 5, y: 2, z: 1 });
  await t.idle(8);
  r.fornalha = forno.getItem(2)?.typeId;
  // Ovos: a pilha solta perto de uma galinha fica.
  t.spawn("minecraft:chicken", { x: 1, y: 2, z: 6 });
  const l = t.worldLocation({ x: 1.5, y: 2, z: 6.5 });
  for (let k = 0; k < 6; k++) t.getDimension().spawnItem(new ItemStack("minecraft:egg", 16), l);
  await t.idle(10);
  r.ovos = t.getDimension().getEntities({ type: "minecraft:item", location: l, maxDistance: 3 }).map((e) => e.getComponent("minecraft:item").itemStack).filter((i) => i.typeId === "minecraft:egg").reduce((n, i) => n + i.amount, 0);
  // Tigela do Camel Pack com a mochila cheia.
  for (let k = 0; k < inv.size; k++) inv.setItem(k, new ItemStack("minecraft:dirt", 64));
  inv.setItem(0, new ItemStack("cl:agua_boa", 2));
  j.getComponent("minecraft:equippable").setEquipment(EquipmentSlot.Chest, new ItemStack("cl:camel_pack", 1));
  j.selectedSlotIndex = 0;
  j.isSneaking = true;
  j.useItemInSlot(0);
  await t.idle(5);
  j.isSneaking = false;
  r.tigela = quantos(j, "minecraft:bowl") + t.getDimension().getEntities({ type: "minecraft:item", location: j.location, maxDistance: 4 }).filter((e) => e.getComponent("minecraft:item").itemStack.typeId === "minecraft:bowl").length;
  j.getComponent("minecraft:equippable").setEquipment(EquipmentSlot.Chest, undefined);
  await t.idle(20);
  // Poção com efeito não desidrata; a garrafa de água (salgada) desidrata.
  const sede = () => espiar(`[M["jogador/sede"].lerSede(j), M["jogador/sede"].desidratacao(j)]`, j);
  for (const [nome, efeito] of [["pocao", "minecraft:fire_resistance"], ["agua", "minecraft:water"]]) {
    inv.clearAll();
    inv.setItem(0, Potions.resolve(efeito, "Consume"));
    await espiar(`(j.setDynamicProperty("cl:hidratacao", 50), j.setDynamicProperty("cl:desidrata", undefined))`, j);
    j.useItemInSlot(0);
    await t.idle(60);
    r[nome] = [...(await sede()), quantos(j, "minecraft:potion")];
  }
  await t.idle(100);
  r.avancado = [...Array(8).keys()].filter((k) => t.getBlock({ x: 7, y: 2, z: 6 }).getComponent("minecraft:inventory").container.getItem(k)?.typeId === "minecraft:water_bucket").length;
  r.carga = t.getBlock({ x: 5, y: 2, z: 6 }).permutation.getState("cl:carga");
  log(`sobrevivencia: ${JSON.stringify(r)}`);
  await t.idle(850);
  r.barril = t.getBlock({ x: 1, y: 2, z: 1 }).permutation.getState("cl:conteudo");
  log(`sobrevivencia: ${JSON.stringify(r)}`);
  t.assert(r.restosNaMao === 0 && r.barril === 2, `barril: ${r.barril}`);
  t.assert(String(r.condensador) === "3,0,0", `condensador: ${r.condensador}`);
  t.assert(r.fornalha === "minecraft:stick", `organizador mexeu na fornalha: ${r.fornalha}`);
  t.assert(r.ovos === 96, `ovos: ${r.ovos}`);
  t.assert(r.tigela === 1, `tigela: ${r.tigela}`);
  t.assert(r.pocao[2] === 0 && r.pocao[0] <= 50 && r.pocao[1] === 0, `poção: ${r.pocao}`);
  t.assert(r.agua[2] === 0 && r.agua[1] > 0, `garrafa de água: ${r.agua}`);
  // 2 baldes e 1 E por ciclo (até aqui passaram 1 ou 2 ciclos de 10 s).
  t.assert(r.carga < 5 && r.avancado === 2 * (5 - r.carga), `Condensador Avançado: ${r.avancado} baldes, carga ${r.carga}`);
  t.succeed();
});

// 1.64.0: o Saco de Dormir leva ao amanhecer do dia seguinte, sem voltar o calendário (hordas, cápsulas e "noites" contam por ele).
teste("saco_dormir", 400, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container, r = {};
  world.setAbsoluteTime(5 * 24000 + 14000);
  await t.idle(20);
  for (const e of t.getDimension().getEntities({ families: ["monster"] })) e.remove();
  r.antes = [world.getDay(), world.getTimeOfDay()];
  inv.setItem(0, new ItemStack("cl:saco_dormir", 1));
  j.selectedSlotIndex = 0;
  j.useItemInSlot(0);
  await t.idle(40);
  r.depois = [world.getDay(), world.getTimeOfDay()];
  const saco = inv.getItem(0);
  r.gasto = saco?.getComponent("minecraft:durability")?.damage;
  log(`saco_dormir: ${JSON.stringify(r)}`);
  t.assert(r.depois[0] === 6 && r.depois[1] < 100, `foi do dia ${r.antes} para ${r.depois}`);
  t.succeed();
});

// 1.64.0: de dia, os filhotes de um slime posto pelo add-on não somem.
teste("slime_dia", 300, async (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 1.5 });
  world.setTimeOfDay(3000);
  await t.idle(20);
  const dim = t.getDimension(), l = t.worldLocation({ x: 4.5, y: 2, z: 4.5 }), r = {};
  const s = dim.spawnEntity("minecraft:slime", l, { spawnEvent: "spawn_large" });
  s.addTag("cl:do_addon");
  const ouvir = world.afterEvents.entitySpawn.subscribe(({ entity, cause }) => {
    if (entity.isValid && entity.typeId === "minecraft:slime") (r.causas ??= []).push(cause);
  });
  await t.idle(20);
  s.applyDamage(1000);
  await t.idle(60);
  world.afterEvents.entitySpawn.unsubscribe(ouvir);
  r.filhotes = dim.getEntities({ type: "minecraft:slime", location: l, maxDistance: 12 }).length;
  log(`slime_dia: ${JSON.stringify(r)}`);
  t.assert(r.filhotes >= 2, `filhotes: ${r.filhotes}`);
  t.succeed();
});

// 1.64.0: a cápsula só cai onde a gaiola cabe, a próxima só é marcada com esta no chão e cada jogador que chega ganha a sua vez.
teste("capsula", 700, async (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 }), j2 = robo(t, { x: 5.5, y: 2, z: 3.5 }), dim = t.getDimension(), r = {};
  const p = { x: Math.floor(j.location.x), y: Math.floor(j.location.y), z: Math.floor(j.location.z) };
  await world.tickingAreaManager.createTickingArea("capsula", { dimension: dim, from: { x: p.x - 52, y: 40, z: p.z - 52 }, to: { x: p.x + 52, y: 60, z: p.z + 52 } });
  await t.idle(20);
  const topo = (x, z) => dim.getTopmostBlock({ x, z })?.y;
  // Um baú a cada 3 blocos em toda a volta: nenhum lugar livre, então ela não cai.
  const baus = [];
  for (let x = p.x - 50; x <= p.x + 50; x += 3) for (let z = p.z - 50; z <= p.z + 50; z += 3) {
    if (Math.hypot(x - p.x, z - p.z) < 14) continue;
    const y = topo(x, z);
    if (y === undefined) continue;
    dim.getBlock({ x, y: y + 1, z }).setType("minecraft:chest");
    baus.push({ x, y: y + 1, z });
  }
  r.baus = baus.length;
  r.semLugar = await espiar(`M["mundo/capsulas"].derrubarCapsula(j)`, j);
  for (const b of baus) dim.getBlock(b).setType("minecraft:air");
  const antes = await espiar(`world.getDynamicProperty("cl:capsulas") ?? "[]"`);
  // A hora chegou: cai sozinha no máximo em 10 s, mais 3 s de queda.
  await espiar(`(world.setDynamicProperty("cl:capsula_dia", undefined), world.setDynamicProperty("cl:capsula_proxima", 1))`);
  let lista = [];
  for (let k = 0; k < 60 && !lista.length; k++) {
    await t.idle(5);
    const agora = await espiar(`world.getDynamicProperty("cl:capsulas") ?? "[]"`);
    if (agora === antes) r.marcadaAntes = (await espiar(`world.getDynamicProperty("cl:capsula_proxima")`)) !== 1;
    else lista = JSON.parse(agora);
  }
  const c = lista.at(-1);
  r.caiu = c && dim.getBlock({ x: c.x, y: c.y + 1, z: c.z })?.typeId;
  r.proxima = await espiar(`world.getDynamicProperty("cl:capsula_proxima")`);
  const ANIMAIS = ["cow", "sheep", "chicken", "pig", "rabbit"].map((n) => `minecraft:${n}`);
  r.animais = c && dim.getEntities({ location: c, maxDistance: 10 }).filter((e) => ANIMAIS.includes(e.typeId)).length;
  if (c) {
    j.teleport({ x: c.x + 0.5, y: c.y + 4, z: c.z + 0.5 });
    await t.idle(210);
    j2.teleport({ x: c.x + 0.5, y: c.y + 4, z: c.z + 0.5 });
    await t.idle(210);
    r.acharam = JSON.parse(await espiar(`world.getDynamicProperty("cl:capsulas")`)).at(-1).q?.length;
  }
  world.tickingAreaManager.removeTickingArea("capsula");
  log(`capsula: ${JSON.stringify(r)}`);
  t.assert(r.semLugar === false, "caiu no meio dos baús");
  t.assert(r.caiu === "minecraft:barrel" && r.animais >= 2 && !r.marcadaAntes && r.proxima > 1, "queda");
  t.assert(r.acharam === 2, `acharam: ${r.acharam}`);
  t.succeed();
});

// 1.64.0: a névoa da tempestade não fica com quem saiu do planeta. (O /fog não se lê por script: olha a marca do próprio sistema.)
// A decolagem: missão e Sacola Lendária para cada jogador que vê até o fim, mesmo num mundo que já "decolou".
teste("decolagem", 1500, async (t) => {
  const a = robo(t, { x: 3.5, y: 2, z: 3.5 }), b = robo(t, { x: 5.5, y: 2, z: 3.5 }), r = {};
  t.setBlockType("cl:painel_nave", { x: 1, y: 2, z: 1 });
  const p = t.worldBlockLocation({ x: 1, y: 2, z: 1 });
  await espiar(`world.setDynamicProperty("cl:final", 3)`); // o mundo fechou no meio da primeira cena
  const antes = `JSON.stringify({ v: 2, f: M["missoes/lista"].MISSOES.map((m) => m.id).filter((id) => !id.startsWith("fn_")), pl: [], c: {}, d: {}, e: [] })`;
  await espiar(`j.setDynamicProperty("cl:missoes", ${antes})`, a);
  await espiar(`(j.setDynamicProperty("cl:missoes", ${antes}), j.setDynamicProperty("cl:decolou", true))`, b);
  await espiar(`M["mundo/decolagem"].decolar(world.getDimension("overworld").getBlock(${JSON.stringify(p)}))`);
  await t.idle(1300);
  for (const [nome, j] of [["a", a], ["b", b]]) {
    r[nome] = [await espiar(`M["missoes/progresso"].lerEstado(j).f.includes("fn_decolar")`, j), quantos(j, "cl:sacola_lendaria")];
  }
  log(`decolagem: ${JSON.stringify(r)}`);
  t.assert(r.a[0] && r.b[0], "a missão não contou");
  t.assert(r.a[1] - r.b[1] === 1, `sacolas: ${r.a[1]} e ${r.b[1]}`);
  t.succeed();
});

// 1.64.0: o mundo fechou antes de o avião ficar de pé. Ao voltar, ele é montado onde ia ser.
teste("aviao_retomado", 900, async (t) => {
  const p = t.worldBlockLocation({ x: 4, y: 2, z: 4 }), dim = t.getDimension(), r = {};
  const o = { x: p.x + 20, y: p.y - 3, z: p.z + 10 };
  await espiar(`world.setDynamicProperty("cl:nave_obra", JSON.stringify({ ...${JSON.stringify(o)}, t: world.getAbsoluteTime() }))`);
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 });
  for (let k = 0; k < 80 && r.obra !== null; k++) { await t.idle(10); r.obra = (await espiar(`world.getDynamicProperty("cl:nave_obra") ?? null`)); }
  j.teleport({ x: o.x + 77, y: o.y + 30, z: o.z + 32 });
  await t.idle(40);
  r.painel = dim.getBlock({ x: o.x + 77, y: o.y + 3, z: o.z + 32 })?.typeId;
  const bau = dim.getBlock({ x: o.x + 64, y: o.y + 3, z: o.z + 34 })?.getComponent("minecraft:inventory")?.container;
  r.itens = bau && bau.size - bau.emptySlotsCount;
  r.local = await espiar(`world.getDynamicProperty("cl:nave_local")`);
  log(`aviao_retomado: ${JSON.stringify(r)}`);
  t.assert(r.obra === null && r.painel === "cl:painel_nave" && r.itens >= 9 && !!r.local, "o avião não foi montado");
  t.succeed();
});

// 1.64.0: o Diário não cobra de novo uma missão que a Caixa de Entrega já entregou, e prêmio que não empilha sai inteiro.
teste("entrega_dupla", 300, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 3.5 }), r = {};
  const inv = j.getComponent("minecraft:inventory").container;
  await t.idle(60);
  inv.clearAll();
  // Um jogador com tudo feito menos "sucata" (entregar 18 pepitas de ferro).
  await espiar(`j.setDynamicProperty("cl:missoes", JSON.stringify({ v: 2, f: M["missoes/lista"].MISSOES.map((m) => m.id).filter((id) => id !== "sucata"), pl: [], c: {}, d: {}, e: [] }))`, j);
  inv.setItem(0, new ItemStack("minecraft:iron_nugget", 64));
  r.primeira = await espiar(`M["missoes/progresso"].entregar(j, "sucata")`, j);
  r.pepitas1 = quantos(j, "minecraft:iron_nugget");
  r.segunda = await espiar(`M["missoes/progresso"].entregar(j, "sucata")`, j);
  r.pepitas2 = quantos(j, "minecraft:iron_nugget");
  r.sacolas = quantos(j, "cl:sacola_boa");
  // 2 baldes de combustível (não empilham) e 100 pedras de uma vez.
  await espiar(`M["missoes/progresso"].darItens(j, [{ item: "cl:balde_combustivel", quantidade: 2 }, { item: "minecraft:cobblestone", quantidade: 100 }])`, j);
  r.baldes = quantos(j, "cl:balde_combustivel");
  r.pedras = quantos(j, "minecraft:cobblestone");
  // Mochila cheia e acima do teto do mundo: o prêmio cai, sem erro.
  for (let k = 0; k < inv.size; k++) inv.setItem(k, new ItemStack("minecraft:dirt", 64));
  const { x, z } = j.location;
  j.teleport({ x, y: 330, z });
  await t.idle(2);
  r.alto = await espiar(`(M["missoes/progresso"].darItens(j, [{ item: "minecraft:diamond", quantidade: 3 }]), j.location.y > 319)`, j);
  await t.idle(5);
  r.diamantes = t.getDimension().getEntities({ type: "minecraft:item" }).filter((e) => e.getComponent("minecraft:item").itemStack.typeId === "minecraft:diamond").reduce((n, e) => n + e.getComponent("minecraft:item").itemStack.amount, 0);
  log(`entrega_dupla: ${JSON.stringify(r)}`);
  t.assert(r.primeira && r.segunda && r.pepitas1 === 46 && r.pepitas2 === 46 && r.sacolas === 1, "entrega");
  t.assert(r.baldes === 2 && r.pedras === 100, `prêmio: ${r.baldes} baldes, ${r.pedras} pedras`);
  t.assert(r.alto && r.diamantes === 3, `no alto: ${r.diamantes}`);
  t.succeed();
});
/** O robô quebra o bloco e espera ele sair (até `max` ticks). */
async function quebrarJa(t, j, p, face, max = 240) {
  const antes = t.getBlock(p).typeId;
  j.lookAtBlock(p);
  j.breakBlock(p, face);
  for (let k = 0; k < max && t.getBlock(p).typeId === antes; k += 5) await t.idle(5);
  j.stopBreakingBlock();
  await t.idle(6);
  return t.getBlock(p).typeId !== antes;
}

// ---------- 1.64.0: nada some nem dobra ao quebrar ----------
/** Posição do mundo, no texto que o espião entende. */
const onde = (t, p) => { const { x, y, z } = t.worldBlockLocation(p); return JSON.stringify({ x, y, z }); };
const MUNDO = 'world.getDimension("overworld")';
/** O bloco em `p` e um dado guardado nele, como o espião os chama. */
const la = (t, p) => `${MUNDO}.getBlock(${onde(t, p)})`;
const dado = (t, tipo, p) => `M["util/dados"].lerEm("${tipo}",${MUNDO},${onde(t, p)},null)`;
const porDado = (t, tipo, p, v) => `M["util/dados"].gravarEm("${tipo}",${MUNDO},${onde(t, p)},${JSON.stringify(v)})`;
const caidosEm = (t, p, raio) => t.getDimension().getEntities({ type: "minecraft:item", location: t.worldLocation(p), maxDistance: raio })
  .map((e) => [e.getComponent("minecraft:item").itemStack, e]);
const limpar = (t, p = { x: 4, y: 2, z: 4 }, raio = 9) => { for (const [, e] of caidosEm(t, p, raio)) e.remove(); };
const comCodigo = (i) => i.getLore().some((l) => typeof l === "string" && l.startsWith("§8#"));
/** Quantos itens `id` há no chão em volta de `p`, somando as pilhas. */
const noChao = (t, p, raio, id) => caidosEm(t, p, raio).reduce((n, [i]) => n + (i.typeId === id ? i.amount : 0), 0);

// Uma amostra de cada dado que um bloco leva no item (util/item_guarda.ts). Dado novo sem amostra aqui faz o teste falhar.
const DENTRO = {
  gaveta: { s: [{ t: "minecraft:iron_ingot", n: 100 }] }, pw_comb: 3, pw_agua: 900, th_rf: 1200, th_creosoto: 500, motor: 2, dinamo: 2, eio_xp: 300,
  eio_tanque: { f: "minecraft:water", mb: 3000 }, eio_dreno: { f: "minecraft:water", mb: 3000 }, eio_cuba: { ent: "minecraft:water", mbE: 500, mbS: 0 },
  eio_motor: { alma: "minecraft:pig", mb: 100 }, eio_gerador: { alma: "minecraft:zombie", rf: 50 }, mkq: { t: { oxygen: 1500 }, v: 1, b: 0 },
  mkla: 5000, mklt: 777, tanque: 3000, aquecedor: 1600, panela: { itens: [], prog: 0, pronto: { id: "cl:sopa_cebola", n: 2 } }, mkb: { q: "water", mb: 1000 }, mkpl: { q: "water", mb: 1000 }, mk10_q: { oxygen: 200 }, ie_oleo: 700, ie_etanol: 700,
};
// Todo bloco que leva o conteúdo no item: tirado por uma máquina (/setblock destroy) ou trocado por um script (setType), cai UM
// item com o conteúdo e nada fica guardado no lugar; posto de novo, volta igual.
teste("quebra_guarda", 2400, async (t) => {
  const j = robo(t, { x: 7.5, y: 2, z: 7.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), erros = [], G = 'M["util/item_guarda"]';
  const total = await espiar(`${G}.blocosQueLevam().length`), ids = [];
  while (ids.length < total) ids.push(...(await espiar(`${G}.blocosQueLevam().slice(${ids.length},${ids.length + 25}).map((i)=>[i,${G}.tiposQueLeva(i)])`)));
  const semAmostra = [...new Set(ids.flatMap(([, l]) => l))].filter((q) => DENTRO[q] === undefined);
  t.assert(!semAmostra.length, `dado que o bloco leva no item sem amostra no teste: ${semAmostra}`);
  await espiar(`(globalThis.DENTRO=${JSON.stringify(DENTRO)},1)`);
  const lugares = [];
  for (let x = 0; x < 7; x += 2) for (let z = 0; z < 7; z += 2) if (x + z < 12) lugares.push({ x, y: 2, z }); // o último ficaria aos pés do robô
  const guardados = [], N = lugares.length;
  for (const [jeito, tira] of [["máquina", "d.runCommand(`setblock ${x} ${y} ${z} air destroy`)"], ["script", 'd.getBlock(p).setType("minecraft:air")']]) {
    for (let k = 0; k < ids.length; k += N) {
      const lote = ids.slice(k, k + N).map(([id], n) => { const w = t.worldBlockLocation(lugares[n]); return [id, w.x, w.y, w.z]; });
      for (const [id, x, y, z] of lote) dim.setBlockType({ x, y, z }, id);
      await t.idle(2);
      await espiar(`(()=>{const D=M["util/dados"],d=${MUNDO};for(const [i,x,y,z] of ${JSON.stringify(lote)}){const p={x,y,z};for(const q of ${G}.tiposQueLeva(i))D.gravarEm(q,d,p,DENTRO[q]);${tira}}})()`);
      await t.idle(4);
      const ficou = await espiar(`(()=>{const D=M["util/dados"],d=${MUNDO},r=[];for(const [i,x,y,z] of ${JSON.stringify(lote)})for(const q of ${G}.tiposQueLeva(i))if(D.lerEm(q,d,{x,y,z},null)!==null)r.push(i+":"+q);return r})()`);
      if (ficou.length) erros.push(`${jeito}: ficou no lugar ${ficou}`);
      const caidos = caidosEm(t, { x: 3.5, y: 2.5, z: 3.5 }, 8);
      for (const [id] of lote) {
        const meus = caidos.filter(([i]) => i.typeId === id);
        if (meus.length !== 1 || meus[0][0].amount !== 1 || !comCodigo(meus[0][0])) erros.push(`${jeito}: ${id} soltou ${meus.length} (com conteúdo: ${meus.filter(([i]) => comCodigo(i)).length})`);
        else if (jeito === "máquina") guardados.push(meus[0][0].clone());
      }
      for (const [, e] of caidos) e.remove();
    }
  }
  const P = { x: 5, y: 2, z: 6 };
  for (const item of guardados) {
    const id = item.typeId;
    inv.setItem(0, item);
    j.selectedSlotIndex = 0;
    for (let k = 0; k < 8 && t.getBlock(P).isAir; k++) { // o robô só põe outro bloco depois de alguns ticks
      j.useItemInSlotOnBlock(0, { ...P, y: 1 }, Direction.Up);
      await t.idle(3);
    }
    if (t.getBlock(P).typeId !== id) erros.push(`posto de novo: ${id} deu ${t.getBlock(P).typeId}`);
    else {
      const falta = await espiar(`${G}.tiposQueLeva("${id}").filter((q)=>JSON.stringify(M["util/dados"].lerEm(q,${MUNDO},${onde(t, P)},null))!==JSON.stringify(DENTRO[q]))`);
      if (falta.length) erros.push(`posto de novo: ${id} voltou diferente em ${falta}`);
    }
    dim.setBlockType(t.worldBlockLocation(P), "minecraft:air");
    await t.idle(1);
    limpar(t);
  }
  log(`quebra_guarda: ${ids.length} blocos, ${guardados.length} postos de novo, erros: ${erros.join(" | ") || "nenhum"}`);
  t.assert(!erros.length, `${erros.length} erros: ${erros.slice(0, 4).join(" | ")}`);
  t.succeed();
});

// Os outros jeitos: item de antes da 1.64.0, Toque Suave, mão, Célula do Powah tirada por máquina, pistão.
teste("quebra_jeitos", 1200, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 4.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), r = {}, w = (p) => t.worldBlockLocation(p);
  const por = async (p) => { j.selectedSlotIndex = 0; j.useItemInSlotOnBlock(0, { ...p, y: p.y - 1 }, Direction.Up); await t.idle(3); };
  const cheia = { s: [{ t: "minecraft:iron_ingot", n: 77 }] };
  // A gaveta guardada num item antes da 1.64.0 tinha o conteúdo direto, sem o nome do dado.
  await espiar(`(()=>{const i=new mc.ItemStack("cl:gaveta",1);M["util/item_guarda"].guardarNoItem(i,${JSON.stringify(cheia)},"x");j.getComponent("minecraft:inventory").container.setItem(0,i)})()`, j);
  await por({ x: 2, y: 2, z: 2 });
  r.antiga = (await espiar(dado(t, "gaveta", { x: 2, y: 2, z: 2 })))?.s?.[0]?.n;
  // Quebrada pelo jogador: com Toque Suave o jogo soltaria também uma gaveta vazia.
  const seda = new ItemStack("cl:picareta_ferro", 1);
  seda.getComponent("minecraft:enchantable").addEnchantment({ type: EnchantmentTypes.get("silk_touch"), level: 1 });
  for (const [nome, mao] of [["seda", seda], ["mao", undefined]]) {
    const p = { x: 2, y: 2, z: 5 };
    dim.setBlockType(w(p), "cl:gaveta");
    await espiar(porDado(t, "gaveta", p, cheia));
    inv.clearAll();
    inv.setItem(0, mao);
    j.selectedSlotIndex = 0;
    j.lookAtBlock(p);
    j.breakBlock(p, Direction.East);
    for (let k = 0; k < 20 && !t.getBlock(p).isAir; k++) await t.idle(10);
    j.stopBreakingBlock();
    await t.idle(4);
    const meus = [...caidosEm(t, { x: 4, y: 2, z: 4 }, 9).map(([i]) => i)];
    for (let s = 0; s < inv.size; s++) if (inv.getItem(s)) meus.push(inv.getItem(s));
    const g = meus.filter((i) => i.typeId === "cl:gaveta");
    r[nome] = `${g.reduce((n, i) => n + i.amount, 0)}/${g.filter(comCodigo).length}`;
    limpar(t);
  }
  // Célula do Powah: até a 1.63.3 sumia, com a carga toda, quando uma máquina a tirava.
  const C = { x: 6, y: 2, z: 2 }, V = { x: 6, y: 2, z: 1 };
  dim.setBlockType(w(C), "cl:celula_powah_basico");
  dim.setBlockType(w(V), "minecraft:stone");
  await t.idle(2);
  r.carga = await espiar(`(M["util/rede"].gerar(${la(t, V)},5),M["util/rede"].cargaDe(${la(t, C)}))`);
  await espiar(`${MUNDO}.runCommand("setblock ${emMundo(t, C)} air destroy")`);
  await t.idle(4);
  const cel = caidosEm(t, C, 4).filter(([i]) => i.typeId === "cl:celula_powah_basico");
  r.celulas = cel.length;
  inv.clearAll();
  if (cel[0]) inv.setItem(0, cel[0][0].clone());
  limpar(t);
  await por(C);
  r.voltou = await espiar(`M["util/rede"].cargaDe(${la(t, C)})`);
  // Pistão: não empurra o que guarda algo (o conteúdo ficaria para trás) e quebra a plantação, que solta o que é dela.
  const G = { x: 2, y: 2, z: 7 }, T = { x: 6, y: 2, z: 7 };
  dim.setBlockType(w(G), "cl:gaveta");
  await espiar(porDado(t, "gaveta", G, cheia));
  dim.setBlockType(w({ ...T, y: 1 }), "minecraft:farmland");
  dim.setBlockType(w(T), "cl:planta_milho");
  await t.idle(2);
  for (const p of [G, T]) {
    dim.setBlockPermutation(w({ ...p, x: p.x - 1 }), BlockPermutation.resolve("minecraft:piston", { facing_direction: 4 }));
    dim.setBlockType(w({ ...p, x: p.x - 1, y: 3 }), "minecraft:redstone_block");
  }
  await t.idle(20);
  r.pistao = `${t.getBlock(G).typeId}/${(await espiar(dado(t, "gaveta", G)))?.s?.[0]?.n}/${t.getBlock({ x: 3, y: 2, z: 7 }).typeId}`;
  r.planta = `${t.getBlock(T).typeId}/${caidosEm(t, T, 3).map(([i]) => `${i.typeId}×${i.amount}`)}`;
  log(`quebra_jeitos: ${JSON.stringify(r)}`);
  t.assert(r.antiga === 77, "a gaveta guardada num item antigo voltou sem o conteúdo");
  t.assert(r.seda === "1/1" && r.mao === "1/1", `a gaveta quebrada pelo jogador não caiu uma vez só, com o conteúdo: ${r.seda} e ${r.mao}`);
  t.assert(r.carga === 5 && r.celulas === 1 && r.voltou === 5, "a Célula do Powah tirada por uma máquina perdeu a carga");
  t.assert(r.pistao === "cl:gaveta/77/minecraft:air", `o pistão mexeu na gaveta: ${r.pistao}`);
  t.assert(!r.planta.startsWith("cl:planta"), `o pistão não quebrou a plantação: ${r.planta}`);
  t.succeed();
});

// A rede de energia (util/rede.ts), sem jogador: baterias atrás de baterias, tudo ou nada, troco e canal repartido.
teste("energia_regras", 300, async (t) => {
  const r = {}, R = 'M["util/rede"]', M1 = { x: 0, y: 2, z: 1 };
  const bat = (x, z, n) => t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": n }), { x, y: 2, z });
  const cargas = (z, ...xs) => xs.map((x) => cargaBat(t, { x, y: 2, z })).join();
  t.setBlockType("cl:pulverizador", M1);
  t.setBlockType("cl:cabo", { x: 1, y: 2, z: 1 });
  bat(2, 1, 0); bat(3, 1, 5); bat(4, 1, 15);
  await t.idle(2);
  r.rede = await espiar(`${R}.energiaDaRede(${la(t, M1)})`);
  r.demais = [await espiar(`${R}.consumir(${la(t, M1)},25)`), cargas(1, 2, 3, 4)];
  r.justo = [await espiar(`${R}.consumir(${la(t, M1)},18)`), cargas(1, 2, 3, 4)];
  r.gerou = [await espiar(`${R}.gerar(${la(t, M1)},50)`), cargas(1, 2, 3, 4)];
  // Troco: 60 cE por vez = 3 baterias a cada 5 vezes; nenhuma fração se perde.
  r.troco = await espiar(`(()=>{const b=${la(t, M1)};let n=0;for(let k=0;k<5;k++)if(M["util/maquina"].gastarCE(b,60))n++;return n})()`);
  r.aposTroco = cargas(1, 2, 3, 4);
  // Duas Células Ender no mesmo canal são a mesma energia: contam uma vez. (A capacidade do canal vem das células postas nele.)
  await espiar('M["util/dados"].gravarGrande("cl:pw_ender",{"teste|7":{e:0,cap:1000}})');
  const E1 = { x: 0, y: 2, z: 5 }, E2 = { x: 2, y: 2, z: 5 }, O = { x: 1, y: 2, z: 5 };
  t.setBlockType("cl:celula_ender_basico", E1);
  t.setBlockType("cl:celula_ender_basico", E2);
  t.setBlockType("cl:cabo", O);
  await t.idle(2);
  await espiar(`(${porDado(t, "pw_ender", E1, { dono: "teste", canal: 7 })},${porDado(t, "pw_ender", E2, { dono: "teste", canal: 7 })},${R}.redeMudou())`);
  r.ender = await espiar(`[${R}.capacidadeDe(${la(t, E1)}),${R}.energiaDaRede(${la(t, O)}).capacidade,${R}.gerar(${la(t, O)},4),${R}.cargaDe(${la(t, E1)}),${R}.cargaDe(${la(t, E2)}),${R}.energiaDaRede(${la(t, O)}).carga]`);
  await espiar(`${R}.retirar(${la(t, O)},4)`);
  log(`energia_regras: ${JSON.stringify(r)}`);
  t.assert(r.rede.carga === 20 && r.rede.capacidade === 45 && r.rede.armazens === 3, `a bateria atrás de outra não conta: ${JSON.stringify(r.rede)}`);
  t.assert(r.demais[0] === false && r.demais[1] === "0,5,15", `gastar mais do que há tirou energia: ${r.demais}`);
  t.assert(r.justo[0] === true && r.justo[1].split(",").reduce((a, b) => a + Number(b), 0) === 2, `não gastou a conta certa: ${r.justo}`);
  t.assert(r.gerou[0] === 43 && r.gerou[1] === "15,15,15", `a energia não encheu as baterias em fila: ${r.gerou}`);
  t.assert(r.troco === 5 && r.aposTroco.split(",").reduce((a, b) => a + Number(b), 0) === 42, `o troco se perdeu: ${r.aposTroco}`);
  t.assert(r.ender[1] === r.ender[0] && r.ender[2] === 4 && r.ender[3] === 4 && r.ender[4] === 4 && r.ender[5] === 4, `o canal Ender contou duas vezes: ${r.ender}`);
  t.succeed();
});

// Baú duplo: as duas metades são o mesmo inventário. Um conduto tirando de uma e outro encostado na outra apagava 4 itens por segundo.
teste("bau_duplo", 300, async (t) => {
  const dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), A = { x: 2, y: 2, z: 1 }, B = { x: 3, y: 2, z: 1 }, C = { x: 5, y: 2, z: 2 };
  const baus = BlockPermutation.resolve("minecraft:chest", { "minecraft:cardinal_direction": "south" });
  dim.setBlockPermutation(w(A), baus);
  dim.setBlockPermutation(w(B), baus);
  await t.idle(2);
  t.assert(bau(t, A).size === 54, `os baús não juntaram (${bau(t, A).size} espaços)`);
  bau(t, A).addItem(new ItemStack("minecraft:iron_ingot", 64));
  bau(t, A).addItem(new ItemStack("minecraft:iron_ingot", 36));
  t.setBlockPermutation(BlockPermutation.resolve("cl:conduto_item", { "cl:extrai": true }), { x: 2, y: 2, z: 2 });
  t.setBlockType("cl:conduto_item", { x: 3, y: 2, z: 2 });
  await t.idle(90); // só as duas metades na rede: nada anda e nada some
  const so = noBau(bau(t, A), "minecraft:iron_ingot");
  t.setBlockType("cl:conduto_item", { x: 4, y: 2, z: 2 });
  t.setBlockType("minecraft:chest", C);
  await t.idle(110);
  const r = { so, ficou: noBau(bau(t, A), "minecraft:iron_ingot"), foi: noBau(bau(t, C), "minecraft:iron_ingot") };
  log(`bau_duplo: ${JSON.stringify(r)}`);
  t.assert(r.so === 100, `sumiram ${100 - r.so} lingotes entre as metades do baú duplo`);
  t.assert(r.foi > 0 && r.ficou + r.foi === 100, "o conduto perdeu itens, ou não levou para o outro baú");
  t.succeed();
});

// Fabricar do Terminal: ou faz tudo, ou nada sai. Com receita dentro de receita, balde de volta e item com nome fora da conta.
teste("autofab", 200, async (t) => {
  const j = robo(t, { x: 6.5, y: 2, z: 6.5 }), T = { x: 3, y: 2, z: 3 }, B = { x: 4, y: 2, z: 3 }, C = { x: 1, y: 2, z: 1 }, r = {};
  t.setBlockType("minecraft:chest", C);
  t.setBlockType("minecraft:stone", T);
  const c = bau(t, C);
  const energia = (n) => t.setBlockPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": n }), B);
  const encher = (itens) => { c.clearAll(); for (const [id, n] of itens) for (let k = n; k > 0; k -= 64) c.addItem(new ItemStack(id, Math.min(k, 64))); };
  const tem = () => { const m = {}; for (let s = 0; s < c.size; s++) { const i = c.getItem(s); if (i) m[i.typeId.replace(/^\w+:/, "")] = (m[i.typeId.replace(/^\w+:/, "")] ?? 0) + i.amount; } return JSON.stringify(m); };
  const fabricar = (resultado, vezes) => espiar(`(()=>{const A=M["armazenamento/autocraft"],R=[...A.RECEITA.values()],q=(i)=>R.find((r)=>r.resultado===i),r=A.fabricar(${la(t, T)},[${la(t, C)}.getComponent("minecraft:inventory").container],[q("cl:pedra_viagem")],q("${resultado}"),${vezes},j);return typeof r==="string"?r:[...r]})()`, j);
  const TUDO = [["minecraft:chiseled_sandstone", 96], ["minecraft:purple_dye", 32], ["minecraft:emerald", 32], ["minecraft:ender_pearl", 16]];
  await t.idle(2);
  encher(TUDO);
  energia(15);
  const antes = tem();
  r.semEnergia = [await fabricar("cl:pedra_caminho_arenito", 16), tem() === antes, cargaBat(t, B)]; // pede 32 E
  r.oito = [await fabricar("cl:pedra_caminho_arenito", 4), tem(), cargaBat(t, B)]; // 4 pedras de viagem + 4 pedras de caminho = 8 E
  energia(15);
  encher(TUDO.map(([id, n]) => [id, id.endsWith("pearl") ? 3 : n]));
  const antes2 = tem();
  r.falta = [await fabricar("cl:pedra_caminho_arenito", 4), tem() === antes2, cargaBat(t, B)];
  encher([["minecraft:cocoa_beans", 3], ["minecraft:sugar", 2], ["cl:massa_torta", 1]]);
  for (let k = 0; k < 3; k++) c.addItem(new ItemStack("minecraft:milk_bucket", 1));
  r.torta = [await fabricar("cl:torta_chocolate", 1), tem()];
  encher([["minecraft:purple_dye", 2], ["minecraft:ender_pearl", 1]]);
  const minha = new ItemStack("minecraft:emerald", 2);
  minha.nameTag = "Minha";
  c.addItem(minha);
  r.comNome = await fabricar("cl:pedra_viagem", 1);
  log(`autofab: ${JSON.stringify(r)}`);
  t.assert(r.semEnergia[0] === "energia" && r.semEnergia[1] && r.semEnergia[2] === 15, "sem energia bastante, gastou itens ou energia");
  t.assert(r.oito[0] === "ok" && r.oito[2] === 7 && JSON.parse(r.oito[1]).pedra_caminho_arenito === 4 && JSON.parse(r.oito[1]).emerald === 24 && !JSON.parse(r.oito[1]).pedra_viagem, `a receita dentro da receita não fechou: ${r.oito}`);
  t.assert(r.falta[0]?.[0]?.[0] === "minecraft:ender_pearl" && r.falta[1] && r.falta[2] === 15, `com ingrediente faltando, algo saiu: ${JSON.stringify(r.falta)}`);
  t.assert(r.torta[0] === "ok" && JSON.parse(r.torta[1]).bucket === 3 && JSON.parse(r.torta[1]).torta_chocolate === 1, `os baldes do leite não voltaram: ${r.torta}`);
  t.assert(Array.isArray(r.comNome), "usou um item com nome próprio");
  t.succeed();
});

// Estruturas de vários blocos: crescer não apaga o que há dentro, rotor devolve as pás, controlador do reator devolve o combustível,
// e um Cano ligado a duas válvulas do mesmo tanque manda a água para fora.
teste("mb_regras", 700, async (t) => {
  const j = robo(t, { x: 7.5, y: 2, z: 7.5 }), cmd = comando(j, "mb_regras"), dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {};
  const V = { x: 2, y: 2, z: 1 };
  caixaOca(t, { x: 0, y: 1, z: 0 }, { x: 2, y: 3, z: 2 }, "cl:tanque_dinamico", { "2,2,1": "cl:valvula_dinamica" });
  await t.idle(5);
  cmd(`scriptevent cl:teste_mb formar ${emMundo(t, V)}`);
  await t.idle(3);
  cmd(`scriptevent cl:teste_mb por mb 5000 water ${emMundo(t, V)}`);
  await t.idle(3);
  const ver = () => espiar(`(()=>{const m=M["maquinas/mekanism_multiblocos"].estruturaEm(${MUNDO},${onde(t, V)});return m?[m.b.y-m.a.y+1,m.s.mb??0]:null})()`);
  r.antes = await ver();
  dim.setBlockType(w({ x: 1, y: 3, z: 1 }), "minecraft:air"); // uma máquina tira o meio do teto: desmonta
  await t.idle(5);
  r.aberto = await ver();
  for (let x = 0; x <= 2; x++) for (let z = 0; z <= 2; z++) t.setBlockType("cl:tanque_dinamico", { x, y: 4, z }); // e o teto sobe uma camada
  await t.idle(3);
  cmd(`scriptevent cl:teste_mb formar ${emMundo(t, V)}`);
  await t.idle(5);
  r.depois = await ver();
  // Duas válvulas no mesmo Cano.
  dim.setBlockType(w({ x: 2, y: 3, z: 1 }), "cl:valvula_dinamica");
  await t.idle(5);
  cmd(`scriptevent cl:teste_mb formar ${emMundo(t, V)}`);
  for (const p of [{ x: 3, y: 2, z: 1 }, { x: 3, y: 3, z: 1 }]) t.setBlockType("cl:cano_mecanico_basico", p);
  t.setBlockType("cl:tanque_fluido_basico", { x: 4, y: 2, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 3, z: 1 });
  t.setBlockType("minecraft:chest", { x: 4, y: 1, z: 1 });
  bau(t, { x: 4, y: 3, z: 1 }).addItem(new ItemStack("minecraft:bucket", 2));
  await t.idle(5);
  cmd(`scriptevent cl:teste_mkl modo ${emMundo(t, { x: 3, y: 2, z: 1 })}`);
  // Rotor com 2 pás e Controlador do Reator com combustível, tirados por uma máquina.
  const R = { x: 1, y: 2, z: 6 }, K = { x: 4, y: 2, z: 6 };
  dim.setBlockType(w(R), "cl:rotor_turbina");
  dim.setBlockType(w(K), "cl:controlador_reator");
  await espiar(porDado(t, "mkr", R, 2));
  await espiar(`(()=>{const v=(x)=>({x,y:0,z:0});M["util/dados"].gravarEm("reator",${MUNDO},${onde(t, K)},{ok:false,min:v(0),max:v(0),barras:0,mod:1,colunas:[],portas:[],tomadas:[],refri:[],comb:70500,cian:2000,ligado:true,ultimo:0,agua:0})})()`);
  await espiar(`(${MUNDO}.runCommand("setblock ${emMundo(t, R)} air destroy"),${MUNDO}.runCommand("setblock ${emMundo(t, K)} air destroy"),1)`);
  await t.idle(4);
  r.pas = noChao(t, R, 2.5, "cl:pa_turbina_mk");
  r.rotor = noChao(t, R, 2.5, "cl:rotor_turbina");
  r.yello = noChao(t, K, 2.5, "cl:lingote_yellorium");
  r.cian = noChao(t, K, 2.5, "cl:lingote_cianita");
  limpar(t);
  await t.idle(240);
  r.baldes = noBau(bau(t, { x: 4, y: 1, z: 1 }), "minecraft:water_bucket");
  log(`mb_regras: ${JSON.stringify(r)}`);
  t.assert(`${r.antes}` === "3,5000" && r.aberto === null, `o tanque 3×3×3 não formou, ou não desmontou ao abrir: ${r.antes} / ${r.aberto}`);
  t.assert(`${r.depois}` === "4,5000", `ao crescer, o tanque perdeu a água: ${r.depois}`);
  t.assert(r.pas === 2 && r.rotor === 1, `o rotor perdeu as pás: ${r.pas}`);
  t.assert(r.yello === 70 && r.cian === 2, `o Controlador do Reator perdeu o combustível: ${r.yello} e ${r.cian}`);
  t.assert(r.baldes >= 1, "o Cano ligado a duas válvulas do mesmo tanque não levou a água para fora");
  t.succeed();
});

// Química: o Infusor gasta os cilindros que servem de entrada e de saída, e o barril radioativo cai uma vez só.
teste("quimica_regras", 1500, async (t) => {
  const dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {}, I = { x: 1, y: 2, z: 1 };
  t.setBlockType("minecraft:chest", { ...I, y: 1 });
  t.setBlockType("cl:infusor_quimico", I);
  t.setBlockType("minecraft:chest", { ...I, y: 3 });
  bateriasEm(t, { x: 2, y: 2, z: 1 }, { x: 0, y: 2, z: 1 });
  for (const id of ["cl:cilindro_trioxido_enxofre", "cl:cilindro_vapor_agua"]) bau(t, { ...I, y: 3 }).addItem(new ItemStack(id, 1)); // 100 mB por ciclo: 10 ciclos
  const B = { x: 5, y: 2, z: 5 };
  dim.setBlockType(w(B), "cl:barril_residuos_radioativos");
  await t.idle(2);
  await espiar(porDado(t, "mkbr", B, { q: "nuclear_waste", mb: 5000 }));
  await espiar(`${MUNDO}.runCommand("setblock ${emMundo(t, B)} air destroy")`);
  await t.idle(4);
  const b = caidosEm(t, B, 3).filter(([i]) => i.typeId === "cl:barril_residuos_radioativos");
  r.barris = `${b.length}/${b.filter(([i]) => comCodigo(i)).length}`;
  for (let k = 0; k < 66; k++) {
    await t.idle(20);
    r.acido = noBau(bau(t, { ...I, y: 1 }), "cl:cilindro_acido_sulfurico");
    if (r.acido) break;
  }
  await t.idle(20);
  const c = bau(t, { ...I, y: 1 });
  r.saida = [];
  for (let s = 0; s < c.size; s++) if (c.getItem(s)) r.saida.push(`${c.getItem(s).typeId}×${c.getItem(s).amount}`);
  log(`quimica_regras: ${JSON.stringify(r)}`);
  t.assert(r.barris === "1/1", `o barril radioativo caiu ${r.barris}`);
  t.assert(r.acido === 1 && noBau(c, "cl:cilindro_trioxido_enxofre") === 0, `o Infusor devolveu o cilindro cheio sem usar: ${r.saida}`);
  t.succeed();
});

// QIO: item que empilha até 16 e baú de destino quase cheio (o Exportador apagava 48 de cada 64); caixa de shulker cheia fica no baú.
teste("qio_pilhas", 700, async (t) => {
  const j = robo(t, { x: 7.5, y: 2, z: 7.5 }), cmd = comando(j, "qio_pilhas"), P = "minecraft:ender_pearl", r = {};
  const norte = (id, p) => t.setBlockPermutation(BlockPermutation.resolve(id, { "minecraft:cardinal_direction": "north" }), p);
  const A = { x: 1, y: 2, z: 1 }, B = { x: 4, y: 2, z: 1 }, Q = { x: 6, y: 2, z: 0 }, I = { x: 1, y: 2, z: 0 }, E = { x: 4, y: 2, z: 0 };
  t.setBlockType("cl:matriz_unidades_qio", Q);
  t.setBlockType("minecraft:chest", A);
  t.setBlockType("minecraft:chest", B);
  for (let k = 0; k < 4; k++) bau(t, A).addItem(new ItemStack(P, 16));
  j.runCommand(`setblock ${emMundo(t, { x: 7, y: 2, z: 3 })} undyed_shulker_box`);
  await t.idle(3);
  bau(t, { x: 7, y: 2, z: 3 }).addItem(new ItemStack("minecraft:diamond", 5));
  j.runCommand(`setblock ${emMundo(t, { x: 7, y: 2, z: 3 })} air destroy`);
  await t.idle(4);
  const caixa = caidosEm(t, { x: 7, y: 2, z: 3 }, 4).find(([i]) => i.typeId.endsWith("shulker_box"));
  if (caixa) bau(t, A).addItem(caixa[0]);
  limpar(t);
  for (let k = 0; k < 25; k++) bau(t, B).setItem(k, new ItemStack("minecraft:cobblestone", 64)); // sobram 2 espaços: 32 pérolas
  norte("cl:importador_qio", I);
  norte("cl:exportador_qio", E);
  await t.idle(5);
  cmd(`scriptevent cl:teste_qio freq pilhas ${emMundo(t, Q)}`);
  cmd(`scriptevent cl:teste_qio disco cl:unidade_qio_base ${emMundo(t, Q)}`);
  cmd(`scriptevent cl:teste_qio freq pilhas ${emMundo(t, I)}`);
  cmd(`scriptevent cl:teste_qio freq pilhas ${emMundo(t, E)}`);
  cmd(`scriptevent cl:teste_qio filtro ${P} ${emMundo(t, E)}`);
  await t.idle(240);
  r.cheio = noBau(bau(t, B), P);
  for (let k = 0; k < 25; k++) bau(t, B).setItem(k, undefined);
  await t.idle(200);
  r.depois = noBau(bau(t, B), P);
  r.sobrou = noBau(bau(t, A), P);
  r.caixa = noBau(bau(t, A), "minecraft:undyed_shulker_box");
  j.runCommand("clear @s");
  for (let s = 0; s < 27; s++) { const i = bau(t, A).getItem(s); if (i?.typeId.endsWith("shulker_box")) { j.getComponent("minecraft:inventory").container.setItem(0, i); break; } }
  j.selectedSlotIndex = 0;
  j.useItemInSlotOnBlock(0, { x: 5, y: 1, z: 6 }, Direction.Up);
  await t.idle(4);
  r.dentro = /shulker/.test(t.getBlock({ x: 5, y: 2, z: 6 }).typeId) ? noBau(bau(t, { x: 5, y: 2, z: 6 }), "minecraft:diamond") : -1;
  log(`qio_pilhas: ${JSON.stringify(r)}`);
  t.assert(r.cheio === 32, `com 2 espaços livres, o Exportador pôs ${r.cheio} pérolas (cabem 32)`);
  t.assert(r.depois === 64 && r.sobrou === 0, `das 64 pérolas, saíram ${r.depois}`);
  t.assert(r.caixa === 1 && r.dentro === 5, "a QIO levou (ou esvaziou) a caixa de shulker cheia");
  t.succeed();
});

// Robit: cheio, deixa no chão o que não coube; morto, volta como item com a energia que tinha.
teste("robit_regras", 500, async (t) => {
  const j = robo(t, { x: 6.5, y: 2, z: 6.5 }), dim = t.getDimension(), C = { x: 2, y: 2, z: 2 }, r = {};
  const inv = j.getComponent("minecraft:inventory").container, E = "minecraft:emerald", achar = () => dim.getEntities({ type: "cl:robit", location: t.worldLocation({ x: 4, y: 2, z: 4 }), maxDistance: 9 });
  t.setBlockType("cl:carregador_chao", C);
  const nascer = async () => { j.selectedSlotIndex = 0; comando(j, "robit_regras")(`scriptevent cl:teste_robit nascer ${emMundo(t, C)}`); await t.idle(6); };
  inv.setItem(0, new ItemStack("cl:robit", 1));
  await nascer();
  const [a] = achar();
  t.assert(!!a, "o Robit não nasceu");
  const c = a.getComponent("minecraft:inventory").container;
  for (let s = 0; s < c.size - 1; s++) c.setItem(s, new ItemStack("minecraft:cobblestone", 64));
  c.setItem(c.size - 1, new ItemStack(E, 60));
  await espiar(`(world.getEntity("${a.id}").setDynamicProperty("mk_e",43210),1)`);
  dim.spawnItem(new ItemStack(E, 10), a.location);
  await t.idle(45);
  r.dentro = noBau(c, E);
  r.chao = noChao(t, { x: 4, y: 2, z: 4 }, 9, E);
  limpar(t);
  c.clearAll();
  r.energia = await espiar(`world.getEntity("${a.id}").getDynamicProperty("mk_e")`);
  a.kill();
  await t.idle(3);
  const itens = caidosEm(t, { x: 4, y: 2, z: 4 }, 9).filter(([i]) => i.typeId === "cl:robit");
  r.itens = itens.length;
  if (itens[0]) inv.setItem(0, itens[0][0].clone());
  limpar(t);
  await t.idle(25);
  await nascer();
  const [b] = achar().filter((e) => e.id !== a.id);
  r.voltou = b ? await espiar(`world.getEntity("${b.id}").getDynamicProperty("mk_e")`) : null;
  b?.remove();
  log(`robit_regras: ${JSON.stringify(r)}`);
  t.assert(r.dentro === 64 && r.chao === 6, `de 70 esmeraldas, ficaram ${r.dentro} no Robit e ${r.chao} no chão`);
  t.assert(r.itens === 1 && Math.abs(r.voltou - r.energia) <= 30, `o Robit morto voltou com ${r.voltou} de energia (tinha ${r.energia})`);
  t.succeed();
});

// Caixa de Papelão: leva o bloco com tudo (até a 1.63.3 apagava o bloco), e recusa o que não sabe levar.
teste("caixa_papelao", 400, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 5.5 }), inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {};
  const EQ = 'M["maquinas/mekanism_equipamentos"]', nova = () => { inv.clearAll(); inv.setItem(0, new ItemStack("cl:caixa_papelao", 1)); j.selectedSlotIndex = 0; };
  const cheia = () => { for (let s = 0; s < inv.size; s++) if (inv.getItem(s)?.typeId === "cl:caixa_papelao" && comCodigo(inv.getItem(s))) return s; return -1; };
  const sul = BlockPermutation.resolve("minecraft:chest", { "minecraft:cardinal_direction": "south" });
  // Baú com diamantes e um item encantado.
  const B = { x: 1, y: 2, z: 2 }, N = { x: 6, y: 2, z: 6 };
  dim.setBlockPermutation(w(B), sul);
  await t.idle(2);
  bau(t, B).setItem(3, new ItemStack("minecraft:diamond", 10));
  const espada = new ItemStack("minecraft:iron_sword", 1);
  espada.getComponent("minecraft:enchantable").addEnchantment({ type: EnchantmentTypes.get("sharpness"), level: 3 });
  bau(t, B).setItem(26, espada);
  nova();
  r.pegou = await espiar(`${EQ}.encaixotar(j,${la(t, B)})`, j);
  await t.idle(3);
  r.lugar = t.getBlock(B).typeId;
  r.chao = caidosEm(t, B, 5).length;
  let s = cheia();
  r.cheia = s >= 0;
  if (s > 0) { inv.moveItem(s, 0, inv); s = 0; }
  j.selectedSlotIndex = 0;
  j.useItemInSlotOnBlock(0, { ...N, y: 1 }, Direction.Up);
  await t.idle(5);
  r.voltou = t.getBlock(N).typeId;
  const c = t.getBlock(N).getComponent("minecraft:inventory")?.container;
  r.itens = `${c?.getItem(3)?.typeId}×${c?.getItem(3)?.amount}, ${c?.getItem(26)?.getComponent("minecraft:enchantable")?.getEnchantments().map((e) => `${e.type.id}${e.level}`)}`;
  r.gastou = cheia() < 0;
  // Baú duplo é recusado: ao tirar uma metade, o jogo apaga os itens das duas.
  const D1 = { x: 1, y: 2, z: 7 }, D2 = { x: 2, y: 2, z: 7 };
  dim.setBlockPermutation(w(D1), sul);
  dim.setBlockPermutation(w(D2), sul);
  await t.idle(2);
  const duplo = bau(t, D1);
  for (let k = 0; k < duplo.size; k++) duplo.setItem(k, new ItemStack("minecraft:iron_ingot", 1 + k));
  nova();
  r.duplo = [duplo.size, await espiar(`${EQ}.encaixotar(j,${la(t, D1)})`, j), noBau(bau(t, D1), "minecraft:iron_ingot")];
  // O que ela recusa: bloco do add-on, porta, cama, bedrock.
  r.recusa = [];
  for (const id of ["cl:gaveta", "minecraft:bedrock", "minecraft:trial_spawner", "minecraft:wooden_door"]) {
    const p = { x: 7, y: 2, z: 1 };
    dim.setBlockType(w(p), id);
    nova();
    const foi = await espiar(`${EQ}.encaixotar(j,${la(t, p)})`, j);
    if (foi || t.getBlock(p).typeId !== id) r.recusa.push(id);
    dim.setBlockType(w(p), "minecraft:air");
    await t.idle(2);
  }
  limpar(t);
  log(`caixa_papelao: ${JSON.stringify(r)}`);
  t.assert(r.pegou === true && r.lugar === "minecraft:air" && r.cheia && r.chao === 0, "a Caixa de Papelão não guardou o baú, ou soltou os itens");
  t.assert(r.voltou === "minecraft:chest" && r.itens === "minecraft:diamond×10, sharpness3" && r.gastou, `o baú voltou diferente: ${r.voltou} com ${r.itens}`);
  t.assert(`${r.duplo}` === "54,false,1485", `a caixa mexeu num baú duplo: ${r.duplo}`);
  t.assert(!r.recusa.length, `a caixa levou o que não devia: ${r.recusa}`);
  t.succeed();
});

// Meka-Tool: Fortuna e Toque Suave viram encantamento de verdade (também na ferramenta de antes da 1.64.0) e um desliga o outro.
teste("meka_modulos", 700, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 2.5 }), inv = j.getComponent("minecraft:inventory").container, cmd = comando(j, "meka_modulos"), r = {};
  const enc = () => { const i = inv.getItem(0), c = i?.getComponent("minecraft:enchantable"); return (c?.getEnchantments() ?? []).map((e) => `${e.type.id}${e.level}`).sort().join(); };
  inv.setItem(0, new ItemStack("cl:ferramenta_meka", 1));
  j.selectedSlotIndex = 0;
  await t.idle(3);
  for (let k = 0; k < 3; k++) { cmd("scriptevent cl:teste_equip mod cl:modulo_fortuna"); await t.idle(2); }
  cmd("scriptevent cl:teste_equip carregar");
  await t.idle(30);
  r.fortuna = enc();
  cmd("scriptevent cl:teste_equip mod cl:modulo_toque_suave");
  await t.idle(30);
  r.suave = enc();
  // Com o Toque Suave, o minério do jogo cai inteiro; os 8 do veio também.
  cmd("scriptevent cl:teste_equip mod cl:modulo_veio");
  cmd("scriptevent cl:teste_equip carregar");
  for (let x = 3; x <= 5; x++) for (let y = 2; y <= 3; y++) t.setBlockType("minecraft:coal_ore", { x, y, z: 5 });
  await t.idle(25);
  r.quebrou = await quebrarJa(t, j, { x: 4, y: 3, z: 5 }, Direction.North);
  await t.idle(20);
  let minerio = noChao(t, { x: 4, y: 2, z: 4 }, 9, "minecraft:coal_ore") + quantos(j, "minecraft:coal_ore");
  r.minerio = `${minerio}, carvão ${noChao(t, { x: 4, y: 2, z: 4 }, 9, "minecraft:coal") + quantos(j, "minecraft:coal")}`;
  cmd("scriptevent cl:teste_equip tirar cl:modulo_toque_suave");
  await t.idle(30);
  r.voltou = enc();
  // Módulo de Ataque: cada unidade soma 4 no golpe.
  const golem = t.spawn("minecraft:iron_golem", { x: 4.5, y: 2, z: 4.5 }), vida = golem.getComponent("minecraft:health");
  for (const e of ["weakness", "slowness"]) golem.addEffect(e, 2000, { amplifier: 100, showParticles: false });
  const bater = async () => { const a = vida.currentValue; j.lookAtEntity(golem); j.attackEntity(golem); await t.idle(14); return Math.round((a - vida.currentValue) * 10) / 10; };
  await t.idle(5);
  const sem = await bater();
  cmd("scriptevent cl:teste_equip mod cl:modulo_ataque");
  await t.idle(25);
  const com = await bater();
  r.ataque = [sem, com];
  golem.remove();
  limpar(t);
  log(`meka_modulos: ${JSON.stringify(r)}`);
  t.assert(r.fortuna === "fortune3", `Fortuna: ${r.fortuna}`);
  t.assert(r.suave === "silk_touch1", `Toque Suave: ${r.suave}`);
  t.assert(r.quebrou && minerio === 6 && r.minerio.endsWith("carvão 0"), `o veio com Toque Suave deu ${r.minerio}`);
  t.assert(r.voltou === "fortune3", `sem o Toque Suave, a Fortuna não voltou: ${r.voltou}`);
  t.assert(com - sem === 4, `o Módulo de Ataque somou ${com - sem} (devia ser 4)`);
  t.succeed();
});

// Tanque de Mergulho: encher agachado não duplica o tanque nem apaga o peitoral que estava vestido.
teste("mergulho", 200, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 4.5 }), inv = j.getComponent("minecraft:inventory").container, eq = j.getComponent("minecraft:equippable"), r = {};
  eq.setEquipment(EquipmentSlot.Chest, new ItemStack("minecraft:iron_chestplate", 1));
  inv.setItem(0, new ItemStack("cl:tanque_mergulho", 1));
  inv.setItem(5, new ItemStack("cl:cilindro_oxigenio", 3));
  j.selectedSlotIndex = 0;
  await t.idle(5);
  j.isSneaking = true;
  await t.idle(3);
  j.useItemInSlot(0);
  await t.idle(8);
  j.isSneaking = false;
  const peito = eq.getEquipment(EquipmentSlot.Chest);
  const conta = (id) => quantos(j, id) + (peito?.typeId === id ? 1 : 0);
  r.tanques = conta("cl:tanque_mergulho");
  r.peitorais = conta("minecraft:iron_chestplate");
  r.cilindros = `${quantos(j, "cl:cilindro_oxigenio")}+${quantos(j, "cl:cilindro_vazio")}`;
  r.o2 = await espiar(`(()=>{const e=j.getComponent("minecraft:equippable"),i=[e.getEquipment("Mainhand"),e.getEquipment("Chest")].find((x)=>x?.typeId==="cl:tanque_mergulho");return i?.getDynamicProperty("mk_o2")??0})()`, j);
  log(`mergulho: ${JSON.stringify(r)}`);
  t.assert(r.tanques === 1 && r.peitorais === 1, `ficaram ${r.tanques} tanques e ${r.peitorais} peitorais`);
  t.assert(r.cilindros === "0+3" && r.o2 === 3000, `o oxigênio não foi todo para o tanque: ${r.cilindros}, ${r.o2} mB`);
  t.succeed();
});

// ---------- 1.64.0: Tinkers ----------
/** Põe no espaço `slot` do robô uma ferramenta do Tinkers com estes modificadores (e outras propriedades). */
const ferramentaTc = (j, slot, id, mods = {}, mais = {}) => espiar(`(()=>{const c=j.getComponent("minecraft:inventory").container,i=new mc.ItemStack("${id}",1),F=M["tinkers/ferramenta"];F.durabilidade(i);const p=${JSON.stringify({ "tc:mods": JSON.stringify(mods), ...mais })};for(const k in p)i.setDynamicProperty(k,p[k]);F.atualizar(i);c.setItem(${slot},i);return 1})()`, j);
const durTc = (j, slot) => espiar(`M["tinkers/ferramenta"].durabilidade(j.getComponent("minecraft:inventory").container.getItem(${slot})).dur`, j);

// Ferramentas que quebram em área: arenito inteiro, baú do tesouro intocado, Toque Suave que não mexe no que já estava no chão,
// foice que não perde a colheita.
teste("tc_area", 1500, async (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 1.5 }), dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {}, inv = j.getComponent("minecraft:inventory").container;
  const parede = (x0, id) => { for (let x = x0; x < x0 + 3; x++) for (let y = 2; y <= 4; y++) dim.setBlockType(w({ x, y, z: 4 }), id); };
  const total = (id) => noChao(t, { x: 4, y: 2, z: 4 }, 10, id) + quantos(j, id);
  const novo = async () => { inv.clearAll(); limpar(t, { x: 4, y: 2, z: 4 }, 10); await t.idle(2); };
  // Marreta 3×3 no arenito, com o Baú do Tesouro da Lua num canto.
  parede(0, "minecraft:sandstone");
  dim.setBlockType(w({ x: 0, y: 2, z: 4 }), "cl:bau_tesouro");
  await ferramentaTc(j, 0, "cl:marreta_cobalto");
  j.selectedSlotIndex = 0;
  await t.idle(5);
  r.ok1 = await quebrarJa(t, j, { x: 1, y: 3, z: 4 }, Direction.North);
  r.arenito = total("minecraft:sandstone");
  r.tesouro = t.getBlock({ x: 0, y: 2, z: 4 }).typeId;
  dim.setBlockType(w({ x: 0, y: 2, z: 4 }), "minecraft:air");
  await novo();
  // Pedra com Seda, e um diamante que já estava no chão ao lado.
  j.teleport(t.worldLocation({ x: 5.5, y: 2, z: 1.5 }));
  parede(4, "minecraft:stone");
  await ferramentaTc(j, 0, "cl:marreta_cobalto", { seda: 1 });
  await t.idle(5);
  t.spawnItem(new ItemStack("minecraft:diamond", 1), { x: 5.5, y: 2.5, z: 3.2 });
  r.ok2 = await quebrarJa(t, j, { x: 5, y: 3, z: 4 }, Direction.North);
  r.pedra = total("minecraft:stone");
  r.pedregulho = total("minecraft:cobblestone");
  r.diamante = total("minecraft:diamond");
  await novo();
  // Vidro com Seda: um só.
  dim.setBlockType(w({ x: 5, y: 2, z: 4 }), "minecraft:glass");
  await ferramentaTc(j, 0, "cl:picareta_cobalto", { seda: 1 });
  await t.idle(5);
  r.ok3 = await quebrarJa(t, j, { x: 5, y: 2, z: 4 }, Direction.North);
  r.vidro = total("minecraft:glass");
  await novo();
  // Fundição automática num baú com 64 toras: o que estava dentro cai como estava.
  dim.setBlockType(w({ x: 5, y: 2, z: 4 }), "minecraft:chest");
  await t.idle(2);
  bau(t, { x: 5, y: 2, z: 4 }).addItem(new ItemStack("minecraft:oak_log", 64));
  await ferramentaTc(j, 0, "cl:machadinha_cobalto", { autofundir: 1 });
  await t.idle(5);
  r.ok4 = await quebrarJa(t, j, { x: 5, y: 2, z: 4 }, Direction.North);
  r.toras = total("minecraft:oak_log");
  await novo();
  // Foice em 9 trigos maduros (a área é 3×3×3 para a frente).
  j.teleport(t.worldLocation({ x: 5.5, y: 2, z: 1.5 }));
  for (let x = 4; x <= 6; x++) for (let z = 4; z <= 6; z++) {
    dim.setBlockType(w({ x, y: 1, z }), "minecraft:farmland");
    dim.setBlockPermutation(w({ x, y: 2, z }), BlockPermutation.resolve("minecraft:wheat", { growth: 7 }));
  }
  await ferramentaTc(j, 0, "cl:foice_cobalto");
  await t.idle(5);
  r.ok5 = await quebrarJa(t, j, { x: 5, y: 2, z: 4 }, Direction.North);
  r.trigo = total("minecraft:wheat");
  log(`tc_area: ${JSON.stringify(r)}`);
  t.assert(r.ok1 && r.arenito === 8 && r.tesouro === "cl:bau_tesouro", `marreta no arenito: ${r.arenito} de 8, baú do tesouro: ${r.tesouro}`);
  t.assert(r.ok2 && r.pedra === 9 && r.pedregulho === 0 && r.diamante === 1, `Seda na pedra: ${r.pedra} pedras, ${r.pedregulho} pedregulhos, ${r.diamante} diamante`);
  t.assert(r.ok3 && r.vidro === 1, `Seda no vidro: ${r.vidro}`);
  t.assert(r.ok4 && r.toras === 64, `o baú com 64 toras soltou ${r.toras}`);
  t.assert(r.ok5 && r.trigo >= 9, `a foice colheu ${r.trigo} de 9`);
  t.succeed();
});

// Durabilidade do Tinkers: quebrada, fica na mão e bate como mão vazia; o machado para no fim da durabilidade; Remendo conserta.
teste("tc_durabilidade", 900, async (t) => {
  const j = robo(t, { x: 2.5, y: 2, z: 2.5 }), dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {}, inv = j.getComponent("minecraft:inventory").container;
  const golem = t.spawn("minecraft:iron_golem", { x: 2.5, y: 2, z: 4.5 }), vida = golem.getComponent("minecraft:health");
  for (const e of ["weakness", "slowness"]) golem.addEffect(e, 4000, { amplifier: 100, showParticles: false });
  const bater = async (n) => { let maior = 0; for (let k = 0; k < n; k++) { const a = vida.currentValue; j.lookAtEntity(golem); j.attackEntity(golem); await t.idle(14); maior = Math.max(maior, a - vida.currentValue); } return Math.round(maior * 10) / 10; };
  j.selectedSlotIndex = 0;
  // Dano a mais no mesmo golpe: Afiado V soma 5 (até a 1.63.3, o segundo dano do mesmo golpe se perdia).
  await ferramentaTc(j, 0, "cl:espada_larga_cobalto");
  await t.idle(5);
  r.sem = await bater(1);
  await ferramentaTc(j, 0, "cl:espada_larga_cobalto", { afiado: 5 });
  await t.idle(5);
  r.com = await bater(1);
  // Quebrada: 6 golpes, ainda na mão, 1 de dano no máximo.
  await ferramentaTc(j, 0, "cl:espada_larga_cobalto", { afiado: 5 }, { "tc:dur": 0 });
  await t.idle(5);
  r.quebrada = await bater(6);
  r.naMao = inv.getItem(0)?.typeId;
  golem.remove();
  // Machado Largo com 3 de durabilidade numa coluna de 6 toras.
  for (let y = 2; y <= 7; y++) dim.setBlockType(w({ x: 6, y, z: 4 }), "minecraft:oak_log");
  j.teleport(t.worldLocation({ x: 6.5, y: 2, z: 2 }));
  await ferramentaTc(j, 0, "cl:machado_largo_cobalto", {}, { "tc:dur": 3 });
  await t.idle(5);
  await quebrarJa(t, j, { x: 6, y: 2, z: 4 }, Direction.North);
  r.toras = 0;
  for (let y = 2; y <= 7; y++) if (t.getBlock({ x: 6, y, z: 4 }).typeId === "minecraft:oak_log") r.toras++;
  r.dur = await durTc(j, 0);
  log(`tc_durabilidade: ${JSON.stringify(r)}`);
  t.assert(Math.abs(r.com - r.sem - 5) <= 0.1, `Afiado V somou ${r.com - r.sem} (devia ser 5)`);
  t.assert(r.quebrada <= 1 && r.naMao === "cl:espada_larga_cobalto", `quebrada: ${r.quebrada} de dano, na mão: ${r.naMao}`);
  t.assert(r.toras >= 3 && r.toras < 6 && r.dur === 0, `o machado com 3 de durabilidade deixou ${r.toras} toras (durabilidade ${r.dur})`);
  t.succeed();
});

// Mochila de Porco: o bicho volta inteiro (Robit com itens e energia, burro com baú), e a mochila de antes da 1.64.0 ainda solta o dela.
teste("porco", 500, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 2.5 }), inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), r = {};
  const perto = (tipo) => dim.getEntities({ type: tipo, location: t.worldLocation({ x: 4, y: 2, z: 4 }), maxDistance: 9 });
  const usar = async () => { j.useItemInSlot(0); await t.idle(15); };
  const Pad = { x: 4, y: 1, z: 5 };
  inv.setItem(0, new ItemStack("cl:robit", 1));
  j.selectedSlotIndex = 0;
  dim.setBlockType(t.worldBlockLocation(Pad), "cl:carregador_chao");
  await t.idle(3);
  comando(j, "porco")(`scriptevent cl:teste_robit nascer ${emMundo(t, Pad)}`);
  await t.idle(5);
  const [a] = perto("cl:robit");
  t.assert(!!a, "o Robit não nasceu");
  await espiar(`(world.getEntity("${a.id}").setDynamicProperty("mk_segue",false),1)`);
  a.nameTag = "Zé";
  a.getComponent("minecraft:inventory").container.setItem(2, new ItemStack("minecraft:emerald", 10));
  dim.setBlockType(t.worldBlockLocation(Pad), "minecraft:stone"); // sem o carregador, a energia não muda
  await espiar(`(world.getEntity("${a.id}").setDynamicProperty("mk_e",7777),1)`);
  inv.setItem(0, new ItemStack("cl:mochila_porco", 1));
  j.lookAtEntity(a);
  await usar();
  r.guardou = perto("cl:robit").length === 0;
  j.lookAtBlock({ x: 4, y: 1, z: 5 });
  await usar();
  const [b] = perto("cl:robit");
  r.robit = b ? [b.nameTag, noBau(b.getComponent("minecraft:inventory").container, "minecraft:emerald"), await espiar(`(()=>{const e=world.getEntity("${b.id}");return [e.getDynamicProperty("mk_e"),e.getDynamicProperty("mk_dono")===j.id]})()`, j)] : null;
  b?.remove();
  // Mochila antiga: "tipo|nome".
  await espiar(`(()=>{const c=j.getComponent("minecraft:inventory").container,i=new mc.ItemStack("cl:mochila_porco",1);i.setDynamicProperty("cl:bicho","minecraft:pig|Bacon");c.setItem(0,i);return 1})()`, j);
  j.lookAtBlock({ x: 4, y: 1, z: 5 });
  await usar();
  const [p] = perto("minecraft:pig");
  r.antiga = p?.nameTag;
  p?.remove();
  log(`porco: ${JSON.stringify(r)}`);
  t.assert(r.guardou && JSON.stringify(r.robit) === '["Zé",10,[7777,true]]', `o Robit voltou diferente: ${JSON.stringify(r.robit)}`);
  t.assert(r.antiga === "Bacon", "a mochila de antes da 1.64.0 perdeu o bicho");
  t.succeed();
});

// As 98 plantações: todas crescem e dão a colheita e a semente (até a 1.63.3, só 12). E a Rocha de Meteorito posta não dá saque de novo.
teste("colheita_hc", 600, async (t) => {
  const dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), erros = [], r = {};
  const total = await espiar('M["harvest/gerado"].CULTURAS.length'), lista = [];
  while (lista.length < total) lista.push(...(await espiar(`M["harvest/gerado"].CULTURAS.slice(${lista.length},${lista.length + 14}).map((c)=>[c.planta,c.semente,c.produto])`)));
  const lugares = [];
  for (let x = 0; x < 7; x += 2) for (let z = 0; z < 7; z += 2) lugares.push({ x, y: 2, z });
  for (const p of lugares) dim.setBlockType(w({ ...p, y: 1 }), "minecraft:farmland");
  for (let k = 0; k < lista.length; k += lugares.length) {
    const lote = lista.slice(k, k + lugares.length);
    lote.forEach(([id], n) => dim.setBlockType(w(lugares[n]), id));
    await t.idle(2);
    const ks = JSON.stringify(lote.map((_, n) => { const p = w(lugares[n]); return [p.x, p.y, p.z]; }));
    const cresceu = await espiar(`${ks}.map(([x,y,z])=>{const b=${MUNDO}.getBlock({x,y,z}),P=M["blocos/plantacao"];P.crescerPlantacao(b,1);P.crescerPlantacao(b,1);const e=b.permutation.getState("cl:estagio");${MUNDO}.runCommand("setblock "+x+" "+y+" "+z+" air destroy");return e})`);
    await t.idle(3);
    lote.forEach(([id, semente, produto], n) => {
      const cai = caidosEm(t, { x: lugares[n].x + 0.5, y: 2.5, z: lugares[n].z + 0.5 }, 1.4).map(([i]) => i);
      const n1 = cai.filter((i) => i.typeId === produto).reduce((a, i) => a + i.amount, 0), n2 = cai.filter((i) => i.typeId === semente).length;
      if (cresceu[n] !== 2 || !n1 || (!n2 && semente !== produto)) erros.push(`${id}: estágio ${cresceu[n]}, ${n1} de colheita, ${n2} de semente`);
    });
    limpar(t);
  }
  // Rocha de Meteorito: 8 postas (cl:caido falso) e 8 caídas do céu.
  for (const [nome, caido] of [["posta", false], ["caida", true]]) {
    for (let x = 0; x < 8; x++) { const p = w({ x, y: 2, z: 3 }); dim.setBlockPermutation(p, BlockPermutation.resolve("cl:meteorito", { "cl:caido": caido })); dim.runCommand(`setblock ${p.x} ${p.y} ${p.z} air destroy`); }
    await t.idle(4);
    const cai = caidosEm(t, { x: 4, y: 2, z: 3 }, 8).map(([i]) => i);
    r[nome] = [cai.filter((i) => i.typeId === "cl:meteorito").reduce((a, i) => a + i.amount, 0), cai.filter((i) => i.typeId !== "cl:meteorito").length];
    limpar(t);
  }
  log(`colheita_hc: ${lista.length} plantações, erros: ${erros.join(" | ") || "nenhum"}; meteorito ${JSON.stringify(r)}`);
  t.assert(!erros.length, `${erros.length} plantações com erro: ${erros.slice(0, 3).join(" | ")}`);
  t.assert(`${r.posta}` === "8,0" && r.caida[0] === 8 && r.caida[1] >= 8, `meteorito: posta ${r.posta}, caída ${r.caida}`);
  t.succeed();
});

// ---------- 1.64.0: fundição do Tinkers ----------
// Nenhum molde, peça ou osso com líquido nenhum dá um item que não existe; toda peça vira molde; mesa travada por uma versão
// antiga devolve o metal; o Ligador entrega a liga mesmo com sobra na frente; o que não cabe no Fusor vazio não trava a fila;
// quebrar solta o que dá para virar item e não deixa nada no lugar.
teste("fundicao_regras", 900, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 5.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {}, F = 'M["tinkers/fundicao"]';
  const por = (id, p) => dim.setBlockType(w(p), id);
  const tira = (p) => { const q = w(p); dim.runCommand(`setblock ${q.x} ${q.y} ${q.z} air destroy`); };
  const tocar = async (p) => { j.selectedSlotIndex = 8; j.lookAtBlock(p); j.interactWithBlock(p, Direction.Up); await t.idle(4); };
  r.naoExiste = await espiar(`(()=>{const g=M["conteudo/gerado"].DADOS_F15,P=Object.keys(g.pecas),L=[...Object.keys(g.materiais),"ouro","estanho","latao","zinco","aluminio","argila","magma","veneno","sangue_blaze","slime"],I=["cl:molde_lingote","cl:molde_pepita","cl:molde_areia_lingote","minecraft:bone","cl:osso_necrotico",...P.flatMap((p)=>["cl:molde_"+p,"cl:molde_areia_"+p,...(g.pecaMats[p]??[]).map((m)=>"cl:peca_"+p+"_"+m)])],ruim=[];let n=0;for(const i of I)for(const l of L){const x=${F}.fundir(l,i,false);if(x&&x!=="nao_serve"){n++;if(!mc.ItemTypes.get(x[0]))ruim.push(l+"+"+i)}}return [n,ruim.length,ruim.slice(0,3)]})()`);
  r.semMolde = await espiar(`(()=>{const g=M["conteudo/gerado"].DADOS_F15,l=[];for(const p of Object.keys(g.pecas))for(const m of g.pecaMats[p]??[]){const x=${F}.fundir("ouro","cl:peca_"+p+"_"+m,false);if(x==="nao_serve"||x[0]!=="cl:molde_"+p)l.push(p+"_"+m)}return l.slice(0,5)})()`);
  // Mesa travada (até a 1.63.3): Cabeça de Pá de Cobalto não existe.
  const mesa = { x: 3, y: 2, z: 4 };
  por("cl:mesa_fundicao", mesa);
  await espiar(porDado(t, "mesa", mesa, { item: "cl:molde_cabeca_pa", pronto: "cl:peca_cabeca_pa_cobalto" }));
  await t.idle(2);
  await tocar(mesa);
  r.travada = [quantos(j, "cl:lingote_cobalto")];
  await tocar(mesa);
  r.travada.push(quantos(j, "cl:molde_cabeca_pa"), await espiar(dado(t, "mesa", mesa)));
  // Ligador com sobra de estanho na frente do bronze.
  const lig = { x: 5, y: 3, z: 3 }, tor = { x: 5, y: 3, z: 4 }, mesa2 = { x: 5, y: 2, z: 4 };
  por("cl:ligador", lig);
  por("cl:torneira", tor);
  por("cl:mesa_fundicao", mesa2);
  await espiar(porDado(t, "ligador", lig, { metais: [["estanho", 96], ["bronze", 432]] }));
  await espiar(porDado(t, "mesa", mesa2, { item: "cl:molde_lingote" }));
  await tocar(tor);
  r.liga = [(await espiar(dado(t, "mesa", mesa2)))?.pronto, JSON.stringify((await espiar(dado(t, "ligador", lig)))?.metais)];
  limpar(t);
  tira(lig);
  await t.idle(3);
  r.ligador = [noChao(t, lig, 4, "cl:lingote_bronze"), noChao(t, lig, 4, "cl:lingote_estanho"), noChao(t, lig, 4, "cl:ligador"), await espiar(dado(t, "ligador", lig))];
  limpar(t);
  // Fusor: fila e metal caem; o Bloco de Slime preso sai, e o que vem depois derrete.
  const fus = { x: 1, y: 3, z: 1 }, fogo = { x: 1, y: 2, z: 1 }, cima = { x: 1, y: 4, z: 1 };
  por("cl:aquecedor", fogo);
  por("cl:fusor", fus);
  por("minecraft:chest", cima);
  await espiar(porDado(t, "aquecedor", fogo, 1600));
  await espiar(porDado(t, "fusor", fus, { metais: [], entrada: ["minecraft:slime", "minecraft:honey_bottle"] }));
  bau(t, cima).addItem(new ItemStack("minecraft:slime", 2));
  bau(t, cima).addItem(new ItemStack("minecraft:iron_ingot", 1));
  await t.idle(90);
  r.fusor = [JSON.stringify((await espiar(dado(t, "fusor", fus)))?.metais), noChao(t, fus, 5, "minecraft:slime"), noChao(t, fus, 5, "minecraft:glass_bottle"), noBau(bau(t, cima), "minecraft:slime"), await espiar(dado(t, "aquecedor", fogo))];
  por("minecraft:air", cima);
  await t.idle(1);
  limpar(t);
  await espiar(porDado(t, "fusor", fus, { metais: [["ferro", 290], ["obsidiana", 1000]], entrada: ["minecraft:raw_iron", "cl:lingote_cobalto"] }));
  tira(fus);
  await t.idle(3);
  r.quebrou = [["minecraft:iron_ingot", "minecraft:obsidian", "minecraft:raw_iron", "cl:lingote_cobalto", "cl:fusor"].map((i) => noChao(t, fus, 4, i)), await espiar(dado(t, "fusor", fus))];
  limpar(t);
  // Controlador com metal: 300 mB de Manyullyn são 2 lingotes.
  const con = { x: 6, y: 2, z: 1 };
  por("cl:controlador_fundicao", con);
  await espiar(porDado(t, "fundicao", con, { ok: false, h: 1, cap: 2592, tanques: [], drenos: [], metais: [["manyullyn", 300], ["argila", 500]] }));
  tira(con);
  await t.idle(3);
  r.controlador = [noChao(t, con, 4, "cl:lingote_manyullyn"), noChao(t, con, 4, "minecraft:clay_ball"), noChao(t, con, 4, "cl:controlador_fundicao"), await espiar(dado(t, "fundicao", con))];
  log(`fundicao_regras: ${JSON.stringify(r)}`);
  t.assert(r.naoExiste[0] > 900 && r.naoExiste[1] === 0, `a mesa promete item que não existe: ${r.naoExiste}`);
  t.assert(!r.semMolde.length, `peça que não vira molde: ${r.semMolde}`);
  t.assert(`${r.travada}` === "2,1,", `mesa travada: ${r.travada}`);
  t.assert(r.liga[0] === "cl:lingote_bronze" && r.liga[1] === '[["estanho",96],["bronze",288]]', `o Ligador não entregou o bronze: ${r.liga}`);
  t.assert(`${r.ligador}` === "2,0,1,", `Ligador quebrado: ${r.ligador}`);
  t.assert(r.fusor[0] === '[["mel",250],["ferro",144]]' && r.fusor[1] === 1 && r.fusor[2] === 1 && r.fusor[3] === 2 && r.fusor[4] === 1200, `Fusor com slime: ${r.fusor}`);
  t.assert(`${r.quebrou}` === "2,1,1,1,1,", `Fusor quebrado: ${r.quebrou}`);
  t.assert(`${r.controlador}` === "2,2,1,", `Controlador quebrado: ${r.controlador}`);
  t.succeed();
});

// ---------- 1.64.0: ar comprimido (PneumaticCraft) ----------
// A mão vazia liga e desliga o compressor; tirar um tubo não faz a pressão saltar; trocar o combustível do Líquido não cria nem
// apaga ar; a Interface só põe o que a pressão faz, devolve tudo com o baú cheio e não some com nada; item parado na câmara dura.
teste("ar_regras", 1200, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 3.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {}, A = { x: 7, y: 2, z: 1 };
  const por = (id, p) => dim.setBlockType(w(p), id);
  const tira = (p) => { const q = w(p); dim.runCommand(`setblock ${q.x} ${q.y} ${q.z} air destroy`); };
  const tocar = async (p, item, face = Direction.Up) => { if (item) inv.setItem(1, item); j.selectedSlotIndex = item ? 1 : 8; j.lookAtBlock(p); j.interactWithBlock(p, face); await t.idle(4); };
  por("cl:compressor_ar", A);
  for (const z of [2, 3, 4]) por("cl:tubo_pressao", { x: 7, y: 2, z });
  await t.idle(45);
  const comp = () => espiar(dado(t, "comp", A));
  let d = await comp();
  r.volume = [d.vol];
  await espiar(porDado(t, "comp", A, { ...d, ar: 16000 })); // 2 bar
  await t.idle(25);
  tira({ x: 7, y: 2, z: 3 });
  await t.idle(45);
  d = await comp();
  r.volume.push(d.vol, +(d.ar / d.vol).toFixed(2));
  await tocar(A);
  r.toque = [(await comp()).desligado];
  await tocar(A);
  r.toque.push((await comp()).desligado, dim.getEntities({ type: "cl:maquina_tela", location: t.worldLocation(A), maxDistance: 2 }).length);
  // Líquido: sobra de petróleo (100 s a 0,25) e um balde de biodiesel (a 0,8).
  const L = { x: 7, y: 2, z: 6 };
  por("cl:compressor_liquido", L);
  await espiar(porDado(t, "comp", L, { ar: 0, comb: 100, taxa: 0.25, desligado: true }));
  await tocar(L, new ItemStack("cl:balde_biodiesel", 1));
  d = await espiar(dado(t, "comp", L));
  r.liquido = [d.taxa, Math.round((d.comb * d.taxa * 200) / 1000), quantos(j, "minecraft:bucket")];
  // Câmara 3×3×3 com a Interface no baú.
  const V = { x: 2, y: 2, z: 1 }, B = { x: 1, y: 2, z: 3 };
  caixaOca(t, { x: 0, y: 1, z: 0 }, { x: 2, y: 3, z: 2 }, "cl:parede_camara", { "2,2,1": "cl:valvula_camara", "1,2,2": "cl:interface_camara" });
  por("minecraft:chest", B);
  await tocar(V, undefined, Direction.East);
  const min = await espiar(dado(t, "valv", V)), chave = `${MUNDO},${JSON.stringify(min)}`;
  const cam = await espiar(`M["util/dados"].lerEm("camara",${chave},null)`);
  r.camara = cam?.vol;
  const pressao = (b) => espiar(`M["util/dados"].gravarEm("camara",${chave},${JSON.stringify({ ...cam, ar: b * cam.vol })})`);
  const dentro = (id) => noChao(t, { x: 1.5, y: 2.5, z: 1.5 }, 1.2, id), c = () => bau(t, B);
  const encher = (id, n) => { for (let k = 0; k < c().size; k++) c().setItem(k, k < n ? new ItemStack(id, 64) : undefined); };
  // Sem pressão, nada entra.
  encher("minecraft:stone", 27);
  await t.idle(45);
  r.semPressao = [noBau(c(), "minecraft:stone"), dentro("minecraft:stone")];
  // Com 1,5 bar e o baú cheio: a soma não muda, e nunca há mais que duas pilhas do ingrediente lá dentro.
  await pressao(1.5);
  let mais = 0;
  for (let k = 0; k < 12; k++) { await t.idle(20); mais = Math.max(mais, dentro("minecraft:stone")); }
  const soma = () => noBau(c(), "minecraft:stone") + noBau(c(), "cl:pedra_comprimida") + dentro("minecraft:stone") + dentro("cl:pedra_comprimida");
  r.cheio = [soma(), mais, noBau(c(), "cl:pedra_comprimida") + dentro("cl:pedra_comprimida") >= 20];
  // Baú cheio de outra coisa e um produto lá dentro: espera, não some.
  await pressao(0);
  encher("minecraft:cobblestone", 27);
  limpar(t, { x: 1.5, y: 2.5, z: 1.5 }, 1.2);
  t.spawnItem(new ItemStack("cl:transistor", 16), { x: 1.5, y: 2.4, z: 1.5 });
  await t.idle(65);
  r.produto = [dentro("cl:transistor")];
  // Abre um espaço: sai para o baú.
  c().setItem(0, undefined);
  await t.idle(25);
  r.produto.push(dentro("cl:transistor"), noBau(c(), "cl:transistor"));
  // Item parado: a válvula o põe de novo (o relógio de 5 minutos do jogo recomeça).
  t.spawnItem(new ItemStack("minecraft:diamond", 3), { x: 1.5, y: 2.4, z: 1.5 });
  await t.idle(5);
  const renovar = async () => { await espiar(`M["maquinas/pneumatic"].renovarItens(${MUNDO},M["util/dados"].lerEm("camara",${chave},null))`); await t.idle(2); return caidosEm(t, { x: 1.5, y: 2.5, z: 1.5 }, 1.2).filter(([i]) => i.typeId === "minecraft:diamond").map(([i, e]) => [i.amount, e.id]); };
  const um = await renovar(), dois = await renovar();
  r.parado = [um[0]?.[0], dois[0]?.[0], um[0]?.[1] !== dois[0]?.[1], dois.length];
  log(`ar_regras: ${JSON.stringify(r)}`);
  t.assert(`${r.volume}` === "8000,6000,2", `tirar o tubo mudou a pressão: ${r.volume}`);
  t.assert(r.toque[0] === true && !r.toque[1] && r.toque[2] === 0, `o toque de mão vazia não liga e desliga: ${r.toque}`);
  t.assert(r.liquido[0] === 0.8 && Math.abs(r.liquido[1] - 1005) <= 1 && r.liquido[2] === 1, `combustível trocado: ${r.liquido}`);
  t.assert(`${r.semPressao}` === "1728,0", `a Interface pôs itens sem pressão: ${r.semPressao}`);
  t.assert(r.cheio[0] === 1728 && r.cheio[1] <= 128 && r.cheio[2], `baú cheio: ${r.cheio}`);
  t.assert(`${r.produto}` === "16,0,16", `produto na câmara com o baú cheio: ${r.produto}`);
  t.assert(`${r.parado}` === "3,3,true,1", `item parado na câmara: ${r.parado}`);
  t.succeed();
});

// ---------- 1.64.0: cozinha (Farmer's Delight) ----------
// A panela recusa o que não é ingrediente, devolve o balde quando o prato fica pronto e leva o prato pronto dentro dela; tábua,
// fogão e os dois cestos soltam o que têm; o cesto junta pilhas; banquete inteiro volta e servido deixa a tigela; ração só para
// bicho domado; palha só de trigo maduro.
teste("cozinha_regras", 1800, async (t) => {
  const j = robo(t, { x: 4.5, y: 2, z: 4.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {}, P = { x: 2, y: 2, z: 3 }; // longe do robô, que cata do chão
  const por = (id, p) => dim.setBlockType(w(p), id);
  const tira = (p) => { const q = w(p); dim.runCommand(`setblock ${q.x} ${q.y} ${q.z} air destroy`); };
  const tocar = async (p, item) => { if (item) inv.setItem(1, item); j.selectedSlotIndex = item ? 1 : 8; j.lookAtBlock(p); j.interactWithBlock(p, Direction.Up); await t.idle(3); };
  const conta = (id) => quantos(j, id) + noChao(t, { x: 4, y: 2, z: 4 }, 8, id);
  por("minecraft:magma", { ...P, y: 1 });
  por("cl:panela_cozinha", P);
  const espada = new ItemStack("minecraft:diamond_sword", 1);
  espada.nameTag = "Minha";
  await tocar(P, espada);
  r.espada = [inv.getItem(1)?.nameTag, await espiar(dado(t, "panela", P))];
  for (const i of ["cl:cebola", "cl:cebola", "minecraft:bread", "minecraft:milk_bucket"]) await tocar(P, new ItemStack(i, 1));
  r.leite = [(await espiar(dado(t, "panela", P)))?.itens?.length, conta("minecraft:bucket")];
  await t.idle(230);
  r.leite.push(JSON.stringify((await espiar(dado(t, "panela", P)))?.pronto), conta("minecraft:bucket"));
  // Quebrada com prato pronto (e, num mundo antigo, com ingredientes junto).
  await espiar(porDado(t, "panela", P, { itens: ["cl:tomate"], prog: 40, pronto: { id: "cl:sopa_cebola", n: 3 } }));
  limpar(t);
  j.selectedSlotIndex = 8;
  tira(P);
  await t.idle(3);
  const caidas = caidosEm(t, P, 4).filter(([i]) => i.typeId === "cl:panela_cozinha");
  r.quebrada = [caidas.length, caidas[0] && comCodigo(caidas[0][0]), noChao(t, P, 4, "cl:tomate"), await espiar(dado(t, "panela", P))];
  if (caidas[0]) {
    inv.setItem(1, caidas[0][0].clone());
    limpar(t);
    j.selectedSlotIndex = 1;
    j.lookAtBlock({ ...P, y: 1 });
    j.useItemInSlotOnBlock(1, { ...P, y: 1 }, Direction.Up);
    await t.idle(4);
    r.quebrada.push(JSON.stringify(await espiar(dado(t, "panela", P))));
  }
  tira(P);
  limpar(t);
  // Tábua, Fogão e cestos.
  const T = { x: 1, y: 2, z: 5 }, F = { x: 1, y: 2, z: 4 }, C = [{ x: 6, y: 2, z: 1 }, { x: 1, y: 2, z: 1 }];
  por("cl:tabua_cortar", T);
  por("cl:fogao", F);
  await tocar(T, new ItemStack("cl:repolho", 1));
  await espiar(porDado(t, "fogao", F, [{ id: "minecraft:beef", t: 20 }, { id: "minecraft:beef", t: 40 }]));
  inv.setItem(1, undefined);
  tira(T);
  tira(F);
  await t.idle(3);
  r.soltou = [noChao(t, T, 4, "cl:repolho"), noChao(t, F, 4, "minecraft:beef"), await espiar(dado(t, "tabua", T)), await espiar(dado(t, "fogao", F))];
  limpar(t);
  por("cl:cesto", C[0]);
  por("cl:cesto_bambu", C[1]);
  // Um cesto antigo cheio de pilhas de 1 volta a caber.
  await espiar(porDado(t, "cesto", C[0], Array.from({ length: 27 }, () => ({ t: "minecraft:wheat", n: 1 }))));
  const jogar = async (p, item) => { t.spawnItem(item, { x: p.x + 0.5, y: p.y + 1.1, z: p.z + 0.5 }); await t.idle(35); };
  await jogar(C[0], new ItemStack("minecraft:wheat", 40));
  await jogar(C[1], new ItemStack("minecraft:wheat", 30));
  await jogar(C[1], new ItemStack("minecraft:wheat", 40));
  const nomeado = new ItemStack("minecraft:wheat", 2);
  nomeado.nameTag = "Especial";
  await jogar(C[1], nomeado);
  const ns = async (p) => JSON.stringify(((await espiar(dado(t, "cesto", p))) ?? []).map((s) => s.n));
  r.cestos = [await ns(C[0]), await ns(C[1])];
  tira(C[0]);
  tira(C[1]);
  await t.idle(3);
  r.cestos.push(noChao(t, C[0], 2.5, "minecraft:wheat"), noChao(t, C[1], 2.5, "minecraft:wheat"), caidosEm(t, C[1], 2.5).filter(([i]) => i.nameTag === "Especial").length);
  limpar(t);
  // Banquetes e torta.
  const Q = { x: 1, y: 2, z: 6 }, chao = () => caidosEm(t, Q, 2.5).map(([i]) => `${i.typeId.split(":")[1]}${i.amount}`).sort().join("+");
  const quebra = async (id, servidas) => { por(id, Q); if (servidas) await espiar(porDado(t, "porcoes", Q, 4 - servidas)); tira(Q); await t.idle(3); const s = chao(); limpar(t); return s; };
  r.banquete = [await quebra("cl:frango_assado", 0), await quebra("cl:frango_assado", 1), await quebra("cl:presunto_mel", 2), await quebra("cl:abobora_recheada", 1), await quebra("cl:abobora_recheada", 0), await quebra("cl:torta_maca", 0)];
  por("cl:frango_assado", Q);
  await espiar(porDado(t, "porcoes", Q, 1));
  await tocar(Q, new ItemStack("minecraft:bowl", 1));
  r.ultima = [t.getBlock(Q).typeId, quantos(j, "cl:prato_frango_assado"), conta("minecraft:bowl"), conta("minecraft:bone_meal"), conta("cl:frango_assado")];
  limpar(t);
  for (let s = 1; s < 9; s++) inv.setItem(s, undefined);
  // Rações.
  // O robô não consegue tocar num bicho (nenhum evento sai): o teste chama o que o toque chamaria.
  const racao = async (tipo, item, domar) => {
    const e = t.spawn(tipo, { x: 5.5, y: 2, z: 5.5 });
    e.addEffect("slowness", 400, { amplifier: 200, showParticles: false });
    await t.idle(3);
    if (domar) e.getComponent("minecraft:tameable")?.tame(j) ?? e.getComponent("minecraft:tamemount")?.tameToPlayer(false, j);
    await t.idle(3);
    inv.setItem(1, new ItemStack(item, 1));
    j.selectedSlotIndex = 1;
    await espiar(`(()=>{const e=world.getEntity(${JSON.stringify(e.id)}),F=M["maquinas/farmers_novo"];if(F.aceitaRacao("${item}",e))F.darRacao(j,e,"${item}")})()`, j);
    await t.idle(4);
    const s = [quantos(j, item), quantos(j, "minecraft:bowl"), e.isValid ? ["speed", "strength", "jump_boost", "regeneration"].map((n) => e.getEffect(n)?.amplifier ?? "-").join("") : "morto"].join(",");
    if (e.isValid) e.remove();
    for (const k of [1, 2, 3]) inv.setItem(k, undefined);
    return s;
  };
  r.racao = [await racao("minecraft:wolf", "cl:racao_cachorro", false), await racao("minecraft:wolf", "cl:racao_cachorro", true), await racao("minecraft:horse", "cl:racao_cavalo", true)];
  // Palha: broto não, trigo maduro sim.
  const Z = { x: 4, y: 2, z: 2 };
  por("minecraft:farmland", { ...Z, y: 1 });
  r.palha = [];
  for (const g of [0, 7]) {
    dim.setBlockPermutation(w(Z), BlockPermutation.resolve("minecraft:wheat", { growth: g }));
    inv.setItem(1, new ItemStack("cl:faca_ferro", 1));
    j.selectedSlotIndex = 1;
    await quebrarJa(t, j, Z, Direction.Up);
    await t.idle(10);
    r.palha.push(conta("cl:palha"));
  }
  log(`cozinha_regras: ${JSON.stringify(r)}`);
  t.assert(r.espada[0] === "Minha" && r.espada[1] === null, `a panela levou a espada: ${r.espada}`);
  t.assert(`${r.leite}` === '4,0,{"id":"cl:sopa_cebola","n":1},1', `balde do leite: ${r.leite}`);
  t.assert(`${r.quebrada.slice(0, 4)}` === "1,true,1,", `panela quebrada: ${r.quebrada}`);
  t.assert(r.quebrada[4] === '{"itens":[],"prog":0,"pronto":{"id":"cl:sopa_cebola","n":3}}', `o prato não voltou com a panela: ${r.quebrada[4]}`);
  t.assert(`${r.soltou}` === "1,2,,", `tábua e fogão: ${r.soltou}`);
  t.assert(`${r.cestos}` === "[64,3],[64,6,2],67,72,1", `cestos: ${r.cestos}`);
  t.assert(r.banquete.join("|") === "frango_assado1|bone_meal1+bowl1|bone1+bowl1||abobora_recheada1|", `banquetes: ${r.banquete.join("|")}`);
  t.assert(`${r.ultima}` === "minecraft:air,1,1,1,0", `última porção: ${r.ultima}`);
  t.assert(r.racao[0].startsWith("1,0,") && r.racao[1] === "0,1,00--" && r.racao[2] === "0,0,1-0-", `rações: ${r.racao.join(" | ")}`);
  t.assert(`${r.palha}` === "0,1", `palha: ${r.palha}`);
  t.succeed();
});

// ---------- 1.64.0: Create ----------
// Rotação alta faz mais (32 chapas em 5 s a 256 RPM); o Ventilador não corta as pepitas em 64; lã colorida fica branca e a branca
// fica quieta; sem fonte, os eixos param; nada fica guardado no lugar de uma peça tirada.
teste("create_regras", 900, async (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 6.5 });
  const dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {};
  const por = (id, p, estado) => (estado ? dim.setBlockPermutation(w(p), BlockPermutation.resolve(id, estado)) : dim.setBlockType(w(p), id));
  const tira = (p) => { const q = w(p); dim.runCommand(`setblock ${q.x} ${q.y} ${q.z} air destroy`); };
  // Moinho com 40 velas: 5 RPM, 2.560 SU; o Controlador leva a 256 RPM (Prensa: 2.048 SU).
  for (let x = 0; x < 8; x++) for (let z = 0; z < 5; z++) por("cl:vela_moinho", { x, y: 5, z });
  const M0 = { x: 3, y: 2, z: 1 }, CV = { x: 4, y: 2, z: 1 }, PR = { x: 5, y: 2, z: 1 };
  por("cl:rolamento_moinho", M0);
  por("cl:controlador_velocidade", CV);
  await espiar(porDado(t, "rpm", CV, 256));
  por("minecraft:chest", { ...PR, y: 1 });
  por("minecraft:chest", { ...PR, y: 3 });
  bau(t, { ...PR, y: 3 }).addItem(new ItemStack("minecraft:iron_ingot", 32));
  por("cl:prensa_mecanica", PR);
  await t.idle(105);
  r.prensa = [noBau(bau(t, { ...PR, y: 1 }), "cl:chapa_ferro"), noBau(bau(t, { ...PR, y: 3 }), "minecraft:iron_ingot")];
  await espiar(porDado(t, "trabalho", PR, 5));
  tira(PR);
  tira(CV);
  await t.idle(3);
  r.limpo = [await espiar(dado(t, "trabalho", PR)), await espiar(dado(t, "rpm", CV))];
  limpar(t);
  // Ventilador (5 RPM, sopra para o leste): água presa na frente e os itens depois do vidro.
  const V = { x: 3, y: 2, z: 2 }, agua = { x: 4, y: 2, z: 2 }, solto = { x: 6.5, y: 2.1, z: 2.5 };
  for (const p of [{ x: 4, y: 2, z: 1 }, { x: 4, y: 2, z: 3 }, { x: 5, y: 2, z: 2 }, { x: 4, y: 1, z: 2 }]) por("minecraft:glass", p);
  por("minecraft:water", agua);
  t.spawnItem(new ItemStack("cl:triturado_ferro", 64), solto);
  por("cl:ventilador", V, { "minecraft:cardinal_direction": "east" });
  for (let k = 0; k < 10 && noChao(t, solto, 3, "cl:triturado_ferro"); k++) await t.idle(20);
  await t.idle(5);
  r.pepitas = [noChao(t, solto, 3, "cl:triturado_ferro"), noChao(t, solto, 4, "minecraft:iron_nugget")];
  limpar(t);
  t.spawnItem(new ItemStack("minecraft:red_wool", 10), solto);
  for (let k = 0; k < 10 && noChao(t, solto, 3, "minecraft:red_wool"); k++) await t.idle(20);
  const branca = () => caidosEm(t, solto, 3).filter(([i]) => i.typeId === "minecraft:white_wool").map(([i, e]) => [i.amount, e.id]);
  const antes = branca();
  await t.idle(130);
  const depois = branca();
  r.la = [antes[0]?.[0], depois[0]?.[0], !!antes[0] && antes[0][1] === depois[0]?.[1]];
  limpar(t);
  // Eixo ligado à fonte; a máquina e depois a fonte saem.
  const E = { x: 3, y: 2, z: 0 }, gira = () => t.getBlock(E).permutation.getState("cl:girando");
  por("cl:eixo", E);
  await t.idle(45);
  r.eixo = [gira()];
  tira(V);
  await t.idle(25);
  r.eixo.push(gira());
  tira(M0);
  await t.idle(5);
  r.eixo.push(gira());
  // Manivela: gira 2 s e para.
  const MA = { x: 2, y: 2, z: 5 }, E2 = { x: 3, y: 2, z: 5 };
  por("cl:manivela", MA);
  por("cl:eixo", E2);
  j.selectedSlotIndex = 8;
  j.lookAtBlock(MA);
  j.interactWithBlock(MA, Direction.South);
  await t.idle(5);
  r.manivela = [t.getBlock(E2).permutation.getState("cl:girando")];
  await t.idle(55);
  r.manivela.push(t.getBlock(E2).permutation.getState("cl:girando"));
  log(`create_regras: ${JSON.stringify(r)}`);
  t.assert(`${r.prensa}` === "32,0", `a Prensa a 256 RPM fez ${r.prensa}`);
  t.assert(`${r.limpo}` === ",", `ficou guardado: ${r.limpo}`);
  t.assert(`${r.pepitas}` === "0,576", `lavagem de 64 Ferros Triturados: ${r.pepitas}`);
  t.assert(`${r.la}` === "10,10,true", `lã: ${r.la}`);
  t.assert(`${r.eixo}` === "true,true,false", `eixo: ${r.eixo}`);
  t.assert(`${r.manivela}` === "true,false", `manivela: ${r.manivela}`);
  t.succeed();
});

// ---------- 1.64.0: MineFactory, cinzel e áreas carregadas ----------
// Horta madura não gasta energia nem fertilizante; um broto gasta 960 RF e um fertilizante; o Triturador só conta quem morreu.
// Cinzel com 1 uso muda um bloco e quebra. Sem vaga para a área, o Carregador avisa e fica desligado.
teste("mfr_regras", 1500, async (t) => {
  const j = robo(t, { x: 6.5, y: 2, z: 5.5 });
  const inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), w = (p) => t.worldBlockLocation(p), r = {};
  const por = (id, p, estado) => (estado ? dim.setBlockPermutation(w(p), BlockPermutation.resolve(id, estado)) : dim.setBlockType(w(p), id));
  const F = { x: 2, y: 2, z: 0 }, bat = { x: 1, y: 2, z: 0 };
  for (let x = 1; x <= 3; x++) for (let z = 1; z <= 3; z++) {
    por("minecraft:farmland", { x, y: 1, z });
    por("minecraft:wheat", { x, y: 2, z }, { growth: 7 });
  }
  const hc = (await espiar('M["harvest/gerado"].CULTURAS[0].planta'));
  por(hc, { x: 2, y: 2, z: 2 }, { "cl:estagio": 2 });
  bateriasEm(t, bat);
  por("minecraft:chest", { ...F, y: 3 });
  bau(t, { ...F, y: 3 }).addItem(new ItemStack("cl:fertilizante", 10));
  por("cl:fertilizadora", F, { "minecraft:cardinal_direction": "north" });
  await t.idle(210);
  const adubo = () => noBau(bau(t, { ...F, y: 3 }), "cl:fertilizante");
  r.madura = [cargaBat(t, bat), adubo(), await espiar(dado(t, "ce", F)), await espiar(`M["maquinas/mfr"].adubar(${la(t, { x: 2, y: 2, z: 2 })})`)];
  por("minecraft:wheat", { x: 3, y: 2, z: 3 }, { growth: 0 });
  for (let k = 0; k < 12 && adubo() === 10; k++) await t.idle(10);
  r.broto = [cargaBat(t, bat), adubo(), await espiar(dado(t, "ce", F)), t.getBlock({ x: 3, y: 2, z: 3 }).permutation.getState("growth") >= 2];
  por("minecraft:air", F);
  // Triturador: 1 endermite (8 de vida) morre; um zumbi com resistência não conta.
  const TR = { x: 5, y: 2, z: 0 };
  por("cl:triturador_monstros", TR, { "minecraft:cardinal_direction": "north" });
  bateriasEm(t, { x: 6, y: 2, z: 0 });
  const casa = { x: 5.5, y: 2, z: 2.5 };
  const z = t.spawn("minecraft:zombie", casa), s = t.spawn("minecraft:endermite", casa);
  for (const e of [z, s]) {
    e.addTag("cl:do_addon"); // de dia, monstro sem a marca some
    e.addEffect("slowness", 2000, { amplifier: 200, showParticles: false });
  }
  z.addEffect("resistance", 2000, { amplifier: 4, showParticles: false });
  z.addEffect("fire_resistance", 2000, { showParticles: false });
  z.getComponent("minecraft:health").setCurrentValue(5);
  await t.idle(220);
  r.triturador = [(await espiar(dado(t, "mfr", TR)))?.mortes, s.isValid, z.isValid && z.getComponent("minecraft:health").currentValue];
  if (z.isValid) z.remove();
  por("minecraft:air", TR);
  // Cinzel de diamante no painel 3×3, com 1 uso.
  for (let x = 4; x <= 6; x++) for (let y = 2; y <= 4; y++) por("minecraft:sandstone", { x, y, z: 7 });
  const cinzel = new ItemStack("cl:cinzel_diamante", 1), dur = cinzel.getComponent("minecraft:durability");
  dur.damage = dur.maxDurability - 1;
  cinzel.setDynamicProperty("cl:modo", "painel");
  inv.setItem(1, cinzel);
  j.selectedSlotIndex = 1;
  const alvo = w({ x: 5, y: 3, z: 7 });
  j.runCommand(`scriptevent cl:teste_ch cinzelar ${alvo.x} ${alvo.y} ${alvo.z}`);
  await t.idle(3);
  let mudou = 0;
  for (let x = 4; x <= 6; x++) for (let y = 2; y <= 4; y++) if (t.getBlock({ x, y, z: 7 }).typeId !== "minecraft:sandstone") mudou++;
  r.cinzel = [mudou, inv.getItem(1)?.typeId ?? "nada"];
  // Áreas carregadas: enche as vagas do mundo (as outras provas podem usar algumas).
  const C = { x: 6, y: 2, z: 3 }, ligado = () => t.getBlock(C).permutation.getState("cl:ligado"), minhas = [];
  const q = w(C), area = (n) => dim.runCommand(`tickingarea add ${q.x} ${q.y} ${q.z} ${q.x} ${q.y} ${q.z} ${n}`).successCount;
  while (minhas.length < 12 && area(`tr_${minhas.length}`)) minhas.push(`tr_${minhas.length}`);
  por("cl:carregador_chunks", C);
  const tocar = async () => { j.selectedSlotIndex = 8; j.lookAtBlock(C); j.interactWithBlock(C, Direction.South); await t.idle(3); };
  await tocar();
  r.carregador = [ligado()];
  dim.runCommand(`tickingarea remove ${minhas.pop()}`);
  await tocar();
  r.carregador.push(ligado());
  dim.runCommand(`setblock ${q.x} ${q.y} ${q.z} air destroy`);
  await t.idle(3);
  r.carregador.push(area("tr_livre")); // a vaga voltou
  for (const n of [...minhas, "tr_livre"]) dim.runCommand(`tickingarea remove ${n}`);
  log(`mfr_regras: ${JSON.stringify(r)}`);
  t.assert(`${r.madura}` === "15,10,,false", `horta madura: ${r.madura}`);
  t.assert(`${r.broto}` === "14,9,76,true", `um broto: ${r.broto}`);
  t.assert(`${r.triturador}` === "1,false,5", `Triturador: ${r.triturador}`);
  t.assert(`${r.cinzel}` === "1,nada", `cinzel com 1 uso: ${r.cinzel}`);
  t.assert(`${r.carregador}` === "false,true,1", `Carregador de Chunks: ${r.carregador}`);
  t.succeed();
});

// ---------- 1.64.0: bloco cheio na bancada ----------
// A tela da bancada não existe para o robô: o teste toca na bancada e faz o que a tela faria no inventário (o ingrediente sai, o
// item novo entra). Subir de nível leva o conteúdo; virar outra coisa desfaz a receita; mover, largar ou andar não muda nada.
// 1.64.0: o que um bloco grava no lugar dele tem de sair quando ele some; senão o próximo posto ali nasce com o que era do outro.
teste("restos_bloco", 700, async (t) => {
  const lugares = [0, 2, 4, 6].flatMap((x) => [0, 2, 4, 6].map((z) => ({ x, y: 2, z }))), ficou = [], TODOS = `M["util/explosao"].blocosComRestos()`;
  const total = await espiar(`${TODOS}.length`), faltam = await espiar(`["cl:compressor","cl:distribuidor_oxigenio","cl:carregador_combustivel","cl:alto_falante"].filter((id)=>!${TODOS}.includes(id))`);
  for (let k = 0; k < total; k += lugares.length) {
    const cada = (oQue) => espiar(`(()=>{const D=${MUNDO},E=M["util/explosao"],G=M["util/dados"];return ${TODOS}.slice(${k},${k + lugares.length}).flatMap((id,q)=>{const p=[${lugares.map((p) => onde(t, p))}][q],b=D.getBlock(p);${oQue}})})()`);
    // Só a chave importa: o valor 0 não quer dizer nada para nenhuma máquina.
    await cada(`D.setBlockType(p,id);E.restosDe(id).forEach((x)=>G.gravar(x,b,0));D.runCommand("setblock "+p.x+" "+p.y+" "+p.z+" air destroy");return []`);
    await t.idle(3);
    ficou.push(...(await cada(`return E.restosDe(id).filter((x)=>G.ler(x,b,undefined)!==undefined).map((x)=>id+" "+x)`)));
    limpar(t);
  }
  log(`restos_bloco: ${total} blocos; ficou: ${JSON.stringify(ficou)}; fora da lista: ${faltam}`);
  t.assert(total > 200 && !faltam.length, `blocos com dados: ${total}, fora da lista: ${faltam}`);
  t.assert(!ficou.length, `dados que ficaram no lugar: ${ficou.join("; ")}`);
  t.succeed();
});
teste("bancada_cheia", 700, async (t) => {
  const j = robo(t, { x: 2.5, y: 2, z: 2.5 }), inv = j.getComponent("minecraft:inventory").container, r = {}, MESA = { x: 2, y: 2, z: 4 };
  t.setBlockType("minecraft:crafting_table", MESA);
  // De mão vazia o toque do robô não gera o evento do mundo; com um item na mão, gera.
  const usar = async (p) => { inv.setItem(8, new ItemStack("minecraft:stick", 1)); j.selectedSlotIndex = 8; j.lookAtBlock(p); j.useItemInSlotOnBlock(8, p, Direction.North); await t.idle(2); inv.setItem(8, undefined); await t.idle(3); };
  const tocar = () => usar(MESA);
  const limparInv = () => { for (let k = 0; k < inv.size; k++) inv.setItem(k, undefined); };
  // Um item cheio como o add-on faz, no espaço 10.
  const cheio = (id, dados, resumo) => espiar(`(()=>{const i=new mc.ItemStack("${id}",1);M["util/item_guarda"].guardarNoItem(i,${JSON.stringify(dados)},${JSON.stringify(resumo)});j.getComponent("minecraft:inventory").container.setItem(10,i)})()`, j);
  const lore = (k) => inv.getItem(k)?.getLore() ?? [], codigo = (k) => lore(k).find((l) => l.startsWith("§8#"));
  const onde = (id) => { for (let k = 0; k < inv.size; k++) if (inv.getItem(k)?.typeId === id) return k; return -1; };
  const fabricar = async (sai, pausa) => { inv.setItem(10, undefined); if (pausa) await t.idle(4); inv.setItem(12, new ItemStack(sai, 1)); await t.idle(5); };
  // Baú de Cobre com 3 pilhas → Baú de Ferro, com a tela "devagar" (dois ticks) e de uma vez só.
  r.bau = [];
  for (const pausa of [true, false]) {
    limparInv();
    await cheio("cl:bau_cobre", [{ t: "minecraft:diamond", n: 5 }, null, { t: "minecraft:stone", n: 64 }], "§72/45");
    const cod = codigo(10);
    await tocar();
    await fabricar("cl:bau_ferro", pausa);
    const k = onde("cl:bau_ferro");
    r.bau.push(k >= 0 && codigo(k) === cod, lore(k)[0], quantos(j, "cl:bau_ferro"));
  }
  // Pondo o baú novo no mundo, os itens estão lá.
  const B = { x: 5, y: 1, z: 2 };
  j.selectedSlotIndex = 0;
  inv.swapItems(onde("cl:bau_ferro"), 0, inv);
  j.lookAtBlock(B);
  j.useItemInSlotOnBlock(0, B, Direction.Up);
  await t.idle(15); // o robô só usa outro item uns ticks depois de pôr um bloco
  const ent = t.getDimension().getEntities({ type: "cl:bau_grande", location: t.worldLocation({ x: 5.5, y: 2, z: 2.5 }), maxDistance: 1 })[0], ec = ent?.getComponent("minecraft:inventory").container;
  r.posto = [t.getBlock({ ...B, y: 2 }).typeId, ec && noBau(ec, "minecraft:diamond"), ec && noBau(ec, "minecraft:stone")];
  // Tanque, caixa, fábrica, gerador, bomba: o código vai junto.
  r.niveis = [];
  for (const [de, dados, para] of [
    ["cl:tanque_quimico_basico", { q: "hidrogenio", mb: 5000 }, "cl:tanque_quimico_avancado"],
    ["cl:tanque_fluido_elite", { q: "agua", mb: 5000 }, "cl:tanque_fluido_definitivo"],
    ["cl:caixa_basica", { gaveta: { s: [{ t: "minecraft:stone", n: 900 }] } }, "cl:caixa_avancada"],
    ["cl:infusor_metalurgico", { mk10_q: { carbono: 80 } }, "cl:fabrica_infusao_basica"],
    ["cl:furnator_basico", { pw_comb: 3 }, "cl:furnator_endurecido"],
    ["cl:termogerador_basico", { pw_agua: 500 }, "cl:termogerador_endurecido"],
    ["cl:bomba_eletrica", { mkb: { q: "agua", mb: 3000 } }, "cl:plenificador_fluidico"],
  ]) {
    limparInv();
    await cheio(de, dados, "§7x");
    const cod = codigo(10);
    await tocar();
    await fabricar(para, true);
    const k = onde(para);
    if (k < 0 || !cod || codigo(k) !== cod) r.niveis.push(`${de} → ${para}`);
  }
  // Duas células de energia com carga: a nova sai com a soma.
  limparInv();
  await espiar(`(()=>{const c=j.getComponent("minecraft:inventory").container,E=M["maquinas/energia_extra"];c.setItem(10,E.itemCelula("cl:celula_powah_inicial",7));c.setItem(11,E.itemCelula("cl:celula_powah_inicial",5))})()`, j);
  await tocar();
  inv.setItem(11, undefined);
  await fabricar("cl:celula_powah_basico", true);
  r.celula = await espiar(`M["maquinas/energia_extra"].cargaDoItem(j.getComponent("minecraft:inventory").container.getItem(${onde("cl:celula_powah_basico")}))`, j);
  // O que vira outra coisa: a receita volta atrás.
  const desfaz = async (de, dados, para, faz = 1) => {
    limparInv();
    await cheio(de, dados, "§7x");
    const cod = codigo(10);
    await tocar();
    inv.setItem(10, undefined);
    await t.idle(4);
    inv.setItem(12, new ItemStack(para, faz));
    await t.idle(5);
    const k = onde(de), s = {};
    for (let q = 0; q < inv.size; q++) { const i = inv.getItem(q); if (i) s[i.typeId.split(":")[1]] = (s[i.typeId.split(":")[1]] ?? 0) + i.amount; }
    return [k >= 0 && codigo(k) === cod, JSON.stringify(s)];
  };
  r.infusor = await desfaz("cl:tanque_quimico_basico", { q: "hidrogenio", mb: 5000 }, "cl:infusor_quimico");
  r.gaveta = await desfaz("cl:gaveta", { gaveta: { s: [{ t: "minecraft:stone", n: 900 }] } }, "cl:melhoria_gaveta_base", 2);
  // O que se guarda no próprio item: o bicho do Laço volta; o baú do Carrinho, a alma, o hidrogênio e a carga passam.
  const proprio = async (de, dados, para, ver) => {
    limparInv();
    await espiar(`(()=>{const i=new mc.ItemStack("${de}",1);for(const [k,v] of Object.entries(${JSON.stringify(dados)}))i.setDynamicProperty(k,v);i.setLore(["§7x"]);j.getComponent("minecraft:inventory").container.setItem(10,i)})()`, j);
    await tocar();
    await fabricar(para, true);
    return [quantos(j, de), quantos(j, para), await espiar(`(()=>{const c=j.getComponent("minecraft:inventory").container;for(let k=0;k<c.size;k++){const i=c.getItem(k);if(i?.typeId==="${para}"||i?.typeId==="${de}")return ${ver}}})()`, j)];
  };
  const LACO = JSON.stringify({ t: "minecraft:cow", n: "Mimosa" }), CARGA = JSON.stringify({ estrutura: "cl:carrinho_teste", bloco: "minecraft:chest" });
  r.laco = await proprio("cl:laco_dourado", { "cl:laco": LACO }, "cl:laco_amaldicoado", `i.getDynamicProperty("cl:laco")`);
  r.lacoVazio = await proprio("cl:laco_dourado", {}, "cl:laco_amaldicoado", `i.typeId`);
  r.carrinho = await proprio("cl:carrinho", { carga: CARGA }, "cl:carrinho_diamante", `[i.getDynamicProperty("carga"),i.getLore().length]`);
  r.alma = await proprio("cl:gerador_quebrado", { alma: "minecraft:cow" }, "cl:gerador_energizado", `M["util/item_guarda"].lerDoItem(i)`);
  r.jet = await proprio("cl:jetpack", { "cl:h2": 120 }, "cl:jetpack_blindado", `i.getDynamicProperty("cl:h2")`);
  r.bateria = await proprio("cl:bateria_pw_basico", { pw_e: 3 }, "cl:bateria_pw_endurecido", `i.getDynamicProperty("pw_e")`);
  // Grade 2×2 do inventário, longe de qualquer tela: o Barril Pessoal cheio volta com o Amplificador.
  j.teleport(t.worldLocation({ x: 6.5, y: 2, z: 6.5 }));
  await t.idle(3);
  const barril = async (sai) => {
    limparInv();
    await cheio("cl:barril_pessoal", [{ t: "minecraft:diamond", n: 5 }], "§71/54");
    const cod = codigo(10);
    inv.setItem(10, undefined);
    if (sai) await t.idle(4);
    inv.setItem(12, new ItemStack("cl:feixe_trator_laser", 1));
    await t.idle(5);
    const k = onde("cl:barril_pessoal");
    return [k >= 0 && codigo(k) === cod, quantos(j, "cl:amplificador_laser"), quantos(j, "cl:feixe_trator_laser")];
  };
  r.pequena = [await barril(true), await barril(false)];
  // Com a tela de outro bloco por perto (tirou o Feixe de um baú), nada muda.
  t.setBlockType("minecraft:chest", { x: 6, y: 2, z: 5 });
  await usar({ x: 6, y: 2, z: 5 });
  r.pequena.push(await barril(true));
  j.teleport(t.worldLocation({ x: 2.5, y: 2, z: 2.5 }));
  await t.idle(3);
  // Mover no inventário, largar no chão, andar para longe ou nem ter aberto a bancada: nada muda.
  const nada = async (fazer, abrir = true) => {
    limparInv();
    await cheio("cl:bau_cobre", [{ t: "minecraft:diamond", n: 5 }], "§71/45");
    if (abrir) await tocar();
    await fazer();
    inv.setItem(12, new ItemStack("cl:bau_ferro", 1));
    await t.idle(5);
    const k = onde("cl:bau_ferro"), s = !!codigo(k);
    limpar(t);
    return s;
  };
  r.nada = [
    await nada(async () => { const i = inv.getItem(10); inv.setItem(10, undefined); await t.idle(3); inv.setItem(20, i); await t.idle(3); }),
    await nada(async () => { inv.swapItems(10, 3, inv); j.selectedSlotIndex = 3; j.dropSelectedItem(); await t.idle(4); }),
    await nada(async () => { j.teleport(t.worldLocation({ x: 6.5, y: 2, z: 6.5 })); await t.idle(2); inv.setItem(10, undefined); await t.idle(3); j.teleport(t.worldLocation({ x: 2.5, y: 2, z: 2.5 })); await t.idle(2); }),
    await nada(async () => { await usar({ x: 2, y: 1, z: 3 }); inv.setItem(10, undefined); await t.idle(3); }, false),
  ];
  // Um baú novo já guardado que só muda de lugar enquanto o cheio está na grade não ganha o conteúdo.
  limparInv();
  await cheio("cl:bau_cobre", [{ t: "minecraft:diamond", n: 5 }], "§71/45");
  inv.setItem(15, new ItemStack("cl:bau_ferro", 1));
  await tocar();
  inv.setItem(10, undefined);
  await t.idle(3);
  inv.setItem(15, undefined);
  await t.idle(3);
  inv.setItem(16, new ItemStack("cl:bau_ferro", 1));
  await t.idle(5);
  r.mudou = !!codigo(16);
  log(`bancada_cheia: ${JSON.stringify(r)}`);
  t.assert(`${r.bau}` === "true,§72/54,1,true,§72/54,1", `Baú de Cobre → Ferro: ${r.bau}`);
  t.assert(`${r.posto}` === "cl:bau_ferro,5,64", `baú novo posto: ${r.posto}`);
  t.assert(!r.niveis.length, `não levou o conteúdo: ${r.niveis}`);
  t.assert(r.celula === 12, `carga das duas células: ${r.celula}`);
  t.assert(r.infusor[0] && r.infusor[1] === '{"tanque_quimico_basico":2,"liga_enriquecida":4,"circuito_controle_basico":2,"revestimento_aco":1}', `Infusor Químico: ${r.infusor}`);
  t.assert(r.gaveta[0] && r.gaveta[1] === '{"gaveta":1,"stick":8}', `gaveta: ${r.gaveta}`);
  t.assert(`${r.laco}` === `1,0,${LACO}` && `${r.lacoVazio}` === "0,1,cl:laco_amaldicoado", `Laço com bicho: ${r.laco} / vazio: ${r.lacoVazio}`);
  t.assert(`${r.carrinho}` === `0,1,${CARGA},2`, `Carrinho carregado: ${r.carrinho}`);
  t.assert(r.alma[1] === 1 && r.alma[2]?.eio_gerador?.alma === "minecraft:cow", `alma do Gerador Quebrado: ${JSON.stringify(r.alma)}`);
  t.assert(`${r.jet}` === "0,1,120" && `${r.bateria}` === "0,1,3", `hidrogênio e carga: ${r.jet} / ${r.bateria}`);
  t.assert(JSON.stringify(r.pequena) === "[[true,1,0],[true,1,0],[false,0,1]]", `grade 2×2: ${JSON.stringify(r.pequena)}`);
  t.assert(`${r.nada}` === "false,false,false,false" && !r.mudou, `passou o conteúdo sem fabricar: ${r.nada} ${r.mudou}`);
  t.succeed();
});

// ---------- 1.64.0, Fase 6: veículos, Lua, mobs e mundo ----------
// Um foguete em viagem é de uma pessoa só, e uma viagem interrompida não deixa dois foguetes nem perde o combustível.
teste("foguete_regras", 700, async (t) => {
  for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) t.setBlockType("cl:plataforma_lancamento", { x, y: 1, z });
  const dim = t.getDimension(), a = robo(t, { x: 6, y: 2, z: 3 }), b = t.spawnSimulatedPlayer({ x: 0, y: 2, z: 3 }, "Outro", GameMode.Survival), r = {};
  const F = "cl:foguete", ITEM = "cl:foguete_t1", meio = t.worldLocation({ x: 3.5, y: 1.2, z: 3.5 }), achar = () => dim.getEntities({ type: F, location: meio, maxDistance: 8 });
  const inv = (j) => j.getComponent("minecraft:inventory").container, prop = (e, k) => espiar(`world.getEntity("${e.id}").getDynamicProperty("${k}") ?? null`);
  inv(a).setItem(0, new ItemStack(ITEM, 1));
  await t.idle(20);
  a.useItemInSlotOnBlock(0, { x: 3, y: 1, z: 3 }, Direction.Up);
  await t.idle(10);
  a.runCommand("scriptevent cl:teste_foguete");
  await t.idle(5);
  const [f] = achar();
  r.marca = (await prop(f, "cl:viajante")) === a.id;
  b.runCommand("scriptevent cl:teste_foguete");
  await t.idle(5);
  r.outro = await prop(b, "cl:viagem"); // o segundo jogador não entra na viagem
  t.removeSimulatedPlayer(a); // sai do jogo na contagem
  await t.idle(5);
  r.sobrou = achar().length;
  // Quem volta recebe o foguete com o combustível que ele ainda tinha, uma vez só.
  await espiar(`(j.setDynamicProperty("cl:viagem", 640), M["galacticraft/foguete"].retomar(j), M["galacticraft/foguete"].retomar(j), 1)`, b);
  let slot = 0; // o Diário entrou antes
  while (slot < 9 && inv(b).getItem(slot)?.typeId !== ITEM) slot++;
  r.voltou = [quantos(b, ITEM), await espiar(`j.getComponent("minecraft:inventory").container.getItem(${slot})?.getDynamicProperty("cl:comb") ?? null`, b), await prop(b, "cl:viagem")];
  b.useItemInSlotOnBlock(slot, { x: 3, y: 1, z: 3 }, Direction.Up);
  await t.idle(10);
  const [g] = achar();
  r.posto = [achar().length, await prop(g, "cl:comb"), quantos(b, ITEM)];
  // Um foguete de uma viagem que não existe mais some quando o chunk dele carrega; o comum fica.
  const c = { x: Math.floor(meio.x), y: Math.floor(meio.y), z: Math.floor(meio.z) }, cubo = [{ x: c.x - 1, y: c.y, z: c.z - 1 }, { x: c.x + 1, y: c.y + 3, z: c.z + 1 }];
  r.carregou = [];
  for (const marca of [`"ninguem"`, "undefined"]) {
    await espiar(`(world.getEntity("${achar()[0].id}").setDynamicProperty("cl:viajante", ${marca}), 1)`);
    world.structureManager.delete("teste:foguete");
    world.structureManager.createFromWorld("teste:foguete", dim, ...cubo, { includeBlocks: false, includeEntities: true });
    achar().forEach((e) => e.remove());
    await t.idle(2);
    world.structureManager.place("teste:foguete", dim, cubo[0]);
    await t.idle(5);
    r.carregou.push(achar().length);
    if (!achar().length) dim.spawnEntity(F, meio);
  }
  world.structureManager.delete("teste:foguete");
  achar().forEach((e) => e.remove());
  // O Carregador passa por um foguete cheio e por um em viagem e abastece o que falta.
  const L = { x: 5, y: 2, z: 3 };
  t.setBlockType("cl:plataforma_lancamento", { x: 5, y: 2, z: 4 });
  t.setBlockType("cl:bateria", { x: 6, y: 2, z: 3 });
  t.getBlock({ x: 6, y: 2, z: 3 }).setPermutation(BlockPermutation.resolve("cl:bateria", { "cl:carga": 15 }));
  t.setBlockType("cl:carregador_combustivel", L);
  await espiar(porDado(t, "comb", L, 5000));
  const fogs = [2.4, 1.6, 0.8].map((z) => dim.spawnEntity(F, t.worldLocation({ x: 5.5, y: 2, z })));
  await espiar(`(world.getEntity("${fogs[0].id}").setDynamicProperty("cl:comb", 1000), world.getEntity("${fogs[1].id}").setDynamicProperty("cl:viajante", j.id), 1)`, b);
  await t.idle(130);
  r.tanques = [];
  for (const x of fogs) r.tanques.push(await prop(x, "cl:comb"));
  fogs.forEach((x) => x.remove());
  log(`foguete_regras: ${JSON.stringify(r)}`);
  t.assert(r.marca && r.outro === null, `dois jogadores no mesmo foguete: ${JSON.stringify(r)}`);
  t.assert(r.sobrou === 0, "o foguete de quem saiu ficou na plataforma");
  t.assert(`${r.voltou}` === "1,640,", `foguete devolvido: ${r.voltou}`);
  t.assert(`${r.posto}` === "1,640,0", `foguete posto de novo: ${r.posto}`);
  t.assert(`${r.carregou}` === "0,1", `foguete carregado com e sem a marca: ${r.carregou}`);
  t.assert(r.tanques[0] === 1000 && r.tanques[1] === null && r.tanques[2] >= 200, `Carregador de Combustível: ${r.tanques}`);
  t.succeed();
});

// A Base da história não tem beco sem saída: o Baú do Tesouro não quebra e volta, a chave perdida volta, um chefe só.
teste("base_regras", 2200, async (t) => {
  const j = robo(t, { x: 3, y: 2, z: 3 }), lua = world.getDimension("cl:lua"), sobre = world.getDimension("overworld"), inv = j.getComponent("minecraft:inventory").container, r = {};
  const cx = 1006, cz = 0, BAU = { x: cx, y: 27, z: cz + 41 }, CHAVE = "cl:chave_masmorra", ir = (x, y, z) => j.teleport({ x: cx + x + 0.5, y, z: cz + z + 0.5 }, { dimension: lua });
  const base = () => espiar(`JSON.parse(world.getDynamicProperty("cl:base_lua"))`), feitas = () => espiar(`M["missoes/progresso"].lerEstado(j).f`, j);
  const chefes = () => lua.getEntities({ type: "cl:esqueleto_chefe" }), chaves = () => lua.getEntities({ type: "minecraft:item" }).filter((e) => e.getComponent("item").itemStack.typeId === CHAVE);
  const bau = () => { const b = lua.getBlock(BAU); return `${b?.typeId.replace("cl:", "")} ${b?.permutation.getState("cl:aberto")}`; };
  lua.runCommand("tickingarea add 940 0 -60 1060 0 80 lua_regras true");
  sobre.runCommand("difficulty normal");
  j.addEffect("resistance", 20000, { amplifier: 255 });
  j.teleport({ x: 1000.5, y: 120, z: 0.5 }, { dimension: lua });
  await t.idle(200);
  // Já tinha visto a base antes de a missão abrir.
  await espiar(`(j.setDynamicProperty("cl:viu_base", true), j.setDynamicProperty("cl:missoes", JSON.stringify({ v: 2, f: ["gc_lancar"], pl: [], c: {}, d: {}, e: [] })), 1)`, j);
  j.runCommand("scriptevent cl:teste_base");
  for (let k = 0; k < 40 && !(await base()).feita; k++) await t.idle(20);
  await t.idle(45);
  r.chegou = (await feitas()).includes("gc_base");
  // O baú: picareta e explosão não quebram; tirado por comando, volta fechado.
  ir(0, 27, 38);
  await t.idle(5);
  inv.setItem(0, new ItemStack("minecraft:netherite_pickaxe", 1));
  j.selectedSlotIndex = 0;
  j.breakBlock(t.relativeBlockLocation(BAU), Direction.North);
  await t.idle(60);
  j.stopBreakingBlock();
  ir(0, 27, 0);
  await t.idle(2);
  lua.createExplosion({ x: BAU.x + 0.5, y: BAU.y + 0.5, z: BAU.z - 0.5 }, 4, { breaksBlocks: true });
  await t.idle(1);
  r.inteiro = bau();
  lua.runCommand(`setblock ${BAU.x} ${BAU.y} ${BAU.z} air`);
  await t.idle(45);
  r.voltou = bau();
  // Mundo de antes: chefe vencido e a chave perdida. Ela aparece ao entrar na sala, e uma vez só.
  chefes().forEach((e) => e.remove());
  await t.idle(5);
  await espiar(`(world.setDynamicProperty("cl:base_lua", JSON.stringify({ ...JSON.parse(world.getDynamicProperty("cl:base_lua")), chefe: true })), 1)`);
  const total = () => chaves().reduce((n, e) => n + e.getComponent("item").itemStack.amount, 0) + quantos(j, CHAVE);
  const sala = async (n = 45) => { ir(0, 27, 34); await t.idle(n); };
  const fora = async () => { ir(0, 27, 0); await t.idle(25); };
  await sala();
  r.chave = [total()];
  chaves().forEach((e) => e.remove());
  for (let k = 0; k < inv.size; k++) if (inv.getItem(k)?.typeId === CHAVE) inv.setItem(k, undefined);
  await fora();
  await sala();
  r.chave.push(total());
  // No Pacífico o chefe não nasce e a sala não fica marcada; na dificuldade normal ele acorda.
  await fora();
  await espiar(`(world.setDynamicProperty("cl:base_lua", JSON.stringify({ ...JSON.parse(world.getDynamicProperty("cl:base_lua")), chefe: undefined, salas: [] })), 1)`);
  sobre.runCommand("difficulty peaceful");
  await sala(60);
  ir(30, 27, 0); // sala de monstros
  await t.idle(45);
  const b1 = await base();
  r.pacifico = [chefes().length, b1.chefe ?? null, b1.salas.length];
  sobre.runCommand("difficulty normal");
  await fora();
  await sala(65);
  r.chefe = [chefes().length];
  // O chefe levado para o corredor continua sendo o chefe da sala.
  await fora();
  chefes()[0]?.teleport({ x: cx + 0.5, y: 27, z: cz + 16.5 });
  await sala(65);
  r.chefe.push(chefes().length);
  await espiar(`(j.setDynamicProperty("cl:missoes", JSON.stringify({ v: 2, f: ["gc_base", "gc_chefe"], pl: [], c: {}, d: {}, e: [] })), 1)`, j);
  chefes()[0]?.kill();
  await t.idle(30);
  r.morto = [total(), (await base()).chefe, await espiar(`M["missoes/progresso"].lerEstado(j).c.gc_chefes ?? 0`, j)];
  // Um segundo chefe (mundo de antes) não dá outra chave nem conta de novo.
  const dois = lua.spawnEntity("cl:esqueleto_chefe", { x: cx + 0.5, y: 27, z: cz + 36.5 });
  await t.idle(30);
  dois.kill();
  await t.idle(30);
  r.morto.push(total(), await espiar(`M["missoes/progresso"].lerEstado(j).c.gc_chefes ?? 0`, j));
  // Aberto, o baú guarda que o Núcleo saiu; daí em diante ele não volta mais.
  chaves().forEach((e) => e.remove());
  for (let k = 0; k < inv.size; k++) inv.setItem(k, undefined);
  inv.setItem(0, new ItemStack(CHAVE, 1));
  j.teleport({ x: cx + 0.5, y: 27, z: cz + 39.5 }, { dimension: lua, facingLocation: { x: BAU.x + 0.5, y: BAU.y + 0.5, z: BAU.z + 0.5 } });
  await t.idle(20);
  j.interactWithBlock(t.relativeBlockLocation(BAU), Direction.North);
  await t.idle(20);
  r.aberto = [quantos(j, "cl:nucleo_salto"), bau(), (await base()).nucleo ?? null];
  lua.runCommand(`setblock ${BAU.x} ${BAU.y} ${BAU.z} air`);
  await t.idle(45);
  r.depois = bau();
  lua.runCommand("tickingarea remove lua_regras");
  j.teleport({ x: 3, y: 47, z: 3 }, { dimension: sobre });
  log(`base_regras: ${JSON.stringify(r)}`);
  t.assert(r.chegou, "chegar de novo à Base não contou para a missão");
  t.assert(r.inteiro === "bau_tesouro false" && r.voltou === "bau_tesouro false", `Baú do Tesouro: ${r.inteiro} / tirado por comando: ${r.voltou}`);
  t.assert(`${r.chave}` === "1,0", `chave perdida: ${r.chave}`);
  t.assert(`${r.pacifico}` === "0,,0", `Pacífico: ${r.pacifico}`);
  t.assert(`${r.chefe}` === "1,1", `chefes vivos: ${r.chefe}`);
  t.assert(`${r.morto}` === "1,true,1,1,1", `chave, vencido e missão depois do 1º e do 2º chefe: ${r.morto}`);
  t.assert(`${r.aberto}` === "1,bau_tesouro true,true" && r.depois === "minecraft:air undefined", `baú aberto: ${r.aberto} / depois: ${r.depois}`);
  t.succeed();
});

// O jogo não conta os monstros postos por script: na Lua passavam de 200 em 3 minutos. E meteoro não cai em construção.
teste("lua_monstros", 3400, async (t) => {
  const lua = world.getDimension("cl:lua"), sobre = world.getDimension("overworld"), j = t.spawnSimulatedPlayer({ x: 3, y: 2, z: 3 }, "Astro", GameMode.Creative), r = { vivos: [] };
  lua.runCommand("tickingarea add circle 2000 0 2000 4 lua_monstros true");
  j.teleport({ x: 2000.5, y: 100, z: 2000.5 }, { dimension: lua });
  for (const c of ["difficulty normal", "gamerule domobspawning true", "gamerule dodaylightcycle false", "time set midnight"]) sobre.runCommand(c);
  let nasceram = 0;
  const o = world.afterEvents.entitySpawn.subscribe(({ entity }) => { if (entity.isValid && entity.dimension.id === "cl:lua" && /_evoluid/.test(entity.typeId)) nasceram++; });
  for (let k = 0; k < 12; k++) { await t.idle(200); r.vivos.push(lua.getEntities({ families: ["evoluido"] }).length); }
  world.afterEvents.entitySpawn.unsubscribe(o);
  r.nasceram = nasceram;
  const lugar = () => espiar(`M["galacticraft/lua"].lugarDoMeteoro(world.getDimension("cl:lua"), 2000, 2000) ?? null`);
  r.natural = 0;
  for (let k = 0; k < 10; k++) if (await lugar()) r.natural++;
  for (let x = -18; x <= 18; x += 6) for (let z = -18; z <= 18; z += 6) { const c = lua.getTopmostBlock({ x: 2000 + x, z: 2000 + z }); c?.above()?.setType("minecraft:oak_planks"); }
  r.construido = 0;
  for (let k = 0; k < 10; k++) if (await lugar()) r.construido++;
  sobre.runCommand("gamerule dodaylightcycle true");
  lua.runCommand("tickingarea remove lua_monstros");
  log(`lua_monstros: ${JSON.stringify(r)}`);
  t.assert(Math.max(...r.vivos) <= 20, `monstros vivos na Lua: ${r.vivos}`);
  t.assert(Math.max(...r.vivos) >= 3 && nasceram > 3, `quase não nasceu monstro na Lua: ${r.vivos}`);
  t.assert(r.natural >= 5 && r.construido === 0, `lugar para o meteoro: ${r.natural}/10 no natural, ${r.construido}/10 na construção`);
  t.succeed();
});

// Trocar o jetpack por outro igual no ar: cada um fica com a carga dele.
teste("jetpack_troca", 300, async (t) => {
  const j = robo(t, { x: 3.5, y: 2, z: 3.5 }), corpo = j.getComponent("equippable"), r = {}, J = "cl:jetpack_ferro";
  const vestir = (rf) => espiar(`(()=>{const i=new mc.ItemStack("${J}",1);M["maquinas/enderio9"].definirCarga(i,${rf});j.getComponent("minecraft:equippable").setEquipment("Chest",i)})()`, j);
  const carga = () => espiar(`M["maquinas/enderio9"].cargaItem(j.getComponent("minecraft:equippable").getEquipment("Chest"))`, j);
  await vestir(700000);
  await t.idle(25);
  j.runCommand("scriptevent cl:teste_jetpack voar 90");
  await t.idle(30);
  const cheio = corpo.getEquipment(EquipmentSlot.Chest);
  r.cheio = await carga();
  await vestir(60000);
  await t.idle(45);
  r.fraco = await carga();
  corpo.setEquipment(EquipmentSlot.Chest, cheio);
  await t.idle(45);
  r.volta = await carga();
  // Carregado no carregador com ele vestido e parado: vale a carga nova.
  await vestir(500000);
  await t.idle(45);
  r.novo = await carga();
  log(`jetpack_troca: ${JSON.stringify(r)}`);
  t.assert(r.cheio > 650000 && r.cheio < 700000, `carga do cheio voando: ${r.cheio}`);
  t.assert(r.fraco < 60000 && r.fraco > 50000, `o fraco, posto no ar, ficou com ${r.fraco} de 60.000`);
  t.assert(r.volta <= r.cheio && r.volta > r.cheio - 12000, `o cheio voltou com ${r.volta} de ${r.cheio}`);
  t.assert(r.novo <= 500000 && r.novo > 488000, `carga nova: ${r.novo}`);
  t.succeed();
});

// A aeronave gasta o combustível que o mod diz (até a 1.63.3, 20 vezes menos), e o balde da lava volta uma vez só.
teste("aeronave_combustivel", 900, async (t) => {
  const j = robo(t, { x: 1.5, y: 2, z: 1.5 }), inv = j.getComponent("minecraft:inventory").container, dim = t.getDimension(), r = {}, LAVA = "minecraft:lava_bucket", BALDE = "minecraft:bucket", Q = "cl:quadricoptero";
  const nave = () => dim.getEntities({ type: Q, location: t.worldLocation({ x: 5.5, y: 3, z: 5.5 }), maxDistance: 60 })[0], caldeira = (e) => espiar(`JSON.parse(world.getEntity("${e.id}").getDynamicProperty("cl:caldeira"))`);
  const por = async () => { j.teleport(t.worldLocation({ x: 2.5, y: 2, z: 2.5 })); await t.idle(10); inv.setItem(0, new ItemStack(Q, 1)); j.selectedSlotIndex = 0; j.lookAtBlock({ x: 5, y: 1, z: 5 }); j.useItemInSlotOnBlock(0, { x: 5, y: 1, z: 5 }, Direction.Up); await t.idle(15); return nave(); };
  const abastecer = async (e, item, n = 1) => { inv.setItem(0, new ItemStack(item, n)); j.selectedSlotIndex = 0; await t.idle(1); await espiar(`(M["utilidades/aeronaves"].abastecer(j, world.getEntity("${e.id}"), j.getComponent("minecraft:inventory").container.getItem(0)), 1)`, j); };
  const recolher = async (e) => { for (let k = 0; k < 3; k++) { j.teleport({ x: e.location.x - 1.5, y: e.location.y, z: e.location.z }, { facingLocation: e.location }); await t.idle(12); j.attackEntity(e); await t.idle(3); } };
  const chao = (id) => dim.getEntities({ type: "minecraft:item", location: t.worldLocation({ x: 4, y: 3, z: 4 }), maxDistance: 70 }).filter((x) => x.getComponent("item").itemStack.typeId === id).length;
  // Carvão: 200 ticks a 0,5 por tick.
  let e = await por();
  t.assert(!!e, "o quadricóptero não foi posto");
  await abastecer(e, "minecraft:coal", 8);
  r.posto = [await caldeira(e), quantos(j, "minecraft:coal")];
  j.runCommand("scriptevent cl:teste_aeronave quadricoptero 200");
  await t.idle(230);
  const c = await caldeira(e);
  r.gastou = 8 * 1600 - (c.n * 1600 + c.q);
  for (let k = 0; k < 40 && !e.isOnGround; k++) await t.idle(5);
  await recolher(e);
  r.carvao = [quantos(j, Q), quantos(j, "minecraft:coal"), e.isValid];
  // Lava: abastecer não devolve o balde; recolher devolve o balde cheio.
  inv.clearAll();
  e = await por();
  await abastecer(e, LAVA);
  r.lava = [quantos(j, LAVA), quantos(j, BALDE)];
  await recolher(e);
  r.devolvida = [quantos(j, Q), quantos(j, LAVA), quantos(j, BALDE) + chao(BALDE)];
  // Queimou: volta o balde vazio, um só, e recolher não dá lava de novo.
  inv.clearAll();
  e = await por();
  await abastecer(e, LAVA);
  j.runCommand("scriptevent cl:teste_aeronave quadricoptero 40");
  await t.idle(60);
  r.queimando = await caldeira(e);
  for (let k = 0; k < 40 && !e.isOnGround; k++) await t.idle(5);
  await recolher(e);
  await t.idle(5);
  r.queimada = [quantos(j, Q), quantos(j, LAVA) + chao(LAVA), quantos(j, BALDE) + chao(BALDE)];
  log(`aeronave_combustivel: ${JSON.stringify(r)}`);
  t.assert(r.posto[0].n === 8 && r.posto[0].q === 0 && r.posto[1] === 0, `carvão na caldeira: ${JSON.stringify(r.posto)}`);
  t.assert(r.gastou >= 75 && r.gastou <= 125, `em 200 ticks a 0,5 por tick gastou ${r.gastou}`);
  t.assert(r.carvao[0] === 1 && r.carvao[1] === 7 && !r.carvao[2], `recolhido com carvão: ${r.carvao}`);
  t.assert(`${r.lava}` === "0,0" && `${r.devolvida}` === "1,1,0", `lava: abastecer ${r.lava}, recolher ${r.devolvida}`);
  t.assert(r.queimando.n === 0 && r.queimando.q > 19000 && `${r.queimada}` === "1,0,1", `lava queimada: ${JSON.stringify(r.queimando)}, recolhida ${r.queimada}`);
  t.succeed();
});

// Missão "ter" conta a peça vestida, e abrir o painel da nave conta o que já foi consertado.
teste("missao_vestida", 300, async (t) => {
  const j = robo(t, { x: 2.5, y: 2, z: 2.5 }), inv = j.getComponent("minecraft:inventory").container, corpo = j.getComponent("equippable"), r = {};
  const estado = (f) => espiar(`(j.setDynamicProperty("cl:missoes", JSON.stringify({ v: 2, f: ${JSON.stringify(f)}, pl: [], c: {}, d: {}, e: [] })), 1)`, j), tem = (id) => espiar(`M["missoes/progresso"].lerEstado(j).f.includes("${id}")`, j);
  await t.idle(50); // o Diário já entrou na mochila
  await estado(["gc_oxigenio"]);
  await t.idle(60);
  r.antes = await tem("gc_equipamento");
  corpo.setEquipment(EquipmentSlot.Chest, new ItemStack("cl:equipamento_oxigenio", 1));
  await t.idle(60);
  r.vestido = await tem("gc_equipamento");
  // Painel: Casco e Núcleo já instalados por outra pessoa.
  const casco = await espiar(`M["missoes/lista"].MISSOES.find((m) => m.id === "casco").requer`);
  await estado([...casco, "gc_chefe"]);
  await espiar(`(world.setDynamicProperty("cl:reparos", "casco"), world.setDynamicProperty("cl:nucleo_salto", true), 1)`);
  const P = { x: 4, y: 2, z: 2 };
  t.setBlockType("cl:painel_nave", P);
  inv.setItem(8, new ItemStack("minecraft:stick", 1));
  j.selectedSlotIndex = 8;
  j.lookAtBlock(P);
  j.interactWithBlock(P, Direction.West);
  await t.idle(20);
  r.painel = [await tem("casco"), await tem("computador"), await tem("gc_nucleo"), await tem("gc_instalar")];
  log(`missao_vestida: ${JSON.stringify(r)}`);
  t.assert(!r.antes && r.vestido, `traje vestido: antes ${r.antes}, depois ${r.vestido}`);
  t.assert(`${r.painel}` === "true,false,true,true", `painel (casco, computador, núcleo, instalar): ${r.painel}`);
  t.succeed();
});
