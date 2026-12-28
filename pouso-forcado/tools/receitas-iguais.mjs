// Acha receitas que pedem a mesma coisa na mesma mesa e dão resultados diferentes (1.64.0). O jogo só entrega uma delas, e a outra
// some sem aviso. Compara as receitas do pack entre si e com as do Minecraft (tools/dados/receitas_vanilla.json, feito pelo
// tools/gerar-ids-vanilla.mjs). Quem usa: tools/validar.mjs. Uma receita com "priority" maior perde de propósito e não conta.
const mc = (id) => (id.includes(":") ? id : `minecraft:${id}`);

// As receitas do jogo ainda usam nomes antigos com número: aqui viram os nomes de hoje.
const CORES = "white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black".split(" ");
const MADEIRAS = "oak spruce birch jungle acacia dark_oak mangrove bamboo".split(" ");
const CORANTE = ["ink_sac", "red_dye", "green_dye", "cocoa_beans", "lapis_lazuli", "purple_dye", "cyan_dye", "light_gray_dye", "gray_dye", "pink_dye", "lime_dye", "yellow_dye", "light_blue_dye", "magenta_dye", "orange_dye", "bone_meal", "black_dye", "brown_dye", "blue_dye", "white_dye"];
const HOJE = {
  chain: "iron_chain", appleenchanted: "enchanted_golden_apple", netherstar: "nether_star", speckled_melon: "glistering_melon_slice", carrotonastick: "carrot_on_a_stick", emptymap: "empty_map",
  chorus_fruit_popped: "popped_chorus_fruit", fish: "cod", cooked_fish: "cooked_cod", horsearmorgold: "golden_horse_armor", horsearmoriron: "iron_horse_armor", horsearmorleather: "leather_horse_armor",
  muttonraw: "mutton", muttoncooked: "cooked_mutton", melon: "melon_slice", reeds: "sugar_cane", record_5: "music_disc_5", sealantern: "sea_lantern", darkoak_sign: "dark_oak_sign", sign: "oak_sign",
  turtle_shell_piece: "turtle_scute", log: "oak_log", log2: "acacia_log", wood: "oak_wood", boat: "oak_boat", chest_boat: "oak_chest_boat", carpet: "white_carpet",
};
const POR_NUMERO = {
  quartz_block: ["quartz_block", "chiseled_quartz_block", "quartz_pillar", "smooth_quartz"], sandstone: ["sandstone", "chiseled_sandstone", "cut_sandstone", "smooth_sandstone"],
  red_sandstone: ["red_sandstone", "chiseled_red_sandstone", "cut_red_sandstone", "smooth_red_sandstone"], purpur_block: ["purpur_block", "purpur_block", "purpur_pillar"], bucket: ["bucket", "milk_bucket"],
  skull: ["skeleton_skull", "wither_skeleton_skull", "zombie_head", "player_head", "creeper_head", "dragon_head", "piglin_head"], coal: ["coal", "charcoal"], prismarine: ["prismarine", "dark_prismarine", "prismarine_bricks"],
  stone: ["stone", "granite", "polished_granite", "diorite", "polished_diorite", "andesite", "polished_andesite"], sand: ["sand", "red_sand"], dye: CORANTE, carpet: CORES.map((c) => `${c}_carpet`),
  log: MADEIRAS.slice(0, 4).map((m) => `${m}_log`), log2: MADEIRAS.slice(4, 6).map((m) => `${m}_log`), wood: [...MADEIRAS.slice(0, 6).map((m) => `${m}_wood`), "", "", ...MADEIRAS.slice(0, 6).map((m) => `stripped_${m}_wood`)],
  boat: MADEIRAS.map((m) => (m === "bamboo" ? "bamboo_raft" : `${m}_boat`)), chest_boat: MADEIRAS.map((m) => (m === "bamboo" ? "bamboo_chest_raft" : `${m}_chest_boat`)),
};
/** "minecraft:dye" + 4 → "minecraft:lapis_lazuli". Número que não tem nome novo fica no fim ("minecraft:bed:3"). */
export function nomeDeHoje(id, dado) {
  const [, espaco, nome, numero] = mc(id).toLowerCase().match(/^([^:]+):([^:]+)(?::(\d+))?$/);
  if (espaco !== "minecraft") return `${espaco}:${nome}`;
  const n = numero !== undefined ? Number(numero) : dado;
  const novo = n !== undefined ? POR_NUMERO[nome]?.[n] : undefined;
  if (novo) return `minecraft:${novo}`;
  const base = `minecraft:${HOJE[nome] ?? nome}`;
  return n && n !== 32767 ? `${base}:${n}` : base;
}
const ingrediente = (x) => (typeof x === "string" ? nomeDeHoje(x) : x.tag ? `#${x.tag}` : nomeDeHoje(x.item, x.data));
/** Receita no formato curto: [arquivo, mesas, molde (ou 0), ingredientes, resultado, prioridade]. undefined: tipo que não se compara. */
export function curta(json, arquivo) {
  const tipo = Object.keys(json).find((k) => /^minecraft:recipe_(shaped|shapeless|furnace)$/.test(k));
  if (!tipo) return undefined;
  const x = json[tipo], sai = [x.result ?? x.output].flat().map((y) => (typeof y === "string" ? `1 ${nomeDeHoje(y)}` : `${y.count ?? 1} ${nomeDeHoje(y.item, y.data)}`)).join(" + ");
  const [molde, entra] = tipo.endsWith("shaped")
    ? [x.pattern, Object.fromEntries(Object.entries(x.key).map(([c, y]) => [c, ingrediente(y)]))]
    : [0, tipo.endsWith("furnace") ? [ingrediente(x.input)] : x.ingredients.flatMap((y) => Array(y.count ?? 1).fill(ingrediente(y)))];
  return [arquivo, x.tags ?? [], molde, entra, sai, x.priority ?? 0];
}

