// Listas do Minecraft na versão mínima do add-on (nomes, números e o que cada receita pede; nada de arte, texto ou código do
// jogo), usadas pelo tools/validar.mjs. Grava tools/dados/vanilla_minima.json e tools/dados/receitas_vanilla.json. Roda à mão quando a versão mínima mudar. Precisa de duas coisas, fora do repositório:
// 1. os exemplos oficiais na mesma versão:  git clone --depth 1 --branch v1.26.30.5 https://github.com/Mojang/bedrock-samples
// 2. a saída do servidor Bedrock da mesma versão com o pacote tools/teste/despejo num mundo vazio (linhas com "@@").
//   node tools/gerar-ids-vanilla.mjs <pasta bedrock-samples> <saída do servidor>
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { curta } from "./receitas-iguais.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const [, , OFICIAL, SAIDA] = process.argv;
if (!OFICIAL || !SAIDA) throw new Error("uso: node tools/gerar-ids-vanilla.mjs <pasta bedrock-samples> <saída do servidor>");
const listar = (p) => (existsSync(p) ? readdirSync(p) : []).flatMap((n) => (statSync(join(p, n)).isDirectory() ? listar(join(p, n)) : [join(p, n)]));
// Os arquivos do jogo têm comentários e vírgulas sobrando.
const ler = (arq) => {
  const t = readFileSync(arq, "utf8").replace(/^\uFEFF/, "");
  try {
    return JSON.parse(t);
  } catch {
    const limpo = t.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, s) => s ?? "").replace(/,(\s*[}\]])/g, "$1");
    return JSON.parse(limpo);
  }
};
const RP = join(OFICIAL, "resource_pack"), BP = join(OFICIAL, "behavior_pack");
const curto = (id) => id.replace(/^minecraft:/, "");
const ord = (c) => [...new Set(c)].sort();

const linhas = readFileSync(SAIDA, "utf8").split("\n").map((l) => l.split("@@")[1]?.trimEnd().split("\t")).filter(Boolean);
if (!linhas.some((l) => l[0] === "FIM")) throw new Error("a saída do servidor não chegou até o fim");
const de = (tipo) => linhas.filter((l) => l[0] === tipo);
const itens = {}, blocos = {}, tagsItem = {}, tagsBloco = {};
for (const [, id, max, tags, chave] of de("item")) {
  itens[curto(id)] = [Number(max), chave ?? ""];
  for (const t of (tags ?? "").split(",").filter(Boolean)) (tagsItem[t] ??= []).push(curto(id));
}
for (const [, id, tags, estados] of de("bloco")) {
  blocos[curto(id)] = (estados ?? "").split(",").filter(Boolean);
  for (const t of (tags ?? "").split(",").filter(Boolean)) (tagsBloco[t] ??= []).push(curto(id));
}

const jsons = (p) => listar(p).filter((a) => a.endsWith(".json")).map(ler);
const clientes = [...jsons(join(RP, "entity")), ...jsons(join(RP, "attachables"))].map((d) => (d["minecraft:client_entity"] ?? d["minecraft:attachable"])?.description).filter(Boolean);
const particulas = jsons(join(RP, "particles")).map((d) => d.particle_effect?.description).filter(Boolean);
const geometrias = jsons(join(RP, "models")).flatMap((d) => (d["minecraft:geometry"] ? d["minecraft:geometry"].map((g) => g.description?.identifier) : Object.keys(d).filter((k) => k.startsWith("geometry.")).map((k) => k.split(":")[0])));
const texturas = listar(join(RP, "textures")).filter((a) => /\.(png|tga|jpg)$/.test(a)).map((a) => relative(RP, a).replace(/\.\w+$/, ""));
const sons = ler(join(RP, "sounds/sound_definitions.json"));
const saida = {
  versao: ler(join(OFICIAL, "version.json")).latest?.version ?? "",
  itens, blocos,
  estados: Object.fromEntries(de("estado").map(([, id, v]) => [id, JSON.parse(v)])), // com o prefixo: facing_direction e minecraft:facing_direction são dois
  tagsItem, tagsBloco,
  entidades: ord(de("entidade").map((l) => curto(l[1]))),
  efeitos: ord(de("efeito").map((l) => curto(l[1]))),
  encantamentos: Object.fromEntries(de("encantamento").map(([, id, n]) => [curto(id), Number(n)])),
  biomas: ord(de("bioma").map((l) => curto(l[1]))),
  saque: ord(listar(join(BP, "loot_tables")).map((a) => relative(BP, a))),
  trocas: ord(listar(join(BP, "trading")).map((a) => relative(BP, a))),
  sons: ord(Object.keys(sons.sound_definitions ?? sons)),
  particulas: ord(particulas.map((d) => d.identifier)),
  geometrias: ord(geometrias.filter(Boolean)),
  animacoes: ord(jsons(join(RP, "animations")).flatMap((d) => Object.keys(d.animations ?? {}))),
  controladores: ord(jsons(join(RP, "animation_controllers")).flatMap((d) => Object.keys(d.animation_controllers ?? {}))),
  renderControllers: ord(jsons(join(RP, "render_controllers")).flatMap((d) => Object.keys(d.render_controllers ?? {}))),
  materiais: ord([...clientes.flatMap((d) => Object.values(d.materials ?? {})), ...particulas.map((d) => d.basic_render_parameters?.material).filter(Boolean)]),
  nevoas: ord(jsons(join(RP, "fogs")).map((d) => d["minecraft:fog_settings"]?.description?.identifier).filter(Boolean)),
  atlasItens: ord(Object.keys(ler(join(RP, "textures/item_texture.json")).texture_data)),
  atlasBlocos: ord(Object.keys(ler(join(RP, "textures/terrain_texture.json")).texture_data)),
  texturas: ord(texturas),
};
const destino = join(RAIZ, "tools/dados/vanilla_minima.json");
writeFileSync(destino, `{\n${Object.entries(saida).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`listas do jogo ${saida.versao}: ${Object.entries(saida).map(([k, v]) => `${k} ${typeof v === "string" ? v : Object.keys(v).length}`).join(", ")} (${(statSync(destino).size / 1024).toFixed(0)} KB)`);

// As receitas do jogo no formato curto (quem perde para quem: tools/receitas-iguais.mjs).
const receitas = listar(join(BP, "recipes")).filter((a) => a.endsWith(".json")).sort().map((a) => curta(ler(a), a.split(/[\\/]/).pop())).filter((r) => r && !r[1].includes("deprecated"));
const destinoReceitas = join(RAIZ, "tools/dados/receitas_vanilla.json");
writeFileSync(destinoReceitas, `[\n${receitas.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`receitas do jogo: ${receitas.length} (${(statSync(destinoReceitas).size / 1024).toFixed(0)} KB)`);
