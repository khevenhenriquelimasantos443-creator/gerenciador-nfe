import { Container, Dimension, GameMode, ItemStack, Player, Vector3 } from "@minecraft/server";
import { codigoDoItem } from "./item_guarda.js";

const BALDE = "minecraft:bucket";
const BALDE_AGUA = "minecraft:water_bucket";

/**
 * Troca UM balde vazio do container por um balde de água.
 * Tenta primeiro o slot preferido (ex.: item na mão do jogador).
 * Retorna true se a troca aconteceu.
 */
export function encherUmBalde(container: Container | undefined, slotPreferido?: number): boolean {
  if (!container || !container.isValid) return false;

  const slot = acharBalde(container, slotPreferido);
  if (slot === undefined) return false;

  const pilha = container.getItem(slot)!;
  if (pilha.amount === 1) {
    container.setItem(slot, new ItemStack(BALDE_AGUA, 1));
    return true;
  }

  // Pilha com vários baldes: precisa de um slot livre para o balde de água.
  if (container.emptySlotsCount === 0) return false;
  pilha.amount -= 1;
  container.setItem(slot, pilha);
  container.addItem(new ItemStack(BALDE_AGUA, 1));
  return true;
}

function acharBalde(container: Container, slotPreferido?: number): number | undefined {
  if (slotPreferido !== undefined && container.getItem(slotPreferido)?.typeId === BALDE) {
    return slotPreferido;
  }
  for (let i = 0; i < container.size; i++) {
    if (container.getItem(i)?.typeId === BALDE) return i;
  }
  return undefined;
}

/** Há um balde vazio que encherUmBalde conseguiria trocar? */
export function temBaldeVazio(container: Container | undefined): boolean {
  if (!container?.isValid) return false;
  const slot = acharBalde(container);
  return slot !== undefined && (container.getItem(slot)?.amount === 1 || container.emptySlotsCount > 0);
}

/**
 * O ID de um item para as receitas das máquinas. A garrafa de água e todas as poções do jogo têm o mesmo ID
 * (minecraft:potion) e só o componente diz qual é: poção com efeito devolve "", porque não serve de água (1.64.0).
 * Bloco do add-on com conteúdo dentro (tanque, baú grande, gaveta...) também: a máquina gastaria o conteúdo junto.
 */
export function idParaReceita(item: ItemStack): string {
  if (item.typeId !== "minecraft:potion") return item.typeId.startsWith("cl:") && codigoDoItem(item) ? "" : item.typeId;
  const pocao = item.getComponent("minecraft:potion");
  return pocao && pocao.potionEffectType.id.replace("minecraft:", "").toLowerCase() !== "water" ? "" : item.typeId;
}

export type Pilha = { item: string; quantidade: number };

/** A quantidade em pilhas que cabem no jogo: o ItemStack corta calado o que passa do máximo da pilha (1.64.0). */
export function emPilhas(item: string, quantidade: number): ItemStack[] {
  const max = new ItemStack(item, 1).maxAmount, lista: ItemStack[] = [];
  for (let falta = quantidade; falta > 0; falta -= max) lista.push(new ItemStack(item, Math.min(falta, max)));
  return lista;
}

/** Coloca um baú (ou barril) na posição e guarda os itens. Lança erro se não conseguir. */
export function criarBauCom(dimensao: Dimension, posicao: Vector3, itens: ReadonlyArray<Pilha>, tipo = "minecraft:chest"): void {
  const bloco = dimensao.getBlock(posicao);
  if (!bloco) throw new Error("bloco do baú fora do mundo carregado");
  bloco.setType(tipo);
  const container = bloco.getComponent("minecraft:inventory")?.container;
  if (!container) throw new Error("baú sem inventário");
  // Como o saque do Minecraft (1.3.0): cada pilha vai para um espaço sorteado e às vezes se divide em
  // 2 ou 3 montinhos espalhados.
  const livres = Array.from({ length: container.size }, (_, i) => i).sort(() => Math.random() - 0.5);
  for (const { item, quantidade } of itens) {
    const max = new ItemStack(item, 1).maxAmount;
    const partes: number[] = [];
    let resto = quantidade;
    while (resto > max) {
      partes.push(max);
      resto -= max;
    }
    const divide = resto > 1 && Math.random() < 0.5 ? Math.min(resto, 2 + Math.floor(Math.random() * 2)) : 1;
    const base = Math.floor(resto / divide);
    for (let k = 0; k < divide; k++) partes.push(k === divide - 1 ? resto - base * (divide - 1) : base);
    for (const n of partes) {
      if (n <= 0) continue;
      const slot = livres.pop();
      if (slot === undefined) container.addItem(new ItemStack(item, n));
      else container.setItem(slot, new ItemStack(item, n));
    }
  }
}

