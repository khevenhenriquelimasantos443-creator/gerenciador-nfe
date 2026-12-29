// Fases 15 a 23: gera itens, blocos, receitas, texturas, ícones e textos a partir de
// tools/dados/conteudo/f<fase>.mjs (um módulo por fase, que exporta { fase, mod, itens, blocos, receitas, dados }).
// - item:    { id, pt, en, icone: "forma:cor", pilha?, cat?, comp? }  (comp = componentes extras do item)
// - bloco:   { id, pt, en, tipo: "maquina" | "cubo" | "vidro", luz?, glifo?, cor?, padrao?, comp?, tick?, estados?,
//              girar?, dureza?, luzEmite?, loot?, extra?, permutacoes?, receita? }
// - receita: { id, tipo: "shaped" | "shapeless" | "furnace", padrao?, chave?, ingredientes?, entrada?, resultado, qtd?, tags? }
// Saída: BP/items, BP/blocks, BP/recipes (c_<id>.json), RP/textures/items/cl/c, RP/textures/blocks/cl/c,
// item_texture/terrain_texture, o trecho "Conteúdo" dos .lang e scripts/conteudo/gerado.ts (origem por mod e `dados`).
// Roda no build antes do Catálogo e do tsc.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FACE, PADRAO, hex, icone, png, vidroCom } from "./pintura.mjs";
import { comForma, voltaDe } from "./recipientes.mjs";

// Toda receita aparece no livro de receitas desde o começo (1.3.2): o livro vira o "JEI" do inventário.
const SEMPRE = { context: "AlwaysUnlocked" };

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const DADOS = join(RAIZ, "tools/dados/conteudo");
const pasta = (rel) => (mkdirSync(join(RAIZ, rel), { recursive: true }), join(RAIZ, rel));
const json = (rel, obj) => writeFileSync(join(RAIZ, rel), JSON.stringify(obj, null, 2) + "\n");
const lerJson = (rel) => JSON.parse(readFileSync(join(RAIZ, rel), "utf8"));

const fases = [];
for (const arq of existsSync(DADOS) ? readdirSync(DADOS).filter((a) => /^f\d+\.mjs$/.test(a)).sort() : []) {
  fases.push((await import(pathToFileURL(join(DADOS, arq)).href)).default);
}

const itemTex = lerJson("RP/textures/item_texture.json");
const terreno = lerJson("RP/textures/terrain_texture.json");
const dirIcone = pasta("RP/textures/items/cl/c");
const dirBloco = pasta("RP/textures/blocks/cl/c");
// Receitas geradas: apaga as antigas (c_*) para não sobrar receita de item que mudou de nome.
for (const a of readdirSync(join(RAIZ, "BP/recipes"))) if (a.startsWith("c_")) rmSync(join(RAIZ, "BP/recipes", a));

const nomes = { pt: [], en: [] };
const maquinas = []; // blocos do tipo "maquina" (os condutos de energia ligam neles, 1.11.0)
const origem = {};
const ingrediente = (i) => (i.startsWith("#") ? { tag: i.slice(1) } : { item: i });
const resultado1 = (r) => (r.qtd ? { item: r.resultado, count: r.qtd } : { item: r.resultado });
// r.devolve: itens que voltam junto (o balde vazio do creosoto, 1.13.0); só a receita com forma aceita mais de um resultado.
// 1.53.1: receita com forma que gasta balde cheio do jogo devolve o vazio. 1.64.0: garrafa de mel e cilindro também, e a receita
// sem forma que gasta um deles vira com forma (tools/recipientes.mjs).
function devolveAuto(r) {
  if (r.tipo !== "shaped" || r.devolve) return r.devolve;
  const volta = voltaDe(r.padrao.join("").split("").map((l) => r.chave[l]).filter(Boolean));
  return volta.length ? volta : undefined;
}
const resultado = (r) => {
  const d = devolveAuto(r);
  return d ? [resultado1(r), ...d.map((item) => ({ item }))] : resultado1(r);
};

