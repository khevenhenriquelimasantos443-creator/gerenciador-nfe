import { Container, ItemStack, Player, system, Vector3, world } from "@minecraft/server";
import { ingredientes } from "../armazenamento/autocraft.js";
import { nomeDe } from "../catalogo/catalogo.js";
import { RECEITAS_JSON } from "../catalogo/gerado.js";
import { cargaDoItem, itemCelula } from "../maquinas/energia_extra.js";
import { darAoJogador } from "../util/inventario.js";
import { codigoDoItem, dadoNoProprio, grupoDoConteudo, lerCodigo, passarConteudo } from "../util/item_guarda.js";
import { CELULAS } from "../util/rede.js";

/*
 * 1.64.0: usar na bancada um item CHEIO (baú grande, caixa, gaveta, tanque, gerador com combustível, Carrinho com um baú, Laço
 * com um bicho) apagava o que ele levava: a receita casa só pelo tipo, e o item novo nasce vazio (util/item_guarda.ts).
 * - Subiu de nível (o item novo guarda a mesma coisa): o conteúdo passa para ele, como nas receitas do Mekanism. Célula e cubo
 *   de energia passam a carga.
 * - Virou outra coisa: a receita é desfeita. Os ingredientes voltam (o cheio, cheio) e um aviso pede para esvaziar antes.
 * O jogo não avisa o script quando alguém fabrica. O que dá para ver é o ingrediente saindo do inventário e o item novo entrando
 * com a tela da bancada aberta. Quem está numa tela não anda: andou, soltou, pôs o bloco ou tocou em outra coisa, a conta acaba.
 * O Fabricador do próprio jogo (movido a redstone) não dá para ver daqui: bloco cheio nele ainda perde o que leva.
 */
const BANCADAS = new Set(["minecraft:crafting_table", "cl:estacao_criacao"]); // as que fazem receita de bancada
/** Na grade 2×2 do inventário só cabe uma receita que gasta algo cheio: a do Feixe Trator, com o Barril Pessoal. */
const NO_INVENTARIO = new Set(["cl:barril_pessoal"]);
const PERTO = 2; // blocos: a tela continua aberta com um empurrão
const SO_ENERGIA = "mkla+mklt"; // o que estes levam é só energia: não segura a receita
type Caso = { id: string; faz: number; gasta: ReadonlyMap<string, number> };
/** Item pronto → receitas de bancada que gastam algum bloco que leva conteúdo. */
let casos: Map<string, Caso[]> | undefined;
const leva = (id: string): boolean => grupoDoConteudo(id) !== undefined || CELULAS[id] !== undefined || dadoNoProprio(id) !== undefined;
export function casosDaBancada(): Map<string, Caso[]> {
  if (casos) return casos;
  casos = new Map();
  for (const r of RECEITAS_JSON) {
    if (r.tipo === "fornalha" || !r.estacoes.includes("crafting_table")) continue;
    const gasta = ingredientes(r);
    if (![...gasta.keys()].some(leva)) continue;
    const l = casos.get(r.resultado) ?? [];
    l.push({ id: r.id, faz: r.qtd, gasta });
    casos.set(r.resultado, l);
  }
  return casos;
}

type Cheio = { chave: string; item: ItemStack };
type Conta = { onde: Vector3; dim: string; fila: (readonly [ItemStack | undefined, ItemStack | undefined])[]; cheios: Cheio[]; saldo: Map<string, number>; surdo: number };
const contas = new Map<string, Conta>(); // jogador com a tela da bancada aberta
const outraTela = new Map<string, Pick<Conta, "onde" | "dim">>(); // onde o jogador tocou em outro bloco ou bicho por último
const abrir = (j: Player): Conta => ({ onde: j.location, dim: j.dimension.id, fila: [], cheios: [], saldo: new Map(), surdo: 0 });
function perto(j: Player, c: Pick<Conta, "onde" | "dim"> | undefined): boolean {
  if (!c || j.dimension.id !== c.dim) return false;
  const { x, y, z } = j.location;
  return Math.hypot(x - c.onde.x, y - c.onde.y, z - c.onde.z) <= PERTO;
}