function abrir([nome, mesas, molde, entra, sai, prioridade]) {
  if (!molde) return { nome, mesas, sai, prioridade, lista: entra };
  // Tira linhas e colunas vazias da beira: o jogo aceita o molde em qualquer canto da mesa.
  const largura = Math.max(...molde.map((l) => l.length));
  let l = molde.map((s) => s.padEnd(largura));
  while (l.length && !l[0].trim()) l = l.slice(1);
  while (l.length && !l.at(-1).trim()) l = l.slice(0, -1);
  while (l.length && l.every((s) => s[0] === " ")) l = l.map((s) => s.slice(1));
  while (l.length && l.every((s) => s.at(-1) === " ")) l = l.map((s) => s.slice(0, -1));
  const casas = l.map((s) => [...s].map((c) => (c === " " ? undefined : entra[c])));
  return { nome, mesas, sai, prioridade, casas, lista: casas.flat().filter(Boolean) };
}
/**
 * Pares em conflito. `pack` e `jogo`: receitas curtas; `membros(tag)`: itens de uma tag.
 * Devolve { conflitos: [[a, b]], repetidas: [[a, b]] } (repetidas: mesma entrada e mesmo resultado, inofensivas).
 */
export function receitasIguais(pack, jogo, membros) {
  const conjuntos = new Map();
  const conjunto = (i) => {
    if (!conjuntos.has(i)) conjuntos.set(i, new Set(i.startsWith("#") ? [...membros(i.slice(1))].map(mc) : [i]));
    return conjuntos.get(i);
  };
  const cruza = (a, b) => {
    if (a === b) return true;
    const A = conjunto(a), B = conjunto(b), [menor, maior] = A.size < B.size ? [A, B] : [B, A];
    for (const x of menor) if (maior.has(x)) return true;
    return false;
  };
  const molde = (a, b, espelho) => {
    if (a.length !== b.length || a[0].length !== b[0].length) return false;
    return a.every((linha, y) => linha.every((ia, x) => {
      const ib = b[y][espelho ? linha.length - 1 - x : x];
      return ia === undefined ? ib === undefined : ib !== undefined && cruza(ia, ib);
    }));
  };
  // Sem molde: dá para casar cada ingrediente de uma com um da outra?
  const lista = (A, B) => {
    const par = Array(B.length).fill(-1);
    const tenta = (i, vistos) => B.some((b, j) => {
      if (vistos.has(j) || !cruza(A[i], b)) return false;
      vistos.add(j);
      if (par[j] >= 0 && !tenta(par[j], vistos)) return false;
      par[j] = i;
      return true;
    });
    return A.every((_, i) => tenta(i, new Set()));
  };
  const P = pack.map(abrir), J = jogo.map(abrir), porMesa = new Map();
  [...P, ...J].forEach((r, i) => {
    r.ordem = i;
    for (const m of new Set(r.mesas)) {
      const k = `${m} ${r.lista.length}`;
      (porMesa.get(k) ?? porMesa.set(k, []).get(k)).push(r);
    }
  });
  const conflitos = [], repetidas = [], vistos = new Set();
  for (const a of P)
    for (const m of new Set(a.mesas)) {
      if (m === "stonecutter") continue; // o cortador mostra todas as opções
      for (const b of porMesa.get(`${m} ${a.lista.length}`)) {
        if (b.ordem <= a.ordem || vistos.has(`${a.ordem} ${b.ordem}`)) continue;
        const igual = a.casas && b.casas ? molde(a.casas, b.casas, false) || molde(a.casas, b.casas, true) : lista(a.lista, b.lista);
        if (!igual) continue;
        vistos.add(`${a.ordem} ${b.ordem}`);
        if (a.sai === b.sai) repetidas.push([a, b]);
        else if (a.prioridade === b.prioridade) conflitos.push([a, b]);
      }
    }
  return { conflitos, repetidas };
}