function receita(r) {
  if (r.tipo === "shapeless" && voltaDe(r.ingredientes).length) r = { ...r, tipo: "shaped", ...comForma(r.ingredientes) };
  const desc = { identifier: `cl:c_${r.id}` };
  let corpo;
  if (r.tipo === "shaped") {
    corpo = { "minecraft:recipe_shaped": { description: desc, tags: r.tags ?? ["crafting_table"], pattern: r.padrao,
      key: Object.fromEntries(Object.entries(r.chave).filter(([k]) => r.padrao.join("").includes(k)).map(([k, v]) => [k, ingrediente(v)])), unlock: SEMPRE, result: resultado(r) } };
    if (r.prioridade) corpo["minecraft:recipe_shaped"].priority = r.prioridade; // maior = perde para a receita do jogo com o mesmo desenho
  } else if (r.tipo === "shapeless") {
    corpo = { "minecraft:recipe_shapeless": { description: desc, tags: r.tags ?? ["crafting_table"], ingredients: r.ingredientes.map(ingrediente),
      unlock: SEMPRE, result: resultado(r) } };
  } else if (r.tipo === "furnace") {
    corpo = { "minecraft:recipe_furnace": { description: desc, tags: r.tags ?? ["furnace"], input: r.entrada, output: r.resultado } };
  } else throw new Error(`receita ${r.id}: tipo ${r.tipo}`);
  json(`BP/recipes/c_${r.id}.json`, { format_version: "1.20.10", ...corpo });
}

function item(f, it) {
  writeFileSync(join(dirIcone, `${it.id}.png`), png(icone(it.icone)));
  itemTex.texture_data[`clc_${it.id}`] = { textures: `textures/items/cl/c/${it.id}` };
  json(`BP/items/${it.id}.json`, {
    format_version: "1.21.60",
    "minecraft:item": {
      description: { identifier: `cl:${it.id}`, menu_category: { category: it.cat ?? "items" } },
      components: {
        "minecraft:icon": `clc_${it.id}`,
        "minecraft:display_name": { value: `item.cl:${it.id}.name` },
        "minecraft:max_stack_size": it.pilha ?? 64,
        ...(it.comp ?? {}),
      },
    },
  });
  nomes.pt.push(`item.cl:${it.id}.name=${it.pt}`);
  nomes.en.push(`item.cl:${it.id}.name=${it.en}`);
  origem[`cl:${it.id}`] = it.mod ?? f.mod;
}

function textura(nome, pintor) {
  writeFileSync(join(dirBloco, `${nome}.png`), png(pintor));
  terreno.texture_data[`clc_${nome}`] = { textures: `textures/blocks/cl/c/${nome}` };
  return `clc_${nome}`;
}

// Modelo de bloco: ossos = { nome: [[origem, tamanho, material], ...] } (pixels, de -8 a 8 em x e z).
function geometria(id, ossos) {
  const face = (w, h, mat) => ({ uv: [0, 0], uv_size: [Math.max(1, Math.min(16, w)), Math.max(1, Math.min(16, h))], material_instance: mat });
  const bones = Object.entries(ossos).map(([name, cubos]) => ({
    name,
    pivot: [0, 0, 0],
    cubes: cubos.map(([origin, size, mat = "*"]) => ({
      origin,
      size,
      uv: {
        north: face(size[0], size[1], mat), south: face(size[0], size[1], mat), east: face(size[2], size[1], mat),
        west: face(size[2], size[1], mat), up: face(size[0], size[2], mat), down: face(size[0], size[2], mat),
      },
    })),
  }));
  json(`RP/models/blocks/cl_${id}.geo.json`, {
    format_version: "1.12.0",
    "minecraft:geometry": [{ description: { identifier: `geometry.cl.${id}`, texture_width: 16, texture_height: 16, visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] }, bones }],
  });
}