/** O que distingue um item cheio: o código do conteúdo, a carga da célula ou o que está guardado nele mesmo. */
function chaveDe(i: ItemStack): string | undefined {
  if (!leva(i.typeId)) return undefined;
  const cod = codigoDoItem(i);
  if (cod) return cod;
  const proprio = dadoNoProprio(i.typeId);
  const dado = CELULAS[i.typeId] !== undefined ? cargaDoItem(i) : proprio && i.getDynamicProperty(proprio.prop);
  return dado ? `${i.typeId}|${dado}` : undefined;
}
/** O que este item leva segura a receita que não sabe passar adiante (carga e gás, não). */
const prende = (i: ItemStack): boolean => (codigoDoItem(i) ? grupoDoConteudo(i.typeId) !== SO_ENERGIA : !dadoNoProprio(i.typeId)?.solto && CELULAS[i.typeId] === undefined);

function conferir(j: Player, c: Conta): void {
  const fila = c.fila;
  c.fila = [];
  if (system.currentTick <= c.surdo) return; // a mudança foi feita aqui mesmo
  // O saldo do tick: mover um item de um espaço para outro dá zero, em qualquer ordem.
  const cheios = new Map<string, { n: number; item: ItemStack }>(), prontos = new Map<string, number>();
  for (const [antes, depois] of fila)
    for (const [i, sinal] of [[antes, -1], [depois, 1]] as const) {
      if (!i) continue;
      const chave = chaveDe(i);
      if (chave) {
        const v = cheios.get(chave) ?? { n: 0, item: i };
        v.n += sinal * i.amount;
        cheios.set(chave, v);
      } else if (casosDaBancada().has(i.typeId)) prontos.set(i.typeId, (prontos.get(i.typeId) ?? 0) + sinal * i.amount);
    }
  for (const [chave, { n, item }] of cheios) {
    // Largado no chão, o cheio não foi para a grade da bancada.
    if (n < 0 && j.dimension.getEntities({ type: "minecraft:item", location: j.location, maxDistance: 8 }).some((e) => chaveDe(e.getComponent("minecraft:item")!.itemStack) === chave)) continue;
    for (let k = n; k < 0; k++) {
      const um = item.clone();
      um.amount = 1;
      c.cheios.unshift({ chave, item: um }); // o último que saiu é o primeiro da procura
    }
    for (let k = 0; k < n; k++) tirarCheio(c, chave);
  }
  if (!c.cheios.length) return void c.saldo.clear();
  for (const [id, n] of prontos) c.saldo.set(id, (c.saldo.get(id) ?? 0) + n);
  for (const [id, n] of c.saldo) {
    let resta = n;
    while (resta > 0 && c.cheios.length) {
      const feitos = resolver(j, c, id);
      if (!feitos) break;
      resta -= feitos;
    }
    c.saldo.set(id, resta);
  }
}
function tirarCheio(c: Conta, chave: string): void {
  const k = c.cheios.findIndex((x) => x.chave === chave);
  if (k >= 0) c.cheios.splice(k, 1);
}

