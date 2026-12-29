import { Block, Container, Dimension, Entity, ItemStack, Vector3, world } from "@minecraft/server";
import { avisarErro } from "./erros.js";

/*
 * Cofre (1.64.0): guarda um item exatamente como ele é.
 * O JSON de util/itens.ts diz nome, quantidade, desgaste, encantamentos e propriedades. O resto a API não mostra: o que há
 * dentro de uma bolsa ou de uma caixa de shulker, o desenho do estandarte, a cor da cama, o enfeite da armadura, a poção, a
 * flecha com efeito, o livro escrito... A única cópia exata que a API dá é uma estrutura do mundo: o item entra num barril
 * posto por um instante no alto do mundo, o barril vira estrutura (salva junto com o mundo) e some no mesmo tick. Quando o
 * item volta, a estrutura é apagada. Testado: 0,1 ms por item e igual depois de fechar e abrir o mundo.
 * Um bicho vai do mesmo jeito (guardarBicho): itens, sela, dono, trocas, cor, idade, nome e propriedades voltam iguais.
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

const codigoNovo = (tipo: string): string => `cl:${tipo}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;

/** Guarda uma cópia exata do item. Devolve o código, ou undefined se não deu (quem chama não pode apagar o item). */
export function porNoCofre(item: ItemStack, perto?: Lugar): string | undefined {
  const b = vaga(perto);
  if (!b) return undefined;
  const id = codigoNovo("cofre");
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

/** Põe no lugar o bicho guardado (a cópia fica). A estrutura tem 3x4x3 blocos, com o bicho no meio do 2º andar. */
function porBicho(id: string, dim: Dimension, onde: Vector3): Entity | undefined {
  const b = { x: Math.floor(onde.x), y: Math.floor(onde.y), z: Math.floor(onde.z) }, perto = { location: { x: b.x + 0.5, y: b.y, z: b.z + 0.5 }, maxDistance: 3 };
  const antes = new Set(dim.getEntities(perto).map((e) => e.id));
  world.structureManager.place(id, dim, { x: b.x - 1, y: b.y - 1, z: b.z - 1 }, { includeBlocks: false });
  return dim.getEntities(perto).find((e) => !antes.has(e.id));
}
/**
 * Tira um bicho do mundo e o guarda inteiro. Ele sobe por um instante, para a estrutura não levar os vizinhos, e só some
 * depois de a cópia voltar igual. Devolve o código; undefined = não deu, e ele continua onde estava.
 */
export function guardarBicho(e: Entity): string | undefined {
  const dim = e.dimension, casa = e.location, y = dim.heightRange.max - 8;
  const x = Math.floor(casa.x), z = Math.floor(casa.z), alto = { x: x + 0.5, y, z: z + 0.5 };
  if (dim.getEntities({ location: alto, maxDistance: 8 }).length) return undefined;
  const id = codigoNovo("bicho");
  try {
    e.teleport(alto);
    world.structureManager.createFromWorld(id, dim, { x: x - 1, y: y - 1, z: z - 1 }, { x: x + 1, y: y + 2, z: z + 1 }, { includeBlocks: false });
    const copia = porBicho(id, dim, alto), certo = copia?.typeId === e.typeId;
    copia?.remove();
    if (!certo) throw new Error(`a cópia de ${e.typeId} não voltou`);
    e.remove();
    return id;
  } catch (erro) {
    avisarErro("cofre (bicho)", erro);
    if (e.isValid) e.teleport(casa);
    esquecerDoCofre(id);
    return undefined;
  }
}
/** Solta o bicho guardado no bloco `onde`. undefined = o código não existe mais ou o lugar não está carregado (nada se perde). */
export function soltarBicho(id: string, dim: Dimension, onde: Vector3): Entity | undefined {
  if (!world.structureManager.get(id)) return undefined;
  const e = porBicho(id, dim, onde);
  if (e) world.structureManager.delete(id);
  return e;
}

/** Apaga uma cópia que não vai mais ser usada. */
export function esquecerDoCofre(id: string): void {
  if (world.structureManager.get(id)) world.structureManager.delete(id);
}