const QUATRO_FACES = ["frente", "lado", "topo", "baixo"];
function bloco(f, b) {
  const comps = {};
  let mats;
  let quatroFaces = false;
  if (b.tipo === "maquina") {
    maquinas.push(`cl:${b.id}`);
    const luz = b.luz ?? "ciano";
    const t = {
      frente: textura(`${b.id}_frente`, FACE.frente(luz, b.glifo ?? "engrenagem")),
      lado: textura(`${b.id}_lado`, FACE.lado(luz)),
      topo: textura(`${b.id}_topo`, FACE.topo(luz)),
      baixo: textura(`${b.id}_baixo`, FACE.baixo()),
    };
    const m = (tex, acesa) => ({ texture: tex, render_method: "opaque", ...(acesa ? { face_dimming: false, ambient_occlusion: 0 } : {}) });
    mats = { "*": m(t.lado), north: m(t.frente, true), up: m(t.topo), down: m(t.baixo) };
  } else {
    const c = hex(b.cor ?? "#999999");
    const vidro = b.tipo === "vidro";
    const pintor = vidro && b.padrao ? vidroCom(PADRAO[b.padrao](c), c) : PADRAO[vidro ? "vidro" : b.padrao ?? "liso"](c);
    const lado = textura(b.id, pintor);
    const rm = vidro ? "blend" : "opaque";
    mats = { "*": { texture: lado, render_method: rm } };
    if (b.topo) mats.up = mats.down = { texture: textura(`${b.id}_topo`, PADRAO[b.topo](c)), render_method: rm };
    if (vidro) comps["minecraft:light_dampening"] = 0;
    // Arte importada com as 4 faces (frente, lado, topo, baixo): cada face no seu lado, e o bloco vira de
    // frente para quem coloca, como as máquinas (tools/importar-icones.py; a arte entra no aplicar-icones).
    if (QUATRO_FACES.every((f) => existsSync(join(RAIZ, `RP/textures/blocks/cl/arte/${b.id}_${f}.png`)))) {
      const [fr, la, to, ba] = QUATRO_FACES.map((f) => textura(`${b.id}_${f}`, pintor));
      mats = { "*": { texture: la, render_method: rm }, north: { texture: fr, render_method: rm }, up: { texture: to, render_method: rm }, down: { texture: ba, render_method: rm } };
      quatroFaces = true;
    }
  }
  Object.assign(comps, {
    "minecraft:geometry": "minecraft:geometry.full_block",
    "minecraft:material_instances": mats,
    "minecraft:destructible_by_mining": { seconds_to_destroy: b.dureza ?? (b.tipo === "maquina" ? 1.5 : 2) },
    "minecraft:destructible_by_explosion": { explosion_resistance: b.resistencia ?? 6 },
    "minecraft:map_color": b.cor ?? "#c9ced3",
  });
  if (b.luzEmite) comps["minecraft:light_emission"] = b.luzEmite;
  if (b.loot) comps["minecraft:loot"] = b.loot;
  if (b.tick) comps["minecraft:tick"] = { interval_range: Array.isArray(b.tick) ? b.tick : [b.tick, b.tick], looping: true };
  if (b.comp) comps[b.comp] = {};
  // Materiais a mais (b.materiais: { nome: { cor, padrao } }) e modelo próprio (b.geometria: { ossos, visivel }),
  // com ossos que aparecem conforme um estado do bloco (bone_visibility).
  for (const [nome, m] of Object.entries(b.materiais ?? {}))
    mats[nome] = { texture: textura(`${b.id}_${nome}`, PADRAO[m.padrao ?? "liso"](hex(m.cor))), render_method: "opaque" };
  if (b.geometria) {
    comps["minecraft:geometry"] = { identifier: `geometry.cl.${b.id}`, ...(b.geometria.visivel ? { bone_visibility: b.geometria.visivel } : {}) };
    comps["minecraft:light_dampening"] = 0;
    geometria(b.id, b.geometria.ossos);
  }
  Object.assign(comps, b.extra ?? {});
  const girar = b.girar ?? (b.tipo === "maquina" || quatroFaces);
  const description = { identifier: `cl:${b.id}`, menu_category: { category: b.menu ?? "items" } };
  if (b.estados) description.states = b.estados;
  const permutations = [...(b.permutacoes ?? [])];
  // Eixos (1.9.0, Create): de pé, deitados ao norte-sul ou ao leste-oeste, conforme a face onde se encosta.
  if (b.eixo) {
    description.traits = { "minecraft:placement_position": { enabled_states: ["minecraft:block_face"] } };
    for (const [faces, rot] of [[["north", "south"], [90, 0, 0]], [["east", "west"], [0, 0, 90]]])
      permutations.push({ condition: faces.map((f) => `q.block_state('minecraft:block_face') == '${f}'`).join(" || "), components: { "minecraft:transformation": { rotation: rot } } });
  } else if (b.face) {
    // Painéis (1.11.0): o estado minecraft:block_face diz em que face o bloco foi encostado (os ossos e as caixas
    // de cada face vêm em b.geometria.visivel e b.permutacoes).
    description.traits = { "minecraft:placement_position": { enabled_states: ["minecraft:block_face"] } };
  } else if (girar) {
    description.traits = { "minecraft:placement_direction": { enabled_states: ["minecraft:cardinal_direction"], y_rotation_offset: 180 } };
    for (const [dir, rot] of [["north", 0], ["west", 90], ["south", 180], ["east", -90]])
      permutations.push({ condition: `q.block_state('minecraft:cardinal_direction') == '${dir}'`, components: { "minecraft:transformation": { rotation: [0, rot, 0] } } });
  }
  json(`BP/blocks/${b.id}.json`, {
    format_version: "1.26.30",
    "minecraft:block": { description, components: comps, ...(permutations.length ? { permutations } : {}) },
  });
  nomes.pt.push(`tile.cl:${b.id}.name=${b.pt}`);
  nomes.en.push(`tile.cl:${b.id}.name=${b.en}`);
  origem[`cl:${b.id}`] = b.mod ?? f.mod;
}

