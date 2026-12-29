import { Block, BlockPermutation, ItemStack, world } from "@minecraft/server";

// Os tipos do @minecraft/server só conhecem estados vanilla; estes helpers
// fazem o cast para estados próprios ("cl:...") num lugar só.
type Estado = boolean | number | string;

export function lerEstado<T extends Estado>(bloco: Block, nome: string): T {
  return bloco.permutation.getState(nome as never) as unknown as T;
}

export function definirEstado(bloco: Block, nome: string, valor: Estado): void {
  bloco.setPermutation(bloco.permutation.withState(nome as never, valor as never));
}

/**
 * O bloco inteiro como item ("Toque Suave" das máquinas), ou nada quando tirá-lo assim perderia ou dobraria coisas: o que tem
 * inventário e os do add-on que não são minério (o que eles guardam cai pelo script da quebra, junto com o próprio bloco).
 * Nesses casos, quebre com `setblock … air destroy`.
 */
export function blocoComoItem(b: Block): ItemStack | undefined {
  if (b.typeId.startsWith("cl:") ? !b.typeId.startsWith("cl:minerio_") : b.getComponent("minecraft:inventory")) return undefined;
  return b.getItemStack(1, false);
}

/**
 * O que nenhuma máquina nem ferramenta de área tira (1.64.0, uma lista só): os blocos do jogo que não se minera, a marca de
 * terreno pronto (ardósia reforçada no fundo do mundo), o petróleo (só a Bomba tira) e o que a história precisa.
 */
export const INTOCAVEIS: ReadonlySet<string> = new Set([
  ...["bedrock", "invisible_bedrock", "barrier", "command_block", "repeating_command_block", "chain_command_block", "structure_block", "jigsaw",
    "end_portal_frame", "end_portal", "end_gateway", "reinforced_deepslate"].map((b) => `minecraft:${b}`),
  "cl:bau_tesouro", "cl:painel_nave", "cl:petroleo",
]);

/**
 * Quebra o bloco como a ferramenta quebraria: com Toque Suave sai o bloco, com Fortuna sai mais. O que há dentro dele cai do
 * mesmo jeito. Para as ferramentas que cavam mais de um bloco: o `setblock destroy` sozinho não sabe dos encantamentos.
 */
export function quebrarCom(b: Block, ferramenta: ItemStack | undefined): void {
  const { x, y, z } = b, dim = b.dimension, perm = b.permutation, id = b.typeId, perto = { type: "minecraft:item", location: b.center(), maxDistance: 1.5 };
  const ench = ferramenta?.getComponent("minecraft:enchantable");
  const muda = (id.startsWith("minecraft:") || id.startsWith("cl:minerio_")) && (ench?.hasEnchantment("silk_touch") || ench?.hasEnchantment("fortune")) && !b.getComponent("minecraft:inventory");
  const antes = muda ? new Set(dim.getEntities(perto).map((e) => e.id)) : undefined;
  dim.runCommand(`setblock ${x} ${y} ${z} air destroy`);
  if (!antes || !ferramenta) return;
  const tabela = world.getLootTableManager(), certo = tabela.generateLootFromBlockPermutation(perm, ferramenta);
  if (!certo) return; // esta ferramenta não colhe este bloco
  const comuns = new Set((tabela.generateLootFromBlockPermutation(perm, new ItemStack(ferramenta.typeId, 1)) ?? []).map((i) => i.typeId));
  for (const e of dim.getEntities(perto)) if (!antes.has(e.id) && comuns.has(e.getComponent("minecraft:item")?.itemStack.typeId ?? "")) e.remove();
  for (const i of certo) dim.spawnItem(i, { x: x + 0.5, y: y + 0.5, z: z + 0.5 });
}

/**
 * Rocha de meteorito que caiu do céu: solta ela mesma (a Pedra do Céu do AE2) e o saque de BP/loot_tables/cl/meteorito.json.
 * A que alguém põe tem o estado cl:caido falso e solta só ela mesma.
 */
export const rochaCaida = (): BlockPermutation => BlockPermutation.resolve("cl:meteorito", { "cl:caido": true } as never);

/** Os 6 vizinhos do bloco. Ignora posições fora do mundo/chunk não carregado. */
export function vizinhos(bloco: Block): Block[] {
  const lista: Block[] = [];
  const passos = [() => bloco.above(), () => bloco.below(), () => bloco.north(), () => bloco.south(), () => bloco.east(), () => bloco.west()];
  for (const passo of passos) {
    try {
      const b = passo();
      if (b) lista.push(b);
    } catch {
      // chunk vizinho descarregado: só ignora
    }
  }
  return lista;
}
