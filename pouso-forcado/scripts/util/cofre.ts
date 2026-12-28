import { Block, Container, Dimension, ItemStack, Vector3, world } from "@minecraft/server";
import { avisarErro } from "./erros.js";

/*
 * Cofre (1.64.0): guarda um item exatamente como ele é.
 * O JSON de util/itens.ts diz nome, quantidade, desgaste, encantamentos e propriedades. O resto a API não mostra: o que há
 * dentro de uma bolsa ou de uma caixa de shulker, o desenho do estandarte, a cor da cama, o enfeite da armadura, a poção, a
 * flecha com efeito, o livro escrito... A única cópia exata que a API dá é uma estrutura do mundo: o item entra num barril
 * posto por um instante no alto do mundo, o barril vira estrutura (salva junto com o mundo) e some no mesmo tick. Quando o
 * item volta, a estrutura é apagada. Testado: 0,1 ms por item e igual depois de fechar e abrir o mundo.
 */
export type Lugar = { dimension: Dimension; location: Vector3 };
const BARRIL = "minecraft:barrel";

/** Um bloco de ar no alto do mundo, numa coluna carregada (perto do lugar dado ou de um jogador). */
function vaga(perto?: Lugar): Block | undefined {
  for (const l of [perto, ...world.getAllPlayers()]) {
    try {
      if (!l) continue;
      const topo = l.dimension.heightRange.max - 1;
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const x = Math.floor(l.location.x) + dx, z = Math.floor(l.location.z) + dz;
        for (let y = topo; y > topo - 16; y--) {
          const b = l.dimension.getBlock({ x, y, z });
          if (!b) break; // coluna não carregada
          if (b.isAir) return b;
        }
      }
    } catch {
      // jogador saindo ou fora do mundo carregado: tenta o próximo
    }
  }
  return undefined;
}
const dentroDe = (b: Block): Container | undefined => b.getComponent("minecraft:inventory")?.container;
function limpar(b: Block): void {
  dentroDe(b)?.clearAll(); // sem isto, tirar o barril soltaria o item
  b.setType("minecraft:air");
}

/** Guarda uma cópia exata do item. Devolve o código, ou undefined se não deu (quem chama não pode apagar o item). */
export function porNoCofre(item: ItemStack, perto?: Lugar): string | undefined {
  const b = vaga(perto);
  if (!b) return undefined;
  const id = `cl:cofre_${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;
  try {
    b.setType(BARRIL);
    const c = dentroDe(b);
    if (!c) return undefined;
    c.setItem(0, item);
    world.structureManager.createFromWorld(id, b.dimension, b.location, b.location, { includeEntities: false });
    return id;
  } catch (e) {
    avisarErro("cofre", e);
    return undefined;
  } finally {
    limpar(b);
  }
}

/** Tira o item do cofre (a cópia guardada é apagada). */
export function tirarDoCofre(id: string, perto?: Lugar): ItemStack | undefined {
  const b = world.structureManager.get(id) ? vaga(perto) : undefined;
  if (!b) return undefined;
  try {
    world.structureManager.place(id, b.dimension, b.location, { includeEntities: false });
    const item = dentroDe(b)?.getItem(0);
    if (item) world.structureManager.delete(id);
    return item;
  } catch (e) {
    avisarErro("cofre", e);
    return undefined;
  } finally {
    limpar(b);
  }
}

/** Apaga uma cópia que não vai mais ser usada. */
export function esquecerDoCofre(id: string): void {
  if (world.structureManager.get(id)) world.structureManager.delete(id);
}
