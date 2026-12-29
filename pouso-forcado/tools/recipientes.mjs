/*
 * 1.64.0: balde, garrafa de mel e cilindro CHEIOS gastos numa receita devolvem o vazio, como no Minecraft Java e nos mods.
 * No Bedrock isso é um segundo resultado, e o jogo só aceita mais de um em receita COM forma. Por isso a receita sem forma que
 * gasta um deles sai com forma (o livro de receitas do jogo e o Catálogo já põem cada coisa no lugar).
 * Usado por gerar-conteudo.mjs, gerar-harvestcraft.mjs e pela conferência do validar.mjs.
 */
const VAZIO = {
  "minecraft:water_bucket": "minecraft:bucket", "minecraft:lava_bucket": "minecraft:bucket", "minecraft:milk_bucket": "minecraft:bucket",
  "minecraft:honey_bottle": "minecraft:glass_bottle",
};
export const vazioDe = (id) => VAZIO[id] ?? (/^cl:balde_/.test(id) ? "minecraft:bucket" : /^cl:cilindro_(?!vazio$)/.test(id) ? "cl:cilindro_vazio" : undefined);

/** O que volta de uma lista de ingredientes: um vazio para cada cheio gasto. */
export const voltaDe = (ingredientes) => ingredientes.map(vazioDe).filter(Boolean);

/** Molde para ingredientes sem forma, na ordem em que foram escritos: até 3 numa linha, 4 em 2x2, o resto em linhas de 3. */
export function comForma(ingredientes) {
  const largura = ingredientes.length === 4 ? 2 : Math.min(3, ingredientes.length), letras = new Map(), padrao = [];
  for (const i of ingredientes) if (!letras.has(i)) letras.set(i, "ABCDEFGHI"[letras.size]);
  const todas = ingredientes.map((i) => letras.get(i)).join("");
  for (let k = 0; k < todas.length; k += largura) padrao.push(todas.slice(k, k + largura).padEnd(largura, " "));
  return { padrao, chave: Object.fromEntries([...letras].map(([i, l]) => [l, i])) };
}
