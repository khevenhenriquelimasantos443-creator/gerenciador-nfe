// Escreve no console do servidor Bedrock tudo o que o jogo registra (sem o add-on): itens, blocos, estados, entidades...
// O tools/gerar-ids-vanilla.mjs lê essa saída. Não vai no add-on.
import { BiomeTypes, BlockPermutation, BlockStates, BlockTypes, EffectTypes, EnchantmentTypes, EntityTypes, ItemStack, ItemTypes, system, world } from "@minecraft/server";

world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => {
  const s = [];
  for (const t of ItemTypes.getAll()) {
    const i = new ItemStack(t.id, 1);
    s.push(["item", t.id, i.maxAmount, i.getTags().join(","), i.localizationKey]);
  }
  for (const t of BlockTypes.getAll()) {
    const p = BlockPermutation.resolve(t.id);
    s.push(["bloco", t.id, p.getTags().join(","), Object.keys(p.getAllStates()).join(",")]);
  }
  for (const e of BlockStates.getAll()) s.push(["estado", e.id, JSON.stringify(e.validValues)]);
  for (const t of EntityTypes.getAll()) s.push(["entidade", t.id]);
  for (const t of EffectTypes.getAll()) s.push(["efeito", t.getName()]);
  for (const t of EnchantmentTypes.getAll()) s.push(["encantamento", t.id, t.maxLevel]);
  for (const t of BiomeTypes.getAll()) s.push(["bioma", t.id]);
  let i = 0;
  const h = system.runInterval(() => {
    for (let n = 0; n < 120 && i < s.length; n++, i++) console.info("@@" + s[i].join("\t"));
    if (i >= s.length) {
      console.info("@@FIM");
      system.clearRun(h);
    }
  }, 1);
}, 40));
