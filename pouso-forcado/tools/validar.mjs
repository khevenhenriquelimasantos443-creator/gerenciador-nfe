// Validador do add-on: confere TODOS os arquivos dos três packs e o código, uns contra os outros. Não muda nada.
//   node tools/validar.mjs            erros e o resumo dos avisos (roda também no fim do `npm run build`)
//   node tools/validar.mjs --tudo     mostra a lista completa dos avisos (arquivos órfãos, textos sem uso...)
// Erro = o jogo descarta, troca por textura rosa ou mostra chave crua. Aviso = sobra que não atrapalha.
// As listas do jogo (itens, blocos, sons, receitas...) são as da versão mínima: tools/dados/{vanilla_minima,receitas_vanilla}.json.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { validarScripts } from "./validar-scripts.mjs";
import { lerEstrutura } from "./nbt-ler.mjs";
import { conferirNomes, conferirPublicado } from "./nomes-salvos.mjs";
import { lerPng } from "./png.mjs";
import { curta, receitasIguais } from "./receitas-iguais.mjs";
import { voltaDe } from "./recipientes.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const TUDO = process.argv.includes("--tudo");
const PACKS = ["BP", "RP", "RP_menu"];
// Publicado no CurseForge: trocar qualquer um destes faz o jogo tratar o pack como outro.
const UUIDS = {
  BP: ["4d9569a2-3c1b-4044-b3f4-74bd75dab9dd", "3023a31b-3ccf-428a-8fe0-e03fdf1cae27", "e417c113-dfc9-4e46-8dcc-5654a3e128c2"],
  RP: ["3b16a1a8-8620-4d50-b02b-6528c756a7c0", "d946bad2-c11a-4206-914f-bb84dd77b986"],
  RP_menu: ["2835057b-f8ce-43de-a6ad-250eb060d71e", "c79cc95e-c49f-4e22-b916-46e9eaf648e1"],
};

const erros = new Map(), avisos = new Map();
const por = (m) => (tipo, oque) => void (m.get(tipo) ?? m.set(tipo, new Set()).get(tipo)).add(oque);
const erro = por(erros), aviso = por(avisos);

const listar = (p) => (existsSync(p) ? readdirSync(p) : []).flatMap((n) => (statSync(join(p, n)).isDirectory() ? listar(join(p, n)) : [join(p, n)]));
const rel = (a) => relative(RAIZ, a).replaceAll("\\", "/");
const V = JSON.parse(readFileSync(join(RAIZ, "tools/dados/vanilla_minima.json"), "utf8"));
const conj = (c) => new Set(c);
const VAN = {
  itens: conj(Object.keys(V.itens)), blocos: conj(Object.keys(V.blocos)), entidades: conj(V.entidades), sons: conj(V.sons), particulas: conj(V.particulas),
  geometrias: conj(V.geometrias), animacoes: conj([...V.animacoes, ...V.controladores]), renderControllers: conj(V.renderControllers), materiais: conj(V.materiais),
  texturas: conj(V.texturas), saque: conj(V.saque), atlasItens: conj(V.atlasItens), atlasBlocos: conj(V.atlasBlocos), nevoas: conj(V.nevoas), biomas: conj(V.biomas),
};

// ---------------------------------------------------------------------------------------------------------------------------------
// 1. Estrutura: codificação, JSON, chave repetida, caminhos e manifestos
// ---------------------------------------------------------------------------------------------------------------------------------
/** Chaves repetidas no mesmo objeto (o JSON.parse fica calado com a última). */
function repetidas(t) {
  const fora = [], pilha = [];
  const re = /"((?:[^"\\]|\\.)*)"\s*(:)?|[{}[\]]/g;
  for (let m; (m = re.exec(t)); ) {
    if (m[0] === "{") pilha.push(new Set());
    else if (m[0] === "[") pilha.push(null);
    else if (m[0] === "}" || m[0] === "]") pilha.pop();
    else if (m[2]) {
      const topo = pilha.at(-1);
      if (topo?.has(m[1])) fora.push(m[1]);
      topo?.add(m[1]);
    }
  }
  return fora;
}

const arquivos = PACKS.flatMap((p) => listar(join(RAIZ, p)));
const json = new Map(); // caminho relativo -> conteúdo
const minusculas = new Map();
for (const arq of arquivos) {
  const r = rel(arq), noPack = r.slice(r.indexOf("/") + 1);
  if (!statSync(arq).size) erro("arquivo vazio", r);
  if (/[^A-Za-z0-9_\-./]/.test(r)) erro("caminho com acento, espaço ou símbolo", r);
  if (noPack.length > 80) erro("caminho com mais de 80 letras (o jogo não lê no console)", `${r} (${noPack.length})`);
  if (/[A-Z]/.test(noPack) && !/^texts\/(pt_BR|en_US)\.lang$/.test(noPack)) erro("caminho com maiúscula", r);
  const igual = minusculas.get(r.toLowerCase());
  if (igual) erro("dois arquivos que só mudam na maiúscula", `${igual} e ${r}`);
  minusculas.set(r.toLowerCase(), r);
  if (!/\.(json|lang|js)$/.test(arq)) continue;
  const b = readFileSync(arq), t = b.toString("utf8");
  if (b[0] === 0xef && b[1] === 0xbb) erro("arquivo com BOM", r);
  if (b.includes(0)) erro("arquivo com byte nulo", r);
  if (t.includes("\uFFFD") || /Ã[£©§µ¡­ª³º¢]|Â[°º·]/.test(t)) erro("codificação errada (não é UTF-8 limpo)", r);
  if (!arq.endsWith(".json")) continue;
  try {
    json.set(r, JSON.parse(t));
  } catch (e) {
    erro("JSON inválido", `${r}: ${e.message}`);
    continue;
  }
  for (const k of repetidas(t)) erro("chave repetida no JSON", `${r}: ${k}`);
}
const dosJson = (pasta) => [...json].filter(([r]) => r.startsWith(pasta + "/"));

const versao = readFileSync(join(RAIZ, "scripts/config.ts"), "utf8").match(/export const VERSAO = "([\d.]+)"/)?.[1];
const minima = json.get("BP/manifest.json").header.min_engine_version;
const todosUuids = [];
for (const p of PACKS) {
  const m = json.get(`${p}/manifest.json`), ids = [m.header.uuid, ...m.modules.map((x) => x.uuid)];
  todosUuids.push(...ids);
  if (JSON.stringify(ids) !== JSON.stringify(UUIDS[p])) erro("UUID diferente do publicado", `${p}: ${ids.join(", ")}`);
  for (const [onde, v] of [["header", m.header.version], ...m.modules.map((x) => [x.type, x.version]), ...(m.dependencies ?? []).filter((d) => d.uuid).map((d) => ["dependência", d.version])]) {
    if (v.join(".") !== versao) erro("versão diferente da do config.ts", `${p}/manifest.json, ${onde}: ${v.join(".")} (config.ts: ${versao})`);
  }
  if (m.header.min_engine_version.join(".") !== minima.join(".")) erro("min_engine_version diferente entre os packs", p);
  for (const x of m.modules) if (x.entry && !existsSync(join(RAIZ, p, x.entry))) erro("entry do script não existe", `${p}/${x.entry}`);
}
if (new Set(todosUuids).size !== todosUuids.length) erro("UUID repetido", todosUuids.join(", "));
const depende = (p, uuid) => (json.get(`${p}/manifest.json`).dependencies ?? []).some((d) => d.uuid === uuid);
if (!depende("BP", UUIDS.RP[0]) || !depende("RP", UUIDS.BP[0])) erro("BP e RP não dependem um do outro", "manifest.json");

