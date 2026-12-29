import { Block, Container, ItemStack } from "@minecraft/server";
import { espacosDe } from "../maquinas/espacos.js";
import { vizinhos } from "./blocos.js";
import { gravar, ler } from "./dados.js";
import { idParaReceita } from "./inventario.js";
import { gerar, retirar } from "./rede.js";

/*
 * Ajudas das máquinas das Fases 17+ (Thermal Expansion, MineFactory, AutoPackager...):
 * entrada = inventário em cima, saída = inventário embaixo (se não houver, solta ao lado);
 * energia em "centésimos de E" (cE): a máquina guarda o troco de 1 E tirado da rede, para
 * operações que custam menos de 1 E (ex.: 25 cE = 1.000 RF).
 */
// 1.57.0: sem baú em cima (ou embaixo), os espaços da tela da máquina (maquinas/espacos.ts), como no Java.
export const entrada = (b: Block): Container | undefined => inv(b.above()) ?? (espacosDe(b)?.entrada as unknown as Container | undefined);
export const saida = (b: Block): Container | undefined => inv(b.below()) ?? (espacosDe(b)?.saida as unknown as Container | undefined);
export function inv(b: Block | undefined): Container | undefined {
  try {
    return b?.getComponent("minecraft:inventory")?.container;
  } catch {
    return undefined;
  }
}
/** O primeiro inventário encostado (qualquer lado). */
export function inventarioVizinho(b: Block): Container | undefined {
  for (const v of vizinhos(b)) {
    const c = inv(v);
    if (c) return c;
  }
  return undefined;
}

/** Quantos itens `id` há no inventário. */
export function contar(c: Container, id: string): number {
  let n = 0;
  for (let s = 0; s < c.size; s++) {
    const p = c.getItem(s);
    if (p?.typeId === id && idParaReceita(p)) n += p.amount;
  }
  return n;
}

/** Tira `qtd` de `id` (só se houver tudo). */
export function tirar(c: Container, id: string, qtd = 1): boolean {
  if (contar(c, id) < qtd) return false;
  for (let s = 0; s < c.size && qtd > 0; s++) {
    const p = c.getItem(s);
    if (p?.typeId !== id || !idParaReceita(p)) continue;
    const n = Math.min(qtd, p.amount);
    qtd -= n;
    if (n === p.amount) c.setItem(s, undefined);
    else {
      p.amount -= n;
      c.setItem(s, p);
    }
  }
  return true;
}

/** Quantos itens desta pilha cabem no inventário. */
export function quantoCabe(c: Container, p: ItemStack): number {
  let n = 0;
  for (let s = 0; s < c.size && n < p.amount; s++) {
    const i = c.getItem(s);
    if (!i) n += p.maxAmount;
    else if (i.typeId === p.typeId && i.amount < i.maxAmount && i.isStackableWith(p)) n += i.maxAmount - i.amount;
  }
  return Math.min(n, p.amount);
}

/** O primeiro item do inventário que satisfaz `serve`. */
export function primeiro(c: Container, serve: (id: string) => boolean): ItemStack | undefined {
  for (let s = 0; s < c.size; s++) {
    const p = c.getItem(s);
    const id = p && idParaReceita(p);
    if (id && serve(id)) return p;
  }
  return undefined;
}

/** Põe na saída; o que não couber é solto ao lado da máquina. */
export function entregar(b: Block, pilhas: ItemStack[], destino: Container | undefined = saida(b)): void {
  for (const p of pilhas) {
    const sobra = destino ? destino.addItem(p) : p;
    if (sobra) b.dimension.spawnItem(sobra, { x: b.x + 0.5, y: b.y + 1.1, z: b.z + 0.5 });
  }
}

/** Cabe na saída? (sem saída sempre cabe: solta no chão) */
export function cabe(b: Block, destino: Container | undefined = saida(b)): boolean {
  return !destino || destino.emptySlotsCount > 0;
}

/**
 * Gasta `ce` centésimos de E. O troco do E tirado da rede fica guardado na máquina; sem o bastante, o que veio também fica
 * (nada se perde) e a máquina tenta de novo no próximo ciclo. 1.64.0: pede tudo de uma vez (antes, uma busca por E: um
 * reator ou minerador que gasta centenas de E andava centenas de vezes pela rede no mesmo tick).
 */
export function gastarCE(b: Block, ce: number): boolean {
  const antes = ler<number>("ce", b, 0);
  let troco = antes;
  if (troco < ce) troco += 100 * retirar(b, Math.ceil((ce - troco) / 100));
  const deu = troco >= ce;
  if (deu) troco -= ce;
  if (troco !== antes) gravar("ce", b, troco || undefined);
  return deu;
}

/**
 * Manda para a rede o que um gerador fez no ciclo, com fração: a rede (e a bateria, de unidades inteiras) recebe só E
 * inteiros, e o que sobra fica no gerador ("resto"), até o equivalente a um ciclo. Devolve quanto da produção foi
 * aproveitado (0 = rede cheia): quem guarda o combustível em E desconta só isso.
 */
export function produzir(b: Block, porCiclo: number): number {
  const antes = ler<number>("resto", b, 0), n = Math.max(0, porCiclo);
  if (antes + n <= 0) return 0;
  const total = antes + n, inteiro = Math.floor(total + 1e-9);
  const foi = inteiro > 0 ? gerar(b, inteiro) : 0;
  const resto = Math.round(Math.min(Math.max(0, total - foi), Math.max(1, n, antes)) * 1e6) / 1e6;
  if (resto !== antes) gravar("resto", b, resto || undefined);
  return Math.max(0, foi + resto - antes);
}