/** Uma fabricação de `id` que gastou algo cheio: passa o conteúdo ou desfaz. Devolve quantos itens prontos ela fez (0 = não gastou). */
function resolver(j: Player, c: Conta, id: string): number {
  const inv = j.getComponent("minecraft:inventory")?.container;
  if (!inv) return 0;
  for (const caso of casosDaBancada().get(id) ?? []) {
    const gastos: ItemStack[] = [];
    for (const [de, n] of caso.gasta)
      for (let k = 0; k < n; k++) {
        const p = c.cheios.findIndex((x) => x.item.typeId === de);
        if (p < 0) break;
        gastos.push(c.cheios.splice(p, 1)[0].item);
      }
    if (!gastos.length) continue;
    // Posto no mundo no meio do caminho, o código já foi lido e não vale mais.
    const vivos = gastos.filter((i) => !codigoDoItem(i) || lerCodigo(codigoDoItem(i), false) !== undefined);
    const novo = vivos.length ? melhorado(id, vivos) : undefined;
    if (novo) {
      if (tirarVazio(inv, id, 1)) darAoJogador(j, novo);
    } else if (vivos.some(prende) && tirarVazio(inv, id, caso.faz)) {
      for (const i of vivos) darAoJogador(j, i);
      for (const [de, n] of caso.gasta) darAoJogador(j, de, n - vivos.filter((i) => i.typeId === de).length);
      j.sendMessage({ translate: "cl.bancada.cheio", with: { rawtext: [nomeDe(vivos[0].typeId)] } });
      j.playSound("note.bass");
    }
    c.surdo = system.currentTick + 2;
    return caso.faz;
  }
  return 0;
}
/** O item novo com o que os velhos levavam (undefined = ele não guarda a mesma coisa). */
function melhorado(id: string, velhos: ItemStack[]): ItemStack | undefined {
  if (CELULAS[id] !== undefined && velhos.every((i) => CELULAS[i.typeId] !== undefined))
    return itemCelula(id, Math.min(CELULAS[id], velhos.reduce((s, i) => s + cargaDoItem(i), 0)));
  const novo = new ItemStack(id, 1);
  if (velhos.length === 1 && passarConteudo(velhos[0], novo)) return novo;
  return velhos.every((i) => dadoNoProprio(i.typeId)?.passar?.(i, novo)) ? novo : undefined;
}
/** Tira `n` do item recém-fabricado (os sem conteúdo). Falso: não estão no inventário, e nada muda. */
function tirarVazio(inv: Container, id: string, n: number): boolean {
  const onde: number[] = [];
  let tem = 0;
  for (let s = 0; s < inv.size && tem < n; s++) {
    const i = inv.getItem(s);
    if (i?.typeId !== id || chaveDe(i)) continue;
    onde.push(s);
    tem += i.amount;
  }
  if (tem < n) return false;
  for (const s of onde) {
    const i = inv.getItem(s)!;
    const foi = Math.min(n, i.amount);
    n -= foi;
    if (foi === i.amount) inv.setItem(s, undefined);
    else {
      i.amount -= foi;
      inv.setItem(s, i);
    }
  }
  return true;
}

export function registrarBancadaCheia(): void {
  world.beforeEvents.playerInteractWithBlock.subscribe(({ player, block }) => {
    if (BANCADAS.has(block.typeId)) contas.set(player.id, abrir(player));
    else tocouEmOutro(player);
  });
  world.beforeEvents.playerInteractWithEntity.subscribe(({ player }) => tocouEmOutro(player));
  world.afterEvents.playerLeave.subscribe(({ playerId }) => {
    contas.delete(playerId);
    outraTela.delete(playerId);
  });
  world.afterEvents.playerInventoryItemChange.subscribe(({ player, beforeItemStack, itemStack }) => {
    let c = contas.get(player.id);
    if (c && !perto(player, c)) {
      contas.delete(player.id);
      c = undefined;
    }
    if (!c) {
      // Sem nenhuma tela de bloco ou bicho por perto, o Barril cheio que sai do inventário foi para a grade 2×2 dele.
      if (!beforeItemStack || !NO_INVENTARIO.has(beforeItemStack.typeId) || perto(player, outraTela.get(player.id))) return;
      contas.set(player.id, (c = abrir(player)));
    }
    if (!c.fila.length) system.run(() => player.isValid && conferir(player, c));
    c.fila.push([beforeItemStack, itemStack]);
  });
}
function tocouEmOutro(j: Player): void {
  contas.delete(j.id);
  outraTela.set(j.id, { onde: j.location, dim: j.dimension.id });
}
