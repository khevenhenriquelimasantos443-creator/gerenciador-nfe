// O que o pistão faz com cada bloco do add-on (1.64.0).
// Um bloco empurrado muda de lugar sem avisar os scripts: o que ele guarda (itens, energia, líquido, dono, frequência) fica na
// posição antiga, e o bloco chega vazio do outro lado. Medido no servidor da 26.30 e no da 26.71. Então, como os blocos com
// entidade do Java, os que têm script não saem do lugar; as plantas e as tortas quebram e soltam o item, como as do jogo.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BLOCOS = join(dirname(fileURLToPath(import.meta.url)), "..", "BP/blocks");
const cl = (...l) => new Set(l.map((c) => `cl:${c}`));
// O pistão quebra: plantações, mudas, frutas, folhas, cogumelos e comida servida.
const QUEBRA = cl("planta", "fruto_hc", "muda_hc", "horta", "muda_slime", "muda_tamareira", "cacho_tamaras", "cristal_brotando", "lirio_ender", "orquidea", "fd_porcoes", "folha_infestada", "punji", "nuvem");
// Anda como um bloco comum: tem script, mas não guarda nada na posição.
const ANDA = cl("banquinho", "luminaria", "slime_congelado", "corindo", "lampada_cristal", "elevador", "tnt_obsidiana", "espinho", "fd_solo", "fd_rede", "batatinha");
// Fica: conta o tempo na posição (composto), ou é a porta de energia de uma estrutura de vários blocos.
const FICA = cl("composto_organico", "porta_fusao", "porta_inducao", "valvula_turbina_mk", "bobina_supercarregada");

const conta = { immovable: 0, popped: 0, livre: 0 };
for (const f of readdirSync(BLOCOS).filter((n) => n.endsWith(".json"))) {
  const arq = join(BLOCOS, f), texto = readFileSync(arq, "utf8"), json = JSON.parse(texto), { description, components: c } = json["minecraft:block"];
  const nossos = Object.keys(c).filter((k) => k.startsWith("cl:"));
  const tipo = FICA.has(description.identifier) ? "immovable" : nossos.some((k) => QUEBRA.has(k)) ? "popped" : nossos.some((k) => !ANDA.has(k)) ? "immovable" : undefined;
  conta[tipo ?? "livre"]++;
  delete c["minecraft:movable"];
  if (tipo) c["minecraft:movable"] = { movement_type: tipo };
  const novo = JSON.stringify(json, null, 2) + "\n";
  if (novo !== texto) writeFileSync(arq, novo);
}
console.log(`pistão: ${conta.immovable} blocos não saem do lugar, ${conta.popped} quebram, ${conta.livre} andam`);