const maior = (a, b) => {
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
};
for (const [r, d] of json) {
  const f = d?.format_version;
  if (r.endsWith("manifest.json") || f === undefined) continue;
  const v = Array.isArray(f) ? f : String(f).split(".").map(Number);
  if (v.some(Number.isNaN) || maior(v, minima)) erro("format_version mais novo que a versão mínima (o jogo recusa o arquivo)", `${r}: ${f}`);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 2. Textos
// ---------------------------------------------------------------------------------------------------------------------------------
function lerLang(arq) {
  const m = new Map();
  readFileSync(arq, "utf8").split("\n").forEach((l, i) => {
    const s = l.replace(/\r$/, "");
    if (!s.trim() || s.startsWith("##")) return;
    const k = s.indexOf("=");
    if (k < 1) return erro("linha do .lang sem '='", `${rel(arq)}:${i + 1}`);
    const chave = s.slice(0, k), valor = s.slice(k + 1).replace(/\t##.*$/, "");
    if (m.has(chave)) erro("chave repetida no .lang", `${rel(arq)}: ${chave}`);
    if (!valor.trim()) erro("texto vazio no .lang", `${rel(arq)}: ${chave}`);
    m.set(chave, valor);
  });
  return m;
}
const marcas = (t) => (t.match(/%\d+(\$[sd])?|%[sd]/g) ?? []).map((x) => x.replace(/\$[sd]$/, "")).sort().join(" ");
const LANG = {};
for (const p of ["RP", "RP_menu"]) {
  const pt = lerLang(join(RAIZ, p, "texts/pt_BR.lang")), en = lerLang(join(RAIZ, p, "texts/en_US.lang"));
  for (const k of pt.keys()) if (!en.has(k)) erro("texto só em português", `${p}: ${k}`);
  for (const k of en.keys()) if (!pt.has(k)) erro("texto só em inglês", `${p}: ${k}`);
  for (const [k, t] of pt) if (en.has(k) && marcas(t) !== marcas(en.get(k))) erro("marcas (%1, %s) diferentes entre os idiomas", `${p}: ${k}: "${marcas(t)}" e "${marcas(en.get(k))}"`);
  LANG[p] = pt;
}
const TEXTOS = LANG.RP;
const usadosLang = new Set();
const texto = (chave, onde) => {
  usadosLang.add(chave);
  if (!TEXTOS.has(chave)) erro("texto que falta (aparece a chave crua no jogo)", `${chave} (${onde})`);
};

// ---------------------------------------------------------------------------------------------------------------------------------
// 3. Imagens e atlas
// ---------------------------------------------------------------------------------------------------------------------------------
const imagens = new Map(); // caminho sem extensão -> { w, h }
const imagensUsadas = new Set();
for (const p of ["RP", "RP_menu"]) {
  for (const arq of listar(join(RAIZ, p)).filter((a) => /\.(png|tga|jpg)$/.test(a))) {
    const r = rel(arq), chave = r.slice(p.length + 1).replace(/\.\w+$/, "");
    if (imagens.has(`${p}:${chave}`)) erro("a mesma imagem com duas extensões", r);
    let img = {};
    if (arq.endsWith(".png")) {
      try {
        img = lerPng(arq);
        if (!img.w || !img.h || img.rgba.length < img.w * img.h * 4) throw new Error("dados incompletos");
      } catch (e) {
        erro("PNG corrompido", `${r}: ${e.message}`);
      }
    }
    imagens.set(`${p}:${chave}`, { w: img.w, h: img.h, arq: r });
  }
}
const imagem = (caminho, onde, tipo = "textura que não existe") => {
  const c = caminho.replace(/\.(png|tga)$/, "");
  imagensUsadas.add(`RP:${c}`);
  if (!imagens.has(`RP:${c}`) && !VAN.texturas.has(c)) erro(tipo, `${c} (${onde})`);
  return imagens.get(`RP:${c}`);
};
const atlasItens = new Map(), atlasBlocos = new Map(), chavesUsadas = new Set();
const caminhosDe = (t) => (Array.isArray(t) ? t : t?.variations ?? [t]).flatMap((x) => (typeof x === "string" ? [x] : x?.path ? [x.path] : x?.variations ? caminhosDe(x) : []));
for (const [arq, mapa] of [["item_texture", atlasItens], ["terrain_texture", atlasBlocos]]) {
  for (const [k, v] of Object.entries(json.get(`RP/textures/${arq}.json`).texture_data)) {
    const cs = caminhosDe(v.textures);
    if (!cs.length) erro("chave do atlas sem textura", `${arq}: ${k}`);
    mapa.set(k, cs);
    for (const c of cs) imagem(c, `${arq}: ${k}`);
  }
}
const texturaDeBloco = (k, onde) => {
  chavesUsadas.add(`b:${k}`);
  if (!atlasBlocos.has(k) && !VAN.atlasBlocos.has(k)) erro("textura de bloco fora do terrain_texture.json (fica rosa)", `${k} (${onde})`);
};
const texturaDeItem = (k, onde) => {
  chavesUsadas.add(`i:${k}`);
  if (!atlasItens.has(k) && !VAN.atlasItens.has(k)) erro("ícone fora do item_texture.json (fica sem ícone)", `${k} (${onde})`);
};
const flipbooks = json.get("RP/textures/flipbook_textures.json");
const vistosFlip = new Set();
for (const f of flipbooks) {
  const img = imagem(f.flipbook_texture, `flipbook ${f.atlas_tile}`), onde = `flipbook ${f.atlas_tile}`;
  if (vistosFlip.has(f.atlas_tile)) erro("flipbook repetido", f.atlas_tile);
  vistosFlip.add(f.atlas_tile);
  if (!atlasBlocos.has(f.atlas_tile)) erro("flipbook de chave que não está no terrain_texture.json", f.atlas_tile);
  else if (!atlasBlocos.get(f.atlas_tile).includes(f.flipbook_texture)) erro("flipbook com imagem diferente da do atlas", `${onde}: ${f.flipbook_texture} e ${atlasBlocos.get(f.atlas_tile)}`);
  if (img?.w && img.h % img.w) erro("flipbook com altura que não é múltipla da largura", `${onde}: ${img.w}x${img.h}`);
  const quadros = img?.w ? img.h / img.w : 0;
  for (const n of Array.isArray(f.frames) ? f.frames : []) if (n >= quadros) erro("flipbook com quadro que não existe", `${onde}: quadro ${n} de ${quadros}`);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 4. Modelos, animações e controladores do RP
// ---------------------------------------------------------------------------------------------------------------------------------
const geometrias = new Map(), animacoes = new Map(), renderControllers = new Map(), particulas = new Map(), nevoas = new Map();
const guardar = (mapa, id, r, oque) => {
  if (mapa.has(id)) erro(`${oque} com o mesmo nome em dois lugares`, `${id}: ${mapa.get(id).r} e ${r}`);
  mapa.set(id, { r, usado: false });
};
for (const [r, d] of dosJson("RP/models")) {
  const gs = d["minecraft:geometry"] ?? [];
  if (!gs.length) erro("modelo sem geometria", r);
  for (const g of gs) {
    guardar(geometrias, g.description.identifier, r, "geometria");
    const ossos = new Set((g.bones ?? []).map((b) => b.name));
    for (const b of g.bones ?? []) if (b.parent && !ossos.has(b.parent)) erro("osso com pai que não existe", `${r}: ${b.name} -> ${b.parent}`);
    geometrias.get(g.description.identifier).g = g;
  }
}
for (const [r, d] of dosJson("RP/animations")) for (const [id, a] of Object.entries(d.animations ?? {})) (guardar(animacoes, id, r, "animação"), (animacoes.get(id).a = a));
for (const [r, d] of dosJson("RP/animation_controllers")) for (const id of Object.keys(d.animation_controllers ?? {})) guardar(animacoes, id, r, "controlador de animação");
for (const [r, d] of dosJson("RP/render_controllers")) for (const id of Object.keys(d.render_controllers ?? {})) guardar(renderControllers, id, r, "render controller");
for (const [r, d] of dosJson("RP/particles")) {
  guardar(particulas, d.particle_effect.description.identifier, r, "partícula");
  imagem(d.particle_effect.description.basic_render_parameters.texture, r);
}
for (const [r, d] of dosJson("RP/fogs")) guardar(nevoas, d["minecraft:fog_settings"].description.identifier, r, "névoa");
const usar = (mapa, van, id, onde, oque) => {
  if (mapa.has(id)) mapa.get(id).usado = true;
  else if (!van.has(id)) erro(`${oque} que não existe`, `${id} (${onde})`);
};
const geometria = (id, onde) => {
  // Do motor (não estão nos arquivos do jogo).
  if (["minecraft:geometry.full_block", "minecraft:geometry.cross", "minecraft:geometry.full_block_v1"].includes(id)) return;
  usar(geometrias, VAN.geometrias, id, onde, "geometria");
};

// ---------------------------------------------------------------------------------------------------------------------------------
// 5. Itens e blocos
// ---------------------------------------------------------------------------------------------------------------------------------
const itens = new Map(), blocos = new Map(), entidades = new Map(), tagsItem = new Map(Object.entries(V.tagsItem).map(([k, l]) => [k, new Set(l)])), tagsBloco = new Set(Object.keys(V.tagsBloco));
for (const [r, d] of dosJson("BP/items")) {
  const i = d["minecraft:item"], id = i?.description?.identifier;
  if (!id) { erro("item sem identificador", r); continue; }
  if (itens.has(id)) erro("item definido duas vezes", `${id}: ${itens.get(id).r} e ${r}`);
  itens.set(id, { r, c: i.components, desc: i.description });
  for (const t of i.components["minecraft:tags"]?.tags ?? []) (tagsItem.get(t) ?? tagsItem.set(t, new Set()).get(t)).add(id);
}
for (const [r, d] of dosJson("BP/blocks")) {
  const b = d["minecraft:block"], id = b?.description?.identifier;
  if (!id) { erro("bloco sem identificador", r); continue; }
  if (blocos.has(id)) erro("bloco definido duas vezes", `${id}: ${blocos.get(id).r} e ${r}`);
  blocos.set(id, { r, c: b.components, desc: b.description, perms: b.permutations ?? [] });
  for (const k of Object.keys(b.components)) if (k.startsWith("tag:")) tagsBloco.add(k.slice(4));
}
for (const [r, d] of dosJson("BP/entities")) {
  const e = d["minecraft:entity"], id = e?.description?.identifier;
  if (!id) { erro("entidade sem identificador", r); continue; }
  if (entidades.has(id)) erro("entidade definida duas vezes", `${id}: ${entidades.get(id).r} e ${r}`);
  entidades.set(id, { r, e });
}
const semPrefixo = (id) => id.replace(/^minecraft:/, "");
// Nomes antigos que os arquivos do próprio jogo (26.30) ainda usam, então ele entende.
const APELIDOS = new Set(["skull"]);
const GRUPOS_FANTASMA = new Set(["minecraft:on_foot"]); // o zumbi do jogo também chama este grupo, que não existe nele
// Materiais do jogo que nenhum arquivo dos exemplos oficiais cita (ficam em materials/entity.material, que não vem neles).
for (const m of ["entity_alphablend", "entity_emissive_alpha"]) VAN.materiais.add(m);
const ehOvo = (id) => id.endsWith("_spawn_egg") && entidades.get(id.slice(0, -"_spawn_egg".length))?.e.description.is_spawnable;
const existeItem = (id) => itens.has(id) || blocos.has(id) || (!id.startsWith("cl:") && (VAN.itens.has(semPrefixo(id)) || APELIDOS.has(semPrefixo(id)))) || ehOvo(id);
const existeBloco = (id) => blocos.has(id) || (!id.startsWith("cl:") && VAN.blocos.has(semPrefixo(id)));
const existeEntidade = (id) => entidades.has(id) || (!id.startsWith("cl:") && VAN.entidades.has(semPrefixo(id)));
const item = (id, onde) => existeItem(id) || erro("item que não existe", `${id} (${onde})`);
const bloco = (id, onde) => existeBloco(id) || erro("bloco que não existe", `${id} (${onde})`);
const tag = (t, onde) => tagsItem.has(t) || erro("tag que nenhum item tem", `${t} (${onde})`);

for (const [id, { r, c, desc }] of itens) {
  if (!id.startsWith("cl:")) erro("item fora do prefixo cl:", `${id} (${r})`);
  if (blocos.has(id) && !c["minecraft:block_placer"]) erro("item e bloco com o mesmo nome", id);
  const icone = c["minecraft:icon"], chaves = typeof icone === "string" ? [icone] : Object.values(icone?.textures ?? (icone?.texture ? { default: icone.texture } : {}));
  if (!chaves.length) erro("item sem ícone", id);
  for (const k of chaves) texturaDeItem(k, id);
  const nome = c["minecraft:display_name"]?.value;
  texto(nome ?? `item.${id}`, id);
  // O jogo também procura item.<id>.name (Catálogo e telas usam essa chave).
  if (nome && nome !== `item.${id}.name`) aviso("item com nome fora do padrão item.<id>.name", `${id}: ${nome}`);
  const dur = c["minecraft:durability"], pilha = c["minecraft:max_stack_size"];
  const qtd = typeof pilha === "object" ? pilha.value : pilha;
  if (qtd < 1 || qtd > 64) erro("pilha fora de 1 a 64", `${id}: ${qtd}`);
  if (dur && qtd !== 1) erro("item com durabilidade e pilha maior que 1 (o jogo recusa)", `${id}: ${qtd}`);
  for (const v of c["minecraft:digger"]?.destroy_speeds ?? []) {
    if (!Number.isInteger(v.speed)) erro("velocidade de quebra que não é inteira (o jogo descarta o item)", `${id}: ${v.speed}`);
    if (typeof v.block === "string") bloco(v.block, id);
    else for (const m of (v.block?.tags ?? "").matchAll(/'([^']+)'/g)) if (!tagsBloco.has(m[1])) aviso("ferramenta com tag de bloco que o jogo não tem (não faz nada)", `${m[1]}`);
  }
  if (c["minecraft:block_placer"]) bloco(c["minecraft:block_placer"].block, id);
  for (const g of c["minecraft:repairable"]?.repair_items ?? []) for (const x of g.items ?? []) typeof x === "string" ? item(x, `conserto de ${id}`) : x?.item && item(x.item, `conserto de ${id}`);
  for (const m of c["minecraft:shooter"]?.ammunition ?? []) item(typeof m.item === "string" ? m.item : m.item?.name ?? "", `munição de ${id}`);
  const proj = c["minecraft:projectile"]?.projectile_entity;
  if (proj && !existeEntidade(proj.replace(/<.*$/, ""))) erro("projétil que não existe", `${proj} (${id})`);
  const sobra = c["minecraft:food"]?.using_converts_to;
  if (sobra) item(typeof sobra === "string" ? sobra : sobra.name, `sobra de ${id}`);
  if (!desc.menu_category) aviso("item sem categoria no criativo", id);
}

/** Número de permutações do bloco: o jogo avisa a partir de 65.536 no mundo todo. */
let permutacoes = 0;
const estadosDe = new Map();
const TRACOS = { "minecraft:cardinal_direction": ["north", "south", "east", "west"], "minecraft:facing_direction": ["down", "up", "north", "south", "east", "west"], "minecraft:block_face": ["down", "up", "north", "south", "east", "west"], "minecraft:vertical_half": ["bottom", "top"] };
for (const [id, { r, c, desc, perms }] of blocos) {
  if (!id.startsWith("cl:")) erro("bloco fora do prefixo cl:", `${id} (${r})`);
  const est = {};
  for (const [n, v] of Object.entries(desc.states ?? {})) {
    est[n] = Array.isArray(v) ? v : Array.isArray(v.values) ? v.values : Array.from({ length: v.values.max - v.values.min + 1 }, (_, i) => v.values.min + i);
    if (est[n].length > 16) erro("estado com mais de 16 valores (o jogo descarta o bloco)", `${id}: ${n} tem ${est[n].length}`);
    if (new Set(est[n]).size !== est[n].length) erro("estado com valor repetido", `${id}: ${n}`);
  }
  for (const t of Object.values(desc.traits ?? {})) for (const n of t.enabled_states ?? []) est[n.includes(":") ? n : `minecraft:${n}`] = TRACOS[n.includes(":") ? n : `minecraft:${n}`] ?? [];
  estadosDe.set(id, est);
  permutacoes += Object.values(est).reduce((n, v) => n * Math.max(1, v.length), 1);
  const partes = [[c, id], ...perms.map((p, i) => [p.components, `${id}, permutação ${i + 1}`])];
  for (const [comp, onde] of partes) {
    const g = comp["minecraft:geometry"], gid = typeof g === "string" ? g : g?.identifier;
    if (gid) geometria(gid, onde);
    const modelo = geometrias.get(gid)?.g;
    if (typeof g === "object" && g.bone_visibility && modelo) for (const o of Object.keys(g.bone_visibility)) if (!modelo.bones?.some((b) => b.name === o)) erro("bone_visibility de osso que não existe", `${onde}: ${o}`);
    const mats = comp["minecraft:material_instances"];
    for (const [nome, m] of Object.entries(mats ?? {})) {
      if (typeof m === "string") { if (!mats[m]) erro("material que aponta para outro que não existe", `${onde}: ${nome} -> ${m}`); }
      else if (m.texture) texturaDeBloco(m.texture, onde);
    }
    if (typeof comp["minecraft:loot"] === "string" && !json.has(`BP/${comp["minecraft:loot"]}`) && !VAN.saque.has(comp["minecraft:loot"])) erro("tabela de saque que não existe", `${comp["minecraft:loot"]} (${onde})`);
    for (const f of comp["minecraft:placement_filter"]?.conditions ?? []) for (const b of f.block_filter ?? []) {
      const n = typeof b === "string" ? b : b.name;
      if (n) bloco(n, `${onde}, onde pode ficar`);
      for (const m of (b.tags ?? "").matchAll(/'([^']+)'/g)) if (!tagsBloco.has(m[1])) erro("tag de bloco que não existe", `${m[1]} (${onde}, onde pode ficar)`);
    }
  }
  // As faces do modelo que pedem um material que o bloco não define ficam com a textura "*".
  const modelo = geometrias.get(typeof c["minecraft:geometry"] === "string" ? c["minecraft:geometry"] : c["minecraft:geometry"]?.identifier)?.g;
  const mats = new Set([...Object.keys(c["minecraft:material_instances"] ?? {}), ...perms.flatMap((p) => Object.keys(p.components["minecraft:material_instances"] ?? {}))]);
  if (modelo && !mats.has("*")) {
    const pedidos = new Set((modelo.bones ?? []).flatMap((b) => b.cubes ?? []).flatMap((q) => (Array.isArray(q.uv) ? [] : Object.values(q.uv ?? {}).map((f) => f.material_instance))).filter(Boolean));
    for (const m of pedidos) if (!mats.has(m)) erro("modelo pede um material que o bloco não tem", `${id}: ${m}`);
  }
  for (const p of perms) {
    for (const m of (p.condition ?? "").matchAll(/block_state\('([^']+)'\)\s*(==|!=|<=?|>=?)?\s*('([^']*)'|-?\d+|true|false)?/g)) {
      const vals = est[m[1]];
      if (!vals) { erro("permutação com estado que o bloco não tem", `${id}: ${m[1]}`); continue; }
      const v = m[4] !== undefined ? m[4] : m[3] === "true" ? true : m[3] === "false" ? false : m[3] === undefined ? undefined : Number(m[3]);
      if (m[2] === "==" && v !== undefined && vals.length && !vals.includes(v)) erro("permutação com valor que o estado não tem", `${id}: ${m[1]} == ${v}`);
    }
    const q = (p.condition ?? "").split("'").length - 1;
    if (q % 2) erro("condição de permutação com aspas abertas", id);
  }
  const nome = c["minecraft:display_name"];
  texto(nome ?? `tile.${id}.name`, id);
}
if (permutacoes > 65536) erro("permutações demais no add-on (o jogo avisa acima de 65.536)", String(permutacoes));

for (const [id, v] of Object.entries(json.get("RP/blocks.json"))) {
  if (id === "format_version") continue;
  if (!existeBloco(id)) erro("blocks.json com bloco que não existe", id);
  const t = v.textures;
  for (const k of t === undefined ? [] : typeof t === "string" ? [t] : Object.values(t)) texturaDeBloco(k, `blocks.json: ${id}`);
}
for (const id of blocos.keys()) if (!json.get("RP/blocks.json")[id]) aviso("bloco fora do blocks.json (fica com o som padrão, de pedra)", id);

// ---------------------------------------------------------------------------------------------------------------------------------
// 6. Entidades e attachables
// ---------------------------------------------------------------------------------------------------------------------------------
const doCliente = new Map();
for (const [r, d] of dosJson("RP/entity")) {
  const e = d["minecraft:client_entity"].description;
  if (doCliente.has(e.identifier)) erro("entidade do RP definida duas vezes", e.identifier);
  doCliente.set(e.identifier, { r, d: e });
  if (!existeEntidade(e.identifier)) erro("entidade do RP sem a do BP", `${e.identifier} (${r})`);
}
/** Texturas, geometria, materiais, animações e render controllers de uma entidade ou attachable. */
function aparencia(d, r) {
  for (const t of Object.values(d.textures ?? {})) imagem(t, r);
  for (const g of Object.values(d.geometry ?? {})) usar(geometrias, VAN.geometrias, g, r, "geometria");
  for (const m of Object.values(d.materials ?? {})) if (!VAN.materiais.has(m)) erro("material que o jogo não tem", `${m} (${r})`);
  for (const a of Object.values(d.animations ?? {})) usar(animacoes, VAN.animacoes, a, r, "animação");
  for (const a of d.animation_controllers ?? []) usar(animacoes, VAN.animacoes, typeof a === "string" ? a : Object.values(a)[0], r, "controlador de animação");
  for (const a of d.scripts?.animate ?? []) {
    const n = typeof a === "string" ? a : Object.keys(a)[0];
    if (!d.animations?.[n]) erro("animate de animação que a entidade não lista", `${n} (${r})`);
  }
  for (const c of d.render_controllers ?? []) usar(renderControllers, VAN.renderControllers, typeof c === "string" ? c : Object.keys(c)[0], r, "render controller");
  if (!(d.render_controllers ?? []).length) erro("sem render controller (fica invisível)", r);
  for (const p of Object.values(d.particle_effects ?? {})) usar(particulas, VAN.particulas, p, r, "partícula");
  for (const s of Object.values(d.sound_effects ?? {})) som(s, r);
  // As animações do add-on só podem mexer em ossos que o modelo tem.
  const ossos = new Set(Object.values(d.geometry ?? {}).flatMap((g) => geometrias.get(g)?.g.bones?.map((b) => b.name) ?? []));
  if (ossos.size) for (const a of Object.values(d.animations ?? {})) for (const o of Object.keys(animacoes.get(a)?.a?.bones ?? {})) if (!ossos.has(o)) erro("animação mexe num osso que o modelo não tem", `${a}: ${o} (${r})`);
}
const somDef = json.get("RP/sounds/sound_definitions.json").sound_definitions, sonsUsados = new Set(), arquivosDeSom = new Set();
const som = (s, onde) => {
  sonsUsados.add(s);
  if (!somDef[s] && !VAN.sons.has(s)) erro("som que não existe", `${s} (${onde})`);
};
for (const [id, s] of Object.entries(somDef)) {
  for (const x of s.sounds) {
    const c = typeof x === "string" ? x : x.name, arq = ["ogg", "wav", "fsb"].map((e) => `RP/${c}.${e}`).find((a) => existsSync(join(RAIZ, a)));
    if (!arq) erro("arquivo de som que não existe", `${c} (${id})`);
    else arquivosDeSom.add(arq);
  }
}
const VAN_FAMILIAS = null; // famílias são texto livre
for (const [id, { r, e }] of entidades) {
  if (!id.startsWith("cl:")) erro("entidade fora do prefixo cl:", `${id} (${r})`);
  const cli = doCliente.get(id);
  if (!cli && !id.startsWith("minecraft:")) erro("entidade sem a aparência no RP (fica invisível ou rosa)", id);
  if (e.description.is_spawnable && !cli?.d.spawn_egg) aviso("entidade com ovo no criativo sem cor nem ícone do ovo", id);
  if (cli?.d.spawn_egg?.texture) texturaDeItem(cli.d.spawn_egg.texture, id);
  texto(`entity.${id}.name`, id);
  // Ao montar, o jogo mostra action.hint.exit.<id> (toque), .console.<id> (teclado e controle) e .scheme.<id> (toque novo).
  if ([e.components, ...Object.values(e.component_groups ?? {})].some((c) => [c?.["minecraft:rideable"]?.family_types].flat().includes("player"))) for (const k of ["", "console.", "scheme."]) texto(`action.hint.exit.${k}${id}`, `dica de sair de ${id}`);
  const grupos = new Set(Object.keys(e.component_groups ?? {})), eventos = new Set(Object.keys(e.events ?? {}));
  const usadosGrupos = new Set();
  const andarEvento = (x, onde) => {
    if (!x || typeof x !== "object") return;
    for (const k of ["add", "remove"]) for (const g of x[k]?.component_groups ?? []) (grupos.has(g) ? usadosGrupos.add(g) : k === "add" && !GRUPOS_FANTASMA.has(g) && erro("evento põe um grupo que a entidade não tem", `${id}: ${onde} -> ${g}`));
    for (const t of [x.trigger, ...(Array.isArray(x.trigger) ? x.trigger : [])]) if (typeof t === "string" && !eventos.has(t)) erro("evento chama outro que não existe", `${id}: ${onde} -> ${t}`);
    for (const k of ["sequence", "randomize"]) for (const s of x[k] ?? []) andarEvento(s, onde);
    for (const s of Object.values(x.first_valid ?? {})) andarEvento(s, onde);
  };
  for (const [n, x] of Object.entries(e.events ?? {})) andarEvento(x, n);
  const eventoDaEntidade = (n, onde) => typeof n === "string" && !eventos.has(n) && !n.startsWith("minecraft:") && erro("componente chama um evento que a entidade não tem", `${id}: ${onde} -> ${n}`);
  const andar = (x, onde) => {
    if (Array.isArray(x)) return x.forEach((y) => andar(y, onde));
    if (!x || typeof x !== "object") return;
    for (const [k, v] of Object.entries(x)) {
      if (k === "table" && typeof v === "string" && /^(loot_tables|trading)\//.test(v) && !json.has(`BP/${v}`) && !VAN.saque.has(v) && !V.trocas.includes(v)) erro("tabela que não existe", `${v} (${id}, ${onde})`);
      if ((k === "event" || k === "on_target_acquired") && (x.target === undefined || x.target === "self")) eventoDaEntidade(typeof v === "string" ? v : v?.event, onde);
      if (k === "identifier" && typeof v === "string" && v.includes(":") && onde.includes("spawn") && !existeEntidade(v)) erro("entidade que não existe", `${v} (${id}, ${onde})`);
      if (["item", "spawn_item", "transform_to_item", "sheared_item", "spawn_items"].includes(k) && typeof v === "string" && v) item(v.replace(/:\d+$/, ""), `${id}, ${onde}`);
      if (["feed_items", "tempt_items", "breed_items", "tame_items", "interact_items"].includes(k)) for (const y of [v].flat()) if (typeof y === "string") item(y, `${id}, ${onde}`);
      // O texto do botão de tocar: chave do add-on ou do jogo (action.interact.*).
      if (k === "interact_text" && typeof v === "string" && v.startsWith("cl.")) texto(v, `${id}, ${onde}`);
      andar(v, onde);
    }
  };
  for (const [n, x] of Object.entries(e.components ?? {})) andar({ [n]: x }, n);
  for (const [g, cs] of Object.entries(e.component_groups ?? {})) for (const [n, x] of Object.entries(cs)) andar({ [n]: x }, `${g}/${n}`);
  for (const g of grupos) if (!usadosGrupos.has(g)) aviso("grupo de componentes que nenhum evento usa", `${id}: ${g}`);
}
for (const { r, d } of doCliente.values()) aparencia(d, r);
const vestidos = new Set();
for (const [r, d] of dosJson("RP/attachables")) {
  const a = d["minecraft:attachable"].description;
  if (vestidos.has(a.identifier)) erro("attachable repetido", a.identifier);
  vestidos.add(a.identifier);
  item(a.identifier, r);
  for (const x of Object.keys(typeof a.item === "object" ? a.item : {})) item(x, r);
  aparencia(a, r);
}
for (const [id, { c }] of itens) if (c["minecraft:wearable"] && /armor\.(head|chest|legs|feet)/.test(c["minecraft:wearable"].slot) && !vestidos.has(id)) aviso("arte que falta: peça de vestir sem modelo no corpo (fica invisível em quem veste)", id);

// ---------------------------------------------------------------------------------------------------------------------------------
// 7. Receitas, saque, trocas e catálogo do criativo
// ---------------------------------------------------------------------------------------------------------------------------------
const receitas = new Map(), TAGS_MESA = new Set(["crafting_table", "stonecutter", "furnace", "blast_furnace", "smoker", "campfire", "soul_campfire", "brewing_stand", "cartography_table", "smithing_table"]);
for (const { c } of blocos.values()) for (const t of c["minecraft:crafting_table"]?.crafting_tags ?? []) TAGS_MESA.add(t);
const entradaDe = (x, onde) => {
  if (typeof x === "string") return item(x.replace(/:\d+$/, ""), onde);
  if (x?.tag) return tag(x.tag, onde);
  if (x?.item) return item(x.item, onde);
  erro("ingrediente sem item nem tag", onde);
};
for (const [r, d] of dosJson("BP/recipes")) {
  const tipo = Object.keys(d).find((k) => k.startsWith("minecraft:recipe_")), x = d[tipo], id = x?.description?.identifier;
  if (!id) { erro("receita sem identificador", r); continue; }
  if (receitas.has(id)) erro("receita com o nome repetido (uma some)", `${id}: ${receitas.get(id)} e ${r}`);
  receitas.set(id, r);
  if (!x.tags?.length) erro("receita sem mesa (tags)", r);
  for (const t of x.tags ?? []) if (!TAGS_MESA.has(t)) erro("receita de uma mesa que não existe", `${t} (${r})`);
  const resultados = [x.result, x.output].flat().filter(Boolean);
  for (const y of resultados) {
    item(typeof y === "string" ? y.replace(/:\d+$/, "") : y.item, r);
    if (typeof y === "object" && y.count !== undefined && (!Number.isInteger(y.count) || y.count < 1)) erro("receita com quantidade inválida", `${r}: ${y.count}`);
  }
  if (!resultados.length) erro("receita sem resultado", r);
  if (tipo === "minecraft:recipe_shaped") {
    const letras = new Set(x.pattern.join("").replaceAll(" ", "")), chaves = new Set(Object.keys(x.key));
    if (x.pattern.length > 3 || x.pattern.some((l) => l.length > 3)) erro("molde maior que 3x3", r);
    if (new Set(x.pattern.map((l) => l.length)).size > 1) erro("molde com linhas de tamanho diferente", r);
    for (const l of letras) if (!chaves.has(l)) erro("letra do molde sem ingrediente", `${r}: ${l}`);
    for (const l of chaves) if (!letras.has(l)) erro("ingrediente que não está no molde", `${r}: ${l}`);
    if (!letras.size) erro("molde vazio", r);
    for (const y of Object.values(x.key)) entradaDe(y, r);
  } else if (tipo === "minecraft:recipe_shapeless") {
    const n = x.ingredients.reduce((s, y) => s + (y.count ?? 1), 0);
    if (n < 1 || n > 9) erro("receita sem forma com 0 ou mais de 9 ingredientes", `${r}: ${n}`);
    for (const y of x.ingredients) entradaDe(y, r);
  } else for (const k of ["input", "base", "addition", "template", "reagent"]) if (x[k]) entradaDe(x[k], r);
  if (["minecraft:recipe_shaped", "minecraft:recipe_shapeless"].includes(tipo) && !x.unlock) erro("receita sem unlock (o jogo recusa)", r);
  {
    // 1.64.0: balde, garrafa ou cilindro cheio que a receita gasta tem de voltar vazio.
    const gasta = tipo === "minecraft:recipe_shaped" ? x.pattern.join("").split("").map((l) => x.key[l]) : (x.ingredients ?? []).flatMap((y) => Array(y.count ?? 1).fill(y));
    const falta = voltaDe(gasta.filter(Boolean).map((y) => (typeof y === "string" ? y : y.item ?? "")));
    for (const y of resultados.slice(1)) for (let k = 0; k < (y.count ?? 1); k++) falta.includes(y.item) && falta.splice(falta.indexOf(y.item), 1);
    if (falta.length) erro("receita que gasta balde, garrafa ou cilindro cheio e não devolve o vazio", `${r}: ${falta.join(", ")}`);
  }
  for (const u of Array.isArray(x.unlock) ? x.unlock : []) entradaDe(u, `${r}, unlock`);
}
{
  // 1.64.0: duas receitas que pedem a mesma coisa na mesma mesa. O jogo só entrega uma, e a outra some sem aviso.
  const nossas = dosJson("BP/recipes").map(([r, d]) => curta(d, r)).filter(Boolean), doJogo = JSON.parse(readFileSync(join(RAIZ, "tools/dados/receitas_vanilla.json"), "utf8"));
  const { conflitos, repetidas } = receitasIguais(nossas, doJogo, (t) => tagsItem.get(t) ?? []);
  for (const [a, b] of conflitos) erro("duas receitas com a mesma entrada e resultados diferentes (uma some)", `${a.nome} (${a.sai}) e ${b.nome} (${b.sai})`);
  for (const [a, b] of repetidas) aviso("receita repetida (mesma entrada e mesmo resultado)", `${a.nome} e ${b.nome}`);
}
const saquesUsados = new Set();
function saque(d, r) {
  for (const p of d.pools ?? []) {
    if (!p.entries?.length) erro("saque com grupo sem nada", r);
    for (const e of p.entries ?? []) {
      if (e.type === "item") item(e.name, r);
      else if (e.type === "loot_table") {
        saquesUsados.add(e.name);
        if (typeof e.name === "string" && !json.has(`BP/${e.name}`) && !VAN.saque.has(e.name)) erro("saque aponta para tabela que não existe", `${e.name} (${r})`);
      } else if (e.type !== "empty") erro("saque com tipo desconhecido", `${e.type} (${r})`);
      for (const f of e.functions ?? []) if (f.function === "specific_enchants") for (const x of f.enchants) if (!(typeof x === "string" ? x : x.id).replace("minecraft:", "") in V.encantamentos) erro("encantamento que não existe", `${JSON.stringify(x)} (${r})`);
      if (e.pools) saque(e, r);
    }
  }
}
for (const [r, d] of dosJson("BP/loot_tables")) saque(d, r);
for (const [r, d] of dosJson("BP/trading")) {
  const usados = [...entidades.values()].some(({ e }) => JSON.stringify(e).includes(r.slice(3)));
  if (!usados) aviso("tabela de trocas que ninguém usa", r);
  for (const t of d.tiers) for (const g of t.groups ?? [t]) for (const x of g.trades) for (const y of [...x.wants, ...x.gives]) for (const z of y.choice ?? [y]) if (z.item) item(z.item.replace(/:\d+$/, ""), r);
}
const noCatalogo = new Map();
for (const c of json.get("BP/item_catalog/crafting_item_catalog.json")["minecraft:crafting_items_catalog"].categories) {
  for (const g of c.groups ?? []) {
    if (g.group_identifier) {
      item(g.group_identifier.icon, "ícone de grupo do criativo");
      texto(g.group_identifier.name, "grupo do criativo");
    }
    for (const x of g.items) {
      const id = typeof x === "string" ? x : x.name ?? x.item;
      item(id, "catálogo do criativo");
      if (noCatalogo.has(id)) erro("item duas vezes no catálogo do criativo", id);
      noCatalogo.set(id, g.group_identifier?.name);
    }
  }
}
for (const id of [...itens.keys(), ...blocos.keys()]) {
  const cat = (itens.get(id) ?? blocos.get(id)).desc.menu_category?.category;
  if (cat !== "none" && !noCatalogo.has(id)) aviso("item que aparece no criativo fora dos grupos do add-on", id);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 8. Mundo: features, regras, biomas, spawn e estruturas
// ---------------------------------------------------------------------------------------------------------------------------------
const features = new Map(), estruturas = new Map(), estruturasUsadas = new Set();
for (const arq of listar(join(RAIZ, "BP/structures"))) {
  const r = rel(arq).slice("BP/structures/".length).replace(/\.mcstructure$/, "");
  if (extname(arq) !== ".mcstructure") erro("arquivo que não é estrutura em BP/structures", rel(arq));
  estruturas.set(r.replace("/", ":"), rel(arq));
}
const blocoDeFeature = (b, onde) => {
  const n = typeof b === "string" ? b : b?.name;
  if (n) bloco(n, onde);
  const est = typeof b === "object" ? b.states : undefined;
  for (const [k, v] of Object.entries(est ?? {})) {
    if (!existeBloco(n)) continue;
    const ok = n.startsWith("cl:") ? estadosDe.get(n)?.[k] : V.blocos[semPrefixo(n)].includes(k) ? V.estados[k] : undefined;
    if (!ok) erro("estado que o bloco não tem", `${n}: ${k} (${onde})`);
    // Na estrutura salva, verdadeiro e falso são 1 e 0.
    else if (!ok.includes(v) && !(typeof ok[0] === "boolean" && (v === 0 || v === 1))) erro("valor que o estado não tem", `${n}: ${k} = ${v} (${onde})`);
  }
};
for (const [r, d] of dosJson("BP/features")) {
  const tipo = Object.keys(d).find((k) => k.endsWith("_feature")), id = d[tipo]?.description?.identifier;
  if (!id) { erro("feature sem identificador", r); continue; }
  if (id.split(":")[1] !== basename(r, ".json")) erro("feature com nome diferente do arquivo (o jogo não carrega)", `${id} (${r})`);
  if (features.has(id)) erro("feature repetida", id);
  features.set(id, { r, tipo, f: d[tipo], usada: false });
}
const feature = (id, onde) => {
  if (!features.has(id)) return id.startsWith("minecraft:") ? undefined : erro("feature que não existe", `${id} (${onde})`);
  features.get(id).usada = true;
};
const CHAVES_BLOCO = new Set(["places_block", "may_replace", "fill_with", "places_blocks", "trunk_block", "leaf_block", "leaf_blocks", "hanging_block", "decoration_block", "base_block", "beard_block", "head_block", "body_block", "may_attach_to", "may_grow_on", "may_grow_through", "can_place_on", "may_place_on", "block_allowlist", "block", "blocks", "filler", "inner_layer", "alternate_inner_layer", "middle_layer", "outer_layer", "inner_placements", "invalid_blocks", "top_material", "mid_material", "sea_floor_material", "foundation_material", "sea_material", "top_block", "central_block"]);
function andarFeature(x, onde) {
  if (Array.isArray(x)) return x.forEach((y) => andarFeature(y, onde));
  if (!x || typeof x !== "object") return;
  for (const [k, v] of Object.entries(x)) {
    if (k === "places_feature" || k === "feature_to_snap" || k === "vegetation_feature") feature(v, onde);
    else if (k === "features") for (const y of v) typeof y === "string" ? feature(y, onde) : Array.isArray(y) ? feature(y[0], onde) : 0;
    else if (k === "structure_name") {
      estruturasUsadas.add(v);
      if (!estruturas.has(v)) erro("estrutura que não existe", `${v} (${onde})`);
    } else if (CHAVES_BLOCO.has(k) && k !== "block_allowlist" ) for (const y of [v].flat()) typeof y === "string" || y?.name ? blocoDeFeature(y, onde) : andarFeature(k === "places_blocks" || typeof y === "object" ? y : {}, onde);
    else if (k === "block_allowlist") for (const y of v) blocoDeFeature(y, onde);
    else if (k === "loot_table") { saquesUsados.add(v); if (!json.has(`BP/${v}`) && !VAN.saque.has(v)) erro("tabela de saque que não existe", `${v} (${onde})`); }
    andarFeature(v, onde);
  }
}
for (const { r, f } of features.values()) andarFeature(f, r);
const biomasDoAddon = new Set(), tagsDeBioma = new Set();
for (const [r, d] of dosJson("BP/biomes")) {
  const b = d["minecraft:biome"];
  biomasDoAddon.add(b.description.identifier);
  for (const t of b.components["minecraft:tags"]?.tags ?? []) tagsDeBioma.add(t);
  andarFeature(b.components, r);
}
for (const [r, d] of dosJson("BP/feature_rules")) {
  const x = d["minecraft:feature_rules"], id = x?.description?.identifier;
  if (id?.split(":")[1] !== basename(r, ".json")) erro("regra de feature com nome diferente do arquivo", `${id} (${r})`);
  feature(x.description.places_feature, r);
}
for (const [id, f] of features) if (!f.usada) aviso("feature que nenhuma regra usa", id);
for (const [r, d] of dosJson("BP/spawn_rules")) {
  const id = d["minecraft:spawn_rules"].description.identifier;
  if (!existeEntidade(id)) erro("spawn de entidade que não existe", `${id} (${r})`);
  for (const c of d["minecraft:spawn_rules"].conditions ?? []) {
    for (const k of ["minecraft:spawns_on_block_filter", "minecraft:spawns_on_block_prevented_filter"]) for (const b of [c[k]?.blocks ?? c[k] ?? []].flat()) if (typeof b === "string") bloco(b, r);
    const p = c["minecraft:permute_type"];
    for (const x of p ?? []) if (x.entity_type && !existeEntidade(x.entity_type.replace(/<.*$/, ""))) erro("spawn troca para entidade que não existe", `${x.entity_type} (${r})`);
  }
}
// Estruturas: cada bloco da paleta existe e tem os estados certos; saque dos baús e entidades também.
let blocosDeEstrutura = 0;
for (const [nome, arq] of estruturas) {
  let s;
  try {
    s = lerEstrutura(join(RAIZ, arq));
  } catch (e) {
    erro("estrutura que não abre", `${arq}: ${e.message}`);
    continue;
  }
  const [x, y, z] = s.size;
  if (x > 64 || z > 64 || y > 384) erro("estrutura maior que 64x384x64 (o jogo não põe inteira)", `${nome}: ${x}x${y}x${z}`);
  const n = x * y * z;
  blocosDeEstrutura += n;
  for (const camada of s.structure.block_indices) {
    if (camada.length !== n) erro("estrutura com número errado de blocos", `${nome}: ${camada.length} de ${n}`);
    if (camada.some((i) => i >= s.structure.palette.default.block_palette.length)) erro("estrutura com bloco fora da paleta", nome);
  }
  for (const b of s.structure.palette.default.block_palette) {
    // Conferido nos servidores 26.30.5 e 26.71.1: ao abrir a estrutura o jogo troca minecraft:chain por iron_chain e
    // ignora um estado a mais em bloco do add-on (o bloco entra com o valor padrão).
    if (b.name === "minecraft:chain") continue;
    const est = Object.entries(b.states ?? {}), cl = b.name.startsWith("cl:") ? estadosDe.get(b.name) : undefined;
    for (const [k] of est) if (cl && !cl[k]) aviso("estrutura com estado que o bloco não tem (o jogo ignora)", `${b.name}: ${k} (${nome})`);
    blocoDeFeature({ name: b.name, states: Object.fromEntries(est.filter(([k]) => !cl || cl[k])) }, nome);
  }
  const dados = Object.values(s.structure.palette.default.block_position_data ?? {});
  for (const { block_entity_data: e } of dados) {
    if (!e) continue;
    if (e.LootTable && !json.has(`BP/${e.LootTable}`) && !VAN.saque.has(e.LootTable)) erro("baú de estrutura com saque que não existe", `${e.LootTable} (${nome})`);
    if (e.LootTable) saquesUsados.add(e.LootTable);
    for (const i of e.Items ?? []) if (i.Name) item(i.Name, `baú da estrutura ${nome}`);
    if (e.EntityIdentifier && !existeEntidade(e.EntityIdentifier)) erro("gerador de estrutura com mob que não existe", `${e.EntityIdentifier} (${nome})`);
  }
  for (const e of s.structure.entities ?? []) if (!existeEntidade(e.identifier)) erro("estrutura com entidade que não existe", `${e.identifier} (${nome})`);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// 9. Telas (JSON UI) e código
// ---------------------------------------------------------------------------------------------------------------------------------
const TEXTO_UI = JSON.stringify([...dosJson("RP/ui"), ...dosJson("RP_menu/ui")].map(([, d]) => d));
for (const m of TEXTO_UI.matchAll(/"(textures\/[a-z0-9_/]+)"/gi)) imagem(m[1], "RP/ui");
for (const [r, d] of dosJson("RP/textures/ui")) {
  if (!imagens.has(`RP:${r.slice(3, -5)}`)) erro("dados de imagem da tela sem a imagem", r);
  if (d.nineslice_size === undefined && !d.base_size) aviso("json de imagem da tela sem nineslice", r);
}

const ctx = {
  RAIZ, V, erro, aviso, itens, blocos, entidades, estadosDe, existeItem, existeBloco, existeEntidade, tagsItem, tagsBloco, TEXTOS, usadosLang, imagem, som, sonsUsados,
  imagensDoRP: [...imagens.keys()].filter((k) => k.startsWith("RP:")).map((k) => k.slice(3)), particulas, VAN, nevoas, estruturas, estruturasUsadas, saquesUsados, biomasDoAddon, json, usar, receitas, features,
};
const resumoScripts = await validarScripts(ctx);

// Mundo salvo: nenhum nome de dado salvo, ID, state ou UUID da versão publicada pode sumir.
for (const [tipo, oque] of [...conferirNomes(), ...conferirPublicado()]) erro(tipo, oque);

// ---------------------------------------------------------------------------------------------------------------------------------
// 10. Sobras: arquivos que nada usa (só aviso)
// ---------------------------------------------------------------------------------------------------------------------------------
for (const k of atlasItens.keys()) if (!chavesUsadas.has(`i:${k}`) && !VAN.atlasItens.has(k)) aviso("chave do item_texture.json que nenhum item usa", k);
for (const k of atlasBlocos.keys()) if (!chavesUsadas.has(`b:${k}`) && !VAN.atlasBlocos.has(k) && !vistosFlip.has(k)) aviso("chave do terrain_texture.json que nenhum bloco usa", k);
for (const [k, { arq }] of imagens) {
  if (k.startsWith("RP_menu:") || imagensUsadas.has(k)) continue;
  // O jogo procura estas pelo nome: trocam a imagem dele.
  if (VAN.texturas.has(k.slice(3)) || k === "RP:pack_icon") continue;
  aviso("imagem que nada usa", arq);
}
for (const [mapa, oque] of [[geometrias, "geometria"], [animacoes, "animação"], [renderControllers, "render controller"], [particulas, "partícula"], [nevoas, "névoa"]]) {
  for (const [id, x] of mapa) if (!x.usado) aviso(`${oque} que nada usa`, `${id} (${x.r})`);
}
for (const arq of arquivos.map(rel).filter((a) => /^RP\/sounds\/.*\.(ogg|wav|fsb)$/.test(a))) if (!arquivosDeSom.has(arq)) aviso("arquivo de som que nada usa", arq);
for (const s of Object.keys(somDef)) if (!sonsUsados.has(s)) aviso("som que nada toca", s);
for (const [nome, arq] of estruturas) if (!estruturasUsadas.has(nome)) aviso("estrutura que nada põe", arq);
const textoBP = [...dosJson("BP/blocks"), ...dosJson("BP/entities"), ...dosJson("BP/items")].map(([, d]) => JSON.stringify(d)).join("\n");
for (const [r] of dosJson("BP/loot_tables")) if (!saquesUsados.has(r.slice(3)) && !textoBP.includes(r.slice(3))) aviso("tabela de saque que nada usa", r);
// O jogo lê sozinho as dicas da tela de carregamento e o nome dos ovos.
for (const k of TEXTOS.keys()) if (!usadosLang.has(k) && !/^(beginner|midgame|lategame)Tips\.\d+$|^item\.spawn_egg\./.test(k)) aviso("texto que nada usa", k);

// ---------------------------------------------------------------------------------------------------------------------------------
const mostrar = (m, titulo, limite) => {
  for (const [tipo, s] of m) {
    const l = [...s];
    console.log(`  ${titulo} ${tipo}: ${l.length}`);
    for (const x of l.slice(0, limite)) console.log(`      ${x}`);
    if (l.length > limite && limite) console.log(`      ... mais ${l.length - limite}`);
  }
};
const soma = (m) => [...m.values()].reduce((n, s) => n + s.size, 0);
console.log(`> validador: ${arquivos.length} arquivos, ${itens.size} itens, ${blocos.size} blocos (${permutacoes} permutações), ${entidades.size} entidades, ${receitas.size} receitas, ${estruturas.size} estruturas (${blocosDeEstrutura.toLocaleString("pt-BR")} blocos), ${TEXTOS.size} textos${resumoScripts ? `, ${resumoScripts}` : ""}`);
mostrar(erros, "ERRO", TUDO ? Infinity : 15);
mostrar(avisos, "aviso", TUDO ? Infinity : 0);
console.log(`  ${soma(erros)} erros, ${soma(avisos)} avisos${soma(avisos) && !TUDO ? " (node tools/validar.mjs --tudo mostra todos)" : ""}`);
process.exitCode = soma(erros) ? 1 : 0;