const dadosTs = [];
for (const f of fases) {
  for (const it of f.itens ?? []) item(f, it);
  for (const b of f.blocos ?? []) bloco(f, b);
  for (const r of f.receitas ?? []) receita(r);
  for (const [k, v] of Object.entries(f.textos ?? {})) {
    nomes.pt.push(`${k}=${v[0]}`);
    nomes.en.push(`${k}=${v[1]}`);
  }
  if (f.dados) dadosTs.push(`export const DADOS_F${f.fase} = ${JSON.stringify(f.dados)} as const;`);
}
json("RP/textures/item_texture.json", itemTex);
json("RP/textures/terrain_texture.json", terreno);

for (const [arq, lingua] of [["RP/texts/pt_BR.lang", "pt"], ["RP/texts/en_US.lang", "en"]]) {
  const INI = "## Conteúdo das Fases 10 e 15+ (gerado por tools/gerar-conteudo.mjs)", FIM = "## fim Conteúdo";
  let texto = readFileSync(join(RAIZ, arq), "utf8");
  const i = texto.indexOf(INI);
  if (i >= 0) texto = texto.slice(0, i) + texto.slice(texto.indexOf(FIM) + FIM.length + 1);
  writeFileSync(join(RAIZ, arq), `${texto.trimEnd()}\n${INI}\n${nomes[lingua].join("\n")}\n${FIM}\n`);
}

pasta("scripts/conteudo");
writeFileSync(join(RAIZ, "scripts/conteudo/gerado.ts"), `// Gerado por tools/gerar-conteudo.mjs a partir de tools/dados/conteudo/. Não edite à mão.
export const ORIGEM_CONTEUDO: Readonly<Record<string, string>> = ${JSON.stringify(origem)};
export const MAQUINAS_CONTEUDO: ReadonlyArray<string> = ${JSON.stringify(maquinas)};
${dadosTs.join("\n")}
`);
console.log(`conteúdo: ${fases.length} fases, ${Object.keys(origem).length} itens e blocos`);