/** Gasta `quantidade` do item na mão do jogador (no criativo não gasta). */
export function gastarDaMao(jogador: Player, quantidade = 1): void {
  if (jogador.getGameMode() === GameMode.Creative) return;
  const inv = jogador.getComponent("minecraft:inventory")?.container;
  const pilha = inv?.getItem(jogador.selectedSlotIndex);
  if (!inv || !pilha) return;
  if (pilha.amount <= quantidade) inv.setItem(jogador.selectedSlotIndex, undefined);
  else {
    pilha.amount -= quantidade;
    inv.setItem(jogador.selectedSlotIndex, pilha);
  }
}

export function itemNaMao(jogador: Player): ItemStack | undefined {
  return jogador.getComponent("minecraft:inventory")?.container?.getItem(jogador.selectedSlotIndex);
}

/** Solta itens em cima do bloco, como se tivessem saído da máquina. */
export function soltarEmCima(dimensao: Dimension, bloco: Vector3, item: string, quantidade: number): void {
  for (const pilha of emPilhas(item, quantidade)) dimensao.spawnItem(pilha, { x: bloco.x + 0.5, y: bloco.y + 1.1, z: bloco.z + 0.5 });
}

/** Troca até `max` itens `de` da mão por `para` (ex.: garrafa vazia → garrafa de água). Retorna true se trocou. */
export function trocarDaMao(jogador: Player, de: string, para: string, max = 3): boolean {
  const inv = jogador.getComponent("minecraft:inventory")?.container;
  const pilha = inv?.getItem(jogador.selectedSlotIndex);
  if (!inv || pilha?.typeId !== de) return false;
  const n = Math.min(max, pilha.amount, new ItemStack(para, 1).maxAmount); // acima do máximo da pilha o jogo corta (1.64.0)
  if (pilha.amount === n) inv.setItem(jogador.selectedSlotIndex, new ItemStack(para, n));
  else {
    pilha.amount -= n;
    inv.setItem(jogador.selectedSlotIndex, pilha);
    darAoJogador(jogador, para, n);
  }
  return true;
}

/** Troca o item da mão por outro (ex.: balde de água -> balde vazio). No criativo não troca. */
export function trocarMao(jogador: Player, para: string): void {
  if (jogador.getGameMode() === GameMode.Creative) return;
  const inv = jogador.getComponent("minecraft:inventory")?.container;
  const pilha = inv?.getItem(jogador.selectedSlotIndex);
  if (!inv || !pilha) return;
  if (pilha.amount === 1) inv.setItem(jogador.selectedSlotIndex, new ItemStack(para, 1));
  else {
    pilha.amount--;
    inv.setItem(jogador.selectedSlotIndex, pilha);
    darAoJogador(jogador, para, 1);
  }
}

/** Gasta durabilidade da ferramenta na mão; quebra se acabar. No criativo não gasta. */
export function gastarFerramenta(jogador: Player, pontos = 1): void {
  if (jogador.getGameMode() === GameMode.Creative) return;
  const inv = jogador.getComponent("minecraft:inventory")?.container;
  const pilha = inv?.getItem(jogador.selectedSlotIndex);
  const dur = pilha?.getComponent("minecraft:durability");
  if (!inv || !pilha || !dur) return;
  if (dur.damage + pontos >= dur.maxDurability) {
    inv.setItem(jogador.selectedSlotIndex, undefined);
    jogador.playSound("random.break");
    return;
  }
  dur.damage += pontos;
  inv.setItem(jogador.selectedSlotIndex, pilha);
}

/** Dá um item ao jogador (ou solta aos pés, se a mochila estiver cheia). */
export function darAoJogador(jogador: Player, item: string | ItemStack, quantidade = 1): void {
  const inv = jogador.getComponent("minecraft:inventory")?.container;
  for (const pilha of typeof item === "string" ? emPilhas(item, quantidade) : [item]) {
    const sobra = inv ? inv.addItem(pilha) : pilha; // addItem devolve undefined quando coube tudo
    if (!sobra) continue;
    // Voando acima do teto do mundo o jogo recusa soltar o item: solta na altura máxima (1.64.0).
    const { min, max } = jogador.dimension.heightRange, { x, y, z } = jogador.location;
    jogador.dimension.spawnItem(sobra, { x, y: Math.min(Math.max(y, min), max - 1), z });
  }
}
